/**
 * hubd against a fake `gh`: hibernating a company with no work (#6152). The
 * wake request goes to a file of the test's, never to the host's oneshot.
 */
import fs from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

import { outboxEntries, readJson, startHubd, until } from "./fixtures/hubd-harness.mjs";
import { IDLE_QUIET, IDLE_WAKE } from "./hub-sleep.mjs";
import { IDLING_FILE } from "./wake-idle.mjs";

const now = () => Math.floor(Date.now() / 1000);

/**
 * hubd on a host that may hibernate, every agent idle for hours and
 * Telegram read: only GitHub is left to hold work.
 *
 * @param {{ column: string, files: Record<string, unknown>, held?: boolean }} planted
 *   the column of the board's two cards, more files in the company's root,
 *   and whether GitHub's pull requests are held back
 * @param {{ inTurn?: string, hibernate?: boolean, inhibit?: string, env?: Record<string, string> }} [host]
 *   an employee in a turn, the setting, what `systemd-inhibit` runs, and more
 *   of hubd's environment
 */
async function idleCompany(
  { column, files, held = false },
  { inTurn, hibernate = true, inhibit = "", env = {} } = {},
) {
  /** @param {string} root */
  const request = (root) => path.join(root, "..", "sleep-request");
  const hubd = await startHubd(
    5000,
    ({ root }) => {
      const dir = path.join(root, "..");
      fs.writeFileSync(path.join(dir, "bin", "systemd-inhibit"), `#!/bin/sh\n${inhibit}\n`, {
        mode: 0o755,
      });
      fs.writeFileSync(path.join(dir, "state", "board-column"), column);
      if (held) {
        fs.writeFileSync(path.join(dir, "state", "pulls-hold"), "");
      }
      fs.writeFileSync(
        path.join(root, "company.json"),
        JSON.stringify({
          ...readJson(path.join(root, "company.json")),
          hibernate: hibernate ? { wakeMarginMinutes: 5 } : null,
        }),
      );
      const roster = path.join(root, "bus", "roster");
      fs.mkdirSync(roster, { recursive: true });
      for (const employee of Object.keys(readJson(path.join(root, "staff.json")).employees)) {
        fs.mkdirSync(path.join(root, "bus", employee), { recursive: true });
        if (employee !== inTurn) {
          fs.writeFileSync(
            path.join(root, "bus", employee, IDLING_FILE),
            String(Date.now() - 9 * 3_600_000),
          );
        }
        // Ahead, as is the poll below: nobody beats in this test.
        const entry = { employee, pid: 1, lastSeen: Date.now() + 600_000, state: "idle" };
        fs.writeFileSync(path.join(roster, `${employee}.json`), JSON.stringify(entry));
      }
      fs.mkdirSync(path.join(root, "link"), { recursive: true });
      fs.writeFileSync(path.join(root, "link", "polled.json"), JSON.stringify({ at: now() + 600 }));
      for (const [name, value] of Object.entries(files)) {
        fs.writeFileSync(path.join(root, name), JSON.stringify(value));
      }
    },
    ({ root }) => ({
      HUBD_SLEEP_REQUEST: request(root),
      // Short, so a read that failed is tried again within the test.
      HUBD_IDLE_RETRY_MS: "3000",
      ...env,
    }),
  );
  return {
    hubd,
    request: request(hubd.root),
    plan: path.join(hubd.root, "sleep-plan.json"),
    cycle: path.join(hubd.root, "idle-cycle.json"),
    /** The dashboard's line, "" for none. */
    line: () => {
      const file = path.join(hubd.root, "sleep-line.json");
      return fs.existsSync(file) ? String(readJson(file).line) : "";
    },
    /** How often hubd logged this reason. */
    logged: (/** @type {string} */ reason) =>
      hubd
        .stderr()
        .split("\n")
        .filter((line) => line === `hubd: sleep: ${reason}`).length,
    /** What the sidecar was told. */
    told: () => outboxEntries(hubd).map(({ message }) => message),
  };
}

/** An idle plan whose warning is over, and its cycle. */
function due() {
  const since = now() - IDLE_QUIET - 300;
  const sleepAt = now() - 1;
  const plan = {
    id: "e".repeat(32),
    reason: "idle",
    sleepAt,
    wakeAt: sleepAt + IDLE_WAKE,
    reset: null,
    since,
  };
  return {
    plan,
    files: {
      "idle-cycle.json": { since, agents: {}, sleptAt: null, wakeAt: null },
      "sleep-plan.json": plan,
    },
  };
}

/** A cycle whose sleep ended before this hubd started. */
const slept = () => ({
  since: now() - 8 * 3600,
  agents: {},
  sleptAt: now() - IDLE_WAKE - 60,
  wakeAt: now() - 60,
});

describe("hubd hibernating on an empty board (#6152)", () => {
  it("says which work it found after a wake, and ends the cycle", async () => {
    const at = await idleCompany({ column: "Ready", files: { "idle-cycle.json": slept() } });

    await until(
      () => at.told().some((m) => "operatorNotice" in m),
      "the notice",
      () => at.hubd.stderr(),
    );
    expect(at.told().find((m) => "operatorNotice" in m)?.operatorNotice).toMatch(
      /^Woke \d\d:\d\d: work found \(card #8\)$/,
    );
    expect(fs.existsSync(at.cycle)).toBe(false);
    expect(fs.existsSync(at.plan)).toBe(false);
  }, 30_000);

  it("asks again when the board was read after a wake but the pull requests were not (#6154)", async () => {
    const at = await idleCompany({
      column: "Ready",
      // Not a list: the read of the pull requests fails.
      files: { "idle-cycle.json": slept(), "../state/pulls.json": {} },
    });
    await until(
      () => at.line().endsWith("blocked: GitHub is not read yet (the pull requests)"),
      "the failed read",
      () => at.hubd.stderr(),
    );
    expect(fs.existsSync(at.cycle)).toBe(true);

    fs.rmSync(path.join(at.hubd.root, "..", "state", "pulls.json"));
    await until(
      () => !fs.existsSync(at.cycle),
      "the cycle to end",
      () => at.hubd.stderr(),
    );
    expect(at.told().some((m) => String(m.operatorNotice).includes("card #8"))).toBe(true);
  }, 40_000);

  it("serves agents between two reads while GitHub hangs (#6154)", async () => {
    const at = await idleCompany(
      { column: "Blocked", files: { "../state/pulls.json": {} } },
      // Over both the pause between decisions and the one after a failed read.
      { inTurn: "lead-dev", env: { HUBD_CHILD_TIMEOUT_MS: "11000" } },
    );
    const pulls = () => at.hubd.calls("api repos/Enteee/VibeWars/pulls?state=open");
    const trackers = () => at.hubd.calls("api repos/Enteee/VibeWars/issues?state=open&creator=");
    await until(
      () => at.line().endsWith("GitHub is not read yet (the pull requests)"),
      "the failed read",
      () => at.hubd.stderr(),
    );
    // Answered on a later pass: the reads of hubd's start are over.
    await at.hubd.request("lead-dev", "note", ["ls"]);
    const trackersBefore = trackers();

    const state = path.join(at.hubd.root, "..", "state");
    fs.writeFileSync(path.join(state, "pulls-hold"), "");
    await until(() => fs.existsSync(path.join(state, "pulls-held")), "a read that hangs");
    const pullsBefore = pulls();
    for (let count = 0; count < 5; count += 1) {
      await at.hubd.request("lead-dev", "note", ["ls"]);
    }
    expect(pulls()).toBe(pullsBefore);
    // Nothing more was asked after the read that failed.
    expect(trackers()).toBe(trackersBefore);
  }, 60_000);

  it("plans the next sleep when there is still no work, and drops it on a cancel", async () => {
    const cycle = slept();
    const at = await idleCompany({ column: "Blocked", files: { "idle-cycle.json": cycle } });

    await until(
      () => fs.existsSync(at.plan),
      "the plan",
      () => at.hubd.stderr(),
    );
    const plan = readJson(at.plan);
    expect(plan).toMatchObject({ reason: "idle", reset: null, since: cycle.since });
    expect(Number(plan.wakeAt) - Number(plan.sleepAt)).toBe(IDLE_WAKE);
    expect(readJson(at.cycle)).toEqual(cycle);
    await until(() => at.told().some((m) => m.sleepPlan === plan.id), "the plan's message");

    fs.writeFileSync(
      path.join(at.hubd.root, "link", "sleep-cancel.json"),
      JSON.stringify({ reset: null, until: now() + 3600 }),
    );
    await until(() => at.told().some((m) => m.sleepClosed === plan.id), "the plan to close");
    expect(at.told().find((m) => m.sleepClosed === plan.id)?.outcome).toBe("cancelled");
    expect(fs.existsSync(at.plan)).toBe(false);
    expect(fs.existsSync(at.cycle)).toBe(false);
    expect(fs.existsSync(at.request)).toBe(false);
  }, 40_000);

  it("asks for the sleep when the warning is over, with the cycle written down", async () => {
    const { plan, files } = due();
    const at = await idleCompany({ column: "Blocked", files });

    await until(
      () => at.told().some((m) => m.sleepClosed === plan.id),
      "the sleep",
      () => at.hubd.stderr(),
    );
    expect(at.told().find((m) => m.sleepClosed === plan.id)?.outcome).toBe("slept");
    expect(fs.readFileSync(at.request, "utf8")).toBe(`${String(plan.wakeAt)}\n`);
    expect(readJson(at.cycle)).toMatchObject({ since: plan.since, wakeAt: plan.wakeAt });
    expect(Number(readJson(at.cycle).sleptAt)).toBeGreaterThanOrEqual(plan.sleepAt);
  }, 30_000);

  it.each([
    {
      came: "a cancel",
      outcome: "cancelled",
      file: path.join("link", "sleep-cancel.json"),
      content: () => ({ reset: null, until: now() + 3600 }),
    },
    {
      came: "a message",
      outcome: "abandoned",
      file: path.join("bus", "lead-dev", "inbox.jsonl"),
      content: () => ({
        ts: Date.now(),
        from: "operator",
        kind: "human",
        text: "hello",
        topicId: null,
        messageId: 1,
        broadcast: false,
        nudge: null,
      }),
    },
  ])(
    "does not sleep over $came that comes while it reads GitHub",
    async ({ outcome, file, content }) => {
      const { plan, files } = due();
      const at = await idleCompany({ column: "Blocked", files, held: true });
      const state = path.join(at.hubd.root, "..", "state");
      await until(
        () => fs.existsSync(path.join(state, "pulls-held")),
        "the read",
        () => at.hubd.stderr(),
      );
      fs.writeFileSync(path.join(at.hubd.root, file), `${JSON.stringify(content())}\n`);
      fs.rmSync(path.join(state, "pulls-hold"));

      await until(
        () => at.told().some((m) => m.sleepClosed === plan.id),
        "the plan to close",
        () => at.hubd.stderr(),
      );
      expect(at.told().find((m) => m.sleepClosed === plan.id)?.outcome).toBe(outcome);
      expect(fs.existsSync(at.request)).toBe(false);
    },
    30_000,
  );

  it("starts the hold with an agent still in a turn, and says whom it waits for (#6154)", async () => {
    const at = await idleCompany({ column: "Blocked", files: {} }, { inTurn: "lead-dev" });
    await until(
      () => at.line().endsWith("waiting for lead-dev"),
      "the line",
      () => at.hubd.stderr(),
    );
    expect(at.line()).toMatch(/^sleep {4}quiet since \d\d:\d\d, waiting for lead-dev$/);
    expect(readJson(at.cycle)).toMatchObject({ agents: { "lead-dev": null }, sleptAt: null });

    fs.writeFileSync(path.join(at.hubd.root, "bus", "lead-dev", IDLING_FILE), String(Date.now()));
    await until(() => /, sleeps \d\d:\d\d$/.test(at.line()), "the turn to end");
    expect(at.logged("waiting for lead-dev")).toBe(1);
    expect(at.logged("quiet for under 30 minutes")).toBe(1);
  }, 40_000);

  it("names a blocker that is a guess, and logs it once (#6154)", async () => {
    const at = await idleCompany({ column: "Blocked", files: {} }, { inhibit: "exit 3" });
    const reason = "sleep inhibitors cannot be listed (status 3)";
    await until(
      () => at.line().endsWith(`, blocked: ${reason}`),
      "the line",
      () => at.hubd.stderr(),
    );
    // Two more decisions: the cycle stays, and the log says nothing new.
    await new Promise((resolve) => setTimeout(resolve, 22_000));
    expect(at.logged(reason)).toBe(1);
    expect(fs.existsSync(at.cycle)).toBe(true);
  }, 60_000);

  it("logs that hibernation is off, and shows no line (#6154)", async () => {
    const at = await idleCompany({ column: "Blocked", files: {} }, { hibernate: false });
    await until(
      () => at.logged("hibernation is off") === 1,
      "the log",
      () => at.hubd.stderr(),
    );
    expect(at.line()).toBe("");
    expect(fs.existsSync(at.cycle)).toBe(false);
  }, 30_000);
});
