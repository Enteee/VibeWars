/**
 * Board F, Hammer Mastery's knockdowns and smashes (#5553, after
 * `docs/art/5273-steel-hammers-study.md`). The hammer replaces board A's edge
 * with its own blow, and lands low on the near rim as a print, not a bite:
 *
 * - **The smash**, once per struck hit: a level run from above the Warrior's
 *   shoulder, just under its r+8 line, then the hook, whipping up past the
 *   foe's near rim and dropping onto it. A thick steel trail, iron-outlined,
 *   lit on its outer edge, blunt where the head stopped; no beard, no fan.
 *   Wider on the heavy two, A's gold hairline on the three elites.
 * - **The head-print**, on every struck hit: a flat iron slab lying across
 *   the near rim on the blow's line, its top edge lit, two dark cracks off its
 *   far corners, over the renderer's gold attack star. On a fall it lies on
 *   the near side of the lying pose.
 * - **The weight under it**: A's `paintWeight` unchanged, the fall on a
 *   `knocked` hit, else the row's stamp.
 * - **The crit mark** (`hit.critical`): board E's flash, at the print, past
 *   its far edge on the blow's line, sized with the print.
 * - **The dulling** (Devastating Hammer, `applied` holding `weakness`):
 *   three dull flakes thrown off the foe's weapon hand along the blow.
 *
 * The smash is not D's chop, so it carries its own clamp: no point of the
 * trail, the print, the mark or the flakes reaches over either body's r+8
 * line within its column. A point that would is pushed onto the Warrior's
 * side of the column, so from due north the smash steps round the foe's
 * band and comes in below it. No amount drives a look: the bonus damage,
 * the adrenaline, Backbreaker's 4 s and the Weakness's seconds are the
 * catalog's.
 */

import { ACTOR_RADIUS } from "./arena-snapshot.js";
import { FLAKE_COLOUR } from "./body-conditions.js";
import { capped } from "./fire-signatures.js";
import type { Box } from "./graphics-cull.js";
import type {
  ImpactArt,
  ImpactFrame,
  ImpactHit,
  Point,
  SignaturePainter,
  SkillSignature,
} from "./skill-signatures.js";
import { DULL } from "./steel-axe.js";
import {
  blowAlpha,
  FALL_SECONDS,
  foeHand,
  HEAVY,
  paintWeight,
  STAMP_SECONDS,
  strikeBounds,
  struck,
  swingOf,
} from "./steel-blows.js";
import { paintCritFlash } from "./steel-sweeps.js";
import {
  along,
  CASTER_TALL,
  chestAt,
  ELITE_GOLD,
  IRON,
  IRON_DARK,
  STEEL,
  STEEL_EDGE,
  step,
  stroke,
  turn,
} from "./steel-vocab.js";

/** The smash's trail, px wide at its end: the plain one and the heavy one. */
export const SMASH_WIDE = 7;
export const HEAVY_WIDE = 9;
/** The trail's width at the heel, of its width at the end. */
const HEEL_SHARE = 0.55;
/** How far the trail's outer iron stroke reaches past its side, px. */
const OUTER_PAST = 2.5;
/** The elite's gold hairline, in from the lit edge, px. */
const HAIR_IN = 1.8;
/** The heel: this far off the Warrior's chest toward the foe, px. */
const HEEL_OFF = 11;
/** The hook's lift: back off the aim toward the Warrior, and up over it, px. */
const LIFT_BACK = 5;
const LIFT_UP = 20;
/** The aim: this far in from the near rim, and this far under the chest, px. */
const AIM_IN = 3;
const AIM_UNDER = 3;
/** On a fall, where the head lands: under the chest, and toward the Warrior, px. */
const DOWN_UNDER = 5;
const DOWN_NEAR = 9;
/** The run's points and the hook's. */
const RUN_POINTS = 4;
const HOOK_POINTS = 14;
/** Points of the trail closer than this are one, px. */
const MIN_STEP = 0.5;
/** A body's health bar line over its head, and its column either side of its centre, px. */
const OVER_LINE = 8;
const COLUMN = ACTOR_RADIUS + OVER_LINE;
/** How many times a point is pushed out of the bands before it is dropped below them. */
const HOLD_PASSES = 3;

/** The head-print at weight 1: its slab half across and half along the blow, px. */
export const PRINT_HALF = 4.5;
const PRINT_DEEP = 2.6;
/** The heavy two's print. */
export const HEAVY_PRINT = 1.25;
/** The slab's lit top edge, of its width, and the cracks off its far corners, px. */
const PRINT_LIT = 0.9;
const CRACK_LONG = 3.5;
const CRACK_SPLAY = 1.2;
/** How far past the print's centre the crit mark sits, along the blow, at weight 1. */
const MARK_PAST = 3;
/** Everything the print and its mark reach round its centre, at weight 1, px. */
const PRINT_REACH = 11;

/** The dulling's three flakes: how far off the foe's hand, their radii and the dull core's, px. */
export const FLAKE_ALONG = [3, 6.5, 10] as const;
const FLAKE_RADII = [1.5, 1.25, 1] as const;
const FLAKE_APART = 2.6;
const FLAKE_CORE = 0.7;

/** What the smash paints round the Warrior's hand: the trail's heel and run, px. */
const HEEL_REACH = 2 * ACTOR_RADIUS + 20;

/** A row's smash: heavy, elite, the print's weight, the stamp's, and whether it dulls. */
export interface Smash {
  readonly heavy?: boolean;
  readonly elite?: boolean;
  readonly print: number;
  readonly stamp: number;
  /** Devastating Hammer: the dulling, when the hit's `applied` holds `weakness`. */
  readonly dulls?: boolean;
}

/** The smash's trail: its outer and inner sides from heel to end, and the elite's hairline. */
export interface SmashTrail {
  readonly outer: readonly Point[];
  readonly inner: readonly Point[];
  readonly hair: readonly Point[];
}

/** A body the smash is held under: its feet and height as drawn, and which way a point leaves its column. */
export interface Band {
  readonly at: Point;
  readonly tall: number;
  readonly out: number;
}

/** The smash's line: the Warrior's chest and r+8 line, the foe's chest, where it lands and where the print lies. */
interface SmashLine {
  readonly own: Point;
  readonly ownLine: number;
  readonly chest: Point;
  readonly aim: Point;
  readonly print: Point;
  /** Which way the run goes, -1 west, 1 east. */
  readonly side: number;
  readonly bands: readonly Band[];
}

/** The smash onto `hit`: from where A's swing comes from, landing on the near rim, or by the lying pose on a fall. */
function lineOf(frame: ImpactFrame, hit: ImpactHit, smash: Smash): SmashLine {
  const { chest, from } = swingOf(frame, hit);
  const own = chestAt(from, CASTER_TALL);
  const near = along(chest, own);
  const fell = step(step(chest, { x: 0, y: 1 }, DOWN_UNDER), near, DOWN_NEAR);
  const rim = step(chest, near, ACTOR_RADIUS - AIM_IN);
  const aim = hit.knocked ? fell : { x: rim.x, y: rim.y + AIM_UNDER };
  const side = Math.sign(aim.x - own.x) || Math.sign(hit.facing.x) || 1;
  // Each body's column is left on the Warrior's side: the foe's toward the
  // Warrior, the Warrior's toward the foe; from due north, the run's side.
  // A foe standing in the Warrior's own band, as from due south, is over
  // that line already, and the blow lands on it there: then only the foe's
  // band holds.
  const warrior = { at: from, tall: CASTER_TALL, out: Math.sign(hit.at.x - from.x) || side };
  const foe = { at: hit.at, tall: hit.tall, out: Math.sign(from.x - hit.at.x) || side };
  const bands = overBand(chest, warrior) ? [foe] : [warrior, foe];
  const print = hit.knocked ? fell : { x: rim.x, y: rim.y - AIM_UNDER };
  const held = under(print, PRINT_REACH * smash.print, bands);
  return { own, ownLine: lineY(warrior), chest, aim, print: held, side, bands };
}

/** Whether `p` lies over `band`'s r+8 line, within its column. */
export function overBand(p: Point, band: Pick<Band, "at" | "tall">): boolean {
  return Math.abs(p.x - band.at.x) <= COLUMN && p.y < lineY(band);
}

/** A body's r+8 line. */
function lineY(band: Pick<Band, "at" | "tall">): number {
  return band.at.y - band.tall - OVER_LINE;
}

/** `p` with `reach` round it held out of every band: pushed out of a column it would cross, then dropped below the line if still in one. */
function hold(p: Point, reach: number, bands: readonly Band[]): Point {
  const half = COLUMN + reach;
  let x = p.x;
  for (let pass = 0; pass < HOLD_PASSES; pass += 1) {
    let moved = false;
    for (const band of bands) {
      if (Math.abs(x - band.at.x) <= half && p.y - reach < lineY(band)) {
        x = band.at.x + band.out * (half + 1);
        moved = true;
      }
    }
    if (!moved) {
      return { x, y: p.y };
    }
  }
  return under({ x, y: p.y }, reach, bands);
}

/** `p` with `reach` round it dropped below the line of every band whose column it is in. */
function under(p: Point, reach: number, bands: readonly Band[]): Point {
  let y = p.y;
  for (const band of bands) {
    if (Math.abs(p.x - band.at.x) <= COLUMN + reach) {
      y = Math.max(y, lineY(band) + reach);
    }
  }
  return { x: p.x, y };
}

/** The smash's trail along `line`: the level run, the hook, held out of both bands and smoothed once. */
function smashTrail(line: SmashLine, smash: Smash): SmashTrail {
  const { own, ownLine, aim, side, bands } = line;
  const wide = smash.heavy === true ? HEAVY_WIDE : SMASH_WIDE;
  const reach = wide / 2 + OUTER_PAST;
  const heel = { x: own.x + side * HEEL_OFF, y: ownLine + reach + 0.5 };
  const runEnd = { x: own.x + side * (COLUMN + reach + 1), y: heel.y };
  const lift = { x: aim.x - side * LIFT_BACK, y: aim.y - LIFT_UP };
  const path: Point[] = [];
  for (let index = 0; index <= RUN_POINTS; index += 1) {
    const k = index / RUN_POINTS;
    path.push({ x: heel.x + (runEnd.x - heel.x) * k, y: heel.y });
  }
  for (let index = 1; index <= HOOK_POINTS; index += 1) {
    const k = index / HOOK_POINTS;
    const q = 1 - k;
    path.push({
      x: q * q * runEnd.x + 2 * q * k * lift.x + k * k * aim.x,
      y: q * q * runEnd.y + 2 * q * k * lift.y + k * k * aim.y,
    });
  }
  const held = path.map((p) => hold(p, reach, bands));
  // One pass of smoothing takes the corner off where a point was pushed,
  // then the hold again, so nothing comes back into a band.
  const smoothed = held.map((p, index) => {
    const before = held[index - 1];
    const after = held[index + 1];
    if (before === undefined || after === undefined) {
      return p;
    }
    const smooth = { x: (before.x + 2 * p.x + after.x) / 4, y: (before.y + 2 * p.y + after.y) / 4 };
    return hold(smooth, reach, bands);
  });
  // Points the hold pushed onto one another, as the run from due north, are
  // one point: the trail turns on its own line, never on a zero-length step.
  const points = smoothed.reduce<Point[]>((kept, p, index) => {
    const previous = kept[kept.length - 1];
    if (previous === undefined || Math.hypot(p.x - previous.x, p.y - previous.y) > MIN_STEP) {
      kept.push(p);
    } else if (index === smoothed.length - 1 && kept.length > 1) {
      kept[kept.length - 1] = p;
    }
    return kept;
  }, []);
  const last = Math.max(points.length - 1, 1);
  const sideOf = (index: number): Point => {
    const before = points[Math.max(index - 1, 0)] ?? aim;
    const after = points[Math.min(index + 1, last)] ?? aim;
    return turn(along(before, after), -Math.PI / 2);
  };
  const grow = (index: number): number => HEEL_SHARE + (1 - HEEL_SHARE) * (index / last);
  const outer = points.map((p, index) => step(p, sideOf(index), (wide / 2) * grow(index)));
  const inner = points.map((p, index) => step(p, sideOf(index), (-wide / 2) * grow(index)));
  const hair = outer.slice(1, last).map((p, index) => step(p, sideOf(index + 1), -HAIR_IN));
  return { outer, inner, hair };
}

/** The smash: a steel trail outlined in iron, lit on its outer edge, squared off in iron where the head stopped. */
export function paintSmash(
  painter: SignaturePainter,
  trail: SmashTrail,
  smash: Smash,
  alpha: number,
): void {
  const { outer, inner, hair } = trail;
  const face = [...inner, ...outer.slice().reverse()];
  painter.fillStyle(STEEL, 0.4 * alpha);
  painter.fillPoints(face, true);
  painter.lineStyle(1.2, IRON, 0.9 * alpha);
  painter.strokePoints(face, true);
  stroke(painter, outer, 5, IRON, 0.95 * alpha);
  stroke(painter, outer, 3, STEEL, alpha);
  stroke(painter, outer.slice(0, -1), 1.3, STEEL_EDGE, alpha);
  const end = outer.length - 1;
  const capOuter = outer[end];
  const capInner = inner[end];
  if (capOuter !== undefined && capInner !== undefined) {
    stroke(painter, [capOuter, capInner], 3, IRON, alpha);
  }
  if (smash.elite === true) {
    stroke(painter, hair, 0.7, ELITE_GOLD, alpha);
  }
}

/** The head-print at `at`, weight `k`, on the blow along `way`: the iron slab, its lit top edge, two cracks off its far corners. */
export function paintPrint(
  painter: SignaturePainter,
  at: Point,
  way: Point,
  k: number,
  alpha: number,
): void {
  const side = turn(way, Math.PI / 2);
  const across = PRINT_HALF * k;
  const deep = PRINT_DEEP * k;
  const corner = (a: number, d: number): Point => step(step(at, side, a * across), way, d * deep);
  const slab = [corner(1, -1), corner(1, 1), corner(-1, 1), corner(-1, -1)];
  painter.fillStyle(IRON, alpha);
  painter.fillPoints(slab, true);
  painter.lineStyle(1.2 * k, IRON_DARK, alpha);
  painter.strokePoints(slab, true);
  stroke(painter, [corner(PRINT_LIT, -1), corner(-PRINT_LIT, -1)], 1.1 * k, STEEL_EDGE, alpha);
  for (const a of [1, -1]) {
    const from = corner(a, 1);
    const to = step(step(from, way, CRACK_LONG * k), side, a * CRACK_SPLAY * k);
    stroke(painter, [from, to], 1.3 * k, IRON_DARK, alpha);
  }
}

/** The dulling: three dull flakes off the foe's weapon hand, along the blow, each held under the bands. */
function paintDulling(painter: SignaturePainter, line: SmashLine, alpha: number): void {
  const hand = foeHand(line.chest, line.own);
  const way = along(line.own, line.chest);
  const side = turn(way, Math.PI / 2);
  FLAKE_ALONG.forEach((off, index) => {
    const radius = FLAKE_RADII[index] ?? 1;
    const at = under(
      step(step(hand, way, off), side, (index - 1) * FLAKE_APART),
      radius,
      line.bands,
    );
    painter.fillStyle(FLAKE_COLOUR, 0.95 * alpha);
    painter.fillCircle(at.x, at.y, radius);
    painter.fillStyle(DULL, alpha);
    painter.fillCircle(at.x, at.y, FLAKE_CORE);
  });
}

/** What the smash paints round the Warrior's hand: its heel and its run. */
export function heelBounds(hand: Point): Box {
  return {
    left: hand.x - HEEL_REACH,
    top: hand.y - HEEL_REACH,
    right: hand.x + HEEL_REACH,
    bottom: hand.y + HEEL_REACH,
  };
}

/** A smash's whole impact: the trail, the print, the crit mark and the dulling, over A's weight. */
function smashImpact(smash: Smash): ImpactArt {
  return {
    life: (frame) => (frame.hits.some((hit) => hit.knocked) ? FALL_SECONDS : STAMP_SECONDS),
    paintGround(painter, frame) {
      for (const hit of struck(frame)) {
        paintWeight(painter, frame, hit, smash.stamp);
      }
    },
    paintAir(painter, frame) {
      const alpha = blowAlpha(frame.age, frame.reducedMotion);
      if (alpha <= 0) {
        return;
      }
      for (const hit of struck(frame)) {
        const line = lineOf(frame, hit, smash);
        const way = along(line.own, line.chest);
        paintSmash(painter, smashTrail(line, smash), smash, alpha);
        paintPrint(painter, line.print, way, smash.print, alpha);
        if (hit.critical) {
          paintCritFlash(
            painter,
            step(line.print, way, MARK_PAST * smash.print),
            smash.print,
            alpha,
          );
        }
        if (smash.dulls === true && hit.applied.includes("weakness")) {
          paintDulling(painter, line, alpha);
        }
      }
    },
    bounds: strikeBounds,
    casterBounds: heelBounds,
    hitBounds: (at) => strikeBounds(at.x, at.y),
  };
}

/** A smash's signature: its impact, held to the over-body cap. */
export function smashSignature(smash: Smash): SkillSignature {
  return capped({ impact: smashImpact(smash) });
}

// --- Board F, the smash, the print and the single knockdowns ----------------------------

/** The plain smash, print 1, stamp 1: Hammer Bash, Counter Blow, Heavy Blow. */
export const PLAIN_SMASH = smashSignature({ print: 1, stamp: 1 });

/** The heavy elite smash, the print and stamp up a size: Backbreaker. */
export const BACKBREAKER = smashSignature({
  heavy: true,
  elite: true,
  print: HEAVY_PRINT,
  stamp: HEAVY,
});

/** Backbreaker's smash, and the dulling when the Weakness went on. */
export const DEVASTATING_HAMMER = smashSignature({
  heavy: true,
  elite: true,
  print: HEAVY_PRINT,
  stamp: HEAVY,
  dulls: true,
});

/** The elite smash at plain weight. */
export const ENRAGED_SMASH = smashSignature({ elite: true, print: 1, stamp: 1 });
