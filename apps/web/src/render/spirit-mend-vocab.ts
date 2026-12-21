/**
 * The Spirit mend vocabulary (#5570, ADR-0070): Restoration board C's
 * shapes, after `docs/art/5273-spirit-mend-study.md` § Family language,
 * ported from `scripts/assets/spirit-mend-vocab.mjs` at one study unit to
 * the world px, on top of board A's kit (`spirit-vocab.ts`, unchanged).
 * Board A pinned a dead thing to the ground; board C makes it mend.
 *
 * - **The mend**: a spirit's heal climbs a living body from the feet. Ash
 *   condenses inward at the hem, a thread of the core rises from the hem
 *   to the chest with two green risers beside it, and settles. Spirit
 *   settles, so its heal rises from the ground: never gold from above
 *   (the Monk's), never violet through the air (the Necromancer's).
 * - **The thread**: the heal runs out of the spirit as ash along the
 *   ground, from its feet to the ally's, eight flakes over an ash-dark
 *   underline, a core head where it arrives; then the mend climbs.
 * - **The lidded urn**: Life's urn under an iron lid, shut while it lives;
 *   at its end the lid lifts off and tilts clear.
 * - **The rain**: Life's end, a column of ash out of the urn that arcs
 *   over and rains onto each ally it healed, where the mend climbs.
 *
 * Nothing reaches a body's health bar line (`at.y - tall - 8`): heights
 * are fractions of the body's `tall`, never fixed units, and the mend is
 * held under the line (`underLine`) as the last guard. The rain's arc is
 * lowered under the shortest body it touches (`rainHeadroom`). No amount
 * drives any of it. Restoration board E and Channeling board F import it.
 */

import { ACTOR_RADIUS } from "./arena-snapshot.js";
import { type Rnd, TURN } from "./dark-strikes.js";
import { clamp01 } from "./fire-signatures.js";
import type { Point, SignaturePainter } from "./skill-signatures.js";
import { underLine } from "./spirit-weapon-vocab.js";
import {
  along,
  ASH,
  ASH_DARK,
  dir,
  flake,
  LID_REACH,
  LID_SEAT,
  SPIRIT_CORE,
  SPIRIT_GREEN,
  step,
  urn,
  urnLid,
} from "./spirit-vocab.js";

/** How far over a body's standing top its health bar's line sits, px: the line nothing reaches. */
export const HEADROOM = 8;
/** How far under the line the mend is held, px: a stroke's half width. */
const LINE_PAD = 1.5;
/** The study's figure, units: its heights are fractions of it, so of any body's `tall`. */
const STUDY_TALL = 30;
/** Where the mend tops out, a share of `tall` over the feet: the chest (18 u of 30). */
export const MEND_CHEST = 18 / STUDY_TALL;
/** How far the thread stops short of the ally's feet, px: 0.9 of a body radius. */
export const THREAD_SHORT = ACTOR_RADIUS * 0.9;
/** How far the thread starts out from the spirit's feet, px. */
export const THREAD_OUT = 7;

/** The health bar's line over a body at `at`, `tall` px high: world y. */
export function lineOf(at: Point, tall: number): number {
  return at.y - tall - HEADROOM;
}

/** `painter` held under the line of the body at `at`, `tall` px high. */
export function underBar(painter: SignaturePainter, at: Point, tall: number): SignaturePainter {
  return underLine(painter, lineOf(at, tall) + LINE_PAD);
}

/** A share `n` of the study figure's units over the feet of a body `tall` px high: world y. */
function up(at: Point, tall: number, n: number): number {
  return at.y - (tall * n) / STUDY_TALL;
}

function perp(d: Point): Point {
  return { x: -d.y, y: d.x };
}

// --- The mend --------------------------------------------------------------------

/** How far the mend's gathering ash starts out from the feet, px, and how far its feet flakes lie. */
export const MEND_SPREAD = (14 + 3) * 1.3 + 3;

/** Eight flakes condensing inward to the hem of a body at `at`, `tall` high, as `t` grows 0..1. */
function hemGather(
  painter: SignaturePainter,
  at: Point,
  tall: number,
  t: number,
  rnd: Rnd,
  alpha: number,
): void {
  const ring = 14 * (1 - t) + 3;
  const ry = Math.min(ring * 0.35, tall * 0.2);
  const cy = up(at, tall, 3);
  for (let index = 0; index < 8; index += 1) {
    const angle = (index / 8) * TURN + rnd() * 0.5;
    const rr = 0.8 + rnd() * 0.5;
    const p = { x: at.x + Math.cos(angle) * ring * rr, y: cy + Math.sin(angle) * ry * rr };
    flake(painter, p, 1.4 + rnd(), rnd, alpha * (0.5 + t * 0.5));
  }
}

/**
 * The mend on a living body at `at`, `tall` px high (the study's `mend`):
 * ash gathers inward at the hem, a core thread climbs from the hem to the
 * chest with two green risers beside it, and settles. `t` 0 nothing, 1
 * settled. Held under the body's line.
 */
export function mend(
  painter: SignaturePainter,
  at: Point,
  tall: number,
  t: number,
  rnd: Rnd,
  alpha = 1,
): void {
  const k = clamp01(t);
  const held = underBar(painter, at, tall);
  hemGather(held, at, tall, Math.min(1, k * 1.3), rnd, 0.9 * alpha);
  if (k > 0.25) {
    const h = (k - 0.25) / 0.75;
    const top = up(at, tall, 6 + 12 * h);
    held.lineStyle(2.2, SPIRIT_CORE, 0.5 * alpha * (1 - h * 0.3));
    held.lineBetween(at.x, up(at, tall, 3), at.x, top);
    held.lineStyle(1.3, SPIRIT_GREEN, 0.6 * alpha);
    for (const side of [-2.6, 2.6]) {
      held.lineBetween(at.x + side, up(at, tall, 4), at.x + side, up(at, tall, 4 + 9 * h));
    }
    held.fillStyle(SPIRIT_CORE, 0.75 * alpha * (1 - h * 0.25));
    held.fillCircle(at.x, top, 2.8 + 1.4 * h);
  }
  for (let index = 0; index < 3; index += 1) {
    const p = { x: at.x + (rnd() - 0.5) * 14, y: at.y + 2 + rnd() * 3 };
    flake(held, p, 1.3 + rnd() * 0.6, rnd, 0.8 * alpha * k);
  }
}

// --- The thread ------------------------------------------------------------------

/**
 * The thread's run along the ground from a spirit's feet `from` to an
 * ally's feet `to`, `t` 0..1, whole by two thirds: an ash-dark underline,
 * eight flakes along it and, once arrived, a core head `THREAD_SHORT` short
 * of the feet. `fromOut` moves the start out from `from`, px.
 */
export function mendRun(
  painter: SignaturePainter,
  from: Point,
  to: Point,
  t: number,
  rnd: Rnd,
  alpha = 1,
  fromOut = THREAD_OUT,
): void {
  const d = dir(from, to);
  const side = perp(d);
  const reach = clamp01(t * 1.5);
  const a0 = step(from, d, fromOut);
  const a1 = step(to, d, -THREAD_SHORT);
  const end = along(a0, a1, reach);
  painter.lineStyle(1.6, ASH_DARK, 0.35 * alpha);
  painter.lineBetween(a0.x, a0.y, end.x, end.y);
  for (let index = 0; index < 8; index += 1) {
    const p = step(along(a0, a1, ((index + 0.5) / 8) * reach), side, (rnd() - 0.5) * 4);
    flake(painter, p, 1.7 + rnd(), rnd, 0.9 * alpha);
  }
  if (reach >= 1) {
    painter.fillStyle(SPIRIT_CORE, 0.5 * alpha);
    painter.fillCircle(a1.x, a1.y, 2.4);
  }
}

/** Where the mend is in a thread at `t`: it climbs over the second half, once the run has arrived. */
export function threadClimb(t: number): number {
  return clamp01((t - 0.5) / 0.5);
}

/**
 * The thread (the study's `mendThread`): the run on `ground` from `from`
 * to the ally at `to`, `tall` px high, and the mend climbing it on `air`
 * once the run arrives. A spirit's heal is one message, the spirit its
 * source and the ally its target: both ends are its. `climb` false leaves
 * the mend off (a heal that found the ally at full Health).
 */
export function mendThread(
  ground: SignaturePainter,
  air: SignaturePainter,
  from: Point,
  to: Point,
  tall: number,
  t: number,
  rnd: Rnd,
  alpha = 1,
  options: { readonly fromOut?: number; readonly climb?: boolean } = {},
): void {
  mendRun(ground, from, to, t, rnd, alpha, options.fromOut);
  const climb = threadClimb(t);
  if (options.climb !== false && climb > 0) {
    mend(air, to, tall, climb, rnd, alpha);
  }
}

// --- The lidded urn --------------------------------------------------------------

/**
 * Board A's urn at `b` under Life's iron lid (the study's `lidUrn`):
 * `lift` 0 shut, 1 blown clear toward `d`. The urn stands on a spirit
 * `tall` px high, and the lid never rises over its line.
 */
export function lidUrn(
  painter: SignaturePainter,
  b: Point,
  lift: number,
  d: Point,
  tall: number,
  alpha = 1,
): void {
  urn(painter, b, 0, d, alpha);
  urnLid(
    underBar(painter, b, tall),
    b,
    clamp01(lift),
    d,
    alpha,
    tall + HEADROOM - LID_SEAT - LID_REACH - LINE_PAD,
  );
}

// --- Life's rain -------------------------------------------------------------------

/** How far under the shortest body's line the rain keeps, px: a flake's reach and its jitter. */
export const RAIN_PAD = 6;
/** The study's arc over the column-to-ally line, px, before it is lowered. */
const RAIN_ARC = 22;

/** How high over the ground the rain may go, px: under the shortest body it touches, `low` px high. */
export function rainHeadroom(low: number): number {
  return Math.max(0, low + HEADROOM - RAIN_PAD);
}

/** How high the column rises over the urn's feet, px: 26 u of a 30 u spirit, under the shortest line. */
export function columnHigh(urnTall: number, low: number): number {
  return Math.max(LID_SEAT, Math.min((urnTall * 26) / STUDY_TALL, rainHeadroom(low)));
}

/**
 * The column of ash rising out of the urn at `b`, `high` px at most over
 * its feet, `t` 0..1 over the rain: up by just over half way.
 */
export function lifeColumn(
  painter: SignaturePainter,
  b: Point,
  high: number,
  t: number,
  rnd: Rnd,
  alpha = 1,
): void {
  const rise = clamp01(t * 1.8);
  if (rise <= 0) {
    return;
  }
  const mouth = { x: b.x, y: b.y - LID_SEAT };
  const top = { x: b.x, y: b.y - LID_SEAT - (high - LID_SEAT) * rise };
  painter.lineStyle(3, ASH, 0.55 * alpha);
  painter.lineBetween(mouth.x, mouth.y, top.x, top.y);
  painter.lineStyle(1, SPIRIT_CORE, 0.5 * alpha);
  painter.lineBetween(mouth.x, mouth.y, top.x, top.y);
  for (let index = 0; index < 6; index += 1) {
    const p = along(mouth, top, rnd());
    flake(painter, { x: p.x + (rnd() - 0.5) * 6, y: p.y }, 1.6 + rnd(), rnd, 0.9 * alpha);
  }
}

/** A rain's urn: its feet, and how tall its spirit stands, px. */
export interface RainUrn {
  readonly at: Point;
  readonly tall: number;
}

/** A body the rain falls on: its feet and how tall it stands, px. */
export interface RainBody {
  readonly at: Point;
  readonly tall: number;
}

/**
 * The rain onto one healed `body` (the study's `lifeRain`, lowered), `t`
 * 0..1 over the rain. From the urn: seven flakes arc from the column's top
 * down onto the hem, never higher over the ground line beneath them than
 * `rainHeadroom(low)`, `low` the shortest body the rain touches; the mend
 * climbs as they land. With no urn: the flakes fall from under the body's
 * own line onto its hem, and the mend climbs.
 */
export function lifeRain(
  painter: SignaturePainter,
  source: RainUrn | undefined,
  body: RainBody,
  low: number,
  t: number,
  rnd: Rnd,
  alpha = 1,
): void {
  const k = clamp01(t);
  const hem = (body.tall * 4) / STUDY_TALL;
  if (source === undefined) {
    const fall = clamp01(k / 0.6);
    const from = lineOf(body.at, body.tall) + RAIN_PAD;
    for (let index = 0; index < 7; index += 1) {
      const f = clamp01(fall * 1.4 - (index / 7) * 0.4);
      const y = from + (body.at.y - hem - from) * f;
      flake(painter, { x: body.at.x + (rnd() - 0.5) * 12, y }, 1.7 + rnd() * 0.9, rnd, 0.9 * alpha);
    }
    if (k > 0.4) {
      mend(painter, body.at, body.tall, (k - 0.4) / 0.6, rnd, alpha);
    }
    return;
  }
  if (k <= 0.35) {
    return;
  }
  const r = clamp01((k - 0.35) / 0.65);
  const roof = rainHeadroom(low);
  const full = columnHigh(source.tall, low);
  const start = LID_SEAT + (full - LID_SEAT) * clamp01(k * 1.8);
  const arc = Math.max(0, Math.min(RAIN_ARC, roof - Math.max(full, hem)));
  for (let index = 0; index < 7; index += 1) {
    const s = ((index + 0.5) / 7) * Math.min(1, r * 1.25);
    const g = along(source.at, body.at, s);
    const high = Math.min(roof, start * (1 - s) + hem * s + Math.sin(s * Math.PI) * arc);
    flake(
      painter,
      { x: g.x + (rnd() - 0.5) * 4, y: g.y - high + (rnd() - 0.5) * 3 },
      1.7 + rnd() * 0.9,
      rnd,
      0.9 * alpha,
    );
  }
  if (r > 0.55) {
    mend(painter, body.at, body.tall, (r - 0.55) / 0.45, rnd, alpha);
  }
}
