/**
 * The steel pounces (#5642, Ranger slice 1M1 of #5273), after
 * `docs/art/5273-steel-pounces-study.md`: board M, Beast Mastery's seven pet
 * attacks named a Pounce or a Lunge. The beast springs: a pet attack is armed
 * by the Ranger and landed by the pet, and only the landing reaches the
 * client, the pet's own message with a hit on the foe. The mark is the pet's
 * blow arriving there, one bold tawny spring drawn entirely at the foe, two
 * ways in:
 *
 * - **the pounce** (Pounce, Bestial Pounce, Savage Pounce, Predator's
 *   Pounce): a short arched swoosh off the foe's near side, coming down onto
 *   its near rim, and a flat crescent of dust under its near feet;
 * - **the lunge** (Feral Lunge, Disrupting Lunge): one long flat wedge driven
 *   straight into the near rim at belly height, three lit ticks off its
 *   point; Enraged Lunge's, the one elite, a third broader and gold-rimmed.
 *
 * The near side is read once, on the strike's first frame, from the pet's
 * feet against the foe's, x only, and kept by the strike's seed: nothing
 * follows the pet if it walks on. Each rider is one bold thing at the
 * landing, keyed on its own field of its own hit: the knock ring on
 * `knocked`, board I's bleed on `applied` bleeding, board B's pin spark
 * without its shaft on `interrupted`, and Predator's Pounce's lick over the
 * pet's back on the pet's own hit with `healed`. Nothing keys on an amount,
 * nothing of ours loops, and nothing reaches past r+8 or over the bar line.
 * Under reduced motion each landing holds one frame.
 */

import { ACTOR_RADIUS } from "./arena-snapshot.js";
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
import { underLine } from "./spirit-weapon-vocab.js";
import { OVER_HEAD, struck, under } from "./steel-arrows.js";
import {
  HAND_AT,
  PIN_SPARK,
  SPARK_FADE,
  SPARK_HOLD,
  TICK_APART,
  TICK_LONG,
  TICK_PAST,
} from "./steel-interrupts.js";
import { bleed } from "./steel-traps.js";
import { ELITE_GOLD, IRON, STEEL, paintSpark, star, step, turn } from "./steel-vocab.js";

/** Board M's palette: the pet's fur (`BEAST`) made bright, never board L's paw tawny nor the star's gold. */
export const TAWNY = 0xec9446;
export const TAWNY_LIT = 0xffd59e;
export const TAWNY_DARK = 0x4e2a10;
export const DUST = 0xd9c4a0;
export const DUST_DARK = 0x5c4a32;
export const LICK = 0xffb766;
export const LICK_CORE = 0xfff1d6;
export const SHADOW = 0x000000;

/** How far past the foe's rim anything of ours reaches, px: a hair inside r+8. */
export const REACH_PAST = 7.6;
/** How long each beat plays, s. */
export const POUNCE_SECONDS = 0.4;
export const LUNGE_SECONDS = 0.35;
export const KNOCK_SECONDS = 0.5;
export const BLEED_SECONDS = 0.5;
export const LICK_SECONDS = 0.4;
/** Where each beat holds under reduced motion, as a share of its life. */
const POUNCE_STILL = 0.6;
const LUNGE_STILL = 0.4;
const KNOCK_STILL = 0.5;
const LICK_STILL = 0.5;
/** How long a held still stays under reduced motion, s: the knock ring's life, so every board M still lasts alike. */
export const STILL_SECONDS = 0.5;
/** The bleed's drops, lifted a pixel off board I's jaw so the lower one stays inside r+8. */
const BLEED_LIFT = 1;
/** The pin's hand, px out past the foe's rim, as board B's. */
const HAND_PAST = 1;

/** What a strike reads once of a hit (board N, #5656): the way it faces, +1 east, -1 west, and its `tall` then. */
export interface HitRead {
  readonly side: number;
  readonly tall: number;
}

/** What each strike read on its first frame, by its seed: the pet's side, and board N's reads of each hit by its index. */
interface Read {
  readonly side: number;
  readonly hits: Map<number, HitRead>;
}

/** Each strike's reads, by its seed. */
const sides = new Map<number, Read>();
/** How many strikes' sides are kept before they are all dropped. */
const SIDES_MOST = 256;

/** Drops every kept side, so one test's strike cannot steer the next. */
export function forgetSides(): void {
  sides.clear();
}

/** The strike's reads, made on its first frame. */
function readOf(frame: ImpactFrame, foe: ImpactHit): Read {
  const kept = sides.get(frame.seed);
  if (kept !== undefined) {
    return kept;
  }
  const side = frame.casterFeet !== undefined && frame.casterFeet.x > foe.at.x ? 1 : -1;
  if (sides.size >= SIDES_MOST) {
    sides.clear();
  }
  const read = { side, hits: new Map<number, HitRead>() };
  sides.set(frame.seed, read);
  return read;
}

/**
 * The pet's side of the foe, read once on the strike's first frame: east if
 * its feet are east of the foe's, else west, a pet straight north or south
 * or gone counting as west, the lit side. Kept by the strike's seed and
 * never read again, so the mark is one fixed shape and its mirror.
 */
export function sideOf(frame: ImpactFrame, foe: ImpactHit): number {
  return readOf(frame, foe).side;
}

/**
 * Board N's read of the hit at `index` (#5656), made by `read` on the first
 * frame it shows and kept in the strike's entry beside the pet's side, so a
 * foe that stands up or a pet that walks on changes nothing.
 */
export function hitReadOf(
  frame: ImpactFrame,
  foe: ImpactHit,
  index: number,
  read: () => HitRead,
): HitRead {
  const hits = readOf(frame, foe).hits;
  const kept = hits.get(index);
  if (kept !== undefined) {
    return kept;
  }
  const made = read();
  hits.set(index, made);
  return made;
}

/** Where a beat of `seconds` stands, 0 to 1, held at `still` under reduced motion. */
export function progressOf(frame: ImpactFrame, seconds: number, still: number): number {
  return frame.reducedMotion ? still : clamp01(frame.age / seconds);
}

/** Whole until `from`, then gone by the end. */
export function fadeOf(k: number, from: number): number {
  return k > from ? 1 - (k - from) / (1 - from) : 1;
}

/** A body's bar line: nothing of ours goes above it. */
export function barOf(hit: ImpactHit): number {
  return hit.at.y - hit.tall - OVER_HEAD;
}

/** The foe's frame for the spring: its feet, its side, the reach and the bar line. */
export interface Foe {
  readonly at: Point;
  readonly side: number;
  readonly radius: number;
  readonly reach: number;
  readonly top: number;
}

/**
 * A local point about the foe, mirrored to its side, held inside its reach
 * and under its bar line: by `edge` more, for a dot of that radius on it.
 */
export function loc(foe: Foe, x: number, y: number, edge = 0): Point {
  const d = Math.hypot(x, y);
  const reach = foe.reach - edge;
  const k = d > reach ? reach / d : 1;
  return under({ x: foe.at.x + foe.side * x * k, y: foe.at.y + y * k }, foe.top + edge);
}

/** A flat oval's outline round `c`, `count` points. */
function oval(c: Point, rx: number, ry: number, count = 12): Point[] {
  return Array.from({ length: count }, (_, index) => {
    const a = (index / count) * 2 * Math.PI;
    return { x: c.x + Math.cos(a) * rx, y: c.y + Math.sin(a) * ry };
  });
}

/** A filled outline with a dark edge. */
export function shape(
  painter: SignaturePainter,
  points: readonly Point[],
  colour: number,
  edge: number,
  width: number,
  alpha: number,
): void {
  painter.fillStyle(colour, alpha);
  painter.fillPoints(points, true);
  painter.lineStyle(width, edge, alpha);
  painter.strokePoints(points, true);
}

// --- The pounce --------------------------------------------------------------------

/** The pounce's flight in local px about the foe's feet, side +1, as offsets from its rim. */
const ARC = [
  { x: 7.5, y: 5 },
  { x: 9, y: -26 },
  { x: -2.5, y: -2 },
] as const;
/** The arch's breadth at its head, px. */
const ARC_WIDE = 5;

function arcAt(radius: number, q: number): Point {
  const [a, b, c] = ARC;
  const m = 1 - q;
  return {
    x: radius + m * m * a.x + 2 * m * q * b.x + q * q * c.x,
    y: m * m * a.y + 2 * m * q * b.y + q * q * c.y,
  };
}

/**
 * The pounce: the arch's head runs the flight over the first 35 % and lands
 * on the near rim, its tail thinning behind it, tawny on a dark outline with
 * the north-west light along its back; whole, it fades from 60 %.
 */
function paintPounce(painter: SignaturePainter, foe: Foe, k: number): void {
  const head = Math.min(1, k / 0.35);
  const alpha = fadeOf(k, 0.6) * 0.97;
  const q1 = 0.04 + 0.96 * head;
  const q0 = Math.max(0, q1 - 0.95);
  const n = 16;
  const top: Point[] = [];
  const bottom: Point[] = [];
  for (let index = 0; index <= n; index += 1) {
    const q = q0 + ((q1 - q0) * index) / n;
    const p = arcAt(foe.radius, q);
    const ahead = arcAt(foe.radius, Math.min(1, q + 0.01));
    const behind = arcAt(foe.radius, Math.max(0, q - 0.01));
    const along = Math.hypot(ahead.x - behind.x, ahead.y - behind.y) || 1;
    const nx = -(ahead.y - behind.y) / along;
    const ny = (ahead.x - behind.x) / along;
    const half = 0.35 + (ARC_WIDE / 2 - 0.35) * Math.pow(index / n, 0.8);
    top.push({ x: p.x + nx * half, y: p.y + ny * half });
    bottom.push({ x: p.x - nx * half, y: p.y - ny * half });
  }
  const outline = [...top, ...bottom.reverse()].map((p) => loc(foe, p.x, p.y));
  shape(painter, outline, TAWNY, TAWNY_DARK, 1.3, alpha);
  const end = arcAt(foe.radius, q1);
  const tip = loc(foe, end.x, end.y, ARC_WIDE * 0.55);
  painter.fillStyle(TAWNY_DARK, alpha);
  painter.fillCircle(tip.x, tip.y, ARC_WIDE * 0.55);
  painter.fillStyle(TAWNY, alpha);
  painter.fillCircle(tip.x, tip.y, ARC_WIDE * 0.42);
  painter.lineStyle(0.9, TAWNY_LIT, 0.9 * alpha);
  painter.strokePoints(
    top.slice(3).map((p) => loc(foe, p.x, p.y)),
    false,
  );
}

/** The dust's four puffs: their angle round the near-lower rim, degrees, and their size, px. */
const PUFFS = [
  [112, 2.4],
  [138, 3.1],
  [164, 3.2],
  [190, 2.5],
] as const;

/**
 * The dust: a flat crescent of four pale puffs on the ground round the
 * foe's near-lower rim, opening from 25 % to 60 %, fading from 65 %.
 */
function paintDust(painter: SignaturePainter, foe: Foe, k: number): void {
  const open = clamp01((k - 0.25) / 0.35);
  if (open <= 0) {
    return;
  }
  const alpha = fadeOf(k, 0.65) * 0.95;
  for (const [deg, size] of PUFFS) {
    const a = (deg * Math.PI) / 180;
    const out = foe.radius + 1.5 + 2.5 * open;
    const r = size * (0.6 + 0.4 * open);
    const x = -Math.cos(a) * out;
    const y = Math.sin(a) * out * 0.6 + 6;
    const q = loc(foe, x, y, r + 0.6);
    painter.fillStyle(DUST_DARK, alpha);
    painter.fillPoints(oval(q, r + 0.6, (r + 0.6) * 0.62), true);
    painter.fillStyle(DUST, alpha);
    painter.fillPoints(oval(q, r, r * 0.62), true);
  }
}

/**
 * The knock ring, on `knocked`: the dust widened into one flat ring under
 * the foe, r+1 to r+6.5 across over its first 40 %, six puffs on it, fading
 * from 60 %. Pale dust only: never the slam's iron band and ticks.
 */
function paintKnockRing(painter: SignaturePainter, foe: Foe, k: number): void {
  const open = Math.min(1, k / 0.4);
  const alpha = fadeOf(k, 0.6) * 0.95;
  const c = { x: foe.at.x, y: foe.at.y + 6 };
  const rx = foe.radius + 1 + 5.5 * open;
  const ry = rx * 0.4;
  const ring = oval(c, rx, ry, 24);
  painter.lineStyle(4.2, DUST_DARK, alpha);
  painter.strokePoints(ring, true);
  painter.lineStyle(2.6, DUST, alpha);
  painter.strokePoints(ring, true);
  const puff = 1.9;
  for (let index = 0; index < 6; index += 1) {
    const a = (index / 6) * 2 * Math.PI + 0.3;
    const x = (rx - puff) * Math.cos(a);
    const y = 6 + ry * Math.sin(a);
    painter.fillStyle(DUST, alpha);
    painter.fillPoints(oval({ x: foe.at.x + x, y: foe.at.y + y }, puff, puff * 0.63), true);
  }
}

// --- The lunge ---------------------------------------------------------------------

/** The wedge's back, px past the rim, its point's depth in, px inside it, and its height, px below the feet. */
const WEDGE_BACK = 7.4;
const WEDGE_IN = 7;
const WEDGE_Y = 2;
/** Its half breadth at the back, px: the plain drive's and the heavy one's. */
const WEDGE_HALF = 2.9;
const HEAVY_HALF = 4;

/**
 * The lunge: one flat wedge, its notched back out on the pet's side, its
 * point run into the near rim at belly height over the first 25 %; three lit
 * ticks flare off the point from 20 %; it fades from 60 %. The heavy one is
 * a third broader, its ticks longer, rimmed in elite gold.
 */
function paintLunge(painter: SignaturePainter, foe: Foe, k: number, heavy: boolean): void {
  const run = Math.min(1, k / 0.25);
  const alpha = fadeOf(k, 0.6) * 0.97;
  const back = foe.radius + WEDGE_BACK;
  const tip = back - (back - (foe.radius - WEDGE_IN)) * run;
  const half = heavy ? HEAVY_HALF : WEDGE_HALF;
  const local = [
    { x: back + 0.6, y: WEDGE_Y - half },
    { x: back - 2.2, y: WEDGE_Y },
    { x: back + 0.6, y: WEDGE_Y + half },
    { x: tip, y: WEDGE_Y + 0.5 },
    { x: tip, y: WEDGE_Y - 0.5 },
  ];
  const wedge = local.map((p) => loc(foe, p.x, p.y));
  // Its shadow, cast a pixel and a half south-east, inside the reach as the wedge is.
  painter.fillStyle(SHADOW, 0.3 * alpha);
  painter.fillPoints(
    local.map((p) => loc(foe, p.x + foe.side * 1, p.y + 1.3)),
    true,
  );
  shape(painter, wedge, TAWNY, TAWNY_DARK, heavy ? 1.6 : 1.3, alpha);
  const [upperBack, , , , upperTip] = wedge;
  if (upperBack !== undefined && upperTip !== undefined) {
    painter.lineStyle(1, TAWNY_LIT, 0.9 * alpha);
    painter.lineBetween(upperBack.x, upperBack.y, upperTip.x, upperTip.y);
  }
  if (heavy) {
    painter.lineStyle(1, ELITE_GOLD, alpha);
    painter.strokePoints(wedge, true);
  }
  if (k > 0.2) {
    const point = loc(foe, tip, WEDGE_Y);
    for (const angle of [-0.7, 0, 0.7]) {
      const way = { x: -foe.side * Math.cos(angle), y: Math.sin(angle) };
      const from = step(point, way, 1.5);
      const to = step(point, way, heavy ? 5.5 : 4.5);
      painter.lineStyle(2, TAWNY_DARK, alpha);
      painter.lineBetween(from.x, from.y, to.x, to.y);
      painter.lineStyle(1, TAWNY_LIT, alpha);
      painter.lineBetween(from.x, from.y, to.x, to.y);
    }
  }
}

// --- The riders --------------------------------------------------------------------

/**
 * Board B's pin spark without its shaft, on `interrupted`: the six-point
 * spark with B's iron star behind it at the foe's near hand, at B's hand
 * height, held and faded as B's, and B's two iron ticks thrown on past the
 * hand along the drive. No shaft (no arrow flew), no gold star.
 */
function paintPin(painter: SignaturePainter, frame: ImpactFrame, foe: Foe, hit: ImpactHit): void {
  const fade = fadeOf(progressOf(frame, LUNGE_SECONDS, LUNGE_STILL), 0.6);
  const hand = under(
    { x: foe.at.x + foe.side * (foe.radius + HAND_PAST), y: foe.at.y - hit.tall * HAND_AT },
    foe.top + PIN_SPARK + 1,
  );
  const way = { x: -foe.side, y: 0 };
  const across = turn(way, Math.PI / 2);
  for (const sign of [1, -1]) {
    const from = step(step(hand, way, TICK_PAST), across, TICK_APART * sign);
    const to = step(from, way, TICK_LONG);
    painter.lineStyle(2.4, IRON, fade);
    painter.lineBetween(from.x, from.y, to.x, to.y);
    painter.lineStyle(1.1, STEEL, fade);
    painter.lineBetween(from.x, from.y, to.x, to.y);
  }
  const lit = frame.reducedMotion ? 1 : 1 - clamp01((frame.age - SPARK_HOLD) / SPARK_FADE);
  if (lit > 0) {
    star(painter, hand, PIN_SPARK + 1, IRON, lit * 0.9, 6);
    paintSpark(painter, hand, PIN_SPARK, lit);
  }
}

/**
 * Predator's Pounce's lick, on the pet's own hit with `healed`: a short
 * tawny tongue of light rising 0 to 3 px off the pet's back over its first
 * half, flicked toward its head, fading over its second. Its top stands
 * about 16 px over the pet's feet, under the pet's own bar line.
 */
function paintLick(painter: SignaturePainter, pet: ImpactHit, k: number): void {
  const rise = Math.min(1, k / 0.5) * 3;
  const alpha = fadeOf(k, 0.5) * 0.95;
  const head = pet.facing.x >= 0 ? 1 : -1;
  const base = { x: pet.at.x, y: pet.at.y - 4 - rise };
  const held = underLine(painter, barOf(pet));
  const q = (x: number, y: number): Point => ({ x: base.x + head * x, y: base.y + y });
  shape(
    held,
    [
      q(-4, 0),
      q(-2, -3),
      q(1, -6),
      q(4.5, -8.6),
      q(6, -7.4),
      q(3.8, -4.8),
      q(2.8, -2.2),
      q(2.6, 0),
      q(-0.6, 1),
    ],
    LICK,
    TAWNY_DARK,
    1.1,
    alpha,
  );
  held.fillStyle(LICK_CORE, 0.9 * alpha);
  held.fillPoints([q(-1.6, -0.5), q(0.6, -3.4), q(3.8, -6.6), q(2.2, -2.6), q(1.4, -0.2)], true);
}

/** The pet's own hit a Predator's Pounce healed: not the foe's, with a heal and no damage. */
function lickedOf(frame: ImpactFrame, foe: ImpactHit): ImpactHit | undefined {
  return frame.hits.find((hit) => hit !== foe && hit.healed >= 1 && hit.damage === 0);
}

// --- The seven ---------------------------------------------------------------------

/** How a board M strike lands: the way in, and its riders. */
interface Spring {
  readonly way: "pounce" | "lunge" | "heavy";
  /** The knock ring on `knocked`: the three knockdown pounces. */
  readonly knock?: true;
  /** The lick on the pet's healed hit: Predator's Pounce. */
  readonly lick?: true;
  /** Board I's bleed on `applied` bleeding: Feral Lunge. */
  readonly bleed?: true;
  /** Board B's shaftless pin on `interrupted`: Disrupting Lunge. */
  readonly pin?: true;
}

function foeOf(frame: ImpactFrame, hit: ImpactHit): Foe {
  return {
    at: hit.at,
    side: sideOf(frame, hit),
    radius: frame.radius,
    reach: frame.radius + REACH_PAST,
    top: barOf(hit),
  };
}

/** A strike's box: r+8 about the foe's feet, and up to any bar line over them. */
export function pounceBounds(x: number, y: number, radius: number): Box {
  const reach = radius + 8;
  return { left: x - reach, top: y - 60, right: x + reach, bottom: y + reach };
}

/** The box round any hit's feet: the lick over the pet, wherever it stands. */
export function lickBounds(at: Point): Box {
  const reach = ACTOR_RADIUS + 8;
  return { left: at.x - reach, top: at.y - reach, right: at.x + reach, bottom: at.y + reach };
}

function land(spring: Spring): ImpactArt {
  const lunges = spring.way !== "pounce";
  const seconds = Math.max(
    lunges ? LUNGE_SECONDS : POUNCE_SECONDS,
    spring.knock === true ? KNOCK_SECONDS : 0,
    spring.bleed === true ? BLEED_SECONDS : 0,
    spring.lick === true ? LICK_SECONDS : 0,
  );
  const life = (frame: ImpactFrame): number =>
    frame.reducedMotion ? Math.max(seconds, STILL_SECONDS) : seconds;
  // Whether a beat of `beat` s still shows: under reduced motion each holds for the strike's life.
  const showing = (frame: ImpactFrame, beat: number): boolean =>
    frame.age < (frame.reducedMotion ? life(frame) : beat);
  const art: ImpactArt = {
    life,
    paintGround(painter, frame) {
      const hit = struck(frame);
      if (hit === undefined || lunges) {
        return;
      }
      const foe = foeOf(frame, hit);
      if (showing(frame, POUNCE_SECONDS)) {
        paintDust(painter, foe, progressOf(frame, POUNCE_SECONDS, POUNCE_STILL));
      }
      if (spring.knock === true && hit.knocked && showing(frame, KNOCK_SECONDS)) {
        paintKnockRing(painter, foe, progressOf(frame, KNOCK_SECONDS, KNOCK_STILL));
      }
    },
    paintAir(painter, frame) {
      const hit = struck(frame);
      if (hit === undefined) {
        return;
      }
      const foe = foeOf(frame, hit);
      if (!lunges) {
        if (showing(frame, POUNCE_SECONDS)) {
          paintPounce(painter, foe, progressOf(frame, POUNCE_SECONDS, POUNCE_STILL));
        }
      } else if (showing(frame, LUNGE_SECONDS)) {
        paintLunge(
          painter,
          foe,
          progressOf(frame, LUNGE_SECONDS, LUNGE_STILL),
          spring.way === "heavy",
        );
        if (spring.pin === true && hit.interrupted) {
          paintPin(painter, frame, foe, hit);
        }
      }
      if (
        spring.bleed === true &&
        hit.applied.includes("bleeding") &&
        showing(frame, BLEED_SECONDS)
      ) {
        const alpha = fadeOf(progressOf(frame, BLEED_SECONDS, 0), 0.6);
        bleed(underLine(painter, foe.top), { x: hit.at.x, y: hit.at.y - BLEED_LIFT }, alpha);
      }
      const pet = spring.lick === true ? lickedOf(frame, hit) : undefined;
      if (pet !== undefined && showing(frame, LICK_SECONDS)) {
        paintLick(painter, pet, progressOf(frame, LICK_SECONDS, LICK_STILL));
      }
    },
    bounds: pounceBounds,
  };
  return spring.lick === true ? { ...art, hitBounds: lickBounds } : art;
}

function springSignature(spring: Spring): SkillSignature {
  return capped({ impact: land(spring) });
}

/** Pounce: the arch and its dust; the knock ring on `knocked`. */
export const POUNCE = springSignature({ way: "pounce", knock: true });
/** Bestial Pounce: the same arch and ring; a knockdown sends no `interrupted`, so no spark. */
export const BESTIAL_POUNCE = springSignature({ way: "pounce", knock: true });
/** Savage Pounce: Bestial Pounce's twin in data and on the frame. */
export const SAVAGE_POUNCE = springSignature({ way: "pounce", knock: true });
/** Predator's Pounce: the arch on the foe; the lick over the pet its blow healed. */
export const PREDATORS_POUNCE = springSignature({ way: "pounce", lick: true });
/** Feral Lunge: the drive; board I's bleed on a bleeding. */
export const FERAL_LUNGE = springSignature({ way: "lunge", bleed: true });
/** Disrupting Lunge: the drive; board B's pin spark, no shaft, on a cut. */
export const DISRUPTING_LUNGE = springSignature({ way: "lunge", pin: true });
/** Enraged Lunge: the heavy drive under the gold rim, nothing else. */
export const ENRAGED_LUNGE = springSignature({ way: "heavy" });

export const STEEL_POUNCES_SIGNATURES: SignatureTable = {
  // Beast Mastery, the pounces: the arch, the drive, the knock ring, the lick, the bleed, the shaftless pin and the gold rim (#5642).
  "ranger.pounce": POUNCE,
  "ranger.bestial-pounce": BESTIAL_POUNCE,
  "ranger.savage-pounce": SAVAGE_POUNCE,
  "ranger.predators-pounce": PREDATORS_POUNCE,
  "ranger.feral-lunge": FERAL_LUNGE,
  "ranger.disrupting-lunge": DISRUPTING_LUNGE,
  "ranger.enraged-lunge": ENRAGED_LUNGE,
};
