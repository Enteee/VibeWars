import {
  anchorOn,
  HELD_STEP,
  type HeldItems,
  type HeldPart,
  type HeldPhysique,
  type HeldSlice,
} from "./held-item-geometry.js";
import { BUILD_SHAPES, HEIGHT_SCALE } from "./figure-body.js";
import type { Build, Height } from "@vibewars/game-protocol";
import type { HeldLook } from "./held-atlas.js";
import { accentOf, outfitOf } from "./profession-outfits.js";
import type { BodyStackLook } from "./stack-atlas.js";
import { armTones, stackTones, type StackPose } from "./sprite-stack.js";

/**
 * The arms of a figure (#4349, docs/art/weapon-stack-study.md): each a
 * tube of slices from the shoulder to where its hand is, an "item" of the
 * held atlas whose grip is the shoulder, so it is baked at every heading,
 * never mirrored, and a sword stays in the right hand. A hand holding
 * something reaches one of four classes; a free hand hangs and swings with
 * the stride, as it always did.
 */

/** The arm of a figure of `build` and `height`: the held atlas' item name. */
export const armItemOf = (build: Build, height: Height): string => `arm:${build}:${height}`;

const ARM_PREFIX = "arm:";

/** The physique an arm item names, or `undefined` for any other item. */
function physiqueOfArm(item: string): HeldPhysique | undefined {
  if (!item.startsWith(ARM_PREFIX)) {
    return undefined;
  }
  const [build, height] = item.slice(ARM_PREFIX.length).split(":");
  const shape = BUILD_SHAPES[build as Build];
  const scale = HEIGHT_SCALE[height as Height];
  return { sh: shape.shoulder, lean: shape.lean, hs: scale };
}

/** Where a hand reaches: held at the side, raised, forward or overhead; or free. */
export type ArmClass =
  "carry" | "raised" | "forward" | "overhead" | "free-still" | "free-a" | "free-b" | "free-lean";

/** Every arm class: an arm item's key frames. */
export const ARM_CLASSES: readonly ArmClass[] = [
  "carry",
  "raised",
  "forward",
  "overhead",
  "free-still",
  "free-a",
  "free-b",
  "free-lean",
];

/** The shoulder, in the average body's numbers (x forward, y right, lifts up); a lean carries it forward. */
export function armShoulder(cls: ArmClass): readonly [number, number, number] {
  return [cls === "free-lean" ? 0.21 : 0, 0.66, 17.2];
}

/** The hand of each class, the right one's; the left one's y is the other way. */
const HANDS: Readonly<Record<ArmClass, readonly [number, number, number]>> = {
  carry: [0.45, 0.72, 13.4],
  raised: [0.6, 0.5, 17],
  forward: [0.8, 0.25, 14.5],
  overhead: [-0.1, 0.85, 20],
  "free-still": [0, 0.66, 11.5],
  "free-a": [0.22, 0.66, 11.5],
  "free-b": [-0.22, 0.66, 11.5],
  "free-lean": [0, 0.66, 11.5],
};

/** Where the hand of `cls` reaches, the average body's numbers; `hand` picks the side. */
export function armHandOf(cls: ArmClass, hand: "r" | "l"): readonly [number, number, number] {
  const [x, y, z] = HANDS[cls];
  return [x, hand === "r" ? y : -y, z];
}

/** The class of a hand held at `anchor`, the average body's numbers (a key frame's). */
export function armClassOf(anchor: readonly [number, number, number]): ArmClass {
  const [x, , z] = anchor;
  if (z >= 18.5) {
    return "overhead";
  }
  if (x >= 0.65) {
    return "forward";
  }
  return z >= 15.5 ? "raised" : "carry";
}

/** The class of a free hand in a stride (`stride` -1 … 1) or a cast's `lean`. */
export function freeArmClass(stride: number, lean: number): ArmClass {
  if (lean > 0) {
    return "free-lean";
  }
  return stride > 0 ? "free-a" : stride < 0 ? "free-b" : "free-still";
}

const SIDES = 10;
/** Half the width of the tube, body radii. */
const ARM_RX = 0.15;
const ARM_RY = 0.14;
/** The slices at the hand that are the hand's. */
const HAND_SLICES = 2;

function ring(x: number, y: number): [number, number][] {
  return Array.from({ length: SIDES }, (_, i) => {
    const a = (i / SIDES) * Math.PI * 2;
    return [x + ARM_RX * Math.cos(a), y + ARM_RY * Math.sin(a)] as [number, number];
  });
}

/** One arm of a body of `ph` in `cls`, the shoulder at the origin: slices from the hand up. */
function armPart(cls: ArmClass, hand: "r" | "l", ph: HeldPhysique): HeldPart {
  const side = hand === "r" ? 1 : -1;
  const sh = armShoulder(cls);
  const target = HANDS[cls];
  const from = anchorOn([sh[0], sh[1] * side, sh[2]], ph);
  const to = anchorOn([target[0], target[1] * side, target[2]], ph);
  const length = Math.hypot(to[0] - from[0], to[1] - from[1], to[2] - from[2]);
  const count = Math.max(HAND_SLICES + 2, Math.ceil(length / (HELD_STEP * 1.5)));
  const slices: HeldSlice[] = [];
  for (let i = 0; i < count; i++) {
    const t = i / (count - 1);
    const u = (to[0] - from[0]) * t;
    const v = (to[1] - from[1]) * t;
    // Distinct heights keep the order along an arm held level.
    const w = (to[2] - from[2]) * t + i * 1e-4;
    slices.push({
      z: w,
      poly: ring(u, v),
      tone: i >= count - HAND_SLICES ? "hand" : "sleeve",
    });
  }
  // The grip is the shoulder: the hand is where the arm ends, from it.
  return {
    hand,
    anchor: [0, 0, 0],
    slices,
  };
}

/**
 * `items` with the arms among them: an arm item per physique, a key frame
 * per class, a part per hand. The shoulder is the grip.
 */
export function withArms(items: HeldItems): HeldItems {
  return {
    ...items,
    keysOf: (id: string): string[] =>
      physiqueOfArm(id) === undefined ? items.keysOf(id) : [...ARM_CLASSES],
    partsOf: (id: string, key: string): HeldPart[] => {
      const ph = physiqueOfArm(id);
      if (ph === undefined) {
        return items.partsOf(id, key);
      }
      const cls = ARM_CLASSES.find((c) => c === key);
      return cls === undefined ? [] : [armPart(cls, "r", ph), armPart(cls, "l", ph)];
    },
  };
}

/** The arm item and colours a body `look` wears, in its team's `accent`. */
export function armLookOf(look: BodyStackLook, accent: number): HeldLook {
  const outfit = outfitOf(look.primary);
  const tones = stackTones(look.body, look.cape, outfit, accentOf(look.secondary));
  const { sleeve, hand } = armTones(outfit);
  return {
    item: armItemOf(look.physique.build, look.physique.height),
    accent,
    sleeve: tones[sleeve],
    hand: tones[hand],
  };
}

/** How far a pose swings a free arm (-1 … 1) and whether it leans into a cast. */
export function armMotionOf(pose: StackPose): { readonly stride: number; readonly lean: number } {
  switch (pose) {
    case "contact-a":
      return { stride: 1, lean: 0 };
    case "contact-b":
      return { stride: -1, lean: 0 };
    case "cast":
      return { stride: 0, lean: 1 };
    default:
      return { stride: 0, lean: 0 };
  }
}
