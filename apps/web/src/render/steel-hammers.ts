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
import { ENCHANT_RING_OFFSET } from "./body-rings.js";
import { FLAKE_COLOUR } from "./body-conditions.js";
import type { Box } from "./graphics-cull.js";
import { capped } from "./signature-kit.js";
import type {
  ImpactArt,
  ImpactFrame,
  ImpactHit,
  Point,
  SignaturePainter,
  SignatureTable,
  SkillSignature,
} from "./skill-signatures.js";
import { DULL } from "./steel-axe.js";
import {
  blowAlpha,
  FALL_SECONDS,
  floorAlpha,
  foeHand,
  HEAVY,
  paintWeight,
  STAMP_SECONDS,
  strikeBounds,
  struck,
  swingOf,
} from "./steel-blows.js";
import {
  paintCritFlash,
  whirlBounds,
  whirlOf,
  whirlRuns,
  type WhirlPoint,
} from "./steel-sweeps.js";
import {
  along,
  CASTER_TALL,
  chestAt,
  COLUMN,
  lineY,
  overBand,
  ELITE_GOLD,
  IRON,
  IRON_DARK,
  RIM,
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

/** The stopped smash (Irresistible Blow on a guard): how far down its drop it ends, and its print. */
const STOP = 0.78;
const STOPPED_PRINT = 0.9;
/** Irresistible Blow's print when it lands. */
export const IRRESISTIBLE_PRINT = 1.1;

/** The through's notches: off the trail's entry either way, rad, and long, px. */
export const NOTCH_OFF = 0.42;
const NOTCH_LONG = 5;
/** How far a notch over a band slides down the ring each try, rad, and the most tries. */
const NOTCH_SLIDE = 0.1;
const NOTCH_TRIES = 16;

/** The quake's crack: how far out from each pair of feet it starts and ends, px. */
const CRACK_OUT = ACTOR_RADIUS / 2;
/** Its three bends off the chord, alternate sides, px. */
const CRACK_BENDS = [1.4, -1.8, 1.1] as const;
/** Its line and its pale rim, px wide, and how far up the rim sits. */
export const QUAKE_WIDE = 4;
const RIM_WIDE = 1.4;
const RIM_UP = 1.6;
/** Its two flat splits off the middle bend: out to the side and on along it, px. */
const SPLITS = [
  [5, 1.5],
  [-4.5, -1],
] as const;
/** How far up the crack, its rim and its splits reach from its line, px. */
const QUAKE_REACH = 6;
/** How much the crack bows each try round a column it would cross, and the most, px. */
const QUAKE_BOW = 4;
const QUAKE_WIDEST = 60;

/** The round smash: how far before the first foe it starts and past the last it ends, rad. */
const ROUND_BEFORE = 0.5;
const ROUND_AFTER = 0.2;
/** The print on each body a round smash passes. */
const ROUND_PRINT: Smash = { print: 0.9, stamp: 0 };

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
  /** Devastating Hammer, Staggering and Forceful Blow: the dulling, when the hit's `applied` holds `weakness`. */
  readonly dulls?: boolean;
  /** Irresistible Blow: the smash stopped on a guard, when the hit is `blocked`. */
  readonly stops?: boolean;
  /** Magehunter's Smash: A's through, when the hit carries an enchantment. */
  readonly through?: boolean;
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
export interface SmashLine {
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
  // The frame's other bodies hold it too, each left on the side away from it,
  // but for one whose band the foe already stands in.
  const others = frame.hits
    .filter((other) => other !== hit)
    .map((other) => ({
      at: other.at,
      tall: other.tall,
      out: Math.sign(hit.at.x - other.at.x) || side,
    }))
    .filter((other) => !overBand(chest, other));
  const bands = [...(overBand(chest, warrior) ? [foe] : [warrior, foe]), ...others];
  const print = hit.knocked ? fell : { x: rim.x, y: rim.y - AIM_UNDER };
  const held = under(print, PRINT_REACH * smash.print, bands);
  return { own, ownLine: lineY(warrior), chest, aim, print: held, side, bands };
}

/** `p` with `reach` round it held out of every band: pushed out of a column it would cross, then dropped below the line if still in one. */
export function hold(p: Point, reach: number, bands: readonly Band[]): Point {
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

/** The smash's trail along `line`: the level run, the hook to `drop` of its way down, held out of both bands and smoothed once. */
function smashTrail(line: SmashLine, smash: Smash, drop: number): SmashTrail {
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
    const k = (drop * index) / HOOK_POINTS;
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

/** Where the smash onto `hit` lands: its trail, its print and the print's weight, stopped on a guard when the row stops. */
export interface Landing {
  readonly line: SmashLine;
  readonly way: Point;
  readonly trail: SmashTrail;
  readonly print: number;
}

/** A later board's payoff on one smashed hit, over its landing. */
export type SmashPayoff = (
  painter: SignaturePainter,
  frame: ImpactFrame,
  hit: ImpactHit,
  landing: Landing,
  alpha: number,
) => void;

/** A later board's payoff once per frame, on its own clock. */
export type FramePayoff = (painter: SignaturePainter, frame: ImpactFrame) => void;

/** What a later board adds on a smash: per smashed hit, per frame over the bodies, and per frame on the floor. */
export interface SmashPayoffs {
  readonly hit?: readonly SmashPayoff[];
  readonly frame?: readonly FramePayoff[];
  readonly ground?: readonly FramePayoff[];
}

function landingOf(frame: ImpactFrame, hit: ImpactHit, smash: Smash): Landing {
  const stopped = smash.stops === true && hit.blocked;
  const print = stopped ? STOPPED_PRINT : smash.print;
  const line = lineOf(frame, hit, { ...smash, print });
  const trail = smashTrail(line, smash, stopped ? STOP : 1);
  return { line, way: along(line.own, line.chest), trail, print };
}

/** The crit mark at a print of weight `k`: E's flash past its far edge on the blow's line. */
function paintPrintMark(
  painter: SignaturePainter,
  print: Point,
  way: Point,
  k: number,
  alpha: number,
): void {
  paintCritFlash(painter, step(print, way, MARK_PAST * k), k, alpha);
}

/** Where the trail's middle first comes through a ring of `radius` round `feet`, as a bearing; its end's bearing when it never does. */
function entryOn(trail: SmashTrail, feet: Point, radius: number): number {
  const middle = trail.outer.map((p, index) => {
    const q = trail.inner[index] ?? p;
    return { x: (p.x + q.x) / 2, y: (p.y + q.y) / 2 };
  });
  const off = (p: Point): number => Math.hypot(p.x - feet.x, p.y - feet.y) - radius;
  for (let index = middle.length - 1; index > 0; index -= 1) {
    const a = middle[index - 1];
    const b = middle[index];
    if (a !== undefined && b !== undefined && off(a) >= 0 && off(b) < 0) {
      const k = off(a) / (off(a) - off(b));
      return Math.atan2(a.y + (b.y - a.y) * k - feet.y, a.x + (b.x - a.x) * k - feet.x);
    }
  }
  const end = middle[middle.length - 1] ?? feet;
  return Math.atan2(end.y - feet.y, end.x - feet.x);
}

/**
 * The through on a smash: two lit notches on the renderer's brass ring round
 * the foe's feet, either side of where the trail comes through it. A notch
 * that would reach over a band (the ring's top over a lying body), or sit
 * where the ring runs behind the standing figure, slides along the ring, away
 * from its top, until it is clear.
 */
function paintThrough(
  painter: SignaturePainter,
  hit: ImpactHit,
  landing: Landing,
  alpha: number,
): void {
  const radius = ACTOR_RADIUS + ENCHANT_RING_OFFSET;
  const entry = entryOn(landing.trail, hit.at, radius);
  for (const side of [-1, 1]) {
    let angle = entry + side * NOTCH_OFF;
    const ends = (): Point[] =>
      [radius - NOTCH_LONG / 2, radius + NOTCH_LONG / 2].map((r) => ({
        x: hit.at.x + Math.cos(angle) * r,
        y: hit.at.y + Math.sin(angle) * r,
      }));
    const over = (): boolean =>
      ends().some((p) => landing.line.bands.some((band) => overBand(p, band)));
    // The ring's back runs under the figure, from its feet up to `tall`: a notch there would sit on the body.
    const behind = (): boolean =>
      ends().some(
        (p) =>
          Math.abs(p.x - hit.at.x) < ACTOR_RADIUS && p.y < hit.at.y && p.y > hit.at.y - hit.tall,
      );
    for (let tries = 0; tries < NOTCH_TRIES && (over() || behind()); tries += 1) {
      // Away from the ring's top, -π/2: down whichever side the notch is on.
      angle += Math.cos(angle) >= 0 ? NOTCH_SLIDE : -NOTCH_SLIDE;
    }
    stroke(painter, ends(), 1.8, STEEL_EDGE, alpha);
  }
}

/** A smash's whole impact: the trail, the print, the crit mark, the dulling, the through and a later board's payoffs, over A's weight. */
function smashImpact(smash: Smash, payoffs: SmashPayoffs): ImpactArt {
  return {
    life: (frame) => (frame.hits.some((hit) => hit.knocked) ? FALL_SECONDS : STAMP_SECONDS),
    paintGround(painter, frame) {
      for (const hit of struck(frame)) {
        paintWeight(painter, frame, hit, smash.stamp);
      }
      for (const payoff of payoffs.ground ?? []) {
        payoff(painter, frame);
      }
    },
    paintAir(painter, frame) {
      const alpha = blowAlpha(frame.age, frame.reducedMotion);
      if (alpha > 0) {
        for (const hit of struck(frame)) {
          const landing = landingOf(frame, hit, smash);
          paintLanding(painter, hit, landing, smash, alpha);
          for (const payoff of payoffs.hit ?? []) {
            payoff(painter, frame, hit, landing, alpha);
          }
        }
      }
      for (const payoff of payoffs.frame ?? []) {
        payoff(painter, frame);
      }
    },
    bounds: strikeBounds,
    casterBounds: heelBounds,
    hitBounds: (at) => strikeBounds(at.x, at.y),
  };
}

/** One smash landed on `hit`: its trail, its print and what the row adds on that hit. */
function paintLanding(
  painter: SignaturePainter,
  hit: ImpactHit,
  landing: Landing,
  smash: Smash,
  alpha: number,
): void {
  const { line, way, trail, print } = landing;
  paintSmash(painter, trail, smash, alpha);
  paintPrint(painter, line.print, way, print, alpha);
  if (hit.critical) {
    paintPrintMark(painter, line.print, way, print, alpha);
  }
  if (smash.dulls === true && hit.applied.includes("weakness")) {
    paintDulling(painter, line, alpha);
  }
  if (smash.through === true && hit.enchantments >= 1) {
    paintThrough(painter, hit, landing, alpha);
  }
}

/** A smash's signature: its impact and a later board's payoffs, held to the over-body cap. */
export function smashSignature(smash: Smash, payoffs: SmashPayoffs = {}): SkillSignature {
  return capped({ impact: smashImpact(smash, payoffs) });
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

// --- Board F, the block-beaters, the quake and the round smashes (#5554) -----------------

/** Irresistible Blow: the heavy smash, print 1.1 and the heavy stamp; on a guard, stopped at 0.78, print 0.9. */
export const IRRESISTIBLE_BLOW = smashSignature({
  heavy: true,
  print: IRRESISTIBLE_PRINT,
  stamp: HEAVY,
  stops: true,
});

/** Magehunter's Smash: the elite smash, and A's through on an enchanted foe. */
export const MAGEHUNTERS_SMASH = smashSignature({
  elite: true,
  print: 1,
  stamp: 1,
  through: true,
});

/** The bodies a floor mark keeps under: every hit, and the Warrior while it stands. */
export function bandsOf(frame: ImpactFrame): Band[] {
  const bodies = frame.hits.map((hit) => ({ at: hit.at, tall: hit.tall, out: 0 }));
  return frame.casterFeet === undefined
    ? bodies
    : [...bodies, { at: frame.casterFeet, tall: CASTER_TALL, out: 0 }];
}

/**
 * The quake's crack from the target's feet to a fallen neighbour's, half a
 * body out from each: the chord bent at three points to alternate sides, and
 * bowed sideways, a step at a time, until no point of it or its
 * rim reaches over a band, as a neighbour due north of a lying target asks.
 * It tries every bow away from `warrior` first, so it never seems to come
 * out of it.
 */
export function crackOf(
  from: Point,
  to: Point,
  bands: readonly Band[],
  warrior: Point | undefined,
): Point[] {
  const way = along(from, to);
  const start = step(from, way, CRACK_OUT);
  const end = step(to, way, -CRACK_OUT);
  const side = turn(way, Math.PI / 2);
  const curve = (bow: number): Point[] => {
    const points: Point[] = [start];
    CRACK_BENDS.forEach((bend, index) => {
      const k = (index + 1) / (CRACK_BENDS.length + 1);
      const chord = {
        x: start.x + (end.x - start.x) * k,
        y: start.y + (end.y - start.y) * k,
      };
      points.push(step(chord, side, bend + 4 * bow * k * (1 - k)));
    });
    points.push(end);
    return points;
  };
  // Its ends lie in the two bodies it joins, which hide any line they stand over.
  const clear = (points: readonly Point[]): boolean =>
    points
      .slice(1, -1)
      .every((p) => bands.every((band) => !overBand({ x: p.x, y: p.y - QUAKE_REACH }, band)));
  const straight = curve(0);
  if (clear(straight)) {
    return straight;
  }
  const mid = { x: (start.x + end.x) / 2, y: (start.y + end.y) / 2 };
  const away =
    warrior !== undefined && (warrior.x - mid.x) * side.x + (warrior.y - mid.y) * side.y > 0
      ? -1
      : 1;
  for (const sign of [away, -away]) {
    for (let bow = QUAKE_BOW; bow <= QUAKE_WIDEST; bow += QUAKE_BOW) {
      const points = curve(sign * bow);
      if (clear(points)) {
        return points;
      }
    }
  }
  return straight;
}

/** The crack: the iron-dark line, the pale rim on its upper side, two flat splits off its middle bend. */
function paintCrack(painter: SignaturePainter, crack: readonly Point[], alpha: number): void {
  const first = crack[0];
  const last = crack[crack.length - 1];
  const middle = crack[Math.floor(crack.length / 2)];
  if (first === undefined || last === undefined || middle === undefined) {
    return;
  }
  const way = along(first, last);
  const side = turn(way, Math.PI / 2);
  stroke(painter, crack, QUAKE_WIDE, IRON_DARK, 0.95 * alpha);
  stroke(
    painter,
    crack.map((p) => ({ x: p.x, y: p.y - RIM_UP })),
    RIM_WIDE,
    RIM,
    0.85 * alpha,
  );
  for (const [out, on] of SPLITS) {
    stroke(painter, [middle, step(step(middle, side, out), way, on)], 2, IRON_DARK, 0.9 * alpha);
  }
}

/** The quake's whole impact: the elite smash on the target, a crack and A's fall to each neighbour it dropped. */
function quakeImpact(smash: Smash): ImpactArt {
  // The target, else (a frame that names none) every struck hit takes the smash.
  const smashed = (frame: ImpactFrame): ImpactHit[] => {
    const hits = struck(frame);
    const target = hits.find((hit) => hit.targeted);
    return target === undefined ? hits : [target];
  };
  const fallen = (frame: ImpactFrame): ImpactHit[] => {
    const target = frame.hits.find((hit) => hit.targeted);
    return target === undefined
      ? []
      : frame.hits.filter((hit) => hit !== target && !hit.targeted && hit.knocked);
  };
  return {
    life: (frame) => (frame.hits.some((hit) => hit.knocked) ? FALL_SECONDS : STAMP_SECONDS),
    paintGround(painter, frame) {
      for (const hit of smashed(frame)) {
        paintWeight(painter, frame, hit, smash.stamp);
      }
      const target = frame.hits.find((hit) => hit.targeted);
      const neighbours = fallen(frame);
      const alpha = floorAlpha(frame.age, FALL_SECONDS, frame.reducedMotion);
      if (target !== undefined && alpha > 0) {
        const bands = bandsOf(frame);
        for (const hit of neighbours) {
          paintCrack(painter, crackOf(target.at, hit.at, bands, frame.casterFeet), alpha);
        }
      }
      for (const hit of neighbours) {
        paintWeight(painter, frame, hit, smash.stamp);
      }
    },
    paintAir(painter, frame) {
      const alpha = blowAlpha(frame.age, frame.reducedMotion);
      if (alpha <= 0) {
        return;
      }
      for (const hit of smashed(frame)) {
        paintLanding(painter, hit, landingOf(frame, hit, smash), smash, alpha);
      }
    },
    bounds: strikeBounds,
    casterBounds: heelBounds,
    hitBounds: (at) => strikeBounds(at.x, at.y),
  };
}

/** Earth Shaker: the quake, the elite smash dropping the target and a crack to each neighbour it dropped. */
export const EARTH_SHAKER: SkillSignature = capped({
  impact: quakeImpact({ elite: true, print: 1, stamp: 1 }),
});

/** The round smash's runs behind the Warrior (`behind`) or in front: E's whirl, heavier, the lit edge outside, a blunt end. */
function paintRound(
  painter: SignaturePainter,
  round: readonly WhirlPoint[],
  behind: boolean,
  alpha: number,
): void {
  const end = round[round.length - 1];
  for (const run of whirlRuns(round, behind)) {
    if (run.length < 2) {
      continue;
    }
    const outer = run.map((point) => point.outer);
    const face = [...run.map((point) => point.inner), ...outer.slice().reverse()];
    painter.fillStyle(STEEL, 0.2 * alpha);
    painter.fillPoints(face, true);
    painter.lineStyle(0.9, IRON, 0.7 * alpha);
    painter.strokePoints(face, true);
    stroke(painter, outer, 5.4, IRON, 0.95 * alpha);
    stroke(painter, outer, 3.4, STEEL, alpha);
    const edge = outer.slice(run[0] === round[0] ? 2 : 0);
    if (edge.length >= 2) {
      stroke(painter, edge, 1.3, STEEL_EDGE, alpha);
    }
    const last = run[run.length - 1];
    if (last !== undefined && last === end) {
      stroke(painter, [last.outer, last.inner], 3, IRON, alpha);
    }
  }
}

/** A round smash's whole impact: one arc round the Warrior, a print on each struck body, A's fall under each it knocked. */
function roundImpact(): ImpactArt {
  return {
    life: (frame) => (frame.hits.some((hit) => hit.knocked) ? FALL_SECONDS : STAMP_SECONDS),
    paintGround(painter, frame) {
      const hits = struck(frame);
      for (const hit of hits) {
        if (hit.knocked) {
          paintWeight(painter, frame, hit, 0);
        }
      }
      const alpha = blowAlpha(frame.age, frame.reducedMotion);
      if (frame.casterFeet !== undefined && hits.length > 0 && alpha > 0) {
        const round = whirlOf(frame.casterFeet, hits, ROUND_BEFORE, ROUND_AFTER);
        paintRound(painter, round, true, alpha);
      }
    },
    paintAir(painter, frame) {
      const hits = struck(frame);
      const alpha = blowAlpha(frame.age, frame.reducedMotion);
      if (hits.length === 0 || alpha <= 0) {
        return;
      }
      if (frame.casterFeet !== undefined) {
        const round = whirlOf(frame.casterFeet, hits, ROUND_BEFORE, ROUND_AFTER);
        paintRound(painter, round, false, alpha);
      }
      for (const hit of hits) {
        const line = lineOf(frame, hit, ROUND_PRINT);
        const way = along(line.own, line.chest);
        paintPrint(painter, line.print, way, ROUND_PRINT.print, alpha);
        if (hit.critical) {
          paintPrintMark(painter, line.print, way, ROUND_PRINT.print, alpha);
        }
      }
    },
    bounds: strikeBounds,
    casterBounds: whirlBounds,
    hitBounds: (at) => strikeBounds(at.x, at.y),
  };
}

/** Crude Swing and Yeti Smash: the round smash; Yeti Smash's falls are each hit's own `knocked`. */
export const ROUND_SMASH: SkillSignature = capped({ impact: roundImpact() });

export const STEEL_HAMMERS_SIGNATURES: SignatureTable = {
  // Hammer Mastery: the smash, the print and the single knockdowns (#5553).
  "warrior.hammer-bash": PLAIN_SMASH,
  "warrior.backbreaker": BACKBREAKER,
  "warrior.devastating-hammer": DEVASTATING_HAMMER,
  "warrior.counter-blow": PLAIN_SMASH,
  "warrior.heavy-blow": PLAIN_SMASH,
  "warrior.enraged-smash": ENRAGED_SMASH,
  // Hammer Mastery: the block-beaters, the quake and the round smashes (#5554).
  "warrior.irresistible-blow": IRRESISTIBLE_BLOW,
  "warrior.magehunters-smash": MAGEHUNTERS_SMASH,
  "warrior.earth-shaker": EARTH_SHAKER,
  "warrior.crude-swing": ROUND_SMASH,
  "warrior.yeti-smash": ROUND_SMASH,
  // Hammer Mastery: the standing blows (#5573).
  "warrior.mighty-blow": PLAIN_SMASH,
  "warrior.mokele-smash": PLAIN_SMASH,
};
