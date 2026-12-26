/**
 * The Assassin's no-attribute board K (epic #5273), after the asset-designer's
 * study (docs/art/5273-steel-tethers-study.md, #6013): the steps and the
 * tethers (K1, #6043), the strips and the signets (K2, #6044).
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
 *
 * Steel's strip is the brass ring cut out: square pieces, steel on both ends,
 * flung off it. Assault cuts the whole ring in four. Signet of Malice turns the
 * knife on her: charcoal parings off her own rim. Where there was no payoff,
 * nothing lands.
 */
import { ENCHANT_RING_OFFSET, ENCHANTMENT_COLOUR } from "./body-rings.js";
import { clamp01, none, STILL_FLASH, TURN } from "./signature-kit.js";
import type {
  ImpactArt,
  ImpactFrame,
  ImpactHit,
  OnBodyArt,
  Point,
  SignaturePainter,
  SignatureTable,
} from "./skill-signatures.js";
import { strikeBounds, swingOf } from "./steel-blows.js";
import {
  BAND_CAST,
  brandOf,
  paintBrand,
  paintStepLanded,
  paintStepLeft,
  STEEL_STEP,
  stepLife,
} from "./steel-steps.js";
import { along, ELITE_GOLD, STEEL_EDGE, step, stroke, turn } from "./steel-vocab.js";
import { SHADOW } from "./steel-daggers.js";
import { bandsOf } from "./steel-hammers.js";
import { MOTION } from "./steel-swords.js";
import { aimedAt, paintDualGhost } from "./steel-thrown.js";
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

// --- The slice --------------------------------------------------------------------------

/** How long the strips and the parings play, s; how far into that they are flung out, and hold whole, as shares of it. */
export const SLICE_SECONDS = 0.3;
const SLICE_FLUNG = 0.5;
const SLICE_HOLD = 0.6;
/** The share of its life a still shows under reduced motion: the pieces a little off the ring. */
const SLICE_STILL = 0.35;
/** The most pieces one strip shows. */
export const PIECES_MOST = 4;
/** Where they are cut, rad off the line from her to the foe: two on its far side, then two on hers. */
export const CUTS = [0.95, -0.95, 2.2, -2.2] as const;
/** Half a piece and half a quarter of the ring, rad; how far each flies, u; the points along one. */
const PIECE = 0.4;
const QUARTER = 0.6;
export const PIECE_FLIES = 3;
const PIECE_POINTS = 10;
/** The notch it leaves, the charcoal behind it and how far past its ends that goes, rad, and its brass, u. */
const NOTCH_WIDE = 2.6;
const PIECE_BED = 3.8;
const PIECE_BED_PAST = 0.03;
const PIECE_BRASS = 2.2;
/** Its cut ends, across the ring: half their length, their charcoal and their steel, u. */
const END_HALF = 2;
const END_BED = 2;
const END_STEEL = 1.1;

/** Assault's two cuts: how far past the rim they reach, their half width, rim and steel line, u. */
const CROSS_OUT = 6;
const CROSS_HALF = 1.5;
const CROSS_RIM = 0.5;
const CROSS_LINE_IN = 2;
const CROSS_LINE = 1;
/** The elite's hairline along the first: how far off it, its half length and width, u. */
const CROSS_GOLD_OFF = 2.7;
const CROSS_GOLD_HALF = 8;
const CROSS_GOLD_WIDE = 0.6;

/** Malice's parings: where on her rim, rad on the screen, half of one, its thickness, and how far off it starts and flies, u. */
export const PARINGS = [-0.75, -2.4, 0.75, 2.4] as const;
const PARING = 0.42;
const PARING_THICK = 3.4;
const PARING_FROM = 1;
const PARING_FLIES = 4;
const PARING_RIM = 0.6;
const PARING_EDGE = 1;

/** How far into its life a strip is at the frame's age, 0..1; one still under reduced motion, `undefined` once gone. */
function sliceAt({ age, reducedMotion }: ImpactFrame): number | undefined {
  if (age >= (reducedMotion ? STILL_FLASH : SLICE_SECONDS)) {
    return undefined;
  }
  return reducedMotion ? SLICE_STILL : clamp01(age / SLICE_SECONDS);
}

const flungAt = (k: number): number => clamp01(k / SLICE_FLUNG);
const sliceAlpha = (k: number): number => clamp01((1 - k) / (1 - SLICE_HOLD));

const onRound = (centre: Point, radius: number, angle: number): Point => ({
  x: centre.x + Math.cos(angle) * radius,
  y: centre.y + Math.sin(angle) * radius,
});

/** The arc `radius` round `centre`, `half` rad each way of `angle`. */
const arcOn = (centre: Point, radius: number, angle: number, half: number): Point[] =>
  Array.from({ length: PIECE_POINTS + 1 }, (_, index) =>
    onRound(centre, radius, angle + half * ((2 * index) / PIECE_POINTS - 1)),
  );

/** One piece of the brass ring round `centre`, cut square at `angle` and flung out, `k` 0..1 of its life. */
function paintPiece(
  painter: SignaturePainter,
  centre: Point,
  ring: number,
  angle: number,
  half: number,
  k: number,
): void {
  const alpha = sliceAlpha(k);
  const flung = onRound(centre, PIECE_FLIES * flungAt(k), angle);
  stroke(painter, arcOn(flung, ring, angle, half + PIECE_BED_PAST), PIECE_BED, SHADOW, alpha);
  stroke(painter, arcOn(flung, ring, angle, half), PIECE_BRASS, ENCHANTMENT_COLOUR, alpha);
  for (const end of [angle - half, angle + half]) {
    const cut = [onRound(flung, ring - END_HALF, end), onRound(flung, ring + END_HALF, end)];
    stroke(painter, cut, END_BED, SHADOW, alpha);
    stroke(painter, cut, END_STEEL, STEEL_EDGE, alpha);
  }
}

/** The way from her to `hit`, rad. */
function lineTo(frame: ImpactFrame, hit: ImpactHit): number {
  const way = along(swingOf(frame, hit).from, hit.at);
  return Math.atan2(way.y, way.x);
}

/** A piece for each enchantment `hit` lost, four at most, and the notch each leaves in its ring. */
function paintSlice(
  painter: SignaturePainter,
  frame: ImpactFrame,
  hit: ImpactHit,
  k: number,
): void {
  const ring = frame.radius + ENCHANT_RING_OFFSET;
  const line = lineTo(frame, hit);
  for (const cut of CUTS.slice(0, Math.min(hit.removedEnchantments, PIECES_MOST))) {
    stroke(painter, arcOn(hit.at, ring, line + cut, PIECE), NOTCH_WIDE, SHADOW, sliceAlpha(k));
    paintPiece(painter, hit.at, ring, line + cut, PIECE, k);
  }
}

/** The whole ring in four quarters under two crossed cuts, the elite's hairline along the first; the same however many went. */
function paintSliceAll(
  painter: SignaturePainter,
  frame: ImpactFrame,
  hit: ImpactHit,
  k: number,
): void {
  const ring = frame.radius + ENCHANT_RING_OFFSET;
  const line = lineTo(frame, hit);
  const alpha = sliceAlpha(k);
  for (let quarter = 0; quarter < 4; quarter += 1) {
    paintPiece(painter, hit.at, ring, line + (quarter * TURN) / 4, QUARTER, k);
  }
  const long = frame.radius + CROSS_OUT;
  for (const side of [1, -1]) {
    const way = turn({ x: 1, y: 0 }, line + (side * TURN) / 8);
    const across = turn(way, TURN / 4);
    const through = (centre: Point, half: number): Point[] => [
      step(centre, way, -half),
      step(centre, way, half),
    ];
    const [from, to] = [step(hit.at, way, -long), step(hit.at, way, long)];
    const [left, right] = [step(hit.at, across, CROSS_HALF), step(hit.at, across, -CROSS_HALF)];
    paintCharcoal(painter, [from, left, to, right], CROSS_RIM, alpha);
    stroke(painter, through(hit.at, long - CROSS_LINE_IN), CROSS_LINE, STEEL_EDGE, alpha);
    if (side === 1) {
      const gold = through(step(hit.at, across, CROSS_GOLD_OFF), CROSS_GOLD_HALF);
      stroke(painter, gold, CROSS_GOLD_WIDE, ELITE_GOLD, alpha);
    }
  }
}

/** A charcoal paring off her own rim for each condition she lost, four at most. */
function paintParings(painter: SignaturePainter, frame: ImpactFrame, k: number): void {
  const alpha = sliceAlpha(k);
  const rim = frame.radius - 1;
  const out = PARING_FROM + PARING_FLIES * flungAt(k);
  for (const angle of PARINGS.slice(0, Math.min(frame.casterRemoved.length, PIECES_MOST))) {
    const centre = onRound(frame.at, out, angle);
    const inner = arcOn(centre, rim, angle, PARING);
    const outer = inner.map((_, index) => {
      const share = index / PIECE_POINTS;
      const thick = PARING_THICK * Math.sin((share * TURN) / 2);
      return onRound(centre, rim + thick, angle + PARING * (1 - 2 * share));
    });
    paintCharcoal(painter, [...inner, ...outer], PARING_RIM, alpha);
    stroke(painter, inner, PARING_EDGE, STEEL_EDGE, alpha);
  }
}

/**
 * The frame with only the hits an enchantment was cut off, each the body the
 * skill was used on: all of a strip's are, and a hit made by `removalHits`
 * alone does not say so.
 */
function strippedIn(frame: ImpactFrame): ImpactFrame {
  const hits = frame.hits.filter(({ removedEnchantments }) => removedEnchantments > 0);
  return { ...frame, hits: hits.map((hit) => ({ ...hit, targeted: true })) };
}

/** A strip: only for a hit it took an enchantment off. */
function strip(
  paint: (painter: SignaturePainter, frame: ImpactFrame, hit: ImpactHit, k: number) => void,
  paintGround: ImpactArt["paintGround"] = none,
): ImpactArt {
  return {
    removalHits: true,
    takes: ({ hits }) => hits.some(({ removedEnchantments }) => removedEnchantments > 0),
    life: () => SLICE_SECONDS,
    paintGround(painter, frame) {
      paintGround(painter, strippedIn(frame));
    },
    paintAir(painter, frame) {
      const k = sliceAt(frame);
      if (k === undefined) {
        return;
      }
      const stripped = strippedIn(frame);
      for (const hit of stripped.hits) {
        paint(painter, stripped, hit, k);
      }
    },
    bounds: strikeBounds,
  };
}

/** Lift Enchantment: one piece of the ring, off a foe that was down. */
export const LIFTED: ImpactArt = strip(paintSlice);

/** Assault Enchantments: the whole ring, over the dual's ghost. */
export const ASSAULTED: ImpactArt = strip(paintSliceAll, paintDualGhost);

/** Signet of Twilight: a piece for each, and the band's brand over them. */
export const TWILIT: ImpactArt = strip((painter, frame, hit, k) => {
  paintSlice(painter, frame, hit, k);
  const aimed = aimedAt(frame);
  const land = aimed && brandOf(aimed, bandsOf(frame));
  if (land !== undefined) {
    paintBrand(painter, land, sliceAlpha(k));
  }
});

/** Signet of Malice: the parings, on her; the foe keeps its conditions, and shows nothing. */
export const PARED: ImpactArt = {
  casterRemovedOnly: true,
  takes: ({ casterRemoved }) => casterRemoved.length > 0,
  life: () => SLICE_SECONDS,
  paintGround: none,
  paintAir(painter, frame) {
    const k = sliceAt(frame);
    if (k !== undefined) {
      paintParings(painter, frame, k);
    }
  },
  bounds: strikeBounds,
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
  // No attribute, the strips and the signets (K2, #6044).
  "assassin.lift-enchantment": { impact: LIFTED },
  "assassin.assault-enchantments": { impact: ASSAULTED },
  "assassin.signet-of-twilight": { cast: BAND_CAST, impact: TWILIT },
  "assassin.signet-of-malice": { cast: BAND_CAST, impact: PARED },
};
