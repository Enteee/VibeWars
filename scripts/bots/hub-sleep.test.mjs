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
  sleepLine,
  wallClockJumped,
} from "./hub-sleep.mjs";
import { SLEEP_SCRIPT_TEXT } from "./hub-sleep-units.mjs";

const NOW = 1_000_000;
const RESET = NOW + 3 * 60 * 60;
const HELD = { who: "nix", why: "building" };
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
      ["an inhibitor", { inhibitors: [HELD] }],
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
const QUIET = { since: NOW - IDLE_QUIET, agents: {}, sleptAt: null, wakeAt: null };
/** A cycle whose last sleep has just ended on its alarm. */
const SLEPT = {
  since: NOW - 8 * 3600,
  agents: {},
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
      cycle: { since: NOW, agents: {}, sleptAt: null, wakeAt: null },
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
      ["an agent down", { agents: [agent({ state: "down" })] }, "developer@2 is not idle"],
      ["one being fired", { agents: [agent({ state: "firing" })] }, "developer@2 is not idle"],
      ["a busy runner", { runnersBusy: true }, "a CI runner has a job"],
      ["a pending reboot", { rebootPending: true }, "a reboot is pending"],
      ["an unknown runner", { runnersBusy: null }, "the runners' state is unknown"],
      ["an inhibitor", { inhibitors: [HELD] }, "a sleep inhibitor is held (nix: building)"],
      [
        "no list of inhibitors",
        { inhibitors: { error: "status 1" } },
        "sleep inhibitors cannot be listed (status 1)",
      ],
      ["no sidecar", { polledAt: NOW - IDLE_POLL_STALE - 1 }, "the Telegram sidecar is down"],
      [
        "an old board",
        { boardAt: NOW - IDLE_GITHUB_STALE - 1 },
        "GitHub is not read yet (the board)",
      ],
      ["no pull requests read", { pullsAt: 0 }, "GitHub is not read yet (the pull requests)"],
    ]),
  )("does not sleep with %s; the cycle goes on (#6154)", (_name, over, reason) => {
    expect(idleDecision(idleInput(over))).toMatchObject({
      kind: "none",
      reason,
      blocked: true,
      cycle: QUIET,
    });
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
    expect(idleDecision(idleInput({ ...woken, boardAt: NOW - 11, cards }))).toMatchObject({
      kind: "none",
      reason: "GitHub is not read yet (the board)",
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
      reason: "GitHub is not read yet (the board)",
    });
    expect(
      idleDecision(idleInput({ ...due, boardAt: IDLE_PLAN.sleepAt, pullsAt: IDLE_PLAN.sleepAt })),
    ).toMatchObject({
      kind: "sleep",
      wakeAt: IDLE_PLAN.wakeAt,
      cycle: { since: QUIET.since, sleptAt: IDLE_PLAN.sleepAt, wakeAt: IDLE_PLAN.wakeAt },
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

describe("starting the idle cycle while agents are in a turn (#6154)", () => {
  const MIN = 60;

  it("sleeps though seven staggered timer turns leave no instant with all idle", () => {
    // 9-minute turns every 50 minutes, one starting every 7: until the timers
    // are held, someone is always in a turn. A held timer starts none.
    const start = (/** @type {number} */ i) => NOW - 8 * MIN + i * 7 * MIN;
    /** @type {IdleInput["cycle"]} */
    let cycle = null;
    let planned = 0;
    let lastEnd = 0;
    for (let now = NOW; now < NOW + 2 * 3600 && planned === 0; now += 10) {
      const agents = Array.from({ length: 7 }, (_, i) => {
        // The two turns under way at NOW run to their end; the rest are held.
        const began = i < 2 ? start(i) : null;
        const end = began === null ? NOW - 3600 : began + 9 * MIN;
        const working = began !== null && now >= began && now < end;
        lastEnd = Math.max(lastEnd, end);
        return agent({
          employee: `a${String(i)}`,
          state: working ? "working" : "idle",
          since: end,
        });
      });
      const read = { boardAt: now, pullsAt: now, polledAt: now };
      const decision = idleDecision(idleInput({ now, agents, cycle, ...read }));
      if (now === NOW) {
        expect(decision.cycle).toMatchObject({ since: NOW, agents: { a0: null, a1: null } });
        expect(decision).toMatchObject({ reason: "waiting for a0, a1", blocked: true });
      }
      expect(decision.work).toBeNull();
      ({ cycle } = decision);
      planned = decision.kind === "plan" ? now : 0;
    }
    expect(cycle?.agents).toEqual({ a0: NOW + 1 * MIN, a1: lastEnd });
    expect(planned).toBe(lastEnd + IDLE_QUIET);
  });

  const WAITING = { ...QUIET, agents: { "developer@2": null } };

  it("lets a waiting agent finish, and counts its next turn as work", () => {
    const ended = NOW - 60;
    const settled = { ...QUIET, agents: { "developer@2": ended } };
    expect(
      idleDecision(idleInput({ cycle: WAITING, agents: [agent({ since: ended })] })),
    ).toMatchObject({ kind: "none", work: null, cycle: settled, blocked: false });
    for (const again of [agent({ state: "working" }), agent({ since: ended + 5 })]) {
      expect(idleDecision(idleInput({ cycle: settled, agents: [again] }))).toMatchObject({
        cycle: null,
        reason: "work found (developer@2 had a turn)",
      });
    }
  });

  it("ends the cycle for work a waiting agent makes, and for another's turn", () => {
    const working = agent({ state: "working" });
    const waiting = { cycle: WAITING, agents: [working] };
    expect(idleDecision(idleInput(waiting))).toMatchObject({
      reason: "waiting for developer@2",
      cycle: WAITING,
    });
    expect(idleDecision(idleInput({ ...waiting, pulls: [9] }))).toMatchObject({ cycle: null });
    const other = agent({ employee: "manager", role: "manager", state: "working" });
    expect(idleDecision(idleInput({ ...waiting, agents: [working, other] }))).toMatchObject({
      cycle: null,
      work: "manager had a turn",
    });
  });

  it("waits for one that is down or being fired, until it leaves the staff", () => {
    for (const state of /** @type {const} */ (["down", "firing"])) {
      const { cycle } = idleDecision(idleInput({ cycle: null, agents: [agent({ state })] }));
      expect(cycle?.agents).toEqual({ "developer@2": null });
    }
    const manager = agent({ employee: "manager", role: "manager" });
    expect(idleDecision(idleInput({ cycle: WAITING, agents: [manager] }))).toMatchObject({
      kind: "plan",
      cycle: QUIET,
    });
  });

  it("starts with a blocker held, but not before GitHub was read", () => {
    expect(idleDecision(idleInput({ cycle: null, runnersBusy: true }))).toMatchObject({
      reason: "a CI runner has a job",
      cycle: { since: NOW },
    });
    expect(idleDecision(idleInput({ cycle: null, pullsAt: 0 }))).toMatchObject({
      reason: "GitHub is not read yet (the pull requests)",
      cycle: null,
    });
  });
});

describe("sleepLine (#6154)", () => {
  /** Minutes after `NOW`, so that no time zone is in it. */
  const clock = (/** @type {number} */ at) => `T${String((at / 1000 - NOW) / 60)}`;
  const young = { ...QUIET, since: NOW - 600 };
  const none = { now: NOW, last: null, cycle: null, plan: null };
  const blocked = (/** @type {string} */ reason) => ({ reason, blocked: true });
  const quiet = { reason: "quiet for under 30 minutes", blocked: false };

  it.each([
    [none, "sleep    not decided yet"],
    [
      { ...none, last: blocked("work found (card #6154)") },
      "sleep    not counting: work found (card #6154)",
    ],
    [
      { ...none, last: blocked("waiting for manager, developer"), cycle: young },
      "sleep    quiet since T-10, waiting for manager, developer",
    ],
    [{ ...none, last: quiet, cycle: young }, "sleep    quiet since T-10, sleeps T25"],
    [
      { ...none, last: quiet, cycle: { ...young, agents: { developer: NOW - 300 } } },
      "sleep    quiet since T-5, sleeps T30",
    ],
    [
      { ...none, last: quiet, cycle: QUIET, plan: IDLE_PLAN },
      "sleep    quiet since T-30, sleeps T1",
    ],
    [
      { ...none, last: blocked("a CI runner has a job"), cycle: young },
      "sleep    quiet since T-10, blocked: a CI runner has a job",
    ],
    [{ ...none, last: quiet, cycle: SLEPT }, "idle cycle since T-480, next check T-1"],
    [
      { ...none, last: blocked("Telegram is not read yet"), cycle: SLEPT },
      "idle cycle since T-480, next check T-1, blocked: Telegram is not read yet",
    ],
  ])("says %j", (facts, line) => {
    expect(sleepLine(facts, clock)).toBe(line);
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
    for (const cycle of [QUIET, SLEPT]) {
      expect(parseIdleCycle(cycle)).toEqual(cycle);
    }
    expect(parseIdleCycle({ ...QUIET, agents: { developer: null, manager: 5 } })).not.toBeNull();
    expect(parseIdleCycle({ ...SLEPT, wakeAt: null })).toBeNull();
    expect(parseIdleCycle({ since: 1, sleptAt: null, wakeAt: null })).toBeNull();
    expect(parseIdleCycle({ ...QUIET, agents: { developer: "x" } })).toBeNull();
    expect(parseIdleCycle({ agents: {}, sleptAt: null, wakeAt: null })).toBeNull();
    expect(parseIdleCycle(null)).toBeNull();
  });

  it("names the inhibitors of sleep, and only those (#6154)", () => {
    const listing = [
      "NetworkManager  0    root   1201 NetworkManager  sleep                       NetworkManager needs to turn off networks block",
      "GNOME Shell     1000 player 2310 gnome-shell     shutdown:sleep:idle         Update running                            block",
      "Media Player    1000 player 2400 mpv             idle:handle-lid-switch      prevents sleep while playing              block",
      "",
    ].join("\n");
    expect(sleepInhibitors(listing)).toEqual([
      { who: "NetworkManager", why: "NetworkManager needs to turn off networks" },
      { who: "GNOME Shell", why: "Update running" },
    ]);
    // Not to be read, but it may hold off sleep.
    expect(sleepInhibitors("x sleep")).toEqual([{ who: "x sleep", why: "unknown" }]);
    expect(sleepInhibitors("")).toEqual([]);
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
