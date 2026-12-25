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
 * sliver under Rage's, nor either under a Paragon's temper. No amount drives a look, and no adrenaline is drawn.
 */

import { AREA_EARSHOT, findStatusDefinition } from "@vibewars/game-core";
import { ACTOR_RADIUS } from "./arena-snapshot.js";
import type { Box } from "./graphics-cull.js";
import { clamp01 } from "./signature-kit.js";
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
} from "./skill-signatures.js";
import {
  chevronAlpha,
  SHOUT_CHEVRON_SECONDS,
  SHOUT_RING_SECONDS,
  shoutRingRadius,
} from "./shout-marks.js";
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
export const RIM_IN = 4.5;
export const RIM_OUT = 0.5;
/** Screen-up in a y-down world, and the rad each side of it the rim's top keeps free. */
export const UP = -Math.PI / 2;
export const TOP_FREE = 0.5;
/** The marks' half-spans, rad. */
const HEAVY_SPAN = 0.75;
export const WIDE_SPAN = 1.05;
export const SLIVER_SPAN = 0.5;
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
export function wrap(a: number): number {
  return Math.atan2(Math.sin(a), Math.cos(a));
}

function angleOf(v: Point): number {
  return Math.atan2(v.y, v.x);
}

export function on(c: Point, r: number, a: number): Point {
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

/**
 * The same, slid only clockwise, toward screen-right at the top (#5567): for a
 * mark whose neighbour sits counter-clockwise of it, so it never slides into it.
 */
export function offTopClockwise(a: number, half: number): number {
  const d = wrap(a - UP);
  const keep = TOP_FREE + half;
  return Math.abs(d) >= keep ? a : UP + keep;
}

/** Where a back mark sits: opposite `facing`, off the top. */
export function backOf(facing: Point, half: number): number {
  return offTop(angleOf(facing) + Math.PI, half);
}

/** Where a front mark sits: off `facing` to the shield side, off the top. */
export function frontOf(facing: Point, half: number): number {
  return offTop(angleOf(facing) - SHIELD_SIDE, half);
}

export function arc(c: Point, r: number, a0: number, a1: number, n = 8): Point[] {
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
const CUNNING = "warriors-cunning";

/** The statuses that wear the sliver, the Paragon's tempers (#5933) with the Warrior's, sorted: the first one worn has it. */
export const SLIVERS: readonly string[] = ["focused-anger", "natural-temper", NTOUKA, CUNNING];

/** Whether `statusId` has the body's one sliver among `worn`. */
export function ownsSliver(statusId: string, worn: readonly string[]): boolean {
  const owner = SLIVERS.find((id) => worn.includes(id));
  return owner === undefined || owner === statusId;
}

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
export function paintSliver(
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
      if (ownsSliver(NTOUKA, frame.worn)) {
        paintSliver(painter, frame, true, alpha);
      }
      return;
    case "cunning":
      if (ownsSliver(CUNNING, frame.worn)) {
        paintSliver(painter, frame, false, alpha);
      }
      return;
  }
}

/** The setting ring: iron with a steel core, closing from r+2.5 onto the rim over 150 ms; none under reduced motion. */
export function paintSet(painter: SignaturePainter, frame: OnBodyFrame): void {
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

// --- The shouts (#5503) -------------------------------------------------------------------

/** The bark's half-span on the ring as it leaves, rad, and how much it loses as the ring grows. */
const BARK_SPAN = 0.42;
const BARK_SHRINK = 0.12;
/** The bark's depth either side of the ring, u, and where its leading edge is lit. */
const BARK_DEEP = 2.2;
const BARK_LIT = 1.6;
/** Where an elite bark's gold hairline runs, in from the ring, u (#5629). */
const BARK_HAIR = 0.9;
/** How much of the bark's span its spine runs. */
const SPINE_SHARE = 0.85;
/** The wedge: its height off the ring's front as it leaves and as it goes, u, and its half-base. */
const WEDGE_TALL = 10;
const WEDGE_GROW = 5;
const WEDGE_HALF = 3.2;
const WEDGE_LIT = 2.4;
/** The sight: its tip over the foe's body's top, u, and its arms' run out and up. */
const SIGHT_OVER = 1.5;
const SIGHT_ARM = 5.5;
const SIGHT_RISE = 0.9;
/** The stitches' thread, in from the body's edge, u, its half-span, and the stitches' step and lean, rad. */
const THREAD_IN = 3;
export const THREAD_SPAN = 0.9;
const STITCH_STEP = 0.42;
const STITCH_LEAN = 0.09;
const STITCHES = 4;
/** The pennant: its pole's place on the back, its height, its strip's reach, u. */
export const POLE_HALF = 0.35;
const POLE_TALL = 12;
const POLE_TOP = 5;
const STRIP_OUT = 7.5;
const STRIP_DROP = 1.5;
const STRIP_TALL = 5;
/** The pole's root never sits lower than this from screen-up, rad, and leans out by up to `POLE_LEAN` from 0.9 rad. */
const SHOULDER = Math.PI / 2 - 0.25;
const POLE_LEAN = 0.3;
const LEAN_FROM = 0.9;
/** The threads run out from this share of the way, with the ring's age. */
const THREAD_FROM = 0.25;
/** The breath: off `facing` to the shield side, its strokes' spread, rad, and their run in, u. */
const BREATH_SIDE = 0.9;
const BREATH_SPREAD = 0.35;
const BREATH_FAR = 9;
const BREATH_NEAR = 3;
/** How far over the hand a bark's box reaches, u: the ring at earshot, the wedge over it, the caster's height. */
export const BARK_REACH = AREA_EARSHOT + BARK_DEEP + WEDGE_TALL + WEDGE_GROW + CASTER_TALL + 1;

/**
 * Which of the four Strength shouts barks, or a Tactics order (#5629), along
 * the facing, or Victory Is Mine!'s take (#5630), at the foe it named.
 */
export type Shout = "die" | "survive" | "avenge" | "meant" | "order" | "take";

/** How long a still bark holds under reduced motion, s: a beat past the still ring's 0.3 s. */
export const STILL_BARK_SECONDS = 0.5;

/**
 * The ring the bark rides at the frame's age, grown from the caster's radius
 * `from`: the renderer's own, or under reduced motion its still ring at half
 * earshot, held `STILL_BARK_SECONDS`.
 */
export function ringOf(
  frame: ImpactFrame,
  from: number,
): { readonly radius: number; readonly alpha: number } | undefined {
  if (frame.reducedMotion) {
    return frame.age <= STILL_BARK_SECONDS ? shoutRingRadius(0, from, true) : undefined;
  }
  return shoutRingRadius(frame.age, from, false);
}

/** The ring's age 0..1 for the bark's shape; held at `still`, mid-age for C2's, under reduced motion. */
export function ringAge(frame: ImpactFrame, still = 0.5): number {
  return frame.reducedMotion ? still : clamp01(frame.age / SHOUT_RING_SECONDS);
}

/** Which way a shout barks (#5503): at the foe You Will Die or the take (#5630) named, or along the caster's facing. */
export function barkWay(shout: Shout, frame: ImpactFrame): Point | undefined {
  const from = frame.shoutedFrom;
  if (from === undefined) {
    return undefined;
  }
  const named =
    shout === "die" || shout === "take" ? frame.hits.find((hit) => hit.targeted) : undefined;
  return named === undefined ? from.facing : along(from.at, named.at);
}

/** A line along the middle of a bark and of a rally plate, u wide: the Paragon's gold (#5889). */
export interface Spine {
  readonly colour: number;
  readonly width: number;
}

/** A bark's colours: its fill, outline and lit leading edge, an optional gold hairline inside it and spine along it. */
export interface BarkColours {
  readonly fill: number;
  readonly outline: number;
  readonly lit: number;
  readonly inner?: number;
  readonly spine?: Spine;
}

/** C2's steel bark, and an elite's (#5629) with A's gold hairline along its inner edge. */
const STEEL_BARK: BarkColours = { fill: STEEL, outline: IRON, lit: STEEL_EDGE };
const ELITE_BARK: BarkColours = { ...STEEL_BARK, inner: ELITE_GOLD };

/** The bark: a short outlined arc on the ring's front, lit on its leading edge, in `colours`. */
export function paintBark(
  painter: SignaturePainter,
  c: Point,
  r: number,
  a: number,
  k: number,
  alpha: number,
  colours: BarkColours = STEEL_BARK,
): void {
  const span = BARK_SPAN - BARK_SHRINK * k;
  const points = [
    ...arc(c, r - BARK_DEEP, a - span, a + span),
    ...arc(c, r + BARK_DEEP, a + span, a - span),
  ];
  painter.fillStyle(colours.fill, alpha);
  painter.fillPoints(points, true);
  painter.lineStyle(0.8, colours.outline, alpha);
  painter.strokePoints(points, true);
  if (colours.spine !== undefined) {
    const half = span * SPINE_SHARE;
    stroke(
      painter,
      arc(c, r, a - half, a + half),
      colours.spine.width,
      colours.spine.colour,
      alpha,
    );
  }
  stroke(painter, arc(c, r + BARK_LIT, a - span * 0.9, a + span * 0.9), 0.9, colours.lit, alpha);
  if (colours.inner !== undefined) {
    stroke(
      painter,
      arc(c, r - BARK_HAIR, a - span * 0.8, a + span * 0.8),
      ELITE_WIDTH,
      colours.inner,
      alpha,
    );
  }
}

/** Where the wedge stands on the ring's front: its base corners and its tip. */
export function wedgeOf(c: Point, r: number, a: number, k: number): { base: Point; tip: Point } {
  const base = on(c, r, a);
  return { base, tip: { x: base.x, y: base.y - (WEDGE_TALL + WEDGE_GROW * k) } };
}

/** The wedge: I Meant to Do That from the floor, a steel triangle standing up off the ring's front. */
function paintWedge(
  painter: SignaturePainter,
  c: Point,
  r: number,
  way: Point,
  k: number,
  alpha: number,
): void {
  const { base, tip } = wedgeOf(c, r, angleOf(way), k);
  const points = [
    { x: base.x + WEDGE_HALF, y: base.y },
    tip,
    { x: base.x - WEDGE_HALF, y: base.y },
  ];
  painter.fillStyle(STEEL, alpha);
  painter.fillPoints(points, true);
  painter.lineStyle(0.8, IRON, alpha);
  painter.strokePoints(points, true);
  const lead = way.x > 0 ? 1 : -1;
  stroke(painter, [{ x: base.x + lead * WEDGE_LIT, y: base.y }, tip], 0.8, STEEL_EDGE, alpha);
}

/** The sight's three points over a foe's body at `feet`: left arm, tip, right arm. */
export function sightOf(feet: Point): [Point, Point, Point] {
  const tip = { x: feet.x, y: feet.y - ACTOR_RADIUS - SIGHT_OVER };
  return [
    { x: tip.x - SIGHT_ARM, y: tip.y - SIGHT_ARM * SIGHT_RISE },
    tip,
    { x: tip.x + SIGHT_ARM, y: tip.y - SIGHT_ARM * SIGHT_RISE },
  ];
}

/** The sight: a steel V pointing down over the foe You Will Die named, fading as the chevron does. */
function paintSight(painter: SignaturePainter, feet: Point, alpha: number): void {
  const [l, tip, r] = sightOf(feet);
  stroke(painter, [l, tip, r], 3.4, IRON, alpha);
  stroke(painter, [l, tip, r], 1.7, STEEL, alpha);
  stroke(
    painter,
    [{ x: l.x + (tip.x - l.x) * 0.2, y: l.y + (tip.y - l.y) * 0.2 }, tip],
    0.6,
    STEEL_EDGE,
    alpha,
  );
}

/** Where each thread runs, from where the caster shouted toward each dead ally, at ring age `k`. */
export function threadsOf(from: Point, fallen: readonly Point[], k: number): { end: Point }[] {
  const reach = Math.min(1, THREAD_FROM + k);
  return fallen.map((dead) => ({
    end: { x: from.x + (dead.x - from.x) * reach, y: from.y + (dead.y - from.y) * reach },
  }));
}

/** The threads: iron under steel, lit at the dead body's end. */
function paintThreads(
  painter: SignaturePainter,
  from: Point,
  fallen: readonly Point[],
  k: number,
): void {
  for (const { end } of threadsOf(from, fallen, k)) {
    stroke(painter, [from, end], 1.6, IRON, 0.9 - k * 0.4);
    stroke(painter, [from, end], 0.6, STEEL, 1 - k * 0.4);
    painter.fillStyle(STEEL_EDGE, 1 - k * 0.5);
    painter.fillCircle(end.x, end.y, 1.4);
  }
}

/**
 * A shout's bark (#5503) on the renderer's ring: it rides `shoutRingRadius`
 * from where the caster shouted, toward `barkWay`, and leaves with it. You
 * Will Die adds the sight on the foe it named; I Will Avenge You the
 * threads to each dead ally; I Meant to Do That from the floor stands the
 * wedge in place of the arc. A Tactics order (#5629) barks along the
 * facing; `elite` ("Charge!") adds A's gold hairline. The take (#5630)
 * barks at the foe it named, without the sight. `spine` lays the Paragon's
 * line (#5889) along the arc's middle.
 */
export function bark(shout: Shout, elite = false, spine?: Spine): ImpactArt {
  const steel = elite ? ELITE_BARK : STEEL_BARK;
  const colours = spine === undefined ? steel : { ...steel, spine };
  const art: ImpactArt = {
    life: (frame) =>
      shout === "die"
        ? SHOUT_CHEVRON_SECONDS
        : frame.reducedMotion
          ? STILL_BARK_SECONDS
          : SHOUT_RING_SECONDS,
    paintGround(painter, frame) {
      const from = frame.shoutedFrom;
      const ring = from === undefined ? undefined : ringOf(frame, from.radius);
      if (from === undefined || ring === undefined) {
        return;
      }
      if (shout === "avenge") {
        paintThreads(
          painter,
          from.at,
          frame.fallen,
          frame.reducedMotion ? 1 - THREAD_FROM : ringAge(frame),
        );
      }
      // On the ground with the ring it rides, under the bodies.
      if (shout === "meant" && frame.casterDown) {
        paintWedge(painter, from.at, ring.radius, from.facing, ringAge(frame), ring.alpha);
        return;
      }
      const way = barkWay(shout, frame);
      if (way !== undefined) {
        paintBark(painter, from.at, ring.radius, angleOf(way), ringAge(frame), ring.alpha, colours);
      }
    },
    paintAir(painter, frame) {
      const named = shout === "die" ? frame.hits.find((hit) => hit.targeted) : undefined;
      const alpha = chevronAlpha(frame.age);
      if (named !== undefined && alpha > 0) {
        paintSight(painter, named.at, alpha);
      }
    },
    bounds(x, y) {
      if (shout === "die") {
        // Played on the foe: the sight over its body.
        const [l, tip, r] = sightOf({ x, y });
        return { left: l.x - 2, top: l.y - 2, right: r.x + 2, bottom: tip.y + 2 };
      }
      // Played at the caster's feet: the ring at earshot, the wedge over it.
      const reach = AREA_EARSHOT + BARK_DEEP + 1;
      return {
        left: x - reach,
        top: y - reach - WEDGE_TALL - WEDGE_GROW,
        right: x + reach,
        bottom: y + reach,
      };
    },
    casterBounds(hand) {
      return {
        left: hand.x - BARK_REACH,
        top: hand.y - BARK_REACH,
        right: hand.x + BARK_REACH,
        bottom: hand.y + BARK_REACH,
      };
    },
  };
  if (shout === "die" || shout === "take") {
    return { ...art, emptyTarget: true };
  }
  if (shout === "avenge") {
    return {
      ...art,
      wantsFallen: true,
      fallenBounds(fallen, hand) {
        const xs = fallen.map((p) => p.x);
        const ys = fallen.map((p) => p.y);
        if (hand !== undefined) {
          xs.push(hand.x);
          ys.push(hand.y + CASTER_TALL);
        }
        return {
          left: Math.min(...xs) - 3,
          top: Math.min(...ys) - 3,
          right: Math.max(...xs) + 3,
          bottom: Math.max(...ys) + 3,
        };
      },
    };
  }
  return art;
}

/** How many stitches I Will Survive sews (#5503): one per condition worn, up to four. */
export function stitchesOf(worn: readonly string[]): number {
  return Math.min(
    STITCHES,
    worn.filter((id) => findStatusDefinition(id)?.category === "condition").length,
  );
}

/** Where each stitch crosses the rim: its inner and outer ends, leaning. */
export function stitchLines(frame: OnBodyFrame): { inner: Point; outer: Point }[] {
  const back = backOf(frame.facing, THREAD_SPAN);
  const n = stitchesOf(frame.worn);
  const lines: { inner: Point; outer: Point }[] = [];
  for (let index = 0; index < n; index += 1) {
    const b = back + (index - (n - 1) / 2) * STITCH_STEP;
    lines.push({
      inner: on(frame.at, frame.radius - RIM_IN, b - STITCH_LEAN),
      outer: on(frame.at, frame.radius - RIM_OUT, b + STITCH_LEAN),
    });
  }
  return lines;
}

/** The stitches: a steel thread across the back of the rim, a stitch across it per condition worn. */
function paintStitches(painter: SignaturePainter, frame: OnBodyFrame, alpha: number): void {
  const back = backOf(frame.facing, THREAD_SPAN);
  const lines = stitchLines(frame);
  const thread = arc(frame.at, frame.radius - THREAD_IN, back - THREAD_SPAN, back + THREAD_SPAN);
  stroke(painter, thread, 0.6, STEEL, (lines.length === 0 ? 0.6 : 0.9) * alpha);
  for (const { inner, outer } of lines) {
    stroke(painter, [inner, outer], 1.8, IRON, alpha);
    stroke(painter, [inner, outer], 0.8, STEEL, alpha);
  }
}

/** Where the pennant's pole roots on the rim, rad: on the back, never lower than the shoulder. */
export function poleAngle(facing: Point): number {
  const back = backOf(facing, POLE_HALF);
  const d = wrap(back - UP);
  return Math.abs(d) > SHOULDER ? UP + (d > -1e-9 ? SHOULDER : -SHOULDER) : back;
}

/** The pennant's pole and strip: its root on the back of the rim, its top, the strip's tip and foot. */
export function pennantOf(frame: OnBodyFrame): {
  root: Point;
  pole: Point;
  tip: Point;
  low: Point;
} {
  const c = frame.at;
  const back = poleAngle(frame.facing);
  const root = on(c, frame.radius - RIM_OUT, back);
  // Screen-up, leaning out as the root nears the shoulder.
  const lean =
    (POLE_LEAN * Math.max(0, Math.abs(wrap(back - UP)) - LEAN_FROM)) / (SHOULDER - LEAN_FROM);
  const outward = Math.cos(back) >= 0 ? 1 : -1;
  const up = { x: outward * Math.sin(lean), y: -Math.cos(lean) };
  const rise = Math.min(POLE_TALL, (root.y - (c.y - frame.radius - POLE_TOP)) / Math.cos(lean));
  const pole = step(root, up, rise);
  const tip = step({ x: pole.x + outward * STRIP_OUT, y: pole.y }, up, -STRIP_DROP);
  return { root, pole, tip, low: step(pole, up, -STRIP_TALL) };
}

/** The pennant: an iron pole off the back of the rim, a steel strip streaming out, its tip lit. */
function paintPennant(painter: SignaturePainter, frame: OnBodyFrame, alpha: number): void {
  const { root, pole, tip, low } = pennantOf(frame);
  stroke(painter, [root, pole], 1.6, IRON, alpha);
  painter.fillStyle(STEEL, alpha);
  painter.fillPoints([pole, tip, low], true);
  painter.lineStyle(0.7, IRON, alpha);
  painter.strokePoints([pole, tip, low], true);
  stroke(painter, [pole, tip], 0.6, STEEL_EDGE, alpha);
  paintSpark(painter, tip, 1.6, alpha);
}

/** Which shout's mark a status wears on the back of the rim. */
export type ShoutWorn = "stitches" | "pennant";

function paintShoutWorn(
  painter: SignaturePainter,
  frame: OnBodyFrame,
  kind: ShoutWorn,
  alpha: number,
): void {
  if (kind === "stitches") {
    paintStitches(painter, frame, alpha);
  } else {
    paintPennant(painter, frame, alpha);
  }
}

/** What a shout's worn mark paints round a body: the rim, and the pennant up to r+5 with its spark. */
function shoutWornBounds(x: number, y: number, _tall: number, radius: number): Box {
  const reach = radius + POLE_TOP + STRIP_OUT + 2;
  return { left: x - reach, top: y - reach, right: x + reach, bottom: y + reach };
}

/** A shout's worn mark (#5503) on the back of the rim: I Will Survive's stitches or I Will Avenge You's pennant, and the fade. */
export function shoutWorn(kind: ShoutWorn): OnBodyArt {
  return {
    paintUnder() {
      // Both marks are on the rim, over the body.
    },
    paintOver(painter, frame) {
      paintShoutWorn(painter, frame, kind, 1);
    },
    bounds: shoutWornBounds,
    end: {
      seconds: FADE_SECONDS,
      paint(painter, frame, t) {
        if (!frame.reducedMotion) {
          paintShoutWorn(painter, frame, kind, 1 - t);
        }
      },
    },
  };
}

/** The breath's three strokes round a body at `c` facing `facing`, at age `k`: each from its far end in to its near end. */
export function breathOf(c: Point, facing: Point, k: number): { far: Point; near: Point }[] {
  const side = angleOf(facing) - BREATH_SIDE;
  return [-BREATH_SPREAD, 0, BREATH_SPREAD].map((off) => ({
    far: on(c, ACTOR_RADIUS + BREATH_FAR - 6 * k, side + off),
    near: on(c, ACTOR_RADIUS + BREATH_NEAR - 3 * k, side + off),
  }));
}

/** How far through itself the breath is at `frame`, 0..1; one frame held under reduced motion. */
export function breathAge(frame: ImpactFrame): number {
  return frame.reducedMotion ? 0.5 : clamp01(frame.age / FADE_SECONDS);
}

/** The breath at one healed body, `k` 0..1 through it. */
export function paintBreath(painter: SignaturePainter, { at, facing }: ImpactHit, k: number): void {
  for (const { far, near } of breathOf(at, facing, k)) {
    stroke(painter, [far, near], 2, IRON, 0.9 - k * 0.4);
    stroke(painter, [far, near], 0.8, STEEL_EDGE, 1 - k * 0.4);
  }
  painter.fillStyle(STEEL_EDGE, 0.6 * (1 - k));
  painter.fillCircle(at.x, at.y, 2.5 + 2 * k);
}

/**
 * Lion's Comfort's breath (#5503): three short steel strokes drawn in to
 * the chest from the shield side and a faint glow there, 300 ms, only when
 * its heal gave health; one frame held under reduced motion.
 */
export const BREATH: ImpactArt = {
  life: () => FADE_SECONDS,
  paintGround() {
    // The breath is all over the body.
  },
  paintAir(painter, frame) {
    const healed = frame.hits.find((hit) => hit.healed >= 1);
    if (healed !== undefined) {
      paintBreath(painter, healed, breathAge(frame));
    }
  },
  bounds(x, y, radius) {
    const reach = radius + BREATH_FAR + 2;
    return { left: x - reach, top: y - reach, right: x + reach, bottom: y + reach };
  },
};

export const STEEL_SIGNETS_SIGNATURES: SignatureTable = {
  // Strength: the worn steel and the charges (#5502).
  "warrior.dolyak-signet": { onBody: wornSteel("dolyak") },
  "warrior.endure-pain": { onBody: wornSteel("endure") },
  "warrior.rage-of-the-ntouka": { onBody: wornSteel("ntouka"), impact: RAGE_FLICK },
  "warrior.signet-of-strength": { cast: gather("tip"), onBody: heldSignet("tip") },
  "warrior.signet-of-stamina": { cast: gather("hilt"), onBody: heldSignet("hilt") },
  "warrior.warriors-cunning": { onBody: wornSteel("cunning") },
  // Strength: the shouts and the breath (#5503).
  "warrior.you-will-die": { impact: bark("die") },
  "warrior.i-will-survive": { impact: bark("survive"), onBody: shoutWorn("stitches") },
  "warrior.i-will-avenge-you": { impact: bark("avenge"), onBody: shoutWorn("pennant") },
  "warrior.i-meant-to-do-that": { impact: bark("meant") },
  "warrior.lions-comfort": { impact: BREATH },
};
