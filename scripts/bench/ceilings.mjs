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
 * @property {number} memory times the baseline's texture memory
 * @property {number} bake times the baseline's bake time per look
 * @property {number} lookBake times the baseline's bake time per legacy look, for one look drawn by a character definition
 * @property {number} step times the baseline's longest bake step
 */

/**
 * What the new character pipeline may cost against the legacy atlas, both
 * measured in one run by `character-bench.mjs` (#4917, epic #4910 §9).
 * Frame time may differ by the noise band (the same 15 % as the map ceilings
 * above); texture switches may not rise; memory and bake time are multiples. A look drawn by a character definition
 * bakes within `lookBake` of a legacy look's time (#5067).
 * The longest bake step is a multiple of the baseline's, measured in the same
 * run: a hosted runner overruns `STACK_BAKE_STEP_MS` by design (a step is the
 * budget plus one frame's bake), so the constant is information only.
 */

/** @type {CharacterCeilings} */
export const CHARACTER_CEILINGS = {
  noiseBand: 0.15,
  memory: 1.5,
  bake: 2,
  lookBake: 2.5,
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
