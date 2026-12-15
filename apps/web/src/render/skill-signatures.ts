/**
 * Skills' signature looks (#5272, ADR-0070): a skill named here draws its
 * own art, chosen from its name and description, on top of the type
 * language of docs/art/3191-skill-visuals.md. Render only: every timing
 * comes from the snapshot and the skill catalog, never the wire.
 */

import type { Skill } from "@vibewars/game-core";

import type { Box } from "./graphics-cull.js";
import { METEOR_SHOWER } from "./meteor-shower.js";

export interface Point {
  readonly x: number;
  readonly y: number;
}

/** What a pulse area's art paints with: a Phaser Graphics fits. */
export interface SignaturePainter {
  fillStyle(colour: number, alpha: number): unknown;
  fillCircle(x: number, y: number, radius: number): unknown;
  fillPoints(points: readonly Point[], closeShape: boolean): unknown;
  strokePoints(points: readonly Point[], closeShape: boolean): unknown;
  fillTriangle(x0: number, y0: number, x1: number, y1: number, x2: number, y2: number): unknown;
  lineStyle(width: number, colour: number, alpha: number): unknown;
  lineBetween(x0: number, y0: number, x1: number, y1: number): unknown;
  strokeCircle(x: number, y: number, radius: number): unknown;
}

/** One frame of a pulse area, as its art sees it. */
export interface GroundPulseFrame {
  /** Its centre, world px, lifted by its layer's height. */
  readonly x: number;
  readonly y: number;
  readonly radius: number;
  /** The match clock now, and when the area began and ends, s. */
  readonly clock: number;
  readonly startedAt: number;
  readonly endsAt: number;
  /** When each of its pulses lands, match clock s (`pulseTimes`). */
  readonly pulses: readonly number[];
  readonly reducedMotion: boolean;
  /** Varies one area's art from the next: its debris, its scorch's shape. */
  readonly seed: number;
}

/** A pulse ground effect's own look, drawn each frame from its pulse schedule. */
export interface GroundPulseArt {
  /** Paints what lies on the ground this frame: over its pool, under its edge. */
  paintGround(painter: SignaturePainter, frame: GroundPulseFrame): void;
  /** Paints a strike's light this frame: over the area's edge and flames, under bodies. */
  paintBurst(painter: SignaturePainter, frame: GroundPulseFrame): void;
  /** Paints what flies this frame: over bodies, like a shot. */
  paintAir(painter: SignaturePainter, frame: GroundPulseFrame): void;
  /** Paints what it leaves on the ground at `alpha`, once the area is gone. */
  paintAftermath(painter: SignaturePainter, frame: GroundPulseFrame, alpha: number): void;
  /** The share of its pool's alpha it keeps this frame: dimmed under what the art lays down. */
  poolShare(frame: GroundPulseFrame): number;
  /** How long that aftermath takes to fade out, s. */
  readonly aftermathSeconds: number;
  /** The camera's jolt as a pulse lands on screen: ms, and a share of the view. */
  readonly shake: { readonly ms: number; readonly intensity: number };
  /** Everything it may paint for an area at `x`, `y`, world px. */
  bounds(x: number, y: number, radius: number): Box;
}

/** A skill's own look (#5272), on top of the type language of docs/art/3191-skill-visuals.md. */
export interface SkillSignature {
  /** A pulse ground effect: drawn each frame from its pulse schedule. */
  readonly groundPulse?: GroundPulseArt;
}

export const SKILL_SIGNATURES: Readonly<Partial<Record<string, SkillSignature>>> = {
  "elementalist.meteor-shower": { groundPulse: METEOR_SHOWER },
};

export function signatureOf(skillId: string): SkillSignature | undefined {
  return SKILL_SIGNATURES[skillId];
}

/**
 * When each pulse of `skill`'s ground effect lands, match clock s, for an
 * area that began at `startedAt` (its `endsAt - durationSeconds`): none
 * for a skill whose ground effect does not pulse.
 */
export function pulseTimes(skill: Skill, startedAt: number): number[] {
  for (const effect of skill.effects) {
    if (effect.kind === "create-ground-effect" && effect.act.kind === "pulse") {
      const { count, everySeconds, delaySeconds } = effect.act.pulse;
      return Array.from({ length: count }, (_, k) => startedAt + delaySeconds + k * everySeconds);
    }
  }
  return [];
}

/** The pulses that landed after `from` and by `to`, match clock s. */
export function pulsesBetween(pulses: readonly number[], from: number, to: number): number[] {
  return pulses.filter((pulse) => pulse > from && pulse <= to);
}
