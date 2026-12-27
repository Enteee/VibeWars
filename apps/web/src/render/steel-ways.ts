/**
 * The Assassin's Shadow Arts board J (epic #5273), after the asset-designer's
 * study (docs/art/5273-steel-ways-study.md, #6011): the five stances (J1,
 * #6038), the six shades (J2, #6039) and Shadow Form (J3, #6040).
 *
 * The stances are the Warrior's marks in the renderer's band (steel-stances.ts) with
 * the same mark in charcoal behind them. A stride trails lines of her shadow,
 * more the faster it is. Two charcoal plates at the flanks are half damage;
 * grains on them are powder that waits. The tie, her cut shadow in small, is a
 * place she goes back to. The grey smear under the teeth is eyes that cannot
 * see them.
 *
 * A shade is a plain enchantment: a charcoal lens up her left side, where the
 * hones go up her right (steel-wards.ts), its steel sign what it does.
 *
 * Shadow Form is a star of her shadow on the ground, so the rim stays free: its
 * edges light as it turns a spell or a swing away.
 *
 * A mark her own act spends is cut in two, and its halves slip apart with
 * steel on the cut. Every other end is the plain fade.
 */
import { AREA_ADJACENT, findStatusDefinition } from "@vibewars/game-core";

import { GUARD_BEAT_SECONDS } from "./guard-beats.js";
import { boundsAround, clamp01, none, STILL_FLASH, TURN } from "./signature-kit.js";
import {
  paintBurst,
  paintSmear,
  paintStitches,
  SMEAR_SECONDS,
  STITCH_SECONDS,
} from "./shadow-arts.js";
import type {
  ImpactArt,
  OnBodyArt,
  OnBodyEnd,
  OnBodyFrame,
  Point,
  SignaturePainter,
  SignatureTable,
} from "./skill-signatures.js";
import { TRIGGER_GLINT } from "./steel-blows.js";
import { SHADOW } from "./steel-daggers.js";
import {
  FADE_SECONDS,
  paintStride,
  paintTaken,
  paintTeeth,
  SPEND_SECONDS,
  spentOf,
  STANCE_REACH,
  type StanceMarks,
  TEETH_TURN,
  teethPlace,
} from "./steel-stances.js";
import { paintShells, SHUT_BY, STEEL_STEP } from "./steel-steps.js";
import { MOTION } from "./steel-swords.js";
import {
  ELITE_GOLD,
  ENERGY,
  IRON,
  SPARK,
  star,
  STEEL,
  STEEL_EDGE,
  step,
  stroke,
  turn,
  WOUND,
} from "./steel-vocab.js";

// --- A mark drawn again -----------------------------------------------------------------

/** One line of a mark: its points, and whether it closes on its first. */
interface Line {
  readonly points: readonly Point[];
  readonly closed: boolean;
}

/** How a mark is drawn again: in one `colour` or its own, and what becomes of each fill and line. */
interface Redraw {
  readonly colour?: number;
  readonly fill: (points: readonly Point[]) => readonly Point[];
  readonly lines: (line: Line) => readonly Line[];
}

/** How many corners a circle is drawn again with. */
const CIRCLE = 12;

const circleOf = (x: number, y: number, radius: number): Point[] =>
  Array.from({ length: CIRCLE }, (_, index) =>
    step({ x, y }, turn({ x: 1, y: 0 }, (index / CIRCLE) * TURN), radius),
  );

/** A painter that puts what it is given onto `painter` as `redraw` says. */
function redrawn(painter: SignaturePainter, { colour, fill, lines }: Redraw): SignaturePainter {
  const fillPoints = (points: readonly Point[]): void => {
    const left = fill(points);
    if (left.length > 2) {
      painter.fillPoints(left, true);
    }
  };
  const strokePoints = (points: readonly Point[], closed: boolean): void => {
    for (const line of lines({ points, closed })) {
      painter.strokePoints(line.points, line.closed);
    }
  };
  return {
    fillStyle: (own, alpha) => painter.fillStyle(colour ?? own, alpha),
    lineStyle: (width, own, alpha) => painter.lineStyle(width, colour ?? own, alpha),
    fillPoints,
    strokePoints,
    fillCircle: (x, y, radius) => {
      fillPoints(circleOf(x, y, radius));
    },
    strokeCircle: (x, y, radius) => {
      strokePoints(circleOf(x, y, radius), true);
    },
    fillTriangle: (x0, y0, x1, y1, x2, y2) => {
      fillPoints([
        { x: x0, y: y0 },
        { x: x1, y: y1 },
        { x: x2, y: y2 },
      ]);
    },
    lineBetween: (x0, y0, x1, y1) => {
      strokePoints(
        [
          { x: x0, y: y0 },
          { x: x1, y: y1 },
        ],
        false,
      );
    },
  };
}

/** How far behind a mark its shadow lies, u, and how far past that its grey rim shows. */
const BEHIND = 1.2;
const BEHIND_RIM = 0.8;

/** What `paint` draws, with the same in charcoal behind it, back along `way`, the grey rim past that. */
function paintShadowed(
  painter: SignaturePainter,
  way: Point,
  paint: (painter: SignaturePainter) => void,
): void {
  for (const [back, colour] of [
    [BEHIND + BEHIND_RIM, MOTION],
    [BEHIND, SHADOW],
  ] as const) {
    const moved = (points: readonly Point[]): Point[] =>
      points.map((point) => step(point, way, -back));
    paint(
      redrawn(painter, {
        colour,
        fill: moved,
        lines: ({ points, closed }) => [{ points: moved(points), closed }],
      }),
    );
  }
  paint(painter);
}

/** The half of the plane past `at` along `way`. */
interface Half {
  readonly at: Point;
  readonly way: Point;
}

/** How far `p` is inside `half`, u; under 0 outside it. */
const inside = (p: Point, { at, way }: Half): number => (p.x - at.x) * way.x + (p.y - at.y) * way.y;

/** The part of the line from `a` to `b` inside `half`, if any. */
function keptOf(a: Point, b: Point, half: Half): readonly [Point, Point] | undefined {
  const [from, to] = [inside(a, half), inside(b, half)];
  if (from < 0 && to < 0) {
    return undefined;
  }
  const cross = step(a, { x: b.x - a.x, y: b.y - a.y }, from === to ? 0 : from / (from - to));
  return [from < 0 ? cross : a, to < 0 ? cross : b];
}

/** Each side of the shape through `points`, the last back to the first when `closed`. */
const sidesOf = (points: readonly Point[], closed: boolean): (readonly [Point, Point])[] =>
  points.flatMap((from, index) => {
    const to = points[index + 1] ?? (closed ? points[0] : undefined);
    return to === undefined ? [] : [[from, to] as const];
  });

/** A painter that puts only what is inside `half` onto `painter`, moved by `slip`. */
function halved(painter: SignaturePainter, half: Half, slip: Point): SignaturePainter {
  const moved = (points: readonly Point[]): Point[] => points.map((point) => step(point, slip, 1));
  /** `points` whole when all are inside, none when none is; undefined when the cut runs through. */
  const uncut = (points: readonly Point[]): readonly Point[] | undefined => {
    const kept = points.filter((point) => inside(point, half) >= 0).length;
    if (kept === points.length) {
      return moved(points);
    }
    return kept === 0 ? [] : undefined;
  };
  return redrawn(painter, {
    fill: (points) =>
      uncut(points) ??
      moved(sidesOf(points, true).flatMap(([from, to]) => keptOf(from, to, half) ?? [])),
    lines: ({ points, closed }) => {
      const whole = uncut(points);
      if (whole !== undefined) {
        return whole.length === 0 ? [] : [{ points: whole, closed }];
      }
      return sidesOf(points, closed).flatMap(([from, to]) => {
        const kept = keptOf(from, to, half);
        return kept === undefined ? [] : [{ points: moved(kept), closed: false }];
      });
    },
  });
}

// --- The parted mark --------------------------------------------------------------------

/** One cut through a mark: where, along which way, and how far the steel on it shows either side, u. */
export interface MarkCut {
  readonly at: Point;
  readonly way: Point;
  readonly reach: number;
  /** The only part of the mark it cuts; the whole mark without one. */
  readonly only?: Half;
}

/** How a mark parts when her own act spends it: where it is cut, and what bursts out as it does. */
export interface Parting {
  cuts(frame: OnBodyFrame): readonly MarkCut[];
  /** Paints what the parting lets go `age` s in, over the halves, for `FADE_SECONDS` at most. */
  burst?(painter: SignaturePainter, frame: OnBodyFrame, age: number): void;
}

/** How far the halves are off the cut at once, and slip off and along it by the end, u. */
const GAP = 0.8;
const SLIP_OFF = 2.6;
const SLIP_ALONG = 2.4;
/** The share of the parting the halves hold before they fade, and the one held under reduced motion. */
const PART_HOLD = 0.4;
const CUT_WIDE = 1.1;

/** `marks` cut in two at each of `cuts`, the halves slipped apart `k` of the way through, 0..1. */
function paintParted(
  painter: SignaturePainter,
  frame: OnBodyFrame,
  marks: StanceMarks,
  cuts: readonly MarkCut[],
  k: number,
): void {
  const alpha = clamp01((1 - k) / (1 - PART_HOLD));
  for (const { at, way, reach, only } of cuts) {
    for (const side of [1, -1]) {
      const across = turn(way, (side * TURN) / 4);
      const slip = step(
        step({ x: 0, y: 0 }, across, GAP + SLIP_OFF * k),
        way,
        side * SLIP_ALONG * k,
      );
      const half = halved(painter, { at, way: across }, slip);
      marks(only === undefined ? half : halved(half, only, { x: 0, y: 0 }), frame, frame.at, alpha);
    }
    stroke(painter, [step(at, way, -reach), step(at, way, reach)], CUT_WIDE, STEEL_EDGE, alpha);
  }
}

/**
 * The end beat of a mark of her shadow: with a `parting`, cut in two when her
 * own act spent it (`spentOf`), gone early; the plain fade otherwise, and
 * always without one. The parted mark is one still under reduced motion, and
 * the fade nothing.
 */
export function shadowEnd(marks: StanceMarks, parting?: Parting): OnBodyEnd {
  return {
    seconds: FADE_SECONDS,
    paint(painter, frame, t) {
      if (parting === undefined || !spentOf(frame)) {
        if (!frame.reducedMotion) {
          marks(painter, frame, frame.at, 1 - t);
        }
        return;
      }
      const age = t * FADE_SECONDS;
      if (age < (frame.reducedMotion ? STILL_FLASH : SPEND_SECONDS)) {
        const k = frame.reducedMotion ? PART_HOLD : age / SPEND_SECONDS;
        paintParted(painter, frame, marks, parting.cuts(frame), k);
      }
      parting.burst?.(painter, frame, age);
    },
  };
}

// --- Shadow Arts, the stances (J1, #6038) -----------------------------------------------

/** The way she runs, or faces while she stands. */
const wayOf = (frame: OnBodyFrame): Point => frame.moving ?? frame.facing;

/** `way` round by `angle`, `out` u past the rim of the body at `at`. */
const offRim = (
  { radius }: OnBodyFrame,
  at: Point,
  way: Point,
  angle: number,
  out: number,
): Point => step(at, turn(way, angle), radius + out);

/** `count` + 1 points round the rim from `from` to `to`, rad off `way`, `out` u past it. */
const arcOff = (
  frame: OnBodyFrame,
  at: Point,
  way: Point,
  [from, to]: readonly [number, number],
  out: number,
  count = 8,
): Point[] =>
  Array.from({ length: count + 1 }, (_, index) =>
    offRim(frame, at, way, from + ((to - from) * index) / count, out),
  );

/** A charcoal shape with the grey `rim` u past it, so a dark floor cannot hide it. */
export function paintCharcoal(
  painter: SignaturePainter,
  points: readonly Point[],
  rim: number,
  alpha: number,
): void {
  painter.lineStyle(2 * rim, MOTION, 0.9 * alpha);
  painter.strokePoints(points, true);
  painter.fillStyle(SHADOW, alpha);
  painter.fillPoints(points, true);
}

/** A broken shadow: the grey rim round each half, its points, and the share of its shove that it is off the seam, u. */
const BROKEN_RIM = 0.5;
const BROKEN_CURVE = 14;
const BROKEN_OFF = 0.4;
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

/** A shadow's break: how far round it is, how far each half is shoved along the seam, and the steel on it, u; and the seam's way. */
export interface Broken {
  readonly radius: number;
  readonly shove: number;
  readonly edge: number;
  readonly way: Point;
}

/** A shadow at `centre` broken across, its halves shoved past each other: the fault under a foe, and Mark of Instability's tip. */
export function paintBroken(
  painter: SignaturePainter,
  centre: Point,
  { radius, shove, edge, way }: Broken,
  alpha: number,
): void {
  const across = turn(way, TURN / 4);
  for (const side of [1, -1]) {
    const middle = step(step(centre, way, side * shove), across, side * shove * BROKEN_OFF);
    const on = (x: number, y: number): Point =>
      step(step(middle, way, x * radius), across, y * radius);
    const seam = JAG.map(([x, y]) => on(x, y));
    const rim = Array.from({ length: BROKEN_CURVE - 1 }, (_, index) => {
      const angle = ((index + 1) * TURN) / (2 * BROKEN_CURVE);
      return on(Math.cos(angle), side * Math.sin(angle));
    });
    paintCharcoal(painter, [...seam, ...rim], BROKEN_RIM, alpha);
    stroke(painter, seam, edge, STEEL_EDGE, alpha);
  }
}

/** The lines of her shadow behind a stride: how many, and how long, u. */
export interface Lines {
  readonly count: number;
  readonly long: number;
}

/** The lines: apart, off the rim, and how much nearer and shorter each is for its place aside, u. */
const LINE_APART = 6.4;
const LINE_OFF = 1;
const LINE_NEARER = 2;
const LINE_SHORTER = 3;
const LINE_WIDE = 2;
const LINE_RIM = 0.5;

/** Her shadow drawn out behind her while she moves. */
function paintLines(
  painter: SignaturePainter,
  { radius, moving }: OnBodyFrame,
  at: Point,
  { count, long }: Lines,
  alpha: number,
): void {
  if (moving === undefined) {
    return;
  }
  const across = turn(moving, TURN / 4);
  for (let index = 0; index < count; index += 1) {
    const side = index - (count - 1) / 2;
    const near = radius + LINE_OFF - LINE_NEARER * Math.abs(side);
    const from = step(step(at, across, LINE_APART * side), moving, -near);
    const line = [from, step(from, moving, LINE_SHORTER * Math.abs(side) - long)];
    stroke(painter, line, LINE_WIDE + 2 * LINE_RIM, MOTION, 0.8 * alpha);
    stroke(painter, line, LINE_WIDE, SHADOW, alpha);
  }
}

/** The tie: its middle past the rim, moving and standing, u; its radius; each half's gap off the cut. */
const TIE_MOVING = 18;
export const TIE_STANDING = 9.5;
export const TIE_ROUND = 4.4;
const TIE_GAP = 0.9;

/** Her cut shadow in small behind the stride: the place she goes back to. */
export function paintTie(
  painter: SignaturePainter,
  frame: OnBodyFrame,
  at: Point,
  alpha: number,
): void {
  const way = wayOf(frame);
  const out = frame.moving === undefined ? TIE_STANDING : TIE_MOVING;
  const middle = step(at, way, -(frame.radius + out));
  for (const side of [1, -1]) {
    const across = turn(way, (side * TURN) / 4);
    const centre = step(middle, across, TIE_GAP);
    const half = Array.from({ length: 9 }, (_, index) =>
      step(centre, turn(way, (side * index * TURN) / 16), TIE_ROUND),
    );
    paintCharcoal(painter, half, 0.5, alpha);
    const cut = [step(centre, way, TIE_ROUND), step(centre, way, -TIE_ROUND)];
    stroke(painter, cut, 0.9, STEEL_EDGE, alpha);
  }
}

/** The plates: half their span at the rim and at the outer edge, rad; their inner and outer edges past it, u. */
const FLANK_FOOT = 0.52;
const FLANK_TOP = 0.44;
const FLANK_IN = -0.2;
const FLANK_OUT = 4.4;
const LOADED_OUT = 5;
/** The bare plate's steel: how far past the rim, u, and half its span, rad. */
const FLANK_STEEL = 3.4;
const FLANK_STEEL_SPAN = 0.36;
/** The powder on a loaded plate: each grain's way off its middle, rad, and how far past the rim, u. */
const WAITING = [
  [-0.3, 1.4],
  [-0.08, 3.4],
  [0.14, 1.5],
  [0.34, 3.2],
] as const;
const WAITING_GRAIN = 1.1;

/** Two charcoal plates at her flanks: bare, lit with steel; `loaded`, with the powder's grains on them. */
function paintFlanks(
  painter: SignaturePainter,
  frame: OnBodyFrame,
  at: Point,
  loaded: boolean,
  alpha: number,
): void {
  for (const side of [-1, 1]) {
    const way = turn(wayOf(frame), (side * TURN) / 4);
    const plate = [
      ...arcOff(frame, at, way, [-FLANK_FOOT, FLANK_FOOT], FLANK_IN),
      ...arcOff(frame, at, way, [FLANK_TOP, -FLANK_TOP], loaded ? LOADED_OUT : FLANK_OUT),
    ];
    paintCharcoal(painter, plate, 0.6, alpha);
    if (loaded) {
      painter.fillStyle(MOTION, alpha);
      for (const [angle, out] of WAITING) {
        const grain = offRim(frame, at, way, angle, out);
        painter.fillCircle(grain.x, grain.y, WAITING_GRAIN);
      }
    } else {
      const lit = arcOff(frame, at, way, [-FLANK_STEEL_SPAN, FLANK_STEEL_SPAN], FLANK_STEEL);
      stroke(painter, lit, 0.8, STEEL, alpha);
    }
  }
}

/** The grey under the teeth: half its span, rad, its ragged edge past the rim, u, and that edge's first way and step. */
const GREY_SPAN = 0.86;
const GREY_IN = -0.4;
const GREY_RAGGED = [2.2, 3.6, 2.6, 4.2, 3, 4, 2.4] as const;
const GREY_FROM = 0.78;
const GREY_STEP = 0.26;
const GREY_EDGE = 1.6;

/** The teeth in the powder's grey: the eyes that cannot see them. */
function paintUnseen(
  painter: SignaturePainter,
  frame: OnBodyFrame,
  at: Point,
  alpha: number,
): void {
  const facing = teethPlace(frame, at, "tooth")?.facing;
  if (facing === undefined) {
    return;
  }
  const way = turn(facing, TEETH_TURN);
  const grey = [
    ...arcOff(frame, at, way, [-GREY_SPAN, GREY_SPAN], GREY_IN),
    ...GREY_RAGGED.map((out, index) => offRim(frame, at, way, GREY_FROM - GREY_STEP * index, out)),
  ];
  painter.lineStyle(GREY_EDGE, SHADOW, alpha);
  painter.strokePoints(grey, true);
  painter.fillStyle(MOTION, 0.95 * alpha);
  painter.fillPoints(grey, true);
  paintShadowed(painter, facing, (over) => {
    paintTeeth(over, frame, at, "tooth", false, alpha);
  });
}

/** What one of the five wears. */
interface ShadowStance {
  /** A stride, and the lines behind it. */
  readonly stride?: Lines;
  readonly tie?: true;
  readonly flanks?: "bare" | "loaded";
  readonly unseen?: true;
  /** How it parts when her own act spends it; only for one that an act of hers can. */
  readonly parting?: Parting;
  /** How far past the rim it paints, its end and all, u. */
  readonly reach: number;
}

/** What lies on the floor behind her. */
function paintFloor(
  painter: SignaturePainter,
  frame: OnBodyFrame,
  { stride, tie }: ShadowStance,
  at: Point,
  alpha: number,
): void {
  if (stride !== undefined) {
    paintLines(painter, frame, at, stride, alpha);
  }
  if (tie === true) {
    paintTie(painter, frame, at, alpha);
  }
}

/** What is in the band. */
function paintBand(
  painter: SignaturePainter,
  frame: OnBodyFrame,
  { stride, flanks, unseen }: ShadowStance,
  at: Point,
  alpha: number,
): void {
  if (stride !== undefined) {
    paintShadowed(painter, wayOf(frame), (over) => {
      paintStride(over, frame, at, false, alpha);
    });
  }
  if (flanks !== undefined) {
    paintFlanks(painter, frame, at, flanks === "loaded", alpha);
  }
  if (unseen === true) {
    paintUnseen(painter, frame, at, alpha);
  }
}

function shadowStance(stance: ShadowStance): OnBodyArt {
  return {
    paintUnder(painter, frame) {
      paintFloor(painter, frame, stance, frame.at, 1);
    },
    paintOver(painter, frame) {
      paintBand(painter, frame, stance, frame.at, 1);
      paintTaken(painter, frame);
    },
    bounds(x, y, _tall, radius) {
      const out = radius + stance.reach;
      return { left: x - out, top: y - out, right: x + out, bottom: y + out };
    },
    end: shadowEnd((painter, frame, at, alpha) => {
      paintFloor(painter, frame, stance, at, alpha);
      paintBand(painter, frame, stance, at, alpha);
    }, stance.parting),
  };
}

/** The plates' cuts: across the middle of each along the way out, and with it that side of the rest. */
const FLANK_CUT_OUT = 2.4;
const FLANK_CUT_REACH = 4;
const flankCuts = (frame: OnBodyFrame): MarkCut[] =>
  [1, -1].map((side) => {
    const way = turn(wayOf(frame), (side * TURN) / 4);
    return {
      at: step(frame.at, way, frame.radius + FLANK_CUT_OUT),
      way,
      reach: FLANK_CUT_REACH,
      only: { at: frame.at, way },
    };
  });

/** Past a stride's lines, and past the marks in the band as they part, u. */
const PAST_LINES = 3;
const PAST_MARKS = STANCE_REACH + GAP + SLIP_OFF + SLIP_ALONG;
/** Past the adjacent radius the burst's farthest grain reaches, u. */
const PAST_BURST = 4;

export const DASH: OnBodyArt = shadowStance({
  stride: { count: 4, long: 27 },
  reach: 27 + PAST_LINES,
});

export const DARK_ESCAPE: OnBodyArt = shadowStance({
  stride: { count: 2, long: 18 },
  flanks: "bare",
  parting: { cuts: flankCuts },
  reach: 18 + PAST_LINES + SLIP_ALONG,
});

export const SHADOW_OF_HASTE: OnBodyArt = shadowStance({
  stride: { count: 2, long: 14 },
  tie: true,
  reach: TIE_MOVING + TIE_ROUND + PAST_LINES,
});

export const UNSEEN_FURY: OnBodyArt = shadowStance({ unseen: true, reach: PAST_MARKS });

/** The powder goes off round her feet as its plates part. */
export const SMOKE_POWDER_DEFENSE: OnBodyArt = shadowStance({
  flanks: "loaded",
  parting: {
    cuts: flankCuts,
    burst(painter, { at, reducedMotion, seed }, age) {
      paintBurst(painter, { age, reducedMotion, seed }, { at, tall: 0 });
    },
  },
  reach: Math.max(PAST_MARKS, AREA_ADJACENT + PAST_BURST),
});

/** The powder across the eyes of each body it blinded; her cast's own hit has none. */
export const SMOKE_BLINDS: ImpactArt = {
  life: () => SMEAR_SECONDS,
  paintGround: none,
  paintAir(painter, frame) {
    for (const hit of frame.hits) {
      if (hit.applied.includes("blind")) {
        paintSmear(painter, frame, hit);
      }
    }
  },
  bounds: boundsAround,
};

// --- Shadow Arts, the shades (J2, #6039) ------------------------------------------------

/** The six in place order: those with a beat to show, then the silent ones. */
export const SHADOW_WAYS = [
  "shadow-refuge",
  "shroud-of-distress",
  "way-of-the-lotus",
  "feigned-neutrality",
  "way-of-the-fox",
  "way-of-perfection",
] as const;

/** The three tethers worn as a shade cut in two (steel-tethers.ts, #6043). */
export const TETHERS = ["aura-of-displacement", "shadow-meld", "recall"] as const;
/** Every shade in place order: the tethers, then the six. */
export const TETHER_ORDER: readonly string[] = [...TETHERS, ...SHADOW_WAYS];

/** How many shades one body shows, and the haste that takes the last one's place. */
export const SHADES_MOST = 3;
const PLACE_TAKER = "siphon-speed-haste";

/** The shades a body with these `worn` shows, in place order. */
export function tethersOf(worn: readonly string[]): readonly string[] {
  const most = SHADES_MOST - (worn.includes(PLACE_TAKER) ? 1 : 0);
  return TETHER_ORDER.filter((id) => worn.includes(id)).slice(0, most);
}

/** The place of `statusId`'s shade among those `worn`; -1 when it is none of them, or past the last place. */
export function shadeIndex(worn: readonly string[], statusId: string): number {
  return tethersOf(worn).indexOf(statusId);
}

/** The first shade's way, rad: this far left of the bottom; each next that much further up. */
const SHADE_AT = TURN / 4 + 1.15;
const SHADE_STEP = 0.5;
/** How far off the rim a shade's middle sits, its half length and half width, and its grey rim, u. */
const SHADE_OUT = 4.6;
const SHADE_HALF = 4.4;
const SHADE_WIDE = 2.5;
const SHADE_RIM = 0.6;
/** The lens' corners, and how sharp its two ends are. */
const LENS_POINTS = 20;
const LENS_SHARP = 1.3;
/** How long a shade takes to draw out, s. */
export const SHADE_SECONDS = 0.15;

/** Where a shade lies: its middle, the way along it, up her side, and the way out from the body. */
interface ShadePlace {
  readonly middle: Point;
  readonly way: Point;
  readonly out: Point;
}

/** The place `index` steps up the left side of a body `radius` round, its feet at `at`. */
export function shadePlace(at: Point, radius: number, index: number): ShadePlace {
  const out = turn({ x: 1, y: 0 }, SHADE_AT + index * SHADE_STEP);
  return { middle: step(at, out, radius + SHADE_OUT), way: turn(out, TURN / 4), out };
}

/** The place of `frame`'s own shade on feet at `at`; `undefined` when it is not shown. */
export function shadeOf(frame: OnBodyFrame, at: Point): ShadePlace | undefined {
  const index = shadeIndex(frame.worn, frame.statusId);
  return index < 0 ? undefined : shadePlace(at, frame.radius, index);
}

/** The point `x` u along a shade and `y` u out from its middle. */
type OnShade = (x: number, y: number) => Point;

/** The lens' outline, `half` its length and `wide` half its width, u. */
function lensOn(on: OnShade, half: number, wide: number): Point[] {
  return Array.from({ length: LENS_POINTS }, (_, index) => {
    const angle = (index / LENS_POINTS) * TURN;
    const aside = Math.sin(angle);
    return on(Math.cos(angle) * half, Math.sign(aside) * Math.abs(aside) ** LENS_SHARP * wide);
  });
}

/** What a shade's sign says: its steel over the lens, and its light under it. */
interface Sign {
  readonly paint: (
    painter: SignaturePainter,
    on: OnShade,
    frame: OnBodyFrame,
    alpha: number,
  ) => void;
  readonly under?: Sign["paint"];
}

/** Two lines across the lens, a stitch each: `from` and `to` for either side. */
function paintPair(
  painter: SignaturePainter,
  wide: number,
  alpha: number,
  line: (side: number) => readonly Point[],
): void {
  for (const side of [-1, 1]) {
    stroke(painter, line(side), wide, STEEL_EDGE, alpha);
  }
}

/** How far aside each stitch lies, and its width, u. */
const STITCH_ASIDE = 1.7;
const STITCH_WIDE = 1.1;

/** Shadow Refuge: two stitches, a heal. */
const STITCHED: Sign = {
  paint(painter, on, _frame, alpha) {
    paintPair(painter, STITCH_WIDE, alpha, (side) => [
      on(side * STITCH_ASIDE - 0.5, -2.7),
      on(side * STITCH_ASIDE + 0.5, 2.7),
    ]);
  },
};

/** The lid's iron and the steel on it, u wide. */
const LID_IRON = 2.8;
const LID_STEEL = 1.3;

/** Feigned Neutrality: the stitches under an iron lid, a heal and armour. */
const LIDDED: Sign = {
  paint(painter, on, _frame, alpha) {
    paintPair(painter, STITCH_WIDE, alpha, (side) => [
      on(side * STITCH_ASIDE - 0.4, -2.9),
      on(side * STITCH_ASIDE + 0.2, 1),
    ]);
    const lid = [on(-4.6, 1.6), on(-2, 3.6), on(2, 3.6), on(4.6, 1.6)];
    stroke(painter, lid, LID_IRON, IRON, alpha);
    stroke(painter, lid, LID_STEEL, STEEL, alpha);
  },
};

/** The share of a body's Health Shroud of Distress blocks under. */
const SHROUD_UNDER = findStatusDefinition("shroud-of-distress")?.blockBelowHealth ?? 0;
const EDGE_WIDE = 1.6;
/** The flare's glow, the lens grown: how far past it each layer lies, u, a layer's alpha, and how much of that it loses. */
const SHROUD_GLOWS = [3, 1.6];
const SHROUD_GLOW_ALPHA = 0.35;
const SHROUD_GLOW_FADE = 0.6;

/** How far through a block's flare `frame` is, 0..1; `undefined` with none. */
function blockedK({ guardBeat, clock }: OnBodyFrame): number | undefined {
  const k = guardBeat?.kind === "blocked" ? (clock - guardBeat.at) / GUARD_BEAT_SECONDS : undefined;
  return k !== undefined && k < 1 ? clamp01(k) : undefined;
}

/** Shroud of Distress: bare while it waits, its outer edge lit while it can block, flaring on a block. */
const SHROUDED: Sign = {
  under(painter, on, frame, alpha) {
    const k = blockedK(frame);
    if (k !== undefined) {
      const glow = SHROUD_GLOW_ALPHA * (1 - SHROUD_GLOW_FADE * k) * alpha;
      painter.fillStyle(STEEL_EDGE, glow);
      for (const past of SHROUD_GLOWS) {
        painter.fillPoints(lensOn(on, SHADE_HALF + past, SHADE_WIDE + past), true);
      }
    }
  },
  paint(painter, on, frame, alpha) {
    const flares = blockedK(frame) !== undefined;
    if (flares || frame.health < SHROUD_UNDER) {
      const edge = [on(-3.9, 1.2), on(-2, 2.6), on(2, 2.6), on(3.9, 1.2)];
      stroke(painter, edge, EDGE_WIDE, flares ? SPARK : STEEL_EDGE, alpha);
    }
  },
};

const STAR = 4;

/** Way of Perfection: a four-point star, a critical. */
const STARRED: Sign = {
  paint(painter, on, _frame, alpha) {
    star(painter, on(0, 0), STAR, STEEL_EDGE, alpha);
  },
};

/** How far off the lens' middle the driven point reaches, and its charcoal bed past it, u. */
const POINT_OUT = 6.4;
const POINT_BED = 0.7;

/** Way of the Fox: a point driven out through the lens, an attack no block stops. */
const DRIVEN: Sign = {
  paint(painter, on, _frame, alpha) {
    const point = [on(-1.7, -2.4), on(0, POINT_OUT), on(1.7, -2.4)];
    painter.lineStyle(2 * POINT_BED, SHADOW, alpha);
    painter.strokePoints(point, true);
    painter.fillStyle(STEEL_EDGE, alpha);
    painter.fillPoints(point, true);
  },
};

const LOTUS_EDGE = 1.2;
const LOTUS_BEAD = 1.5;

/** Way of the Lotus: two edges, a dual, and a bead of Energy between them. */
const BEADED: Sign = {
  paint(painter, on, _frame, alpha) {
    paintPair(painter, LOTUS_EDGE, alpha, (side) => [on(side * 2.4, -1.9), on(side * 3.6, 2.4)]);
    const bead = on(0, 0.3);
    painter.fillStyle(ENERGY, alpha);
    painter.fillCircle(bead.x, bead.y, LOTUS_BEAD);
  },
};

/** How much of its length a shade has drawn out, 0..1. */
const drawnOut = ({ startedAt, clock, reducedMotion }: OnBodyFrame): number =>
  reducedMotion || startedAt === null ? 1 : clamp01((clock - startedAt) / SHADE_SECONDS);

/** The shade in its place, drawn out to `k`, its sign on it once whole. */
function paintShade(
  painter: SignaturePainter,
  frame: OnBodyFrame,
  { paint, under }: Sign,
  at: Point,
  k: number,
  alpha: number,
): void {
  const place = shadeOf(frame, at);
  if (place === undefined || k <= 0) {
    return;
  }
  const on: OnShade = (x, y) => step(step(place.middle, place.way, x), place.out, y);
  const lens = lensOn(on, SHADE_HALF * k, SHADE_WIDE);
  under?.(painter, on, frame, alpha);
  paintCharcoal(painter, lens, SHADE_RIM, alpha);
  if (k >= 1) {
    paint(painter, on, frame, alpha);
  }
}

/** How far past the rim a shade paints, its driven point and its parting too, u. */
const SHADE_REACH = SHADE_OUT + POINT_OUT + POINT_BED + GAP + SLIP_OFF + SLIP_ALONG;

/** The cut across a shade, along the way out. */
const SHADE_CUT: Parting = {
  cuts(frame) {
    const place = shadeOf(frame, frame.at);
    return place === undefined ? [] : [{ at: place.middle, way: place.out, reach: SHADE_HALF }];
  },
};

function shade(sign: Sign, parting?: Parting): OnBodyArt {
  return {
    paintUnder: none,
    paintOver(painter, frame) {
      paintShade(painter, frame, sign, frame.at, drawnOut(frame), 1);
    },
    bounds(x, y, _tall, radius) {
      const out = radius + SHADE_REACH;
      return { left: x - out, top: y - out, right: x + out, bottom: y + out };
    },
    end: shadowEnd((painter, frame, at, alpha) => {
      paintShade(painter, frame, sign, at, 1, alpha);
    }, parting),
  };
}

/** Its end's own message sets `spentBy`, and it fades all the same: only an act of hers parts a shade. */
export const SHADOW_REFUGE: OnBodyArt = shade(STITCHED);
export const SHROUD_OF_DISTRESS: OnBodyArt = shade(SHROUDED);
export const WAY_OF_THE_LOTUS: OnBodyArt = shade(BEADED, SHADE_CUT);
export const FEIGNED_NEUTRALITY: OnBodyArt = shade(LIDDED, SHADE_CUT);
export const WAY_OF_THE_FOX: OnBodyArt = shade(DRIVEN, SHADE_CUT);
export const WAY_OF_PERFECTION: OnBodyArt = shade(STARRED);

/** Shadow Refuge's heal as it ends: her shadow sewn, upright; its cast heals nothing and draws nothing. */
export const REFUGE_SEWN: ImpactArt = {
  life: () => STITCH_SECONDS,
  paintGround: none,
  paintAir: paintStitches,
  bounds: boundsAround,
};

// --- Shadow Arts, Shadow Form (J3, #6040) -----------------------------------------------

const BLADES = 8;
/** The star's tips and valleys off the rim, its grey rim, and the elite hairline: how far inside each, and its width, u. */
const FORM_TIP = 12;
const FORM_VALLEY = 4.5;
const FORM_RIM = 0.8;
const GOLD_TIP = FORM_TIP - 3;
const GOLD_VALLEY = FORM_VALLEY - 1.4;
const GOLD_WIDE = 0.6;
/** A lit edge: its glow's width, u, and alpha, and its spark's width. */
const LIT_GLOW = 3.4;
const LIT_GLOW_ALPHA = 0.35;
const LIT_WIDE = 1.5;
/** How long the star takes to draw out, how long a refused spell lights it, and its end, s. */
export const FORM_SECONDS = 0.2;
export const REFUSAL_SECONDS = 0.3;
export const FORM_END_SECONDS = 0.4;
/** The share of the end the star takes to draw in, and the share the cut holds before it fades. */
const DRAWN_IN_BY = 0.5;
const SEAM_HOLD = 0.6;
/** The cut across her: its way, rad, and how far past the rim it reaches, u. */
const SEAM_AT = -0.7;
const SEAM_PAST = 3;

/** The star's corner `index`, `out` u off the rim of a body `radius` round at `at`: a tip when even, else a valley. */
const starCorner = (at: Point, radius: number, index: number, out: number): Point =>
  step(at, turn({ x: 1, y: 0 }, ((index + 1) * TURN) / (2 * BLADES)), radius + out);

/** The star's outline, its tips `tip` and its valleys `valley` u off the rim. */
const starOf = (at: Point, radius: number, tip: number, valley: number): Point[] =>
  Array.from({ length: 2 * BLADES }, (_, index) =>
    starCorner(at, radius, index, index % 2 === 0 ? tip : valley),
  );

/** The star drawn out to `k`, 0..1; `hollow` leaves her own disc clear, for the end paints over her. */
function paintForm(
  painter: SignaturePainter,
  { at, radius }: Pick<OnBodyFrame, "at" | "radius">,
  k: number,
  hollow: boolean,
): void {
  const outline = starOf(at, radius, FORM_TIP * k, FORM_VALLEY * k);
  if (hollow) {
    // Out along the star and back round her rim: one outline, its two ends on one line.
    const hole = starOf(at, radius, 0, 0);
    painter.lineStyle(2 * FORM_RIM, MOTION, 0.9);
    painter.strokePoints(outline, true);
    painter.fillStyle(SHADOW, 1);
    painter.fillPoints(
      [...outline, ...outline.slice(0, 1), ...hole.slice(0, 1), ...hole.reverse()],
      true,
    );
  } else {
    paintCharcoal(painter, outline, FORM_RIM, 1);
  }
  painter.lineStyle(GOLD_WIDE, ELITE_GOLD, 1);
  painter.strokePoints(starOf(at, radius, GOLD_TIP * k, GOLD_VALLEY * k), true);
}

/** The edges of every `every`th blade lit. */
function paintLit(
  painter: SignaturePainter,
  { at, radius }: OnBodyFrame,
  every: number,
  alpha: number,
): void {
  for (let blade = 0; blade < BLADES; blade += every) {
    const tip = 2 * blade;
    const edge = [
      starCorner(at, radius, tip - 1, FORM_VALLEY),
      starCorner(at, radius, tip, FORM_TIP),
      starCorner(at, radius, tip + 1, FORM_VALLEY),
    ];
    stroke(painter, edge, LIT_GLOW, STEEL_EDGE, LIT_GLOW_ALPHA * alpha);
    stroke(painter, edge, LIT_WIDE, SPARK, alpha);
  }
}

/** How far through a beat from `from` on, `seconds` long, `frame` is, 0..1: a short still, shut, under reduced motion; `undefined` outside it. */
function beatK(
  { clock, reducedMotion }: OnBodyFrame,
  from: number | null | undefined,
  seconds: number,
): number | undefined {
  const age = clock - (from ?? Infinity);
  if (age < 0 || age >= (reducedMotion ? STILL_FLASH : seconds)) {
    return undefined;
  }
  return reducedMotion ? SHUT_BY : age / seconds;
}

/** What the star turned away: a spell lights every edge and shuts her shells on her, a swing every other edge. */
function paintTurned(painter: SignaturePainter, frame: OnBodyFrame): void {
  const { at, facing, firedAt, guardBeat } = frame;
  const fading = (k: number): number => clamp01((1 - k) / (1 - SHUT_BY));
  const refused = beatK(frame, firedAt, REFUSAL_SECONDS);
  if (refused !== undefined) {
    paintLit(painter, frame, 1, fading(refused));
    paintShells(painter, { from: step(at, facing, -1), to: at }, refused);
    return;
  }
  const missed = beatK(
    frame,
    guardBeat?.kind === "missed" ? guardBeat.at : undefined,
    GUARD_BEAT_SECONDS,
  );
  if (missed !== undefined) {
    paintLit(painter, frame, 2, fading(missed));
  }
}

/** The cut across her as the form ends, `k` of the way through, 0..1: red and wider where it `cost` her Health. */
function paintSeam(
  painter: SignaturePainter,
  at: Point,
  radius: number,
  k: number,
  cost: boolean,
): void {
  const alpha = clamp01((1 - k) / (1 - SEAM_HOLD));
  const way = turn({ x: 1, y: 0 }, SEAM_AT);
  const seam = [step(at, way, radius + SEAM_PAST), step(at, way, -radius - SEAM_PAST)];
  stroke(painter, seam, cost ? 5 : 4, MOTION, 0.9 * alpha);
  stroke(painter, seam, cost ? 4 : 3, SHADOW, alpha);
  stroke(painter, seam, cost ? 2.2 : 1, cost ? WOUND : STEEL_EDGE, alpha);
}

/** Its end is the same however it came: its own message names itself in `spentBy`, so that is not read. */
export const SHADOW_FORM: OnBodyArt = {
  paintUnder(painter, frame) {
    const { clock, reducedMotion, startedAt } = frame;
    const k = reducedMotion || startedAt === null ? 1 : clamp01((clock - startedAt) / FORM_SECONDS);
    if (k > 0) {
      paintForm(painter, frame, k, false);
      paintTurned(painter, frame);
    }
  },
  paintOver: none,
  bounds(x, y, _tall, radius) {
    const out = radius + FORM_TIP + LIT_GLOW;
    return { left: x - out, top: y - out, right: x + out, bottom: y + out };
  },
  end: {
    seconds: FORM_END_SECONDS,
    paint(painter, frame, t) {
      const { at, radius, reducedMotion } = frame;
      if (reducedMotion) {
        if (t * FORM_END_SECONDS < STILL_FLASH) {
          paintSeam(painter, at, radius, 0, false);
        }
        return;
      }
      if (t < DRAWN_IN_BY) {
        paintForm(painter, frame, 1 - t / DRAWN_IN_BY, true);
      }
      paintSeam(painter, at, radius, t, false);
    },
  },
};

/** What Shadow Form's end cost her: the cut in red, over the end's own steel one. Its cast and a refused spell are the generic marks'. */
export const FORM_COST: ImpactArt = {
  takes: ({ hits }) => hits.some(({ healthLost }) => healthLost > 0),
  life: ({ reducedMotion }) => (reducedMotion ? STILL_FLASH : FORM_END_SECONDS),
  paintGround: none,
  paintAir(painter, { age, hits, radius, reducedMotion }) {
    if (age >= (reducedMotion ? STILL_FLASH : FORM_END_SECONDS)) {
      return;
    }
    for (const { at, healthLost } of hits) {
      if (healthLost > 0) {
        paintSeam(painter, at, radius, reducedMotion ? 0 : age / FORM_END_SECONDS, true);
      }
    }
  },
  bounds: boundsAround,
};

export const STEEL_WAYS_SIGNATURES: SignatureTable = {
  // Shadow Arts, the stances (J1, #6038).
  "assassin.dash": { onBody: DASH },
  "assassin.dark-escape": { onBody: DARK_ESCAPE },
  "assassin.shadow-of-haste": { onBody: SHADOW_OF_HASTE, impact: STEEL_STEP },
  "assassin.unseen-fury": { onBody: UNSEEN_FURY },
  "assassin.smoke-powder-defense": { onBody: SMOKE_POWDER_DEFENSE, impact: SMOKE_BLINDS },
  // Shadow Arts, the shades (J2, #6039).
  "assassin.shadow-refuge": { onBody: SHADOW_REFUGE, impact: REFUGE_SEWN },
  "assassin.shroud-of-distress": { onBody: SHROUD_OF_DISTRESS },
  "assassin.way-of-the-lotus": { onBody: WAY_OF_THE_LOTUS, impact: TRIGGER_GLINT },
  "assassin.feigned-neutrality": { onBody: FEIGNED_NEUTRALITY },
  "assassin.way-of-the-fox": { onBody: WAY_OF_THE_FOX },
  "assassin.way-of-perfection": { onBody: WAY_OF_PERFECTION },
  // Shadow Arts, Shadow Form (J3, #6040).
  "assassin.shadow-form": { onBody: SHADOW_FORM, impact: FORM_COST },
};
