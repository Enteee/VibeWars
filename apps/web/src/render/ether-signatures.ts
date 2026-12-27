/**
 * Energy Storage's casts and beats (#5386, ADR-0070), the Ether family of
 * #5273 (docs/art/5273-ether-storage-study.md), and the eleven signatures;
 * then its second board (docs/art/5273-ether-glyphs-study.md): the five glyphs
 * (#6111), the four elements' attunements and Second Wind (#6121), and the
 * three conjures (#6124), whose impact is the blow they add to, at its victim.
 *
 * A worn Ether mark does nothing until a spell is cast on it; then its
 * **beat** plays, the impact keyed on the enchantment's own id: the highlight
 * runs the sash in 300 ms, the chest lights, a fixed number of beads per id
 * falls into the head, and the silver bloom opens for the heals, 1 px per 18
 * health. It paints only for a frame with `energy` or a healed hit: the
 * cast's own `marked` landing paints nothing. Energy Boon's thread and Energy
 * Blast's surge are drawn in their impact from the caster's hand when it is in
 * the frame, and not at all when it is not; the beads and the burst need only
 * the hit. Every look is pure. Under reduced motion a beat is its still for
 * its 0.9 s; Boon and Blast, strikes, show whole for the still flash alone.
 */

import { ACTOR_RADIUS } from "./arena-snapshot.js";
import {
  bead,
  beadsIn,
  chestOf,
  columnFoot,
  ETHER_AIR,
  ETHER_BRASS,
  ETHER_CORE,
  ETHER_DEEP,
  ETHER_FIRE,
  ETHER_HARM,
  ETHER_HEM,
  ETHER_SILVER,
  ETHER_WATER,
  etherBloom,
  feetRing,
  groundRing,
  ribbon,
  sashLine,
  silverBloom,
  type EtherBody,
} from "./ether-vocab.js";
import {
  AIR_SASH,
  ATTUNEMENT_SASH,
  AURA_SASH,
  BOON_SASH,
  EARTH_SASH,
  FIRE_SASH,
  FLAME_TIE,
  FROST_TIE,
  glyph,
  LIGHTNING_TIE,
  MASTER_SASH,
  PRISM,
  PRODIGY_SASH,
  RENEWAL_SASH,
  WATER_SASH,
} from "./ether-statuses.js";
import type { Box } from "./graphics-cull.js";
import { noise } from "./meteor-shower.js";
import { CASTER_HAND, clamp01, easeOut, STILL_FLASH, TURN } from "./signature-kit.js";
import type {
  CastArt,
  ImpactArt,
  ImpactFrame,
  ImpactHit,
  Point,
  SignaturePainter,
  SignatureTable,
  SkillSignature,
} from "./skill-signatures.js";

/** The beat: the highlight's run, s, and the bloom's settle after it. */
const RUN_SECONDS = 0.3;
const SETTLE_SECONDS = 0.6;
export const BEAT_SECONDS = RUN_SECONDS + SETTLE_SECONDS;
/** How long the beads take to fall, s. */
const FALL_SECONDS = 0.6;
/** The highlight: a fifth of the sash. */
const RUN_LENGTH = 0.2;

/** Beads per id, the catalog's at a 10-Energy spell: there is no amount in the frame. */
export const BEATS = {
  aura: 1,
  renewal: 3,
  master: 4,
  attunement: 6,
  element: 4,
  secondWind: 4,
} as const;
export const BOON_ALLY_BEADS = 4;
export const BOON_CASTER_BEADS = 6;
export const BOON_SELF_BEADS = 7;

/** Glyph of Restoration's flash: a 22 px ring out from the feet in 250 ms. */
const FLASH_RING = 22;
const FLASH_SECONDS = 0.25;

/** Energy Boon's thread: 1.2 px, a shallow arc, held 300 ms and fading from the hand over as long. */
const THREAD_WIDTH = 1.2;
const THREAD_ARC = 10;
const THREAD_HOLD = 0.3;
export const BOON_SECONDS = 0.6;
/** How far round the caster's hand its thread's end and the beads into its head reach, px (#5403): across, up and down. */
const BOON_HAND_ACROSS = 12;
const BOON_HAND_UP = 40;
const BOON_HAND_DOWN = 8;

/** Energy Blast: the 50-Energy surge, 5.6 px, and its 12 px burst of six slivers in 300 ms. */
export const SURGE_WIDTH = 5.6;
export const BURST = 12;
export const BLAST_SECONDS = 0.3;
const SLIVERS = 6;
/** How fast the surge's tail snaps home, s. */
const SNAP_SECONDS = 0.15;

/** A conjure's blow at its victim: a ring off the chest, px, over 350 ms, and two beads thrown to either side. */
export const BLOW_SECONDS = 0.5;
const BLOW_RING_SECONDS = 0.35;
export const BLOW_FROM = 5;
export const BLOW_TO = 14;
const BLOW_STILL = 10;
const BLOW_THROW = 8;
const BLOW_BEAD = 1.4;
const BLOW_PIN = 2.6;

// --- The places ------------------------------------------------------------------

/** A hit's body: its feet, height and a body's radius (the frame's may be an area's). */
function bodyOf(hit: ImpactHit): EtherBody {
  return { at: hit.at, tall: hit.tall, radius: ACTOR_RADIUS };
}

/** The caster's body, from its hand and feet: `undefined` once it has gone. */
function casterOf(frame: ImpactFrame): EtherBody | undefined {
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

/** Whether `hit` is the caster's own body. */
function isCaster(frame: ImpactFrame, hit: ImpactHit): boolean {
  const feet = frame.casterFeet;
  return feet !== undefined && Math.hypot(hit.at.x - feet.x, hit.at.y - feet.y) < 1;
}

/** A box round a body at `x`, `y`: its column and bloom over it, its ring under it. */
function beatBounds(x: number, y: number): Box {
  const reach = ACTOR_RADIUS * 2 + 8;
  return { left: x - reach, top: y - reach * 3, right: x + reach, bottom: y + reach };
}

// --- The casts -------------------------------------------------------------------

/** The Ether cast in the hand: silver with a gold hem and a white heart, growing as the cast fills. */
function silverHand(painter: SignaturePainter, hand: Point, grow: number): void {
  painter.fillStyle(ETHER_HEM, 0.25 + 0.15 * grow);
  painter.fillCircle(hand.x, hand.y, 3.4 + 2 * grow);
  painter.fillStyle(ETHER_SILVER, 0.55 + 0.3 * grow);
  painter.fillCircle(hand.x, hand.y, 2.4 + 1.4 * grow);
  painter.fillStyle(ETHER_CORE, 0.9);
  painter.fillCircle(hand.x, hand.y, 1.1 + 0.6 * grow);
}

/** How far a cast has filled: whole under reduced motion. */
function growOf(frame: Parameters<CastArt["paintAir"]>[1]): number {
  return frame.beat.phase !== "casting" ? 0 : frame.reducedMotion ? 1 : frame.beat.progress;
}

export const ETHER_CAST: CastArt = {
  paintGround() {
    // The silver is in the hand alone.
  },
  paintAir(painter, frame) {
    if (frame.beat.phase === "casting") {
      silverHand(painter, frame.hand, growOf(frame));
    }
  },
};

/** Energy Blast's cast, the longest: beads gathering into the hand three at a time. */
const BLAST_CAST: CastArt = {
  paintGround() {
    // The silver is in the hand alone.
  },
  paintAir(painter, frame) {
    if (frame.beat.phase !== "casting") {
      return;
    }
    const grow = growOf(frame);
    silverHand(painter, frame.hand, grow);
    const gather = frame.reducedMotion ? 0.5 : (frame.beat.progress * 4) % 1;
    for (let index = 0; index < 3; index += 1) {
      const turn = frame.reducedMotion ? 0 : Math.floor(frame.beat.progress * 4) * 0.9;
      const angle = (index / 3) * TURN + turn;
      const out = 11 * (1 - easeOut(gather));
      bead(
        painter,
        { x: frame.hand.x + Math.cos(angle) * out, y: frame.hand.y + Math.sin(angle) * out },
        1.3,
        0.4 + 0.6 * gather,
      );
    }
  },
};

/** Ether Prodigy's price: the brass ring breaking into six arcs that shrink into the chest and go dark. */
const PRODIGY_CAST: CastArt = {
  paintGround() {
    // The price is paid at the chest.
  },
  paintAir(painter, frame) {
    if (frame.beat.phase !== "casting") {
      return;
    }
    const grow = growOf(frame);
    silverHand(painter, frame.hand, grow);
    const chest = {
      x: frame.feet.x,
      y: frame.feet.y - ((frame.feet.y - frame.hand.y) * 0.55) / CASTER_HAND,
    };
    const reach = ACTOR_RADIUS * (1.2 - 0.9 * grow);
    painter.lineStyle(1.4, grow < 0.7 ? ETHER_BRASS : ETHER_DEEP, 0.9 - 0.4 * grow);
    for (let index = 0; index < 6; index += 1) {
      const from = (index / 6) * TURN + 0.12;
      const arc = Array.from({ length: 5 }, (_, step) => {
        const angle = from + (step / 4) * (TURN / 6 - 0.24);
        return { x: chest.x + Math.cos(angle) * reach, y: chest.y + Math.sin(angle) * reach };
      });
      painter.strokePoints(arc, false);
    }
  },
};

// --- The beats -------------------------------------------------------------------

/** Whether a frame is a beat: the spell gave Energy or healed. A `marked` hit alone is the cast. */
export function beats(frame: ImpactFrame): boolean {
  return frame.age < BEAT_SECONDS && (frame.energy || frame.hits.some((hit) => hit.healed > 0));
}

/** The body a beat plays on: the one it healed, else the caster, where a hitless one stands. */
function wearerOf(frame: ImpactFrame): { body: EtherBody; hit: ImpactHit | undefined } {
  const healed = frame.hits.find((hit) => hit.healed > 0) ?? frame.hits[0];
  if (healed !== undefined) {
    return { body: bodyOf(healed), hit: healed };
  }
  return {
    body: casterOf(frame) ?? { at: frame.at, tall: ACTOR_RADIUS, radius: ACTOR_RADIUS },
    hit: undefined,
  };
}

/** How far into its fall a beat is, 0..1; a still under reduced motion. */
function fallOf(frame: ImpactFrame): number {
  return frame.reducedMotion ? 1 : clamp01(frame.age / FALL_SECONDS);
}

/** How lit the beat's light is: full as it lands, out by its end; held under reduced motion. */
function litOf(frame: ImpactFrame): number {
  return frame.reducedMotion ? 1 : 1 - clamp01(frame.age / BEAT_SECONDS);
}

/** The bloom's beat, 0..2: open as the run ends, gone by the settle's end; open under reduced motion. */
function bloomBeat(frame: ImpactFrame): number {
  if (frame.reducedMotion) {
    return 1;
  }
  return frame.age <= RUN_SECONDS
    ? frame.age / RUN_SECONDS
    : 1 + clamp01((frame.age - RUN_SECONDS) / SETTLE_SECONDS);
}

/**
 * A sash's beat: the highlight runs the sash, the chest lights, `count` beads
 * fall into the head, and with `heals` the bloom opens for the heal.
 */
function sashBeat(count: number, heals: boolean): ImpactArt {
  return {
    life: () => BEAT_SECONDS,
    paintGround() {
      // The beat is on the body; nothing lies at its feet.
    },
    paintAir(painter, frame) {
      if (!beats(frame)) {
        return;
      }
      const { body, hit } = wearerOf(frame);
      const lit = litOf(frame);
      const chest = chestOf(body);
      painter.fillStyle(ETHER_SILVER, 0.22 * lit);
      painter.fillCircle(chest.x, chest.y, body.radius * 0.75 * lit);
      const run = frame.reducedMotion ? 1 : clamp01(frame.age / RUN_SECONDS);
      if (frame.reducedMotion) {
        painter.lineStyle(2.4, ETHER_CORE, 0.7 * lit);
        painter.strokePoints(sashLine(body), false);
      } else if (run < 1) {
        const from = run * (1 - RUN_LENGTH);
        painter.lineStyle(2.4, ETHER_CORE, 0.95);
        painter.strokePoints(sashLine(body, from, from + RUN_LENGTH), false);
      }
      beadsIn(painter, columnFoot(body), count, fallOf(frame), lit, frame.seed);
      if (heals && hit !== undefined && hit.healed > 0) {
        silverBloom(painter, chest, etherBloom(hit.healedFor), bloomBeat(frame));
      }
    },
    bounds: beatBounds,
    energyOnly: true,
  };
}

/**
 * Second Wind's beat: `count` beads fall into the head for the Energy, and the
 * bloom opens for the heal, each only with its own event: at full Health there
 * is no heal. The sash it takes off lifts in its own end (ether-statuses.ts).
 */
function releaseBeat(count: number): ImpactArt {
  return {
    life: () => BEAT_SECONDS,
    paintGround() {
      // The release is on the body; nothing lies at its feet.
    },
    paintAir(painter, frame) {
      if (!beats(frame)) {
        return;
      }
      const { body, hit } = wearerOf(frame);
      if (frame.energy) {
        beadsIn(painter, columnFoot(body), count, fallOf(frame), litOf(frame), frame.seed);
      }
      if (hit !== undefined && hit.healed > 0) {
        silverBloom(painter, chestOf(body), etherBloom(hit.healedFor), bloomBeat(frame));
      }
    },
    bounds: beatBounds,
    energyOnly: true,
  };
}

/**
 * A conjure's blow (#6124): the element's own damage, a message apart from the
 * weapon's. A ring in `tint` leaves the victim's chest, two silver beads fly
 * off it, a white pin at its middle; nothing joins it to the hand, whose flare
 * is the tie's. The cast's own landing hurts no one, and paints nothing.
 */
function blow(tint: number): ImpactArt {
  return {
    life: () => BLOW_SECONDS,
    paintGround() {
      // The blow is on the body; nothing lies at its feet.
    },
    paintAir(painter, frame) {
      if (frame.age >= BLOW_SECONDS) {
        return;
      }
      const still = frame.reducedMotion;
      const ring = clamp01(frame.age / BLOW_RING_SECONDS);
      const reach = still ? BLOW_STILL : BLOW_FROM + (BLOW_TO - BLOW_FROM) * ring;
      const ringLit = still ? 1 : 1 - ring ** 2;
      const spent = still ? 0 : frame.age / BLOW_SECONDS;
      const lit = 1 - spent ** 2;
      const thrown = BLOW_THROW * (still ? 1 : easeOut(spent));
      for (const hit of frame.hits) {
        if (hit.damage === 0) {
          continue;
        }
        const chest = chestOf(bodyOf(hit));
        if (ringLit > 0) {
          painter.lineStyle(2.4, tint, 0.9 * ringLit);
          painter.strokeCircle(chest.x, chest.y, reach);
        }
        for (const side of [-1, 1]) {
          bead(painter, { x: chest.x + side * thrown, y: chest.y }, BLOW_BEAD, lit);
        }
        painter.fillStyle(ETHER_CORE, 0.95 * lit);
        painter.fillCircle(chest.x, chest.y, BLOW_PIN);
      }
    },
    bounds: beatBounds,
  };
}

/** Glyph of Restoration's beat: the feet ring flashes out 22 px and the bloom opens for the heal. */
const RESTORATION_BEAT: ImpactArt = {
  life: () => BEAT_SECONDS,
  paintGround(painter, frame) {
    if (!beats(frame)) {
      return;
    }
    const t = frame.reducedMotion ? 1 : clamp01(frame.age / FLASH_SECONDS);
    if (t >= 1 && !frame.reducedMotion) {
      return;
    }
    const { body } = wearerOf(frame);
    const reach = (FLASH_RING / (body.radius * 1.25)) * (0.4 + 0.6 * easeOut(t));
    groundRing(painter, feetRing(body, reach), 1.1, frame.reducedMotion ? 0.6 : 1 - t);
  },
  paintAir(painter, frame) {
    if (!beats(frame)) {
      return;
    }
    const { body, hit } = wearerOf(frame);
    if (hit !== undefined && hit.healed > 0) {
      silverBloom(painter, chestOf(body), etherBloom(hit.healedFor), bloomBeat(frame));
    }
  },
  bounds: beatBounds,
  energyOnly: true,
};

// --- Energy Boon -----------------------------------------------------------------

/** A shallow arc from `from` to `to`, its middle `lift` px up, from `start` to `end` of its length. */
function arc(from: Point, to: Point, lift: number, start: number, end: number): Point[] {
  return Array.from({ length: 13 }, (_, i) => {
    const t = start + ((end - start) * i) / 12;
    return {
      x: from.x + (to.x - from.x) * t,
      y: from.y + (to.y - from.y) * t - Math.sin(t * Math.PI) * lift,
    };
  });
}

/**
 * Energy Boon's land: the thread from the caster's hand to the ally's chest,
 * held 300 ms and fading from the hand end; four beads into the ally's head
 * and six into the caster's, once. Cast on itself: no thread, seven beads.
 */
const BOON_LAND: ImpactArt = {
  life: () => BOON_SECONDS,
  paintGround() {
    // The thread runs between the chests.
  },
  paintAir(painter, frame) {
    if (frame.age >= (frame.reducedMotion ? STILL_FLASH : BOON_SECONDS)) {
      return;
    }
    const caster = casterOf(frame);
    const ally = frame.hits.find((hit) => !isCaster(frame, hit));
    const fall = fallOf(frame);
    const alpha = frame.reducedMotion ? 1 : 1 - clamp01((frame.age - THREAD_HOLD) / THREAD_HOLD);
    if (ally === undefined) {
      const self = caster ?? (frame.hits[0] === undefined ? undefined : bodyOf(frame.hits[0]));
      if (self !== undefined) {
        beadsIn(painter, columnFoot(self), BOON_SELF_BEADS, fall, alpha, frame.seed);
      }
      return;
    }
    const allyBody = bodyOf(ally);
    if (caster !== undefined && frame.caster !== undefined) {
      const gone = frame.reducedMotion ? 0 : clamp01((frame.age - THREAD_HOLD) / THREAD_HOLD);
      ribbon(
        painter,
        arc(frame.caster, chestOf(allyBody), THREAD_ARC, gone, 1),
        THREAD_WIDTH,
        1 - gone * 0.5,
      );
      beadsIn(painter, columnFoot(caster), BOON_CASTER_BEADS, fall, alpha, frame.seed + 1);
    }
    beadsIn(painter, columnFoot(allyBody), BOON_ALLY_BEADS, fall, alpha, frame.seed);
  },
  bounds: beatBounds,
  casterBounds: (hand) => ({
    left: hand.x - BOON_HAND_ACROSS,
    top: hand.y - BOON_HAND_UP,
    right: hand.x + BOON_HAND_ACROSS,
    bottom: hand.y + BOON_HAND_DOWN,
  }),
};

// --- Energy Blast ----------------------------------------------------------------

/** The surge from `from` to `to`: undulating as it settles, from `start` of its length to its head. */
function surgeLine(from: Point, to: Point, start: number, settle: number, seed: number): Point[] {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const length = Math.hypot(dx, dy) || 1;
  const normal = { x: -dy / length, y: dx / length };
  const phase = noise(seed, 960) * TURN;
  return Array.from({ length: 17 }, (_, i) => {
    const t = start + ((1 - start) * i) / 16;
    const wave = Math.sin(t * TURN * 1.5 + phase) * 3 * (1 - settle) * Math.sin(t * Math.PI);
    return { x: from.x + dx * t + normal.x * wave, y: from.y + dy * t + normal.y * wave };
  });
}

/** The burst on `chest` `t` of its 300 ms: silver on a red hem, six red-hemmed slivers flying out. */
function blastBurst(painter: SignaturePainter, chest: Point, t: number, seed: number): void {
  const grown = BURST * (0.4 + 0.6 * easeOut(t));
  const fade = 1 - t;
  painter.fillStyle(ETHER_HARM, 0.4 * fade);
  painter.fillCircle(chest.x, chest.y, grown);
  painter.fillStyle(ETHER_SILVER, 0.8 * fade);
  painter.fillCircle(chest.x, chest.y, grown * 0.6);
  painter.fillStyle(ETHER_CORE, 0.9 * fade);
  painter.fillCircle(chest.x, chest.y, grown * 0.25);
  for (let index = 0; index < SLIVERS; index += 1) {
    const angle = (index / SLIVERS) * TURN + noise(seed, 970 + index) * 0.5;
    const ux = Math.cos(angle);
    const uy = Math.sin(angle);
    const inner = grown * 0.5;
    const outer = grown;
    const base = { x: chest.x + ux * inner, y: chest.y + uy * inner };
    const tip = { x: chest.x + ux * outer, y: chest.y + uy * outer };
    const side = { x: -uy * 1.2, y: ux * 1.2 };
    painter.fillStyle(ETHER_HARM, 0.7 * fade);
    painter.fillTriangle(
      base.x + side.x * 1.5,
      base.y + side.y * 1.5,
      base.x - side.x * 1.5,
      base.y - side.y * 1.5,
      tip.x,
      tip.y,
    );
    painter.fillStyle(ETHER_SILVER, 0.95 * fade);
    painter.fillTriangle(
      base.x + side.x,
      base.y + side.y,
      base.x - side.x,
      base.y - side.y,
      tip.x,
      tip.y,
    );
  }
}

/**
 * Energy Blast's land: the surge from the caster's chest, its tail snapping
 * home behind its head, and the 12 px burst. Its width is the 50-Energy look,
 * whatever the damage: the frame counts events, not amounts.
 */
const BLAST_LAND: ImpactArt = {
  life: () => BLAST_SECONDS,
  paintGround() {
    // The surge and the burst are in the air.
  },
  paintAir(painter, frame) {
    if (frame.age >= (frame.reducedMotion ? STILL_FLASH : BLAST_SECONDS)) {
      return;
    }
    const t = frame.reducedMotion ? 0 : clamp01(frame.age / BLAST_SECONDS);
    const caster = casterOf(frame);
    for (const hit of frame.hits.filter((struck) => struck.damage > 0)) {
      const chest = chestOf(bodyOf(hit));
      if (caster !== undefined) {
        const snap = frame.reducedMotion ? 0 : clamp01(frame.age / SNAP_SECONDS);
        if (snap < 1) {
          ribbon(
            painter,
            surgeLine(chestOf(caster), chest, snap, snap, frame.seed),
            SURGE_WIDTH,
            1 - snap * 0.5,
          );
        }
      }
      blastBurst(painter, chest, frame.reducedMotion ? 0.3 : t, frame.seed);
    }
  },
  bounds(x, y) {
    const reach = ACTOR_RADIUS + BURST + 4;
    return { left: x - reach, top: y - reach * 3, right: x + reach, bottom: y + reach };
  },
};

// --- The eleven ------------------------------------------------------------------

/** Glyph of Lesser Energy: the glyph with six hollow rings; it sends no event, so it has no beat. */
export const GLYPH_OF_LESSER_ENERGY: SkillSignature = {
  cast: ETHER_CAST,
  onBody: glyph("hollow"),
};
/** Glyph of Energy (elite): the glyph with six full beads; no event, no beat. */
export const GLYPH_OF_ENERGY: SkillSignature = {
  cast: ETHER_CAST,
  onBody: glyph("bead"),
};
/** Glyph of Restoration: the glyph with six inward drops; a heal flashes the feet ring and blooms. */
export const GLYPH_OF_RESTORATION: SkillSignature = {
  cast: ETHER_CAST,
  onBody: glyph("drop"),
  impact: RESTORATION_BEAT,
};
/** Aura of Restoration: the plain sash; a spell beats it, one bead and the bloom. */
export const AURA_OF_RESTORATION: SkillSignature = {
  cast: ETHER_CAST,
  onBody: AURA_SASH,
  impact: sashBeat(BEATS.aura, true),
};
/** Ether Renewal (elite): beads strung on the sash, one per enchantment; three fall and the bloom opens. */
export const ETHER_RENEWAL: SkillSignature = {
  cast: ETHER_CAST,
  onBody: RENEWAL_SASH,
  impact: sashBeat(BEATS.renewal, true),
};
/** Master of Magic (elite): the crossed sash; four silver beads fall, no bloom. */
export const MASTER_OF_MAGIC: SkillSignature = {
  cast: ETHER_CAST,
  onBody: MASTER_SASH,
  impact: sashBeat(BEATS.master, false),
};
/** Elemental Attunement (elite): the travelling light; six beads fall, no bloom. */
export const ELEMENTAL_ATTUNEMENT: SkillSignature = {
  cast: ETHER_CAST,
  onBody: ATTUNEMENT_SASH,
  impact: sashBeat(BEATS.attunement, false),
};
/** Ether Prodigy (elite): the brass ring breaks into the chest; six beads always falling; the sash falls red. */
export const ETHER_PRODIGY: SkillSignature = {
  cast: PRODIGY_CAST,
  onBody: PRODIGY_SASH,
};
/** Ether Prism (elite): the facets fold up and stand still; at the end they become six beads. */
export const ETHER_PRISM: SkillSignature = {
  cast: ETHER_CAST,
  onBody: PRISM,
};
/** Energy Boon (elite): the thread to the ally, beads into both heads; the broad sash on both. */
export const ENERGY_BOON: SkillSignature = {
  cast: ETHER_CAST,
  onBody: BOON_SASH,
  impact: BOON_LAND,
};
/** Energy Blast: beads gather into the hand; the surge bursts red-hemmed on the foe. */
export const ENERGY_BLAST: SkillSignature = {
  cast: BLAST_CAST,
  impact: BLAST_LAND,
};

// --- The five glyphs of the second board -----------------------------------------

/** Glyph of Concentration: the sealed band. Like the four below it sends no event, so it has no beat. */
export const GLYPH_OF_CONCENTRATION: SkillSignature = {
  cast: ETHER_CAST,
  onBody: glyph("sealed"),
};
/** Glyph of Sacrifice: the outer ring open at the front, a bead on either end. */
export const GLYPH_OF_SACRIFICE: SkillSignature = {
  cast: ETHER_CAST,
  onBody: glyph("notched"),
};
/** Glyph of Renewal (elite): three rings, thinner inward. */
export const GLYPH_OF_RENEWAL: SkillSignature = {
  cast: ETHER_CAST,
  onBody: glyph("triple"),
};
/** Glyph of Essence: the floor inside the rings filled grey, the reserve poured out. */
export const GLYPH_OF_ESSENCE: SkillSignature = {
  cast: ETHER_CAST,
  onBody: glyph("poured"),
};
/** Glyph of Elemental Power: a cog of ten ticks that never counts down. */
export const GLYPH_OF_ELEMENTAL_POWER: SkillSignature = {
  cast: ETHER_CAST,
  onBody: glyph("ticked"),
};

// --- The four elements' attunements, and Second Wind -----------------------------

/** Fire Attunement: the sash with an ember light; four beads for a Fire spell, the light flaring. */
export const FIRE_ATTUNEMENT: SkillSignature = {
  cast: ETHER_CAST,
  onBody: FIRE_SASH,
  impact: sashBeat(BEATS.element, false),
};
/** Water Attunement: the same in teal, a pale core on the light. */
export const WATER_ATTUNEMENT: SkillSignature = {
  cast: ETHER_CAST,
  onBody: WATER_SASH,
  impact: sashBeat(BEATS.element, false),
};
/** Air Attunement: the same in violet. */
export const AIR_ATTUNEMENT: SkillSignature = {
  cast: ETHER_CAST,
  onBody: AIR_SASH,
  impact: sashBeat(BEATS.element, false),
};
/** Earth Attunement: the same in ochre. */
export const EARTH_ATTUNEMENT: SkillSignature = {
  cast: ETHER_CAST,
  onBody: EARTH_SASH,
  impact: sashBeat(BEATS.element, false),
};
/** Second Wind (elite): four beads into the head and the bloom; every sash worn lifts off the chest. */
export const SECOND_WIND: SkillSignature = {
  cast: ETHER_CAST,
  impact: releaseBeat(BEATS.secondWind),
};

// --- The three conjures ----------------------------------------------------------

/** Conjure Flame: the ribbon tied at the weapon hand, an ember hem; each fire blow flares it and rings its victim. */
export const CONJURE_FLAME: SkillSignature = {
  cast: ETHER_CAST,
  onBody: FLAME_TIE,
  impact: blow(ETHER_FIRE),
};
/** Conjure Frost: the same in teal, on cold blows. */
export const CONJURE_FROST: SkillSignature = {
  cast: ETHER_CAST,
  onBody: FROST_TIE,
  impact: blow(ETHER_WATER),
};
/** Conjure Lightning: the same in violet, on lightning blows. */
export const CONJURE_LIGHTNING: SkillSignature = {
  cast: ETHER_CAST,
  onBody: LIGHTNING_TIE,
  impact: blow(ETHER_AIR),
};

export const ETHER_SIGNATURES_SIGNATURES: SignatureTable = {
  // Energy Storage, the Ether family (#5386).
  "elementalist.glyph-of-lesser-energy": GLYPH_OF_LESSER_ENERGY,
  "elementalist.glyph-of-energy": GLYPH_OF_ENERGY,
  "elementalist.glyph-of-restoration": GLYPH_OF_RESTORATION,
  "elementalist.aura-of-restoration": AURA_OF_RESTORATION,
  "elementalist.ether-renewal": ETHER_RENEWAL,
  "elementalist.master-of-magic": MASTER_OF_MAGIC,
  "elementalist.elemental-attunement": ELEMENTAL_ATTUNEMENT,
  "elementalist.ether-prodigy": ETHER_PRODIGY,
  "elementalist.ether-prism": ETHER_PRISM,
  "elementalist.energy-boon": ENERGY_BOON,
  "elementalist.energy-blast": ENERGY_BLAST,
  // The five glyphs told apart by their rings (#6111).
  "elementalist.glyph-of-concentration": GLYPH_OF_CONCENTRATION,
  "elementalist.glyph-of-sacrifice": GLYPH_OF_SACRIFICE,
  "elementalist.glyph-of-renewal": GLYPH_OF_RENEWAL,
  "elementalist.glyph-of-essence": GLYPH_OF_ESSENCE,
  "elementalist.glyph-of-elemental-power": GLYPH_OF_ELEMENTAL_POWER,
  // The four elements' attunements, and Second Wind (#6121).
  "elementalist.fire-attunement": FIRE_ATTUNEMENT,
  "elementalist.water-attunement": WATER_ATTUNEMENT,
  "elementalist.air-attunement": AIR_ATTUNEMENT,
  "elementalist.earth-attunement": EARTH_ATTUNEMENT,
  "elementalist.second-wind": SECOND_WIND,
  // The three conjures (#6124).
  "elementalist.conjure-flame": CONJURE_FLAME,
  "elementalist.conjure-frost": CONJURE_FROST,
  "elementalist.conjure-lightning": CONJURE_LIGHTNING,
};
