/**
 * Hibernating the company host while every agent waits out Claude's usage
 * limit (#2794), or while there is no work (#6152, ADR-0072): the decisions
 * hubd acts on, and the shapes it reads.
 *
 * An agent's loop holds `<state>/limit-pause` for as long as its limit pause
 * lasts, with the wall-clock reset in it; that file and not `limited-until`
 * or `usage-limit.json`, which outlive the limit. Before sleeping hubd
 * writes `sleep-plan.json`, the sidecar posts it with a Cancel button, and a
 * press comes back as `link/sleep-cancel.json`.
 *
 * With no work hubd keeps `idle-cycle.json`, which holds the agents' timers
 * and the nudges, and sleeps `IDLE_WAKE` at a time to look for work.
 *
 * Pure functions only, so the decisions are tested without a machine to
 * hibernate.
 */

/** A shorter pause than this is not worth a hibernate cycle, in seconds. */
export const SLEEP_THRESHOLD = 60 * 60;
/** How long the operator has to cancel, in seconds. */
export const SLEEP_WARNING = 5 * 60;
/**
 * The wake alarm must be at least this far off when the machine goes down,
 * in seconds: writing the image takes time, and an alarm that passes before
 * power-off never wakes it.
 */
export const MIN_SLEEP = 15 * 60;
/**
 * The nearest wake time the root oneshot accepts, in seconds: a little under
 * `MIN_SLEEP`, as hubd can plan right at it and the oneshot runs moments later.
 */
export const MIN_WAKE = MIN_SLEEP - 60;
/** Wake this long before the reset when `company.json` says no other, in minutes. */
export const DEFAULT_WAKE_MARGIN = 5;
/** The furthest ahead the root oneshot accepts a wake time, in seconds. */
export const MAX_SLEEP = 7 * 24 * 60 * 60 + 60 * 60;
/** The company must have had no work for this long before an idle sleep (#6152), in seconds. */
export const IDLE_QUIET = 30 * 60;
/** An idle sleep wakes this long after it began, to check for work, in seconds. */
export const IDLE_WAKE = 6 * 60 * 60;
/** How long a cancelled idle sleep holds, in seconds. */
export const IDLE_CANCEL_HOLD = 6 * 60 * 60;
/** What GitHub said longer ago than this is not known, in seconds. */
export const IDLE_GITHUB_STALE = 15 * 60;
/** A sidecar with no `getUpdates` answer for this long is down, in seconds. */
export const IDLE_POLL_STALE = 3 * 60;
/** A wall clock that moved this much between two looks was asleep, in ms. */
export const WAKE_JUMP_MS = 2 * 60_000;
/** A daemon that exits this soon after a wake is no crash, in ms. */
export const AFTER_WAKE_MS = 60_000;

/**
 * `company.json`'s `hibernate`: `null`, missing and malformed all mean off.
 *
 * @param {unknown} config the parsed file
 * @returns {{ wakeMarginMinutes: number } | null}
 */
export function hibernateSetting(config) {
  const value =
    typeof config === "object" && config !== null
      ? /** @type {Record<string, unknown>} */ (config).hibernate
      : null;
  if (typeof value !== "object" || value === null) {
    return null;
  }
  const { wakeMarginMinutes } = /** @type {Record<string, unknown>} */ (value);
  return validMargin(wakeMarginMinutes) ? { wakeMarginMinutes } : null;
}

/**
 * @param {unknown} minutes
 * @returns {minutes is number}
 */
export function validMargin(minutes) {
  return typeof minutes === "number" && Number.isInteger(minutes) && minutes >= 1 && minutes <= 60;
}

/**
 * The text of `<state>/limit-pause`; `null` when the reset is not known.
 *
 * @param {string} text
 * @returns {number | null} unix seconds
 */
export function parseLimitPause(text) {
  const trimmed = text.trim();
  const until = Number(trimmed);
  return /^\d+$/.test(trimmed) && until > 0 ? until : null;
}

/**
 * @typedef {{ id: string, reason: "limit", sleepAt: number, wakeAt: number, reset: number }} LimitPlan
 * @typedef {{ id: string, reason: "idle", sleepAt: number, wakeAt: number, reset: null, since: number }} IdlePlan
 *   `since`: when the company was first seen without work
 * @typedef {LimitPlan | IdlePlan} SleepPlan every time in unix seconds
 */

/**
 * @typedef {{ reset: number | null, until: number }} SleepCancel
 */

/**
 * `idle-cycle.json` (#6152): there while the company has no work, and agent
 * timers and nudges are held. The sleep times are `null` until the first
 * idle sleep: only the quiet is being waited out. `waiting` are the
 * employees who were not idle when it started, or since (#6154): their turn
 * is not work. `settled` says when each of them left `waiting`.
 *
 * @typedef {{ since: number, waiting: string[], settled: Record<string, number> }
 *   & ({ sleptAt: number, wakeAt: number } | { sleptAt: null, wakeAt: null })} IdleCycle
 *
 * A held inhibitor of sleep, or why they cannot be listed.
 *
 * @typedef {{ who: string, why: string }[] | { failed: string }} Inhibitors
 */

/**
 * @param {unknown} value
 * @returns {value is string}
 */
export function isSleepId(value) {
  return typeof value === "string" && /^[0-9a-f]{32}$/.test(value);
}

/**
 * `sleep-plan.json`, or `null` if it is not one.
 *
 * @param {unknown} value
 * @returns {SleepPlan | null}
 */
export function parseSleepPlan(value) {
  if (typeof value !== "object" || value === null) {
    return null;
  }
  const { id, reason, sleepAt, wakeAt, reset, since } = /** @type {Record<string, unknown>} */ (
    value
  );
  if (!isSleepId(id) || typeof sleepAt !== "number" || typeof wakeAt !== "number") {
    return null;
  }
  if (reason === "limit" && typeof reset === "number") {
    return { id, reason, sleepAt, wakeAt, reset };
  }
  return reason === "idle" && reset === null && typeof since === "number"
    ? { id, reason, sleepAt, wakeAt, reset, since }
    : null;
}

/**
 * `link/sleep-cancel.json`, or `null` if it is not one. A `reset` of
 * `null` cancels idle sleeps; either holds until `until`.
 *
 * @param {unknown} value
 * @returns {SleepCancel | null}
 */
export function parseSleepCancel(value) {
  if (typeof value !== "object" || value === null) {
    return null;
  }
  const { reset, until } = /** @type {Record<string, unknown>} */ (value);
  return (typeof reset === "number" || reset === null) && typeof until === "number"
    ? { reset, until }
    : null;
}

/**
 * `idle-cycle.json`, or `null` if it is not one.
 *
 * @param {unknown} value
 * @returns {IdleCycle | null}
 */
export function parseIdleCycle(value) {
  if (typeof value !== "object" || value === null) {
    return null;
  }
  const { since, sleptAt, wakeAt, waiting, settled } = /** @type {Record<string, unknown>} */ (
    value
  );
  if (
    typeof since !== "number" ||
    !Array.isArray(waiting) ||
    !waiting.every((employee) => typeof employee === "string") ||
    typeof settled !== "object" ||
    settled === null ||
    !Object.values(settled).every((at) => typeof at === "number")
  ) {
    return null;
  }
  const rest = { since, waiting, settled: /** @type {Record<string, number>} */ (settled) };
  if (typeof sleptAt === "number" && typeof wakeAt === "number") {
    return { ...rest, sleptAt, wakeAt };
  }
  return sleptAt === null && wakeAt === null ? { ...rest, sleptAt, wakeAt } : null;
}

/**
 * The inhibitors in `systemd-inhibit --list --mode=block --no-legend` that
 * hold off sleep: its WHAT column is a colon-separated list. The columns are
 * WHO UID USER PID COMM WHAT WHY MODE; a row that does not split that way is
 * named whole rather than dropped.
 *
 * @param {string} listing
 * @returns {{ who: string, why: string }[]}
 */
export function sleepInhibitors(listing) {
  return listing
    .split("\n")
    .filter((line) => line.split(/\s+/).some((word) => /^([a-z-]+:)*sleep(:[a-z-]+)*$/.test(word)))
    .map((line) => {
      const row =
        /^(.*?)\s+\d+\s+\S+\s+\d+\s+.+?\s+(?:[a-z-]+:)*sleep(?::[a-z-]+)*\s+(.*?)\s+block\S*\s*$/.exec(
          line,
        );
      return { who: row?.[1] ?? line.trim(), why: row?.[2] ?? "" };
    });
}

/**
 * @param {Inhibitors} inhibitors
 * @returns {string | null} why they hold off sleep, if they do
 */
function inhibitorBlocker(inhibitors) {
  if (!Array.isArray(inhibitors)) {
    return `sleep inhibitors cannot be listed (${inhibitors.failed})`;
  }
  const first = inhibitors[0];
  return first === undefined ? null : `a sleep inhibitor is held (${first.who}: ${first.why})`;
}

/**
 * @param {boolean | null} runnersBusy `null`: no status to read
 * @returns {string | null}
 */
function runnerBlocker(runnersBusy) {
  if (runnersBusy === null) {
    return "the runners' state is unknown";
  }
  return runnersBusy ? "a CI runner has a job" : null;
}

/**
 * @typedef {object} SleepInput
 * @property {number} now unix seconds
 * @property {{ wakeMarginMinutes: number } | null} hibernate
 * @property {{ employee: string, until: number | null }[]} pauses one per
 *   employee; `until` is `null` for one not paused or with an unknown reset
 * @property {boolean | null} runnersBusy
 * @property {boolean} rebootPending
 * @property {Inhibitors} inhibitors
 * @property {SleepCancel | null} cancel
 * @property {number | null} sleptFor the reset a sleep was already carried out for
 * @property {LimitPlan | null} plan
 */

/**
 * @param {SleepInput} input
 * @returns {{ reset: number | null, blocker: string | null }} why not to sleep, if so
 */
function assess({ now, hibernate, pauses, runnersBusy, rebootPending, inhibitors, plan }) {
  const waiting = pauses.find((pause) => pause.until === null);
  const reset =
    pauses.length === 0 || waiting !== undefined
      ? null
      : Math.min(...pauses.map((pause) => pause.until ?? 0));
  /** @param {string} blocker */
  const blocked = (blocker) => ({ reset, blocker });
  if (hibernate === null) {
    return blocked("hibernation is off");
  }
  if (pauses.length === 0) {
    return blocked("no agents");
  }
  if (waiting !== undefined || reset === null) {
    return blocked(`${waiting?.employee ?? "an agent"} is not paused until a known reset`);
  }
  if (reset - now <= SLEEP_THRESHOLD) {
    return blocked("the reset is under an hour away");
  }
  // A new plan still has its warning to wait out.
  const nearest = MIN_SLEEP + (plan === null ? SLEEP_WARNING : 0);
  if (reset - hibernate.wakeMarginMinutes * 60 - now < nearest) {
    return blocked("the wake alarm would be too close");
  }
  if (reset - hibernate.wakeMarginMinutes * 60 - now > MAX_SLEEP) {
    return blocked("the reset is further away than the wake alarm may be set");
  }
  const runners = runnerBlocker(runnersBusy);
  if (runners !== null) {
    return blocked(runners);
  }
  if (rebootPending) {
    return blocked("a reboot is pending");
  }
  const inhibited = inhibitorBlocker(inhibitors);
  if (inhibited !== null) {
    return blocked(inhibited);
  }
  return { reset, blocker: null };
}

/**
 * What hubd does about hibernating now. An open plan is carried out at its
 * `sleepAt` only if nothing has changed since it was announced.
 *
 * @param {SleepInput} input
 * @returns {{ kind: "none" | "abandon", reason: string, wakeAt: null }
 *   | { kind: "plan", reason: string, wakeAt: number, sleepAt: number, reset: number }
 *   | { kind: "sleep", reason: string, wakeAt: number }}
 */
export function sleepDecision(input) {
  const { now, hibernate, cancel, plan, sleptFor } = input;
  const { reset, blocker } = assess(input);
  if (plan !== null) {
    /** @type {string | null} */
    let reason = blocker;
    if (cancel?.reset === plan.reset) {
      reason = "cancelled";
    } else if (reason === null && reset !== plan.reset) {
      reason = "the reset moved";
    }
    if (reason !== null) {
      return { kind: "abandon", reason, wakeAt: null };
    }
    return now >= plan.sleepAt
      ? { kind: "sleep", reason: "", wakeAt: plan.wakeAt }
      : { kind: "none", reason: "waiting out the warning", wakeAt: null };
  }
  if (blocker !== null || reset === null || hibernate === null) {
    return { kind: "none", reason: blocker ?? "", wakeAt: null };
  }
  if (cancel?.reset === reset) {
    return { kind: "none", reason: "cancelled for this reset", wakeAt: null };
  }
  if (sleptFor === reset) {
    return { kind: "none", reason: "already slept for this reset", wakeAt: null };
  }
  return {
    kind: "plan",
    reason: "",
    wakeAt: reset - hibernate.wakeMarginMinutes * 60,
    sleepAt: now + SLEEP_WARNING,
    reset,
  };
}

/**
 * @typedef {object} IdleInput
 * @property {number} now unix seconds, like every time here
 * @property {boolean} hibernate
 * @property {{ employee: string, role: string, state: "idle" | "working" | "down" | "firing",
 *   since: number, mail: boolean }[]} agents `since`: when an idle one went
 *   idle; `mail`: unread mail that would wake it
 * @property {{ number: number | null, column: string }[]} cards the board without release trackers
 * @property {number[]} pulls the open pull requests the company may see
 * @property {number} boardAt when the board was last read, 0 for never
 * @property {number} pullsAt when the pull requests were last read, 0 for never
 * @property {number} polledAt when the sidecar last had an answer from Telegram
 * @property {number} wokeAt when the host last woke, or hubd started
 * @property {boolean | null} runnersBusy
 * @property {boolean} rebootPending
 * @property {Inhibitors} inhibitors
 * @property {SleepCancel | null} cancel
 * @property {IdleCycle | null} cycle
 * @property {IdlePlan | null} plan
 */

/** A card in one of these is work; Blocked waits on something outside the company. */
const WORK_COLUMNS = ["Backlog", "Ready", "In Progress", "In Review", "QA"];

/**
 * The first work found, as the operator is told it, or `null`.
 *
 * @param {IdleInput} input
 * @returns {string | null}
 */
function workFound({ agents, cards, pulls, boardAt, pullsAt, wokeAt, cycle }) {
  // What GitHub said before the host slept is not what it says now.
  if (Math.min(boardAt, pullsAt) >= wokeAt) {
    const card = cards.find(({ column }) => WORK_COLUMNS.includes(column));
    if (card !== undefined) {
      return card.number === null ? "a draft card" : `card #${String(card.number)}`;
    }
    if (pulls[0] !== undefined) {
      return `PR #${String(pulls[0])}`;
    }
  }
  const mailed = agents.find((agent) => agent.mail);
  if (mailed !== undefined) {
    return `message for ${mailed.role}`;
  }
  // Before the cycle, a turn is not work: it may only be a timer's (#6154).
  if (cycle === null) {
    return null;
  }
  // Mail and cards wake an agent within seconds: hubd may see only its turn.
  const busy = agents.find(
    ({ employee, state, since }) =>
      !cycle.waiting.includes(employee) &&
      (state === "working" ||
        (state === "idle" && since > (cycle.settled[employee] ?? cycle.since))),
  );
  return busy === undefined ? null : `${busy.employee} had a turn`;
}

/**
 * What keeps the cycle from starting, or ends one that has not slept. An
 * agent that is not idle is not among these: see `agentBlocker`.
 *
 * @param {IdleInput} input
 * @returns {string | null} why not to sleep though there is no work
 */
function idleBlocker(input) {
  const { now, agents, boardAt, pullsAt, polledAt, wokeAt, plan } = input;
  if (agents.length === 0) {
    return "no agents";
  }
  const runners = runnerBlocker(input.runnersBusy);
  if (runners !== null) {
    return runners;
  }
  if (input.rebootPending) {
    return "a reboot is pending";
  }
  const inhibited = inhibitorBlocker(input.inhibitors);
  if (inhibited !== null) {
    return inhibited;
  }
  if (now - polledAt > IDLE_POLL_STALE && now - wokeAt > IDLE_POLL_STALE) {
    return "the Telegram sidecar is down";
  }
  if (polledAt < wokeAt) {
    return "Telegram is not read yet";
  }
  // The warning gave time for new work: look once more before going down.
  const due = plan !== null && now >= plan.sleepAt ? plan.sleepAt : 0;
  const oldest = Math.max(wokeAt, due, now - IDLE_GITHUB_STALE);
  const unread = [
    ...(boardAt < oldest ? ["the board"] : []),
    ...(pullsAt < oldest ? ["the pull requests"] : []),
  ];
  return unread.length === 0 ? null : `GitHub is not read yet (${unread.join(" and ")})`;
}

/**
 * What holds a plan off, though not the cycle: an agent that is not idle.
 *
 * @param {IdleInput["agents"]} agents
 * @param {string[]} waiting
 * @returns {string | null}
 */
function agentBlocker(agents, waiting) {
  const gone = agents.find(({ state }) => state === "down" || state === "firing");
  if (gone !== undefined) {
    return `${gone.employee} is not idle`;
  }
  return waiting.length === 0 ? null : `waiting for ${waiting.join(", ")}`;
}

/**
 * The cycle as of now: a new one waits for every agent that is not idle, and
 * one that is waited for leaves once it is, or once it is no longer staff.
 *
 * @param {IdleInput} input
 * @returns {IdleCycle}
 */
function settledCycle({ now, agents, cycle }) {
  if (cycle === null) {
    const waiting = agents.filter(({ state }) => state !== "idle").map(({ employee }) => employee);
    return { since: now, waiting, settled: {}, sleptAt: null, wakeAt: null };
  }
  const settled = { ...cycle.settled };
  const waiting = cycle.waiting.filter((employee) => {
    const found = agents.find((agent) => agent.employee === employee);
    if (found?.state === "idle") {
      settled[employee] = now;
    }
    return found !== undefined && found.state !== "idle";
  });
  return { ...cycle, waiting, settled };
}

/**
 * When the company went quiet: the cycle's start, or the last agent it
 * waited for going idle.
 *
 * @param {IdleCycle} cycle
 * @returns {number}
 */
export function quietSince(cycle) {
  return Math.max(cycle.since, ...Object.values(cycle.settled));
}

/**
 * What hubd does about hibernating a company with no work (#6152), and the
 * idle cycle from here on. `work` is what was found, if any.
 *
 * @param {IdleInput} input
 * @returns {{ cycle: IdleCycle | null, work: string | null } & (
 *   { kind: "none" | "abandon", reason: string }
 *   | { kind: "plan", reason: string, sleepAt: number, wakeAt: number, since: number }
 *   | { kind: "sleep", reason: string, wakeAt: number })}
 */
export function idleDecision(input) {
  const { now, cancel, plan, wokeAt } = input;
  const cancelled = cancel !== null && cancel.reset === null && now < cancel.until;
  const work = workFound(input);
  /** @type {string | null} */
  let blocker = work === null ? idleBlocker(input) : `work found (${work})`;
  if (!input.hibernate) {
    blocker = "hibernation is off";
  } else if (cancelled) {
    blocker = "cancelled";
  }
  const slept = input.cycle !== null && input.cycle.sleptAt !== null ? input.cycle : null;
  /** @type {IdleCycle | null} */
  let cycle = null;
  if (blocker === null) {
    cycle = settledCycle(input);
    blocker = agentBlocker(input.agents, cycle.waiting);
  } else if (input.hibernate && !cancelled && work === null) {
    // Once asleep, only work or the operator ends the cycle.
    cycle = slept;
  }
  if (blocker !== null || cycle === null) {
    return { kind: plan === null ? "none" : "abandon", reason: blocker ?? "", cycle, work };
  }
  if (plan !== null) {
    return now >= plan.sleepAt
      ? {
          kind: "sleep",
          reason: "",
          wakeAt: plan.wakeAt,
          cycle: { ...cycle, sleptAt: now, wakeAt: plan.wakeAt },
          work,
        }
      : { kind: "none", reason: "waiting out the warning", cycle, work };
  }
  if (slept !== null && wokeAt < slept.sleptAt && now < slept.wakeAt) {
    return { kind: "none", reason: "already asked for this sleep", cycle, work };
  }
  if (slept === null && now - quietSince(cycle) < IDLE_QUIET) {
    return { kind: "none", reason: "quiet for under 30 minutes", cycle, work };
  }
  const sleepAt = now + SLEEP_WARNING;
  return {
    kind: "plan",
    reason: "",
    sleepAt,
    wakeAt: sleepAt + IDLE_WAKE,
    since: cycle.since,
    cycle,
    work,
  };
}

/**
 * Did the machine sleep between two looks at the wall clock?
 *
 * @param {number} previous ms
 * @param {number} now ms
 * @returns {boolean}
 */
export function wallClockJumped(previous, now) {
  return now - previous > WAKE_JUMP_MS;
}

/**
 * Should an exit at `exitedAt` be left out of the crash-loop count?
 *
 * @param {number | null} wokeAt ms, the last wake seen
 * @param {number} exitedAt ms
 * @returns {boolean}
 */
export function exitedAfterWake(wokeAt, exitedAt) {
  return wokeAt !== null && exitedAt >= wokeAt && exitedAt - wokeAt <= AFTER_WAKE_MS;
}
