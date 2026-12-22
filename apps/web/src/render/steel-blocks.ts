/**
 * The Steel blocks (#5600), after `docs/art/5273-steel-blocks-study.md`:
 * board J, Tactics, the held guard. A block stance is one small steel shape
 * in board B's band, the same shape at three places, and its block is
 * board A's guard flaring on one of them.
 *
 * - **The guard mark**: the stance's shape at the right and left flanks,
 *   each 0.3 rad above level, and at the bottom, centred at r+1.85,
 *   iron-outlined steel lit on its outer edge, as B's marks are. The top
 *   sector stays free (Arcane's charms, Monk 4A's crescents) and so do the
 *   diagonals (B's plate). In game the shapes read only as "a guard"; which
 *   stance is worn is the status icon's to say.
 * - **The flare**: on the body's `blocked` guard beat, A's guard (its spark
 *   and three splinters, fanned outward) on the place nearest `facing` that
 *   keeps clear of the body's own bar line and of any standing body at
 *   melee range round it; none if no place clears. It never says which
 *   status blocked, nor aims at an attacker.
 * - **Soldier's dim**: Soldier's Defense's bars at 40% while the body wears
 *   no shout or chant, lit while it does.
 *
 * Taken, B's taking ring; ended, B's spend or fade. Bonetti's Defense and
 * Wary Stance pay their Energy with A's glint, on the trigger's message.
 * No amount drives a look.
 */

import { findStatusDefinition } from "@vibewars/game-core";
import { STACK_HEIGHT } from "./sprite-stack.js";
import { ACTOR_RADIUS } from "./arena-snapshot.js";
import { STANCE_BAND_OFFSET } from "./body-rings.js";
import { capped } from "./fire-signatures.js";
import { GUARD_BEAT_SECONDS } from "./guard-beats.js";
import type {
  OnBodyArt,
  OnBodyFrame,
  Point,
  SignaturePainter,
  SkillSignature,
} from "./skill-signatures.js";
import { paintGuard, TRIGGER_GLINT } from "./steel-blows.js";
import { paintTaken, stanceEnd, THROWN } from "./steel-stances.js";
import { BRASS, IRON, IRON_DARK, overBand, step, STEEL, STEEL_EDGE, turn } from "./steel-vocab.js";

/** The six worn guards' shapes, one per stance. */
export type GuardKind = "stud" | "wedge" | "buckler" | "bars" | "bell" | "lens";

/** How far above level the flanks sit, rad: clear of B's plate on the diagonals. */
export const FLANK = 0.3;
/** The three places round the band, rad off the right: the right flank, the bottom, the left flank. */
export const PLACES: readonly number[] = [-FLANK, Math.PI / 2, Math.PI + FLANK];
/** Where a mark's middle sits past the body's rim, u: just outside the band's centre line. */
export const MID = STANCE_BAND_OFFSET + 0.6;
/** The shapes' scale over their unit sketch. */
const K = 1.2;
const OUTLINE = 0.8;
const EDGE = 0.6;
/** Soldier's Defense's bars with no shout or chant worn: a state, not a motion. */
export const DIM = 0.4;

/** The flare's spark radius and its splinters' far end off the place, u: A's guard. */
const SPARK_RADIUS = 6;
const SPLINTER_END = 10;
const SPLINTER_FAN = 0.8;
/**
 * A body standing at melee range, rims touching, as the flare's place keeps
 * clear of it: no frame names a neighbour, so one is assumed in each of the
 * eight directions, standing at a figure's height.
 */
const NEIGHBOUR_TALL = STACK_HEIGHT * ACTOR_RADIUS;
const EIGHT: readonly Point[] = Array.from({ length: 8 }, (_, index) =>
  turn({ x: 1, y: 0 }, (index * Math.PI) / 4),
);

/** A way round the band: `angle` rad off the right. */
function round(angle: number): Point {
  return { x: Math.cos(angle), y: Math.sin(angle) };
}

/** Iron-outlined steel, every guard's skin. */
function skin(painter: SignaturePainter, points: readonly Point[], alpha: number): void {
  painter.fillStyle(STEEL, alpha);
  painter.fillPoints(points, true);
  painter.lineStyle(OUTLINE, IRON, alpha);
  painter.strokePoints(points, true);
}

/** The lit outer edge. */
function lit(painter: SignaturePainter, points: readonly Point[], alpha: number): void {
  painter.lineStyle(EDGE, STEEL_EDGE, alpha);
  painter.strokePoints(points, false);
}

/**
 * One guard shape with its middle at `m`, `out` pointing away from the body:
 * each fits r-1..r+4.8 and 6 u along the band.
 */
function paintShape(
  painter: SignaturePainter,
  kind: GuardKind,
  m: Point,
  out: Point,
  alpha: number,
): void {
  const by = turn(out, Math.PI / 2);
  const at = (a: number, b: number): Point => step(step(m, out, a * K), by, b * K);
  switch (kind) {
    case "stud":
      skin(painter, [at(-2, -2), at(2, -2), at(2, 2), at(-2, 2)], alpha);
      lit(painter, [at(2, -1.6), at(2, 1.6)], alpha);
      return;
    case "wedge":
      skin(painter, [at(-2.3, -2.4), at(2.4, 0), at(-2.3, 2.4)], alpha);
      lit(painter, [at(-1.6, -1.9), at(2.1, 0)], alpha);
      return;
    case "buckler":
      painter.fillStyle(STEEL, alpha);
      painter.fillCircle(m.x, m.y, 2.4 * K);
      painter.lineStyle(OUTLINE, IRON, alpha);
      painter.strokeCircle(m.x, m.y, 2.4 * K);
      painter.fillStyle(BRASS, alpha);
      painter.fillCircle(m.x, m.y, 0.9 * K);
      return;
    case "bars":
      for (const b of [-1.3, 1.3]) {
        skin(
          painter,
          [at(-2.3, b - 0.6), at(2.3, b - 0.6), at(2.3, b + 0.6), at(-2.3, b + 0.6)],
          alpha,
        );
      }
      lit(painter, [at(2.3, -1.9), at(2.3, -0.7)], alpha);
      lit(painter, [at(2.3, 0.7), at(2.3, 1.9)], alpha);
      return;
    case "bell": {
      const rim = Array.from({ length: 11 }, (_, index) => {
        const th = -Math.PI / 2 + (index / 10) * Math.PI;
        return at(-1.6 + Math.cos(th) * 3.6, Math.sin(th) * 2.5);
      });
      skin(painter, rim, alpha);
      lit(
        painter,
        rim.slice(3, 8).map((p) => step(p, out, -0.5)),
        alpha,
      );
      return;
    }
    case "lens": {
      const top: Point[] = [];
      const bottom: Point[] = [];
      for (let index = 0; index <= 8; index += 1) {
        const k = index / 8;
        const h = Math.sin(Math.PI * k) * 1.5;
        top.push(at(h, -2.6 + 5.2 * k));
        bottom.push(at(-h, -2.6 + 5.2 * k));
      }
      skin(painter, [...top, ...bottom.slice(1, -1).reverse()], alpha);
      lit(painter, top.slice(2, 7), alpha);
      painter.fillStyle(IRON_DARK, alpha);
      painter.fillCircle(m.x, m.y, 0.75 * K);
      return;
    }
  }
}

/** Where a place's mark sits round feet `at` of `radius`. */
export function placeAt(at: Point, radius: number, angle: number): Point {
  return step(at, round(angle), radius + MID);
}

/** Whether a body wears a shout or a chant: what lights Soldier's Defense's bars. */
export function shouted(worn: readonly string[]): boolean {
  return worn.some((id) => {
    const category = findStatusDefinition(id)?.category;
    return category === "shout" || category === "chant";
  });
}

/** The guard mark round feet `at`: `kind` at the three places. */
function paintMark(
  painter: SignaturePainter,
  frame: OnBodyFrame,
  kind: GuardKind,
  at: Point,
  alpha: number,
): void {
  const dim = kind === "bars" && !shouted(frame.worn) ? DIM : 1;
  for (const angle of PLACES) {
    paintShape(painter, kind, placeAt(at, frame.radius, angle), round(angle), alpha * dim);
  }
}

/** The points that bound A's guard on `m`, splinters along `out`: the spark's tips and the splinters' ends. */
function flarePoints(m: Point, out: Point): Point[] {
  return [
    ...EIGHT.filter((_, index) => index % 2 === 0).map((way) => step(m, way, SPARK_RADIUS)),
    ...[-1, 0, 1].map((index) => step(m, turn(out, index * SPLINTER_FAN), SPLINTER_END)),
  ];
}

/**
 * The flare's place: the one nearest `facing` whose spark and splinters stay
 * under the body's own bar line and every standing neighbour's at melee
 * range; `undefined` when none does.
 */
export function flarePlace(frame: OnBodyFrame): number | undefined {
  const bodies = [
    { at: frame.at, tall: frame.tall },
    ...EIGHT.map((way) => ({ at: step(frame.at, way, 2 * frame.radius), tall: NEIGHBOUR_TALL })),
  ];
  const facing = Math.atan2(frame.facing.y, frame.facing.x);
  const off = (angle: number): number =>
    Math.abs(Math.atan2(Math.sin(angle - facing), Math.cos(angle - facing)));
  return [...PLACES]
    .sort((a, b) => off(a) - off(b))
    .find((angle) =>
      flarePoints(placeAt(frame.at, frame.radius, angle), round(angle)).every((point) =>
        bodies.every((body) => !overBand(point, body)),
      ),
    );
}

/** The flare on a standing `blocked` beat: lit at full under reduced motion, fading otherwise. */
function paintFlare(painter: SignaturePainter, frame: OnBodyFrame): void {
  const beat = frame.guardBeat;
  if (beat?.kind !== "blocked") {
    return;
  }
  const age = frame.clock - beat.at;
  if (age < 0 || age >= GUARD_BEAT_SECONDS) {
    return;
  }
  const angle = flarePlace(frame);
  if (angle === undefined) {
    return;
  }
  const alpha = frame.reducedMotion ? 1 : 1 - age / GUARD_BEAT_SECONDS;
  paintGuard(painter, placeAt(frame.at, frame.radius, angle), alpha, round(angle));
}

/** A worn guard's bounds: the marks, the flare's splinters past them, and the spend's throw. */
function guardBounds(x: number, y: number, _tall: number, radius: number) {
  const reach = radius + MID + SPLINTER_END + THROWN + OUTLINE;
  return { left: x - reach, top: y - reach, right: x + reach, bottom: y + reach };
}

/** A worn guard's look (#5600): its mark, the taking ring, the flare on a block, and B's end. */
export function wornGuard(kind: GuardKind): OnBodyArt {
  return {
    paintUnder() {
      // The marks are in the band.
    },
    paintOver(painter, frame) {
      paintMark(painter, frame, kind, frame.at, 1);
      paintTaken(painter, frame);
      paintFlare(painter, frame);
    },
    bounds: guardBounds,
    end: stanceEnd((painter, frame, at, alpha) => {
      paintMark(painter, frame, kind, at, alpha);
    }),
  };
}

/** Disciplined Stance (#5600): the stud. */
export const DISCIPLINED_STANCE: SkillSignature = { onBody: wornGuard("stud") };
/** Defensive Stance (#5600): the wedge. */
export const DEFENSIVE_STANCE: SkillSignature = { onBody: wornGuard("wedge") };
/** Shield Stance (#5600): the buckler, its boss brass. */
export const SHIELD_STANCE: SkillSignature = { onBody: wornGuard("buckler") };
/** Soldier's Defense (#5600): the bars, dim with no shout or chant worn. */
export const SOLDIERS_DEFENSE: SkillSignature = { onBody: wornGuard("bars") };
/** Bonetti's Defense (#5600): the bell, and A's glint for the Energy a blocked melee attack pays. */
export const BONETTIS_DEFENSE = capped({ onBody: wornGuard("bell"), impact: TRIGGER_GLINT });
/** Wary Stance (#5600): the lens, and A's glint for the Energy a blocked attack skill pays. */
export const WARY_STANCE = capped({ onBody: wornGuard("lens"), impact: TRIGGER_GLINT });
