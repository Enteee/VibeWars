import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

import { describe, expect, it } from "vitest";

import {
  IDLE_CANCEL_HOLD,
  IDLE_GITHUB_STALE,
  IDLE_POLL_STALE,
  IDLE_QUIET,
  IDLE_WAKE,
  MAX_SLEEP,
  MIN_SLEEP,
  MIN_WAKE,
  SLEEP_THRESHOLD,
  SLEEP_WARNING,
  exitedAfterWake,
  hibernateSetting,
  idleDecision,
  parseIdleCycle,
  parseLimitPause,
  parseSleepCancel,
  parseSleepPlan,
  sleepDecision,
  sleepInhibitors,
  wallClockJumped,
} from "./hub-sleep.mjs";
import { SLEEP_SCRIPT_TEXT } from "./hub-sleep-units.mjs";

const NOW = 1_000_000;
const RESET = NOW + 3 * 60 * 60;
const PLAN = {
  id: "a".repeat(32),
  reason: /** @type {const} */ ("limit"),
  sleepAt: NOW + 60,
  wakeAt: RESET - 300,
  reset: RESET,
};

/** @param {Partial<import("./hub-sleep.mjs").SleepInput>} [over] */
function input(over = {}) {
  return {
    now: NOW,
    hibernate: { wakeMarginMinutes: 5 },
    pauses: [
      { employee: "manager", until: RESET },
      { employee: "developer", until: RESET + 600 },
    ],
    runnersBusy: false,
    rebootPending: false,
    inhibitors: [],
    cancel: null,
    sleptFor: null,
    plan: null,
    ...over,
  };
}

describe("sleepDecision (#2794)", () => {
  it("plans a sleep for the earliest reset, less the margin, after the warning", () => {
    expect(sleepDecision(input())).toEqual({
      kind: "plan",
      reason: "",
      wakeAt: RESET - 300,
      sleepAt: NOW + SLEEP_WARNING,
      reset: RESET,
    });
  });

  it("takes the margin from company.json", () => {
    const decision = sleepDecision(input({ hibernate: { wakeMarginMinutes: 20 } }));
    expect(decision.wakeAt).toBe(RESET - 1200);
  });

  it.each(
    /** @type {[string, Partial<import("./hub-sleep.mjs").SleepInput>][]} */ ([
      ["hibernation off", { hibernate: null }],
      ["no agents", { pauses: [] }],
      ["an agent not paused", { pauses: [{ employee: "qa", until: null }] }],
      [
        "one of several with no known reset",
        {
          pauses: [
            { employee: "manager", until: RESET },
            { employee: "qa", until: null },
          ],
        },
      ],
      [
        "a reset exactly at the threshold",
        { pauses: [{ employee: "m", until: NOW + SLEEP_THRESHOLD }] },
      ],
      ["a reset past the cap", { pauses: [{ employee: "m", until: NOW + MAX_SLEEP + 3600 }] }],
      ["a busy runner", { runnersBusy: true }],
      ["a pending reboot", { rebootPending: true }],
      ["an inhibitor", { inhibitors: [{ who: "a", why: "b" }] }],
      ["inhibitors it cannot list", { inhibitors: { failed: "exit 1" } }],
      ["a runners' state it does not know", { runnersBusy: null }],
      ["a cancel for this reset", { cancel: { reset: RESET, until: RESET } }],
      [
        "a sleep already carried out for this reset",
        { sleptFor: RESET, cancel: { reset: 1, until: 1 } },
      ],
      [
        "an alarm too close at margin 60",
        {
          hibernate: { wakeMarginMinutes: 60 },
          pauses: [{ employee: "m", until: NOW + 61 * 60 }],
        },
      ],
    ]),
  )("does not plan with %s", (_name, over) => {
    expect(sleepDecision(input(over)).kind).toBe("none");
  });

  it("plans just past the threshold, and when a cancel was for another reset", () => {
    expect(
      sleepDecision(input({ pauses: [{ employee: "m", until: NOW + SLEEP_THRESHOLD + 1 }] })).kind,
    ).toBe("plan");
    expect(sleepDecision(input({ cancel: { reset: RESET - 1, until: RESET - 1 } })).kind).toBe(
      "plan",
    );
  });

  it("keeps the alarm far enough off through the warning", () => {
    const margin = { hibernate: { wakeMarginMinutes: 60 } };
    const reset = NOW + 60 * 60 + MIN_SLEEP + SLEEP_WARNING;
    const pauses = [{ employee: "m", until: reset }];
    expect(sleepDecision(input({ ...margin, pauses })).kind).toBe("plan");
    expect(
      sleepDecision(input({ ...margin, pauses: [{ employee: "m", until: reset - 1 }] })).kind,
    ).toBe("none");
    const plan = { ...PLAN, sleepAt: NOW + SLEEP_WARNING, wakeAt: reset - 3600, reset };
    expect(sleepDecision(input({ ...margin, pauses, plan, now: plan.sleepAt })).kind).toBe("sleep");
    expect(sleepDecision(input({ ...margin, pauses, plan, now: plan.sleepAt + 1 })).kind).toBe(
      "abandon",
    );
  });

  it("waits out the warning, then sleeps", () => {
    expect(sleepDecision(input({ plan: PLAN })).kind).toBe("none");
    expect(sleepDecision(input({ plan: PLAN, now: PLAN.sleepAt }))).toEqual({
      kind: "sleep",
      reason: "",
      wakeAt: PLAN.wakeAt,
    });
  });

  it.each(
    /** @type {[string, Partial<import("./hub-sleep.mjs").SleepInput>, string][]} */ ([
      ["a cancel", { cancel: { reset: RESET, until: RESET } }, "cancelled"],
      ["a runner taking a job", { runnersBusy: true }, "a CI runner has a job"],
      ["hibernation turned off", { hibernate: null }, "hibernation is off"],
      ["a reset that moved", { pauses: [{ employee: "m", until: RESET + 60 }] }, "the reset moved"],
    ]),
  )("abandons a plan on %s", (_name, over, reason) => {
    expect(sleepDecision(input({ plan: PLAN, ...over }))).toEqual({
      kind: "abandon",
      reason,
      wakeAt: null,
    });
  });
});

/** Quiet for long enough, not slept yet. */
const QUIET = {
  since: NOW - IDLE_QUIET,
  waiting: [],
  settled: {},
  sleptAt: null,
  wakeAt: null,
};
/** A cycle whose last sleep has just ended on its alarm. */
const SLEPT = {
  ...QUIET,
  since: NOW - 8 * 3600,
  sleptAt: NOW - IDLE_WAKE - 60,
  wakeAt: NOW - 60,
};
const IDLE_PLAN = {
  id: "d".repeat(32),
  reason: /** @type {const} */ ("idle"),
  sleepAt: NOW + 60,
  wakeAt: NOW + 60 + IDLE_WAKE,
  reset: null,
  since: QUIET.since,
};

/**
 * @typedef {import("./hub-sleep.mjs").IdleInput} IdleInput
 * @typedef {IdleInput["agents"][number]} IdleAgent
 */

/**
 * @param {Partial<IdleAgent>} [over]
 * @returns {IdleAgent}
 */
const agent = (over = {}) => ({
  employee: "developer@2",
  role: "developer",
  state: "idle",
  since: NOW - 8 * 3600,
  mail: false,
  ...over,
});

/**
 * @param {Partial<IdleInput>} [over]
 * @returns {IdleInput}
 */
const idleInput = (over = {}) => ({
  now: NOW,
  hibernate: true,
  agents: [agent({ employee: "manager", role: "manager" }), agent()],
  cards: [{ number: 3, column: "Blocked" }],
  pulls: [],
  boardAt: NOW - 5,
  pullsAt: NOW - 5,
  polledAt: NOW - 5,
  wokeAt: NOW - 50_000,
  runnersBusy: false,
  rebootPending: false,
  inhibitors: [],
  cancel: null,
  cycle: QUIET,
  plan: null,
  ...over,
});

describe("idleDecision (#6152)", () => {
  it("starts the cycle when nothing blocks, and plans once it was quiet for 30 min", () => {
    const start = idleDecision(idleInput({ cycle: null }));
    expect(start).toMatchObject({
      kind: "none",
      cycle: { ...QUIET, since: NOW },
    });
    const young = { ...QUIET, since: QUIET.since + 1 };
    expect(idleDecision(idleInput({ cycle: young }))).toMatchObject({ kind: "none", cycle: young });
    expect(idleDecision(idleInput())).toMatchObject({
      kind: "plan",
      sleepAt: NOW + SLEEP_WARNING,
      wakeAt: NOW + SLEEP_WARNING + IDLE_WAKE,
      since: QUIET.since,
      cycle: QUIET,
    });
  });

  it.each(
    /** @type {[string, Partial<IdleInput>, string][]} */ ([
      ...["Backlog", "Ready", "In Progress", "In Review", "QA"].map((column) => [
        `a card in ${column}`,
        { cards: [{ number: 7, column }] },
        "card #7",
      ]),
      ["a draft card", { cards: [{ number: null, column: "Ready" }] }, "a draft card"],
      ["a pull request", { pulls: [9] }, "PR #9"],
      ["mail that wakes", { agents: [agent({ mail: true })] }, "message for developer"],
      ["an agent in a turn", { agents: [agent({ state: "working" })] }, "developer@2 had a turn"],
      ["a turn since", { agents: [agent({ since: NOW - 1 })] }, "developer@2 had a turn"],
    ]),
  )("finds work in %s, which ends the cycle, also one that slept", (_name, over, work) => {
    for (const cycle of [QUIET, SLEPT]) {
      const wokeAt = cycle === SLEPT ? NOW - 60 : 0;
      expect(idleDecision(idleInput({ cycle, wokeAt, ...over }))).toMatchObject({
        kind: "none",
        work,
        cycle: null,
      });
    }
    expect(idleDecision(idleInput({ plan: IDLE_PLAN, ...over }))).toMatchObject({
      kind: "abandon",
      reason: `work found (${work})`,
    });
  });

  it.each(
    /** @type {[string, Partial<IdleInput>, string][]} */ ([
      ["no agents", { agents: [] }, "no agents"],
      ["a busy runner", { runnersBusy: true }, "a CI runner has a job"],
      ["a pending reboot", { rebootPending: true }, "a reboot is pending"],
      [
        "an inhibitor",
        { inhibitors: [{ who: "gdm", why: "upgrading" }] },
        "a sleep inhibitor is held (gdm: upgrading)",
      ],
      [
        "inhibitors it cannot list",
        { inhibitors: { failed: "exit 1" } },
        "sleep inhibitors cannot be listed (exit 1)",
      ],
      ["a runners' state it does not know", { runnersBusy: null }, "the runners' state is unknown"],
      ["no sidecar", { polledAt: NOW - IDLE_POLL_STALE - 1 }, "the Telegram sidecar is down"],
      [
        "an old board",
        { boardAt: NOW - IDLE_GITHUB_STALE - 1 },
        "GitHub is not read yet (the board)",
      ],
      ["pull requests never read", { pullsAt: 0 }, "GitHub is not read yet (the pull requests)"],
      [
        "neither read",
        { boardAt: 0, pullsAt: 0 },
        "GitHub is not read yet (the board and the pull requests)",
      ],
    ]),
  )("does not sleep with %s; a cycle that slept goes on", (_name, over, reason) => {
    expect(idleDecision(idleInput(over))).toMatchObject({ kind: "none", reason, cycle: null });
    expect(idleDecision(idleInput({ plan: IDLE_PLAN, ...over }))).toMatchObject({
      kind: "abandon",
      reason,
    });
    expect(idleDecision(idleInput({ cycle: SLEPT, ...over }))).toMatchObject({
      kind: "none",
      cycle: SLEPT,
      work: null,
    });
  });

  it("plans again after a wake only once Telegram and GitHub were read since", () => {
    const wokeAt = NOW - 10.5;
    const woken = { cycle: SLEPT, wokeAt };
    expect(idleDecision(idleInput({ ...woken, polledAt: NOW - 11 }))).toMatchObject({
      kind: "none",
      reason: "Telegram is not read yet",
      cycle: SLEPT,
    });
    // Not work either: the card may be gone.
    const cards = [{ number: 7, column: "Ready" }];
    const stale = { boardAt: NOW - 11, pullsAt: NOW - 11 };
    expect(idleDecision(idleInput({ ...woken, ...stale, cards }))).toMatchObject({
      kind: "none",
      reason: "GitHub is not read yet (the board and the pull requests)",
      cycle: SLEPT,
      work: null,
    });
    expect(idleDecision(idleInput(woken))).toMatchObject({ kind: "plan", since: SLEPT.since });
  });

  it("waits out the warning, looks at GitHub once more, then sleeps", () => {
    const due = { plan: IDLE_PLAN, now: IDLE_PLAN.sleepAt, polledAt: IDLE_PLAN.sleepAt - 5 };
    expect(idleDecision(idleInput({ plan: IDLE_PLAN }))).toMatchObject({
      kind: "none",
      cycle: QUIET,
    });
    expect(idleDecision(idleInput(due))).toMatchObject({
      kind: "abandon",
      reason: "GitHub is not read yet (the board and the pull requests)",
    });
    const read = { boardAt: IDLE_PLAN.sleepAt, pullsAt: IDLE_PLAN.sleepAt };
    expect(idleDecision(idleInput({ ...due, ...read }))).toMatchObject({
      kind: "sleep",
      wakeAt: IDLE_PLAN.wakeAt,
      cycle: { ...QUIET, sleptAt: IDLE_PLAN.sleepAt, wakeAt: IDLE_PLAN.wakeAt },
    });
  });

  it("asks for a sleep once: again only after a wake, or past its alarm", () => {
    const cycle = { ...QUIET, sleptAt: NOW - 20, wakeAt: NOW - 20 + IDLE_WAKE };
    expect(idleDecision(idleInput({ cycle }))).toMatchObject({
      kind: "none",
      reason: "already asked for this sleep",
      cycle,
    });
    expect(idleDecision(idleInput({ cycle, wokeAt: NOW - 10 })).kind).toBe("plan");
    expect(idleDecision(idleInput({ cycle: SLEPT })).kind).toBe("plan");
  });

  it("holds a cancel until it runs out; one for a limit's reset is not its own", () => {
    const cancel = { reset: null, until: NOW + IDLE_CANCEL_HOLD };
    expect(idleDecision(idleInput({ plan: IDLE_PLAN, cancel }))).toMatchObject({
      kind: "abandon",
      reason: "cancelled",
      cycle: null,
    });
    expect(idleDecision(idleInput({ cycle: SLEPT, cancel }))).toMatchObject({
      kind: "none",
      cycle: null,
    });
    expect(idleDecision(idleInput({ cancel: { ...cancel, until: NOW } })).kind).toBe("plan");
    expect(idleDecision(idleInput({ cancel: { ...cancel, reset: RESET } })).kind).toBe("plan");
  });

  it("does nothing, and keeps no cycle, with hibernation off", () => {
    for (const cycle of [QUIET, SLEPT]) {
      expect(idleDecision(idleInput({ hibernate: false, cycle }))).toMatchObject({
        kind: "none",
        cycle: null,
      });
    }
  });
});

describe("idleDecision while agents are still in a turn (#6154)", () => {
  it.each(["down", "firing"])("starts the cycle with an agent %s, but plans no sleep", (state) => {
    const gone = agent({ state: /** @type {IdleAgent["state"]} */ (state) });
    const agents = [agent({ employee: "manager" }), gone];
    const start = idleDecision(idleInput({ agents, cycle: null }));
    expect(start).toMatchObject({
      reason: "developer@2 is not idle",
      cycle: { waiting: ["developer@2"] },
    });
    expect(idleDecision(idleInput({ agents, plan: IDLE_PLAN }))).toMatchObject({
      kind: "abandon",
      reason: "developer@2 is not idle",
      cycle: QUIET,
    });
  });

  it("waits for a turn without calling it work, and drops one that left the staff", () => {
    const cycle = { ...QUIET, waiting: ["developer@2", "fired"] };
    const working = idleDecision(idleInput({ cycle, agents: [agent({ state: "working" })] }));
    expect(working).toMatchObject({
      reason: "waiting for developer@2",
      work: null,
      cycle: { waiting: ["developer@2"] },
    });
    // Its own turn's end is not a turn since it left.
    const settled = idleDecision(
      idleInput({ cycle: working.cycle, agents: [agent({ since: NOW - 1 })] }),
    );
    expect(settled).toMatchObject({
      reason: "quiet for under 30 minutes",
      work: null,
      cycle: { waiting: [], settled: { "developer@2": NOW } },
    });
    for (const again of [{ state: "working" }, { since: NOW + 1 }]) {
      const agents = [agent(/** @type {Partial<IdleAgent>} */ (again))];
      expect(idleDecision(idleInput({ cycle: settled.cycle, agents }))).toMatchObject({
        work: "developer@2 had a turn",
        cycle: null,
      });
    }
  });

  it("sleeps 30 min after the last of seven staggered agents goes idle", () => {
    // 2026-12-29: 9 minute timer turns, staggered over 50, so never all idle.
    const names = Array.from({ length: 7 }, (_, i) => `agent${String(i)}`);
    const TURN = 9 * 60;
    const PERIOD = 50 * 60;
    /** Timers are held once there is a cycle, so only turns begun before run. */
    const at = (/** @type {number} */ now, /** @type {number | null} */ heldAt) =>
      names.map((employee, i) => {
        const offset = i * 7 * 60;
        const last = Math.min(now, heldAt ?? now);
        const start = offset + Math.floor((last - offset) / PERIOD) * PERIOD;
        const state = /** @type {const} */ (now < start + TURN ? "working" : "idle");
        return agent({ employee, state, since: state === "idle" ? start + TURN : 0 });
      });
    /** @type {IdleInput["cycle"]} */
    let cycle = null;
    let lastSettled = 0;
    let plannedAt = 0;
    const t0 = NOW;
    expect(at(t0, null).some(({ state }) => state === "working")).toBe(true);
    for (let now = t0; now < t0 + 2 * 3600 && plannedAt === 0; now += 30) {
      const decision = idleDecision(
        idleInput({
          now,
          agents: at(now, cycle?.since ?? null),
          cycle,
          boardAt: now,
          pullsAt: now,
          polledAt: now,
        }),
      );
      expect(decision.work).toBeNull();
      if (cycle !== null && cycle.waiting.length > 0 && decision.cycle?.waiting.length === 0) {
        lastSettled = now;
      }
      cycle = decision.cycle;
      expect(cycle?.since).toBe(t0);
      plannedAt = decision.kind === "plan" ? now : 0;
    }
    expect(lastSettled).toBeGreaterThan(t0);
    expect(plannedAt).toBe(lastSettled + IDLE_QUIET);
  });
});

describe("the shapes hubd reads (#2794)", () => {
  it("treats a missing or malformed hibernate as off", () => {
    expect(hibernateSetting({ hibernate: { wakeMarginMinutes: 7 } })).toEqual({
      wakeMarginMinutes: 7,
    });
    for (const config of [{}, null, { hibernate: null }, { hibernate: { wakeMarginMinutes: 0 } }]) {
      expect(hibernateSetting(config)).toBeNull();
    }
  });

  it("reads an empty limit-pause as an unknown reset", () => {
    expect(parseLimitPause("123\n")).toBe(123);
    expect(parseLimitPause("")).toBeNull();
    expect(parseLimitPause("soon")).toBeNull();
  });

  it("refuses a plan of another shape", () => {
    expect(parseSleepPlan(PLAN)).toEqual(PLAN);
    expect(parseSleepPlan({ ...PLAN, id: "x" })).toBeNull();
    expect(parseSleepPlan({ ...PLAN, wakeAt: "1" })).toBeNull();
    expect(parseSleepPlan({ ...PLAN, reason: undefined })).toBeNull();
    expect(parseSleepPlan({ ...PLAN, reset: null })).toBeNull();
    expect(parseSleepPlan(IDLE_PLAN)).toEqual(IDLE_PLAN);
    expect(parseSleepPlan({ ...IDLE_PLAN, since: undefined })).toBeNull();
    expect(parseSleepPlan({ ...IDLE_PLAN, reset: RESET })).toBeNull();
  });

  it("refuses a cancel or an idle cycle of another shape (#6152)", () => {
    for (const cancel of [
      { reset: null, until: 5 },
      { reset: 4, until: 5 },
    ]) {
      expect(parseSleepCancel(cancel)).toEqual(cancel);
    }
    expect(parseSleepCancel({ reset: 4 })).toBeNull();
    expect(parseSleepCancel({ until: 5 })).toBeNull();
    for (const cycle of [QUIET, SLEPT, { ...QUIET, waiting: ["a"], settled: { b: 1 } }]) {
      expect(parseIdleCycle(cycle)).toEqual(cycle);
    }
    expect(parseIdleCycle({ since: 1, sleptAt: null, wakeAt: null })).toBeNull();
    expect(parseIdleCycle({ ...QUIET, waiting: [1] })).toBeNull();
    expect(parseIdleCycle({ ...QUIET, settled: { a: "1" } })).toBeNull();
    expect(parseIdleCycle({ ...SLEPT, wakeAt: null })).toBeNull();
    expect(parseIdleCycle({ sleptAt: null, wakeAt: null })).toBeNull();
    expect(parseIdleCycle(null)).toBeNull();
  });

  it("names only inhibitors of sleep, by who and why", () => {
    const listing = [
      "gdm 0 root 1 x shutdown:sleep why block",
      "x 0 root 2 y idle:handle-lid-switch mentions sleep-ish things block",
      "",
    ].join("\n");
    expect(sleepInhibitors(listing)).toEqual([{ who: "gdm", why: "why" }]);
    const real = [
      "ModemManager                 0 root 1157 ModemManager    sleep ModemManager needs to reset devices block",
      "Unattended Upgrades Shutdown 0 root 1200 unattended-upgr shutdown:sleep Stop ongoing upgrades block",
    ].join("\n");
    expect(sleepInhibitors(real)).toEqual([
      { who: "ModemManager", why: "ModemManager needs to reset devices" },
      { who: "Unattended Upgrades Shutdown", why: "Stop ongoing upgrades" },
    ]);
  });
});

describe("waking (#2794)", () => {
  it("sees a jump of over two minutes", () => {
    expect(wallClockJumped(0, 120_000)).toBe(false);
    expect(wallClockJumped(0, 120_001)).toBe(true);
  });

  it("forgives an exit within 60 s of a wake only", () => {
    expect(exitedAfterWake(null, 1000)).toBe(false);
    expect(exitedAfterWake(1000, 61_000)).toBe(true);
    expect(exitedAfterWake(1000, 61_001)).toBe(false);
  });
});

describe("the root oneshot's check (#2794)", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "vibewars-sleep-"));
  const script = path.join(dir, "vibewars-sleep");
  fs.writeFileSync(script, SLEEP_SCRIPT_TEXT);

  /** @param {string} wake */
  const check = (wake) =>
    spawnSync("bash", ["-c", 'source "$1"; valid_wake "$2" 1000', "_", script, wake]).status;

  it("takes a future time within the cap", () => {
    expect(check(String(1000 + MIN_WAKE))).toBe(0);
    expect(check(String(1000 + IDLE_WAKE))).toBe(0);
    expect(check(String(1000 + MAX_SLEEP))).toBe(0);
  });

  it.each([
    ["the past", "999"],
    ["now", "1000"],
    ["one second ahead", "1001"],
    ["just under the floor", String(999 + MIN_WAKE)],
    ["over the cap", String(1001 + MAX_SLEEP)],
    ["empty", ""],
    ["not a number", "abc"],
    ["negative", "-5"],
    ["a command", "$(reboot)"],
    ["too long for arithmetic", "9".repeat(30)],
  ])("refuses %s", (_name, wake) => {
    expect(check(wake)).toBe(1);
  });

  /**
   * Run the oneshot on a request file, with the root commands stubbed.
   *
   * @param {(request: string) => void} write
   * @returns {string} what it did
   */
  const main = (write) => {
    const request = path.join(fs.mkdtempSync(path.join(dir, "run-")), "request");
    write(request);
    const stubs =
      'rtcwake() { echo "rtcwake $*"; }; systemctl() { echo "systemctl $*"; }; ' +
      'source "$1"; request="$2"; main';
    const { stdout } = spawnSync("bash", ["-c", stubs, "_", script, request], {
      encoding: "utf8",
    });
    expect(fs.existsSync(request)).toBe(false);
    return stdout;
  };

  it("sets the alarm and hibernates through systemd", () => {
    const wake = Math.floor(Date.now() / 1000) + 3600;
    expect(
      main((request) => {
        fs.writeFileSync(request, `${String(wake)}\n`);
      }),
    ).toBe(`rtcwake -m no -t ${String(wake)}\nsystemctl hibernate\n`);
  });

  it("does not follow a symlink, and does nothing with no request", () => {
    expect(
      main((request) => {
        fs.symlinkSync("/etc/passwd", request);
      }),
    ).toContain("refused");
    expect(
      main(() => {
        /* none */
      }),
    ).toBe("");
  });

  it("installs the one copy the NixOS module also reads", () => {
    expect(SLEEP_SCRIPT_TEXT).toBe(
      fs.readFileSync(new URL("./vibewars-sleep.sh", import.meta.url), "utf8"),
    );
    expect(
      fs.readFileSync(new URL("../../nix/nixos/vibewars-sleep.nix", import.meta.url), "utf8"),
    ).toContain("builtins.readFile ../../scripts/bots/vibewars-sleep.sh");
  });
});
