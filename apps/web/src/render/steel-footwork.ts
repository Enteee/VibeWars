/**
 * The Steel footwork (#5532), after `docs/art/5273-steel-footwork-study.md`:
 * the Ranger's Expertise stances are light on their feet. A stance is a 0 s
 * self cast that puts one `stance` status on the Ranger, so its look is a
 * mark of fletch-green vanes on the renderer's stance band for the status's
 * life, never a new ring. The band, its speed streaks, the bow pose, the
 * guard beat and the floats stay the renderer's.
 *
 * - **The vane**: a 5 u feather standing off the band's outer edge, edged
 *   fletch-dark so it holds on grass, a steel quill to 0.8 of its length,
 *   gold on an elite.
 * - **The fan** is the block: five vanes over 2.4 rad toward `facing`, the
 *   outer ones shorter. **The half fan**, three over 1.1 rad, the
 *   projectile block.
 * - **The wake** is the speed: two or three thin vanes streaming off the
 *   band's back along `moving`, off the centre line; standing, one short
 *   vane behind `facing`. **The sidestep** turns the two aside, **the run**
 *   streams three straight.
 * - **The lashing**: two vanes crossed under an iron knot, flat at the back.
 * - **The whirl** (#5533): eight canted vanes all round, keyed on nothing.
 *   **The bundle**: three spare vanes under a gold tie at the bow-hand
 *   flank. **The nock**: two tight gold-quilled vanes either side of
 *   `facing`, a steel point between them.
 *
 * Every mark sits where `facing` puts it, up-screen too: Arcane's charms
 * hold there by contrast. Nothing reaches the bar line.
 * Taken, the Warrior's pale ring. Spent by an attack (`spentBy`,
 * `endedBySwing`), the shed: the mark slides off along `facing`, fading,
 * and two loose vanes tumble behind it. Run out, replaced or stripped, the
 * plain fade. No amount drives a look, and nothing loops.
 *
 * Two looks are not on the band, each from a message of its own (#5533):
 * Whirling Defense's splash, the whirl flung off the Ranger and a cut at
 * every foe it hit, and Throw Dirt's grit in the hand and its puff at the
 * face of every foe it blinded.
 */

import { ACTOR_RADIUS } from "./arena-snapshot.js";
import type { Box } from "./graphics-cull.js";
import { capped, CASTER_HAND, clamp01 } from "./signature-kit.js";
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
import {
  ahead,
  BARB_DUST,
  CHEST_AT,
  FLETCH,
  landing,
  OVER_HEAD,
  PLAIN,
  strikeBounds,
  under,
} from "./steel-arrows.js";
import { FLETCH_DARK } from "./steel-preparations.js";
import { FADE_SECONDS, OUT, paintTaken, SPEND_SECONDS, spentOf } from "./steel-stances.js";
import {
  CASTER_TALL,
  ELITE_GOLD,
  IRON,
  IRON_DARK,
  star,
  STEEL,
  STEEL_EDGE,
  step,
  turn,
} from "./steel-vocab.js";

/** A vane: its length and its width across the belly, u; the belly's place along it; the quill's reach. */
const VANE_LONG = 5;
const VANE_WIDE = 1.8;
const BELLY = 0.45;
const QUILL = 0.8;
const EDGE_WIDTH = 0.45;
const QUILL_WIDTH = 0.55;
/** The fan's spread, rad, and how much shorter its outermost vanes stand, u: all-block, and the half fan. */
const FAN = { count: 5, spread: 2.4 } as const;
const HALF_FAN = { count: 3, spread: 1.1 } as const;
const FAN_SHORTEN = 1.2;
/** The wake's vanes off the centre line, u: the pair, and the run. Their width; the pair's length, u. */
const PAIR_OFF = [-2.6, 2.6] as const;
const RUN_OFF = [-3.6, 0, 3.6] as const;
const WAKE_WIDE = 1.5;
const PAIR_LONG = 6;
/** The run's middle vane, u, and how much shorter each u off the line stands. */
const RUN_LONG = 6.5;
const RUN_SHORTEN = 0.3;
/** The sidestep's turn aside, rad. */
const SIDESTEP = 0.55;
/** The folded vane standing: its length and width, u. */
const FOLDED = { long: 3, wide: 1.4 } as const;
/** The lashing: its knot past the band, u; the vanes' cross off the back, rad; their length, width and reach back past the knot, u. */
const KNOT_OUT = OUT + 1.2;
const LASH_TURN = 1.05;
const LASH = { long: 5.2, wide: 1.4, back: 2.6 } as const;
const KNOT_RADIUS = 1.3;
const PIN_RADIUS = 0.55;
/** The shed: from and how far the mark slides along `facing`, u; the loose vanes; the held still's place under reduced motion. */
const SHED_FROM = 2;
const SHED_FAR = 7;
const LOOSE = { long: 3.2, wide: 1.2 } as const;
const SHED_STILL = 1 / 3;
/** The whirl: its vanes' length and width, u, and their cant off the radial, rad. */
const WHIRL = { count: 8, long: 4.6, wide: 1.6, cant: 0.7 } as const;
/** The bundle: its turn off `facing` to the bow-hand flank and its vanes' splay, rad; their lengths and width; the tie's place past the band and half-span, u. */
const BUNDLE_TURN = 1.05;
const BUNDLE_SPLAY = 0.16;
const BUNDLE = { long: 5.2, short: 4.4, wide: 1.5 } as const;
const TIE = { out: 1.3, half: 1.9, width: 0.9 } as const;
/** The nock: its vanes off `facing`, rad, their length and width, u; the point's base and tip past the band, and its half-width, u. */
const NOCK_TURN = 0.3;
const NOCK = { long: 4, wide: 1.6 } as const;
const POINT = { base: 2.2, tip: 5.2, half: 1.2 } as const;
/** The farthest a worn mark reaches past the body's edge, u. */
const MARK_REACH = 10;

/** The wake's shape: the pair (Escape), the sidestep (Dodge), the run (Zojun's Haste). */
export type Wake = "pair" | "sidestep" | "run";

/** A Ranger stance's marks on the band, and whether it is elite (the gold quills). */
export interface Footwork {
  readonly fan?: "full" | "half";
  readonly wake?: Wake;
  readonly lashing?: true;
  readonly whirl?: true;
  readonly bundle?: true;
  readonly nock?: true;
  readonly elite: boolean;
}

/** One vane: `base` to its tip along `way`, `long` u and `wide` across. */
interface Vane {
  readonly base: Point;
  readonly way: Point;
  readonly long: number;
  readonly wide: number;
  readonly gold: boolean;
}

/** A mark: its vanes, the lashing's knot, the bundle's tie and the nock's point, round the feet with the mark's axis along +x, or placed. */
interface Mark {
  readonly vanes: readonly Vane[];
  readonly knot?: Point;
  readonly tie?: { readonly ends: readonly [Point, Point]; readonly gold: boolean };
  readonly point?: readonly [Point, Point, Point];
}

function round(angle: number): Point {
  return { x: Math.cos(angle), y: Math.sin(angle) };
}

function angleOf(v: Point): number {
  return Math.atan2(v.y, v.x);
}

/** The fan: `count` vanes standing off the band over `spread` rad round the axis, the outer ones shorter. */
function fanOf(radius: number, shape: typeof FAN | typeof HALF_FAN, elite: boolean): Mark {
  const vanes: Vane[] = [];
  for (let index = 0; index < shape.count; index += 1) {
    const t = index / (shape.count - 1) - 0.5;
    const way = round(t * shape.spread);
    vanes.push({
      base: step({ x: 0, y: 0 }, way, radius + OUT),
      way,
      long: VANE_LONG - Math.abs(t) * FAN_SHORTEN,
      wide: VANE_WIDE,
      gold: elite,
    });
  }
  return { vanes };
}

/** The wake along the axis: streaming off the band while moving, one folded vane standing; the lead vane gold on an elite. */
function wakeOf(radius: number, wake: Wake, moving: boolean, elite: boolean): Mark {
  if (!moving) {
    const way = { x: 1, y: 0 };
    const base = { x: radius + OUT, y: 0 };
    return { vanes: [{ base, way, long: FOLDED.long, wide: FOLDED.wide, gold: elite }] };
  }
  const offs = wake === "run" ? RUN_OFF : PAIR_OFF;
  const splay = wake === "sidestep" ? SIDESTEP : 0;
  const vanes = offs.map((off, index) => ({
    base: { x: radius + OUT - 0.5 + Math.abs(off) * 0.25, y: off },
    way: round(splay * Math.sign(off)),
    long: wake === "run" ? RUN_LONG - Math.abs(off) * RUN_SHORTEN : PAIR_LONG,
    wide: WAKE_WIDE,
    gold: elite && index === 0,
  }));
  return { vanes };
}

/** The lashing at the axis: two vanes crossed under the knot, lying along the band. */
function lashingOf(radius: number): Mark {
  const knot = { x: radius + KNOT_OUT, y: 0 };
  const vanes = [-1, 1].map((side) => {
    const way = round(side * LASH_TURN);
    return {
      base: step(knot, way, -LASH.back),
      way,
      long: LASH.long,
      wide: LASH.wide,
      gold: false,
    };
  });
  return { vanes, knot };
}

/** The whirl round the feet: eight vanes at every 45°, each canted off the radial. */
function whirlOf(radius: number, out: number): Mark {
  const vanes: Vane[] = [];
  for (let index = 0; index < WHIRL.count; index += 1) {
    const angle = (index / WHIRL.count) * Math.PI * 2;
    vanes.push({
      base: step({ x: 0, y: 0 }, round(angle), radius + out),
      way: round(angle + WHIRL.cant),
      long: WHIRL.long,
      wide: WHIRL.wide,
      gold: false,
    });
  }
  return { vanes };
}

/** The bundle at the axis: three spare vanes standing off the band, bound by the tie. */
function bundleOf(radius: number, elite: boolean): Mark {
  const vanes = [-BUNDLE_SPLAY, BUNDLE_SPLAY, 0].map((splay) => {
    const way = round(splay);
    return {
      base: step({ x: 0, y: 0 }, way, radius + OUT),
      way,
      long: splay === 0 ? BUNDLE.long : BUNDLE.short,
      wide: BUNDLE.wide,
      gold: false,
    };
  });
  const tie = { x: radius + OUT + TIE.out, y: 0 };
  return {
    vanes,
    tie: {
      ends: [
        { x: tie.x, y: -TIE.half },
        { x: tie.x, y: TIE.half },
      ],
      gold: elite,
    },
  };
}

/** The nock at the axis: two short vanes either side, the steel point out between them. */
function nockOf(radius: number, elite: boolean): Mark {
  const vanes = [-NOCK_TURN, NOCK_TURN].map((angle) => {
    const way = round(angle);
    return {
      base: step({ x: 0, y: 0 }, way, radius + OUT),
      way,
      long: NOCK.long,
      wide: NOCK.wide,
      gold: elite,
    };
  });
  const base = radius + OUT + POINT.base;
  return {
    vanes,
    point: [
      { x: radius + OUT + POINT.tip, y: 0 },
      { x: base, y: POINT.half },
      { x: base, y: -POINT.half },
    ],
  };
}

/** `mark` placed round `at` with its axis turned to `angle`. */
function placed(mark: Mark, at: Point, angle: number): Mark {
  const move = (p: Point): Point => {
    const v = turn(p, angle);
    return { x: at.x + v.x, y: at.y + v.y };
  };
  return {
    vanes: mark.vanes.map((vane) => ({
      ...vane,
      base: move(vane.base),
      way: turn(vane.way, angle),
    })),
    ...(mark.knot === undefined ? {} : { knot: move(mark.knot) }),
    ...(mark.tie === undefined
      ? {}
      : {
          tie: {
            ends: [move(mark.tie.ends[0]), move(mark.tie.ends[1])] as const,
            gold: mark.tie.gold,
          },
        }),
    ...(mark.point === undefined
      ? {}
      : { point: [move(mark.point[0]), move(mark.point[1]), move(mark.point[2])] as const }),
  };
}

/** Every mark of `stance` on `frame`'s band round `at`: the fan at the front, the wake and the lashing at the back. */
function marksOf(stance: Footwork, frame: OnBodyFrame, at: Point): Mark[] {
  const r = frame.radius;
  const front = angleOf(frame.facing);
  const out: Mark[] = [];
  if (stance.fan !== undefined) {
    const shape = stance.fan === "full" ? FAN : HALF_FAN;
    out.push(placed(fanOf(r, shape, stance.elite), at, front));
  }
  if (stance.wake !== undefined) {
    const back = angleOf(frame.moving ?? frame.facing) + Math.PI;
    out.push(placed(wakeOf(r, stance.wake, frame.moving !== undefined, stance.elite), at, back));
  }
  if (stance.lashing === true) {
    out.push(placed(lashingOf(r), at, front + Math.PI));
  }
  if (stance.whirl === true) {
    out.push(placed(whirlOf(r, OUT), at, 0));
  }
  if (stance.bundle === true) {
    out.push(placed(bundleOf(r, stance.elite), at, front + BUNDLE_TURN));
  }
  if (stance.nock === true) {
    out.push(placed(nockOf(r, stance.elite), at, front));
  }
  return out;
}

/** The bar line: nothing of ours goes above it. */
function topOf(frame: OnBodyFrame): number {
  return frame.at.y - frame.tall - OVER_HEAD;
}

/** One vane: the green feather, its dark edge and its quill, held under `top`. */
function paintVane(painter: SignaturePainter, vane: Vane, top: number, alpha: number): void {
  const side = turn(vane.way, Math.PI / 2);
  const belly = step(vane.base, vane.way, vane.long * BELLY);
  const feather = [
    vane.base,
    step(belly, side, vane.wide / 2),
    step(vane.base, vane.way, vane.long),
    step(belly, side, -vane.wide / 2),
  ].map((p) => under(p, top));
  painter.fillStyle(FLETCH, alpha);
  painter.fillPoints(feather, true);
  painter.lineStyle(EDGE_WIDTH, FLETCH_DARK, alpha);
  painter.strokePoints(feather, true);
  painter.lineStyle(QUILL_WIDTH, vane.gold ? ELITE_GOLD : STEEL, alpha);
  painter.strokePoints(
    [vane.base, step(vane.base, vane.way, vane.long * QUILL)].map((p) => under(p, top)),
    false,
  );
}

function paintMark(painter: SignaturePainter, mark: Mark, top: number, alpha: number): void {
  for (const vane of mark.vanes) {
    paintVane(painter, vane, top, alpha);
  }
  if (mark.tie !== undefined) {
    painter.lineStyle(TIE.width, mark.tie.gold ? ELITE_GOLD : IRON, alpha);
    painter.strokePoints(
      mark.tie.ends.map((p) => under(p, top + TIE.width)),
      false,
    );
  }
  if (mark.point !== undefined) {
    const point = mark.point.map((p) => under(p, top));
    painter.fillStyle(IRON, alpha);
    painter.fillPoints(point, true);
    const [tip, left, right] = point;
    if (tip !== undefined && left !== undefined && right !== undefined) {
      const middle = { x: (left.x + right.x) / 2, y: (left.y + right.y) / 2 };
      const shrink = (p: Point): Point => ({
        x: middle.x + (p.x - middle.x) * 0.55 + (tip.x - middle.x) * 0.15,
        y: middle.y + (p.y - middle.y) * 0.55 + (tip.y - middle.y) * 0.15,
      });
      painter.fillStyle(STEEL, alpha);
      painter.fillPoints([shrink(tip), shrink(left), shrink(right)], true);
    }
  }
  if (mark.knot !== undefined) {
    const knot = under(mark.knot, top + KNOT_RADIUS);
    painter.fillStyle(IRON, alpha);
    painter.fillCircle(knot.x, knot.y, KNOT_RADIUS);
    painter.fillStyle(STEEL, alpha);
    painter.fillCircle(knot.x, knot.y, PIN_RADIUS);
  }
}

function paintMarks(
  painter: SignaturePainter,
  frame: OnBodyFrame,
  stance: Footwork,
  at: Point,
  alpha: number,
): void {
  const top = topOf(frame);
  for (const mark of marksOf(stance, frame, at)) {
    paintMark(painter, mark, top, alpha);
  }
}

/** The shed `k` of the way through: the mark slid off along `facing`, fading, and two loose vanes tumbling behind it. */
function paintShed(
  painter: SignaturePainter,
  frame: OnBodyFrame,
  stance: Footwork,
  k: number,
): void {
  const way = frame.facing;
  paintMarks(painter, frame, stance, step(frame.at, way, SHED_FROM + SHED_FAR * k), 1 - 0.8 * k);
  const side = turn(way, Math.PI / 2);
  const top = topOf(frame);
  for (const sign of [-1, 1]) {
    const loose = {
      base: step(step(frame.at, way, frame.radius + OUT + 1 + 4 * k), side, sign * (4 + 3 * k)),
      way: turn(way, sign * (0.9 + 1.4 * k)),
      long: LOOSE.long,
      wide: LOOSE.wide,
      gold: false,
    };
    paintVane(painter, loose, top, 0.8 * (1 - 0.6 * k));
  }
}

/** The end beat: the shed when an attack ended it, the plain fade otherwise. */
function footworkEnd(stance: Footwork): OnBodyEnd {
  return {
    seconds: FADE_SECONDS,
    paint(painter, frame, t) {
      if (!spentOf(frame)) {
        if (!frame.reducedMotion) {
          paintMarks(painter, frame, stance, frame.at, 1 - t);
        }
        return;
      }
      if (frame.reducedMotion) {
        // One frame, held: a third of the way off, the loose vanes apart.
        paintShed(painter, frame, stance, SHED_STILL);
        return;
      }
      const k = (t * FADE_SECONDS) / SPEND_SECONDS;
      if (k < 1) {
        paintShed(painter, frame, stance, k);
      }
    },
  };
}

/** Everything a stance paints round a body at `x`, `y` of `radius`: the marks, and the shed's slide and loose vanes past them. */
function footworkBounds(x: number, y: number, _tall: number, radius: number) {
  const reach = radius + MARK_REACH + SHED_FROM + SHED_FAR + LOOSE.long;
  return { left: x - reach, top: y - reach, right: x + reach, bottom: y + reach };
}

/** A Ranger stance's look (#5532): its vanes on the band, the taking ring, and its end beat. */
export function footwork(stance: Footwork): OnBodyArt {
  return {
    paintUnder() {
      // Every vane stands on the band, over the body.
    },
    paintOver(painter, frame) {
      paintMarks(painter, frame, stance, frame.at, 1);
      paintTaken(painter, frame);
    },
    bounds: footworkBounds,
    end: footworkEnd(stance),
  };
}

function stanceSignature(stance: Footwork): SkillSignature {
  return capped({ onBody: footwork(stance) });
}

/** Lightning Reflexes: the fan, no wake. */
export const LIGHTNING_REFLEXES = stanceSignature({ fan: "full", elite: false });
/** Escape: the gold fan and the wake. */
export const ESCAPE = stanceSignature({ fan: "full", wake: "pair", elite: true });
/** Dodge: the half fan and the sidestep. */
export const DODGE = stanceSignature({ fan: "half", wake: "sidestep", elite: false });
/** Zojun's Haste: the half fan and the run. */
export const ZOJUNS_HASTE = stanceSignature({ fan: "half", wake: "run", elite: false });
/** Trapper's Speed: the lashing, no wake. */
export const TRAPPERS_SPEED = stanceSignature({ lashing: true, elite: false });

// --- Off the band (#5533) -------------------------------------------------------------

/** The splash's flung whirl: how far past the band it starts and travels, u; how far it turns, rad; its life, s. */
const FLING_FROM = 2;
const FLING_FAR = 7;
const FLING_TURN = 0.8;
const SPLASH_SECONDS = 0.3;
/** The cut: how far in from the body's edge it crosses, u; its strokes' cross off the line, half-length and width; the star under it, u. */
const CUT_IN = 1.5;
const CUT_CROSS = 0.6;
const CUT_HALF = 2.6;
const CUT_WIDTH = 0.9;
const CUT_STAR = 2.4;
/** The cut lands as an arrow would: along the line from the Ranger, or against the hit's facing once it has gone. */
const CUT_ARROW = { ...PLAIN, id: "ranger.whirling-defense" };
/** Throw Dirt's grit: the fist and its lit grain, u; the motes' first angle, step, rise and size; the fade as the cast lets go, s. */
const FIST = 2.2;
const FIST_LIT = { x: -0.6, y: -0.5, radius: 0.8 } as const;
const MOTE = { from: -1.9, step: 0.6, rise: 3, lift: 4, radius: 0.6 } as const;
const GRIT_GONE = 0.15;
/** The puff: its height on the body, of its height; its width from and growth, u; its fall, u; its grains' size, u; its life, s. */
const FACE_AT = 0.85;
const PUFF = { from: 2.5, grow: 1.5, fall: 3, grain: 0.75 } as const;
const PUFF_SECONDS = 0.3;
/** The held still under reduced motion: the fling at half reach, the puff mid-fall. */
const STILL_K = 0.5;

/** How far through `seconds` the strike is: held at `STILL_K` under reduced motion. */
function strikeK(frame: ImpactFrame, seconds: number): number {
  return frame.reducedMotion ? STILL_K : clamp01(frame.age / seconds);
}

/** The flung whirl round the Ranger's feet, `k` of the way out. */
function paintFling(painter: SignaturePainter, feet: Point, k: number): void {
  const top = feet.y - CASTER_TALL - OVER_HEAD;
  const mark = placed(
    whirlOf(ACTOR_RADIUS, OUT + FLING_FROM + FLING_FAR * k),
    feet,
    FLING_TURN * k,
  );
  for (const vane of mark.vanes) {
    paintVane(painter, vane, top, 1 - 0.7 * k);
  }
}

/** The cut at `hit`'s edge toward the Ranger: two edge-white strokes crossing over a small green star. */
function paintCut(painter: SignaturePainter, frame: ImpactFrame, hit: ImpactHit, k: number): void {
  const land = landing(frame, hit, CUT_ARROW, CHEST_AT);
  const at = under(ahead(land.middle, land.way, -(frame.radius - CUT_IN)), land.top + CUT_STAR);
  const alpha = 1 - 0.5 * k;
  star(painter, at, CUT_STAR * (1 - 0.4 * k), FLETCH, alpha);
  painter.lineStyle(CUT_WIDTH, STEEL_EDGE, alpha);
  for (const sign of [-1, 1]) {
    const way = turn(land.way, sign * CUT_CROSS);
    painter.strokePoints(
      [step(at, way, -CUT_HALF), step(at, way, CUT_HALF)].map((p) => under(p, land.top)),
      false,
    );
  }
}

/** What the fling paints round the Ranger's hand: its feet below, the band and the whirl at full reach. */
function flingBounds(hand: Point): Box {
  const feetY = hand.y + CASTER_HAND * CASTER_TALL;
  const reach = ACTOR_RADIUS + OUT + FLING_FROM + FLING_FAR + WHIRL.long + 1;
  return {
    left: hand.x - reach,
    top: Math.min(hand.y, feetY - reach),
    right: hand.x + reach,
    bottom: feetY + reach,
  };
}

/** What a land paints round any one foe's feet: a foe the splash or the dirt reached may stand apart from the first. */
function footBounds(at: Point): Box {
  return strikeBounds(at.x, at.y, ACTOR_RADIUS);
}

/** Whirling Defense's splash (#5533), from its trigger's own message: the fling at the Ranger and a cut at every foe it hit. */
const SPLASH: ImpactArt = {
  life: () => SPLASH_SECONDS,
  paintGround() {
    // The fling and the cuts are all in the air.
  },
  paintAir(painter, frame) {
    const hits = frame.hits.filter((hit) => hit.damage >= 1);
    if (hits.length === 0 || (!frame.reducedMotion && frame.age >= SPLASH_SECONDS)) {
      return;
    }
    const k = strikeK(frame, SPLASH_SECONDS);
    if (frame.casterFeet !== undefined) {
      paintFling(painter, frame.casterFeet, k);
    }
    const cutK = frame.reducedMotion ? 0 : k;
    for (const hit of hits) {
      paintCut(painter, frame, hit, cutK);
    }
  },
  bounds: strikeBounds,
  hitBounds: footBounds,
  casterBounds: flingBounds,
};

/** Throw Dirt's cast: a fist of grit in the hand, three lit motes lifting as the bar fills; gone at once when stopped. */
const THROW: CastArt = {
  paintGround() {
    // Nothing at the feet: the grit is all in the hand.
  },
  paintAir(painter, frame) {
    const { beat } = frame;
    if (beat.phase === "stopped") {
      return;
    }
    const alpha =
      beat.phase === "casting" ? 1 : frame.reducedMotion ? 0 : 1 - clamp01(beat.since / GRIT_GONE);
    if (alpha <= 0) {
      return;
    }
    const k = frame.reducedMotion || beat.phase === "released" ? 1 : clamp01(beat.progress);
    const top = frame.feet.y - CASTER_TALL - OVER_HEAD;
    const hand = under(frame.hand, top + FIST);
    painter.fillStyle(IRON_DARK, 0.95 * alpha);
    painter.fillCircle(hand.x, hand.y, FIST);
    painter.fillStyle(BARB_DUST, 0.9 * alpha);
    painter.fillCircle(hand.x + FIST_LIT.x, hand.y + FIST_LIT.y, FIST_LIT.radius);
    for (let index = 0; index < 3; index += 1) {
      const mote = under(
        step(hand, round(MOTE.from + index * MOTE.step), MOTE.rise + MOTE.lift * k),
        top + MOTE.radius,
      );
      painter.fillStyle(BARB_DUST, 0.9 * (1 - 0.3 * k) * alpha);
      painter.fillCircle(mote.x, mote.y, MOTE.radius);
    }
  },
};

/** The puff at `hit`'s face, `k` of the way through: iron grit and lit dust bursting and falling. */
function paintPuff(painter: SignaturePainter, hit: ImpactHit, k: number): void {
  const top = hit.at.y - hit.tall - OVER_HEAD;
  const reach = PUFF.from + PUFF.grow * k;
  const face = {
    x: hit.at.x,
    y: Math.max(hit.at.y - hit.tall * FACE_AT, top + reach + PUFF.grain),
  };
  const cloud = { x: face.x, y: face.y + PUFF.fall * 0.6 * k };
  painter.fillStyle(IRON_DARK, 0.7 * (1 - 0.5 * k));
  painter.fillCircle(cloud.x, cloud.y, reach);
  for (let index = 0; index < 7; index += 1) {
    const angle = (index / 7) * Math.PI * 2 + 0.3;
    const grain = step(face, round(angle), reach * (0.7 + (index % 2) * 0.35));
    const at = under({ x: grain.x, y: grain.y + PUFF.fall * k }, top + PUFF.grain);
    painter.fillStyle(index % 2 === 1 ? BARB_DUST : IRON_DARK, 0.95 * (1 - 0.4 * k));
    painter.fillCircle(at.x, at.y, PUFF.grain);
  }
}

/** Throw Dirt's land (#5533): a puff at the face of every body its message blinded; it never counts bodies itself. */
const PUFFS: ImpactArt = {
  life: () => PUFF_SECONDS,
  paintGround() {
    // The puff is all at the face.
  },
  paintAir(painter, frame) {
    if (!frame.reducedMotion && frame.age >= PUFF_SECONDS) {
      return;
    }
    const k = strikeK(frame, PUFF_SECONDS);
    for (const hit of frame.hits) {
      if (hit.applied.includes("blind")) {
        paintPuff(painter, hit, k);
      }
    }
  },
  bounds: strikeBounds,
  hitBounds: footBounds,
};

/** Whirling Defense: the whirl, and its splash. */
export const WHIRLING_DEFENSE = capped({
  onBody: footwork({ whirl: true, elite: false }),
  impact: SPLASH,
});
/** Practiced Stance: the bundle under its gold tie. */
export const PRACTICED_STANCE = stanceSignature({ bundle: true, elite: true });
/** Expert's Dexterity: the gold-quilled nock. */
export const EXPERTS_DEXTERITY = stanceSignature({ nock: true, elite: true });
/** Throw Dirt: the grit in the hand, and a puff per foe blinded. */
export const THROW_DIRT = capped({ cast: THROW, impact: PUFFS });

export const STEEL_FOOTWORK_SIGNATURES: SignatureTable = {
  // Expertise, the stances: the vane kit and the shed (#5532).
  "ranger.lightning-reflexes": LIGHTNING_REFLEXES,
  "ranger.escape": ESCAPE,
  "ranger.dodge": DODGE,
  "ranger.zojuns-haste": ZOJUNS_HASTE,
  "ranger.trappers-speed": TRAPPERS_SPEED,
  // Expertise, the whirl, the worn and the dirt (#5533).
  "ranger.whirling-defense": WHIRLING_DEFENSE,
  "ranger.practiced-stance": PRACTICED_STANCE,
  "ranger.experts-dexterity": EXPERTS_DEXTERITY,
  "ranger.throw-dirt": THROW_DIRT,
};
