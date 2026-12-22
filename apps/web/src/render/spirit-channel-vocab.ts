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
 * (`underBar`) as the last guard. No amount drives any of it.
 *
 * Board F's weapon spells (#5636) add their riders on 7B1's kit: one
 * plain band along the blade, the two-link cuff with a tag naming the
 * skill (`riderTag`, `riderCuff`, `riderBand`, `wornRider`), board B's
 * settle and shed (`settleRider`, `shedRider`), Aggression's coil round
 * the caster's own wrist (`wristWrap`), Splinter's shard from the
 * bearer's side (`splinter`) and the cut, one link shut on a foe's hand
 * (`cut`).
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
  ashGather,
  chain,
  dir,
  flake,
  IRON,
  LID_SEAT,
  paintMark,
  SPIRIT_CORE,
  type SpiritMark,
  step,
} from "./spirit-vocab.js";
import {
  cuffAt,
  type CuffLook,
  paintLinks,
  TAG_DISC,
  TAG_SCALE,
  tagLink,
  underLine,
} from "./spirit-weapon-vocab.js";
import { turn as rotate } from "./steel-vocab.js";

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

// --- The riders: six weapon spells (#5636) ------------------------------------------

/** The six weapon spells of board F. */
export type Rider = "aggression" | "splinter" | "warmongers" | "wailing" | "nightmare" | "fury";

/** The six, the links in their cuff and the tag each hangs: the study's `RIDERS`. */
export const RIDERS: Readonly<Record<Rider, { readonly links: number; readonly mark: string }>> = {
  aggression: { links: 2, mark: "the spur" },
  splinter: { links: 2, mark: "the fan" },
  warmongers: { links: 2, mark: "the stop" },
  wailing: { links: 2, mark: "the cry" },
  nightmare: { links: 2, mark: "the crescent" },
  fury: { links: 2, mark: "the rising bars" },
};

/**
 * How far under a body's line the tag's centre stays at least, px: its
 * disc's top 0.6 px under the line, 7B1's clamp (`tagAt`). Unheld, the tag
 * would cross by 2.45 px on a body facing up and left.
 */
export const TAG_CEIL = TAG_DISC * TAG_SCALE + 0.6;
/** How far Aggression's coil reaches from its centre, px: the side swing, the drop, the link. */
export const WRAP_REACH = 4.8 + 1 + 1.3 + 3.45;
/** How far under a body's line the coil's centre stays at least, px: its links 0.5 px under. */
export const WRAP_CEIL = WRAP_REACH + 0.5;
/** The cut's flash round the hand, px: its centre stays this far under the line. */
export const CUT_GLOW = 4.6;

/** An ellipse's outline round `c`, upright, as points. */
function oval(c: Point, rx: number, ry: number, count = 10): Point[] {
  return Array.from({ length: count }, (_, index) => {
    const a = (index / count) * TURN;
    return { x: c.x + Math.cos(a) * rx, y: c.y + Math.sin(a) * ry };
  });
}

/**
 * The tag of `kind` at `p` (the study's `riderTag`): board B's grammar, a
 * 5 u iron glyph on the 3.6 u ash disc, `k` its size. `lit` spends the
 * core on the one beat its payoff really happened.
 */
export function riderTag(
  painter: SignaturePainter,
  kind: Rider,
  p: Point,
  k = 1,
  lit = false,
  alpha = 1,
): void {
  const g = (n: number): number => n * k;
  const at = (x: number, y: number): Point => ({ x: p.x + g(x), y: p.y + g(y) });
  const ink = lit ? SPIRIT_CORE : IRON;
  const stroke = (points: Point[], width = 1.2): void => {
    painter.lineStyle(g(width), ink, alpha);
    painter.strokePoints(points, false);
  };
  painter.fillStyle(ASH, 0.9 * alpha);
  painter.fillCircle(p.x, p.y, g(TAG_DISC));
  painter.fillStyle(ASH_DARK, 0.5 * alpha);
  painter.fillCircle(p.x + g(0.5), p.y + g(0.5), g(3.2));
  switch (kind) {
    case "aggression": // the spur: two chevrons forward
      stroke([at(-2.4, -2), at(-0.6, 0), at(-2.4, 2)]);
      stroke([at(0.2, -2), at(2, 0), at(0.2, 2)]);
      break;
    case "splinter": // the fan: three shards out of one point
      for (const angle of [-0.65, 0, 0.65]) {
        stroke([at(0, 2.2), at(Math.sin(angle) * 4.4, 2.2 - Math.cos(angle) * 4.4)], 1);
      }
      break;
    case "warmongers": // the stop: a ring struck through
      painter.lineStyle(g(1), ink, alpha);
      painter.strokeCircle(p.x, p.y, g(2.2));
      stroke([at(-1.6, 1.6), at(1.6, -1.6)], 1);
      break;
    case "wailing": // the cry: an open mouth and its sound
      painter.fillStyle(ink, alpha);
      painter.fillPoints(oval(at(-1, 0), g(1.1), g(2)), true);
      stroke([at(1, -1.6), at(1.8, 0), at(1, 1.6)], 0.8);
      stroke([at(2.2, -2.4), at(3.2, 0), at(2.2, 2.4)], 0.8);
      break;
    case "nightmare": // the crescent: a moon with its bite
      painter.fillStyle(ink, alpha);
      painter.fillCircle(p.x - g(0.4), p.y, g(2.6));
      painter.fillStyle(ASH, alpha);
      painter.fillCircle(p.x + g(0.9), p.y - g(0.5), g(2.1));
      break;
    case "fury": // the rising bars: three bars, short to tall
      painter.fillStyle(ink, alpha);
      for (let index = 0; index < 3; index += 1) {
        const high = 1.6 + index * 1.3;
        const left = -2.4 + index * 1.7;
        painter.fillPoints(
          [at(left, 2.2), at(left + 1.1, 2.2), at(left + 1.1, 2.2 - high), at(left, 2.2 - high)],
          true,
        );
      }
      break;
  }
}

/**
 * The cuff with a rider's tag (the study's `riderCuff`): board B's two
 * links shut round the hand, the tag hanging outward along `d`, held under
 * the line `look.top` by 7B1's clamp (`TAG_CEIL`) when the facing lifts
 * the hand. The links come from the kind (`RIDERS`).
 */
export function riderCuff(
  painter: SignaturePainter,
  hand: Point,
  d: Point,
  kind: Rider,
  look: CuffLook,
): void {
  const links = { ...look, links: RIDERS[kind].links };
  paintLinks(painter, hand, d, links);
  const tp = tagLink(painter, cuffAt(hand, look.top), d, links);
  riderTag(painter, kind, tp, TAG_SCALE, look.lit ?? false, look.alpha ?? 1);
}

/**
 * The one band the six share (the study's `riderBand`): board B's plain
 * ash along the blade from 4 px past the hand to `tip` (already shortened
 * under the line), five flakes on it. A per-skill band shape does not
 * measure apart at game zoom.
 */
export function riderBand(
  painter: SignaturePainter,
  hand: Point,
  tip: Point,
  rnd: Rnd,
  alpha = 1,
): void {
  const d = dir(hand, tip);
  const side = perp(d);
  const from = step(hand, d, 4);
  painter.lineStyle(2, ASH, 0.7 * alpha);
  painter.lineBetween(from.x, from.y, tip.x, tip.y);
  for (let index = 0; index < 5; index += 1) {
    const t = 0.1 + ((index + 0.5) / 5) * 0.85;
    const p = step(along(from, tip, t), side, (rnd() - 0.5) * 2.6);
    flake(painter, p, 1.5 + rnd() * 0.7, rnd, alpha);
  }
}

/** Where a rider sits on a body this frame: the hand and its cuff's way out, the band's tip if any, the line. */
export interface RiderSeat {
  readonly hand: Point;
  readonly out: Point;
  readonly tip: Point | undefined;
  readonly top: number;
}

/** How a rider is worn this frame: its alpha, the cuff lit, how far sprung. */
export interface RiderLook {
  readonly alpha?: number;
  readonly lit?: boolean;
  readonly open?: number;
}

/**
 * The worn rider on `seat` (the study's `wornRider`, the weapon being the
 * renderer's): the band on the blade, the cuff at the hand with its tag
 * out. With no tip, no band, the cuff at the rim's front. Held under the line.
 */
export function wornRider(
  painter: SignaturePainter,
  seat: RiderSeat,
  kind: Rider,
  rnd: Rnd,
  look: RiderLook = {},
): void {
  const held = underLine(painter, seat.top);
  const alpha = look.alpha ?? 1;
  if (seat.tip !== undefined) {
    riderBand(held, seat.hand, seat.tip, rnd, alpha);
  }
  riderCuff(held, seat.hand, seat.out, kind, {
    lit: look.lit ?? false,
    open: look.open ?? 0,
    alpha,
    top: seat.top,
  });
}

/**
 * The settle (the study's `settleRider`), board B's land: the band filling
 * in, ash condensing from a ring onto the blade's middle, the cuff shut,
 * `lit` its core edge for the last beat. `k` 0..1. Held under the line.
 */
export function settleRider(
  painter: SignaturePainter,
  seat: RiderSeat,
  kind: Rider,
  k: number,
  lit: boolean,
  rnd: Rnd,
): void {
  wornRider(painter, seat, kind, rnd, { alpha: 0.3 + 0.7 * k, lit });
  const mid = seat.tip === undefined ? seat.hand : along(seat.hand, seat.tip, 0.5);
  ashGather(underLine(painter, seat.top), { x: mid.x, y: mid.y + 12 }, 8, k, rnd);
}

/**
 * The shed (the study's `shedRider`), board B's end: the cuff springing
 * open unlit, the links and the tag dropping, the band's ash drifting up
 * off the blade. `k` 0 worn, 1 bare. Held under the line.
 */
export function shedRider(
  painter: SignaturePainter,
  seat: RiderSeat,
  kind: Rider,
  k: number,
  rnd: Rnd,
): void {
  const held = underLine(painter, seat.top);
  const shed = clamp01(k);
  if (seat.tip !== undefined) {
    riderBand(held, seat.hand, seat.tip, rnd, 1 - shed * 0.8);
    ashDrift(held, along(seat.hand, seat.tip, 0.55), 5, { x: 0.29, y: -0.96 }, shed, rnd, 0.9);
  }
  riderCuff(held, seat.hand, seat.out, kind, {
    open: shed,
    alpha: 1 - shed * 0.4,
    top: seat.top,
  });
}

/**
 * Weapon of Aggression's lay (the study's `wristWrap`), the profession's
 * one self-cast weapon spell: no chain through the air. Three links coil
 * round the caster's own weapon wrist `wrist`, the forearm running along
 * `d`, at once over the cast, `k` 0..1, ash rising off it and the coil
 * flashing at 1. The coil's centre slides down the forearm to stay
 * `WRAP_CEIL` under the line `top`. `lit` sets the flash; `still` draws it coiled, no ash.
 */
export function wristWrap(
  painter: SignaturePainter,
  wrist: Point,
  d: Point,
  top: number,
  k: number,
  rnd: Rnd,
  options: { readonly still?: boolean; readonly lit?: boolean; readonly alpha?: number } = {},
): void {
  const alpha = options.alpha ?? 1;
  const coiled = options.still === true ? 1 : clamp01(k);
  const held = underLine(painter, top);
  const h = { x: wrist.x, y: Math.max(wrist.y, top + WRAP_CEIL) };
  const side = perp(d);
  for (let index = 0; index < 3; index += 1) {
    const angle = (index / 3) * TURN * clamp01(coiled * 1.2) + 0.4;
    const p = step(step(h, side, Math.cos(angle) * 4.2), d, Math.sin(angle) * 2.4 - 1);
    chain(held, p, step(p, rotate(side, 0.9), 2.6), 1, 0, (0.4 + 0.6 * coiled) * alpha);
  }
  if (options.still !== true) {
    ashDrift(held, h, 3, { x: 0.1, y: -1 }, 0.3 + coiled * 0.3, rnd, 0.8 * alpha);
  }
  if (options.lit ?? coiled >= 0.95) {
    held.fillStyle(SPIRIT_CORE, 0.3 * alpha);
    held.fillCircle(h.x, h.y, 4);
    held.fillStyle(SPIRIT_CORE, 0.9 * alpha);
    held.fillCircle(h.x, h.y, 1.8);
  }
}

/**
 * Where Splinter's shard is thrown from (#5636): the bearer at `feet`,
 * `tall` high, its side toward `to` at the shard's height, so it flies
 * level.
 */
export function bearerSide(feet: Point, tall: number, radius: number, to: Point): Point {
  const level = { x: feet.x, y: feet.y - tall * CENTRE_AT + SHARD_DROP };
  return step(level, dir(feet, to), radius);
}

/**
 * Splinter's payoff at a splashed foe `body` (the study's `splinter`): a
 * shard flying level from `from`, the bearer's side, and standing in the
 * foe, two chips dropping off it at the land. `t` 0 the start, 1 in. With
 * no bearer to throw from (`from` undefined), the shard stands alone from
 * the start, thrown from straight on. No thread from the foe struck: it is
 * not in the message.
 */
export function splinter(
  ground: SignaturePainter,
  air: SignaturePainter,
  body: ChannelBody,
  from: Point | undefined,
  t: number,
  rnd: Rnd,
  alpha = 1,
): void {
  if (from !== undefined && t < 1) {
    flight(ground, from, body, t, alpha);
    return;
  }
  shardIn(air, body, from ?? { x: body.at.x, y: body.at.y + 100 }, rnd, { alpha });
  const held = underBar(air, body.at, body.tall);
  const c = shardCentre(body);
  for (const sx of [-1, 1]) {
    flake(held, { x: c.x + sx * 5, y: c.y + 6 + rnd() * 3 }, 1.2, rnd, 0.9 * alpha);
  }
}

/**
 * The cut (the study's `cut`), Warmonger's and Wailing's interrupt: one
 * iron link shut on `hand` with a core flash. `cast` true is Warmonger's on
 * the foe's casting hand, the cast's glow on it and its ash dropping off;
 * false is Wailing's on the weapon hand. `k` 0..1 how far the ash has
 * dropped; `flash` the flash's share left. Held under the line `top`, the
 * flash whole.
 */
export function cut(
  painter: SignaturePainter,
  hand: Point,
  d: Point,
  top: number,
  cast: boolean,
  k: number,
  flash: number,
  rnd: Rnd,
  alpha = 1,
): void {
  const held = underLine(painter, top);
  const h = { x: hand.x, y: Math.max(hand.y, top + CUT_GLOW) };
  ashDrift(
    held,
    { x: h.x, y: h.y + 2 },
    cast ? 4 : 3,
    { x: 0, y: 1 },
    clamp01(k),
    rnd,
    0.8 * alpha,
  );
  if (cast) {
    held.fillStyle(ASH_PALE, 0.25 * alpha);
    held.fillCircle(h.x, h.y, 3.4);
  }
  paintLinks(held, h, d, { lit: true, links: 1, alpha, top });
  if (flash > 0) {
    held.fillStyle(SPIRIT_CORE, 0.3 * alpha * flash);
    held.fillCircle(h.x, h.y, CUT_GLOW);
    held.fillStyle(SPIRIT_CORE, 0.95 * alpha * flash);
    held.fillCircle(h.x, h.y, 1.8);
  }
}
