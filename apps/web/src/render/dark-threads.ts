import { chestOf as chestOn } from "./dark-curses.js";
import { priced } from "./dark-gifts.js";
import { BONE, crownLowest } from "./dark-risen.js";
import { handBounds, paidSeconds, paintPaidDrops, paintPaidPool, paintPlague } from "./dark-rot.js";
import { DARK_CAST, eliteEdge, HEAVY_CAST, slotOf } from "./dark-statuses.js";
import {
  airFade,
  DARK_DEEP,
  DARK_PULSE,
  DARK_RIM,
  DARK_SMOKE,
  darkPulse,
  droplet,
  hitSeed,
  lifeThread,
  MAROON_LIT,
  seeded,
  tendril,
  THICK,
  THREAD,
  threadBeat,
  towards,
  wavePath,
} from "./dark-strikes.js";
import type { Box } from "./graphics-cull.js";
import {
  AIR_CAP,
  bodyBounds,
  boundsAround,
  capped,
  chestOf,
  clamp01,
  easeOut,
  elapsed,
  holds,
  none,
} from "./signature-kit.js";
import type {
  ImpactFrame,
  ImpactHit,
  OnBodyFrame,
  Point,
  SignaturePainter,
  SignatureTable,
  SkillSignature,
} from "./skill-signatures.js";

/**
 * Death Magic, the master's threads (#5408, ADR-0070), Necromancer slice
 * 4B of #5273 (docs/art/5273-dark-risen-study.md, rows 8 to 14). The
 * thread tethers master and minion: Blood's life thread from the hand to
 * the ribs for Blood of the Master, the thick one from the ribs to the hand
 * for Taste of Death, board C's plague thread from the ribs to the hand for
 * each condition Verata's Sacrifice takes. Feast for the Dead's smoke runs
 * along the ground from the spent minion to the others. The master wears
 * the band (Order of Undeath) across its chest and the stub (Infuse
 * Condition) off its slot, pointing at its closest minion; a minion wears
 * the mend (Verata's) round its ribs and the spurs (Jagged Bones) at its
 * shoulders. Everything worn stays inside r+6.
 */

/** How long a thread takes from one end to the other, s, and its pulse's size, px. */
const THREAD_SECONDS = 0.3;
const PULSE = 5;
/** When the price falls after the give, s. */
const PRICE_AFTER = THREAD_SECONDS;

/** The bodies a thread runs to or from: the hits other than the caster's own heal. */
function minionsOf(frame: ImpactFrame, keep: (hit: ImpactHit) => boolean): ImpactHit[] {
  return frame.hits.filter(keep);
}

// --- Blood of the Master --------------------------------------------------------

/**
 * Blood of the Master (#5408): the life thread the other way, from the hand
 * to every minion's ribs at once, a dark pulse on each as it arrives, then
 * the price off the hand. With no minion it heals, only the price.
 */
export const BLOOD_OF_THE_MASTER: SkillSignature = capped({
  cast: priced(2, DARK_CAST),
  impact: {
    life: () => Math.max(AIR_CAP, paidSeconds(PRICE_AFTER)),
    paintGround(painter, frame) {
      paintPaidPool(painter, frame, PRICE_AFTER);
    },
    paintAir(painter, frame) {
      const hand = frame.caster;
      if (hand === undefined) {
        return;
      }
      const beat = threadBeat(frame, 0, THREAD_SECONDS);
      for (const [index, hit] of minionsOf(frame, (hit) => hit.healed > 0).entries()) {
        const ribs = chestOf(hit);
        lifeThread(painter, hand, ribs, hitSeed(frame, index), beat, THREAD);
        darkPulse(painter, ribs, PULSE, beat.pulse);
      }
      paintPaidDrops(painter, frame, PRICE_AFTER);
    },
    bounds: boundsAround,
    casterBounds: handBounds,
  },
});

// --- Verata's Sacrifice ------------------------------------------------------------

/** How far apart the threads of one minion's conditions leave, s. */
const CONDITION_APART = 0.06;

/**
 * Verata's Sacrifice (#5408): the price falling the whole cast; on the land
 * one plague thread per condition it took, from each minion's ribs to the
 * master's hand, a mote riding each. A minion it took nothing from draws none.
 */
export const VERATAS_SACRIFICE: SkillSignature = capped({
  cast: priced(4, HEAVY_CAST),
  impact: {
    life: () => AIR_CAP,
    paintGround: none,
    paintAir(painter, frame) {
      const hand = frame.caster;
      if (hand === undefined) {
        return;
      }
      for (const hit of minionsOf(frame, (hit) => hit.removed > 0)) {
        for (let index = 0; index < hit.removed; index += 1) {
          paintPlague(
            painter,
            frame,
            chestOf(hit),
            hand,
            [MAROON_LIT],
            index * CONDITION_APART,
            false,
          );
        }
      }
    },
    bounds: boundsAround,
    casterBounds: handBounds,
  },
  onBody: {
    paintUnder: none,
    paintOver: paintMend,
    bounds: bodyBounds(1, 6),
  },
});

/** How long one arc of the mend takes to rise, s. */
const MEND_SECONDS = 1.2;

/** The mend (#5408): two pale maroon arcs rising round the ribs, half a rise apart; still at their mid frame under reduced motion. */
function paintMend(painter: SignaturePainter, frame: OnBodyFrame): void {
  if (!holds(frame)) {
    return;
  }
  const k = frame.reducedMotion ? 0.5 : (elapsed(frame) / MEND_SECONDS) % 1;
  const wide = frame.radius * 0.75;
  for (let index = 0; index < 2; index += 1) {
    const phase = (k + index * 0.5) % 1;
    const y = frame.at.y - frame.tall * (0.15 + phase * 0.75);
    const points = Array.from({ length: 7 }, (_, step) => {
      const t = step / 6 - 0.5;
      return { x: frame.at.x + t * 2 * wide, y: y + 2 - (1 - 4 * t * t) * 3 };
    });
    painter.lineStyle(1.4, MAROON_LIT, 1 - phase);
    painter.strokePoints(points, false);
  }
}

// --- Infuse Condition ---------------------------------------------------------------

/** How long the stub grows out, s, how long it is and its bead's size, px. */
const STUB_GROW = 0.4;
const STUB_LENGTH = 7;
const STUB_BEAD = 1.8;

/** The stub's tip off `slot` toward `toward`, held with its bead inside the body's r+6. */
function stubTip(frame: OnBodyFrame, slot: Point, toward: Point | undefined, grown: number): Point {
  const d = toward === undefined ? { x: 1, y: 0 } : towards(slot, toward);
  const reach = frame.radius + 6 - STUB_BEAD;
  const tip = {
    x: slot.x + d.x * STUB_LENGTH * grown,
    y: slot.y + d.y * STUB_LENGTH * grown,
  };
  return {
    x: Math.min(frame.at.x + reach, Math.max(frame.at.x - reach, tip.x)),
    y: Math.min(
      frame.at.y - STUB_BEAD,
      Math.max(frame.at.y - frame.tall - reach + frame.radius, tip.y),
    ),
  };
}

/**
 * The stub (#5408): a short smoke thread off the slot with a pale bead at
 * its tip, pointing at the closest minion and turning as that changes;
 * straight out from the slot with none.
 */
function paintStub(painter: SignaturePainter, frame: OnBodyFrame): void {
  if (!holds(frame)) {
    return;
  }
  const grown = frame.reducedMotion ? 1 : easeOut(clamp01(elapsed(frame) / STUB_GROW));
  const slot = slotOf(frame);
  const tip = stubTip(frame, slot, frame.minion, grown);
  const middle = { x: (slot.x + tip.x) / 2, y: (slot.y + tip.y) / 2 - 1 };
  tendril(painter, [slot, middle, tip], 2, 0.9);
  painter.fillStyle(DARK_PULSE, 0.9);
  painter.fillCircle(tip.x, tip.y, STUB_BEAD);
}

/** Infuse Condition (#5408): smoke at the hand; worn, the stub. */
export const INFUSE_CONDITION: SkillSignature = {
  cast: DARK_CAST,
  onBody: {
    paintUnder: none,
    paintOver: paintStub,
    bounds: bodyBounds(1, 6),
    wantsMinion: true,
  },
};

// --- Order of Undeath ----------------------------------------------------------------

/** How long the band takes to draw across, s. */
const BAND_GROW = 0.4;
/** How far under the crown's smoke the band runs at the highest, px. */
const BAND_UNDER_CROWN = 2.5;

/**
 * The band (#5408): a dark bar bowed down across the chest, lit along its
 * upper edge, a maroon bead at its middle; drawn across as it goes on.
 */
function paintBand(painter: SignaturePainter, frame: OnBodyFrame): void {
  if (!holds(frame)) {
    return;
  }
  const grown = frame.reducedMotion ? 1 : easeOut(clamp01(elapsed(frame) / BAND_GROW));
  // Across the chest, or lower where a short body (one knocked down) puts
  // the crown's smoke there: the two never meet.
  const high = chestOn(frame);
  const chest = { x: high.x, y: Math.max(high.y, crownLowest(frame) + BAND_UNDER_CROWN) };
  const half = frame.radius * 0.8 * grown;
  const points = Array.from({ length: 7 }, (_, step) => {
    const t = step / 6 - 0.5;
    return { x: chest.x + t * 2 * half, y: chest.y + (1 - 4 * t * t) * 1.5 };
  });
  painter.lineStyle(3.2, DARK_DEEP, 0.9);
  painter.strokePoints(points, false);
  painter.lineStyle(0.8, DARK_RIM, 0.5);
  painter.strokePoints(
    points.map((point) => ({ x: point.x, y: point.y - 1.2 })),
    false,
  );
  droplet(painter, { x: chest.x, y: chest.y + 2.5 }, 1.6 * grown, { x: 0, y: 1 }, 0, 1);
}

/** Order of Undeath (#5408, elite): smoke at the hand; worn, the band, with the elite's gold first second. */
export const ORDER_OF_UNDEATH: SkillSignature = {
  cast: DARK_CAST,
  onBody: {
    paintUnder: eliteEdge,
    paintOver: paintBand,
    bounds: bodyBounds(1, 6),
  },
};

// --- Jagged Bones ------------------------------------------------------------------------

/** How long the smoke takes from the hand to the minion, s, and the spurs to grow, s. */
const JAGGED_SECONDS = 0.25;
const SPUR_GROW = 0.4;

/** The smoke from the master's hand to the minion it marked (#5408), `k` of the way. */
function paintReach(painter: SignaturePainter, frame: ImpactFrame, hand: Point, to: Point): void {
  const k = frame.reducedMotion ? 1 : clamp01(frame.age / JAGGED_SECONDS);
  if (k <= 0) {
    return;
  }
  const path = wavePath(hand, to, 2, 2, seeded(frame.seed), 0);
  const shown = path.slice(0, Math.max(2, Math.ceil(path.length * k)));
  tendril(painter, shown, 2, 0.85 * airFade(frame));
  if (k >= 1) {
    darkPulse(painter, to, PULSE, airFade(frame));
  }
}

/** The spurs (#5408): two pale bone spurs at the minion's shoulders, grown in, standing whole under reduced motion. */
function paintSpurs(painter: SignaturePainter, frame: OnBodyFrame): void {
  if (!holds(frame)) {
    return;
  }
  const k = frame.reducedMotion ? 1 : easeOut(clamp01(elapsed(frame) / SPUR_GROW));
  const wide = Math.min(frame.radius * 0.6, frame.radius + 2);
  const tall = frame.tall;
  for (const side of [-1, 1]) {
    const root = { x: frame.at.x + side * wide, y: frame.at.y - tall * 0.7 };
    const tip = { x: root.x + side * 4 * k, y: frame.at.y - tall * 0.9 - 3 * k };
    const inner = { x: frame.at.x + side * wide * 0.6, y: frame.at.y - tall * 0.82 };
    painter.fillStyle(BONE, 0.95);
    painter.fillTriangle(root.x, root.y, tip.x, tip.y, inner.x, inner.y);
  }
}

/** Jagged Bones (#5408, elite): smoke from the hand to the minion; worn, the spurs. */
export const JAGGED_BONES: SkillSignature = capped({
  cast: DARK_CAST,
  impact: {
    life: () => AIR_CAP,
    paintGround: none,
    paintAir(painter, frame) {
      const hand = frame.caster;
      const [minion] = frame.hits;
      if (hand !== undefined && minion !== undefined) {
        paintReach(painter, frame, hand, chestOf(minion));
      }
    },
    bounds: boundsAround,
    casterBounds: handBounds,
  },
  onBody: {
    paintUnder: eliteEdge,
    paintOver: paintSpurs,
    bounds: bodyBounds(1, 6),
  },
});

// --- Taste of Death ------------------------------------------------------------------------

/**
 * Taste of Death (#5408): the thick life thread from the minion's ribs to
 * the master's hand, droplets bunched at the ribs, a pulse at the hand. The
 * minion is the hit it stole from; the caster's own heal draws nothing.
 */
export const TASTE_OF_DEATH: SkillSignature = capped({
  cast: DARK_CAST,
  impact: {
    life: () => AIR_CAP,
    paintGround: none,
    paintAir(painter, frame) {
      const hand = frame.caster;
      if (hand === undefined) {
        return;
      }
      const beat = threadBeat(frame, 0, THREAD_SECONDS);
      for (const [index, hit] of minionsOf(frame, (hit) => hit.damage > 0).entries()) {
        lifeThread(painter, chestOf(hit), hand, hitSeed(frame, index), beat, THICK);
      }
      darkPulse(painter, hand, PULSE, beat.pulse);
    },
    bounds: boundsAround,
    casterBounds: handBounds,
  },
});

// --- Feast for the Dead --------------------------------------------------------------------

/** How long the ground smoke runs, s; its discs, and how far the run's box reaches past the spent minion, px. */
const FEAST_RUN = 0.4;
const FEAST_DISCS = 6;
const SPENT_REACH = 12;

/**
 * One low tendril along the ground from `from` to `to`, `k` of the way,
 * thin discs riding it with a lit rim: Feast's smoke, which runs.
 */
export function groundSmoke(
  painter: SignaturePainter,
  from: Point,
  to: Point,
  seed: number,
  k: number,
  alpha: number,
): void {
  const path = wavePath(from, to, 2.5, 0, seeded(seed), 0);
  const shown = path.slice(0, Math.max(2, Math.ceil(path.length * k)));
  tendril(painter, shown, 3, 0.8 * alpha);
  for (let index = 0; index < FEAST_DISCS; index += 1) {
    const t = ((index + 0.5) / FEAST_DISCS) * k;
    const at = { x: from.x + (to.x - from.x) * t, y: from.y + (to.y - from.y) * t };
    painter.fillStyle(DARK_SMOKE, 0.8 * alpha);
    painter.fillCircle(at.x, at.y, 2.2 * (1 - t * 0.4));
    painter.fillStyle(DARK_RIM, 0.35 * alpha);
    painter.fillCircle(at.x - 0.6, at.y - 0.6, 0.9);
  }
}

/**
 * Feast for the Dead (#5408): from where the spent minion stood, low smoke
 * runs along the ground to every other one, 400 ms, a pulse at each plate as
 * it arrives. With the spent minion never seen, only the pulses.
 */
export const FEAST_FOR_THE_DEAD: SkillSignature = capped({
  cast: DARK_CAST,
  impact: {
    life: () => AIR_CAP,
    paintGround(painter, frame) {
      const k = frame.reducedMotion ? 1 : clamp01(frame.age / FEAST_RUN);
      const alpha = airFade(frame);
      for (const [index, hit] of minionsOf(frame, (hit) => hit.healed > 0).entries()) {
        if (frame.spent !== undefined) {
          groundSmoke(painter, frame.spent, hit.at, hitSeed(frame, index), k, alpha);
        }
        if (k >= 1 || frame.spent === undefined) {
          darkPulse(painter, hit.at, PULSE, alpha);
        }
      }
    },
    paintAir: none,
    bounds: boundsAround,
    spentBounds: (spent: Point): Box => ({
      left: spent.x - SPENT_REACH,
      top: spent.y - SPENT_REACH,
      right: spent.x + SPENT_REACH,
      bottom: spent.y + SPENT_REACH,
    }),
  },
});

export const DARK_THREADS_SIGNATURES: SignatureTable = {
  // Death Magic: the master's threads (#5408).
  "necromancer.blood-of-the-master": BLOOD_OF_THE_MASTER,
  "necromancer.veratas-sacrifice": VERATAS_SACRIFICE,
  "necromancer.infuse-condition": INFUSE_CONDITION,
  "necromancer.order-of-undeath": ORDER_OF_UNDEATH,
  "necromancer.jagged-bones": JAGGED_BONES,
  "necromancer.taste-of-death": TASTE_OF_DEATH,
  "necromancer.feast-for-the-dead": FEAST_FOR_THE_DEAD,
};
