/**
 * Board E, Axe Mastery's crits, pierces and sweeps (`docs/art/5273-steel-sweeps-study.md`),
 * drawn on board D's chop (`steel-axe.ts`): every row is an `axeSignature`, and
 * board E's marks are payoffs on it.
 *
 * - **The crit mark**, the general axe crit (`hit.critical`): D's pale flash,
 *   Decapitate's, moved to the wedge's tip on the chop's line, over an iron
 *   under-star, with a lit core. No line, never at the neck.
 * - **The drive**, the pierce (from the skill id, since no event carries armor
 *   penetration): a second, longer dark wedge from the wedge's base, run past the
 *   body's centre, its upper face lit its whole length, the rim parted either side
 *   of the base. No haft: that is D's lodged head.
 * - **The axe interrupt** (`hit.interrupted`): board A's spark at the foe's weapon
 *   hand, and two iron shards falling from it. No lodged head, no lever.
 *
 * No amount drives a look: the bonus damage, the armor penetration, the
 * adrenaline and the disable's seconds are the catalog's.
 */
import { clamp01 } from "./fire-signatures.js";
import type { Point, SignaturePainter } from "./skill-signatures.js";
import { type AxePayoff, type AxeSwing, axeSignature, CRIT_FLASH } from "./steel-axe.js";
import { BLOW_SECONDS, blowAlpha, foeHand, HEAVY } from "./steel-blows.js";
import {
  along,
  chestAt,
  IRON,
  IRON_DARK,
  paintSpark,
  STEEL_EDGE,
  star,
  step,
  stroke,
  turn,
} from "./steel-vocab.js";

/** The crit mark at weight 1: the flash, its iron under-star and lit core, px. */
export const MARK_RADIUS = 6.5;
const MARK_UNDER = 8;
const MARK_CORE = 2.8;
/** How far past the wedge's tip the mark sits, along the chop, at weight 1. */
const MARK_PAST = 3;
/** The wedge's tip past the bite, at weight 1, as D's `paintWedge` draws it. */
const WEDGE_POINT = 3;

/** The drive: from behind the rim point to past the body's centre, and its width at the base, px. */
export const DRIVE_BACK = 4;
export const DRIVE_ON = 12;
const DRIVE_HALF = 2.8;
/** The rim parted either side of the drive's base: each tick's offset and length, px. */
const PART_OFF = 4.2;
const PART_LONG = 3;

/** The axe interrupt's spark at the foe's hand, and its iron under-star, px. */
export const HAND_SPARK = 5.5;
const HAND_UNDER = 6.5;
/** The two shards: how far below the hand each comes to rest, and their length, px. */
export const SHARD_DROPS = [6, 11] as const;
const SHARD_LONG = 3.2;
/** Where a shard starts its fall, as a share of its drop. */
const SHARD_FROM = 0.35;

/** The wedge's tip, where a chop of weight `k` points into the body. */
function wedgeTip(swing: AxeSwing, k: number): Point {
  return step(swing.bite, along(swing.pivot, swing.bite), WEDGE_POINT * k);
}

/** The crit mark at weight `k`: the pale flash at the wedge's tip, on an iron star, with a lit core, when the hit was critical. */
export function critMark(k: number): AxePayoff {
  return (painter, frame, hit, swing) => {
    const alpha = blowAlpha(frame.age, frame.reducedMotion);
    if (!hit.critical || alpha <= 0) {
      return;
    }
    const at = step(wedgeTip(swing, k), along(swing.pivot, swing.bite), MARK_PAST * k);
    star(painter, at, MARK_UNDER * k, IRON_DARK, 0.9 * alpha, 6);
    star(painter, at, MARK_RADIUS * k, CRIT_FLASH, 0.95 * alpha, 6);
    star(painter, at, MARK_CORE * k, STEEL_EDGE, alpha, 4);
  };
}

/** The drive: a second, longer dark wedge from the bite, run past the body's centre, lit along its upper face, the rim parted at its base. */
export const drive: AxePayoff = (painter, frame, _hit, swing) => {
  const alpha = blowAlpha(frame.age, frame.reducedMotion);
  if (alpha <= 0) {
    return;
  }
  const way = along(swing.pivot, swing.bite);
  const side = turn(way, Math.PI / 2);
  const point = step(swing.bite, way, DRIVE_ON);
  const back = step(swing.bite, way, -DRIVE_BACK);
  const a = step(back, side, DRIVE_HALF);
  const b = step(back, side, -DRIVE_HALF);
  painter.fillStyle(IRON_DARK, alpha);
  painter.fillPoints([a, point, b], true);
  painter.lineStyle(1, IRON, alpha);
  painter.strokePoints([a, point, b], true);
  stroke(painter, [a.y < b.y ? a : b, point], 1.1, STEEL_EDGE, alpha);
  for (const k of [-1, 1]) {
    const from = step(swing.bite, side, k * PART_OFF);
    const to = step(step(from, side, k * PART_LONG), way, -PART_LONG * 0.5);
    stroke(painter, [from, to], 1.1, STEEL_EDGE, alpha);
  }
};

/** One shard of what the foe held: a short iron sliver with a lit edge. */
function paintShard(painter: SignaturePainter, at: Point, tilt: number, alpha: number): void {
  const way = turn({ x: 1, y: 0 }, tilt);
  const ends = [step(at, way, -SHARD_LONG / 2), step(at, way, SHARD_LONG / 2)];
  stroke(painter, ends, 1.8, IRON, alpha);
  stroke(painter, ends, 0.6, STEEL_EDGE, alpha);
}

/** The axe interrupt: board A's spark at the foe's weapon hand and two shards falling from it, when it interrupted. */
export const axeInterrupt: AxePayoff = (painter, frame, hit, swing) => {
  const alpha = blowAlpha(frame.age, frame.reducedMotion);
  if (!hit.interrupted || alpha <= 0) {
    return;
  }
  const hand = foeHand(chestAt(hit.at, hit.tall), swing.from);
  const fall = frame.reducedMotion
    ? 1
    : SHARD_FROM + (1 - SHARD_FROM) * clamp01(frame.age / BLOW_SECONDS);
  SHARD_DROPS.forEach((drop, index) => {
    const at = { x: hand.x + (index === 0 ? -1.5 : 1.5), y: hand.y + drop * fall };
    paintShard(painter, at, index === 0 ? 0.6 : -0.9, alpha);
  });
  star(painter, hand, HAND_UNDER, IRON_DARK, 0.9 * alpha, 6);
  paintSpark(painter, hand, HAND_SPARK, alpha);
};

// --- Board E, the single-target chops ------------------------------------------------

/** The heavy plain chop, the board's baseline; the crit mark at 1.2. */
export const FURIOUS_AXE = axeSignature({ chop: { heavy: true }, wedge: 1.2, stamp: HEAVY }, [
  critMark(1.2),
]);

/** The chop at 1 and the crit mark, which waits for the hit's flag, never `criticalWhen`. */
export const KEEN_CHOP = axeSignature({ chop: {}, wedge: 1, stamp: 1 }, [critMark(1)]);

/** The chop at 1; the crit mark and the axe interrupt, each on its own flag. */
export const CRITICAL_CHOP = axeSignature({ chop: {}, wedge: 1, stamp: 1 }, [
  critMark(1),
  axeInterrupt,
]);

/** The pierce, for both Penetrating skills: the chop at 1, the drive always, the crit mark over it. */
export const PENETRATING = axeSignature({ chop: {}, wedge: 1, stamp: 1 }, [drive, critMark(1)]);

/** The chop at 1; the axe interrupt when it interrupted, the crit mark when it crit. */
export const DISRUPTING_CHOP = axeSignature({ chop: {}, wedge: 1, stamp: 1 }, [
  critMark(1),
  axeInterrupt,
]);
