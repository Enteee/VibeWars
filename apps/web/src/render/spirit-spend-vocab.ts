/**
 * Spawning Power board J's kit (#5681, study #5670 `spirit-spend-vocab.mjs`):
 * the spirits a spell spends.
 *
 * - **The spend**: at the ground where the spent spirit stood (`spent`), a
 *   core flash at its feet and a flat ring of ash flung out along the
 *   ground from just outside the spirit's plate, foreshortened, its flakes
 *   riding it. Level and out, never up: the wind that rises off the same
 *   spot is board A's and the renderer's, and 7F1's blown lid goes up out
 *   of an urn's mouth.
 *
 * At 1 px per unit, as the study's board. Board A's palette and flakes,
 * unchanged; nothing is drawn over the feet by more than the ring's own
 * depth (`underLine`, the last guard).
 */

import { type Rnd, TURN } from "./dark-strikes.js";
import { clamp01 } from "./fire-signatures.js";
import type { Point, SignaturePainter } from "./skill-signatures.js";
import { ASH, ASH_DARK, flake, SPIRIT_CORE, unitRing } from "./spirit-vocab.js";
import { underLine } from "./spirit-weapon-vocab.js";

/** The spend's ring at its start, px: just outside the spirit's 12.5 px plate. */
export const SPENT_R0 = 15;
/** The spend's ring at its end, px. */
export const SPENT_R = 26;
/** How far the ring is foreshortened, front to back over side to side. */
export const SPENT_RY = 0.42;
/** How long the spend plays, s: 7D1's payout. */
export const SPENT_SECONDS = 0.6;

const FLAKES = 12;
/** How far a flake rides out past the ring at most, a share of it. */
const FLAKE_OUT = 0.12;
/** The largest flake the ring carries, px, with the irregular quad's stretch. */
const FLAKE_R = (1.7 + 0.8) * 1.2;
/** The flash's halo and its point at the start, px. */
const HALO_R = 5;
const POINT_R = 2.2;
/** How far under the feet the ring's centre sits, px: the study's `at(p, 0, 1)`. */
const DROP = 1;

/** How far the spend reaches from the feet it is flung at, px: sideways, and up or down. */
export const spentReach = {
  side: SPENT_R * (1 + FLAKE_OUT) + FLAKE_R + 1.5,
  up: SPENT_R * SPENT_RY * (1 + FLAKE_OUT) + FLAKE_R - DROP + 1.5,
  down: SPENT_R * SPENT_RY * (1 + FLAKE_OUT) + FLAKE_R + DROP + 1.5,
} as const;

function ellipse(c: Point, rx: number, ry: number, count = 28): Point[] {
  const ring = unitRing(count);
  const points: Point[] = new Array<Point>(count);
  for (let index = 0; index < count; index += 1) {
    points[index] = { x: c.x + (ring.cos[index] ?? 0) * rx, y: c.y + (ring.sin[index] ?? 0) * ry };
  }
  return points;
}

/**
 * The spend at `feet`, where the spent spirit stood: on `ground` the flat
 * ring of ash (ash dark under ash) growing from `SPENT_R0` to `SPENT_R`,
 * foreshortened by `SPENT_RY`, twelve flakes riding it, fading to half as
 * it grows; on `air` over the first half, the core flash at the feet
 * shrinking to nothing. `t` 0 the message, 1 spent. No flake rises.
 * Either painter `undefined` leaves its half undrawn.
 */
export function spentRing(
  ground: SignaturePainter | undefined,
  air: SignaturePainter | undefined,
  feet: Point,
  t: number,
  rnd: Rnd,
  alpha = 1,
): void {
  const k = clamp01(t);
  const c = { x: feet.x, y: feet.y + DROP };
  const rx = SPENT_R0 + (SPENT_R - SPENT_R0) * k;
  const ry = rx * SPENT_RY;
  if (ground !== undefined) {
    const level = underLine(ground, feet.y - spentReach.up);
    const fade = 1 - k * 0.5;
    const ring = ellipse(c, rx, ry);
    level.lineStyle(3, ASH_DARK, 0.75 * fade * alpha);
    level.strokePoints(ring, true);
    level.lineStyle(1.3, ASH, 0.95 * fade * alpha);
    level.strokePoints(ring, true);
    for (let index = 0; index < FLAKES; index += 1) {
      const angle = (index / FLAKES) * TURN + 0.2 + (rnd() - 0.5) * 0.3;
      const out = 1 + FLAKE_OUT * rnd();
      const p = { x: c.x + Math.cos(angle) * rx * out, y: c.y + Math.sin(angle) * ry * out };
      flake(level, p, 1.7 + rnd() * 0.8, rnd, 0.95 * fade * alpha);
    }
  }
  if (air !== undefined && k < 0.5) {
    const shrink = 1 - k / 0.5;
    const flash = underLine(air, feet.y - spentReach.up);
    flash.fillStyle(SPIRIT_CORE, 0.35 * alpha);
    flash.fillCircle(c.x, c.y, HALO_R * shrink);
    flash.fillStyle(SPIRIT_CORE, 0.95 * alpha);
    flash.fillCircle(c.x, c.y, POINT_R * shrink);
  }
}
