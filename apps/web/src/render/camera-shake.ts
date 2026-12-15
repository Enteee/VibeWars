/**
 * The camera's jolt for something heavy landing on screen (#4582, #5272).
 * No Phaser here, so it can be tested in Node.
 */

/** The part of Phaser's camera a shake needs. */
export interface ShakeCamera {
  readonly worldView: { contains(x: number, y: number): boolean };
  shake(ms: number, intensity: number): unknown;
}

/**
 * Shakes `camera` once, `ms` long and `intensity` hard (a share of the
 * view), if any of `at` is in view: several landings on one frame shake
 * once. Never under reduced motion. Whether it shook.
 */
export function shakeIfSeen(
  camera: ShakeCamera,
  at: readonly { readonly x: number; readonly y: number }[],
  ms: number,
  intensity: number,
  reducedMotion: boolean,
): boolean {
  if (reducedMotion || !at.some((point) => camera.worldView.contains(point.x, point.y))) {
    return false;
  }
  camera.shake(ms, intensity);
  return true;
}
