/**
 * Strength, the worn steel and the charges (#5502), after
 * `docs/art/5273-steel-signets-study.md`: board C's first slice. None of
 * these statuses is a stance or an enchantment, so the renderer draws no
 * band or brass for them; every worn mark sits on the body's own rim,
 * inside its edge (r-4.5..r-0.5), under a stance's band and the brass.
 *
 * - **The yoke** is the guard, on the rim's back, opposite `facing`.
 *   Dolyak Signet's is the heavy yoke, iron with a steel rim and two steel
 *   pegs down to the floor behind the body, trailing against `moving`.
 *   Endure Pain's is wide steel, lit along its outer edge.
 * - **The sliver** is the swing, on the rim's front, 0.2 rad off `facing`
 *   to the shield side. Warrior's Cunning wears it plain; Rage of the
 *   Ntouka's has the elite's gold hairline and three iron ticks trailing it.
 * - **The rim's top is Arcane's**: every rim mark slides round the nearer
 *   way until its whole width clears 0.5 rad each side of screen-up.
 * - **The charge** is a signet held in the weapon: a spark-white bead in an
 *   iron collar at the tip (Signet of Strength) or the hilt (Signet of
 *   Stamina), gathered over its cast and broken off the blade along
 *   `facing` by the hit that spends it (`spentOf`).
 * - **The flick**: a grey pane the lock layer's size flicked open and shut
 *   over the Warrior's hand, Rage of the Ntouka's trigger on an adrenal use.
 *
 * The timed buffs set with an iron ring closing onto the rim and fade as
 * they run out. The heavier mark keeps the place it shares: Endure Pain
 * paints only its yoke's ends past Dolyak's, and Warrior's Cunning no
 * sliver under Rage's. No amount drives a look, and no adrenaline is drawn.
 */

import { clamp01 } from "./fire-signatures.js";
import type { Box } from "./graphics-cull.js";
import type {
  CastArt,
  ImpactArt,
  OnBodyArt,
  OnBodyEnd,
  OnBodyFrame,
  Point,
  SignaturePainter,
} from "./skill-signatures.js";
import { FADE_SECONDS, SPEND_SECONDS, spentOf, TAKEN_SECONDS } from "./steel-stances.js";
import {
  along,
  CASTER_TALL,
  chestAt,
  ELITE_GOLD,
  IRON,
  IRON_DARK,
  paintSpark,
  SPARK,
  star,
  step,
  STEEL,
  STEEL_EDGE,
  stroke,
} from "./steel-vocab.js";

/** The rim the worn steel rides, inside the body's edge, u. */
const RIM_IN = 4.5;
const RIM_OUT = 0.5;
/** Screen-up in a y-down world, and the rad each side of it the rim's top keeps free. */
const UP = -Math.PI / 2;
const TOP_FREE = 0.5;
/** The marks' half-spans, rad. */
const HEAVY_SPAN = 0.75;
const WIDE_SPAN = 1.05;
const SLIVER_SPAN = 0.5;
/** The sliver's place off `facing`, toward the shield side, rad. */
const SHIELD_SIDE = 0.2;
/** Dolyak's pegs: their place each side of the yoke's middle, rad; their feet past the edge, u. */
const PEG_AT = 0.45;
const PEG_FOOT = 4.2;
const PEG_FOOT_RADIUS = 1.5;
/** How far the pegs' feet trail behind a moving body, u. */
const PEG_TRAIL = 3;
/** Rage's ticks: how many, and their step round the rim past the sliver, rad. */
const TICKS = 3;
const TICK_STEP = 0.28;
const ELITE_WIDTH = 0.5;
/** The setting ring's start past the edge, u. */
const SET_OUT = 2.5;
/** The charge's bead radius, its collar's share, and the hilt back from the tip, u. */
const BEAD = 2.6;
const COLLAR = 1.25;
export const HILT_BACK = 10.5;
/** The gather's ring, from and to, u; how long it lingers once the cast ends, s. */
const GATHER_FROM = 9;
const GATHER_TO = 3;
const GATHER_GONE = 0.15;
/** The break's throw along `facing`, from and over its life, u; its spark's radius. */
const THROW_FROM = 3;
const THROW = 8;
const BREAK_SPARK = 4.2;
/** The flick: its life, s; its pane's half-width and half-height, and its lift over the hand, u. */
export const FLICK_SECONDS = 0.2;
const PANE_WIDE = 3.2;
const PANE_TALL = 4.2;
const PANE_LIFT = 5;
const PANE = 0x8d939b;
/** The farthest a rim mark reaches past the body's edge, u: the pegs, or the setting ring. */
const RIM_REACH = PEG_FOOT + PEG_TRAIL + PEG_FOOT_RADIUS + 1;

/** A signed angle wrapped to (-π, π]. */
function wrap(a: number): number {
  return Math.atan2(Math.sin(a), Math.cos(a));
}

function angleOf(v: Point): number {
  return Math.atan2(v.y, v.x);
}

function on(c: Point, r: number, a: number): Point {
  return { x: c.x + Math.cos(a) * r, y: c.y + Math.sin(a) * r };
}

/**
 * Where a rim mark of half-width `half` centred on `a` sits: slid round
 * the rim the nearer way until its whole width clears the top; a dead tie
 * goes screen-right.
 */
export function offTop(a: number, half: number): number {
  const d = wrap(a - UP);
  const keep = TOP_FREE + half;
  if (Math.abs(d) >= keep) {
    return a;
  }
  return UP + (d > -1e-9 ? keep : -keep);
}

/** Where a back mark sits: opposite `facing`, off the top. */
export function backOf(facing: Point, half: number): number {
  return offTop(angleOf(facing) + Math.PI, half);
}

/** Where a front mark sits: off `facing` to the shield side, off the top. */
export function frontOf(facing: Point, half: number): number {
  return offTop(angleOf(facing) - SHIELD_SIDE, half);
}

function arc(c: Point, r: number, a0: number, a1: number, n = 8): Point[] {
  const points: Point[] = [];
  for (let index = 0; index <= n; index += 1) {
    points.push(on(c, r, a0 + ((a1 - a0) * index) / n));
  }
  return points;
}

/** A filled rim segment between `a0` and `a1`, outlined. */
function segment(
  painter: SignaturePainter,
  frame: OnBodyFrame,
  inset: number,
  a0: number,
  a1: number,
  fill: number,
  outline: number,
  alpha: number,
): void {
  const c = frame.at;
  const r = frame.radius;
  const points = [...arc(c, r - inset, a0, a1), ...arc(c, r - RIM_OUT, a1, a0)];
  painter.fillStyle(fill, alpha);
  painter.fillPoints(points, true);
  painter.lineStyle(outline === IRON ? 0.8 : 1.1, outline, alpha);
  painter.strokePoints(points, true);
}

/** Which mark of board C's first slice a status wears. */
export type WornSteel = "dolyak" | "endure" | "ntouka" | "cunning";

const DOLYAK = "dolyak-signet";
const NTOUKA = "rage-of-the-ntouka";

/** Dolyak's heavy yoke on the rim. */
function paintHeavyYoke(painter: SignaturePainter, frame: OnBodyFrame, alpha: number): void {
  const back = backOf(frame.facing, HEAVY_SPAN);
  segment(painter, frame, RIM_IN, back - HEAVY_SPAN, back + HEAVY_SPAN, IRON, STEEL, alpha);
  const lit = arc(
    frame.at,
    frame.radius - RIM_OUT - 0.6,
    back - HEAVY_SPAN * 0.8,
    back + HEAVY_SPAN * 0.8,
  );
  stroke(painter, lit, 0.6, STEEL, 0.9 * alpha);
}

/** Where Dolyak's two pegs stand: their tops on the rim and their feet on the floor behind. */
export function pegsOf(frame: OnBodyFrame): { top: Point; foot: Point }[] {
  const back = backOf(frame.facing, HEAVY_SPAN);
  return [-PEG_AT, PEG_AT].map((k) => {
    const top = on(frame.at, frame.radius - RIM_OUT - 0.4, back + k);
    const planted = on(frame.at, frame.radius + PEG_FOOT, back + k * 0.9);
    const foot =
      frame.moving === undefined
        ? planted
        : step(planted, { x: -frame.moving.x, y: -frame.moving.y }, PEG_TRAIL);
    return { top, foot };
  });
}

/** Dolyak's pegs, on the floor. */
function paintPegs(painter: SignaturePainter, frame: OnBodyFrame, alpha: number): void {
  for (const { top, foot } of pegsOf(frame)) {
    stroke(painter, [top, foot], 2.6, IRON, alpha);
    stroke(painter, [top, foot], 1.1, STEEL, alpha);
    painter.fillStyle(IRON, alpha);
    painter.fillCircle(foot.x, foot.y, PEG_FOOT_RADIUS);
  }
}

/**
 * Endure Pain's wide yoke: whole, or only its ends past Dolyak's span when
 * Dolyak is worn, so the heavier keeps the place they share.
 */
function paintWideYoke(painter: SignaturePainter, frame: OnBodyFrame, alpha: number): void {
  const back = backOf(frame.facing, WIDE_SPAN);
  const spans: [number, number][] = [];
  if (frame.worn.includes(DOLYAK)) {
    const heavy = backOf(frame.facing, HEAVY_SPAN);
    const from = heavy - back - HEAVY_SPAN;
    const to = heavy - back + HEAVY_SPAN;
    if (from > -WIDE_SPAN) {
      spans.push([-WIDE_SPAN, from]);
    }
    if (to < WIDE_SPAN) {
      spans.push([to, WIDE_SPAN]);
    }
  } else {
    spans.push([-WIDE_SPAN, WIDE_SPAN]);
  }
  for (const [a0, a1] of spans) {
    segment(painter, frame, RIM_IN, back + a0, back + a1, STEEL, IRON, alpha);
    const lit = arc(frame.at, frame.radius - RIM_OUT - 0.5, back + a0 * 0.9, back + a1 * 0.9);
    stroke(painter, lit, 0.6, STEEL_EDGE, 0.95 * alpha);
  }
}

/** The sliver on the rim's front; Rage's with the gold hairline and its trailing ticks. */
function paintSliver(
  painter: SignaturePainter,
  frame: OnBodyFrame,
  elite: boolean,
  alpha: number,
): void {
  const a = frontOf(frame.facing, SLIVER_SPAN);
  const c = frame.at;
  const r = frame.radius;
  segment(painter, frame, RIM_IN - 0.4, a - SLIVER_SPAN, a + SLIVER_SPAN, STEEL, IRON, alpha);
  const lit = arc(c, r - RIM_OUT - 0.5, a - SLIVER_SPAN * 0.9, a + SLIVER_SPAN * 0.9);
  stroke(painter, lit, 0.7, STEEL_EDGE, alpha);
  if (!elite) {
    return;
  }
  stroke(
    painter,
    arc(c, r - RIM_IN + 1.3, a - SLIVER_SPAN * 0.8, a + SLIVER_SPAN * 0.8),
    ELITE_WIDTH,
    ELITE_GOLD,
    alpha,
  );
  // The ticks trail away from the top, so they never reach into Arcane's sector.
  const trail = wrap(a - UP) >= 0 ? 1 : -1;
  for (let k = 1; k <= TICKS; k += 1) {
    const b = a + trail * (SLIVER_SPAN + TICK_STEP * k);
    stroke(painter, [on(c, r - RIM_IN + 0.8, b), on(c, r - RIM_OUT - 0.2, b)], 1.2, IRON, alpha);
  }
}

function paintWornOver(
  painter: SignaturePainter,
  frame: OnBodyFrame,
  kind: WornSteel,
  alpha: number,
): void {
  switch (kind) {
    case "dolyak":
      paintHeavyYoke(painter, frame, alpha);
      return;
    case "endure":
      paintWideYoke(painter, frame, alpha);
      return;
    case "ntouka":
      paintSliver(painter, frame, true, alpha);
      return;
    case "cunning":
      if (!frame.worn.includes(NTOUKA)) {
        paintSliver(painter, frame, false, alpha);
      }
      return;
  }
}

/** The setting ring: iron with a steel core, closing from r+2.5 onto the rim over 150 ms; none under reduced motion. */
function paintSet(painter: SignaturePainter, frame: OnBodyFrame): void {
  if (frame.reducedMotion || frame.startedAt === null) {
    return;
  }
  const t = (frame.clock - frame.startedAt) / TAKEN_SECONDS;
  if (t < 0 || t >= 1) {
    return;
  }
  const r = frame.radius + SET_OUT - (SET_OUT + RIM_OUT) * t;
  painter.lineStyle(1.2, IRON, 0.7 * (1 - t));
  painter.strokeCircle(frame.at.x, frame.at.y, r);
  painter.lineStyle(0.5, STEEL, 0.6 * (1 - t));
  painter.strokeCircle(frame.at.x, frame.at.y, r);
}

/** What a rim mark paints round a body: the pegs' trailing feet, the setting ring inside them. */
function rimBounds(x: number, y: number, _tall: number, radius: number): Box {
  const reach = radius + RIM_REACH;
  return { left: x - reach, top: y - reach, right: x + reach, bottom: y + reach };
}

/** A worn buff's run-out: the plain fade, 300 ms; a cut under reduced motion. */
function wornEnd(kind: WornSteel): OnBodyEnd {
  return {
    seconds: FADE_SECONDS,
    paint(painter, frame, t) {
      if (frame.reducedMotion) {
        return;
      }
      if (kind === "dolyak") {
        paintPegs(painter, frame, 1 - t);
      }
      paintWornOver(painter, frame, kind, 1 - t);
    },
  };
}

/** A timed buff's worn steel on the rim (#5502): its mark, the setting ring, and the fade. */
export function wornSteel(kind: WornSteel): OnBodyArt {
  return {
    paintUnder(painter, frame) {
      if (kind === "dolyak") {
        paintPegs(painter, frame, 1);
      }
    },
    paintOver(painter, frame) {
      paintWornOver(painter, frame, kind, 1);
      paintSet(painter, frame);
    },
    bounds: rimBounds,
    end: wornEnd(kind),
  };
}

// --- The charge ---------------------------------------------------------------------------

/** Where on the blade a signet is held. */
export type Held = "tip" | "hilt";

/** Where the charge sits for a weapon tip `tip` over feet `feet` of `tall`: at it, or back toward the chest. */
export function heldAt(tip: Point, feet: Point, tall: number, where: Held): Point {
  return where === "tip" ? tip : step(tip, along(tip, chestAt(feet, tall)), HILT_BACK);
}

/** The charge: a spark-white bead in an iron collar, a faint four-point star over it. */
function paintCharge(painter: SignaturePainter, at: Point, alpha: number): void {
  painter.fillStyle(IRON, alpha);
  painter.fillCircle(at.x, at.y, BEAD * COLLAR);
  painter.fillStyle(SPARK, alpha);
  painter.fillCircle(at.x, at.y, BEAD);
  star(painter, at, BEAD * 1.9, SPARK, 0.7 * alpha, 4);
}

/** The break: the charge thrown off the blade along `facing`, a six-point spark and two chips. */
function paintBreak(
  painter: SignaturePainter,
  at: Point,
  facing: Point,
  k: number,
  reducedMotion: boolean,
): void {
  if (reducedMotion) {
    // One frame, held: the spark off the blade.
    paintSpark(painter, step(at, facing, THROW_FROM), BREAK_SPARK, 1);
    return;
  }
  paintSpark(
    painter,
    step(at, facing, THROW_FROM + THROW * k),
    BREAK_SPARK * (1 - 0.4 * k),
    1 - 0.6 * k,
  );
  const side = { x: -facing.y, y: facing.x };
  for (const sign of [-1, 1]) {
    const chip = step(step(at, facing, 2 + 5 * k), side, sign * (2 + 3 * k));
    painter.fillStyle(STEEL, 1 - 0.6 * k);
    painter.fillCircle(chip.x, chip.y, 1.1 * (1 - 0.5 * k));
  }
  painter.fillStyle(IRON, 1 - k);
  painter.fillCircle(at.x, at.y, BEAD * (1 - k));
}

/** A signet's end: the break when a hit spent it, else the fade, at the blade where it is now. */
function signetEnd(where: Held): OnBodyEnd {
  return {
    seconds: FADE_SECONDS,
    paint(painter, frame, t) {
      const age = t * FADE_SECONDS;
      const at =
        frame.tip === undefined ? undefined : heldAt(frame.tip, frame.at, frame.tall, where);
      if (!spentOf(frame)) {
        if (at !== undefined && !frame.reducedMotion) {
          paintCharge(painter, at, 1 - t);
        }
        return;
      }
      const k = age / SPEND_SECONDS;
      if (k >= 1 && !frame.reducedMotion) {
        return;
      }
      // With no blade drawn, the spark leaves from the rim's front.
      const from = at ?? step(frame.at, frame.facing, frame.radius);
      paintBreak(painter, from, frame.facing, k, frame.reducedMotion);
    },
  };
}

/** What a charge paints round a body: the weapon's farthest tip, the break's throw past it. */
function chargeBounds(x: number, y: number, tall: number, radius: number): Box {
  const reach = 2 * tall + radius + THROW_FROM + THROW + BREAK_SPARK;
  return { left: x - reach, top: y - reach, right: x + reach, bottom: y + reach };
}

/** A signet held in the weapon (#5502): the charge at `where`, and its break or fade. */
export function heldSignet(where: Held): OnBodyArt {
  return {
    paintUnder() {
      // The charge is all on the blade.
    },
    paintOver(painter, frame) {
      if (frame.tip !== undefined) {
        paintCharge(painter, heldAt(frame.tip, frame.at, frame.tall, where), 1);
      }
    },
    bounds: chargeBounds,
    end: signetEnd(where),
    wantsTip: true,
  };
}

/**
 * A signet's cast (#5502): a steel ring tightening onto where the charge
 * will sit as the bar fills, the bead growing in it; it lingers 150 ms as
 * the cast lets go or stops. Cut under reduced motion.
 */
export function gather(where: Held): CastArt {
  return {
    paintGround() {
      // The gather is all on the blade.
    },
    paintAir(painter, frame) {
      if (frame.reducedMotion) {
        return;
      }
      const { beat } = frame;
      const k = beat.phase === "released" ? 1 : beat.progress;
      const alpha = beat.phase === "casting" ? 1 : 1 - clamp01(beat.since / GATHER_GONE);
      if (alpha <= 0) {
        return;
      }
      const at = heldAt(frame.hand, frame.feet, CASTER_TALL, where);
      painter.lineStyle(0.9, STEEL, (0.5 + 0.5 * k) * alpha);
      painter.strokeCircle(at.x, at.y, GATHER_FROM - (GATHER_FROM - GATHER_TO) * k);
      painter.fillStyle(SPARK, (0.4 + 0.6 * k) * alpha);
      painter.fillCircle(at.x, at.y, 1.2 + 1.4 * k);
    },
  };
}

// --- The flick ----------------------------------------------------------------------------

/** What the flick paints round the Warrior's hand. */
function flickBounds(hand: Point): Box {
  return {
    left: hand.x - PANE_WIDE - 1,
    top: hand.y - PANE_LIFT - PANE_TALL - 1,
    right: hand.x + PANE_WIDE + 1,
    bottom: hand.y - PANE_LIFT + PANE_TALL + 1,
  };
}

/**
 * Rage of the Ntouka's flick (#5502): its trigger's own message on an
 * adrenal use lengthened the Warrior's recharge and hit nobody. A grey pane
 * flicked open and shut over the hand, 200 ms; one frame held 300 ms under
 * reduced motion. Rage's self-cast lengthens nothing and draws nothing.
 */
export const RAGE_FLICK: ImpactArt = {
  life: (frame) => (frame.reducedMotion ? FADE_SECONDS : FLICK_SECONDS),
  paintGround() {
    // The flick is all over the hand.
  },
  paintAir(painter, frame) {
    const hand = frame.caster;
    if (!frame.lengthened || hand === undefined) {
      return;
    }
    const k = frame.reducedMotion ? 0.5 : clamp01(frame.age / FLICK_SECONDS);
    const wide = PANE_WIDE * (1 - Math.abs(k - 0.5) * 1.2);
    const at = { x: hand.x, y: hand.y - PANE_LIFT };
    const pane: Point[] = [
      { x: at.x - wide, y: at.y - PANE_TALL },
      { x: at.x + wide, y: at.y - PANE_TALL },
      { x: at.x + wide, y: at.y + PANE_TALL },
      { x: at.x - wide, y: at.y + PANE_TALL },
    ];
    painter.fillStyle(PANE, 0.9);
    painter.fillPoints(pane, true);
    painter.lineStyle(0.6, IRON_DARK, 0.9);
    painter.strokePoints(pane, true);
  },
  bounds(x, y) {
    // Played at the Warrior's feet: up to the pane over its hand.
    return {
      left: x - PANE_WIDE - 1,
      top: y - CASTER_TALL - PANE_LIFT - PANE_TALL - 1,
      right: x + PANE_WIDE + 1,
      bottom: y,
    };
  },
  casterBounds: flickBounds,
  lengthenOnly: true,
};
