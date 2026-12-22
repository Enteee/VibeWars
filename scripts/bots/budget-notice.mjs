/**
 * The one word to the operator when the 7-day Claude budget is spent (#5724):
 * what to say, and whether this window has already been told. Pure; hubd
 * keeps the told window on disk.
 */

/**
 * @param {number} seconds unix seconds
 * @returns {string} `YYYY-MM-DD HH:MM UTC`
 */
function utc(seconds) {
  return `${new Date(seconds * 1000).toISOString().slice(0, 16).replace("T", " ")} UTC`;
}

/**
 * @param {{
 *   utilization: number | null,
 *   resetsAt: number | null,
 *   projectedAt: number | null,
 *   refused: boolean,
 *   now: number,
 *   told: string | null,
 * }} input the 7-day reading (fraction used, reset and projected run-out in
 *   unix seconds, null when missing), whether a hire was just refused for the
 *   projection, `now` in ms, and the window already told
 * @returns {{ text: string, window: string } | null} the message and the
 *   window to record, or null for nothing to say
 */
export function budgetOutNotice({ utilization, resetsAt, projectedAt, refused, now, told }) {
  const exhausted = utilization !== null && utilization >= 1;
  const projected = refused && projectedAt !== null;
  if (!exhausted && !projected) {
    return null;
  }
  const window = resetsAt === null ? new Date(now).toISOString().slice(0, 10) : utc(resetsAt);
  if (window === told) {
    return null;
  }
  const what = exhausted
    ? "exhausted"
    : `projected to run out at ${utc(/** @type {number} */ (projectedAt)).slice(-9)}`;
  const reset = resetsAt === null ? "" : ` Window resets ${window}.`;
  return { text: `7-day token budget ${what}; a reset is needed.${reset}`, window };
}
