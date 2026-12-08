/**
 * Map 2.0's environment motion (#4931): which art moves and how, worked
 * out without Phaser. A moving element turns about its pivot, the base of
 * a stem, by at most `MAX_SWAY_RAD`: a slow sway, never a pulse, a ring or
 * a glow, so it is never read as a telegraph. Each element keeps its own
 * phase, seeded by the map and where it stands, so a field never moves in
 * lockstep and the same map at the same moment always looks the same.
 */

import { seededRandom, type Point } from "../../vector/path.js";
import type { Motion } from "../components/component.js";

/** The widest turn any moving element makes, radians: a character behind it is never uncovered and covered again. */
export const MAX_SWAY_RAD = 0.06;
/** The moving elements in view animated each frame; the rest stand at rest. */
export const MOTION_BUDGET = 150;
/** The slowest and quickest sway, seconds a period. */
export const PERIOD_S = { min: 2.5, max: 6 } as const;

/** Where in its period the element standing at `pivot` is at time zero, 0 to 1. */
export function phaseOf(seed: number, pivot: Point): number {
  return seededRandom(`${String(seed)}:${String(pivot.x)}:${String(pivot.y)}`)();
}

/**
 * How far an element with `motion` leans at `seconds`, radians of shear:
 * a main swing with a quicker, smaller one over it, so it never ticks like
 * a pendulum, both within its amplitude. None under reduced motion.
 */
export function poseAt(
  motion: Motion,
  phase: number,
  seconds: number,
  reducedMotion: boolean,
): number {
  if (reducedMotion) {
    return 0;
  }
  const turn = 2 * Math.PI * (seconds / motion.periodS + phase);
  return motion.amplitude * (0.75 * Math.sin(turn) + 0.25 * Math.sin(2.3 * turn + 1));
}

/** The frames a look is baked in, from leaning fully one way to fully the other; the middle one at rest. */
export const SWAY_FRAMES = 9;

/** The shear of frame `frame` of a look that sways by `amplitude`. */
export function frameShear(frame: number, amplitude: number): number {
  return Math.tan(amplitude * ((2 * frame) / (SWAY_FRAMES - 1) - 1));
}

/** The frame nearest a lean of `angle` for a look that sways by `amplitude`. */
export function frameAt(angle: number, amplitude: number): number {
  if (amplitude === 0) {
    return (SWAY_FRAMES - 1) / 2;
  }
  const t = Math.min(1, Math.max(-1, angle / amplitude));
  return Math.round(((t + 1) / 2) * (SWAY_FRAMES - 1));
}

/** A moving element as `pick` sees it. */
export interface MovingRef {
  readonly id: string;
  readonly pivot: Point;
}

/**
 * The `budget` elements of `inView` to animate: those nearest `centre`,
 * ties by id, so the same elements give the same set in any order.
 */
export function pick<T extends MovingRef>(
  inView: readonly T[],
  centre: Point,
  budget: number,
): readonly T[] {
  if (inView.length <= budget) {
    return inView;
  }
  const far = ({ pivot }: MovingRef): number =>
    (pivot.x - centre.x) ** 2 + (pivot.y - centre.y) ** 2;
  return [...inView]
    .sort((a, b) => far(a) - far(b) || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0))
    .slice(0, budget);
}
