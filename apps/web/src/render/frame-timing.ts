/**
 * `?frametiming` (#3240): what a match frame costs and how often a new
 * snapshot reaches it, for `scripts/bench/render-bench.mjs --follow`.
 * Without the flag nothing is measured. The bench reads
 * `window.__frameTiming`, then resets it to measure a window of its own.
 */

import type { EnvironmentCost } from "./environment/environment-layer.js";

/** What the drawn map's renderer costs (#4932), the legacy one's or Map 2.0's. */
export interface MapCost {
  readonly renderer: "legacy" | "env2";
  /** Its map textures, w × h × 4: legacy's ground bake and decor sheets, or env2's tiles and moving looks. */
  readonly textureBytes: number;
  /** env2's own costs, once its layer is made. */
  readonly env2: EnvironmentCost | undefined;
}

/** Times in ms, appended as they happen. */
export interface FrameTiming {
  /** Per frame: the game's step, the match view's frame and `ArenaScene.update`. */
  readonly update: number[];
  /** Per frame: Phaser's render of the scene. */
  readonly render: number[];
  /** Between two frames that each drew a new snapshot, by its match clock. */
  readonly snapshots: number[];
  /** Per host beat: one `host.advance` of a Hosted game, its ticks and sends (#3499). */
  readonly host: number[];
  /** The latest viewport's map cost, read when asked: set by the viewport. */
  map?: () => MapCost;
}

/** Whether the page asked to measure its frames: `?frametiming`. */
export function measuringFrames(search: string): boolean {
  return new URLSearchParams(search).has("frametiming");
}

/** The page's stats, on `window.__frameTiming`, or `undefined` without `?frametiming`. */
export function frameTiming(): FrameTiming | undefined {
  if (!measuringFrames(location.search)) {
    return undefined;
  }
  const shown: unknown = Reflect.get(window, "__frameTiming");
  if (isFrameTiming(shown)) {
    return shown;
  }
  const stats: FrameTiming = { update: [], render: [], snapshots: [], host: [] };
  Object.assign(window, { __frameTiming: stats });
  return stats;
}

/** Whether `value` is the page's stats, every list present. */
export function isFrameTiming(value: unknown): value is FrameTiming {
  return (
    typeof value === "object" &&
    value !== null &&
    "update" in value &&
    Array.isArray(value.update) &&
    "render" in value &&
    Array.isArray(value.render) &&
    "snapshots" in value &&
    Array.isArray(value.snapshots) &&
    "host" in value &&
    Array.isArray(value.host)
  );
}

/**
 * Counts the snapshots a frame loop draws: call it once per frame with the
 * drawn snapshot's match clock, which a new snapshot moves, and it records
 * the time since the last new one.
 */
export function snapshotCadence(
  stats: FrameTiming,
  now: () => number,
): (elapsedSeconds: number) => void {
  let last: number | undefined;
  let at = 0;
  return (elapsedSeconds) => {
    if (elapsedSeconds === last) {
      return;
    }
    const time = now();
    if (last !== undefined) {
      stats.snapshots.push(time - at);
    }
    last = elapsedSeconds;
    at = time;
  };
}
