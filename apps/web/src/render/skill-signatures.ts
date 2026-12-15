import type { Skill } from "@vibewars/game-core";

import { seeded } from "./zone-painter.js";

/**
 * Signature skill visuals (#5272, ADR-0070): a skill's own look, chosen
 * from its name and description, drawn on top of the type language of
 * docs/art/3191-skill-visuals.md. Render-only: every beat is worked out
 * from snapshot data already on the wire. No Phaser here, so it is tested
 * in Node.
 */

/** The painting calls a signature needs, in Phaser `Graphics` terms. */
export interface SignaturePainter {
  fillStyle(colour: number, alpha: number): void;
  fillCircle(x: number, y: number, radius: number): void;
  lineStyle(width: number, colour: number, alpha: number): void;
  lineBetween(x1: number, y1: number, x2: number, y2: number): void;
  /**
   * Something struck at (`x`, `y`) between the last frame and this one:
   * the scene throws its debris and shakes if it is seen. Never called
   * under reduced motion.
   */
  impact(x: number, y: number, radius: number, seed: number): void;
}

/** One pulse ground effect this frame, as `GroundPulseArt` reads it. */
export interface GroundPulseInput {
  /** The ground effect's id: the seed of its own look. */
  readonly id: number;
  /** Its centre as drawn, lifted to its layer. */
  readonly x: number;
  readonly y: number;
  readonly radius: number;
  readonly layer: number;
  /** The match clock this frame, and the one it was drawn at the frame before. */
  readonly clock: number;
  readonly since: number;
  readonly startedAt: number;
  /** The match clock it ends at; past it only its scorch is left, fading. */
  readonly endsAt: number;
  /** When each pulse strikes, on the match clock (`pulseTimes`). */
  readonly pulses: readonly number[];
  readonly reducedMotion: boolean;
}

/** Draws a pulse ground effect's own look each frame, after its pool and before its edge. */
export type GroundPulseArt = (input: GroundPulseInput, painter: SignaturePainter) => void;

/** A skill's own look (#5272), on top of the type language of docs/art/3191-skill-visuals.md. */
export interface SkillSignature {
  /** A pulse ground effect: drawn each frame from its pulse schedule. */
  readonly groundPulse?: GroundPulseArt;
  /** How far past its area it draws, px: the scene culls it by that much more. */
  readonly reach: number;
  /** How long it is still drawn once its ground effect is gone, s. */
  readonly lingerSeconds: number;
}

/**
 * When `skill`'s pulse ground effect strikes, on the match clock, for one
 * that started at `startedAt`; empty for a skill that makes none.
 */
export function pulseTimes(skill: Skill, startedAt: number): readonly number[] {
  for (const effect of skill.effects) {
    if (effect.kind !== "create-ground-effect" || effect.act.kind !== "pulse") {
      continue;
    }
    const { count, everySeconds, delaySeconds } = effect.act.pulse;
    return Array.from({ length: count }, (_, k) => startedAt + delaySeconds + k * everySeconds);
  }
  return [];
}

/** How long before a strike its shadow and falling rock show, s. */
export const METEOR_TELEGRAPH_SECONDS = 1;
/** How long an unforeseen strike's streak lasts, ending on it, s. */
export const METEOR_STREAK_SECONDS = 0.15;
/** How long a strike's flash lasts, s, and how much wider than the area it is. */
export const METEOR_FLASH_SECONDS = 0.15;
export const METEOR_FLASH_SCALE = 1.3;
/** How long the scorch takes to fade once the shower ends, s. */
export const METEOR_SCORCH_FADE_SECONDS = 1.5;
/** How high the rock starts, px, falling from the upper left: the house light (visual-style §2). */
export const METEOR_FALL_HEIGHT = 240;
const FALL_SLANT = 0.6;
/** The shadow's radius as it first shows, of the area's. */
export const METEOR_SHADOW_FROM = 0.3;
const SHADOW_COLOUR = 0x140c08;
const SHADOW_ALPHA = 0.45;
const ROCK_RADIUS = 6;
const ROCK_COLOUR = 0x3b2418;
const ROCK_LIT = 0xffb347;
const ROCK_GLOW = 0xff7a1f;
const TRAIL_DISCS = 6;
const TRAIL_LENGTH = 52;
const TRAIL_HEAD = 0xffd27a;
const FLASH_COLOUR = 0xfff1c9;
const FLASH_ALPHA = 0.6;
const SCORCH_COLOUR = 0x1a120d;
const SCORCH_CORE = 0x0d0806;
const SCORCH_ALPHA = 0.55;
const CRACK_COLOUR = 0x6a3214;
const CRACKS = 7;

/** Where the rock falling on (`x`, `y`) is, `t` from 0 (starting) to 1 (striking): it speeds up as it falls. */
function rockAt(x: number, y: number, t: number): { readonly x: number; readonly y: number } {
  const left = (1 - t * t) * METEOR_FALL_HEIGHT;
  return { x: x - left * FALL_SLANT, y: y - left };
}

function paintScorch(input: GroundPulseInput, painter: SignaturePainter, fade: number): void {
  const { x, y, radius } = input;
  painter.fillStyle(SCORCH_COLOUR, SCORCH_ALPHA * fade);
  painter.fillCircle(x, y, radius * 0.8);
  painter.fillStyle(SCORCH_CORE, SCORCH_ALPHA * 0.6 * fade);
  painter.fillCircle(x, y, radius * 0.45);
  const random = seeded(input.id);
  painter.lineStyle(1.5, CRACK_COLOUR, 0.6 * fade);
  for (let k = 0; k < CRACKS; k += 1) {
    const angle = ((k + random() * 0.6) * 2 * Math.PI) / CRACKS;
    const kink = angle + (random() - 0.5) * 0.6;
    const bend = radius * (0.35 + random() * 0.15);
    const end = radius * (0.65 + random() * 0.2);
    const bx = x + Math.cos(angle) * bend;
    const by = y + Math.sin(angle) * bend;
    painter.lineBetween(
      x + Math.cos(angle) * radius * 0.12,
      y + Math.sin(angle) * radius * 0.12,
      bx,
      by,
    );
    painter.lineBetween(bx, by, x + Math.cos(kink) * end, y + Math.sin(kink) * end);
  }
}

function paintRock(painter: SignaturePainter, x: number, y: number, t: number): void {
  // The trail streams back up the way it came, thinning and cooling.
  for (let k = TRAIL_DISCS; k >= 1; k -= 1) {
    const back = rockAt(x, y, t - (k / TRAIL_DISCS) * (TRAIL_LENGTH / METEOR_FALL_HEIGHT));
    const share = 1 - k / (TRAIL_DISCS + 1);
    painter.fillStyle(k === 1 ? TRAIL_HEAD : ROCK_GLOW, 0.55 * share);
    painter.fillCircle(back.x, back.y, ROCK_RADIUS * (0.4 + 0.6 * share));
  }
  const at = rockAt(x, y, t);
  painter.fillStyle(ROCK_GLOW, 0.35);
  painter.fillCircle(at.x, at.y, ROCK_RADIUS * 2);
  painter.fillStyle(ROCK_COLOUR, 1);
  painter.fillCircle(at.x, at.y, ROCK_RADIUS);
  painter.fillStyle(ROCK_LIT, 1);
  painter.fillCircle(at.x - ROCK_RADIUS * 0.35, at.y - ROCK_RADIUS * 0.35, ROCK_RADIUS * 0.5);
}

/**
 * Meteor Shower (#5272): each strike is foreseen by a shadow growing on
 * the ground and a burning rock falling on it from the upper left; it
 * lands in a flash and a spray of debris, and leaves a cracked scorch
 * until the shower ends. A strike with no time to be foreseen, the first,
 * is a streak instead. Under reduced motion nothing falls: the shadow is
 * shown whole and the flash held.
 */
export const meteorShowerArt: GroundPulseArt = (input, painter) => {
  const { x, y, radius, clock, since, startedAt, endsAt, pulses, reducedMotion } = input;
  const first = pulses[0];
  if (first !== undefined && first < endsAt && clock >= first) {
    const fade =
      clock <= endsAt ? 1 : Math.max(0, 1 - (clock - endsAt) / METEOR_SCORCH_FADE_SECONDS);
    if (fade > 0) {
      paintScorch(input, painter, fade);
    }
  }
  for (const pulse of pulses) {
    if (pulse >= endsAt) {
      continue;
    }
    const lead = pulse - clock;
    const foreseen = pulse - startedAt >= METEOR_TELEGRAPH_SECONDS;
    const fall = foreseen ? METEOR_TELEGRAPH_SECONDS : METEOR_STREAK_SECONDS;
    if (lead > 0 && lead <= fall) {
      const t = 1 - lead / fall;
      if (foreseen) {
        const grown = reducedMotion ? 1 : METEOR_SHADOW_FROM + (1 - METEOR_SHADOW_FROM) * t;
        painter.fillStyle(SHADOW_COLOUR, SHADOW_ALPHA * (reducedMotion ? 1 : 0.5 + 0.5 * t));
        painter.fillCircle(x, y, radius * grown);
      }
      if (!reducedMotion) {
        paintRock(painter, x, y, t);
      }
    }
    const age = clock - pulse;
    if (age >= 0 && age < METEOR_FLASH_SECONDS) {
      const alpha = reducedMotion ? FLASH_ALPHA : FLASH_ALPHA * (1 - age / METEOR_FLASH_SECONDS);
      painter.fillStyle(FLASH_COLOUR, alpha);
      painter.fillCircle(x, y, radius * METEOR_FLASH_SCALE);
      painter.fillStyle(0xffffff, alpha);
      painter.fillCircle(x, y, radius * 0.6);
    }
    if (!reducedMotion && since < pulse && pulse <= clock) {
      painter.impact(x, y, radius, input.id * 7 + pulses.indexOf(pulse));
    }
  }
};

export const SKILL_SIGNATURES: Readonly<Partial<Record<string, SkillSignature>>> = {
  "elementalist.meteor-shower": {
    groundPulse: meteorShowerArt,
    reach: METEOR_FALL_HEIGHT,
    lingerSeconds: METEOR_SCORCH_FADE_SECONDS,
  },
};

/** `skillId`'s own look, or `undefined` for one drawn by its type alone. */
export function signatureOf(skillId: string): SkillSignature | undefined {
  return SKILL_SIGNATURES[skillId];
}
