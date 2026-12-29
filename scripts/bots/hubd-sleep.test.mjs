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
 */
async function idleCompany({ column, files, held = false }) {
  /** @param {string} root */
  const request = (root) => path.join(root, "..", "sleep-request");
  const hubd = await startHubd(
    5000,
    ({ root }) => {
      const dir = path.join(root, "..");
      fs.writeFileSync(path.join(dir, "bin", "systemd-inhibit"), "#!/bin/sh\n", { mode: 0o755 });
      fs.writeFileSync(path.join(dir, "state", "board-column"), column);
      if (held) {
        fs.writeFileSync(path.join(dir, "state", "pulls-hold"), "");
      }
      fs.writeFileSync(
        path.join(root, "company.json"),
        JSON.stringify({
          ...readJson(path.join(root, "company.json")),
          hibernate: { wakeMarginMinutes: 5 },
        }),
      );
      const roster = path.join(root, "bus", "roster");
      fs.mkdirSync(roster, { recursive: true });
      for (const employee of Object.keys(readJson(path.join(root, "staff.json")).employees)) {
        fs.mkdirSync(path.join(root, "bus", employee), { recursive: true });
        fs.writeFileSync(
          path.join(root, "bus", employee, IDLING_FILE),
          String(Date.now() - 9 * 3_600_000),
        );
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
    ({ root }) => ({ HUBD_SLEEP_REQUEST: request(root) }),
  );
  return {
    hubd,
    request: request(hubd.root),
    plan: path.join(hubd.root, "sleep-plan.json"),
    cycle: path.join(hubd.root, "idle-cycle.json"),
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
      "idle-cycle.json": { since, waiting: [], settled: {}, sleptAt: null, wakeAt: null },
      "sleep-plan.json": plan,
    },
  };
}

/** A cycle whose sleep ended before this hubd started. */
const slept = () => ({
  since: now() - 8 * 3600,
  waiting: [],
  settled: {},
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

  it("logs why it does not sleep once per change, and shows it to the dashboard (#6154)", async () => {
    const at = await idleCompany({ column: "Ready", files: {} });
    const shown = path.join(at.hubd.root, "hub", "sleep.json");
    const reason = "work found (card #8)";

    await until(
      () => fs.existsSync(shown) && String(readJson(shown).line).includes(reason),
      "the line",
      () => at.hubd.stderr(),
    );
    const logged = () => at.hubd.stderr().split(`hubd: sleep: ${reason}`).length - 1;
    const first = fs.statSync(shown).mtimeMs;
    await new Promise((resolve) => setTimeout(resolve, 12_000));
    expect(logged()).toBe(1);
    expect(fs.statSync(shown).mtimeMs).toBe(first);
  }, 40_000);

  it("keeps the decision of an early return too: hibernation off shows no line (#6154)", async () => {
    const hubd = await startHubd(5000);
    const shown = path.join(hubd.root, "hub", "sleep.json");

    await until(
      () => fs.existsSync(shown),
      "the line",
      () => hubd.stderr(),
    );
    expect(readJson(shown)).toEqual({ line: null });
    expect(hubd.stderr()).toContain("hubd: sleep: hibernation is off");
  }, 30_000);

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
});
