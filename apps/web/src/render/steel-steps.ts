/**
 * The Assassin's Deadly Arts board H (epic #5273), as the asset-designer's
 * study draws it (docs/art/5273-steel-steps-study.md, #5966): steel's step
 * (H1, #6008) and the four signets (H2, #6009). The three hexes that step
 * wear board G's scar, steel-hexes.ts.
 *
 * The step is two ends and no path: the Assassin's shadow cut in two along
 * the way she went, where she leaves, and two shells shut on her where she
 * lands. A line between them would say a dash or a shot. Hard edges and no
 * smoke, which is Consume Corpse's step.
 *
 * It reads the frame's `step` and nothing else, so any skill that shadow
 * steps its caster takes `STEEL_STEP` whole, or its two painters. A step too
 * short to be one, from beside the foe already, draws nothing.
 *
 * A signet is an iron band closing on her main dagger through the cast, a
 * gold line growing in it, and gone once let go or stopped. What lands is its
 * brand on the foe's near side, with what the signet read drawn out of it:
 * the poison forced out in beads, the dark struck through as shadows, the
 * dual's ghost with the stain run in. Sadist's is on her alone: the band
 * again, its line red, and three drops run into it. Only a hit that proves
 * the payoff is taken, so a signet that found nothing lands nothing.
 */

import { ACTOR_RADIUS } from "./arena-snapshot.js";
import { BUBBLE_COLOUR } from "./body-conditions.js";
import { GOLD } from "./fire-signatures.js";
import type { Box } from "./graphics-cull.js";
import { boundsAround, capped, CASTER_HAND, clamp01, none, STILL_FLASH } from "./signature-kit.js";
import type {
  CastArt,
  CastFrame,
  ImpactArt,
  ImpactFrame,
  Point,
  SignaturePainter,
  SignatureTable,
} from "./skill-signatures.js";
import { bucketFacing, headingBucket } from "./sprite-stack.js";
import { strikeBounds } from "./steel-blows.js";
import { slidFrom } from "./steel-crits.js";
import {
  BLADE,
  handOf,
  inBands,
  landingAt,
  type Landing,
  MAIN_HAND,
  paintBlade,
  paintCloth,
  reach,
  REST_TURN,
  SHADOW,
} from "./steel-daggers.js";
import { bandsOf } from "./steel-hammers.js";
import { MOTION } from "./steel-swords.js";
import { type Aimed, aimedAt, heldAlpha, paintDualGhost, STICK_SECONDS } from "./steel-thrown.js";
import {
  along,
  type BarBody,
  CASTER_TALL,
  chestAt,
  IRON,
  lerpPoint,
  STAIN,
  STEEL,
  STEEL_EDGE,
  step,
  stroke,
  turn,
  WOUND,
} from "./steel-vocab.js";

// --- The step ---------------------------------------------------------------------------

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

// --- The band ---------------------------------------------------------------------------

/** How far up the main dagger's blade the band sits, u. */
const BAND_UP = 4.6;
/** The iron and the gold line in it: each one's half length and width, u. */
const BAND_HALF = 2.8;
const BAND_WIDE = 3.2;
const LINE_HALF = 2.4;
const LINE_WIDE = 1.4;
/** The ring closing on it: its radius as the cast starts and how far it closes, its iron and its steel, u. */
const RING_FROM = 9;
const RING_IN = 5.5;
const RING_IRON = 2;
const RING_STEEL = 0.9;

/** Where the band sits, and the way the blade in it runs. */
interface Band {
  readonly at: Point;
  readonly way: Point;
}

/** Whether a figure facing `facing` is drawn as its mirror image: a heading left of straight up or down. */
function mirrored({ x, y }: Point): boolean {
  return Math.cos(bucketFacing(headingBucket(Math.atan2(y, x)))) < -1e-9;
}

/**
 * The band on the main dagger of the Assassin at `feet`, by A's hand rule, so
 * the cast and Sadist's gain agree: on her other side where her figure is
 * drawn mirrored, for the dagger is mirrored with it.
 */
export function bandOf(feet: Point, facing: Point): Band {
  const flip = mirrored(facing);
  const chest = { x: feet.x, y: feet.y - CASTER_TALL * CASTER_HAND };
  const hand = handOf(chest, facing, flip ? -MAIN_HAND : MAIN_HAND);
  const way = turn(facing, flip ? -REST_TURN : REST_TURN);
  return { at: step(hand, way, BAND_UP), way };
}

/** The dagger with the band on it, its line `grown` 0..1 of its length in `colour`. */
function paintBand(
  painter: SignaturePainter,
  { at, way }: Band,
  grown: number,
  colour: number,
  alpha: number,
): void {
  const side = turn(way, Math.PI / 2);
  const hilt = step(at, way, -BAND_UP);
  paintBlade(painter, hilt, step(hilt, way, BLADE), way, alpha, { guard: true, elite: false });
  const across = (half: number): Point[] => [step(at, side, half), step(at, side, -half)];
  stroke(painter, across(BAND_HALF), BAND_WIDE, IRON, alpha);
  if (grown > 0) {
    stroke(painter, across(LINE_HALF * grown), LINE_WIDE, colour, alpha);
  }
}

/** Every one of the four's cast: the ring closing on the band as the bar fills; shut from the start under reduced motion. */
export const BAND_CAST: CastArt = {
  paintGround: none,
  paintAir(painter, { beat, feet, facing, reducedMotion }: CastFrame) {
    if (beat.phase !== "casting") {
      return;
    }
    const k = reducedMotion ? 1 : clamp01(beat.progress);
    const band = bandOf(feet, facing);
    if (k < 1) {
      const radius = RING_FROM - RING_IN * k;
      painter.lineStyle(RING_IRON, IRON, 0.8);
      painter.strokeCircle(band.at.x, band.at.y, radius);
      painter.lineStyle(RING_STEEL, STEEL, 1);
      painter.strokeCircle(band.at.x, band.at.y, radius);
    }
    paintBand(painter, band, k, GOLD, 1);
  },
};

// --- The brand --------------------------------------------------------------------------

/** The brand: its radius, the iron past it, its steel, and the line across it, u. */
const BRAND = 3.6;
const BRAND_IRON = 1;
const BRAND_STEEL = 0.8;
const BRAND_HALF = 2.6;

/** How far each way a brand turns about the foe where its landing's slide does not clear it, rad, and by how much a step. */
const BRAND_TURNS = 2.2;
const BRAND_TURN = 0.2;

/**
 * The aimed landing slid until the whole brand clears every band, or else
 * the nearest turned about the foe that does, for a missing brand would read
 * as a miss; none past the turn.
 */
function brandOf({ hit, land }: Aimed, bodies: readonly BarBody[]): Landing | undefined {
  const clears = (at: Point): boolean => !inBands(at, bodies, BRAND + BRAND_IRON);
  const slid = slidFrom(land.at, (at) => (clears(at) ? { ...land, at } : undefined));
  if (slid !== undefined) {
    return slid;
  }
  const chest = chestAt(hit.at, hit.tall);
  for (let off = BRAND_TURN; off <= BRAND_TURNS; off += BRAND_TURN) {
    for (const angle of [land.angle - off, land.angle + off]) {
      const at = landingAt(chest, angle);
      if (clears(at)) {
        return { at, angle };
      }
    }
  }
  return undefined;
}

/** The way out of the foe at `angle`. */
const outAt = (angle: number): Point => ({ x: Math.cos(angle), y: Math.sin(angle) });

/** The brand: the band's mark, an iron ring with the gold line across it. */
function paintBrand(painter: SignaturePainter, { at, angle }: Landing, alpha: number): void {
  painter.fillStyle(IRON, alpha);
  painter.fillCircle(at.x, at.y, BRAND + BRAND_IRON);
  painter.fillStyle(SHADOW, alpha);
  painter.fillCircle(at.x, at.y, BRAND);
  painter.lineStyle(BRAND_STEEL, STEEL, alpha);
  painter.strokeCircle(at.x, at.y, BRAND);
  const side = turn(outAt(angle), Math.PI / 2);
  const line = [step(at, side, BRAND_HALF), step(at, side, -BRAND_HALF)];
  stroke(painter, line, LINE_WIDE, GOLD, alpha);
}

/** What a signet read, drawn out of its brand at `land`, under it. */
type Read = (
  painter: SignaturePainter,
  frame: ImpactFrame,
  land: Landing,
  bodies: readonly BarBody[],
  alpha: number,
) => void;

/** A brand's land: only for a hit that hurt, which proves the payoff. */
function branded(read: Read, paintGround: ImpactArt["paintGround"] = none): ImpactArt {
  return {
    takes: ({ hits }) => hits.some((hit) => hit.targeted && hit.damage > 0),
    life: () => STICK_SECONDS,
    paintGround,
    paintAir(painter, frame) {
      const alpha = heldAlpha(frame);
      const aimed = aimedAt(frame);
      const bodies = bandsOf(frame);
      const land = aimed && brandOf(aimed, bodies);
      if (alpha <= 0 || land === undefined) {
        return;
      }
      read(painter, frame, land, bodies, alpha);
      paintBrand(painter, land, alpha);
    },
    bounds: strikeBounds,
  };
}

/** Toxic Shock's beads: how far apart round the brand, rad; how far off it they start and fly, their track's width, their radius and the rim's, u. */
const BEADS = [-0.75, 0, 0.75] as const;
const BEAD_OFF = BRAND + 3;
const BEAD_FLIES = 6;
const BEAD_TRACK = 1.4;
const BEAD = 1.5;
const BEAD_RIM = 2.1;
/** The share of its flight a bead has flown in its still. */
const BEAD_STILL = 0.5;

/** The poison forced out: three beads on their tracks, thrown off the brand toward her. */
const paintShock: Read = (painter, frame, land, bodies, alpha) => {
  const k = frame.reducedMotion ? BEAD_STILL : clamp01(frame.age / STICK_SECONDS);
  for (const off of BEADS) {
    const way = outAt(land.angle + off);
    const at = step(land.at, way, BEAD_OFF + BEAD_FLIES * k);
    if (inBands(at, bodies, BEAD_RIM)) {
      continue;
    }
    stroke(painter, [step(land.at, way, BRAND), at], BEAD_TRACK, SHADOW, alpha);
    painter.fillStyle(SHADOW, alpha);
    painter.fillCircle(at.x, at.y, BEAD_RIM);
    painter.fillStyle(BUBBLE_COLOUR, alpha);
    painter.fillCircle(at.x, at.y, BEAD);
  }
};

/** A line into the body from the brand: how far off straight in, rad, and how long, u. */
interface Inward {
  readonly off: number;
  readonly length: number;
}
/** The shadows struck through: two, or four and longer on a Blind foe; each one's half width and its rim, u. */
const SHADOWS: readonly Inward[] = [
  { off: -0.3, length: 13 },
  { off: 0.3, length: 13 },
];
const BLIND_SHADOWS: readonly Inward[] = [
  { off: -0.62, length: 17 },
  { off: -0.21, length: 22 },
  { off: 0.21, length: 22 },
  { off: 0.62, length: 17 },
];
const SHADOW_HALF = 1.9;
const SHADOW_RIM = 0.7;
/** The least of a shadow or a vein worth drawing past the brand, u. */
const INWARD_LEAST = BRAND + 3;

/** The dark struck through the body behind the brand, each shadow cut at the first band. */
const paintShadows: Read = (painter, frame, land, bodies, alpha) => {
  const blind = aimedAt(frame)?.hit.firstCondition === "blind";
  for (const { off, length } of blind ? BLIND_SHADOWS : SHADOWS) {
    const way = outAt(land.angle + Math.PI + off);
    const tip = reach(land.at, step(land.at, way, length), bodies, SHADOW_RIM);
    if (Math.hypot(tip.x - land.at.x, tip.y - land.at.y) < INWARD_LEAST) {
      continue;
    }
    const side = turn(way, Math.PI / 2);
    const wedge = [step(land.at, side, SHADOW_HALF), tip, step(land.at, side, -SHADOW_HALF)];
    paintCloth(painter, wedge, alpha, SHADOW_RIM, 1);
  }
};

/** Corruption's veins: each one's way in and length; where it bends and how far aside, its stain and its red, u; how long they run in, s. */
const VEINS: readonly Inward[] = [
  { off: -0.8, length: 9 },
  { off: 0, length: 13 },
  { off: 0.8, length: 9 },
];
const VEIN_BEND = 0.55;
const VEIN_ASIDE = 1.5;
const VEIN_STAIN = 2.4;
const VEIN_RED = 0.9;
export const VEIN_SECONDS = 0.12;

/** The stain run into the body from the brand: three veins, the Assassin's only red that runs inward. */
const paintVeins: Read = (painter, frame, land, bodies, alpha) => {
  const grown = frame.reducedMotion ? 1 : clamp01(frame.age / VEIN_SECONDS);
  for (const { off, length } of VEINS) {
    const way = outAt(land.angle + Math.PI + off);
    const bend = step(step(land.at, way, length * VEIN_BEND), turn(way, Math.PI / 2), VEIN_ASIDE);
    const end = step(land.at, way, length);
    const vein =
      grown <= VEIN_BEND
        ? [land.at, lerpPoint(land.at, bend, grown / VEIN_BEND)]
        : [land.at, bend, lerpPoint(bend, end, (grown - VEIN_BEND) / (1 - VEIN_BEND))];
    if (vein.some((p) => inBands(p, bodies, VEIN_STAIN / 2))) {
      continue;
    }
    stroke(painter, vein, VEIN_STAIN, STAIN, alpha);
    stroke(painter, vein, VEIN_RED, WOUND, alpha);
  }
};

// --- Sadist's gain ----------------------------------------------------------------------

/** Her drops: the ways they come from, off her facing, rad; how far off the band they start and end, their tail, their stain and their red, u; how long they run in, s. */
const DROPS = [-0.9, 0, 0.9] as const;
const DROP_FROM = 12;
const DROP_TO = 4;
const DROP_TAIL = 4;
const DROP_TAIL_WIDE = 1.2;
const DROP_STAIN = 1.8;
const DROP_RED = 1.2;
export const DROP_SECONDS = 0.18;
/** The share of its run a drop has gone in its still. */
const DROP_STILL = 0.4;

/** The gain, on her alone: the band with its line red, and three drops run into it from the foe's side. */
const SADISTS_GAIN: ImpactArt = {
  takes: ({ hits, casterId }) => hits.some((hit) => hit.id === casterId && hit.healedFor > 0),
  life: () => STICK_SECONDS,
  paintGround: none,
  paintAir(painter, frame) {
    const alpha = heldAlpha(frame);
    const hers = frame.hits.find((hit) => !hit.targeted && hit.healedFor > 0);
    if (alpha <= 0 || hers === undefined) {
      return;
    }
    const band = bandOf(hers.at, hers.facing);
    const bodies = bandsOf(frame);
    const k = frame.reducedMotion ? DROP_STILL : clamp01(frame.age / DROP_SECONDS);
    for (const off of k < 1 ? DROPS : []) {
      const way = turn(hers.facing, off);
      // It starts no farther out than its tail clears her bars, rather than show halfway in.
      const nearest = step(band.at, way, DROP_TO);
      const tip = reach(nearest, step(band.at, way, DROP_FROM + DROP_TAIL), bodies, DROP_STAIN);
      const clear = Math.hypot(tip.x - band.at.x, tip.y - band.at.y);
      const from = Math.max(DROP_TO, clear - DROP_TAIL);
      const out = from + (DROP_TO - from) * k;
      const at = step(band.at, way, out);
      const tail = step(band.at, way, Math.min(out + DROP_TAIL, clear));
      stroke(painter, [at, tail], DROP_TAIL_WIDE, WOUND, 0.8 * alpha);
      painter.fillStyle(STAIN, alpha);
      painter.fillCircle(at.x, at.y, DROP_STAIN);
      painter.fillStyle(WOUND, alpha);
      painter.fillCircle(at.x, at.y, DROP_RED);
    }
    paintBand(painter, band, 1, WOUND, alpha);
  },
  bounds: strikeBounds,
};

// --- The four signets -------------------------------------------------------------------

/** Signet of Toxic Shock: the brand, the poison forced out of it. */
export const SIGNET_OF_TOXIC_SHOCK = capped({ cast: BAND_CAST, impact: branded(paintShock) });

/** Signet of Shadows: the brand, two shadows behind it, four on a Blind foe. */
export const SIGNET_OF_SHADOWS = capped({ cast: BAND_CAST, impact: branded(paintShadows) });

/** Sadist's Signet: no brand, her own gain. */
export const SADISTS_SIGNET = capped({ cast: BAND_CAST, impact: SADISTS_GAIN });

/** Signet of Deadly Corruption: the brand over the dual's ghost, the stain run in. */
export const SIGNET_OF_DEADLY_CORRUPTION = capped({
  cast: BAND_CAST,
  impact: branded(paintVeins, paintDualGhost),
});

export const STEEL_STEPS_SIGNATURES: SignatureTable = {
  // Deadly Arts, the four signets (H2, #6009).
  "assassin.signet-of-toxic-shock": SIGNET_OF_TOXIC_SHOCK,
  "assassin.signet-of-shadows": SIGNET_OF_SHADOWS,
  "assassin.sadists-signet": SADISTS_SIGNET,
  "assassin.signet-of-deadly-corruption": SIGNET_OF_DEADLY_CORRUPTION,
};
