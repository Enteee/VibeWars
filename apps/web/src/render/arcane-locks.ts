/**
 * The lock layer's marks (#5373, ADR-0070), Mesmer slice 3 of #5273, on the
 * Arcane glass of `arcane-vocab.ts` (docs/art/5273-arcane-interrupts-study.md,
 * shapes in `scripts/assets/arcane-lock-vocab.mjs`).
 *
 * The hex board hangs a pane at the hex slot, on the body's right: a shard of
 * mirror in the mind. This layer puts glass over the hand slot, on its left:
 * a skill the body cannot use. Place first, shape second.
 *   the lock      a 4.4 u square grey pane, upright, never leaning: a lean is
 *                 a hex. The snap frozen pink in it when an interrupt put it
 *                 there; plain when nothing was interrupted (the thieveries).
 *   the fan       two smaller locks behind it, up and left (Power Block).
 *   the shutter   one wide pane with three slats, every skill (Blackout);
 *                 notched with gold for the elite it leaves free (Psychic
 *                 Distraction's own bar).
 *   ticks         plum notches on a lock's top edge (Signet of Distraction).
 *   the borrowed  a clear pane with the robbed foe's team dot: a copy held.
 *                 A steal's (#5455) has a hairline under it, brass for an
 *                 enchantment, violet for a hex, and the dot of the team
 *                 against its wearer.
 *   the banked    a Monk's own price, no glass: the mend board's banked hand,
 *                 its gold rim thinning as the disable runs out (#5436).
 * The grey thins toward clear glass as the disable runs out, and it ends
 * with a widening glint: no shards, no dust, for nothing was on the foe.
 *
 * Drawn every frame for every body that wears one, so each mark is a fixed
 * handful of primitives on scratch points: nothing is allocated per frame.
 * Nothing reaches r+6 over the body's top; the health bar stays clear.
 */

import {
  ARCANE_GLASS,
  ARCANE_PANE,
  ARCANE_PINK,
  ARCANE_PLUM,
  ARCANE_VIOLET,
  ARCANE_WEARY,
  mindThread,
  shatterFlash,
  sparkle,
} from "./arcane-vocab.js";
import { ELITE_GOLD } from "./elite-moments.js";
import { clamp01, easeOut } from "./fire-signatures.js";
import type { Box } from "./graphics-cull.js";
import { RING_BRASS } from "./arcane-statuses.js";
import { bankedHand } from "./holy-mend.js";
import type { LockEntry } from "./skill-locks.js";
import type { Point, SignaturePainter } from "./skill-signatures.js";

/** A lock's side, and the shutter's width, u. */
export const LOCK = 4.4;
export const SHUTTER_WIDE = 8.4;
/** The hand slot: radii left of the body's centre, and down from it. */
const SLOT_SIDE = 0.82;
const SLOT_DOWN = 0.1;
/** How far each older mark hangs from the one in front, u: as the hex panes fan. */
const STACK_LEFT = 2.4;
const STACK_UP = 2.6;
/** Power Block's back locks: their offset, u, and their size for the front's. */
const FAN_LEFT = 1.9;
const FAN_UP = 2.1;
const FAN_SIZE = 0.8;
/** How long a mark takes to form, s, and how long its clearing glint plays before it runs out. */
export const FORM_SECONDS = 0.3;
export const CLEAR_SECONDS = 0.3;
/** How long an elite's gold edge shows, s. */
export const ELITE_SECONDS = 1;
/** How long the copy rides the thread from the foe to the caster, s. */
export const TRAVEL_SECONDS = 0.3;
/** Under reduced motion, how formed a mark stands for its first beat. */
const STILL_FORMED = 0.9;
/** The gold edge round a pane, for its size. */
const GOLD_OUT = 1.14;
/** A skill gone: grey, Unnatural Signet's spent seal's, on its dark edge. */
const GREY = ARCANE_WEARY;
const GREY_EDGE = 0x4a4650;
const GREY_DEEP = 0x5a5660;

/** A body as a mark sees it: its feet, its height and its radius. */
export interface LockBody {
  readonly at: Point;
  readonly tall: number;
  readonly radius: number;
}

/** How a mark shows this frame. */
interface Beat {
  /** From a sliver at 0 to whole at 1. */
  formed: number;
  /** The life left, 1 fresh, 0 gone: the grey thins with it. */
  life: number;
  alpha: number;
  /** The gold edge's alpha. */
  gold: number;
  /** The forming flash, and the clearing glint 0..1; 0 for none. */
  flash: number;
  glint: number;
}

/** Reused every mark, so a frame allocates none. */
const BEAT: Beat = { formed: 1, life: 1, alpha: 1, gold: 0, flash: 0, glint: 0 };
const TOP_LEFT = { x: 0, y: 0 };
const TOP_RIGHT = { x: 0, y: 0 };
const BOTTOM_RIGHT = { x: 0, y: 0 };
const BOTTOM_LEFT = { x: 0, y: 0 };
/** The banked hand's place, reused. */
const BANKED_AT = { x: 0, y: 0 };
const QUAD: readonly Point[] = [TOP_LEFT, TOP_RIGHT, BOTTOM_RIGHT, BOTTOM_LEFT];

/**
 * An upright rectangle `wide` by `tall` round `x`, `y`, in the scratch
 * points: a painter reads them as it is called, so they are reused.
 */
function rect(x: number, y: number, wide: number, tall: number): readonly Point[] {
  TOP_LEFT.x = x - wide / 2;
  TOP_LEFT.y = y - tall / 2;
  TOP_RIGHT.x = x + wide / 2;
  TOP_RIGHT.y = y - tall / 2;
  BOTTOM_RIGHT.x = x + wide / 2;
  BOTTOM_RIGHT.y = y + tall / 2;
  BOTTOM_LEFT.x = x - wide / 2;
  BOTTOM_LEFT.y = y + tall / 2;
  return QUAD;
}

/** The hand slot's x: beside the body on its left. */
function slotX(body: LockBody): number {
  return body.at.x - SLOT_SIDE * body.radius;
}

/** The hand slot's y: at hand height, 0.1 r under the body's centre. */
function slotY(body: LockBody): number {
  return body.at.y - body.tall + (1 + SLOT_DOWN) * body.radius;
}

/** The hand slot of `body`, where its first lock hangs. */
export function handSlotOf(body: LockBody): Point {
  return { x: slotX(body), y: slotY(body) };
}

/** Everything the layer may paint on a body at `x`, `y`, `tall` high and `radius` round. */
export function lockBounds(x: number, y: number, tall: number, radius: number): Box {
  const reach = radius + SHUTTER_WIDE + STACK_LEFT * (1 + 2) + FAN_LEFT * 2;
  return { left: x - reach, top: y - tall - 6, right: x + radius, bottom: y + radius };
}

/** How `entry` shows at `clock`, into the scratch beat. */
function beatOf(entry: LockEntry, clock: number, reducedMotion: boolean): Beat {
  const age = clock - entry.startedAt;
  const left = entry.endsAt - clock;
  const beat = BEAT;
  // The grey level says the time left, even held still.
  beat.life = clamp01(left / Math.max(entry.endsAt - entry.startedAt, 0.001));
  beat.gold = entry.elite && age < ELITE_SECONDS ? 1 : 0;
  if (reducedMotion) {
    beat.formed = age < FORM_SECONDS ? STILL_FORMED : 1;
    beat.alpha = 1;
    beat.flash = 0;
    beat.glint = 0;
    return beat;
  }
  beat.formed = 0.1 + 0.9 * easeOut(clamp01(age / FORM_SECONDS));
  beat.flash = age < FORM_SECONDS ? 1 - age / FORM_SECONDS : 0;
  beat.glint = left < CLEAR_SECONDS ? 1 - left / CLEAR_SECONDS : 0;
  beat.alpha = 1 - beat.glint;
  return beat;
}

/**
 * A grey pane `wide` by `tall` at `x`, `y`, `scale` of its size: the glass of
 * a skill gone, thinning toward clear as `life` runs out. Five primitives:
 * the grey, the glass coming through, the dark edge, the inner frame, the bar.
 */
function greyPane(
  painter: SignaturePainter,
  x: number,
  y: number,
  wide: number,
  tall: number,
  scale: number,
  life: number,
  alpha: number,
): void {
  const w = wide * scale;
  const h = tall * scale;
  painter.fillStyle(GREY, (0.3 + 0.55 * life) * alpha);
  painter.fillPoints(rect(x, y, w, h), true);
  painter.fillStyle(ARCANE_PANE, 0.25 * (1 - life) * alpha);
  painter.fillPoints(rect(x, y, w, h), true);
  painter.lineStyle(1.2, GREY_EDGE, 0.9 * alpha);
  painter.strokePoints(rect(x, y, w, h), true);
  painter.lineStyle(0.6, GREY_DEEP, 0.7 * alpha);
  painter.strokePoints(rect(x, y, w * 0.78, h * 0.78), true);
  // The highlight: a short glass bar along the upper left, brighter as the grey thins.
  painter.lineStyle(0.9, ARCANE_GLASS, (0.5 + 0.4 * (1 - life)) * alpha);
  painter.lineBetween(x - w * 0.275, y - h * 0.275 - 0.3, x, y - h * 0.275 - 0.3);
}

/** One of Power Block's back locks: the grey and its edge only, fainter. */
function backPane(
  painter: SignaturePainter,
  x: number,
  y: number,
  scale: number,
  life: number,
  alpha: number,
): void {
  const side = LOCK * FAN_SIZE * scale;
  painter.fillStyle(GREY, (0.3 + 0.55 * life) * alpha);
  painter.fillPoints(rect(x, y, side, side), true);
  painter.lineStyle(1.2, GREY_EDGE, 0.9 * alpha);
  painter.strokePoints(rect(x, y, side, side), true);
}

/** The snap frozen in a lock: two pink hairlines crossed on plum. Four lines. */
function frozenSnap(
  painter: SignaturePainter,
  x: number,
  y: number,
  arm: number,
  alpha: number,
): void {
  for (const [width, colour, lineAlpha] of FROZEN) {
    painter.lineStyle(width, colour, lineAlpha * alpha);
    painter.lineBetween(x - arm, y - arm, x + arm, y + arm);
    painter.lineBetween(x - arm, y + arm, x + arm, y - arm);
  }
}
const FROZEN = [
  [1.2, ARCANE_PLUM, 0.8],
  [0.6, ARCANE_PINK, 0.95],
] as const;

/**
 * The seal's violet diamond on a sealed lock (#5466), `arm` from its middle
 * to each point, on a plum edge, in the scratch points: where a lock an
 * interrupt put there carries the snap.
 */
function sealDiamond(
  painter: SignaturePainter,
  x: number,
  y: number,
  arm: number,
  alpha: number,
): void {
  TOP_LEFT.x = x;
  TOP_LEFT.y = y - arm;
  TOP_RIGHT.x = x + arm;
  TOP_RIGHT.y = y;
  BOTTOM_RIGHT.x = x;
  BOTTOM_RIGHT.y = y + arm;
  BOTTOM_LEFT.x = x - arm;
  BOTTOM_LEFT.y = y;
  painter.lineStyle(0.9, ARCANE_PLUM, 0.85 * alpha);
  painter.strokePoints(QUAD, true);
  painter.fillStyle(ARCANE_VIOLET, 0.95 * alpha);
  painter.fillPoints(QUAD, true);
}

/** Gold round a `wide` by `tall` pane: the elite's first second, or the notch's for good. */
function goldEdge(
  painter: SignaturePainter,
  x: number,
  y: number,
  wide: number,
  tall: number,
  alpha: number,
): void {
  painter.lineStyle(0.8, ELITE_GOLD, 0.85 * alpha);
  painter.strokePoints(rect(x, y, wide * GOLD_OUT, tall * GOLD_OUT), true);
}

/** Signet of Distraction's ticks along a lock's top edge: two lines each. */
function ticksOn(
  painter: SignaturePainter,
  x: number,
  y: number,
  side: number,
  count: number,
  alpha: number,
): void {
  const top = y - side / 2;
  for (let index = 0; index < count; index += 1) {
    const at = x - side / 2 + ((index + 0.5) / count) * side;
    painter.lineStyle(1.2, ARCANE_PLUM, 0.9 * alpha);
    painter.lineBetween(at, top - 1.2, at, top + 0.4);
    painter.lineStyle(0.5, ARCANE_GLASS, 0.95 * alpha);
    painter.lineBetween(at, top - 1, at, top + 0.2);
  }
}

/**
 * A copy's clear pane at `x`, `y`, `scale` of a lock: violet glass on plum,
 * the glass bar, and the robbed foe's `team` dot in a plum ring. Six primitives.
 */
export function clearPane(
  painter: SignaturePainter,
  x: number,
  y: number,
  scale: number,
  life: number,
  alpha: number,
  team: number,
): void {
  const side = LOCK * scale;
  painter.fillStyle(ARCANE_PANE, (0.25 + 0.2 * life) * alpha);
  painter.fillPoints(rect(x, y, side, side), true);
  painter.lineStyle(1.2, ARCANE_PLUM, 0.9 * alpha);
  painter.strokePoints(rect(x, y, side, side), true);
  painter.lineStyle(0.6, ARCANE_VIOLET, 0.7 * alpha);
  painter.strokePoints(rect(x, y, side * 0.78, side * 0.78), true);
  painter.lineStyle(0.9, ARCANE_GLASS, 0.9 * alpha);
  painter.lineBetween(x - side * 0.275, y - side * 0.275 - 0.3, x, y - side * 0.275 - 0.3);
  painter.fillStyle(ARCANE_PLUM, 0.9 * alpha);
  painter.fillCircle(x, y, 1.05 * scale);
  painter.fillStyle(team, 0.95 * alpha);
  painter.fillCircle(x, y, 0.65 * scale);
}

/** The mark of `entry` at `x`, `y`: its shape, its snap, its ticks and gold, forming and clearing. */
function paintMark(
  painter: SignaturePainter,
  x: number,
  y: number,
  entry: LockEntry,
  beat: Beat,
  team: number,
): void {
  const { formed, life, alpha, gold } = beat;
  if (entry.shape === "banked") {
    // Holy, not glass: no flash, no glint, no snap, no gold; the rim says the time left.
    if (alpha > 0 && formed > 0) {
      BANKED_AT.x = x;
      BANKED_AT.y = y;
      bankedHand(painter, BANKED_AT, life);
    }
    return;
  }
  const scale = 0.3 + 0.7 * Math.min(formed, 1);
  const wide = entry.shape === "shutter" || entry.shape === "notched" ? SHUTTER_WIDE : LOCK;
  if (beat.flash > 0) {
    shatterFlash(painter, { x, y }, wide * 0.6, beat.flash * 0.55);
  }
  if (beat.glint > 0) {
    // The clearing: a glass glint widening and going.
    painter.lineStyle(0.8, ARCANE_GLASS, 0.85 * (1 - beat.glint));
    painter.strokeCircle(x, y, wide * 0.5 * (1 + beat.glint));
    sparkle(painter, { x, y }, 2 + 2 * beat.glint, 0.9 * (1 - beat.glint));
  }
  if (alpha <= 0) {
    return;
  }
  switch (entry.shape) {
    case "borrowed":
      clearPane(painter, x, y, scale, life, alpha, team);
      if (entry.stolen !== undefined) {
        // What the steal took: under the pane, where nothing else goes.
        const half = LOCK * scale * 0.5;
        painter.lineStyle(0.7, entry.stolen === "hex" ? ARCANE_VIOLET : RING_BRASS, 0.95 * alpha);
        painter.lineBetween(x - half, y + half + 1.1, x + half, y + half + 1.1);
      }
      break;
    case "shutter":
    case "notched":
      greyPane(painter, x, y, SHUTTER_WIDE, LOCK, scale, life, alpha);
      // Three slats: the bar's skills, all shut.
      painter.lineStyle(0.8, GREY_DEEP, 0.8 * alpha);
      for (const across of SLATS) {
        const slat = x + SHUTTER_WIDE * scale * across;
        painter.lineBetween(slat, y - LOCK * scale * 0.3, slat, y + LOCK * scale * 0.3);
      }
      if (entry.shape === "notched") {
        // The one skill it leaves free, clear and gold for as long as it lasts.
        const notch = x + SHUTTER_WIDE * scale * 0.36;
        painter.fillStyle(ARCANE_PANE, 0.75 * alpha);
        painter.fillPoints(rect(notch, y, 1.6 * scale, LOCK * scale * 0.8), true);
        painter.lineStyle(0.7, ELITE_GOLD, 0.9 * alpha);
        painter.strokePoints(rect(notch, y, 1.6 * scale, LOCK * scale * 0.8), true);
      }
      break;
    case "fan":
      for (let back = 2; back >= 1; back -= 1) {
        backPane(
          painter,
          x - FAN_LEFT * back,
          y - FAN_UP * back,
          scale,
          life,
          alpha * (0.9 - 0.15 * back),
        );
      }
      greyPane(painter, x, y, LOCK, LOCK, scale, life, alpha);
      break;
    case "lock":
      greyPane(painter, x, y, LOCK, LOCK, scale, life, alpha);
      break;
    case "sealed":
      // A signet's, not an interrupt's: the seal's diamond, thinning with the grey.
      greyPane(painter, x, y, LOCK, LOCK, scale, life, alpha);
      sealDiamond(painter, x, y, LOCK * scale * 0.26, alpha * (0.45 + 0.55 * life));
      break;
  }
  if (entry.snap && entry.shape !== "borrowed") {
    frozenSnap(painter, x, y, LOCK * scale * 0.3, alpha * (0.45 + 0.55 * life));
  }
  if (entry.ticks > 0) {
    ticksOn(painter, x, y, LOCK * scale, entry.ticks, alpha);
  }
  // A sealed lock's gold is its shape's, for its whole life (#5466).
  const edge = entry.shape === "sealed" ? 1 : gold;
  if (edge > 0) {
    goldEdge(painter, x, y, wide * scale, LOCK * scale, edge * alpha);
  }
}
const SLATS = [-0.25, 0, 0.25] as const;

/**
 * Every mark `body` wears at `clock` (the lock map's `worn`, oldest first):
 * the newest lock at the hand slot, each older one a step up and left
 * behind it, the borrowed pane behind them all. `teamOf` is a robbed foe's
 * colour, from the snapshot, and `againstOf` the colour of the team against
 * a body, a steal's dot (#5455). A steal's copy shows only once it has landed.
 */
export function paintLocks(
  painter: SignaturePainter,
  body: LockBody,
  entries: readonly LockEntry[],
  clock: number,
  reducedMotion: boolean,
  teamOf: (actorId: string) => number,
  againstOf: (actorId: string) => number,
): void {
  const x = slotX(body);
  const y = slotY(body);
  let locks = 0;
  for (const entry of entries) {
    if (entry.shape !== "borrowed") {
      locks += 1;
    }
  }
  // Back to front: the copy first, then the locks, oldest first.
  for (const entry of entries) {
    if (entry.shape === "borrowed" && entry.startedAt <= clock) {
      const team =
        entry.stolen === undefined ? teamOf(entry.borrowedFrom ?? "") : againstOf(entry.actorId);
      paintMark(
        painter,
        x - STACK_LEFT * locks,
        y - STACK_UP * locks,
        entry,
        beatOf(entry, clock, reducedMotion),
        team,
      );
    }
  }
  let behind = locks;
  for (const entry of entries) {
    if (entry.shape !== "borrowed") {
      behind -= 1;
      paintMark(
        painter,
        x - STACK_LEFT * behind,
        y - STACK_UP * behind,
        entry,
        beatOf(entry, clock, reducedMotion),
        0,
      );
    }
  }
}

/**
 * The copy on its way (#5373): the thread from the robbed foe's hand slot to
 * the caster's, the clear pane riding it, for `TRAVEL_SECONDS` from the
 * borrowed entry's start. Under reduced motion the pane stands halfway for
 * that beat. Drawn only when both bodies are on screen; nothing after it.
 */
export function paintCopyTravel(
  painter: SignaturePainter,
  foe: LockBody,
  caster: LockBody,
  entry: LockEntry,
  clock: number,
  reducedMotion: boolean,
  team: number,
): void {
  const age = clock - entry.startedAt;
  if (age < 0 || age >= TRAVEL_SECONDS) {
    return;
  }
  const from = handSlotOf(foe);
  const to = handSlotOf(caster);
  const k = reducedMotion ? 0.5 : easeOut(age / TRAVEL_SECONDS);
  const alpha = reducedMotion
    ? 1
    : 1 - clamp01((age - TRAVEL_SECONDS * 0.7) / (TRAVEL_SECONDS * 0.3));
  mindThread(painter, from, to, 1, 0.8 * alpha, 0.7);
  const lift = 6 * Math.sin(k * Math.PI);
  clearPane(
    painter,
    from.x + (to.x - from.x) * k,
    from.y + (to.y - from.y) * k - lift,
    0.8,
    1,
    alpha,
    team,
  );
}
