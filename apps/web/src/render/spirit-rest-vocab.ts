/**
 * The Spirit rest vocabulary (#5660, ADR-0070): Channeling board H's
 * shapes, after `docs/art/5273-spirit-rest-study.md` § Family language,
 * ported from `scripts/assets/spirit-rest-vocab.mjs` at one study unit to
 * the world px, on top of boards A to G's kits (unchanged). Board H invents
 * nothing: it puts the family's hex and shard where the message says.
 *
 * - **The seats**: board B's hex pin (stake, chain, iron tag; no hue, no
 *   cuff, no band) at a seat of its own on the foe. The **yoke** (Painful
 *   Bond) an iron bar across the shoulders, chained down to a stake at each
 *   side; the **drag** (Lamentation) one chain laid on the ground from the
 *   hem to a stake behind; the **tap** (Renewing Surge) one chain from the
 *   chest down to a stake ahead of the feet. High and wide, low and long,
 *   mid and vertical, beside board B's feet and hand.
 * - **The payoffs on the iron**: the drag bite (Lamentation's damage on a
 *   `marked` hit) lights the laid chain and throws ash off it; the tap run
 *   (Renewing Surge's pulse) runs ash down the chain into the stake.
 * - **The spread** (Clamor of Souls): out of the struck foe's chest a
 *   straight short streak of ash toward each other foe hit, board F's shard
 *   standing in each, pointing away from the struck foe.
 *
 * Heights on a body are fractions of its `tall` (the study's units are a
 * player's), widths and the ground are px. Nothing reaches a body's health
 * bar line (`at.y - tall - 8`): every look is held under it (`underLine`),
 * and every drift starts low enough not to be pressed flat on it
 * (`driftUnder`). No amount drives any of it. 7H2 adds the lids to this file.
 */

import { ACTOR_RADIUS } from "./arena-snapshot.js";
import type { Rnd } from "./dark-strikes.js";
import { clamp01 } from "./fire-signatures.js";
import type { Point, SignaturePainter } from "./skill-signatures.js";
import { CENTRE_AT, type ChannelBody, shardIn } from "./spirit-channel-vocab.js";
import { driftUnder, RELEASE_CEIL } from "./spirit-strike-vocab.js";
import {
  along,
  ASH,
  ASH_DARK,
  ashDrift,
  chain,
  dir,
  flake,
  IRON,
  IRON_LIT,
  SPIRIT_CORE,
  stake,
  step,
} from "./spirit-vocab.js";
import { barLine, hemOf, TAG_DISC, underLine } from "./spirit-weapon-vocab.js";
import { STACK_HEIGHT } from "./sprite-stack.js";
import { chestAt } from "./steel-vocab.js";

/** The three hexes, by their tags' glyphs. */
export type RestHex = "bond" | "lament" | "surge";

/** A body a seat is drawn on: its feet and how tall it stands, px. */
export type SeatBody = Pick<ChannelBody, "at" | "tall">;

/** The yoke's half width, px, and how high over the body centre it sits, study units of a player. */
export const YOKE_HALF = 13;
export const YOKE_Y = 10.5;
/** The drag's length along the ground, px. */
export const DRAG_LEN = 20;
/** The spread's streak out of the struck foe, px long and wide. */
export const SPREAD_LEN = 7;
export const SPREAD_W = 1.6;
/**
 * How far under the struck foe's health bar line the spread's far end is
 * held, px: 0.5 under it, its half width counted. The study's
 * `BAR - 0.5 - SPREAD_W / 2` over the centre, measured from the line as
 * 7G1's `RELEASE_CEIL` is, since a web body's centre sits a share of its
 * `tall` under it.
 */
export const SPREAD_CEIL = 0.5 + SPREAD_W / 2;

/** How tall the player the study's units are drawn on stands, px. */
export const SEAT_TALL = STACK_HEIGHT * ACTOR_RADIUS;
/** A stake's head over its point, px: board A's stake. */
const HEAD = 7;
/** Where the yoke's stakes stand under the feet, px, and how far out past the bar's ends. */
const YOKE_STAKE_DOWN = 5;
const YOKE_STAKE_OUT = 1;
/** Where the tap's stake stands from the feet, px: a little to the side, ahead. */
const TAP_STAKE_SIDE = 6;
const TAP_STAKE_DOWN = 10;
/** The drag's tag along its chain, from the hem. */
const DRAG_TAG = 0.6;

/** The body centre of `body`: the study's `b`, a share of its height over its feet. */
function centreOf({ at, tall }: SeatBody): Point {
  return { x: at.x, y: at.y - tall * CENTRE_AT };
}

/** `painter` held under the line of `body`, and the top its drifts start under. */
function heldOn(
  painter: SignaturePainter,
  { at, tall }: SeatBody,
): { held: SignaturePainter; top: number } {
  const line = barLine(at, tall);
  return { held: underLine(painter, line), top: line + RELEASE_CEIL };
}

/** `n` flakes drifting off `p` along `d`, `k` gone, starting under `top` and rising only as far as there is room. */
function driftHeld(
  painter: SignaturePainter,
  top: number,
  p: Point,
  n: number,
  d: Point,
  k: number,
  rnd: Rnd,
  alpha: number,
): void {
  const drift = driftUnder(p, d, k, top);
  ashDrift(painter, drift.from, n, drift.d, k, rnd, alpha);
}

// --- The tags ------------------------------------------------------------------------

/**
 * The tag of `kind` at `p` (the study's `restTag`): board B's 5 u iron glyph
 * on its 3.6 u ash disc, the glyph the seat's silhouette, so the close read
 * and the far read agree. `lit` the beat the payoff really happened.
 */
export function restTag(
  painter: SignaturePainter,
  kind: RestHex,
  p: Point,
  k = 1,
  lit = false,
  alpha = 1,
): void {
  const g = (n: number): number => n * k;
  const at = (x: number, y: number): Point => ({ x: p.x + g(x), y: p.y + g(y) });
  const ink = lit ? SPIRIT_CORE : IRON;
  const stroke = (points: Point[], width = 1.1): void => {
    painter.lineStyle(g(width), ink, alpha);
    painter.strokePoints(points, false);
  };
  painter.fillStyle(ASH, 0.9 * alpha);
  painter.fillCircle(p.x, p.y, g(TAG_DISC));
  painter.fillStyle(ASH_DARK, 0.5 * alpha);
  painter.fillCircle(p.x + g(0.5), p.y + g(0.5), g(3.2));
  switch (kind) {
    case "bond": // the yoke: a bar with a tick down at each end
      stroke([at(-2.4, -0.8), at(2.4, -0.8)], 1.4);
      stroke([at(-2, -0.8), at(-2, 2)]);
      stroke([at(2, -0.8), at(2, 2)]);
      break;
    case "lament": // the drag: a bar along the ground, hooked up at one end, a dot at the other
      stroke([at(-2.4, -1.6), at(-2.4, 1.6), at(1.6, 1.6)], 1.2);
      painter.fillStyle(ink, alpha);
      painter.fillCircle(p.x + g(2), p.y + g(1.6), g(0.9));
      break;
    case "surge": // the tap: a stem down into a bar, the ground
      stroke([at(0, -2.4), at(0, 1)]);
      stroke([at(-1.4, -0.4), at(0, 1), at(1.4, -0.4)]);
      stroke([at(-2.2, 2), at(2.2, 2)], 1.3);
      break;
  }
}

// --- The seats -----------------------------------------------------------------------

/**
 * The drag's direction along the ground from `d`, the way "behind" is:
 * flattened to the floor and kept down-screen, so the chain trails into
 * view behind the foe at any facing.
 */
export function dragDir(d: Point): Point {
  const dy = Math.max(0.3, Math.abs(d.y) * 0.45);
  const dx = d.x === 0 ? 0.6 : d.x;
  const n = Math.hypot(dx, dy);
  return { x: dx / n, y: dy / n };
}

/** The yoke's points on `body`: the bar's two ends, the stakes at its sides, their heads, the tag on the bar. */
export function yokePts(body: SeatBody): {
  l: Point;
  r: Point;
  stakes: [Point, Point];
  heads: [Point, Point];
  tagP: Point;
} {
  const y = centreOf(body).y - (YOKE_Y * body.tall) / SEAT_TALL;
  const { x } = body.at;
  const ground = body.at.y + YOKE_STAKE_DOWN;
  const out = YOKE_HALF + YOKE_STAKE_OUT;
  return {
    l: { x: x - YOKE_HALF, y },
    r: { x: x + YOKE_HALF, y },
    stakes: [
      { x: x - out, y: ground },
      { x: x + out, y: ground },
    ],
    heads: [
      { x: x - out, y: ground - HEAD },
      { x: x + out, y: ground - HEAD },
    ],
    tagP: { x: x - 5, y },
  };
}

/**
 * The drag's points on `body` with "behind" toward `d`: the hem point at
 * the body's rim (the study's body radius, scaled with `tall`, so the bite
 * at a hit lies on the worn drag), the stake on the ground `DRAG_LEN` out along `dragDir`,
 * its head and the tag on the chain.
 */
export function dragPts(
  body: SeatBody,
  d: Point,
): { h: Point; stake: Point; head: Point; tagP: Point } {
  const dd = dragDir(d);
  const h = step(hemOf(body.at), dd, (ACTOR_RADIUS * body.tall) / SEAT_TALL);
  const st = step(h, dd, DRAG_LEN);
  const head = { x: st.x, y: st.y - HEAD };
  return { h, stake: st, head, tagP: along(h, head, DRAG_TAG) };
}

/** The tap's points on `body`: the chest, the stake ahead of the feet and a little to the side, its head, the tag on the head. */
export function tapPts(body: SeatBody): { ch: Point; stake: Point; head: Point; tagP: Point } {
  const ch = chestAt(body.at, body.tall);
  const st = { x: body.at.x + TAP_STAKE_SIDE, y: body.at.y + TAP_STAKE_DOWN };
  const head = { x: st.x, y: st.y - HEAD };
  return { ch, stake: st, head, tagP: { x: head.x, y: head.y - 1 } };
}

/** How a seat is drawn: its chains `taut` 0 slack to 1, its stakes `k` driven in, its alpha, its tag lit. */
export interface SeatLook {
  readonly taut?: number;
  readonly k?: number;
  readonly alpha?: number;
  readonly lit?: boolean;
}

/** Which layer of a seat to draw: the ground's (`under`), the body's (`over`), or both. */
export type SeatPart = "under" | "over" | "both";

/**
 * The yoke worn (Painful Bond, the study's `yoke`): an iron bar across the
 * shoulders, wider than the body, its top edge lit, a disc at each end, a
 * chain from each end straight down to a stake at the body's side. The bar
 * and chains are the body's layer, the stakes the ground's.
 */
export function yoke(
  painter: SignaturePainter,
  body: SeatBody,
  look: SeatLook = {},
  part: SeatPart = "both",
): void {
  const alpha = look.alpha ?? 1;
  const taut = look.taut ?? 1;
  const { held } = heldOn(painter, body);
  const { l, r, stakes, heads, tagP } = yokePts(body);
  if (part !== "over") {
    for (const p of stakes) {
      stake(held, p, alpha, look.k ?? 1);
    }
  }
  if (part === "under") {
    return;
  }
  held.lineStyle(3.2, ASH_DARK, 0.6 * alpha);
  held.lineBetween(l.x, l.y, r.x, r.y);
  held.lineStyle(2.2, IRON, alpha);
  held.lineBetween(l.x, l.y, r.x, r.y);
  held.lineStyle(0.5, look.lit === true ? SPIRIT_CORE : IRON_LIT, 0.9 * alpha);
  held.lineBetween(l.x + 1, l.y - 0.7, r.x - 1, r.y - 0.7);
  held.fillStyle(IRON, alpha);
  held.fillCircle(l.x, l.y, 1.4);
  held.fillCircle(r.x, r.y, 1.4);
  chain(held, l, heads[0], 3, 3 * (1 - taut), alpha);
  chain(held, r, heads[1], 3, 3 * (1 - taut), alpha);
  restTag(held, "bond", tagP, 1, look.lit ?? false, alpha);
}

/**
 * The drag worn (Lamentation, the study's `drag`): one chain laid flat on
 * the ground from the hem to a stake behind the foe, a dark ash line under
 * it so it reads as lying, the tag on the chain. All of it the ground's.
 */
export function drag(
  painter: SignaturePainter,
  body: SeatBody,
  d: Point,
  look: SeatLook = {},
): void {
  const alpha = look.alpha ?? 1;
  const taut = look.taut ?? 1;
  const { held } = heldOn(painter, body);
  const { h, stake: st, head, tagP } = dragPts(body, d);
  held.lineStyle(3.4, ASH_DARK, 0.55 * alpha);
  held.lineBetween(h.x, h.y, head.x, head.y);
  stake(held, st, alpha, look.k ?? 1);
  chain(held, h, head, 5, 2.5 * (1 - taut), alpha);
  restTag(held, "lament", tagP, 1, look.lit ?? false, alpha);
}

/**
 * The tap worn (Renewing Surge, the study's `tap`): one chain from the
 * chest down to a stake driven ahead of the feet, an iron disc at the
 * chest, the tag on the stake's head like a cap. The chain, disc and tag
 * are the body's layer, the stake the ground's.
 */
export function tap(
  painter: SignaturePainter,
  body: SeatBody,
  look: SeatLook = {},
  part: SeatPart = "both",
): void {
  const alpha = look.alpha ?? 1;
  const taut = look.taut ?? 1;
  const { held } = heldOn(painter, body);
  const { ch, stake: st, head, tagP } = tapPts(body);
  if (part !== "over") {
    stake(held, st, alpha, look.k ?? 1);
  }
  if (part === "under") {
    return;
  }
  chain(held, ch, head, 4, 2.5 * (1 - taut), alpha);
  held.fillStyle(IRON, alpha);
  held.fillCircle(ch.x, ch.y, 1.3);
  restTag(held, "surge", tagP, 1, look.lit ?? false, alpha);
}

/** A hex worn at its seat, by kind (the study's `wornHex`); the drag is all the ground's. */
export function wornHex(
  painter: SignaturePainter,
  kind: RestHex,
  body: SeatBody,
  d: Point,
  look: SeatLook = {},
  part: SeatPart = "both",
): void {
  if (kind === "bond") {
    yoke(painter, body, look, part);
  } else if (kind === "surge") {
    tap(painter, body, look, part);
  } else if (part !== "over") {
    drag(painter, body, d, look);
  }
}

/** The stakes a seat drives into the ground. */
function stakesOf(kind: RestHex, body: SeatBody, d: Point): Point[] {
  if (kind === "bond") {
    return yokePts(body).stakes;
  }
  return kind === "lament" ? [dragPts(body, d).stake] : [tapPts(body).stake];
}

/**
 * The pin settling (the study's `pinSettle`, the land on each foe hexed):
 * the stakes drive in and the chains draw taut, `k` 0 the arrival to 1
 * seated, the tag `lit` in its last beat. The seat only; `settlePuff` is
 * the ash off each stake.
 */
export function pinSettle(
  painter: SignaturePainter,
  kind: RestHex,
  body: SeatBody,
  d: Point,
  k: number,
  lit = false,
  part: SeatPart = "both",
): void {
  const kk = clamp01(k);
  wornHex(
    painter,
    kind,
    body,
    d,
    { k: 0.4 + 0.6 * kk, taut: kk, alpha: 0.5 + 0.5 * kk, lit },
    part,
  );
}

/** The settle's ash puffing off each stake as it bites the ground, `k` 0..1 of the settle. */
export function settlePuff(
  painter: SignaturePainter,
  kind: RestHex,
  body: SeatBody,
  d: Point,
  k: number,
  rnd: Rnd,
): void {
  const kk = clamp01(k);
  const { held, top } = heldOn(painter, body);
  for (const p of stakesOf(kind, body, d)) {
    driftHeld(held, top, p, 3, { x: 0, y: -1 }, 0.2 + kk * 0.6, rnd, 0.9 * (1 - kk * 0.5));
  }
}

/**
 * A hex's end (the study's `hexEnd`, board B's 500 ms `onBody` end): the
 * chains crumble to ash from the body down and the stakes fade. `k` 0
 * whole, 1 gone.
 */
export function hexEnd(
  painter: SignaturePainter,
  kind: RestHex,
  body: SeatBody,
  d: Point,
  k: number,
  rnd: Rnd,
): void {
  const kk = clamp01(k);
  wornHex(painter, kind, body, d, { alpha: 1 - kk });
  const { held } = heldOn(painter, body);
  const links: [Point, Point][] = [];
  if (kind === "bond") {
    const { l, r, heads } = yokePts(body);
    links.push([l, heads[0]], [r, heads[1]]);
  } else if (kind === "lament") {
    const { h, head } = dragPts(body, d);
    links.push([h, head]);
  } else {
    const { ch, head } = tapPts(body);
    links.push([ch, head]);
  }
  for (const [p, q] of links) {
    for (let index = 0; index < 4; index += 1) {
      const t = (index + 0.5) / 4;
      if (t > kk + 0.25) {
        continue;
      }
      const m = along(p, q, t);
      const at = { x: m.x + (rnd() - 0.5) * 3, y: m.y + kk * 4 + rnd() * 2 };
      flake(held, at, 1.3, rnd, 0.8 * (1 - kk * 0.6));
    }
  }
}

// --- The payoffs on the iron ---------------------------------------------------------

/**
 * The drag bite's iron (the study's `dragBite`, Lamentation's damage on a
 * `marked` hit): the drag with its tag lit and the core along the laid
 * chain, thinning as `t` goes 0 the hit to 1 faded. One size for every hit.
 * The ground's; `biteAsh` is the ash thrown up off it.
 */
export function dragBite(painter: SignaturePainter, body: SeatBody, d: Point, t: number): void {
  const tt = clamp01(t);
  drag(painter, body, d, { lit: tt < 0.7 });
  const { held } = heldOn(painter, body);
  const { h, head } = dragPts(body, d);
  held.lineStyle(1.2 * (1 - tt), SPIRIT_CORE, 0.9 * (1 - tt));
  held.lineBetween(h.x, h.y, head.x, head.y);
}

/** The ash the drag bite throws up off the laid chain, `t` 0 the hit to 1 faded. */
export function biteAsh(
  painter: SignaturePainter,
  body: SeatBody,
  d: Point,
  t: number,
  rnd: Rnd,
): void {
  const tt = clamp01(t);
  const { held, top } = heldOn(painter, body);
  const { h, head } = dragPts(body, d);
  for (let index = 0; index < 3; index += 1) {
    const p = along(h, head, 0.2 + index * 0.3);
    driftHeld(held, top, p, 2, { x: 0, y: -1 }, 0.3 + tt * 0.6, rnd, 0.9 * (1 - tt * 0.5));
  }
}

/**
 * The tap run (the study's `tapRun`, Renewing Surge's pulse): a core point
 * at the chest spends itself into flakes running down the chain into the
 * stake, and puffs at the head as they arrive, the tag lit at first. `t` 0
 * the pulse, 1 run out. Never sized by the amount.
 */
export function tapRun(
  painter: SignaturePainter,
  body: SeatBody,
  t: number,
  rnd: Rnd,
  alpha = 1,
): void {
  const tt = clamp01(t);
  const { held, top } = heldOn(painter, body);
  const { ch, head } = tapPts(body);
  tap(held, body, { lit: tt < 0.6, alpha }, "over");
  held.fillStyle(SPIRIT_CORE, 0.9 * (1 - tt) * alpha);
  held.fillCircle(ch.x, ch.y, 1.6 * (1 - tt));
  for (let index = 0; index < 4; index += 1) {
    const k = clamp01(tt * 1.3 - index * 0.12);
    if (k <= 0 || k >= 1) {
      continue;
    }
    const p = along(ch, head, k);
    flake(held, { x: p.x + (rnd() - 0.5) * 1.5, y: p.y }, 1.3, rnd, 0.95 * alpha);
  }
  if (tt > 0.5) {
    driftHeld(
      held,
      top,
      head,
      3,
      { x: 0.4, y: -1 },
      (tt - 0.5) * 1.4,
      rnd,
      0.9 * (1.5 - tt) * alpha,
    );
  }
}

// --- The spread: Clamor of Souls -----------------------------------------------------

/**
 * The far end of a spread streak out of the struck foe `struck` toward
 * another foe at `to` (the study's `spreadEnd`): `SPREAD_LEN` out of the
 * chest toward the other's chest, or less than half the way, never higher
 * than `SPREAD_CEIL` under the struck foe's line.
 */
export function spreadEnd(struck: SeatBody, to: SeatBody): Point {
  const ch = chestAt(struck.at, struck.tall);
  const aim = chestAt(to.at, to.tall);
  const len = Math.min(SPREAD_LEN, Math.hypot(aim.x - ch.x, aim.y - ch.y) * 0.45);
  const e = step(ch, dir(ch, aim), len);
  return { x: e.x, y: Math.max(e.y, barLine(struck.at, struck.tall) + SPREAD_CEIL) };
}

/**
 * The spread (the study's `spread`): out of the struck foe's chest, a
 * straight short streak of ash toward each other foe hit, its two flakes
 * off the end, and board F's shard standing in each, unlit, pointing away
 * from the struck foe. The struck foe's own shard is the hand strike's.
 * `k` 0 the streaks whole, 1 thinned to hairlines; the shards stay.
 */
export function spread(
  painter: SignaturePainter,
  struck: SeatBody,
  foes: readonly ChannelBody[],
  k: number,
  rnd: Rnd,
  alpha = 1,
): void {
  const kk = clamp01(k);
  const { held, top } = heldOn(painter, struck);
  const ch = chestAt(struck.at, struck.tall);
  for (const foe of foes) {
    const e = spreadEnd(struck, foe);
    held.lineStyle((SPREAD_W + 0.8) * (1 - kk * 0.6), ASH_DARK, 0.7 * alpha);
    held.lineBetween(ch.x, ch.y, e.x, e.y);
    held.lineStyle(SPREAD_W * (1 - kk * 0.6), ASH, 0.95 * alpha);
    held.lineBetween(ch.x, ch.y, e.x, e.y);
    driftHeld(held, top, e, 1, { x: dir(ch, e).x * 0.5, y: -1 }, 0.3 + kk * 0.4, rnd, 0.8 * alpha);
    shardIn(painter, foe, ch, rnd, { lit: false, alpha });
  }
  if (kk < 1) {
    held.fillStyle(SPIRIT_CORE, 0.8 * alpha);
    held.fillCircle(ch.x, ch.y, 1.4 * (1 - kk));
  }
}
