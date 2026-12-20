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
 *
 * The weapon is the renderer's, posed as `weapon-pose.ts` poses it, and
 * nothing here redraws it. Nothing reaches a body's health bar line: the
 * band's far end is shortened, the cuff and the tag pulled down, and loose
 * ash is held under it (`underLine`). Restoration, Channeling and Spawning
 * import the kit as it is.
 */

import { type Rnd, TURN } from "./dark-strikes.js";
import type { Point, SignaturePainter } from "./skill-signatures.js";
import {
  along,
  ASH,
  ASH_DARK,
  ashDrift,
  dir,
  flake,
  IRON,
  IRON_LIT,
  SPIRIT_CORE,
  step,
} from "./spirit-vocab.js";
import { chestAt } from "./steel-vocab.js";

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
  return Array.from({ length: count }, (_, index) => {
    const a = (index / count) * TURN;
    const x = Math.cos(a) * rx;
    const y = Math.sin(a) * ry;
    return { x: c.x + x * cos - y * sin, y: c.y + x * sin + y * cos };
  });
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
  const tp = tagAt(h, d, open, look.top);
  const from = step(h, d, 3);
  const to = step(tp, dir(h, tp), -TAG_DISC * TAG_SCALE);
  painter.lineStyle(1, IRON, alpha);
  painter.lineBetween(from.x, from.y, to.x, to.y);
  paintTag(painter, kind, tp, TAG_SCALE, lit, alpha);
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
