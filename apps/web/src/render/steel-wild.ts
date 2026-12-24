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
 *
 * Off the band (#5558): Storm Chaser tips the runner with a storm fork.
 * Troll Unguent's salve rides the brass ring; Scavenger's Focus's beak and
 * Archer's Signet's seal ride board C's rim. The two 0 s feeds answer in
 * their own Energy-only message at the Ranger: the catch, a fork striking
 * the coiled tip, and the peck, the beak drawing in two beads. The two
 * casts take in the hand: the pot filling, the seal's rim closing.
 */

import type { Box } from "./graphics-cull.js";
import { ACTOR_RADIUS } from "./arena-snapshot.js";
import type { CastBeat } from "./attack-clock.js";
import { ENCHANT_RING_OFFSET } from "./body-rings.js";
import { capped, clamp01 } from "./signature-kit.js";
import type {
  CastArt,
  ImpactArt,
  ImpactFrame,
  ImpactHit,
  OnBodyArt,
  OnBodyEnd,
  OnBodyFrame,
  Point,
  SignaturePainter,
  SignatureTable,
  SkillSignature,
} from "./skill-signatures.js";
import { OVER_HEAD, under } from "./steel-arrows.js";
import { offTop, paintSet, RIM_IN, RIM_OUT } from "./steel-signets.js";
import { FADE_SECONDS, OUT, paintTaken, SPEND_SECONDS } from "./steel-stances.js";
import {
  CASTER_TALL,
  ELITE_GOLD,
  ENERGY,
  IRON,
  STEEL,
  STEEL_EDGE,
  star,
  step,
  turn,
} from "./steel-vocab.js";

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

/** The fork's zig: its two kinks, how far along and off it, its long, and its widths, u. */
const FORK = {
  long: 3,
  first: 0.35,
  out: 0.9,
  second: 0.6,
  back: 0.7,
  width: 0.6,
  edge: 1.3,
} as const;
/** The catch: its fork's long and how far beside the tip it strikes from, the star, u. */
const CATCH = { long: 5, beside: 5, star: 1.8, bead: 1.4 } as const;
/** The feeds' life, s, and where they hold under reduced motion. */
const FEED_SECONDS = 0.25;
const FEED_STILL = 0.5;
/** How far up the house caster its hand is, of its height: the fling's. */
const FEED_HAND = 0.75;

/** The salve: three dabs on the brass ring, each at an angle off the bow-hand side and of a radius, u. */
export const SALVE = 0xa9c95a;
const SALVE_DARK = 0x4f6a24;
const SALVE_TURN = 0.9;
const SALVE_DABS = [
  { off: -0.28, radius: 1.2 },
  { off: 0, radius: 1.55 },
  { off: 0.28, radius: 1.2 },
] as const;
const SALVE_EDGE = 0.45;

/** The beak: bone, its dark, and its shape inside the rim, u. */
export const BONE = 0xe6dcc4;
const BONE_DARK = 0x5a4a34;
const BEAK = {
  turn: -0.2,
  half: 0.3,
  base: 0.3,
  tip: 0.2,
  lean: 0.06,
  hook: 0.9,
  jaw: 1.5,
  gape: 0.6,
  hinge: 0.4,
  chin: 1.3,
  chinOut: 0.6,
  edge: 0.4,
  gold: 0.5,
} as const;
/** The peck: how far in front the two beads start and end, u. */
const PECK = {
  near: 2,
  nearFrom: 4,
  far: 6,
  farFrom: 5,
  open: 0.6,
  nearBead: 1.4,
  farBead: 1.05,
} as const;

/** The seal: off the off-hand side, its gold, iron face and steel bow, u. */
const SEAL = {
  turn: -1.7,
  half: 0.22,
  gold: 2.1,
  face: 1.4,
  rim: 1.75,
  rimWidth: 0.7,
  bow: 0.95,
  bowSpan: 1,
  bowDrop: 0.55,
  bowWidth: 0.45,
  string: 0.25,
} as const;

/** The pot: clay, its half-width and its rim and foot from the hand, u. */
export const CLAY = 0xa0673a;
const POT = {
  half: 2.4,
  lip: 1.6,
  foot: 1.8,
  waist: 0.8,
  fill: 1.4,
  deep: 2.8,
  edge: 0.5,
  rim: 0.8,
  rimOut: 1.05,
} as const;
/** How long a cast's look lingers once its bar lets go, s. */
const LET_GO = 0.15;
/** What a token paints round its body: the salve on the brass, the set ring, the rim. */
const TOKEN_REACH = ENCHANT_RING_OFFSET + 2.5;

/** A Ranger wild stance's marks on the band, and whether a skill's message withers it. */
export interface Wild {
  readonly hedge?: "single" | "doubled";
  readonly runner?: true;
  readonly fork?: true;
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

/**
 * The fork: a storm-white zig `long` u from `tip` along `way`, edged
 * Energy blue. On the runner it points back along it, so it never reaches
 * past the tip.
 */
function forkOf(tip: Point, way: Point, long: number): Stroke {
  const side = turn(way, Math.PI / 2);
  return {
    points: [
      tip,
      step(step(tip, way, long * FORK.first), side, FORK.out),
      step(step(tip, way, long * FORK.second), side, -FORK.back),
      step(tip, way, long),
    ],
    colour: STEEL_EDGE,
    width: FORK.width,
    dark: ENERGY,
    darkWidth: FORK.edge,
  };
}

/** Every mark of `stance` round `frame`'s body: the cloud under the runner, the hedge, the serpent, the roots. */
export function markOf(stance: Wild, frame: OnBodyFrame): Mark {
  const { at, radius, facing } = frame;
  const marks: Mark[] = [];
  if (stance.cloud === true) {
    marks.push(cloudOf(at, radius, facing));
  }
  if (stance.runner === true) {
    const way = frame.moving ?? facing;
    const runner = runnerOf(at, radius, way, frame.moving !== undefined);
    marks.push(runner.mark);
    if (stance.fork === true) {
      marks.push({ strokes: [forkOf(runner.tip, way, FORK.long)], thorns: [], dots: [] });
    }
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

// --- Off the band: the catch, the salve, the beak, the peck and the seal (#5558) ---

/** A body's bar line for a strike at the caster's feet `at`: the house caster's height. */
function feedTop(at: Point): number {
  return at.y - CASTER_TALL - OVER_HEAD;
}

/** A feed's age 0..1, held midway under reduced motion; `undefined` once it is over. */
function feedK(frame: ImpactFrame): number | undefined {
  if (frame.reducedMotion) {
    return FEED_STILL;
  }
  return frame.age < FEED_SECONDS ? clamp01(frame.age / FEED_SECONDS) : undefined;
}

/** The catch round `at` of `radius` facing `facing`, `k` through: a fork striking the coiled tip from beside it, a star at the tip, an Energy bead rising into the band. */
function paintCatch(
  painter: SignaturePainter,
  at: Point,
  radius: number,
  facing: Point,
  k: number,
): void {
  const { tip } = runnerOf(at, radius, facing, false);
  const side = turn(facing, -Math.PI / 2);
  const top = feedTop(at);
  const from = step(tip, side, CATCH.beside);
  const bolt = forkOf(from, { x: -side.x, y: -side.y }, CATCH.long);
  paintMark(painter, { strokes: [bolt], thorns: [], dots: [] }, top, 1 - 0.6 * k);
  const starRadius = CATCH.star;
  star(painter, under(tip, top + starRadius), starRadius, STEEL_EDGE, 1 - 0.5 * k);
  const band = on(at, radius + OUT, angleOf(facing) + Math.PI);
  const bead = under(
    { x: tip.x + (band.x - tip.x) * k, y: tip.y + (band.y - tip.y) * k },
    top + CATCH.bead,
  );
  painter.fillStyle(ENERGY, 0.95);
  painter.fillCircle(bead.x, bead.y, CATCH.bead);
}

/** Where the beak sits round a body facing `facing`: front, a little to the shield side, off the rim's top. */
export function beakAngle(facing: Point): number {
  return offTop(angleOf(facing) + BEAK.turn, BEAK.half);
}

/** The beak's tip round `at` of `radius`, where the peck's beads are drawn in. */
function beakTip(at: Point, radius: number, facing: Point): Point {
  return on(at, radius - RIM_OUT + BEAK.tip, beakAngle(facing));
}

/** The beak round `at` of `radius`: a hooked bone beak inside the rim, gold-edged, parted by `open` u. */
function paintBeak(
  painter: SignaturePainter,
  at: Point,
  radius: number,
  facing: Point,
  top: number,
  alpha: number,
  open = 0,
): void {
  const angle = beakAngle(facing);
  const way = round(angle);
  const side = turn(way, Math.PI / 2);
  const base = on(at, radius - RIM_IN + BEAK.base, angle);
  const tip = on(at, radius - RIM_OUT + BEAK.tip, angle + BEAK.lean);
  const hook = step(tip, side, BEAK.hook);
  const keep = (p: Point): Point => under(p, top + BEAK.edge);
  const upper = [
    step(base, side, -(BEAK.jaw + open)),
    step(tip, side, -0.3),
    hook,
    step(base, side, BEAK.hinge),
  ].map(keep);
  const lower = [
    step(base, side, BEAK.hinge),
    step(step(tip, way, -BEAK.chin), side, BEAK.chinOut + open),
    step(base, side, BEAK.jaw + open),
  ].map(keep);
  painter.fillStyle(BONE_DARK, alpha);
  painter.fillPoints(lower, true);
  painter.fillStyle(BONE, alpha);
  painter.fillPoints(upper, true);
  painter.lineStyle(BEAK.edge, BONE_DARK, alpha);
  painter.strokePoints(upper, true);
  painter.lineStyle(BEAK.gold, ELITE_GOLD, alpha);
  painter.strokePoints(upper.slice(0, 3), false);
}

/** The peck round `at` of `radius`, `k` through: the beak opening, two Energy beads drawn into it from in front, the nearer the brighter. */
function paintPeck(
  painter: SignaturePainter,
  at: Point,
  radius: number,
  facing: Point,
  k: number,
): void {
  const top = feedTop(at);
  paintBeak(painter, at, radius, facing, top, 1, PECK.open * (1 - k));
  const tip = beakTip(at, radius, facing);
  const way = round(beakAngle(facing));
  const beads = [
    { along: PECK.near + PECK.nearFrom * (1 - k), radius: PECK.nearBead, alpha: 0.95 },
    { along: PECK.far + PECK.farFrom * (1 - k), radius: PECK.farBead, alpha: 0.55 },
  ];
  for (const bead of beads) {
    const p = under(step(tip, way, bead.along), top + bead.radius);
    painter.fillStyle(ENERGY, bead.alpha);
    painter.fillCircle(p.x, p.y, bead.radius);
  }
}

/** The seal's face at `p`: gold round an iron face, the steel bow on it once `bowed`. */
function paintSealAt(painter: SignaturePainter, p: Point, alpha: number, bowed: boolean): void {
  painter.fillStyle(ELITE_GOLD, alpha);
  painter.fillCircle(p.x, p.y, SEAL.gold);
  painter.fillStyle(IRON, alpha);
  painter.fillCircle(p.x, p.y, SEAL.face);
  if (!bowed) {
    return;
  }
  const bow = arcOf(p, SEAL.bow, -Math.PI / 2 - SEAL.bowSpan, -Math.PI / 2 + SEAL.bowSpan).map(
    (q) => ({ x: q.x, y: q.y + SEAL.bowDrop }),
  );
  painter.lineStyle(SEAL.bowWidth, STEEL, alpha);
  painter.strokePoints(bow, false);
  painter.lineStyle(SEAL.string, STEEL, alpha);
  painter.strokePoints([bow[0] ?? p, bow[bow.length - 1] ?? p], false);
}

/** Where the worn seal sits round `frame`'s body: inside the rim at the off-hand side, off its top. */
export function sealOf(frame: OnBodyFrame): Point {
  const angle = offTop(angleOf(frame.facing) + SEAL.turn, SEAL.half);
  return on(frame.at, frame.radius - (RIM_IN + RIM_OUT) / 2, angle);
}

/** The salve's three dabs round `frame`'s body, on the brass ring at the bow-hand side. */
export function salveOf(frame: OnBodyFrame): Dot[] {
  const angle = angleOf(frame.facing) + SALVE_TURN;
  return SALVE_DABS.flatMap((dab) => {
    const at = on(frame.at, frame.radius + ENCHANT_RING_OFFSET, angle + dab.off);
    return [
      { at, radius: dab.radius + SALVE_EDGE, colour: SALVE_DARK },
      { at, radius: dab.radius, colour: SALVE },
    ];
  });
}

/** A worn token that is not a band mark (#5558). */
type Token = "salve" | "beak" | "seal";

function paintToken(
  painter: SignaturePainter,
  token: Token,
  frame: OnBodyFrame,
  alpha: number,
): void {
  const top = topOf(frame.at, frame.tall);
  if (token === "salve") {
    paintMark(painter, { strokes: [], thorns: [], dots: salveOf(frame) }, top, alpha);
  } else if (token === "beak") {
    paintBeak(painter, frame.at, frame.radius, frame.facing, top, alpha);
  } else {
    paintSealAt(painter, under(sealOf(frame), top + SEAL.gold), alpha, true);
  }
}

/** What a token paints round a body: the salve on the brass, the set closing from outside the rim. */
function tokenBounds(x: number, y: number, _tall: number, radius: number): Box {
  const reach = radius + TOKEN_REACH;
  return { left: x - reach, top: y - reach, right: x + reach, bottom: y + reach };
}

/** A token's look: worn over the body, the beak taking on board C's set, and the plain fade. */
function tokenArt(token: Token): OnBodyArt {
  return {
    paintUnder() {
      // The salve rides the brass and the tokens the rim, all over the body.
    },
    paintOver(painter, frame) {
      paintToken(painter, token, frame, 1);
      if (token === "beak") {
        paintSet(painter, frame);
      }
    },
    bounds: tokenBounds,
    end: {
      seconds: FADE_SECONDS,
      paint(painter, frame, t) {
        if (!frame.reducedMotion) {
          paintToken(painter, token, frame, 1 - t);
        }
      },
    },
  };
}

/** A cast look's alpha: whole while casting, gone when stopped, fading over 0.15 s released. */
export function castAlpha(beat: CastBeat, reducedMotion: boolean): number {
  if (beat.phase === "casting") {
    return 1;
  }
  if (beat.phase === "stopped" || reducedMotion) {
    return 0;
  }
  return 1 - clamp01(beat.since / LET_GO);
}

/** How far a cast's look has filled: with the bar, whole once released or under reduced motion. */
export function castK(beat: CastBeat, reducedMotion: boolean): number {
  return beat.phase === "casting" && !reducedMotion ? clamp01(beat.progress) : 1;
}

/** Troll Unguent's cast: a squat clay pot in the hand, the salve rising to its lip as the bar fills. */
const POT_CAST: CastArt = {
  paintGround() {
    // Nothing at the feet: the pot is in the hand.
  },
  paintAir(painter, frame) {
    const { beat } = frame;
    const alpha = castAlpha(beat, frame.reducedMotion);
    if (alpha <= 0) {
      return;
    }
    const k = castK(beat, frame.reducedMotion);
    const top = frame.feet.y - CASTER_TALL - OVER_HEAD;
    const hand = under(frame.hand, top + POT.lip + POT.rim);
    const w = POT.half;
    const lip = hand.y - POT.lip;
    const body = [
      { x: hand.x - w, y: lip },
      { x: hand.x + w, y: lip },
      { x: hand.x + w * POT.waist, y: hand.y + POT.foot },
      { x: hand.x - w * POT.waist, y: hand.y + POT.foot },
    ];
    painter.fillStyle(CLAY, 0.95 * alpha);
    painter.fillPoints(body, true);
    painter.lineStyle(POT.edge, BARK_DARK, 0.95 * alpha);
    painter.strokePoints(body, true);
    const floor = hand.y + POT.fill;
    const level = floor - POT.deep * k;
    painter.fillStyle(SALVE, 0.95 * alpha);
    painter.fillPoints(
      [
        { x: hand.x - w * 0.82, y: level },
        { x: hand.x + w * 0.82, y: level },
        { x: hand.x + w * 0.78, y: floor },
        { x: hand.x - w * 0.78, y: floor },
      ],
      true,
    );
    painter.lineStyle(POT.rim, BARK_DARK, 0.95 * alpha);
    painter.strokePoints(
      [
        { x: hand.x - w * POT.rimOut, y: lip },
        { x: hand.x + w * POT.rimOut, y: lip },
      ],
      false,
    );
  },
};

/** Archer's Signet's cast: an iron face in the hand, its gold rim closing round as the bar fills, the bow on it at the end. */
const SEAL_CAST: CastArt = {
  paintGround() {
    // Nothing at the feet: the seal is in the hand.
  },
  paintAir(painter, frame) {
    const { beat } = frame;
    const alpha = castAlpha(beat, frame.reducedMotion);
    if (alpha <= 0) {
      return;
    }
    const top = frame.feet.y - CASTER_TALL - OVER_HEAD;
    const hand = under(frame.hand, top + SEAL.gold);
    if (beat.phase === "released") {
      paintSealAt(painter, hand, 0.95 * alpha, true);
      return;
    }
    const k = castK(beat, frame.reducedMotion);
    painter.fillStyle(IRON, 0.95);
    painter.fillCircle(hand.x, hand.y, SEAL.face);
    if (k > 0) {
      painter.lineStyle(SEAL.rimWidth, ELITE_GOLD, 0.95);
      painter.strokePoints(
        arcOf(hand, SEAL.rim, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * k),
        false,
      );
    }
  },
};

/** What a feed paints round the Ranger's feet at `x`, `y`: the runner's coil and the bolt beside it, or the beak and its far bead. */
function feedBounds(x: number, y: number, radius: number): Box {
  const reach = radius + OUT + COIL.radius * 2 + CATCH.beside + CATCH.long;
  return { left: x - reach, top: y - reach, right: x + reach, bottom: y + reach };
}

/** The same round the Ranger's hand: its feet below it, held as the fling's are. */
function feedCasterBounds(hand: Point): Box {
  const feetY = hand.y + FEED_HAND * CASTER_TALL;
  return feedBounds(hand.x, feetY, ACTOR_RADIUS);
}

/** Storm Chaser's or Scavenger's Focus's feed (#5558), from its own message: drawn only when it gave the Ranger Energy. */
function feed(paint: typeof paintCatch): ImpactArt {
  return {
    life: () => FEED_SECONDS,
    paintGround() {
      // The feed is all on the Ranger, in the air.
    },
    paintAir(painter, frame) {
      const from = frame.shoutedFrom;
      const k = feedK(frame);
      if (!frame.energy || from === undefined || k === undefined) {
        return;
      }
      paint(painter, frame.at, from.radius, from.facing, k);
    },
    bounds: feedBounds,
    casterBounds: feedCasterBounds,
    energyOnly: true,
  };
}

/** Storm Chaser: the runner tipped with the fork, and the catch. */
export const STORM_CHASER = capped({
  onBody: wild({ runner: true, fork: true }),
  impact: feed(paintCatch),
});
/** Troll Unguent: the pot in the hand, then the salve on the brass. */
export const TROLL_UNGUENT = capped({ cast: POT_CAST, onBody: tokenArt("salve") });
/** Scavenger's Focus: the set, the beak on the rim, and the peck. */
export const SCAVENGERS_FOCUS = capped({ onBody: tokenArt("beak"), impact: feed(paintPeck) });
/** Archer's Signet: the seal closing in the hand, then the seal on the rim. */
export const ARCHERS_SIGNET = capped({ cast: SEAL_CAST, onBody: tokenArt("seal") });

export const STEEL_WILD_SIGNATURES: SignatureTable = {
  // Wilderness Survival, the stances: the bark kit, the wither and the snap (#5557).
  "ranger.natural-stride": NATURAL_STRIDE,
  "ranger.dryders-defenses": DRYDERS_DEFENSES,
  "ranger.melandrus-resilience": MELANDRUS_RESILIENCE,
  "ranger.serpents-quickness": SERPENTS_QUICKNESS,
  "ranger.storms-embrace": STORMS_EMBRACE,
  // Wilderness Survival, the fork, the salve, the beak and the seal (#5558).
  "ranger.storm-chaser": STORM_CHASER,
  "ranger.troll-unguent": TROLL_UNGUENT,
  "ranger.scavengers-focus": SCAVENGERS_FOCUS,
  "ranger.archers-signet": ARCHERS_SIGNET,
};
