/**
 * Which remote branches are safe to lose (#3533, #4507). Pure: hubd reads the
 * branches, their pull requests and the board, this decides, and hubd deletes.
 * Agents never delete a branch (`--delete-branch` stays refused), so work is
 * lost only by these rules and only from the remote. A `bot/*` branch the
 * rules select goes by itself; any other is only proposed to the operator.
 */

/** A bot branch with no PR and no commit for this many days goes; so does a closed PR's head. */
export const BRANCH_IDLE_DAYS = 7;

/** A card in one of these columns keeps its branches. */
export const ACTIVE_COLUMNS = ["Ready", "In Progress", "In Review", "QA", "Blocked"];

const DAY_MS = 24 * 60 * 60_000;

/**
 * @typedef {object} BranchPr
 * @property {number} number
 * @property {"OPEN" | "MERGED" | "CLOSED"} state
 * @property {number | null} closedAt ms since the epoch
 * @property {"head" | "base"} role which end of the PR this branch is
 * @property {number[]} closes the issues its description says it closes
 */

/**
 * @typedef {object} BranchRow
 * @property {string} name
 * @property {string} sha
 * @property {number} committedAt ms since the epoch
 * @property {boolean} inMain the tip is behind or identical to main
 * @property {BranchPr[]} prs
 */

/**
 * @typedef {object} Prune
 * @property {string} name
 * @property {string} sha
 * @property {string} rule `merged #N`, `closed #N 15d`, `in main` or `idle 21d`
 */

/**
 * @typedef {ReadonlyMap<number, string>} ActiveCards issue number to its column
 */

/**
 * What the rules select: `remove` goes by itself, `propose` is for the
 * operator to confirm.
 *
 * @param {readonly BranchRow[]} branches
 * @param {number} now ms since the epoch
 * @param {ActiveCards} active
 * @returns {{ remove: Prune[], propose: Prune[] }}
 */
export function branchesToPrune(branches, now, active) {
  /** @type {Prune[]} */
  const remove = [];
  /** @type {Prune[]} */
  const propose = [];
  for (const branch of branches) {
    const rule = keepReason(branch, active) === null ? ruleFor(branch, now) : null;
    if (rule !== null) {
      (branch.name.startsWith("bot/") ? remove : propose).push({
        name: branch.name,
        sha: branch.sha,
        rule,
      });
    }
  }
  return { remove, propose };
}

/**
 * Why a branch is never deleted, or `null`. These win over every rule that
 * deletes, for the sweep and for `hub branch delete` alike.
 *
 * @param {BranchRow} branch
 * @param {ActiveCards} active
 * @returns {string | null}
 */
export function keepReason(branch, active) {
  if (branch.name === "main" || branch.name === "gh-pages" || branch.name.startsWith("release/")) {
    return "a long-lived branch";
  }
  const open = branch.prs.find((pr) => pr.state === "OPEN");
  if (open !== undefined) {
    return `open PR ${String(open.number)}`;
  }
  const numbers = [
    ...branch.prs.flatMap((pr) => pr.closes),
    ...(branch.name.match(/(?<![0-9])[0-9]+(?![0-9])/g) ?? []).map(Number),
  ];
  for (const number of numbers) {
    const column = active.get(number);
    if (column !== undefined) {
      return `card #${String(number)} is in ${column}`;
    }
  }
  return null;
}

/**
 * @param {BranchRow} branch one no keep rule holds
 * @param {number} now
 * @returns {string | null} the rule that deletes it, or null to keep it
 */
function ruleFor(branch, now) {
  const merged = branch.prs.find((pr) => pr.state === "MERGED" && pr.role === "head");
  if (merged !== undefined) {
    return `merged #${String(merged.number)}`;
  }
  const closed = branch.prs.find(
    (pr) =>
      pr.state === "CLOSED" &&
      pr.role === "head" &&
      pr.closedAt !== null &&
      now - pr.closedAt > BRANCH_IDLE_DAYS * DAY_MS,
  );
  if (closed !== undefined && closed.closedAt !== null) {
    return `closed #${String(closed.number)} ${String(days(now - closed.closedAt))}d`;
  }
  if (branch.prs.length === 0 && branch.inMain) {
    return "in main";
  }
  if (branch.prs.length === 0 && now - branch.committedAt > BRANCH_IDLE_DAYS * DAY_MS) {
    return `idle ${String(days(now - branch.committedAt))}d`;
  }
  return null;
}

/** @param {number} ms */
function days(ms) {
  return Math.floor(ms / DAY_MS);
}

/**
 * The dry-run's lines, then the count.
 *
 * @param {readonly Prune[]} rows
 * @returns {string}
 */
export function formatPrune(rows) {
  const lines = rows.map((row) => `${row.name}  ${row.rule}`);
  return [...lines, `${String(rows.length)} branches would be pruned`].join("\n");
}

/**
 * hubd's one-line summary of a sweep.
 *
 * @param {{ deleted: readonly Prune[], kept: number }} sweep
 * @returns {string}
 */
export function formatSummary({ deleted, kept }) {
  const merged = deleted.filter((row) => row.rule.startsWith("merged")).length;
  return `pruned ${String(deleted.length)} branches (${String(merged)} merged, ${String(deleted.length - merged)} idle); kept ${String(kept)}`;
}

/**
 * A branch name as a URL path: each segment encoded, the slashes kept.
 *
 * @param {string} name
 * @returns {string}
 */
export function refPath(name) {
  return name.split("/").map(encodeURIComponent).join("/");
}

/**
 * Delete the chosen branches, one at a time. Just before each delete the ref
 * is read again: a tip that moved since the sweep read it is kept, and only a
 * confirmed "not found" counts as already gone. Anything else GitHub says
 * (rate limit, 5xx, network) stops the sweep: never delete on a guess. `record`
 * runs just before each remove, so the tip is on file before the branch goes.
 *
 * @param {readonly Prune[]} chosen
 * @param {{
 *   readRef: (name: string) => Promise<{ sha: string } | "gone" | "error">,
 *   remove: (name: string) => Promise<"deleted" | "gone" | "error">,
 *   record?: (row: Prune) => void,
 * }} github
 * @returns {Promise<{ deleted: Prune[], skipped: number, stoppedAt: string | null }>}
 */
export async function deleteBranches(chosen, github) {
  /** @type {Prune[]} */
  const deleted = [];
  let skipped = 0;
  for (const row of chosen) {
    const now = await github.readRef(row.name);
    if (now === "error") {
      return { deleted, skipped, stoppedAt: row.name };
    }
    if (now === "gone") {
      deleted.push(row);
      continue;
    }
    if (now.sha !== row.sha) {
      skipped += 1;
      continue;
    }
    github.record?.(row);
    const result = await github.remove(row.name);
    if (result === "error") {
      return { deleted, skipped, stoppedAt: row.name };
    }
    deleted.push(row);
  }
  return { deleted, skipped, stoppedAt: null };
}
