/**
 * The Resurrection Signet (#6117), the one skill on every bar, whatever the
 * profession: no study, but the operator's own word (Q354, its own neutral
 * white look; Q355, the Signet of Return's clasp in white).
 *
 * - **The clasp** (the cast): `steel-leadership.ts`'s, in white and grey. No
 *   gold and no hairline: it is nobody's profession.
 * - **The seam** (the raise): a thin white line drawn up the raised body's
 *   middle from the feet to the head, as a white ring opens on the ground.
 *   No light, no motes and no colour: Holy's raise is a warm column, the
 *   Paragon's an iron post beside the body. The grey edges are what reads on
 *   pale ground.
 *
 * The body's own rise is `body-impacts.ts`'s.
 */

import { ACTOR_RADIUS } from "./arena-snapshot.js";
import { clamp01, easeOut } from "./signature-kit.js";
import type { ImpactArt, ImpactFrame, SignatureTable } from "./skill-signatures.js";
import { STACK_HEIGHT } from "./sprite-stack.js";
import { claspCast, type ClaspLook } from "./steel-leadership.js";
import { FLAT, stroke } from "./steel-vocab.js";
import { ellipse } from "./water-strikes.js";

export const NEUTRAL_WHITE = 0xffffff;
export const NEUTRAL_SHADE = 0xb8b8b8;

// --- The clasp ----------------------------------------------------------------------------

/** White, with the line that grows in the clasp in the shade so it shows on it. */
export const NEUTRAL_LOOK: ClaspLook = {
  ring: NEUTRAL_WHITE,
  clasp: NEUTRAL_WHITE,
  shade: NEUTRAL_SHADE,
  line: NEUTRAL_SHADE,
  hair: NEUTRAL_WHITE,
  star: NEUTRAL_WHITE,
};

export const NEUTRAL_CLASP = claspCast(false, NEUTRAL_LOOK);

// --- The seam -----------------------------------------------------------------------------

/** How long the seam and its ring take to rise and open, and to fade after, s. */
export const SEAM_UP = 0.4;
export const SEAM_FADE = 0.3;
const SEAM_SECONDS = SEAM_UP + SEAM_FADE;
/** How long both stand under reduced motion, s. */
export const SEAM_STILL = 0.3;
/** The seam's width and each edge's, how far past the body the ring opens, and its line, u. */
const SEAM = 2;
const SEAM_EDGE = 0.6;
export const SEAM_RING = 2;
const RING_LINE = 1.2;

/** How far the seam is up, 0..1, and its alpha; `undefined` before the first of it and once it is over. */
function seamAt(frame: ImpactFrame): { up: number; alpha: number } | undefined {
  if (frame.reducedMotion) {
    return frame.age < SEAM_STILL ? { up: 1, alpha: 1 } : undefined;
  }
  if (frame.age <= 0 || frame.age >= SEAM_SECONDS) {
    return undefined;
  }
  return {
    up: easeOut(clamp01(frame.age / SEAM_UP)),
    alpha: 1 - clamp01((frame.age - SEAM_UP) / SEAM_FADE),
  };
}

/** The Resurrection Signet's land: the seam up each body it raised, and the ring at its feet. */
export const WHITE_SEAM: ImpactArt = {
  life: () => SEAM_SECONDS,
  paintGround(painter, frame) {
    const seam = seamAt(frame);
    if (seam === undefined) {
      return;
    }
    for (const { at, raised } of frame.hits) {
      if (raised) {
        painter.lineStyle(RING_LINE, NEUTRAL_WHITE, seam.alpha);
        painter.strokePoints(ellipse(at, (frame.radius + SEAM_RING) * seam.up, FLAT), true);
      }
    }
  },
  paintAir(painter, frame) {
    const seam = seamAt(frame);
    if (seam === undefined) {
      return;
    }
    for (const { at, raised, tall } of frame.hits) {
      if (raised) {
        const line = [at, { x: at.x, y: at.y - tall * seam.up }];
        stroke(painter, line, SEAM + 2 * SEAM_EDGE, NEUTRAL_SHADE, seam.alpha);
        stroke(painter, line, SEAM, NEUTRAL_WHITE, seam.alpha);
      }
    }
  },
  bounds(x, y, radius) {
    const reach = radius + SEAM_RING + RING_LINE / 2;
    const up = Math.max(reach, STACK_HEIGHT * ACTOR_RADIUS);
    return { left: x - reach, top: y - up, right: x + reach, bottom: y + reach };
  },
};

export const COMMON_SIGNET_SIGNATURES: SignatureTable = {
  "common.resurrection-signet": { cast: NEUTRAL_CLASP, impact: WHITE_SEAM },
};
