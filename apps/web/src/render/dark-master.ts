import { chestOf, none } from "./air-strikes.js";
import { casterBody, paleBead, priced } from "./dark-gifts.js";
import {
  BOW,
  handBounds,
  paidSeconds,
  paintPaidDrops,
  paintPaidPool,
  paintPlague,
} from "./dark-rot.js";
import { arc, DARK_CAST, eliteEdge, formedOf, LIT, slotOf, upBody } from "./dark-statuses.js";
import {
  across,
  cut,
  DARK_DEEP,
  DARK_PULSE,
  DARK_RIM,
  darkPulse,
  droplet,
  hitSeed,
  lifeThread,
  MAROON_LIT,
  seeded,
  smokePool,
  tendril,
  THICK,
  threadBeat,
  towards,
  wavePath,
} from "./dark-strikes.js";
import { AIR_CAP, boundsAround, capped, clamp01 } from "./fire-signatures.js";
import type {
  CastArt,
  ImpactArt,
  ImpactFrame,
  ImpactHit,
  OnBodyArt,
  OnBodyFrame,
  Point,
  SignaturePainter,
  SkillSignature,
} from "./skill-signatures.js";

/**
 * Death Magic, the master's threads (#5408, ADR-0070), Necromancer slice
 * 4B of #5273 (docs/art/5273-dark-risen-study.md). The thread tethers
 * master and minion: life minion to master is Blood's life thread, master
 * to minion the same thread reversed, the streaks' direction the tell;
 * conditions ride board C's plague thread. The master wears the band on its
 * chest and the stub off its cue slot, beside #5407's crown on its top rim;
 * a minion wears the mend round its ribs or the spurs at its shoulders.
 * Feast for the Dead's smoke runs along the ground: the rise's pools, the
 * vanish's pools, Feast's runs.
 */

// --- Blood of the Master: the reversed thread ------------------------------------

/** How long the give's threads take to reach the minions, s; the price falls once they have. */
const GIVE_SECONDS = 0.2;
/** The pulse on each minion as its thread arrives, px. */
const GIVE_PULSE = 3;

/** The bodies a strike healed: the minions it gave to. */
function healed(frame: ImpactFrame): ImpactHit[] {
  return frame.hits.filter((hit) => hit.healed > 0);
}

/**
 * Blood of the Master (#5408): Blood's droplets off the hand on the cast.
 * The give: the life thread reversed, from the master's hand to every
 * minion's ribs at once, a dark pulse on each; then the price off the hand.
 */
export const BLOOD_OF_THE_MASTER: SkillSignature = capped({
  cast: priced(3, DARK_CAST),
  impact: {
    life: () => paidSeconds(GIVE_SECONDS),
    paintGround(painter, frame) {
      paintPaidPool(painter, frame, GIVE_SECONDS);
    },
    paintAir(painter, frame) {
      const hand = frame.caster;
      if (hand !== undefined) {
        const beat = threadBeat(frame, 0, GIVE_SECONDS);
        for (const [index, hit] of healed(frame).entries()) {
          lifeThread(painter, hand, chestOf(hit), hitSeed(frame, index), beat);
          darkPulse(painter, chestOf(hit), GIVE_PULSE, beat.pulse);
        }
      }
      paintPaidDrops(painter, frame, GIVE_SECONDS);
    },
    bounds: boundsAround,
    casterBounds: handBounds,
  },
});

// --- Verata's Sacrifice: the conditions home ---------------------------------------

/** The price falling the whole cast: how many droplets, and how often each falls, /s. */
const LONG_DROPS = 4;
const LONG_RATE = 1.6;
/** How late each further thread off one minion leaves, s. */
const GATHER_APART = 0.04;

/**
 * The long cast's price (#5408): the cast's smoke, and `LONG_DROPS`
 * droplets falling off the hand into a darkening pool the whole cast
 * through, each on its own turn. Under reduced motion they stand half fallen.
 */
const LONG_PRICE: CastArt = {
  paintGround(painter, frame) {
    const { beat } = frame;
    if (beat.phase !== "casting") {
      return;
    }
    DARK_CAST.paintGround(painter, frame);
    smokePool(painter, frame.feet, 6, 0.3 + 0.6 * (frame.reducedMotion ? 1 : beat.progress));
  },
  paintAir(painter, frame) {
    const { beat } = frame;
    if (beat.phase !== "casting") {
      return;
    }
    DARK_CAST.paintAir(painter, frame);
    const since = beat.progress * beat.seconds;
    const fall = Math.max(4, frame.feet.y - frame.hand.y - 3);
    const rnd = seeded(frame.seed * 13 + LONG_DROPS);
    for (let index = 0; index < LONG_DROPS; index += 1) {
      const x = frame.hand.x + (rnd() - 0.5) * 5;
      const k = frame.reducedMotion ? 0.5 : (since * LONG_RATE + index / LONG_DROPS) % 1;
      const at = { x, y: frame.hand.y + 3 + fall * k };
      droplet(painter, at, 1 + rnd() * 0.4, { x: 0, y: 1 }, frame.reducedMotion ? 0 : 0.4, 1);
    }
  },
};

/** The bow of the `index`th thread off one minion, px: either side in turn, wider each pair. */
function bowOf(index: number): number {
  return (index % 2 === 0 ? 1 : -1) * BOW * (1 + Math.floor(index / 2) * 0.8);
}

/**
 * Verata's Sacrifice (#5408): the price falling the whole long cast. On the
 * land one plague thread per condition moved, from each minion's ribs to
 * the master's cue slot, a mote riding each; none with none moved. The
 * events name no condition the minion lost, so its mote is the Dark pulse.
 */
const VERATAS_GATHER: ImpactArt = {
  life: () => AIR_CAP,
  paintGround(painter, frame) {
    paintPaidPool(painter, frame);
  },
  paintAir(painter, frame) {
    const master = casterBody(frame);
    if (master !== undefined) {
      const slot = slotOf(master);
      for (const hit of frame.hits) {
        for (let index = 0; index < hit.removed; index += 1) {
          const start = index * GATHER_APART;
          paintPlague(painter, frame, chestOf(hit), slot, [DARK_PULSE], start, false, bowOf(index));
        }
      }
    }
    paintPaidDrops(painter, frame);
  },
  bounds: boundsAround,
  casterBounds: handBounds,
};

/** How long a mend rises round the ribs, s. */
const MEND_PERIOD = 1.4;

/**
 * The mend (#5408): two pale maroon arcs rising round a minion's ribs in
 * turn, each thinning as it climbs, the +10 regeneration. Fixed at its
 * mid frame under reduced motion.
 */
function paintMend(painter: SignaturePainter, frame: OnBodyFrame): void {
  const formed = formedOf(frame);
  const phase = frame.reducedMotion ? 0.5 : (frame.clock / MEND_PERIOD + frame.seed * 0.01) % 1;
  const wide = frame.radius * 0.9;
  for (const half of [0, 0.5]) {
    const k = (phase + half) % 1;
    const at = upBody(frame, 0.15 + k * 0.75);
    painter.lineStyle(1.4, MAROON_LIT, (1 - k) * formed);
    painter.strokePoints(
      arc({ x: at.x, y: at.y + 2 }, wide, 0.35, Math.PI * 1.05, Math.PI * 1.95),
      false,
    );
  }
}

const MEND: OnBodyArt = {
  paintUnder: none,
  paintOver: paintMend,
  bounds: (x, y, tall, radius) => ({
    left: x - radius - 6,
    top: y - tall - 6,
    right: x + radius + 6,
    bottom: y,
  }),
};

export const VERATAS_SACRIFICE: SkillSignature = capped({
  cast: LONG_PRICE,
  impact: VERATAS_GATHER,
  onBody: MEND,
});

// --- Infuse Condition: the stub ------------------------------------------------------

/** How long the stub reaches off the cue slot, px, and how far round the body its tip may stand, px past r. */
const STUB_REACH = 7;
const STUB_RING = 4;

/**
 * The stub (#5408): a short smoke thread off the master's cue slot with a
 * pale bead at its tip, pointing at its closest minion and turning as that
 * changes; with no minion, straight out from the slot.
 */
function paintStub(painter: SignaturePainter, frame: OnBodyFrame): void {
  const formed = formedOf(frame);
  const slot = slotOf(frame);
  const middle = upBody(frame, 0.5);
  const toward =
    frame.minion === undefined
      ? towards(middle, slot)
      : towards(slot, { x: frame.minion.x, y: frame.minion.y - frame.tall * 0.4 });
  // Shorter when it points out sideways, so its bead stays inside r+6 (study § The stack).
  const room = (frame.radius + STUB_RING - Math.abs(slot.x - frame.at.x)) / Math.abs(toward.x);
  const reach = Math.max(2, Math.min(STUB_REACH, room)) * formed;
  const tip = { x: slot.x + toward.x * reach, y: slot.y + toward.y * reach };
  const side = across(toward);
  const bend = { x: (slot.x + tip.x) / 2 + side.x, y: (slot.y + tip.y) / 2 + side.y };
  tendril(painter, [slot, bend, tip], 2, 0.9);
  paleBead(painter, tip, 1.6, formed);
}

const STUB: OnBodyArt = {
  paintUnder: none,
  paintOver: paintStub,
  bounds: (x, y, tall, radius) => ({
    left: x - radius - 6,
    top: y - tall - 6,
    right: x + radius + 6,
    bottom: y,
  }),
  wantsMinion: true,
};

export const INFUSE_CONDITION: SkillSignature = { cast: DARK_CAST, onBody: STUB };

// --- Order of Undeath: the band --------------------------------------------------------

/** Where the band crosses the chest, share of the height, and how far down it bows, px. */
const BAND_AT = 0.58;
const BAND_BOW = 3;
const BAND_WIDTH = 3.2;
/** How fast the bead beats, /s. */
const BEAD_RATE = 1.2;

/** A point `t` (-1..1) across the band, centred on `chest`, `half` px either side. */
function bandAt(chest: Point, half: number, t: number): Point {
  return { x: chest.x + t * half, y: chest.y + (1 - t * t) * BAND_BOW };
}

/**
 * The band (#5408): a dark bar across the chest, drawn in from half width,
 * bowed down and lit along its upper edge, one maroon bead at its middle,
 * the price waiting; the elite's gold first second at the feet and no
 * brass ring, since it is not an enchantment. The bead is still under
 * reduced motion.
 */
function paintBand(painter: SignaturePainter, frame: OnBodyFrame): void {
  const half = frame.radius * 0.8 * (0.5 + 0.5 * formedOf(frame));
  const chest = upBody(frame, BAND_AT);
  const points = Array.from({ length: 9 }, (_, index) => bandAt(chest, half, index / 4 - 1));
  painter.lineStyle(BAND_WIDTH, DARK_DEEP, 0.9);
  painter.strokePoints(points, false);
  painter.lineStyle(LIT, DARK_RIM, 0.6);
  painter.strokePoints(
    points.map((point) => ({ x: point.x, y: point.y - BAND_WIDTH * 0.5 })),
    false,
  );
  const swell = frame.reducedMotion
    ? 0.5
    : 0.5 + 0.5 * Math.sin(frame.clock * BEAD_RATE * Math.PI * 2);
  droplet(
    painter,
    { x: chest.x, y: chest.y + BAND_BOW + 1.5 },
    1.4 + 0.3 * swell,
    { x: 0, y: 1 },
    0,
    1,
  );
}

const BAND: OnBodyArt = {
  paintUnder: eliteEdge,
  paintOver: paintBand,
  bounds: (x, y, tall, radius) => ({
    left: x - radius - 6,
    top: y - tall - 6,
    right: x + radius + 6,
    bottom: y + radius,
  }),
};

export const ORDER_OF_UNDEATH: SkillSignature = { cast: DARK_CAST, onBody: BAND };

// --- Jagged Bones: the spurs ------------------------------------------------------------
/** How long the smoke takes to reach the minion, s, and the pulse there, px. */
/** How long the smoke takes to reach the minion, s, and how long its pulse is. */
const REACH_SECONDS = 0.25;
const REACH_PULSE = 3.5;

/**
 * The spurs (#5408): a pale bone spur at each of a minion's shoulders,
 * reaching up and out as they grow in: the jagged horror's cue, promised.
 */
function paintSpurs(painter: SignaturePainter, frame: OnBodyFrame): void {
  const k = formedOf(frame);
  const w = frame.radius * 0.6;
  const { x, y } = frame.at;
  const tall = frame.tall;
  painter.fillStyle(0xd8d0bc, 0.95);
  for (const side of [-1, 1]) {
    painter.fillTriangle(
      x + side * w * 1.05,
      y - tall * 0.7,
      x + side * (w * 1.05 + 4 * k),
      y - tall * 0.9 - 3 * k,
      x + side * w * 0.6,
      y - tall * 0.82,
    );
  }
}

const SPURS: OnBodyArt = {
  paintUnder: none,
  paintOver: paintSpurs,
  bounds: (x, y, tall, radius) => ({
    left: x - radius - 6,
    top: y - tall - 6,
    right: x + radius + 6,
    bottom: y,
  }),
};

/** Smoke from the master's hand to the minion's ribs, and a pulse there as it arrives. */
const REACH: ImpactArt = {
  life: () => AIR_CAP,
  paintGround: none,
  paintAir(painter, frame) {
    const hand = frame.caster;
    const [minion] = frame.hits;
    if (hand === undefined || minion === undefined) {
      return;
    }
    const beat = threadBeat(frame, 0, REACH_SECONDS);
    const path = wavePath(hand, chestOf(minion), 2.5, 3, seeded(frame.seed), beat.sway);
    tendril(painter, cut(path, beat.k), 1.8, beat.alpha);
    darkPulse(painter, chestOf(minion), REACH_PULSE, beat.pulse);
  },
  bounds: boundsAround,
  casterBounds: handBounds,
};

export const JAGGED_BONES: SkillSignature = capped({
  cast: DARK_CAST,
  impact: REACH,
  onBody: SPURS,
});

// --- Taste of Death: the thick thread ---------------------------------------------------

/** How long the feed takes to reach the hand, s, and the pulse it ends in, px. */
const FEED_SECONDS = 0.25;
const FEED_PULSE = 4;

/**
 * Taste of Death (#5408): the thick life thread, the one only this skill
 * draws, from the minion's ribs to the master's hand, droplets bunched at
 * the ribs and streaked at the hand, a pulse there as it arrives.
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
      const beat = threadBeat(frame, 0, FEED_SECONDS);
      for (const [index, hit] of frame.hits.entries()) {
        if (hit.damage > 0) {
          lifeThread(painter, chestOf(hit), hand, hitSeed(frame, index), beat, THICK);
        }
      }
      darkPulse(painter, hand, FEED_PULSE, beat.pulse);
    },
    bounds: boundsAround,
    casterBounds: handBounds,
  },
});

// --- Feast for the Dead: the run -----------------------------------------------------------

/** How long the tendrils run to the plates, s; how long a pulse beats after; its size, px. */
const RUN_SECONDS = 0.4;
const RUN_PULSE_SECONDS = 0.3;
const RUN_PULSE = 5;

/** How far the run has got, 0..1: whole under reduced motion. */
function runOf(frame: ImpactFrame): number {
  return frame.reducedMotion ? 1 : clamp01(frame.age / RUN_SECONDS);
}

/** The pulse at each plate: as the run arrives, or whole and held under reduced motion. */
function plateBeat(frame: ImpactFrame): number {
  if (frame.reducedMotion) {
    return 1;
  }
  const since = frame.age - RUN_SECONDS;
  return since < 0 ? 0 : 1 - clamp01(since / RUN_PULSE_SECONDS);
}

/**
 * Feast for the Dead (#5408): from where the spent minion stood, low smoke
 * tendrils run along the ground to every other minion, a lit rim on each,
 * then a pulse at each plate. With no spent minion known, only the pulses.
 */
export const FEAST_FOR_THE_DEAD: SkillSignature = {
  cast: DARK_CAST,
  impact: {
    life: () => RUN_SECONDS + RUN_PULSE_SECONDS,
    paintGround(painter, frame) {
      const k = runOf(frame);
      const fade = frame.reducedMotion
        ? 1
        : 1 - clamp01((frame.age - RUN_SECONDS) / RUN_PULSE_SECONDS);
      for (const [index, hit] of frame.hits.entries()) {
        if (frame.spent !== undefined) {
          const path = wavePath(frame.spent, hit.at, 2, 0, seeded(hitSeed(frame, index)));
          tendril(painter, cut(path, k), 2.2, 0.9 * fade);
        }
        darkPulse(painter, hit.at, RUN_PULSE, plateBeat(frame));
      }
    },
    paintAir: none,
    bounds: boundsAround,
  },
};
