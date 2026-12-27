/**
 * Critical Strikes' touch and its worn eye (epic #5273; board D's second
 * slice, D2, #5931), as the asset-designer's study draws them
 * (docs/art/5273-steel-crits-study.md, #5918): Palm Strike and Critical Eye.
 *
 * Palm Strike is no attack, so it has no blade: an open hand, fingers up the
 * screen, in the Assassin's charcoal as a glove with A's edge round it. Held
 * at the off hand it opens over the cast; landed, it lies on the bolt an
 * off-hand leaves when no lead let it in, which says a dual may follow, and
 * the elite's gold hairline is on that bolt. The hand slides out of any bar
 * band and stays by the bolt.
 *
 * Critical Eye is the bolt's eye grown large on her own rim, dark-backed,
 * its slit lit, down the screen and left of the bottom. It is still for its
 * whole life: no event names it when a critical pays, so nothing answers one,
 * and it goes with its status. Keyed on `skillId` only; no amount drives a look.
 */
import { AIR_CAP, CASTER_HAND, clamp01, none } from "./signature-kit.js";
import type {
  CastArt,
  CastFrame,
  ImpactArt,
  OnBodyArt,
  Point,
  SignaturePainter,
  SignatureTable,
  SkillSignature,
} from "./skill-signatures.js";
import { handBounds, strikeBounds } from "./steel-blows.js";
import {
  handOf,
  inBands,
  landingOf,
  type Landing,
  latchOf,
  OFF_HAND,
  paintLatch,
  SHADOW,
  type Thrust,
  thrustAlpha,
  thrustOn,
  WHOLE_SECONDS,
} from "./steel-daggers.js";
import { bandsOf } from "./steel-hammers.js";
import { MOTION } from "./steel-swords.js";
import {
  type BarBody,
  CASTER_TALL,
  IRON,
  lerpPoint,
  STEEL_EDGE,
  step,
  stroke,
  turn,
} from "./steel-vocab.js";

// --- The palm ---------------------------------------------------------------------------

/** The palm's glove and the edge round it, their radii, u. */
const GLOVE = 2.7;
const RIM = 3.2;
const RIM_ALPHA = 0.95;
/** A digit's edge and the glove on it, their widths, u. */
const DIGIT_EDGE = 1.9;
const DIGIT_GLOVE = 1.15;
/** The fingers' roots across the palm and their lengths, u: the little finger to the first. */
const FINGERS = [
  { x: -2.4, length: 3 },
  { x: -0.8, length: 4 },
  { x: 0.8, length: 4.2 },
  { x: 2.4, length: 3.4 },
] as const;
/** The share of its length a finger keeps in the fist. */
const FIST = 0.25;

/** How far out from the landing the laid palm sits, and how far it may slide out of a band, u. */
const PALM_OUT = 1;
const SLIDE_STEP = 0.2;
const SLIDE_STEPS = 20;
/** The ways it slides, down the screen first and never up: the band is there. */
const SLIDES: readonly Point[] = [
  { x: 0, y: 1 },
  { x: -Math.SQRT1_2, y: Math.SQRT1_2 },
  { x: Math.SQRT1_2, y: Math.SQRT1_2 },
  { x: -1, y: 0 },
  { x: 1, y: 0 },
];

/** The blur behind the laid palm: each stroke's place across the blow and its length, u. */
const BLUR = [
  { off: 0, length: 10 },
  { off: 2, length: 7 },
  { off: -2, length: 7 },
] as const;
const BLUR_OUT = 2;
const BLUR_BACK = 4.4;
const BLUR_WIDE = 0.9;
const BLUR_REACH = 0.6;

/** The side a palm's thumb points to: 1 right on the screen, -1 left. */
export type Thumb = 1 | -1;

/** A palm's digits at `at`, root to tip, the thumb last; `open` 0..1 raises them from a fist. */
function digitsOf(at: Point, open: number, thumb: Thumb): (readonly [Point, Point])[] {
  const from = (x: number, y: number): Point => ({ x: at.x + x, y: at.y + y });
  return [
    ...FINGERS.map(
      ({ x, length }) =>
        [from(x * 0.85, -1.4), from(x * 1.15, -1.8 - length * (FIST + (1 - FIST) * open))] as const,
    ),
    [from(thumb * 1.8, 0.6), from(thumb * (2.6 + 2.2 * open), -0.6 - 0.8 * open)] as const,
  ];
}

/** Whether the whole open hand at `at` lies in no band. */
function palmClears(at: Point, thumb: Thumb, bodies: readonly BarBody[]): boolean {
  return (
    !inBands(at, bodies, RIM) &&
    digitsOf(at, 1, thumb).every(([, tip]) => !inBands(tip, bodies, DIGIT_EDGE / 2))
  );
}

/** An open hand's place and the side its thumb points to. */
export interface Palm {
  readonly at: Point;
  readonly thumb: Thumb;
}

/**
 * The nearest place to `at` where the open hand clears every band, 4 u away
 * at most; none past that. At each place its `thumb` turns to the other side
 * if only that clears: beside a bar's column the thumb is what reaches in.
 */
export function palmPlaceOf(at: Point, thumb: Thumb, bodies: readonly BarBody[]): Palm | undefined {
  const other = thumb === 1 ? -1 : 1;
  return slidFrom(at, (slid) => {
    if (palmClears(slid, thumb, bodies)) {
      return { at: slid, thumb };
    }
    return palmClears(slid, other, bodies) ? { at: slid, thumb: other } : undefined;
  });
}

/** What `placed` gives at the nearest place to `at`, 4 u away at most, where it gives anything. */
export function slidFrom<T>(at: Point, placed: (slid: Point) => T | undefined): T | undefined {
  for (let index = 0; index <= SLIDE_STEPS; index += 1) {
    for (const way of SLIDES) {
      const found = placed(step(at, way, SLIDE_STEP * index));
      if (found !== undefined) {
        return found;
      }
    }
  }
  return undefined;
}

/** The open hand, fingers up the screen: A's edge round the palm and each digit, the charcoal glove on it. */
export function paintPalm(
  painter: SignaturePainter,
  at: Point,
  open: number,
  thumb: Thumb,
  alpha: number,
): void {
  const digits = digitsOf(at, open, thumb);
  const layer = (width: number, radius: number, colour: number, strength: number): void => {
    painter.fillStyle(colour, strength);
    for (const digit of digits) {
      stroke(painter, digit, width, colour, strength);
      painter.fillCircle(digit[1].x, digit[1].y, width / 2);
    }
    painter.fillCircle(at.x, at.y, radius);
  };
  layer(DIGIT_EDGE, RIM, STEEL_EDGE, RIM_ALPHA * alpha);
  layer(DIGIT_GLOVE, GLOVE, SHADOW, alpha);
}

/** The held palm at the caster's off hand, slid clear of her own bars, its thumb toward her where that clears. */
export function heldPalmOf(frame: Pick<CastFrame, "feet" | "facing">): Palm | undefined {
  const { feet, facing } = frame;
  const hand = handOf({ x: feet.x, y: feet.y - CASTER_TALL * CASTER_HAND }, facing, OFF_HAND);
  const thumb = hand.x < feet.x ? 1 : -1;
  return palmPlaceOf(hand, thumb, [{ at: feet, tall: CASTER_TALL }]);
}

/** A palm's cast, Palm Strike's and Deadly Arts' three: the hand drawn back, opening as the cast runs; gone once let go or stopped. */
export const PALM_CAST: CastArt = {
  paintGround: none,
  paintAir(painter, frame) {
    if (frame.beat.phase !== "casting") {
      return;
    }
    const held = heldPalmOf(frame);
    if (held !== undefined) {
      const open = frame.reducedMotion ? 1 : clamp01(frame.beat.progress);
      paintPalm(painter, held.at, open, held.thumb, 1);
    }
  },
};

/**
 * The laid palm: 1 u out from the landing, its thumb away from the foe where that clears, slid
 * clear of the bands. With the Assassin gone it takes the
 * bolt's up-screen side, as the bolt's eye takes the up-screen end.
 */
export function laidPalmOf(
  land: Landing,
  bodies: readonly BarBody[],
  gone: boolean,
): Palm | undefined {
  const out = { x: Math.cos(land.angle), y: Math.sin(land.angle) };
  const thumb = out.x < 0 ? -1 : 1;
  const side = gone && out.y > 0 ? -PALM_OUT : PALM_OUT;
  return palmPlaceOf(step(land.at, out, side), thumb, bodies);
}

/** The three strokes behind a palm at `at`, along the off hand's blow; one that would touch a band is left out. */
function paintBlur(
  painter: SignaturePainter,
  at: Point,
  land: Landing,
  { way }: Thrust,
  bodies: readonly BarBody[],
  alpha: number,
): void {
  const out = { x: Math.cos(land.angle), y: Math.sin(land.angle) };
  const from = step(step(at, out, BLUR_OUT), way, -BLUR_BACK);
  const across = turn(way, Math.PI / 2);
  for (const { off, length } of BLUR) {
    const near = step(from, across, off);
    const far = step(near, way, -length);
    if ([near, lerpPoint(near, far, 0.5), far].every((p) => !inBands(p, bodies, BLUR_REACH))) {
      stroke(painter, [near, far], BLUR_WIDE, MOTION, alpha);
    }
  }
}

/** Palm Strike's land: the bolt with the elite's hairline and the hand laid on it, no blade and no shadow. */
const PALM_LAND: ImpactArt = {
  takes: (strike) => strike.hits.some((hit) => hit.targeted && hit.damage > 0),
  life: () => AIR_CAP,
  paintGround: none,
  paintAir(painter, frame) {
    const alpha = thrustAlpha(frame.age, frame.reducedMotion);
    const hit = frame.hits.find((one) => one.targeted && one.damage > 0);
    const land = hit && landingOf(frame, hit);
    if (alpha <= 0 || hit === undefined || land === undefined) {
      return;
    }
    const bodies = bandsOf(frame);
    const thrust = thrustOn(frame, hit, land, OFF_HAND);
    const palm = laidPalmOf(land, bodies, thrust === undefined);
    if (palm !== undefined && thrust !== undefined) {
      const k = frame.reducedMotion ? 0 : clamp01(frame.age / WHOLE_SECONDS);
      paintBlur(painter, palm.at, land, thrust, bodies, 0.85 * (1 - 0.6 * k) * alpha);
    }
    paintLatch(painter, land, latchOf(land, bodies), alpha, true);
    if (palm !== undefined) {
      paintPalm(painter, palm.at, 1, palm.thumb, alpha);
    }
  },
  bounds: strikeBounds,
  casterBounds: handBounds,
};

// --- The worn eye -----------------------------------------------------------------------

/** The worn eye's place on the rim, 0.65 rad left of the bottom, and how far out, u. */
const WORN_AT = Math.PI / 2 + 0.65;
const WORN_OUT = 2.6;
/** Its ring's radius, 1.7 times the bolt's eye, the ring's width and the iron's radius behind it, u. */
const WORN_RADIUS = 2.4;
const WORN_LIT = 0.65;
const WORN_BACK = 3.3;
/** The slit's half height and its width, u. */
const SLIT_HALF = 1.5;
const SLIT_WIDE = 1;

/** Critical Eye worn: the eye on her rim, dark-backed, its slit lit, still. */
const WORN_EYE: OnBodyArt = {
  paintUnder: none,
  paintOver(painter, { at, radius }) {
    const eye = step(at, { x: Math.cos(WORN_AT), y: Math.sin(WORN_AT) }, radius + WORN_OUT);
    painter.fillStyle(IRON, 1);
    painter.fillCircle(eye.x, eye.y, WORN_BACK);
    painter.fillStyle(SHADOW, 1);
    painter.fillCircle(eye.x, eye.y, WORN_RADIUS);
    painter.lineStyle(WORN_LIT, STEEL_EDGE, 1);
    painter.strokeCircle(eye.x, eye.y, WORN_RADIUS);
    const slit = [
      { x: eye.x, y: eye.y - SLIT_HALF },
      { x: eye.x, y: eye.y + SLIT_HALF },
    ];
    stroke(painter, slit, SLIT_WIDE, STEEL_EDGE, 1);
  },
  bounds(x, y, _tall, radius) {
    const out = radius + WORN_OUT + WORN_BACK;
    return { left: x - out, top: y - out, right: x + out, bottom: y + out };
  },
};

// --- The two ----------------------------------------------------------------------------

/** Palm Strike: the open hand held through the cast, then laid on the bolt. */
export const PALM_STRIKE: SkillSignature = { cast: PALM_CAST, impact: PALM_LAND };

/** Critical Eye: the worn eye for as long as she wears it. */
export const CRITICAL_EYE: SkillSignature = { onBody: WORN_EYE };

export const STEEL_CRITS_SIGNATURES: SignatureTable = {
  // Critical Strikes, the touch and the worn eye (D2, #5931).
  "assassin.palm-strike": PALM_STRIKE,
  "assassin.critical-eye": CRITICAL_EYE,
};
