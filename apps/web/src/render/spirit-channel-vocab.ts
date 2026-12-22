/**
 * The Spirit channel vocabulary (#5635, ADR-0070): Channeling board F's
 * shapes, after `docs/art/5273-spirit-channel-study.md` § Family language,
 * ported from `scripts/assets/spirit-channel-vocab.mjs` at one study unit
 * to the world px, on top of boards A to E's kits (unchanged). Board F adds
 * one idea: Channeling's hurt is board A's shard, and it lands only where
 * the message names a foe.
 *
 * - **The shard**: in the air board A's shot, the ash dart with the core
 *   head, carried level (`flight`); at the land one splinter of ash 9 u
 *   long standing in the foe's near rim, 2 u under the body centre, a dark
 *   under-stroke, the core on its leading 5 u, a puff of ash off it
 *   (`shardIn`). Straight, single and grey: never a jagged line.
 * - **The drink** (Bloodsong): the shard, and three flakes pulled out of
 *   the foe back toward the shooter.
 * - **The pinch** (Agony): two shards close on the foe's chest from both
 *   sides and meet in a core point. No flight: a holder does not throw.
 * - **The blown lid** (Destruction): board C's lid thrown off the urn and
 *   a puff out of the mouth; the shards fly level from the mouth.
 * - **The turn** (Gaze of Fury): the old spirit's mark knocked off its
 *   chest, thrown and falling to its feet, turning as it goes.
 * - **The gather** (Signet of Spirits): ash drawn in from a full ring round
 *   the caster to the reaching hand, a core point forming there.
 *
 * Nothing reaches a body's health bar line (`at.y - tall - 8`): heights are
 * fractions of the body's `tall` and every look is held under the line
 * (`underBar`) as the last guard. No amount drives any of it. Board F's
 * weapon spells (7F2) import the shard and the flight and add their riders
 * here.
 */

import { type Rnd, TURN } from "./dark-strikes.js";
import { clamp01 } from "./fire-signatures.js";
import type { Point, SignaturePainter } from "./skill-signatures.js";
import { CAST_CORE, castHand } from "./spirit-heal-vocab.js";
import { lidUrn, underBar } from "./spirit-mend-vocab.js";
import {
  along,
  ASH,
  ASH_DARK,
  ASH_PALE,
  ashDrift,
  dir,
  flake,
  LID_SEAT,
  paintMark,
  SPIRIT_CORE,
  type SpiritMark,
  step,
} from "./spirit-vocab.js";

/** How far under the body centre the shard stands, px: under the chest, far under the line. */
export const SHARD_DROP = 2;
/** The shard's length at the land, px, and its width. */
export const SHARD_LEN = 9;
export const SHARD_W = 1.9;
/** The share of the shard's tip under the body centre, of its radius: the near rim. */
const SHARD_RIM = 0.45;
/** Where a body's centre sits, a share of its `tall` over its feet: the land's chest. */
export const CENTRE_AT = 0.55;
/** How far over the body centre the pinch closes, px. */
const PINCH_UP = 6;
/** The top of Agony's pinch over the body centre, px: its tails' height and the core point's radius. */
export const PINCH_TOP = PINCH_UP + 1.5 + 1.2;
/** Each of the pinch's shards, px long; the gap they close to, and how much wider they open. */
export const PINCH_LEN = 7;
const PINCH_GAP = 4;
const PINCH_OPEN = 8;
/** The gather's ring round the caster, px across and high, and how high over the feet it is centred. */
export const GATHER_RX = 34;
export const GATHER_RY = 20;
const GATHER_MID = 4;
/** How far the knocked mark is thrown back, px, how high it arcs, and where it lies under the feet. */
export const TURN_THROW = 14;
const TURN_ARC = 6;
const TURN_REST = 3;
/** How far the knocked mark turns as it falls, radians: 120 degrees. */
const TURN_SPIN = (120 * Math.PI) / 180;

function perp(d: Point): Point {
  return { x: -d.y, y: d.x };
}

/** A body a shard, a drink or a pinch draws on: its feet, how tall it stands, its radius, px. */
export interface ChannelBody {
  readonly at: Point;
  readonly tall: number;
  readonly radius: number;
}

/** The body centre of `body`, `SHARD_DROP` under it: where the shard stands. */
function shardCentre({ at, tall }: ChannelBody): Point {
  return { x: at.x, y: at.y - tall * CENTRE_AT + SHARD_DROP };
}

/** Where a shard thrown from `from` stands its tip in `body`: the near rim. */
export function shardTip(body: ChannelBody, from: Point): Point {
  const c = shardCentre(body);
  return step(c, dir(from, c), -body.radius * SHARD_RIM);
}

// --- The shard --------------------------------------------------------------------

/**
 * The shard standing in `body`, thrown from `from` (the study's `shardIn`):
 * one splinter of ash with a core edge in the near rim and a puff of ash
 * off it, board A's `secondShard` once, at the middle. `lit` false gives
 * the edge the pale ash in place of the core. Held under the body's line.
 */
export function shardIn(
  painter: SignaturePainter,
  body: ChannelBody,
  from: Point,
  rnd: Rnd,
  options: { readonly lit?: boolean; readonly alpha?: number } = {},
): void {
  const alpha = options.alpha ?? 1;
  const held = underBar(painter, body.at, body.tall);
  const d = dir(from, shardCentre(body));
  const tip = shardTip(body, from);
  const tail = step(tip, d, -SHARD_LEN);
  const edge = step(tip, d, -5);
  held.lineStyle(SHARD_W + 0.8, ASH_DARK, 0.8 * alpha);
  held.lineBetween(tail.x, tail.y, tip.x, tip.y);
  held.lineStyle(SHARD_W, ASH, 0.95 * alpha);
  held.lineBetween(tail.x, tail.y, tip.x, tip.y);
  held.lineStyle(0.9, options.lit === false ? ASH_PALE : SPIRIT_CORE, 0.95 * alpha);
  held.lineBetween(edge.x, edge.y, tip.x, tip.y);
  ashDrift(held, step(tip, d, -2), 3, { x: -d.x * 0.4, y: -1 }, 0.4, rnd, 0.8 * alpha);
}

/**
 * A level flight (the study's `flight`): board A's shot, the ash dart with
 * the core head, `t` 0..1 of the way from `from` to the rim of `to`, where
 * its shard will stand. Destruction's shards fly with it, and Splinter's.
 * Held under `to`'s line: a flight from behind the foe never crosses its bar.
 */
export function flight(
  painter: SignaturePainter,
  from: Point,
  to: ChannelBody,
  t: number,
  alpha = 1,
): void {
  const held = underBar(painter, to.at, to.tall);
  const end = shardTip(to, from);
  const p = along(from, end, clamp01(t));
  const d = dir(from, end);
  const tail = step(p, d, -7);
  const pale = step(p, d, -4);
  held.lineStyle(1.6, ASH, 0.7 * alpha);
  held.lineBetween(tail.x, tail.y, p.x, p.y);
  held.lineStyle(0.9, ASH_PALE, 0.8 * alpha);
  held.lineBetween(pale.x, pale.y, p.x, p.y);
  held.fillStyle(SPIRIT_CORE, 0.95 * alpha);
  held.fillCircle(p.x, p.y, 1.8);
}

// --- The drink ----------------------------------------------------------------------

/**
 * Bloodsong's drink at `body` (the study's `drink`): the shard in, thrown
 * from `from`, and three flakes pulled out of the foe back toward it, `k`
 * 0..1 how far they have come. Keyed on `life-stolen`; the steal back to
 * the spirit (board C's) is the caller's, on the spirit's heal.
 */
export function drink(
  painter: SignaturePainter,
  body: ChannelBody,
  from: Point,
  k: number,
  rnd: Rnd,
  alpha = 1,
): void {
  shardIn(painter, body, from, rnd, { alpha });
  const held = underBar(painter, body.at, body.tall);
  const c = shardCentre(body);
  const d = dir(c, from);
  const side = perp(d);
  const out = clamp01(k);
  for (let index = 0; index < 3; index += 1) {
    const p = step(
      step(c, d, body.radius * 0.4 + (3 + 6 * out) * (index + 1) * 0.5),
      side,
      (index - 1) * 2.6,
    );
    flake(held, p, 1.5, rnd, 0.9 * (1 - out * 0.3) * alpha);
  }
}

// --- The pinch ----------------------------------------------------------------------

/**
 * Agony's pinch on `body` (the study's `pinch`): two shards close on the
 * chest from both sides, a core point where they meet. `k` 0 open, 1 shut.
 * No flight. Keyed on `healthLost`. Held under the body's line.
 */
export function pinch(
  painter: SignaturePainter,
  body: ChannelBody,
  k: number,
  rnd: Rnd,
  alpha = 1,
): void {
  const held = underBar(painter, body.at, body.tall);
  const shut = clamp01(k);
  const c = { x: body.at.x, y: body.at.y - body.tall * CENTRE_AT - PINCH_UP };
  const gap = PINCH_GAP + PINCH_OPEN * (1 - shut);
  for (const sx of [-1, 1]) {
    const tip = { x: c.x + sx * gap * 0.5, y: c.y };
    const tail = { x: tip.x + sx * PINCH_LEN, y: tip.y - 1.5 };
    const edge = along(tail, tip, 0.5);
    held.lineStyle(2.4, ASH_DARK, 0.8 * alpha);
    held.lineBetween(tail.x, tail.y, tip.x, tip.y);
    held.lineStyle(1.6, ASH, 0.95 * alpha);
    held.lineBetween(tail.x, tail.y, tip.x, tip.y);
    held.lineStyle(0.7, ASH_PALE, 0.9 * alpha);
    held.lineBetween(edge.x, edge.y, tip.x, tip.y);
  }
  if (shut >= 0.95) {
    held.fillStyle(SPIRIT_CORE, 0.4 * alpha);
    held.fillCircle(c.x, c.y, 2.6);
    held.fillStyle(SPIRIT_CORE, 0.95 * alpha);
    held.fillCircle(c.x, c.y, 1.2);
  }
  ashDrift(held, c, 2, { x: 0, y: -1 }, 0.3 * shut, rnd, 0.7 * alpha);
}

// --- The blown lid -------------------------------------------------------------------

/** The mouth of the urn at `b`, under its lid: where Destruction's puff and shards come out. */
export function urnMouth(b: Point): Point {
  return { x: b.x, y: b.y - LID_SEAT };
}

/**
 * Destruction's end at `b` (the study's `lidBlown`, its lid half): board
 * C's lidded urn, its lid thrown off toward `d` and a puff out of the
 * mouth, `t` 0 shut to 1 blown. The urn stands on a spirit `tall` px high.
 * `still` lays the lid off with no puff: reduced motion. The shards out of
 * the mouth are the burst message's, drawn with `flight` and `shardIn`.
 */
export function lidBlown(
  painter: SignaturePainter,
  b: Point,
  d: Point,
  tall: number,
  t: number,
  rnd: Rnd,
  alpha = 1,
  still = false,
): void {
  const k = still ? 1 : clamp01(t);
  const lift = clamp01(k * 2.2);
  lidUrn(painter, b, lift, d, tall, alpha);
  if (still) {
    return;
  }
  const held = underBar(painter, b, tall);
  const mouth = urnMouth(b);
  ashDrift(held, mouth, 6, { x: 0, y: -1 }, clamp01(k * 1.5), rnd, 0.9 * alpha);
  if (lift > 0) {
    held.fillStyle(SPIRIT_CORE, 0.35 * (1 - k * 0.5) * alpha);
    held.fillCircle(mouth.x, mouth.y, 3.2 * lift);
  }
}

// --- The turn ------------------------------------------------------------------------

/** `painter` turned by `angle` radians about `c`: the knocked mark tumbles whole. */
export function turnedAbout(painter: SignaturePainter, c: Point, angle: number): SignaturePainter {
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const turned = (x: number, y: number): Point => ({
    x: c.x + (x - c.x) * cos - (y - c.y) * sin,
    y: c.y + (x - c.x) * sin + (y - c.y) * cos,
  });
  const all = (points: readonly Point[]): Point[] => points.map((p) => turned(p.x, p.y));
  return {
    fillStyle: (colour, alpha) => painter.fillStyle(colour, alpha),
    lineStyle: (width, colour, alpha) => painter.lineStyle(width, colour, alpha),
    fillCircle: (x, y, r) => {
      const p = turned(x, y);
      return painter.fillCircle(p.x, p.y, r);
    },
    strokeCircle: (x, y, r) => {
      const p = turned(x, y);
      return painter.strokeCircle(p.x, p.y, r);
    },
    fillPoints: (points, close) => painter.fillPoints(all(points), close),
    strokePoints: (points, close) => painter.strokePoints(all(points), close),
    fillTriangle: (x0, y0, x1, y1, x2, y2) => {
      const [a, b, e] = all([
        { x: x0, y: y0 },
        { x: x1, y: y1 },
        { x: x2, y: y2 },
      ]);
      return a === undefined || b === undefined || e === undefined
        ? undefined
        : painter.fillTriangle(a.x, a.y, b.x, b.y, e.x, e.y);
    },
    lineBetween: (x0, y0, x1, y1) => {
      const a = turned(x0, y0);
      const b = turned(x1, y1);
      return painter.lineBetween(a.x, a.y, b.x, b.y);
    },
  };
}

/** Where the knocked mark is at `fall` 0..1, off the chest `chest` of a body at `feet` facing `d`. */
export function knockedAt(chest: Point, feet: Point, d: Point, fall: number): Point {
  const f = clamp01(fall);
  return {
    x: chest.x - d.x * TURN_THROW * f,
    y: chest.y + (feet.y + TURN_REST - chest.y) * f * f - TURN_ARC * Math.sin(f * Math.PI),
  };
}

/**
 * Gaze of Fury's turn (the study's `turn`, its old half): the old spirit's
 * `mark` knocked off its chest `chest`, thrown back from its facing `d`
 * and falling to its feet `feet`, turning as it goes, `fall` 0 on the
 * chest to 1 lying at the feet. The old figure thins and Fury condenses by
 * the scene's own wind and arrival. Held under the line of a body `tall`
 * px high.
 */
export function turn(
  painter: SignaturePainter,
  mark: SpiritMark,
  feet: Point,
  chest: Point,
  tall: number,
  d: Point,
  fall: number,
  alpha = 1,
): void {
  const p = knockedAt(chest, feet, d, fall);
  const held = underBar(painter, feet, tall);
  paintMark(turnedAbout(held, p, TURN_SPIN * clamp01(fall)), mark, p, false, alpha);
}

// --- The gather ----------------------------------------------------------------------

/**
 * Signet of Spirits' gather on a caster at `feet`, `tall` px high,
 * reaching along `d` (the study's `gather`): ash drawn in from a full ring
 * round the body to 7E1's reaching hand, the core point forming there over
 * the last 0.3. `t` 0 the ring, 1 in. Keyed on `energy`. Held under the
 * caster's line.
 */
export function gather(
  painter: SignaturePainter,
  feet: Point,
  tall: number,
  d: Point,
  t: number,
  rnd: Rnd,
  alpha = 1,
): void {
  const held = underBar(painter, feet, tall);
  const h = castHand(feet, tall, d);
  const mid = { x: feet.x, y: feet.y - GATHER_MID };
  const count = 10;
  for (let index = 0; index < count; index += 1) {
    const angle = (index / count) * TURN + 0.3;
    const p0 = {
      x: mid.x + Math.cos(angle) * GATHER_RX,
      y: mid.y + Math.sin(angle) * GATHER_RY,
    };
    const k = clamp01(t * (0.8 + (index % 3) * 0.15));
    const p = along(p0, h, k * 0.9);
    flake(held, p, 1.6 + (1 - k) * 0.6, rnd, 0.9 * alpha);
    if (k < 0.85) {
      const q = along(p, h, 0.18);
      held.lineStyle(0.7, ASH, 0.5 * alpha);
      held.lineBetween(p.x, p.y, q.x, q.y);
    }
  }
  if (t > 0.7) {
    gatherPoint(painter, feet, tall, d, (t - 0.7) / 0.3, alpha);
  }
}

/**
 * The gather's core point in the reaching hand of a caster at `feet`,
 * `tall` px high, reaching along `d`, `k` 0..1 formed: the reduced-motion
 * still. It needs no hold: 7E1's hand is clamped under the line by the
 * point and a clearance.
 */
export function gatherPoint(
  painter: SignaturePainter,
  feet: Point,
  tall: number,
  d: Point,
  k: number,
  alpha = 1,
): void {
  const h = castHand(feet, tall, d);
  const formed = clamp01(k);
  painter.fillStyle(SPIRIT_CORE, 0.45 * alpha);
  painter.fillCircle(h.x, h.y, CAST_CORE * formed);
  painter.fillStyle(SPIRIT_CORE, 0.95 * alpha);
  painter.fillCircle(h.x, h.y, 1.5 * formed);
}
