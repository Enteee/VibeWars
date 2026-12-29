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
 * idle sleep: only the quiet is being waited out.
 *
 * `agents` holds those that were in a turn when the cycle started (#6154):
 * `null` while the cycle waits for that turn to end, then when it ended.
 *
 * @typedef {{ since: number, agents: Record<string, number | null> } & (
 *   { sleptAt: number, wakeAt: number } | { sleptAt: null, wakeAt: null })} IdleCycle
 */

/**
 * Who holds off sleep and why, as they told systemd.
 *
 * @typedef {{ who: string, why: string }} Inhibitor
 */

/**
 * The inhibitors of sleep that are held, or why they cannot be listed.
 *
 * @typedef {readonly Inhibitor[] | { error: string }} Inhibitors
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
  const { since, agents, sleptAt, wakeAt } = /** @type {Record<string, unknown>} */ (value);
  if (
    typeof since !== "number" ||
    typeof agents !== "object" ||
    agents === null ||
    Array.isArray(agents) ||
    !Object.values(agents).every((at) => at === null || typeof at === "number")
  ) {
    return null;
  }
  const turns = /** @type {Record<string, number | null>} */ (agents);
  if (typeof sleptAt === "number" && typeof wakeAt === "number") {
    return { since, agents: turns, sleptAt, wakeAt };
  }
  return sleptAt === null && wakeAt === null ? { since, agents: turns, sleptAt, wakeAt } : null;
}

/** WHO UID USER PID COMM WHAT WHY MODE; WHO, COMM and WHY may hold spaces. */
const INHIBITOR_ROW =
  /^(.+?)\s+\d+\s+\S+\s+\d+\s+.+?\s+((?:(?:shutdown|sleep|idle|handle-[a-z-]+):)*(?:shutdown|sleep|idle|handle-[a-z-]+))\s+(.*?)\s*\S+$/;

/**
 * The inhibitors in `systemd-inhibit --list --mode=block --no-legend` that
 * hold off sleep: its WHAT column is a colon-separated list. A line of
 * another form that names sleep counts, whole.
 *
 * @param {string} listing
 * @returns {Inhibitor[]}
 */
export function sleepInhibitors(listing) {
  return listing.split("\n").flatMap((line) => {
    const row = INHIBITOR_ROW.exec(line.trim());
    if (row === null) {
      return /\bsleep\b/.test(line) ? [{ who: line.trim(), why: "unknown" }] : [];
    }
    const [, who = "", what = "", why = ""] = row;
    return what.split(":").includes("sleep") ? [{ who, why }] : [];
  });
}

/**
 * Why the host itself is not to be put to sleep, if so.
 *
 * @param {Pick<SleepInput, "runnersBusy" | "rebootPending" | "inhibitors">} host
 * @returns {string | null}
 */
function hostBlocker({ runnersBusy, rebootPending, inhibitors }) {
  if (runnersBusy === null) {
    return "the runners' state is unknown";
  }
  if (runnersBusy) {
    return "a CI runner has a job";
  }
  if (rebootPending) {
    return "a reboot is pending";
  }
  if ("error" in inhibitors) {
    return `sleep inhibitors cannot be listed (${inhibitors.error})`;
  }
  const [held] = inhibitors;
  return held === undefined ? null : `a sleep inhibitor is held (${held.who}: ${held.why})`;
}

/**
 * @typedef {object} SleepInput
 * @property {number} now unix seconds
 * @property {{ wakeMarginMinutes: number } | null} hibernate
 * @property {{ employee: string, until: number | null }[]} pauses one per
 *   employee; `until` is `null` for one not paused or with an unknown reset
 * @property {boolean | null} runnersBusy null when it is not known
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
function assess(input) {
  const { now, hibernate, pauses, plan } = input;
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
  return { reset, blocker: hostBlocker(input) };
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
 * @property {number} pullsAt when the pull requests were
 * @property {number} polledAt when the sidecar last had an answer from Telegram
 * @property {number} wokeAt when the host last woke, or hubd started
 * @property {boolean | null} runnersBusy null when it is not known
 * @property {boolean} rebootPending
 * @property {Inhibitors} inhibitors
 * @property {SleepCancel | null} cancel
 * @property {IdleCycle | null} cycle
 * @property {IdlePlan | null} plan
 */

/** A card in one of these is work; Blocked waits on something outside the company. */
export const WORK_COLUMNS = ["Backlog", "Ready", "In Progress", "In Review", "QA"];

/** How the blocker reads while turns from before the cycle go on. */
const WAITING_FOR = "waiting for ";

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
  if (cycle === null) {
    return null;
  }
  // Mail and cards wake an agent within seconds: hubd may see only its turn.
  // One that was in a turn at the start may finish it (#6154).
  const busy = agents.find(({ employee, state, since }) => {
    const ended = cycle.agents[employee];
    return (
      ended !== null &&
      (state === "working" || (state === "idle" && since > (ended ?? cycle.since)))
    );
  });
  return busy === undefined ? null : `${busy.employee} had a turn`;
}

/**
 * The cycle with the turns that ended since the last look, or a new one.
 *
 * @param {IdleInput} input
 * @returns {IdleCycle}
 */
function followCycle({ now, agents, cycle }) {
  if (cycle === null) {
    const inTurn = agents.filter((agent) => agent.state !== "idle");
    return {
      since: now,
      agents: Object.fromEntries(inTurn.map(({ employee }) => [employee, null])),
      sleptAt: null,
      wakeAt: null,
    };
  }
  const turns = agents.flatMap(({ employee, state, since }) => {
    const ended = cycle.agents[employee];
    if (ended === undefined) {
      return [];
    }
    const at = ended === null && state === "idle" ? Math.max(since, cycle.since) : ended;
    return [/** @type {const} */ ([employee, at])];
  });
  return { ...cycle, agents: Object.fromEntries(turns) };
}

/**
 * Since when the company is quiet: the cycle's start, or the end of the last
 * turn that was still running then.
 *
 * @param {IdleCycle} cycle
 * @returns {number}
 */
function quietSince({ since, agents }) {
  return Math.max(since, ...Object.values(agents).map((at) => at ?? since));
}

/**
 * @param {IdleInput} input
 * @param {number} after unix seconds
 * @returns {string | null} which half of GitHub was not read since, if one was not
 */
function gitHubUnread({ boardAt, pullsAt }, after) {
  if (boardAt >= after && pullsAt >= after) {
    return null;
  }
  return `GitHub is not read yet (${boardAt < after ? "the board" : "the pull requests"})`;
}

/**
 * @param {IdleInput} input
 * @param {IdleCycle} cycle
 * @returns {string | null} why not to sleep though there is no work
 */
function idleBlocker(input, cycle) {
  const { now, agents, polledAt, wokeAt, plan } = input;
  if (agents.length === 0) {
    return "no agents";
  }
  const host = hostBlocker(input);
  if (host !== null) {
    return host;
  }
  if (now - polledAt > IDLE_POLL_STALE && now - wokeAt > IDLE_POLL_STALE) {
    return "the Telegram sidecar is down";
  }
  if (polledAt < wokeAt) {
    return "Telegram is not read yet";
  }
  // The warning gave time for new work: look once more before going down.
  const due = plan !== null && now >= plan.sleepAt ? plan.sleepAt : 0;
  const unread = gitHubUnread(input, Math.max(wokeAt, due, now - IDLE_GITHUB_STALE));
  if (unread !== null) {
    return unread;
  }
  const waiting = Object.keys(cycle.agents).filter((employee) => cycle.agents[employee] === null);
  if (waiting.length > 0) {
    return `${WAITING_FOR}${waiting.join(", ")}`;
  }
  const awake = agents.find((agent) => agent.state !== "idle");
  return awake === undefined ? null : `${awake.employee} is not idle`;
}

/**
 * What hubd does about hibernating a company with no work (#6152), and the
 * idle cycle from here on. Only work, a cancel and the setting end a cycle:
 * a blocker holds off the plan alone (#6154). `work` is what was found, if
 * any; `blocked` says that `reason` keeps the host up.
 *
 * @param {IdleInput} input
 * @returns {{ cycle: IdleCycle | null, work: string | null, blocked: boolean } & (
 *   { kind: "none" | "abandon", reason: string }
 *   | { kind: "plan", reason: string, sleepAt: number, wakeAt: number, since: number }
 *   | { kind: "sleep", reason: string, wakeAt: number })}
 */
export function idleDecision(input) {
  const { now, cancel, plan, wokeAt } = input;
  const cancelled = cancel !== null && cancel.reset === null && now < cancel.until;
  const work = workFound(input);
  /** @type {string | null} */
  let ended = work === null ? null : `work found (${work})`;
  if (!input.hibernate) {
    ended = "hibernation is off";
  } else if (cancelled) {
    ended = "cancelled";
  } else if (work === null && input.cycle === null) {
    // No card and no pull request is known only once both were read.
    ended = gitHubUnread(input, wokeAt);
  }
  const cycle = ended === null ? followCycle(input) : null;
  const reason = cycle === null ? ended : idleBlocker(input, cycle);
  if (reason !== null || cycle === null) {
    const kind = plan === null ? "none" : "abandon";
    return { kind, reason: reason ?? "", cycle, work, blocked: true };
  }
  const go = { cycle, work, blocked: false };
  if (plan !== null) {
    return now >= plan.sleepAt
      ? {
          ...go,
          kind: "sleep",
          reason: "going to sleep",
          wakeAt: plan.wakeAt,
          cycle: { ...cycle, sleptAt: now, wakeAt: plan.wakeAt },
        }
      : { ...go, kind: "none", reason: "waiting out the warning" };
  }
  if (cycle.sleptAt !== null && wokeAt < cycle.sleptAt && now < cycle.wakeAt) {
    return { ...go, kind: "none", reason: "already asked for this sleep" };
  }
  if (cycle.sleptAt === null && now - quietSince(cycle) < IDLE_QUIET) {
    return { ...go, kind: "none", reason: "quiet for under 30 minutes" };
  }
  const sleepAt = now + SLEEP_WARNING;
  return {
    ...go,
    kind: "plan",
    reason: "sleep planned",
    sleepAt,
    wakeAt: sleepAt + IDLE_WAKE,
    since: cycle.since,
  };
}

/**
 * @typedef {object} SleepFacts
 * @property {number} now unix seconds
 * @property {{ reason: string, blocked: boolean } | null} last hubd's last
 *   decision, null before its first
 * @property {IdleCycle | null} cycle
 * @property {IdlePlan | null} plan
 */

/**
 * What keeps the host up, or when it sleeps (#6154): the line of
 * `company load` and the dashboard.
 *
 * @param {SleepFacts} facts
 * @param {(at: number) => string} clock a time in ms as `HH:MM`
 * @returns {string}
 */
export function sleepLine({ now, last, cycle, plan }, clock) {
  /** @param {number} at unix seconds */
  const hm = (at) => clock(at * 1000);
  const blocked = last?.blocked === true ? `, blocked: ${last.reason}` : "";
  if (typeof cycle?.wakeAt === "number") {
    return `idle cycle since ${hm(cycle.since)}, next check ${hm(cycle.wakeAt)}${blocked}`;
  }
  if (last === null) {
    return "sleep    not decided yet";
  }
  if (cycle === null) {
    return `sleep    not counting: ${last.reason}`;
  }
  const quiet = quietSince(cycle);
  let next = blocked;
  if (last.blocked && last.reason.startsWith(WAITING_FOR)) {
    next = `, ${last.reason}`;
  } else if (!last.blocked) {
    next = `, sleeps ${hm(plan?.sleepAt ?? Math.max(quiet + IDLE_QUIET, now) + SLEEP_WARNING)}`;
  }
  return `sleep    quiet since ${hm(quiet)}${next}`;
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
