/**
 * The render bench's judgement (#3243): each map against the two
 * calibration windows that bracket it.
 */

/**
 * @typedef {object} Ceiling a map gated above `maxRatio` until its perf issue lands
 * @property {string} mapId
 * @property {number} ratio
 * @property {number} issue
 *
 * @typedef {object} MapRow
 * @property {string} mapId
 * @property {number} p50 ms
 * @property {number} before calibration window just before the map, ms
 * @property {number} after calibration window just after the map, ms
 *
 * @typedef {object} Verdict
 * @property {string} mapId
 * @property {number} base mean of the two windows around the map, ms
 * @property {number} ratio the map's p50 over `base`
 * @property {number} spread the two windows' gap over `base`
 * @property {Ceiling | undefined} ceiling the map's entry in the ceilings, if it has one
 * @property {string[]} failures why the run fails on the map's own numbers (a breach)
 * @property {string | undefined} noisy why the runner was too noisy to judge the map, if it was
 */

/**
 * How far under `maxRatio` a listed map must measure to fail as stale: a
 * map just under the default keeps its ceiling, as runner noise is ±10 % and long-hall
 * measured 2.99-3.45 against a 3.5 gate (#3255).
 */
export const STALE_MARGIN = 1.25;

/**
 * Each map carries the two calibration windows that bracket it. A bracket
 * whose windows differ by more than `maxSpread` of their mean is `noisy`: the
 * runner was too noisy to judge the map. A map over
 * `maxRatio` times its base fails too, when a ratio is set.
 *
 * @param {object} input
 * @param {readonly MapRow[]} input.maps in run order
 * @param {number | undefined} input.maxRatio
 * @param {number} input.maxSpread
 * @param {readonly Ceiling[]} [input.ceilings] maps gated at their own ratio. A listed map
 *   at or under `maxRatio / STALE_MARGIN` fails as stale: the reference map moves with the
 *   runner as the maps do, so a ratio that far under the default is the map's own (#3255).
 * @returns {Verdict[]}
 */
export function verdict({ maps, maxRatio, maxSpread, ceilings = [] }) {
  return maps.map((map) => {
    const { before, after } = map;
    const base = (before + after) / 2;
    const spread = Math.abs(before - after) / base;
    const ratio = map.p50 / base;
    /** @type {string[]} */
    const failures = [];
    const noisy =
      spread <= maxSpread
        ? undefined
        : `calibration unstable around ${map.mapId} (${before.toFixed(1)} ms, ${after.toFixed(1)} ms, spread ${(spread * 100).toFixed(0)} % > ${String(maxSpread * 100)} %): the runner is too noisy to judge`;
    const ceiling = ceilings.find((c) => c.mapId === map.mapId);
    if (maxRatio !== undefined) {
      const limit = ceiling?.ratio ?? maxRatio;
      if (!(ratio <= limit)) {
        failures.push(
          `${map.mapId}: p50 is ${ratio.toFixed(2)}× the calibration's, over ${String(limit)}×${ceiling === undefined ? "" : ` (ceiling, #${String(ceiling.issue)})`}`,
        );
      }
      const stale = maxRatio / STALE_MARGIN;
      if (ceiling !== undefined && ratio <= stale) {
        failures.push(
          `${map.mapId} is under ${stale.toFixed(2)}× (${String(maxRatio)}× / ${String(STALE_MARGIN)}): delete its BENCH_CEILINGS entry (#${String(ceiling.issue)})`,
        );
      }
    }
    return { mapId: map.mapId, base, ratio, spread, ceiling, failures, noisy };
  });
}

/**
 * The follow gate's flat baseline (#4879): the median of the flat's walked
 * p50s, once the last two agree within `spread` of their mean. One sample
 * is no baseline, and a flat that never holds still is `noisy`.
 *
 * @param {readonly number[]} samples  the flat's follow p50s, ms, in the order taken
 * @param {number} spread
 * @returns {{ p50: number } | { noisy: true }}
 */
export function flatBaseline(samples, spread) {
  const a = samples.at(-2);
  const b = samples.at(-1);
  if (a === undefined || b === undefined) {
    throw new Error("a flat baseline needs at least two samples");
  }
  if (Math.abs(a - b) / ((a + b) / 2) > spread) {
    return { noisy: true };
  }
  const sorted = [...samples].sort((x, y) => x - y);
  const mid = sorted.length >> 1;
  return {
    p50:
      sorted.length % 2 === 1
        ? (sorted[mid] ?? NaN)
        : ((sorted[mid - 1] ?? NaN) + (sorted[mid] ?? NaN)) / 2,
  };
}

/**
 * What `verdict()` and the follow gate fail for one map's rows, so a
 * re-measure never erases a failure those later judge (#5072).
 *
 * @param {object} input
 * @param {readonly MapRow[]} input.maps the map's still rows
 * @param {readonly { mapId: string, p50: number }[]} input.followed the map's walked rows
 * @param {number} input.flatP50 the settled flat baseline's walked p50
 * @param {number | undefined} input.maxRatio
 * @param {number | undefined} input.maxFollowRatio
 * @param {number} input.maxSpread
 * @param {readonly Ceiling[]} [input.ceilings]
 * @returns {string[]}
 */
export function mapFailures({
  maps,
  followed,
  flatP50,
  maxRatio,
  maxFollowRatio,
  maxSpread,
  ceilings,
}) {
  const failures = verdict({ maps, maxRatio, maxSpread, ceilings }).flatMap((v) => v.failures);
  for (const row of followed) {
    const ratio = row.p50 / flatP50;
    if (maxFollowRatio !== undefined && !(ratio <= maxFollowRatio)) {
      failures.push(
        `${row.mapId}: p50 is ${ratio.toFixed(2)}× the flat baseline's walked, over ${String(maxFollowRatio)}×`,
      );
    }
  }
  return failures;
}

/**
 * Judges a map and, while the judgement is `noisy` or has `stalls` (one load
 * frame over its ceiling) and nothing `failures`, judges it again, up to
 * `remeasures` more times, and returns the last judgement, its stalls now
 * failures: a stall that repeats is a regression, so a second stall fails at
 * once, even with re-measures left (#5084). `judge` measures
 * first when its attempt is past the first.
 * A failure is never retried: a regression fails on the first attempt (#5072).
 *
 * @param {(attempt: number) => Promise<{ failures: string[], noisy: string[], stalls?: string[] }>} judge attempt is 1-based
 * @param {number} remeasures
 * @param {() => boolean} [mayRetry] false stops the retries, as when the job's time budget is spent
 * @returns {Promise<{ failures: string[], noisy: string[] }>}
 */
export async function judgeWithRemeasures(judge, remeasures, mayRetry = () => true) {
  let judged = await judge(1);
  let stalledBefore = false;
  for (let attempt = 2; attempt <= remeasures + 1; attempt++) {
    const stalled = (judged.stalls ?? []).length > 0;
    const settled = judged.noisy.length === 0 && !stalled;
    // One clean re-measure clears a lone stall; a second stall never does.
    if (settled || judged.failures.length > 0 || !mayRetry() || (stalledBefore && stalled)) break;
    stalledBefore ||= stalled;
    judged = await judge(attempt);
  }
  return { failures: [...judged.failures, ...(judged.stalls ?? [])], noisy: judged.noisy };
}

/**
 * Whether one more re-measure, costing about `retryMs` as the last round of
 * the same work did, ends by `deadlineMs` of the run (#5097).
 *
 * @param {number} elapsedMs the run so far
 * @param {number} retryMs the measured cost of the round to repeat
 * @param {number} deadlineMs
 * @returns {boolean}
 */
export function fitsRetry(elapsedMs, retryMs, deadlineMs) {
  return elapsedMs + retryMs <= deadlineMs;
}

/** EX_TEMPFAIL: the runner was too noisy to judge, and a rerun is the remedy. */
export const EXIT_TOO_NOISY = 75;

/**
 * The bench's exit code. A breach wins over noise: a regression is never
 * reported as a reason to rerun.
 *
 * Report-only (the hosted perf bench) prints a breach and passes, as its table
 * still has numbers; a warm-up that never settled leaves no table, so it still fails.
 *
 * @param {{ breach: boolean, noisy: boolean, unsettled: boolean, reportOnly: boolean }} outcome
 * @returns {number}
 */
export function exitCode({ breach, noisy, unsettled, reportOnly }) {
  if (reportOnly) return unsettled ? EXIT_TOO_NOISY : 0;
  if (breach) return 1;
  return noisy ? EXIT_TOO_NOISY : 0;
}

/**
 * The warm-up window at which the runner counts as settled: the first one
 * that ends at least `minMs` into the warm-up and agrees with the one before
 * within `tol` of their mean. Agreement alone cannot tell the slow plateau
 * from the settled one; time can (#3243). `undefined` if there is none.
 *
 * @param {readonly number[]} windows calibration p50s, ms, in run order
 * @param {readonly number[]} times ms from the warm-up's start to the end of each window
 * @param {{ minMs: number, tol: number }} rule
 * @returns {number | undefined} how many windows it took
 */
export function settled(windows, times, { minMs, tol }) {
  for (let i = 1; i < windows.length; i++) {
    const a = windows[i - 1] ?? NaN;
    const b = windows[i] ?? NaN;
    if ((times[i] ?? 0) >= minMs && Math.abs(a - b) / ((a + b) / 2) <= tol) {
      return i + 1;
    }
  }
  return undefined;
}

/**
 * This shard's share of a list of map ids, for `spec` "i/n" (1-based, #3509),
 * balanced by weight (#5097): heaviest first (ties by id), each map to the
 * lightest shard so far (ties to the lowest), so two heavy maps share a
 * shard only once every shard has one. A shard keeps its maps in list
 * order. No spec is the whole list. A spec that is not two integers with
 * 1 <= i <= n throws, and so does a shard left empty.
 *
 * @param {readonly string[]} list
 * @param {string | undefined} spec
 * @param {(id: string) => number} weightOf
 * @returns {string[]}
 */
export function shardOf(list, spec, weightOf) {
  if (spec === undefined || spec === "") return [...list];
  const match = /^(\d+)\/(\d+)$/.exec(spec);
  const i = Number(match?.[1]);
  const n = Number(match?.[2]);
  if (match === null || i < 1 || i > n) {
    throw new Error(`BENCH_SHARD must be i/n with 1 <= i <= n, got "${spec}"`);
  }
  const loads = Array.from({ length: n }, () => 0);
  /** @type {Map<string, number>} */
  const shardOfId = new Map();
  const heaviestFirst = [...list].sort(
    (a, b) => weightOf(b) - weightOf(a) || (a < b ? -1 : a > b ? 1 : 0),
  );
  for (const id of heaviestFirst) {
    const least = Math.min(...loads);
    const lightest = loads.indexOf(least);
    shardOfId.set(id, lightest);
    loads[lightest] = least + weightOf(id);
  }
  const mine = list.filter((id) => shardOfId.get(id) === i - 1);
  if (mine.length === 0) {
    throw new Error(
      `BENCH_SHARD ${spec} has no map: ${String(list.length)} maps for ${String(n)} shards`,
    );
  }
  return mine;
}

/**
 * @typedef {object} CharacterNumbers one pipeline's roster, as the character bench measures it (#4917)
 * @property {number} textureBytes RGBA bytes over every atlas texture
 * @property {number} perLookMs median ms to bake one look alone, on the main thread (#5071)
 * @property {number | null} perLookMs2 that median over the looks a character definition draws, `null` with none
 * @property {number | null} maxStepMs the longest one task of the roster baked in steps, `null` with none: a look a character definition draws is painted in a worker and put on the atlas in no task (#5071)
 * @property {number} stepBoundMs the bound the bake promises its tasks, printed as information
 * @property {number} frameP50 ms, the 16-body match scene's median frame
 * @property {number} textureSwitches texture binds per frame
 */

/**
 * The match roster against the reference roster, both baked by Character
 * 2.0 in the same run (#4917, #5182, epic #4910 §9): the reference's
 * cost tracks the machine, so a runner's speed cancels out. With no
 * `current` nothing fires.
 *
 * @param {object} input
 * @param {CharacterNumbers} input.baseline
 * @param {CharacterNumbers | undefined} input.current
 * @param {import("./ceilings.mjs").CharacterCeilings} input.ceilings
 * @returns {string[]} why the run fails, none when it passes
 */
export function characterVerdict({ baseline, current, ceilings }) {
  if (current === undefined) {
    return [];
  }
  /** @type {string[]} */
  const failures = [];
  const frameLimit = baseline.frameP50 * (1 + ceilings.noiseBand);
  if (!(current.frameP50 <= frameLimit)) {
    failures.push(
      `frame p50 ${current.frameP50.toFixed(2)} ms is over the baseline's ${baseline.frameP50.toFixed(2)} ms plus the noise band (${frameLimit.toFixed(2)} ms)`,
    );
  }
  if (!(current.textureSwitches <= baseline.textureSwitches)) {
    failures.push(
      `${current.textureSwitches.toFixed(1)} texture switches a frame, over the baseline's ${baseline.textureSwitches.toFixed(1)}`,
    );
  }
  if (!(current.textureBytes <= baseline.textureBytes * ceilings.memory)) {
    failures.push(
      `texture memory ${String(current.textureBytes)} B is over ${String(ceilings.memory)}× the baseline's ${String(baseline.textureBytes)} B`,
    );
  }
  if (!(current.perLookMs <= baseline.perLookMs * ceilings.bake)) {
    failures.push(
      `bake ${current.perLookMs.toFixed(1)} ms a look is over ${String(ceilings.bake)}× the baseline's ${baseline.perLookMs.toFixed(1)} ms`,
    );
  }
  const referenceLook = baseline.perLookMs2;
  if (
    current.perLookMs2 !== null &&
    referenceLook !== null &&
    !(current.perLookMs2 <= referenceLook * ceilings.lookBake)
  ) {
    failures.push(
      `bake ${current.perLookMs2.toFixed(1)} ms a character definition's look is over ${String(ceilings.lookBake)}× the baseline's ${referenceLook.toFixed(1)} ms a reference look`,
    );
  }
  // Judged only when the reference timed a step: its looks are all drawn
  // by a definition, so it times none, and neither does a roster drawn so (#5182).
  const referenceStep = baseline.maxStepMs;
  if (
    current.maxStepMs !== null &&
    referenceStep !== null &&
    !(current.maxStepMs <= referenceStep * ceilings.step)
  ) {
    failures.push(
      `a bake step took ${current.maxStepMs.toFixed(1)} ms, over ${String(ceilings.step)}× the baseline's ${referenceStep.toFixed(1)} ms`,
    );
  }
  return failures;
}

/**
 * @typedef {object} RendererRun
 * @property {string} mapId
 * @property {number} stillRatio p95 over the calibration, the map standing
 * @property {number} followRatio p95 over the flat baseline, the map walked
 * @property {number} textureBytes the renderer's map textures, w × h × 4
 * @property {number} loadFrameMs the most one frame of the map's load spent in the renderer
 * @property {number} loadFrameP95Ms the 95th percentile of those frames
 */

/**
 * The two of `values` closest to each other, by their difference over their
 * mean: the earlier pair on a tie, so the base never depends on a sort's
 * order (#5097).
 *
 * @param {readonly number[]} values at least two
 * @returns {{ first: number, second: number, spread: number }}
 */
export function closestPair(values) {
  let best = { first: Number.NaN, second: Number.NaN, spread: Number.POSITIVE_INFINITY };
  for (const [i, first] of values.entries()) {
    for (const second of values.slice(i + 1)) {
      const spread = Math.abs(first - second) / ((first + second) / 2);
      if (spread < best.spread) best = { first, second, spread };
    }
  }
  return best;
}

/**
 * Map Rendering 2.0 against the legacy renderer on the same map in the
 * same run (#4932, ADR-0069): its p95 ratios within the noise band of
 * legacy's, its textures within `screens` screens of `screenBytes`, and
 * its load frames within `loadFrameP95Ms` at the 95th percentile and
 * `loadFrameMs` at the worst. Legacy's textures are
 * not the measure: a tile layer that covers the screen once already holds
 * more than legacy's ground bake.
 *
 * Legacy is measured before and after env2, as the calibration windows
 * bracket a map in `verdict` (#5022), and again on each re-measure, which
 * adds its windows to the ones before (#5097). On each axis the base is the
 * mean of the two windows closest to each other, the earlier pair on a tie;
 * when even that pair differs by more than `maxSpread` of its mean, env2
 * still passes the axis within the band of legacy's lowest window, a
 * stricter base than any mean, and is otherwise `noisy`: a reason to rerun,
 * never a breach (#5097).
 *
 * @param {object} input
 * @param {readonly RendererRun[]} input.legacy every legacy window around env2, in measured order
 * @param {RendererRun} input.env2
 * @param {import("./ceilings.mjs").Env2Ceilings} input.ceilings
 * @param {number} input.screenBytes the bench's viewport, w × h × 4
 * @param {number} input.maxSpread the calibration bracket's
 * @returns {{ failures: string[], noisy: string[], stalls: string[], lowest: string[] }} why
 *   the run fails, why an axis was too noisy to judge, the load frame over `loadFrameMs`,
 *   which a re-measure confirms before it fails (#5084), and each axis that passed by
 *   legacy's lowest window, for the log; the first three are empty when it passes
 */
export function env2Verdict({ legacy, env2, ceilings, screenBytes, maxSpread }) {
  /** @type {string[]} */
  const failures = [];
  /** @type {string[]} */
  const stalls = [];
  /** @type {string[]} */
  const noisy = [];
  /** @type {string[]} */
  const lowest = [];
  if (legacy.length < 2) {
    failures.push(
      `${env2.mapId}: legacy was not measured ${legacy.length === 0 ? "before" : "after"} env2, so env2 has no base`,
    );
  } else {
    for (const [what, ratios, ratio] of /** @type {const} */ ([
      ["still", legacy.map((run) => run.stillRatio), env2.stillRatio],
      ["follow", legacy.map((run) => run.followRatio), env2.followRatio],
    ])) {
      const { first, second, spread } = closestPair(ratios);
      const base = (first + second) / 2;
      if (!(spread <= maxSpread)) {
        const lowestLimit = Math.min(...ratios) * (1 + ceilings.noiseBand);
        if (ratio <= lowestLimit) {
          lowest.push(
            `${env2.mapId}: legacy's ${what} p95 ratios disagree (${ratios.map((r) => r.toFixed(2)).join(", ")}); env2 ${ratio.toFixed(2)} passes by the lowest-window rule (${lowestLimit.toFixed(2)})`,
          );
          continue;
        }
        noisy.push(
          `${env2.mapId}: legacy's ${what} p95 ratios around env2 disagree (${ratios.map((r) => r.toFixed(2)).join(", ")}, closest spread ${(spread * 100).toFixed(0)} % > ${String(maxSpread * 100)} %; env2 ${ratio.toFixed(2)} is over the lowest plus the noise band): the runner is too noisy to judge`,
        );
        continue;
      }
      const limit = base * (1 + ceilings.noiseBand);
      if (!(ratio <= limit)) {
        failures.push(
          `${env2.mapId}: env2 ${what} p95 ratio ${ratio.toFixed(2)} is over legacy's ${base.toFixed(2)} plus the noise band (${limit.toFixed(2)})`,
        );
      }
    }
  }
  const screens = env2.textureBytes / screenBytes;
  if (!(screens <= ceilings.screens)) {
    failures.push(
      `${env2.mapId}: env2 textures are ${screens.toFixed(2)} screens, over ${String(ceilings.screens)}`,
    );
  }
  if (!(env2.loadFrameP95Ms <= ceilings.loadFrameP95Ms)) {
    failures.push(
      `${env2.mapId}: env2's load frames are ${env2.loadFrameP95Ms.toFixed(1)} ms at p95, over ${String(ceilings.loadFrameP95Ms)} ms`,
    );
  }
  if (!(env2.loadFrameMs <= ceilings.loadFrameMs)) {
    stalls.push(
      `${env2.mapId}: a load frame spent ${env2.loadFrameMs.toFixed(1)} ms in env2, over ${String(ceilings.loadFrameMs)} ms`,
    );
  }
  return { failures, noisy, stalls, lowest };
}

/**
 * The frame the `p`th percent of the run's time falls in: `frames`
 * sorted ascending, each weighed by its length.
 *
 * @param {readonly number[]} frames
 * @param {number} p
 */
export function percentile(frames, p) {
  const total = frames.reduce((sum, frame) => sum + frame, 0);
  let passed = 0;
  for (const frame of frames) {
    passed += frame;
    if (passed >= (total * p) / 100) {
      return frame;
    }
  }
  return NaN;
}

/**
 * The median of numbers.
 *
 * @param {number[]} values
 * @returns {number}
 */
export function median(values) {
  const sorted = [...values].sort((a, b) => a - b);
  const low = Math.floor((sorted.length - 1) / 2);
  return ((sorted[low] ?? 0) + (sorted[Math.floor(sorted.length / 2)] ?? 0)) / 2;
}
