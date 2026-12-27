/**
 * Divine Favor: the vows and the strips (#5436, ADR-0070), Monk slice 5,
 * board B of #5273 (docs/art/5273-holy-vow-study.md). Every mark still sits
 * at the brow on board A's seal, and **Energy is the hand's**: whatever pays
 * Energy ends at the Monk's weapon hand. Nothing here has an edge.
 *
 * - **The vow**: the seal bound by a fillet, 0.62 r each side of the brow,
 *   dipping 0.22 r at the ends, 1.4 u of light with a white heart. Holy
 *   Haste's has two ticks slanting back off it at ±0.2 r. A vow flares on
 *   its beat, read from the bearer's own cast (`castSkillId`): nothing on
 *   the wire says a spell was cheaper, longer or quicker.
 * - **The pay**: three motes on a thread from the seal to the hand, bowed
 *   2.5 u, inside one body. **The gather**: five motes off the brass ring
 *   converging on the hand, bowed 6 u.
 * - **The veil**: a pale cap inside 0.94 r down to a hem 0.15 r above the
 *   centre, over the seal: Spell Breaker's always, Spell Shield's only
 *   while a spell's cast bar runs.
 * - **The release**: four motes leaving per enchantment lost, no higher than
 *   r+6, then the bloom with no pour by the worn ladder.
 * - **The toll**: gold ticks over the Monk's hand, one per hex Withdraw
 *   Hexes took, each paid off over 2 s.
 * - **The quick**: the seal with one gold hand running round it inside a
 *   faint halo, a turn over the status's own time.
 *
 * The favor's drop is `favor-drops.ts`'s, the price of Spell Shield and
 * Peace and Harmony the lock layer's banked hand. Under reduced motion the
 * vow stands at full flare with its motes parked at the hand, the veil steps
 * with the cast bar, the release's motes stand at their height over the
 * bloom at full, the toll's ticks stand and go in one step, and the quick's
 * hand stands at twelve.
 */

import { AREA_EARSHOT, getSkill, isSpell } from "@vibewars/game-core";
import { ACTOR_RADIUS } from "./arena-snapshot.js";
import { browOf } from "./favor-drops.js";
import type { Box } from "./graphics-cull.js";
import { liftPanes, wipe } from "./holy-cleanse.js";
import { casterBrow, CLOSE_SECONDS, FLARE_SECONDS, seal } from "./holy-favor.js";
import { bloom, HEAL_SECONDS, settle } from "./holy-mend.js";
import { lightPoint, sharedBloom, sourceOver, taper } from "./holy-party.js";
import { HOLY_CAST } from "./holy-statuses.js";
import { HOLY_CORE, HOLY_GLOW, HOLY_GOLD, HOLY_LIGHT, mote } from "./holy-strikes.js";
import { noise } from "./meteor-shower.js";
import {
  bodyBounds,
  boundsAround,
  capped,
  chestOf,
  clamp01,
  easeOut,
  elapsed,
  holds,
  none,
  TURN,
} from "./signature-kit.js";
import type {
  ImpactArt,
  ImpactFrame,
  ImpactHit,
  OnBodyArt,
  OnBodyEnd,
  OnBodyFrame,
  Point,
  SignaturePainter,
  SignatureTable,
  SkillSignature,
} from "./skill-signatures.js";

/** The fillet: its reach each side of the brow and its dip at the ends, radii; its width and heart, px. */
export const FILLET_SIDE = 0.62;
export const FILLET_DIP = 0.22;
export const FILLET_WIDTH = 1.4;
const FILLET_HEART = 0.5;
const FILLET_POINTS = 9;
/** Holy Haste's ticks: where they leave the band, radii, and how long, px; stretched by this much at full flare. */
export const TICK_AT = 0.2;
export const TICK = 2.2;
const TICK_STRETCH = 1;
/** The veil: its reach and its hem above the centre, radii; its fill's alpha; the hem's width, px. */
export const VEIL = 0.94;
export const HEM = 0.15;
export const VEIL_ALPHA = 0.2;
const HEM_WIDTH = 1.3;
const VEIL_POINTS = 13;
/** The veil's rise as a cast begins: the share of the bar it takes to stand. */
const VEIL_RISE = 0.2;
/** The quick: its hand's reach and its halo, radii. */
export const QUICK = 0.3;
const QUICK_WIDTH = 1.2;
/** The hand slot, from the body's centre, radii: the lock layer's, where the banked hand sits. */
export const HAND_SLOT = { x: -0.82, y: 0.1 };
/** The pay: how many motes, and the thread's bow, px. */
export const PAY_MOTES = 3;
export const PAY_BOW = 2.5;
/** The hand mote (#6112): its size and how far over the hand it is born or gone, px; how long it plays, s. */
const HAND_MOTE = 2.2;
export const HAND_MOTE_RISE = 3;
export const HAND_MOTE_SECONDS = 0.3;
/** The gather: how many motes, their bow, px, and the brass ring they leave, px past a body's radius. */
export const GATHER_MOTES = 5;
export const GATHER_BOW = 6;
const RING_OUT = 3.25;
const FLAT = 0.5;
const GATHER_SECONDS = 0.6;
/** The release: motes per enchantment lost, and at most how many leave one body. */
export const RELEASE_MOTES = 4;
const RELEASE_MOST = 16;
const RELEASE_SECONDS = 0.5;
/** How far over the skin a released mote may go, px: r+6 with its glow inside. */
const RELEASE_OVER = 4;
/** The toll: a tick's length, the step between ticks, px; how long each takes to pay, s; at most how many. */
export const TOLL_TICK = 2.6;
export const TOLL_STEP = 1.6;
export const TOLL_SECONDS = 2;
export const TOLL_MOST = 8;
const TOLL_UP = 5;
/** When the strips' cleanses and heals come in, after the release starts, s. */
const STRIP_DELAY = 0.25;
/** Peace and Harmony's wipe, after its panes lift, s. */
const HARMONY_WIPE = 0.2;
/** Every worn mark's reach: one radius and 6 px round the body. */
const WORN_BOUNDS = bodyBounds(1, 6);
/** How long a mark takes to form, s. */
const FORM_SECONDS = 0.4;
/** How many motes leave upward as a vow ends, and how far, radii. */
const END_MOTES = 4;
const END_MOTE_RISE = 0.4;

// --- The places ----------------------------------------------------------------------

/** A body's centre, as the brow is measured from it. */
function centreOf(at: Point, tall: number): Point {
  return { x: at.x, y: at.y - tall * 0.4 };
}

/** A worn body's brow. */
function browOn(frame: OnBodyFrame): Point {
  return browOf(frame.at, frame.tall, frame.radius);
}

/** A worn body's weapon hand, at the hand slot. */
export function handOn(frame: { at: Point; tall: number; radius: number }): Point {
  const centre = centreOf(frame.at, frame.tall);
  return {
    x: centre.x + HAND_SLOT.x * frame.radius,
    y: centre.y + HAND_SLOT.y * frame.radius,
  };
}

/** A worn mark's form-in: whole under reduced motion and for one with no start. */
function formedOf(frame: OnBodyFrame): number {
  return frame.reducedMotion || frame.startedAt === null
    ? 1
    : easeOut(clamp01(elapsed(frame) / FORM_SECONDS));
}

// --- The casts that wake a vow -------------------------------------------------------

/** Whether `skillId` is a Monk spell: Divine Spirit's discount. */
function monkSpell(skillId: string): boolean {
  const skill = getSkill(skillId);
  return skill?.profession === "monk" && isSpell(skill.type);
}

/** Whether `skillId` is a Monk enchantment: Blessed Aura's longer life. */
function monkEnchantment(skillId: string): boolean {
  const skill = getSkill(skillId);
  return skill?.profession === "monk" && skill.type === "enchantment";
}

/** Whether `skillId` is a Healing Prayer: Holy Haste's half time. */
function healingPrayer(skillId: string): boolean {
  return getSkill(skillId)?.attributeId === "monk.healing-prayers";
}

/** A vow's beat in `frame`: how far it flares, 0..1, while the bearer casts what wakes it. */
type Flare = (frame: OnBodyFrame) => number;

/** Divine Spirit's and Holy Haste's: full for the length of a waking cast. */
function whileCasting(wakes: (skillId: string) => boolean): Flare {
  return (frame) =>
    frame.castSkillId !== null && frame.castProgress !== null && wakes(frame.castSkillId) ? 1 : 0;
}

/** Blessed Aura's: rising with the bar, full as it lands; at full under reduced motion. */
function towardLanding(wakes: (skillId: string) => boolean): Flare {
  return (frame) => {
    if (frame.castSkillId === null || frame.castProgress === null || !wakes(frame.castSkillId)) {
      return 0;
    }
    return frame.reducedMotion ? 1 : easeOut(clamp01(frame.castProgress));
  };
}

// --- The shapes ----------------------------------------------------------------------

/** The fillet's points through the seal at `brow`, dipping at the temples. */
export function filletPoints(brow: Point, radius: number): Point[] {
  const points: Point[] = [];
  for (let index = 0; index < FILLET_POINTS; index += 1) {
    const across = (index / (FILLET_POINTS - 1)) * 2 - 1;
    points.push({
      x: brow.x + across * radius * FILLET_SIDE,
      y: brow.y + across * across * radius * FILLET_DIP,
    });
  }
  return points;
}

/** A soft line through `points`: a faint glow, `width` px of light in `tone`, a white heart. */
function softBand(
  painter: SignaturePainter,
  points: readonly Point[],
  width: number,
  heart: number,
  lit: number,
  tone = HOLY_LIGHT,
): void {
  painter.lineStyle(width * 2.2, HOLY_GLOW, 0.22 * lit);
  painter.strokePoints(points, false);
  painter.lineStyle(width, tone, 0.9 * lit);
  painter.strokePoints(points, false);
  painter.lineStyle(heart, HOLY_CORE, 0.95 * lit);
  painter.strokePoints(points, false);
}

/**
 * The vow at `brow`: the fillet, `flare` 0..1 widening and brightening it,
 * `lit` 0..1, `thin` 0..1 narrowing it as it ends; with `haste`, its two
 * ticks, stretched by the flare; and the seal on top.
 */
export function vow(
  painter: SignaturePainter,
  brow: Point,
  radius: number,
  flare: number,
  lit: number,
  haste: boolean,
  thin = 0,
): void {
  if (lit <= 0) {
    return;
  }
  const narrow = 1 - 0.6 * thin;
  const points = filletPoints(brow, radius);
  softBand(painter, points, FILLET_WIDTH * (1 + 0.4 * flare) * narrow, FILLET_HEART, lit);
  if (haste) {
    const length = TICK * (1 + TICK_STRETCH * flare) * narrow;
    for (const side of [-1, 1]) {
      const across = side * TICK_AT;
      const from = {
        x: brow.x + across * radius,
        y: brow.y + (across / FILLET_SIDE) ** 2 * radius * FILLET_DIP,
      };
      // Slanting back and up off the band: motion lines.
      const to = { x: from.x + side * length * 0.6, y: from.y - length * 0.8 };
      softBand(painter, [from, to], 1, FILLET_HEART, lit);
    }
  }
  seal(painter, brow, radius, lit);
  if (flare > 0) {
    painter.fillStyle(HOLY_CORE, 0.5 * flare * lit);
    painter.fillCircle(brow.x, brow.y, radius * 0.12);
  }
}

/** `count` motes on a thread from `from` to `to`, bowed `bow` px up, `k` 0..1 along it; parked at `to` when `still`. */
function moteThread(
  painter: SignaturePainter,
  from: Point,
  to: Point,
  count: number,
  bow: number,
  k: number,
  still: boolean,
  seed: number,
): void {
  for (let step = 0; step < count; step += 1) {
    // Each follows the one before a little behind, so they run as a thread.
    const lag = (step / count) * 0.4;
    const t = still ? 1 : clamp01((k - lag) / (1 - 0.4 + 0.001));
    if (!still && (t <= 0 || t >= 1)) {
      continue;
    }
    const wobble = 0.3 * (noise(seed, 810 + step) - 0.5);
    const at = {
      x: from.x + (to.x - from.x) * t + (still ? step - (count - 1) / 2 : 0),
      y: from.y + (to.y - from.y) * t - Math.sin(t * Math.PI) * bow * (1 + wobble),
    };
    mote(painter, at, 1.4, 1);
    painter.fillStyle(HOLY_CORE, 0.9);
    painter.fillCircle(at.x, at.y, 0.5);
  }
}

/** The pay: three motes from the seal at `brow` to `hand`, `k` 0..1 along. */
export function pay(
  painter: SignaturePainter,
  brow: Point,
  hand: Point,
  k: number,
  still: boolean,
  seed: number,
): void {
  moteThread(painter, brow, hand, PAY_MOTES, PAY_BOW, k, still, seed);
}

/**
 * The hand mote (#6112): one Energy mote at `hand`, `k` 0..1 through its
 * beat. It drops the last 3 px into the hand, or, `lost`, lifts 3 px off it
 * and fades; `still`, it stands at the hand until the beat is over.
 */
export function handMote(
  painter: SignaturePainter,
  hand: Point,
  k: number,
  lost: boolean,
  still: boolean,
): void {
  if (k < 0 || k >= 1) {
    return;
  }
  const over = still ? 0 : HAND_MOTE_RISE * (lost ? k : 1 - k);
  const lit = lost && !still ? 1 - k : 1;
  const at = { x: hand.x, y: hand.y - over };
  mote(painter, at, HAND_MOTE, lit);
  painter.fillStyle(HOLY_CORE, 0.9 * lit);
  painter.fillCircle(at.x, at.y, HAND_MOTE * 0.45);
}

/** The veil's cap over the body at `centre`: its outline, the hem its last edge. */
export function veilPoints(centre: Point, radius: number): Point[] {
  const reach = radius * VEIL;
  const from = Math.asin(HEM / VEIL);
  const points: Point[] = [];
  for (let index = 0; index < VEIL_POINTS; index += 1) {
    const angle = from + ((Math.PI - 2 * from) * index) / (VEIL_POINTS - 1);
    points.push({ x: centre.x + Math.cos(angle) * reach, y: centre.y - Math.sin(angle) * reach });
  }
  return points;
}

/** The veil over the body at `centre`, `lit` 0..1: the pale cap and its lit hem, in `hem`. */
export function veil(
  painter: SignaturePainter,
  centre: Point,
  radius: number,
  lit: number,
  hem = HOLY_LIGHT,
): void {
  if (lit <= 0) {
    return;
  }
  const points = veilPoints(centre, radius);
  painter.fillStyle(HOLY_LIGHT, VEIL_ALPHA * lit);
  painter.fillPoints(points, true);
  const first = points[0];
  const last = points[points.length - 1];
  if (first !== undefined && last !== undefined) {
    softBand(painter, [last, first], HEM_WIDTH, FILLET_HEART, lit, hem);
  }
}

/** The quick at `brow`: the halo, and the gold hand `turned` 0..1 round from twelve, `lit` 0..1. */
export function quick(
  painter: SignaturePainter,
  brow: Point,
  radius: number,
  turned: number,
  lit: number,
): void {
  if (lit <= 0) {
    return;
  }
  const reach = radius * QUICK;
  painter.lineStyle(1, HOLY_GLOW, 0.3 * lit);
  painter.strokeCircle(brow.x, brow.y, reach);
  seal(painter, brow, radius, lit);
  const angle = turned * TURN;
  const tip = { x: brow.x + Math.sin(angle) * reach, y: brow.y - Math.cos(angle) * reach };
  painter.lineStyle(QUICK_WIDTH * 2.2, HOLY_GLOW, 0.25 * lit);
  painter.lineBetween(brow.x, brow.y, tip.x, tip.y);
  painter.lineStyle(QUICK_WIDTH, HOLY_GOLD, 0.95 * lit);
  painter.lineBetween(brow.x, brow.y, tip.x, tip.y);
}

/** The motes leaving upward off a vow as it ends, `t` 0..1. */
function leaving(painter: SignaturePainter, brow: Point, radius: number, t: number): void {
  for (let index = 0; index < END_MOTES; index += 1) {
    const across = ((index + 0.5) / END_MOTES - 0.5) * radius * FILLET_SIDE * 1.4;
    mote(
      painter,
      { x: brow.x + across, y: brow.y - radius * END_MOTE_RISE * easeOut(t) },
      0.9,
      1 - t,
    );
  }
}

// --- Worn ----------------------------------------------------------------------------

/** A vow worn: the fillet, flaring on `flare`'s beat; the pay's thread with it when `pays`. */
function wornVow(flare: Flare, haste: boolean, pays: boolean): OnBodyArt {
  return {
    paintUnder: none,
    paintOver(painter, frame) {
      if (!holds(frame)) {
        return;
      }
      const brow = browOn(frame);
      const k = flare(frame);
      vow(painter, brow, frame.radius, k, formedOf(frame), haste);
      if (pays && k > 0) {
        pay(painter, brow, handOn(frame), frame.castProgress ?? 1, frame.reducedMotion, frame.seed);
      }
    },
    bounds: WORN_BOUNDS,
    end: vowEnd(haste),
  };
}

/** A vow's end: the fillet and seal thin, the motes leave upward; gone at once under reduced motion. */
function vowEnd(haste: boolean): OnBodyEnd {
  return {
    seconds: CLOSE_SECONDS,
    paint(painter, frame, t) {
      if (frame.reducedMotion) {
        return;
      }
      const brow = browOn(frame);
      vow(painter, brow, frame.radius, 0, 1 - t, haste, t);
      leaving(painter, brow, frame.radius, t);
    },
  };
}

/** How far the veil stands over a body casting a spell, 0..1: in a step under reduced motion. */
function veilUp(frame: OnBodyFrame): number {
  if (frame.castType === null || frame.castProgress === null || !isSpell(frame.castType)) {
    return 0;
  }
  return frame.reducedMotion ? 1 : easeOut(clamp01(frame.castProgress / VEIL_RISE));
}

/** The veil worn: the seal under it, the cap up while `up` says so. */
function wornVeil(up: (frame: OnBodyFrame) => number): OnBodyArt {
  return {
    paintUnder: none,
    paintOver(painter, frame) {
      if (!holds(frame)) {
        return;
      }
      const lit = formedOf(frame);
      seal(painter, browOn(frame), frame.radius, lit);
      veil(painter, centreOf(frame.at, frame.tall), frame.radius, lit * up(frame));
    },
    bounds: WORN_BOUNDS,
    end: {
      seconds: CLOSE_SECONDS,
      paint(painter, frame, t) {
        if (frame.reducedMotion) {
          return;
        }
        const brow = browOn(frame);
        seal(painter, brow, frame.radius, 1 - t);
        veil(painter, centreOf(frame.at, frame.tall), frame.radius, (1 - t) * up(frame));
        leaving(painter, brow, frame.radius, t);
      },
    },
  };
}

/** How far round the quick's hand has gone: the status's own time; at twelve under reduced motion. */
function turnedOf(frame: OnBodyFrame): number {
  const { startedAt, endsAt } = frame;
  if (frame.reducedMotion || startedAt === null || endsAt === null || endsAt <= startedAt) {
    return 0;
  }
  return clamp01((frame.clock - startedAt) / (endsAt - startedAt));
}

/** The quick worn: its hand turning with the status's time; its end, the halo thinning. */
const WORN_QUICK: OnBodyArt = {
  paintUnder: none,
  paintOver(painter, frame) {
    if (holds(frame)) {
      quick(painter, browOn(frame), frame.radius, turnedOf(frame), formedOf(frame));
    }
  },
  bounds: WORN_BOUNDS,
  end: {
    seconds: CLOSE_SECONDS,
    paint(painter, frame, t) {
      if (!frame.reducedMotion) {
        quick(painter, browOn(frame), frame.radius, 1, 1 - t);
      }
    },
  },
};

// --- The lands -----------------------------------------------------------------------

/** A hit body's brow: a body's radius, for the frame's may be an area's. */
function hitBrow(hit: ImpactHit): Point {
  return browOf(hit.at, hit.tall, ACTOR_RADIUS);
}

/** The flare's reach at `age` s: up and back over 0.6 s; at full under reduced motion. */
function flareAt(age: number, reducedMotion: boolean): number {
  if (age < 0 || age >= FLARE_SECONDS) {
    return 0;
  }
  return reducedMotion ? 1 : Math.sin((age / FLARE_SECONDS) * Math.PI);
}

/** A vow's cast landing: the vow flares on every body it marked. */
function vowLand(haste: boolean): ImpactArt {
  return {
    life: () => FLARE_SECONDS,
    paintGround: none,
    paintAir(painter, frame) {
      const flare = flareAt(frame.age, frame.reducedMotion);
      if (flare <= 0) {
        return;
      }
      for (const hit of frame.hits) {
        if (hit.marked) {
          vow(painter, hitBrow(hit), ACTOR_RADIUS, flare, flare, haste);
        }
      }
    },
    bounds: boundsAround,
  };
}

/** A veil's cast landing: the seal flashing on every body it marked. */
const VEIL_LAND: ImpactArt = {
  life: () => FLARE_SECONDS,
  paintGround: none,
  paintAir(painter, frame) {
    const flare = flareAt(frame.age, frame.reducedMotion);
    for (const hit of frame.hits) {
      if (hit.marked && flare > 0) {
        seal(painter, hitBrow(hit), ACTOR_RADIUS * (1 + 0.3 * flare), flare);
      }
    }
  },
  bounds: boundsAround,
};

/** What the pay at the caster paints round its hand: its brow, the bowed thread, the toll. */
export function casterVowBounds(hand: Point): Box {
  const across = ACTOR_RADIUS * 1.6 + 4;
  return { left: hand.x - across, top: hand.y - 40, right: hand.x + across, bottom: hand.y + 6 };
}

/**
 * Scribe's Insight's land: its cast flares the vow on the Monk; its trigger,
 * `energy` and no hits, is the pay at the Monk's brow and hand. At full
 * energy nothing is sent, so there is no pay.
 */
const SCRIBES_LAND: ImpactArt = {
  ...vowLand(false),
  energyOnly: true,
  paintAir(painter, frame) {
    if (frame.hits.some((hit) => hit.marked)) {
      vowLand(false).paintAir(painter, frame);
      return;
    }
    const brow = casterBrow(frame);
    const flare = flareAt(frame.age, frame.reducedMotion);
    if (!frame.energy || brow === undefined || frame.caster === undefined || flare <= 0) {
      return;
    }
    vow(painter, brow, ACTOR_RADIUS, flare, 1, false);
    const k = clamp01(frame.age / FLARE_SECONDS);
    pay(painter, brow, frame.caster, k, frame.reducedMotion, frame.seed);
  },
  casterBounds: casterVowBounds,
};

/** What the gather paints round the Monk's hand: its feet's ring and the bowed threads up. */
function gatherBounds(hand: Point): Box {
  const across = ACTOR_RADIUS + RING_OUT + 4;
  return {
    left: hand.x - across,
    top: hand.y - GATHER_BOW - 4,
    right: hand.x + across,
    bottom: hand.y + 48,
  };
}

/**
 * Blessed Signet's land: with `energy`, five motes leave the brass ring round
 * the Monk's feet and converge on the hand, bowed 6 u; parked at the hand
 * under reduced motion. Counting nothing, it sends nothing, and only the cast
 * shows.
 */
const GATHER: ImpactArt = {
  life: () => GATHER_SECONDS,
  paintGround: none,
  paintAir(painter, frame) {
    const { caster: hand, casterFeet: feet } = frame;
    if (!frame.energy || hand === undefined || feet === undefined || frame.age >= GATHER_SECONDS) {
      return;
    }
    const k = frame.reducedMotion ? 1 : clamp01(frame.age / GATHER_SECONDS);
    const ring = ACTOR_RADIUS + RING_OUT;
    for (let index = 0; index < GATHER_MOTES; index += 1) {
      const angle = (index / GATHER_MOTES) * TURN + noise(frame.seed, 830) * TURN;
      const from = {
        x: feet.x + Math.cos(angle) * ring,
        y: feet.y + Math.sin(angle) * ring * FLAT,
      };
      const t = frame.reducedMotion ? 1 : easeOut(k);
      if (!frame.reducedMotion && t >= 1) {
        continue;
      }
      const at = {
        x: from.x + (hand.x - from.x) * t,
        y: from.y + (hand.y - from.y) * t - Math.sin(t * Math.PI) * GATHER_BOW,
      };
      mote(painter, at, 1.4, 1);
      painter.fillStyle(HOLY_CORE, 0.9);
      painter.fillCircle(at.x, at.y, 0.5);
    }
  },
  bounds: boundsAround,
  casterBounds: gatherBounds,
};

/** `frame` `delay` s later; the same under reduced motion. */
function later(frame: ImpactFrame, delay: number): ImpactFrame {
  return frame.reducedMotion ? frame : { ...frame, age: frame.age - delay };
}

/**
 * The release on `hit`: four motes per enchantment it lost leaving its
 * upper body, rising no higher than its skin plus 4 px; standing there under
 * reduced motion.
 */
export function release(painter: SignaturePainter, frame: ImpactFrame, hit: ImpactHit): void {
  const count = Math.min(hit.removedEnchantments * RELEASE_MOTES, RELEASE_MOST);
  if (count === 0 || frame.age >= RELEASE_SECONDS) {
    return;
  }
  const r = ACTOR_RADIUS;
  const centre = centreOf(hit.at, hit.tall);
  const k = frame.reducedMotion ? 1 : easeOut(clamp01(frame.age / RELEASE_SECONDS));
  const fade = frame.reducedMotion ? 1 : 1 - k;
  const top = centre.y - r - RELEASE_OVER;
  for (let index = 0; index < count; index += 1) {
    const across = (noise(frame.seed, 850 + index) - 0.5) * r * 1.2;
    const from = centre.y - r * (0.2 + 0.5 * noise(frame.seed, 870 + index));
    mote(painter, { x: centre.x + across, y: from + (top - from) * k }, 1, fade);
  }
}

/** The bloom with no pour on `hit`'s chest by the worn ladder, `delay` s in, and its settle. */
function stripBloom(
  painter: SignaturePainter,
  frame: ImpactFrame,
  hit: ImpactHit,
  index: number,
  delay: number,
): void {
  if (hit.healed === 0) {
    return;
  }
  const k = frame.reducedMotion ? 1 : clamp01((frame.age - delay) / HEAL_SECONDS) * 2;
  bloom(painter, chestOf(hit), Math.min(2, k), 1, sharedBloom(hit.healedFor));
  if (k > 0.8) {
    settle(painter, frame, hit, 5, clamp01((k - 0.8) / 1.2), index);
  }
}

/** The conditions `hit` lost: what it lost that was neither hex nor enchantment. */
function conditionsOf(hit: ImpactHit): number {
  return hit.removed - hit.removedHexes - hit.removedEnchantments;
}

/** How long a strip plays: the release, then the cleanse and the bloom. */
const STRIP_SECONDS = STRIP_DELAY + HEAL_SECONDS * 2;

/** One self-strip on `hit`: the release, then the lifts, the wipe and the bloom. */
function stripHit(
  painter: SignaturePainter,
  frame: ImpactFrame,
  hit: ImpactHit,
  index: number,
): void {
  release(painter, frame, hit);
  const after = later(frame, STRIP_DELAY);
  liftPanes(painter, after, hit, hit.removedHexes, false);
  wipe(painter, after, hit, conditionsOf(hit), false);
  stripBloom(painter, frame, hit, index, STRIP_DELAY);
}

/**
 * Contemplation of Purity's land on the Monk: the release, then the bloom with
 * no pour, the panes lifting and the wipe. With nothing worn nothing lands.
 */
const CONTEMPLATION: ImpactArt = {
  life: () => STRIP_SECONDS,
  removalHits: true,
  paintGround: none,
  paintAir(painter, frame) {
    for (const [index, hit] of frame.hits.entries()) {
      stripHit(painter, frame, hit, index);
    }
  },
  bounds: boundsAround,
};

/** The fan's reach from the Monk, px: a party spread twice earshot, and its source's height. */
const FAN_ACROSS = 2 * AREA_EARSHOT;
const FAN_UP = 80;

/**
 * Release Enchantments' land: the release on the Monk, then the party board's
 * fan from over the Monk's head to every chest it healed, each blooming with
 * no pour by the ladder. With no caster in view, only the blooms.
 */
const RELEASE: ImpactArt = {
  life: () => STRIP_SECONDS,
  removalHits: true,
  paintGround: none,
  paintAir(painter, frame) {
    for (const hit of frame.hits) {
      release(painter, frame, hit);
    }
    const feet = frame.casterFeet;
    const k = frame.reducedMotion ? 1 : clamp01((frame.age - STRIP_DELAY) / HEAL_SECONDS) * 2;
    const light = k < 1 ? k : Math.max(0, 2 - k);
    for (const [index, hit] of frame.hits.entries()) {
      if (hit.healed === 0) {
        continue;
      }
      if (feet !== undefined && light > 0) {
        const source = sourceOver(feet);
        const chest = chestOf(hit);
        const on = Math.min(1, k);
        const end = {
          x: source.x + (chest.x - source.x) * on,
          y: source.y + (chest.y - source.y) * on,
        };
        const width = sharedBloom(hit.healedFor) * 0.6;
        taper(painter, source, end, 1.5, width, HOLY_LIGHT, 0.35 * light);
        taper(painter, source, end, 0.6, width * 0.35, HOLY_CORE, 0.7 * light);
      }
      stripBloom(painter, frame, hit, index, STRIP_DELAY);
    }
    if (feet !== undefined && light > 0 && frame.hits.some((hit) => hit.healed > 0)) {
      lightPoint(painter, sourceOver(feet), 4, light);
    }
  },
  bounds: (x, y) => ({
    left: x - FAN_ACROSS,
    top: y - FAN_ACROSS - FAN_UP,
    right: x + FAN_ACROSS,
    bottom: y + FAN_ACROSS,
  }),
};

/**
 * The toll over `hand`: `count` ticks in a row, gold unless `tint` says
 * otherwise, each paid off in turn over 2 s, `age` s in; standing whole and
 * gone in one step under reduced motion.
 */
export function toll(
  painter: SignaturePainter,
  hand: Point,
  count: number,
  age: number,
  reducedMotion: boolean,
  tint: { readonly line: number; readonly core: number } = { line: HOLY_GOLD, core: HOLY_CORE },
): void {
  const shown = Math.min(count, TOLL_MOST);
  if (shown === 0 || age < 0 || age >= shown * TOLL_SECONDS) {
    return;
  }
  const y = hand.y - TOLL_UP;
  for (let index = 0; index < shown; index += 1) {
    // The last tick in the row is paid first, so the row shortens toward the start.
    const paidFrom = (shown - 1 - index) * TOLL_SECONDS;
    const lit = reducedMotion ? 1 : 1 - clamp01((age - paidFrom) / TOLL_SECONDS);
    if (lit <= 0) {
      continue;
    }
    const x = hand.x + (index - (shown - 1) / 2) * TOLL_STEP;
    painter.lineStyle(1, tint.line, 0.95 * lit);
    painter.lineBetween(x, y - TOLL_TICK / 2, x, y + TOLL_TICK / 2);
    painter.fillStyle(tint.core, 0.9 * lit);
    painter.fillCircle(x, y, 0.4);
  }
}

/** What the toll paints round its caster's hand. */
export function tollBounds(hand: Point): Box {
  const across = (TOLL_MOST * TOLL_STEP) / 2 + 2;
  return {
    left: hand.x - across,
    top: hand.y - TOLL_UP - TOLL_TICK,
    right: hand.x + across,
    bottom: hand.y,
  };
}

/** The hexes a strike took off all its hits. */
function hexesOf(frame: ImpactFrame): number {
  return frame.hits.reduce((sum, hit) => sum + hit.removedHexes, 0);
}

/**
 * Withdraw Hexes' land: the panes lifting off every hit that lost a hex, and
 * the toll at the Monk's hand, one tick per hex. With nothing removed there
 * is no hit and no toll.
 */
const WITHDRAW: ImpactArt = {
  life: (frame) => Math.max(STRIP_SECONDS, Math.min(hexesOf(frame), TOLL_MOST) * TOLL_SECONDS),
  removalHits: true,
  paintGround: none,
  paintAir(painter, frame) {
    for (const hit of frame.hits) {
      liftPanes(painter, frame, hit, hit.removedHexes, false);
    }
    if (frame.caster !== undefined) {
      toll(painter, frame.caster, hexesOf(frame), frame.age, frame.reducedMotion);
    }
  },
  bounds: boundsAround,
  casterBounds: tollBounds,
};

/** Deny Hexes' land: a pane lift per hex it took; what is left stays under the hex arc. */
const DENY: ImpactArt = {
  life: () => STRIP_SECONDS,
  removalHits: true,
  paintGround: none,
  paintAir(painter, frame) {
    for (const hit of frame.hits) {
      liftPanes(painter, frame, hit, hit.removedHexes, false);
    }
  },
  bounds: boundsAround,
};

/** Peace and Harmony's land: the panes lift, then the wipe takes the conditions. */
const HARMONY: ImpactArt = {
  life: () => STRIP_SECONDS,
  removalHits: true,
  paintGround: none,
  paintAir(painter, frame) {
    for (const hit of frame.hits) {
      liftPanes(painter, frame, hit, hit.removedHexes, false);
      wipe(painter, later(frame, HARMONY_WIPE), hit, conditionsOf(hit), false);
    }
  },
  bounds: boundsAround,
};

// --- The twelve ----------------------------------------------------------------------

/** Divine Spirit (#5436): the vow; it pays, seal to hand, while a Monk spell is cast. */
export const DIVINE_SPIRIT: SkillSignature = {
  cast: HOLY_CAST,
  impact: vowLand(false),
  onBody: wornVow(whileCasting(monkSpell), false, true),
};

/** Blessed Aura (#5436): the vow, maintained; it flares toward a Monk enchantment's landing. */
export const BLESSED_AURA: SkillSignature = {
  cast: HOLY_CAST,
  impact: vowLand(false),
  onBody: wornVow(towardLanding(monkEnchantment), false, false),
};

/** Holy Haste (#5436): the haste vow; it flares, ticks stretching, for a Healing Prayer's cast. */
export const HOLY_HASTE: SkillSignature = {
  cast: HOLY_CAST,
  impact: vowLand(true),
  onBody: wornVow(whileCasting(healingPrayer), true, false),
};

/** Scribe's Insight (#5436, elite): the plain vow; a signet's 3 Energy is the pay at the hand. */
export const SCRIBES_INSIGHT: SkillSignature = capped({
  cast: HOLY_CAST,
  impact: SCRIBES_LAND,
  onBody: wornVow(() => 0, false, false),
});

/** Blessed Signet (#5436): the gather to the hand when it pays; the threads from each ally are cut, no data. */
export const BLESSED_SIGNET: SkillSignature = capped({ cast: HOLY_CAST, impact: GATHER });

/** Spell Shield (#5436): the seal idle; the veil up only while a spell's cast bar runs. */
export const SPELL_SHIELD: SkillSignature = {
  cast: HOLY_CAST,
  impact: VEIL_LAND,
  onBody: wornVeil(veilUp),
};

/** Spell Breaker (#5436, elite): the veil always, the seal under it. */
export const SPELL_BREAKER: SkillSignature = {
  cast: HOLY_CAST,
  impact: VEIL_LAND,
  onBody: wornVeil(() => 1),
};

/** Contemplation of Purity (#5436): the release, the bloom with no pour, the lifts and the wipe. */
export const CONTEMPLATION_OF_PURITY: SkillSignature = { cast: HOLY_CAST, impact: CONTEMPLATION };

/** Release Enchantments (#5436): the release, then the party board's fan to every heal. */
export const RELEASE_ENCHANTMENTS: SkillSignature = { cast: HOLY_CAST, impact: RELEASE };

/** Withdraw Hexes (#5436, elite): the panes off the target and its neighbours, the toll at the hand. */
export const WITHDRAW_HEXES: SkillSignature = { cast: HOLY_CAST, impact: WITHDRAW };

/** Deny Hexes (#5436): a pane lift per hex taken. */
export const DENY_HEXES: SkillSignature = { cast: HOLY_CAST, impact: DENY };

/** Peace and Harmony (#5436, elite): the lifts and the wipe, then the quick. */
export const PEACE_AND_HARMONY: SkillSignature = {
  cast: HOLY_CAST,
  impact: HARMONY,
  onBody: WORN_QUICK,
};

export const HOLY_VOW_SIGNATURES: SignatureTable = {
  // Divine Favor: the vows and the strips (#5436).
  "monk.divine-spirit": DIVINE_SPIRIT,
  "monk.blessed-aura": BLESSED_AURA,
  "monk.holy-haste": HOLY_HASTE,
  "monk.scribes-insight": SCRIBES_INSIGHT,
  "monk.blessed-signet": BLESSED_SIGNET,
  "monk.spell-shield": SPELL_SHIELD,
  "monk.spell-breaker": SPELL_BREAKER,
  "monk.contemplation-of-purity": CONTEMPLATION_OF_PURITY,
  "monk.release-enchantments": RELEASE_ENCHANTMENTS,
  "monk.withdraw-hexes": WITHDRAW_HEXES,
  "monk.deny-hexes": DENY_HEXES,
  "monk.peace-and-harmony": PEACE_AND_HARMONY,
};
