/**
 * `company load` (#747): what the manager's two-hourly staffing review is
 * decided on, as plain text. The manager cannot see the dashboard, which
 * runs on the host, so hubd answers with the dashboard's own numbers: the
 * board's queues, who is employed and what each is doing, and the tokens
 * each role spent. Pure: hubd gathers the facts (company-facts.mjs).
 */
import { formatCount } from "./claude-usage.mjs";
import { hhmm, staffNote } from "./dashboard-view.mjs";
import { IDLE_QUIET, quietSince, SLEEP_WARNING } from "./hub-sleep.mjs";
import { visible } from "./protocol.mjs";

/** The columns a staffing review weighs; Backlog and Done are not load. */
export const LOAD_COLUMNS = ["Ready", "In Progress", "In Review", "QA", "Blocked"];

/** @type {Record<import("./peek.mjs").PeekState, string>} */
const STATE_TEXT = { turn: "in turn", between: "between", limited: "usage limit" };

/**
 * @typedef {object} LoadFacts
 * @property {number} now epoch milliseconds
 * @property {readonly string[]} roles every role, in org-chart order
 * @property {{ cards: readonly { item: unknown }[] } | null} board hubd's copy, null before it has one
 * @property {import("./staff.mjs").Staff | null} staff null while `staff.json` is missing or malformed
 * @property {number | null} maxAgents null when `company.json` has none
 * @property {ReadonlySet<string>} live employees whose roster entry is fresh
 * @property {ReadonlySet<string>} idle live employees waiting in `tg wait`
 * @property {ReadonlyMap<string, number>} stale employees whose roster entry went stale, last seen
 * @property {readonly import("./peek.mjs").PeekRow[]} peek every employee's last turn state
 * @property {import("./claude-usage.mjs").UsageSummary | null} usage null with no usage logs
 * @property {import("./kpi.mjs").Kpis | null} kpis hubd's last KPI snapshot, null before its first
 * @property {import("./disk-report.mjs").DiskReport | null} disk the last `clean.mjs` report, null with none
 * @property {SleepFacts | null} sleep null with hibernation off
 */

/**
 * A duration as `0m`, `34m` or `2h10m`.
 *
 * @param {number} ms
 * @returns {string}
 */
function since(ms) {
  const minutes = Math.max(0, Math.floor(ms / 60_000));
  if (minutes < 60) {
    return `${String(minutes)}m`;
  }
  return `${String(Math.floor(minutes / 60))}h${String(minutes % 60).padStart(2, "0")}m`;
}

/**
 * Seconds as `45s`, `4m05s` or `1h20m`; `-` for none.
 *
 * @param {number | null} s
 * @returns {string}
 */
function secs(s) {
  if (s === null) {
    return "-";
  }
  if (s < 60) {
    return `${String(s)}s`;
  }
  if (s < 3600) {
    return `${String(Math.floor(s / 60))}m${String(s % 60).padStart(2, "0")}s`;
  }
  return since(s * 1000);
}

/**
 * The CI block (#1892): per workflow and runner kind, the jobs' wait for a
 * runner and their duration over 24 h, and whether every run's jobs were
 * read; then the host's load and free memory.
 *
 * @param {import("./kpi.mjs").Kpis | null} kpis
 * @returns {string[]}
 */
function ciLines(kpis) {
  if (kpis === null) {
    return ["CI      unknown (no KPI snapshot yet)"];
  }
  const jobs = kpis.ciJobs?.["24h"];
  const rows =
    jobs === undefined
      ? [`CI      unknown (${kpis.errors.ciJobs ?? "no jobs read"})`]
      : [
          `CI 24h  ${"workflow".padEnd(28)} ${"wait p50/p90".padStart(13)}  ${"run p50/p90".padStart(13)}  jobs`,
          ...jobs.workflows.map((row) =>
            [
              "        ",
              `${row.workflow} (${row.runner})`.padEnd(28),
              " ",
              `${secs(row.waitP50S)}/${secs(row.waitP90S)}`.padStart(13),
              "  ",
              `${secs(row.durationP50S)}/${secs(row.durationP90S)}`.padStart(13),
              "  ",
              String(row.count).padStart(4),
            ].join(""),
          ),
          ...(jobs.workflows.length === 0 ? ["        no completed jobs"] : []),
          ...(jobs.coverage.read < jobs.coverage.runs || jobs.coverage.partial > 0
            ? [
                `        a sample: jobs of ${String(jobs.coverage.read)}/${String(jobs.coverage.runs)} runs read, ${String(jobs.coverage.partial)} in part`,
              ]
            : []),
        ];
  const { machine } = kpis;
  const gib = (/** @type {number} */ bytes) => (bytes / 2 ** 30).toFixed(1);
  return [
    ...rows,
    machine === null
      ? `host    unknown (${kpis.errors.machine ?? "not read"})`
      : `host    ${String(machine.cpus)} CPUs  load ${[machine.load1, machine.load5, machine.load15].map((n) => n.toFixed(2)).join(" ")}  mem free ${gib(machine.memAvailableBytes)}/${gib(machine.memTotalBytes)} GiB`,
  ];
}

/**
 * `disk: .bots 49.1G (wt 41.0G, git 5.2G, other 2.9G) · free 120G · cleaned 6.3G 2h ago` (#4884).
 *
 * @param {import("./disk-report.mjs").DiskReport | null} disk
 * @param {number} now
 * @returns {string}
 */
function diskLine(disk, now) {
  if (disk === null) {
    return "disk: no clean run yet";
  }
  const g = (/** @type {number} */ bytes) => `${(bytes / 2 ** 30).toFixed(1)}G`;
  const freed = disk.removed.reduce((sum, r) => sum + r.bytes, 0);
  const last = disk.applied
    ? `cleaned ${g(freed)} ${since(now - disk.at)} ago`
    : `dry run ${since(now - disk.at)} ago would free ${g(freed)}`;
  const { wt, git, other } = disk.byArea;
  return `disk: .bots ${g(disk.totalBytes)} (wt ${g(wt)}, git ${g(git)}, other ${g(other)}) · free ${String(Math.floor(disk.freeBytes / 2 ** 30))}G · ${last}`;
}

/**
 * Cards per load column.
 *
 * @param {{ cards: readonly { item: unknown }[] }} board
 * @returns {Map<string, number>}
 */
function counts(board) {
  const found = new Map(LOAD_COLUMNS.map((column) => [column, 0]));
  for (const { item } of board.cards) {
    const status =
      typeof item === "object" && item !== null && "status" in item ? item.status : null;
    const count = typeof status === "string" ? found.get(status) : undefined;
    if (typeof status === "string" && count !== undefined) {
      found.set(status, count + 1);
    }
  }
  return found;
}

/**
 * What one employee is doing: fired, down or not running as the dashboard
 * says it, otherwise its last turn's state and how long since its last line.
 *
 * @param {string} id
 * @param {LoadFacts} facts
 * @param {import("./staff.mjs").Staff} staff
 * @returns {string}
 */
function activity(id, facts, staff) {
  const note = staffNote(id, facts, { staff, now: facts.now });
  if (note !== null) {
    return note;
  }
  const row = facts.peek.find((candidate) => candidate.employee === id);
  return row === undefined
    ? `${id} no turn yet`
    : `${id} ${STATE_TEXT[row.state]} ${since(facts.now - row.lastLineAt)}`;
}

/**
 * @typedef {object} SleepFacts
 * @property {import("./hub-sleep.mjs").IdleCycle | null} cycle null while the company has work (#6152)
 * @property {string} reason what hubd last decided, and why
 */

/** The reasons that are only the quiet being waited out. */
const COUNTING = new Set([
  "quiet for under 30 minutes",
  "waiting out the warning",
  "plan",
  "sleep",
]);

/**
 * Where the company is on its way to sleep, or what blocks it (#6154).
 *
 * @param {SleepFacts} sleep
 * @returns {string}
 */
export function sleepLine({ cycle, reason }) {
  if (cycle === null) {
    return `sleep    not counting: ${reason}`;
  }
  if (cycle.sleptAt !== null) {
    return `idle cycle since ${hhmm(cycle.since * 1000)}, next check ${hhmm(cycle.wakeAt * 1000)}`;
  }
  const quiet = quietSince(cycle);
  const head = `sleep    quiet since ${hhmm(quiet * 1000)}`;
  if (reason.startsWith("waiting for ")) {
    return `${head}, ${reason}`;
  }
  return COUNTING.has(reason)
    ? `${head}, sleeps ${hhmm((quiet + IDLE_QUIET + SLEEP_WARNING) * 1000)}`
    : `${head}, blocked: ${reason}`;
}

/**
 * The `company load` table, one string per line.
 *
 * @param {LoadFacts} facts
 * @returns {string[]}
 */
export function loadLines(facts) {
  const { staff, usage } = facts;
  const headcount =
    staff === null
      ? "staff unknown (no staff.json)"
      : `staff ${String(Object.keys(staff.employees).length)}/${facts.maxAgents === null ? "?" : String(facts.maxAgents)}`;
  const board =
    facts.board === null
      ? "board   unknown (hubd has no copy of the board yet)"
      : `board   ${[...counts(facts.board)].map(([column, n]) => `${column} ${String(n)}`).join("  ")}`;

  const rows = facts.roles.map((role) => {
    const mine =
      staff === null
        ? null
        : Object.keys(staff.employees)
            .filter((id) => staff.employees[id]?.role === role)
            .sort((a, b) => a.localeCompare(b, "en", { numeric: true }));
    return {
      role,
      n: mine === null ? "?" : String(mine.length),
      employees:
        mine === null || staff === null
          ? "unknown"
          : mine.length === 0
            ? "-"
            : mine.map((id) => activity(id, facts, staff)).join("; "),
      tokens: usage === null ? "?" : formatCount(usage.roles.get(role)?.output ?? 0),
    };
  });
  const header = "employees (state, last activity)";
  const width = Math.max(header.length, ...rows.map((row) => row.employees.length));
  return [
    `LOAD  as of ${hhmm(facts.now)}   ${headcount}`,
    board,
    `${"role".padEnd(16)} n  ${header.padEnd(width)}  tokens out 5h`,
    ...rows.map(({ role, n, employees, tokens }) =>
      `${role.padEnd(16)}${n.padStart(2)}  ${employees.padEnd(width)}  ${tokens.padStart(5)}`.trimEnd(),
    ),
    ...(usage === null ? ["tokens  unknown (no usage logs)"] : []),
    ...ciLines(facts.kpis),
    diskLine(facts.disk, facts.now),
    ...(facts.sleep === null ? [] : [sleepLine(facts.sleep)]),
  ].map(visible);
}
