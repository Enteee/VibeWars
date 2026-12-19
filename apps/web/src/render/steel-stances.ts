/**
 * The Steel stances (#5485), after `docs/art/5273-steel-stances-study.md`:
 * a stance is a mark in the renderer's band at the feet, never a new ring,
 * and the place says what it does. The band, its speed streaks, the weapon
 * pose and the floats stay the renderer's; the band's top stays free for
 * the Mesmer charms.
 *
 * - **The stride** is speed: two steel spurs on the band's back pointing
 *   along `moving`, the second 4.4 u behind, iron-outlined and lit on
 *   their leading edges. Standing, one short spur behind `facing`.
 * - **The charge**: a chevron 0.8 rad round from `facing` on the weapon
 *   hand's side, r+7.6..r+11, stroked like board A's bite: thin
 *   (Enraging Charge), wide and heavy (Bull's Charge), lit (Charging
 *   Strike). The only mark past r+7.
 * - **The elite's hairline**: board A's gold line along the elite's marks.
 *
 * Taken, one pale ring leaves the band. Run out, replaced or stripped, the
 * marks fade; spent by a use (`spentBy`) or a swing (`endedBySwing`), they
 * are thrown forward along `facing` off a six-point spark at the band's
 * front. No amount drives a look. 1B2 adds the teeth and the plate here.
 */

import type { Box } from "./graphics-cull.js";
import { STANCE_BAND_OFFSET } from "./body-rings.js";
import type {
  OnBodyArt,
  OnBodyEnd,
  OnBodyFrame,
  Point,
  SignaturePainter,
} from "./skill-signatures.js";
import { none } from "./air-strikes.js";
import {
  ELITE_GOLD,
  IRON,
  paintSpark,
  RIM,
  step,
  STEEL,
  STEEL_EDGE,
  stroke,
  turn,
} from "./steel-vocab.js";

/** The band's outer edge past the body's, u: its stroke spans r+0.5..r+2. */
const OUT = STANCE_BAND_OFFSET + 0.75;
/** The first spur's back past the band, and the second's behind it, u. */
const SPUR_BACK = OUT + 0.5;
const SPUR_GAP = 4.4;
/** A spur's reach forward, its arms out and back, u: moving, and folded standing. */
const SPUR = { tip: 3, arm: 4.4, tail: 3.2 } as const;
const SPUR_FOLDED = { tip: 1.8, arm: 3.2, tail: 1.8 } as const;
const SPUR_OUTLINE = 0.8;
const SPUR_EDGE = 0.7;
const ELITE_WIDTH = 0.5;
/** The charge: round from `facing` toward the weapon hand, rad; its centre past the band, u; its point ahead. */
const CHARGE_TURN = 0.8;
const CHARGE_OUT = OUT + 5.6;
const CHARGE_POINT = 3.4;
/** The farthest any mark reaches past the body's edge, u: under the bars. */
export const STANCE_REACH = 12;

/** Board A's bite strokes per charge: outline, body and lit edge widths, its half-width. */
interface ChargeShape {
  readonly outline: number;
  readonly body: number;
  readonly lit: number;
  readonly wide: number;
}

export const ENRAGING: ChargeShape = { outline: 2.6, body: 1.4, lit: 0.5, wide: 3.6 };
export const BULL: ChargeShape = { outline: 4.4, body: 2.8, lit: 0, wide: 4.6 };
export const STRIKE: ChargeShape = { outline: 3.4, body: 2.2, lit: 0.8, wide: 3.6 };

/** A speed stance's marks: the stride, its charge if any, and whether it is elite. */
export interface SpeedStance {
  readonly charge?: ChargeShape;
  readonly elite: boolean;
}

/** The taking ring's life, s, and how far it leaves the band, u. */
export const TAKEN_SECONDS = 0.15;
const TAKEN_OUT = 4;
/** The spend's life, s; the fade's, and the spend's held frame under reduced motion. */
export const SPEND_SECONDS = 0.25;
export const FADE_SECONDS = 0.3;
/** How far the spend throws the marks along `facing`, u: from, and over its life. */
const THROW_FROM = 2;
const THROW = 6;
/** The spend's spark: past the band's front, u; its radius. */
const SPARK_OUT = OUT + 1;
const SPARK_RADIUS = 3.4;

/** The stride: two spurs on the band's back along `moving`, or one folded behind `facing` standing. */
function paintStride(
  painter: SignaturePainter,
  frame: OnBodyFrame,
  at: Point,
  elite: boolean,
  alpha: number,
): void {
  const way = frame.moving ?? frame.facing;
  const shape = frame.moving === undefined ? SPUR_FOLDED : SPUR;
  const count = frame.moving === undefined ? 1 : 2;
  const side = turn(way, Math.PI / 2);
  // The far spur first, so the near one lies over it.
  for (let index = count - 1; index >= 0; index -= 1) {
    const back = step(at, way, -(frame.radius + SPUR_BACK + index * SPUR_GAP));
    const tip = step(back, way, shape.tip);
    const heel = step(back, way, -shape.tail);
    const left = step(heel, side, shape.arm);
    const right = step(heel, side, -shape.arm);
    const inner = step(back, way, -shape.tail * 0.35);
    const k = index === 0 ? 1 : 0.8;
    const spur = [tip, left, inner, right];
    painter.fillStyle(STEEL, k * alpha);
    painter.fillPoints(spur, true);
    painter.lineStyle(SPUR_OUTLINE, IRON, alpha);
    painter.strokePoints(spur, true);
    stroke(painter, [left, tip, right], SPUR_EDGE, STEEL_EDGE, (index === 0 ? 1 : 0.7) * alpha);
    if (elite && index === 0) {
      stroke(painter, [left, tip, right], ELITE_WIDTH, ELITE_GOLD, alpha);
    }
  }
}

/** The charge: a chevron round from `facing` on the weapon hand's side, pointing along it. */
function paintCharge(
  painter: SignaturePainter,
  frame: OnBodyFrame,
  at: Point,
  shape: ChargeShape,
  elite: boolean,
  alpha: number,
): void {
  const way = frame.facing;
  const side = turn(way, Math.PI / 2);
  const centre = step(at, turn(way, CHARGE_TURN), frame.radius + CHARGE_OUT);
  const tip = step(centre, way, CHARGE_POINT);
  const chevron = [step(centre, side, shape.wide), tip, step(centre, side, -shape.wide)];
  stroke(painter, chevron, shape.outline, IRON, alpha);
  stroke(painter, chevron, shape.body, STEEL, alpha);
  if (shape.lit > 0) {
    stroke(painter, chevron, shape.lit, STEEL_EDGE, alpha);
  }
  if (elite) {
    const back = -(shape.outline * 0.5 + 0.4);
    stroke(
      painter,
      chevron.map((point) => step(point, way, back)),
      ELITE_WIDTH,
      ELITE_GOLD,
      alpha,
    );
  }
}

/** Every mark of `stance` on `frame`'s band, its feet moved to `at`. */
function paintMarks(
  painter: SignaturePainter,
  frame: OnBodyFrame,
  stance: SpeedStance,
  at: Point,
  alpha: number,
): void {
  paintStride(painter, frame, at, stance.elite, alpha);
  if (stance.charge !== undefined) {
    paintCharge(painter, frame, at, stance.charge, stance.elite, alpha);
  }
}

/** The taking ring: one pale ring leaving the band for 150 ms from `startedAt`; none under reduced motion. */
function paintTaken(painter: SignaturePainter, frame: OnBodyFrame): void {
  if (frame.reducedMotion || frame.startedAt === null) {
    return;
  }
  const t = (frame.clock - frame.startedAt) / TAKEN_SECONDS;
  if (t < 0 || t >= 1) {
    return;
  }
  painter.lineStyle(1.2, RIM, 0.9 * (1 - t));
  painter.strokeCircle(frame.at.x, frame.at.y, frame.radius + STANCE_BAND_OFFSET + TAKEN_OUT * t);
}

/** Whether a use or a swing ended the stance, rather than its time, a new stance or a strip. */
export function spentOf(frame: OnBodyFrame): boolean {
  return frame.spentBy !== null || frame.endedBySwing;
}

/** The end beat: the spend when a use or swing ended it, the fade otherwise. */
function speedEnd(stance: SpeedStance): OnBodyEnd {
  return {
    seconds: FADE_SECONDS,
    paint(painter, frame, t) {
      const age = t * FADE_SECONDS;
      const front = step(frame.at, frame.facing, frame.radius + SPARK_OUT);
      if (!spentOf(frame)) {
        if (!frame.reducedMotion) {
          paintMarks(painter, frame, stance, frame.at, 1 - t);
        }
        return;
      }
      if (frame.reducedMotion) {
        // One frame, held: the spark at the band's front, the band bare.
        paintSpark(painter, front, SPARK_RADIUS, 1);
        return;
      }
      const k = age / SPEND_SECONDS;
      if (k >= 1) {
        return;
      }
      const thrown = step(frame.at, frame.facing, THROW_FROM + THROW * k);
      paintMarks(painter, frame, stance, thrown, 1 - 0.85 * k);
      paintSpark(painter, front, SPARK_RADIUS * (1 - 0.4 * k), 1 - 0.5 * k);
    },
  };
}

/**
 * Everything a stance paints round a body at `x`, `y` of `radius`: the band's
 * marks, the spend's throw past them, and half the heaviest stroke.
 */
function stanceBounds(x: number, y: number, _tall: number, radius: number): Box {
  const reach = radius + STANCE_REACH + THROW_FROM + THROW + BULL.outline / 2;
  return { left: x - reach, top: y - reach, right: x + reach, bottom: y + reach };
}

/** A speed stance's look (#5485): the stride, its charge, the taking ring, and its end beat. */
export function speedStance(stance: SpeedStance): OnBodyArt {
  return {
    paintUnder: none,
    paintOver(painter, frame) {
      paintMarks(painter, frame, stance, frame.at, 1);
      paintTaken(painter, frame);
    },
    bounds: stanceBounds,
    end: speedEnd(stance),
  };
}
