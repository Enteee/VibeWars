/**
 * Maps the render bench gates above `BENCH_MAX_RATIO` until their perf
 * issue lands (#3243). A listed map at or under the default ratio / 1.25 fails
 * as stale, so its entry is deleted once the issue lands (#3255).
 *
 * Empty since #4130 brought every map under `BENCH_MAX_RATIO`. An entry is
 * its worst ratio of three CI runs on a bare reference map, plus 15 %
 * (#4129), as `BENCH_MAX_RATIO` is for the rest.
 *
 * @type {readonly import("./verdict.mjs").Ceiling[]}
 */
export const BENCH_CEILINGS = [];

/**
 * @typedef {object} CharacterCeilings
 * @property {number} noiseBand a fraction of the baseline's frame time
 * @property {number} memory times the reference's texture memory
 * @property {number} bake times the reference's bake time per look
 * @property {number} lookBake times the reference's bake time per look, for one look drawn by a character definition
 * @property {number} step times the reference's longest bake step
 */

/**
 * What the match roster may cost against the reference roster, both baked
 * by Character 2.0 in one run by `character-bench.mjs` (#4917, #5182,
 * epic #4910 §9): 16 unarmed Warriors, no cape, no emblem, 8 a team
 * colour (`referenceLooks`). Its cost tracks the runner, so its speed
 * cancels out. Frame time may differ by the noise band (the same 15 % as
 * the map ceilings above); texture switches may not rise. Bake time is a
 * multiple of the reference's per look. Memory and the longest bake step
 * are measured against the reference's 2 atlas looks, one a team colour,
 * so they are far above 1 by construction; a roster drawn wholly by
 * character definitions times no step, and then the step is not judged.
 * Each value is the worst of three CI runs plus 15 %, as for
 * `BENCH_CEILINGS` (#4129).
 */

/** @type {CharacterCeilings} */
export const CHARACTER_CEILINGS = {
  noiseBand: 0.15,
  memory: 6.8,
  bake: 1.55,
  lookBake: 1.55,
  step: 1.25,
};

/**
 * @typedef {object} Env2Ceilings
 * @property {number} noiseBand a fraction of legacy's p95 ratio, per map, still and follow
 * @property {number} screens env2's peak texture memory, in screens: the bench's viewport, w × h × 4
 * @property {number} loadFrameP95Ms what the 95th percentile of a map load's frames may spend in env2
 * @property {number} loadFrameMs the most one frame of a map load may spend in env2: a stall, not a spike; one over it is confirmed by a re-measure before it fails (#5084)
 */

/**
 * What Map Rendering 2.0 may cost against the legacy renderer, both
 * measured on the same maps in one run by `render-bench.mjs` with
 * `BENCH_RENDERER=env2` (#4932, epic #4915 §11, ADR-0069). The p95 ratios
 * are each run's own (still: over the calibration; follow: over the flat
 * baseline), so a runner's speed cancels out.
 */

/** @type {Env2Ceilings} */
export const ENV2_CEILINGS = {
  noiseBand: 0.15,
  screens: 10,
  loadFrameP95Ms: 50,
  loadFrameMs: 100,
};
