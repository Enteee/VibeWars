/**
 * Strength, the blows (#5451, ADR-0070): the Warrior's first board, after
 * `docs/art/5273-steel-blows-study.md`. Every blow is the Steel vocabulary's
 * edge, bite and stamp (`steel-vocab.ts`), drawn over the renderer's weapon
 * pose and gold attack star, and every payoff keys on a frame field, never
 * on an amount, each in its own place:
 *
 * - **The fall** (`knocked`), on the floor: the stamp closed at 2 and three
 *   iron ticks, the foe up for a frame first. Bull's Strike, a blocked
 *   sweep, Shield Bash's trigger.
 * - **The wound** (`applied` holds `deep-wound`), on the chest: the gash,
 *   lit on its upper lip, over the renderer's stain. Body Blow.
 * - **The parry** (`interrupted`), at the foe's hand: two blades crossing,
 *   the foe's knocked wide, a six-point spark. Disarm.
 * - **The through** (`enchantments` >= 1), on the ring: two lit notches
 *   where the edge crosses the renderer's brass ring. Magehunter Strike.
 * - **The glint** (`energy`), at the Warrior: a blue star at the weapon hand
 *   and two motes into its chest, the frame after. Counterattack.
 * - **The kite** (Shield Bash worn), at the off hand; **the guard**, its
 *   trigger, a spark and three splinters on it as it goes.
 * - **The brow** (Headbutt), a gold-rimmed steel crescent over the head,
 *   lowering toward the hand through the cast, then against the foe's head.
 *
 * The air marks are held to the over-body cap (`capped`): under reduced
 * motion they show whole for the still flash, and the stamp holds still on
 * the floor for its life. Nothing waits on travel, and nothing fades.
 */

import { ACTOR_RADIUS } from "./arena-snapshot.js";
import { ENCHANT_RING_OFFSET } from "./body-rings.js";
import type { Box } from "./graphics-cull.js";
import { GUARD_BEAT_SECONDS } from "./guard-beats.js";
import { brokeOn } from "./holy-guard.js";
import { capped, clamp01, none } from "./signature-kit.js";
import type {
  CastArt,
  CastFrame,
  ImpactArt,
  ImpactFrame,
  ImpactHit,
  OnBodyArt,
  Point,
  SignaturePainter,
  SignatureTable,
  SkillSignature,
} from "./skill-signatures.js";
import {
  along,
  type BarBody,
  biteAt,
  CASTER_TALL,
  chestAt,
  clearingTurn,
  ELITE_GOLD,
  type CutShape,
  ENERGY,
  type EdgeShape,
  FOE_STEEL,
  fanOuter,
  headAt,
  IRON,
  KITE_TALL,
  KITE_WIDE,
  lerpPoint,
  LOW_DROP,
  paintBite,
  paintCut,
  paintEdge,
  paintFall,
  paintKite,
  paintSpark,
  paintSpeed,
  paintStamp,
  STEEL,
  STEEL_EDGE,
  step,
  stroke,
  star,
  SWING_FLAT,
  SWING_REACH,
  swingCentre,
  swingRadius,
  turn,
  turnedCentre,
} from "./steel-vocab.js";

/** The blow's air: whole for its first beat, gone by its end, s. */
export const BLOW_SECONDS = 0.3;
const BLOW_HOLD = 0.08;
/** The stamp on the floor: whole through the blow, gone by its end, s. */
export const STAMP_SECONDS = 0.6;
/** The fall: the foe up for a frame, then the closed stamp, s. */
export const FALL_AT = 0.08;
export const FALL_SECONDS = 0.8;
/** The glint comes the frame after the blow, and plays the blow's time. */
export const GLINT_AT = 0.08;
/** A sweep caught on a guard runs this much of its swing. */
export const CAUGHT = 0.55;
/** The heavy blows' stamp, and Body Blow's bite. */
export const HEAVY = 1.4;
export const HEAVY_BITE = 1.3;
/** The quick blow's lighter stamp. */
export const LIGHT = 0.8;
/** The raised kite, between the bodies, a size up; and the worn kite's off-hand slot, radii. */
const RAISED = 1.25;
const OFF_HAND = { x: 0.82, y: 0.1 };
/** A turn round the body at chest height, seen on the level: half as tall as wide. */
const HAND_FLAT = 0.5;
/** The brow's crescent, px out and in at 1, and how far its lowering reaches toward the hand. */
export const BROW_OUT = 9;
const BROW_IN = 6;
const BROW_LOWER = 0.3;
const BROW_GONE = 0.15;
/** What a strike paints round the foe, and round the Warrior's hand, px. */
const STRIKE_REACH = SWING_REACH + 2 * ACTOR_RADIUS;
/** Across: an edge turned to the side keeps its swing radius, up to `SWING_REACH / SWING_FLAT` (#5652). */
const STRIKE_WIDE = SWING_REACH / SWING_FLAT + 2 * ACTOR_RADIUS;
const HAND_REACH = 2 * ACTOR_RADIUS + 12;

/** The blow's air strength at `age`: whole, then gone by `BLOW_SECONDS`; whole under reduced motion. */
export function blowAlpha(age: number, reducedMotion: boolean): number {
  if (reducedMotion) {
    return 1;
  }
  return 1 - clamp01((age - BLOW_HOLD) / (BLOW_SECONDS - BLOW_HOLD));
}

/** A floor mark's strength at `age` of `seconds`: whole to half way, then gone; whole under reduced motion. */
export function floorAlpha(age: number, seconds: number, reducedMotion: boolean): number {
  if (age >= seconds) {
    return 0;
  }
  return reducedMotion ? 1 : 1 - clamp01((age - seconds / 2) / (seconds / 2));
}

/** The blow's line: the turning point of the swing, the foe's chest, and where the Warrior stands. */
export interface Swing {
  readonly centre: Point;
  readonly chest: Point;
  readonly from: Point;
}

/**
 * The swing onto `hit` from the Warrior's chest; with the Warrior gone, from
 * the side the foe faces, a swing's length off.
 */
export function swingOf(frame: ImpactFrame, hit: ImpactHit): Swing {
  const chest = chestAt(hit.at, hit.tall);
  const feet = frame.casterFeet ?? step(hit.at, hit.facing, SWING_REACH);
  return { centre: swingCentre(chestAt(feet, CASTER_TALL), chest), chest, from: feet };
}

/** A hit's turn, chosen when its blow first painted, and that frame's age; `undefined` turn for none. */
interface KeptTurn {
  readonly age: number;
  readonly turn: number | undefined;
}
/** How many hits' turns are kept, by strike and hit (#5652). */
const TURNS_KEPT = 128;
const turns = new Map<string, KeptTurn>();

/**
 * Where `swing`'s edge of `shape` turns round, held out of the Warrior's and
 * the foe's bar bands (#5652): from the Warrior's side when it must move,
 * else the side the foe faces, else west. None when no turn clears.
 *
 * The turn is chosen once, on the blow's first painted frame, and kept for
 * its life, applied to each frame's live swing: so a body moving through
 * the blow neither costs the search again nor flips the edge across the
 * foe. A frame of the same strike at the same age or earlier, or past the
 * blow, is a fresh blow, and chooses again. A later board may hold it out
 * of `others` too (#5617).
 */
export function edgeCentre(
  frame: ImpactFrame,
  hit: ImpactHit,
  swing: Swing,
  shape: EdgeShape,
  quick: boolean,
  others: readonly BarBody[] = [],
): Point | undefined {
  const key = `${String(frame.seed)}:${String(frame.hits.indexOf(hit))}`;
  const kept = turns.get(key);
  const fresh = kept === undefined || frame.age <= kept.age || frame.age - kept.age > BLOW_SECONDS;
  let turn = kept?.turn;
  if (fresh) {
    const side = Math.sign(swing.from.x - swing.chest.x) || Math.sign(hit.facing.x) || -1;
    const foe = { at: hit.at, tall: hit.tall };
    // Both bands always: where the foe's chest stands in the Warrior's, no fan clears, and the edge is left out.
    const bodies = [
      ...(frame.casterFeet === undefined ? [] : [{ at: frame.casterFeet, tall: CASTER_TALL }]),
      foe,
      ...others,
    ];
    turn = clearingTurn(swing.centre, swing.chest, shape, side, bodies, quick);
    if (turns.size >= TURNS_KEPT) {
      turns.clear();
    }
    turns.set(key, { age: frame.age, turn });
  }
  return turn === undefined ? undefined : turnedCentre(swing.centre, swing.chest, turn);
}

/** The hits a blow lands on: those it struck, and a blocked sweep's fallen foe. */
export function struck(frame: ImpactFrame): ImpactHit[] {
  return frame.hits.filter((hit) => hit.damage > 0 || hit.knocked);
}

/** A blow's own shape: the edge, the bite's size and place, the stamp's weight. */
export interface Blow {
  /** The swing; none for Headbutt, whose blow is the brow. */
  readonly edge: EdgeShape | undefined;
  readonly bite: number;
  readonly stamp: number;
  readonly at?: "low" | "head";
  /** The quick blow's speed lines. */
  readonly quick?: boolean;
  /** A blocked sweep's fan stops at the guard. */
  readonly caught?: boolean;
}

/** A payoff drawn over the blow, on one hit, in its own place. */
export type Payoff = (
  painter: SignaturePainter,
  frame: ImpactFrame,
  hit: ImpactHit,
  swing: Swing,
) => void;

/** The bite's point for `blow` on the foe. */
function biteFor(blow: Blow, hit: ImpactHit, swing: Swing): Point {
  if (blow.at === "head") {
    return biteAt(headAt(hit.at, hit.tall), swing.centre);
  }
  const at = biteAt(swing.chest, swing.centre);
  return blow.at === "low" ? { x: at.x, y: at.y + LOW_DROP } : at;
}

/** The blow's stamp, or its fall when it knocked the foe down. */
export function paintWeight(
  painter: SignaturePainter,
  frame: ImpactFrame,
  hit: ImpactHit,
  k: number,
): void {
  const from = swingOf(frame, hit).from;
  if (hit.knocked) {
    const age = frame.reducedMotion ? 0 : frame.age - FALL_AT;
    const alpha = age < 0 ? 0 : floorAlpha(age, FALL_SECONDS - FALL_AT, frame.reducedMotion);
    if (alpha > 0) {
      paintFall(painter, hit.at, from, frame.seed, alpha);
    }
    return;
  }
  const alpha = floorAlpha(frame.age, STAMP_SECONDS, frame.reducedMotion);
  if (alpha > 0) {
    paintStamp(painter, hit.at, from, k, alpha);
  }
}

/** Everything a strike paints round the foe at `x`, `y`: the swing back toward the Warrior and the stamp. */
export function strikeBounds(x: number, y: number): Box {
  return {
    left: x - STRIKE_WIDE,
    top: y - STRIKE_REACH - ACTOR_RADIUS,
    right: x + STRIKE_WIDE,
    bottom: y + STRIKE_REACH,
  };
}

/** What a strike paints round the Warrior's hand: the glint, the raised kite, the brow. */
export function handBounds(hand: Point): Box {
  return {
    left: hand.x - HAND_REACH,
    top: hand.y - HAND_REACH,
    right: hand.x + HAND_REACH,
    bottom: hand.y + HAND_REACH,
  };
}

/**
 * A blow's whole impact: the edge, the bite and the stamp, and its payoff
 * over them, on every struck hit but those `skip` passes over, the edge
 * held out of the bands of whatever bodies `held` names too (#5617: the
 * Warrior's own fall is struck, and never swung at; the crowd holds it).
 */
export function blowImpact(
  blow: Blow,
  payoff?: Payoff,
  skip?: (frame: ImpactFrame, hit: ImpactHit) => boolean,
  held?: (frame: ImpactFrame, hit: ImpactHit) => readonly BarBody[],
): ImpactArt {
  const landed = (frame: ImpactFrame): ImpactHit[] =>
    skip === undefined ? struck(frame) : struck(frame).filter((hit) => !skip(frame, hit));
  return {
    life: (frame) => (frame.hits.some((hit) => hit.knocked) ? FALL_SECONDS : STAMP_SECONDS),
    paintGround(painter, frame) {
      for (const hit of landed(frame)) {
        paintWeight(painter, frame, hit, blow.stamp);
      }
    },
    paintAir(painter, frame) {
      const alpha = blowAlpha(frame.age, frame.reducedMotion);
      for (const hit of landed(frame)) {
        const swing = swingOf(frame, hit);
        if (alpha > 0) {
          if (blow.edge !== undefined) {
            const caught = blow.caught === true && hit.knocked;
            const edge = caught ? { ...blow.edge, stop: CAUGHT } : blow.edge;
            const centre = edgeCentre(
              frame,
              hit,
              swing,
              edge,
              blow.quick === true,
              held?.(frame, hit),
            );
            if (centre !== undefined) {
              paintEdge(painter, centre, swing.chest, edge, alpha);
              if (blow.quick === true) {
                paintSpeed(painter, centre, swing.chest, alpha);
              }
            }
          }
          paintBite(painter, biteFor(blow, hit, swing), swing.centre, blow.bite, alpha);
        }
        payoff?.(painter, frame, hit, swing);
      }
    },
    bounds: strikeBounds,
    casterBounds: handBounds,
  };
}

/** A blow's signature: its impact, held to the over-body cap. */
function blowSignature(blow: Blow, payoff?: Payoff): SkillSignature {
  return capped({ impact: blowImpact(blow, payoff) });
}

// --- The payoffs ----------------------------------------------------------------------

/** The gash's cut: one lit upper lip, no drops. */
export const GASH: CutShape = {
  stain: 3.4,
  wound: 1.6,
  lips: [{ from: 0, off: [-0.6, -0.8], width: 0.6 }],
  lipAlpha: 0.8,
  drops: 0,
};

/** The wound: the gash down the chest along the blow, lit on its upper lip, when it opened a Deep Wound. */
export const gash: Payoff = (painter, frame, hit, swing) => {
  const alpha = blowAlpha(frame.age, frame.reducedMotion);
  if (!hit.applied.includes("deep-wound") || alpha <= 0) {
    return;
  }
  paintGash(painter, biteAt(swing.chest, swing.centre), along(swing.centre, swing.chest), alpha);
};

/** The gash centred on `at`, the blow along `way`: down the body, bowed along the blow, lit on its upper lip. */
export function paintGash(painter: SignaturePainter, at: Point, way: Point, alpha: number): void {
  const side = turn(way, Math.PI / 2);
  const top = step(step(at, side, -4), { x: 0, y: -1 }, 5);
  const bottom = step(step(at, side, 5), { x: 0, y: 1 }, 4);
  const mid = step(lerpPoint(top, bottom, 0.5), way, 1.5);
  paintCut(painter, [top, mid, bottom], side, way, GASH, alpha);
}

/** A foe's weapon hand toward `toward`, as the study's: on the rim of its chest, a quarter turn off the line. */
export function foeHand(chest: Point, toward: Point): Point {
  return step(chest, level(turn(along(chest, toward), 0.55)), ACTOR_RADIUS + 1);
}

/** A way round the body, seen on the level: flattened as the floor is. */
export function level(way: Point): Point {
  return { x: way.x, y: way.y * HAND_FLAT };
}

/** The parry as drawn: the foe's hand, its blade knocked `wide`, the Warrior's blade `a` to `b` across it, and the `cross`. */
export interface ParryShape {
  readonly hand: Point;
  readonly wide: Point;
  readonly a: Point;
  readonly b: Point;
  readonly cross: Point;
}

/** The parry on `swing`, as A draws it: the foe's blade knocked wide 16 u from its hand, the Warrior's across it at the hand. */
export function parryShape(swing: Swing): ParryShape {
  const hand = foeHand(swing.chest, swing.centre);
  const toward = along(swing.chest, swing.centre);
  const wide = step(hand, level(turn(toward, 1.9)), 16);
  const ours = along(swing.centre, swing.chest);
  const cross = step(hand, ours, -2);
  const slant = turn(ours, 0.35);
  return { hand, wide, a: step(cross, slant, -9), b: step(cross, slant, 9), cross };
}

/** `shape`'s two blades, iron under steel, the Warrior's lit, and A's six-point spark at the cross. */
export function paintParry(painter: SignaturePainter, shape: ParryShape, alpha: number): void {
  const { hand, wide, a, b, cross } = shape;
  stroke(painter, [hand, wide], 3, IRON, alpha);
  stroke(painter, [hand, wide], 1.6, FOE_STEEL, alpha);
  stroke(painter, [a, b], 3, IRON, alpha);
  stroke(painter, [a, b], 1.6, STEEL, alpha);
  stroke(painter, [lerpPoint(a, b, 0.1), lerpPoint(a, b, 0.9)], 0.6, STEEL_EDGE, 0.9 * alpha);
  paintSpark(painter, cross, 5, alpha);
}

/** The parry: two blades crossing at the foe's hand, its own knocked wide, a spark at the cross, when it cut a swing short. */
export const parry: Payoff = (painter, frame, hit, swing) => {
  const alpha = blowAlpha(frame.age, frame.reducedMotion);
  if (!hit.interrupted || alpha <= 0) {
    return;
  }
  paintParry(painter, parryShape(swing), alpha);
};

/** Where the edge's lit arc crosses a ring of `radius` round `feet`: its points, at most two. */
export function notchesOn(swing: Swing, feet: Point, radius: number): Point[] {
  const outer = fanOuter(swing.centre, swing.chest);
  const steps = 180;
  const found: Point[] = [];
  const offArc = (p: Point) => swingRadius(swing.centre, p) - outer;
  let before = offArc({ x: feet.x + radius, y: feet.y });
  for (let index = 1; index <= steps && found.length < 2; index += 1) {
    const angle = (index / steps) * 2 * Math.PI;
    const p = { x: feet.x + Math.cos(angle) * radius, y: feet.y + Math.sin(angle) * radius };
    const now = offArc(p);
    if (now < 0 !== before < 0) {
      found.push(p);
    }
    before = now;
  }
  if (found.length === 2) {
    return found;
  }
  // The arc passes over the ring: the notches go where the blow meets it, either side of the line.
  return [-0.6, 0.6].map((off) => {
    const angle = Math.atan2(swing.from.y - feet.y, swing.from.x - feet.x) + Math.PI + off;
    return { x: feet.x + Math.cos(angle) * radius, y: feet.y + Math.sin(angle) * radius };
  });
}

/** The through: two lit notches on the renderer's brass ring where the edge crosses it, on an enchanted foe. */
const through: Payoff = (painter, frame, hit, swing) => {
  const alpha = blowAlpha(frame.age, frame.reducedMotion);
  if (hit.enchantments < 1 || alpha <= 0) {
    return;
  }
  for (const notch of notchesOn(swing, hit.at, ACTOR_RADIUS + ENCHANT_RING_OFFSET)) {
    const out = along(hit.at, notch);
    stroke(painter, [step(notch, out, -2.5), step(notch, out, 2.5)], 1.8, STEEL_EDGE, alpha);
  }
};

/** The glint: a blue star at the Warrior's hand and two motes into its chest, the frame after, when it took Energy back. */
const glint: Payoff = (painter, frame) => {
  paintGlint(painter, frame);
};

/** The glint's paint, at `frame.caster`: nothing without Energy taken back or with the Warrior gone. */
export function paintGlint(painter: SignaturePainter, frame: ImpactFrame): void {
  const hand = frame.caster;
  const feet = frame.casterFeet;
  if (!frame.energy || hand === undefined || feet === undefined) {
    return;
  }
  const alpha = glintAlpha(frame);
  if (alpha > 0) {
    paintGlintAt(painter, hand, chestAt(feet, CASTER_TALL), alpha);
  }
}

/** The glint's strength at the frame's age: none before `GLINT_AT`, then the blow's; whole under reduced motion. */
export function glintAlpha(frame: ImpactFrame): number {
  const age = frame.reducedMotion ? 0 : frame.age - GLINT_AT;
  return age < 0 ? 0 : blowAlpha(age, frame.reducedMotion);
}

/** The glint's star at `hand` and its two motes toward `chest`, on whichever body got the Energy. */
export function paintGlintAt(
  painter: SignaturePainter,
  hand: Point,
  chest: Point,
  alpha: number,
): void {
  const near = lerpPoint(hand, chest, 0.45);
  const far = lerpPoint(hand, chest, 0.75);
  star(painter, hand, 5, ENERGY, 0.95 * alpha);
  painter.fillStyle(ENERGY, 0.9 * alpha);
  painter.fillCircle(near.x, near.y, 1.5);
  painter.fillStyle(ENERGY, 0.8 * alpha);
  painter.fillCircle(far.x, far.y, 1.1);
}

// --- The brow ---------------------------------------------------------------------------

/** The brow: a steel crescent bowed toward `way` round `at`, gold-rimmed, `k` its size. */
export function paintBrow(
  painter: SignaturePainter,
  at: Point,
  way: Point,
  k: number,
  alpha: number,
): void {
  const facing = Math.atan2(way.y, way.x);
  const outer: Point[] = [];
  const inner: Point[] = [];
  for (let index = 0; index <= 10; index += 1) {
    const angle = facing - 1.1 + (2.2 * index) / 10;
    outer.push({
      x: at.x + Math.cos(angle) * BROW_OUT * k,
      y: at.y + Math.sin(angle) * BROW_OUT * k,
    });
    inner.push({
      x: at.x + Math.cos(angle) * BROW_IN * k,
      y: at.y + Math.sin(angle) * BROW_IN * k,
    });
  }
  const crescent = [...outer, ...inner.slice().reverse()];
  painter.fillStyle(STEEL, alpha);
  painter.fillPoints(crescent, true);
  painter.lineStyle(1.4, IRON, alpha);
  painter.strokePoints(crescent, true);
  stroke(painter, outer.slice(1, 10), 0.7, ELITE_GOLD, alpha);
}

/**
 * Headbutt's cast: the brow over the Warrior's head, lowering toward the hand
 * as the bar fills; it fades when the cast lets go or stops. Held whole and
 * cut at once under reduced motion.
 */
export const BROW_CAST: CastArt = {
  paintGround() {
    // The brow is all over the head.
  },
  paintAir(painter, frame) {
    const head = headAt(frame.feet, CASTER_TALL);
    const { beat } = frame;
    const grown = frame.reducedMotion
      ? 1
      : beat.phase === "stopped"
        ? beat.progress
        : beat.phase === "casting"
          ? beat.progress
          : 1;
    const alpha = browAlpha(frame);
    if (alpha <= 0) {
      return;
    }
    const at = lerpPoint(head, frame.hand, BROW_LOWER * grown);
    const way = along(head, frame.hand);
    paintBrow(painter, step(at, way, 3 * grown), way, 0.8 + 0.2 * grown, alpha);
  },
};

function browAlpha(frame: CastFrame): number {
  const { beat } = frame;
  if (beat.phase === "casting") {
    return 1;
  }
  if (frame.reducedMotion) {
    return 0;
  }
  return 1 - clamp01(beat.since / BROW_GONE);
}

/** Headbutt's butt: the brow against the foe's head, from the Warrior's side. */
const butt: Payoff = (painter, frame, hit, swing) => {
  const alpha = blowAlpha(frame.age, frame.reducedMotion);
  if (alpha <= 0) {
    return;
  }
  const head = headAt(hit.at, hit.tall);
  const toward = along(head, { x: swing.centre.x, y: head.y });
  paintBrow(painter, step(head, toward, BROW_OUT), { x: -toward.x, y: -toward.y }, 1, alpha);
};

// --- Shield Bash ------------------------------------------------------------------------

/** The worn kite's centre: the body's off hand, low at its rim. */
export function kiteOn(frame: { at: Point; tall: number; radius: number }): Point {
  const centreY = frame.at.y - frame.tall * 0.4;
  return { x: frame.at.x + OFF_HAND.x * frame.radius, y: centreY + OFF_HAND.y * frame.radius };
}

/**
 * A stance rider's fall alone (#5485): Bull's Charge's knockdown under the foe
 * it knocked, from the stance's own message. A hit that knocked nothing, or
 * the stance's self-cast, draws nothing.
 */
export const RIDER_FALL: ImpactArt = {
  life: () => FALL_SECONDS,
  paintGround(painter, frame) {
    for (const hit of frame.hits) {
      if (hit.knocked) {
        paintWeight(painter, frame, hit, 2);
      }
    }
  },
  paintAir: none,
  bounds: strikeBounds,
};

/**
 * A stance rider's parry alone (#5490): Dwarven Battle Stance's interrupt at
 * the foe it cut short, from the stance's own message. A foe doing nothing
 * (`interrupt-missed`) makes no hit; the stance's self-cast cuts nothing.
 */
export const RIDER_PARRY: ImpactArt = {
  life: () => BLOW_SECONDS,
  paintGround: none,
  paintAir(painter, frame) {
    for (const hit of frame.hits) {
      parry(painter, frame, hit, swingOf(frame, hit));
    }
  },
  bounds: strikeBounds,
};

/**
 * A stance trigger's glint alone (#5490): Warrior's Endurance's Energy at the
 * Warrior's hand, from the trigger's own message, which hits nobody. At the
 * cap no message comes; the stance's self-cast takes no Energy.
 */
export const TRIGGER_GLINT: ImpactArt = {
  life: () => GLINT_AT + BLOW_SECONDS,
  paintGround: none,
  paintAir: paintGlint,
  bounds: strikeBounds,
  casterBounds: handBounds,
  energyOnly: true,
};

/**
 * Shield Bash's land. Its cast marks the Warrior: the kite raised before it
 * for a beat; with no shield in hand nothing is marked and nothing draws.
 * Its trigger strikes the attacker with `knocked`: the fall under it.
 */
const BASH: ImpactArt = {
  life: (frame) => (frame.hits.some((hit) => hit.knocked) ? FALL_SECONDS : BLOW_SECONDS),
  paintGround(painter, frame) {
    for (const hit of frame.hits) {
      if (hit.knocked) {
        paintWeight(painter, frame, hit, 2);
      }
    }
  },
  paintAir(painter, frame) {
    const alpha = blowAlpha(frame.age, frame.reducedMotion);
    if (alpha <= 0) {
      return;
    }
    for (const hit of frame.hits) {
      if (hit.marked && !hit.knocked) {
        const at = step(
          chestAt(hit.at, hit.tall),
          { x: hit.facing.x, y: hit.facing.y * 0.5 },
          ACTOR_RADIUS + 2,
        );
        paintKite(painter, at, RAISED, alpha);
      }
    }
  },
  bounds: strikeBounds,
  casterBounds: handBounds,
};

/**
 * The guard: a six-point spark on `at` and three splinters off it, fanned
 * round `outward`: up off the kite's face, out along a band place (#5600).
 */
export function paintGuard(
  painter: SignaturePainter,
  at: Point,
  alpha: number,
  outward: Point = { x: 0, y: -1 },
): void {
  paintSpark(painter, at, 6, alpha);
  for (let index = -1; index <= 1; index += 1) {
    const out = turn(outward, index * 0.8);
    stroke(painter, [step(at, out, 5), step(at, out, 10)], 1, STEEL_EDGE, 0.9 * alpha);
  }
}

/** The worn kite's bounds: the off hand, and the guard's splinters off it. */
function kiteBounds(x: number, y: number, tall: number, radius: number): Box {
  const kite = kiteOn({ at: { x, y }, tall, radius });
  const reach = Math.max(KITE_WIDE, KITE_TALL) + 11;
  return {
    left: kite.x - reach,
    top: kite.y - reach,
    right: kite.x + reach,
    bottom: kite.y + reach,
  };
}

/**
 * Shield Bash worn: the kite at the off hand. Its end: on a block, the
 * guard's spark and splinters on the kite as it goes; on running out, the
 * kite fades. Held whole, then cut, under reduced motion.
 */
const KITE_WORN: OnBodyArt = {
  paintUnder() {
    // The kite is in the hand.
  },
  paintOver(painter, frame) {
    paintKite(painter, kiteOn(frame), 1, 1);
  },
  bounds: kiteBounds,
  end: {
    seconds: GUARD_BEAT_SECONDS,
    paint(painter, frame, t) {
      const alpha = frame.reducedMotion ? 1 : 1 - t;
      const kite = kiteOn(frame);
      paintKite(painter, kite, 1, alpha);
      // Its own block may land a beat after the look left (#5451).
      if (brokeOn(frame)) {
        paintGuard(painter, kite, alpha);
      }
    },
  },
};

// --- The eleven --------------------------------------------------------------------------

export const PLAIN: Blow = { edge: {}, bite: 1, stamp: 1 };

/** Power Attack (#5451): the baseline, edge, bite and stamp. */
export const POWER_ATTACK = blowSignature(PLAIN);

/** Bull's Strike (#5451): the blow; on a moving foe, `knocked`, the fall. */
export const BULLS_STRIKE = blowSignature(PLAIN);

/** Protector's Strike (#5451): the quick blow; its bonus on a runner has no data, so no look. */
export const PROTECTORS_STRIKE = blowSignature({
  edge: { short: true },
  bite: 1,
  stamp: LIGHT,
  quick: true,
});

/** Griffon's Sweep (#5451): the fan flat at the knees, diving; blocked, it stops at the guard and the foe falls. */
export const GRIFFONS_SWEEP = blowSignature({
  edge: { low: "dive" },
  bite: 1,
  stamp: 1,
  at: "low",
  caught: true,
});

/** Leviathan's Sweep (#5451): Griffon's twin, rising; the slope is all that tells them apart. */
export const LEVIATHANS_SWEEP = blowSignature({
  edge: { low: "rise" },
  bite: 1,
  stamp: 1,
  at: "low",
  caught: true,
});

/** Magehunter Strike (#5451, elite): the gold hairline in the edge; on an enchanted foe, the through. */
export const MAGEHUNTER_STRIKE = blowSignature(
  { edge: { elite: true }, bite: 1, stamp: 1 },
  through,
);

/** Body Blow (#5451): the heavy blow; on Cracked Armor, the gash. */
export const BODY_BLOW = blowSignature({ edge: {}, bite: HEAVY_BITE, stamp: HEAVY }, gash);

/** Disarm (#5451): the blow; when it cut a swing short, the parry. The disable is the lock layer's. */
export const DISARM = blowSignature(PLAIN, parry);

/** Counterattack (#5451): the blow; on an attacking foe, the glint the frame after. */
export const COUNTERATTACK = blowSignature(PLAIN, glint);

/** Shield Bash (#5451): no cast look; the kite raised, worn, and its guard as it goes. */
export const SHIELD_BASH: SkillSignature = capped({ impact: BASH, onBody: KITE_WORN });

/** Headbutt (#5451, elite): the brow lowering through the cast, then against the foe's head; the price is the Dazed cue. */
export const HEADBUTT: SkillSignature = capped({
  cast: BROW_CAST,
  impact: blowImpact({ edge: undefined, bite: 1, stamp: HEAVY, at: "head" }, butt),
});

export const STEEL_BLOWS_SIGNATURES: SignatureTable = {
  // Strength: the blows (#5451).
  "warrior.power-attack": POWER_ATTACK,
  "warrior.bulls-strike": BULLS_STRIKE,
  "warrior.protectors-strike": PROTECTORS_STRIKE,
  "warrior.griffons-sweep": GRIFFONS_SWEEP,
  "warrior.magehunter-strike": MAGEHUNTER_STRIKE,
  "warrior.body-blow": BODY_BLOW,
  "warrior.leviathans-sweep": LEVIATHANS_SWEEP,
  "warrior.disarm": DISARM,
  "warrior.counterattack": COUNTERATTACK,
  "warrior.shield-bash": SHIELD_BASH,
  "warrior.headbutt": HEADBUTT,
  // Strength: the shouts and the breath (#5503).
  "warrior.flourish": { impact: TRIGGER_GLINT },
};
