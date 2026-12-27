/**
 * Domination Magic's strikes (#5350, ADR-0070), Mesmer slice 1 of #5273
 * and the first of the Arcane family: the mind broken from inside. No
 * Mesmer spell travels, so each strike has the study's four beats in the
 * instant: a glint at the caster's hand (or a seal, for a signet), a
 * straight thread to the foe's head, a pane of glass forming round that
 * head and cracking, and the shatter, its shards flying out and falling
 * as a little dust at the feet. Nothing burns, nothing blasts the ground.
 * The shapes are in `arcane-vocab.ts`; the study is #5349
 * (`docs/art/5273-arcane-domination-study.md`).
 *
 * A strike reads only its frame. The frame tells an interrupt, lost Energy
 * and a removed enchantment or hex, but only Shatter Storm (#6103) reads
 * one, the enchantments it took; each other skill has one look. Shatter Hex
 * and Hex-Eater Vortex are cast on an ally who is not among the hits, so
 * they centre on the strike's point, the first foe they struck.
 *
 * Every look is pure: the same frame paints the same shapes. Under reduced
 * motion each holds its impact: the pane whole with its cracks, the shards
 * hanging where they burst, the motes in their column, the thread drawn.
 */

import { AREA_IN_THE_AREA, AREA_NEARBY } from "@vibewars/game-core";
import {
  ARCANE_GLASS,
  ARCANE_PANE,
  ARCANE_PLUM,
  along,
  arcaneMotes,
  cracks,
  echo,
  glassPane,
  glyphRing,
  handRing,
  hexPane,
  mindThread,
  moteBurn,
  paneShatter,
  sag,
  seal,
  shard,
  shardDust,
  shatterFlash,
  shoutPanes,
  snap,
} from "./arcane-vocab.js";
import type { Box } from "./graphics-cull.js";
import { toll, TOLL_MOST, TOLL_SECONDS, tollBounds } from "./holy-vow.js";
import { noise } from "./meteor-shower.js";
import {
  AIR_CAP,
  capped,
  chestOf,
  clamp01,
  easeOut,
  headOf,
  STILL_FLASH,
} from "./signature-kit.js";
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

/** How long a strike plays, s: the dust outlasts the shards a little. */
const STRIKE_LIFE = 0.6;
/** How long the hand's glint shows, s. */
const GLINT = 0.15;
/** How long the thread takes to draw on, holds, and fades, s. */
const THREAD_DRAW = 0.08;
const THREAD_HOLD = 0.15;
const THREAD_FADE = 0.1;
/** How long a pane takes to form, and until it has cracked, s. */
const PANE_FORM = 0.1;
const PANE_CRACKED = 0.2;
/** When a pane shatters, how long its shards fly, and when they start to fade, s. */
const SHATTER_AT = 0.18;
const SHATTER_SECONDS = 0.4;
const SHATTER_FADE = 0.4;
/** When every late shard has faded, s: the engine cuts the strike off at its life, whatever the delays. */
const FADE_END = STRIKE_LIFE - 0.02;
/** How long a flight's shards take to fade once they land, s. */
const SHARDS_FADE = 0.1;
/** When the dust settles, s. */
const DUST_AT = 0.22;
/** A pane's beat once cracked, and how cracked it holds under reduced motion. */
const CRACKED = 1.6;
const STILL_CRACK = 1.3;
/** A body's radius for its feet's dust, px. */
const BODY = 14;
/** Each glyph ring's width, px. */
const GLYPH_RING = 15;
/** The motes Energy Burn draws out of the head: the study's ten. */
const MOTES = 10;
/** The #3191 enchantment ring's brass, which Shatter Enchantment lifts off the feet. */
const BRASS = 0xe8c27a;

/** `frame`'s age with its four beats' origin. */
const ageOf = (frame: ImpactFrame, delay = 0): number => frame.age - delay;

/** The hand's glint: bright as it lands, gone by `GLINT`. */
function glint(frame: ImpactFrame): number {
  return frame.reducedMotion ? 1 : 1 - clamp01(frame.age / GLINT);
}

/** The thread's reach, drawing on from the hand, and its fade. */
function threadOf(frame: ImpactFrame): { reach: number; alpha: number } {
  if (frame.reducedMotion) {
    return { reach: 1, alpha: 1 };
  }
  return {
    reach: clamp01(frame.age / THREAD_DRAW),
    alpha: 1 - clamp01((frame.age - THREAD_HOLD) / THREAD_FADE),
  };
}

/** A pane's beat `delay` s in: forming to 1, cracking to `crack`; 0 once it has shattered. */
function paneBeat(frame: ImpactFrame, delay = 0, crack = CRACKED): number {
  if (frame.reducedMotion) {
    return STILL_CRACK;
  }
  const age = ageOf(frame, delay);
  if (age < 0 || age >= PANE_CRACKED) {
    return 0;
  }
  return age < PANE_FORM
    ? 0.1 + (0.9 * age) / PANE_FORM
    : 1 + ((crack - 1) * (age - PANE_FORM)) / (PANE_CRACKED - PANE_FORM);
}

/** A shatter's beat `delay` s in, and how faded it is: hanging at 1 under reduced motion. */
function shatterOf(frame: ImpactFrame, delay = 0): { k: number; alpha: number } {
  if (frame.reducedMotion) {
    return { k: 1, alpha: 1 };
  }
  const age = ageOf(frame, delay + SHATTER_AT);
  if (age < 0) {
    return { k: 0, alpha: 0 };
  }
  // A late starter flies faster, and every shatter fades on the strike's own clock, ending by FADE_END.
  const flight = Math.max(SHARDS_FADE, Math.min(SHATTER_SECONDS, FADE_END - delay - SHATTER_AT));
  return {
    k: 0.15 + 1.45 * easeOut(clamp01(age / flight)),
    alpha: 1 - clamp01((frame.age - SHATTER_FADE) / (FADE_END - SHATTER_FADE)),
  };
}

/** How the dust at the feet shows: from `DUST_AT` to the strike's end; held still under reduced motion. */
function dustOf(frame: ImpactFrame): number {
  if (frame.reducedMotion) {
    return 0.8;
  }
  return frame.age < DUST_AT ? 0 : 1 - clamp01((frame.age - DUST_AT) / (STRIKE_LIFE - DUST_AT));
}

/** A foe's hand, where a cast glows: at its chest, a step toward the caster. */
export function handOf(frame: ImpactFrame, hit: ImpactHit): Point {
  const toward = frame.casterFeet ?? { x: hit.at.x - 1, y: hit.at.y };
  const length = Math.max(1e-6, Math.hypot(toward.x - hit.at.x, toward.y - hit.at.y));
  return {
    x: hit.at.x + ((toward.x - hit.at.x) / length) * 10,
    y: hit.at.y - hit.tall * 0.55 + ((toward.y - hit.at.y) / length) * 4,
  };
}

/** The snap on a foe's hand: pink while it lands, then grey half a beat. */
export function snapOn(painter: SignaturePainter, frame: ImpactFrame, hit: ImpactHit): void {
  const age = frame.reducedMotion ? 0 : frame.age;
  if (age < 0.3) {
    snap(painter, handOf(frame, hit), 1);
  } else {
    snap(painter, handOf(frame, hit), 1 - clamp01((age - 0.3) / 0.15), true);
  }
}

/** How a strike is cast: a ring at the hand, a seal, or a seal that stays, spent. */
type Cast = "hand" | "seal" | "spent";

/** One Domination strike: its cast, where its thread runs, and what it does over and under the bodies. */
interface Look {
  readonly cast: Cast;
  /** Where on the first body the thread ends: its head unless told. */
  readonly aim?: (hit: ImpactHit) => Point;
  readonly air: (
    painter: SignaturePainter,
    frame: ImpactFrame,
    target: ImpactHit,
    others: readonly ImpactHit[],
  ) => void;
  readonly ground: (
    painter: SignaturePainter,
    frame: ImpactFrame,
    target: ImpactHit,
    others: readonly ImpactHit[],
  ) => void;
}

/** A strike's box: its nearby radius round its point, the heads and motes over it. */
function arcaneBounds(x: number, y: number, radius: number): Box {
  const reach = Math.max(radius, AREA_NEARBY) + 30;
  return { left: x - reach, top: y - reach - 50, right: x + reach, bottom: y + reach };
}

/** The cast at the caster: the glint in a glyph ring, or a signet's seal at the hand. */
function paintCast(painter: SignaturePainter, frame: ImpactFrame, cast: Cast): void {
  const hand = frame.caster;
  if (hand === undefined) {
    return;
  }
  if (cast === "hand") {
    handRing(painter, hand, glint(frame));
    return;
  }
  if (cast === "spent" && (frame.reducedMotion || frame.age >= GLINT)) {
    // Unnatural Signet disabled its caster's skills: the seal stays, grey.
    seal(painter, hand, 9, frame.reducedMotion ? 1 : 1 - clamp01((frame.age - 0.4) / 0.18), true);
    return;
  }
  seal(painter, hand, 9, frame.reducedMotion ? 1 : 1 - clamp01((frame.age - 0.1) / 0.2));
}

/** The strike `look` with its cast and its thread to the first body. */
function strikeArt(look: Look): ImpactArt {
  return {
    life: () => STRIKE_LIFE,
    paintGround(painter, frame) {
      const [target, ...others] = frame.hits;
      if (target !== undefined) {
        look.ground(painter, frame, target, others);
      }
    },
    paintAir(painter, frame) {
      const [target, ...others] = frame.hits;
      if (target === undefined) {
        return;
      }
      paintCast(painter, frame, look.cast);
      const hand = frame.caster;
      if (hand !== undefined) {
        const { reach, alpha } = threadOf(frame);
        mindThread(painter, hand, (look.aim ?? headOf)(target), reach, alpha);
      }
      look.air(painter, frame, target, others);
    },
    bounds: arcaneBounds,
  };
}

/** A strike whose whole look is `look`, its air art held to the over-body cap. */
function domination(look: Look): SkillSignature {
  return capped({ impact: strikeArt(look) });
}

/** A body's feet, where its dust settles: the south rim. */
function feetOf(hit: ImpactHit): Point {
  return { x: hit.at.x, y: hit.at.y + BODY * 0.3 };
}

/** Dust under the first body. */
function dustUnder(radius: number) {
  return (painter: SignaturePainter, frame: ImpactFrame, target: ImpactHit): void => {
    shardDust(painter, feetOf(target), radius, dustOf(frame), frame.seed);
  };
}

/** Nothing on the ground. */
function bare(): void {
  // A strike that never shatters leaves nothing at the feet.
}

/** The pane and its shatter at a head, `delay` s in. */
function shatterAt(
  painter: SignaturePainter,
  frame: ImpactFrame,
  head: Point,
  pane: number,
  reach: number,
  count: number,
  delay = 0,
  seed = frame.seed,
  crack = CRACKED,
): void {
  glassPane(painter, head, pane, paneBeat(frame, delay, crack), 1, seed);
  const { k, alpha } = shatterOf(frame, delay);
  paneShatter(painter, head, reach, count, k, alpha, seed);
}

/** A crack at a splashed head: a small pane, already cracking, that shatters into a few shards. */
function crackAt(
  painter: SignaturePainter,
  frame: ImpactFrame,
  hit: ImpactHit,
  delay: number,
): void {
  const head = headOf(hit);
  const seed = frame.seed + Math.round(hit.at.x * 7 + hit.at.y * 13);
  shatterAt(painter, frame, head, 12, 10, 5, delay, seed);
}

/** The echo from the first body to every other, stepping out once the pane has cracked. */
function echoTo(
  painter: SignaturePainter,
  frame: ImpactFrame,
  target: ImpactHit,
  others: readonly ImpactHit[],
): void {
  if (others.length === 0) {
    return;
  }
  const k = frame.reducedMotion ? 0.8 : clamp01((frame.age - PANE_FORM) / 0.25) * 1.25;
  const alpha = frame.reducedMotion ? 1 : 1 - clamp01((frame.age - 0.35) / 0.2);
  echo(
    painter,
    target.at,
    target.tall,
    others.map((other) => other.at),
    k,
    alpha,
  );
}

/** How far `hit` stands from `from`, px. */
function distance(from: Point, hit: ImpactHit): number {
  return Math.hypot(hit.at.x - from.x, hit.at.y - from.y);
}

// --- Power Spike and Signet of Disruption --------------------------------

/** Power Spike's spike: a sliver of glass driven down into the head, pink along one edge. */
function spike(painter: SignaturePainter, frame: ImpactFrame, head: Point): void {
  const t = frame.reducedMotion ? 1 : clamp01(frame.age / PANE_FORM);
  if (!frame.reducedMotion && frame.age > PANE_CRACKED) {
    return;
  }
  const tip = { x: head.x + 1, y: head.y - 16 + 14 * easeOut(t) };
  shard(painter, { x: tip.x - 3, y: tip.y - 14 }, Math.atan2(14, 3), 14, 1);
}

/** Power Spike (#5350): a spike into the head, which snaps; a big pane and its big shatter. */
export const POWER_SPIKE: SkillSignature = domination({
  cast: "hand",
  air(painter, frame, target) {
    const head = headOf(target);
    snapOn(painter, frame, target);
    spike(painter, frame, head);
    shatterAt(painter, frame, head, 24, 26, 12);
  },
  ground: dustUnder(14),
});

/** Signet of Disruption (#5350): Power Spike's snap from a seal, with a seal at the head for the spike. */
export const SIGNET_OF_DISRUPTION: SkillSignature = domination({
  cast: "seal",
  air(painter, frame, target) {
    const head = headOf(target);
    snapOn(painter, frame, target);
    stamp(painter, frame, head, 12);
    shatterAt(painter, frame, head, 18, 18, 9);
  },
  ground: dustUnder(11),
});

/** A seal stamped at a head: it grows in and cracks as the pane does. */
function stamp(
  painter: SignaturePainter,
  frame: ImpactFrame,
  head: Point,
  size: number,
  seed = frame.seed,
): void {
  const k = paneBeat(frame);
  if (k <= 0) {
    return;
  }
  seal(painter, head, size * (0.4 + 0.6 * Math.min(1, k)), 1);
  if (k > 1) {
    cracks(painter, head, size / 2, size / 2, Math.min(5, 2 + Math.floor((k - 1) * 8)), seed, 1);
  }
}

// --- Shatter Enchantment --------------------------------------------------

/** Shatter Enchantment's ring: lifting off the feet and up the body as a shell, cracking, beat `k`. */
export function liftedRing(
  painter: SignaturePainter,
  frame: ImpactFrame,
  hit: ImpactHit,
  k: number,
): void {
  if (k <= 0) {
    return;
  }
  const rise = Math.min(1, k) * hit.tall * 0.55;
  const at = { x: hit.at.x, y: feetOf(hit).y - rise };
  const ring = ellipse(at, BODY * 1.3, 0.5);
  painter.lineStyle(3.4, ARCANE_PLUM, 0.85);
  painter.strokePoints(ring, true);
  painter.lineStyle(2, BRASS, 0.9);
  painter.strokePoints(ring, true);
  glassPane(painter, { x: at.x, y: at.y - hit.tall * 0.2 }, 22, k, 0.7, frame.seed);
}

/** The point of `hit`'s ring, `k` lifted as `liftedRing` draws it, nearest `toward` (#5455). */
export function ringPointOf(hit: ImpactHit, k: number, toward: Point): Point {
  const rise = Math.min(1, Math.max(0, k)) * hit.tall * 0.55;
  const at = { x: hit.at.x, y: feetOf(hit).y - rise };
  const angle = Math.atan2((toward.y - at.y) / 0.5, toward.x - at.x);
  return {
    x: at.x + Math.cos(angle) * BODY * 1.3,
    y: at.y + Math.sin(angle) * BODY * 1.3 * 0.5,
  };
}

/** Shatter Enchantment (#5350): the thread to the feet; the ring there lifts as a shell and bursts. */
export const SHATTER_ENCHANTMENT: SkillSignature = domination({
  cast: "hand",
  aim: (hit) => feetOf(hit),
  air(painter, frame, target) {
    liftedRing(painter, frame, target, paneBeat(frame));
    const chest = { x: target.at.x, y: target.at.y - target.tall * 0.55 };
    const { k, alpha } = shatterOf(frame);
    paneShatter(painter, chest, 20, 12, k, alpha, frame.seed);
  },
  ground: dustUnder(20),
});

// --- Shatter Storm ---------------------------------------------------------

/** The most shells it bursts: past four the storm is already a storm. */
const STORM_MOST = 4;
/** How long after each shell the next bursts, s, and how much higher up the body, a share of its height. */
const STORM_STEP = 0.08;
const STORM_CLIMB = 0.15;

/** The enchantments the storm took off its foe: 0 for a bare one. */
function strippedBy(frame: ImpactFrame): number {
  return frame.hits[0]?.removedEnchantments ?? 0;
}

/** The ticks it tolls: one per enchantment its recharge was lengthened for. */
function tollOf(frame: ImpactFrame): number {
  return frame.lengthened ? Math.min(strippedBy(frame), TOLL_MOST) : 0;
}

/** The storm at the foe: the ring lifts and cracks, then a shell bursts per enchantment, chest to head. */
const STORM = strikeArt({
  cast: "hand",
  aim: (hit) => feetOf(hit),
  air(painter, frame, target) {
    liftedRing(painter, frame, target, paneBeat(frame));
    const chest = chestOf(target);
    const head = headOf(target);
    for (let index = 0; index < Math.min(strippedBy(frame), STORM_MOST); index += 1) {
      const y = Math.max(head.y, chest.y - target.tall * STORM_CLIMB * index);
      const { k, alpha } = shatterOf(frame, index * STORM_STEP);
      paneShatter(painter, { x: chest.x, y }, 20, 12 - 2 * index, k, alpha, frame.seed + index);
    }
  },
  ground(painter, frame, target) {
    // A bare foe burst nothing, and the toll outlives the dust, which reduced motion holds still.
    if (strippedBy(frame) > 0 && frame.age < STRIKE_LIFE) {
      dustUnder(20)(painter, frame, target);
    }
  },
});

/**
 * Shatter Storm (#6103): Shatter Enchantment's shell, bursting once per
 * enchantment it took, and Withdraw Hexes' toll at the Mesmer's hand in
 * glass, one tick for each. A bare foe (`emptyTarget`) gets the lift and
 * the crack alone. The toll outlasts the over-body cap, so only the storm
 * is held to it.
 */
export const SHATTER_STORM: SkillSignature = {
  impact: {
    ...STORM,
    life: (frame) => Math.max(STRIKE_LIFE, tollOf(frame) * TOLL_SECONDS),
    paintAir(painter, frame) {
      if (frame.age < (frame.reducedMotion ? STILL_FLASH : AIR_CAP)) {
        STORM.paintAir(painter, frame);
      }
      if (frame.caster !== undefined) {
        toll(painter, frame.caster, tollOf(frame), frame.age, frame.reducedMotion, {
          line: ARCANE_PANE,
          core: ARCANE_GLASS,
        });
      }
    },
    casterBounds: tollBounds,
    removalHits: true,
    emptyTarget: true,
  },
};

// --- Energy Burn and Energy Surge -----------------------------------------

/** The burn at a head: the glyph ring, the motes rising, burning, and a small pane cracking. */
function energyBurn(
  painter: SignaturePainter,
  frame: ImpactFrame,
  hit: ImpactHit,
  count: number,
  ring = 1,
): void {
  const head = headOf(hit);
  const seed = frame.seed + Math.round(hit.at.x * 7 + hit.at.y * 13);
  const ringK = frame.reducedMotion ? 1 : clamp01(frame.age / PANE_FORM);
  const ringAlpha = frame.reducedMotion ? 1 : 1 - clamp01((frame.age - 0.3) / 0.15);
  const phase = frame.reducedMotion ? 0 : frame.age * 3;
  glyphRing(painter, head, GLYPH_RING, ringK, ring * ringAlpha, phase);
  if (!frame.reducedMotion && frame.age < 0.15) {
    arcaneMotes(painter, head, count, frame.age / 0.15, 1, seed);
  } else {
    const burnt = frame.reducedMotion ? 1 : 1 - clamp01((frame.age - 0.3) / 0.25);
    moteBurn(painter, head, count, burnt, seed);
  }
  shatterAt(painter, frame, head, 16, 14, 6, 0, seed);
}

/** Energy Burn (#5350): ten motes out of the head that burn into pink sparks; a small pane cracks. */
export const ENERGY_BURN: SkillSignature = domination({
  cast: "hand",
  air(painter, frame, target) {
    energyBurn(painter, frame, target, MOTES);
  },
  ground: dustUnder(10),
});

/** How long Energy Surge's ring takes to burst out to the nearby radius, s. */
const SURGE_SECONDS = 0.25;

/** The surge's ring, px from the head, and its fade: out to the nearby radius from the shatter. */
function surgeOf(frame: ImpactFrame): { radius: number; alpha: number } {
  if (frame.reducedMotion) {
    return { radius: AREA_NEARBY * 0.7, alpha: 1 };
  }
  const t = clamp01((frame.age - SHATTER_AT) / SURGE_SECONDS);
  return {
    radius: frame.age < SHATTER_AT ? 0 : AREA_NEARBY * easeOut(t),
    alpha: 1 - clamp01((frame.age - SHATTER_AT - SURGE_SECONDS * 0.6) / 0.15),
  };
}

/**
 * Energy Surge (#5350), elite: Energy Burn's look on the foe, then a ring
 * of panes bursting out to the nearby radius, and a spray of shards at each
 * other foe it reaches. The biggest strike of the slice.
 */
export const ENERGY_SURGE: SkillSignature = domination({
  cast: "hand",
  air(painter, frame, target, others) {
    energyBurn(painter, frame, target, MOTES);
    const head = headOf(target);
    const { radius, alpha } = surgeOf(frame);
    shoutPanes(painter, head, radius, 12, alpha);
    echoTo(painter, frame, target, others);
    for (const other of others) {
      const reached = Math.min(1, distance(target.at, other) / AREA_NEARBY) * SURGE_SECONDS;
      energyBurn(painter, frame, other, MOTES / 2, 0.5);
      const seed = frame.seed + 31 * Math.round(other.at.x + other.at.y);
      const spray = shatterOf(frame, reached);
      paneShatter(painter, headOf(other), 10, 6, spray.k, spray.alpha, seed);
    }
  },
  ground(painter, frame, target, others) {
    for (const hit of [target, ...others]) {
      shardDust(painter, feetOf(hit), hit === target ? 12 : 8, dustOf(frame), frame.seed);
    }
  },
});

// --- Cry of Frustration ---------------------------------------------------

/** How long the shout takes to pass every foe, s. */
const SHOUT_SECONDS = 0.25;

/**
 * Cry of Frustration (#5350): a glass shout, a ring of panes cracking out
 * from the foe's head past every foe in the area; the foe snaps and
 * shatters, each other foe cracks as the ring passes it.
 */
export const CRY_OF_FRUSTRATION: SkillSignature = domination({
  cast: "hand",
  air(painter, frame, target, others) {
    const head = headOf(target);
    const farthest = Math.max(
      AREA_IN_THE_AREA * 0.4,
      ...others.map((other) => distance(target.at, other) + 10),
    );
    const t = frame.reducedMotion ? 0.6 : clamp01((frame.age - 0.05) / SHOUT_SECONDS);
    const fade = frame.reducedMotion ? 1 : 1 - clamp01((frame.age - 0.05 - SHOUT_SECONDS) / 0.1);
    if (frame.reducedMotion || frame.age >= 0.05) {
      shoutPanes(painter, head, farthest * easeOut(t), 10, fade);
    }
    snapOn(painter, frame, target);
    shatterAt(painter, frame, head, 20, 20, 12);
    for (const other of others) {
      crackAt(
        painter,
        frame,
        other,
        0.05 + (distance(target.at, other) / farthest) * SHOUT_SECONDS * 0.6,
      );
    }
  },
  ground: dustUnder(14),
});

// --- Spiritual Pain -------------------------------------------------------

/**
 * Spiritual Pain (#5350): a small pane at the foe, thin echo threads to
 * every other body it struck, and the same small pane there. The frame
 * cannot tell a summoned body, so every hit has the one look.
 */
export const SPIRITUAL_PAIN: SkillSignature = domination({
  cast: "hand",
  air(painter, frame, target, others) {
    const head = headOf(target);
    shatterAt(painter, frame, head, 16, 14, 8);
    const reach = frame.reducedMotion ? 1 : clamp01((frame.age - PANE_FORM) / THREAD_DRAW);
    const alpha = frame.reducedMotion ? 1 : 1 - clamp01((frame.age - 0.3) / 0.1);
    for (const other of others) {
      if (frame.reducedMotion || frame.age >= PANE_FORM) {
        mindThread(painter, head, headOf(other), reach, alpha, 0.6);
      }
      const seed = frame.seed + Math.round(other.at.x * 7 + other.at.y * 13);
      shatterAt(painter, frame, headOf(other), 16, 14, 8, 0.08, seed);
    }
  },
  ground(painter, frame, target, others) {
    for (const hit of [target, ...others]) {
      shardDust(painter, feetOf(hit), 10, dustOf(frame), frame.seed);
    }
  },
});

// --- Unnatural Signet -----------------------------------------------------

/**
 * Unnatural Signet (#5350): a seal stamped at the head that cracks; the
 * adjacent foes, struck only when it was hexed, get small seals by the
 * echo. The caster's seal stays, grey: it disabled their skills.
 */
export const UNNATURAL_SIGNET: SkillSignature = domination({
  cast: "spent",
  air(painter, frame, target, others) {
    const head = headOf(target);
    stamp(painter, frame, head, 14);
    const { k, alpha } = shatterOf(frame);
    paneShatter(painter, head, 20, 10, k, alpha, frame.seed);
    echoTo(painter, frame, target, others);
    for (const other of others) {
      const seed = frame.seed + Math.round(other.at.x * 7 + other.at.y * 13);
      stamp(painter, frame, headOf(other), 8, seed);
      const small = shatterOf(frame, 0.05);
      paneShatter(painter, headOf(other), 10, 5, small.k, small.alpha, seed);
    }
  },
  ground: dustUnder(12),
});

// --- Signet of Weariness --------------------------------------------------

/**
 * Signet of Weariness (#5350): no damage, and it looks it: a dim pane over
 * each head sags and fades, and grey drops slide down round it. No shard,
 * no dust, no pink. Weakness has its own look, not drawn here.
 */
export const SIGNET_OF_WEARINESS: SkillSignature = domination({
  cast: "seal",
  air(painter, frame, target, others) {
    const t = frame.reducedMotion ? 0.3 : clamp01(frame.age / 0.5);
    const alpha = frame.reducedMotion ? 1 : 1 - clamp01((frame.age - 0.3) / 0.25);
    for (const hit of [target, ...others]) {
      const head = headOf(hit);
      const seed = frame.seed + Math.round(hit.at.x * 7 + hit.at.y * 13);
      glassPane(
        painter,
        { x: head.x, y: head.y + 6 * t },
        16,
        Math.min(1, 0.2 + t * 3),
        0.6 * alpha,
        seed,
        false,
      );
      sag(painter, head, 6, t, alpha, seed);
    }
  },
  ground: bare,
});

// --- Shatter Hex and Hex-Eater Vortex ---------------------------------------

/** Where a torn-off hex floats: over the head. */
function haloOf(hit: ImpactHit): Point {
  const head = headOf(hit);
  return { x: head.x, y: head.y - 7 };
}

/** The hex over `centre` (beat `paneBeat`), cracking and bursting outward. */
function hexBurst(painter: SignaturePainter, frame: ImpactFrame, centre: ImpactHit): void {
  const halo = haloOf(centre);
  hexPane(painter, halo, 10, paneBeat(frame), 1, frame.seed);
  const { k, alpha } = shatterOf(frame);
  paneShatter(painter, halo, 18, 10, k, alpha, frame.seed);
}

/** A shard flying from `from` to `to`, `t` of the way, and its flash once there. */
function flyingShards(
  painter: SignaturePainter,
  from: Point,
  to: Point,
  t: number,
  alpha: number,
  seed: number,
): void {
  if (t <= 0 || alpha <= 0) {
    return;
  }
  const angle = Math.atan2(to.y - from.y, to.x - from.x);
  if (t < 1) {
    for (let index = 0; index < 3; index += 1) {
      const lag = Math.max(0, t - index * 0.12);
      const at = along(from, to, lag);
      const sway = (noise(seed, 800 + index) - 0.5) * 4;
      shard(painter, { x: at.x, y: at.y + sway }, angle, 6 - index, alpha);
    }
    return;
  }
  shatterFlash(painter, to, 6, alpha);
}

/** How the burst's shards reach each foe: flying from `start` s for `seconds`, then a flash. */
function shardsTo(
  painter: SignaturePainter,
  frame: ImpactFrame,
  from: Point,
  hits: readonly ImpactHit[],
  start: number,
  seconds: number,
): void {
  for (const hit of hits) {
    const seed = frame.seed + Math.round(hit.at.x * 7 + hit.at.y * 13);
    if (frame.reducedMotion) {
      flyingShards(painter, from, headOf(hit), 0.5, 1, seed);
      shatterFlash(painter, headOf(hit), 6, 1);
      continue;
    }
    // Landed shards hold a moment, then fade: by FADE_END however late they flew.
    const fadeFrom = Math.min(start + seconds + 0.08, FADE_END - SHARDS_FADE);
    const t = (frame.age - start) / Math.min(seconds, fadeFrom - start);
    const alpha = 1 - clamp01((frame.age - fadeFrom) / SHARDS_FADE);
    flyingShards(painter, from, headOf(hit), Math.min(t, 1), alpha, seed);
  }
}

/**
 * Shatter Hex (#5350): cast on an ally, a hex over their head cracks and
 * bursts, and its shards fly to each foe with a small flash. The ally is
 * not among the hits, so it bursts over the strike's point, its first foe.
 */
export const SHATTER_HEX: SkillSignature = domination({
  cast: "hand",
  aim: haloOf,
  air(painter, frame, target, others) {
    hexBurst(painter, frame, target);
    shardsTo(painter, frame, haloOf(target), others, SHATTER_AT, 0.15);
  },
  ground: dustUnder(14),
});

/** How long Hex-Eater Vortex's shards swirl round the burst before they strike, s. */
const SWIRL_SECONDS = 0.14;
const SWIRL_SHARDS = 8;
const SWIRL_RADIUS = 14;

/** The vortex: shards swirling once round `at`, `t` of the turn. */
function swirl(painter: SignaturePainter, at: Point, t: number, alpha: number, seed: number): void {
  for (let index = 0; index < SWIRL_SHARDS; index += 1) {
    const angle = (index / SWIRL_SHARDS + t) * 2 * Math.PI;
    const shardAt = {
      x: at.x + Math.cos(angle) * SWIRL_RADIUS,
      y: at.y + Math.sin(angle) * SWIRL_RADIUS * 0.45,
    };
    shard(painter, shardAt, angle + Math.PI / 2, 4 + noise(seed, 860 + index) * 2, alpha);
  }
}

/** Hex-Eater Vortex (#5350), elite: Shatter Hex's look, its shards swirling once round the ally before they strike. */
export const HEX_EATER_VORTEX: SkillSignature = domination({
  cast: "hand",
  aim: haloOf,
  air(painter, frame, target, others) {
    const halo = haloOf(target);
    hexPane(painter, halo, 12, paneBeat(frame), 1, frame.seed);
    if (frame.reducedMotion) {
      swirl(painter, halo, 0, 1, frame.seed);
    } else if (frame.age >= SHATTER_AT && frame.age < SHATTER_AT + SWIRL_SECONDS) {
      swirl(painter, halo, (frame.age - SHATTER_AT) / SWIRL_SECONDS, 1, frame.seed);
      shatterFlash(painter, halo, 10, 1 - (frame.age - SHATTER_AT) / SWIRL_SECONDS);
    }
    const hits = [target, ...others];
    shardsTo(painter, frame, halo, hits, SHATTER_AT + SWIRL_SECONDS, 0.12);
  },
  ground(painter, frame, target, others) {
    for (const hit of [target, ...others]) {
      shardDust(painter, feetOf(hit), 10, dustOf(frame), frame.seed);
    }
  },
});

// --- Shatter Delusions and Aneurysm ----------------------------------------

/** A mirrored echo of a head rising off it, `t` of the way: a ghost head in glass. */
function mirroredHead(painter: SignaturePainter, frame: ImpactFrame, hit: ImpactHit): Point {
  const head = headOf(hit);
  const t = frame.reducedMotion ? 1 : clamp01(frame.age / PANE_FORM);
  const ghost = { x: head.x + 4 * t, y: head.y - 8 * t };
  if (frame.reducedMotion || frame.age < PANE_CRACKED) {
    painter.lineStyle(2.2, ARCANE_PLUM, 0.85);
    painter.strokeCircle(ghost.x, ghost.y, 5.5);
    glassPane(painter, ghost, 12, paneBeat(frame), 0.9, frame.seed);
  }
  return ghost;
}

/** Shatter Delusions (#5350): a mirrored echo of the foe's head shatters; each other foe cracks. */
export const SHATTER_DELUSIONS: SkillSignature = domination({
  cast: "hand",
  air(painter, frame, target, others) {
    const ghost = mirroredHead(painter, frame, target);
    const { k, alpha } = shatterOf(frame);
    paneShatter(painter, ghost, 20, 10, k, alpha, frame.seed);
    echoTo(painter, frame, target, others);
    for (const other of others) {
      crackAt(painter, frame, other, 0.12);
    }
  },
  ground: dustUnder(12),
});

/** Aneurysm (#5350): motes pour into the head, the reverse of Energy Burn; the pane bursts hard; others crack. */
export const ANEURYSM: SkillSignature = domination({
  cast: "hand",
  air(painter, frame, target, others) {
    const head = headOf(target);
    if (frame.reducedMotion || frame.age < SHATTER_AT) {
      arcaneMotes(
        painter,
        head,
        MOTES,
        frame.reducedMotion ? 0.6 : clamp01(frame.age / 0.15),
        1,
        frame.seed,
        true,
      );
    }
    shatterAt(painter, frame, head, 20, 22, 14, 0, frame.seed, 1.9);
    echoTo(painter, frame, target, others);
    for (const other of others) {
      crackAt(painter, frame, other, 0.12);
    }
  },
  ground: dustUnder(14),
});

export const ARCANE_STRIKES_SIGNATURES: SignatureTable = {
  // Domination Magic: strikes (#5350).
  "mesmer.power-spike": POWER_SPIKE,
  "mesmer.shatter-enchantment": SHATTER_ENCHANTMENT,
  "mesmer.energy-burn": ENERGY_BURN,
  "mesmer.energy-surge": ENERGY_SURGE,
  "mesmer.cry-of-frustration": CRY_OF_FRUSTRATION,
  "mesmer.spiritual-pain": SPIRITUAL_PAIN,
  "mesmer.unnatural-signet": UNNATURAL_SIGNET,
  "mesmer.signet-of-disruption": SIGNET_OF_DISRUPTION,
  "mesmer.signet-of-weariness": SIGNET_OF_WEARINESS,
  "mesmer.shatter-hex": SHATTER_HEX,
  "mesmer.hex-eater-vortex": HEX_EATER_VORTEX,
  "mesmer.shatter-delusions": SHATTER_DELUSIONS,
  "mesmer.aneurysm": ANEURYSM,
  // No attribute (#6103).
  "mesmer.shatter-storm": SHATTER_STORM,
};
