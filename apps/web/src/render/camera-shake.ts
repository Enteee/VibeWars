import type { Vec2 } from "@vibewars/game-core";

/** The part of a Phaser camera a shake needs. */
export interface ShakeCamera {
  readonly worldView: { contains(x: number, y: number): boolean };
  shake(ms: number, intensity: number): unknown;
}

/**
 * A small shake for something heavy landing on screen (#4582, #5272): a
 * drawbridge, a meteor. Never off screen or under reduced motion, and at
 * most once a frame however many land in it. `reset` it as a frame starts.
 */
export class FrameShake {
  private shaken = false;

  public reset(): void {
    this.shaken = false;
  }

  /** Shakes `camera` for `ms` at `intensity` if `at` is seen; whether it did. */
  public shakeIfSeen(
    camera: ShakeCamera,
    at: Vec2,
    ms: number,
    intensity: number,
    reducedMotion: boolean,
  ): boolean {
    if (this.shaken || reducedMotion || !camera.worldView.contains(at.x, at.y)) {
      return false;
    }
    this.shaken = true;
    camera.shake(ms, intensity);
    return true;
  }
}
