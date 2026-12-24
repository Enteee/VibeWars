/**
 * The Spirit weapon-spell vocabulary (#5555, ADR-0070): Communing board B's
 * kit, after `docs/art/5273-spirit-weapons-study.md` § Family language,
 * ported from `scripts/assets/spirit-weapon-vocab.mjs` at one study unit to
 * the world px, on top of board A's `spirit-vocab.ts`, imported unchanged.
 * Board A bound a spirit to the ground; board B binds its power to a living
 * body.
 *
 * - **The cuff is the seat**: two iron links shut round the weapon hand,
 *   one for a one-use spell (Ghostly).
 * - **The band is the claim**: ash along the blade from the hand to the
 *   tip, its shape the kind.
 * - **The tag names it**: a 5 u iron glyph on an ash disc, hung 7 u out
 *   from the cuff on a link; the eleven of `TAGS`.
 * - **The other seats** (#5556): a hex pins to the ground (`staked`,
 *   `pinnedBlade`), the shell on the shoulders, the held urn in the off
 *   hand, the collar at a creature's hem.
 *
 * The weapon is the renderer's, posed as `weapon-pose.ts` poses it, and
 * nothing here redraws it. Nothing reaches a body's health bar line: the
 * band's far end is shortened, the cuff and the tag pulled down, and loose
 * ash is held under it (`underLine`). Restoration, Channeling and Spawning
 * import the kit as it is.
 */

import { FOCUS_ANGLE } from "./arena-snapshot.js";
import { type Rnd } from "./dark-strikes.js";
import { TURN } from "./signature-kit.js";
import type { Point, SignaturePainter } from "./skill-signatures.js";
import {
  along,
  ASH,
  ASH_DARK,
  ASH_PALE,
  ashDrift,
  auraStakes,
  chain,
  dir,
  flake,
  IRON,
  IRON_LIT,
  shotStake,
  SPIRIT_CORE,
  stake,
  step,
  unitRing,
  urn,
} from "./spirit-vocab.js";
import { chestAt, turn } from "./steel-vocab.js";

/** The eleven tags of board B. */
export type WeaponTag =
  | "brutal"
  | "ghostly"
  | "guided"
  | "sundering"
  | "vital"
  | "quickening"
  | "chains"
  | "dulled"
  | "unfeeling"
  | "vorizun"
  | "might";

/** Where on the body a board B look sits. */
export type WeaponSeat = "cuff" | "feet" | "blade" | "shoulders" | "hand" | "collar";

/** The eleven, where each sits on the body and the mark its tag carries: the study's `TAGS`. */
export const TAGS: Readonly<
  Record<WeaponTag, { readonly seat: WeaponSeat; readonly mark: string }>
> = {
  brutal: { seat: "cuff", mark: "the weight" },
  ghostly: { seat: "cuff", mark: "the hollow" },
  guided: { seat: "cuff", mark: "the point" },
  sundering: { seat: "cuff", mark: "the cleft" },
  vital: { seat: "cuff", mark: "the full ring" },
  quickening: { seat: "cuff", mark: "the wheel" },
  chains: { seat: "feet", mark: "the shackle" },
  dulled: { seat: "blade", mark: "the blunt" },
  unfeeling: { seat: "shoulders", mark: "the shell" },
  vorizun: { seat: "hand", mark: "the lidded urn" },
  might: { seat: "collar", mark: "the crown" },
};

/** The blade from the hand to the tip, px. */
export const BLADE = 17;
/** How far Guided's point reaches past the tip, px. */
export const GUIDED_REACH = 9;
/** How far the tag hangs out from the cuff, and its size beside a chest mark. */
export const TAG_OUT = 7;
export const TAG_SCALE = 0.85;
/** The tag's ash disc, px at scale 1. */
export const TAG_DISC = 3.6;
/** How far the health bar line sits over a body's top, px. */
export const BAR_OVER = 8;

/** How far each part reaches round its anchor, px: what the clamp keeps under the line. */
const CUFF_PAD = 4;
const TAG_PAD = TAG_DISC * TAG_SCALE + 0.6;
const BAND_PAD = 4.5;

function perp(d: Point): Point {
  return { x: -d.y, y: d.x };
}

/** A body's health bar line, world px: nothing a weapon spell draws goes over it. */
export function barLine(at: Point, tall: number): number {
  return at.y - tall - BAR_OVER;
}

/**
 * `painter` with every point held at or under `top`: a circle's top, a
 * stroke's every point. The last guard on loose ash, which drifts and
 * gathers from board A's helpers.
 */
export function underLine(painter: SignaturePainter, top: number): SignaturePainter {
  const hold = (p: Point): Point => (p.y < top ? { x: p.x, y: top } : p);
  return {
    fillStyle: (colour, alpha) => painter.fillStyle(colour, alpha),
    lineStyle: (width, colour, alpha) => painter.lineStyle(width, colour, alpha),
    fillCircle: (x, y, r) => painter.fillCircle(x, Math.max(y, top + r), r),
    strokeCircle: (x, y, r) => painter.strokeCircle(x, Math.max(y, top + r), r),
    fillPoints: (points, close) => painter.fillPoints(points.map(hold), close),
    strokePoints: (points, close) => painter.strokePoints(points.map(hold), close),
    fillTriangle: (x0, y0, x1, y1, x2, y2) =>
      painter.fillTriangle(x0, Math.max(y0, top), x1, Math.max(y1, top), x2, Math.max(y2, top)),
    lineBetween: (x0, y0, x1, y1) =>
      painter.lineBetween(x0, Math.max(y0, top), x1, Math.max(y1, top)),
  };
}

/** The weapon hand for a tip `tip` on a body at `at`, `tall` high: the tip stepped toward the chest by the blade, or to it. */
export function handOf(tip: Point, at: Point, tall: number): Point {
  const chest = chestAt(at, tall);
  return step(tip, dir(tip, chest), Math.min(BLADE, Math.hypot(chest.x - tip.x, chest.y - tip.y)));
}

// --- The tag -----------------------------------------------------------------------

function arc(c: Point, r: number, from: number, to: number, count = 10): Point[] {
  return Array.from({ length: count + 1 }, (_, index) => {
    const a = from + ((to - from) * index) / count;
    return { x: c.x + Math.cos(a) * r, y: c.y + Math.sin(a) * r };
  });
}

/**
 * The tag of `kind` at `p`: a 5 u iron glyph on an ash disc, board A's mark
 * grammar, `k` its size. `lit` spends the core on the one beat its payoff
 * really happened.
 */
export function paintTag(
  painter: SignaturePainter,
  kind: WeaponTag,
  p: Point,
  k = 1,
  lit = false,
  alpha = 1,
): void {
  const g = (n: number): number => n * k;
  const at = (x: number, y: number): Point => ({ x: p.x + g(x), y: p.y + g(y) });
  const ink = lit ? SPIRIT_CORE : IRON;
  const stroke = (points: Point[], width = 1.2, close = false): void => {
    painter.lineStyle(g(width), ink, alpha);
    painter.strokePoints(points, close);
  };
  const fill = (points: Point[]): void => {
    painter.fillStyle(ink, alpha);
    painter.fillPoints(points, true);
  };
  painter.fillStyle(ASH, 0.9 * alpha);
  painter.fillCircle(p.x, p.y, g(TAG_DISC));
  painter.fillStyle(ASH_DARK, 0.5 * alpha);
  painter.fillCircle(p.x + g(0.5), p.y + g(0.5), g(3.2));
  switch (kind) {
    case "brutal": // the weight: a filled block, lit top
      fill([at(-2.2, -1.8), at(2.2, -1.8), at(2.2, 2), at(-2.2, 2)]);
      painter.lineStyle(g(0.7), lit ? SPIRIT_CORE : IRON_LIT, 0.9 * alpha);
      painter.strokePoints([at(-2.2, -1.8), at(2.2, -1.8)], false);
      break;
    case "ghostly": // the hollow: an open diamond
      stroke([at(0, -2.6), at(2.2, 0), at(0, 2.6), at(-2.2, 0)], 1.1, true);
      break;
    case "guided": // the point: a chevron up
      stroke([at(-2.4, 1.6), at(0, -2.4), at(2.4, 1.6)]);
      stroke([at(0, -2.4), at(0, 2.4)], 0.8);
      break;
    case "sundering": // the cleft: a bar split by a notch
      fill([at(-2.6, -1.4), at(-0.4, -1.4), at(-0.9, 1.6), at(-2.6, 1.6)]);
      fill([at(0.4, -1.4), at(2.6, -1.4), at(2.6, 1.6), at(0.9, 1.6)]);
      break;
    case "vital": // the full ring: whole, against Disenchantment's torn one
      painter.lineStyle(g(1.2), ink, alpha);
      painter.strokeCircle(p.x, p.y, g(2.2));
      break;
    case "quickening": // the wheel: a ring with three spokes
      painter.lineStyle(g(0.9), ink, alpha);
      painter.strokeCircle(p.x, p.y, g(2.4));
      for (let index = 0; index < 3; index += 1) {
        const a = -TURN / 4 + (index / 3) * TURN;
        stroke([p, at(Math.cos(a) * 2.4, Math.sin(a) * 2.4)], 0.8);
      }
      break;
    case "chains": // the shackle: a U under a bar
      stroke(arc(at(0, -0.4), g(1.8), Math.PI, TURN), 1);
      fill([at(-2.6, -0.4), at(2.6, -0.4), at(2.6, 2.4), at(-2.6, 2.4)]);
      break;
    case "dulled": // the blunt: a bar with its end rounded off
      fill([at(-1.6, 2.4), ...arc(at(0, -0.6), g(1.6), Math.PI, TURN), at(1.6, 2.4)]);
      break;
    case "unfeeling": // the shell: a dome over a dot
      stroke(arc(at(0, 1.2), g(2.6), Math.PI, TURN));
      painter.fillStyle(ink, alpha);
      painter.fillCircle(p.x, p.y + g(1), g(0.9));
      break;
    case "vorizun": // the lidded urn: the urn under a bar
      fill([at(-1.4, 2.4), at(1.4, 2.4), at(2.2, 0), at(1.4, -1.2), at(-1.4, -1.2), at(-2.2, 0)]);
      stroke([at(-2.2, -2), at(2.2, -2)], 1);
      break;
    case "might": // the crown: three spikes on a bar
      stroke([at(-2.4, 1.8), at(2.4, 1.8)]);
      for (const dx of [-1.7, 0, 1.7]) {
        stroke([at(dx, 1.8), at(dx, dx === 0 ? -2.6 : -1.4)], 1);
      }
      break;
  }
}

// --- The cuff ----------------------------------------------------------------------

/** An ellipse's outline round `c`, turned `angle`, as points. */
function ellipse(c: Point, rx: number, ry: number, angle: number, count = 10): Point[] {
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const ring = unitRing(count);
  const points: Point[] = new Array<Point>(count);
  for (let index = 0; index < count; index += 1) {
    const x = (ring.cos[index] ?? 0) * rx;
    const y = (ring.sin[index] ?? 0) * ry;
    points[index] = { x: c.x + x * cos - y * sin, y: c.y + x * sin + y * cos };
  }
  return points;
}

export interface CuffLook {
  /** The core on its edge and its tag: the one beat it shuts, or Ghostly spent. */
  readonly lit?: boolean;
  /** How far it has sprung open, 0..1: the links part and drop, the tag with them. */
  readonly open?: number;
  readonly alpha?: number;
  /** 1 for a one-use spell (Ghostly), else 2. */
  readonly links?: number;
  /** The health bar line it stays under, world px. */
  readonly top: number;
}

/** Where the cuff sits for a hand `h`: pulled down under the line `top`. */
export function cuffAt(h: Point, top: number): Point {
  return { x: h.x, y: Math.max(h.y, top + CUFF_PAD) };
}

/** Where the tag hangs off a cuff at `h`, out along `d`, sprung `open`: pulled down under `top`. */
export function tagAt(h: Point, d: Point, open: number, top: number): Point {
  return {
    x: h.x + d.x * TAG_OUT * (1 - open * 0.5),
    y: Math.max(h.y + d.y * TAG_OUT + open * 9, top + TAG_PAD),
  };
}

/** The cuff of `kind` round the hand `hand`, its tag hung out along `d`. */
export function paintCuff(
  painter: SignaturePainter,
  hand: Point,
  d: Point,
  kind: WeaponTag,
  look: CuffLook,
): void {
  paintLinks(painter, hand, d, look);
  const h = cuffAt(hand, look.top);
  const alpha = look.alpha ?? 1;
  const tp = tagLink(painter, h, d, look);
  paintTag(painter, kind, tp, TAG_SCALE, look.lit ?? false, alpha);
}

/**
 * The link from a cuff at `h` (already `cuffAt`) out to its tag, sprung
 * `look.open`: where the tag hangs. Board C's guards hang their own tag
 * off it (#5571).
 */
export function tagLink(painter: SignaturePainter, h: Point, d: Point, look: CuffLook): Point {
  const tp = tagAt(h, d, look.open ?? 0, look.top);
  const from = step(h, d, 3);
  const to = step(tp, dir(h, tp), -TAG_DISC * TAG_SCALE);
  painter.lineStyle(1, IRON, look.alpha ?? 1);
  painter.lineBetween(from.x, from.y, to.x, to.y);
  return tp;
}

/** The cuff's links round the hand `hand`, turned along `d`, with no tag. */
export function paintLinks(painter: SignaturePainter, hand: Point, d: Point, look: CuffLook): void {
  const alpha = look.alpha ?? 1;
  const open = look.open ?? 0;
  const links = look.links ?? 2;
  const lit = look.lit ?? false;
  const h = cuffAt(hand, look.top);
  const side = perp(d);
  const turn = Math.atan2(d.y, d.x);
  for (let index = 0; index < links; index += 1) {
    const off = links === 1 ? 0 : (index - 0.5) * 2.4;
    const drop = open * 6 * (index === 0 ? 1 : 0.6);
    const c = {
      x: h.x + side.x * off + d.x * open * 2 * (index === 0 ? -1 : 1),
      y: h.y + side.y * off + drop,
    };
    const angle = turn + (((index === 0 ? -40 : 35) * open) / 180) * Math.PI;
    painter.lineStyle(1.7, IRON, alpha);
    painter.strokePoints(ellipse(c, 3.4, 2.2, angle), true);
    painter.lineStyle(0.6, lit ? SPIRIT_CORE : IRON_LIT, 0.9 * alpha);
    painter.strokePoints(ellipse({ x: c.x - 0.4, y: c.y - 0.4 }, 3.4, 2.2, angle), true);
  }
}

// --- The band ----------------------------------------------------------------------

/** The six weapon spells' bands. */
export type BandKind = "brutal" | "ghostly" | "guided" | "sundering" | "vital" | "quickening";

/** How far the band reaches past the tip, px. */
function pastTip(kind: BandKind): number {
  return kind === "guided" ? GUIDED_REACH : 0;
}

/**
 * The band's tip for a blade from `hand` to `tip`, and the share of its
 * length it keeps: the tip, or nearer along the blade when its far end would
 * cross the line `top`; `undefined` when nothing of it fits.
 */
export function bandTip(
  hand: Point,
  tip: Point,
  kind: BandKind,
  top: number,
): { readonly tip: Point; readonly share: number } | undefined {
  const d = dir(hand, tip);
  const from = step(hand, d, 4);
  const length = Math.hypot(tip.x - from.x, tip.y - from.y) + pastTip(kind);
  const far = step(from, d, length);
  const limit = top + BAND_PAD;
  let share = 1;
  if (far.y < limit) {
    share = from.y <= limit ? 0 : (from.y - limit) / (from.y - far.y);
  }
  if (share * length < 2) {
    return undefined;
  }
  return { tip: step(from, d, share * (length - pastTip(kind))), share };
}

export interface BandLook {
  readonly alpha?: number;
  /** Brutal suppressed: three flakes at half alpha. */
  readonly dim?: boolean;
  /** The share of its length `bandTip` kept: Guided's point shortens with it. */
  readonly share?: number;
  /** Quickening's turn: its alternation flipped. */
  readonly flipped?: boolean;
}

/** The ash band of `kind` on the blade from `hand` to `tip` (already shortened by `bandTip`). */
export function paintBand(
  painter: SignaturePainter,
  hand: Point,
  tip: Point,
  kind: BandKind,
  rnd: Rnd,
  look: BandLook = {},
): void {
  const alpha = look.alpha ?? 1;
  const d = dir(hand, tip);
  const side = perp(d);
  const from = step(hand, d, 4);
  const line = (a: Point, b: Point, width: number, colour: number, al: number): void => {
    painter.lineStyle(width, colour, al);
    painter.lineBetween(a.x, a.y, b.x, b.y);
  };
  const dust = (t0: number, t1: number, n = 5, r = 1.6, al = alpha): void => {
    for (let index = 0; index < n; index += 1) {
      const t = t0 + ((index + 0.5) / n) * (t1 - t0);
      const p = step(along(from, tip, t), side, (rnd() - 0.5) * 2.6);
      flake(painter, p, r + rnd() * 0.8, rnd, al);
    }
  };
  switch (kind) {
    case "brutal":
      if (look.dim === true) {
        dust(0.1, 0.9, 3, 1.1, 0.5 * alpha);
      } else {
        line(from, tip, 3.4, ASH_DARK, 0.85 * alpha);
        line(from, tip, 1.4, ASH, 0.7 * alpha);
        dust(0.5, 1, 5, 1.8);
      }
      break;
    case "ghostly":
      line(from, tip, 1.2, ASH, 0.55 * alpha);
      dust(0.3, 0.9, 3, 1.1, 0.8 * alpha);
      break;
    case "guided": {
      const reach = step(tip, d, GUIDED_REACH * (look.share ?? 1));
      line(from, tip, 2.2, ASH, 0.8 * alpha);
      painter.fillStyle(ASH, 0.9 * alpha);
      painter.fillPoints([step(tip, side, 1.6), step(tip, side, -1.6), reach], true);
      dust(0.2, 0.8, 4, 1.4);
      break;
    }
    case "sundering": {
      line(from, along(from, tip, 0.42), 2.4, ASH, 0.85 * alpha);
      line(along(from, tip, 0.58), tip, 2.4, ASH, 0.85 * alpha);
      ashDrift(
        painter,
        along(from, tip, 0.5),
        3,
        { x: side.x * 0.6, y: -0.8 },
        0.3,
        rnd,
        0.9 * alpha,
      );
      break;
    }
    case "vital": {
      const near = along(from, tip, 0.45);
      line(from, near, 3.2, ASH, 0.9 * alpha);
      line(from, near, 1.2, ASH_DARK, 0.6 * alpha);
      dust(0, 0.45, 4, 1.8);
      break;
    }
    case "quickening": {
      line(from, tip, 1.2, ASH, 0.6 * alpha);
      const flip = look.flipped === true ? -1 : 1;
      for (let index = 0; index < 6; index += 1) {
        const p = step(
          along(from, tip, (index + 0.5) / 6),
          side,
          (index % 2 ? 1 : -1) * flip * 2.4,
        );
        flake(painter, p, 1.5, rnd, alpha);
      }
      break;
    }
  }
}

// --- The hexes: the pins (#5556) ---------------------------------------------------

/** How high board A's stake stands over the ground, without its ring, px. */
const STAKE_HIGH = 7;
/** The pinned blade's sag, and Binding Chains' slack worn sag, px. */
export const PIN_SAG = 2.5;

/** Where a chain leaves a stake at `p`, `high` of it standing out. */
function stakeTop(p: Point, high: number): Point {
  return { x: p.x, y: p.y - STAKE_HIGH * high };
}

/** Where chains reach a figure standing at `b`: just over its feet, board A's hem. */
export function hemOf(b: Point): Point {
  return { x: b.x, y: b.y - 3 };
}

export interface PinLook {
  /** How much of each stake stands out, 0..1: it drives in on the settle. */
  readonly high?: number;
  /** How far each chain has run from its stake, 0..1. */
  readonly reach?: number;
  /** How far each chain sags, px: 0 taut. */
  readonly sag?: number;
  /** The bite's core along the taut chains. */
  readonly lit?: boolean;
  readonly alpha?: number;
}

/** A chain from the stake at `p` toward `to`, `n` links when it reaches, as `look` has it. */
function pinChain(painter: SignaturePainter, p: Point, to: Point, n: number, look: PinLook): void {
  const alpha = look.alpha ?? 1;
  const reach = look.reach ?? 1;
  const from = stakeTop(p, look.high ?? 1);
  const end = along(from, to, reach);
  if (reach <= 0) {
    return;
  }
  chain(
    painter,
    from,
    end,
    Math.max(1, Math.ceil(n * reach)),
    (look.sag ?? PIN_SAG) * reach,
    alpha,
  );
  if (look.lit === true) {
    painter.lineStyle(1, SPIRIT_CORE, 0.9 * alpha);
    painter.lineBetween(from.x, from.y, end.x, end.y);
  }
}

/**
 * Binding Chains on a foe standing at `b`: board A's three stakes round
 * its feet, chains to its hem; slack worn, taut and lit on the bite.
 */
export function staked(painter: SignaturePainter, b: Point, look: PinLook = {}): void {
  for (const p of auraStakes(b)) {
    stake(painter, p, look.alpha ?? 1, look.high ?? 1);
    pinChain(painter, p, hemOf(b), 3, look);
  }
}

/** Where Dulled Weapon's one stake stands for a foe at `b` facing `d`: board A's shooter's, ahead. */
export function bladeStakeAt(b: Point, d: Point): Point {
  return shotStake(b, d);
}

/** Dulled Weapon's stake ahead of a foe at `b` facing `d`: on the ground, under the body. */
export function bladeStake(
  painter: SignaturePainter,
  b: Point,
  d: Point,
  look: PinLook = {},
): void {
  stake(painter, bladeStakeAt(b, d), look.alpha ?? 1, look.high ?? 1);
}

/**
 * Dulled Weapon's pin over the body: the chain from its stake up to the
 * weapon hand `hand`, and, with a blade to `tip`, four flakes falling off
 * it to the ground, `fall` 0..1 of their way down. The blade sheds; it
 * never bands.
 */
export function pinnedBlade(
  painter: SignaturePainter,
  b: Point,
  d: Point,
  hand: Point,
  tip: Point | undefined,
  rnd: Rnd,
  fall: number,
  look: PinLook = {},
): void {
  const alpha = look.alpha ?? 1;
  pinChain(painter, bladeStakeAt(b, d), hand, 4, look);
  if (tip === undefined) {
    return;
  }
  for (let index = 0; index < 4; index += 1) {
    const k = (fall + index / 4) % 1;
    const p = along(hand, tip, 0.3 + index * 0.2);
    flake(
      painter,
      { x: p.x + (rnd() - 0.5) * 2, y: p.y + 3 + k * PIN_FALL },
      1.4,
      rnd,
      alpha * (0.9 - k * 0.6),
    );
  }
}

/** How far Dulled's flakes fall under the blade, px. */
export const PIN_FALL = 14;

// --- The shell (#5556) -------------------------------------------------------------

/** How high up a body its shoulders are, of its height. */
const SHOULDERS = 0.7;
/** How far the shell's arcs stand off the body's rim, px. */
export const SHELL_OUT = 3;
/** The braced rim's reach past the arcs, and its own half width, px. */
const SHELL_RIM = 2.4 + 0.4;

/** A body's shoulders, where Armor of Unfeeling's shell sits. */
export function shouldersAt(feet: Point, tall: number): Point {
  return { x: feet.x, y: feet.y - tall * SHOULDERS };
}

/** The upper half of an ellipse round `c`, `rx` by `ry`, from `from` to `to` of its turn (0 the left end, 1 the right). */
export function dome(c: Point, rx: number, ry: number, from: number, to: number): Point[] {
  return Array.from({ length: 9 }, (_, index) => {
    const a = Math.PI * (1 + from + ((to - from) * index) / 8);
    return { x: c.x + Math.cos(a) * rx, y: c.y + Math.sin(a) * ry };
  });
}

export interface ShellLook {
  /** Casting a binding ritual: the crust thick, its rim iron-lit, never the core. */
  readonly braced?: boolean;
  /** How far the arcs have closed from the two sides, 0..1. */
  readonly close?: number;
  readonly alpha?: number;
  /** The health bar line it stays under, world px. */
  readonly top: number;
}

/** The shell's arcs: how wide and how high, kept under the line `top`. */
export function shellSize(c: Point, radius: number, top: number): { rx: number; ry: number } {
  const rx = radius + SHELL_OUT;
  const room = c.y - 1 - (top + SHELL_RIM + 2.3);
  return { rx, ry: Math.max(1, Math.min(rx * 0.55, room)) };
}

/** Armor of Unfeeling: two arcs of ash-dark under ash over the shoulders `c`, the pale rim. */
export function shell(painter: SignaturePainter, c: Point, radius: number, look: ShellLook): void {
  const alpha = look.alpha ?? 1;
  const braced = look.braced ?? false;
  const close = look.close ?? 1;
  const { rx, ry } = shellSize(c, radius, look.top);
  const base = { x: c.x, y: c.y - 1 };
  const arcs = (dx: number, width: number, colour: number, al: number): void => {
    painter.lineStyle(width, colour, al * alpha);
    if (close >= 1) {
      painter.strokePoints(dome(base, rx + dx, ry + dx, 0, 1), false);
      return;
    }
    painter.strokePoints(dome(base, rx + dx, ry + dx, 0, close / 2), false);
    painter.strokePoints(dome(base, rx + dx, ry + dx, 1 - close / 2, 1), false);
  };
  arcs(0, braced ? 4.6 : 3.2, ASH_DARK, 0.9);
  arcs(0, braced ? 2.4 : 1.6, ASH, 0.9);
  arcs(braced ? 2.4 : 1.6, 0.8, braced ? IRON_LIT : ASH_PALE, braced ? 0.95 : 0.6);
}

/** Where the shell's loose flake leaves it: its far end. */
export function shellEnd(c: Point, radius: number, top: number): Point {
  const { rx } = shellSize(c, radius, top);
  return { x: c.x + rx, y: c.y - 1 };
}

// --- The held ashes (#5556) --------------------------------------------------------

/** The off hand of a body at `at`, `tall` high, `radius` round, facing `facing`: chest high on the shield side. */
export function offHandOf(at: Point, tall: number, radius: number, facing: Point): Point {
  return step(chestAt(at, tall), turn(facing, -FOCUS_ANGLE), radius);
}

/** The held urn's scale against board A's, and its own unit. */
const URN_SCALE = 0.75;
const g = (n: number): number => n * 1.3 * URN_SCALE;
/** The held urn's own unit, px: three quarters of board A's (#5603 draws its lids in it). */
export const URN_UNIT = g(1);
/** How far the urn's base sits over the hand, px. */
const URN_LIFT = 6;
/** How far the lid's centre sits over the urn's base, in urn units. */
const URN_LID = 4.6;
/** How far Vorizun's knob rises over the lid's centre, in urn units: the default crown. */
export const VORIZUN_CROWN = 1.2 + 0.9;
/** How far Vorizun's lid's knob rises over its base, px. */
export const URN_CROWN = g(URN_LID + VORIZUN_CROWN);
/** How far the urn falls on the drop, px. */
export const URN_DROP = 20;

export interface UrnLook {
  /** How far it has tipped, 0..1: the drop. */
  readonly tip?: number;
  /** How far it has fallen off the hand, 0..1. */
  readonly drop?: number;
  /** How far its thread of ash has risen, 0..1. */
  readonly thread?: number;
  /** Its tag's one lit frame, as it forms whole. */
  readonly lit?: boolean;
  readonly alpha?: number;
  /** The health bar line it stays under, world px. */
  readonly top: number;
  /** Vorizun's plain lid; `false` for an item that puts its own on (#5603). */
  readonly lidded?: boolean;
  /** Vorizun's tag on the urn; `false` for an item that hangs its own (#5603). */
  readonly tagged?: boolean;
  /** How far the lid's top rises over its centre, urn units: the seat clamp's height (#5603). */
  readonly crown?: number;
}

/**
 * Where the urn's base sits for the off hand `hand`: over it, slid down its
 * loop so its lid's top, `crown` urn units over the lid's centre, stays at
 * r+7.5 under the line `top`.
 */
export function urnAt(hand: Point, drop: number, top: number, crown = VORIZUN_CROWN): Point {
  return {
    x: hand.x,
    y: Math.max(hand.y - URN_LIFT, top + 0.5 + g(URN_LID + crown)) + drop * URN_DROP,
  };
}

/** The lid's centre on an urn whose base is `b`, tipped `tip` toward `d`. */
export function urnLidAt(b: Point, tip: number, d: Point): Point {
  return { x: b.x + tip * g(2) * Math.sign(d.x || 1), y: b.y - g(URN_LID) + tip * g(1.5) };
}

/** The lid's flat iron ellipse and its rim round `lid`, without a knob: every held urn's base (#5603). */
export function paintLidBase(painter: SignaturePainter, lid: Point, alpha = 1, lit = false): void {
  painter.fillStyle(IRON, alpha);
  painter.fillPoints(ellipse(lid, g(3.8), g(1.5), 0), true);
  painter.lineStyle(g(0.5), lit ? SPIRIT_CORE : IRON_LIT, 0.9 * alpha);
  painter.strokePoints(ellipse({ x: lid.x - g(0.3), y: lid.y - g(0.4) }, g(3), g(1), 0), true);
}

/**
 * Mighty Was Vorizun: board A's urn at three quarters, lidded, held in
 * the off hand `hand` on a two-link loop, a thread of ash leaking from
 * under the lid, its tag on it. `tip` tips it off the hand; past half the
 * lid is gone and the ashes pour. Board D's items (#5603) hold the same
 * urn with `lidded` and `tagged` off and their own crown.
 */
export function heldUrn(
  painter: SignaturePainter,
  hand: Point,
  d: Point,
  rnd: Rnd,
  look: UrnLook,
): void {
  const alpha = look.alpha ?? 1;
  const tip = look.tip ?? 0;
  const b = urnAt(hand, look.drop ?? 0, look.top, look.crown);
  urn(painter, b, tip, d, alpha, URN_SCALE);
  const lid = urnLidAt(b, tip, d);
  if ((look.lidded ?? true) && tip < 0.5) {
    paintLidBase(painter, lid, alpha);
    painter.fillStyle(IRON, alpha);
    painter.fillCircle(lid.x, lid.y - g(1.2), g(0.9));
  }
  chain(painter, { x: lid.x, y: lid.y - g(1) }, { x: hand.x, y: hand.y - 2 }, 2, 0, alpha);
  ashDrift(
    painter,
    { x: lid.x + g(3), y: lid.y },
    tip > 0.5 ? 6 : 2,
    { x: 0.29, y: -0.96 },
    look.thread ?? 0.35,
    rnd,
    0.8 * alpha,
  );
  if ((look.tagged ?? true) && tip <= 0.5) {
    paintTag(painter, "vorizun", { x: b.x, y: b.y - g(0.6) }, 0.7, look.lit ?? false, alpha);
  }
}

// --- The collar (#5556) ------------------------------------------------------------

export interface CollarLook {
  /** How far it has sprung open, 0..1: the links part and drop. */
  readonly open?: number;
  /** The core on its links' edge and its crown: the last of its settle. */
  readonly lit?: boolean;
  readonly alpha?: number;
}

/** How far an open collar's links drop, px. */
export const COLLAR_DROP = 6;

/**
 * Signet of Ghostly Might on a creature standing at `b`, facing `d`, `tall`
 * high: the collar, two links shut round its hem, and the crown at its
 * chest. No elite gold: gold is the nature spirit's.
 */
export function collar(
  painter: SignaturePainter,
  b: Point,
  d: Point,
  tall: number,
  look: CollarLook = {},
): void {
  const alpha = look.alpha ?? 1;
  const open = look.open ?? 0;
  const lit = look.lit ?? false;
  const hem = hemOf(b);
  const across = perp(d);
  const angle = Math.atan2(across.y, across.x);
  for (let index = 0; index < 2; index += 1) {
    const side = index === 0 ? -1 : 1;
    const c = {
      x: hem.x + d.x * side * (1.3 + open * 2),
      y: hem.y + d.y * side * 1.3 + open * COLLAR_DROP * (index === 0 ? 1 : 0.6),
    };
    const turned = angle + ((side * 40 * open) / 180) * Math.PI;
    painter.lineStyle(1.7, IRON, alpha);
    painter.strokePoints(ellipse(c, 3.7, 2.4, turned), true);
    painter.lineStyle(0.6, lit ? SPIRIT_CORE : IRON_LIT, 0.9 * alpha);
    painter.strokePoints(ellipse({ x: c.x - 0.4, y: c.y - 0.4 }, 3.7, 2.4, turned), true);
  }
  paintTag(painter, "might", chestAt(b, tall), 1, lit, alpha * (1 - open * 0.6));
}
