/**
 * Inspiration Magic, the energy drains (#5445, ADR-0070), Mesmer slice 5A
 * of #5273: Energy visibly moves from the foe to the Mesmer. The study is
 * #5438 (`docs/art/5273-arcane-drains-study.md`). Every drain is the
 * siphon: a thread from the Mesmer's hand to the source, motes riding it
 * back toward the hand, and the gain, the motes rising from the hand into
 * the Mesmer's head. What varies is the source, the count and the ending.
 *
 * The source is the first read. An `interrupted` hit is a hand drain: the
 * snap over the glow, three warm slivers torn off it, the motes starting
 * at the foe's hand. Any other source is a head drain: the motes rise off
 * the head in Energy Burn's column, stopping 14 u over it, and the siphon
 * carries them. Past the thread's midpoint Energy Tap's motes are two
 * sheets and Energy Drain's three: the ratio. Nothing else splits.
 *
 * Mote counts are the art's, never an amount: the client keeps how many
 * `energy-loss` events a hit took and whether the caster gained, not
 * their sums, so a count draws when `energyLost >= 1` or `energy` is set.
 * Nothing reaches r+8 over a body; the health bar, the cast bar and the
 * hex halo stay clear. Every look is pure, and under reduced motion each
 * holds one frame: the column at mid-height, the motes the length of the
 * thread, the streams half-way in.
 */

import { stroke } from "./arcane-illusion.js";
import { castOf } from "./arcane-interrupts.js";
import {
  arcanePane,
  bodyOf,
  dissolve,
  glyphPoint,
  headOf,
  seedOf,
  slotOf,
  statusBounds,
  topOf,
  wornLook,
  type Body,
  type GlyphInk,
  type Hex,
} from "./arcane-statuses.js";
import { handOf, liftedRing, snapOn } from "./arcane-strikes.js";
import {
  ARCANE_GLASS,
  ARCANE_MOTE,
  ARCANE_PLUM,
  along,
  glyphRing,
  mindThread,
  mote,
  paneShatter,
  seal,
  sparkle,
} from "./arcane-vocab.js";
import { ACTOR_RADIUS } from "./arena-snapshot.js";
import type { Box } from "./graphics-cull.js";
import { noise } from "./meteor-shower.js";
import {
  AIR_CAP,
  bodyBounds,
  capped,
  CASTER_HAND,
  clamp01,
  easeOut,
  holds,
  none,
} from "./signature-kit.js";
import type {
  ImpactArt,
  ImpactFrame,
  ImpactHit,
  OnBodyArt,
  Point,
  SignaturePainter,
  SignatureTable,
  SkillSignature,
} from "./skill-signatures.js";

/** How long a drain plays, s: the air cap. */
export const DRAIN_LIFE = AIR_CAP;
/** How long the thread takes to draw on, and when it starts to fade, s. */
const THREAD_DRAW = 0.08;
const THREAD_FADE_AT = 0.48;
/** How long the column takes to rise off the head, s. */
const RISE_SECONDS = 0.2;
/** How high the column stands over the head, px. */
const COLUMN = 14;
/** How far under the body's top r+8 stands, px. */
const BAR = 8;
/** Half a mote's square, px: what keeps its edge under the bar. */
const MOTE_HALF = 1.4;
/** When the first mote sets out along the siphon, how long each rides and how far the last lags, s. */
const RIDE_AT = 0.1;
const RIDE_SECONDS = 0.18;
const RIDE_SPREAD = 0.12;
/** When the first mote climbs from the hand into the head, how long it takes and how far the last lags, s. */
const GAIN_AT = 0.3;
const GAIN_SECONDS = 0.14;
const GAIN_SPREAD = 0.12;
/** How far the thread sags at mid-span, and the gain's arc lifts, px. */
const SAG = 3;
const LIFT = 4;
/** More motes than this come in as two streams. */
const FLOOD = 10;
/** How far apart the split's sheets, and the two streams, stand, px. */
const SPLIT_GAP = 2.6;
const STREAM_GAP = 3;
/** How long the slivers fly off the torn glow, s, and how far, px. */
const SLIVER_SECONDS = 0.25;
const SLIVER_REACH = 8;
/** The torn glow's warm glass. */
const SLIVER = 0xffc98a;
/** The still's grey, and how wide it is, px. */
const STILL_GREY = 0x9e98a8;
const STILL_RADIUS = 3.4;
/** The feast's green: the renderer's heal float. */
const FEAST = 0x7ee787;
/** A sword's steel: the swing Leech Signet cut. */
const STEEL = 0xe8eef2;
/** The glyph ring at a drained head, px. */
const GLYPH_RING = 10;
/** How far round the caster's hand a drain's `casterBounds` reaches, px: the siphon's end with the gain. */
const CASTER_REACH = 44;
/** Where Waste Not's motes form round the head, px. */
const FORM_RING = 8;

// --- The places -------------------------------------------------------------------

/** The caster's body, from its hand and feet: `undefined` once it has gone. */
export function casterOf(frame: ImpactFrame): Body | undefined {
  const { caster, casterFeet } = frame;
  if (caster === undefined || casterFeet === undefined) {
    return undefined;
  }
  return {
    at: casterFeet,
    tall: Math.max(1, (casterFeet.y - caster.y) / CASTER_HAND),
    radius: ACTOR_RADIUS,
  };
}

/** Where the column off `body`'s head stops: 14 u over it, its motes under r+8. */
function columnTop(body: Body): number {
  return Math.max(headOf(body).y - COLUMN, topOf(body) - BAR + MOTE_HALF + 0.2);
}

/** The `index`th of `count` motes in the column off `body`'s head, `k` up it. */
export function columnAt(body: Body, index: number, count: number, k: number, seed: number): Point {
  const head = headOf(body);
  const share = count > 1 ? index / (count - 1) : 1;
  const sway = (noise(seed, 900 + index) - 0.5) * 6;
  return { x: head.x + sway, y: head.y + (columnTop(body) - head.y) * k * (0.35 + 0.65 * share) };
}

/** A point `t` along the siphon from `from` to `to`, sagging at mid-span. */
export function sagged(from: Point, to: Point, t: number): Point {
  const at = along(from, to, t);
  return { x: at.x, y: at.y + SAG * 4 * t * (1 - t) };
}

/** A unit vector across the line from `from` to `to`. */
function across(from: Point, to: Point): Point {
  const length = Math.max(1e-6, Math.hypot(to.x - from.x, to.y - from.y));
  return { x: -(to.y - from.y) / length, y: (to.x - from.x) / length };
}

// --- The beats --------------------------------------------------------------------

/** The thread's reach from the hand and its fade: whole under reduced motion. */
export function threadOf(frame: ImpactFrame): { reach: number; alpha: number } {
  if (frame.reducedMotion) {
    return { reach: 1, alpha: 1 };
  }
  return {
    reach: clamp01(frame.age / THREAD_DRAW),
    alpha: 1 - clamp01((frame.age - THREAD_FADE_AT) / (DRAIN_LIFE - THREAD_FADE_AT)),
  };
}

/** How far up its column a head drain's motes have risen: mid-height under reduced motion. */
export function riseOf(frame: ImpactFrame): number {
  return frame.reducedMotion ? 0.5 : easeOut(clamp01(frame.age / RISE_SECONDS));
}

/** How far along the siphon the `index`th of `count` motes is: spread its length when still. */
export function rideOf(frame: ImpactFrame, index: number, count: number): number {
  if (frame.reducedMotion) {
    return (index + 0.5) / count;
  }
  return clamp01((frame.age - RIDE_AT - (index / count) * RIDE_SPREAD) / RIDE_SECONDS);
}

/** How far from the hand into the head the `index`th of `count` motes is: half-way when still. */
export function gainOf(frame: ImpactFrame, index: number, count: number): number {
  if (frame.reducedMotion) {
    return 0.25 + (0.5 * (index + 0.5)) / count;
  }
  return clamp01((frame.age - GAIN_AT - (index / count) * GAIN_SPREAD) / GAIN_SECONDS);
}

/** The ending's fade over the strike's last beat. */
export function fadeOf(frame: ImpactFrame): number {
  return frame.reducedMotion ? 1 : 1 - clamp01((frame.age - 0.45) / (DRAIN_LIFE - 0.45));
}

// --- The shapes -------------------------------------------------------------------

/**
 * The siphon's thread from the caster's `hand` to `source`, `reach` of
 * the way: a double hairline of glass over plum, straight but for the
 * three units it sags at mid-span under the motes.
 */
export function siphonThread(
  painter: SignaturePainter,
  hand: Point,
  source: Point,
  reach: number,
  alpha: number,
): void {
  if (reach <= 0 || alpha <= 0) {
    return;
  }
  const steps = 8;
  const path = Array.from({ length: steps + 1 }, (_, step) =>
    sagged(hand, source, (step / steps) * reach),
  );
  const side = across(hand, source);
  painter.lineStyle(1.6, ARCANE_PLUM, 0.75 * alpha);
  painter.strokePoints(path, false);
  for (const sign of [1, -1]) {
    painter.lineStyle(0.45, ARCANE_GLASS, 0.95 * alpha);
    painter.strokePoints(
      path.map((point) => ({ x: point.x + side.x * 0.5 * sign, y: point.y + side.y * 0.5 * sign })),
      false,
    );
  }
}

/**
 * The motes riding the siphon from where each set out, `starts`, to the
 * hand: one sheet each, `split` side by side past the midpoint. A mote
 * not yet out stays where it set out when `waiting`; one home is gone.
 */
export function ride(
  painter: SignaturePainter,
  frame: ImpactFrame,
  starts: readonly Point[],
  split: number,
  alpha: number,
  waiting: boolean,
): void {
  const hand = frame.caster;
  if (hand === undefined || alpha <= 0) {
    return;
  }
  starts.forEach((start, index) => {
    const t = rideOf(frame, index, starts.length);
    if (t >= 1 || (t <= 0 && !waiting)) {
      return;
    }
    const at = sagged(start, hand, t);
    if (t <= 0.5 || split <= 1) {
      mote(painter, at, alpha);
      return;
    }
    const side = across(start, hand);
    for (let sheet = 0; sheet < split; sheet += 1) {
      const out = (sheet - (split - 1) / 2) * SPLIT_GAP;
      mote(painter, { x: at.x + side.x * out, y: at.y + side.y * out }, alpha);
    }
  });
}

/**
 * The gain: `count` motes climbing from the caster's hand into its head
 * on a short arc, lifted 4 u, as two streams past ten; each one gone in
 * lights a soft lilac glow at the head.
 */
export function gain(painter: SignaturePainter, frame: ImpactFrame, count: number): void {
  const hand = frame.caster;
  const body = casterOf(frame);
  if (!frame.energy || hand === undefined || body === undefined || count <= 0) {
    return;
  }
  const head = headOf(body);
  const streams = count > FLOOD ? 2 : 1;
  const fade = fadeOf(frame);
  let home = 0;
  for (let index = 0; index < count; index += 1) {
    const q = gainOf(frame, index, count);
    if (q >= 1) {
      home += 1;
      continue;
    }
    if (q <= 0) {
      continue;
    }
    const out = ((index % streams) - (streams - 1) / 2) * STREAM_GAP;
    const from = { x: hand.x + out, y: hand.y };
    const to = { x: head.x + out * 0.6, y: head.y };
    const lift = { x: (from.x + to.x) / 2, y: Math.min(from.y, to.y) - LIFT };
    const a = along(from, lift, q);
    const b = along(lift, to, q);
    mote(painter, along(a, b, q), fade);
  }
  if (home > 0) {
    painter.fillStyle(ARCANE_MOTE, 0.45 * fade * Math.min(1, home / Math.min(count, 6)));
    painter.fillCircle(head.x, head.y, 3);
  }
}

/**
 * The feast: `count` motes from the caster's hand out round its side and
 * in to `fed`'s chest, turning green past half-way, landing in a soft
 * green flash: Energy become Health (Ether Feast, Drain Enchantment).
 */
export function feast(
  painter: SignaturePainter,
  frame: ImpactFrame,
  fed: ImpactHit,
  count: number,
): void {
  const hand = frame.caster;
  if (hand === undefined) {
    return;
  }
  const chest = { x: fed.at.x, y: fed.at.y - fed.tall * 0.5 };
  const fade = fadeOf(frame);
  let home = 0;
  for (let index = 0; index < count; index += 1) {
    const q = gainOf(frame, index, count);
    if (q >= 1) {
      home += 1;
      continue;
    }
    if (q <= 0) {
      continue;
    }
    // Out round the body's side under its rim, and in to the chest.
    const out = { x: chest.x + (index - 1) * 5 + 8, y: (hand.y + chest.y) / 2 + 2 };
    const at = along(along(hand, out, q), along(out, chest, q), q);
    if (q <= 0.5) {
      mote(painter, at, fade);
    } else {
      painter.fillStyle(ARCANE_PLUM, 0.6 * fade);
      painter.fillCircle(at.x, at.y, MOTE_HALF);
      painter.fillStyle(FEAST, 0.95 * fade);
      painter.fillCircle(at.x, at.y, 1);
    }
  }
  if (home > 0 || frame.reducedMotion) {
    painter.fillStyle(FEAST, 0.4 * fade);
    painter.fillCircle(chest.x, chest.y, 4);
    painter.fillStyle(FEAST, 0.8 * fade);
    painter.fillCircle(chest.x, chest.y, 1.8);
  }
}

/** What a drain may paint round the caster's hand: the siphon's last span, the gain to its head, the seal, the feast. */
export function drainBounds(hand: Point): Box {
  return {
    left: hand.x - CASTER_REACH,
    top: hand.y - CASTER_REACH,
    right: hand.x + CASTER_REACH,
    bottom: hand.y + CASTER_REACH,
  };
}

/** The torn glow: three warm slivers flying off a foe's `hand`, away from the caster, `k` 0..1. */
function slivers(
  painter: SignaturePainter,
  hand: Point,
  away: Point,
  k: number,
  alpha: number,
): void {
  if (alpha <= 0) {
    return;
  }
  const base = Math.atan2(away.y, away.x);
  for (let index = 0; index < 3; index += 1) {
    const angle = base + (index - 1) * 0.8;
    const out = 3 + SLIVER_REACH * k;
    const at = { x: hand.x + Math.cos(angle) * out, y: hand.y + Math.sin(angle) * out };
    const tip = { x: at.x + Math.cos(angle) * 2.6, y: at.y + Math.sin(angle) * 2.6 };
    const side = { x: -Math.sin(angle) * 0.9, y: Math.cos(angle) * 0.9 };
    painter.fillStyle(ARCANE_PLUM, 0.6 * alpha);
    painter.fillTriangle(
      at.x + side.x * 1.4,
      at.y + side.y * 1.4,
      at.x - side.x * 1.4,
      at.y - side.y * 1.4,
      tip.x,
      tip.y,
    );
    painter.fillStyle(SLIVER, 0.95 * alpha);
    painter.fillTriangle(at.x + side.x, at.y + side.y, at.x - side.x, at.y - side.y, tip.x, tip.y);
  }
}

/** The hand drain's source on `hit`: the snap over the glow and the slivers torn off it. */
function torn(painter: SignaturePainter, frame: ImpactFrame, hit: ImpactHit): Point {
  const hand = handOf(frame, hit);
  snapOn(painter, frame, hit);
  const k = frame.reducedMotion ? 0.5 : clamp01(frame.age / SLIVER_SECONDS);
  const alpha = frame.reducedMotion ? 1 : 1 - k;
  const caster = frame.casterFeet ?? { x: hit.at.x - 1, y: hit.at.y };
  slivers(painter, hand, { x: hand.x - caster.x, y: hand.y - caster.y - 4 }, k, alpha);
  return hand;
}

/** The still: a foe doing nothing, an empty grey ring at its hand on a plum ring. */
function still(painter: SignaturePainter, hand: Point, alpha: number): void {
  if (alpha <= 0) {
    return;
  }
  painter.lineStyle(2, ARCANE_PLUM, 0.7 * alpha);
  painter.strokeCircle(hand.x, hand.y, STILL_RADIUS);
  painter.lineStyle(1, STILL_GREY, 0.95 * alpha);
  painter.strokeCircle(hand.x, hand.y, STILL_RADIUS);
}

/** The swing Leech Signet cut short: a steel arc beside the foe's hand. */
function steelArc(painter: SignaturePainter, hand: Point, alpha: number): void {
  const path = Array.from({ length: 7 }, (_, step) => {
    const angle = -Math.PI * 0.85 + (step / 6) * Math.PI * 0.7;
    return { x: hand.x + Math.cos(angle) * 6, y: hand.y + 2 + Math.sin(angle) * 6 };
  });
  painter.lineStyle(2, ARCANE_PLUM, 0.6 * alpha);
  painter.strokePoints(path, false);
  painter.lineStyle(1, STEEL, 0.95 * alpha);
  painter.strokePoints(path, false);
}

/**
 * The head drain's source on `body`: `count` motes risen off the head,
 * `k` up the column: where each sets out along the siphon.
 */
function column(frame: ImpactFrame, body: Body, count: number, seed: number): Point[] {
  const k = riseOf(frame);
  return Array.from({ length: count }, (_, index) => columnAt(body, index, count, k, seed));
}

/** The motes in the column that have not set out along the siphon yet, or all of them with no caster. */
function waitingInColumn(
  painter: SignaturePainter,
  frame: ImpactFrame,
  starts: readonly Point[],
  alpha: number,
): void {
  starts.forEach((start, index) => {
    if (frame.caster === undefined || rideOf(frame, index, starts.length) <= 0) {
      mote(painter, start, alpha);
    }
  });
}

/**
 * A head drain on `hit`: the column off its head, the thread to its top,
 * `ridden` motes on the siphon (the column's, cycled), `split` past the
 * midpoint. With no caster the column alone.
 */
export function headDrain(
  painter: SignaturePainter,
  frame: ImpactFrame,
  hit: ImpactHit,
  rising: number,
  ridden: number,
  split: number,
): void {
  const body = bodyOf(frame, hit);
  const fade = fadeOf(frame);
  const seed = seedOf(frame, hit);
  const starts = column(frame, body, rising, seed);
  const hand = frame.caster;
  if (hand !== undefined) {
    const { reach, alpha } = threadOf(frame);
    siphonThread(painter, hand, { x: headOf(body).x, y: columnTop(body) }, reach, alpha);
  }
  waitingInColumn(painter, frame, starts, fade);
  const riding = Array.from(
    { length: ridden },
    (_, index) => starts[index % rising] ?? headOf(body),
  );
  ride(painter, frame, riding, split, fade, false);
}

/** A hand drain on `hit`: the thread to its hand, the snap and slivers, `count` motes leaving the hand. */
function handDrain(
  painter: SignaturePainter,
  frame: ImpactFrame,
  hit: ImpactHit,
  count: number,
  from: Point | undefined = frame.caster,
): void {
  const hand = handOf(frame, hit);
  if (from !== undefined) {
    const { reach, alpha } = threadOf(frame);
    siphonThread(painter, from, hand, reach, alpha);
  }
  torn(painter, frame, hit);
  ride(
    painter,
    frame,
    Array.from({ length: count }, () => hand),
    1,
    fadeOf(frame),
    false,
  );
}

// --- The leech --------------------------------------------------------------------

/** Power Leech's glyph: a cup with two motes rising out of it, the only glyph that pours upward. */
const CUP: GlyphInk = (painter, at, scale, alpha) => {
  stroke(
    painter,
    at,
    scale,
    [
      [-1.5, -0.2],
      [-1, 1.7],
      [1, 1.7],
      [1.5, -0.2],
    ],
    alpha,
  );
  for (const [x, y, size] of [
    [-0.5, -1.2, 0.9],
    [0.6, -2.3, 0.7],
  ] as const) {
    const point = glyphPoint(at, scale, x, y);
    painter.fillStyle(ARCANE_PLUM, 0.9 * alpha);
    painter.fillCircle(point.x, point.y, size * scale);
    painter.fillStyle(ARCANE_GLASS, 0.95 * alpha);
    painter.fillCircle(point.x, point.y, size * scale * 0.55);
  }
};

/** The leech's pane: whole, the cup, the elite's gold edge the length of its life. */
const LEECH: Hex = { kind: "whole", glyph: CUP, gold: "always" };

/** Power Leech worn: the pane at the slot, and the hex board's dissolve as it ends. */
const LEECH_WORN: OnBodyArt = {
  paintUnder: none,
  paintOver(painter, frame) {
    if (!holds(frame)) {
      return;
    }
    arcanePane(painter, slotOf(frame, LEECH.kind), LEECH.kind, LEECH.glyph, wornLook(LEECH, frame));
  },
  bounds: bodyBounds(1.4, 8),
  end: {
    seconds: 0.5,
    paint(painter, frame, t) {
      dissolve(painter, LEECH, frame, t);
    },
  },
};

// --- The nine ---------------------------------------------------------------------

/** One drain's strike: what it paints over the bodies, and the hooks it asks for. */
export function drain(
  paint: (painter: SignaturePainter, frame: ImpactFrame) => void,
  hooks: Partial<Pick<ImpactArt, "emptyTarget" | "energyLossHits" | "removalHits">> = {},
  atCaster = true,
): ImpactArt {
  return {
    life: () => DRAIN_LIFE,
    paintGround: none,
    paintAir(painter, frame) {
      if (frame.age < DRAIN_LIFE) {
        paint(painter, frame);
      }
    },
    bounds: statusBounds,
    ...(atCaster ? { casterBounds: drainBounds } : {}),
    ...hooks,
  };
}

/** The hand ring every Inspiration cast opens with. */
export const HAND_CAST = castOf("hand");

/** Power Drain: the snap, the slivers and, with Energy, 25 motes off the hand and the flood in. */
const POWER_DRAIN_HIT = drain((painter, frame) => {
  const hit = frame.hits.find((each) => each.interrupted);
  if (hit === undefined) {
    return;
  }
  handDrain(painter, frame, hit, frame.energy ? 25 : 0);
  gain(painter, frame, 25);
});

/**
 * Power Leech: the `marked` hit is the cast, the pane forming at the slot
 * and the snap when it cut the cast short. An unmarked hit that lost
 * Energy is the trigger: the pane lit, ten motes off the head, 13 on the
 * thread to the Mesmer, the flood in.
 */
const POWER_LEECH_HIT = drain(
  (painter, frame) => {
    const fade = fadeOf(frame);
    for (const hit of frame.hits) {
      const body = bodyOf(frame, hit);
      const slot = slotOf(body, LEECH.kind);
      if (hit.marked) {
        const { reach, alpha } = threadOf(frame);
        if (frame.caster !== undefined) {
          mindThread(painter, frame.caster, slot, reach, alpha, 0.7);
        }
        sparkle(painter, slot, 2.6, fade);
        if (hit.interrupted) {
          torn(painter, frame, hit);
        }
      } else if (hit.energyLost >= 1) {
        sparkle(painter, slot, 3.4, fade);
        headDrain(painter, frame, hit, 10, 13, 1);
      }
    }
    if (frame.hits.some((hit) => !hit.marked && hit.energyLost >= 1)) {
      gain(painter, frame, 13);
    }
  },
  { energyLossHits: true },
);

/** Energy Tap and Energy Drain: the glyph ring at the head, the column, the split, the gain. */
function tap(rising: number, split: number, formed: number): ImpactArt {
  return drain(
    (painter, frame) => {
      const hit = frame.hits.find((each) => each.energyLost >= 1);
      if (hit === undefined) {
        return;
      }
      const head = headOf(bodyOf(frame, hit));
      const k = frame.reducedMotion ? formed : formed * easeOut(clamp01(frame.age / 0.1));
      glyphRing(
        painter,
        head,
        GLYPH_RING,
        k,
        fadeOf(frame),
        frame.reducedMotion ? 0 : frame.age * 4,
      );
      headDrain(painter, frame, hit, rising, rising, split);
      gain(painter, frame, rising * split);
    },
    { energyLossHits: true },
  );
}

/**
 * Ether Feast: the foe is the hit that lost Energy, three motes off its
 * head, single; the caster is the hit that was healed, the feast at its
 * chest: three motes turning green past half-way, landing in a soft
 * green flash. No gain streams.
 */
const ETHER_FEAST_HIT = drain(
  (painter, frame) => {
    const foe = frame.hits.find((hit) => hit.energyLost >= 1);
    if (foe !== undefined) {
      headDrain(painter, frame, foe, 3, 3, 1);
    }
    const fed = frame.hits.find((hit) => hit.healed >= 1);
    if (fed !== undefined) {
      feast(painter, frame, fed, 3);
    }
  },
  { energyLossHits: true },
);

/**
 * Leech Signet: the seal at the hand, the thread from it to the foe's
 * hand, the snap. With Energy (it was a spell), 13 motes off the hand and
 * two streams in; without (a swing), the snap over the steel arc.
 */
const LEECH_SIGNET_HIT = drain((painter, frame) => {
  const hit = frame.hits.find((each) => each.interrupted);
  if (hit === undefined) {
    return;
  }
  if (frame.caster !== undefined) {
    seal(painter, frame.caster, 9, fadeOf(frame));
  }
  if (!frame.energy) {
    steelArc(painter, handOf(frame, hit), fadeOf(frame));
  }
  handDrain(painter, frame, hit, frame.energy ? 13 : 0);
  gain(painter, frame, 13);
});

/**
 * Waste Not, Want Not (`emptyTarget`): with Energy, the still at the idle
 * foe's hand, the thread, twelve motes forming round its head (none off
 * it: it lost nothing) and gathering onto the thread, two streams in.
 * Without, the test failed: nothing.
 */
const WASTE_NOT_HIT = drain(
  (painter, frame) => {
    const hit = frame.hits[0];
    const hand = frame.caster;
    if (hit === undefined || !frame.energy) {
      return;
    }
    const body = bodyOf(frame, hit);
    const head = headOf(body);
    const fade = fadeOf(frame);
    still(painter, handOf(frame, hit), fade);
    const formed = frame.reducedMotion ? 1 : clamp01(frame.age / RIDE_AT);
    const seed = seedOf(frame, hit);
    const starts = Array.from({ length: 12 }, (_, index) => {
      const angle = (index / 12) * Math.PI * 2 + noise(seed, 940 + index) * 0.4;
      return {
        x: head.x + Math.cos(angle) * FORM_RING,
        y: Math.max(
          head.y + Math.sin(angle) * FORM_RING * 0.6,
          topOf(body) - BAR + MOTE_HALF + 0.2,
        ),
      };
    });
    if (hand !== undefined) {
      const { reach, alpha } = threadOf(frame);
      siphonThread(painter, hand, head, reach, alpha);
    }
    waitingInColumn(painter, frame, starts, formed * fade);
    ride(painter, frame, starts, 1, fade, false);
    gain(painter, frame, 12);
  },
  { emptyTarget: true },
);

/**
 * Tease: every hit its own thread to the caster. One cut short snaps and
 * its four motes leave the hand; an idle one sheds four off the head.
 * With Energy, four per drained foe go in, two streams past ten.
 */
const TEASE_HIT = drain(
  (painter, frame) => {
    let drained = 0;
    for (const hit of frame.hits) {
      const lost = hit.energyLost >= 1;
      drained += lost ? 1 : 0;
      if (hit.interrupted) {
        handDrain(painter, frame, hit, lost ? 4 : 0);
      } else if (lost) {
        headDrain(painter, frame, hit, 4, 4, 1);
      }
    }
    gain(painter, frame, 4 * drained);
  },
  { energyLossHits: true },
);

/**
 * Feedback: on the hit it stripped, the brass ring lifts, cracks and
 * flies; with Energy lost, nine motes rise off the head and go nowhere.
 * No thread, nothing at the caster.
 */
const FEEDBACK_HIT = drain(
  (painter, frame) => {
    const fade = fadeOf(frame);
    for (const hit of frame.hits) {
      const body = bodyOf(frame, hit);
      if (hit.removed >= 1) {
        const k = frame.reducedMotion ? 1.2 : 0.1 + 1.5 * easeOut(clamp01(frame.age / 0.3));
        liftedRing(painter, frame, hit, Math.min(k, 1));
        if (k > 1) {
          const chest = { x: hit.at.x, y: hit.at.y - hit.tall * 0.55 };
          // On a short body the shards fly no higher than the bar.
          const reach = Math.min(16, chest.y - (topOf(body) - BAR) - 4);
          paneShatter(painter, chest, reach, 10, k - 1, fade, seedOf(frame, hit));
        }
      }
      if (hit.energyLost >= 1) {
        const k = riseOf(frame);
        for (let index = 0; index < 9; index += 1) {
          mote(painter, columnAt(body, index, 9, k, seedOf(frame, hit)), fade);
        }
      }
    }
  },
  { energyLossHits: true, removalHits: true },
  false,
);

/** Power Drain (#5445): the hand ring; the snap and, with Energy, 25 off the hand and the flood. */
export const POWER_DRAIN: SkillSignature = capped({ cast: HAND_CAST, impact: POWER_DRAIN_HIT });
/** Power Leech (#5445, elite): the pane forming with the snap; worn, the cup; each spell, 13 stolen. */
export const POWER_LEECH: SkillSignature = capped({
  cast: HAND_CAST,
  impact: POWER_LEECH_HIT,
  onBody: LEECH_WORN,
});
/** Energy Tap (#5445): the glyph ring whole, six off the head, pairs past the midpoint, 12 in. */
export const ENERGY_TAP: SkillSignature = capped({ cast: HAND_CAST, impact: tap(6, 2, 1) });
/** Energy Drain (#5445, elite): the glyph ring two-thirds formed, eight off the head, triples, 24 in. */
export const ENERGY_DRAIN: SkillSignature = capped({ cast: HAND_CAST, impact: tap(8, 3, 2 / 3) });
/** Ether Feast (#5445): three off the head on the thread, the feast green at the caster's chest. */
export const ETHER_FEAST: SkillSignature = capped({ cast: HAND_CAST, impact: ETHER_FEAST_HIT });
/** Leech Signet (#5445): the seal, the snap; a spell gives 13 in, a swing the steel arc and none. */
export const LEECH_SIGNET: SkillSignature = capped({
  cast: castOf("seal"),
  impact: LEECH_SIGNET_HIT,
});
/** Waste Not, Want Not (#5445): the still, twelve formed round the head and onto the thread, 12 in. */
export const WASTE_NOT_WANT_NOT: SkillSignature = capped({
  cast: HAND_CAST,
  impact: WASTE_NOT_HIT,
});
/** Tease (#5445, elite): a thread from every foe it cut or drained, four each, all in as one gain. */
export const TEASE: SkillSignature = capped({ cast: HAND_CAST, impact: TEASE_HIT });
/** Feedback (#5445): the strip, nine motes off the head going nowhere, nothing at the caster. */
export const FEEDBACK: SkillSignature = capped({ cast: HAND_CAST, impact: FEEDBACK_HIT });

export const ARCANE_DRAINS_SIGNATURES: SignatureTable = {
  // Inspiration Magic: the energy drains (#5445).
  "mesmer.power-drain": POWER_DRAIN,
  "mesmer.power-leech": POWER_LEECH,
  "mesmer.energy-tap": ENERGY_TAP,
  "mesmer.energy-drain": ENERGY_DRAIN,
  "mesmer.ether-feast": ETHER_FEAST,
  "mesmer.leech-signet": LEECH_SIGNET,
  "mesmer.waste-not-want-not": WASTE_NOT_WANT_NOT,
  "mesmer.tease": TEASE,
  "mesmer.feedback": FEEDBACK,
};
