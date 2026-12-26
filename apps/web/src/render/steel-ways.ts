/**
 * The Assassin's Shadow Arts board J (epic #5273), after the asset-designer's
 * study (docs/art/5273-steel-ways-study.md, #6011): the five stances (J1,
 * #6038).
 *
 * They are the Warrior's marks in the renderer's band (steel-stances.ts) with
 * the same mark in charcoal behind them. A stride trails lines of her shadow,
 * more the faster it is. Two charcoal plates at the flanks are half damage;
 * grains on them are powder that waits. The tie, her cut shadow in small, is a
 * place she goes back to. The grey smear under the teeth is eyes that cannot
 * see them.
 *
 * A mark her own act spends is cut in two, and its halves slip apart with
 * steel on the cut. Every other end is the plain fade.
 */
import { AREA_ADJACENT } from "@vibewars/game-core";

import { boundsAround, clamp01, none, STILL_FLASH, TURN } from "./signature-kit.js";
import { paintBurst, paintSmear, SMEAR_SECONDS } from "./shadow-arts.js";
import type {
  ImpactArt,
  OnBodyArt,
  OnBodyEnd,
  OnBodyFrame,
  Point,
  SignaturePainter,
  SignatureTable,
} from "./skill-signatures.js";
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
import { STEEL_STEP } from "./steel-steps.js";
import { MOTION } from "./steel-swords.js";
import { STEEL, STEEL_EDGE, step, stroke, turn } from "./steel-vocab.js";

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
function paintCharcoal(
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
const TIE_STANDING = 9.5;
const TIE_ROUND = 4.4;
const TIE_GAP = 0.9;

/** Her cut shadow in small behind the stride: the place she goes back to. */
function paintTie(painter: SignaturePainter, frame: OnBodyFrame, at: Point, alpha: number): void {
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

export const STEEL_WAYS_SIGNATURES: SignatureTable = {
  // Shadow Arts, the stances (J1, #6038).
  "assassin.dash": { onBody: DASH },
  "assassin.dark-escape": { onBody: DARK_ESCAPE },
  "assassin.shadow-of-haste": { onBody: SHADOW_OF_HASTE, impact: STEEL_STEP },
  "assassin.unseen-fury": { onBody: UNSEEN_FURY },
  "assassin.smoke-powder-defense": { onBody: SMOKE_POWDER_DEFENSE, impact: SMOKE_BLINDS },
};
