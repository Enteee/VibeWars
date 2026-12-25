/**
 * The Assassin's Deadly Arts board H (epic #5273), as the asset-designer's
 * study draws it (docs/art/5273-steel-steps-study.md, #5966): steel's step
 * (H1, #6008). The three hexes that step wear board G's scar, steel-hexes.ts.
 *
 * The step is two ends and no path: the Assassin's shadow cut in two along
 * the way she went, where she leaves, and two shells shut on her where she
 * lands. A line between them would say a dash or a shot. Hard edges and no
 * smoke, which is Consume Corpse's step.
 *
 * It reads the frame's `step` and nothing else, so any skill that shadow
 * steps its caster takes `STEEL_STEP` whole, or its two painters. A step too
 * short to be one, from beside the foe already, draws nothing.
 */

import { ACTOR_RADIUS } from "./arena-snapshot.js";
import type { Box } from "./graphics-cull.js";
import { boundsAround, CASTER_HAND, clamp01, STILL_FLASH } from "./signature-kit.js";
import type { ImpactArt, ImpactFrame, Point, SignaturePainter } from "./skill-signatures.js";
import { SHADOW } from "./steel-daggers.js";
import { MOTION } from "./steel-swords.js";
import { along, CASTER_TALL, STEEL_EDGE, stroke } from "./steel-vocab.js";

/** How long a step plays, s; and how long its cut lies still under reduced motion. */
export const STEP_SECONDS = 0.25;
export const STEP_STILL = 0.5;
/** How many pieces each curve is drawn in. */
const CURVE = 14;
/** The two sides of the way she went. */
const SIDES = [1, -1] as const;

/** The cut shadow, u: its radius, the gap each half starts off the cut, how far each slips; and the share it narrows by. */
const HALF_ROUND = ACTOR_RADIUS - 1;
const HALF_GAP = 1;
const SLIP = 4;
const NARROW = 0.7;
/** The share of the step the halves hold before they fade. */
const HALF_HOLD = 0.5;
/** The shells, u: how far off the rim they rest, how much farther out they start, and their thickness. */
const SHELL_OFF = 1;
const SHELL_OUT = 3.5;
const SHELL_THICK = 3;
/** The share of the step they take to shut: by 110 ms. */
const SHUT_BY = 0.45;
/** The share of a half turn each shell starts at, and spans. */
const SHELL_FROM = 0.12;
const SHELL_SPAN = 0.76;
/** How far past her rim a step paints, u. */
const STEP_REACH = 8;

type Step = NonNullable<ImpactFrame["step"]>;
/** What a step reads off its frame. */
type StepFrame = Pick<ImpactFrame, "step" | "age" | "reducedMotion">;

/** The point `on` along the way `d` from `c`, and `side` across it, u. */
const off = (c: Point, d: Point, on: number, side: number): Point => ({
  x: c.x + d.x * on - d.y * side,
  y: c.y + d.y * on + d.x * side,
});

/** `outline` in her shadow with the motion grey round it, `rim` wide, so a dark floor cannot hide it. */
function paintShadow(
  painter: SignaturePainter,
  outline: Point[],
  rim: number,
  fill: number,
  alpha: number,
): void {
  painter.fillStyle(SHADOW, fill * alpha);
  painter.fillPoints(outline, true);
  painter.lineStyle(rim, MOTION, 0.8 * alpha);
  painter.strokePoints(outline, true);
}

/** Her shadow where she left, `k` of the way through, 0..1: the halves slip apart to slivers, steel on the cut. */
function paintHalves(painter: SignaturePainter, { from, to }: Step, k: number): void {
  const way = along(from, to);
  const alpha = clamp01((1 - k) / (1 - HALF_HOLD));
  for (const side of SIDES) {
    const half = Array.from({ length: CURVE + 1 }, (_, index) => {
      const angle = (Math.PI * index) / CURVE;
      const across = HALF_GAP + SLIP * k + Math.sin(angle) * HALF_ROUND * (1 - NARROW * k);
      return off(from, way, Math.cos(angle) * HALF_ROUND + side * SLIP * k, side * across);
    });
    paintShadow(painter, half, 0.6, 0.92, alpha);
    stroke(painter, [...half.slice(0, 1), ...half.slice(-1)], 1, STEEL_EDGE, 0.95 * alpha);
  }
}

/** The shells where she lands, `k` of the way through, 0..1: shut on her rim from either side of the way she came. */
function paintShells(painter: SignaturePainter, { from, to }: Step, k: number): void {
  const way = along(from, to);
  const alpha = clamp01((1 - k) / (1 - SHUT_BY));
  const inside = ACTOR_RADIUS + SHELL_OFF + SHELL_OUT * (1 - clamp01(k / SHUT_BY));
  for (const side of SIDES) {
    const curve = (thick: number): Point[] =>
      Array.from({ length: CURVE + 1 }, (_, index) => {
        const angle = Math.PI * (SHELL_FROM + (SHELL_SPAN * index) / CURVE);
        const out = inside + thick * Math.sin((Math.PI * index) / CURVE);
        return off(to, way, Math.cos(angle) * out, side * Math.sin(angle) * out);
      });
    const inner = curve(0);
    paintShadow(painter, [...inner, ...curve(SHELL_THICK).reverse()], 0.5, 0.95, alpha);
    stroke(painter, inner, 0.8, STEEL_EDGE, 0.95 * alpha);
  }
}

/** Where she left, on the ground; whole and unmoved for its life under reduced motion. */
export function paintStepLeft(painter: SignaturePainter, frame: StepFrame): void {
  const { step, age, reducedMotion } = frame;
  if (step !== undefined && age < stepLife(frame)) {
    paintHalves(painter, step, reducedMotion ? 0 : age / STEP_SECONDS);
  }
}

/** Where she lands, over her; one short still, shut, under reduced motion. */
export function paintStepLanded(painter: SignaturePainter, frame: StepFrame): void {
  const { step, age, reducedMotion } = frame;
  if (step !== undefined && age < (reducedMotion ? STILL_FLASH : STEP_SECONDS)) {
    paintShells(painter, step, reducedMotion ? SHUT_BY : age / STEP_SECONDS);
  }
}

/** How long a step plays, s. */
export function stepLife({ reducedMotion }: Pick<ImpactFrame, "reducedMotion">): number {
  return reducedMotion ? STEP_STILL : STEP_SECONDS;
}

/** What a step paints round `at`, where she left or landed. */
export function stepBox({ x, y }: Point): Box {
  const out = ACTOR_RADIUS + STEP_REACH;
  return { left: x - out, top: y - out, right: x + out, bottom: y + out };
}

/**
 * Steel's step as a skill's strike, out and back: only for the message that
 * stepped its caster. Any other of the skill's, as Shadow Fang's Deep Wound,
 * keeps the generic marks.
 */
export const STEEL_STEP: ImpactArt = {
  takes: ({ stepped }) => stepped,
  steppedOnly: true,
  life: stepLife,
  paintGround: paintStepLeft,
  paintAir: paintStepLanded,
  bounds: boundsAround,
  stepBounds: stepBox,
  casterBounds: ({ x, y }) => stepBox({ x, y: y + CASTER_TALL * CASTER_HAND }),
};
