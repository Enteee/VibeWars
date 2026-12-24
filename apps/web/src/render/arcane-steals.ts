/**
 * Inspiration Magic, the steals (#5455, ADR-0070), Mesmer slice 5B of
 * #5273: the status itself is the source. The study is #5443
 * (`docs/art/5273-arcane-steals-study.md`). Board A's siphon carries
 * everything, and what is new is where it ends: on the status, never on
 * the head. An enchantment is the brass ring lifting off the feet and
 * cracking, the thread ending at its point nearest the Mesmer, which
 * lights; a hex is the hex board's pane leaving the slot and breaking.
 * Ring or pane is the first read: the lift is the removal.
 *
 * The pay is motes formed in the crack, riding the thread to the hand and
 * board A's gain into the head, only with the frame's `energy`. Nothing
 * rises off the foe's head but Drain Delusions' take. Inspired and
 * Revealed send the copy behind the motes, a small clear pane riding to
 * the hand slot, where the lock layer holds it (`skill-locks.ts`). The
 * riding pane's dot is neutral glass: a frame has no team, and the held
 * one takes the team against its wearer. Discharge pays nothing: its ring
 * cracks and the shards drop to dust at the feet. Extend Conditions is
 * the stretch, threads head to head from its target, the Mesmer at
 * neither end.
 *
 * Mote counts are the art's, never an amount: the catalog's rank-12
 * figures, drawn when `energy` or `energyLost >= 1` is set. Nothing
 * reaches r+8 over a body. Every look is pure, and under reduced motion
 * each holds one frame: the lift at the crack with the motes and the copy
 * standing on the thread, the shards at the feet, the sheets standing on
 * the threads.
 */

import { AREA_NEARBY } from "@vibewars/game-core";
import {
  DRAIN_LIFE,
  HAND_CAST,
  casterOf,
  drain,
  drainBounds,
  fadeOf,
  feast,
  gain,
  headDrain,
  ride,
  rideOf,
  sagged,
  siphonThread,
  threadOf,
} from "./arcane-drains.js";
import { clearPane, handSlotOf } from "./arcane-locks.js";
import {
  RING_BRASS,
  arcanePane,
  bodyOf,
  headOf,
  seedOf,
  slotOf,
  topOf,
  type GlyphInk,
} from "./arcane-statuses.js";
import { liftedRing, ringPointOf } from "./arcane-strikes.js";
import {
  ARCANE_DUST,
  ARCANE_GLASS,
  ARCANE_PLUM,
  ARCANE_VIOLET,
  along,
  glyphRing,
  paneShatter,
  shardDust,
} from "./arcane-vocab.js";
import type { Box } from "./graphics-cull.js";
import { capped, clamp01, easeOut } from "./signature-kit.js";
import type {
  ImpactArt,
  ImpactFrame,
  ImpactHit,
  Point,
  SignaturePainter,
  SignatureTable,
  SkillSignature,
} from "./skill-signatures.js";
import { ellipse } from "./water-strikes.js";

/** The health bar's lift over a body: nothing of a lift reaches past it. */
const BAR = 8;
/** The riding copy's size, a share of the held pane's: small while it travels. */
const RIDING = 0.6;
/** How far the pane slides out of its slot as it breaks, px. */
const SLIDE = 2.5;
/** Discharge's falling shards. */
const DROPS = 6;
/** Drain Enchantment's glyph ring at the foe's head. */
const GLYPH_RING = 10;
/** A stretched sheet's length, px: the shortest thread's and the longest's. */
const SHEET_SHORT = 5;
const SHEET_LONG = 14;
/** A stretched sheet's thickness, px. */
const SHEET_THICK = 1.6;
/** The flat ring under Extend's target: the area it reached. */
const GROUND_DEEP = 0.4;
/** Where the ring stops and the shards start: past whole. */
const CRACKED = 1;

/** A pane with no glyph: the family's pane, never the specific hex's. */
const BARE: GlyphInk = () => undefined;

// --- The beats --------------------------------------------------------------------

/**
 * How far the lift has come: the ring rising whole at 1, cracking past
 * it, as Feedback's; held at the crack under reduced motion.
 */
function liftOf(frame: ImpactFrame): number {
  return frame.reducedMotion ? 1.2 : 0.1 + 1.5 * easeOut(clamp01(frame.age / 0.3));
}

// --- The lifts --------------------------------------------------------------------

/**
 * The ring lift on `hit`: the brass ring rising off the feet and
 * cracking, its shards flying no higher than the bar. Where the thread
 * ends: the ring's point nearest `toward`, lit.
 */
function ringLift(
  painter: SignaturePainter,
  frame: ImpactFrame,
  hit: ImpactHit,
  toward: Point | undefined,
): Point {
  const k = liftOf(frame);
  const fade = fadeOf(frame);
  liftedRing(painter, frame, hit, Math.min(k, CRACKED));
  const lit = ringPointOf(hit, k, toward ?? { x: hit.at.x, y: hit.at.y + 1 });
  if (k > CRACKED) {
    const body = bodyOf(frame, hit);
    const chest = { x: hit.at.x, y: hit.at.y - hit.tall * 0.55 };
    const reach = Math.min(12, chest.y - (topOf(body) - BAR) - 4);
    paneShatter(painter, chest, reach, 8, k - CRACKED, fade, seedOf(frame, hit));
  }
  if (toward !== undefined) {
    painter.fillStyle(RING_BRASS, 0.5 * fade);
    painter.fillCircle(lit.x, lit.y, 2.6);
    painter.fillStyle(ARCANE_GLASS, 0.95 * fade);
    painter.fillCircle(lit.x, lit.y, 1.1);
  }
  return lit;
}

/**
 * The pane lift on `hit`: the hex board's pane sliding out of the slot,
 * cracking and going, three shards falling to its dust at the feet. No
 * pink spark: nothing is hurt. `panes` past one fan behind it, the next
 * slot back, as worn panes stack (#5486). Where the thread ends: the slot.
 */
export function paneLift(
  painter: SignaturePainter,
  frame: ImpactFrame,
  hit: ImpactHit,
  panes: number,
): Point {
  const body = bodyOf(frame, hit);
  const slot = slotOf(body, "whole");
  const feet = { x: hit.at.x, y: hit.at.y + 0.3 * body.radius };
  const seed = seedOf(frame, hit);
  const fade = fadeOf(frame);
  // The back pane first, so the front one lies over it.
  const slots = [slotOf(body, "cocked"), slot].slice(2 - Math.min(2, Math.max(1, panes)));
  if (frame.reducedMotion) {
    // One frame: the panes cracked in their slots, their dust already at the feet.
    for (const at of slots) {
      arcanePane(painter, at, "whole", BARE, {
        formed: 1,
        alpha: 0.6,
        cracked: 4,
        sand: 0,
        gold: 0,
        seed,
      });
    }
    shardDust(painter, feet, 0.6 * body.radius, 0.8, seed);
    return slot;
  }
  const t = clamp01(frame.age / DRAIN_LIFE);
  for (const at of slots) {
    const out = { x: at.x + SLIDE * easeOut(clamp01(t * 3)), y: at.y };
    arcanePane(painter, out, "whole", BARE, {
      formed: 1,
      alpha: 1 - clamp01((t - 0.25) * 4),
      cracked: Math.min(4, Math.floor(t * 12)),
      sand: 0,
      gold: 0,
      seed,
    });
    painter.fillStyle(ARCANE_DUST, 0.9 * fade);
    for (let index = 0; index < 3; index += 1) {
      const fall = clamp01((t - 0.25) * 2 - index * 0.15) ** 2;
      if (fall <= 0) {
        continue;
      }
      const from = { x: out.x + (index - 1) * 1.6, y: out.y + 2 };
      const to = along(from, { x: feet.x + (index - 1) * 3, y: feet.y }, fall);
      painter.fillCircle(to.x, to.y, 0.9);
    }
  }
  shardDust(painter, feet, 0.6 * body.radius, fade * Math.sin(Math.PI * clamp01(t)), seed);
  return slot;
}

// --- The pay ----------------------------------------------------------------------

/**
 * The pay from `crack`: `count` motes born there riding the thread to the
 * hand, and behind them, with `copy`, the clear pane riding to the
 * caster's hand slot, small, its dot neutral glass.
 */
function pay(
  painter: SignaturePainter,
  frame: ImpactFrame,
  crack: Point,
  count: number,
  copy: boolean,
): void {
  const hand = frame.caster;
  if (hand === undefined) {
    return;
  }
  const fade = fadeOf(frame);
  const { reach, alpha } = threadOf(frame);
  siphonThread(painter, hand, crack, reach, alpha);
  const motes = frame.energy ? count : 0;
  ride(
    painter,
    frame,
    Array.from({ length: motes }, () => crack),
    1,
    fade,
    false,
  );
  const body = casterOf(frame);
  if (!copy || body === undefined) {
    return;
  }
  const t = rideOf(frame, motes, motes + 1);
  if (t <= 0 || t >= 1) {
    return;
  }
  const at = sagged(crack, handSlotOf(body), t);
  clearPane(painter, at.x, at.y, RIDING, 1, fade, ARCANE_GLASS);
}

// --- The eight --------------------------------------------------------------------

/**
 * Inspired and Revealed Enchantment: on the hit with an enchantment
 * removed, the thread to the ring's lit point, the lift, ten motes born
 * in the crack and the copy behind them; with Energy, 13 in.
 */
const ENCHANTMENT_STEAL = drain(
  (painter, frame) => {
    const hit = frame.hits.find((each) => each.removedEnchantments >= 1);
    if (hit === undefined) {
      return;
    }
    pay(painter, frame, ringLift(painter, frame, hit, frame.caster), 10, true);
    gain(painter, frame, 13);
  },
  { removalHits: true },
);

/**
 * Inspired and Revealed Hex: on the hit with a hex removed, ally or the
 * caster itself, the thread to the slot, the pane lift, nine motes born
 * at the slot and the copy behind them; with Energy, nine in.
 */
const HEX_STEAL = drain(
  (painter, frame) => {
    const hit = frame.hits.find((each) => each.removedHexes >= 1);
    if (hit === undefined) {
      return;
    }
    pay(painter, frame, paneLift(painter, frame, hit, 1), 9, true);
    gain(painter, frame, 9);
  },
  { removalHits: true },
);

/**
 * Drain Enchantment: the foe is the hit with an enchantment removed, the
 * glyph ring at its head, the lift, ten motes born in the crack and no
 * copy; the caster is the hit it healed, four motes into the chest. With
 * Energy, 15 in. Each part on its own count, never by index.
 */
const DRAIN_ENCHANTMENT_HIT = drain(
  (painter, frame) => {
    const foe = frame.hits.find((hit) => hit.removedEnchantments >= 1);
    if (foe !== undefined) {
      const k = frame.reducedMotion ? 1 : easeOut(clamp01(frame.age / 0.1));
      const phase = frame.reducedMotion ? 0 : frame.age * 4;
      glyphRing(painter, headOf(bodyOf(frame, foe)), GLYPH_RING, k, fadeOf(frame), phase);
      pay(painter, frame, ringLift(painter, frame, foe, frame.caster), 10, false);
      gain(painter, frame, 15);
    }
    const fed = frame.hits.find((hit) => hit.healed >= 1);
    if (fed !== undefined) {
      feast(painter, frame, fed, 4);
    }
  },
  { removalHits: true },
);

/**
 * The discharge on `hit` (#5486): with `thread`, the thread from the
 * hand to the ring, gone as it cracks; the shards drop straight down round
 * the body to brass dust at the feet. Nothing rides back.
 */
export function discharge(
  painter: SignaturePainter,
  frame: ImpactFrame,
  hit: ImpactHit,
  thread: boolean,
): void {
  const k = liftOf(frame);
  const fade = fadeOf(frame);
  const hand = frame.caster;
  liftedRing(painter, frame, hit, Math.min(k, CRACKED));
  if (thread && hand !== undefined && k <= CRACKED) {
    const { reach, alpha } = threadOf(frame);
    siphonThread(painter, hand, ringPointOf(hit, k, hand), reach, alpha);
  }
  const body = bodyOf(frame, hit);
  const feet = { x: hit.at.x, y: hit.at.y + 0.3 * body.radius };
  const seed = seedOf(frame, hit);
  const fall = frame.reducedMotion ? 1 : clamp01((k - CRACKED) * 2.5);
  if (fall <= 0) {
    return;
  }
  const top = ringPointOf(hit, CRACKED, { x: hit.at.x, y: hit.at.y }).y;
  painter.fillStyle(RING_BRASS, 0.95 * fade);
  for (let index = 0; index < DROPS; index += 1) {
    const angle = (index / DROPS) * Math.PI * 2;
    const x = hit.at.x + Math.cos(angle) * body.radius * 1.1;
    const from = top + Math.sin(angle) * body.radius * 0.5;
    const y = from + (feet.y + Math.sin(angle) * body.radius * 0.3 - from) * fall ** 2;
    painter.fillCircle(x, y, 1);
  }
  shardDust(painter, feet, 0.7 * body.radius, fade * fall, seed);
}

/**
 * Discharge Enchantment: the discharge on the hit with an enchantment
 * removed, its thread from the hand. No motes, no copy, nothing at the gain.
 */
const DISCHARGE_HIT = drain(
  (painter, frame) => {
    const hit = frame.hits.find((each) => each.removedEnchantments >= 1);
    if (hit !== undefined) {
      discharge(painter, frame, hit, true);
    }
  },
  { removalHits: true },
);

/**
 * Drain Delusions: on the hit with a Mesmer hex removed, the pane lift
 * with nothing born at the slot. With Energy lost, the foe's own four
 * rise off the head and ride the thread, four sheets each past the
 * midpoint, the family's widest split; with Energy, 16 in.
 */
const DRAIN_DELUSIONS_HIT = drain(
  (painter, frame) => {
    const hit = frame.hits.find((each) => each.removedHexes >= 1);
    if (hit === undefined) {
      return;
    }
    paneLift(painter, frame, hit, 1);
    if (hit.energyLost >= 1) {
      headDrain(painter, frame, hit, 4, 4, 4);
    }
    gain(painter, frame, 16);
  },
  { removalHits: true },
);

// --- The stretch ------------------------------------------------------------------

/** Extend's target, the one hit given nothing, and the foes it spread to: none without both. */
function stretchOf(frame: ImpactFrame): { target: ImpactHit; spread: ImpactHit[] } | undefined {
  const target = frame.hits.find((hit) => hit.applied.length === 0);
  const spread = frame.hits.filter((hit) => hit.applied.length >= 1);
  return target === undefined || spread.length === 0 ? undefined : { target, spread };
}

/** A glass sheet `long` px drawn out along `from` to `to`, centred on `at`. */
function stretchedSheet(
  painter: SignaturePainter,
  at: Point,
  from: Point,
  to: Point,
  long: number,
  alpha: number,
): void {
  const length = Math.max(1e-6, Math.hypot(to.x - from.x, to.y - from.y));
  const dx = (to.x - from.x) / length;
  const dy = (to.y - from.y) / length;
  for (const [grow, colour, share] of [
    [0.6, ARCANE_PLUM, 0.75],
    [0, ARCANE_GLASS, 0.95],
  ] as const) {
    const half = long / 2 + grow;
    const thick = (SHEET_THICK + grow * 2) / 2;
    painter.fillStyle(colour, share * alpha);
    painter.fillPoints(
      [
        { x: at.x - dx * half - dy * thick, y: at.y - dy * half + dx * thick },
        { x: at.x + dx * half - dy * thick, y: at.y + dy * half + dx * thick },
        { x: at.x + dx * half + dy * thick, y: at.y + dy * half - dx * thick },
        { x: at.x - dx * half + dy * thick, y: at.y - dy * half - dx * thick },
      ],
      true,
    );
  }
}

/**
 * The stretch over the bodies: the thread from the hand to the target's
 * head, and from that head a thread to each spread foe's, its sheets
 * riding it drawn out longer the farther it goes and settling flat over
 * the foe's head.
 */
function stretch(painter: SignaturePainter, frame: ImpactFrame): void {
  const found = stretchOf(frame);
  if (found === undefined) {
    return;
  }
  const from = headOf(bodyOf(frame, found.target));
  const fade = fadeOf(frame);
  const { reach, alpha } = threadOf(frame);
  if (frame.caster !== undefined) {
    siphonThread(painter, frame.caster, from, reach, alpha);
  }
  for (const foe of found.spread) {
    const to = headOf(bodyOf(frame, foe));
    siphonThread(painter, from, to, reach, alpha);
    const count = Math.min(foe.applied.length, 4);
    const share = clamp01(Math.hypot(to.x - from.x, to.y - from.y) / (2 * AREA_NEARBY));
    const long = SHEET_SHORT + (SHEET_LONG - SHEET_SHORT) * share;
    for (let index = 0; index < count; index += 1) {
      const t = rideOf(frame, index, count);
      if (t <= 0) {
        continue;
      }
      if (t < 1) {
        stretchedSheet(painter, sagged(from, to, t), from, to, long, fade);
        continue;
      }
      // Settled: flat over the head, stacked a step apart.
      const over = { x: to.x, y: to.y - 1.6 * index };
      stretchedSheet(painter, over, over, { x: over.x + 1, y: over.y }, long, fade);
    }
  }
}

/** The area's flat ring under Extend's target, once: as wide as the foes it could reach. */
function stretchGround(painter: SignaturePainter, frame: ImpactFrame): void {
  const found = stretchOf(frame);
  if (found === undefined || frame.age >= DRAIN_LIFE) {
    return;
  }
  const k = frame.reducedMotion ? 1 : easeOut(clamp01(frame.age / 0.25));
  const ring = ellipse(found.target.at, AREA_NEARBY * (0.5 + 0.5 * k), GROUND_DEEP);
  const fade = fadeOf(frame);
  painter.lineStyle(1.6, ARCANE_PLUM, 0.4 * fade);
  painter.strokePoints(ring, true);
  painter.lineStyle(0.6, ARCANE_VIOLET, 0.7 * fade);
  painter.strokePoints(ring, true);
}

/** Extend's box: `frame.at` is the nearest spread foe, and its threads reach twice the area past it. */
function stretchBounds(x: number, y: number, radius: number): Box {
  const reach = Math.max(radius, 2 * AREA_NEARBY) + 30;
  return { left: x - reach, top: y - reach - 50, right: x + reach, bottom: y + reach };
}

/** Extend Conditions' strike (`emptyTarget`): the empty hit is the target. */
const EXTEND_HIT: ImpactArt = {
  life: () => DRAIN_LIFE,
  paintGround: stretchGround,
  paintAir(painter, frame) {
    if (frame.age < DRAIN_LIFE) {
      stretch(painter, frame);
    }
  },
  bounds: stretchBounds,
  casterBounds: drainBounds,
  emptyTarget: true,
};

/** Inspired Enchantment (#5455): the thread to the ring, the lift, ten born and the copy, 13 in. */
export const INSPIRED_ENCHANTMENT: SkillSignature = capped({
  cast: HAND_CAST,
  impact: ENCHANTMENT_STEAL,
});
/** Revealed Enchantment (#5455): Inspired Enchantment's twin, the same art. */
export const REVEALED_ENCHANTMENT: SkillSignature = INSPIRED_ENCHANTMENT;
/** Inspired Hex (#5455): the mend, the pane lift off an ally, nine born and the copy, nine in. */
export const INSPIRED_HEX: SkillSignature = capped({ cast: HAND_CAST, impact: HEX_STEAL });
/** Revealed Hex (#5455): Inspired Hex's twin, the same art, cast on yourself a head wide. */
export const REVEALED_HEX: SkillSignature = INSPIRED_HEX;
/** Drain Enchantment (#5455): the lift with no copy, 15 in and the feast in the chest. */
export const DRAIN_ENCHANTMENT: SkillSignature = capped({
  cast: HAND_CAST,
  impact: DRAIN_ENCHANTMENT_HIT,
});
/** Discharge Enchantment (#5455): the ring cracks and falls to dust, nothing paid. */
export const DISCHARGE_ENCHANTMENT: SkillSignature = capped({
  cast: HAND_CAST,
  impact: DISCHARGE_HIT,
});
/** Drain Delusions (#5455): the pane lift and the foe's own four off the head, four-split, 16 in. */
export const DRAIN_DELUSIONS: SkillSignature = capped({
  cast: HAND_CAST,
  impact: DRAIN_DELUSIONS_HIT,
});
/** Extend Conditions (#5455, elite): the stretch, threads head to head from the target. */
export const EXTEND_CONDITIONS: SkillSignature = capped({ cast: HAND_CAST, impact: EXTEND_HIT });

export const ARCANE_STEALS_SIGNATURES: SignatureTable = {
  // Inspiration Magic: the steals (#5455).
  "mesmer.inspired-enchantment": INSPIRED_ENCHANTMENT,
  "mesmer.revealed-enchantment": REVEALED_ENCHANTMENT,
  "mesmer.inspired-hex": INSPIRED_HEX,
  "mesmer.revealed-hex": REVEALED_HEX,
  "mesmer.drain-enchantment": DRAIN_ENCHANTMENT,
  "mesmer.discharge-enchantment": DISCHARGE_ENCHANTMENT,
  "mesmer.drain-delusions": DRAIN_DELUSIONS,
  "mesmer.extend-conditions": EXTEND_CONDITIONS,
};
