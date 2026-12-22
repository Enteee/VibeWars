/**
 * The Steel footing (#5616), after `docs/art/5273-steel-footing-study.md`:
 * board K, Tactics, the Warrior keeping its feet. The worn half:
 *
 * - **The footing mark** (Balanced Stance, Steady Stance worn): one
 *   iron-outlined steel sole along the bottom of B's band, ±0.38 rad round
 *   screen down whatever `facing`, r+0.2..r+2.4, lit on its outer edge,
 *   with cleats under it to r+3.6: Balanced's two at its ends, Steady's one
 *   anchor in its middle and A's gold hairline along it. It stops where
 *   B's plate would begin, and keeps off J's flanks and the top. In game
 *   both read only as "the band weighted at its bottom"; which stance is
 *   worn is the status icon's to say.
 * - **The drill** (Soldier's Stance, Soldier's Speed worn): B's teeth and
 *   B's stride, unchanged in shape and place, lit with a spark-white tick
 *   on each tip while the body wears a shout or chant, the whole mark at
 *   40% while it wears none. A state, never a guess at when a shout landed.
 *
 * Taken, B's taking ring; ended, B's spend or fade, from the mark's own
 * alpha. Steady's stop pays its Energy with A's glint, on the trigger's
 * message; Healing Signet's heal is C's breath.
 *
 * No amount drives a look.
 */

import { capped } from "./fire-signatures.js";
import type {
  OnBodyArt,
  OnBodyFrame,
  Point,
  SignaturePainter,
  SkillSignature,
} from "./skill-signatures.js";
import { TRIGGER_GLINT } from "./steel-blows.js";
import { DIM, shouted } from "./steel-blocks.js";
import { BREATH } from "./steel-signets.js";
import {
  paintStride,
  paintTaken,
  paintTeeth,
  STANCE_REACH,
  stanceEnd,
  strideTip,
  teethTips,
  THROWN,
  type StanceMarks,
} from "./steel-stances.js";
import { ELITE_GOLD, IRON, SPARK, star, step, STEEL, STEEL_EDGE, stroke } from "./steel-vocab.js";

/** The two footing marks: Balanced's two cleats, Steady's anchor and hairline. */
export type FootKind = "balanced" | "steady";

/** The sole's half span round straight down, rad: it ends where B's plate (π/4 ± 0.42) would begin. */
export const SOLE = 0.38;
/** Screen down. */
const DOWN = Math.PI / 2;
/** The sole's inner and outer edges past the body's rim, u. */
export const SOLE_IN = 0.2;
export const SOLE_OUT = 2.4;
/** How far past the rim the cleats reach, u. */
export const CLEAT = 3.6;
/** Where Steady's gold hairline runs, past the rim, u. */
const HAIR_AT = 1.3;
/** Balanced's cleats: their half-width at the root and how far in from the sole's ends, rad. */
const END_CLEAT = 0.07;
/** Steady's anchor's half-width at the root, rad. */
const ANCHOR = 0.11;
/** How many steps the sole's arcs take. */
const ARC_STEPS = 10;

const OUTLINE = 0.8;
const EDGE = 0.6;
const CLEAT_EDGE = 0.5;
const HAIR = 0.5;

/** The drill's lit tick: a six-point spark on each tip, u across. */
export const TICK = 1.6;

function round(angle: number): Point {
  return { x: Math.cos(angle), y: Math.sin(angle) };
}

/** A point round feet `at`, `past` the rim of `radius`, at screen angle `angle`. */
function on(at: Point, radius: number, past: number, angle: number): Point {
  return step(at, round(angle), radius + past);
}

/** An arc across the sole's span, `past` the rim, its ends left off when `inner`. */
function soleArc(at: Point, radius: number, past: number, inner = false): Point[] {
  const points: Point[] = [];
  for (let index = inner ? 1 : 0; index <= (inner ? ARC_STEPS - 1 : ARC_STEPS); index += 1) {
    points.push(on(at, radius, past, DOWN - SOLE + (index / ARC_STEPS) * SOLE * 2));
  }
  return points;
}

/** Iron-outlined steel. */
function skin(painter: SignaturePainter, points: readonly Point[], alpha: number): void {
  painter.fillStyle(STEEL, alpha);
  painter.fillPoints(points, true);
  painter.lineStyle(OUTLINE, IRON, alpha);
  painter.strokePoints(points, true);
}

/** A cleat under the sole at `angle`, `half` rad wide at its root, lit on its foot. */
function paintCleat(
  painter: SignaturePainter,
  at: Point,
  radius: number,
  angle: number,
  half: number,
  alpha: number,
): void {
  const points = [
    on(at, radius, SOLE_OUT - 0.2, angle - half),
    on(at, radius, CLEAT, angle - half * 0.35),
    on(at, radius, CLEAT, angle + half * 0.35),
    on(at, radius, SOLE_OUT - 0.2, angle + half),
  ];
  skin(painter, points, alpha);
  stroke(painter, points.slice(1, 3), CLEAT_EDGE, STEEL_EDGE, alpha);
}

/** The footing mark round feet `at`: the sole, its cleats, and Steady's hairline. */
export function paintFooting(
  painter: SignaturePainter,
  frame: OnBodyFrame,
  kind: FootKind,
  at: Point,
  alpha: number,
): void {
  const r = frame.radius;
  const outer = soleArc(at, r, SOLE_OUT);
  // The cleats first, so the sole lies over their roots.
  if (kind === "balanced") {
    paintCleat(painter, at, r, DOWN - SOLE + END_CLEAT, END_CLEAT, alpha);
    paintCleat(painter, at, r, DOWN + SOLE - END_CLEAT, END_CLEAT, alpha);
  } else {
    paintCleat(painter, at, r, DOWN, ANCHOR, alpha);
  }
  skin(painter, [...soleArc(at, r, SOLE_IN), ...outer.slice().reverse()], alpha);
  stroke(painter, outer.slice(1, ARC_STEPS), EDGE, STEEL_EDGE, alpha);
  if (kind === "steady") {
    stroke(painter, soleArc(at, r, HAIR_AT, true), HAIR, ELITE_GOLD, alpha);
  }
}

/** The two drills: Soldier's Stance's teeth, Soldier's Speed's stride. */
export type DrillKind = "teeth" | "stride";

/** The drill round feet `at`: B's mark, lit with a tick on each tip while shouted, else at 40%. */
export function paintDrill(
  painter: SignaturePainter,
  frame: OnBodyFrame,
  kind: DrillKind,
  at: Point,
  alpha: number,
): void {
  const lit = shouted(frame.worn);
  const a = alpha * (lit ? 1 : DIM);
  if (kind === "teeth") {
    paintTeeth(painter, frame, at, "tooth", true, a);
  } else {
    paintStride(painter, frame, at, false, a);
  }
  if (lit) {
    const tips = kind === "teeth" ? teethTips(frame, at, "tooth") : [strideTip(frame, at)];
    for (const tip of tips) {
      star(painter, tip, TICK / 2, SPARK, a, 6);
    }
  }
}

/** A footing stance's bounds: B's teeth and stride, the tick past them, and the spend's throw. */
function footingBounds(x: number, y: number, _tall: number, radius: number) {
  const reach = radius + STANCE_REACH + TICK / 2 + THROWN + OUTLINE;
  return { left: x - reach, top: y - reach, right: x + reach, bottom: y + reach };
}

/** A worn stance of board K: `marks` in the band, B's taking ring, and B's end from the marks' own alpha. */
function wornFooting(marks: StanceMarks): OnBodyArt {
  return {
    paintUnder() {
      // The marks are in the band.
    },
    paintOver(painter, frame) {
      marks(painter, frame, frame.at, 1);
      paintTaken(painter, frame);
    },
    bounds: footingBounds,
    end: stanceEnd(marks),
  };
}

/** Healing Signet (#5616): C's breath, at the caster's hit a heal gave health. */
export const HEALING_SIGNET: SkillSignature = { impact: BREATH };
/** Balanced Stance (#5616): the sole with two cleats. */
export const BALANCED_STANCE: SkillSignature = {
  onBody: wornFooting((painter, frame, at, alpha) => {
    paintFooting(painter, frame, "balanced", at, alpha);
  }),
};
/** Steady Stance (#5616): the sole with the anchor and the gold hairline; its stop's Energy, A's glint. */
export const STEADY_STANCE = capped({
  onBody: wornFooting((painter, frame, at, alpha) => {
    paintFooting(painter, frame, "steady", at, alpha);
  }),
  impact: TRIGGER_GLINT,
});
/** Soldier's Stance (#5616): B's three teeth, the middle gold-haired, lit with a shout or chant. */
export const SOLDIERS_STANCE: SkillSignature = {
  onBody: wornFooting((painter, frame, at, alpha) => {
    paintDrill(painter, frame, "teeth", at, alpha);
  }),
};
/** Soldier's Speed (#5616): B's stride, lit with a shout or chant. */
export const SOLDIERS_SPEED: SkillSignature = {
  onBody: wornFooting((painter, frame, at, alpha) => {
    paintDrill(painter, frame, "stride", at, alpha);
  }),
};
