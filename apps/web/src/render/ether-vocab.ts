/**
 * The Ether family's shapes (#5386, ADR-0070), Elementalist Energy Storage,
 * ported from the study's vocabulary (docs/art/5273-ether-storage-study.md,
 * scripts/assets/ether-study-vocab.mjs). Ether is one **ribbon**, worn (the
 * sash), laid (the glyph), folded (the prism), thrown (the surge) or strung
 * (the thread), and Energy is **beads**: round silver beads in a column over
 * the head, falling in for Energy gained. A gold hem is help, a red hem harm;
 * nothing is jagged and nothing is warm. Every painter here is pure.
 */

import { noise } from "./meteor-shower.js";
import { clamp01, TURN } from "./signature-kit.js";
import type { Point, SignaturePainter } from "./skill-signatures.js";

/** The palette (Q339): silver-white with a faint gold edge. */
export const ETHER_CORE = 0xffffff;
export const ETHER_SILVER = 0xdde5ee;
export const ETHER_STEEL = 0xaab6c4;
/** The ribbon's dark step: it carries every ribbon on pale floors, so it is never dropped. */
export const ETHER_DEEP = 0x56626f;
/** The help hem, the brass family's gold, and the harm hem, the renderer's damage red. */
export const ETHER_HEM = 0xc9a24a;
export const ETHER_HARM = 0xff7b72;
/** Ether Prodigy's puddle, and the brass ring it breaks. */
export const ETHER_PUDDLE = 0x98a4b2;
export const ETHER_BRASS = 0xe8c27a;
/**
 * The elements' tints (#6121), an attunement's travelling light: fire's ember,
 * water's teal, darker than the ribbon and so with a pale core, air's violet
 * and earth's ochre.
 */
export const ETHER_FIRE = 0xff8a3d;
export const ETHER_WATER = 0x3f8a94;
export const ETHER_WATER_CORE = 0xc4e3e6;
export const ETHER_AIR = 0xa77bff;
export const ETHER_EARTH = 0xc98d3c;

/** How high the body's centre stands, of its height: the sash is measured from it. */
const CENTRE_UP = 0.4;
/** The chest, of the body's height: where a bloom opens. */
const CHEST_UP = 0.55;
/** The sash: from the shoulder to the hip, `SASH_REACH` radii either side of the centre. */
const SASH_REACH = 0.75;
/** The sash's width, px, and Energy Boon's broad one. */
export const SASH_WIDTH = 2.2;
export const BROAD_SASH_WIDTH = 3.4;
/** How many points a ribbon's curve is drawn with. */
const RIBBON_STEPS = 12;

/** The bead column: 22 px tall, its foot this far into the body's top. */
export const COLUMN = 22;
const COLUMN_FOOT = 5.5;
/** A bead's hem, of its radius. */
const BEAD_HEM = 1.4;
/** A column bead's radius, px: 1.1 to 1.6. */
const BEAD_FROM = 1.1;
const BEAD_SPREAD = 0.5;
/** How far apart a column's lanes stand at its top, px. */
const LANES = 7;

/** The bloom: 4 px, and 1 more per 18 health healed, at most 14 (Holy's ladder). */
const BLOOM_FROM = 4;
const BLOOM_PER = 18;
const BLOOM_MOST = 14;

/** The feet ellipse a body stands on, radii, and the glyph's two rings on it. */
const FEET_WIDE = 1.25;
const FEET_DEEP = 0.55;
export const GLYPH_OUTER = 1.08;
export const GLYPH_INNER = 0.74;

/** A body, as Ether's places are measured from it: feet, height and radius, world px. */
export interface EtherBody {
  readonly at: Point;
  readonly tall: number;
  readonly radius: number;
}

// --- The places ------------------------------------------------------------------

export function centreOf(body: EtherBody): Point {
  return { x: body.at.x, y: body.at.y - body.tall * CENTRE_UP };
}

export function chestOf(body: EtherBody): Point {
  return { x: body.at.x, y: body.at.y - body.tall * CHEST_UP };
}

/** The column's foot, where its beads fall in: just inside the body's top. */
export function columnFoot(body: EtherBody): Point {
  return { x: body.at.x, y: body.at.y - body.tall + COLUMN_FOOT };
}

/** How far over the body's top the column reaches, px: clear of the cast bar and the name. */
export const COLUMN_RISE = COLUMN - COLUMN_FOOT;

/** A point on a quadratic curve. */
function quad(p0: Point, p1: Point, p2: Point, t: number): Point {
  const u = 1 - t;
  return {
    x: u * u * p0.x + 2 * u * t * p1.x + t * t * p2.x,
    y: u * u * p0.y + 2 * u * t * p1.y + t * t * p2.y,
  };
}

/**
 * The sash's line from `from` to `to` of its length, shoulder (0) to hip (1):
 * a gentle curve from the left shoulder to the right hip, mirrored with `flip`.
 */
export function sashLine(body: EtherBody, from = 0, to = 1, flip = false): Point[] {
  const c = centreOf(body);
  const r = body.radius;
  const side = flip ? -1 : 1;
  const p0 = { x: c.x - side * r * SASH_REACH, y: c.y - r * 0.52 };
  const p1 = { x: c.x + side * r * 0.11, y: c.y - r * 0.02 };
  const p2 = { x: c.x + side * r * SASH_REACH, y: c.y + r * 0.46 };
  const steps = Math.max(1, Math.ceil(RIBBON_STEPS * (to - from)));
  return Array.from({ length: steps + 1 }, (_, i) =>
    quad(p0, p1, p2, from + ((to - from) * i) / steps),
  );
}

/** A point on the feet ellipse's ring `scale`, at `angle`. */
export function onFeet(body: EtherBody, angle: number, scale: number): Point {
  return {
    x: body.at.x + Math.cos(angle) * body.radius * FEET_WIDE * scale,
    y: body.at.y + Math.sin(angle) * body.radius * FEET_DEEP * scale,
  };
}

/** The feet ellipse's ring `scale` as points. */
export function feetRing(body: EtherBody, scale: number): Point[] {
  return feetArc(body, scale, 0, TURN);
}

/** The part of the feet ellipse's ring `scale` from the angle `from` to `to`, as points. */
export function feetArc(body: EtherBody, scale: number, from: number, to: number): Point[] {
  return Array.from({ length: 33 }, (_, i) => onFeet(body, from + (i / 32) * (to - from), scale));
}

/** The scale of the feet ellipse's ring that reaches `px` to either side of the body. */
export function feetScale(body: EtherBody, px: number): number {
  return px / (body.radius * FEET_WIDE);
}

// --- The shapes ------------------------------------------------------------------

/**
 * A ribbon along `points`, `width` px: the hem wide and faint under, the dark
 * step, the silver body and a white core line on top. `hem` is gold for help,
 * red for harm.
 */
export function ribbon(
  painter: SignaturePainter,
  points: readonly Point[],
  width: number,
  alpha: number,
  hem = ETHER_HEM,
): void {
  if (alpha <= 0 || points.length < 2) {
    return;
  }
  painter.lineStyle(width * 1.9, hem, 0.42 * alpha);
  painter.strokePoints(points, false);
  painter.lineStyle(width * 1.25, ETHER_DEEP, 0.5 * alpha);
  painter.strokePoints(points, false);
  painter.lineStyle(width, ETHER_SILVER, 0.95 * alpha);
  painter.strokePoints(points, false);
  painter.lineStyle(width * 0.32, ETHER_CORE, 0.9 * alpha);
  painter.strokePoints(points, false);
}

/** One silver bead at `at`, `size` px: a faint hem, the silver and a white heart up and left. */
export function bead(
  painter: SignaturePainter,
  at: Point,
  size: number,
  alpha: number,
  hem = ETHER_HEM,
): void {
  if (alpha <= 0) {
    return;
  }
  painter.fillStyle(hem, 0.3 * alpha);
  painter.fillCircle(at.x, at.y, size * BEAD_HEM);
  painter.fillStyle(ETHER_SILVER, 0.95 * alpha);
  painter.fillCircle(at.x, at.y, size);
  painter.fillStyle(ETHER_CORE, 0.95 * alpha);
  painter.fillCircle(at.x - size * 0.3, at.y - size * 0.3, size * 0.4);
}

/** A column bead's size, px, set by `seed`. */
function beadSize(seed: number, index: number): number {
  return BEAD_FROM + noise(seed, 700 + index) * BEAD_SPREAD;
}

/**
 * Where the `index`th of `count` beads stands in the column over `foot`,
 * `drop` 0..1 of the way down it (1 at the foot).
 */
export function columnBead(
  foot: Point,
  index: number,
  count: number,
  drop: number,
  seed: number,
): Point {
  const lane = count === 1 ? 0.5 : index / (count - 1);
  return {
    x: foot.x + (lane - 0.5) * LANES * (1 - drop * 0.6) + (noise(seed, 720 + index) - 0.5) * 1.5,
    y: foot.y - COLUMN + drop * COLUMN + noise(seed, 740 + index) * 1.5 * (1 - drop),
  };
}

/**
 * Energy gained: `count` beads falling into the head, `k` 0..1 of the way
 * down, the later lanes a little behind. One bead per pip.
 */
export function beadsIn(
  painter: SignaturePainter,
  foot: Point,
  count: number,
  k: number,
  alpha: number,
  seed: number,
): void {
  for (let index = 0; index < count; index += 1) {
    const lane = count === 1 ? 0.5 : index / (count - 1);
    const drop = clamp01(k * 1.3 - lane * 0.3);
    bead(
      painter,
      columnBead(foot, index, count, drop, seed),
      beadSize(seed, index),
      alpha * (0.45 + drop * 0.55),
    );
  }
}

/** The bloom's radius for `healedFor` health, px: 4, and 1 more per 18, at most 14. */
export function etherBloom(healedFor: number): number {
  return Math.min(BLOOM_MOST, BLOOM_FROM + healedFor / BLOOM_PER);
}

/**
 * The silver bloom on `chest`, `size` px: a heal the reserve pays for, with no
 * sky and no pour. `k` its beat: 0 closed, 1 open, gone by 2.
 */
export function silverBloom(
  painter: SignaturePainter,
  chest: Point,
  size: number,
  k: number,
): void {
  const r = size * Math.min(1, k);
  const alpha = k <= 1 ? 1 : Math.max(0, 2 - k);
  if (r <= 0 || alpha <= 0) {
    return;
  }
  painter.fillStyle(ETHER_HEM, 0.3 * alpha);
  painter.fillCircle(chest.x, chest.y, r * 1.08);
  painter.fillStyle(ETHER_SILVER, 0.5 * alpha);
  painter.fillCircle(chest.x, chest.y, r);
  painter.fillStyle(ETHER_CORE, 0.85 * alpha);
  painter.fillCircle(chest.x, chest.y, r * 0.45);
  painter.lineStyle(0.6, ETHER_HEM, 0.6 * alpha);
  painter.strokeCircle(chest.x, chest.y, r);
}

/**
 * A ring laid on the ground, or an arc of one when not `closed`: hem, step,
 * silver, as the glyph's outer ring and every flash.
 */
export function groundRing(
  painter: SignaturePainter,
  points: readonly Point[],
  width: number,
  alpha: number,
  closed = true,
): void {
  if (alpha <= 0) {
    return;
  }
  painter.lineStyle(width * 2, ETHER_HEM, 0.35 * alpha);
  painter.strokePoints(points, closed);
  painter.lineStyle(width * 1.3, ETHER_DEEP, 0.5 * alpha);
  painter.strokePoints(points, closed);
  painter.lineStyle(width, ETHER_SILVER, 0.95 * alpha);
  painter.strokePoints(points, closed);
}
