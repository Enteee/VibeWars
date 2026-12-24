/**
 * Air Magic's chains and areas (#5291, ADR-0070), slice 5 of #5273, in
 * the air language of air-strikes.ts (#5287). A chain shows its hop: the
 * bolt lands on the first body, then leaps body to body in hit order, so
 * the eye follows it. Wind is gust streaks and cold-white swirls, never
 * lightning. Thunderclap carries the family's one camera shake.
 *
 * Every look is pure, as air-strikes.ts's are. Under reduced motion a
 * chain is drawn all at once as still arcs, spirals and rings hold
 * still, and nothing flashes.
 */

import { AREA_NEARBY, RANGE_MELEE } from "@vibewars/game-core";

import {
  airBounds,
  CORE,
  DUST,
  GLOW,
  GUST,
  lightningPath,
  paintChestFlash,
  paintCrackedGlass,
  paintCrackRing,
  paintSparks,
  paintStrikeBolt,
  paintStruck,
  paintStruckGround,
  SKY,
  skyOver,
} from "./air-strikes.js";
import { SHADOW } from "./fire-signatures.js";
import type { Box } from "./graphics-cull.js";
import { noise } from "./meteor-shower.js";
import {
  ageOf,
  capped,
  chestOf,
  clamp01,
  easeOut,
  flicker,
  headOf,
  none,
} from "./signature-kit.js";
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

/** The adjacent radius, world px: game-core's `AREA_ADJACENT`, a melee reach. */
const ADJACENT = RANGE_MELEE;
/** How flat a wind swirl is drawn, for its look only: an area on the ground is a true circle, as the telegraphs draw it. */
const FLAT = 0.55;
/** How long a chain takes to leap from one body to the next, s (#5291). */
export const HOP_SECONDS = 0.06;

/** A strike reaching nearby round its first body: its box. */
function nearbyBounds(x: number, y: number, radius: number): Box {
  return airBounds(x, y, Math.max(radius, AREA_NEARBY) + AREA_NEARBY);
}

/** When the bolt reaches the body `index` along a chain, s: all at once under reduced motion. */
export function hopStart(index: number, reducedMotion: boolean): number {
  return reducedMotion ? 0 : index * HOP_SECONDS;
}

/** `frame` as seen by a beat that starts `start` s after it: `undefined` before then. */
function from(frame: ImpactFrame, start: number): ImpactFrame | undefined {
  return frame.age < start ? undefined : { ...frame, age: frame.age - start };
}

/** A circle of `radius` round `at`, flat on the ground. */
export function groundCircle(at: Point, radius: number): Point[] {
  return Array.from({ length: 28 }, (_, index) => {
    const angle = (2 * Math.PI * index) / 28;
    return { x: at.x + Math.cos(angle) * radius, y: at.y + Math.sin(angle) * radius };
  });
}

/** A small white flash on a body's head as it is blinded: never past the head. */
function paintBlinded(painter: SignaturePainter, hit: ImpactHit, frame: ImpactFrame): void {
  if (frame.reducedMotion) {
    // Never a flash under reduced motion: a soft glow that holds still.
    const head = headOf(hit);
    painter.fillStyle(CORE, 0.3);
    painter.fillCircle(head.x, head.y, 4);
    return;
  }
  paintChestFlash(painter, headOf(hit), frame.age / 0.2, 3);
}

/** A flat ring of light on the ground at `radius` round `at`, at `alpha`: the reach of a blind. */
function paintGroundRing(
  painter: SignaturePainter,
  at: Point,
  radius: number,
  alpha: number,
  width = 2,
): void {
  const ring = groundCircle(at, radius);
  painter.lineStyle(width * 3, GLOW, 0.35 * alpha);
  painter.strokePoints(ring, true);
  painter.lineStyle(width, CORE, alpha);
  painter.strokePoints(ring, true);
}

// --- Chain Lightning, Invoke Lightning ----------------------------------

const CHAIN_LIFE = 0.6;
const INVOKE_LIFE = 0.9;
/** How long the last hop's fizzle of sparks plays, s. */
const FIZZLE_SECONDS = 0.3;
/** Invoke Lightning's storm-cloud shadow: how long it lies, s. */
const CLOUD_SECONDS = 0.5;

/**
 * A chain (#5291): a sky bolt onto the first body, then a hop at chest
 * height to each next one in hit order, `HOP_SECONDS` apart; the last
 * fizzles into sparks. Invoke Lightning's is `heavy`: twin strands, a
 * cracked ring under each body and a storm-cloud shadow over the first.
 */
function chain(heavy: boolean): ImpactArt {
  const width = heavy ? 2.4 : 1.6;
  const life = heavy ? INVOKE_LIFE : CHAIN_LIFE;
  return {
    life: () => life,
    paintGround(painter, frame) {
      const first = frame.hits[0];
      if (heavy && first !== undefined) {
        // The storm cloud over the first body as it lands: a soft shadow, edged in violet.
        const t = clamp01(ageOf(frame) / CLOUD_SECONDS);
        const shade = frame.reducedMotion ? 0.6 : Math.sin(Math.PI * t);
        const radius = 22 + 6 * t;
        painter.fillStyle(SHADOW, 0.3 * shade);
        painter.fillPoints(groundCircle(first.at, radius), true);
        painter.lineStyle(1.2, GLOW, 0.5 * shade);
        painter.strokePoints(groundCircle(first.at, radius), true);
      }
      for (const [index, hit] of frame.hits.entries()) {
        const landed = from(frame, hopStart(index, frame.reducedMotion));
        if (landed === undefined) {
          continue;
        }
        paintStruckGround(painter, hit, landed, frame.seed + index);
        if (heavy) {
          paintCrackRing(
            painter,
            hit.at,
            1 - clamp01(ageOf(landed) / INVOKE_LIFE),
            frame.seed + 40 + index,
          );
        }
      }
    },
    paintAir(painter, frame) {
      const last = frame.hits.length - 1;
      for (const [index, hit] of frame.hits.entries()) {
        const landed = from(frame, hopStart(index, frame.reducedMotion));
        if (landed === undefined) {
          continue;
        }
        const seed = frame.seed * 31 + index;
        const to = chestOf(hit);
        const before = frame.hits[index - 1];
        const start = before === undefined ? skyOver(to, seed) : chestOf(before);
        const jag = before === undefined ? 10 : 7;
        paintStrikeBolt(painter, start, to, landed, seed, width, jag);
        if (heavy) {
          paintStrikeBolt(painter, start, to, landed, seed + 500, width * 0.5, jag * 1.4);
        }
        paintStruck(painter, hit, landed, seed, heavy ? 6 : 5);
        if (index === last && index > 0) {
          paintSparks(painter, to, 14, 8, ageOf(landed) / FIZZLE_SECONDS, seed + 9);
        }
      }
    },
    bounds: nearbyBounds,
  };
}

export const CHAIN_LIGHTNING: SkillSignature = capped({ impact: chain(false) });
export const INVOKE_LIGHTNING: SkillSignature = capped({ impact: chain(true) });

// --- Arc Lightning ------------------------------------------------------

/** When Arc Lightning's fan leaps off its target, s. */
const ARC_FAN_AT = 0.04;

export const ARC_LIGHTNING: SkillSignature = capped({
  impact: {
    life: () => 0.55,
    paintGround(painter, frame) {
      for (const [index, hit] of frame.hits.entries()) {
        const landed = from(frame, index === 0 || frame.reducedMotion ? 0 : ARC_FAN_AT);
        if (landed !== undefined) {
          paintStruckGround(painter, hit, landed, frame.seed + index);
        }
      }
    },
    paintAir(painter, frame) {
      const [target, ...others] = frame.hits;
      if (target === undefined) {
        return;
      }
      const seed = frame.seed * 31;
      const chest = chestOf(target);
      paintStrikeBolt(painter, skyOver(chest, seed), chest, frame, seed);
      paintStruck(painter, target, frame, seed);
      // Overcast: arcs leap sideways off the target to the others at once, a fan and not a chain.
      const fan = from(frame, frame.reducedMotion ? 0 : ARC_FAN_AT);
      if (fan === undefined) {
        return;
      }
      for (const [index, hit] of others.entries()) {
        paintStrikeBolt(painter, chest, chestOf(hit), fan, seed + 1 + index, 1.4, 7);
        paintStruck(painter, hit, fan, seed + 1 + index, 4);
      }
    },
    bounds: nearbyBounds,
  },
});

// --- Ride the Lightning -------------------------------------------------

const RIDE_CAST: CastArt = {
  paintGround: none,
  paintAir(painter, frame) {
    if (frame.beat.phase !== "casting") {
      return;
    }
    // The caster crackles: arcs run down it from hand to feet, re-jittered as it builds.
    const shape = frame.seed + 101 * Math.floor(flicker(frame.clock, frame.reducedMotion, 20));
    const grow = frame.reducedMotion ? 1 : frame.beat.progress;
    for (let arc = 0; arc < 3; arc += 1) {
      const side = (noise(shape, 600 + arc) - 0.5) * 14;
      const top = { x: frame.hand.x + side, y: frame.hand.y + 2 * arc };
      const bottom = {
        x: frame.feet.x + side * 0.6,
        y: frame.hand.y + (frame.feet.y - frame.hand.y) * (0.4 + 0.6 * grow),
      };
      painter.lineStyle(2.4, GLOW, 0.3 + 0.3 * grow);
      painter.strokePoints(lightningPath(shape + arc, top, bottom, 3), false);
      painter.lineStyle(0.9, CORE, 0.6 + 0.4 * grow);
      painter.strokePoints(lightningPath(shape + arc, top, bottom, 3), false);
    }
  },
};

/** Ride the Lightning's discharge ring: how long it runs out to the adjacent radius, s. */
const RIDE_RING_SECONDS = 0.3;

/**
 * Where the caster landed: its hand and its feet now; the first body's
 * spot once it has gone.
 */
function arrivalOf(frame: ImpactFrame): { hand: Point; feet: Point } | undefined {
  const first = frame.hits[0];
  if (first === undefined) {
    return undefined;
  }
  return frame.caster === undefined || frame.casterFeet === undefined
    ? { hand: chestOf(first), feet: first.at }
    : { hand: frame.caster, feet: frame.casterFeet };
}

export const RIDE_THE_LIGHTNING: SkillSignature = capped({
  cast: RIDE_CAST,
  impact: {
    life: () => 0.55,
    paintGround(painter, frame) {
      const arrival = arrivalOf(frame);
      if (arrival === undefined) {
        return;
      }
      // A white discharge ring out to the adjacent radius: the reach of the blind.
      const t = frame.reducedMotion ? 1 : easeOut(clamp01(frame.age / RIDE_RING_SECONDS));
      const fade = frame.reducedMotion ? 0.6 : 1 - clamp01((frame.age - 0.2) / 0.3);
      paintGroundRing(painter, arrival.feet, ADJACENT * (0.3 + 0.7 * t), fade);
      paintSparks(painter, arrival.feet, ADJACENT, 12, ageOf(frame) / 0.4, frame.seed);
    },
    paintAir(painter, frame) {
      const arrival = arrivalOf(frame);
      if (arrival === undefined) {
        return;
      }
      // The caster rides a bolt down onto where it lands. The spot it left
      // is gone from the frame by the time it strikes, so the bolt comes
      // from the sky (#5291).
      const seed = frame.seed * 31;
      paintStrikeBolt(painter, skyOver(arrival.feet, seed), arrival.feet, frame, seed, 2.6, 8);
      paintChestFlash(painter, arrival.hand, ageOf(frame) / 0.15, 5);
      for (const [index, hit] of frame.hits.entries()) {
        if (hit.damage > 0) {
          // Its foe target is struck point-blank from where it landed.
          paintStrikeBolt(painter, arrival.hand, chestOf(hit), frame, seed + 1 + index, 1.6, 4);
          paintStruck(painter, hit, frame, seed + 1 + index);
        } else {
          paintBlinded(painter, hit, frame);
        }
      }
    },
    bounds: nearbyBounds,
  },
});

// --- Lightning Touch ----------------------------------------------------

/** When Lightning Touch's forks jump off the touched foe, s. */
const TOUCH_FORK_AT = 0.04;
const TOUCH_GLASS_SECONDS = 0.5;

export const LIGHTNING_TOUCH: SkillSignature = capped({
  impact: {
    life: () => 0.55,
    paintGround(painter, frame) {
      for (const [index, hit] of frame.hits.entries()) {
        paintStruckGround(painter, hit, frame, frame.seed + index);
      }
    },
    paintAir(painter, frame) {
      const [touched, ...adjacent] = frame.hits;
      if (touched === undefined) {
        return;
      }
      const age = ageOf(frame);
      const seed = frame.seed * 31;
      const chest = chestOf(touched);
      // A point-blank discharge from the hand, then forks to each adjacent foe.
      const hand = frame.caster ?? { x: chest.x - 14, y: chest.y - 6 };
      paintStrikeBolt(painter, hand, chest, frame, seed, 1.8, 4);
      const forks = from(frame, frame.reducedMotion ? 0 : TOUCH_FORK_AT);
      if (forks !== undefined) {
        for (const [index, hit] of adjacent.entries()) {
          paintStrikeBolt(painter, chest, chestOf(hit), forks, seed + 1 + index, 1, 5);
        }
      }
      for (const [index, hit] of frame.hits.entries()) {
        paintStruck(painter, hit, frame, seed + index, index === 0 ? 5 : 3);
        // The glass cracks over each body as it lands: the Cracked Armor read.
        const glass = frame.reducedMotion
          ? 1
          : clamp01((age - 0.08) / 0.07) *
            (1 - clamp01((age - 0.15) / (TOUCH_GLASS_SECONDS - 0.15)));
        paintCrackedGlass(painter, hit, 0.85 * glass, frame.seed + 70 + index);
      }
    },
    bounds: nearbyBounds,
  },
});

// --- Thunderclap --------------------------------------------------------

const CLAP_LIFE = 0.9;
/** How long its shockwave takes to run out to the nearby radius, s. */
const CLAP_WAVE_SECONDS = 0.35;
/** Under reduced motion, the wave held part way out. */
const CLAP_HELD = 0.7;

export const THUNDERCLAP: SkillSignature = capped({
  impact: {
    life: () => CLAP_LIFE,
    paintGround(painter, frame) {
      const age = ageOf(frame);
      const radius = Math.max(frame.radius, ADJACENT);
      const t = frame.reducedMotion ? CLAP_HELD : clamp01(frame.age / CLAP_WAVE_SECONDS);
      const out = radius * easeOut(t);
      const fade = frame.reducedMotion ? 0.7 : 1 - clamp01((frame.age - 0.25) / 0.35);
      // The crack of light at its heart, left in the ground.
      paintCrackRing(painter, frame.at, 1 - clamp01(age / CLAP_LIFE), frame.seed);
      if (fade <= 0) {
        return;
      }
      // The shockwave: a white-violet front, and the pressure band behind it as a pale double ring.
      paintGroundRing(painter, frame.at, out, fade, 2.4);
      painter.lineStyle(1, GUST, 0.6 * fade);
      for (const behind of [7, 11]) {
        const band = Math.max(0, out - behind);
        painter.strokePoints(groundCircle(frame.at, band), true);
      }
      // Dust kicked up at its edge.
      for (let puff = 0; puff < 14; puff += 1) {
        const angle = (2 * Math.PI * (puff + noise(frame.seed, 620 + puff))) / 14;
        const size = 2 + 2.5 * noise(frame.seed, 640 + puff) + 2 * t;
        painter.fillStyle(DUST, 0.5 * fade);
        painter.fillCircle(
          frame.at.x + Math.cos(angle) * out,
          frame.at.y + Math.sin(angle) * out - 2 * t,
          size,
        );
      }
    },
    paintAir(painter, frame) {
      const [target] = frame.hits;
      const age = ageOf(frame);
      const seed = frame.seed * 31;
      if (target !== undefined) {
        // The clap itself: a short bolt into the target, the crack of light at the heart.
        const chest = chestOf(target);
        paintStrikeBolt(
          painter,
          { x: chest.x + 6, y: chest.y - SKY * 0.5 },
          chest,
          frame,
          seed,
          2.4,
        );
        paintChestFlash(painter, chest, age / 0.18, 7);
      }
      for (const [index, hit] of frame.hits.entries()) {
        const struck = from(frame, index === 0 ? 0 : waveReaches(frame, hit));
        if (struck !== undefined) {
          paintStruck(painter, hit, struck, seed + index, index === 0 ? 0 : 4);
        }
      }
    },
    // The family's one shake, and a light one (#5291).
    shake: { ms: 80, intensity: 0.002 },
    bounds: nearbyBounds,
  },
});

/** When Thunderclap's wave reaches `hit`, s: all at once under reduced motion. */
export function waveReaches(frame: ImpactFrame, hit: ImpactHit): number {
  if (frame.reducedMotion) {
    return 0;
  }
  const radius = Math.max(frame.radius, ADJACENT);
  const away = Math.hypot(hit.at.x - frame.at.x, hit.at.y - frame.at.y);
  // Inverts the wave's ease-out: the share of its run at which it is `away` out.
  const share = 1 - Math.sqrt(1 - clamp01(away / radius));
  return share * CLAP_WAVE_SECONDS;
}

// --- Blinding Surge -----------------------------------------------------

const SURGE_SECONDS = 0.4;

export const BLINDING_SURGE: SkillSignature = capped({
  impact: {
    life: () => 0.55,
    paintGround(painter, frame) {
      const [target, ...adjacent] = frame.hits;
      if (target === undefined) {
        return;
      }
      // Against an attacker its adjacent foes are struck too: the flare is bigger, with sparks.
      const bonus = adjacent.some((hit) => hit.damage > 0);
      const reach = ADJACENT * (bonus ? 1.4 : 1);
      if (frame.reducedMotion) {
        paintGroundRing(painter, target.at, reach, 0.4, 1.4);
      } else {
        const t = clamp01(frame.age / SURGE_SECONDS);
        paintGroundRing(painter, target.at, reach * (0.4 + 0.6 * easeOut(t)), 1 - t, 1.6);
      }
      paintStruckGround(painter, target, frame, frame.seed);
      if (bonus) {
        paintSparks(painter, target.at, reach, 16, ageOf(frame) / 0.45, frame.seed + 30);
      }
    },
    paintAir(painter, frame) {
      const [target, ...adjacent] = frame.hits;
      if (target === undefined) {
        return;
      }
      const seed = frame.seed * 31;
      const chest = chestOf(target);
      paintStrikeBolt(painter, skyOver(chest, seed), chest, frame, seed);
      paintStruck(painter, target, frame, seed);
      const bonus = adjacent.some((hit) => hit.damage > 0);
      const head = headOf(target);
      if (frame.reducedMotion) {
        // Never a flash under reduced motion: a soft glow that holds still.
        painter.fillStyle(CORE, 0.3);
        painter.fillCircle(head.x, head.y, bonus ? 9 : 7);
      } else {
        // A blinding flare at the head, wider and softer than Blinding Flash's: small and white at its heart.
        const t = clamp01(frame.age / 0.2);
        painter.fillStyle(GLOW, 0.3 * (1 - t));
        painter.fillCircle(head.x, head.y, (bonus ? 14 : 11) * (0.6 + 0.4 * easeOut(t)));
        painter.fillStyle(CORE, 1 - t);
        painter.fillCircle(head.x, head.y, bonus ? 6 : 5);
      }
      for (const [index, hit] of adjacent.entries()) {
        if (hit.damage > 0) {
          paintStrikeBolt(painter, chest, chestOf(hit), frame, seed + 1 + index, 1, 5);
          paintStruck(painter, hit, frame, seed + 1 + index, 3);
        }
        paintBlinded(painter, hit, frame);
      }
    },
    bounds: nearbyBounds,
  },
});

// --- Teinai's Wind ------------------------------------------------------

const TEINAI_SECONDS = 0.55;
/** A cold white, a breath off the gusts: Teinai's wind is cold. */
export const FROST = 0xf2f6ff;

/**
 * `streaks` gust streaks swirling round `at` at `radius`, flat on the
 * ground's tilt, `turn` rad round, `height` px up; `alpha` strong.
 */
export function paintSwirl(
  painter: SignaturePainter,
  at: Point,
  radius: number,
  turn: number,
  height: number,
  streaks: number,
  alpha: number,
  seed: number,
  colour = GUST,
): void {
  for (let streak = 0; streak < streaks; streak += 1) {
    const start = turn + (2 * Math.PI * (streak + 0.4 * noise(seed, 660 + streak))) / streaks;
    const lift = height * (0.3 + 0.7 * noise(seed, 680 + streak));
    const span = 0.7 + 0.4 * noise(seed, 700 + streak);
    const reach = radius * (0.8 + 0.3 * noise(seed, 720 + streak));
    const points: Point[] = [];
    for (let step = 0; step <= 6; step += 1) {
      const angle = start - (span * step) / 6;
      points.push({
        x: at.x + Math.cos(angle) * reach,
        y: at.y + Math.sin(angle) * reach * FLAT - lift,
      });
    }
    painter.lineStyle(1.4, colour, alpha);
    painter.strokePoints(points, false);
  }
}

export const TEINAIS_WIND: SkillSignature = capped({
  impact: {
    life: () => TEINAI_SECONDS,
    paintGround: none,
    paintAir(painter, frame) {
      const [target] = frame.hits;
      if (target === undefined) {
        return;
      }
      // A cold-white wind ring sweeping once round the target, out to the adjacent foes.
      const t = frame.reducedMotion ? 0.5 : clamp01(frame.age / TEINAI_SECONDS);
      const fade = frame.reducedMotion ? 0.6 : Math.sin(Math.PI * t);
      const turn = 2 * Math.PI * easeOut(t);
      paintSwirl(
        painter,
        target.at,
        ADJACENT * 0.8,
        turn,
        target.tall * 0.6,
        7,
        fade,
        frame.seed,
        FROST,
      );
      paintSwirl(
        painter,
        target.at,
        ADJACENT * 0.5,
        turn * 1.3,
        target.tall * 0.9,
        4,
        0.7 * fade,
        frame.seed + 1,
      );
      for (const [index, hit] of frame.hits.entries()) {
        // A chill breath of frost on each body it struck.
        const chest = chestOf(hit);
        painter.fillStyle(FROST, 0.3 * fade);
        painter.fillCircle(chest.x, chest.y, 5 + noise(frame.seed, 740 + index) * 2);
      }
    },
    bounds: nearbyBounds,
  },
});

// --- Whirlwind ----------------------------------------------------------

const WHIRL_SECONDS = 0.6;
/** Leaves flung out with the dust: a dry olive, a hand off the dust. */
const LEAF = 0x8a8a4a;

/**
 * Whirlwind's centre and reach: round the caster, out to the farthest
 * foe it struck (nearby once Overcast), at least the adjacent radius.
 */
export function whirlOf(frame: ImpactFrame): { at: Point; radius: number } | undefined {
  const first = frame.hits[0];
  if (first === undefined) {
    return undefined;
  }
  const at = frame.casterFeet ?? frame.at;
  const farthest = Math.max(
    ...frame.hits.map((hit) => Math.hypot(hit.at.x - at.x, hit.at.y - at.y)),
  );
  return { at, radius: farthest > ADJACENT * 1.2 ? AREA_NEARBY : ADJACENT };
}

export const WHIRLWIND: SkillSignature = capped({
  impact: {
    life: () => WHIRL_SECONDS,
    paintGround(painter, frame) {
      const whirl = whirlOf(frame);
      if (whirl === undefined) {
        return;
      }
      // Dust and leaves flung outward round the caster.
      const t = frame.reducedMotion ? 0.5 : clamp01(frame.age / WHIRL_SECONDS);
      const fade = frame.reducedMotion ? 0.6 : 1 - t;
      for (let bit = 0; bit < 16; bit += 1) {
        const angle = 2 * Math.PI * noise(frame.seed, 760 + bit) + 2 * t;
        const out =
          whirl.radius * (0.3 + 0.8 * easeOut(t)) * (0.6 + 0.4 * noise(frame.seed, 780 + bit));
        const x = whirl.at.x + Math.cos(angle) * out;
        const y = whirl.at.y + Math.sin(angle) * out;
        if (bit % 4 === 0) {
          painter.fillStyle(LEAF, 0.8 * fade);
          painter.fillTriangle(x - 2, y - 3 * t, x + 2, y - 3 * t - 1, x, y - 3 * t + 1.2);
        } else {
          painter.fillStyle(DUST, 0.45 * fade);
          painter.fillCircle(x, y, 2 + 2.5 * t);
        }
      }
    },
    paintAir(painter, frame) {
      const whirl = whirlOf(frame);
      if (whirl === undefined) {
        return;
      }
      // A spiral of gust streaks round the caster, out to the area's edge.
      const t = frame.reducedMotion ? 0.6 : clamp01(frame.age / WHIRL_SECONDS);
      const fade = frame.reducedMotion ? 0.6 : Math.sin(Math.PI * Math.min(1, t * 1.4));
      const turn = 3 * Math.PI * t;
      for (const [ring, share] of [0.35, 0.65, 1].entries()) {
        paintSwirl(
          painter,
          whirl.at,
          whirl.radius * share * (0.5 + 0.5 * easeOut(t)),
          turn * (1.4 - 0.3 * ring),
          18 + 10 * ring,
          4 + ring,
          0.75 * fade,
          frame.seed + ring,
        );
      }
      // A knocked-down foe tumbles a short streak away from the caster.
      for (const [index, hit] of frame.hits.entries()) {
        if (!hit.knocked) {
          continue;
        }
        const away = Math.atan2(hit.at.y - whirl.at.y, hit.at.x - whirl.at.x);
        for (let streak = 0; streak < 3; streak += 1) {
          const height = hit.tall * (0.2 + 0.25 * streak);
          const behind = 6 + 14 * (frame.reducedMotion ? 0.5 : easeOut(t));
          const side = (noise(frame.seed, 800 + index * 3 + streak) - 0.5) * 6;
          painter.lineStyle(1.2, GUST, 0.7 * fade);
          painter.lineBetween(
            hit.at.x - Math.cos(away) * behind + side,
            hit.at.y - height - Math.sin(away) * behind,
            hit.at.x - Math.cos(away) * 4 + side,
            hit.at.y - height - Math.sin(away) * 4,
          );
        }
      }
    },
    bounds: nearbyBounds,
  },
});

export const AIR_AREAS_SIGNATURES: SignatureTable = {
  // Air Magic chains and areas (#5291).
  "elementalist.chain-lightning": CHAIN_LIGHTNING,
  "elementalist.invoke-lightning": INVOKE_LIGHTNING,
  "elementalist.arc-lightning": ARC_LIGHTNING,
  "elementalist.ride-the-lightning": RIDE_THE_LIGHTNING,
  "elementalist.lightning-touch": LIGHTNING_TOUCH,
  "elementalist.thunderclap": THUNDERCLAP,
  "elementalist.blinding-surge": BLINDING_SURGE,
  "elementalist.teinais-wind": TEINAIS_WIND,
  "elementalist.whirlwind": WHIRLWIND,
};
