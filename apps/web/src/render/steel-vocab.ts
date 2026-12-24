/**
 * The Steel vocabulary (#5451, ADR-0070): the Warrior family's shapes, after
 * `docs/art/5273-steel-blows-study.md` § Family language. Steel is the weapon
 * meeting the body: everything happens on the line of the swing, at chest
 * height between the two bodies, and on the floor behind the foe where the
 * weight lands. No projectile and no travel: the wind-up is the renderer's
 * weapon pose, and the art is the blow itself.
 *
 * - **The edge**: a translucent steel fan from the Warrior's chest over the
 *   foe, its outer arc the lit leading edge, iron-outlined, the heel at the
 *   hand side and the tip where the blade stopped.
 * - **The bite**: a lit chevron pointing the way the blow went, an iron dot
 *   at its point, over the renderer's gold attack star.
 * - **The stamp**: a flat iron half-ring with a pale rim on the floor behind
 *   the foe, opening toward the Warrior: 1 for a blow, 1.4 for the heavy
 *   ones, a full ring at 2 for a fall. Nothing rises off it.
 * - **The kite**: Shield Bash's shield, iron, a steel rim and a brass boss,
 *   7 by 11 u, never a ring.
 *
 * Later Strength, Axe, Hammer, Swordsmanship and Tactics boards import it.
 */

import { ACTOR_RADIUS } from "./arena-snapshot.js";
import type { Box } from "./graphics-cull.js";
import { noise } from "./meteor-shower.js";
import { TURN } from "./signature-kit.js";
import type { Point, SignaturePainter } from "./skill-signatures.js";

// The study's palette.
export const STEEL_EDGE = 0xeef3f9;
export const STEEL = 0xc4ccd6;
export const IRON = 0x4a4e58;
export const IRON_DARK = 0x262a31;
export const SPARK = 0xfff6d6;
export const WOUND = 0xc4242f;
export const STAIN = 0x7a1018;
export const ENERGY = 0x79c0ff;
export const ELITE_GOLD = 0xd4a72c;
export const BRASS = 0xe3b341;
/** The stamp's rim: the renderer's pale stance steel. */
export const RIM = 0xdfe7f1;
/** A foe's blade, dimmer than the Warrior's. */
export const FOE_STEEL = 0x8b8f96;

/** How far up its feet a body's chest is, of its height: `signature-kit.ts`'s `chestOf`. */
const CHEST = 0.55;
/** A standing Warrior's height when only its feet are known, px: two radii. */
export const CASTER_TALL = 2 * ACTOR_RADIUS;
/** The farthest the swing reaches from the foe's chest back to its centre, px: melee, plus both bodies. */
export const SWING_REACH = 70;
/** The ground's flattening: a ring on the floor is this much taller than wide. */
export const FLAT = 0.42;

/** The edge's fan: 5.5 u at the heel, 0.8 at the tip, past the foe's chest by 0.7 r. */
const FAN_PAST = 0.7;
const FAN_INNER = ACTOR_RADIUS + 2;
const FAN_POINTS = 16;
/** A low sweep's fan, squashed and dropped to knee height, and its slope heel to tip, px. */
const LOW_FLAT = 0.45;
export const LOW_DROP = 8;
const LOW_SLOPE = 7;
/** A body's health bar line, this far over its head, and its column either side of its centre, px. */
export const OVER_LINE = 8;
export const COLUMN = ACTOR_RADIUS + OVER_LINE;
/** The edge's iron outline, its widest stroke, and how far in from it the elite's hairline runs, px. */
const EDGE_WIDTH = 4.2;
const HAIR_IN = 2.6;
/** The turn, rad, by which an edge that would enter a band comes in from the side, and the most tried. */
const CLEAR_STEP = 0.1;
const CLEAR_TURN = 2.2;
const CLEAR_STEPS = Math.round(CLEAR_TURN / CLEAR_STEP);

export function along(from: Point, to: Point): Point {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const length = Math.hypot(dx, dy);
  return length > 1e-6 ? { x: dx / length, y: dy / length } : { x: 1, y: 0 };
}

export function turn(v: Point, angle: number): Point {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  return { x: v.x * c - v.y * s, y: v.x * s + v.y * c };
}

export function step(p: Point, v: Point, k: number): Point {
  return { x: p.x + v.x * k, y: p.y + v.y * k };
}

export function lerpPoint(a: Point, b: Point, t: number): Point {
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
}

/** A body's chest from its feet and height. */
export function chestAt(feet: Point, tall: number): Point {
  return { x: feet.x, y: feet.y - tall * CHEST };
}

/** A body's head, where Arcane lives and Headbutt alone goes. */
export function headAt(feet: Point, tall: number): Point {
  return { x: feet.x, y: feet.y - tall * 0.95 };
}

/** A line of `width` in `colour`. */
export function stroke(
  painter: SignaturePainter,
  points: readonly Point[],
  width: number,
  colour: number,
  alpha: number,
): void {
  painter.lineStyle(width, colour, alpha);
  painter.strokePoints(points, false);
}

/** A star of `points` points, its inner points at 0.38 of `radius`, one point up. */
export function star(
  painter: SignaturePainter,
  at: Point,
  radius: number,
  colour: number,
  alpha: number,
  points = 4,
): void {
  const corners: Point[] = [];
  for (let index = 0; index < points * 2; index += 1) {
    const angle = (index / (points * 2)) * TURN - Math.PI / 2;
    const r = index % 2 === 1 ? radius * 0.38 : radius;
    corners.push({ x: at.x + Math.cos(angle) * r, y: at.y + Math.sin(angle) * r });
  }
  painter.fillStyle(colour, alpha);
  painter.fillPoints(corners, true);
}

/** The edge's shape: a low sweep sloping down (`dive`) or up (`rise`), the quick blow's `short`, a caught one's `stop`. */
export interface EdgeShape {
  readonly low?: "dive" | "rise";
  readonly short?: boolean;
  readonly elite?: boolean;
  /** How much of the swing it ran, 0..1: a sweep caught on a guard stops short. */
  readonly stop?: number;
}

/**
 * Where the swing turns round, from the Warrior's chest `from` toward the
 * foe's chest `to`: no farther back than `SWING_REACH`, so a Warrior that
 * has walked off since still swings from beside the foe.
 */
export function swingCentre(from: Point, to: Point): Point {
  const away = Math.min(Math.hypot(to.x - from.x, to.y - from.y), SWING_REACH);
  return step(to, along(to, from), away);
}

export function fanOuter(centre: Point, to: Point): number {
  return swingRadius(centre, to) + ACTOR_RADIUS * FAN_PAST;
}

function fanSide(centre: Point, to: Point, shape: EdgeShape, radius: number): Point[] {
  const outer = fanOuter(centre, to);
  const facing = swingAngle(centre, to);
  const heel = facing + (shape.short === true ? 0.5 : 0.8);
  const tip = facing - (shape.short === true ? 0.25 : 0.42) * (shape.stop ?? 1);
  const squash = shape.low === undefined ? 1 : LOW_FLAT;
  const drop = shape.low === undefined ? 0 : LOW_DROP;
  const points: Point[] = [];
  for (let index = 0; index <= FAN_POINTS; index += 1) {
    const k = index / FAN_POINTS;
    const angle = heel + (tip - heel) * k;
    const slope =
      shape.low === undefined ? 0 : (shape.low === "rise" ? -1 : 1) * LOW_SLOPE * (k - 0.5);
    points.push({
      x: centre.x + Math.cos(angle) * radius,
      y:
        centre.y + Math.sin(angle) * radius * SWING_FLAT * squash + drop + slope * (radius / outer),
    });
  }
  return points;
}

/** The swing is level, so it is seen flattened: this much as tall as wide. */
export const SWING_FLAT = 0.6;

/** How far `p` is round the swing from `centre`, as the level swing measures it. */
export function swingRadius(centre: Point, p: Point): number {
  return Math.hypot(p.x - centre.x, (p.y - centre.y) / SWING_FLAT);
}

/** The way `to` lies from `centre` round the level swing, radians. */
export function swingAngle(centre: Point, to: Point): number {
  return Math.atan2((to.y - centre.y) / SWING_FLAT, to.x - centre.x);
}

/** The point `radius` round the level swing at `angle` from `centre`. */
export function onSwing(centre: Point, angle: number, radius: number): Point {
  return {
    x: centre.x + Math.cos(angle) * radius,
    y: centre.y + Math.sin(angle) * radius * SWING_FLAT,
  };
}

/** The edge's points as painted: both rims heel to tip, and the elite's gold hairline. */
interface EdgePoints {
  readonly outer: Point[];
  readonly inner: Point[];
  readonly hair: Point[];
}

function edgePoints(centre: Point, to: Point, shape: EdgeShape): EdgePoints {
  const outer = fanSide(centre, to, shape, fanOuter(centre, to));
  const inner = fanSide(centre, to, shape, FAN_INNER);
  const hair =
    shape.elite === true
      ? outer.slice(1, FAN_POINTS).map((p) => step(p, along(centre, p), -HAIR_IN))
      : [];
  return { outer, inner, hair };
}

/** The edge: the swing, drawn once, from `centre` over the foe's chest `to`. */
export function paintEdge(
  painter: SignaturePainter,
  centre: Point,
  to: Point,
  shape: EdgeShape,
  alpha: number,
): void {
  const { outer, inner, hair } = edgePoints(centre, to, shape);
  const fan = [...inner, ...outer.slice().reverse()];
  painter.fillStyle(STEEL, 0.22 * alpha);
  painter.fillPoints(fan, true);
  painter.lineStyle(0.8, IRON, 0.7 * alpha);
  painter.strokePoints(fan, true);
  stroke(painter, outer, EDGE_WIDTH, IRON, 0.95 * alpha);
  stroke(painter, outer, 2.6, STEEL, alpha);
  stroke(painter, outer.slice(0, FAN_POINTS), 1.1, STEEL_EDGE, alpha);
  if (hair.length > 0) {
    stroke(painter, hair, 0.7, ELITE_GOLD, alpha);
  }
}

/** A body whose bars the Warrior's art stays under: its feet and height. */
export interface BarBody {
  readonly at: Point;
  readonly tall: number;
}

/** A body's r+8 line, its health bar's: everything over it, in its column, is the bars'. */
export function lineY(body: BarBody): number {
  return body.at.y - body.tall - OVER_LINE;
}

/** Whether `p` lies over `body`'s r+8 line, within its column. */
export function overBand(p: Point, body: BarBody): boolean {
  return overBandAt(p.x, p.y, body);
}

/** `overBand` for a point given by its two numbers. */
export function overBandAt(x: number, y: number, body: BarBody): boolean {
  return Math.abs(x - body.at.x) <= COLUMN && y < lineY(body);
}

/** `body`'s band, `overBand`'s column and line, as a box open upward. */
function bandBox(body: BarBody): Box {
  return {
    left: body.at.x - COLUMN,
    right: body.at.x + COLUMN,
    top: -Infinity,
    bottom: lineY(body),
  };
}

/** Whether the segment `a`-`b` meets `box` widened by `reach` (Liang-Barsky). */
function segmentMeets(a: Point, b: Point, box: Box, reach: number): boolean {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  let enter = 0;
  let leave = 1;
  const sides: readonly [number, number][] = [
    [-dx, a.x - (box.left - reach)],
    [dx, box.right + reach - a.x],
    [-dy, a.y - (box.top - reach)],
    [dy, box.bottom + reach - a.y],
  ];
  for (const [p, q] of sides) {
    if (p === 0) {
      if (q < 0) {
        return false;
      }
    } else {
      const t = q / p;
      if (p < 0) {
        enter = Math.max(enter, t);
      } else {
        leave = Math.min(leave, t);
      }
    }
  }
  return enter <= leave;
}

/** Whether the polyline `points` (closed when `closed`) meets `box` widened by `reach`. */
function lineMeets(points: readonly Point[], closed: boolean, box: Box, reach: number): boolean {
  const count = closed ? points.length : points.length - 1;
  for (let index = 0; index < count; index += 1) {
    const a = points[index];
    const b = points[(index + 1) % points.length];
    if (a !== undefined && b !== undefined && segmentMeets(a, b, box, reach)) {
      return true;
    }
  }
  return false;
}

/** Whether `p` lies inside the polygon `points` (even-odd). */
function insidePolygon(p: Point, points: readonly Point[]): boolean {
  let inside = false;
  for (let index = 0, last = points.length - 1; index < points.length; last = index, index += 1) {
    const a = points[index];
    const b = points[last];
    if (
      a !== undefined &&
      b !== undefined &&
      a.y > p.y !== b.y > p.y &&
      p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x
    ) {
      inside = !inside;
    }
  }
  return inside;
}

/**
 * How far to turn the edge of `shape` (with the quick blow's speed lines
 * when `quick`) about the foe's chest `to`, rad, so that nothing it
 * paints, its strokes widened by half the iron outline, its translucent fan
 * included, meets the band of any of `bodies` (#5652, `overBand`): 0 when it already clears from
 * `centre`; else a step at a time, first toward `side` (-1 west, 1 east),
 * then the other way, up to `CLEAR_TURN`. None when no turn clears: the
 * edge is left out. `turnedCentre` applies it.
 */
export function clearingTurn(
  centre: Point,
  to: Point,
  shape: EdgeShape,
  side: number,
  bodies: readonly BarBody[],
  quick: boolean,
): number | undefined {
  const reach = EDGE_WIDTH / 2;
  const bars = bodies.map(bandBox);
  const clears = (at: Point): boolean => {
    const { outer, inner, hair } = edgePoints(at, to, shape);
    const fan = [...inner, ...outer.slice().reverse()];
    const speed = quick ? speedLines(at, to) : [];
    return bars.every(
      (box) =>
        !lineMeets(fan, true, box, reach) &&
        !lineMeets(hair, false, box, reach) &&
        !speed.some((line) => lineMeets(line, false, box, reach)) &&
        // A band's line wholly under the fan's body meets none of its lines.
        !insidePolygon({ x: (box.left + box.right) / 2, y: box.bottom }, fan),
    );
  };
  if (clears(centre)) {
    return 0;
  }
  const start = swingAngle(to, centre);
  // The turn that first moves the centre's x toward `side`.
  const way = Math.sign(-Math.sin(start)) * side || side;
  for (let index = 1; index <= CLEAR_STEPS; index += 1) {
    for (const turned of [way, -way]) {
      const turn = turned * index * CLEAR_STEP;
      if (clears(turnedCentre(centre, to, turn))) {
        return turn;
      }
    }
  }
  return undefined;
}

/** `centre` turned `turn` rad about `to`, keeping its swing radius; `centre` itself for no turn. */
export function turnedCentre(centre: Point, to: Point, turn: number): Point {
  if (turn === 0) {
    return centre;
  }
  return onSwing(to, swingAngle(to, centre) + turn, swingRadius(to, centre));
}

/** The quick blow's two speed lines, trailing the edge's heel. */
export function paintSpeed(
  painter: SignaturePainter,
  centre: Point,
  to: Point,
  alpha: number,
): void {
  for (const line of speedLines(centre, to)) {
    stroke(painter, line, 1, STEEL_EDGE, 0.7 * alpha);
  }
}

/** The speed lines' ends, round the swing from `centre` behind the heel. */
function speedLines(centre: Point, to: Point): Point[][] {
  const facing = swingAngle(centre, to);
  const reach = swingRadius(centre, to);
  return [0, 1].map((index) => {
    const angle = facing + 0.62 + index * 0.16;
    const r = reach - 3 + index * 4;
    return [onSwing(centre, angle, r), onSwing(centre, angle + 0.18, r)];
  });
}

/** Where the blow lands on the foe: its chest, at its near side toward `centre`. */
export function biteAt(chest: Point, centre: Point): Point {
  return step(chest, along(chest, centre), ACTOR_RADIUS * 0.4);
}

/** The bite: a lit chevron pointing the way the blow went, an iron dot at its point; `k` scales it. */
export function paintBite(
  painter: SignaturePainter,
  at: Point,
  centre: Point,
  k: number,
  alpha: number,
): void {
  const way = along(centre, at);
  const side = turn(way, Math.PI / 2);
  const point = step(at, way, 2 * k);
  const back = step(point, way, -5 * k);
  const chevron = [step(back, side, 4 * k), point, step(back, side, -4 * k)];
  stroke(painter, chevron, 3.2 * k, IRON, alpha);
  stroke(painter, chevron, 1.5 * k, STEEL_EDGE, alpha);
  painter.fillStyle(IRON_DARK, alpha);
  painter.fillCircle(point.x, point.y, 1.2 * k);
}

/** A lit lip along one half of a cut: from its point `from` to the next, offset `off` px to the side at each end. */
export interface CutLip {
  readonly from: 0 | 1;
  readonly off: readonly [number, number];
  readonly width: number;
}

/** A wound cut's shape: its stain and wound widths, its lit lips, and how many drops it throws on. */
export interface CutShape {
  readonly stain: number;
  readonly wound: number;
  readonly lips: readonly CutLip[];
  readonly lipAlpha: number;
  readonly drops: number;
}

/**
 * A wound cut through `points` (top, middle, bottom): a stain under a wound
 * line, its lips lit to `side`, and its drops thrown on along `way` past the
 * bottom. Body Blow's gash and the axe's opener (#5524).
 */
export function paintCut(
  painter: SignaturePainter,
  points: readonly [Point, Point, Point],
  side: Point,
  way: Point,
  shape: CutShape,
  alpha: number,
): void {
  stroke(painter, points, shape.stain, STAIN, alpha);
  stroke(painter, points, shape.wound, WOUND, alpha);
  for (const lip of shape.lips) {
    const to = lip.from === 0 ? points[1] : points[2];
    const ends = [step(points[lip.from], side, lip.off[0]), step(to, side, lip.off[1])];
    stroke(painter, ends, lip.width, STEEL_EDGE, shape.lipAlpha * alpha);
  }
  const bottom = points[2];
  for (let index = 0; index < shape.drops; index += 1) {
    const at = step(step(bottom, way, 4 + index * 3.5), side, (index - 1) * 1.5);
    painter.fillStyle(STAIN, 0.95 * alpha);
    painter.fillCircle(at.x, at.y, 1.4 - index * 0.3);
  }
}

/** The stamp's half-ring, its radii across and band width at weight `k`. */
function stampSize(k: number): { readonly across: number; readonly band: number } {
  return { across: (ACTOR_RADIUS + 6) * (0.8 + 0.25 * k), band: 3 * (0.7 + 0.3 * k) };
}

/** The stamp's farthest reach from the feet, px, at weight 2 with the fall's ticks: for bounds. */
export const STAMP_REACH = ACTOR_RADIUS + 10 + 7 + 1;

/**
 * K's clamp on a stamp or a fall (#5617): the whole of it flattened about
 * the feet by `flat`, then only the ring segments and ticks whose every
 * point `keep` holds are drawn. The painter has no mask: it cuts by segment.
 */
export interface StampClamp {
  readonly flat: number;
  readonly keep: (p: Point) => boolean;
}

/** The stamp's band, outer and inner, and its rim, round `feet` opening toward `from` at weight `k`, flattened by `flat`. */
export function stampRing(
  feet: Point,
  from: Point,
  k: number,
  flat = 1,
): { readonly outer: Point[]; readonly inner: Point[]; readonly rim: Point[] } {
  const facing = Math.atan2((feet.y - from.y) / FLAT, feet.x - from.x);
  const { across, band } = stampSize(k);
  const span = k >= 2 ? TURN : Math.PI * (0.55 + 0.15 * k);
  const count = 18;
  const outer: Point[] = [];
  const inner: Point[] = [];
  const rim: Point[] = [];
  for (let index = 0; index <= count; index += 1) {
    const angle = facing - span / 2 + (span * index) / count;
    const c = Math.cos(angle);
    const s = Math.sin(angle);
    outer.push({ x: feet.x + c * (across + band), y: feet.y + s * (across + band) * FLAT * flat });
    inner.push({ x: feet.x + c * across, y: feet.y + s * across * FLAT * flat });
    rim.push({
      x: feet.x + c * (across + band + 0.9),
      y: feet.y + s * (across + band + 0.9) * FLAT * flat,
    });
  }
  return { outer, inner, rim };
}

/**
 * The stamp: the weight on the floor behind the foe at `feet`, opening
 * toward the Warrior's `from`: 1 a blow, 1.4 the heavy blows, 2 a full ring.
 * Under K's `clamp`, flattened, and drawn segment by segment where it keeps.
 */
export function paintStamp(
  painter: SignaturePainter,
  feet: Point,
  from: Point,
  k: number,
  alpha: number,
  clamp?: StampClamp,
): void {
  const { outer, inner, rim } = stampRing(feet, from, k, clamp?.flat);
  painter.fillStyle(IRON_DARK, 0.95 * alpha);
  if (clamp === undefined || [...outer, ...inner, ...rim].every((p) => clamp.keep(p))) {
    painter.fillPoints([...outer, ...inner.slice().reverse()], true);
    stroke(painter, rim, 1.6, RIM, 0.9 * alpha);
    return;
  }
  const runs: Point[][] = [];
  let run: Point[] = [];
  for (let index = 0; index < rim.length - 1; index += 1) {
    const quad = [outer[index], outer[index + 1], inner[index + 1], inner[index]];
    const lip = [rim[index], rim[index + 1]];
    const parts = [...quad, ...lip].filter((p): p is Point => p !== undefined);
    if (parts.length < 6 || !parts.every((p) => clamp.keep(p))) {
      run = [];
      continue;
    }
    painter.fillPoints(parts.slice(0, 4), true);
    if (run.length === 0) {
      runs.push(run);
      run.push(...parts.slice(4));
    } else {
      run.push(...parts.slice(5));
    }
  }
  for (const kept of runs) {
    stroke(painter, kept, 1.6, RIM, 0.9 * alpha);
  }
}

/**
 * The fall: the stamp closed at 2 and three iron ticks thrown off its far
 * side. Under K's `clamp`, the ticks flattened with the ring, and a tick
 * with a point it does not keep cut away.
 */
export function paintFall(
  painter: SignaturePainter,
  feet: Point,
  from: Point,
  seed: number,
  alpha: number,
  clamp?: StampClamp,
): void {
  paintStamp(painter, feet, from, 2, alpha, clamp);
  const facing = Math.atan2((feet.y - from.y) / FLAT, feet.x - from.x);
  for (let index = 0; index < 3; index += 1) {
    const angle = facing + (index - 1) * 0.5 + (noise(seed, 900 + index) - 0.5) * 0.2;
    const way = { x: Math.cos(angle), y: Math.sin(angle) * FLAT * (clamp?.flat ?? 1) };
    const start = step(feet, way, ACTOR_RADIUS + 10);
    const tick = [start, step(start, way, 4 + noise(seed, 910 + index) * 3)];
    if (clamp !== undefined && !tick.every((p) => clamp.keep(p))) {
      continue;
    }
    stroke(painter, tick, 1.6, IRON, 0.95 * alpha);
  }
}

/** The kite's size, px, at 1. */
export const KITE_WIDE = 7;
export const KITE_TALL = 11;

/** The kite centred at `at`, `k` its size: iron, a steel rim, a brass boss, its point down. */
export function paintKite(painter: SignaturePainter, at: Point, k: number, alpha: number): void {
  const w = KITE_WIDE * k;
  const h = KITE_TALL * k;
  const kite = [
    { x: at.x, y: at.y - h * 0.5 },
    { x: at.x + w * 0.5, y: at.y - h * 0.2 },
    { x: at.x + w * 0.32, y: at.y + h * 0.35 },
    { x: at.x, y: at.y + h * 0.55 },
    { x: at.x - w * 0.32, y: at.y + h * 0.35 },
    { x: at.x - w * 0.5, y: at.y - h * 0.2 },
  ];
  painter.fillStyle(IRON, alpha);
  painter.fillPoints(kite, true);
  painter.lineStyle(1.4, IRON_DARK, alpha);
  painter.strokePoints(kite, true);
  painter.lineStyle(1, STEEL, alpha);
  painter.strokePoints(kite, true);
  painter.fillStyle(BRASS, alpha);
  painter.fillCircle(at.x, at.y - h * 0.05, 1.6 * k);
}

/** A six-point spark with a lit four-point heart: the parry's and the guard's. */
export function paintSpark(
  painter: SignaturePainter,
  at: Point,
  radius: number,
  alpha: number,
): void {
  star(painter, at, radius, SPARK, alpha, 6);
  star(painter, at, radius * 0.42, STEEL_EDGE, alpha, 4);
}
