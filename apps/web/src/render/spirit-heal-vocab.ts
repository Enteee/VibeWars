/**
 * The Spirit hand-heal vocabulary (#5618, ADR-0070): Restoration board E's
 * shapes, after `docs/art/5273-spirit-heals-study.md` § Family language,
 * ported from `scripts/assets/spirit-heal-vocab.mjs` at one study unit to
 * the world px, on top of boards A to D's kits (unchanged). Board E adds
 * one idea: the Ritualist's own heal is board C's mend sent from the hand.
 * - **The hand cast**: ash rises from the ground into the reaching hand in
 *   a half ring under it and a core point forms in the palm. No urn, no
 *   lid: the hand stays a hand.
 * - **The spout**: on the land a pale fall of ash off the reaching hand to
 *   the ground at the caster's foot, toward the run. The tell against a
 *   spirit's thread (board C, from its feet) and the settle (board D, from
 *   nowhere).
 * - **The run**: board C's thread started at the caster's foot, and its
 *   mend climbing the ally.
 * - **The helpers**: the price (board D's take at the caster), the boon
 *   light (the climb forks to the hand), the grip cleanse (a condition
 *   drops off the hand), the lid light (the held urn's rim lit) and the
 *   mirror (a second run back to the caster).
 * Nothing reaches a body's health bar line (`at.y - tall - 8`): the hands
 * are clamped under it and every look is held under it (`underBar`) as the
 * last guard. No amount drives any of it. Board E's second slice imports
 * the cast, the spout, the run and the price.
 */

import { ACTOR_RADIUS } from "./arena-snapshot.js";
import type { Rnd } from "./dark-strikes.js";
import { clamp01 } from "./fire-signatures.js";
import type { Point, SignaturePainter } from "./skill-signatures.js";
import { ashSeat, take, takeRing } from "./spirit-ash-vocab.js";
import { mendRun, underBar } from "./spirit-mend-vocab.js";
import {
  ASH_DARK,
  ASH_PALE,
  ashDrift,
  ashGather,
  along,
  dir,
  flake,
  SPIRIT_CORE,
  step,
  unitRing,
} from "./spirit-vocab.js";
import { barLine, hemOf, urnLidAt } from "./spirit-weapon-vocab.js";
import { chestAt } from "./steel-vocab.js";

/** The cast's core point radius at the land, px. */
export const CAST_CORE = 3.2;
/** How far under the bar line the cast's core point and the boon's flakes stay, px. */
export const CAST_CLEAR = 0.8;
/** How high the boon's flakes rise off the hand, px, with their radius. */
export const BOON_RISE = 8 + 1.3;
/** How far out from the caster's feet the spout lands and the run starts, in body radii. */
export const SPOUT_OUT = 1.1;
/** How far out from the ally's feet the mirror starts back, in body radii. */
const MIRROR_OUT = 0.9;
/** How far beside the first run the mirror lies, px. */
const MIRROR_SIDE = 3;
/** The cast's half ring at its widest, px, and at the land. */
const CAST_RING = 14;
const CAST_RING_LAND = 2.5;
/** The lid light's rim, px: 4 wide. */
const LID_RIM = 2;

function perp(d: Point): Point {
  return { x: -d.y, y: d.x };
}

/** A point on the curve `p0`, `p1`, `p2` at `k`. */
function quad(p0: Point, p1: Point, p2: Point, k: number): Point {
  return along(along(p0, p1, k), along(p1, p2, k), k);
}

/** The ground at a body's foot at `feet` toward `d`, `k` body radii out: where a run starts or ends. */
export function footOf(feet: Point, d: Point, k = 0.9): Point {
  return step(feet, d, ACTOR_RADIUS * k);
}

/**
 * The reaching hand of a body at `feet`, `tall` high, reaching along `d`:
 * 7B1's no-blade seat, the chest stepped a radius out, held no higher than
 * the bar line less the core point and its clearance.
 */
export function castHand(feet: Point, tall: number, d: Point): Point {
  const h = step(chestAt(feet, tall), d, ACTOR_RADIUS);
  return { x: h.x, y: Math.max(h.y, barLine(feet, tall) + CAST_CORE + CAST_CLEAR) };
}

/**
 * The hand a heal's boon reaches on a body at `at`, `tall` high, facing
 * `facing`: 7B1's no-blade seat, held no higher than the bar line less the
 * boon's flakes and a clearance.
 */
export function boonHand(at: Point, tall: number, facing: Point): Point {
  const h = step(chestAt(at, tall), facing, ACTOR_RADIUS);
  return { x: h.x, y: Math.max(h.y, barLine(at, tall) + BOON_RISE + CAST_CLEAR) };
}

// --- The hand cast ---------------------------------------------------------------

/**
 * The cast at a caster at `feet`, `tall` high, reaching along `d`: ash
 * rises from a half ring under the reaching hand into the palm, and a core
 * point forms there. `t` 0 the start, 1 the land.
 */
export function handCast(
  painter: SignaturePainter,
  feet: Point,
  tall: number,
  d: Point,
  t: number,
  rnd: Rnd,
): void {
  const held = underBar(painter, feet, tall);
  const h = castHand(feet, tall, d);
  const ring = CAST_RING * (1 - t) + CAST_RING_LAND;
  for (let index = 0; index < 8; index += 1) {
    const angle = ((index + 0.5) / 8) * Math.PI + (rnd() - 0.5) * 0.3;
    const rr = ring * (0.8 + rnd() * 0.5);
    const p = { x: h.x + Math.cos(angle) * rr * 1.2, y: h.y + Math.sin(angle) * rr * 0.8 };
    flake(held, p, 1.3 + rnd() * 1.1, rnd, 0.5 + t * 0.4);
    const q = along(p, h, 0.25);
    held.lineStyle(0.5, ASH_PALE, 0.5 * (1 - t));
    held.lineBetween(p.x, p.y, q.x, q.y);
  }
  held.fillStyle(SPIRIT_CORE, 0.3 + 0.5 * t);
  held.fillCircle(h.x, h.y, 1.6 + (CAST_CORE - 1.6) * t);
}

/** The cast stopped short: the gathered flakes drift off the hand and the point fades. `k` 0..1. */
export function handShed(
  painter: SignaturePainter,
  feet: Point,
  tall: number,
  d: Point,
  k: number,
  rnd: Rnd,
): void {
  const held = underBar(painter, feet, tall);
  const h = castHand(feet, tall, d);
  ashDrift(held, h, 4, { x: 0.6, y: 0.8 }, k, rnd, 0.7 * (1 - k));
  held.fillStyle(SPIRIT_CORE, 0.5 * (1 - k));
  held.fillCircle(h.x, h.y, 1.6);
}

// --- The hand run ----------------------------------------------------------------

/**
 * The spout at a caster at `feet`, `tall` high: a pale fall of ash from
 * the reaching hand to the ground `SPOUT_OUT` radii out along `d`, bowed
 * out along it, laid `k` of the way, four flakes on it.
 */
export function spout(
  painter: SignaturePainter,
  feet: Point,
  tall: number,
  d: Point,
  k: number,
  rnd: Rnd,
  alpha = 1,
): void {
  const held = underBar(painter, feet, tall);
  const h = castHand(feet, tall, d);
  const g = footOf(feet, d, SPOUT_OUT);
  const bow = { x: (h.x + g.x) / 2 + d.x * 4, y: (h.y + g.y) / 2 - 1 };
  const points: Point[] = [];
  for (let index = 0; index <= 6; index += 1) {
    points.push(quad(h, bow, g, (index / 6) * k));
  }
  held.lineStyle(1.1, ASH_PALE, 0.45 * alpha);
  held.strokePoints(points, false);
  for (let index = 0; index < 4; index += 1) {
    const p = quad(h, bow, g, ((index + 0.5) / 4) * k);
    flake(held, { x: p.x + (rnd() - 0.5) * 2.5, y: p.y }, 1.3 + rnd() * 0.6, rnd, 0.85 * alpha);
  }
}

/** Where the spout is in a hand run at `t`: laid by 0.3. */
export function spoutAt(t: number): number {
  return clamp01(t / 0.3);
}

/** Where the trail is in a hand run at `t`: it leaves the foot at 0.15 and its mend settles by 0.8. */
export function runAt(t: number): number {
  return clamp01((t - 0.15) / 0.65);
}

/** Where the mirror is in a hand run at `t`: it turns back once the first has arrived, settled by 0.85. */
export function mirrorAt(t: number): number {
  return clamp01((t - 0.3) / 0.55);
}

/**
 * The hand run's trail on the ground: board C's run from the caster's foot
 * at `feet`, `SPOUT_OUT` radii out, to the ally at `to`. `t` is the
 * trail's own, `runAt`.
 */
export function handRun(
  painter: SignaturePainter,
  feet: Point,
  to: Point,
  t: number,
  rnd: Rnd,
  alpha = 1,
): void {
  mendRun(painter, feet, to, t, rnd, alpha, ACTOR_RADIUS * SPOUT_OUT);
}

/**
 * The mirror's trail: a second run from the ally's feet `from` back to the
 * caster's `to`, `MIRROR_SIDE` beside the first. The mend that climbs the
 * caster is board C's, on the caster's hit.
 */
export function mirrorRun(
  painter: SignaturePainter,
  from: Point,
  to: Point,
  t: number,
  rnd: Rnd,
  alpha = 1,
): void {
  const side = perp(dir(from, to));
  mendRun(
    painter,
    step(from, side, MIRROR_SIDE),
    step(to, side, MIRROR_SIDE),
    t,
    rnd,
    alpha,
    ACTOR_RADIUS * MIRROR_OUT,
  );
}

// --- The helpers -----------------------------------------------------------------

/** The price's ground at a caster at `feet`: board D's take ring darkened under it. `t` 0..1. */
export function priceRing(painter: SignaturePainter, feet: Point, t: number, alpha = 1): void {
  takeRing(painter, feet, t, alpha);
}

/**
 * The price a heal cost its caster at `feet`, `tall` high: board D's take
 * off its hem and three more flakes leaning low along `d`, into the run.
 * Never sized by the amount. `t` 0 the land, 1 scattered.
 */
export function price(
  painter: SignaturePainter,
  feet: Point,
  tall: number,
  d: Point,
  t: number,
  rnd: Rnd,
  alpha = 1,
): void {
  const held = underBar(painter, feet, tall);
  take(held, feet, t, rnd, alpha);
  ashDrift(held, step(hemOf(feet), d, 5), 3, { x: d.x, y: 0.35 }, 0.3 + t * 0.6, rnd, 0.9 * alpha);
}

/**
 * Wielder's Boon's second heal on a body at `at`, `tall` high, facing
 * `facing`: the climb forks from the chest to the hand and the core lights
 * there, three flakes rising off it. `t` 0..1.
 */
export function boonLight(
  painter: SignaturePainter,
  at: Point,
  tall: number,
  facing: Point,
  t: number,
  rnd: Rnd,
  alpha = 1,
): void {
  const held = underBar(painter, at, tall);
  const chest = chestAt(at, tall);
  const h = boonHand(at, tall, facing);
  held.lineStyle(1.6, SPIRIT_CORE, 0.55 * t * alpha);
  held.lineBetween(chest.x, chest.y, h.x, h.y);
  held.fillStyle(SPIRIT_CORE, 0.75 * t * alpha);
  held.fillCircle(h.x, h.y, 2.4 + 1.2 * t);
  for (let index = 0; index < 3; index += 1) {
    const p = { x: h.x + (rnd() - 0.5) * 6, y: h.y - 2 - rnd() * 6 * t };
    flake(held, p, 1.3, rnd, 0.8 * t * alpha);
  }
}

/**
 * Mending Grip's removal on a body at `at`, `tall` high, facing `facing`:
 * the condition drops off the hand as two flakes falling outward and down,
 * a dark point on the hand fading. `t` 0..1.
 */
export function gripCleanse(
  painter: SignaturePainter,
  at: Point,
  tall: number,
  facing: Point,
  t: number,
  rnd: Rnd,
  alpha = 1,
): void {
  const held = underBar(painter, at, tall);
  const h = boonHand(at, tall, facing);
  ashDrift(held, h, 2, { x: facing.x * 0.6, y: 0.8 }, t, rnd, 0.9 * alpha);
  held.fillStyle(ASH_DARK, 0.5 * (1 - t) * alpha);
  held.fillCircle(h.x, h.y, 1.8);
}

/**
 * Soothing Memories' lid light at a caster at `feet`, `tall` high, facing
 * `facing`: the rim at 7D1's one clamped seat lit in the core, one flake
 * falling off it. The lid under it is the held urn's own; the art does
 * not know which item it is, and every item's lid sits at the same line.
 * `t` the flake's fall, 0..1.
 */
export function lidLight(
  painter: SignaturePainter,
  feet: Point,
  tall: number,
  facing: Point,
  t: number,
  rnd: Rnd,
  alpha = 1,
): void {
  const held = underBar(painter, feet, tall);
  const b = ashSeat({ at: feet, tall, radius: ACTOR_RADIUS, facing });
  const lid = urnLidAt(b, 0, facing);
  const rim: Point[] = [];
  for (let index = 0; index < 10; index += 1) {
    const a = (index / 10) * 2 * Math.PI;
    rim.push({ x: lid.x + Math.cos(a) * LID_RIM, y: lid.y + Math.sin(a) * LID_RIM * 0.4 });
  }
  held.lineStyle(1, SPIRIT_CORE, 0.9 * alpha);
  held.strokePoints(rim, true);
  ashDrift(held, { x: lid.x + LID_RIM, y: lid.y }, 1, { x: 0.3, y: 1 }, t, rnd, 0.9 * alpha);
}

// --- Board E's second slice (#5619) ----------------------------------------------

/** The sear's smudge on the chest, px: 4.5 by 2.6 at its full. */
const SEAR_SMUDGE = { x: 4.5, y: 2.6 };
/** The sear's char ring, px: 9 wide closing to 2.5 on the chest. */
const SEAR_RING = 9;
const SEAR_RING_CLOSED = 2.5;
/** How many char flakes close on the chest. */
const SEAR_FLAKES = 6;
/** How many flakes gather at a drawn spirit's feet. */
const ARRIVAL_FLAKES = 10;

/** Where the take is in a drain at `t`: it scatters off the spirit by 0.6. */
export function drainTakeAt(t: number): number {
  return clamp01(t / 0.6);
}

/** Where the trail is in a drain at `t`: it leaves the spirit at 0.1 and its mend settles by 0.8. */
export function drainAt(t: number): number {
  return clamp01((t - 0.1) / 0.7);
}

/**
 * The drain's ground (Spirit Transfer): board D's take ring under the
 * spirit at `from` and board C's thread from its feet to the ally at `to`.
 * No spout: the hand gave nothing. `t` 0..1.
 */
export function drainRun(
  painter: SignaturePainter,
  from: Point,
  to: Point | undefined,
  t: number,
  rnd: Rnd,
  alpha = 1,
): void {
  takeRing(painter, from, drainTakeAt(t), alpha);
  if (to !== undefined) {
    mendRun(painter, from, to, drainAt(t), rnd, alpha);
  }
}

/** The drain's take: board D's ash off the hem of the spirit at `at`, `tall` high. `t` 0..1. */
export function drainTake(
  painter: SignaturePainter,
  at: Point,
  tall: number,
  t: number,
  rnd: Rnd,
  alpha = 1,
): void {
  take(underBar(painter, at, tall), at, drainTakeAt(t), rnd, alpha);
}

/**
 * Draw Spirit's arrival: board A's gathered ash closing in at the feet of
 * the spirit at `at`, `tall` high, where it stands now, and settling there.
 * The body is the renderer's. No stake, no chain, nothing from the air.
 * `t` 0 the snap, 1 settled.
 */
export function standUp(
  painter: SignaturePainter,
  at: Point,
  tall: number,
  t: number,
  rnd: Rnd,
  alpha = 1,
): void {
  ashGather(underBar(painter, at, tall), at, ARRIVAL_FLAKES, clamp01(t * 1.4), rnd, 0.9 * alpha);
}

/**
 * Cautery Signet's sear on the caster at `at`, `tall` high: dark flakes
 * closing in on its chest and an ash-dark smudge growing under them. The
 * flames are the renderer's Burning. Never sized by how long it burns.
 * `t` 0 the land, 1 closed.
 */
export function sear(
  painter: SignaturePainter,
  at: Point,
  tall: number,
  t: number,
  rnd: Rnd,
  alpha = 1,
): void {
  const held = underBar(painter, at, tall);
  const chest = chestAt(at, tall);
  const ring = unitRing(10);
  const smudge: Point[] = ring.cos.map((cos, index) => ({
    x: chest.x + cos * SEAR_SMUDGE.x * t,
    y: chest.y + (ring.sin[index] ?? 0) * SEAR_SMUDGE.y * t,
  }));
  held.fillStyle(ASH_DARK, 0.55 * t * alpha);
  held.fillPoints(smudge, true);
  const r = SEAR_RING * (1 - t) + SEAR_RING_CLOSED;
  for (let index = 0; index < SEAR_FLAKES; index += 1) {
    const angle = (index / SEAR_FLAKES) * Math.PI * 2 + rnd() * 0.5;
    const size = 1.1 + rnd() * 0.5;
    held.fillStyle(ASH_DARK, 0.85 * alpha);
    held.fillCircle(chest.x + Math.cos(angle) * r, chest.y + Math.sin(angle) * r * 0.5, size);
  }
  held.fillStyle(ASH_PALE, 0.6 * t * alpha);
  held.fillCircle(chest.x, chest.y, 1.2);
}
