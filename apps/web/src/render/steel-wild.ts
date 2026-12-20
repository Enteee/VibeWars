/**
 * The Steel wild (#5557), after `docs/art/5273-steel-wild-study.md`: the
 * Ranger's Wilderness Survival stances weather the wild. A stance is a 0 s
 * self cast that puts one `stance` status on the Ranger, so its look is a
 * bark mark on the renderer's stance band for the status's life, never a new
 * ring. Where board F's vanes stand off the band, every mark here lies along
 * it from r+2 (`OUT`), curving with it. The band, its speed streaks, the
 * guard beat and the floats stay the renderer's.
 *
 * - **The bark stroke**: a bark line over a bark-dark edge 0.8 u wider, its
 *   thorns lit. The serpent is olive with a gold eye, the cloud storm grey.
 * - **The hedge**: a bark arc along the band's front centred on `facing`,
 *   thorns standing 2.2 u off it. Three on one 1.3 rad arc; **the doubled
 *   hedge**, five on a 2.2 rad arc with a second arc 1.6 u out.
 * - **The runner**: off the band's back. Moving, a tendril trailing 4 u in
 *   one slow S along `moving`, a curl at its tip; standing, coiled to a curl
 *   behind `facing`. Exported with its tip for Storm Chaser's fork.
 * - **The cloud**: a storm-grey arc wound 1.6 rad round the band's back.
 * - **The serpent**: along the band at `facing` turned -1.3 rad, waving
 *   across it, head to the front.
 * - **The roots**: three crooked roots from the band's bottom straight
 *   down-screen, gold-tipped, whatever the facing.
 *
 * The band's top is not kept free: every mark sits where `facing`, `moving`
 * or screen-down puts it, and nothing reaches the bar line (`under`).
 * Taken, board F's pale ring, which a renew replays from the moved
 * `startedAt`. Natural Stride ended in a skill's message (`spentBy`, and
 * only it): the wither, the mark dropping and shrinking. Every other end is
 * the plain fade. Serpent's Quickness's break is its own message: the snap,
 * the serpent in two at the Ranger, over the fade. No amount drives a look,
 * and nothing loops.
 */

import { capped, clamp01 } from "./fire-signatures.js";
import type { Box } from "./graphics-cull.js";
import { ACTOR_RADIUS } from "./arena-snapshot.js";
import type {
  ImpactArt,
  ImpactHit,
  OnBodyArt,
  OnBodyEnd,
  OnBodyFrame,
  Point,
  SignaturePainter,
  SkillSignature,
} from "./skill-signatures.js";
import { OVER_HEAD, under } from "./steel-arrows.js";
import { FADE_SECONDS, OUT, paintTaken, SPEND_SECONDS } from "./steel-stances.js";
import { ELITE_GOLD, star, step, turn } from "./steel-vocab.js";

/** The wild's colours: bark, its dark edge and its lit thorns; the serpent; the storm. */
export const BARK = 0x7a5634;
export const BARK_DARK = 0x3a2614;
export const BARK_LIT = 0xc49a62;
export const SERPENT = 0xa3b24e;
const SERPENT_DARK = 0x45501c;
export const CLOUD = 0x8a96ab;
const CLOUD_DARK = 0x39404f;
/** How much wider the dark edge is than the bark, u. */
const EDGE = 0.8;
/** The bark's widths, u: the hedge, its second arc, the runner, a root, a fleck; a thorn's edge. */
const HEDGE_WIDTH = 1.3;
const SECOND_WIDTH = 1.1;
const RUNNER_WIDTH = 1.1;
const ROOT_WIDTH = 1;
const FLECK_WIDTH = 0.7;
const THORN_EDGE = 0.4;
/** The hedge: its arc past the band, u; the single and the doubled hedge's thorns and spread, rad; the second arc out, u. */
const HEDGE_OUT = 0.6;
const HEDGE = { thorns: 3, spread: 1.3, thornSpread: 0.84 } as const;
const DOUBLED = { thorns: 5, spread: 2.2, thornSpread: 0.8, second: 0.42 } as const;
const SECOND_OUT = 1.6;
/** A thorn: its base past the arc, its height and how much shorter the outer ones stand, its half-width, u. */
const THORN = { base: 0.4, tall: 2.2, shorten: 0.5, half: 0.75 } as const;
/** The runner: its trail, its S's sway, u; the coil's radius and how much it tightens a step, u. */
const TRAIL = 4;
const SWAY = 1.3;
const COIL = { radius: 1.6, tighten: 0.07, steps: 12, turn: 1.7 } as const;
const CURL = { radius: 0.8, steps: 5, turn: 1.2 } as const;
/** The cloud: its arc past the band and half-span, rad; its widths; its puffs out and their radius, u. */
const CLOUD_OUT = 0.4;
const CLOUD_HALF = 0.8;
const CLOUD_WIDTH = 2.2;
const CLOUD_EDGE = 3.2;
const PUFF_OUT = 1.2;
const PUFF_RADIUS = 1.15;
const PUFF_AT = [-0.45, 0, 0.45] as const;
/** The serpent: its turn off `facing` and length, rad; its line past the band and wave, u; its widths; its head, u. */
const SERPENT_TURN = -1.3;
const SERPENT_LONG = 1.2;
const SERPENT_OUT = 1.1;
const SERPENT_WAVE = 0.9;
const SERPENT_WIDTH = 1.3;
const SERPENT_EDGE = 2.1;
const SERPENT_STEPS = 14;
const HEAD = { edge: 1.35, radius: 0.95, eye: 0.38 } as const;
/** The roots: each one's turn off screen-down, rad, and length, u; where they start under the band; their gold tips. */
const ROOTS = [
  [-0.5, 4.2],
  [0, 5.4],
  [0.5, 4.2],
] as const;
const ROOT_IN = 0.4;
const ROOT_TIP = 0.75;
/** The wither: how far the mark drops, u, and shrinks; the flecks' place and fall, u; the held still's place. */
const WITHER = { from: 1, far: 5, shrink: 0.3 } as const;
const FLECK = { side: 0.7, drop: 0.4, fall: 7, long: 1.4 } as const;
const WITHER_STILL = 0.5;
/** The snap: the gap, where it slides from and how far, u; how far each half turns, rad; its star, u; its life, s. */
const SNAP_GAP = 0.06;
const SNAP_FROM = 1;
const SNAP_FAR = 3;
const SNAP_TURN = 0.35;
const SNAP_STAR = 2.6;
const SNAP_SECONDS = 0.25;
const SNAP_STILL = 0.5;
/** The farthest a mark, the wither or the snap reaches past the body's edge, u. */
const MARK_REACH = 10;
const WITHER_REACH = MARK_REACH + WITHER.from + WITHER.far;
const ARC_STEPS = 10;

/** A Ranger wild stance's marks on the band, and whether a skill's message withers it. */
export interface Wild {
  readonly hedge?: "single" | "doubled";
  readonly runner?: true;
  readonly cloud?: true;
  readonly serpent?: true;
  readonly roots?: true;
  readonly withers?: true;
}

/** A stroke: its points, its colour over its dark edge, and their widths, u. */
interface Stroke {
  readonly points: readonly Point[];
  readonly colour: number;
  readonly width: number;
  readonly dark: number;
  readonly darkWidth: number;
}

/** A thorn: lit, edged dark. */
interface Thorn {
  readonly points: readonly [Point, Point, Point];
}

interface Dot {
  readonly at: Point;
  readonly radius: number;
  readonly colour: number;
}

/** A mark: its strokes, then its thorns, then its dots, painted in that order. */
export interface Mark {
  readonly strokes: readonly Stroke[];
  readonly thorns: readonly Thorn[];
  readonly dots: readonly Dot[];
}

function round(angle: number): Point {
  return { x: Math.cos(angle), y: Math.sin(angle) };
}

function angleOf(v: Point): number {
  return Math.atan2(v.y, v.x);
}

function on(at: Point, r: number, angle: number): Point {
  return step(at, round(angle), r);
}

function arcOf(at: Point, r: number, from: number, to: number): Point[] {
  const points: Point[] = [];
  for (let index = 0; index <= ARC_STEPS; index += 1) {
    points.push(on(at, r, from + ((to - from) * index) / ARC_STEPS));
  }
  return points;
}

function bark(points: readonly Point[], width: number): Stroke {
  return { points, colour: BARK, width, dark: BARK_DARK, darkWidth: width + EDGE };
}

function joined(...marks: Mark[]): Mark {
  return {
    strokes: marks.flatMap((mark) => mark.strokes),
    thorns: marks.flatMap((mark) => mark.thorns),
    dots: marks.flatMap((mark) => mark.dots),
  };
}

/** The hedge round `at` centred on `facing`: the arc, the doubled hedge's second arc, and the thorns standing off the outer one. */
function hedgeOf(at: Point, radius: number, facing: Point, doubled: boolean): Mark {
  const shape = doubled ? DOUBLED : HEDGE;
  const front = angleOf(facing);
  const inner = radius + OUT + HEDGE_OUT;
  const outer = doubled ? inner + SECOND_OUT : inner;
  const strokes = [
    bark(arcOf(at, inner, front - shape.spread / 2, front + shape.spread / 2), HEDGE_WIDTH),
  ];
  if (doubled) {
    const half = shape.spread * DOUBLED.second;
    strokes.push(bark(arcOf(at, outer, front - half, front + half), SECOND_WIDTH));
  }
  const thorns: Thorn[] = [];
  for (let index = 0; index < shape.thorns; index += 1) {
    const t = index / (shape.thorns - 1) - 0.5;
    const way = round(front + t * shape.spread * shape.thornSpread);
    const side = turn(way, Math.PI / 2);
    const base = step(at, way, outer + THORN.base);
    thorns.push({
      points: [
        step(base, side, THORN.half),
        step(base, way, THORN.tall - Math.abs(t) * THORN.shorten),
        step(base, side, -THORN.half),
      ],
    });
  }
  return { strokes, thorns, dots: [] };
}

/** The runner and its tip, where Storm Chaser's fork sits (#5557). */
export interface Runner {
  readonly mark: Mark;
  readonly tip: Point;
}

/**
 * The runner round `at` of `radius`, off the band's back: trailing `TRAIL`
 * u along `way` in one slow S with a curl at its tip while `moving`, coiled
 * behind `way` (the facing) to a curl on the band while standing.
 */
export function runnerOf(at: Point, radius: number, way: Point, moving: boolean): Runner {
  const backAngle = angleOf(way) + Math.PI;
  const back = round(backAngle);
  const side = turn(back, Math.PI / 2);
  const root = step(at, back, radius + OUT);
  if (!moving) {
    const middle = step(root, back, COIL.radius);
    const coil = [root];
    for (let index = 0; index <= COIL.steps; index += 1) {
      const angle = backAngle + Math.PI + (index / COIL.steps) * Math.PI * COIL.turn;
      coil.push(on(middle, COIL.radius - index * COIL.tighten, angle));
    }
    return {
      mark: { strokes: [bark(coil, RUNNER_WIDTH)], thorns: [], dots: [] },
      tip: on(middle, COIL.radius, backAngle),
    };
  }
  const points: Point[] = [];
  for (let index = 0; index <= 8; index += 1) {
    const t = index / 8;
    points.push(step(step(root, back, TRAIL * t), side, Math.sin(t * Math.PI * 1.5) * SWAY));
  }
  const tip = points[points.length - 1] ?? root;
  const curl = step(tip, side, -CURL.radius);
  const sideAngle = angleOf(side);
  for (let index = 1; index <= CURL.steps; index += 1) {
    points.push(on(curl, CURL.radius, sideAngle + (index / CURL.steps) * Math.PI * CURL.turn));
  }
  return { mark: { strokes: [bark(points, RUNNER_WIDTH)], thorns: [], dots: [] }, tip };
}

/** The cloud round the band's back, behind `facing`: the soft arc and its three puffs. */
function cloudOf(at: Point, radius: number, facing: Point): Mark {
  const back = angleOf(facing) + Math.PI;
  return {
    strokes: [
      {
        points: arcOf(at, radius + OUT + CLOUD_OUT, back - CLOUD_HALF, back + CLOUD_HALF),
        colour: CLOUD,
        width: CLOUD_WIDTH,
        dark: CLOUD_DARK,
        darkWidth: CLOUD_EDGE,
      },
    ],
    thorns: [],
    dots: PUFF_AT.map((off) => ({
      at: on(at, radius + OUT + PUFF_OUT, back + off),
      radius: PUFF_RADIUS,
      colour: CLOUD,
    })),
  };
}

/** The serpent's middle angle round the band for `facing`. */
function serpentAngle(facing: Point): number {
  return angleOf(facing) + SERPENT_TURN;
}

/** The serpent from `from` to `to` of its length (the snap's halves); the head on the whole or the front half. */
function serpentOf(at: Point, radius: number, facing: Point, from = 0, to = 1): Mark {
  const middle = serpentAngle(facing);
  const points: Point[] = [];
  for (let index = 0; index <= SERPENT_STEPS; index += 1) {
    const t = from + ((to - from) * index) / SERPENT_STEPS;
    const r = radius + OUT + SERPENT_OUT + Math.sin(t * Math.PI * 3) * SERPENT_WAVE;
    points.push(on(at, r, middle - SERPENT_LONG / 2 + SERPENT_LONG * t));
  }
  const head = points[points.length - 1] ?? at;
  return {
    strokes: [
      {
        points,
        colour: SERPENT,
        width: SERPENT_WIDTH,
        dark: SERPENT_DARK,
        darkWidth: SERPENT_EDGE,
      },
    ],
    thorns: [],
    dots:
      to < 1
        ? []
        : [
            { at: head, radius: HEAD.edge, colour: SERPENT_DARK },
            { at: head, radius: HEAD.radius, colour: SERPENT },
            { at: head, radius: HEAD.eye, colour: ELITE_GOLD },
          ],
  };
}

/** The roots under the band, screen-down whatever the facing, gold-tipped. */
function rootsOf(at: Point, radius: number): Mark {
  const r = radius + OUT;
  const strokes: Stroke[] = [];
  const dots: Dot[] = [];
  for (const [off, long] of ROOTS) {
    const angle = Math.PI / 2 + off;
    const base = on(at, r - ROOT_IN, angle);
    const middle = step(on(at, r + long / 2, angle), { x: 1, y: 0 }, off === 0 ? 0.7 : -off * 1.2);
    const tip = on(at, r + long, angle + off / 4);
    strokes.push(bark([base, middle, tip], ROOT_WIDTH));
    dots.push({ at: tip, radius: ROOT_TIP, colour: ELITE_GOLD });
  }
  return { strokes, thorns: [], dots };
}

/** Every mark of `stance` round `frame`'s body: the cloud under the runner, the hedge, the serpent, the roots. */
export function markOf(stance: Wild, frame: OnBodyFrame): Mark {
  const { at, radius, facing } = frame;
  const marks: Mark[] = [];
  if (stance.cloud === true) {
    marks.push(cloudOf(at, radius, facing));
  }
  if (stance.runner === true) {
    const moving = frame.moving !== undefined;
    marks.push(runnerOf(at, radius, frame.moving ?? facing, moving).mark);
  }
  if (stance.hedge !== undefined) {
    marks.push(hedgeOf(at, radius, facing, stance.hedge === "doubled"));
  }
  if (stance.serpent === true) {
    marks.push(serpentOf(at, radius, facing));
  }
  if (stance.roots === true) {
    marks.push(rootsOf(at, radius));
  }
  return joined(...marks);
}

/** `mark` with every point moved by `move` and every width scaled by `scale`. */
function moved(mark: Mark, move: (p: Point) => Point, scale = 1): Mark {
  return {
    strokes: mark.strokes.map((stroke) => ({
      ...stroke,
      points: stroke.points.map(move),
      width: stroke.width * scale,
      darkWidth: stroke.darkWidth * scale,
    })),
    thorns: mark.thorns.map((thorn) => ({
      points: [move(thorn.points[0]), move(thorn.points[1]), move(thorn.points[2])] as const,
    })),
    dots: mark.dots.map((dot) => ({ ...dot, at: move(dot.at), radius: dot.radius * scale })),
  };
}

/** `mark` under the bar line `top`, at `alpha`. */
export function paintMark(painter: SignaturePainter, mark: Mark, top: number, alpha: number): void {
  for (const stroke of mark.strokes) {
    painter.lineStyle(stroke.darkWidth, stroke.dark, alpha);
    painter.strokePoints(
      stroke.points.map((p) => under(p, top + stroke.darkWidth / 2)),
      false,
    );
    painter.lineStyle(stroke.width, stroke.colour, alpha);
    painter.strokePoints(
      stroke.points.map((p) => under(p, top + stroke.darkWidth / 2)),
      false,
    );
  }
  for (const thorn of mark.thorns) {
    const points = thorn.points.map((p) => under(p, top + THORN_EDGE));
    painter.fillStyle(BARK_LIT, alpha);
    painter.fillPoints(points, true);
    painter.lineStyle(THORN_EDGE, BARK_DARK, alpha);
    painter.strokePoints(points, false);
  }
  for (const dot of mark.dots) {
    const at = under(dot.at, top + dot.radius);
    painter.fillStyle(dot.colour, alpha);
    painter.fillCircle(at.x, at.y, dot.radius);
  }
}

/** A body's bar line: nothing of ours goes above it. */
export function topOf(at: Point, tall: number): number {
  return at.y - tall - OVER_HEAD;
}

/** The wither `k` of the way through: the whole mark dropped and shrunk, fading, two bark flecks falling ahead of it. */
function paintWither(painter: SignaturePainter, frame: OnBodyFrame, stance: Wild, k: number): void {
  const { at, radius } = frame;
  const scale = 1 - WITHER.shrink * k;
  const drop = WITHER.from + WITHER.far * k;
  const top = topOf(at, frame.tall);
  const mark = moved(
    markOf(stance, frame),
    (p) => ({ x: at.x + (p.x - at.x) * scale, y: at.y + (p.y - at.y) * scale + drop }),
    scale,
  );
  paintMark(painter, mark, top, 1 - 0.8 * k);
  const flecks: Stroke[] = [-1, 1].map((sign) => {
    const from = {
      x: at.x + sign * radius * FLECK.side,
      y: at.y + (radius + OUT) * FLECK.drop + FLECK.fall * k,
    };
    return bark([from, step(from, { x: sign * 0.6, y: 1 }, FLECK.long)], FLECK_WIDTH);
  });
  paintMark(painter, { strokes: flecks, thorns: [], dots: [] }, top, 0.85 * (1 - 0.5 * k));
}

/** The end beat: the wither when a skill's message ended a stance that withers, the plain fade otherwise. */
function wildEnd(stance: Wild): OnBodyEnd {
  return {
    seconds: FADE_SECONDS,
    paint(painter, frame, t) {
      if (stance.withers !== true || frame.spentBy === null) {
        if (!frame.reducedMotion) {
          paintMark(painter, markOf(stance, frame), topOf(frame.at, frame.tall), 1 - t);
        }
        return;
      }
      if (frame.reducedMotion) {
        // One frame, held: the mark halfway down.
        paintWither(painter, frame, stance, WITHER_STILL);
        return;
      }
      const k = (t * FADE_SECONDS) / SPEND_SECONDS;
      if (k < 1) {
        paintWither(painter, frame, stance, k);
      }
    },
  };
}

/** Everything a stance paints round a body at `x`, `y` of `radius`: its marks, and the wither's drop under them. */
function wildBounds(x: number, y: number, _tall: number, radius: number): Box {
  const reach = radius + WITHER_REACH;
  return { left: x - reach, top: y - reach, right: x + reach, bottom: y + reach };
}

/** A Ranger wild stance's look (#5557): its bark on the band, the taking ring, and its end beat. */
export function wild(stance: Wild): OnBodyArt {
  return {
    paintUnder() {
      // Every mark lies on the band, over the body.
    },
    paintOver(painter, frame) {
      paintMark(painter, markOf(stance, frame), topOf(frame.at, frame.tall), 1);
      paintTaken(painter, frame);
    },
    bounds: wildBounds,
    end: wildEnd(stance),
  };
}

/** The snap at `hit`, `k` of the way through: the serpent's halves turned from the break and slid apart, the star at the break. */
function paintSnap(painter: SignaturePainter, hit: ImpactHit, k: number): void {
  const middle = serpentAngle(hit.facing);
  const r = ACTOR_RADIUS + OUT;
  const brk = on(hit.at, r + SERPENT_OUT, middle);
  const along = round(middle + Math.PI / 2);
  const top = topOf(hit.at, hit.tall);
  const alpha = 1 - 0.7 * k;
  const apart = SNAP_FROM + SNAP_FAR * k;
  for (const sign of [-1, 1]) {
    const half = sign < 0 ? [0, 0.5 - SNAP_GAP] : [0.5 + SNAP_GAP, 1];
    const piece = serpentOf(hit.at, ACTOR_RADIUS, hit.facing, half[0], half[1]);
    const angle = sign * SNAP_TURN * k;
    paintMark(
      painter,
      moved(piece, (p) => {
        const v = turn({ x: p.x - brk.x, y: p.y - brk.y }, angle);
        return step({ x: brk.x + v.x, y: brk.y + v.y }, along, sign * apart);
      }),
      top,
      alpha,
    );
  }
  const radius = SNAP_STAR * (1 - 0.4 * k);
  star(painter, under(brk, top + radius), radius, BARK_LIT, 1 - 0.5 * k);
}

/** What the snap paints round the Ranger at `x`, `y`: the serpent's band and its halves apart. */
function snapBounds(x: number, y: number, radius: number): Box {
  const reach = radius + MARK_REACH;
  return { left: x - reach, top: y - reach, right: x + reach, bottom: y + reach };
}

/** Serpent's Quickness's break (#5557), from its trigger's own message: the snap at the hit that lost the stance. */
const SNAP: ImpactArt = {
  life: () => SNAP_SECONDS,
  paintGround() {
    // The snap lies on the band, in the air.
  },
  paintAir(painter, frame) {
    if (!frame.reducedMotion && frame.age >= SNAP_SECONDS) {
      return;
    }
    const k = frame.reducedMotion ? SNAP_STILL : clamp01(frame.age / SNAP_SECONDS);
    for (const hit of frame.hits) {
      if (!hit.dead && hit.removedIds.includes("serpents-quickness")) {
        paintSnap(painter, hit, k);
      }
    }
  },
  bounds: snapBounds,
  removalHits: true,
};

function stanceSignature(stance: Wild): SkillSignature {
  return capped({ onBody: wild(stance) });
}

/** Natural Stride: the hedge and the runner, withered by a skill's message. */
export const NATURAL_STRIDE = stanceSignature({ hedge: "single", runner: true, withers: true });
/** Dryder's Defenses: the doubled hedge. */
export const DRYDERS_DEFENSES = stanceSignature({ hedge: "doubled" });
/** Melandru's Resilience: the gold-tipped roots. */
export const MELANDRUS_RESILIENCE = stanceSignature({ roots: true });
/** Serpent's Quickness: the serpent, and its snap. */
export const SERPENTS_QUICKNESS = capped({ onBody: wild({ serpent: true }), impact: SNAP });
/** Storm's Embrace: the cloud and the runner in it. */
export const STORMS_EMBRACE = stanceSignature({ cloud: true, runner: true });
