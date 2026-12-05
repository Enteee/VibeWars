import { getSkill } from "@vibewars/game-core";

import type { CastBeat } from "./attack-clock.js";
import type { ParticleKind } from "./combat-particles.js";
import { skillColour } from "./skill-colours.js";

/**
 * The glow at a caster's weapon (#3320, docs/art/3191-skill-visuals.md, the
 * study's top row): it appears small in the skill's type colour as a cast
 * starts and grows with its progress; a cast that runs out flashes white
 * and fades; one stopped short shrinks to nothing and greys. Reduced
 * motion keeps the growth, a size, but fades out without a flash or a
 * shrink. An attack skill has none: its wind-up is its beat.
 *
 * No Phaser here, so it is tested in Node.
 */

export interface CastGlow {
  readonly radius: number;
  readonly alpha: number;
  readonly colour: number;
}

const START_RADIUS = 7;
const START_ALPHA = 0.4;
const FULL_RADIUS = 12;
const FULL_ALPHA = 0.55;
const FLASH_RADIUS = 16;
const FLASH_ALPHA = 0.6;
const FLASH_COLOUR = 0xffffff;
/** What a fizzled glow greys to: the slate of a spent cast. */
const SPENT_COLOUR = 0x8a8f98;
/** The study's glow is a disc round a core this much of its radius, this much more opaque. */
export const CAST_GLOW_CORE = 0.45;
export const CAST_GLOW_CORE_LIFT = 0.3;
export const FLASH_SECONDS = 0.15;
export const FIZZLE_SECONDS = 0.2;

const unit = (t: number): number => Math.max(0, Math.min(1, t));
const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;

/** `from` turned toward `to` by `t`, channel by channel. */
function mix(from: number, to: number, t: number): number {
  const channel = (shift: number): number =>
    Math.round(lerp((from >> shift) & 0xff, (to >> shift) & 0xff, t)) << shift;
  return channel(16) | channel(8) | channel(0);
}

/** The glow `progress` 0 … 1 through a cast. */
function growing(progress: number, colour: number): CastGlow {
  const t = unit(progress);
  return {
    radius: lerp(START_RADIUS, FULL_RADIUS, t),
    alpha: lerp(START_ALPHA, FULL_ALPHA, t),
    colour,
  };
}

/** The glow a spell cast's `beat` shows; `undefined` for none. */
export function castGlow(beat: CastBeat | undefined, reducedMotion: boolean): CastGlow | undefined {
  if (beat === undefined) {
    return undefined;
  }
  const skill = getSkill(beat.skillId);
  if (skill === undefined || skill.attack !== undefined) {
    return undefined;
  }
  const colour = skillColour(skill);
  switch (beat.phase) {
    case "casting":
      return growing(beat.progress, colour);
    case "released": {
      const t = beat.since / FLASH_SECONDS;
      if (t >= 1) {
        return undefined;
      }
      if (reducedMotion) {
        const full = growing(1, colour);
        return { ...full, alpha: full.alpha * (1 - t) };
      }
      return { radius: FLASH_RADIUS, alpha: FLASH_ALPHA * (1 - t), colour: FLASH_COLOUR };
    }
    case "stopped": {
      const t = beat.since / FIZZLE_SECONDS;
      if (t >= 1) {
        return undefined;
      }
      const from = growing(beat.progress, colour);
      return {
        radius: reducedMotion ? from.radius : from.radius * (1 - t),
        alpha: from.alpha * (1 - t),
        colour: mix(colour, SPENT_COLOUR, t),
      };
    }
  }
}

/** What a caster's glow throws this frame (#4660): `count` motes of `kind` in `colour`. */
export interface CastMotes {
  readonly kind: ParticleKind;
  readonly count: number;
  readonly colour: number;
}

/** How far out round the glow gather motes start, px (#4660). */
export const CAST_MOTE_RING = 40;
/** Gather motes a second as a cast starts, and as it ends: more as it nears. */
export const GATHER_RATE: readonly [number, number] = [6, 30];
/** How many motes a released cast bursts out, drawn from this range. */
export const RELEASE_MOTES: readonly [number, number] = [8, 12];
/** How many grey motes a fizzled cast scatters, drawn from this range. */
export const FIZZLE_MOTES: readonly [number, number] = [4, 6];

/**
 * How many gather motes a cast of `seconds` has thrown by `progress`: the
 * rate, rising straight from its first to its last, summed over the time
 * so far. It starts at one, so the shortest cast still throws a mote.
 */
function gathered(progress: number, seconds: number): number {
  const [first, last] = GATHER_RATE;
  const p = unit(progress);
  return 1 + seconds * (first * p + ((last - first) * p * p) / 2);
}

function drawn([low, high]: readonly [number, number], seed: number): number {
  return low + (Math.abs(seed) % (high - low + 1));
}

/**
 * The motes a spell cast's glow throws this frame, `beat` now and
 * `previous` last frame (#4660): on a cast, the gather motes counted
 * between the two progresses, so a slow frame throws as many as two
 * quick ones; on the frame it goes off, one burst; on the frame it is
 * stopped short, one grey scatter. A beat that starts over, a new cast,
 * counts from nothing. None wherever `castGlow` shows no glow; the burst's
 * size is drawn from `seed`.
 */
export function castMotes(
  beat: CastBeat | undefined,
  previous: CastBeat | undefined,
  seed: number,
): CastMotes | undefined {
  if (beat === undefined || castGlow(beat, false) === undefined) {
    return undefined;
  }
  const skill = getSkill(beat.skillId);
  if (skill === undefined) {
    return undefined;
  }
  const same = previous?.skillId === beat.skillId;
  switch (beat.phase) {
    case "casting": {
      const before =
        same && previous.phase === "casting" && previous.progress <= beat.progress
          ? Math.floor(gathered(previous.progress, beat.seconds))
          : 0;
      const count = Math.floor(gathered(beat.progress, beat.seconds)) - before;
      return count > 0 ? { kind: "gather", count, colour: skillColour(skill) } : undefined;
    }
    case "released":
      return same && previous.phase === "released" && previous.since <= beat.since
        ? undefined
        : { kind: "release", count: drawn(RELEASE_MOTES, seed), colour: skillColour(skill) };
    case "stopped":
      return same && previous.phase === "stopped" && previous.since <= beat.since
        ? undefined
        : { kind: "release", count: drawn(FIZZLE_MOTES, seed), colour: SPENT_COLOUR };
  }
}
