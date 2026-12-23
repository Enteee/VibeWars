/**
 * Spawning Power board J's kit (#5681, study #5670 `spirit-spend-vocab.mjs`):
 * the spirits a spell spends.
 *
 * - **The spend**: at the ground where the spent spirit stood (`spent`), a
 *   core flash at its feet and a flat ring of ash flung out along the
 *   ground from just outside the spirit's plate, foreshortened, its flakes
 *   riding it. Level and out, never up: the wind that rises off the same
 *   spot is board A's and the renderer's, and 7F1's blown lid goes up out
 *   of an urn's mouth.
 * - **The lord tells** (#5678): board A's iron held at the casting hand,
 *   never laid while worn, never a shell. **The lead** (Ritual Lord) hangs
 *   two links and a small weight from a hand link; **the twist** (Soul
 *   Twisting) turns a loop of four links round the hand. Each condenses on
 *   the land and ends laid (spent by a use, lit) or dropped (ran out).
 * - **The chain to a spirit** (#5678, Signet of Binding): board A's bind
 *   aimed at a body, snapped taut from her hand to a standing spirit's feet,
 *   a stake driven there.
 *
 * At 1 px per unit, as the study's board. Board A's palette and flakes,
 * unchanged; nothing is drawn over the feet by more than the ring's own
 * depth (`underLine`, the last guard).
 */

import { ACTOR_RADIUS } from "./arena-snapshot.js";
import { type Rnd, TURN } from "./dark-strikes.js";
import { clamp01 } from "./fire-signatures.js";
import type { Point, SignaturePainter } from "./skill-signatures.js";
import { CAST_CLEAR, CAST_CORE, castHand, handCast } from "./spirit-heal-vocab.js";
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
  unitRing,
} from "./spirit-vocab.js";
import { barLine, underLine } from "./spirit-weapon-vocab.js";

/** The spend's ring at its start, px: just outside the spirit's 12.5 px plate. */
export const SPENT_R0 = 15;
/** The spend's ring at its end, px. */
export const SPENT_R = 26;
/** How far the ring is foreshortened, front to back over side to side. */
export const SPENT_RY = 0.42;
/** How long the spend plays, s: 7D1's payout. */
export const SPENT_SECONDS = 0.6;

const FLAKES = 12;
/** How far a flake rides out past the ring at most, a share of it. */
const FLAKE_OUT = 0.12;
/** The largest flake the ring carries, px, with the irregular quad's stretch. */
const FLAKE_R = (1.7 + 0.8) * 1.2;
/** The flash's halo and its point at the start, px. */
const HALO_R = 5;
const POINT_R = 2.2;
/** How far under the feet the ring's centre sits, px: the study's `at(p, 0, 1)`. */
const DROP = 1;

/** How far the spend reaches from the feet it is flung at, px: sideways, and up or down. */
export const spentReach = {
  side: SPENT_R * (1 + FLAKE_OUT) + FLAKE_R + 1.5,
  up: SPENT_R * SPENT_RY * (1 + FLAKE_OUT) + FLAKE_R - DROP + 1.5,
  down: SPENT_R * SPENT_RY * (1 + FLAKE_OUT) + FLAKE_R + DROP + 1.5,
} as const;

function ellipse(c: Point, rx: number, ry: number, count = 28): Point[] {
  const ring = unitRing(count);
  const points: Point[] = new Array<Point>(count);
  for (let index = 0; index < count; index += 1) {
    points[index] = { x: c.x + (ring.cos[index] ?? 0) * rx, y: c.y + (ring.sin[index] ?? 0) * ry };
  }
  return points;
}

/**
 * The spend at `feet`, where the spent spirit stood: on `ground` the flat
 * ring of ash (ash dark under ash) growing from `SPENT_R0` to `SPENT_R`,
 * foreshortened by `SPENT_RY`, twelve flakes riding it, fading to half as
 * it grows; on `air` over the first half, the core flash at the feet
 * shrinking to nothing. `t` 0 the message, 1 spent. No flake rises.
 * Either painter `undefined` leaves its half undrawn.
 */
export function spentRing(
  ground: SignaturePainter | undefined,
  air: SignaturePainter | undefined,
  feet: Point,
  t: number,
  rnd: Rnd,
  alpha = 1,
): void {
  const k = clamp01(t);
  const c = { x: feet.x, y: feet.y + DROP };
  const rx = SPENT_R0 + (SPENT_R - SPENT_R0) * k;
  const ry = rx * SPENT_RY;
  if (ground !== undefined) {
    const level = underLine(ground, feet.y - spentReach.up);
    const fade = 1 - k * 0.5;
    const ring = ellipse(c, rx, ry);
    level.lineStyle(3, ASH_DARK, 0.75 * fade * alpha);
    level.strokePoints(ring, true);
    level.lineStyle(1.3, ASH, 0.95 * fade * alpha);
    level.strokePoints(ring, true);
    for (let index = 0; index < FLAKES; index += 1) {
      const angle = (index / FLAKES) * TURN + 0.2 + (rnd() - 0.5) * 0.3;
      const out = 1 + FLAKE_OUT * rnd();
      const p = { x: c.x + Math.cos(angle) * rx * out, y: c.y + Math.sin(angle) * ry * out };
      flake(level, p, 1.7 + rnd() * 0.8, rnd, 0.95 * fade * alpha);
    }
  }
  if (air !== undefined && k < 0.5) {
    const shrink = 1 - k / 0.5;
    const flash = underLine(air, feet.y - spentReach.up);
    flash.fillStyle(SPIRIT_CORE, 0.35 * alpha);
    flash.fillCircle(c.x, c.y, HALO_R * shrink);
    flash.fillStyle(SPIRIT_CORE, 0.95 * alpha);
    flash.fillCircle(c.x, c.y, POINT_R * shrink);
  }
}

// --- The lord tells ----------------------------------------------------------------

/** The two elite skills' tells: Ritual Lord's lead and Soul Twisting's twist. */
export type Lord = "lead" | "twist";

/** The tell each lord status wears, by status id; `undefined` for any other. */
export function lordOf(statusId: string): Lord | undefined {
  return statusId === "ritual-lord" ? "lead" : statusId === "soul-twisting" ? "twist" : undefined;
}

/** The lead's drop under the hand link, px. */
export const LEAD_LEN = 5.5;
/** The twist's loop radius round the hand, px, centre to the links' middle. */
export const TWIST_R = 3;
/** The hand link's radius, px: the ring both tells hang from. */
export const HAND_LINK = 1.6;
/** How far under the bar line the twist's middle sits at the highest, px: its loop's outer edge 0.5 px under it. */
export const TWIST_CEIL = 0.5 + TWIST_R + 2.45;
/** The lead's weight, px, and how far under the links' end it hangs. */
const WEIGHT_R = 1.3;
const WEIGHT_DROP = 0.6;
/** How far over the feet line the lead's weight stays at the lowest, px: the study's measurement. */
export const LEAD_CLEAR = 4.4;
/** How far over the feet the hand is held at the lowest, px, so the lead never reaches the ground. */
const LEAD_FLOOR = HAND_LINK + LEAD_LEN + WEIGHT_DROP + WEIGHT_R + LEAD_CLEAR;
/** The lord tells' flash at the hand, px. */
const LORD_CORE = 3.2;
/** How far ahead of the feet a laid tell's end lies, px, and how far toward the facing. */
const LAID_AHEAD = ACTOR_RADIUS + 10;
const LAID_DEPTH = 6;
const LOOSE_DRIFT = dir({ x: 0, y: 0 }, { x: 0.2, y: -1 });

/** How a lord tell is drawn: its alpha, and whether it is lit (the land). */
export interface TellLook {
  readonly alpha: number;
  readonly lit: boolean;
}

/**
 * The casting hand the lord tells hang from on a body at `at`, `tall` high,
 * facing `facing`: 7E1's `castHand`, held at least `LEAD_FLOOR` over the
 * feet so the lead never reaches the ground when the facing lowers the
 * hand, and never over 7E1's clamp under the bar line.
 */
export function lordHand(at: Point, tall: number, facing: Point): Point {
  const h = castHand(at, tall, facing);
  const top = barLine(at, tall) + CAST_CORE + CAST_CLEAR;
  return { x: h.x, y: Math.max(Math.min(h.y, at.y - LEAD_FLOOR), top) };
}

/** An open iron ring at `c` with its lit edge, board A's stake ring; the edge the core when `lit`. */
function ironRing(
  painter: SignaturePainter,
  c: Point,
  r: number,
  alpha: number,
  lit: boolean,
): void {
  painter.lineStyle(1.1, IRON, alpha);
  painter.strokeCircle(c.x, c.y, r);
  painter.lineStyle(0.5, lit ? SPIRIT_CORE : IRON_LIT, 0.85 * alpha);
  painter.strokeCircle(c.x - 0.2, c.y - 0.2, r);
}

/**
 * The lead (Ritual Lord) at the hand `h`: the hand link, two links hanging
 * straight from it, `LEAD_LEN` px, and a small iron weight at the end with
 * a lit glint. Held ready, never laid, never reaching the ground.
 */
export function lead(painter: SignaturePainter, h: Point, look: TellLook): void {
  const { alpha, lit } = look;
  const top = { x: h.x, y: h.y + HAND_LINK };
  const end = { x: h.x, y: top.y + LEAD_LEN };
  chain(painter, top, end, 2, 0, alpha);
  painter.fillStyle(IRON, alpha);
  painter.fillCircle(end.x, end.y + WEIGHT_DROP, WEIGHT_R);
  painter.fillStyle(IRON_LIT, 0.85 * alpha);
  painter.fillCircle(end.x - 0.3, end.y + 0.3, 0.5);
  ironRing(painter, h, HAND_LINK, alpha, lit);
  if (lit) {
    painter.fillStyle(SPIRIT_CORE, 0.35 * alpha);
    painter.fillCircle(h.x, h.y, LORD_CORE);
  }
}

/**
 * The twist (Soul Twisting) round the hand `h` on a body at `at`, `tall`
 * high: a closed loop of four links, `TWIST_R` px from its middle, an
 * iron-lit point there. Its middle is held `TWIST_CEIL` under the bar
 * line: when the facing lifts the hand, the loop slides below it.
 */
export function twist(
  painter: SignaturePainter,
  h: Point,
  at: Point,
  tall: number,
  look: TellLook,
): void {
  const { alpha, lit } = look;
  const mid = { x: h.x, y: Math.max(h.y, barLine(at, tall) + TWIST_CEIL) };
  const ring = Array.from({ length: 4 }, (_, index) => {
    const angle = -Math.PI / 4 + (index / 4) * TURN;
    return { x: mid.x + Math.cos(angle) * TWIST_R, y: mid.y + Math.sin(angle) * TWIST_R };
  });
  ring.forEach((corner, index) => {
    chain(painter, corner, ring[(index + 1) % 4] ?? corner, 1, 0, alpha);
  });
  if (lit) {
    painter.fillStyle(SPIRIT_CORE, 0.35 * alpha);
    painter.fillCircle(mid.x, mid.y, LORD_CORE);
  }
  painter.fillStyle(lit ? SPIRIT_CORE : IRON_LIT, 0.6 * alpha);
  painter.fillCircle(mid.x, mid.y, 1.1);
}

/** The tell `lord` worn on a body at `at`, `tall` high, facing `facing`, held under its bar line. */
export function lordTell(
  painter: SignaturePainter,
  lord: Lord,
  at: Point,
  tall: number,
  facing: Point,
  look: TellLook,
): void {
  const held = underLine(painter, barLine(at, tall));
  const h = lordHand(at, tall, facing);
  if (lord === "lead") {
    lead(held, h, look);
  } else {
    twist(held, h, at, tall, look);
  }
}

/**
 * The tell's coming, `k` 0..1 of the settle: 7E1's hand cast's ash rising
 * into the palm, then past half the iron condensing in, `lit` for the
 * settle's lit part. The hand cast is drawn at the lord hand: 7E1's own
 * hand shifted up with its body by what the floor lifted it.
 */
export function lordForm(
  painter: SignaturePainter,
  lord: Lord,
  at: Point,
  tall: number,
  facing: Point,
  k: number,
  lit: boolean,
  rnd: Rnd,
): void {
  const held = underLine(painter, barLine(at, tall));
  const lift = castHand(at, tall, facing).y - lordHand(at, tall, facing).y;
  handCast(held, { x: at.x, y: at.y - lift }, tall, facing, clamp01(k * 1.2), rnd);
  if (k > 0.5) {
    lordTell(painter, lord, at, tall, facing, { alpha: clamp01((k - 0.5) / 0.4), lit });
  }
}

/**
 * The tell's end, `k` 0..1 of the shed. `laid` (a use spent it): the links
 * (three for the lead, four for the twist) laid taut from the hand link to
 * the ground ahead along `facing`, the hand link lit, the core on the hand
 * and on the far end, fading. Not laid (it ran out): the links lying loose
 * at the feet, unlit, ash drifting off them, fading to half. `still` (reduced
 * motion) holds its first frame, with no drift.
 */
export function lordEnd(
  painter: SignaturePainter,
  lord: Lord,
  at: Point,
  tall: number,
  facing: Point,
  options: {
    readonly k: number;
    readonly laid: boolean;
    readonly still: boolean;
    readonly rnd: Rnd;
  },
): void {
  const { laid, still, rnd } = options;
  const k = still ? 0 : clamp01(options.k);
  const held = underLine(painter, barLine(at, tall));
  const n = lord === "lead" ? 3 : 4;
  if (laid) {
    const h = lordHand(at, tall, facing);
    const end = { x: at.x + facing.x * LAID_AHEAD, y: at.y + facing.y * LAID_DEPTH };
    const alpha = 1 - k * 0.8;
    chain(held, { x: h.x, y: h.y + HAND_LINK }, end, n, 0, alpha);
    ironRing(held, h, HAND_LINK, alpha, true);
    held.fillStyle(SPIRIT_CORE, 0.4);
    held.fillCircle(h.x, h.y, LORD_CORE * (1 - k));
    held.fillStyle(SPIRIT_CORE, 0.8);
    held.fillCircle(end.x, end.y, 1.6 * (1 - k));
    return;
  }
  for (let index = 0; index < n; index += 1) {
    const q = {
      x: at.x + facing.x * 4 + (index - (n - 1) / 2) * 4.2 + (rnd() - 0.5) * 2,
      y: at.y + 1 + (rnd() - 0.5) * 2,
    };
    chain(held, q, step(q, { x: 1, y: 0.15 }, 2.6), 1, 0, 0.9 * (1 - k * 0.5));
  }
  if (!still) {
    ashDrift(held, at, 3, LOOSE_DRIFT, 0.2 + k * 0.5, rnd, 0.8);
  }
}

// --- The chain to a spirit ---------------------------------------------------------

/** How far apart the chain's links are, px: a long chain stays a chain. */
export const BIND_STEP = 6;
/** How far short of the spirit's feet the chain ends, toward her, px: where its stake is driven. */
export const BIND_SHORT = 6;
/** How much the laid chain sags at the full cast, px. */
const LAY_SAG = 5;
/** The flash on the last link: its halo and point, px, and how far over the stake's foot. */
const FLASH_HALO = 3.2;
const FLASH_POINT = 1.6;
export const FLASH_UP = 4;
const UP = { x: 0, y: -1 };

/** Where the chain to a spirit at `spirit` ends: `BIND_SHORT` short of its feet toward hers, `feet`. */
export function boundAt(feet: Point, spirit: Point): Point {
  return step(spirit, dir(spirit, feet), BIND_SHORT);
}

/**
 * The lay while casting: `links` links from the hand `h` along `facing`, a
 * link every `BIND_STEP` px, sagging `LAY_SAG` times the `progress`, and
 * three to six flakes of ash rising off the hand (none when `still`).
 */
export function bindLay(
  painter: SignaturePainter,
  h: Point,
  facing: Point,
  links: number,
  progress: number,
  rnd: Rnd,
  still: boolean,
): void {
  chain(painter, h, step(h, facing, links * BIND_STEP), links, LAY_SAG * progress);
  if (!still) {
    ashDrift(painter, h, 3 + Math.round(progress * 3), UP, 0.25 + progress * 0.3, rnd, 0.8);
  }
}

/**
 * The chain to a spirit, snapped taut: one link every `BIND_STEP` px from
 * the hand `h` to `end`, `boundAt` the spirit's feet, four at least, at
 * `alpha`, the core flash on the last link. The stake is `bindStake`'s,
 * under bodies.
 */
export function bindTo(painter: SignaturePainter, h: Point, end: Point, alpha: number): void {
  const links = Math.max(4, Math.round(Math.hypot(end.x - h.x, end.y - h.y) / BIND_STEP));
  chain(painter, h, end, links, 0, alpha);
  painter.fillStyle(SPIRIT_CORE, 0.5 * alpha);
  painter.fillCircle(end.x, end.y - FLASH_UP, FLASH_HALO);
  painter.fillStyle(SPIRIT_CORE, 0.95 * alpha);
  painter.fillCircle(end.x, end.y - FLASH_UP, FLASH_POINT);
}

/** The stake the chain to a spirit drives at `end`, board A's, at `alpha`. */
export function bindStake(painter: SignaturePainter, end: Point, alpha: number): void {
  stake(painter, end, 0.8 * alpha);
}

/** A loose link of a stopped lay at `p`, dropped under where it hung, `rnd` its scatter. */
export function looseLink(painter: SignaturePainter, p: Point, rnd: Rnd, alpha: number): void {
  const q = { x: p.x + (rnd() - 0.5) * 6, y: p.y + 6 + (rnd() - 0.5) * 4 };
  chain(painter, q, { x: q.x + 2.6, y: q.y }, 1, 0, alpha);
}

/** Where link `index` of `links` laid from `h` along `facing` hangs, a link every `BIND_STEP`. */
export function layLinkAt(h: Point, facing: Point, index: number): Point {
  return along(h, step(h, facing, BIND_STEP), index + 0.5);
}
