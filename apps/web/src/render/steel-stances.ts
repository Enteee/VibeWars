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
 * - **The teeth** (#5490) are the swing: three teeth off the band's front,
 *   0.3 rad off `facing` away from the charge, each stance its own tooth.
 * - **The plate** is the guard: four iron plates on the band's diagonals.
 * - **The nicks**: two dark red cuts across the band at the flanks.
 * - **The drag**: three iron links trailing on the floor off the band's back.
 * - **The bead**: a blue diamond in a steel collar on the charge's side.
 * - **The elite's hairline**: board A's gold line along the elite's marks.
 *
 * The Dervish's stances (#6037, `holy-pious.ts`) are the stride and the
 * teeth again: their lit side in her own colour, and Pious Fury's teeth two.
 *
 * Taken, one pale ring leaves the band. Run out, replaced or stripped, the
 * marks fade; spent by a use (`spentBy`) or a swing (`endedBySwing`), they
 * are thrown forward along `facing` off a six-point spark at the band's
 * front. No amount drives a look.
 */

import { ACTOR_RADIUS } from "./arena-snapshot.js";
import { STANCE_BAND_OFFSET } from "./body-rings.js";
import { capped } from "./signature-kit.js";
import type {
  OnBodyArt,
  OnBodyEnd,
  OnBodyFrame,
  Point,
  SignaturePainter,
  SignatureTable,
} from "./skill-signatures.js";
import { STACK_HEIGHT } from "./sprite-stack.js";
import { RIDER_FALL, RIDER_PARRY, TRIGGER_GLINT } from "./steel-blows.js";
import {
  type BarBody,
  ELITE_GOLD,
  ENERGY,
  IRON,
  IRON_DARK,
  overBand,
  paintSpark,
  RIM,
  SPARK,
  star,
  step,
  STEEL,
  STEEL_EDGE,
  stroke,
  turn,
  WOUND,
} from "./steel-vocab.js";

/** The band's outer edge past the body's, u: its stroke spans r+0.5..r+2. */
export const OUT = STANCE_BAND_OFFSET + 0.75;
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
/** The drag's reach on the move, u: on the floor, the bars paint over it. */
export const DRAG_REACH = 13;
/** The teeth: round from `facing` away from the charge, rad; apart; their base past the body's edge, u. */
export const TEETH_TURN = -0.3;
const TEETH_APART = 0.45;
const TOOTH_BASE = 0.6;
/** The plates: their half-span round the band, rad; inner and outer edges past the body's, u. */
const PLATE_SPAN = 0.42;
const PLATE_IN = -0.2;
const PLATE_OUT = OUT + 1.8;
/** The nicks: off `facing` to either flank, rad; inner and outer ends past the body's edge, u. */
const NICK_TURN = Math.PI / 2 + 0.15;
const NICK_IN = -0.4;
const NICK_OUT = OUT + 1.6;
/** The drag: its first link off the band, then apart, moving and standing, u. */
const DRAG_FIRST = 1.6;
const DRAG_GAP = 3.4;
const DRAG_GAP_STANDING = 2.2;
/** The bead: round from `facing` on the charge's side, rad; past the body's edge, u; its radius. */
const BEAD_TURN = 1.05;
const BEAD_OUT = STANCE_BAND_OFFSET + 0.6;
const BEAD_RADIUS = 3.2;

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

/**
 * A stance's own tooth: a steel point lit on its leading edge (`tooth`), a
 * hooked claw with a spark at its tip (`claw`), an iron-dark point rimmed
 * steel (`heavy`), a square hammer head (`block`), a stub (`short`).
 */
export type Tooth = "tooth" | "claw" | "heavy" | "block" | "short";

/** A tooth's length past its base, u, and its half-width at the base, rad. */
const TOOTH_SHAPE: Readonly<Record<Tooth, { readonly long: number; readonly half: number }>> = {
  tooth: { long: 6, half: 0.12 },
  claw: { long: 6, half: 0.12 },
  heavy: { long: 6, half: 0.18 },
  block: { long: 4.6, half: 0.13 },
  short: { long: 3.4, half: 0.12 },
};
/** The claw's hook at its tip, rad. */
const CLAW_HOOK = 0.16;

/** How many teeth a stance has: three round `TEETH_TURN`, or two at half a step to either side of it. */
export type TeethCount = 2 | 3;
/** Where each tooth of a count sits, in `TEETH_APART` steps off the middle. */
const TEETH_STEPS: Readonly<Record<TeethCount, readonly number[]>> = {
  2: [-0.5, 0.5],
  3: [-1, 0, 1],
};

/** A stance's marks in the band, and whether it is elite (the gold hairline along them). */
export interface SteelStance {
  /** The colour of the stride's and the teeth's lit side; `STEEL_EDGE` unless set. */
  readonly edge?: number;
  /** How many teeth it has; three unless set. */
  readonly count?: TeethCount;
  readonly stride?: true;
  readonly charge?: ChargeShape;
  readonly teeth?: Tooth;
  readonly nicks?: true;
  readonly drag?: true;
  readonly plate?: true;
  readonly bead?: true;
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
/** How far each try moves a mark round the band toward the bottom, rad. */
const SLIDE_STEP = Math.PI / 16;
/** How much each try shortens the teeth, u, down to the band's outer edge. */
const TOOTH_SHORTEN = 0.5;
/** Kept clear round a tip: K's 1.6 u tick (#5616), and the claw's spark. */
const TIP_CLEAR = 0.8;
const CLAW_CLEAR = 1.3;

/**
 * A body standing at melee range, rims touching, as end beats and flares
 * keep clear of it: no frame names a neighbour, so one is assumed in each of
 * the eight directions, standing at a figure's height.
 */
const NEIGHBOUR_TALL = STACK_HEIGHT * ACTOR_RADIUS;
export const EIGHT: readonly Point[] = Array.from({ length: 8 }, (_, index) =>
  turn({ x: 1, y: 0 }, (index * Math.PI) / 4),
);

/** The body itself and a standing neighbour at melee range in each of the eight directions. */
export function meleeBodies(frame: OnBodyFrame): BarBody[] {
  return [
    { at: frame.at, tall: frame.tall },
    ...EIGHT.map((way) => ({ at: step(frame.at, way, 2 * frame.radius), tall: NEIGHBOUR_TALL })),
  ];
}

/**
 * The ways round the band from `from` to straight down, `SLIDE_STEP` apart,
 * `from` first: the way round that first moves a mark down the screen,
 * clockwise from straight up.
 */
export function towardBottom(from: Point): Point[] {
  const angle = Math.atan2(from.y, from.x);
  const way = Math.sign(Math.cos(angle)) || 1;
  const down = Math.abs(Math.atan2(Math.sin(Math.PI / 2 - angle), Math.cos(Math.PI / 2 - angle)));
  const ways: Point[] = [];
  for (let index = 0; index * SLIDE_STEP <= down + 1e-9; index += 1) {
    ways.push(turn(from, way * index * SLIDE_STEP));
  }
  return ways;
}

/**
 * `way` turned to the nearest of the fixed ways `SLIDE_STEP` apart round the
 * band: a worn mark's place depends only on that way, so it holds still
 * while the body turns within one step and never pulses (#5714).
 */
export function snapped(way: Point): Point {
  const index = Math.round(Math.atan2(way.y, way.x) / SLIDE_STEP);
  return { x: Math.cos(index * SLIDE_STEP), y: Math.sin(index * SLIDE_STEP) };
}

/** How many places each store keeps before it starts again. */
const PLACES_KEPT = 512;

/**
 * `place()` for `key` on `frame` with feet `at`, worked out once into
 * `store`: the bodies it keeps clear of move only with the bearer, so the
 * same snapped way, radius, height and feet offset give the same place.
 */
export function kept<T>(
  store: Map<string, { readonly place: T }>,
  frame: OnBodyFrame,
  at: Point,
  key: string,
  place: () => T,
): T {
  const full = [key, frame.radius, frame.tall, at.x - frame.at.x, at.y - frame.at.y].join(" ");
  const known = store.get(full);
  if (known !== undefined) {
    return known.place;
  }
  const worked = { place: place() };
  if (store.size >= PLACES_KEPT) {
    store.clear();
  }
  store.set(full, worked);
  return worked.place;
}

/** Whether no point of `points` lies over a line of `bodies`. */
export function clearOf(points: readonly Point[], bodies: readonly BarBody[]): boolean {
  return points.every((p) => bodies.every((body) => !overBand(p, body)));
}

/** The box round `tip`, `reach` each way: what a mark drawn at the tip covers. */
export function around(tip: Point, reach: number): Point[] {
  return [-1, 1].flatMap((sx) =>
    [-1, 1].map((sy) => ({ x: tip.x + sx * reach, y: tip.y + sy * reach })),
  );
}

/**
 * The spend's spark (#5704): at the band's front along `facing` where its
 * box at full size stays under the body's own bar line and every melee
 * neighbour's; else stepped round the band toward the bottom until it does.
 * `undefined` when no place clears.
 */
export function sparkPlace(frame: OnBodyFrame): Point | undefined {
  const bodies = meleeBodies(frame);
  for (const way of towardBottom(frame.facing)) {
    const at = step(frame.at, way, frame.radius + SPARK_OUT);
    // The box's top corners: a box narrower than a column meets its band only through them.
    const top = [-1, 1].map((side) => ({ x: at.x + side * SPARK_RADIUS, y: at.y - SPARK_RADIUS }));
    if (clearOf(top, bodies)) {
      return at;
    }
  }
  return undefined;
}

/** One spur of the stride: its tip, its two arms and its inner notch. */
interface Spur {
  readonly tip: Point;
  readonly left: Point;
  readonly inner: Point;
  readonly right: Point;
}

/**
 * The stride's spurs round feet `at`, nearest first: on the band at `back`,
 * each further one `SPUR_GAP` further out, pointing along `way`, two when
 * moving, or standing one folded spur.
 */
function spursAt(frame: OnBodyFrame, at: Point, { way, back }: StridePlace): Spur[] {
  const shape = frame.moving === undefined ? SPUR_FOLDED : SPUR;
  const count = frame.moving === undefined ? 1 : 2;
  const side = turn(way, Math.PI / 2);
  return Array.from({ length: count }, (_, index) => {
    const seat = step(at, back, frame.radius + SPUR_BACK + index * SPUR_GAP);
    const heel = step(seat, way, -shape.tail);
    return {
      tip: step(seat, way, shape.tip),
      left: step(heel, side, shape.arm),
      inner: step(seat, way, -shape.tail * 0.35),
      right: step(heel, side, -shape.arm),
    };
  });
}

/** Where the stride sits: the `way` its spurs point, snapped, and where round the band they sit. */
export interface StridePlace {
  readonly way: Point;
  readonly back: Point;
}

const stridePlaces = new Map<string, { readonly place: StridePlace | undefined }>();

/**
 * Where round the band the stride sits (#5714): behind `moving`, or
 * `facing` standing, snapped, where every spur and the tick on the first
 * stay under the body's own line and every melee neighbour's; else slid
 * round the band toward the bottom until they do. `undefined` when no place
 * clears.
 */
export function stridePlace(frame: OnBodyFrame, at: Point): StridePlace | undefined {
  const way = snapped(frame.moving ?? frame.facing);
  const key = `${String(frame.moving !== undefined)} ${String(way.x)} ${String(way.y)}`;
  return kept(stridePlaces, frame, at, key, () => {
    const bodies = meleeBodies(frame);
    const back = towardBottom({ x: -way.x, y: -way.y }).find((back) => {
      const spurs = spursAt(frame, at, { way, back });
      const points = spurs.flatMap((spur) => [spur.tip, spur.left, spur.inner, spur.right]);
      const first = spurs[0];
      return first !== undefined && clearOf([...points, ...around(first.tip, TIP_CLEAR)], bodies);
    });
    return back === undefined ? undefined : { way, back };
  });
}

/** Where the teeth sit: the `facing` they are laid off, and their length past the base, u. */
export interface TeethPlace {
  readonly facing: Point;
  readonly long: number;
}

/** The corners of the teeth of `tooth` round feet `at` laid off `place`, and the box round each tip. */
function teethPoints(
  frame: OnBodyFrame,
  at: Point,
  tooth: Tooth,
  place: TeethPlace,
  count: TeethCount,
): Point[] {
  const { half } = TOOTH_SHAPE[tooth];
  const base = frame.radius + TOOTH_BASE;
  const tip = base + place.long;
  return TEETH_STEPS[count].flatMap((index) => {
    const out = (off: number, far: number) =>
      step(at, turn(place.facing, TEETH_TURN + index * TEETH_APART + off), far);
    const head = tooth === "block" ? [out(-half * 1.25, tip), out(half * 1.25, tip)] : [];
    return [
      out(-half, base),
      out(half, base),
      ...head,
      ...around(out(0, tip), TIP_CLEAR),
      ...(tooth === "claw" ? around(out(CLAW_HOOK, tip), CLAW_CLEAR) : []),
    ];
  });
}

const teethPlaces = new Map<string, { readonly place: TeethPlace | undefined }>();

/**
 * Where the teeth of `tooth` sit round feet `at` (#5714): off `facing`,
 * snapped, at full length where they and the ticks on their tips stay under
 * the body's own line and every melee neighbour's; else shortened toward the
 * band, down to its outer edge; else slid round the band toward the bottom,
 * the longest that clears at the first place any does. `undefined` when none.
 * Each place round the band has its one length, so a turning body's teeth
 * shorten or stop, never shrink and spring back.
 */
export function teethPlace(
  frame: OnBodyFrame,
  at: Point,
  tooth: Tooth,
  count: TeethCount = 3,
): TeethPlace | undefined {
  const facing = snapped(frame.facing);
  const key = `${tooth} ${String(count)} ${String(facing.x)} ${String(facing.y)}`;
  return kept(teethPlaces, frame, at, key, () => {
    const bodies = meleeBodies(frame);
    const full = TOOTH_SHAPE[tooth].long;
    const shortest = OUT - TOOTH_BASE;
    const lengths: number[] = [];
    for (let long = full; long > shortest; long -= TOOTH_SHORTEN) {
      lengths.push(long);
    }
    lengths.push(shortest);
    for (const centre of towardBottom(turn(facing, TEETH_TURN))) {
      const laid = turn(centre, -TEETH_TURN);
      const clears = (long: number) =>
        clearOf(teethPoints(frame, at, tooth, { facing: laid, long }, count), bodies);
      // The shortest first: where even it crosses, no length here clears.
      if (!clears(shortest)) {
        continue;
      }
      const long = lengths.find(clears);
      if (long !== undefined) {
        return { facing: laid, long };
      }
    }
    return undefined;
  });
}

/** The stride: two spurs on the band's back along `moving`, or one folded behind `facing` standing, lit in `edge`. */
export function paintStride(
  painter: SignaturePainter,
  frame: OnBodyFrame,
  at: Point,
  elite: boolean,
  alpha: number,
  edge = STEEL_EDGE,
): void {
  const place = stridePlace(frame, at);
  if (place === undefined) {
    return;
  }
  const spurs = spursAt(frame, at, place);
  // The far spur first, so the near one lies over it.
  for (let index = spurs.length - 1; index >= 0; index -= 1) {
    const placed = spurs[index];
    if (placed === undefined) {
      continue;
    }
    const { tip, left, inner, right } = placed;
    const k = index === 0 ? 1 : 0.8;
    const spur = [tip, left, inner, right];
    painter.fillStyle(STEEL, k * alpha);
    painter.fillPoints(spur, true);
    painter.lineStyle(SPUR_OUTLINE, IRON, alpha);
    painter.strokePoints(spur, true);
    stroke(painter, [left, tip, right], SPUR_EDGE, edge, (index === 0 ? 1 : 0.7) * alpha);
    if (elite && index === 0) {
      stroke(painter, [left, tip, right], ELITE_WIDTH, ELITE_GOLD, alpha);
    }
  }
}

/** The stride's first spur's tip round feet `at`, as placed: where board K's drill lights it (#5616). */
export function strideTip(frame: OnBodyFrame, at: Point): Point[] {
  const place = stridePlace(frame, at);
  const first = place === undefined ? undefined : spursAt(frame, at, place)[0];
  return first === undefined ? [] : [first.tip];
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

/** A way round the band: `angle` rad off the right. */
function round(angle: number): Point {
  return { x: Math.cos(angle), y: Math.sin(angle) };
}

/** An iron-outlined plate of `fill`: every stance mark's skin. */
function plateOf(
  painter: SignaturePainter,
  points: readonly Point[],
  fill: number,
  alpha: number,
): void {
  painter.fillStyle(fill, alpha);
  painter.fillPoints(points, true);
  painter.lineStyle(SPUR_OUTLINE, IRON, alpha);
  painter.strokePoints(points, true);
}

/** The teeth: `count` of `tooth` off the band's front, lit in `edge`, the middle gold-haired on an elite. They hold still. */
export function paintTeeth(
  painter: SignaturePainter,
  frame: OnBodyFrame,
  at: Point,
  tooth: Tooth,
  elite: boolean,
  alpha: number,
  edge = STEEL_EDGE,
  count: TeethCount = 3,
): void {
  const place = teethPlace(frame, at, tooth, count);
  if (place === undefined) {
    return;
  }
  const { half } = TOOTH_SHAPE[tooth];
  const base = frame.radius + TOOTH_BASE;
  const tip = base + place.long;
  for (const index of TEETH_STEPS[count]) {
    const angle = TEETH_TURN + index * TEETH_APART;
    const out = (off: number, far: number) => step(at, turn(place.facing, angle + off), far);
    if (tooth === "block") {
      const head = [
        out(-half, base),
        out(-half * 1.25, tip),
        out(half * 1.25, tip),
        out(half, base),
      ];
      plateOf(painter, head, STEEL, alpha);
      stroke(painter, head.slice(1, 3), SPUR_OUTLINE, edge, alpha);
    } else {
      const point = out(tooth === "claw" ? CLAW_HOOK : 0, tip);
      const left = out(-half, base);
      plateOf(
        painter,
        [left, point, out(half, base)],
        tooth === "heavy" ? IRON_DARK : STEEL,
        alpha,
      );
      const heavy = tooth === "heavy";
      stroke(painter, [left, point], heavy ? 0.8 : 0.6, heavy ? STEEL : edge, alpha);
      if (tooth === "claw") {
        star(painter, point, 1.3, SPARK, 0.95 * alpha);
      }
    }
    if (elite && index === 0) {
      stroke(painter, [out(0, base + 0.6), out(0, tip - 1)], ELITE_WIDTH, ELITE_GOLD, alpha);
    }
  }
}

/** The teeth's tips round feet `at`, as placed: where board K's drill lights them (#5616). */
export function teethTips(
  frame: OnBodyFrame,
  at: Point,
  tooth: Tooth,
  count: TeethCount = 3,
): Point[] {
  const place = teethPlace(frame, at, tooth, count);
  if (place === undefined) {
    return [];
  }
  const far = frame.radius + TOOTH_BASE + place.long;
  return TEETH_STEPS[count].map((index) =>
    step(at, turn(place.facing, TEETH_TURN + index * TEETH_APART), far),
  );
}

/** The nicks: two dark red cuts across the band at the flanks, iron under, one lit lip. */
function paintNicks(painter: SignaturePainter, frame: OnBodyFrame, at: Point, alpha: number): void {
  const r = frame.radius;
  for (const side of [-1, 1]) {
    const angle = side * NICK_TURN;
    const out = (off: number, far: number) => step(at, turn(frame.facing, angle + off), far);
    const cut = [out(-0.05, r + NICK_IN), out(0.08, r + NICK_OUT)];
    stroke(painter, cut, 1.9, IRON, alpha);
    stroke(painter, cut, 1.2, WOUND, alpha);
    stroke(
      painter,
      [out(-0.09, r + 0.2), out(0.03, r + NICK_OUT - 0.4)],
      0.35,
      STEEL_EDGE,
      0.8 * alpha,
    );
  }
}

/** The drag: three iron links off the band's back along `moving`, the last the heaviest; bunched behind `facing` standing. */
function paintDrag(painter: SignaturePainter, frame: OnBodyFrame, at: Point, alpha: number): void {
  const way = frame.moving ?? frame.facing;
  const gap = frame.moving === undefined ? DRAG_GAP_STANDING : DRAG_GAP;
  let last = step(at, way, -(frame.radius + OUT));
  for (let index = 0; index < 3; index += 1) {
    const link = step(at, way, -(frame.radius + OUT + DRAG_FIRST + index * gap));
    stroke(painter, [last, link], SPUR_OUTLINE, IRON, 0.9 * alpha);
    painter.fillStyle(IRON, alpha);
    painter.fillCircle(link.x, link.y, 1.1 + index * 0.45);
    painter.lineStyle(0.45, STEEL, alpha);
    painter.strokeCircle(link.x, link.y, 1.1 + index * 0.45);
    last = link;
  }
}

/** The plate: four iron plates on the band at the diagonals, steel-rimmed outside, gold-haired inside on an elite. */
function paintPlate(
  painter: SignaturePainter,
  frame: OnBodyFrame,
  at: Point,
  elite: boolean,
  alpha: number,
): void {
  const r = frame.radius;
  const arc = (centre: number, span: number, far: number) =>
    Array.from({ length: 7 }, (_, index) =>
      step(at, round(centre - span + (index / 6) * span * 2), far),
    );
  for (let index = 0; index < 4; index += 1) {
    const centre = Math.PI / 4 + (index * Math.PI) / 2;
    const outer = arc(centre, PLATE_SPAN, r + PLATE_OUT).reverse();
    plateOf(painter, [...arc(centre, PLATE_SPAN, r + PLATE_IN), ...outer], IRON, alpha);
    stroke(painter, outer, SPUR_OUTLINE, STEEL, alpha);
    if (elite) {
      stroke(painter, arc(centre, PLATE_SPAN * 0.8, r + 0.9), ELITE_WIDTH, ELITE_GOLD, alpha);
    }
  }
}

/** The bead: a blue diamond in a steel collar on the charge's side of the band, gold-haired on an elite. */
function paintBead(
  painter: SignaturePainter,
  frame: OnBodyFrame,
  at: Point,
  elite: boolean,
  alpha: number,
): void {
  const way = turn(frame.facing, BEAD_TURN);
  const side = turn(way, Math.PI / 2);
  const centre = step(at, way, frame.radius + BEAD_OUT);
  const front = step(centre, way, BEAD_RADIUS);
  const left = step(centre, side, BEAD_RADIUS * 0.7);
  const right = step(centre, side, -BEAD_RADIUS * 0.7);
  const diamond = [front, left, step(centre, way, -BEAD_RADIUS), right];
  painter.fillStyle(STEEL, alpha);
  painter.fillCircle(centre.x, centre.y, BEAD_RADIUS * 1.05);
  painter.lineStyle(SPUR_OUTLINE, IRON, alpha);
  painter.strokeCircle(centre.x, centre.y, BEAD_RADIUS * 1.05);
  painter.fillStyle(ENERGY, alpha);
  painter.fillPoints(diamond, true);
  painter.lineStyle(0.4, IRON, alpha);
  painter.strokePoints(diamond, true);
  if (elite) {
    stroke(painter, [left, front, right], ELITE_WIDTH, ELITE_GOLD, alpha);
  }
}

/** The marks of `stance` on the floor, under the body: the drag. */
function paintFloorMarks(
  painter: SignaturePainter,
  frame: OnBodyFrame,
  stance: SteelStance,
  at: Point,
  alpha: number,
): void {
  if (stance.drag === true) {
    paintDrag(painter, frame, at, alpha);
  }
}

/** The marks of `stance` on `frame`'s band, over the body, its feet moved to `at`: the teeth after the stride. */
function paintBandMarks(
  painter: SignaturePainter,
  frame: OnBodyFrame,
  stance: SteelStance,
  at: Point,
  alpha: number,
): void {
  if (stance.stride === true) {
    paintStride(painter, frame, at, stance.elite, alpha, stance.edge);
  }
  if (stance.teeth !== undefined) {
    paintTeeth(painter, frame, at, stance.teeth, stance.elite, alpha, stance.edge, stance.count);
  }
  if (stance.charge !== undefined) {
    paintCharge(painter, frame, at, stance.charge, stance.elite, alpha);
  }
  if (stance.nicks === true) {
    paintNicks(painter, frame, at, alpha);
  }
  if (stance.plate === true) {
    paintPlate(painter, frame, at, stance.elite, alpha);
  }
  if (stance.bead === true) {
    paintBead(painter, frame, at, stance.elite, alpha);
  }
}

/** Every mark of `stance`, its feet moved to `at`: the end beat's, which throws them all. */
function paintMarks(
  painter: SignaturePainter,
  frame: OnBodyFrame,
  stance: SteelStance,
  at: Point,
  alpha: number,
): void {
  paintFloorMarks(painter, frame, stance, at, alpha);
  paintBandMarks(painter, frame, stance, at, alpha);
}

/** The taking ring: one pale ring leaving the band for 150 ms from `startedAt`; none under reduced motion. */
export function paintTaken(painter: SignaturePainter, frame: OnBodyFrame): void {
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

/** Paints a stance's marks round feet moved to `at`, at `alpha`: what its end beat throws. */
export type StanceMarks = (
  painter: SignaturePainter,
  frame: OnBodyFrame,
  at: Point,
  alpha: number,
) => void;

/** How far the spend throws the marks along `facing`, at most, u. */
export const THROWN = THROW_FROM + THROW;

/** The end beat: the spend when a use or swing ended it, the fade otherwise. */
export function stanceEnd(paintMarks: StanceMarks): OnBodyEnd {
  return {
    seconds: FADE_SECONDS,
    paint(painter, frame, t) {
      const age = t * FADE_SECONDS;
      if (!spentOf(frame)) {
        if (!frame.reducedMotion) {
          paintMarks(painter, frame, frame.at, 1 - t);
        }
        return;
      }
      if (frame.reducedMotion) {
        // One frame, held: the spark at the band's front, the band bare.
        const front = sparkPlace(frame);
        if (front !== undefined) {
          paintSpark(painter, front, SPARK_RADIUS, 1);
        }
        return;
      }
      const k = age / SPEND_SECONDS;
      if (k >= 1) {
        return;
      }
      const thrown = step(frame.at, frame.facing, THROW_FROM + THROW * k);
      paintMarks(painter, frame, thrown, 1 - 0.85 * k);
      const front = sparkPlace(frame);
      if (front !== undefined) {
        paintSpark(painter, front, SPARK_RADIUS * (1 - 0.4 * k), 1 - 0.5 * k);
      }
    },
  };
}

/**
 * Everything `stance` paints round a body at `x`, `y` of `radius`: the
 * marks, the drag's farther, the spend's throw past them, and half the
 * heaviest stroke.
 */
function stanceBounds(stance: SteelStance): OnBodyArt["bounds"] {
  const far = stance.drag === true ? DRAG_REACH : STANCE_REACH;
  return (x, y, _tall, radius) => {
    const reach = radius + far + THROW_FROM + THROW + BULL.outline / 2;
    return { left: x - reach, top: y - reach, right: x + reach, bottom: y + reach };
  };
}

/** A Steel stance's look (#5485, #5490): its marks, the taking ring, and its end beat. */
export function steelStance(stance: SteelStance): OnBodyArt {
  return {
    paintUnder(painter, frame) {
      paintFloorMarks(painter, frame, stance, frame.at, 1);
    },
    paintOver(painter, frame) {
      paintBandMarks(painter, frame, stance, frame.at, 1);
      paintTaken(painter, frame);
    },
    bounds: stanceBounds(stance),
    end: stanceEnd((painter, frame, at, alpha) => {
      paintMarks(painter, frame, stance, at, alpha);
    }),
  };
}

export const STEEL_STANCES_SIGNATURES: SignatureTable = {
  // Strength: the speed stances (#5485).
  "warrior.sprint": { onBody: steelStance({ stride: true, elite: false }) },
  "warrior.rush": { onBody: steelStance({ stride: true, elite: false }) },
  "warrior.enraging-charge": {
    onBody: steelStance({ stride: true, charge: ENRAGING, elite: false }),
  },
  "warrior.bulls-charge": {
    onBody: steelStance({ stride: true, charge: BULL, elite: true }),
    impact: RIDER_FALL,
  },
  "warrior.charging-strike": { onBody: steelStance({ stride: true, charge: STRIKE, elite: true }) },
  "warrior.battle-rage": { onBody: steelStance({ stride: true, elite: true }) },
  // Strength: the teeth and the plate (#5490).
  "warrior.frenzy": { onBody: steelStance({ teeth: "tooth", nicks: true, elite: false }) },
  "warrior.flail": { onBody: steelStance({ teeth: "tooth", drag: true, elite: false }) },
  "warrior.tiger-stance": { onBody: steelStance({ teeth: "claw", elite: false }) },
  "warrior.berserker-stance": { onBody: steelStance({ teeth: "heavy", elite: false }) },
  "warrior.dwarven-battle-stance": capped({
    onBody: steelStance({ teeth: "block", elite: true }),
    impact: RIDER_PARRY,
  }),
  "warrior.burst-of-aggression": { onBody: steelStance({ teeth: "short", elite: false }) },
  "warrior.primal-rage": {
    onBody: steelStance({ stride: true, teeth: "tooth", nicks: true, elite: true }),
  },
  "warrior.defy-pain": { onBody: steelStance({ plate: true, elite: true }) },
  "warrior.warriors-endurance": capped({
    onBody: steelStance({ bead: true, elite: true }),
    impact: TRIGGER_GLINT,
  }),
};
