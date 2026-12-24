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
import { findStatusDefinition } from "@vibewars/game-core";
import { ACTOR_RADIUS } from "./arena-snapshot.js";
import { STANCE_BAND_OFFSET, STANCE_COLOUR } from "./body-rings.js";
import type { Box } from "./graphics-cull.js";
import { capped, clamp01 } from "./signature-kit.js";
import type {
  ImpactArt,
  ImpactFrame,
  ImpactHit,
  Point,
  SignaturePainter,
  SignatureTable,
  SkillSignature,
} from "./skill-signatures.js";
import {
  type Axe,
  type AxePayoff,
  type AxeSwing,
  axeSignature,
  axeSwingOf,
  type ChopFan,
  type ChopShape,
  CHOP_PAST,
  chopArc,
  CRIT_FLASH,
  openOf,
  overhand,
  paintChop,
  paintWedge,
  struck,
} from "./steel-axe.js";
import {
  BLOW_SECONDS,
  blowAlpha,
  floorAlpha,
  foeHand,
  handBounds,
  HEAVY,
  STAMP_SECONDS,
  strikeBounds,
} from "./steel-blows.js";
import {
  along,
  type BarBody,
  CASTER_TALL,
  chestAt,
  IRON,
  IRON_DARK,
  lerpPoint,
  overBand,
  paintSpark,
  paintStamp,
  STEEL,
  STEEL_EDGE,
  star,
  step,
  stroke,
  turn,
} from "./steel-vocab.js";

/** The crit mark at weight 1: the flash, its iron under-star and lit core, px. */
export const MARK_RADIUS = 6.5;
export const MARK_UNDER = 8;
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
    paintCritFlash(painter, at, k, alpha);
  };
}

/** The crit flash at `at`, weight `k`: the pale six-point flash on an iron under-star, with a lit core. */
export function paintCritFlash(
  painter: SignaturePainter,
  at: Point,
  k: number,
  alpha: number,
): void {
  star(painter, at, MARK_UNDER * k, IRON_DARK, 0.9 * alpha, 6);
  star(painter, at, MARK_RADIUS * k, CRIT_FLASH, 0.95 * alpha, 6);
  star(painter, at, MARK_CORE * k, STEEL_EDGE, alpha, 4);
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

// --- Board E, the breaker and the sweeps (#5539) ------------------------------------

/** The breaker's three pieces: the most a throw rises, of its length, and each piece's arc, rad. */
export const THROW_RISE = 0.15;
const PIECE_ARC = 0.36;
/** The pieces' first start, round from the throw, rad, and how much further round each next starts. */
const PIECE_FROM = -0.55;
const PIECE_NEXT = 0.4;
/** How far out each piece is thrown, px: the first, and how much further each next. */
export const PIECE_OUT = 7;
const PIECE_FURTHER = 6;
/** Each piece's turn off the throw, rad, the middle one along it. */
const PIECE_FAN = 0.3;
const PIECE_POINTS = 6;

/** Whether `ids` holds a stance, by its category, never its name. */
export function heldStance(ids: readonly string[]): boolean {
  return ids.some((id) => findStatusDefinition(id)?.category === "stance");
}

/** The way the pieces are thrown: along the chop, rising at most `THROW_RISE`, so one aimed up the screen skids sideways. */
export function throwOf(from: Point, at: Point): Point {
  const raw = along(from, at);
  if (raw.y >= -THROW_RISE) {
    return raw;
  }
  return { x: (Math.sign(raw.x) || 1) * Math.sqrt(1 - THROW_RISE * THROW_RISE), y: -THROW_RISE };
}

/**
 * The breaker, when the chop took a stance: three arcs of the foe's pale band,
 * at the band's own radius, thrown off the feet along the chop on the far side,
 * each a little further out and fainter, over an iron underline.
 */
export const breaker: AxePayoff = (painter, frame, hit, swing) => {
  const alpha = blowAlpha(frame.age, frame.reducedMotion);
  if (alpha <= 0 || !heldStance(hit.removedIds)) {
    return;
  }
  paintBreaker(
    painter,
    frame,
    hit.at,
    ACTOR_RADIUS + STANCE_BAND_OFFSET,
    throwOf(swing.from, hit.at),
    alpha,
  );
};

/**
 * The breaker's pieces: three arcs of a band of `radius` round `feet`, thrown
 * along `way`, out as the blow plays; one over a bar of `bodies` left out.
 */
export function paintBreaker(
  painter: SignaturePainter,
  frame: ImpactFrame,
  feet: Point,
  radius: number,
  way: Point,
  alpha: number,
  bodies: readonly BarBody[] = [],
): void {
  const aim = Math.atan2(way.y, way.x);
  const thrown = frame.reducedMotion ? 1 : clamp01(frame.age / BLOW_SECONDS);
  for (let index = 0; index < 3; index += 1) {
    const out = (PIECE_OUT + index * PIECE_FURTHER) * thrown * (2 - thrown);
    const centre = step(feet, turn(way, (index - 1) * PIECE_FAN), out);
    const from = aim + PIECE_FROM + index * PIECE_NEXT;
    const piece: Point[] = [];
    for (let j = 0; j <= PIECE_POINTS; j += 1) {
      const angle = from + (PIECE_ARC * j) / PIECE_POINTS;
      piece.push({
        x: centre.x + Math.cos(angle) * radius,
        y: centre.y + Math.sin(angle) * radius,
      });
    }
    if (piece.some((p) => bodies.some((body) => overBand(p, body)))) {
      continue;
    }
    stroke(painter, piece, 2.8, IRON, (0.75 - index * 0.1) * alpha);
    stroke(painter, piece, 1.4, STANCE_COLOUR, (0.95 - index * 0.2) * alpha);
  }
}

/** Whirling Axe: the chop at 1; the breaker when it took a stance, the crit mark when it crit. */
export const WHIRLING_AXE = axeSignature({ chop: {}, wedge: 1, stamp: 1 }, [breaker, critMark(1)]);

/** A sweep's chop on its target, and the wedge on every other body it struck. */
interface SweepAxe extends Axe {
  /** The wedge on a struck body that was not the target. */
  readonly rest: number;
}

/** Cleave's chop on its target: 1D's heavy chop; the carries end in a wedge at 0.75. */
const CLEAVE_SWEEP: SweepAxe = { chop: { heavy: true }, wedge: 1.2, stamp: HEAVY, rest: 0.75 };
/** Cyclone Axe has no chop of its own: a wedge at 0.9 on each body, no stamp. */
const CYCLONE_SWEEP: SweepAxe = { chop: {}, wedge: 0.9, stamp: 0, rest: 0.9 };
/** Triple Chop's fan: wedge 1 on the target and 0.9 on the rest, the heavy stamp under the target. */
const TRIPLE_SWEEP: SweepAxe = { chop: {}, wedge: 1, stamp: HEAVY, rest: 0.9 };

/** The carry: its bow off the chord, how much wider it goes each try, and the widest, px. */
export const CARRY_BOW = 5;
const CARRY_WIDER = 4;
const CARRY_WIDEST = 70;
const CARRY_POINTS = 10;
/** How near the splashed chest the carry is already in that foe, px. */
const CARRY_LANDS = ACTOR_RADIUS + 4;
/** The bar's half-height round a body's r+8 line, px: a carry never crosses it. */
const BAR_HALF = 4;
/** Where the carry's wedge bites, back from the splashed chest along the carry, px. */
const CARRY_BITE = ACTOR_RADIUS * 0.4;
/** How far over a body's head an arc may reach, px: nothing at r+8. */
const OVER_LINE = 8;

/** A body whose r+8 line a sweep keeps under: its feet and its height. */
interface Body {
  readonly at: Point;
  readonly tall: number;
}

/** How near a struck chest a mark is on that body: its wedge, its crit mark, the arc running through it. */
const ON_BODY = 2 * ACTOR_RADIUS + 10;

/**
 * Whether `point` is on another struck body that itself stands over the line
 * of the body at `at`, as a foe in melee due north of another does: that body
 * hides the bar there, and an arc that must reach it cannot pass under.
 */
function onBodyOver(point: Point, body: Body, hits: readonly Body[]): boolean {
  const line = body.at.y - body.tall - OVER_LINE;
  return hits.some(
    (other) =>
      other.at !== body.at &&
      other.at.y < line + ACTOR_RADIUS &&
      distance(point, chestAt(other.at, other.tall)) <= ON_BODY,
  );
}

/**
 * What a fan's search settled on for bodies standing about here, so a strike
 * checks one shape a frame rather than searching again on each of its frames:
 * the hint is tried first and kept only while it is still the first that clears.
 */
const searched = new Map<string, number>();
/**
 * What each carry of a strike settled on, by the strike's seed and the splashed
 * hit: its bow, and how many searches it has spent. Bodies move under a strike
 * on every frame, so the carry keeps its bow while that still clears, and
 * searches again only when it stops, at most `CARRY_SEARCHES` times.
 */
const settled = new Map<string, { readonly bow: number; readonly searches: number }>();
/** How many full searches one carry may spend over its strike's life. */
const CARRY_SEARCHES = 3;
/** How many hints, and how many settled carries, are kept before they are all dropped. */
const SEARCHED_MOST = 256;
/** The grid a hint's key snaps the bodies to, px, so a step or a crit slide keeps it. */
const SEARCH_GRID = 8;

function searchKey(kind: string, points: readonly Point[]): string {
  const cells = points.map((point) =>
    [point.x, point.y].map((each) => Math.round(each / SEARCH_GRID)).join(","),
  );
  return `${kind}:${cells.join(";")}`;
}

/** Drops every hint and settled carry, so one test's searches cannot steer the next. */
export function forgetSearches(): void {
  searched.clear();
  settled.clear();
}

function remember(key: string, value: number): void {
  if (searched.size >= SEARCHED_MOST) {
    searched.clear();
  }
  searched.set(key, value);
}

/** Whether `point` lies over `at`'s r+8 line, within its column. */
function overLine(point: Point, at: Point, tall: number): boolean {
  return point.y < at.y - tall - OVER_LINE && Math.abs(point.x - at.x) <= ACTOR_RADIUS + OVER_LINE;
}

/**
 * The carry from the target's chest to a splashed foe's: a quadratic curve
 * bowed `CARRY_BOW` off the chord, on the side away from the target's centre,
 * widened until it clears the target's disc and its r+8 line, so a carry to a
 * foe behind the target goes round it. `strike` names this carry of one
 * strike: given, the bow it settles on is kept over the strike's frames.
 */
export function carryOf(
  target: ImpactHit,
  splashed: ImpactHit,
  others: readonly Body[] = [],
  warrior?: Point,
  strike?: string,
): Point[] {
  const from = chestAt(target.at, target.tall);
  const to = chestAt(splashed.at, splashed.tall);
  const mid = lerpPoint(from, to, 0.5);
  const square = turn(along(from, to), -Math.PI / 2);
  const away =
    distance(step(mid, square, 1), target.at) >= distance(step(mid, square, -1), target.at);
  const side = away ? square : { x: -square.x, y: -square.y };
  const curve = (bow: number): Point[] => {
    const control = step(mid, side, 2 * bow);
    const points: Point[] = [];
    for (let index = 0; index <= CARRY_POINTS; index += 1) {
      const k = index / CARRY_POINTS;
      points.push(lerpPoint(lerpPoint(from, control, k), lerpPoint(control, to, k), k));
    }
    return points;
  };
  // It starts at the target's chest, inside its disc, so the disc test skips the first points.
  // It never crosses a body's bar, and is over one's line only inside the target or the
  // splashed foe, either of which may itself stand over another's line.
  const bodies = [target, splashed, ...others];
  const struck = [target, splashed, ...others.filter((body) => body.at !== warrior)];
  const crosses = (point: Point): boolean =>
    bodies.some((body) => {
      const line = body.at.y - body.tall - OVER_LINE;
      const atBar =
        Math.abs(point.x - body.at.x) <= ACTOR_RADIUS + OVER_LINE && point.y < line + BAR_HALF;
      if (!atBar) {
        return false;
      }
      const inside = Math.min(distance(point, from), distance(point, to)) <= CARRY_LANDS;
      // Round the target always, even past a splashed foe that stands over its line.
      return (
        !(inside && point.y < line - BAR_HALF) &&
        (body === target || !onBodyOver(point, body, struck))
      );
    });
  const clear = (points: readonly Point[]): boolean =>
    points.every(
      (point, index) =>
        !crosses(point) &&
        (index < 3 || index === CARRY_POINTS || distance(point, target.at) >= ACTOR_RADIUS - 1),
    );
  const first = curve(CARRY_BOW);
  if (clear(first)) {
    return first;
  }
  const was = strike === undefined ? undefined : settled.get(strike);
  if (was !== undefined) {
    const points = was.bow === UNCLEARED ? first : curve(was.bow);
    if (was.bow !== UNCLEARED && clear(points)) {
      return points;
    }
    if (was.searches >= CARRY_SEARCHES) {
      return points;
    }
  }
  const settle = (bow: number): void => {
    if (strike !== undefined) {
      if (settled.size >= SEARCHED_MOST) {
        settled.clear();
      }
      settled.set(strike, { bow, searches: (was?.searches ?? 0) + 1 });
    }
  };
  // Widened a step at a time, away from the target first, then the other way round it.
  for (let bow = CARRY_BOW; bow <= CARRY_WIDEST; bow += CARRY_WIDER) {
    for (const way of [bow, -bow]) {
      const points = curve(way);
      if (clear(points)) {
        settle(way);
        return points;
      }
    }
  }
  settle(UNCLEARED);
  return first;
}

/** A settled carry no bow cleared: it keeps the first bow. */
const UNCLEARED = 0;

/** The swing a carry's wedge bites with: along the carry's last stretch, into the splashed foe's near rim. */
function carrySwing(carry: readonly Point[], target: ImpactHit): AxeSwing {
  const end = carry[carry.length - 1] ?? target.at;
  const before = carry[carry.length - 2] ?? target.at;
  const way = along(before, end);
  const bite = step(end, way, -CARRY_BITE);
  return { pivot: step(bite, way, -CARRY_BITE), bite, from: target.at };
}

/** The carry: lower and thinner than the chop, iron under, its far two thirds lit. */
function paintCarry(painter: SignaturePainter, carry: readonly Point[], alpha: number): void {
  stroke(painter, carry, 3.4, IRON, 0.9 * alpha);
  stroke(painter, carry, 2, STEEL, alpha);
  stroke(painter, carry.slice(3), 0.9, STEEL_EDGE, alpha);
}

function distance(a: Point, b: Point): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

/** The whirl: its flattening, its centre above the Warrior's feet, and the most its half-height may be, px. */
export const WHIRL_FLAT = 0.45;
export const WHIRL_LIFT = 3;
export const WHIRL_TALLEST = ACTOR_RADIUS + 2;
/** The inner edge of its fan, of the outer. */
const WHIRL_INNER = 0.84;
/** How far before the first foe it starts and past the last it ends, rad. */
const WHIRL_BEFORE = 0.55;
const WHIRL_AFTER = 0.25;
const WHIRL_POINTS = 28;
/** Its beard and hook at the end, px. */
const WHIRL_BEARD = 4;
const WHIRL_HOOK = 2.2;
/** How far the whirl reaches from the Warrior's hand, px: the hand off the feet, the widest whirl, its stroke and beard. */
const WHIRL_REACH = 2 * ACTOR_RADIUS + WHIRL_TALLEST / WHIRL_FLAT + 2 * WHIRL_BEARD;

/** One point of the whirl: on the outer and inner edges, and whether it is behind the Warrior. */
export interface WhirlPoint {
  readonly outer: Point;
  readonly inner: Point;
  readonly behind: boolean;
}

/** The shortest turn, increasing in angle, that covers every one of `angles`: its start and its span, rad. */
export function spanOf(angles: readonly number[]): { start: number; span: number } {
  let best = { start: angles[0] ?? 0, span: Number.POSITIVE_INFINITY };
  for (const start of angles) {
    let span = 0;
    for (const angle of angles) {
      span = Math.max(span, (((angle - start) % TAU) + TAU) % TAU);
    }
    if (span < best.span) {
      best = { start, span };
    }
  }
  return { start: best.start, span: Number.isFinite(best.span) ? best.span : 0 };
}

const TAU = 2 * Math.PI;

/**
 * The whirl round the Warrior's feet through every struck chest's bearing: a
 * flat ellipse, its half-height the mean reach's, capped at `WHIRL_TALLEST`, so
 * a foe due north is skimmed under; from a little before the first foe through
 * a little past the last: by default E's ends, `before` and `after` rad.
 */
export function whirlOf(
  feet: Point,
  hits: readonly ImpactHit[],
  before = WHIRL_BEFORE,
  after = WHIRL_AFTER,
): WhirlPoint[] {
  const centre = { x: feet.x, y: feet.y - WHIRL_LIFT };
  const polar = hits.map((hit) => {
    const chest = chestAt(hit.at, hit.tall);
    const dx = chest.x - centre.x;
    const dy = (chest.y - centre.y) / WHIRL_FLAT;
    return { angle: Math.atan2(dy, dx), reach: Math.hypot(dx, dy) };
  });
  const reach = polar.reduce((sum, each) => sum + each.reach, 0) / Math.max(1, polar.length);
  const ry = Math.min(reach * WHIRL_FLAT, WHIRL_TALLEST);
  const rx = ry / WHIRL_FLAT;
  const { start, span } = spanOf(polar.map((each) => each.angle));
  const first = start - before;
  const last = start + span + after;
  const points: WhirlPoint[] = [];
  for (let index = 0; index <= WHIRL_POINTS; index += 1) {
    const angle = first + ((last - first) * index) / WHIRL_POINTS;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    points.push({
      outer: { x: centre.x + cos * rx, y: centre.y + sin * ry },
      inner: { x: centre.x + cos * rx * WHIRL_INNER, y: centre.y + sin * ry * WHIRL_INNER },
      behind: sin < 0,
    });
  }
  return points;
}

/** `whirl`'s runs behind the Warrior (`behind`) or in front of it, each run's points in order. */
export function whirlRuns(whirl: readonly WhirlPoint[], behind: boolean): WhirlPoint[][] {
  const runs: WhirlPoint[][] = [];
  let run: WhirlPoint[] = [];
  for (const point of whirl) {
    if (point.behind === behind) {
      run.push(point);
    } else if (run.length > 0) {
      runs.push(run);
      run = [];
    }
  }
  if (run.length > 0) {
    runs.push(run);
  }
  return runs;
}

/** What a whirl paints round the Warrior's hand: the hand off the feet, the widest whirl, its stroke and beard. */
export function whirlBounds(hand: Point): Box {
  return {
    left: hand.x - WHIRL_REACH,
    top: hand.y - WHIRL_REACH,
    right: hand.x + WHIRL_REACH,
    bottom: hand.y + WHIRL_REACH,
  };
}

/** The whirl's runs behind the Warrior (`behind`) or in front of it, each painted in the chop's weights; the beard on the run that ends it. */
function paintWhirl(
  painter: SignaturePainter,
  feet: Point,
  whirl: readonly WhirlPoint[],
  behind: boolean,
  alpha: number,
): void {
  const centre = { x: feet.x, y: feet.y - WHIRL_LIFT };
  const runs = whirlRuns(whirl, behind);
  const end = whirl[whirl.length - 1];
  for (const each of runs) {
    if (each.length < 2) {
      continue;
    }
    const outer = each.map((point) => point.outer);
    const fan = [...each.map((point) => point.inner), ...outer.slice().reverse()];
    painter.fillStyle(STEEL, 0.22 * alpha);
    painter.fillPoints(fan, true);
    painter.lineStyle(0.7, IRON, 0.6 * alpha);
    painter.strokePoints(fan, true);
    const blade = [...outer];
    if (end !== undefined && each[each.length - 1] === end) {
      const beard = step(end.outer, along(end.outer, centre), WHIRL_BEARD);
      blade.push(beard, step(beard, turn(along(centre, end.outer), -Math.PI / 2), WHIRL_HOOK));
    }
    stroke(painter, blade, 4.6, IRON, 0.95 * alpha);
    stroke(painter, blade, 3, STEEL, alpha);
    stroke(painter, blade.slice(each[0] === whirl[0] ? 2 : 0), 1.2, STEEL_EDGE, alpha);
  }
}

/** How far a fan that would reach over a body's line is let down each try, px, and the most it is. */
const FAN_DOWN = 2;
const FAN_LOWEST = 40;

/**
 * The fan: 1D's chop on `primary`, from its pivot, opened from the first struck
 * body's bearing to the last's, its edge at the mean reach; let down whole
 * where it would reach over any struck body's line or the Warrior's.
 */
export function fanOf(
  frame: ImpactFrame,
  primary: ImpactHit,
  hits: readonly ImpactHit[],
  shape: ChopShape,
): { swing: AxeSwing; fan: ChopFan } {
  const swing = axeSwingOf(frame, primary, shape);
  const sign = overhand(swing);
  const aim = Math.atan2(swing.bite.y - swing.pivot.y, swing.bite.x - swing.pivot.x);
  const bites = hits.map((hit) => axeSwingOf(frame, hit, shape).bite);
  // Each bite's bearing off the chop's aim, heel-ward positive, as `chopArc` turns.
  const turns = bites.map((bite) => {
    const bearing = Math.atan2(bite.y - swing.pivot.y, bite.x - swing.pivot.x);
    return sign * Math.atan2(Math.sin(bearing - aim), Math.cos(bearing - aim));
  });
  const reach =
    bites.reduce((sum, bite) => sum + distance(bite, swing.pivot), 0) / Math.max(1, bites.length) +
    CHOP_PAST;
  // The shortest span over every bearing; it holds `primary`'s own, 0, so a start past it wraps.
  const { start, span } = spanOf(turns);
  const first = start > 0 ? start - TAU : start;
  const heel = Math.max(0, first + span);
  const tip = Math.max(0, -first);
  const opened = { heel, tip, reach };
  // Trimmed, the heel stops at the furthest bearing rather than turning on past it.
  const trimmed = { heel: heel > 0 ? heel - openOf(shape) : 0, tip, reach };
  const bodies = withWarrior(hits, frame);
  const over = (lifted: AxeSwing, fan: ChopFan): boolean => {
    const { outer, inner, beard, hook } = chopArc(lifted, shape, false, fan);
    return [...outer, ...inner, beard, hook].some((point) =>
      bodies.some((body) => overLine(point, body.at, body.tall) && !onBodyOver(point, body, hits)),
    );
  };
  if (!over(swing, opened)) {
    return { swing, fan: opened };
  }
  const fan = trimmed;
  const lowered = (down: number): AxeSwing => ({
    pivot: { x: swing.pivot.x, y: swing.pivot.y + down },
    bite: { x: swing.bite.x, y: swing.bite.y + down },
    from: swing.from,
  });
  const key = searchKey("fan", [swing.pivot, ...bites, ...bodies.map((body) => body.at)]);
  const hinted = searched.get(key);
  // The hint holds while it is the first drop that clears: under at it, over a step higher.
  if (
    hinted !== undefined &&
    (hinted >= FAN_LOWEST || !over(lowered(hinted), fan)) &&
    (hinted === 0 || over(lowered(hinted - FAN_DOWN), fan))
  ) {
    return { swing: lowered(hinted), fan };
  }
  let down = 0;
  while (down < FAN_LOWEST && over(lowered(down), fan)) {
    down += FAN_DOWN;
  }
  remember(key, down);
  return { swing: lowered(down), fan };
}

/** `bodies` and the Warrior's, while it stands. */
function withWarrior(bodies: readonly Body[], frame: ImpactFrame): Body[] {
  return frame.casterFeet === undefined
    ? [...bodies]
    : [...bodies, { at: frame.casterFeet, tall: CASTER_TALL }];
}

/** The body a sweep is aimed at: the target, else the first it struck. */
function primaryOf(hits: readonly ImpactHit[]): ImpactHit | undefined {
  return hits.find((hit) => hit.targeted) ?? hits[0];
}

type Sweep = "carry" | "whirl" | "fan";

/** A sweep's wedge on one struck body: its own chop's bite, the target's weight or the rest's, and the crit mark sized with it. */
function paintBodyWedge(
  painter: SignaturePainter,
  frame: ImpactFrame,
  hit: ImpactHit,
  swing: AxeSwing,
  k: number,
  alpha: number,
): void {
  if (alpha > 0) {
    paintWedge(painter, swing, k, alpha);
  }
  critMark(k)(painter, frame, hit, swing);
}

/** A sweep's whole impact, drawn from its struck hits, never from the frame's area or radius. */
function sweepImpact(sweep: Sweep, axe: SweepAxe): ImpactArt {
  const weightOf = (hit: ImpactHit, primary: ImpactHit | undefined): number =>
    hit === primary && hit.targeted ? axe.wedge : axe.rest;
  return {
    life: () => STAMP_SECONDS,
    paintGround(painter, frame) {
      const hits = struck(frame);
      const primary = primaryOf(hits);
      const floor = floorAlpha(frame.age, STAMP_SECONDS, frame.reducedMotion);
      if (axe.stamp > 0 && floor > 0 && primary?.targeted === true) {
        paintStamp(
          painter,
          primary.at,
          axeSwingOf(frame, primary, axe.chop).from,
          axe.stamp,
          floor,
        );
      }
      const alpha = blowAlpha(frame.age, frame.reducedMotion);
      if (sweep === "whirl" && frame.casterFeet !== undefined && hits.length > 0 && alpha > 0) {
        paintWhirl(painter, frame.casterFeet, whirlOf(frame.casterFeet, hits), true, alpha);
      }
    },
    paintAir(painter, frame) {
      const hits = struck(frame);
      const primary = primaryOf(hits);
      if (primary === undefined) {
        return;
      }
      const alpha = blowAlpha(frame.age, frame.reducedMotion);
      if (sweep === "whirl") {
        if (frame.casterFeet !== undefined && alpha > 0) {
          paintWhirl(painter, frame.casterFeet, whirlOf(frame.casterFeet, hits), false, alpha);
        }
        for (const hit of hits) {
          paintBodyWedge(painter, frame, hit, axeSwingOf(frame, hit, axe.chop), axe.rest, alpha);
        }
        return;
      }
      if (sweep === "fan") {
        const { swing, fan } = fanOf(frame, primary, hits, axe.chop);
        if (alpha > 0) {
          paintChop(painter, swing, axe.chop, false, alpha, fan);
        }
        for (const hit of hits) {
          const own = axeSwingOf(frame, hit, axe.chop);
          paintBodyWedge(painter, frame, hit, own, weightOf(hit, primary), alpha);
        }
        return;
      }
      const swing = axeSwingOf(frame, primary, axe.chop);
      if (alpha > 0) {
        paintChop(painter, swing, axe.chop, false, alpha);
      }
      paintBodyWedge(painter, frame, primary, swing, axe.wedge, alpha);
      for (const hit of hits) {
        if (hit === primary) {
          continue;
        }
        const others = hits.filter((each) => each !== primary && each !== hit);
        const strike = [frame.seed, hits.indexOf(hit)].join(":");
        const carry = carryOf(primary, hit, withWarrior(others, frame), frame.casterFeet, strike);
        if (alpha > 0) {
          paintCarry(painter, carry, alpha);
        }
        paintBodyWedge(painter, frame, hit, carrySwing(carry, primary), axe.rest, alpha);
      }
    },
    bounds: strikeBounds,
    casterBounds: (hand) => (sweep === "whirl" ? whirlBounds(hand) : handBounds(hand)),
    hitBounds: (at) => strikeBounds(at.x, at.y),
  };
}

/** A sweep's signature, held to the over-body cap. */
export function sweepSignature(sweep: Sweep, axe: SweepAxe): SkillSignature {
  return capped({ impact: sweepImpact(sweep, axe) });
}

/** Cleave: the heavy chop on the target and a carry to each foe it splashed. */
export const CLEAVE = sweepSignature("carry", CLEAVE_SWEEP);
/** Cyclone Axe: the whirl round the Warrior, a wedge on each foe it struck. */
export const CYCLONE_AXE = sweepSignature("whirl", CYCLONE_SWEEP);
/** Triple Chop: the fan across the target and its struck neighbours. */
export const TRIPLE_CHOP = sweepSignature("fan", TRIPLE_SWEEP);

export const STEEL_SWEEPS_SIGNATURES: SignatureTable = {
  // Axe Mastery: the crit chop, the pierce and the axe interrupt (#5538).
  "warrior.furious-axe": FURIOUS_AXE,
  "warrior.keen-chop": KEEN_CHOP,
  "warrior.critical-chop": CRITICAL_CHOP,
  "warrior.penetrating-blow": PENETRATING,
  "warrior.penetrating-chop": PENETRATING,
  "warrior.disrupting-chop": DISRUPTING_CHOP,
  // Axe Mastery: the breaker and the sweeps (#5539).
  "warrior.whirling-axe": WHIRLING_AXE,
  "warrior.cleave": CLEAVE,
  "warrior.cyclone-axe": CYCLONE_AXE,
  "warrior.triple-chop": TRIPLE_CHOP,
};
