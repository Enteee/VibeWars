/**
 * Death Magic, the corpse spent (#5411, epic #5273): the seven that spend a
 * corpse by thread, by step, by burst and by mouth, from the asset
 * designer's study (`docs/art/5273-dark-corpse-study.md`, rows 1 to 7).
 * The exploited ink is the renderer's; these say which skill took it.
 */

import { CURSE_HEART } from "./dark-wells.js";
import { heartDeep, heartWell, priced, type HeartTell } from "./dark-gifts.js";
import { BONE } from "./dark-risen.js";
import { CLOT_SECONDS, flankOf, handBounds, paintClot, paintClots, colourOf } from "./dark-rot.js";
import { burst } from "./dark-steals.js";
import { arc, DARK_CAST, RING_BRASS } from "./dark-statuses.js";
import {
  airFade,
  DARK_DEEP,
  DARK_PULSE,
  DARK_RIM,
  DARK_SMOKE,
  darkPulse,
  hitSeed,
  lifeThread,
  MAROON,
  seeded,
  threadBeat,
} from "./dark-strikes.js";
import { groundSmoke } from "./dark-threads.js";
import type { Box } from "./graphics-cull.js";
import {
  AIR_CAP,
  boundsAround,
  capped,
  CASTER_HAND,
  clamp01,
  easeOut,
  none,
  TURN,
} from "./signature-kit.js";
import type {
  CastArt,
  CastFrame,
  ImpactArt,
  ImpactFrame,
  Point,
  SignaturePainter,
  SignatureTable,
  SkillSignature,
} from "./skill-signatures.js";
import { ellipse } from "./water-strikes.js";

/** How far an art drawn round a corpse reaches past its feet, px. */
const CORPSE_REACH = 14;
/** The pulse where a thread arrives, and the fuel's pulse on a corpse, px. */
const PULSE = 5;

/** A box `reach` px round `at`. */
function around(at: Point, reach: number): Box {
  return { left: at.x - reach, top: at.y - reach, right: at.x + reach, bottom: at.y + reach };
}

const corpseBounds = (at: Point): Box => around(at, CORPSE_REACH);

/** A box round the corpse and the hand, and the thread between them. */
function threadBounds(corpse: Point, hand: Point | undefined): Box {
  const box = around(corpse, CORPSE_REACH);
  if (hand === undefined) {
    return box;
  }
  return {
    left: Math.min(box.left, hand.x - CORPSE_REACH),
    top: Math.min(box.top, hand.y - CORPSE_REACH),
    right: Math.max(box.right, hand.x + CORPSE_REACH),
    bottom: Math.max(box.bottom, hand.y + CORPSE_REACH),
  };
}

// --- Soul Feast: the thread off a fallen body --------------------------------------------------

/** How long Soul Feast's thread runs from the corpse to the hand, s. */
const FEAST_THREAD = 0.3;

/**
 * Soul Feast (#5411): smoke at the hand; from the corpse that turned, the
 * life thread runs to the hand, droplets bunched at the body, a pulse as it
 * lands. With no corpse seen, only the pulse.
 */
export const SOUL_FEAST: SkillSignature = capped({
  cast: DARK_CAST,
  impact: {
    life: () => AIR_CAP,
    paintGround: none,
    paintAir(painter, frame) {
      const hand = frame.caster;
      if (hand === undefined) {
        return;
      }
      const beat = threadBeat(frame, 0, FEAST_THREAD);
      if (frame.exploited !== undefined) {
        // From the fallen body, a little off the ground it lies on.
        const from = { x: frame.exploited.x, y: frame.exploited.y - 2 };
        lifeThread(painter, from, hand, hitSeed(frame, 0), beat);
        darkPulse(painter, hand, PULSE, beat.pulse);
        return;
      }
      darkPulse(painter, hand, PULSE, airFade(frame));
    },
    bounds: boundsAround,
    casterBounds: handBounds,
    exploitedBounds: threadBounds,
  },
});

// --- The step: an afterimage and a letting go -------------------------------------------------

/** How long a step's afterimage and landing play, s. */
const STEP_SECONDS = 0.3;
/** How many tufts let go at the landing, and the smoke puffs off the afterimage. */
const TUFTS = 6;
const LETTING = 4;
/** How far up past a body's feet a step's afterimage and its rising smoke reach, px, and how wide. */
const STEP_HIGH = 64;
const STEP_WIDE = 16;

/** How far a step has played, 0..1: held at its middle under reduced motion; `undefined` once it has. */
function stepBeat(frame: ImpactFrame): number | undefined {
  if (frame.age > STEP_SECONDS) {
    return undefined;
  }
  return frame.reducedMotion ? 0.5 : easeOut(clamp01(frame.age / STEP_SECONDS));
}

/** How tall the caster stands, px: off its hand and feet. */
function casterTall(hand: Point, feet: Point): number {
  return (feet.y - hand.y) / CASTER_HAND;
}

/** The afterimage (#5411): a deep body-shaped shade where the caster stood, fading, its edge pale violet. */
function paintShade(painter: SignaturePainter, frame: ImpactFrame): void {
  const k = stepBeat(frame);
  const hand = frame.caster;
  const feet = frame.casterFeet;
  if (k === undefined || frame.step === undefined || hand === undefined || feet === undefined) {
    return;
  }
  const { from } = frame.step;
  const tall = casterTall(hand, feet);
  const alpha = 1 - k;
  const wide = STEP_WIDE * 0.45;
  const body = ellipse({ x: from.x, y: from.y - tall * 0.4 }, wide, (tall * 0.4) / wide);
  painter.fillStyle(DARK_DEEP, 0.75 * alpha);
  painter.fillPoints(body, true);
  painter.fillCircle(from.x, from.y - tall * 0.88, wide * 0.6);
  painter.lineStyle(0.8, DARK_RIM, 0.5 * alpha);
  painter.strokePoints(body, true);
}

/** The smoke letting go of the afterimage, rising and gone: a step leaves nothing on the ground. */
function paintLetting(painter: SignaturePainter, frame: ImpactFrame): void {
  const k = stepBeat(frame);
  const hand = frame.caster;
  const feet = frame.casterFeet;
  if (k === undefined || frame.step === undefined || hand === undefined || feet === undefined) {
    return;
  }
  const { from } = frame.step;
  const tall = casterTall(hand, feet);
  const rnd = seeded(frame.seed * 17 + 3);
  for (let puff = 0; puff < LETTING; puff += 1) {
    const x = from.x + (puff - (LETTING - 1) / 2) * 3 + (rnd() - 0.5) * 2;
    const y = from.y - tall * (0.35 + 0.18 * puff) - 12 * k;
    const r = 2.2 * (1 - 0.4 * k);
    painter.fillStyle(DARK_SMOKE, 0.8 * (1 - k));
    painter.fillCircle(x, y, r);
    painter.fillStyle(DARK_PULSE, 0.4 * (1 - k));
    painter.fillCircle(x - r * 0.35, y - r * 0.35, r * 0.35);
  }
}

/** The landing: six tufts of the smoke that was wrapped round the body letting go outward. */
function paintTufts(painter: SignaturePainter, frame: ImpactFrame): void {
  const k = stepBeat(frame);
  const hand = frame.caster;
  const feet = frame.casterFeet;
  if (k === undefined || frame.step === undefined || hand === undefined || feet === undefined) {
    return;
  }
  const { to } = frame.step;
  const tall = casterTall(hand, feet);
  const centre = { x: to.x, y: to.y - tall * 0.45 };
  for (let tuft = 0; tuft < TUFTS; tuft += 1) {
    const angle = (TURN * (tuft + 0.5)) / TUFTS;
    const out = STEP_WIDE * (0.4 + 0.6 * k);
    const x = centre.x + Math.cos(angle) * out;
    const y = centre.y + Math.sin(angle) * out * 1.4;
    const r = 2.6 * (1 - 0.5 * k);
    painter.fillStyle(DARK_SMOKE, 0.85 * (1 - k));
    painter.fillCircle(x, y, r);
    painter.fillStyle(DARK_PULSE, 0.45 * (1 - k));
    painter.fillCircle(x - r * 0.35, y - r * 0.35, r * 0.35);
  }
}

/** What a step paints round where it left from, px. */
const stepBounds = (from: Point): Box => ({
  left: from.x - STEP_WIDE,
  top: from.y - STEP_HIGH,
  right: from.x + STEP_WIDE,
  bottom: from.y + 2,
});

/** What a step paints round the hand it landed with: the tufts round the body. */
const landingBounds = (hand: Point): Box => ({
  left: hand.x - STEP_WIDE * 1.5,
  top: hand.y - STEP_HIGH,
  right: hand.x + STEP_WIDE * 1.5,
  bottom: hand.y + STEP_HIGH,
});

/**
 * Consume Corpse (#5411): the step, 300 ms. The afterimage where the caster
 * stood, smoke letting go of it upward, and six tufts letting go outward
 * where it landed, on the corpse. The heal and energy are the renderer's.
 */
export const CONSUME_CORPSE: SkillSignature = capped({
  cast: DARK_CAST,
  impact: {
    life: () => STEP_SECONDS,
    paintGround: paintShade,
    paintAir(painter, frame) {
      paintLetting(painter, frame);
      paintTufts(painter, frame);
    },
    bounds: boundsAround,
    casterBounds: landingBounds,
    stepBounds,
  },
});

// --- Necrotic Traversal: the fuel, the step and two clots --------------------------------------

/** How long the fuel's pulse beats on the corpse, s. */
const FUEL_SECONDS = 0.3;

/** The caster's upper flank, where it wears its own clot. */
function casterFlank(hand: Point, feet: Point): Point {
  const tall = casterTall(hand, feet);
  return { x: feet.x - STEP_WIDE * 0.35, y: feet.y - tall * 0.62 };
}

/** The price with no corpse in reach: the caster's droplets off the hand through the cast. */
const PAID_CAST = priced(2, DARK_CAST);
const castOf = (frame: CastFrame): CastArt => (frame.corpses.length === 0 ? PAID_CAST : DARK_CAST);
const TRAVERSAL_CAST: CastArt = {
  paintGround(painter, frame) {
    castOf(frame).paintGround(painter, frame);
  },
  paintAir(painter, frame) {
    castOf(frame).paintAir(painter, frame);
  },
};

/**
 * Necrotic Traversal (#5411): a dark pulse on the corpse it burned, the step
 * as Consume Corpse's, then the Poison clot on every foe it gave it and the
 * caster's own, Disease's ochre. With no corpse in reach the cast pays its
 * droplets; the step and the clots follow the same.
 */
export const NECROTIC_TRAVERSAL: SkillSignature = capped({
  cast: TRAVERSAL_CAST,
  impact: {
    life: () => Math.max(STEP_SECONDS, CLOT_SECONDS),
    paintGround(painter, frame) {
      if (frame.exploited !== undefined) {
        const strength = frame.reducedMotion ? 1 : 1 - clamp01(frame.age / FUEL_SECONDS);
        darkPulse(painter, frame.exploited, PULSE, strength);
      }
      paintShade(painter, frame);
    },
    paintAir(painter, frame) {
      paintLetting(painter, frame);
      paintTufts(painter, frame);
      paintClots(painter, frame, "poison", flankOf);
      const hand = frame.caster;
      const feet = frame.casterFeet;
      if (hand !== undefined && feet !== undefined) {
        const k = frame.reducedMotion ? 1 : easeOut(clamp01(frame.age / (CLOT_SECONDS * 0.7)));
        const alpha = frame.reducedMotion
          ? 1
          : 1 - clamp01((frame.age - CLOT_SECONDS * 0.7) / (CLOT_SECONDS * 0.3));
        paintClot(painter, casterFlank(hand, feet), colourOf("disease"), k, alpha);
      }
    },
    bounds: boundsAround,
    casterBounds: landingBounds,
    exploitedBounds: corpseBounds,
    stepBounds,
  },
});

// --- Putrid Explosion: the corpse burst --------------------------------------------------------

/** How long the burst runs out, s; its bone splinters; how flat it lies. */
const BURST_SECONDS = 0.4;
const SPLINTERS = 12;
const BURST_FLAT = 0.42;

/** How far the burst has run out, 0..1: held at its half ring under reduced motion. */
function burstBeat(frame: ImpactFrame): number {
  return frame.reducedMotion ? 0.5 : easeOut(clamp01(frame.age / BURST_SECONDS));
}

/** How much of the burst is left: whole while it runs, then gone by the cap; whole under reduced motion. */
function burstFade(frame: ImpactFrame): number {
  return frame.reducedMotion
    ? 1
    : 1 - clamp01((frame.age - BURST_SECONDS) / (AIR_CAP - BURST_SECONDS));
}

/**
 * Putrid Explosion (#5411): on the corpse it blew, the damage's pulse, a
 * dark burst and bone splinters flung flat along the ground out to the
 * nearby ring, a deep-and-smoke ring running out with them. The rise's
 * splinters fly up round one figure; these fly flat and outward.
 */
export const PUTRID_EXPLOSION: SkillSignature = capped({
  impact: {
    life: () => AIR_CAP,
    paintGround(painter, frame) {
      const k = burstBeat(frame);
      const alpha = burstFade(frame);
      if (alpha <= 0) {
        return;
      }
      const { at } = frame;
      const out = frame.radius * k;
      painter.lineStyle(4, DARK_DEEP, 0.55 * alpha * (1 - 0.5 * k));
      painter.strokePoints(ellipse(at, out, BURST_FLAT), true);
      painter.lineStyle(2, DARK_SMOKE, 0.8 * alpha * (1 - 0.5 * k));
      painter.strokePoints(ellipse(at, out * 0.96, BURST_FLAT), true);
      const rnd = seeded(frame.seed * 23 + 5);
      for (let splinter = 0; splinter < SPLINTERS; splinter += 1) {
        const angle = (TURN * (splinter + rnd() * 0.6)) / SPLINTERS;
        const d = { x: Math.cos(angle), y: Math.sin(angle) * BURST_FLAT };
        const reach = out * (0.75 + 0.25 * rnd());
        const tip = { x: at.x + d.x * reach, y: at.y + d.y * reach };
        const length = 3 + 2 * rnd();
        painter.lineStyle(1.3, BONE, 0.95 * alpha);
        painter.lineBetween(tip.x - d.x * length, tip.y - d.y * length, tip.x, tip.y);
      }
    },
    paintAir(painter, frame) {
      const k = burstBeat(frame);
      burst(painter, frame.at, 6 + 6 * k, seeded(frame.seed), (1 - k) * burstFade(frame));
    },
    bounds: boundsAround,
  },
});

// --- The Death hearts: the rot and the ring -----------------------------------------------------

/** How long one of Suffering's drips takes to run off the dome, of the heart's beat. */
const DRIP_TRAIL = 4;

/**
 * Suffering's tell (#5411): the rot's drips running down off each end of
 * the dome onto the pool, a maroon seep where each lands: health leaving.
 */
const DRIPS: HeartTell = (painter, at, size, alpha, flat, cycle) => {
  const deep = heartDeep(flat);
  for (const side of [-1, 1]) {
    const x = at.x + side * size * 1.05;
    const top = at.y - size * deep * 0.2;
    const foot = at.y + size * deep * 1.1;
    painter.fillStyle(MAROON, 0.85 * alpha);
    painter.fillPoints(ellipse({ x, y: foot }, size * 0.32, 0.45), true);
    const phase = (cycle + (side > 0 ? 0.5 : 0)) % 1;
    for (let step = 0; step < DRIP_TRAIL; step += 1) {
      const t = clamp01(phase - step * 0.08);
      painter.fillStyle(DARK_SMOKE, (0.85 - (step / DRIP_TRAIL) * 0.4) * alpha);
      painter.fillCircle(x, top + (foot - top) * t, 1.1 * (1 - step * 0.12));
    }
  }
};

/** The Profane's ring: how far out round the dome, of its size; its three arcs' gap, rad; its tarnish. */
const RING_OUT = 1.55;
const RING_GAP = TURN * 0.07;
const TARNISHED = 0x8f7448;

/**
 * The Profane's tell (#5411): a tarnished brass ring lying flat round the
 * dome, broken into three arcs, smoke eating each gap, half sunk in the
 * pool: the enchantment that will not close here.
 */
const SUNK_RING: HeartTell = (painter, at, size, alpha, flat, cycle) => {
  const deep = heartDeep(flat);
  const r = size * RING_OUT;
  for (let third = 0; third < 3; third += 1) {
    const from = (TURN * third) / 3 + RING_GAP;
    const to = (TURN * (third + 1)) / 3 - RING_GAP;
    const points = arc(at, r, deep, from, to);
    painter.lineStyle(1.4, TARNISHED, 0.9 * alpha);
    painter.strokePoints(points, false);
    painter.lineStyle(0.5, RING_BRASS, 0.5 * alpha);
    painter.strokePoints(
      points.map((point) => ({ x: point.x, y: point.y - 0.5 })),
      false,
    );
    // Half sunk: the pool's lip over its lower edge.
    painter.lineStyle(0.9, DARK_DEEP, 0.75 * alpha);
    painter.strokePoints(
      points.map((point) => ({ x: point.x, y: point.y + 0.6 })),
      false,
    );
    const gap = (TURN * third) / 3;
    const drift = 0.6 * Math.sin((cycle + third / 3) * TURN);
    const smoke = {
      x: at.x + Math.cos(gap) * r,
      y: at.y + Math.sin(gap) * r * deep - drift,
    };
    painter.fillStyle(DARK_SMOKE, 0.8 * alpha);
    painter.fillCircle(smoke.x, smoke.y, 1.6);
    painter.fillStyle(DARK_RIM, 0.35 * alpha);
    painter.fillCircle(smoke.x - 0.5, smoke.y - 0.6, 0.6);
  }
};

/** Well of Suffering (#5411): the Curses' dome on the corpse, the rot's drips running off it. */
export const WELL_OF_SUFFERING: SkillSignature = { groundAura: heartWell(CURSE_HEART, DRIPS) };

/** Well of the Profane (#5411): the Curses' dome with the broken brass ring sunk round it. */
export const WELL_OF_THE_PROFANE: SkillSignature = {
  groundAura: heartWell(CURSE_HEART, SUNK_RING),
};

// --- Putrid Flesh: the minion's smoke turned on the foe ----------------------------------------

/** How long Putrid Flesh's smoke runs, s, and when the clot it ends in starts to cling. */
const FLESH_RUN = 0.4;
const FLESH_CLOT = 0.2;

/** Putrid Flesh's ground smoke and clots, played as an art; the clots held under the 600 ms cap. */
const FLESH: ImpactArt = {
  life: () => AIR_CAP,
  paintGround(painter, frame) {
    if (frame.spent === undefined) {
      return;
    }
    const k = frame.reducedMotion ? 1 : clamp01(frame.age / FLESH_RUN);
    const alpha = airFade(frame);
    for (const [index, hit] of frame.hits.entries()) {
      if (hit.applied.includes("disease")) {
        groundSmoke(painter, frame.spent, hit.at, hitSeed(frame, index), k, alpha);
      }
    }
  },
  paintAir(painter, frame) {
    // With no minion seen, the clots alone, at once.
    const late = frame.spent === undefined || frame.reducedMotion ? 0 : FLESH_CLOT;
    if (frame.age >= late) {
      paintClots(painter, { ...frame, age: frame.age - late }, "disease", flankOf);
    }
  },
  bounds: boundsAround,
  spentBounds: corpseBounds,
};

/**
 * Putrid Flesh (#5411): the minion folds into smoke (board A's vanish) and
 * the smoke runs along the ground to every foe it gave Disease, 400 ms,
 * clinging to each flank as the ochre clot.
 */
export const PUTRID_FLESH: SkillSignature = capped({ cast: DARK_CAST, impact: FLESH });

export const DARK_CORPSE_SIGNATURES: SignatureTable = {
  // Death Magic: the corpse spent (#5411).
  "necromancer.soul-feast": SOUL_FEAST,
  "necromancer.consume-corpse": CONSUME_CORPSE,
  "necromancer.necrotic-traversal": NECROTIC_TRAVERSAL,
  "necromancer.putrid-explosion": PUTRID_EXPLOSION,
  "necromancer.well-of-suffering": WELL_OF_SUFFERING,
  "necromancer.well-of-the-profane": WELL_OF_THE_PROFANE,
  "necromancer.putrid-flesh": PUTRID_FLESH,
};
