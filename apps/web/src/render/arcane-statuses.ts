/**
 * Domination Magic's hexes (#5361, ADR-0070), Mesmer slice 2 of #5273 and
 * the second of the Arcane family, on #5350's glass (`arcane-vocab.ts`):
 * the strikes' pane hung up beside the head and left there
 * (docs/art/5273-arcane-statuses-study.md).
 *
 * A Domination hex is a pane of glass at the hex slot, 0.82 r right of and
 * 0.8 r up from the body's centre, the place every worn hex has taken since
 * Rodgort's Mark. Its silhouette says what kind of hex it is: whole for a
 * recurring one, cocked (leaning hard, a hairline already in it) for a
 * one-shot, frosted (matte lilac) for a passive. The glyph on it says which.
 * A body wearing several fans them out by kind, whole in front, cocked
 * behind, frosted at the back, each 2.4 u left and 2.6 u up of the last.
 *
 * One trigger for all: the pane flashes and shatters toward the head, and
 * what the hex does is drawn at the wearer, its spark at the head, its snap
 * at the hand. The trigger is logged under the hex's own skill id with the
 * wearer among its damaged hits; `caster` on that frame is the hex's caster,
 * who may stand across the map, so nothing is drawn from it. The one thing
 * drawn there is Shame's and Guilt's stolen Energy arriving, because that
 * frame has no hits and the caster is its recipient. Overload and the
 * Conundrum hurt in their cast's own message instead: the pane forms cracked
 * and shatters on the damaged hits, or forms plain when nobody was hurt.
 *
 * Nothing lies on the ground but the end's dust, and nothing reaches past
 * r+6 over the body, under its bars. Every look is pure: the same frame
 * paints the same shapes. Under reduced motion each holds one still: no
 * sand falls, no mote drifts, a shatter is a held cracked frame that fades.
 */

import { AREA_NEARBY } from "@vibewars/game-core";
import {
  ARCANE_DUST,
  ARCANE_GLASS,
  ARCANE_MOTE,
  ARCANE_PANE,
  ARCANE_PINK,
  ARCANE_PLUM,
  ARCANE_VIOLET,
  along,
  cracks,
  echo,
  handRing,
  mindThread,
  mote,
  seal,
  shard,
  shardDust,
  shatterFlash,
  snap,
  spark,
  sparkle,
} from "./arcane-vocab.js";
import { ELITE_GOLD } from "./elite-moments.js";
import type { Box } from "./graphics-cull.js";
import { noise } from "./meteor-shower.js";
import {
  bodyBounds,
  capped,
  clamp01,
  easeOut,
  elapsed,
  holds,
  none,
  spent,
} from "./signature-kit.js";
import type {
  CastArt,
  ImpactArt,
  ImpactFrame,
  ImpactHit,
  OnBodyArt,
  OnBodyFrame,
  Point,
  SignaturePainter,
  SignatureTable,
  SkillSignature,
} from "./skill-signatures.js";
import { ellipse } from "./water-strikes.js";

/** The pane, u: half the strikes' pane. */
const PANE_WIDE = 5.2;
export const PANE_TALL = 7.2;
/** The hex slot: radii right of the body's centre, and up from it. */
const SLOT_SIDE = 0.82;
const SLOT_UP = 0.8;
/** How far each pane behind hangs from the one in front, u. */
const FAN_LEFT = 2.4;
const FAN_UP = 2.6;
/** Nothing past this over the body's top, u: the health bar starts at r+8. */
export const REACH = 6;
/** The elite's gold edge round the pane, for the size of the pane. */
const GOLD_OUT = 1.18;
/** How long a pane takes to form, s: the study's 400 ms cast beat. */
const FORM_SECONDS = 0.4;
/** How long the end plays, s. */
export const END_SECONDS = 0.5;
/** How long an elite's gold edge shows, s. */
const ELITE_SECONDS = 1;
/** How many hairlines a pane has cracked by the end of its time: Demise's five pulses. */
const TIME_CRACKS = 5;
/** Power Flux's slow motes: one every this many seconds. */
const FLUX_EVERY = 2;
/** The frosted pane's matte lilac. */
const FROST = 0xc8b8d8;
/** The Conundrum's knot, the enchantment ring's brass in miniature: the one brass on an Arcane mark. */
export const RING_BRASS = 0xe8c27a;
/** Shame's and Guilt's dots: small, the only red and blue on an Arcane mark. */
const SHAME_RED = 0xd0473f;
const GUILT_BLUE = 0x3f73d8;
const DOT = 0.65;
/** Empathy's attack arc, steel white (#3191). */
export const STEEL = 0xe8eef2;

/** A hex's silhouette: recurring, one-shot or passive. */
export type PaneKind = "whole" | "cocked" | "frosted";

/** The sixteen glyphs, one a hex. */
export type Glyph =
  | "hook"
  | "sword"
  | "running-hourglass"
  | "ran-hourglass"
  | "web"
  | "burst"
  | "coil"
  | "shame"
  | "guilt"
  | "spark"
  | "seal"
  | "linked-dots"
  | "knot"
  | "crown"
  | "drip"
  | "eye";

/** A glyph another board paints itself (#5421): the pane's centre and its size. */
export type GlyphInk = (painter: SignaturePainter, at: Point, scale: number, alpha: number) => void;

/** Where a kind hangs in the stack, front to back. */
export const FAN: Readonly<Record<PaneKind, number>> = { whole: 0, cocked: 1, frosted: 2 };
/** How far each kind leans, rad: the cocked pane hard over. */
const LEAN: Readonly<Record<PaneKind, number>> = { whole: 0.08, cocked: 0.38, frosted: 0 };

/** A body as a mark sees it: its feet, its height and its radius. */
export interface Body {
  readonly at: Point;
  readonly tall: number;
  readonly radius: number;
}

/** The body's top, where r+6 is counted from. */
export function topOf(body: Body): number {
  return body.at.y - body.tall;
}

/** The head, where a shatter flies to and a spark takes the damage. */
export function headOf(body: Body): Point {
  return { x: body.at.x, y: topOf(body) + 0.45 * Math.min(body.radius, body.tall) };
}

/** The off hand, away from the slot: where a cast glows and snaps. */
function handOf(body: Body): Point {
  return { x: body.at.x - 0.95 * body.radius, y: body.at.y - body.tall * 0.45 };
}

/** The feet, where the end's dust settles. */
export function feetOf(body: Body): Point {
  return { x: body.at.x, y: body.at.y + 0.3 * body.radius };
}

/** How far a `kind` pane reaches up from its centre, `scale` of its size. */
function halfHeight(kind: PaneKind, scale = 1): number {
  const lean = LEAN[kind];
  return ((PANE_TALL / 2) * Math.cos(lean) + (PANE_WIDE / 2) * Math.sin(lean)) * scale;
}

/**
 * Where a `kind` pane hangs on `body`: the hex slot, fanned back by its kind.
 * A short body pulls the stack down so its gold edge stays under r+6.
 */
export function slotOf(body: Body, kind: PaneKind): Point {
  const fan = FAN[kind];
  const top = topOf(body);
  const y = top + (1 - SLOT_UP) * body.radius - FAN_UP * fan;
  return {
    x: body.at.x + SLOT_SIDE * body.radius - FAN_LEFT * fan,
    y: Math.max(y, top - REACH + halfHeight(kind, GOLD_OUT) + 0.2),
  };
}

/** A `kind` pane's four corners round `at`, `scale` of its size: top left, top right, bottom right, bottom left. */
export function paneCorners(at: Point, kind: PaneKind, scale: number): Point[] {
  const cos = Math.cos(LEAN[kind]);
  const sin = Math.sin(LEAN[kind]);
  const across = (PANE_WIDE / 2) * scale;
  const up = (PANE_TALL / 2) * scale;
  return [
    [-across, -up],
    [across, -up],
    [across, up],
    [-across, up],
  ].map(([x = 0, y = 0]) => ({ x: at.x + x * cos - y * sin, y: at.y + x * sin + y * cos }));
}

/** A glyph's point `x`, `y` u from the pane's centre at `scale`. */
export function glyphPoint(at: Point, scale: number, x: number, y: number): Point {
  return { x: at.x + x * scale, y: at.y + y * scale };
}

/** A glyph's stroke through `points`, plum on the glass. */
function ink(
  painter: SignaturePainter,
  points: readonly Point[],
  alpha: number,
  width = 0.9,
  colour = ARCANE_PLUM,
  closed = false,
): void {
  painter.lineStyle(width, colour, 0.95 * alpha);
  painter.strokePoints(points, closed);
}

/** An hourglass's two bulbs, `ran` of its sand fallen. */
function hourglass(
  painter: SignaturePainter,
  at: Point,
  scale: number,
  ran: number,
  alpha: number,
): void {
  const p = (x: number, y: number): Point => glyphPoint(at, scale, x, y);
  painter.fillStyle(ARCANE_VIOLET, 0.9 * alpha);
  const left = 1 - ran;
  if (left > 0.05) {
    const top = p(0, -2.3 * left);
    painter.fillTriangle(
      p(-1.4 * left, -2.3 * left).x,
      top.y,
      p(1.4 * left, 0).x,
      top.y,
      at.x,
      at.y,
    );
  }
  if (ran > 0.05) {
    const fill = 2.3 - 2.3 * ran;
    painter.fillTriangle(
      p(-1.4, 2.3).x,
      p(0, 2.3).y,
      p(1.4, 2.3).x,
      p(0, 2.3).y,
      at.x,
      p(0, fill).y,
    );
  }
  ink(
    painter,
    [p(-1.5, -2.4), p(1.5, -2.4), p(0, 0), p(1.5, 2.4), p(-1.5, 2.4), p(0, 0)],
    alpha,
    0.8,
    ARCANE_PLUM,
    true,
  );
}

/** The glyph on a pane: `sand` 0..1 is Worry's fallen sand. */
function paintGlyph(
  painter: SignaturePainter,
  glyph: Glyph,
  at: Point,
  scale: number,
  alpha: number,
  sand: number,
): void {
  const p = (x: number, y: number): Point => glyphPoint(at, scale, x, y);
  switch (glyph) {
    case "hook":
      // The cast turned back.
      ink(
        painter,
        [p(1, -2.4), p(1, 0.9), p(0.4, 1.8), p(-0.6, 1.8), p(-1.2, 0.9), p(-1.2, -0.2)],
        alpha,
      );
      ink(painter, [p(-1.2, -0.2), p(-0.3, 0.5)], alpha);
      return;
    case "sword":
      ink(painter, [p(0, -2.6), p(0, 2.4)], alpha, 1);
      ink(painter, [p(-1.3, 1), p(1.3, 1)], alpha, 1);
      return;
    case "running-hourglass":
      hourglass(painter, at, scale, sand, alpha);
      return;
    case "ran-hourglass":
      hourglass(painter, at, scale, 1, alpha);
      return;
    case "web":
      // A mind starting to crack: three hairlines from the centre, and a thread round it.
      for (const angle of [-Math.PI / 2, Math.PI / 6, (5 * Math.PI) / 6]) {
        ink(painter, [at, p(Math.cos(angle) * 2.4, Math.sin(angle) * 2.4)], alpha, 0.7);
      }
      ink(
        painter,
        Array.from({ length: 7 }, (_, index) => {
          const angle = -Math.PI / 2 + (index * 2 * Math.PI) / 6;
          return p(Math.cos(angle) * 1.3, Math.sin(angle) * 1.3);
        }),
        alpha,
        0.5,
      );
      return;
    case "burst":
      for (let ray = 0; ray < 8; ray += 1) {
        const angle = (ray * Math.PI) / 4;
        ink(
          painter,
          [
            p(Math.cos(angle) * 0.7, Math.sin(angle) * 0.7),
            p(Math.cos(angle) * 2.2, Math.sin(angle) * 2.2),
          ],
          alpha,
          0.7,
        );
      }
      painter.fillStyle(ARCANE_GLASS, 0.95 * alpha);
      painter.fillCircle(at.x, at.y, 0.6 * scale);
      return;
    case "coil": {
      // The recharge: an open coil with a barb at its end.
      const coil = Array.from({ length: 12 }, (_, index) => {
        const t = index / 11;
        const angle = t * 3.2 * Math.PI;
        return p(Math.cos(angle) * (0.3 + 1.7 * t), Math.sin(angle) * (0.3 + 2 * t));
      });
      ink(painter, coil, alpha, 0.8);
      const end = coil[coil.length - 1] ?? at;
      ink(painter, [end, { x: end.x + 0.9 * scale, y: end.y - 0.9 * scale }], alpha, 0.8);
      return;
    }
    case "shame":
    case "guilt":
      ink(painter, [p(-1.6, -0.8), p(1.6, -0.8)], alpha, 1.1);
      painter.fillStyle(glyph === "shame" ? SHAME_RED : GUILT_BLUE, alpha);
      painter.fillCircle(at.x, p(0, 1.2).y, DOT * scale);
      return;
    case "spark":
      ink(painter, [p(-1.6, -0.8), p(1.6, -0.8)], alpha, 1.1);
      spark(painter, p(0, 1.3), 1.3 * scale, alpha);
      return;
    case "seal":
      // A signet's seal, grey, barred pink.
      seal(painter, at, 3.4 * scale, alpha, true);
      painter.lineStyle(0.7, ARCANE_PINK, 0.9 * alpha);
      painter.lineBetween(p(-1.6, 1.6).x, p(0, 1.6).y, p(1.6, -1.6).x, p(0, -1.6).y);
      return;
    case "linked-dots": {
      const dots = [p(0, -1.6), p(-1.3, 1), p(1.3, 1)];
      ink(painter, dots, alpha, 0.5, ARCANE_PLUM, true);
      painter.fillStyle(ARCANE_VIOLET, alpha);
      for (const dot of dots) {
        painter.fillCircle(dot.x, dot.y, 0.7 * scale);
      }
      return;
    }
    case "knot":
      ink(painter, ellipse(at, 1.7 * scale, 0.6), alpha, 1.4, ARCANE_PLUM, true);
      ink(painter, ellipse(at, 1.7 * scale, 0.6), alpha, 0.7, RING_BRASS, true);
      ink(painter, [p(-0.5, -2.2), p(0.5, 2.2)], alpha, 0.8);
      return;
    case "crown": {
      const crown = [
        p(-1.6, 1.2),
        p(-1.6, -1),
        p(-0.8, 0),
        p(0, -1.6),
        p(0.8, 0),
        p(1.6, -1),
        p(1.6, 1.2),
      ];
      painter.fillStyle(ELITE_GOLD, 0.9 * alpha);
      painter.fillPoints(crown, true);
      ink(painter, crown, alpha, 0.6, ARCANE_PLUM, true);
      return;
    }
    case "drip":
      for (const y of [-1.8, 0, 1.8]) {
        const drop = p(0, y);
        painter.fillStyle(ARCANE_PLUM, 0.8 * alpha);
        painter.fillCircle(drop.x, drop.y, 0.8 * scale);
        painter.fillStyle(ARCANE_MOTE, alpha);
        painter.fillCircle(drop.x, drop.y, 0.5 * scale);
      }
      return;
    case "eye": {
      const lid = (sign: number): Point[] =>
        Array.from({ length: 7 }, (_, index) => {
          const x = -2 + (index * 4) / 6;
          return p(x, sign * 1.3 * (1 - (x / 2) ** 2));
        });
      ink(painter, [...lid(-1), ...lid(1).reverse()], alpha, 0.8, ARCANE_PLUM, true);
      painter.fillStyle(ARCANE_VIOLET, alpha);
      painter.fillCircle(at.x, at.y, 0.7 * scale);
      painter.fillStyle(ARCANE_GLASS, alpha);
      painter.fillCircle(at.x - 0.25 * scale, at.y - 0.25 * scale, 0.25 * scale);
      return;
    }
  }
}

/** How a pane shows this frame. */
export interface PaneLook {
  /** From a sliver at 0 to whole at 1. */
  readonly formed: number;
  readonly alpha: number;
  /** Hairlines cracked into it. */
  readonly cracked: number;
  /** Worry's sand, 0..1 of the lower half filled. */
  readonly sand: number;
  /** The gold edge's alpha: an elite's first second, Price of Pride's whole life. */
  readonly gold: number;
  /** An Illusion pane's second highlight, along its lower right: a mirror (#5421). */
  readonly silvered?: boolean;
  readonly seed: number;
}

/**
 * The Domination hex (#5361): a pane of glass `kind` with its `glyph`, at
 * `at`. A plum edge round every pane holds it on the palest floors; the
 * whole and cocked keep the prism pink inside it, the frosted a dull violet.
 */
export function arcanePane(
  painter: SignaturePainter,
  at: Point,
  kind: PaneKind,
  glyph: Glyph | GlyphInk,
  look: PaneLook,
): void {
  const { formed, alpha } = look;
  if (formed <= 0 || alpha <= 0) {
    return;
  }
  const scale = 0.3 + 0.7 * Math.min(formed, 1);
  const corners = paneCorners(at, kind, scale);
  const [topLeft, topRight, bottomRight, bottomLeft] = corners as [Point, Point, Point, Point];
  const frosted = kind === "frosted";
  painter.fillStyle(frosted ? FROST : ARCANE_PANE, (frosted ? 0.85 : 0.45) * alpha);
  painter.fillPoints(corners, true);
  if (look.sand > 0) {
    // Worry's lower half filling with lilac.
    const rise = 0.5 * Math.min(1, look.sand);
    painter.fillStyle(ARCANE_PANE, 0.85 * alpha);
    painter.fillPoints(
      [
        bottomLeft,
        bottomRight,
        along(bottomRight, topRight, rise),
        along(bottomLeft, topLeft, rise),
      ],
      true,
    );
  }
  painter.lineStyle(1.3, ARCANE_PLUM, 0.9 * alpha);
  painter.strokePoints(corners, true);
  painter.lineStyle(0.6, frosted ? ARCANE_VIOLET : ARCANE_PINK, (frosted ? 0.5 : 0.85) * alpha);
  painter.strokePoints(paneCorners(at, kind, scale * 0.84), true);
  // The highlight along its upper left: glass, or dull on the frost.
  painter.lineStyle(0.9, frosted ? ARCANE_DUST : ARCANE_GLASS, (frosted ? 0.7 : 0.9) * alpha);
  const inner = paneCorners(at, kind, scale * 0.7);
  const [a, b, c, d] = inner as [Point, Point, Point, Point];
  painter.strokePoints([along(a, d, 0.45), a, along(a, b, 0.45)], false);
  if (look.silvered === true) {
    // The mirror's second highlight, along its lower right.
    painter.lineStyle(0.9, ARCANE_GLASS, 0.85 * alpha);
    painter.strokePoints([along(c, b, 0.45), c, along(c, d, 0.45)], false);
  }
  if (kind === "cocked") {
    // The hairline already in it.
    painter.lineStyle(0.9, ARCANE_PLUM, 0.8 * alpha);
    painter.lineBetween(topRight.x, topRight.y, at.x + 0.4 * scale, at.y + 0.6 * scale);
    painter.lineStyle(0.4, ARCANE_GLASS, 0.95 * alpha);
    painter.lineBetween(topRight.x, topRight.y, at.x + 0.4 * scale, at.y + 0.6 * scale);
  }
  if (look.cracked > 0) {
    const count = Math.min(6, Math.round(look.cracked));
    cracks(
      painter,
      at,
      (PANE_WIDE / 2) * scale * 0.8,
      (PANE_TALL / 2) * scale * 0.8,
      count,
      look.seed,
      alpha,
    );
  }
  if (typeof glyph === "string") {
    paintGlyph(painter, glyph, at, scale, alpha, look.sand);
  } else {
    glyph(painter, at, scale, alpha);
  }
  if (look.gold > 0) {
    painter.lineStyle(1, ELITE_GOLD, 0.9 * look.gold * alpha);
    painter.strokePoints(paneCorners(at, kind, scale * GOLD_OUT), true);
  }
}

/**
 * The shatter toward the head (#5361): the pane's flash, and five shards
 * flying from `from` into `to`, `k` of the way, not out as the strikes'
 * do. `alpha` fades the lot.
 */
export function inwardShatter(
  painter: SignaturePainter,
  from: Point,
  to: Point,
  k: number,
  alpha: number,
  seed: number,
): void {
  if (k <= 0 || alpha <= 0) {
    return;
  }
  if (k < 0.4) {
    shatterFlash(painter, from, PANE_TALL * 0.54, alpha * (1 - k / 0.4));
  }
  const way = Math.atan2(to.y - from.y, to.x - from.x);
  for (let index = 0; index < 5; index += 1) {
    const t = 0.15 + 0.85 * k * (0.55 + 0.45 * noise(seed, 900 + index));
    const side = (noise(seed, 920 + index) - 0.5) * 5 * (1 - k);
    const at = along(from, to, t);
    shard(
      painter,
      { x: at.x - Math.sin(way) * side, y: at.y + Math.abs(Math.cos(way) * side) },
      way + (noise(seed, 940 + index) - 0.5) * 0.8,
      2.6 + noise(seed, 960 + index) * 1.6,
      alpha,
    );
  }
}

// --- Worn ----------------------------------------------------------------

/** One Domination hex: its silhouette, its glyph and what it does with its time. */
export interface Hex {
  readonly kind: PaneKind;
  readonly glyph: Glyph | GlyphInk;
  /** The gold edge: an elite's first second, or the whole life (Price of Pride). */
  readonly gold?: "elite" | "always";
  /** Worry's sand runs with the time. */
  readonly sand?: boolean;
  /** Its cracks grow with the time (Demise, Mind Wrack, Panic): no count is known. */
  readonly cracks?: boolean;
  /** Power Flux's slow motes off the head. */
  readonly motes?: boolean;
  /** An Illusion pane (#5421): silvered. */
  readonly silvered?: boolean;
}

/** The share of its time gone, read from the clock even under reduced motion: where the end holds. */
function timeGone(frame: OnBodyFrame): number {
  const { startedAt, endsAt } = frame;
  if (startedAt === null || endsAt === null || endsAt <= startedAt) {
    return 1;
  }
  return clamp01((frame.clock - startedAt) / (endsAt - startedAt));
}

/** How the worn pane shows: formed in its first 400 ms, its sand and cracks from its time. */
export function wornLook(hex: Hex, frame: OnBodyFrame): PaneLook {
  const since = elapsed(frame);
  const share = spent(frame);
  const gold =
    hex.gold === "always"
      ? 1
      : hex.gold === "elite" && !frame.reducedMotion
        ? 1 - clamp01(since / ELITE_SECONDS)
        : 0;
  return {
    // A sliver the instant it lands, whole by the end of the cast beat.
    formed: frame.reducedMotion ? 1 : 0.1 + 0.9 * easeOut(clamp01(since / FORM_SECONDS)),
    alpha: 1,
    cracked: hex.cracks === true ? Math.floor(share * TIME_CRACKS) : 0,
    // Under reduced motion the sand stands still at half.
    sand: hex.sand === true ? (frame.reducedMotion ? 0.5 : share) : 0,
    gold,
    silvered: hex.silvered === true,
    seed: frame.seed,
  };
}

/** Power Flux's mote: one rising slowly off the head every two seconds, to under r+6. */
export function fluxMote(painter: SignaturePainter, frame: OnBodyFrame): void {
  const k = (elapsed(frame) % FLUX_EVERY) / FLUX_EVERY;
  const head = headOf(frame);
  const high = topOf(frame) - REACH + 2;
  const at = { x: head.x - 0.3 * frame.radius, y: head.y + (high - head.y) * easeOut(k) };
  mote(painter, at, Math.sin(k * Math.PI));
}

/** A whole or frosted pane's end: three dust motes falling from the pane to the feet, the dust settling. */
export function dissolve(painter: SignaturePainter, hex: Hex, frame: OnBodyFrame, t: number): void {
  const slot = slotOf(frame, hex.kind);
  const feet = feetOf(frame);
  const last = { ...wornLook(hex, frame), gold: 0, sand: hex.sand === true ? timeGone(frame) : 0 };
  if (frame.reducedMotion) {
    // One frame: the pane half gone, its dust already at the feet, fading.
    arcanePane(painter, slot, hex.kind, hex.glyph, { ...last, formed: 0.6, alpha: 0.5 * (1 - t) });
    shardDust(painter, feet, 0.6 * frame.radius, 0.8 * (1 - t), frame.seed);
    return;
  }
  arcanePane(painter, slot, hex.kind, hex.glyph, { ...last, alpha: 1 - clamp01(t * 2) });
  painter.fillStyle(ARCANE_DUST, 0.9 * (1 - t));
  for (let index = 0; index < 3; index += 1) {
    const fall = clamp01(t * 1.6 - index * 0.15) ** 2;
    const from = { x: slot.x + (index - 1) * 1.6, y: slot.y + 2 };
    const at = along(from, { x: feet.x + (index - 1) * 3, y: feet.y }, fall);
    painter.fillCircle(at.x, at.y, 0.9);
  }
  shardDust(painter, feet, 0.6 * frame.radius, Math.sin(Math.PI * clamp01(t * 1.2)), frame.seed);
}

/** A cocked pane's end: it shatters toward the head and is gone, its dust at the feet. */
function spring(painter: SignaturePainter, hex: Hex, frame: OnBodyFrame, t: number): void {
  const slot = slotOf(frame, hex.kind);
  const look = { ...wornLook(hex, frame), gold: hex.gold === "always" ? 1 : 0 };
  if (frame.reducedMotion) {
    // A held cracked frame that fades.
    arcanePane(painter, slot, hex.kind, hex.glyph, { ...look, cracked: 4, alpha: 1 - t });
    shardDust(painter, feetOf(frame), 0.6 * frame.radius, 0.8 * (1 - t), frame.seed);
    return;
  }
  if (t < 0.2) {
    arcanePane(painter, slot, hex.kind, hex.glyph, { ...look, cracked: 4, alpha: 1 - t / 0.2 });
  }
  inwardShatter(
    painter,
    slot,
    headOf(frame),
    easeOut(clamp01(t / 0.6)),
    1 - clamp01((t - 0.6) / 0.4),
    frame.seed,
  );
  shardDust(
    painter,
    feetOf(frame),
    0.6 * frame.radius,
    clamp01((t - 0.3) * 3) * (1 - t),
    frame.seed,
  );
}

/** A hex worn on one body: its pane over it, nothing under it, and its end. */
export function hexWorn(hex: Hex): OnBodyArt {
  return {
    paintUnder: none,
    paintOver(painter, frame) {
      if (!holds(frame)) {
        return;
      }
      arcanePane(painter, slotOf(frame, hex.kind), hex.kind, hex.glyph, wornLook(hex, frame));
      if (hex.motes === true && !frame.reducedMotion) {
        fluxMote(painter, frame);
      }
    },
    bounds: bodyBounds(1.4, 8),
    end: {
      seconds: END_SECONDS,
      paint(painter, frame, t) {
        // The last frame it was worn: its sand and cracks where they reached.
        if (hex.kind === "cocked") {
          spring(painter, hex, frame, t);
        } else {
          dissolve(painter, hex, frame, t);
        }
      },
    },
  };
}

// --- Triggers --------------------------------------------------------------

/** How long a trigger plays, s. */
const TRIGGER_SECONDS = 0.5;
/** Where a trigger stands under reduced motion. */
const TRIGGER_STILL = 0.5;

/** The bodies a trigger hurt: never the cast's own `marked` hit with no damage. */
function damaged(frame: ImpactFrame): ImpactHit[] {
  return frame.hits.filter((hit) => hit.damage >= 1);
}

/** A hit's body, as the worn pane sees it. */
export function bodyOf(frame: ImpactFrame, hit: ImpactHit): Body {
  return {
    at: hit.at,
    tall: hit.tall,
    radius: Math.min(frame.radius, hit.tall > 0 ? hit.tall : frame.radius),
  };
}

/** How far through its beat a trigger is, 0..1: held under reduced motion. */
function beatOf(frame: ImpactFrame): number {
  return frame.reducedMotion ? TRIGGER_STILL : clamp01(frame.age / TRIGGER_SECONDS);
}

/** A seed of its own for each hit. */
export function seedOf(frame: ImpactFrame, hit: ImpactHit): number {
  return frame.seed + Math.round(hit.at.x * 7 + hit.at.y * 13);
}

/** A trigger's box: the adjacent and nearby foes round it, and the stolen Energy's arrival. */
export function statusBounds(x: number, y: number, radius: number): Box {
  const reach = Math.max(radius, AREA_NEARBY) + 30;
  return { left: x - reach, top: y - reach - 50, right: x + reach, bottom: y + reach };
}

/** What a hex does at its wearer as it triggers, `t` 0..1 into the beat. */
type Extra = (painter: SignaturePainter, body: Body, t: number, still: boolean) => void;

/** How a trigger plays at the wearer. */
interface Trigger {
  readonly extra?: Extra;
  /** Demise's pulse only flashes the pane: no shards. */
  readonly flashOnly?: boolean;
  /** The strike board's echo to the other bodies it hurt. */
  readonly echo?: boolean;
}

/** The pane at `body`'s slot flashing and shattering toward the head, `t` into its beat. */
function paneBreaks(
  painter: SignaturePainter,
  body: Body,
  kind: PaneKind,
  glyph: Glyph,
  t: number,
  still: boolean,
  seed: number,
): void {
  const slot = slotOf(body, kind);
  const look: PaneLook = { formed: 1, alpha: 1, cracked: 4, sand: 0, gold: 0, seed };
  if (still) {
    arcanePane(painter, slot, kind, glyph, look);
    inwardShatter(painter, slot, headOf(body), 0.6, 1, seed);
    return;
  }
  if (t < 0.25) {
    arcanePane(painter, slot, kind, glyph, { ...look, alpha: 1 - t / 0.25 });
  }
  inwardShatter(
    painter,
    slot,
    headOf(body),
    easeOut(clamp01((t - 0.05) / 0.55)),
    1 - clamp01((t - 0.6) / 0.4),
    seed,
  );
}

/**
 * A hex's trigger (#5361): on the first body it hurt, the wearer, the pane
 * flashes and shatters toward the head and the spark takes the damage; the
 * other bodies it hurt take a spark, and with `echo` the echo steps to them.
 * A cocked hex ends as it fires, and its end already shatters the pane, so
 * its trigger draws no pane of its own. Never from `frame.caster`, the
 * hex's caster.
 */
function trigger(kind: PaneKind, glyph: Glyph, look: Trigger = {}): ImpactArt {
  return {
    life: () => TRIGGER_SECONDS,
    paintGround: none,
    paintAir(painter, frame) {
      const [wearer, ...others] = damaged(frame);
      if (wearer === undefined || frame.age >= TRIGGER_SECONDS) {
        return;
      }
      const t = beatOf(frame);
      const still = frame.reducedMotion;
      const fade = still ? 1 : 1 - t;
      const body = bodyOf(frame, wearer);
      look.extra?.(painter, body, t, still);
      if (look.flashOnly === true) {
        shatterFlash(
          painter,
          slotOf(body, kind),
          PANE_TALL * 0.5,
          still ? 0.8 : 1 - clamp01(t * 2),
        );
      } else if (kind !== "cocked") {
        paneBreaks(painter, body, kind, glyph, t, still, seedOf(frame, wearer));
      }
      spark(painter, headOf(body), look.flashOnly === true ? 2.2 : 3, fade);
      if (look.echo === true && others.length > 0) {
        echo(
          painter,
          wearer.at,
          wearer.tall,
          others.map((other) => other.at),
          still ? 0.8 : t * 1.25,
          still ? 1 : 1 - clamp01((t - 0.6) / 0.4),
        );
      }
      for (const other of others) {
        spark(painter, headOf(bodyOf(frame, other)), 2.4, fade);
      }
    },
    bounds: statusBounds,
  };
}

/** Backfire's extra: the foe's own hand glow running back up a pink thread into its head. */
const backfired: Extra = (painter, body, t, still) => {
  const hand = handOf(body);
  const head = headOf(body);
  const alpha = still ? 1 : 1 - t;
  painter.fillStyle(ARCANE_PANE, 0.5 * alpha);
  painter.fillCircle(hand.x, hand.y, 2.6);
  painter.fillStyle(ARCANE_GLASS, 0.9 * alpha);
  painter.fillCircle(hand.x, hand.y, 1.2);
  const end = along(hand, head, still ? 1 : clamp01(t * 3));
  painter.lineStyle(1.8, ARCANE_PLUM, 0.6 * alpha);
  painter.lineBetween(hand.x, hand.y, end.x, end.y);
  painter.lineStyle(0.8, ARCANE_PINK, 0.95 * alpha);
  painter.lineBetween(hand.x, hand.y, end.x, end.y);
};

/** Empathy's extra: the swing's steel arc at the hand, mirrored as a pink slash across the head. */
const mirrored: Extra = (painter, body, t, still) => {
  const hand = handOf(body);
  const head = headOf(body);
  const alpha = still ? 1 : 1 - t;
  const swing = Array.from({ length: 6 }, (_, index) => {
    const angle = -Math.PI * 0.9 + (index * Math.PI * 0.6) / 5;
    return { x: hand.x + Math.cos(angle) * 4.5, y: hand.y + Math.sin(angle) * 4.5 };
  });
  painter.lineStyle(1.2, STEEL, 0.9 * alpha);
  painter.strokePoints(swing, false);
  for (const [width, colour, lineAlpha] of [
    [2, ARCANE_PLUM, 0.6],
    [0.9, ARCANE_PINK, 0.95],
  ] as const) {
    painter.lineStyle(width, colour, lineAlpha * alpha);
    painter.lineBetween(head.x + 4, head.y - 2.5, head.x - 4, head.y + 2.5);
  }
};

/** Mind Wrack's extra: one mote leaving the head, under r+6. */
const wracked: Extra = (painter, body, t, still) => {
  const head = headOf(body);
  const rise = (still ? 0.5 : t) * (head.y - (topOf(body) - REACH + 2));
  mote(painter, { x: head.x - 3, y: head.y - rise }, still ? 1 : 1 - t);
};

/** Mistrust's extra: the snap at the hand, the spell failing. */
const mistrusted: Extra = (painter, body, t, still) => {
  snap(painter, handOf(body), still ? 1 : 1 - t, !still && t > 0.6);
};

/** Visions of Regret's extra: a violet ghost of the body stepping back out of it. */
const regretted: Extra = (painter, body, t, still) => {
  const step = still ? 0.5 : easeOut(t);
  const at = { x: body.at.x - 5 * step, y: body.at.y - body.tall * 0.5 };
  const alpha = (still ? 1 : 1 - t) * 0.7;
  const radius = 0.6 * Math.min(body.radius, body.tall);
  painter.lineStyle(2, ARCANE_PLUM, 0.6 * alpha);
  painter.strokeCircle(at.x, at.y, radius);
  painter.lineStyle(1, ARCANE_VIOLET, alpha);
  painter.strokeCircle(at.x, at.y, radius);
};

/**
 * Shame's and Guilt's arrival (#5361): their trigger counts nothing on the
 * wearer and only the caster's Energy, so it has no hits. Three motes then
 * arrive at `frame.caster`, here their recipient; without `energy`, or with
 * any hit (the cast's own), nothing.
 */
const STOLEN: ImpactArt = {
  life: () => TRIGGER_SECONDS,
  paintGround: none,
  paintAir(painter, frame) {
    const hand = frame.caster;
    if (
      hand === undefined ||
      !frame.energy ||
      frame.hits.length > 0 ||
      frame.age >= TRIGGER_SECONDS
    ) {
      return;
    }
    const k = frame.reducedMotion ? 0.5 : easeOut(clamp01(frame.age / 0.35));
    const alpha = frame.reducedMotion ? 1 : 1 - clamp01((frame.age - 0.35) / 0.15);
    for (let index = 0; index < 3; index += 1) {
      const from = { x: hand.x + (index - 1) * 9, y: hand.y + 8 - Math.abs(index - 1) * 3 };
      mote(painter, along(from, hand, k), alpha);
    }
    if (k >= 1) {
      sparkle(painter, hand, 2.4, alpha);
    }
  },
  bounds: statusBounds,
};

/**
 * Panic's cast (#5361): a pink hairline from the foe it was cast on to each
 * other foe it hexed, for that beat only. Its trigger's interrupts are not
 * counted, so nothing plays for it, and worn the panes have no link.
 */
const PANIC_LINK: ImpactArt = {
  life: () => TRIGGER_SECONDS,
  paintGround: none,
  paintAir(painter, frame) {
    const [first, ...others] = frame.hits.filter((hit) => hit.marked);
    if (first === undefined || frame.age >= TRIGGER_SECONDS) {
      return;
    }
    const reach = frame.reducedMotion ? 1 : clamp01(frame.age / 0.12);
    const alpha = frame.reducedMotion ? 1 : 1 - clamp01((frame.age - 0.3) / 0.2);
    const from = slotOf(bodyOf(frame, first), "whole");
    for (const other of others) {
      const to = along(from, slotOf(bodyOf(frame, other), "whole"), reach);
      painter.lineStyle(1.6, ARCANE_PLUM, 0.5 * alpha);
      painter.lineBetween(from.x, from.y, to.x, to.y);
      painter.lineStyle(0.6, ARCANE_PINK, 0.95 * alpha);
      painter.lineBetween(from.x, from.y, to.x, to.y);
    }
  },
  bounds: statusBounds,
};

/** The cast's glint at the hand while Overload or the Conundrum is cast. */
export const HAND_CAST: CastArt = {
  paintGround: none,
  paintAir(painter, frame) {
    if (frame.beat.phase === "casting") {
      handRing(painter, frame.hand, frame.reducedMotion ? 1 : 0.5 + 0.5 * frame.beat.progress);
    }
  },
};

/**
 * Overload's and the Conundrum's cast message (#5361): when it hurt, the pane
 * forms already cracked on the foe it hexed, shatters at once, the spark
 * takes the damage and the echo carries the adjacent share. With no damaged
 * hit, the plain forming: the thread from the hand and a glint at the slot.
 */
function forming(kind: PaneKind, glyph: Glyph): ImpactArt {
  return {
    life: () => TRIGGER_SECONDS,
    paintGround: none,
    paintAir(painter, frame) {
      if (frame.age >= TRIGGER_SECONDS) {
        return;
      }
      const t = beatOf(frame);
      const still = frame.reducedMotion;
      const struck = damaged(frame);
      const target = struck.find((hit) => hit.marked) ?? struck[0];
      const thread = {
        reach: still ? 1 : clamp01(frame.age / 0.08),
        alpha: still ? 1 : 1 - clamp01((frame.age - 0.15) / 0.1),
      };
      if (target === undefined) {
        for (const hit of frame.hits.filter((each) => each.marked)) {
          const slot = slotOf(bodyOf(frame, hit), kind);
          if (frame.caster !== undefined) {
            mindThread(painter, frame.caster, slot, thread.reach, thread.alpha, 0.7);
          }
          sparkle(painter, slot, 2.6, still ? 1 : 1 - t);
        }
        return;
      }
      const body = bodyOf(frame, target);
      if (frame.caster !== undefined) {
        mindThread(painter, frame.caster, slotOf(body, kind), thread.reach, thread.alpha, 0.7);
      }
      paneBreaks(painter, body, kind, glyph, t, still, seedOf(frame, target));
      spark(painter, headOf(body), 3, still ? 1 : 1 - t);
      const others = struck.filter((hit) => hit !== target);
      if (others.length > 0) {
        echo(
          painter,
          target.at,
          target.tall,
          others.map((other) => other.at),
          still ? 0.8 : t * 1.25,
          still ? 1 : 1 - clamp01((t - 0.6) / 0.4),
        );
      }
      for (const other of others) {
        spark(painter, headOf(bodyOf(frame, other)), 2.4, still ? 1 : 1 - t);
      }
    },
    bounds: statusBounds,
  };
}

// --- The sixteen -------------------------------------------------------------

/** Backfire (#5361): whole, the hook; when the foe casts, its hand glow runs back into its head. */
export const BACKFIRE: SkillSignature = capped({
  onBody: hexWorn({ kind: "whole", glyph: "hook" }),
  impact: trigger("whole", "hook", { extra: backfired }),
});

/** Empathy (#5361): whole, the sword; when the foe attacks, its swing is mirrored across its head. */
export const EMPATHY: SkillSignature = capped({
  onBody: hexWorn({ kind: "whole", glyph: "sword" }),
  impact: trigger("whole", "sword", { extra: mirrored }),
});

/** Wastrel's Worry (#5361): cocked, the sand running; full, it shatters and echoes to the adjacent. */
export const WASTRELS_WORRY: SkillSignature = capped({
  onBody: hexWorn({ kind: "cocked", glyph: "running-hourglass", sand: true }),
  impact: trigger("cocked", "running-hourglass", { echo: true }),
});

/** Wastrel's Demise (#5361): whole, the sand ran; each second's pulse flashes the pane, no shards. */
export const WASTRELS_DEMISE: SkillSignature = capped({
  onBody: hexWorn({ kind: "whole", glyph: "ran-hourglass", cracks: true }),
  impact: trigger("whole", "ran-hourglass", { flashOnly: true }),
});

/** Mind Wrack (#5361): whole, the web cracking with its time; the energy-0 burst shatters it. */
export const MIND_WRACK: SkillSignature = capped({
  onBody: hexWorn({ kind: "whole", glyph: "web", cracks: true }),
  impact: trigger("whole", "web", { extra: wracked }),
});

/** Overload (#5361): whole, the burst; cracked as it lands on a foe using a skill. */
export const OVERLOAD: SkillSignature = capped({
  cast: HAND_CAST,
  onBody: hexWorn({ kind: "whole", glyph: "burst" }),
  impact: forming("whole", "burst"),
});

/** Diversion (#5361): cocked, the barbed coil; its trigger has no hit, its end is the shatter. */
export const DIVERSION: SkillSignature = {
  onBody: hexWorn({ kind: "cocked", glyph: "coil" }),
};

/** Shame (#5361): cocked, a bar over a small red dot; the stolen Energy arrives at the caster. */
export const SHAME: SkillSignature = capped({
  onBody: hexWorn({ kind: "cocked", glyph: "shame" }),
  impact: STOLEN,
});

/** Guilt (#5361): Shame's twin, the dot blue. */
export const GUILT: SkillSignature = capped({
  onBody: hexWorn({ kind: "cocked", glyph: "guilt" }),
  impact: STOLEN,
});

/** Mistrust (#5361): cocked, a bar over a spark; the snap, the shatter, the echo to nearby foes. */
export const MISTRUST: SkillSignature = capped({
  onBody: hexWorn({ kind: "cocked", glyph: "spark" }),
  impact: trigger("cocked", "spark", { extra: mistrusted, echo: true }),
});

/** Ignorance (#5361): frosted, the barred seal; passive. */
export const IGNORANCE: SkillSignature = {
  onBody: hexWorn({ kind: "frosted", glyph: "seal" }),
};

/** Panic (#5361, elite): whole, three linked dots, gold for its first second; the cast links the hexed. */
export const PANIC: SkillSignature = capped({
  onBody: hexWorn({ kind: "whole", glyph: "linked-dots", gold: "elite", cracks: true }),
  impact: PANIC_LINK,
});

/** Enchanter's Conundrum (#5361, elite): frosted, the brass knot; on the unenchanted it lands cracked. */
export const ENCHANTERS_CONUNDRUM: SkillSignature = capped({
  cast: HAND_CAST,
  onBody: hexWorn({ kind: "frosted", glyph: "knot", gold: "elite" }),
  impact: forming("frosted", "knot"),
});

/** Price of Pride (#5361): cocked, the crown, a thin gold edge its whole life; its end is the shatter. */
export const PRICE_OF_PRIDE: SkillSignature = {
  onBody: hexWorn({ kind: "cocked", glyph: "crown", gold: "always" }),
};

/** Power Flux (#5361, elite): frosted, the drip, gold for its first second; a slow mote every two. */
export const POWER_FLUX: SkillSignature = {
  onBody: hexWorn({ kind: "frosted", glyph: "drip", gold: "elite", motes: true }),
};

/** Visions of Regret (#5361, elite): whole, the eye; a ghost steps back out of the foe that acts. */
export const VISIONS_OF_REGRET: SkillSignature = capped({
  onBody: hexWorn({ kind: "whole", glyph: "eye" }),
  impact: trigger("whole", "eye", { extra: regretted }),
});

export const ARCANE_STATUSES_SIGNATURES: SignatureTable = {
  // Domination Magic: hexes (#5361).
  "mesmer.backfire": BACKFIRE,
  "mesmer.empathy": EMPATHY,
  "mesmer.wastrels-worry": WASTRELS_WORRY,
  "mesmer.wastrels-demise": WASTRELS_DEMISE,
  "mesmer.mind-wrack": MIND_WRACK,
  "mesmer.overload": OVERLOAD,
  "mesmer.diversion": DIVERSION,
  "mesmer.shame": SHAME,
  "mesmer.guilt": GUILT,
  "mesmer.mistrust": MISTRUST,
  "mesmer.ignorance": IGNORANCE,
  "mesmer.panic": PANIC,
  "mesmer.enchanters-conundrum": ENCHANTERS_CONUNDRUM,
  "mesmer.price-of-pride": PRICE_OF_PRIDE,
  "mesmer.power-flux": POWER_FLUX,
  "mesmer.visions-of-regret": VISIONS_OF_REGRET,
};
