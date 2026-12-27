/**
 * Earth Magic's wards (#5320, ADR-0070), slice 12 of #5273: five still
 * ground effects in the earth family's language (earth-strikes.ts,
 * earth-areas.ts): granite, ochre and dust, blunt and weighty. A ward lies
 * on the ground for many seconds in a fight, so its edge is the read (who
 * is inside) and its inside stays calm. Four stand on one low granite
 * kerb and differ by what stands on it: a shield wall, four standing
 * stones, broad paving, a fringe of crumbling teeth. Ward Against Foes
 * alone has no kerb: its edge is churned mud. The study is
 * docs/art/5273-earth-wards-study.md.
 *
 * Every look is pure: the same frame paints the same shapes. Under reduced
 * motion each ward is its standing frame for its whole life, with no glint,
 * ripple, sheen or grit, and its end is a fade.
 */

import { SOIL, SOIL_LIT, SOIL_STONE } from "./earth-areas.js";
import {
  CRACK,
  DUST,
  DUST_LIT,
  GRANITE,
  GRANITE_LIT,
  GRANITE_STONE,
  OCHRE,
  dustPuff,
  paintStone,
} from "./earth-strikes.js";
import { noise } from "./meteor-shower.js";
import { areaBox, clamp01, easeOut, TURN } from "./signature-kit.js";
import type {
  GroundAuraArt,
  GroundAuraFrame,
  Point,
  SignaturePainter,
  SignatureTable,
} from "./skill-signatures.js";

/** The shaded right third of every upright, and the kerb's inner line. */
const FACET = 0x4a453c;
/** The line round every stone and outside every kerb. */
export const EDGE = 0x1f1c18;
/** The lit top of every upright. */
const OCHRE_PALE = 0xd9b27a;
/** Ward Against Foes' damp soil, under its ripples. */
const SOIL_DEEP = 0x3f2f20;
/** Ward of Stability's pavers: three granite tones. */
const PAVERS = [GRANITE, 0x837c6f, 0x978f82] as const;
/** Ward Against Elements' four muted runes, one a stone: fire, water, air, earth. */
const RUNE_TINTS = [0xb5603a, 0x4e8a96, 0x9aa6b0, 0xc98d3c] as const;

/** How long a ward takes to rise as it is placed, and to sink at its end, s. */
const RISE = 0.4;
const SINK = 0.8;
/** How long its sunk stones and dust take to settle once it is gone, s. */
const AFTERMATH = 0.8;
/** How long a dust puff under a rising or sinking upright lasts, s. */
const DUST_SECONDS = 0.8;
/** How high a dust puff rises over the floor, world px. */
const DUST_RISE = 12;
/** The share of their height the uprights grow from, and sink back to. */
const THIRD = 1 / 3;
/** The least its edge shows while it holds, as it rises and sinks. */
const EDGE_LEAST = 0.35;
/** How strong a carved floor glyph is: faint, so the bodies stay the read. */
const GLYPH = 0.35;
/** How far apart the kerb's joints are, world px. */
const JOINT_GAP = 12;

/** How far up the ward stands, 0..1: risen as it is placed, sunk at its end; whole under reduced motion. */
function standing(frame: GroundAuraFrame): number {
  if (frame.reducedMotion) {
    return 1;
  }
  const rise = clamp01((frame.clock - frame.startedAt) / RISE);
  const sink = clamp01((frame.endsAt - frame.clock) / SINK);
  return easeOut(Math.min(rise, sink));
}

/** How far through the dust beat it is, 0..1, as it rises or sinks; `undefined` between and under reduced motion. */
function dustBeat(frame: GroundAuraFrame): number | undefined {
  if (frame.reducedMotion) {
    return undefined;
  }
  const since = frame.clock - frame.startedAt;
  if (since < DUST_SECONDS) {
    return since / DUST_SECONDS;
  }
  const sinking = frame.clock - (frame.endsAt - SINK);
  return sinking >= 0 && sinking < SINK + AFTERMATH ? sinking / (SINK + AFTERMATH) : undefined;
}

/** The point `out` px from the ward's centre at `angle`. */
function around(frame: GroundAuraFrame, angle: number, out: number): Point {
  return { x: frame.x + Math.cos(angle) * out, y: frame.y + Math.sin(angle) * out };
}

/** A carved line on the floor: dark in the ground, a pale lip a px under it so it reads on dark floors (#5289). */
function carve(
  painter: SignaturePainter,
  points: readonly Point[],
  alpha: number,
  closed = false,
): void {
  painter.lineStyle(1, DUST_LIT, 0.8 * alpha);
  painter.strokePoints(
    points.map((point) => ({ x: point.x, y: point.y + 1 })),
    closed,
  );
  painter.lineStyle(1.3, CRACK, alpha);
  painter.strokePoints(points, closed);
}

/**
 * The low granite kerb four of the five stand on, at `alpha`: a black
 * shadow a px south and a dark line outside it, which keep it on sandstone,
 * the lit ring with a joint every `JOINT_GAP` px, its shaded inner line and
 * a lit line inside that for dark floors (#5289).
 */
function paintKerb(painter: SignaturePainter, frame: GroundAuraFrame, alpha: number): void {
  const { x, y, radius } = frame;
  painter.lineStyle(2, 0x000000, 0.45 * alpha);
  painter.strokeCircle(x, y + 1.5, radius + 3.5);
  painter.lineStyle(1.4, EDGE, 0.9 * alpha);
  painter.strokeCircle(x, y, radius + 3);
  painter.lineStyle(5, GRANITE, 0.95 * alpha);
  painter.strokeCircle(x, y, radius);
  painter.lineStyle(1.2, GRANITE_LIT, 0.8 * alpha);
  painter.strokeCircle(x, y, radius + 1.2);
  painter.lineStyle(1, FACET, 0.9 * alpha);
  painter.strokeCircle(x, y, radius - 2.4);
  painter.lineStyle(0.8, DUST_LIT, 0.45 * alpha);
  painter.strokeCircle(x, y, radius - 3.2);
  const joints = Math.max(12, Math.round((TURN * radius) / JOINT_GAP));
  painter.lineStyle(1, EDGE, 0.7 * alpha);
  for (let joint = 0; joint < joints; joint += 1) {
    const angle = (TURN * joint) / joints;
    const inner = around(frame, angle, radius - 2.5);
    const outer = around(frame, angle, radius + 2.5);
    painter.lineBetween(inner.x, inner.y, outer.x, outer.y);
  }
  painter.fillStyle(OCHRE, 0.6 * alpha);
  for (let fleck = 0; fleck < 10; fleck += 1) {
    const at = around(
      frame,
      TURN * noise(frame.seed, 5300 + fleck),
      radius + noise(frame.seed, 5310 + fleck) * 2 - 1,
    );
    painter.fillCircle(at.x, at.y, 0.7);
  }
}

/** One stone standing on the kerb, as the camera sees it: its base on the ring, its face to the viewer. */
interface Upright {
  readonly base: Point;
  readonly width: number;
  readonly tall: number;
  /** How far its top leans sideways, px: a little outward, a little at random. */
  readonly lean: number;
  /** Its top's width, a share of its base's. */
  readonly taper: number;
  /** How far its top is broken off aslant, px: 0 for a whole stone. */
  readonly broken: number;
}

/** Upright `upright`'s corners at `share` of its height: base left, base right, top right, top left. */
function cornersOf(upright: Upright, share: number): [Point, Point, Point, Point] {
  const { base, width, lean, taper, broken } = upright;
  const tall = upright.tall * share;
  const half = width / 2;
  const top = half * taper;
  const leaned = lean * share;
  return [
    { x: base.x - half, y: base.y },
    { x: base.x + half, y: base.y },
    { x: base.x + leaned + top, y: base.y - tall + broken },
    { x: base.x + leaned - top, y: base.y - tall - broken },
  ];
}

/**
 * The uprights at `share` of their height and `alpha`, far side first so
 * the near ones stand over it: granite, shaded on the right third, lit on
 * top in pale ochre, and edged dark so each reads on any floor.
 */
function paintUprights(
  painter: SignaturePainter,
  uprights: readonly Upright[],
  share: number,
  alpha: number,
): void {
  const order = [...uprights].sort((a, b) => a.base.y - b.base.y);
  for (const upright of order) {
    const [baseLeft, baseRight, topRight, topLeft] = cornersOf(upright, share);
    painter.fillStyle(GRANITE, 0.95 * alpha);
    painter.fillPoints([baseLeft, baseRight, topRight, topLeft], true);
    const third = (from: Point, to: Point): Point => ({
      x: from.x + (to.x - from.x) * (2 / 3),
      y: from.y + (to.y - from.y) * (2 / 3),
    });
    painter.fillStyle(FACET, 0.8 * alpha);
    painter.fillPoints(
      [third(baseLeft, baseRight), baseRight, topRight, third(topLeft, topRight)],
      true,
    );
    const cap = Math.min(2.5, upright.tall * share * 0.25);
    painter.fillStyle(OCHRE_PALE, 0.85 * alpha);
    painter.fillPoints(
      [
        topLeft,
        topRight,
        { x: topRight.x, y: topRight.y + cap },
        { x: topLeft.x, y: topLeft.y + cap },
      ],
      true,
    );
    painter.lineStyle(1, EDGE, 0.9 * alpha);
    painter.strokePoints([baseLeft, baseRight, topRight, topLeft], true);
  }
}

/** How far apart the dust puffs lie along a kerb with nothing standing on it, world px. */
const DUST_GAP = 24;

/**
 * The dust `beat` of the way through as it rises or sinks: a puff under
 * every `step`-th upright, or along the kerb where nothing stands on it.
 */
function paintDust(
  painter: SignaturePainter,
  frame: GroundAuraFrame,
  uprights: readonly Upright[],
  step: number,
  beat: number | undefined,
): void {
  if (beat === undefined) {
    return;
  }
  const puffs =
    uprights.length > 0
      ? uprights
          .filter((_, index) => index % step === 0)
          .map(({ base, width }) => ({ base, width }))
      : edgeAngles(frame, DUST_GAP, 8).map((angle) => ({
          base: around(frame, angle, frame.radius),
          width: 8,
        }));
  for (const [index, { base, width }] of puffs.entries()) {
    dustPuff(painter, base, width * 0.7, beat, frame.seed * 31 + index);
  }
}

/** The spots `gap` px apart round the ward's edge, at least `least` of them. */
function edgeAngles(frame: GroundAuraFrame, gap: number, least: number): number[] {
  const count = Math.max(least, Math.round((TURN * frame.radius) / gap));
  return Array.from({ length: count }, (_, index) => (TURN * index) / count);
}

/** A kerbed ward's own parts: its floor, what stands on its kerb, and what it adds to them. */
interface KerbLook {
  /** Paints its carved floor and the one slow motion it has inside, at `alpha`. */
  paintFloor(painter: SignaturePainter, frame: GroundAuraFrame, alpha: number): void;
  /** Paints what lies flat on and inside its kerb, under the uprights, at `alpha`. */
  paintFlat(painter: SignaturePainter, frame: GroundAuraFrame, alpha: number): void;
  /** What stands on its kerb. */
  uprights(frame: GroundAuraFrame): readonly Upright[];
  /** Paints what its uprights carry at `share` of their height and `alpha`. */
  paintOnUprights(
    painter: SignaturePainter,
    frame: GroundAuraFrame,
    uprights: readonly Upright[],
    share: number,
    alpha: number,
  ): void;
  /** A dust puff under every this many uprights. */
  readonly dustStep: number;
  /** How high its tallest upright stands over the floor, world px. */
  readonly rise: number;
}

/** A ward on the shared kerb: risen in dust as it is placed, sunk in dust at its end, a fade under reduced motion. */
function kerbWard(look: KerbLook): GroundAuraArt {
  const paintStanding = (
    painter: SignaturePainter,
    frame: GroundAuraFrame,
    share: number,
    alpha: number,
  ): void => {
    look.paintFlat(painter, frame, alpha);
    paintKerb(painter, frame, alpha);
    const uprights = look.uprights(frame);
    paintUprights(painter, uprights, share, alpha);
    look.paintOnUprights(painter, frame, uprights, share, alpha);
  };
  return {
    paintGround(painter, frame) {
      if (frame.clock >= frame.endsAt) {
        return;
      }
      look.paintFloor(painter, frame, Math.max(standing(frame), EDGE_LEAST));
    },
    paintEdge(painter, frame) {
      if (frame.clock >= frame.endsAt) {
        return;
      }
      const up = standing(frame);
      // The edge never fades out of sight while the ward holds: who is inside stays the read.
      paintStanding(painter, frame, THIRD + (1 - THIRD) * up, Math.max(up, EDGE_LEAST));
      paintDust(painter, frame, look.uprights(frame), look.dustStep, dustBeat(frame));
    },
    paintAftermath(painter, frame, alpha) {
      if (frame.reducedMotion) {
        // No sinking: the standing ward fades where it stood.
        look.paintFloor(painter, frame, alpha);
        paintStanding(painter, frame, 1, alpha);
        return;
      }
      // The stubs it sank to fade as the last of the dust settles.
      look.paintFloor(painter, frame, EDGE_LEAST * alpha);
      paintStanding(painter, frame, THIRD, EDGE_LEAST * alpha);
      // The sinking's dust settles as the aftermath fades: gone with it.
      const settled = (SINK + AFTERMATH * (1 - alpha)) / (SINK + AFTERMATH);
      paintDust(painter, frame, look.uprights(frame), look.dustStep, settled);
    },
    poolShare: () => 1,
    aftermathSeconds: AFTERMATH,
    bounds: (x, y, radius) => areaBox(x, y, radius, Math.max(look.rise, DUST_RISE)),
  };
}

const NOTHING = (): void => undefined;

// --- Ward Against Melee -------------------------------------------------

/** Its slabs: how far apart, how wide and how tall, world px. */
const SLAB_GAP = 12;
const SLAB_WIDE = 10;
const SLAB_TALL = 13;

/** Its shield wall: a slab every `SLAB_GAP` px, leaning a little outward. */
function slabsOf(frame: GroundAuraFrame): Upright[] {
  return edgeAngles(frame, SLAB_GAP, 12).map((angle, index) => ({
    base: around(frame, angle, frame.radius),
    width: SLAB_WIDE,
    tall: SLAB_TALL,
    lean: 1.5 * Math.cos(angle) + (noise(frame.seed, 5320 + index) - 0.5),
    taper: 0.9,
    broken: 0,
  }));
}

/** A blade carved on the floor from its pommel at `from` to its tip at `to`, with its crossguard. */
function carveBlade(painter: SignaturePainter, from: Point, to: Point, alpha: number): void {
  const length = Math.hypot(to.x - from.x, to.y - from.y);
  const along = { x: (to.x - from.x) / length, y: (to.y - from.y) / length };
  const across = { x: -along.y, y: along.x };
  const guard = { x: from.x + along.x * length * 0.22, y: from.y + along.y * length * 0.22 };
  const at = (base: Point, side: number): Point => ({
    x: base.x + across.x * side,
    y: base.y + across.y * side,
  });
  carve(painter, [at(guard, 2.5), to, at(guard, -2.5)], alpha, true);
  carve(painter, [at(guard, 8), at(guard, -8)], alpha);
  carve(painter, [from, guard], alpha);
}

/**
 * Ward Against Melee (#5320): a shield wall of upright granite slabs on the
 * kerb, a boss on every other one, and two crossed blades carved faint on
 * the floor. It is static once up: a block inside is the body's own look.
 */
export const WARD_AGAINST_MELEE: GroundAuraArt = kerbWard({
  paintFloor(painter, frame, alpha) {
    // Two blades of 1.1 radius, crossed, their tips up.
    const reach = frame.radius * 0.55;
    for (const side of [-1, 1]) {
      const along = { x: side * Math.SQRT1_2, y: -Math.SQRT1_2 };
      carveBlade(
        painter,
        { x: frame.x - along.x * reach, y: frame.y - along.y * reach },
        { x: frame.x + along.x * reach, y: frame.y + along.y * reach },
        GLYPH * alpha,
      );
    }
  },
  paintFlat: NOTHING,
  uprights: slabsOf,
  paintOnUprights(painter, _frame, uprights, share, alpha) {
    for (const [index, slab] of uprights.entries()) {
      if (index % 2 !== 0) {
        continue;
      }
      const x = slab.base.x + slab.lean * share * 0.5;
      const y = slab.base.y - slab.tall * share * 0.5;
      painter.fillStyle(GRANITE_LIT, 0.9 * alpha);
      painter.fillCircle(x, y, 1.6 * share);
      painter.lineStyle(0.8, EDGE, 0.7 * alpha);
      painter.strokeCircle(x, y, 1.6 * share);
    }
  },
  dustStep: 3,
  rise: SLAB_TALL + 2,
});

// --- Ward Against Elements ----------------------------------------------

/** Its standing stones: how wide and how tall, world px, and their tops' share of their width. */
const STONE_WIDE = 12;
const STONE_TALL = 26;
const STONE_TAPER = 0.55;
/** How long one stone's rune glints before the next one's does, s. */
export const GLINT_STEP = 2;
/** Each stone's rune: three strokes, as offsets from its middle, px. */
const RUNES: readonly (readonly [number, number, number, number][])[] = [
  // Fire: a flame's fork.
  [
    [0, 3, 0, -3],
    [0, 0, -2, -2.5],
    [0, 0, 2, -2.5],
  ],
  // Water: three waves.
  [
    [-2, -2, 2, -2],
    [-2, 0, 2, 0],
    [-2, 2, 2, 2],
  ],
  // Air: a rising arrow.
  [
    [0, 3, 0, -3],
    [-2, -1, 0, -3],
    [2, -1, 0, -3],
  ],
  // Earth: a mountain over its ground.
  [
    [-2.5, 1, 0, -2.5],
    [0, -2.5, 2.5, 1],
    [-2.5, 3, 2.5, 3],
  ],
];

/** Its four stones at the quarter points, east first: fire, water, air, earth. */
function standingStonesOf(frame: GroundAuraFrame): Upright[] {
  return [0, 1, 2, 3].map((index) => {
    const angle = (TURN * index) / 4;
    return {
      base: around(frame, angle, frame.radius),
      width: STONE_WIDE,
      tall: STONE_TALL,
      lean: 2 * Math.cos(angle),
      taper: STONE_TAPER,
      broken: 0,
    };
  });
}

/** Which stone's rune glints now, 0..3; `undefined` under reduced motion, where none does. */
export function litStone(frame: GroundAuraFrame): number | undefined {
  if (frame.reducedMotion) {
    return undefined;
  }
  return Math.floor(Math.max(0, frame.clock - frame.startedAt) / GLINT_STEP) % 4;
}

/**
 * Ward Against Elements (#5320): four standing stones at the quarter points
 * joined by a groove carved in the kerb, each with a tiny rune in a muted
 * element tint, and a four-way sigil carved faint on the floor. One rune
 * glints at a time, stepping to the next stone every `GLINT_STEP` s.
 */
export const WARD_AGAINST_ELEMENTS: GroundAuraArt = kerbWard({
  paintFloor(painter, frame, alpha) {
    // A diamond at 0.42 radius and four spokes from its corners to the stones.
    const inner = frame.radius * 0.42;
    const corners = [0, 1, 2, 3].map((index) => around(frame, (TURN * index) / 4, inner));
    carve(painter, corners, GLYPH * alpha, true);
    for (const [index, corner] of corners.entries()) {
      carve(painter, [corner, around(frame, (TURN * index) / 4, frame.radius - 6)], GLYPH * alpha);
    }
  },
  paintFlat(painter, frame, alpha) {
    // The groove along the kerb's top, joining the stones.
    painter.lineStyle(1, CRACK, 0.7 * alpha);
    painter.strokeCircle(frame.x, frame.y, frame.radius);
  },
  uprights: standingStonesOf,
  paintOnUprights(painter, frame, uprights, share, alpha) {
    const lit = litStone(frame);
    for (const [index, stone] of uprights.entries()) {
      const x = stone.base.x + stone.lean * share * 0.5;
      const y = stone.base.y - stone.tall * share * 0.55;
      const tint = RUNE_TINTS[index] ?? OCHRE;
      if (index === lit) {
        painter.fillStyle(tint, 0.35 * alpha);
        painter.fillCircle(x, y, 3 * share);
      }
      painter.lineStyle(1, index === lit ? DUST_LIT : tint, alpha);
      for (const [x0, y0, x1, y1] of RUNES[index] ?? []) {
        painter.lineBetween(x + x0 * share, y + y0 * share, x + x1 * share, y + y1 * share);
      }
    }
  },
  dustStep: 1,
  rise: STONE_TALL + 2,
});

// --- Ward Against Foes --------------------------------------------------

/** Its mud band's width, world px, and how far apart its clods lie. */
const MUD_WIDE = 13;
const CLOD_GAP = 8;
/** How many ripples sink in it, and how long one takes from its edge to its middle, s. */
const RIPPLES = 3;
const RIPPLE_SECONDS = 9;
/** How long its mud takes to dry and fade once it is gone, s. */
const DRY_SECONDS = 1;

/** Its clods: in the mud band, at random depths across it, a stone in every fourth. */
function clodsOf(frame: GroundAuraFrame): { at: Point; size: number; stone: boolean }[] {
  const middle = frame.radius - MUD_WIDE / 2;
  return edgeAngles(frame, CLOD_GAP, 16).map((angle, index) => ({
    at: around(
      frame,
      angle + 0.05 * noise(frame.seed, 5330 + index),
      middle + (noise(frame.seed, 5340 + index) - 0.5) * (MUD_WIDE - 4),
    ),
    size: 1.8 + 1.4 * noise(frame.seed, 5350 + index),
    stone: index % 4 === 0,
  }));
}

/** How far its mud has welled up, 0..1: as it is placed only, since it never sinks; whole under reduced motion. */
function welled(frame: GroundAuraFrame): number {
  return frame.reducedMotion ? 1 : easeOut(clamp01((frame.clock - frame.startedAt) / RISE));
}

/** Its damp soil inside the band at `alpha`, and its sinking ripples while it lasts. */
function paintDamp(painter: SignaturePainter, frame: GroundAuraFrame, alpha: number): void {
  painter.fillStyle(SOIL_DEEP, 0.32 * alpha);
  painter.fillCircle(frame.x, frame.y, frame.radius - MUD_WIDE / 2);
  if (frame.clock >= frame.endsAt) {
    return;
  }
  const across = frame.radius - MUD_WIDE;
  for (let ripple = 0; ripple < RIPPLES; ripple += 1) {
    // One is born at the edge as one dies in the middle; under reduced motion they hold still.
    const sinking = frame.reducedMotion ? 0 : (frame.clock - frame.startedAt) / RIPPLE_SECONDS;
    const phase = (((sinking + ripple / RIPPLES) % 1) + 1) % 1;
    const reach = across * (1 - phase);
    const ring = 0.35 * Math.sin(Math.PI * phase) * alpha;
    painter.lineStyle(1.4, SOIL_DEEP, ring);
    painter.strokeCircle(frame.x, frame.y, reach);
    painter.lineStyle(0.8, SOIL_LIT, 0.8 * ring);
    painter.strokeCircle(frame.x, frame.y, Math.max(0, reach - 1.2));
  }
}

/** Its mud band `up` of the way welled up, its clods and the dark line outside it, at `alpha`. */
function paintMud(
  painter: SignaturePainter,
  frame: GroundAuraFrame,
  up: number,
  alpha: number,
): void {
  painter.lineStyle(MUD_WIDE * (0.5 + 0.5 * up), SOIL, 0.9 * alpha);
  painter.strokeCircle(frame.x, frame.y, frame.radius - MUD_WIDE / 2);
  painter.lineStyle(1.5, EDGE, 0.85 * alpha);
  painter.strokeCircle(frame.x, frame.y, frame.radius);
  for (const [index, clod] of clodsOf(frame).entries()) {
    const size = clod.size * (0.5 + 0.5 * up);
    paintStone(
      painter,
      clod.at,
      size,
      noise(frame.seed, 5360 + index) * TURN,
      clod.stone ? GRANITE_STONE : SOIL_STONE,
      alpha,
      frame.seed + index,
    );
    if (index % 2 === 0) {
      // A lit dot on every other clod, so the band reads on the hall's flagstone (#5289).
      painter.fillStyle(DUST_LIT, 0.5 * alpha);
      painter.fillCircle(clod.at.x, clod.at.y - size * 0.5, 0.6);
    }
  }
}

/**
 * Ward Against Foes (#5320): the only one with nothing standing. A band of
 * churned mud and clods at its edge, a dark line outside it, and damp soil
 * inside where three ripples sink slowly toward the middle: heavy ground.
 * It never sinks: once it is gone its mud dries pale and fades, a dotted
 * crack round its edge.
 */
export const WARD_AGAINST_FOES: GroundAuraArt = {
  paintGround(painter, frame) {
    if (frame.clock < frame.endsAt) {
      paintDamp(painter, frame, Math.max(welled(frame), EDGE_LEAST));
    }
  },
  paintEdge(painter, frame) {
    if (frame.clock < frame.endsAt) {
      const up = welled(frame);
      paintMud(painter, frame, up, Math.max(up, EDGE_LEAST));
    }
  },
  paintAftermath(painter, frame, alpha) {
    // The wet goes first; the pale of the dried mud comes in over it, and goes with it.
    paintDamp(painter, frame, alpha);
    paintMud(painter, frame, 1, alpha * alpha);
    const dried = alpha * Math.min(1, 3 * (1 - alpha));
    painter.lineStyle(MUD_WIDE, DUST, 0.55 * dried);
    painter.strokeCircle(frame.x, frame.y, frame.radius - MUD_WIDE / 2);
    painter.fillStyle(CRACK, 0.8 * dried);
    for (const angle of edgeAngles(frame, 5, 16)) {
      const at = around(frame, angle, frame.radius - MUD_WIDE / 2);
      painter.fillCircle(at.x, at.y, 0.8);
    }
  },
  poolShare: () => 1,
  aftermathSeconds: DRY_SECONDS,
  bounds: (x, y, radius) => areaBox(x, y, radius, 4),
};

// --- Ward of Stability --------------------------------------------------

/** Where its paving begins, a share of its radius, and where its second course does. */
const PAVING_FROM = 0.8;
const COURSE = 0.9;
/** How long a paver is along its course, world px. */
const PAVER_LONG = 13;
/** How long its sheen takes to go once round, s, and how wide it is, rad. */
const SHEEN_SECONDS = 20;
const SHEEN_WIDE = 1;

/** A paver between radii `inner` and `outer` and angles `from` and `to`, as a four-cornered stone. */
function paverOf(
  frame: GroundAuraFrame,
  inner: number,
  outer: number,
  from: number,
  to: number,
): Point[] {
  return [
    around(frame, from, inner),
    around(frame, from, outer),
    around(frame, to, outer),
    around(frame, to, inner),
  ];
}

/** One course of pavers between `inner` and `outer`, turned `offset` of a paver so its joints stagger. */
function paintCourse(
  painter: SignaturePainter,
  frame: GroundAuraFrame,
  inner: number,
  outer: number,
  offset: number,
  alpha: number,
  salt: number,
): void {
  const count = Math.max(8, Math.round((TURN * (inner + outer)) / 2 / PAVER_LONG));
  const gap = 0.6 / ((inner + outer) / 2);
  for (let paver = 0; paver < count; paver += 1) {
    const from = (TURN * (paver + offset)) / count;
    const to = (TURN * (paver + 1 + offset)) / count;
    const tone = PAVERS[Math.floor(noise(frame.seed, salt + paver) * PAVERS.length)] ?? GRANITE;
    painter.fillStyle(tone, 0.9 * alpha);
    painter.fillPoints(paverOf(frame, inner + 0.6, outer - 0.6, from + gap, to - gap), true);
  }
}

/**
 * Ward of Stability (#5320): the most solid and still of the five. A broad
 * flat ring of fitted paving in two courses inside the kerb, dark joint
 * rings between them, and a pillar carved in the middle. Its one motion is
 * a pale sheen crossing the pavers once in `SHEEN_SECONDS`.
 */
export const WARD_OF_STABILITY: GroundAuraArt = kerbWard({
  paintFloor(painter, frame, alpha) {
    // A pillar: its shaft, two flutes, and its capital and base wider than it.
    const { x, y } = frame;
    const glyph = GLYPH * alpha;
    carve(
      painter,
      [
        { x: x - 5, y: y - 11 },
        { x: x - 5, y: y + 11 },
      ],
      glyph,
    );
    carve(
      painter,
      [
        { x: x + 5, y: y - 11 },
        { x: x + 5, y: y + 11 },
      ],
      glyph,
    );
    carve(
      painter,
      [
        { x: x - 1.7, y: y - 9 },
        { x: x - 1.7, y: y + 9 },
      ],
      glyph,
    );
    carve(
      painter,
      [
        { x: x + 1.7, y: y - 9 },
        { x: x + 1.7, y: y + 9 },
      ],
      glyph,
    );
    carve(
      painter,
      [
        { x: x - 8, y: y - 11 },
        { x: x + 8, y: y - 11 },
        { x: x + 8, y: y - 14 },
        { x: x - 8, y: y - 14 },
      ],
      glyph,
      true,
    );
    carve(
      painter,
      [
        { x: x - 8, y: y + 11 },
        { x: x + 8, y: y + 11 },
        { x: x + 8, y: y + 14 },
        { x: x - 8, y: y + 14 },
      ],
      glyph,
      true,
    );
  },
  paintFlat(painter, frame, alpha) {
    const inner = frame.radius * PAVING_FROM;
    const middle = frame.radius * COURSE;
    const outer = frame.radius - 2.5;
    paintCourse(painter, frame, inner, middle, 0, alpha, 5370);
    paintCourse(painter, frame, middle, outer, 0.5, alpha, 5470);
    painter.lineStyle(1.3, EDGE, 0.85 * alpha);
    for (const ring of [inner, middle, outer]) {
      painter.strokeCircle(frame.x, frame.y, ring);
    }
    if (frame.reducedMotion || frame.clock >= frame.endsAt) {
      return;
    }
    // The sheen: a pale wedge across the pavers, brightest in its middle, gone as the pavers sink.
    const heading = (TURN * (frame.clock - frame.startedAt)) / SHEEN_SECONDS - Math.PI / 2;
    const slices = 6;
    for (let slice = 0; slice < slices; slice += 1) {
      const from = heading - SHEEN_WIDE / 2 + (SHEEN_WIDE * slice) / slices;
      const to = from + SHEEN_WIDE / slices;
      const glow = Math.sin((Math.PI * (slice + 0.5)) / slices);
      painter.fillStyle(DUST_LIT, 0.18 * glow * standing(frame) * alpha);
      painter.fillPoints(paverOf(frame, inner, outer, from, to), true);
    }
  },
  uprights: () => [],
  paintOnUprights: NOTHING,
  dustStep: 1,
  rise: 0,
});

// --- Ward of Weakness ---------------------------------------------------

/** Its teeth: how far apart, how wide, and how tall at least and at most, world px. */
const TOOTH_GAP = 11;
const TOOTH_WIDE = 4;
const TOOTH_SHORT = 6;
const TOOTH_TALL = 15;
/** How many fine cracks run in from its edge, and how far in, a share of its radius. */
const WEAK_CRACKS = 11;
const CRACKS_TO = 0.45;
/** How many grains sift off a tooth a second. */
const GRIT_PACE = 0.7;

/** Its teeth: thin, leaning at random, every fourth broken off aslant. */
function teethOf(frame: GroundAuraFrame): Upright[] {
  return edgeAngles(frame, TOOTH_GAP, 12).map((angle, index) => {
    const broken = index % 4 === 0;
    const tall = TOOTH_SHORT + (TOOTH_TALL - TOOTH_SHORT) * noise(frame.seed, 5380 + index);
    return {
      base: around(frame, angle, frame.radius),
      width: TOOTH_WIDE,
      tall: broken ? tall * 0.6 : tall,
      lean: Math.cos(angle) + 4 * (noise(frame.seed, 5390 + index) - 0.5),
      taper: 0.6,
      broken: broken ? 1.5 : 0,
    };
  });
}

/**
 * Ward of Weakness (#5320): a fringe of cracked, crumbling stone teeth on
 * the kerb, each with a dark crack down its face, grit sifting slowly off
 * every other one, and fine cracks running in across the floor: wearing
 * down.
 */
export const WARD_OF_WEAKNESS: GroundAuraArt = kerbWard({
  paintFloor(painter, frame, alpha) {
    for (let crack = 0; crack < WEAK_CRACKS; crack += 1) {
      const angle = (TURN * (crack + 0.5 * noise(frame.seed, 5400 + crack))) / WEAK_CRACKS;
      const from = frame.radius - 3;
      const to = frame.radius * CRACKS_TO;
      const points = Array.from({ length: 5 }, (_, step) => {
        const out = from + ((to - from) * step) / 4;
        const jag = step === 0 ? 0 : (3 * (noise(frame.seed, 5410 + crack * 5 + step) - 0.5)) / out;
        return around(frame, angle + jag, out);
      });
      carve(painter, points, GLYPH * alpha);
    }
  },
  paintFlat: NOTHING,
  uprights: teethOf,
  paintOnUprights(painter, frame, uprights, share, alpha) {
    for (const [index, tooth] of uprights.entries()) {
      const [, , topRight, topLeft] = cornersOf(tooth, share);
      const top = { x: (topLeft.x + topRight.x) / 2, y: (topLeft.y + topRight.y) / 2 };
      painter.lineStyle(0.8, CRACK, 0.9 * alpha);
      painter.lineBetween(
        top.x,
        top.y + 0.5,
        tooth.base.x + tooth.lean * share * 0.4 + 0.5,
        tooth.base.y - tooth.tall * share * 0.4,
      );
      if (index % 2 !== 0 || frame.reducedMotion || frame.clock >= frame.endsAt) {
        continue;
      }
      // A grain falls off its top to its foot, drifting out.
      const fall = (frame.clock * GRIT_PACE + noise(frame.seed, 5460 + index)) % 1;
      const drift = Math.cos(Math.atan2(tooth.base.y - frame.y, tooth.base.x - frame.x)) * 2 * fall;
      painter.fillStyle(OCHRE_PALE, 0.8 * Math.sin(Math.PI * fall) * alpha);
      painter.fillCircle(top.x + drift, top.y + (tooth.base.y - top.y) * fall, 0.7);
    }
  },
  dustStep: 3,
  rise: TOOTH_TALL + 2,
});

export const EARTH_WARDS_SIGNATURES: SignatureTable = {
  // Earth Magic wards (#5320).
  "elementalist.ward-against-melee": { groundAura: WARD_AGAINST_MELEE },
  "elementalist.ward-against-elements": { groundAura: WARD_AGAINST_ELEMENTS },
  "elementalist.ward-against-foes": { groundAura: WARD_AGAINST_FOES },
  "elementalist.ward-of-stability": { groundAura: WARD_OF_STABILITY },
  "elementalist.ward-of-weakness": { groundAura: WARD_OF_WEAKNESS },
};
