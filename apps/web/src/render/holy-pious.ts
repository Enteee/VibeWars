/**
 * The Dervish's pious (epic #5273), as the asset-designer's study draws them
 * (docs/art/5273-holy-pious-study.md, #6012): what is left of Mysticism, on
 * looks other boards own. Light on steel means an enchantment paid for it.
 *
 * The three attacks are the scythe's reap (`steel-scythes.ts`). Mystic Sweep's
 * crescent has its outer edge in Holy's light while she is enchanted, Aura
 * Slicer's when that cracked armor. Banishing Strike has no weapon damage, so
 * its crescent is light alone, and on a minion or a spirit the judgement ray
 * lands at the feet as well.
 *
 * The two touches: Rending Touch has the scythe's grains off her with no
 * swing under them, then the light a foe lost going up off its far rim. Imbue
 * Health lights a wash in her that leaves as motes for the ally's chest, where
 * the Monk's answer blooms.
 *
 * The three stances are the Warrior's marks (`steel-stances.ts`), their lit
 * side in the Dervish's sand: Heart of Fury three teeth, Pious Fury two,
 * Pious Haste the stride, in Holy's light once an enchantment paid for the
 * run. The two Pious ones shed the grains as they are taken. Extend
 * Enchantments is a soft light held at the chest. The next prayer sends it
 * out into the rim, and with none it goes out where it is.
 */

import { ACTOR_RADIUS } from "./arena-snapshot.js";
import type { Box } from "./graphics-cull.js";
import { bloom } from "./holy-mend.js";
import {
  HOLY_CORE,
  HOLY_EDGE,
  HOLY_LIGHT,
  holyRay,
  mote,
  RAY_HEIGHT,
  rayBeat,
} from "./holy-strikes.js";
import { answerBloom } from "./holy-worn.js";
import { paintWash } from "./holy-zeals.js";
import { boundsAround, capped, clamp01, none, STILL_FLASH } from "./signature-kit.js";
import type {
  ImpactArt,
  ImpactFrame,
  ImpactHit,
  OnBodyArt,
  OnBodyFrame,
  Point,
  SignaturePainter,
  SignatureTable,
} from "./skill-signatures.js";
import { struck } from "./steel-blows.js";
import { bodiesOf, paintRelease, reapImpact, RELEASE_OUT, releaseTravel } from "./steel-scythes.js";
import { FADE_SECONDS, steelStance } from "./steel-stances.js";
import { CASTER_TALL, chestAt, lerpPoint, stroke } from "./steel-vocab.js";

// Holy, the pious: the attacks (G1).

/** How wide the ray on a summoned body is, px: Banish's. */
const BANISH_WIDTH = 6;

/** Whether she wore an enchantment as she swung: Mystic Sweep's second bonus. */
const enchanted = (frame: ImpactFrame): boolean => frame.casterEnchantments > 0;
/** Whether the strike cracked armor, which Aura Slicer does only when she is enchanted. */
const cracked = (frame: ImpactFrame): boolean =>
  frame.hits.some((hit) => hit.applied.includes("cracked-armor"));

/** `box`, tall enough to hold a ray falling on `at`. */
function underRay(box: Box, at: Point): Box {
  return { ...box, top: Math.min(box.top, at.y - RAY_HEIGHT) };
}

/** Banishing Strike's: the crescent of light, and the ray at the feet of each summoned body it struck. */
function banishingImpact(): ImpactArt {
  const reap = reapImpact({ light: true });
  return {
    ...reap,
    paintGround(painter, frame) {
      if (frame.reducedMotion && frame.age >= STILL_FLASH) {
        return;
      }
      for (const hit of struck(frame)) {
        if (hit.summoned) {
          holyRay(painter, hit.at, BANISH_WIDTH, RAY_HEIGHT, rayBeat(frame));
        }
      }
    },
    bounds: (x, y, radius) => underRay(reap.bounds(x, y, radius), { x, y }),
    hitBounds: (at) => underRay(reap.hitBounds?.(at) ?? reap.bounds(at.x, at.y, 0), at),
  };
}

// Holy, the pious: the touches (G2).

/** How far round the Dervish's hand the grains, the wash and a mote's first steps reach, px. */
const HAND_REACH = 4 * ACTOR_RADIUS;

function handBounds(hand: Point): Box {
  return {
    left: hand.x - HAND_REACH,
    top: hand.y - HAND_REACH,
    right: hand.x + HAND_REACH,
    bottom: hand.y + HAND_REACH,
  };
}

/** The share of the release the grains are whole for, as no reap outlasts them. */
const GRAINS_WHOLE = 0.7;

/** The scythe's release with no swing under it: her grains alone, when the skill took an enchantment off her. */
export const GRAINS_ALONE: ImpactArt = {
  takes: (strike) => strike.casterRemoved.length > 0,
  life: () => RELEASE_OUT,
  paintGround: none,
  paintAir(painter, frame) {
    if (frame.casterRemoved.length === 0 || frame.casterFeet === undefined) {
      return;
    }
    const travel = releaseTravel(frame.age, frame.reducedMotion);
    const alpha = frame.reducedMotion ? 1 : clamp01((1 - travel) / (1 - GRAINS_WHOLE));
    paintRelease(painter, frame.casterFeet, bodiesOf(frame), travel, alpha);
  },
  bounds: boundsAround,
  casterBounds: handBounds,
  casterRemovedOnly: true,
};

/** The taken light: when it starts and is gone, s, after her own loss; its points, its half-span, rad, and its lift, radii. */
const TAKEN_FROM = 0.1;
const TAKEN_UNTIL = 0.3;
const TAKEN_POINTS = 13;
const TAKEN_HALF = 0.7;
const TAKEN_LIFT = 0.35;

/** The light `hit` lost, going up off its rim on the side away from the Dervish. */
function takenLight(painter: SignaturePainter, frame: ImpactFrame, hit: ImpactHit): void {
  const still = frame.reducedMotion;
  if (!still && (frame.age < TAKEN_FROM || frame.age >= TAKEN_UNTIL)) {
    return;
  }
  const k = still ? 0 : (frame.age - TAKEN_FROM) / (TAKEN_UNTIL - TAKEN_FROM);
  const alpha = still ? 1 - clamp01(frame.age / STILL_FLASH) : 1;
  const chest = chestAt(hit.at, hit.tall);
  const feet = frame.casterFeet;
  // With her unseen it goes off the top.
  const away = feet === undefined ? -Math.PI / 2 : Math.atan2(hit.at.y - feet.y, hit.at.x - feet.x);
  const arc = Array.from({ length: TAKEN_POINTS }, (_, index) => {
    const angle = away + TAKEN_HALF * ((2 * index) / (TAKEN_POINTS - 1) - 1);
    return {
      x: chest.x + Math.cos(angle) * (ACTOR_RADIUS - 1),
      y: chest.y + Math.sin(angle) * (ACTOR_RADIUS - 1) - TAKEN_LIFT * ACTOR_RADIUS * k,
    };
  });
  stroke(painter, arc, 3.4, HOLY_EDGE, 0.6 * (1 - k) * alpha);
  stroke(painter, arc, 2.2, HOLY_LIGHT, 0.95 * (1 - 0.7 * k) * alpha);
  stroke(painter, arc, 0.8, HOLY_CORE, (1 - 0.7 * k) * alpha);
}

/** Rending Touch's: her grains, then the light of each foe that lost an enchantment with her. */
const RENDING_IMPACT: ImpactArt = {
  ...GRAINS_ALONE,
  paintAir(painter, frame) {
    GRAINS_ALONE.paintAir(painter, frame);
    for (const hit of frame.hits) {
      if (hit.removedEnchantments > 0) {
        takenLight(painter, frame, hit);
      }
    }
  },
};

/** The gift's motes: how many, how far each is behind the one before, a share of the way, and their radii. */
const GIFT_MOTES = 7;
const GIFT_BEHIND = 0.09;
const GIFT_MOTE = 1.7;
const GIFT_THIN = 0.12;
/** How far the way across bows up, px. */
const GIFT_LIFT = 5;
/** When the first mote leaves her and reaches the ally, s; the last leaves `GIFT_LEFT` later than the first. */
const GIFT_FROM = 0.1;
const GIFT_TO = 0.55;
const GIFT_LEFT = (GIFT_MOTES - 1) * GIFT_BEHIND * (GIFT_TO - GIFT_FROM);
/** When the bloom opens at the ally, and when the gift is over, s. */
const BLOOM_AT = 0.45;
const GIFT_SECONDS = 1;

/** The wash lit in her: grown in from the rim as the first mote leaves, out with the last. */
function wash(painter: SignaturePainter, frame: ImpactFrame, feet: Point): void {
  const left = clamp01((frame.age - GIFT_FROM) / GIFT_LEFT);
  const [grown, lit] = frame.reducedMotion ? [1, 1] : [clamp01(frame.age / GIFT_FROM), 1 - left];
  if (lit > 0) {
    paintWash(painter, { at: feet, radius: ACTOR_RADIUS }, grown, lit);
  }
}

/** The seven motes from her chest to the ally's, in a file on a low arc; one that arrives goes into the bloom. */
function giftMotes(painter: SignaturePainter, age: number, from: Point, to: Point): void {
  const head = (age - GIFT_FROM) / (GIFT_TO - GIFT_FROM);
  for (let index = 0; index < GIFT_MOTES; index += 1) {
    const k = head - index * GIFT_BEHIND;
    if (k < 0 || k > 1) continue;
    const p = lerpPoint(from, to, k);
    const at = { x: p.x, y: p.y - GIFT_LIFT * Math.sin(Math.PI * k) };
    mote(painter, at, GIFT_MOTE - GIFT_THIN * index, 1);
  }
}

/**
 * Imbue Health's: the light out of her body into the ally's. Not `capped`: it
 * crosses from one body to another, and lies over neither for `AIR_CAP`.
 */
const IMBUE_IMPACT: ImpactArt = {
  life: () => GIFT_SECONDS,
  paintGround: none,
  paintAir(painter, frame) {
    const still = frame.reducedMotion;
    if (still && frame.age >= STILL_FLASH) {
      return;
    }
    const feet = frame.casterFeet;
    if (feet !== undefined) {
      wash(painter, frame, feet);
    }
    const beat = still ? 1 : 2 * clamp01((frame.age - BLOOM_AT) / (GIFT_SECONDS - BLOOM_AT));
    for (const hit of frame.hits) {
      const chest = chestAt(hit.at, hit.tall);
      bloom(painter, chest, beat, 1, answerBloom(hit.healedFor));
      if (feet !== undefined && !still) {
        giftMotes(painter, frame.age, chestAt(feet, CASTER_TALL), chest);
      }
    }
  },
  bounds: boundsAround,
  casterBounds: handBounds,
  emptyTarget: true,
};

// Holy, the pious: the stances and the charge (G3).

/** The lit side of a Dervish's stance: the sand of her accent (`character/accents.ts`). */
export const SAND_EDGE = 0xe0a040;

const HASTE = steelStance({ stride: true, edge: SAND_EDGE, elite: false });
const HASTE_RUN = steelStance({ stride: true, edge: HOLY_LIGHT, elite: false });
const hasteOf = (frame: OnBodyFrame): OnBodyArt =>
  frame.statusId === "pious-haste-run" ? HASTE_RUN : HASTE;

/** Pious Haste's: the stride in sand, and in light for the run an enchantment paid for. */
const PIOUS_HASTE: OnBodyArt = {
  paintUnder: none,
  paintOver(painter, frame) {
    hasteOf(frame).paintOver(painter, frame);
  },
  bounds: (x, y, tall, radius) => HASTE.bounds(x, y, tall, radius),
  end: {
    seconds: FADE_SECONDS,
    paint(painter, frame, t) {
      hasteOf(frame).end?.paint(painter, frame, t);
    },
  },
};

/** The held light: its radius, u, the discs it is laid in, a share of that, and each one's alpha. */
export const HELD_RADIUS = 5.5;
const HELD_DISCS = [1, 0.8, 0.6, 0.4] as const;
const HELD_ALPHA = 0.3;
/** How long it opens for, and how long it takes to go, s. */
const HELD_OPENS = 0.2;
const HELD_GOES = 0.3;

/** The held light round `at`, `grown` of its size. */
function heldLight(painter: SignaturePainter, at: Point, grown: number, alpha: number): void {
  for (const share of HELD_DISCS) {
    painter.fillStyle(HOLY_LIGHT, HELD_ALPHA * alpha);
    painter.fillCircle(at.x, at.y, HELD_RADIUS * share * grown);
  }
}

/** Extend Enchantments': the light held at the chest; the next prayer's cast sends it out into the rim. */
const HELD_LIGHT: OnBodyArt = {
  paintUnder: none,
  paintOver(painter, frame) {
    const whole = frame.reducedMotion || frame.startedAt === null;
    const grown = whole ? 1 : clamp01((frame.clock - frame.startedAt) / HELD_OPENS);
    if (grown > 0) {
      heldLight(painter, chestAt(frame.at, frame.tall), grown, 1);
    }
  },
  bounds(x, y, tall, radius) {
    const chest = chestAt({ x, y }, tall);
    return {
      left: x - radius,
      top: Math.min(chest.y - HELD_RADIUS, y - radius),
      right: x + radius,
      bottom: y + radius,
    };
  },
  end: {
    seconds: HELD_GOES,
    paint(painter, frame, t) {
      const chest = chestAt(frame.at, frame.tall);
      heldLight(painter, chest, 1, 1 - t);
      if (frame.spentBy === null || frame.reducedMotion) {
        return;
      }
      const centre = lerpPoint(chest, frame.at, t);
      const radius = HELD_RADIUS + (frame.radius - 1 - HELD_RADIUS) * t;
      painter.lineStyle(3, HOLY_LIGHT, 0.35 * (1 - t / 2));
      painter.strokeCircle(centre.x, centre.y, radius);
      painter.lineStyle(1.4, HOLY_LIGHT, 0.8 * (1 - t / 2));
      painter.strokeCircle(centre.x, centre.y, radius);
    },
  },
};

export const HOLY_PIOUS_SIGNATURES: SignatureTable = {
  // Mysticism, the attacks (G1).
  "dervish.mystic-sweep": capped({ impact: reapImpact({ lit: enchanted }) }),
  "dervish.banishing-strike": capped({ impact: banishingImpact() }),
  "dervish.aura-slicer": capped({ impact: reapImpact({ lit: cracked }) }),
  // Mysticism, the touches (G2).
  "dervish.rending-touch": capped({ impact: RENDING_IMPACT }),
  "dervish.imbue-health": { impact: IMBUE_IMPACT },
  // Mysticism, the stances and the charge (G3).
  "dervish.heart-of-fury": {
    onBody: steelStance({ teeth: "tooth", edge: SAND_EDGE, elite: false }),
  },
  "dervish.pious-haste": capped({ onBody: PIOUS_HASTE, impact: GRAINS_ALONE }),
  "dervish.pious-fury": capped({
    onBody: steelStance({ teeth: "tooth", count: 2, edge: SAND_EDGE, elite: false }),
    impact: GRAINS_ALONE,
  }),
  "dervish.extend-enchantments": { onBody: HELD_LIGHT },
};
