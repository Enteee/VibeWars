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
 * @property {number} step times the baseline's longest bake step
 */

/**
 * What the new character pipeline may cost against the legacy atlas, both
 * measured in one run by `character-bench.mjs` (#4917, epic #4910 §9).
 * Frame time may differ by the noise band (the same 15 % as the map ceilings
 * above); texture switches may not rise; memory and bake time are multiples.
 * The longest bake step is a multiple of the baseline's, measured in the same
 * run: a hosted runner overruns `STACK_BAKE_STEP_MS` by design (a step is the
 * budget plus one frame's bake), so the constant is information only.
 */

/** @type {CharacterCeilings} */
export const CHARACTER_CEILINGS = { noiseBand: 0.15, memory: 1.5, bake: 2, step: 1.25 };
