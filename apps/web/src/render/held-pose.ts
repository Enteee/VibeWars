import type { Build, FigureBody, Height } from "@vibewars/game-protocol";
import { isWeaponId, type WeaponId } from "@vibewars/game-core";

import type { AttackClip } from "./weapon-pose.js";
import type { AttackFrame } from "./attack-clock.js";
import { BUILD_SHAPES, HEIGHT_SCALE } from "./figure-body.js";
import {
  armClassOf,
  armHandOf,
  armItemOf,
  armShoulder,
  freeArmClass,
  shaftClassOf,
  withArms,
  type ArmClass,
} from "./arm-geometry.js";
import { anchorOn, heldItems, type HeldItems, type HeldPhysique } from "./held-item-geometry.js";
import { STACK_STEP } from "./sprite-stack.js";
import { VIEW_SQUASH } from "./camera.js";
import { weaponPose } from "./weapon-pose.js";
import { WEAPON_MARK_GEOMETRY, type Point } from "./weapon-mark-geometry.js";

/**
 * Where a held item is and which of its key frames shows (#4348,
 * docs/art/weapon-stack-study.md): the attack clock's phase picks the two
 * key frames it is between and how far, the hand anchor blends between
 * them, and the item itself is the nearer baked frame, never rotated.
 * No Phaser here: plain numbers, so it can be tested in Node.
 */

/** Every held item's geometry: the bows' curves are the weapon marks'. */
export const HELD_ITEMS: HeldItems = withArms(heldItems(WEAPON_MARK_GEOMETRY));

/** The shoulder, lean and height a hand anchor depends on. */
export function heldPhysique(body: FigureBody): HeldPhysique {
  const shape = BUILD_SHAPES[body.build];
  return { sh: shape.shoulder, lean: shape.lean, hs: HEIGHT_SCALE[body.height] };
}

/** Which key frames an attack is between, and how far on the way (0 … 1). */
export interface KeyBlend {
  readonly from: string;
  readonly to: string;
  readonly t: number;
}

const still = (key: string): KeyBlend => ({ from: key, to: key, t: 0 });
const between = (from: string, to: string, t: number): KeyBlend => ({ from, to, t });

/** A chain of key frames walked by `progress`: the pair it is in, and how far along it. */
function chain(keys: readonly string[], progress: number): KeyBlend {
  const last = keys.length - 1;
  const at = Math.min(Math.max(progress, 0), 1) * last;
  const i = Math.min(Math.floor(at), last - 1);
  return between(keys[i] ?? "carry", keys[i + 1] ?? "carry", at - i);
}

/** The class of weapon a key-frame set follows. */
function classOf(weaponId: string): "melee" | "bow" | "cast" {
  return weaponId.endsWith("bow")
    ? "bow"
    : weaponId === "wand" || weaponId === "staff"
      ? "cast"
      : "melee";
}

/**
 * The key frames `clip` of `weaponId` is between (the study's table):
 * wind-up and strike lead into the hit, the hold keeps the strike, the
 * recovery eases back to the carry.
 */
export function keyBlend(weaponId: string, clip: AttackClip): KeyBlend {
  const cls = classOf(weaponId);
  const swing: Record<
    typeof cls,
    { up: readonly string[]; hit: KeyBlend; hold: string; back: string }
  > = {
    melee: {
      up: ["carry", "windup"],
      hit: between("windup", "strike", 0),
      hold: "strike",
      back: "follow",
    },
    bow: {
      up: ["carry", "draw", "full"],
      hit: between("full", "release", 0),
      hold: "release",
      back: "release",
    },
    cast: {
      up: ["carry", "raise"],
      hit: between("raise", "release", 0),
      hold: "release",
      back: "release",
    },
  };
  const set = swing[cls];
  switch (clip.phase) {
    case "rest":
      return still("carry");
    case "wind-up":
    case "raise":
      return chain(set.up, clip.progress);
    case "strike":
      return between(set.hit.from, set.hit.to, clip.progress);
    case "hold":
      return still(set.hold);
    case "recover":
      return between(set.back, "carry", clip.progress);
    case "settle": {
      const from = keyBlend(weaponId, clip.from);
      return between(from.t < 0.5 ? from.from : from.to, "carry", clip.progress);
    }
  }
}

/** One sprite to draw: an item's key frame in one hand, where it is held, how opaque. */
export interface HeldSprite {
  readonly item: string;
  readonly key: string;
  readonly hand: "r" | "l";
  /** Screen offset from the centre of the feet, body radii; y grows down. */
  readonly dx: number;
  readonly dy: number;
  /** Nearer the camera than the body's centre: it draws over the figure. */
  readonly front: boolean;
  readonly alpha: number;
}

/** What `heldSprites` needs of a body. */
export interface HeldBody {
  readonly weaponId: string | undefined;
  readonly offhandId: string | undefined;
  readonly physique: HeldPhysique;
  /** The facing the figure is drawn at, radians. */
  readonly facing: number;
  /** Casting a spell: the focus is raised, the shield held up. */
  readonly casting: boolean;
}

/** Whether a weapon id names one of the items. */
const knownWeapon = (id: string | undefined): id is WeaponId => id !== undefined && isWeaponId(id);

/** A world offset of the body frame at `facing`, as the screen sees it. */
function project(
  x: number,
  y: number,
  z: number,
  facing: number,
): { readonly dx: number; readonly dy: number; readonly ground: number } {
  const wx = x * Math.cos(facing) - y * Math.sin(facing);
  const wy = x * Math.sin(facing) + y * Math.cos(facing);
  return { dx: wx, dy: wy * VIEW_SQUASH - z - STACK_STEP, ground: wy };
}

/**
 * The sprites a standing body holds at `frame`: its weapon, then its
 * off-hand unless the weapon takes both hands. A spear in flight, or
 * not yet back, is none.
 */
export function heldSprites(items: HeldItems, body: HeldBody, frame: AttackFrame): HeldSprite[] {
  const out: HeldSprite[] = [];
  const add = (item: string, blend: KeyBlend, alpha: number): void => {
    const shown = blend.t < 0.5 ? blend.from : blend.to;
    const fresh = items.partsOf(item, shown);
    for (const part of fresh) {
      // The grip sits in the baked arm's hand, so the two never drift apart.
      const spot = project(
        ...anchorOn(armHandOf(armClassOf(part.anchor, part.hand), part.hand), body.physique),
        body.facing,
      );
      out.push({
        item,
        key: shown,
        hand: part.hand,
        dx: spot.dx,
        dy: spot.dy,
        front: spot.ground > 0,
        alpha,
      });
    }
  };
  if (knownWeapon(body.weaponId)) {
    const posed = weaponPose(body.weaponId, frame.clip, frame.hit, frame.offHand);
    if (posed.alpha > 0) {
      add(body.weaponId, keyBlend(body.weaponId, frame.clip), posed.alpha);
    }
  } else {
    add("unarmed", keyBlend("unarmed", frame.clip), 1);
  }
  const twoHanded = body.weaponId !== undefined && TWO_HANDED.has(body.weaponId);
  if (!twoHanded && (body.offhandId === "shield" || body.offhandId === "focus")) {
    const key = body.offhandId === "shield" ? "raised" : "held";
    add(body.offhandId, still(body.casting ? key : "carry"), 1);
  }
  return out;
}

/** The weapons held in both hands: they draw no off-hand. */
const TWO_HANDED: ReadonlySet<string> = new Set([
  "spear",
  "hammer",
  "scythe",
  "staff",
  "shortbow",
  "longbow",
  "flatbow",
  "recurve-bow",
  "hornbow",
]);

/**
 * The far end of the held weapon at `frame` (#3320): the point of it
 * farthest from the body's centre on the ground, where a cast's glow sits,
 * in screen pixels for a body of radius `r` at `x`, `y`; `undefined` with
 * no weapon.
 */
/** Held items are drawn this much larger than the bake's true size, so they read at the default zoom (qa-tester, #4348). */
export const HELD_DISPLAY_BOOST = 1.4;

export function heldTip(
  items: HeldItems,
  body: HeldBody,
  frame: AttackFrame,
  x: number,
  y: number,
  r: number,
): Point | undefined {
  if (!knownWeapon(body.weaponId)) {
    return undefined;
  }
  const sprite = heldSprites(items, { ...body, offhandId: undefined }, frame)[0];
  if (sprite === undefined) {
    return undefined;
  }
  const part = items.partsOf(sprite.item, sprite.key).find((p) => p.hand === sprite.hand);
  if (part === undefined) {
    return undefined;
  }
  const cos = Math.cos(body.facing);
  const sin = Math.sin(body.facing);
  let best: { readonly px: number; readonly py: number; readonly d: number } | undefined;
  for (const slice of part.slices) {
    for (const [u, v] of slice.poly) {
      const wx = (u * cos - v * sin) * HELD_DISPLAY_BOOST;
      const wy = (u * sin + v * cos) * HELD_DISPLAY_BOOST;
      const px = sprite.dx + wx;
      const py = sprite.dy + wy * VIEW_SQUASH - slice.z * HELD_DISPLAY_BOOST;
      const d = px * px + py * py;
      if (best === undefined || d > best.d) {
        best = { px, py, d };
      }
    }
  }
  return best === undefined ? undefined : { x: x + best.px * r, y: y + best.py * r };
}

/** One arm to draw (#4349): its class, whose it is and where its shoulder is, as a held sprite's. */
export interface ArmSprite {
  readonly item: string;
  readonly key: ArmClass;
  readonly hand: "r" | "l";
  readonly dx: number;
  readonly dy: number;
  readonly front: boolean;
}

/**
 * The two arms of a body at `frame` (#4349): a hand holding an item
 * reaches the class its key frame's anchor is in, a free one hangs and
 * swings with `stride`, or leans with a cast.
 */
export function armSprites(
  items: HeldItems,
  body: HeldBody,
  frame: AttackFrame,
  build: string,
  height: string,
  motion: { readonly stride: number; readonly lean: number },
): ArmSprite[] {
  const held = new Map<"r" | "l", ArmClass>();
  for (const sprite of heldSprites(items, body, frame)) {
    const part = items.partsOf(sprite.item, sprite.key).find((p) => p.hand === sprite.hand);
    if (part !== undefined) {
      held.set(sprite.hand, armClassOf(part.anchor, sprite.hand));
    }
    // A two-hander's off hand takes the shaft.
    const frameOf = items.poses[sprite.item]?.[sprite.key];
    const shaft = frameOf === undefined ? undefined : shaftClassOf(frameOf);
    if (sprite.hand === "r" && shaft !== undefined) {
      held.set("l", shaft);
    }
  }
  const item = armItemOf(build as Build, height as Height);
  return (["r", "l"] as const).map((hand) => {
    const key = held.get(hand) ?? freeArmClass(motion.stride, motion.lean);
    const [x, y, z] = armShoulder(key);
    const spot = project(...anchorOn([x, hand === "r" ? y : -y, z], body.physique), body.facing);
    return { item, key, hand, dx: spot.dx, dy: spot.dy, front: spot.ground > 0 };
  });
}
