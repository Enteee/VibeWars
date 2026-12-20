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
 *
 * Every mark sits where `facing` puts it, up-screen too: Arcane's charms
 * hold there by contrast. Nothing reaches the bar line.
 * Taken, the Warrior's pale ring. Spent by an attack (`spentBy`,
 * `endedBySwing`), the shed: the mark slides off along `facing`, fading,
 * and two loose vanes tumble behind it. Run out, replaced or stripped, the
 * plain fade. No amount drives a look, and nothing loops.
 */

import { capped } from "./fire-signatures.js";
import type {
  OnBodyArt,
  OnBodyEnd,
  OnBodyFrame,
  Point,
  SignaturePainter,
  SkillSignature,
} from "./skill-signatures.js";
import { FLETCH, OVER_HEAD, under } from "./steel-arrows.js";
import { FLETCH_DARK } from "./steel-preparations.js";
import { FADE_SECONDS, OUT, paintTaken, SPEND_SECONDS, spentOf } from "./steel-stances.js";
import { ELITE_GOLD, IRON, STEEL, step, turn } from "./steel-vocab.js";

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
/** The farthest a worn mark reaches past the body's edge, u. */
const MARK_REACH = 10;

/** The wake's shape: the pair (Escape), the sidestep (Dodge), the run (Zojun's Haste). */
export type Wake = "pair" | "sidestep" | "run";

/** A Ranger stance's marks on the band, and whether it is elite (the gold quills). */
export interface Footwork {
  readonly fan?: "full" | "half";
  readonly wake?: Wake;
  readonly lashing?: true;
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

/** A mark: its vanes and the lashing's knot, round the feet with the mark's axis along +x, or placed. */
interface Mark {
  readonly vanes: readonly Vane[];
  readonly knot?: Point;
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
