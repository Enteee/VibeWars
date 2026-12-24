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
 *
 * The guards that answer (#5601):
 *
 * - **The lozenge, the slant and the hook**: Gladiator's Defense, Deflect
 *   Arrows and Auspicious Parry, guard marks like the six; the lozenge and
 *   the hook carry A's gold hairline.
 * - **The held point** (Riposte, Deadly Riposte worn): a short level steel
 *   blade on the weapon hand's side, opposite A's kite, r+5.6..r+11.6 and
 *   4.5 u above the feet, an iron cross-guard at its root; Deadly
 *   Riposte's a red bead at its tip. It arrives with a lit spark at its root.
 * - **The bracket** (Protector's Defense): a steel bracket under the feet at
 *   r+5.8, its ends turned up; the Warrior's full, arriving with a spark,
 *   and a lighter one on each ally in the aura, which flares, splinters
 *   down, on that ally's block. The Warrior's never flares.
 * - **The answers**: Gladiator's counter (H's lead-in, a short level thrust
 *   and A's bite at 1, gold-haired, no run-out, no stamp); the Ripostes'
 *   H's slash, Deadly Riposte's with H's vein; Deflect Arrows' kinked cut
 *   on each bled foe, placed as I's splash cut.
 * - **The break**: Auspicious Parry and the Ripostes end in their own
 *   block's frame; on `brokeOn` the flare on the mark, the mark at half,
 *   gone with the beat. Else the plain fade.
 *
 * No amount drives a look.
 */

import { findStatusDefinition } from "@vibewars/game-core";
import { STANCE_BAND_OFFSET } from "./body-rings.js";
import { GUARD_BEAT_SECONDS } from "./guard-beats.js";
import { brokeOn } from "./holy-guard.js";
import { capped } from "./signature-kit.js";
import type {
  ImpactArt,
  ImpactFrame,
  ImpactHit,
  OnBodyArt,
  OnBodyEnd,
  OnBodyFrame,
  Point,
  SignaturePainter,
  SignatureTable,
  SkillSignature,
} from "./skill-signatures.js";
import {
  BLOW_SECONDS,
  blowAlpha,
  handBounds,
  kiteOn,
  paintGuard,
  strikeBounds,
  struck,
  TRIGGER_GLINT,
} from "./steel-blows.js";
import {
  EIGHT,
  FADE_SECONDS,
  meleeBodies,
  paintTaken,
  stanceEnd,
  TAKEN_SECONDS,
  THROWN,
} from "./steel-stances.js";
import {
  cutOf,
  MARK_PAST,
  MARK_REACH,
  overAny,
  paintLead,
  splashPlaced,
  swordImpact,
  vein,
} from "./steel-swords.js";
import { paintCritFlash } from "./steel-sweeps.js";
import {
  BRASS,
  ELITE_GOLD,
  IRON,
  IRON_DARK,
  overBand,
  paintBite,
  SPARK,
  star,
  step,
  STEEL,
  STEEL_EDGE,
  stroke,
  turn,
  WOUND,
} from "./steel-vocab.js";

/** The worn guards' shapes, one per stance; the swallowtail is Frenzied Defense's (#5650). */
export type GuardKind =
  | "stud"
  | "wedge"
  | "buckler"
  | "bars"
  | "bell"
  | "lens"
  | "lozenge"
  | "slant"
  | "hook"
  | "swallowtail";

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
/** A's elite hairline's width. */
const HAIR = 0.5;

/** The held point: its root past the rim, its length, its height over the feet, its heel's half width, u. */
export const POINT_IN = 5.6;
export const POINT_LONG = 6;
export const POINT_UP = 4.5;
const POINT_WIDE = 1.4;
/** Where the blade narrows to its tip, along it; the cross-guard's half length and width, u. */
const POINT_NECK = 4.3;
const CROSS_HALF = 3;
const CROSS_WIDE = 1.6;
/** Deadly Riposte's bead at the tip, u. */
const BEAD = 1.4;
/** The arrival's lit spark: its edge star and its spark star, u. */
const LIT_OUT = 3.2;
const LIT_IN = 1.4;

/** The bracket: past the rim, its half span round straight down, its ends' turn up, u and rad. */
export const BRACKET_OUT = 5.8;
const BRACKET_SPAN = 0.55;
const BRACKET_TURN = 2.6;
const BRACKET_POINTS = 12;
/** The bracket's iron casing, steel and lit edge widths; an ally's are this much of them, and fainter. */
const BRACKET_IRON = 2.4;
const BRACKET_STEEL = 1.4;
const ALLY_WIDE = 0.62;
export const ALLY_ALPHA = 0.75;
/** The status Protector's Defense projects on each ally, whose bracket is the lighter one. */
const ALLY_STATUS = "protectors-defense-block";

/** The counter's thrust: its heel's half width, where it narrows to its point, u. */
const THRUST_WIDE = 2;
const THRUST_NECK = 2.5;
/** The thrust's hairline: in from its heel and short of its point, u. */
const THRUST_HAIR = [1.5, 3] as const;
/** The bite's reach round its point, as H holds its own. */
const BITE_REACH = 4;

/** The deflection cut: in along the aim to the rim, past it, then the glance along and off, u. */
const CUT_IN = 6;
const CUT_ON = 2;
const GLANCE_ALONG = 2.4;
const GLANCE_OFF = 3.2;
/** The cut's iron under its steel, half of which reaches past its line, u. */
const CUT_IRON = 2.8;
/** Steps each leg of the cut is laid in, so the placement checks along it. */
const CUT_CHECKS = 4;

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

/** A's elite gold hairline. */
function gold(painter: SignaturePainter, points: readonly Point[], alpha: number): void {
  painter.lineStyle(HAIR, ELITE_GOLD, alpha);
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
      painter.fillCircle(m.x, m.y, 2.3 * K);
      painter.lineStyle(OUTLINE, IRON, alpha);
      painter.strokeCircle(m.x, m.y, 2.3 * K);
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
        top.push(at(h, -2.5 + 5 * k));
        bottom.push(at(-h, -2.5 + 5 * k));
      }
      skin(painter, [...top, ...bottom.slice(1, -1).reverse()], alpha);
      lit(painter, top.slice(2, 7), alpha);
      painter.fillStyle(IRON_DARK, alpha);
      painter.fillCircle(m.x, m.y, 0.75 * K);
      return;
    }
    case "lozenge":
      skin(painter, [at(-2.4, 0), at(0.4, -1.4), at(2.6, 0), at(0.4, 1.4)], alpha);
      lit(painter, [at(0.4, -1.2), at(2.4, 0)], alpha);
      gold(painter, [at(-1.6, 0), at(2, 0)], alpha);
      return;
    case "slant":
      skin(painter, [at(-2.3, -2.2), at(-2.3, -0.4), at(2.3, 2.2), at(2.3, 0.4)], alpha);
      lit(painter, [at(2.2, 0.5), at(2.2, 2)], alpha);
      return;
    case "hook": {
      const outer: Point[] = [];
      const inner: Point[] = [];
      for (let index = 0; index <= 10; index += 1) {
        const th = -1.2 + (index / 10) * 2.4;
        outer.push(at(-1.4 + Math.cos(th) * 3.6, Math.sin(th) * 3.6));
        inner.push(at(-1.4 + Math.cos(th) * 2.4, Math.sin(th) * 2.9));
      }
      skin(painter, [...outer, ...inner.slice().reverse()], alpha);
      lit(painter, outer.slice(2, 9), alpha);
      gold(
        painter,
        inner.slice(2, 9).map((q) => step(q, out, 0.5)),
        alpha,
      );
      return;
    }
    case "swallowtail": {
      const notch = at(0.9, 0);
      skin(painter, [at(-2.2, -2.3), at(2.4, -2.3), notch, at(2.4, 2.3), at(-2.2, 2.3)], alpha);
      lit(painter, [at(2.4, -2.3), notch], alpha);
      lit(painter, [at(2.4, 2.3), notch], alpha);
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
  const bodies = meleeBodies(frame);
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

/** A standing `blocked` beat's flare alpha: full under reduced motion, fading otherwise; none past it. */
function flareAlpha(frame: OnBodyFrame): number | undefined {
  const beat = frame.guardBeat;
  if (beat?.kind !== "blocked") {
    return undefined;
  }
  const age = frame.clock - beat.at;
  if (age < 0 || age >= GUARD_BEAT_SECONDS) {
    return undefined;
  }
  return frame.reducedMotion ? 1 : 1 - age / GUARD_BEAT_SECONDS;
}

/** The flare on a standing `blocked` beat, at the place `flarePlace` gives. */
export function paintFlare(painter: SignaturePainter, frame: OnBodyFrame): void {
  const alpha = flareAlpha(frame);
  const angle = flarePlace(frame);
  if (alpha === undefined || angle === undefined) {
    return;
  }
  paintGuard(painter, placeAt(frame.at, frame.radius, angle), alpha, round(angle));
}

/** The arrival's lit spark on `at`, over B's 150 ms from `startedAt`; none under reduced motion. */
function paintArrival(painter: SignaturePainter, frame: OnBodyFrame, at: Point): void {
  if (frame.reducedMotion || frame.startedAt === null) {
    return;
  }
  const t = (frame.clock - frame.startedAt) / TAKEN_SECONDS;
  if (t < 0 || t >= 1) {
    return;
  }
  star(painter, at, LIT_OUT, STEEL_EDGE, 0.9 * (1 - t), 4);
  star(painter, at, LIT_IN, SPARK, 1 - t, 4);
}

/**
 * The break (#5601), a one-shot guard's end: on its own block (`brokeOn`,
 * read every frame, as Shield Bash's kite does), `flare` on the mark and
 * the mark at half, both gone with the beat; else the plain fade, cut under
 * reduced motion. Once a block stands for this end (a beat from
 * `GUARD_BEAT_SECONDS` before its start on), it is the break for the rest
 * of its life: nothing after the flare, never the fade's tail. `spentBy`
 * and `endedBySwing` are not read: they name the attack it blocked or its
 * own trigger, not a use that spent it.
 */
function guardBreak(
  paintWorn: (painter: SignaturePainter, frame: OnBodyFrame, alpha: number) => void,
  flare: (painter: SignaturePainter, frame: OnBodyFrame) => void,
): OnBodyEnd {
  return {
    seconds: FADE_SECONDS,
    paint(painter, frame, t) {
      const beat = frame.guardBeat;
      const start = frame.clock - t * FADE_SECONDS;
      const stands =
        beat?.kind === "blocked" && beat.at >= start - GUARD_BEAT_SECONDS && beat.at <= frame.clock;
      if (stands || brokeOn(frame)) {
        const alpha = flareAlpha(frame);
        if (alpha !== undefined) {
          paintWorn(painter, frame, 0.5 * alpha);
          flare(painter, frame);
        }
        return;
      }
      if (!frame.reducedMotion) {
        paintWorn(painter, frame, 1 - t);
      }
    },
  };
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

/** A one-shot worn guard (#5601): `wornGuard`'s, ending in the break. */
export function brokenGuard(kind: GuardKind): OnBodyArt {
  return {
    ...wornGuard(kind),
    end: guardBreak((painter, frame, alpha) => {
      paintMark(painter, frame, kind, frame.at, alpha);
    }, paintFlare),
  };
}

/** The weapon hand's side, -1 west or 1 east: opposite A's kite at the off hand. */
export function pointSide(frame: OnBodyFrame): number {
  return -(Math.sign(kiteOn(frame).x - frame.at.x) || 1);
}

/** The held point's root, at its cross-guard. */
export function pointRoot(frame: OnBodyFrame): Point {
  return {
    x: frame.at.x + pointSide(frame) * (frame.radius + POINT_IN),
    y: frame.at.y - POINT_UP,
  };
}

/** The held point: a level steel blade out from its root, an iron cross-guard, Deadly Riposte's bead. */
function paintHeldPoint(
  painter: SignaturePainter,
  frame: OnBodyFrame,
  deadly: boolean,
  alpha: number,
): void {
  const root = pointRoot(frame);
  const out = { x: pointSide(frame), y: 0 };
  const up = { x: 0, y: -1 };
  const neck = step(root, out, POINT_NECK);
  const tip = step(root, out, POINT_LONG);
  skin(
    painter,
    [
      step(root, up, POINT_WIDE),
      step(neck, up, POINT_WIDE * 0.8),
      tip,
      step(neck, up, -POINT_WIDE * 0.8),
      step(root, up, -POINT_WIDE),
    ],
    alpha,
  );
  stroke(
    painter,
    [step(root, up, POINT_WIDE * 0.7), step(tip, out, -0.6)],
    HAIR,
    STEEL_EDGE,
    alpha,
  );
  stroke(
    painter,
    [step(root, up, CROSS_HALF), step(root, up, -CROSS_HALF)],
    CROSS_WIDE,
    IRON,
    alpha,
  );
  if (deadly) {
    painter.fillStyle(WOUND, alpha);
    painter.fillCircle(tip.x, tip.y, BEAD);
  }
}

/** The held point's flare on a `blocked` beat: A's guard at its root, splinters outward and 0.3 rad up, as a flank's. */
function paintPointFlare(painter: SignaturePainter, frame: OnBodyFrame): void {
  const alpha = flareAlpha(frame);
  if (alpha === undefined) {
    return;
  }
  const side = pointSide(frame);
  const at = step(pointRoot(frame), { x: side, y: 0 }, 1);
  paintGuard(painter, at, alpha, { x: side * Math.cos(FLANK), y: -Math.sin(FLANK) });
}

/** The held point's bounds, either side: the blade, and the flare's splinters past its root. */
function pointBounds(x: number, y: number, _tall: number, radius: number) {
  const reach = radius + POINT_IN + POINT_LONG + SPLINTER_END + OUTLINE;
  return { left: x - reach, top: y - reach, right: x + reach, bottom: y + reach };
}

/** Riposte or Deadly Riposte worn (#5601): the held point, its arrival, its flare, and the break. */
export function heldPoint(deadly: boolean): OnBodyArt {
  return {
    paintUnder() {
      // The point is held beside the body.
    },
    paintOver(painter, frame) {
      paintHeldPoint(painter, frame, deadly, 1);
      paintArrival(painter, frame, pointRoot(frame));
      paintPointFlare(painter, frame);
    },
    bounds: pointBounds,
    end: guardBreak((painter, frame, alpha) => {
      paintHeldPoint(painter, frame, deadly, alpha);
    }, paintPointFlare),
  };
}

/** The bracket's points round feet `at`: its arc under them, its ends turned up toward the body. */
export function bracketOf(at: Point, radius: number): { arc: Point[]; all: Point[] } {
  const arc: Point[] = [];
  for (let index = 0; index <= BRACKET_POINTS; index += 1) {
    const angle = Math.PI / 2 - BRACKET_SPAN + (index / BRACKET_POINTS) * 2 * BRACKET_SPAN;
    arc.push(step(at, round(angle), radius + BRACKET_OUT));
  }
  const ends = [Math.PI / 2 - BRACKET_SPAN, Math.PI / 2 + BRACKET_SPAN];
  const first = arc[0] ?? at;
  const last = arc[BRACKET_POINTS] ?? at;
  return {
    arc,
    all: [
      step(first, round(ends[0] ?? 0), -BRACKET_TURN),
      ...arc,
      step(last, round(ends[1] ?? 0), -BRACKET_TURN),
    ],
  };
}

/** Whether the frame is an ally's projected block, not the Warrior's own status. */
function ally(frame: OnBodyFrame): boolean {
  return frame.statusId === ALLY_STATUS;
}

/** The bracket: iron casing, steel and a lit top edge; an ally's thinner and fainter. */
function paintBracket(painter: SignaturePainter, frame: OnBodyFrame, alpha: number): void {
  const k = ally(frame) ? ALLY_WIDE : 1;
  const a = ally(frame) ? ALLY_ALPHA * alpha : alpha;
  const { arc, all } = bracketOf(frame.at, frame.radius);
  stroke(painter, all, BRACKET_IRON * k, IRON, a);
  stroke(painter, all, BRACKET_STEEL * k, STEEL, a);
  stroke(
    painter,
    arc.slice(2, BRACKET_POINTS - 1).map((q) => ({ x: q.x, y: q.y - 0.4 * k })),
    HAIR * k,
    STEEL_EDGE,
    a,
  );
}

/** The bracket's bottom, under the feet. */
function bracketBottom(frame: OnBodyFrame): Point {
  return step(frame.at, { x: 0, y: 1 }, frame.radius + BRACKET_OUT);
}

/** The bracket's bounds: its arc, and an ally's flare splinters down off its bottom. */
function bracketBounds(x: number, y: number, _tall: number, radius: number) {
  const reach = radius + BRACKET_OUT + SPLINTER_END + OUTLINE;
  return { left: x - reach, top: y - reach, right: x + reach, bottom: y + reach };
}

/**
 * Protector's Defense worn (#5601): the Warrior's bracket, arriving with a
 * spark, or an ally's lighter one, in place (its projected status has no
 * times) and flaring, splinters down, on that ally's own block. The
 * Warrior's never flares: it projects the block and wears none. Ended, the
 * plain fade.
 */
export const SHARED_GUARD: OnBodyArt = {
  paintUnder() {
    // The bracket lies over the floor, under the feet, with the band.
  },
  paintOver(painter, frame) {
    paintBracket(painter, frame, 1);
    if (!ally(frame)) {
      paintArrival(painter, frame, bracketBottom(frame));
      return;
    }
    const alpha = flareAlpha(frame);
    if (alpha !== undefined) {
      paintGuard(painter, bracketBottom(frame), alpha, { x: 0, y: 1 });
    }
  },
  bounds: bracketBounds,
  end: {
    seconds: FADE_SECONDS,
    paint(painter, frame, t) {
      if (!frame.reducedMotion) {
        paintBracket(painter, frame, 1 - t);
      }
    },
  },
};

/**
 * Gladiator's counter on `hit` (#5601): H's lead-in from the Warrior's hand
 * to the slash's entry, a short level thrust at the chest stopping at the
 * near rim, gold-haired, and A's bite at 1 there; E's mark past it on a
 * crit. No run-out, no stamp. Any part a column would take is left out.
 */
function paintCounter(
  painter: SignaturePainter,
  frame: ImpactFrame,
  hit: ImpactHit,
  alpha: number,
): void {
  const cut = cutOf(frame, hit, { elite: true });
  paintLead(painter, cut.lead, alpha);
  const along = { x: cut.way, y: 0 };
  const up = { x: 0, y: -1 };
  const tip = { x: cut.bite.x, y: cut.y };
  const entry = cut.blade[0];
  if (entry !== undefined && cut.way * (tip.x - entry.x) > THRUST_NECK) {
    const heel = { x: entry.x, y: cut.y };
    const neck = step(tip, along, -THRUST_NECK);
    const thrust = [
      step(heel, up, THRUST_WIDE),
      neck,
      tip,
      step(neck, up, -0.2),
      step(heel, up, -THRUST_WIDE),
    ];
    if (!thrust.some((p) => overAny(p, OUTLINE, cut.bands))) {
      skin(painter, thrust, alpha);
      lit(painter, [step(heel, up, THRUST_WIDE / 2), step(tip, along, -1.5)], alpha);
      gold(painter, [step(heel, along, THRUST_HAIR[0]), step(tip, along, -THRUST_HAIR[1])], alpha);
    }
  }
  if (!overAny(tip, BITE_REACH, cut.bands)) {
    paintBite(painter, tip, step(tip, along, -1), 1, alpha);
  }
  const mark = step(tip, along, MARK_PAST);
  if (hit.critical && !overAny(mark, MARK_REACH, cut.bands)) {
    paintCritFlash(painter, mark, 1, alpha);
  }
}

/** Gladiator's Defense's trigger message: the counter on each struck hit; the use's own frame strikes nothing. */
const COUNTER: ImpactArt = {
  life: () => BLOW_SECONDS,
  paintGround() {
    // No stamp: the counter is a thrust.
  },
  paintAir(painter, frame) {
    const alpha = blowAlpha(frame.age, frame.reducedMotion);
    if (alpha <= 0) {
      return;
    }
    for (const hit of struck(frame)) {
      paintCounter(painter, frame, hit, alpha);
    }
  },
  bounds: strikeBounds,
  casterBounds: handBounds,
};

/** Every point a cut along `points` passes, its legs checked between them. */
function legsOf(points: readonly Point[]): Point[] {
  const all: Point[] = [];
  points.forEach((p, index) => {
    const next = points[index + 1];
    all.push(p);
    if (next === undefined) {
      return;
    }
    for (let k = 1; k < CUT_CHECKS; k += 1) {
      const f = k / CUT_CHECKS;
      all.push({ x: p.x + (next.x - p.x) * f, y: p.y + (next.y - p.y) * f });
    }
  });
  return all;
}

/**
 * The deflection cut on a bled foe `hit` (#5601): 6 u in along I's splash
 * line to 2 u past the near rim, then a glance off and down. Placed as I's
 * splash cut is (aimed from the Warrior, held toward level, stepped to the
 * waist and the knee, slid in), every leg clear of a column; none if
 * nothing clears. With the Warrior gone, aimed from the side the foe faces.
 */
export function deflectionOf(frame: ImpactFrame, hit: ImpactHit): Point[] {
  return splashPlaced(frame, hit, CUT_IRON / 2, (mid, along) => {
    const off = turn(along, along.x >= 0 ? Math.PI / 2 : -Math.PI / 2);
    const p1 = step(mid, along, CUT_ON);
    return legsOf([
      step(mid, along, -CUT_IN),
      p1,
      step(step(p1, along, GLANCE_ALONG), off, GLANCE_OFF),
    ]);
  });
}

/** The unit way from `a` to `b`. */
function aimOf(a: Point, b: Point): Point {
  const length = Math.hypot(b.x - a.x, b.y - a.y) || 1;
  return { x: (b.x - a.x) / length, y: (b.y - a.y) / length };
}

/** The deflection cut along `points` (`deflectionOf`'s): iron under steel, its run in lit, the glance's lip wound red. */
function paintDeflection(painter: SignaturePainter, points: readonly Point[], alpha: number): void {
  const p0 = points[0];
  const p1 = points[CUT_CHECKS];
  if (p0 === undefined || p1 === undefined) {
    return;
  }
  stroke(painter, points, CUT_IRON, IRON, alpha);
  stroke(painter, points, 1.5, STEEL, alpha);
  stroke(painter, [step(p0, aimOf(p0, p1), 1), p1], HAIR, STEEL_EDGE, alpha);
  stroke(painter, points.slice(CUT_CHECKS), 0.8, WOUND, alpha);
}

/** Deflect Arrows' trigger message: the deflection cut on each foe it bled; the use's own frame bleeds none. */
const DEFLECTION: ImpactArt = {
  life: () => BLOW_SECONDS,
  paintGround() {
    // No ring: the message has no area.
  },
  paintAir(painter, frame) {
    const alpha = blowAlpha(frame.age, frame.reducedMotion);
    if (alpha <= 0) {
      return;
    }
    for (const hit of frame.hits) {
      if (hit.applied.includes("bleeding")) {
        paintDeflection(painter, deflectionOf(frame, hit), alpha);
      }
    }
  },
  bounds: strikeBounds,
  casterBounds: handBounds,
  hitBounds: (at) => strikeBounds(at.x, at.y),
};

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

/** Gladiator's Defense (#5601): the lozenge, gold-haired, and the counter on the attacker. */
export const GLADIATORS_DEFENSE = capped({ onBody: wornGuard("lozenge"), impact: COUNTER });
/** Deflect Arrows (#5601): the slant, and the deflection cut on each foe its block bled. */
export const DEFLECT_ARROWS = capped({ onBody: wornGuard("slant"), impact: DEFLECTION });
/** Auspicious Parry (#5601): the hook, gold-haired, broken on its block. */
export const AUSPICIOUS_PARRY: SkillSignature = { onBody: brokenGuard("hook") };
/** Riposte (#5601): the held point, and H's slash on the attacker when it breaks. */
export const RIPOSTE = capped({ onBody: heldPoint(false), impact: swordImpact({}, {}) });
/** Deadly Riposte (#5601): the held point with its bead, and H's slash with its vein. */
export const DEADLY_RIPOSTE = capped({
  onBody: heldPoint(true),
  impact: swordImpact({}, { hit: [vein] }),
});
/** Protector's Defense (#5601): the bracket under the Warrior and each ally in its aura. */
export const PROTECTORS_DEFENSE: SkillSignature = { onBody: SHARED_GUARD };

export const STEEL_BLOCKS_SIGNATURES: SignatureTable = {
  // Tactics: the worn guards (#5600).
  "warrior.disciplined-stance": DISCIPLINED_STANCE,
  "warrior.defensive-stance": DEFENSIVE_STANCE,
  "warrior.shield-stance": SHIELD_STANCE,
  "warrior.soldiers-defense": SOLDIERS_DEFENSE,
  "warrior.bonettis-defense": BONETTIS_DEFENSE,
  "warrior.wary-stance": WARY_STANCE,
  // Tactics: the guards that answer (#5601).
  "warrior.gladiators-defense": GLADIATORS_DEFENSE,
  "warrior.deflect-arrows": DEFLECT_ARROWS,
  "warrior.auspicious-parry": AUSPICIOUS_PARRY,
  "warrior.riposte": RIPOSTE,
  "warrior.deadly-riposte": DEADLY_RIPOSTE,
  "warrior.protectors-defense": PROTECTORS_DEFENSE,
};
