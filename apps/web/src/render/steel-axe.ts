/**
 * Axe Mastery, the openers and the heavy chops (#5524, ADR-0070): board D's
 * first slice, after `docs/art/5273-steel-bleeds-study.md`. The axe is board
 * A's blade made short, bearded and heavy: the chop comes down from over the
 * Warrior's shoulder on a short steep arc and ends in the body, where the
 * Strength edge sweeps past it flat at chest height. Its bite is a wedge
 * driven in and left there, never a chevron going through. The weight is
 * board A's stamp, at board A's sizes. Every payoff keys on a frame field,
 * never on an amount, each in its own place:
 *
 * - **The opener** (`applied` holds `deep-wound`), on the near rim: board
 *   A's gash lengthened along the chop, both lips lit and pried apart, three
 *   drops thrown on past the body. It is held, then fades, while the
 *   renderer's round stain at the centre stays. Eviscerate, Dismember, a
 *   blocked Swift Chop, Decapitate.
 * - **The headsman's line** (Decapitate, always critical by the catalog), at
 *   the neck: a level lit cut with the elite gold inside, a pale six-point
 *   flash at its near end. With `dead` it runs clean through.
 * - **The thread** (Decapitate's kill): an iron thread from the dead foe to
 *   each foe the kill weakened, ending in a dull notch at its weapon hand.
 * - **The drain** (`casterLost`), at the Warrior's hand: dim-blue motes
 *   falling off it, the Energy Decapitate spends.
 *
 * The air marks are held to the over-body cap (`capped`): under reduced
 * motion they show whole for the still flash, and the stamp holds still on
 * the floor for its life. Axe Mastery's second slice (the lodged head, its
 * tells and the laceration) builds on this file.
 */

import { ACTOR_RADIUS } from "./arena-snapshot.js";
import { capped, clamp01 } from "./fire-signatures.js";
import type {
  ImpactArt,
  ImpactFrame,
  ImpactHit,
  Point,
  SignaturePainter,
  SkillSignature,
} from "./skill-signatures.js";
import {
  blowAlpha,
  floorAlpha,
  handBounds,
  HEAVY,
  STAMP_SECONDS,
  strikeBounds,
} from "./steel-blows.js";
import {
  along,
  CASTER_TALL,
  chestAt,
  type CutShape,
  ELITE_GOLD,
  ENERGY,
  headAt,
  IRON,
  IRON_DARK,
  lerpPoint,
  paintCut,
  paintStamp,
  STEEL,
  STEEL_EDGE,
  star,
  step,
  stroke,
  SWING_REACH,
  turn,
} from "./steel-vocab.js";

// The axe's own colours, after the study: the haft, the drain's dimmed
// Energy blue, the fixed crit's pale flash, and a weakened weapon's dull grey.
export const HAFT = 0x7a5a3a;
export const DRAIN = 0x5a8fc4;
export const CRIT_FLASH = 0xfffbe8;
export const DULL = 0x7a8088;

/** How far over the Warrior's shoulder the chop turns round, and how much higher Decapitate's, px. */
export const PIVOT_RISE = 8;
export const HIGH_RISE = 4;
/** The farthest the chop's turning point lies from where it lands: a Warrior walked off still chops from beside the foe. */
const CHOP_REACH = 2 * ACTOR_RADIUS + 12;
/** How far past the bite the arc runs, and how far in toward the pivot its inner side starts, of the reach. */
const CHOP_PAST = 3;
const CHOP_INNER = 0.42;
/** How far back round the pivot the chop starts, rad: the quick chop less, the high chop more, all under r+8. */
const CHOP_OPEN = 0.36;
const QUICK_OPEN = 0.24;
const HIGH_OPEN = 0.12;
/** How far past the bite the tip runs, rad; a caught chop runs half its swing and turns back short. */
const TIP_PAST = 0.12;
export const CAUGHT_STOP = 0.5;
const CAUGHT_SHORT = 0.55;
const CHOP_POINTS = 14;
/** The beard the arc hooks back on at the tip, px down toward the pivot and across. */
export const BEARD = 4.5;
const HOOK = 2.5;
/** The arc's weight: heavy, quick, plain. */
const HEAVY_WIDTH = 1.3;
const QUICK_WIDTH = 0.8;
/** The chop onto a body on the floor lands this far under its feet' near rim, px. */
const LOW_UNDER = 3;
/** The opener: held whole, then faded, s. */
export const OPENER_HOLD = 0.4;
export const OPENER_FADE = 0.2;
/** The opener's length along the chop, back and on from the bite, px, and how far it bows out. */
const OPENER_BACK = 7;
const OPENER_ON = 6;
const OPENER_BOW = 1.2;
/** The headsman's line, px back and on from the neck: short on a survivor, clean through on a kill. */
const LINE_NEAR = 8;
const LINE_FAR = 6;
const LINE_NEAR_DEAD = 12;
const LINE_FAR_DEAD = 22;
export const FLASH_RADIUS = 6;
/** A turn round the body at chest height, seen on the level: half as tall as wide. */
const HAND_FLAT = 0.5;

/** The opener's cut: the gash pried apart, both lips lit, three drops thrown on. */
const OPENER: CutShape = {
  stain: 4.4,
  wound: 2.2,
  lips: [
    { from: 0, off: [-1.9, -1.9], width: 0.7 },
    { from: 1, off: [1.9, 1.9], width: 0.7 },
  ],
  lipAlpha: 0.9,
  drops: 3,
};

/** The chop's shape: the quick chop, the heavy one, the elite hairline, the high pivot, onto the floor, caught on a guard. */
export interface ChopShape {
  readonly quick?: boolean;
  readonly heavy?: boolean;
  readonly elite?: boolean;
  readonly high?: boolean;
  readonly low?: boolean;
  /** Whether it stops halfway, at the guard, when the foe blocked it: Swift Chop. */
  readonly catches?: boolean;
}

/** The chop's line: where it turns round, where it bites, and where the Warrior stands. */
export interface AxeSwing {
  readonly pivot: Point;
  readonly bite: Point;
  readonly from: Point;
}

/**
 * The chop onto `hit`, from over the Warrior's shoulder; with the Warrior
 * gone, from the side the foe faces, as board A's swing.
 */
export function axeSwingOf(frame: ImpactFrame, hit: ImpactHit, shape: ChopShape): AxeSwing {
  const from = frame.casterFeet ?? step(hit.at, hit.facing, SWING_REACH);
  const rise = PIVOT_RISE + (shape.high === true ? HIGH_RISE : 0);
  const shoulder = step(chestAt(from, CASTER_TALL), { x: 0, y: -1 }, rise);
  const target =
    shape.low === true ? { x: hit.at.x, y: hit.at.y - LOW_UNDER } : chestAt(hit.at, hit.tall);
  const bite = step(target, along(target, shoulder), ACTOR_RADIUS * 0.4);
  const reach = Math.min(Math.hypot(shoulder.x - bite.x, shoulder.y - bite.y), CHOP_REACH);
  return { pivot: step(bite, along(bite, shoulder), reach), bite, from };
}

/** Which way the chop comes down: -1 swinging right of the pivot, 1 left, so it always comes over the top. */
function overhand(swing: AxeSwing): number {
  return swing.bite.x >= swing.pivot.x ? -1 : 1;
}

function onPivot(pivot: Point, angle: number, radius: number): Point {
  return { x: pivot.x + Math.cos(angle) * radius, y: pivot.y + Math.sin(angle) * radius };
}

/** The chop's arc, its outer and inner sides from heel to tip, and its beard and hook. */
export function chopArc(
  swing: AxeSwing,
  shape: ChopShape,
  caught: boolean,
): { outer: Point[]; inner: Point[]; beard: Point; hook: Point } {
  const sign = overhand(swing);
  const way = along(swing.pivot, swing.bite);
  const aim = Math.atan2(way.y, way.x);
  const outerR = Math.hypot(swing.bite.x - swing.pivot.x, swing.bite.y - swing.pivot.y) + CHOP_PAST;
  const innerR = outerR * CHOP_INNER;
  const open =
    (shape.quick === true ? QUICK_OPEN : CHOP_OPEN) + (shape.high === true ? HIGH_OPEN : 0);
  const heel = aim + sign * open;
  const tip =
    aim - sign * (caught ? TIP_PAST * CAUGHT_STOP - (1 - CAUGHT_STOP) * CAUGHT_SHORT : TIP_PAST);
  const outer: Point[] = [];
  const inner: Point[] = [];
  for (let index = 0; index <= CHOP_POINTS; index += 1) {
    const k = index / CHOP_POINTS;
    const angle = heel + (tip - heel) * k;
    outer.push(onPivot(swing.pivot, angle, outerR));
    inner.push(onPivot(swing.pivot, angle, innerR + (outerR - innerR) * 0.55 * k));
  }
  const end = outer[CHOP_POINTS] ?? swing.bite;
  const beard = step(end, along(end, swing.pivot), BEARD);
  const hook = step(beard, turn(along(swing.pivot, end), (sign * Math.PI) / 2), HOOK);
  return { outer, inner, beard, hook };
}

/** The chop: a short steep fan round the pivot, coming down onto the foe and ending in it on the beard. */
function paintChop(
  painter: SignaturePainter,
  swing: AxeSwing,
  shape: ChopShape,
  caught: boolean,
  alpha: number,
): void {
  const { outer, inner, beard, hook } = chopArc(swing, shape, caught);
  const fan = [...inner, ...outer.slice().reverse()];
  painter.fillStyle(STEEL, 0.26 * alpha);
  painter.fillPoints(fan, true);
  painter.lineStyle(0.8, IRON, 0.7 * alpha);
  painter.strokePoints(fan, true);
  const w = shape.heavy === true ? HEAVY_WIDTH : shape.quick === true ? QUICK_WIDTH : 1;
  const blade = [...outer, beard, hook];
  stroke(painter, blade, 5 * w, IRON, 0.95 * alpha);
  stroke(painter, blade, 3.2 * w, STEEL, alpha);
  stroke(painter, outer.slice(2), 1.3 * w, STEEL_EDGE, alpha);
  if (shape.elite === true) {
    const hair = outer.slice(1, CHOP_POINTS).map((p) => step(p, along(swing.pivot, p), -2.8));
    stroke(painter, hair, 0.8, ELITE_GOLD, alpha);
  }
}

/** The wedge: the axe's bite, iron-dark, driven into the near rim along the chop and left there, lit on its upper face; `k` sizes it. */
export function paintWedge(
  painter: SignaturePainter,
  swing: AxeSwing,
  k: number,
  alpha: number,
): void {
  const way = along(swing.pivot, swing.bite);
  const side = turn(way, Math.PI / 2);
  const point = step(swing.bite, way, 3 * k);
  const back = step(swing.bite, way, -4 * k);
  const a = step(back, side, 3 * k);
  const b = step(back, side, -3 * k);
  painter.fillStyle(IRON_DARK, alpha);
  painter.fillPoints([a, point, b], true);
  painter.lineStyle(k, IRON, alpha);
  painter.strokePoints([a, point, b], true);
  stroke(painter, [a.y < b.y ? a : b, point], 1.1 * k, STEEL_EDGE, alpha);
}

/** The opener's strength at `age`: whole for its hold, then gone over its fade; whole under reduced motion. */
export function openerAlpha(age: number, reducedMotion: boolean): number {
  return reducedMotion ? 1 : 1 - clamp01((age - OPENER_HOLD) / OPENER_FADE);
}

/** A payoff drawn over the chop, on one struck hit, in its own place. */
export type AxePayoff = (
  painter: SignaturePainter,
  frame: ImpactFrame,
  hit: ImpactHit,
  swing: AxeSwing,
) => void;

/** A mark of the whole strike, drawn once over its chops: the threads, the drain. */
export type AxeMark = (painter: SignaturePainter, frame: ImpactFrame) => void;

/** The opener: a long cut on the near rim along the chop, lips lit and pried apart, drops thrown on, when it opened a Deep Wound. */
export const opener: AxePayoff = (painter, frame, hit, swing) => {
  const alpha = openerAlpha(frame.age, frame.reducedMotion);
  if (!hit.applied.includes("deep-wound") || alpha <= 0) {
    return;
  }
  const way = along(swing.pivot, swing.bite);
  const side = turn(way, Math.PI / 2);
  const top = step(swing.bite, way, -OPENER_BACK);
  const bottom = step(swing.bite, way, OPENER_ON);
  const mid = step(lerpPoint(top, bottom, 0.5), side, OPENER_BOW);
  paintCut(painter, [top, mid, bottom], side, way, OPENER, alpha);
};

/** The headsman's line: a level lit cut across the neck under a pale flash, clean through on a kill. */
export const headsman: AxePayoff = (painter, frame, hit, swing) => {
  const alpha = blowAlpha(frame.age, frame.reducedMotion);
  if (alpha <= 0) {
    return;
  }
  const neck = lerpPoint(chestAt(hit.at, hit.tall), headAt(hit.at, hit.tall), 0.55);
  const across = along(swing.from, hit.at);
  const level = { x: across.x, y: across.y * HAND_FLAT };
  const near = step(neck, level, -(hit.dead ? LINE_NEAR_DEAD : LINE_NEAR));
  const far = step(neck, level, hit.dead ? LINE_FAR_DEAD : LINE_FAR);
  stroke(painter, [near, far], 3.6, IRON, alpha);
  stroke(painter, [near, far], 1.6, STEEL_EDGE, alpha);
  stroke(painter, [near, far], 0.6, ELITE_GOLD, 0.9 * alpha);
  star(painter, near, FLASH_RADIUS, CRIT_FLASH, 0.95 * alpha, 6);
};

/** A foe's weapon hand toward `toward`: on its rim, a quarter turn off the line. */
function handOf(hit: ImpactHit, toward: Point): Point {
  const chest = chestAt(hit.at, hit.tall);
  const way = turn(along(chest, toward), 0.55);
  return step(chest, { x: way.x, y: way.y * HAND_FLAT }, ACTOR_RADIUS + 1);
}

/** The threads: from the foe the kill struck to each foe it weakened, a dull notch at its weapon hand. */
export const threads: AxeMark = (painter, frame) => {
  const alpha = blowAlpha(frame.age, frame.reducedMotion);
  const dead = frame.hits.find((hit) => hit.targeted && hit.dead);
  if (dead === undefined || alpha <= 0) {
    return;
  }
  const from = chestAt(dead.at, dead.tall);
  for (const hit of frame.hits) {
    if (hit === dead || !hit.applied.includes("weakness")) {
      continue;
    }
    const hand = handOf(hit, from);
    const start = step(from, along(from, hand), ACTOR_RADIUS);
    const way = along(start, hand);
    const side = turn(way, Math.PI / 2);
    stroke(painter, [start, hand], 1.4, IRON, 0.75 * alpha);
    stroke(
      painter,
      [step(hand, side, -2.5), step(hand, way, 2), step(hand, side, 2.5)],
      1.8,
      IRON,
      alpha,
    );
    painter.fillStyle(DULL, alpha);
    painter.fillCircle(hand.x, hand.y, 1.6);
  }
};

/** The drain: three dim-blue motes falling off the Warrior's hand, when the strike took its Energy. */
export const drain: AxeMark = (painter, frame) => {
  const alpha = blowAlpha(frame.age, frame.reducedMotion);
  const hand = frame.caster;
  if (!frame.casterLost || hand === undefined || alpha <= 0) {
    return;
  }
  for (let index = 0; index < 3; index += 1) {
    painter.fillStyle(DRAIN, (0.95 - index * 0.2) * alpha);
    painter.fillCircle(hand.x + (index - 1) * 2, hand.y + 4 + index * 5, 1.8 - index * 0.35);
  }
  star(painter, hand, 3.2, ENERGY, 0.6 * alpha);
};

/** A chop's own shape: the arc, the wedge's size, the stamp's weight, and a kill's stamp. */
export interface Axe {
  readonly chop: ChopShape;
  readonly wedge: number;
  readonly stamp: number;
  /** The stamp on a foe the chop killed: Decapitate's full ring. */
  readonly kill?: number;
}

/** The hits a chop lands on: those it struck. A blocked Swift Chop's onBlocked damage makes one. */
function struck(frame: ImpactFrame): ImpactHit[] {
  return frame.hits.filter((hit) => hit.damage > 0);
}

/** A chop's whole impact: the stamp, the chop, the wedge, then its payoffs and marks over them. */
function axeImpact(axe: Axe, payoffs: readonly AxePayoff[], after: readonly AxeMark[]): ImpactArt {
  return {
    life: () => STAMP_SECONDS,
    paintGround(painter, frame) {
      const alpha = floorAlpha(frame.age, STAMP_SECONDS, frame.reducedMotion);
      if (alpha <= 0) {
        return;
      }
      for (const hit of struck(frame)) {
        const k = hit.dead && axe.kill !== undefined ? axe.kill : axe.stamp;
        paintStamp(painter, hit.at, axeSwingOf(frame, hit, axe.chop).from, k, alpha);
      }
    },
    paintAir(painter, frame) {
      const alpha = blowAlpha(frame.age, frame.reducedMotion);
      for (const hit of struck(frame)) {
        const swing = axeSwingOf(frame, hit, axe.chop);
        const caught = axe.chop.catches === true && hit.blocked;
        if (alpha > 0) {
          paintChop(painter, swing, axe.chop, caught, alpha);
          if (!caught) {
            paintWedge(painter, swing, axe.wedge, alpha);
          }
        }
        for (const payoff of payoffs) {
          payoff(painter, frame, hit, swing);
        }
      }
      for (const mark of after) {
        mark(painter, frame);
      }
    },
    bounds: strikeBounds,
    casterBounds: handBounds,
    hitBounds: (at) => strikeBounds(at.x, at.y),
  };
}

/** A chop's signature: its impact, held to the over-body cap. */
export function axeSignature(
  axe: Axe,
  payoffs: readonly AxePayoff[] = [],
  after: readonly AxeMark[] = [],
): SkillSignature {
  return capped({ impact: axeImpact(axe, payoffs, after) });
}

// --- Board D, the openers and the heavy chops ------------------------------------------

/** The baseline heavy chop: no rider. */
export const EXECUTIONERS_STRIKE = axeSignature({
  chop: { heavy: true },
  wedge: 1.2,
  stamp: HEAVY,
});

/** The heavy elite chop, and the opener. */
export const EVISCERATE = axeSignature(
  { chop: { heavy: true, elite: true }, wedge: 1.2, stamp: HEAVY },
  [opener],
);

/** The chop at 1, and the opener. */
export const DISMEMBER = axeSignature({ chop: {}, wedge: 1, stamp: 1 }, [opener]);

/** The quick chop; blocked, caught halfway on the guard, and the opener its onBlocked sends. */
export const SWIFT_CHOP = axeSignature(
  { chop: { quick: true, catches: true }, wedge: 0.9, stamp: 0.8 },
  [opener],
);

/** The execution: the high heavy elite chop, the opener, the headsman's line; a kill's full ring and threads; the drain. */
export const DECAPITATE = axeSignature(
  { chop: { high: true, heavy: true, elite: true }, wedge: 1.3, stamp: HEAVY, kill: 2 },
  [opener, headsman],
  [threads, drain],
);
