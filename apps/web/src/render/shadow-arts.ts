/**
 * The Assassin's Shadow Arts board I (epic #5273), as the asset-designer's
 * study draws it (docs/art/5273-steel-shadows-study.md, #5978): the six spells
 * that shadow step (I1, #6023), the tips of its four hexes (I2, #6024), worn on
 * board G's scar (steel-hexes.ts), and the two powders (I3, #6025).
 *
 * The step is board H's, line for line, for all six: her shadow cut where she
 * leaves, two shells shut on her where she lands. Who stands at the landing
 * tells a foe, an ally or open ground apart, so none has a shape of its own.
 * What a spell adds sits at the step's ends. The stitches: it healed her, and
 * her shut shadow is sewn at its two seams. The parting: a blow struck where
 * she stood, a hard ring broken in eight that opens to the adjacent radius,
 * green beads in its gaps to poison or caltrops to cripple. The haze: the foe's
 * outline seen double. Without a step the cut and the shells are not drawn, and
 * the rest still is.
 *
 * The four hexes are told apart by outline: the cut doubled, a caltrop, a
 * barred brass ring, a weight. Steel shows on them only while they harm.
 *
 * The powders land, they are not thrown: nothing flies that a foe would try to
 * dodge. Caltrops lie held with no pulse and are off within the second, for
 * they harm nobody who walks in later and must not look like a trap.
 */
import { AREA_ADJACENT, findStatusDefinition, type StatusCategory } from "@vibewars/game-core";

import { ACTOR_RADIUS } from "./arena-snapshot.js";
import { BUBBLE_COLOUR } from "./body-conditions.js";
import { ENCHANTMENT_COLOUR } from "./body-rings.js";
import type { Box } from "./graphics-cull.js";
import { noise } from "./meteor-shower.js";
import { boundsAround, CASTER_HAND, clamp01, none, STILL_FLASH, TURN } from "./signature-kit.js";
import type {
  ImpactArt,
  ImpactFrame,
  ImpactHit,
  Point,
  SignaturePainter,
  SignatureTable,
  OnBodyFrame,
  SkillSignature,
} from "./skill-signatures.js";
import { SHADOW } from "./steel-daggers.js";
import type { Ink, Scar, ScarPlace } from "./steel-hexes.js";
import { paintStepLanded, paintStepLeft, STEP_STILL, stepBox } from "./steel-steps.js";
import { MOTION } from "./steel-swords.js";
import {
  along,
  CASTER_TALL,
  chestAt,
  ELITE_GOLD,
  headAt,
  STEEL_EDGE,
  step,
  stroke,
  turn,
} from "./steel-vocab.js";

/** The motion grey round a charcoal line: how far past it on each side, u, and its alpha. */
const RIM = 0.5;
const RIM_ALPHA = 0.9;
/** The share of its life a mark holds before it fades. */
const HOLD = 0.6;

/** A mark's alpha `k` of the way through, 0..1. */
const fade = (k: number): number => clamp01((1 - k) / (1 - HOLD));

/** A charcoal line `width` wide, rimmed so a dark floor cannot hide it. */
function paintChar(
  painter: SignaturePainter,
  points: readonly Point[],
  width: number,
  alpha: number,
): void {
  stroke(painter, points, width + 2 * RIM, MOTION, RIM_ALPHA * alpha);
  stroke(painter, points, width, SHADOW, alpha);
}

// --- The caltrop ------------------------------------------------------------------------

/** The three spikes on the ground, rad, and how flat they lie; the fourth stands. */
const SPIKES = [0.5, 2.6, 4.2] as const;
const SPIKE_FLAT = 0.62;
const STANDING: Point = { x: 0.13, y: -1.1 };
/** A spike's width and its steel's, and where the steel starts, shares of the caltrop's size. */
const SPIKE_WIDE = 0.42;
const SPIKE_STEEL = 0.24;
const STEEL_FROM = 0.4;

/** A caltrop's look: how it lies, rad; whether its spikes are steel, else charcoal; its alpha. */
export interface CaltropLook {
  readonly turn: number;
  readonly lit: boolean;
  readonly alpha: number;
}

/** One caltrop at `at`, `size` from its middle to a point, u. */
export function paintCaltrop(
  painter: SignaturePainter,
  at: Point,
  size: number,
  look: CaltropLook,
): void {
  const lying = (angle: number): Point =>
    step(at, { x: Math.cos(angle + look.turn), y: SPIKE_FLAT * Math.sin(angle + look.turn) }, size);
  const [one, two, three] = [lying(SPIKES[0]), lying(SPIKES[1]), lying(SPIKES[2])];
  const top = step(at, STANDING, size);
  // Two bent lines, not four, so no notch shows where the spikes meet.
  const pairs = [
    [one, at, two],
    [three, at, top],
  ];
  for (const pair of pairs) {
    stroke(painter, pair, size * SPIKE_WIDE + 2 * RIM, MOTION, RIM_ALPHA * look.alpha);
  }
  for (const pair of pairs) {
    stroke(painter, pair, size * SPIKE_WIDE, SHADOW, look.alpha);
  }
  if (look.lit) {
    for (const point of [one, two, three, top]) {
      const from = step(at, along(at, point), size * STEEL_FROM);
      stroke(painter, [from, point], size * SPIKE_STEEL, STEEL_EDGE, look.alpha);
    }
  }
}

// --- The steps (I1, #6023) --------------------------------------------------------------

/** How long the stitches, the parting and the haze play, s. */
export const STITCH_SECONDS = 0.4;
export const PARTING_SECONDS = 0.3;
export const HAZE_SECONDS = 0.3;

/** The seams, u from her middle: where each starts and ends, and its width. */
const SEAM_IN = ACTOR_RADIUS - 6;
const SEAM_OUT = ACTOR_RADIUS + 4;
const SEAM_WIDE = 1.4;
/** The three stitches on a seam, u: their places along it, half length, slant, bed and steel; and the share of their life between two. */
const STITCHES = [ACTOR_RADIUS - 4.4, ACTOR_RADIUS - 1, ACTOR_RADIUS + 2.4] as const;
const STITCH_HALF = 3.4;
const STITCH_SLANT = 0.9;
const STITCH_BED = 2.4;
const STITCH_STEEL = 1.3;
const STITCH_EVERY = 0.12;
/** The way the seams stand when she did not move. */
const UPRIGHT: Point = { x: 0, y: -1 };

/** She was healed: her shadow sewn at its two seams, along the way she came, for as long as the heal is told. */
export function paintStitches(painter: SignaturePainter, frame: ImpactFrame): void {
  const her = frame.hits.find(({ targeted, healedFor }) => !targeted && healedFor > 0);
  if (her === undefined || frame.age >= STITCH_SECONDS) {
    return;
  }
  const way = frame.step === undefined ? UPRIGHT : along(frame.step.from, frame.step.to);
  const side = turn(way, Math.PI / 2);
  const k = frame.reducedMotion ? HOLD : frame.age / STITCH_SECONDS;
  const alpha = fade(k);
  for (const end of [1, -1]) {
    const seam = (out: number): Point => step(her.at, way, end * out);
    paintChar(painter, [seam(SEAM_IN), seam(SEAM_OUT)], SEAM_WIDE, alpha);
    STITCHES.forEach((out, index) => {
      if (k < STITCH_EVERY * index) {
        return;
      }
      const middle = seam(out);
      const thread = [
        step(step(middle, side, STITCH_HALF), way, STITCH_SLANT),
        step(step(middle, side, -STITCH_HALF), way, -STITCH_SLANT),
      ];
      stroke(painter, thread, STITCH_BED, SHADOW, alpha);
      stroke(painter, thread, STITCH_STEEL, STEEL_EDGE, alpha);
    });
  }
}

/** The parting's ring: its pieces, the points each is drawn through, where in its eighth one starts and how much it spans, rad, its width, u, and its alpha. */
const PIECES = 8;
const PIECE_POINTS = 7;
const PIECE_FROM = 0.2;
const PIECE_SPAN = 0.385;
const PIECE_WIDE = 1.5;
const PIECE_ALPHA = 0.85;
/** A bead in a gap, u: its bed, itself, and the track behind it; and a caltrop's size. */
const BEAD_BED = 2.5;
const BEAD = 1.7;
const BEAD_TRACK = 6;
const BEAD_TRACK_WIDE = 1.4;
const BEAD_TRACK_ALPHA = 0.8;
const CALTROP = 3.4;
/** How far past the ring its beads and caltrops paint, u. */
const PARTING_PAST = 6;

/** What the parting carries in its gaps: beads poison, caltrops cripple. */
type Gap = "beads" | "caltrops";

/** The blow struck where she stood: the broken ring opening from her to the adjacent radius, whoever stands in it. */
function paintParting(painter: SignaturePainter, frame: ImpactFrame, gap: Gap): void {
  const from = frame.step?.from ?? frame.casterFeet;
  if (from === undefined || frame.age >= (frame.reducedMotion ? STEP_STILL : PARTING_SECONDS)) {
    return;
  }
  const k = frame.reducedMotion ? HOLD : frame.age / PARTING_SECONDS;
  const alpha = fade(k);
  const radius = ACTOR_RADIUS + (AREA_ADJACENT - ACTOR_RADIUS) * clamp01(k / HOLD);
  for (let index = 0; index < PIECES; index += 1) {
    const angle = (index * TURN) / PIECES;
    const piece = Array.from({ length: PIECE_POINTS }, (_, point) => {
      const at = angle + PIECE_FROM + (PIECE_SPAN * point) / (PIECE_POINTS - 1);
      return step(from, { x: Math.cos(at), y: Math.sin(at) }, radius);
    });
    paintChar(painter, piece, PIECE_WIDE, PIECE_ALPHA * alpha);
    const out = { x: Math.cos(angle), y: Math.sin(angle) };
    const at = step(from, out, radius);
    if (gap === "caltrops") {
      paintCaltrop(painter, at, CALTROP, { turn: angle, lit: true, alpha });
      continue;
    }
    const track = [step(at, out, -BEAD_TRACK), at];
    stroke(painter, track, BEAD_TRACK_WIDE, SHADOW, BEAD_TRACK_ALPHA * alpha);
    painter.fillStyle(SHADOW, alpha);
    painter.fillCircle(at.x, at.y, BEAD_BED);
    painter.fillStyle(BUBBLE_COLOUR, alpha);
    painter.fillCircle(at.x, at.y, BEAD);
  }
}

/** The haze's arcs, u: how far aside each starts and holds; the points each is drawn through. */
const HAZE_FROM = 5.2;
const HAZE_SWING = 1.2;
const HAZE_POINTS = 11;
/** Each arc's share of the foe's outline, rad, its width, and how far off the outline it runs, u. */
const HAZE_BODY = { from: -0.95, to: 0.75, wide: 2.4 } as const;
const HAZE_STEEL = { from: -0.8, to: 0.6, wide: 0.7 } as const;
const HAZE_GOLD = { from: -0.5, to: 0.3, wide: 0.5, off: 2.1 } as const;

/** Beguiling Haze on the foe she steps to: the outline seen double, an arc off each side. */
function paintHaze(painter: SignaturePainter, frame: ImpactFrame): void {
  const foe = frame.hits.find(({ targeted }) => targeted);
  if (foe === undefined || frame.age >= (frame.reducedMotion ? STILL_FLASH : HAZE_SECONDS)) {
    return;
  }
  const k = frame.reducedMotion ? HOLD : frame.age / HAZE_SECONDS;
  const alpha = fade(k);
  const aside = HAZE_FROM - HAZE_SWING * clamp01(2 * k);
  for (const side of [1, -1]) {
    const arc = (radius: number, from: number, to: number): Point[] =>
      Array.from({ length: HAZE_POINTS }, (_, index) => {
        const angle = from + ((to - from) * index) / (HAZE_POINTS - 1);
        return {
          x: foe.at.x + side * (aside + Math.cos(angle) * radius),
          y: foe.at.y + Math.sin(angle) * radius,
        };
      });
    const { from, to, wide } = HAZE_BODY;
    paintChar(painter, arc(ACTOR_RADIUS, from, to), wide, alpha);
    const steel = arc(ACTOR_RADIUS, HAZE_STEEL.from, HAZE_STEEL.to);
    stroke(painter, steel, HAZE_STEEL.wide, STEEL_EDGE, alpha);
    const gold = arc(ACTOR_RADIUS + HAZE_GOLD.off, HAZE_GOLD.from, HAZE_GOLD.to);
    stroke(painter, gold, HAZE_GOLD.wide, ELITE_GOLD, alpha);
  }
}

/** What the parting paints round `at`. */
function partingBox({ x, y }: Point): Box {
  const out = AREA_ADJACENT + PARTING_PAST;
  return { left: x - out, top: y - out, right: x + out, bottom: y + out };
}

/** What a spell adds to the step: how long it plays, s, and its paint on either layer. */
interface Added {
  readonly seconds: number;
  readonly air?: (painter: SignaturePainter, frame: ImpactFrame) => void;
  readonly gap?: Gap;
}

/** A spell that steps her: board H's step, and what it adds at its ends, with a step or without. */
function stepping({ seconds, air, gap }: Added): ImpactArt {
  const boxAt = gap === undefined ? stepBox : partingBox;
  return {
    life: ({ reducedMotion }) => (reducedMotion ? STEP_STILL : seconds),
    paintGround(painter, frame) {
      if (gap !== undefined) {
        paintParting(painter, frame, gap);
      }
      paintStepLeft(painter, frame);
    },
    paintAir(painter, frame) {
      paintStepLanded(painter, frame);
      air?.(painter, frame);
    },
    bounds: boundsAround,
    stepBounds: boxAt,
    casterBounds: ({ x, y }) => boxAt({ x, y: y + CASTER_TALL * CASTER_HAND }),
  };
}

/** `art` for a spell aimed at another body: it plays though nothing happened there. */
const aimed = (art: ImpactArt): ImpactArt => ({ ...art, emptyTarget: true });

const SEWN = stepping({ seconds: STITCH_SECONDS, air: paintStitches });

/** Death's Charge: the step to a foe, sewn if it healed her. */
export const DEATHS_CHARGE: SkillSignature = { impact: aimed(SEWN) };

/** Heart of Shadow: the step away, sewn. */
export const HEART_OF_SHADOW: SkillSignature = { impact: SEWN };

/** Viper's Defense: the parting with beads, the step away. */
export const VIPERS_DEFENSE: SkillSignature = {
  impact: stepping({ seconds: PARTING_SECONDS, gap: "beads" }),
};

/** Death's Retreat: the step to an ally, sewn if it healed her. */
export const DEATHS_RETREAT: SkillSignature = { impact: aimed(SEWN) };

/** Beguiling Haze: the step to a foe, the foe seen double. */
export const BEGUILING_HAZE: SkillSignature = {
  impact: aimed(stepping({ seconds: HAZE_SECONDS, air: paintHaze })),
};

/** Return: the parting with caltrops, the step to an ally. */
export const RETURN: SkillSignature = {
  impact: aimed(stepping({ seconds: PARTING_SECONDS, gap: "caltrops" })),
};

// --- Shadow Arts, the hexes (I2, #6024) -------------------------------------------------

/** How many of `worn` are of `category`. */
const wornOf = (worn: readonly string[], category: StatusCategory): number =>
  worn.filter((id) => findStatusDefinition(id)?.category === category).length;

/** The point `on` u along a scar's cut and `off` u out from its middle. */
const tipAt = ({ middle, way, out }: ScarPlace, on: number, off: number): Point =>
  step(step(middle, way, on), out, off);

/** Mirrored Stance's second cut, u: how far out it lies, past the target ring; half its length, the cut's own; and its width and its steel's. */
const MIRROR_OUT = 7.7;
const MIRROR_HALF = 3;
const MIRROR_WIDE = 1.8;
const MIRROR_STEEL = 1.2;

/** Mirrored Stance: the cut again, thinner, across the target ring from it; steel while the foe holds a stance. */
export function mirrorCut(scar: Scar): Ink {
  const from = tipAt(scar, -MIRROR_HALF, MIRROR_OUT);
  const to = tipAt(scar, MIRROR_HALF, MIRROR_OUT);
  return {
    charcoal: [{ from, to, wide: MIRROR_WIDE, flat: true }],
    lit:
      wornOf(scar.worn, "stance") > 0
        ? [{ from, to, wide: MIRROR_STEEL, flat: true, colour: STEEL_EDGE, alpha: 1 }]
        : [],
  };
}

/** Hidden Caltrops' caltrop, u: how far out it hangs, and its size. */
const HUNG_OUT = 5.4;
const HUNG_SIZE = 3.1;

/** Hidden Caltrops: a dark caltrop hung off the cut. */
export function hungCaltrop(scar: Scar): Ink {
  const at = tipAt(scar, 0, HUNG_OUT);
  const lie = Math.atan2(scar.out.y, scar.out.x) - Math.PI / 2;
  return {
    charcoal: [],
    lit: [],
    under(painter, alpha) {
      paintCaltrop(painter, at, HUNG_SIZE, { turn: lie, lit: false, alpha });
    },
  };
}

/** Shadow Shroud's ring, u: how far out its middle hangs, its radius, its width and its bed's; and its points. */
const SHROUD_OUT = 5.1;
const SHROUD_RADIUS = 2.7;
const SHROUD_WIDE = 1.1;
const SHROUD_BED = 1.2;
const SHROUD_POINTS = 16;
/** The bar across it: its tilt off the cut, rad, how far past the ring it runs, and its width, u. */
const BAR_TILT = -0.8;
const BAR_PAST = 1.3;
const BAR_WIDE = 1.3;

/** Shadow Shroud: the enchantments' own brass ring, barred. It never flares: what it refuses is never cast. */
export function shroudRing(scar: Scar): Ink {
  const middle = tipAt(scar, 0, SHROUD_OUT);
  const ring = (radius: number): Point[] =>
    Array.from({ length: SHROUD_POINTS }, (_, index) =>
      step(middle, turn({ x: 1, y: 0 }, (TURN * index) / SHROUD_POINTS), radius),
    );
  const bar = turn(scar.way, BAR_TILT);
  const [from, to] = [1, -1].map((end) => step(middle, bar, end * (SHROUD_RADIUS + BAR_PAST)));
  const across = { from: from ?? middle, to: to ?? middle, flat: true } as const;
  return {
    charcoal: [{ points: ring(SHROUD_RADIUS + SHROUD_BED), wide: 0, filled: true }],
    lit: [
      { points: ring(SHROUD_RADIUS), wide: SHROUD_WIDE, colour: ENCHANTMENT_COLOUR, alpha: 1 },
      { ...across, wide: BAR_WIDE + 2 * RIM, colour: MOTION, alpha: RIM_ALPHA },
      { ...across, wide: BAR_WIDE, colour: SHADOW, alpha: 1 },
    ],
  };
}

/** Shadowy Burden's weight, u: how far out its top and foot lie, half their widths; and its foot's steel. */
const WEIGHT_TOP = { out: 1.4, half: 1.1 } as const;
const WEIGHT_FOOT = { out: 7, half: 3.5 } as const;
const FOOT_STEEL = { out: 6.7, half: 3.1, wide: 1.3 } as const;

/** Shadowy Burden: a weight, narrow where it hangs; its foot steel while it is the only hex. */
export function burdenWeight(scar: Scar): Ink {
  const ends = ({ out, half }: { out: number; half: number }): [Point, Point] => [
    tipAt(scar, -half, out),
    tipAt(scar, half, out),
  ];
  const [left, right] = ends(WEIGHT_FOOT);
  const [from, to] = ends(FOOT_STEEL);
  return {
    charcoal: [{ points: [...ends(WEIGHT_TOP), right, left], wide: 0, filled: true }],
    lit:
      wornOf(scar.worn, "hex") === 1
        ? [{ from, to, wide: FOOT_STEEL.wide, flat: true, colour: STEEL_EDGE, alpha: 1 }]
        : [],
  };
}

/** The three dropped: where they lie from her feet, u across, past the rim, and up the outer two; their size, how each is turned, rad; and the end's share they fall for. */
const DROP_ACROSS = [-9, 0, 9] as const;
const DROP_PAST = 3;
const DROP_UP = 0.3;
const DROP_SIZE = 4;
const DROP_TURN = 0.9;
const DROP_BY = 0.4;

/** Hidden Caltrops' end, `t` of the way through: three caltrops from `place`'s cut to the foe's feet, their spikes steel. */
export function paintCaltropsDrop(
  painter: SignaturePainter,
  { at, radius, reducedMotion }: Pick<OnBodyFrame, "at" | "radius" | "reducedMotion">,
  place: ScarPlace,
  t: number,
): void {
  const from = tipAt(place, 0, HUNG_OUT);
  const fallen = reducedMotion ? 1 : clamp01(t / DROP_BY);
  const alpha = reducedMotion ? 1 : fade(t);
  DROP_ACROSS.forEach((across, index) => {
    const lies = { x: at.x + across, y: at.y + radius + DROP_PAST - DROP_UP * Math.abs(across) };
    const now = {
      x: from.x + (lies.x - from.x) * fallen,
      y: from.y + (lies.y - from.y) * fallen,
    };
    paintCaltrop(painter, now, DROP_SIZE, { turn: DROP_TURN * index, lit: true, alpha });
  });
}

// --- The powders (I3, #6025) ------------------------------------------------------------

/** How long each plays, s. */
export const CALTROPS_SECONDS = 0.9;
export const BURST_SECONDS = 0.3;
export const SMEAR_SECONDS = 0.5;

/** Where the nine caltrops lie, a share of the radius and an angle: three near the middle, six out. */
const SCATTER = [
  [0.42, 0.5],
  [0.5, 2.7],
  [0.46, 4.5],
  [0.84, 0.1],
  [0.88, 1.25],
  [0.82, 2.2],
  [0.9, 3.35],
  [0.84, 4.15],
  [0.88, 5.4],
] as const;
/** A lying caltrop's size, u, and how much further round each of the nine is turned than the last, rad. */
const LYING = 4.2;
const LYING_TURN = 1.3;
/** The shares of their life by which the caltrops are down, and from which they go. */
const DOWN_BY = 0.15;
const GO_FROM = 0.8;
/** The floor under them: its charcoal, and its thin grey edge. */
const FLOOR_ALPHA = 0.22;
const FLOOR_EDGE = 0.7;
const FLOOR_EDGE_ALPHA = 0.55;
const FLOOR_POINTS = 40;
/** The caltrop at a struck heel, off the body's feet: the near lower side, 3 u below the rim. */
const HEEL: Point = { x: 7, y: ACTOR_RADIUS + 3 };
const HEEL_TURN = 0.4;

/** Caltrops on the ground of the area, under every body, and one at each struck heel. */
function paintCaltrops(painter: SignaturePainter, frame: ImpactFrame): void {
  if (frame.age >= CALTROPS_SECONDS) {
    return;
  }
  const { at, radius, reducedMotion } = frame;
  const k = frame.age / CALTROPS_SECONDS;
  const alpha = reducedMotion ? 1 : clamp01((1 - k) / (1 - GO_FROM));
  const out = reducedMotion ? 1 : clamp01(k / DOWN_BY);
  const around = (angle: number, far: number): Point =>
    step(at, { x: Math.cos(angle), y: Math.sin(angle) }, far);

  const floor = Array.from({ length: FLOOR_POINTS }, (_, index) =>
    around((index / FLOOR_POINTS) * TURN, radius),
  );
  painter.fillStyle(SHADOW, FLOOR_ALPHA * alpha);
  painter.fillPoints(floor, true);
  painter.lineStyle(FLOOR_EDGE, MOTION, FLOOR_EDGE_ALPHA * alpha);
  painter.strokePoints(floor, true);

  const turned = noise(frame.seed, 0) * TURN;
  for (const [index, [share, angle]] of SCATTER.entries()) {
    const lies = around(angle + turned, radius * share * out);
    paintCaltrop(painter, lies, LYING, { turn: index * LYING_TURN, lit: true, alpha });
  }
  for (const hit of frame.hits) {
    paintCaltrop(painter, step(hit.at, HEEL, 1), LYING, { turn: HEEL_TURN, lit: true, alpha });
  }
}

/** The burst: how many grains, every third one grey, and how far off its even place each may sit, rad. */
const GRAINS = 30;
const GRAIN_GREY = 3;
const GRAIN_ASTRAY = 0.2;
/** Where the grains start, u off the middle; the least of the way out one goes; how far out they already are at first. */
const GRAINS_IN = 0.6 * ACTOR_RADIUS;
const GRAIN_LEAST = 0.35;
const GRAINS_OUT_AT_ONCE = 0.45;
/** A grain's size at the middle, u, and what it loses by the edge; its half width and its tail, shares of that. */
const GRAIN = 2.3;
const GRAIN_THINS = 1.1;
const GRAIN_WIDE = 0.7;
const GRAIN_TAIL = 1.7;
const GRAIN_RIM = 0.35;
/** The share of its life the burst holds. */
const BURST_HOLD = 0.5;

/** What a powder's burst and smear read off their frame. */
type PowderFrame = Pick<ImpactFrame, "age" | "reducedMotion" | "seed">;

/** Blinding Powder's burst out of the body it was used on: hard grains to the adjacent radius, thinning. */
export function paintBurst(
  painter: SignaturePainter,
  frame: PowderFrame,
  foe: Pick<ImpactHit, "at" | "tall">,
): void {
  if (frame.age >= (frame.reducedMotion ? STILL_FLASH : BURST_SECONDS)) {
    return;
  }
  const k = frame.reducedMotion ? BURST_HOLD : frame.age / BURST_SECONDS;
  const alpha = clamp01((1 - k) / (1 - BURST_HOLD));
  const out = Math.min(1, GRAINS_OUT_AT_ONCE + k) * (AREA_ADJACENT - GRAINS_IN);
  const middle = chestAt(foe.at, foe.tall);
  for (let index = 0; index < GRAINS; index += 1) {
    const angle = (index / GRAINS) * TURN + GRAIN_ASTRAY * noise(frame.seed, 2 * index);
    const far = GRAIN_LEAST + (1 - GRAIN_LEAST) * noise(frame.seed, 2 * index + 1);
    const way = { x: Math.cos(angle), y: Math.sin(angle) };
    const across = turn(way, TURN / 4);
    const at = step(middle, way, GRAINS_IN + out * far);
    const size = GRAIN - GRAIN_THINS * far;
    const grain = [
      step(at, way, size),
      step(at, across, size * GRAIN_WIDE),
      step(at, way, -size * GRAIN_TAIL),
      step(at, across, -size * GRAIN_WIDE),
    ];
    const grey = index % GRAIN_GREY === 0;
    if (!grey) {
      painter.lineStyle(2 * GRAIN_RIM, MOTION, RIM_ALPHA * alpha);
      painter.strokePoints(grain, true);
    }
    painter.fillStyle(grey ? MOTION : SHADOW, alpha);
    painter.fillPoints(grain, true);
  }
}

/** The smear: a ragged band across the eyes and the grains round it, u off the head's middle. */
const BAND: readonly Point[] = [
  { x: -9.4, y: -0.6 },
  { x: -5, y: -2.2 },
  { x: -1.4, y: -1.5 },
  { x: 2.9, y: -2.5 },
  { x: 6.5, y: -1.5 },
  { x: 9.6, y: 0.2 },
  { x: 7.2, y: 2 },
  { x: 3.6, y: 1.4 },
  { x: 0, y: 2.5 },
  { x: -4.3, y: 1.7 },
  { x: -7.9, y: 2.4 },
];
const LOOSE: readonly Point[] = [
  { x: -6.5, y: -4 },
  { x: 4.7, y: -4.4 },
  { x: 8.4, y: 4.1 },
  { x: -2.2, y: 4.4 },
];
const LOOSE_GRAIN = 0.7;
/** The band's grey, and its charcoal edge's width, u. */
const BAND_ALPHA = 0.85;
const BAND_EDGE = 1.2;
/** The eyes under the head's top, u. */
const EYES_DOWN = 2;
/** The share of its life the smear holds. */
const SMEAR_HOLD = 0.7;

/** The powder across a blinded body's eyes. */
export function paintSmear(
  painter: SignaturePainter,
  frame: PowderFrame,
  { at, tall }: ImpactHit,
): void {
  if (frame.age >= (frame.reducedMotion ? STILL_FLASH : SMEAR_SECONDS)) {
    return;
  }
  const k = frame.reducedMotion ? 0 : frame.age / SMEAR_SECONDS;
  const alpha = clamp01((1 - k) / (1 - SMEAR_HOLD));
  const head = headAt(at, tall);
  const eyes = { x: head.x, y: head.y + EYES_DOWN };
  const band = BAND.map((point) => step(eyes, point, 1));
  painter.lineStyle(BAND_EDGE, SHADOW, alpha);
  painter.strokePoints(band, true);
  painter.fillStyle(MOTION, BAND_ALPHA * alpha);
  painter.fillPoints(band, true);
  painter.fillStyle(MOTION, alpha);
  for (const point of LOOSE) {
    const loose = step(eyes, point, 1);
    painter.fillCircle(loose.x, loose.y, LOOSE_GRAIN);
  }
}

/** Caltrops: nine on the ground of the area, one at each struck heel. */
export const CALTROPS: SkillSignature = {
  impact: {
    life: () => CALTROPS_SECONDS,
    paintGround: paintCaltrops,
    paintAir: none,
    bounds: boundsAround,
  },
};

/**
 * Blinding Powder: the burst off the foe it was used on, the smear on each
 * body it blinded. Without the off-hand's mark nothing is hit, and nothing drawn.
 */
export const BLINDING_POWDER: SkillSignature = {
  impact: {
    life: () => SMEAR_SECONDS,
    paintGround: none,
    paintAir(painter, frame) {
      for (const hit of frame.hits) {
        paintSmear(painter, frame, hit);
      }
      const foe = frame.hits.find(({ targeted }) => targeted);
      if (foe !== undefined) {
        paintBurst(painter, frame, foe);
      }
    },
    bounds: boundsAround,
  },
};

export const SHADOW_ARTS_SIGNATURES: SignatureTable = {
  // Shadow Arts, the steps (I1, #6023).
  "assassin.deaths-charge": DEATHS_CHARGE,
  "assassin.heart-of-shadow": HEART_OF_SHADOW,
  "assassin.vipers-defense": VIPERS_DEFENSE,
  "assassin.deaths-retreat": DEATHS_RETREAT,
  "assassin.beguiling-haze": BEGUILING_HAZE,
  "assassin.return": RETURN,
  // Shadow Arts, the powders (I3, #6025).
  "assassin.caltrops": CALTROPS,
  "assassin.blinding-powder": BLINDING_POWDER,
};
