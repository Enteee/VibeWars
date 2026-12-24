import type { CreatureLook } from "@vibewars/game-core";

import { STACK_STEP, ellipse, type CreaturePose, type StackSlice } from "./sprite-stack.js";
import type { Point } from "./weapon-mark-geometry.js";

/**
 * Pets as stacked figures (#4173), after the creature stack study
 * (`docs/art/creature-stack-study.md`): a beast and a rat on four legs
 * (the guard, the guild lord and the priest are drawn by their
 * character definitions since #5191, #5192 and #5193). Nothing here
 * runs when the module loads: `sprite-stack.ts` imports it back.
 */

/** A slice of a creature's own colour, opaque and never lifted by a breath. */
function slice(parts: Point[][], tone: number, light: number, lift: number): StackSlice {
  return { parts, tone, light, lift, rise: 0, alpha: 1 };
}

/** -1, 0 or 1: which foot a creature's pose has forward. */
function strideOf(pose: CreaturePose): number {
  return pose === "stride-a" ? 1 : pose === "stride-b" ? -1 : 0;
}

/** What tells one four-legged build from another. */
interface Quadruped {
  readonly fur: number;
  readonly dark: number;
  readonly tail: number;
  readonly tailLength: number;
  readonly ears: boolean;
}

const BEAST: Quadruped = { fur: 0x8a7360, dark: 0x5a4a3e, tail: 2, tailLength: 0.8, ears: true };
const RAT: Quadruped = { fur: 0x7a6e66, dark: 0x4e4440, tail: 4, tailLength: 0.9, ears: false };

/** Where each leg stands, and which way a stride moves it: diagonal pairs swap. */
const LEGS = [
  { x: 0.55, y: -0.26, phase: 1 },
  { x: 0.55, y: 0.26, phase: -1 },
  { x: -0.55, y: -0.26, phase: -1 },
  { x: -0.55, y: 0.26, phase: 1 },
] as const;

/** How many slices the legs and the body stack, and the lift the head starts on: the tail's one is between. */
const LEG_SLICES = 3;
const BODY_SLICES = 5;
const HEAD_LIFT = LEG_SLICES + BODY_SLICES + 1;
/** How far forward the head sits, its slices' radii from the underside up, and its length to its radius. */
const HEAD_FORWARD = 0.95;
const HEAD_RADII = [0.26, 0.3, 0.26, 0.2] as const;
const HEAD_LONG = 1.15;

/**
 * The neck of a standing four-legged figure, in body radii: how far forward
 * of its feet it is, halfway from the head's back edge to its middle, and how
 * high it runs, from the top of the head's lowest slice down to the underside
 * of the body's highest.
 */
export function quadrupedNeck(): {
  readonly forward: number;
  readonly top: number;
  readonly bottom: number;
} {
  return {
    forward: HEAD_FORWARD - (HEAD_RADII[0] * HEAD_LONG) / 2,
    top: (HEAD_LIFT + 1) * STACK_STEP,
    bottom: (LEG_SLICES + BODY_SLICES - 1) * STACK_STEP,
  };
}

/** How high a standing four-legged figure's back lies over its feet, in body radii: the top of its body's highest slice. */
export function quadrupedBack(): number {
  return (LEG_SLICES + BODY_SLICES) * STACK_STEP;
}

/**
 * A low, long animal: three slices of legs, the diagonal pairs swapping
 * in a stride, a five-slice body, a tail curling behind on one lift, a
 * head forward, its ears and its snout.
 */
function quadrupedSlices(build: Quadruped, pose: CreaturePose): readonly StackSlice[] {
  const stride = strideOf(pose);
  const slices: StackSlice[] = [];
  let lift = -1;
  const push = (parts: Point[][], tone: number, light: number, same = false): void => {
    if (!same) {
      lift += 1;
    }
    slices.push(slice(parts, tone, light, lift));
  };
  for (let i = 0; i < LEG_SLICES; i += 1) {
    push(
      LEGS.map((leg) => ellipse(leg.x + 0.22 * stride * leg.phase, leg.y, 0.11, 0.08, 6)),
      build.dark,
      0.5 + 0.12 * i,
    );
  }
  for (let i = 0; i < BODY_SLICES; i += 1) {
    const r = 0.36 + 0.04 * Math.sin((i / 4) * Math.PI);
    push([ellipse(0, 0, 0.95, r)], build.fur, 0.6 + 0.08 * i);
  }
  for (let i = 0; i < build.tail; i += 1) {
    const x = -1 - 0.25 * i * build.tailLength;
    const y = 0.12 * Math.sin(i + stride);
    push([ellipse(x, y, 0.28 * build.tailLength, 0.04, 6)], build.dark, 0.6 + 0.04 * i, i > 0);
  }
  HEAD_RADII.forEach((r, i) => {
    push([ellipse(HEAD_FORWARD, 0, r * HEAD_LONG, r * 0.9, 10)], build.fur, 0.7 + 0.08 * i);
  });
  if (build.ears) {
    push(
      [
        [
          { x: 0.85, y: -0.2 },
          { x: 0.78, y: -0.34 },
          { x: 0.7, y: -0.14 },
        ],
        [
          { x: 0.85, y: 0.2 },
          { x: 0.78, y: 0.34 },
          { x: 0.7, y: 0.14 },
        ],
      ],
      build.dark,
      1.05,
    );
  }
  push([ellipse(1.3, 0, 0.14, 0.1, 8)], build.dark, 0.9, true);
  return slices;
}

/**
 * The slices of pet or NPC `look` in `pose`, in their own colours, or
 * `undefined` for a look this module does not build.
 */
export function beastSlices(
  look: CreatureLook,
  pose: CreaturePose,
): readonly StackSlice[] | undefined {
  switch (look) {
    case "beast":
      return quadrupedSlices(BEAST, pose);
    case "rat":
      return quadrupedSlices(RAT, pose);
    default:
      return undefined;
  }
}
