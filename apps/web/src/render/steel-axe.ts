/**
 * Axe Mastery, the openers and the heavy chops (#5524, ADR-0070): board D's
 * first slice, after `docs/art/5273-steel-bleeds-study.md`. The axe is board
 * A's blade made short, bearded and heavy: the chop comes down from over the
 * Warrior's shoulder on a short steep arc and ends in the body, where the
 * Strength edge sweeps past it flat at chest height. Its bite is a wedge
 * driven in and left there, never a chevron going through. The weight is
 * board A's stamp, at board A's sizes. Every payoff keys on a frame field,
 * never on an amount, each in its own place:
 *
 * - **The opener** (`applied` holds `deep-wound`), on the near rim: board
 *   A's gash lengthened along the chop, both lips lit and pried apart, three
 *   drops thrown on past the body. It is held, then fades, while the
 *   renderer's round stain at the centre stays. Eviscerate, Dismember, a
 *   blocked Swift Chop, Decapitate.
 * - **The headsman's line** (Decapitate, always critical by the catalog), at
 *   the neck: a level lit cut with the elite gold inside, a pale six-point
 *   flash at its near end. With `dead` it runs clean through.
 * - **The thread** (Decapitate's kill): an iron thread from the dead foe to
 *   each foe the kill weakened, ending in a dull notch at its weapon hand.
 * - **The drain** (`casterLost`), at the Warrior's hand: dim-blue motes
 *   falling off it, the Energy Decapitate spends.
 *
 * The air marks are held to the over-body cap (`capped`): under reduced
 * motion they show whole for the still flash, and the stamp holds still on
 * the floor for its life. Axe Mastery's second slice (the lodged head, its
 * tells and the laceration) builds on this file.
 */

import { ACTOR_RADIUS } from "./arena-snapshot.js";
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
  CASTER_TALL,
  chestAt,
  type CutShape,
  ELITE_GOLD,
  ENERGY,
  headAt,
  IRON,
  IRON_DARK,
  lerpPoint,
  paintCut,
  paintSpark,
  paintStamp,
  STEEL,
  STEEL_EDGE,
  star,
  step,
  stroke,
  SWING_REACH,
  turn,
} from "./steel-vocab.js";

// The axe's own colours, after the study: the haft, the drain's dimmed
// Energy blue, the fixed crit's pale flash, and a weakened weapon's dull grey.
export const HAFT = 0x7a5a3a;
export const DRAIN = 0x5a8fc4;
export const CRIT_FLASH = 0xfffbe8;
export const DULL = 0x7a8088;
/** The laceration's nicks, a lighter red than the opener's. */
export const NICK = 0xe5534b;

/** How far over the Warrior's shoulder the chop turns round, and how much higher Decapitate's, px. */
export const PIVOT_RISE = 8;
export const HIGH_RISE = 4;
/** The farthest the chop's turning point lies from where it lands: a Warrior walked off still chops from beside the foe. */
const CHOP_REACH = 2 * ACTOR_RADIUS + 12;
/** How far past the bite the arc runs, and how far in toward the pivot its inner side starts, of the reach. */
export const CHOP_PAST = 3;
const CHOP_INNER = 0.42;
/** How far back round the pivot the chop starts, rad: the quick chop less, the high chop more, all under r+8. */
const CHOP_OPEN = 0.36;
const QUICK_OPEN = 0.24;
const HIGH_OPEN = 0.12;
/** How far past the bite the tip runs, rad; a caught chop runs half its swing and turns back short. */
const TIP_PAST = 0.12;
export const CAUGHT_STOP = 0.5;
const CAUGHT_SHORT = 0.55;
const CHOP_POINTS = 14;
/** The beard the arc hooks back on at the tip, px down toward the pivot and across. */
export const BEARD = 4.5;
const HOOK = 2.5;
/** The arc's weight: heavy, quick, plain. */
const HEAVY_WIDTH = 1.3;
const QUICK_WIDTH = 0.8;
/** The chop onto a body on the floor lands this far under its feet' near rim, px. */
const LOW_UNDER = 3;
/** How far over a foe's head the chop may reach, px: nothing at r+8. */
const OVER_LINE = 8;
/** The turn, rad, by which a chop that would cross a foe's line comes in from the side instead. */
const SIDE_STEP = 0.1;
/** The turns tried, a step each, short of a half turn. */
const SIDE_STEPS = Math.ceil(Math.PI / SIDE_STEP) - 1;
/** How many chops' lines are kept, so a chop is worked out once rather than twice a frame. */
const SWINGS_KEPT = 128;
const swings = new Map<string, AxeSwing>();

function shapeKey(shape: ChopShape): string {
  return [shape.quick, shape.elite, shape.high, shape.low, shape.catches]
    .map((flag) => (flag === true ? "1" : "0"))
    .join("");
}
/** How far in from the edge the elite's hairline runs, px. */
const HAIR_IN = 2.8;
/** The opener: held whole, then faded, s. */
export const OPENER_HOLD = 0.4;
export const OPENER_FADE = 0.2;
/** The opener's length along the chop, back and on from the bite, px, and how far it bows out. */
export const OPENER_BACK = 7;
export const OPENER_ON = 6;
const OPENER_BOW = 1.2;
/** The headsman's line, px back and on from the neck: short on a survivor, clean through on a kill. */
const LINE_NEAR = 8;
const LINE_FAR = 6;
const LINE_NEAR_DEAD = 12;
const LINE_FAR_DEAD = 22;
export const FLASH_RADIUS = 6;
/** A turn round the body at chest height, seen on the level: half as tall as wide. */
const HAND_FLAT = 0.5;
/** The lodged head: its haft out toward the Warrior, px, and the head's half width across it and depth into the body. */
export const HAFT_LONG = 14;
const HEAD_HALF = 4.5;
const HEAD_DEEP = 3;
/** The twist round the head: its radius, px, and how far round it turns, rad. */
export const TWIST_RADIUS = 8;
const TWIST_TURN = 1.5 * Math.PI;
/** The rake's three scores, px apart, and the scuff they end in on the floor, px across. */
const RAKE_APART = 3;
const SCUFF_HALF = 5;
/** The wrench: where the haft bends, of its length, how far back the bent end levers, rad, and how much longer it pulls, px. */
const WRENCH_BEND = 0.55;
const WRENCH_LEVER = 0.5;
const WRENCH_PULL = 5;
/** The laceration's three nicks: px apart along the chop, and long across it. */
const NICK_APART = 4;
const NICK_LONG = 5;

/** The opener's cut: the gash pried apart, both lips lit, three drops thrown on. */
export const OPENER: CutShape = {
  stain: 4.4,
  wound: 2.2,
  lips: [
    { from: 0, off: [-1.9, -1.9], width: 0.7 },
    { from: 1, off: [1.9, 1.9], width: 0.7 },
  ],
  lipAlpha: 0.9,
  drops: 3,
};

/** The chop's shape: the quick chop, the heavy one, the elite hairline, the high pivot, onto the floor, caught on a guard. */
export interface ChopShape {
  readonly quick?: boolean;
  readonly heavy?: boolean;
  readonly elite?: boolean;
  readonly high?: boolean;
  readonly low?: boolean;
  /** Whether it stops halfway, at the guard, when the foe blocked it: Swift Chop. */
  readonly catches?: boolean;
}

/** The chop's line: where it turns round, where it bites, and where it comes from. */
export interface AxeSwing {
  readonly pivot: Point;
  readonly bite: Point;
  /** Where the Warrior stands; beside the foe, on the Warrior's side, when the chop comes in from the side. */
  readonly from: Point;
}

/**
 * The chop onto `hit`, from over the Warrior's shoulder; with the Warrior
 * gone, from the side the foe faces, as board A's swing. Where that would
 * cross the foe's r+8 line, as from due north, it comes in from the side
 * instead, a back-hand cut on the Warrior's side (#5549).
 */
export function axeSwingOf(frame: ImpactFrame, hit: ImpactHit, shape: ChopShape): AxeSwing {
  const from = frame.casterFeet ?? step(hit.at, hit.facing, SWING_REACH);
  const key = [from.x, from.y, hit.at.x, hit.at.y, hit.tall, hit.facing.x, shapeKey(shape)].join();
  const kept = swings.get(key);
  if (kept !== undefined) {
    return kept;
  }
  if (swings.size >= SWINGS_KEPT) {
    swings.clear();
  }
  const swing = swingFrom(from, hit, shape);
  swings.set(key, swing);
  return swing;
}

function swingFrom(from: Point, hit: ImpactHit, shape: ChopShape): AxeSwing {
  const rise = PIVOT_RISE + (shape.high === true ? HIGH_RISE : 0);
  const shoulder = step(chestAt(from, CASTER_TALL), { x: 0, y: -1 }, rise);
  const target =
    shape.low === true ? { x: hit.at.x, y: hit.at.y - LOW_UNDER } : chestAt(hit.at, hit.tall);
  const bite = step(target, along(target, shoulder), ACTOR_RADIUS * 0.4);
  const reach = Math.min(Math.hypot(shoulder.x - bite.x, shoulder.y - bite.y), CHOP_REACH);
  const overhead = { pivot: step(bite, along(bite, shoulder), reach), bite, from };
  if (!crossesLine(overhead, shape, hit)) {
    return overhead;
  }
  const side = Math.sign(from.x - hit.at.x) || Math.sign(hit.facing.x) || -1;
  const flat = side > 0 ? 0 : Math.PI;
  const start = Math.atan2(overhead.pivot.y - bite.y, overhead.pivot.x - bite.x);
  const beside = step(hit.at, { x: side, y: 0 }, Math.hypot(from.x - hit.at.x, from.y - hit.at.y));
  // Toward the horizontal, and on past it as far as a long reach needs.
  const way = Math.sign(Math.sin(flat - start)) || side;
  const turnedBy = (steps: number): AxeSwing => ({
    pivot: onPivot(bite, start + way * steps * SIDE_STEP, reach),
    bite,
    from: beside,
  });
  // Halved down to the least turn that clears the line; `clear` always does, bar the last.
  let crosses = 0;
  let clear = SIDE_STEPS;
  while (clear - crosses > 1) {
    const steps = Math.floor((crosses + clear) / 2);
    if (crossesLine(turnedBy(steps), shape, hit)) {
      crosses = steps;
    } else {
      clear = steps;
    }
  }
  return turnedBy(clear);
}

/** Whether any point of the chop, or of it caught for one that catches, lies over `hit`'s r+8 line within its column. */
function crossesLine(swing: AxeSwing, shape: ChopShape, hit: ImpactHit): boolean {
  const line = hit.at.y - hit.tall - OVER_LINE;
  const over = (point: Point): boolean =>
    point.y < line && Math.abs(point.x - hit.at.x) <= ACTOR_RADIUS + OVER_LINE;
  const arcCrosses = (caught: boolean): boolean => {
    const { outer, inner, beard, hook } = chopArc(swing, shape, caught);
    return (
      outer.some(over) ||
      inner.some(over) ||
      over(beard) ||
      over(hook) ||
      (shape.elite === true && hairline(swing, outer).some(over))
    );
  };
  return arcCrosses(false) || (shape.catches === true && arcCrosses(true));
}

/** The elite's gold hairline, just in from the chop's edge. */
function hairline(swing: AxeSwing, outer: readonly Point[]): Point[] {
  return outer.slice(1, CHOP_POINTS).map((p) => step(p, along(swing.pivot, p), -HAIR_IN));
}

/** Which way the chop comes down: -1 swinging right of the pivot, 1 left, so it always comes over the top. */
export function overhand(swing: AxeSwing): number {
  return swing.bite.x >= swing.pivot.x ? -1 : 1;
}

function onPivot(pivot: Point, angle: number, radius: number): Point {
  return { x: pivot.x + Math.cos(angle) * radius, y: pivot.y + Math.sin(angle) * radius };
}

/** How far the chop opens back from its aim to its heel, rad. */
export function openOf(shape: ChopShape): number {
  return (shape.quick === true ? QUICK_OPEN : CHOP_OPEN) + (shape.high === true ? HIGH_OPEN : 0);
}

/**
 * A chop opened across several bodies (#5539), Triple Chop's fan: how much
 * further it turns past the heel and past the tip, rad, and its outer edge's
 * radius round the pivot, px.
 */
export interface ChopFan {
  readonly heel: number;
  readonly tip: number;
  readonly reach: number;
}

/** The chop's arc, its outer and inner sides from heel to tip, and its beard and hook; opened by `fan` when given. */
export function chopArc(
  swing: AxeSwing,
  shape: ChopShape,
  caught: boolean,
  fan?: ChopFan,
): { outer: Point[]; inner: Point[]; beard: Point; hook: Point } {
  const sign = overhand(swing);
  const way = along(swing.pivot, swing.bite);
  const aim = Math.atan2(way.y, way.x);
  const outerR =
    fan?.reach ??
    Math.hypot(swing.bite.x - swing.pivot.x, swing.bite.y - swing.pivot.y) + CHOP_PAST;
  const innerR = outerR * CHOP_INNER;
  const open = openOf(shape);
  const heel = aim + sign * (open + (fan?.heel ?? 0));
  const past = caught ? TIP_PAST * CAUGHT_STOP - (1 - CAUGHT_STOP) * CAUGHT_SHORT : TIP_PAST;
  const tip = aim - sign * (past + (fan?.tip ?? 0));
  const outer: Point[] = [];
  const inner: Point[] = [];
  for (let index = 0; index <= CHOP_POINTS; index += 1) {
    const k = index / CHOP_POINTS;
    const angle = heel + (tip - heel) * k;
    outer.push(onPivot(swing.pivot, angle, outerR));
    inner.push(onPivot(swing.pivot, angle, innerR + (outerR - innerR) * 0.55 * k));
  }
  const end = outer[CHOP_POINTS] ?? swing.bite;
  const beard = step(end, along(end, swing.pivot), BEARD);
  const hook = step(beard, turn(along(swing.pivot, end), (sign * Math.PI) / 2), HOOK);
  return { outer, inner, beard, hook };
}

/** The chop: a short steep fan round the pivot, coming down onto the foe and ending in it on the beard; opened by `fan` when given. */
export function paintChop(
  painter: SignaturePainter,
  swing: AxeSwing,
  shape: ChopShape,
  caught: boolean,
  alpha: number,
  fan?: ChopFan,
): void {
  const { outer, inner, beard, hook } = chopArc(swing, shape, caught, fan);
  const face = [...inner, ...outer.slice().reverse()];
  painter.fillStyle(STEEL, 0.26 * alpha);
  painter.fillPoints(face, true);
  painter.lineStyle(0.8, IRON, 0.7 * alpha);
  painter.strokePoints(face, true);
  const w = shape.heavy === true ? HEAVY_WIDTH : shape.quick === true ? QUICK_WIDTH : 1;
  const blade = [...outer, beard, hook];
  stroke(painter, blade, 5 * w, IRON, 0.95 * alpha);
  stroke(painter, blade, 3.2 * w, STEEL, alpha);
  stroke(painter, outer.slice(2), 1.3 * w, STEEL_EDGE, alpha);
  if (shape.elite === true) {
    stroke(painter, hairline(swing, outer), 0.8, ELITE_GOLD, alpha);
  }
}

/** The wedge: the axe's bite, iron-dark, driven into the near rim along the chop and left there, lit on its upper face; `k` sizes it. */
export function paintWedge(
  painter: SignaturePainter,
  swing: AxeSwing,
  k: number,
  alpha: number,
): void {
  const way = along(swing.pivot, swing.bite);
  const side = turn(way, Math.PI / 2);
  const point = step(swing.bite, way, 3 * k);
  const back = step(swing.bite, way, -4 * k);
  const a = step(back, side, 3 * k);
  const b = step(back, side, -3 * k);
  painter.fillStyle(IRON_DARK, alpha);
  painter.fillPoints([a, point, b], true);
  painter.lineStyle(k, IRON, alpha);
  painter.strokePoints([a, point, b], true);
  stroke(painter, [a.y < b.y ? a : b, point], 1.1 * k, STEEL_EDGE, alpha);
}

/** The opener's strength at `age`: whole for its hold, then gone over its fade; whole under reduced motion. */
export function openerAlpha(age: number, reducedMotion: boolean): number {
  return reducedMotion ? 1 : 1 - clamp01((age - OPENER_HOLD) / OPENER_FADE);
}

/** A payoff drawn over the chop, on one struck hit, in its own place. */
export type AxePayoff = (
  painter: SignaturePainter,
  frame: ImpactFrame,
  hit: ImpactHit,
  swing: AxeSwing,
) => void;

/** A mark of the whole strike, drawn once over its chops: the threads, the drain. */
export type AxeMark = (painter: SignaturePainter, frame: ImpactFrame) => void;

/**
 * The opener's cut at `bite` along the blow's `way`: `OPENER_BACK` back and
 * `OPENER_ON` on, bowed out to the side, lips lit and pried apart, drops
 * thrown on. D's on the chop, and Gash's on the slash (#5589).
 */
export function paintOpener(
  painter: SignaturePainter,
  bite: Point,
  way: Point,
  alpha: number,
): void {
  const side = turn(way, Math.PI / 2);
  const top = step(bite, way, -OPENER_BACK);
  const bottom = step(bite, way, OPENER_ON);
  const mid = step(lerpPoint(top, bottom, 0.5), side, OPENER_BOW);
  paintCut(painter, [top, mid, bottom], side, way, OPENER, alpha);
}

/** The opener: a long cut on the near rim along the chop, lips lit and pried apart, drops thrown on, when it opened a Deep Wound. */
export const opener: AxePayoff = (painter, frame, hit, swing) => {
  const alpha = openerAlpha(frame.age, frame.reducedMotion);
  if (!hit.applied.includes("deep-wound") || alpha <= 0) {
    return;
  }
  paintOpener(painter, swing.bite, along(swing.pivot, swing.bite), alpha);
};

/** The headsman's line: a level lit cut across the neck under a pale flash, clean through on a kill. */
export const headsman: AxePayoff = (painter, frame, hit, swing) => {
  const alpha = blowAlpha(frame.age, frame.reducedMotion);
  if (alpha <= 0) {
    return;
  }
  const neck = lerpPoint(chestAt(hit.at, hit.tall), headAt(hit.at, hit.tall), 0.55);
  const across = along(swing.from, hit.at);
  const level = { x: across.x, y: across.y * HAND_FLAT };
  const near = step(neck, level, -(hit.dead ? LINE_NEAR_DEAD : LINE_NEAR));
  const far = step(neck, level, hit.dead ? LINE_FAR_DEAD : LINE_FAR);
  stroke(painter, [near, far], 3.6, IRON, alpha);
  stroke(painter, [near, far], 1.6, STEEL_EDGE, alpha);
  stroke(painter, [near, far], 0.6, ELITE_GOLD, 0.9 * alpha);
  star(painter, near, FLASH_RADIUS, CRIT_FLASH, 0.95 * alpha, 6);
};

/** The threads: from the foe the kill struck to each foe it weakened, a dull notch at its weapon hand. */
export const threads: AxeMark = (painter, frame) => {
  const alpha = blowAlpha(frame.age, frame.reducedMotion);
  const dead = frame.hits.find((hit) => hit.targeted && hit.dead);
  if (dead === undefined || alpha <= 0) {
    return;
  }
  const from = chestAt(dead.at, dead.tall);
  for (const hit of frame.hits) {
    if (hit === dead || !hit.applied.includes("weakness")) {
      continue;
    }
    const hand = foeHand(chestAt(hit.at, hit.tall), from);
    const start = step(from, along(from, hand), ACTOR_RADIUS);
    const way = along(start, hand);
    const side = turn(way, Math.PI / 2);
    stroke(painter, [start, hand], 1.4, IRON, 0.75 * alpha);
    stroke(
      painter,
      [step(hand, side, -2.5), step(hand, way, 2), step(hand, side, 2.5)],
      1.8,
      IRON,
      alpha,
    );
    painter.fillStyle(DULL, alpha);
    painter.fillCircle(hand.x, hand.y, 1.6);
  }
};

/** The drain: three dim-blue motes falling off the Warrior's hand, when the strike took its Energy. */
export const drain: AxeMark = (painter, frame) => {
  const alpha = blowAlpha(frame.age, frame.reducedMotion);
  const hand = frame.caster;
  if (!frame.casterLost || hand === undefined || alpha <= 0) {
    return;
  }
  for (let index = 0; index < 3; index += 1) {
    painter.fillStyle(DRAIN, (0.95 - index * 0.2) * alpha);
    painter.fillCircle(hand.x + (index - 1) * 2, hand.y + 4 + index * 5, 1.8 - index * 0.35);
  }
  star(painter, hand, 3.2, ENERGY, 0.6 * alpha);
};

/** The lodged head's line: the stain it sinks into at the chest, and the way out toward the Warrior. */
export interface Lodged {
  readonly chest: Point;
  readonly out: Point;
}

/** Where the head lodges in `hit`: at the renderer's Deep Wound stain, the haft out toward the Warrior, seen on the level. */
export function lodgedOf(hit: ImpactHit, swing: AxeSwing): Lodged {
  const chest = chestAt(hit.at, hit.tall);
  const way = along(chest, chestAt(swing.from, CASTER_TALL));
  return { chest, out: along({ x: 0, y: 0 }, { x: way.x, y: way.y * HAND_FLAT }) };
}

/** The axe head sunk into the stain, iron-outlined, its haft out to `end`. */
function paintLodged(painter: SignaturePainter, lodged: Lodged, end: Point, alpha: number): void {
  const { chest, out } = lodged;
  const side = turn(out, Math.PI / 2);
  const deep = step(chest, out, -HEAD_DEEP);
  const head = [
    step(chest, side, HEAD_HALF * 0.6),
    step(deep, side, HEAD_HALF),
    step(deep, side, -HEAD_HALF),
    step(chest, side, -HEAD_HALF * 0.6),
  ];
  painter.fillStyle(STEEL, alpha);
  painter.fillPoints(head, true);
  painter.lineStyle(1, IRON, alpha);
  painter.strokePoints(head, true);
  stroke(painter, [chest, end], 3.2, IRON, alpha);
  stroke(painter, [chest, end], 2, HAFT, alpha);
}

/** A cash-in: the lodged head, and over it the tell that names the payoff, when the hit carries the payoff's field. */
function cashIn(
  paid: (hit: ImpactHit) => boolean,
  tell: (painter: SignaturePainter, lodged: Lodged, hit: ImpactHit, alpha: number) => void,
  haft: (lodged: Lodged) => Point[] = (lodged) => [
    lodged.chest,
    step(lodged.chest, lodged.out, HAFT_LONG),
  ],
): AxePayoff {
  return (painter, frame, hit, swing) => {
    const alpha = blowAlpha(frame.age, frame.reducedMotion);
    if (!paid(hit) || alpha <= 0) {
      return;
    }
    const lodged = lodgedOf(hit, swing);
    const line = haft(lodged);
    for (let index = 1; index < line.length; index += 1) {
      const from = line[index - 1] ?? lodged.chest;
      const to = line[index] ?? from;
      if (index === 1) {
        paintLodged(painter, lodged, to, alpha);
      } else {
        stroke(painter, [from, to], 3.2, IRON, alpha);
        stroke(painter, [from, to], 2, HAFT, alpha);
      }
    }
    tell(painter, lodged, hit, alpha);
  };
}

/** The twist: a three-quarter steel turn round the head, ending in a lit arrowhead, when it weakened. Goes round. */
export const twist: AxePayoff = cashIn(
  (hit) => hit.applied.includes("weakness"),
  (painter, { chest, out }, _hit, alpha) => {
    const start = Math.atan2(out.y, out.x) + 0.4;
    const turnRound: Point[] = [];
    for (let index = 0; index <= 12; index += 1) {
      const angle = start + (TWIST_TURN * index) / 12;
      turnRound.push({
        x: chest.x + Math.cos(angle) * TWIST_RADIUS,
        y: chest.y + Math.sin(angle) * TWIST_RADIUS * 0.7,
      });
    }
    stroke(painter, turnRound, 2.4, IRON, alpha);
    stroke(painter, turnRound, 1.2, STEEL_EDGE, alpha);
    const tip = turnRound[12] ?? chest;
    const way = along(turnRound[11] ?? chest, tip);
    const side = turn(way, Math.PI / 2);
    const point = step(tip, way, 3.2);
    const a = step(tip, side, 2.4);
    const b = step(tip, side, -2.4);
    painter.fillStyle(STEEL_EDGE, alpha);
    painter.fillTriangle(a.x, a.y, point.x, point.y, b.x, b.y);
    painter.lineStyle(0.8, IRON, alpha);
    painter.strokePoints([a, point, b], true);
  },
);

/** The rake: three scores dragged from the stain down the body to a scuff on the floor, when it crippled. Goes down. */
export const rake: AxePayoff = cashIn(
  (hit) => hit.applied.includes("crippled"),
  (painter, { chest }, hit, alpha) => {
    for (const across of [-1, 0, 1]) {
      const top = { x: chest.x + across * RAKE_APART, y: chest.y + HEAD_DEEP };
      const bottom = { x: hit.at.x + across * RAKE_APART * 1.4, y: hit.at.y - 1 };
      stroke(painter, [top, bottom], 1.6, IRON, alpha);
      stroke(painter, [top, bottom], 0.7, STEEL_EDGE, alpha);
    }
    const scuff = [-1, -0.5, 0, 0.5, 1].map((k, index) => ({
      x: hit.at.x + k * SCUFF_HALF,
      y: hit.at.y + (index % 2 === 0 ? 0.8 : -0.4),
    }));
    stroke(painter, scuff, 1.4, DULL, 0.9 * alpha);
  },
);

/** The wrenched haft: bent at its middle, the far end levered back toward the Warrior and pulled long. */
function wrenched({ chest, out }: Lodged): Point[] {
  const bend = step(chest, out, HAFT_LONG * WRENCH_BEND);
  const lever = { x: out.x, y: out.y + WRENCH_LEVER };
  const back = along({ x: 0, y: 0 }, lever);
  return [chest, bend, step(bend, back, HAFT_LONG * (1 - WRENCH_BEND) + WRENCH_PULL)];
}

/** The wrench: the haft levered back, two jolt ticks at the bend, a spark at the foe's hand, when it interrupted. Goes back. */
export const wrench: AxePayoff = cashIn(
  (hit) => hit.interrupted,
  (painter, lodged, hit, alpha) => {
    const [, bend = lodged.chest] = wrenched(lodged);
    const side = turn(lodged.out, Math.PI / 2);
    for (const k of [-1, 1]) {
      const at = step(bend, lodged.out, k * 2);
      stroke(painter, [step(at, side, -3), step(at, side, 3)], 1.2, STEEL_EDGE, alpha);
    }
    const toward = step(lodged.chest, lodged.out, HAFT_LONG);
    paintSpark(painter, foeHand(chestAt(hit.at, hit.tall), toward), 5, alpha);
  },
  wrenched,
);

/** The laceration: three short nicks across the low chop's line on the fallen body, when it bled. */
export const laceration: AxePayoff = (painter, frame, hit, swing) => {
  const alpha = blowAlpha(frame.age, frame.reducedMotion);
  if (!hit.applied.includes("bleeding") || alpha <= 0) {
    return;
  }
  const way = along(swing.pivot, swing.bite);
  const side = turn(way, Math.PI / 2 + 0.35);
  for (const k of [-1, 0, 1]) {
    const at = step(swing.bite, way, k * NICK_APART - 2);
    const half = (NICK_LONG / 2) * (k === 0 ? 1 : 0.8);
    stroke(painter, [step(at, side, -half), step(at, side, half)], 1.5, NICK, alpha);
  }
};

/** A chop's own shape: the arc, the wedge's size, the stamp's weight, and a kill's stamp. */
export interface Axe {
  readonly chop: ChopShape;
  readonly wedge: number;
  /** The stamp's weight; 0 for none. */
  readonly stamp: number;
  /** The stamp on a foe the chop killed: Decapitate's full ring. */
  readonly kill?: number;
  /** The chop on a lying foe it bled: Lacerating Chop's, low over the body. */
  readonly bled?: Axe;
}

/** The chop `axe` lands on `hit`: its `bled` one when the hit bled. */
function axeOn(axe: Axe, hit: ImpactHit): Axe {
  return axe.bled !== undefined && hit.applied.includes("bleeding") ? axe.bled : axe;
}

/** The hits a chop lands on: those it struck. A blocked Swift Chop's onBlocked damage makes one. */
export function struck(frame: ImpactFrame): ImpactHit[] {
  return frame.hits.filter((hit) => hit.damage > 0);
}

/** A chop's whole impact: the stamp, the chop, the wedge, then its payoffs and marks over them. */
function axeImpact(axe: Axe, payoffs: readonly AxePayoff[], after: readonly AxeMark[]): ImpactArt {
  return {
    life: () => STAMP_SECONDS,
    paintGround(painter, frame) {
      const alpha = floorAlpha(frame.age, STAMP_SECONDS, frame.reducedMotion);
      if (alpha <= 0) {
        return;
      }
      for (const hit of struck(frame)) {
        const on = axeOn(axe, hit);
        const k = hit.dead && on.kill !== undefined ? on.kill : on.stamp;
        if (k > 0) {
          paintStamp(painter, hit.at, axeSwingOf(frame, hit, on.chop).from, k, alpha);
        }
      }
    },
    paintAir(painter, frame) {
      const alpha = blowAlpha(frame.age, frame.reducedMotion);
      for (const hit of struck(frame)) {
        const on = axeOn(axe, hit);
        const swing = axeSwingOf(frame, hit, on.chop);
        const caught = on.chop.catches === true && hit.blocked;
        if (alpha > 0) {
          paintChop(painter, swing, on.chop, caught, alpha);
          if (!caught) {
            paintWedge(painter, swing, on.wedge, alpha);
          }
        }
        for (const payoff of payoffs) {
          payoff(painter, frame, hit, swing);
        }
      }
      for (const mark of after) {
        mark(painter, frame);
      }
    },
    bounds: strikeBounds,
    casterBounds: handBounds,
    hitBounds: (at) => strikeBounds(at.x, at.y),
  };
}

/** A chop's signature: its impact, held to the over-body cap. */
export function axeSignature(
  axe: Axe,
  payoffs: readonly AxePayoff[] = [],
  after: readonly AxeMark[] = [],
): SkillSignature {
  return capped({ impact: axeImpact(axe, payoffs, after) });
}

// --- Board D, the openers and the heavy chops ------------------------------------------

/** The baseline heavy chop: no rider. */
export const EXECUTIONERS_STRIKE = axeSignature({
  chop: { heavy: true },
  wedge: 1.2,
  stamp: HEAVY,
});

/** The heavy elite chop, and the opener. */
export const EVISCERATE = axeSignature(
  { chop: { heavy: true, elite: true }, wedge: 1.2, stamp: HEAVY },
  [opener],
);

/** The chop at 1, and the opener. */
export const DISMEMBER = axeSignature({ chop: {}, wedge: 1, stamp: 1 }, [opener]);

/** The quick chop; blocked, caught halfway on the guard, and the opener its onBlocked sends. */
export const SWIFT_CHOP = axeSignature(
  { chop: { quick: true, catches: true }, wedge: 0.9, stamp: 0.8 },
  [opener],
);

/** The execution: the high heavy elite chop, the opener, the headsman's line; a kill's full ring and threads; the drain. */
export const DECAPITATE = axeSignature(
  { chop: { high: true, heavy: true, elite: true }, wedge: 1.3, stamp: HEAVY, kill: 2 },
  [opener, headsman],
  [threads, drain],
);

// --- Board D, the cash-ins and the chop on the fallen ----------------------------------

/** The chop at 1; with Weakness applied, the lodged head and the twist. */
export const AXE_TWIST = axeSignature({ chop: {}, wedge: 1, stamp: 1 }, [twist]);

/** The chop at 1; with Crippled applied, the lodged head and the rake. */
export const AXE_RAKE = axeSignature({ chop: {}, wedge: 1, stamp: 1 }, [rake]);

/** The chop at 1; with the interrupt, the lodged head and the wrench. */
export const AGONIZING_CHOP = axeSignature({ chop: {}, wedge: 1, stamp: 1 }, [wrench]);

/** The chop at chest height; with Bleeding applied, the low chop, the low wedge, the laceration and no stamp. */
export const LACERATING_CHOP = axeSignature(
  { chop: {}, wedge: 1, stamp: 1, bled: { chop: { low: true }, wedge: 1, stamp: 0 } },
  [laceration],
);

export const STEEL_AXE_SIGNATURES: SignatureTable = {
  // Axe Mastery: the openers and the heavy chops (#5524).
  "warrior.executioners-strike": EXECUTIONERS_STRIKE,
  "warrior.eviscerate": EVISCERATE,
  "warrior.dismember": DISMEMBER,
  "warrior.swift-chop": SWIFT_CHOP,
  "warrior.decapitate": DECAPITATE,
  // Axe Mastery: the cash-ins and the chop on the fallen (#5525).
  "warrior.axe-twist": AXE_TWIST,
  "warrior.axe-rake": AXE_RAKE,
  "warrior.agonizing-chop": AGONIZING_CHOP,
  "warrior.lacerating-chop": LACERATING_CHOP,
};
