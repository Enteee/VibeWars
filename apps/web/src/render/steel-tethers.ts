/**
 * The Assassin's no-attribute board K (epic #5273), after the asset-designer's
 * study (docs/art/5273-steel-tethers-study.md, #6013): the steps and the
 * tethers (K1, #6043).
 *
 * A tether is a shade (steel-ways.ts) cut in two along its length, steel on
 * both seams: she will go back. Recall's far half is only an outline, for it is
 * with the ally. Shadow Walk is a stance, and wears the tie. However one ends,
 * the mark fades: the step home is the beat.
 *
 * Every step is steel's (steel-steps.ts), there and back; Swap's is that step
 * twice, one each way.
 *
 * The fault is steel's knockdown: the foe's shadow broken across on the ground,
 * the halves shoved past each other along the seam.
 */
import { clamp01, none, TURN } from "./signature-kit.js";
import type {
  ImpactArt,
  ImpactFrame,
  OnBodyArt,
  Point,
  SignaturePainter,
  SignatureTable,
} from "./skill-signatures.js";
import { paintStepLanded, paintStepLeft, STEEL_STEP, stepLife } from "./steel-steps.js";
import { ELITE_GOLD, STEEL_EDGE, step, stroke, turn } from "./steel-vocab.js";
import { SHADOW } from "./steel-daggers.js";
import { MOTION } from "./steel-swords.js";
import {
  paintCharcoal,
  paintTie,
  shadeOf,
  shadowEnd,
  TIE_ROUND,
  TIE_STANDING,
} from "./steel-ways.js";

// --- The tethers, worn on her -----------------------------------------------------------

/** Each half of the split shade: half its length, its width, how far off the cut it lies and how far along it it has slipped, u. */
const HALF_LONG = 4.7;
const HALF_WIDE = 2.6;
const HALF_GAP = 0.8;
const HALF_SLIP = 1.3;
/** The half's corners round its back, its grey rim, and the steel on its seam, u. */
const HALF_POINTS = 10;
const HALF_RIM = 0.6;
const SEAM_WIDE = 1;
/** Recall's far half: its charcoal line, and the grey one in it, u. */
const OUTLINE_BED = 2.2;
const OUTLINE_WIDE = 0.9;
/** The elite hairline along the outer half: half its length, how far off the seam, and its width, u. */
const GOLD_LONG = 2.6;
const GOLD_OFF = 1.5;
const GOLD_WIDE = 0.6;
/** Past the rim a split shade paints, u. */
const TETHER_REACH = 13;

/** What sets one tether's split shade apart. */
interface Tether {
  /** Whether its outer half carries the elite hairline. */
  readonly elite?: true;
  /** Whether its outer half is only an outline: that half is with the ally. */
  readonly away?: true;
}

/** The shade in its place, parted along its length, the halves slipped past each other. */
function tether({ elite, away }: Tether): OnBodyArt {
  const paint: Parameters<typeof shadowEnd>[0] = (painter, frame, at, alpha) => {
    const place = shadeOf(frame, at);
    if (place === undefined) {
      return;
    }
    // The inner half, then the outer.
    for (const side of [-1, 1]) {
      const on = (x: number, y: number): Point =>
        step(step(place.middle, place.way, x + side * HALF_SLIP), place.out, side * (y + HALF_GAP));
      const half = Array.from({ length: HALF_POINTS + 1 }, (_, index) => {
        const angle = (index * TURN) / (2 * HALF_POINTS);
        return on(Math.cos(angle) * HALF_LONG, Math.sin(angle) * HALF_WIDE);
      });
      if (away === true && side === 1) {
        painter.lineStyle(OUTLINE_BED, SHADOW, 0.8 * alpha);
        painter.strokePoints(half, true);
        painter.lineStyle(OUTLINE_WIDE, MOTION, alpha);
        painter.strokePoints(half, true);
        continue;
      }
      paintCharcoal(painter, half, HALF_RIM, alpha);
      stroke(painter, [on(HALF_LONG, 0), on(-HALF_LONG, 0)], SEAM_WIDE, STEEL_EDGE, alpha);
      if (elite === true && side === 1) {
        const line = [on(-GOLD_LONG, GOLD_OFF), on(GOLD_LONG, GOLD_OFF)];
        stroke(painter, line, GOLD_WIDE, ELITE_GOLD, alpha);
      }
    }
  };
  return worn(paint, TETHER_REACH);
}

/** `paint` worn over her, whole at once, out to `reach` u past her rim, and the plain fade whatever ended it. */
function worn(paint: Parameters<typeof shadowEnd>[0], reach: number): OnBodyArt {
  return {
    paintUnder: none,
    paintOver(painter, frame) {
      paint(painter, frame, frame.at, 1);
    },
    bounds(x, y, _tall, radius) {
      const out = radius + reach;
      return { left: x - out, top: y - out, right: x + out, bottom: y + out };
    },
    end: shadowEnd(paint),
  };
}

export const AURA_OF_DISPLACEMENT: OnBodyArt = tether({ elite: true });
export const SHADOW_MELD: OnBodyArt = tether({ elite: true });
export const RECALL: OnBodyArt = tether({ away: true });

/** The tie at her back, standing or running: the stance gives no speed, so nothing strides. */
export const SHADOW_WALK: OnBodyArt = worn(
  (painter, frame, at, alpha) => {
    paintTie(painter, { ...frame, moving: undefined }, at, alpha);
  },
  TIE_STANDING + TIE_ROUND + 2,
);

// --- The swap ---------------------------------------------------------------------------

/** The same step taken by the creature she traded with: from where she stands to where she stood. */
const theirs = ({ step: hers, age, reducedMotion }: ImpactFrame) => ({
  step: hers && { from: hers.to, to: hers.from },
  age,
  reducedMotion,
});

/** Steel's step each way: a cut under each of the two, and shells on each. */
export const SWAP_STEPS: ImpactArt = {
  ...STEEL_STEP,
  paintGround(painter, frame) {
    paintStepLeft(painter, frame);
    paintStepLeft(painter, theirs(frame));
  },
  paintAir(painter, frame) {
    paintStepLanded(painter, frame);
    paintStepLanded(painter, theirs(frame));
  },
};

// --- The fault --------------------------------------------------------------------------

/** How long the fault plays, takes to open, and is held under reduced motion, s. */
export const FAULT_SECONDS = 0.8;
export const FAULT_OPENS = 0.15;
export const FAULT_STILL = 0.5;
/** The share of its life it holds before it fades. */
const FAULT_HOLD = 0.7;
/** The seam's way, rad, one on every body; how far past the rim the shadow lies, u. */
const FAULT_AT = -0.6;
const FAULT_OUT = 7;
/** How far each half is shoved along the seam as it breaks, and by how much more once open, u; and the share of that it is off it. */
const SHOVE_FROM = 0.8;
const SHOVE_OPEN = 4;
const SHOVE_OFF = 0.4;
const FAULT_RIM = 0.5;
const FAULT_EDGE = 1.2;
const FAULT_CURVE = 14;
/** The seam's bends, as shares of the radius along and across it: one broken edge, on both halves. */
const JAG = [
  [-1, 0],
  [-0.62, 0.13],
  [-0.4, -0.12],
  [0.02, 0.1],
  [0.3, -0.13],
  [0.66, 0.08],
  [1, 0],
] as const;

/** A shadow `radius` round broken across, its halves shoved `shove` u each way along the seam. */
function paintBroken(
  painter: SignaturePainter,
  centre: Point,
  radius: number,
  shove: number,
  alpha: number,
): void {
  const way = turn({ x: 1, y: 0 }, FAULT_AT);
  const across = turn(way, TURN / 4);
  for (const side of [1, -1]) {
    const middle = step(step(centre, way, side * shove), across, side * shove * SHOVE_OFF);
    const on = (x: number, y: number): Point =>
      step(step(middle, way, x * radius), across, y * radius);
    const seam = JAG.map(([x, y]) => on(x, y));
    const rim = Array.from({ length: FAULT_CURVE - 1 }, (_, index) => {
      const angle = ((index + 1) * TURN) / (2 * FAULT_CURVE);
      return on(Math.cos(angle), side * Math.sin(angle));
    });
    paintCharcoal(painter, [...seam, ...rim], FAULT_RIM, alpha);
    stroke(painter, seam, FAULT_EDGE, STEEL_EDGE, alpha);
  }
}

/** The fault under every body its strike knocked down, on the ground; open at once and held under reduced motion. */
export function paintFault(
  painter: SignaturePainter,
  {
    hits,
    radius,
    age,
    reducedMotion,
  }: Pick<ImpactFrame, "hits" | "radius" | "age" | "reducedMotion">,
): void {
  if (age >= (reducedMotion ? FAULT_STILL : FAULT_SECONDS)) {
    return;
  }
  const open = reducedMotion ? 1 : clamp01(age / FAULT_OPENS);
  const alpha = reducedMotion ? 1 : clamp01((1 - age / FAULT_SECONDS) / (1 - FAULT_HOLD));
  for (const { at, knocked } of hits) {
    if (knocked) {
      paintBroken(painter, at, radius + FAULT_OUT, SHOVE_FROM + SHOVE_OPEN * open, alpha);
    }
  }
}

/** Her step to the foe, and the fault under one it knocked down; one using a skill keeps its feet, and has the step alone. */
export const WASTRELS_FAULT: ImpactArt = {
  ...STEEL_STEP,
  life(frame) {
    if (!frame.hits.some(({ knocked }) => knocked)) {
      return stepLife(frame);
    }
    return frame.reducedMotion ? FAULT_STILL : FAULT_SECONDS;
  },
  paintGround(painter, frame) {
    paintFault(painter, frame);
    paintStepLeft(painter, frame);
  },
};

export const STEEL_TETHERS_SIGNATURES: SignatureTable = {
  // No attribute, the steps and the tethers (K1, #6043).
  "assassin.aura-of-displacement": { onBody: AURA_OF_DISPLACEMENT, impact: STEEL_STEP },
  "assassin.shadow-meld": { onBody: SHADOW_MELD, impact: STEEL_STEP },
  "assassin.recall": { onBody: RECALL, impact: STEEL_STEP },
  "assassin.spirit-walk": { impact: STEEL_STEP },
  "assassin.swap": { impact: SWAP_STEPS },
  "assassin.shadow-walk": { onBody: SHADOW_WALK, impact: STEEL_STEP },
  "assassin.wastrels-collapse": { impact: WASTRELS_FAULT },
};
