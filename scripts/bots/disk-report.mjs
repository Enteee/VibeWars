/**
 * `.bots/disk-report.json` (#4884): what the last `clean.mjs` run found,
 * written by it and read by `company load`. Read, never computed on a
 * request: sizing `.bots` takes minutes.
 */

/**
 * @typedef {object} DiskReport
 * @property {number} at epoch milliseconds
 * @property {boolean} applied false for a dry run
 * @property {number} totalBytes `.bots` before the run's deletions
 * @property {number} freeBytes free on the disk holding `.bots`
 * @property {{ wt: number, git: number, other: number }} byArea
 * @property {Record<string, number>} perWorktree bytes by employee id
 * @property {{ path: string, bytes: number, why: string }[]} removed
 * @property {{ path: string, why: string }[]} kept
 * @property {{ path: string, bytes: number }[]} large
 */

/**
 * @param {unknown} value
 * @returns {value is Record<string, unknown>}
 */
function isRecord(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/**
 * @param {unknown} value
 * @returns {value is number}
 */
function isNum(value) {
  return typeof value === "number" && Number.isFinite(value);
}

/**
 * @param {unknown} value
 * @param {(item: Record<string, unknown>) => boolean} ok
 * @returns {boolean}
 */
function listOf(value, ok) {
  return Array.isArray(value) && value.every((item) => isRecord(item) && ok(item));
}

/**
 * The report, or null when it is not the current shape. Nothing is repaired:
 * `company load` then says no clean run has been seen.
 *
 * @param {unknown} value
 * @returns {DiskReport | null}
 */
export function parseDiskReport(value) {
  if (!isRecord(value)) {
    return null;
  }
  const { at, applied, totalBytes, freeBytes, byArea, perWorktree, removed, kept, large } = value;
  if (
    !isNum(at) ||
    typeof applied !== "boolean" ||
    !isNum(totalBytes) ||
    !isNum(freeBytes) ||
    !isRecord(byArea) ||
    !isNum(byArea.wt) ||
    !isNum(byArea.git) ||
    !isNum(byArea.other) ||
    !isRecord(perWorktree) ||
    !Object.values(perWorktree).every(isNum) ||
    !listOf(
      removed,
      (r) => typeof r.path === "string" && isNum(r.bytes) && typeof r.why === "string",
    ) ||
    !listOf(kept, (k) => typeof k.path === "string" && typeof k.why === "string") ||
    !listOf(large, (l) => typeof l.path === "string" && isNum(l.bytes))
  ) {
    return null;
  }
  return /** @type {DiskReport} */ (value);
}
