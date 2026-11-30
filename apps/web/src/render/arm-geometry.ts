import {
  anchorOn,
  keptParts,
  turn,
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
export type ArmClass = BaseArmClass | ShaftClass;
type BaseArmClass =
  | "carry"
  | "raised"
  | "forward"
  | "overhead"
  | "cross"
  | "free-still"
  | "free-a"
  | "free-b"
  | "free-lean";
/** The off hand on a two-hander's shaft: the point it reaches, rounded to 0.1 r. */
type ShaftClass = `s:${string}`;

/** Every arm class: an arm item's key frames. */
export const ARM_CLASSES: readonly BaseArmClass[] = [
  "carry",
  "raised",
  "forward",
  "overhead",
  "cross",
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
const HANDS: Readonly<Record<BaseArmClass, readonly [number, number, number]>> = {
  carry: [0.45, 0.72, 13.4],
  raised: [0.6, 0.5, 17],
  forward: [0.8, 0.25, 14.5],
  overhead: [-0.1, 0.85, 20],
  cross: [0.35, -0.45, 14],
  "free-still": [0, 0.66, 11.5],
  "free-a": [0.22, 0.66, 11.5],
  "free-b": [-0.22, 0.66, 11.5],
  "free-lean": [0, 0.66, 11.5],
};

/** Where the hand of `cls` reaches, the average body's numbers; `hand` picks the side. */
export function armHandOf(cls: ArmClass, hand: "r" | "l"): readonly [number, number, number] {
  if (isShaft(cls)) {
    return shaftPoint(cls);
  }
  const [x, y, z] = HANDS[cls];
  return [x, hand === "r" ? y : -y, z];
}

const isShaft = (cls: ArmClass): cls is ShaftClass => cls.startsWith("s:");

function shaftPoint(cls: ShaftClass): readonly [number, number, number] {
  const [x = 0, y = 0, z = 0] = cls.slice(2).split(":").map(Number);
  return [x, y, z];
}

const step = (n: number): string => (Math.round(n * 10) / 10).toFixed(1);

/** The shaft grips asked for so far, each the first of its neighbourhood. */
const SHAFT_POINTS: (readonly [number, number, number])[] = [];

/** How far a shaft grip may be from a hand's class, body radii. */
const GRIP_TOLERANCE = 0.1;

/**
 * The class of the off hand on a two-hander's shaft at one key frame:
 * the main hand's class hand, a grip `g` along the item's own axis.
 */
export function shaftClassOf(frame: {
  readonly r?: readonly [number, number, number];
  readonly o: Parameters<typeof turn>[1];
  readonly g?: number;
}): ArmClass | undefined {
  if (frame.r === undefined || frame.g === undefined) {
    return undefined;
  }
  const [hx, hy, hz] = armHandOf(armClassOf(frame.r, "r"), "r");
  const [dx, dy, dz] = turn([frame.g, 0, 0], frame.o);
  const want: readonly [number, number, number] = [hx + dx, hy + dy, hz + dz];
  // A class that already reaches it, within the tolerance, is baked anyway.
  const near = ARM_CLASSES.find((c) => {
    const [x, y, z] = armHandOf(c, "l");
    return (
      !c.startsWith("free") &&
      Math.hypot(x - want[0], y - want[1], z - want[2]) < GRIP_TOLERANCE * 0.95
    );
  });
  if (near !== undefined) {
    return near;
  }
  // The first shaft class near enough is shared, so grips a hair apart bake once.
  const shared = SHAFT_POINTS.find(
    (q) => Math.hypot(q[0] - want[0], q[1] - want[1], q[2] - want[2]) < GRIP_TOLERANCE * 0.95,
  );
  const point = shared ?? want;
  if (shared === undefined) {
    SHAFT_POINTS.push(want);
  }
  return `s:${step(point[0])}:${step(point[1])}:${step(point[2])}`;
}

/** The shaft classes of `weaponId`'s key frames: what its wielder's off hand reaches. */
export function shaftKeysOf(items: HeldItems, weaponId: string): ArmClass[] {
  const out = new Set<ArmClass>();
  for (const frame of Object.values(items.poses[weaponId] ?? {})) {
    const cls = shaftClassOf(frame);
    if (cls !== undefined && isShaft(cls)) {
      out.add(cls);
    }
  }
  return [...out];
}

/** Every class an arm item has key frames for: the four reaches, the free hands, and each shaft. */
function armKeysOf(items: HeldItems): ArmClass[] {
  const shafts = new Set<ArmClass>();
  for (const poses of Object.values(items.poses)) {
    for (const frame of Object.values(poses)) {
      const cls = shaftClassOf(frame);
      if (cls !== undefined) {
        shafts.add(cls);
      }
    }
  }
  return [...ARM_CLASSES, ...shafts];
}

/** The class of a hand held at `anchor`, the average body's numbers (a key frame's). */
export function armClassOf(
  anchor: readonly [number, number, number],
  hand: "r" | "l" = "r",
): ArmClass {
  const [x, y, z] = anchor;
  if ((hand === "r" ? y : -y) < 0 && z < 18.5) {
    return "cross";
  }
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
  const target = armHandOf(cls, "r");
  const from = anchorOn([sh[0], sh[1] * side, sh[2]], ph);
  const to = anchorOn([target[0], isShaft(cls) ? target[1] : target[1] * side, target[2]], ph);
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

const REACHES = new WeakMap<HeldItems, ReadonlySet<string>>();

/** Which hand reaches which class in some key frame of some item: an arm bakes only those. */
function reachesOf(items: HeldItems): ReadonlySet<string> {
  let out = REACHES.get(items);
  if (out === undefined) {
    const set = new Set<string>();
    for (const id of Object.keys(items.items)) {
      for (const key of items.keysOf(id)) {
        for (const part of items.partsOf(id, key)) {
          set.add(`${armClassOf(part.anchor, part.hand)}:${part.hand}`);
        }
      }
    }
    out = set;
    REACHES.set(items, out);
  }
  return out;
}

/**
 * `items` with the arms among them: an arm item per physique, a key frame
 * per class, a part per hand. The shoulder is the grip.
 */
export function withArms(items: HeldItems): HeldItems {
  return {
    ...items,
    keysOf: (id: string): string[] =>
      physiqueOfArm(id) === undefined ? items.keysOf(id) : armKeysOf(items),
    partsOf: keptParts((id: string, key: string): readonly HeldPart[] => {
      const ph = physiqueOfArm(id);
      if (ph === undefined) {
        return items.partsOf(id, key);
      }
      if (key.startsWith("s:")) {
        return [armPart(key as ArmClass, "l", ph)];
      }
      const cls = ARM_CLASSES.find((c) => c === key);
      if (cls === undefined) {
        return [];
      }
      const used = reachesOf(items);
      return (["r", "l"] as const)
        .filter((hand) => cls.startsWith("free") || used.has(`${cls}:${hand}`))
        .map((hand) => armPart(cls, hand, ph));
    }),
  };
}

/** The arm item and colours a body `look` wears: no team accent, so two teams of one build share a bake. */
export function armLookOf(look: BodyStackLook): HeldLook {
  const outfit = outfitOf(look.primary);
  const tones = stackTones(look.body, look.cape, outfit, accentOf(look.secondary));
  const { sleeve, hand } = armTones(outfit);
  return {
    item: armItemOf(look.physique.build, look.physique.height),
    accent: 0,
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
