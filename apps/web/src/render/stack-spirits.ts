import { SPIRIT_CORE, SPIRIT_GREEN } from "./creature-shape.js";
import { ellipse, type StackSlice } from "./sprite-stack.js";
import type { Point } from "./weapon-mark-geometry.js";

/**
 * A binding ritual's spirit as a stacked figure (#4428): the dead
 * person of the spirits study's variant B (`docs/art/4428-spirits.md`),
 * a head, shoulders and one reaching arm over a body that thins to mist
 * below the waist. It stands on the body's lifts, so the ghost is a
 * body's height at its drawn radius. Nothing here runs when the module
 * loads: `sprite-stack.ts` imports it back.
 */

/** The ghost's hair and its hollow eyes and mouth. */
const GHOST_HAIR = 0x3f7a3b;
const GHOST_HOLLOW = 0x101418;

/** The lift the hem floats at: the body's lifts under it are empty air. */
const HEM_LIFT = 5;
/** The lifts the mist thickens over, to the waist. */
const MIST_SLICES = 6;
/** The torso's lifts, waist to the shoulders, as a body's. */
const TORSO_LIFT = 11;
const TORSO_SLICES = 7;
/** The shoulders, the neck and the head's first lift, as a body's. */
const SHOULDER_LIFT = 18;
const NECK_LIFT = 20;
const HEAD_LIFT = 21;
/** The head's radii, bottom up: a body's bare head. */
const HEAD_RADII = [0.3, 0.36, 0.38, 0.38, 0.34, 0.26];

/** A slice of the ghost's own colour, never lifted by a breath. */
function slice(
  parts: Point[][],
  tone: number,
  light: number,
  lift: number,
  alpha: number,
): StackSlice<number> {
  return { parts, tone, light, lift, rise: 0, alpha };
}

/**
 * The ghost, `x` forward and `y` to the right: three tatters of mist
 * floating over the ground, thickening into a torso, the right arm
 * reaching forward from the shoulder to a pale hand, the left hanging
 * and fading, and a pale head with hair at its back and sides, two
 * hollow eyes and a hollow mouth. Each slice is more opaque than the one
 * below it, from a wisp at the hem to the solid head.
 */
export function ghostSpiritSlices(): readonly StackSlice<number>[] {
  const slices: StackSlice<number>[] = [];
  for (let i = 0; i < MIST_SLICES; i += 1) {
    const t = i / (MIST_SLICES - 1);
    const alpha = 0.2 + 0.45 * t;
    const light = 0.5 + 0.2 * t;
    // The mist trails behind the figure, and gathers as it rises.
    const x = -0.22 * (1 - t);
    if (i < 2) {
      const r = 0.14 + 0.04 * i;
      slices.push(
        slice(
          [
            ellipse(x - 0.1, -0.24, r, r, 8),
            ellipse(x + 0.08, 0, r, r, 8),
            ellipse(x - 0.1, 0.24, r, r, 8),
          ],
          SPIRIT_GREEN,
          light,
          HEM_LIFT + i,
          alpha,
        ),
      );
    } else {
      slices.push(
        slice(
          [ellipse(x, 0, 0.3 + 0.12 * t, 0.36 + 0.16 * t, 12)],
          SPIRIT_GREEN,
          light,
          HEM_LIFT + i,
          alpha,
        ),
      );
    }
  }
  for (let i = 0; i < TORSO_SLICES; i += 1) {
    const t = i / (TORSO_SLICES - 1);
    const lift = TORSO_LIFT + i;
    const alpha = 0.7 + 0.2 * t;
    slices.push(
      slice(
        [ellipse(0, 0, 0.42 + 0.06 * t, 0.54 + 0.12 * t, 14)],
        SPIRIT_GREEN,
        0.75 + 0.15 * t,
        lift,
        alpha,
      ),
    );
    // The left arm hangs at the side, fading toward its end.
    if (i >= 2) {
      slices.push(
        slice(
          [ellipse(-0.04, -0.72, 0.13, 0.12, 8)],
          SPIRIT_GREEN,
          0.7 + 0.15 * t,
          lift,
          alpha - 0.1,
        ),
      );
    }
  }
  // The right arm reaches forward from the shoulder, rising to its hand.
  for (let i = 0; i < 2; i += 1) {
    const lift = TORSO_LIFT + TORSO_SLICES - 2 + i;
    const arm: Point[] = [
      { x: -0.05, y: 0.56 },
      { x: 0.86, y: 0.74 },
      { x: 0.86, y: 0.94 },
      { x: -0.05, y: 0.82 },
    ];
    slices.push(slice([arm], SPIRIT_GREEN, 0.85 + 0.1 * i, lift, 0.9));
  }
  for (let i = 0; i < 3; i += 1) {
    slices.push(
      slice(
        [ellipse(0.98, 0.86, 0.14, 0.13, 8)],
        SPIRIT_CORE,
        0.85 + 0.07 * i,
        SHOULDER_LIFT - 1 + i,
        0.95,
      ),
    );
  }
  for (let i = 0; i < 2; i += 1) {
    slices.push(
      slice([ellipse(0, 0, 0.4, 0.7, 14)], SPIRIT_GREEN, 0.9 + 0.05 * i, SHOULDER_LIFT + i, 0.92),
    );
  }
  slices.push(slice([ellipse(0.06, 0, 0.16, 0.16, 10)], SPIRIT_CORE, 0.8, NECK_LIFT, 0.95));
  const cx = 0.1;
  HEAD_RADII.forEach((r, i) => {
    const lift = HEAD_LIFT + i;
    // Hair at the back and the sides; the face shows in front of it.
    if (i >= 1) {
      slices.push(
        slice([ellipse(cx - 0.06, 0, r * 1.02, r * 1.04)], GHOST_HAIR, 0.8 + 0.05 * i, lift, 1),
      );
    }
    const face =
      i >= 1 && i < HEAD_RADII.length - 1
        ? ellipse(cx + 0.05, 0, r * 0.98, r * 0.88)
        : ellipse(cx, 0, r * 1.05, r);
    slices.push(slice([face], SPIRIT_CORE, 0.75 + 0.05 * i, lift, 1));
    if (i === 1) {
      slices.push(slice([ellipse(cx + 0.3, 0, 0.06, 0.08, 8)], GHOST_HOLLOW, 1, lift, 1));
    }
    if (i === 2 || i === 3) {
      slices.push(
        slice(
          [ellipse(cx + 0.3, -0.14, 0.07, 0.08, 8), ellipse(cx + 0.3, 0.14, 0.07, 0.08, 8)],
          GHOST_HOLLOW,
          1,
          lift,
          1,
        ),
      );
    }
  });
  return slices;
}
