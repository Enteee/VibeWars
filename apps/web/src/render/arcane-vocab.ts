/**
 * The Arcane family's shapes (#5350, ADR-0070), ported from the study's
 * vocabulary (#5349, `scripts/assets/arcane-study-vocab.mjs`): the mind
 * under attack. Everything happens at the head, in the instant: a pane of
 * glass forms round it and shatters, a straight thread runs to it from the
 * caster's hand, Energy leaves it as motes. Later Arcane slices draw the
 * same glass from here.
 *
 * Prismatic violet and glass. The pink is forty degrees from foe red, so it
 * is only ever a stroke, never a fill, and nothing is blue. Every shape
 * keeps the plum outline, which is what carries lilac on snow and on the
 * heavenly cream.
 *
 * Every shape is pure: its beat and its seed say what it paints.
 */

import { noise } from "./meteor-shower.js";
import type { Point, SignaturePainter } from "./skill-signatures.js";
import { ellipse } from "./water-strikes.js";

/** The highlight on every pane, a sparkle, the core of a spark. */
export const ARCANE_GLASS = 0xf7ecff;
/** The see-through lilac of a pane, a shard, an echo. */
export const ARCANE_PANE = 0xd9a9ff;
/** A pane's inner frame, the glyph ring, the thread's squares. */
export const ARCANE_VIOLET = 0xb35fe0;
/** The prism frame of a pane, a shard's glint, a spark: strokes only, never a fill. */
export const ARCANE_PINK = 0xff8fd4;
/** The dark outline on every shape, so it reads on the palest floors. */
export const ARCANE_PLUM = 0x4e2466;
/** An Energy mote. */
export const ARCANE_MOTE = 0xe6c8ff;
/** The shard dust a shatter leaves at the feet. */
export const ARCANE_DUST = 0xb9a4cc;
/** Signet of Weariness' drops, and a spent seal. */
export const ARCANE_WEARY = 0xa99ab8;
/** A spent seal's edge and glyph. */
const SPENT_EDGE = 0x4a4650;
const SPENT_GLYPH = 0x5a5660;

/** A full turn, rad. */
const TURN = 2 * Math.PI;
/** How flat a ring round a head lies: its depth for its width. */
const RING_DEEP = 0.42;
/** How flat a mark on the ground lies. */
const GROUND_DEEP = 0.4;

/** `a` to `b`, `t` of the way. */
export function along(a: Point, b: Point, t: number): Point {
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
}

/** The unit way from `a` to `b`; east when they meet. */
function wayOf(a: Point, b: Point): Point {
  const length = Math.hypot(b.x - a.x, b.y - a.y);
  return length < 1e-6 ? { x: 1, y: 0 } : { x: (b.x - a.x) / length, y: (b.y - a.y) / length };
}

/** A parallelogram sheet round `at`: `width` by `height`, leaning by `tilt` of its height. */
function sheet(at: Point, width: number, height: number, tilt: number): Point[] {
  const across = width / 2;
  const up = height / 2;
  const lean = tilt * up;
  return [
    { x: at.x - across, y: at.y - up + lean },
    { x: at.x + across, y: at.y - up - lean },
    { x: at.x + across, y: at.y + up - lean },
    { x: at.x - across, y: at.y + up + lean },
  ];
}

/** A diamond round `at`, `across` wide and `tall` tall. */
function diamond(at: Point, across: number, tall: number): Point[] {
  return [
    { x: at.x, y: at.y - tall },
    { x: at.x + across, y: at.y },
    { x: at.x, y: at.y + tall },
    { x: at.x - across, y: at.y },
  ];
}

/** A line from `from` to `to`, `width` px in `colour`. */
function line(
  painter: SignaturePainter,
  from: Point,
  to: Point,
  width: number,
  colour: number,
  alpha: number,
): void {
  painter.lineStyle(width, colour, alpha);
  painter.lineBetween(from.x, from.y, to.x, to.y);
}

/**
 * Crack lines from `at` to the edge of a sheet `across` by `up` px round
 * it: each a white hairline over a plum one, kinked once.
 */
export function cracks(
  painter: SignaturePainter,
  at: Point,
  across: number,
  up: number,
  count: number,
  seed: number,
  alpha: number,
): void {
  for (let index = 0; index < count; index += 1) {
    const angle = (index / count) * TURN + noise(seed, 300 + index) * 0.6;
    const end = { x: at.x + Math.cos(angle) * across, y: at.y + Math.sin(angle) * up };
    const middle = along(at, end, 0.45 + noise(seed, 320 + index) * 0.2);
    const kink = { x: middle.x - Math.sin(angle) * 1.5, y: middle.y + Math.cos(angle) * 1.5 };
    for (const [width, colour, lineAlpha] of [
      [1.1, ARCANE_PLUM, 0.8],
      [0.5, ARCANE_GLASS, 0.95],
    ] as const) {
      line(painter, at, kink, width, colour, lineAlpha * alpha);
      line(painter, kink, end, width, colour, lineAlpha * alpha);
    }
  }
}

/**
 * A pane of glass round a head point: `width` px across, a touch taller,
 * leaning. One see-through lilac fill, then three frames round it, plum
 * outside, pink, violet inside, and a white highlight bar along its upper
 * left. `k` is its beat: from a sliver at 0 to whole at 1, cracked past 1,
 * more as it grows. `pink` false leaves the prism frame off (a weary pane).
 */
export function glassPane(
  painter: SignaturePainter,
  at: Point,
  width: number,
  k: number,
  alpha: number,
  seed: number,
  pink = true,
): void {
  if (k <= 0 || alpha <= 0) {
    return;
  }
  const scale = 0.3 + 0.7 * Math.min(k, 1);
  const across = width * scale;
  const tall = width * 1.15 * scale;
  painter.fillStyle(ARCANE_PANE, 0.38 * alpha);
  painter.fillPoints(sheet(at, across, tall, 0.22), true);
  const frames: readonly (readonly [number, number, number, number])[] = [
    [1, ARCANE_PLUM, 2.2, 0.9],
    ...(pink ? [[0.9, ARCANE_PINK, 1.1, 0.9] as const] : []),
    [0.78, ARCANE_VIOLET, 0.9, 0.7],
  ];
  for (const [share, colour, width, frameAlpha] of frames) {
    painter.lineStyle(width, colour, frameAlpha * alpha);
    painter.strokePoints(sheet(at, across * share, tall * share, 0.22), true);
  }
  const top = sheet(at, across * 0.5, tall * 0.5, 0.22);
  const [left, right] = [top[0], top[1]] as const;
  if (left !== undefined && right !== undefined) {
    line(
      painter,
      { x: left.x + (right.x - left.x) * 0.08, y: left.y + (right.y - left.y) * 0.08 - 0.5 },
      { x: left.x + (right.x - left.x) * 0.55, y: left.y + (right.y - left.y) * 0.55 - 0.5 },
      1.8,
      ARCANE_GLASS,
      0.9 * alpha,
    );
  }
  if (k > 1) {
    const count = Math.min(6, 2 + Math.floor((k - 1) * 8));
    cracks(painter, at, across / 2, tall / 2, count, seed, alpha);
  }
}

/** A four-point glass sparkle, `radius` px. */
export function sparkle(painter: SignaturePainter, at: Point, radius: number, alpha: number): void {
  const waist = radius * 0.28;
  painter.fillStyle(ARCANE_GLASS, alpha);
  painter.fillPoints(
    [
      { x: at.x, y: at.y - radius },
      { x: at.x + waist, y: at.y - waist },
      { x: at.x + radius, y: at.y },
      { x: at.x + waist, y: at.y + waist },
      { x: at.x, y: at.y + radius },
      { x: at.x - waist, y: at.y + waist },
      { x: at.x - radius, y: at.y },
      { x: at.x - waist, y: at.y - waist },
    ],
    true,
  );
}

/** A burnt mote: a pink four-point spark, crossed strokes over plum round a glass core. */
export function spark(painter: SignaturePainter, at: Point, radius: number, alpha: number): void {
  for (const [width, colour, lineAlpha] of [
    [2.4, ARCANE_PLUM, 0.5],
    [1.2, ARCANE_PINK, 0.95],
  ] as const) {
    line(
      painter,
      { x: at.x, y: at.y - radius },
      { x: at.x, y: at.y + radius },
      width,
      colour,
      lineAlpha * alpha,
    );
    line(
      painter,
      { x: at.x - radius, y: at.y },
      { x: at.x + radius, y: at.y },
      width,
      colour,
      lineAlpha * alpha,
    );
  }
  painter.fillStyle(ARCANE_GLASS, alpha);
  painter.fillCircle(at.x, at.y, radius * 0.3);
}

/** A shatter's flash: a stepped glass-white disc inside a thin pink ring. */
export function shatterFlash(
  painter: SignaturePainter,
  at: Point,
  radius: number,
  alpha: number,
): void {
  if (alpha <= 0) {
    return;
  }
  const dim = Math.min(1, alpha);
  painter.fillStyle(ARCANE_PANE, 0.25 * dim);
  painter.fillCircle(at.x, at.y, radius);
  painter.fillStyle(ARCANE_GLASS, 0.55 * dim);
  painter.fillCircle(at.x, at.y, radius * 0.62);
  painter.fillStyle(ARCANE_GLASS, 0.95 * dim);
  painter.fillCircle(at.x, at.y, radius * 0.3);
  painter.lineStyle(0.9, ARCANE_PINK, 0.8 * dim);
  painter.strokeCircle(at.x, at.y, radius);
}

/** One shard: a thin lilac triangle on a plum edge with a pink glint, its tip along `angle`. */
export function shard(
  painter: SignaturePainter,
  at: Point,
  angle: number,
  length: number,
  alpha: number,
): void {
  const width = length * 0.45;
  const ax = Math.cos(angle);
  const ay = Math.sin(angle);
  const tip = { x: at.x + ax * length, y: at.y + ay * length };
  const left = { x: at.x - ay * width, y: at.y + ax * width };
  const right = { x: at.x + ay * width, y: at.y - ax * width };
  painter.lineStyle(0.9, ARCANE_PLUM, 0.85 * alpha);
  painter.strokePoints([tip, left, right], true);
  painter.fillStyle(ARCANE_PANE, 0.85 * alpha);
  painter.fillTriangle(tip.x, tip.y, left.x, left.y, right.x, right.y);
  line(painter, tip, right, 1, ARCANE_PINK, 0.9 * alpha);
}

/**
 * The shatter: `count` shards flying out of `at`, `reach` px out at k 1
 * and falling past it, with the flash at its heart while it bursts. One in
 * three carries a sparkle. `alpha` fades the lot.
 */
export function paneShatter(
  painter: SignaturePainter,
  at: Point,
  reach: number,
  count: number,
  k: number,
  alpha: number,
  seed: number,
): void {
  if (k <= 0 || alpha <= 0) {
    return;
  }
  if (k <= 1.1) {
    shatterFlash(painter, at, reach * 0.55, alpha * (1.1 - k) * 4);
  }
  for (let index = 0; index < count; index += 1) {
    const angle = (index / count) * TURN + (noise(seed, 400 + index) - 0.5) * 0.5;
    const out = reach * (0.7 + noise(seed, 420 + index) * 0.5) * k;
    const fall = reach * 0.6 * Math.max(0, k - 0.6) ** 2;
    const centre = {
      x: at.x + Math.cos(angle) * out,
      y: at.y + Math.sin(angle) * out * 0.7 + fall,
    };
    const length = (4 + noise(seed, 440 + index) * 5) * (1.1 - 0.3 * Math.min(k, 1.5));
    const spin = angle + (noise(seed, 460 + index) - 0.5) * 1.2 + k * 0.4;
    shard(painter, centre, spin, length, alpha);
    if (index % 3 === 0) {
      sparkle(
        painter,
        along(
          centre,
          { x: centre.x + Math.cos(spin) * length, y: centre.y + Math.sin(spin) * length },
          0.5,
        ),
        2.2,
        0.9 * alpha,
      );
    }
  }
}

/** The dust a shatter leaves at the feet: a faint lilac ellipse of specks, `radius` px. */
export function shardDust(
  painter: SignaturePainter,
  feet: Point,
  radius: number,
  alpha: number,
  seed: number,
): void {
  if (alpha <= 0) {
    return;
  }
  painter.fillStyle(ARCANE_DUST, 0.14 * alpha);
  painter.fillPoints(ellipse(feet, radius, GROUND_DEEP), true);
  painter.fillStyle(ARCANE_DUST, 0.6 * alpha);
  for (let index = 0; index < 9; index += 1) {
    const angle = noise(seed, 500 + index) * TURN;
    const out = Math.sqrt(noise(seed, 520 + index)) * radius;
    painter.fillCircle(
      feet.x + Math.cos(angle) * out,
      feet.y + Math.sin(angle) * out * GROUND_DEEP,
      0.7,
    );
  }
}

/**
 * The glyph ring round a head: a flat ellipse `radius` px wide, violet
 * over plum, with five small diamond glyphs turned by `phase`; `k` grows
 * it in. It is whole and round the head; the #3191 hex halo is a broken
 * hexagon above it.
 */
export function glyphRing(
  painter: SignaturePainter,
  at: Point,
  radius: number,
  k: number,
  alpha: number,
  phase: number,
): void {
  if (k <= 0 || alpha <= 0) {
    return;
  }
  const across = radius * (0.4 + 0.6 * Math.min(k, 1));
  const ring = ellipse(at, across, RING_DEEP);
  painter.lineStyle(3, ARCANE_PLUM, 0.75 * alpha);
  painter.strokePoints(ring, true);
  painter.lineStyle(1.5, ARCANE_VIOLET, 0.95 * alpha);
  painter.strokePoints(ring, true);
  for (let index = 0; index < 5; index += 1) {
    const angle = (index / 5) * TURN + phase;
    const glyph = {
      x: at.x + Math.cos(angle) * across,
      y: at.y + Math.sin(angle) * across * RING_DEEP,
    };
    const front = Math.sin(angle) > -0.2;
    painter.fillStyle(front ? ARCANE_GLASS : ARCANE_PANE, (front ? 0.95 : 0.6) * alpha);
    painter.fillPoints(diamond(glyph, 2.1, 3.4), true);
  }
}

/** The cast at the caster's hand: a small upright glyph ring and a glass glint in it. */
export function handRing(painter: SignaturePainter, hand: Point, alpha: number): void {
  if (alpha <= 0) {
    return;
  }
  const ring = ellipse(hand, 4.6, 6.2 / 4.6);
  painter.lineStyle(2.2, ARCANE_PLUM, 0.75 * alpha);
  painter.strokePoints(ring, true);
  painter.lineStyle(1.2, ARCANE_VIOLET, 0.95 * alpha);
  painter.strokePoints(ring, true);
  painter.fillStyle(ARCANE_GLASS, 0.95 * alpha);
  painter.fillCircle(hand.x, hand.y, 1.9);
}

/**
 * A signet's seal: a square of glass `size` px on a plum edge with a
 * violet diamond glyph. `spent` draws it grey, a seal that disabled its
 * caster's skills.
 */
export function seal(
  painter: SignaturePainter,
  at: Point,
  size: number,
  alpha: number,
  spent = false,
): void {
  if (alpha <= 0) {
    return;
  }
  painter.fillStyle(spent ? SPENT_EDGE : ARCANE_PLUM, 0.9 * alpha);
  painter.fillPoints(sheet(at, size, size, 0), true);
  painter.fillStyle(spent ? ARCANE_WEARY : ARCANE_PANE, 0.9 * alpha);
  painter.fillPoints(sheet(at, size * 0.8, size * 0.8, 0), true);
  painter.fillStyle(spent ? SPENT_GLYPH : ARCANE_VIOLET, 0.95 * alpha);
  painter.fillPoints(diamond(at, size * 0.25, size * 0.25), true);
  if (!spent) {
    painter.fillStyle(ARCANE_GLASS, 0.95 * alpha);
    painter.fillCircle(at.x - size * 0.18, at.y - size * 0.18, 0.8);
  }
}

/**
 * The thread of thought, instant: a dead straight double hairline from a
 * hand or a seal toward a head, glass over plum, with three violet squares
 * along it. `reach` 0..1 draws it on from `from`. Straight on purpose: Air's
 * fork is jagged.
 */
export function mindThread(
  painter: SignaturePainter,
  from: Point,
  to: Point,
  reach: number,
  alpha: number,
  width = 1,
): void {
  if (reach <= 0 || alpha <= 0) {
    return;
  }
  const way = wayOf(from, to);
  const side = { x: -way.y * 0.5 * width, y: way.x * 0.5 * width };
  const start = { x: from.x + way.x * 2, y: from.y + way.y * 2 };
  const end = along(start, { x: to.x - way.x * 3, y: to.y - way.y * 3 }, reach);
  line(painter, start, end, 1.6 * width, ARCANE_PLUM, 0.75 * alpha);
  for (const sign of [1, -1]) {
    line(
      painter,
      { x: start.x + side.x * sign, y: start.y + side.y * sign },
      { x: end.x + side.x * sign, y: end.y + side.y * sign },
      0.45 * width,
      ARCANE_GLASS,
      0.95 * alpha,
    );
  }
  painter.fillStyle(ARCANE_VIOLET, 0.95 * alpha);
  for (const t of [0.3, 0.55, 0.8]) {
    if (t <= reach) {
      painter.fillPoints(sheet(along(start, end, t / reach), 1.6, 1.6, 0), true);
    }
  }
}

/** One Energy mote: a small glass square on plum with a glint. */
export function mote(painter: SignaturePainter, at: Point, alpha: number): void {
  painter.fillStyle(ARCANE_PLUM, 0.7 * alpha);
  painter.fillPoints(sheet(at, 2.8, 2.8, 0), true);
  painter.fillStyle(ARCANE_MOTE, 0.95 * alpha);
  painter.fillPoints(sheet(at, 2, 2, 0), true);
  painter.fillStyle(ARCANE_GLASS, 0.95 * alpha);
  painter.fillCircle(at.x - 0.5, at.y - 0.5, 0.5);
}

/** Where the `index`th of `count` motes stands, `k` up its column over `head`. */
function moteAt(head: Point, index: number, count: number, k: number, seed: number): Point {
  const lift = (index / Math.max(1, count - 1)) * 24 * k + noise(seed, 600 + index) * 2;
  const sway = (noise(seed, 620 + index) - 0.5) * 6 * (0.4 + k);
  return { x: head.x + sway, y: head.y - 4 - lift };
}

/**
 * Energy as motes, the family's one reading of it: rising out of `head`
 * `k` up their column is Energy lost; with `inward`, the same column falls
 * into the head, Energy gained.
 */
export function arcaneMotes(
  painter: SignaturePainter,
  head: Point,
  count: number,
  k: number,
  alpha: number,
  seed: number,
  inward = false,
): void {
  if (alpha <= 0) {
    return;
  }
  for (let index = 0; index < count; index += 1) {
    const rising = moteAt(head, index, count, inward ? 1 - k : k, seed);
    mote(painter, rising, alpha);
  }
}

/** The burn: the column's motes become pink sparks where they stood, the highest the smallest. */
export function moteBurn(
  painter: SignaturePainter,
  head: Point,
  count: number,
  alpha: number,
  seed: number,
): void {
  if (alpha <= 0) {
    return;
  }
  for (let index = 0; index < count; index += 1) {
    const at = moteAt(head, index, count, 1, seed);
    spark(
      painter,
      { x: at.x + (noise(seed, 640 + index) - 0.5) * 3, y: at.y },
      3.8 - (index / count) * 1.4,
      alpha,
    );
  }
}

/** Weariness: grey-lilac drops sagging `k` down round a head, motes that never burn. */
export function sag(
  painter: SignaturePainter,
  head: Point,
  count: number,
  k: number,
  alpha: number,
  seed: number,
): void {
  if (alpha <= 0) {
    return;
  }
  for (let index = 0; index < count; index += 1) {
    const angle = (index / count) * TURN + noise(seed, 700 + index) * 0.5;
    const drop = {
      x: head.x + Math.cos(angle) * 10,
      y: head.y + 2 + Math.abs(Math.sin(angle)) * 8 + noise(seed, 720 + index) * 4 + 10 * k,
    };
    const shape = [
      { x: drop.x, y: drop.y - 2.6 },
      { x: drop.x + 1.6, y: drop.y + 1 },
      { x: drop.x, y: drop.y + 3 },
      { x: drop.x - 1.6, y: drop.y + 1 },
    ];
    painter.fillStyle(ARCANE_WEARY, 0.9 * alpha);
    painter.fillPoints(shape, true);
    painter.lineStyle(0.8, ARCANE_PLUM, 0.8 * alpha);
    painter.strokePoints(shape, true);
  }
}

/**
 * The echo, how damage spreads: two or three ghosts of the struck body at
 * `feet` stepping `k` of the way toward each neighbour, lilac open rings
 * with a faint head, each fainter than the last.
 */
export function echo(
  painter: SignaturePainter,
  feet: Point,
  tall: number,
  to: readonly Point[],
  k: number,
  alpha: number,
): void {
  if (alpha <= 0) {
    return;
  }
  const steps = to.length > 1 ? 2 : 3;
  for (const neighbour of to) {
    for (let step = 0; step < steps; step += 1) {
      const t = (0.25 + step * 0.25) * Math.min(k, 1.2);
      if (t <= 0 || t > 0.95) {
        continue;
      }
      const at = along(feet, neighbour, t);
      const ghost = (0.75 - step * 0.18) * alpha * (1 - 0.5 * Math.max(0, k - 1));
      const radius = 12 * (0.95 - step * 0.08);
      const middle = { x: at.x, y: at.y - tall * 0.5 };
      painter.lineStyle(2.4, ARCANE_PLUM, 0.6 * ghost);
      painter.strokeCircle(middle.x, middle.y, radius);
      painter.lineStyle(1.2, ARCANE_PANE, ghost);
      painter.strokeCircle(middle.x, middle.y, radius);
      painter.fillStyle(ARCANE_PANE, 0.6 * ghost);
      painter.fillCircle(at.x, at.y - tall * 0.95, 4.5);
    }
  }
}

/** The shout, Cry of Frustration's instant: `count` small panes on a ring `radius` px round a head. */
export function shoutPanes(
  painter: SignaturePainter,
  at: Point,
  radius: number,
  count: number,
  alpha: number,
): void {
  if (radius <= 0 || alpha <= 0) {
    return;
  }
  const ring = ellipse(at, radius, GROUND_DEEP);
  painter.lineStyle(1.4, ARCANE_PLUM, 0.5 * alpha);
  painter.strokePoints(ring, true);
  painter.lineStyle(0.7, ARCANE_PINK, 0.8 * alpha);
  painter.strokePoints(ring, true);
  for (let index = 0; index < count; index += 1) {
    const angle = (index / count) * TURN + 0.3;
    const centre = {
      x: at.x + Math.cos(angle) * radius,
      y: at.y + Math.sin(angle) * radius * GROUND_DEEP,
    };
    const tilt = Math.cos(angle) * 0.5;
    painter.fillStyle(ARCANE_PLUM, 0.85 * alpha);
    painter.fillPoints(sheet(centre, 5, 7, tilt), true);
    painter.fillStyle(ARCANE_PANE, 0.9 * alpha);
    painter.fillPoints(sheet(centre, 3.5, 4.9, tilt), true);
  }
}

/**
 * The snap, the interrupt mark: the cast glow at a foe's `hand` gone grey,
 * with two pink hairlines crossed over it on plum. `grey` past its beat:
 * the cross dims to the plum alone.
 */
export function snap(painter: SignaturePainter, hand: Point, alpha: number, grey = false): void {
  if (alpha <= 0) {
    return;
  }
  painter.fillStyle(ARCANE_WEARY, 0.35 * alpha);
  painter.fillCircle(hand.x, hand.y, 3.4);
  painter.fillStyle(ARCANE_WEARY, 0.8 * alpha);
  painter.fillCircle(hand.x, hand.y, 1.6);
  const arm = 5;
  for (const [width, colour, lineAlpha] of grey
    ? ([[1.6, ARCANE_PLUM, 0.6]] as const)
    : ([
        [2.2, ARCANE_PLUM, 0.8],
        [1, ARCANE_PINK, 1],
      ] as const)) {
    line(
      painter,
      { x: hand.x - arm, y: hand.y - arm },
      { x: hand.x + arm, y: hand.y + arm },
      width,
      colour,
      lineAlpha * alpha,
    );
    line(
      painter,
      { x: hand.x - arm, y: hand.y + arm },
      { x: hand.x + arm, y: hand.y - arm },
      width,
      colour,
      lineAlpha * alpha,
    );
  }
}

/** A broken glass hexagon over a head, the hex a shatter tears off: past `k` 1 it cracks. */
export function hexPane(
  painter: SignaturePainter,
  at: Point,
  radius: number,
  k: number,
  alpha: number,
  seed: number,
): void {
  if (k <= 0 || alpha <= 0) {
    return;
  }
  const across = radius * (0.4 + 0.6 * Math.min(k, 1));
  const corners = Array.from({ length: 6 }, (_, index) => {
    const angle = (index / 6) * TURN + TURN / 12;
    return { x: at.x + Math.cos(angle) * across, y: at.y + Math.sin(angle) * across * 0.5 };
  });
  painter.fillStyle(ARCANE_PANE, 0.38 * alpha);
  painter.fillPoints(corners, true);
  for (const [width, colour, edgeAlpha] of [
    [2.2, ARCANE_PLUM, 0.9],
    [1, ARCANE_VIOLET, 0.9],
  ] as const) {
    // Broken: one side of six is never drawn.
    painter.lineStyle(width, colour, edgeAlpha * alpha);
    painter.strokePoints(corners, false);
  }
  if (k > 1) {
    cracks(
      painter,
      at,
      across,
      across * 0.5,
      Math.min(6, 2 + Math.floor((k - 1) * 8)),
      seed,
      alpha,
    );
  }
}
