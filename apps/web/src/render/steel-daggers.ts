/**
 * The Assassin's board A, the chain (#5691, epic #5273): the seven leads,
 * Jagged Strike, Leaping Mantis Sting, Golden Lotus Strike, Black Mantis
 * Thrust, Golden Fox Strike, Disrupting Stab and Desperate Strike, as the
 * asset-designer's study draws them (docs/art/5273-steel-daggers-study.md,
 * #5680). 1A2 adds the six answers here.
 *
 * One idea across all seven: a lead reads as an opening. A short straight
 * thrust from the main hand to the landing, its cast shadow dropped flat
 * under it in the figure's own charcoal, and a notch cut in the foe's rim
 * where the dagger went in, beside the renderer's gold star. Nothing stays
 * in the body; nothing is held past the strike.
 *
 * The landing is A's chest point turned about the foe until it lies in no
 * bar band, chosen once per strike; when neither way clears, nothing of
 * ours is drawn. The blade swings about the landing to keep its hilt and
 * blur out of the bands, and what still enters one is cut where it would.
 * The payoffs are borrowed: A's glint, 1M1's clamped parry and E's crit
 * flash. Keyed on `skillId` only; no amount drives a look.
 */

import { getSkill } from "@vibewars/game-core";
import { ACTOR_RADIUS } from "./arena-snapshot.js";
import { ASSASSIN_TONES } from "./character/definitions/assassin.js";
import { AIR_CAP, capped, clamp01 } from "./fire-signatures.js";
import type {
  ImpactArt,
  ImpactFrame,
  ImpactHit,
  Point,
  SignaturePainter,
  SkillSignature,
} from "./skill-signatures.js";
import { blowAlpha, handBounds, level, paintGlint, strikeBounds, swingOf } from "./steel-blows.js";
import { clampedParry } from "./steel-brawl.js";
import { bandsOf } from "./steel-hammers.js";
import { MARK_UNDER, paintCritFlash } from "./steel-sweeps.js";
import { MOTION } from "./steel-swords.js";
import {
  along,
  type BarBody,
  CASTER_TALL,
  chestAt,
  IRON,
  lerpPoint,
  overBandAt,
  STEEL,
  STEEL_EDGE,
  step,
  stroke,
  turn,
} from "./steel-vocab.js";

// --- The dagger's measures --------------------------------------------------------------

/** The shadow's charcoal: the Assassin's own cloth (`ASSASSIN_TONES.cloth`), as 0xRRGGBB. */
export const SHADOW = Number.parseInt(ASSASSIN_TONES.cloth.slice(1), 16);
/** The blade, u: half of A's sword. */
export const BLADE = 9;
/** The main hand's side off the line to the foe, rad (A's `hand`); the off hand's (A's `offHand`). */
export const MAIN_HAND = 0.55;
export const OFF_HAND = -0.75;
/** The thrust and the opening whole, s, then faded by `AIR_CAP`, so the cap cuts nothing. */
export const WHOLE_SECONDS = 0.4;

/** The landing: r-3 in from the rim toward the Assassin, 3 u up; its turn's step and most steps either way. */
const LANDING_IN = 3;
const LANDING_UP = 3;
const TURN_STEP = 0.1;
const TURN_STEPS = 22;
/** How far round the landing the bands are kept off, u. */
const LANDING_REACH = 1.5;
/** The blade's swing about the landing: most steps; the tail behind the hilt it keeps clear, u. */
const SWING_STEPS = 20;
const TAIL = 13;
/** How far round the hilt and the blade, the tail, the blur and the shadow the bands are kept off, u. */
const HILT_REACH = 1.6;
const TAIL_REACH = 1;
const BLUR_REACH = 0.6;
const SHADOW_REACH = 1.4;
/** How many pieces a cut line is sampled along. */
const REACH_PIECES = 24;
/** The blade drawn over this share shown, the guard over this. */
const BLADE_SHOWN = 0.08;
const GUARD_SHOWN = 0.3;
/** The guard: half across, its width, and how far in from the hilt, u. */
const GUARD_HALF = 2.2;
const GUARD_WIDE = 1.4;
const GUARD_IN = 1.4;
/** The blur's three strokes: side offset, length, u, and share of the blur's alpha. */
const BLUR = [
  { off: 0, length: 12, share: 1 },
  { off: 1.6, length: 8.5, share: 0.7 },
  { off: -1.6, length: 8.5, share: 0.7 },
] as const;
const BLUR_BACK = 1;
const BLUR_WIDE = 0.9;
const BLUR_LEAST = 1;
/** The shadow: its drop down the screen, how far behind the hand it starts, its half width at the far end, u. */
const SHADOW_DROP = 2.8;
const SHADOW_BEHIND = 3;
const SHADOW_SWUNG = BLADE + 12;
const SHADOW_HALF = 1.8;
const SHADOW_LEAST = 1.5;
/** The notch: its mouth out and half across, its bottom in, u. */
const NOTCH_OUT = 3;
const NOTCH_HALF = 2.7;
const NOTCH_IN = 1.8;

// --- The hand and the landing -----------------------------------------------------------

/**
 * A hand of the Assassin at `caster` (the frame's hand-height point) toward
 * `way`, A's hand rule: `side` rad off the line, flattened as the floor is,
 * on the rim, r+1 off. `MAIN_HAND` for a lead; 1A2's answers `OFF_HAND`.
 */
export function handOf(caster: Point, way: Point, side: number): Point {
  return step(caster, level(turn(way, side)), ACTOR_RADIUS + 1);
}

/** The hand a skill's thrust comes from, by its chain role: the role, not the pose, picks the hand. */
export function sideOf(skillId: string): number {
  return getSkill(skillId)?.attack?.chain?.role === "off-hand" ? OFF_HAND : MAIN_HAND;
}

/** Whether `p`, grown by `reach`, lies over any of `bodies`' r+8 line within its column. */
export function inBands(p: Point, bodies: readonly BarBody[], reach = 0): boolean {
  // Asked for every sampled point of a shot, every frame: no array or point is allocated here (#5756).
  const y = p.y - reach;
  for (const body of bodies) {
    if (
      overBandAt(p.x, y, body) ||
      (reach !== 0 && (overBandAt(p.x - reach, y, body) || overBandAt(p.x + reach, y, body)))
    ) {
      return true;
    }
  }
  return false;
}

/** The farthest point from `from` toward `to` before a band, sampled; `from` when the first step is in one. */
function reach(from: Point, to: Point, bodies: readonly BarBody[], grown: number): Point {
  let last = from;
  for (let index = 1; index <= REACH_PIECES; index += 1) {
    const p = lerpPoint(from, to, index / REACH_PIECES);
    if (inBands(p, bodies, grown)) {
      break;
    }
    last = p;
  }
  return last;
}

/** Where a dagger meets the foe: the point, and its angle about the foe's centre. */
export interface Landing {
  readonly at: Point;
  readonly angle: number;
}

/** The landing point at `angle` about `centre`. */
function landingAt(centre: Point, angle: number): Point {
  const out = ACTOR_RADIUS - LANDING_IN;
  return { x: centre.x + Math.cos(angle) * out, y: centre.y + Math.sin(angle) * out - LANDING_UP };
}

/** The angle from the foe's centre toward where the Assassin stands (or, gone, where a swing would come from). */
function towardAngle(frame: ImpactFrame, hit: ImpactHit): number {
  const way = along(chestAt(hit.at, hit.tall), chestAt(swingOf(frame, hit).from, CASTER_TALL));
  return Math.atan2(way.y, way.x);
}

/**
 * The turn, rad, that clears the landing of every band: the shorter way of
 * the two, a tie the -0.1 way, at most 2.2 rad; none if neither clears.
 */
export function landingTurn(frame: ImpactFrame, hit: ImpactHit): number | undefined {
  const centre = chestAt(hit.at, hit.tall);
  const from = towardAngle(frame, hit);
  const bodies = bandsOf(frame);
  const steps = (sign: number): number => {
    for (let index = 0; index <= TURN_STEPS; index += 1) {
      const p = landingAt(centre, from + sign * TURN_STEP * index);
      if (!inBands(p, bodies, LANDING_REACH)) {
        return index;
      }
    }
    return Infinity;
  };
  const right = steps(-1);
  const left = steps(1);
  const least = Math.min(right, left);
  if (least === Infinity) {
    return undefined;
  }
  return least === 0 ? 0 : (right <= left ? -TURN_STEP : TURN_STEP) * least;
}

/** A hit's turn, chosen on the strike's first painted frame, and that frame's age; `undefined` turn for none. */
interface KeptTurn {
  readonly age: number;
  readonly turn: number | undefined;
}
/** How many hits' turns are kept, by strike and hit. */
const TURNS_KEPT = 128;
const turns = new Map<string, KeptTurn>();

/**
 * The landing on `hit`, its turn chosen once, on the strike's first painted
 * frame, and kept for its life, applied to each frame's live bodies. A frame
 * of the same strike at the same age or earlier, or past its life, is a
 * fresh strike and chooses again. None when no turn clears, nor when the
 * kept one lies in a band of bodies that moved since it was chosen.
 */
export function landingOf(frame: ImpactFrame, hit: ImpactHit): Landing | undefined {
  const key = `${String(frame.seed)}:${String(frame.hits.indexOf(hit))}`;
  const kept = turns.get(key);
  const fresh = kept === undefined || frame.age <= kept.age || frame.age - kept.age > AIR_CAP;
  let chosen = kept?.turn;
  if (fresh) {
    chosen = landingTurn(frame, hit);
    if (turns.size >= TURNS_KEPT) {
      turns.clear();
    }
    turns.set(key, { age: frame.age, turn: chosen });
  }
  if (chosen === undefined) {
    return undefined;
  }
  const angle = towardAngle(frame, hit) + chosen;
  const at = landingAt(chestAt(hit.at, hit.tall), angle);
  return inBands(at, bandsOf(frame), LANDING_REACH) ? undefined : { at, angle };
}

// --- The thrust -------------------------------------------------------------------------

/** The thrust's line: the hand, the blade's way, how far it swung, rad, the hilt as cut, and the share shown. */
export interface Thrust {
  readonly hand: Point;
  readonly tip: Point;
  readonly way: Point;
  readonly swung: number;
  readonly hilt: Point;
  readonly shown: number;
}

/**
 * The blade's line from `hand` to `land`: along the line from the hand,
 * swung about the landing toward its inward normal in 0.1 rad steps, up to
 * 2 rad, until the hilt, the blade's middle and the tail behind it clear
 * every band; else the line kept. The hilt then cut where it would enter one.
 */
export function thrustOf(hand: Point, land: Landing, bodies: readonly BarBody[]): Thrust {
  const tip = land.at;
  const clear = (way: Point): boolean => {
    const hilt = step(tip, way, -BLADE);
    const tail = step(hilt, way, -TAIL);
    return (
      !inBands(hilt, bodies, HILT_REACH) &&
      !inBands(lerpPoint(tip, hilt, 0.5), bodies, HILT_REACH) &&
      !inBands(tail, bodies, TAIL_REACH) &&
      !inBands(lerpPoint(hilt, tail, 0.5), bodies, TAIL_REACH)
    );
  };
  let way = along(hand, tip);
  let swung = 0;
  if (!clear(way)) {
    const from = Math.atan2(way.y, way.x);
    let delta = land.angle + Math.PI - from;
    while (delta > Math.PI) {
      delta -= 2 * Math.PI;
    }
    while (delta < -Math.PI) {
      delta += 2 * Math.PI;
    }
    const by = TURN_STEP * (Math.sign(delta) || 1);
    for (let index = 1; index <= SWING_STEPS; index += 1) {
      const tried = { x: Math.cos(from + by * index), y: Math.sin(from + by * index) };
      if (clear(tried)) {
        way = tried;
        swung = Math.abs(by * index);
        break;
      }
    }
  }
  const hilt = reach(tip, step(tip, way, -BLADE), bodies, HILT_REACH);
  return { hand, tip, way, swung, hilt, shown: Math.hypot(tip.x - hilt.x, tip.y - hilt.y) / BLADE };
}

/** The thrust's strength at `age`: whole for `WHOLE_SECONDS`, then gone by `AIR_CAP`; whole under reduced motion. */
export function thrustAlpha(age: number, reducedMotion: boolean): number {
  if (reducedMotion) {
    return 1;
  }
  return 1 - clamp01((age - WHOLE_SECONDS) / (AIR_CAP - WHOLE_SECONDS));
}

/**
 * The shadow's strength: the thrust's. Under reduced motion it is ground art,
 * not capped, so it holds whole to `AIR_CAP` and is then gone: a fade would
 * be motion, and every still must read the same throughout (#5279).
 */
export function shadowAlpha(age: number, reducedMotion: boolean): number {
  if (reducedMotion) {
    return age < AIR_CAP ? 1 : 0;
  }
  return thrustAlpha(age, false);
}

/**
 * The blade, its tip at the landing, and three blur strokes behind its
 * hilt, fading over the whole (`k` 0..1), each cut at the band. The blade
 * only over a twelfth shown, the guard only over a third; the guard left
 * out where an end of it would lie in a band.
 */
export function paintThrust(
  painter: SignaturePainter,
  thrust: Thrust,
  bodies: readonly BarBody[],
  k: number,
  alpha: number,
): void {
  const { tip, way, hilt, shown } = thrust;
  const side = turn(way, Math.PI / 2);
  const blur = 0.85 * (1 - 0.6 * k) * alpha;
  for (const piece of BLUR) {
    const from = step(step(hilt, side, piece.off), way, -BLUR_BACK);
    const length = piece.length * (0.6 + 0.4 * shown);
    const to = reach(from, step(from, way, -length), bodies, BLUR_REACH);
    if (
      Math.hypot(to.x - from.x, to.y - from.y) > BLUR_LEAST &&
      !inBands(from, bodies, BLUR_REACH)
    ) {
      stroke(painter, [from, to], BLUR_WIDE, MOTION, blur * piece.share);
    }
  }
  if (shown <= BLADE_SHOWN) {
    return;
  }
  stroke(painter, [hilt, tip], 3, IRON, alpha);
  stroke(painter, [hilt, tip], 1.7, STEEL, alpha);
  const back = [step(step(hilt, way, 1), side, -0.45), step(step(tip, way, -0.8), side, -0.3)];
  stroke(painter, back, 0.55, STEEL_EDGE, 0.95 * alpha);
  const guard = step(hilt, way, GUARD_IN);
  const ends = [step(guard, side, GUARD_HALF), step(guard, side, -GUARD_HALF)];
  if (shown > GUARD_SHOWN && !ends.some((p) => inBands(p, bodies, GUARD_WIDE / 2))) {
    stroke(painter, ends, GUARD_WIDE, IRON, alpha);
  }
}

/**
 * The shadow: the blade and its travel, from the landing back to 3 u behind
 * the hand (or, swung, `BLADE + 12` back along the blade), flattened about
 * the tip and dropped 2.8 u down the screen: one hard wedge in the cloth's
 * charcoal with A's edge for a rim, cut at the band, dropped under 1.5 u.
 */
export function paintShadow(
  painter: SignaturePainter,
  thrust: Thrust,
  bodies: readonly BarBody[],
  alpha: number,
): void {
  const { tip, way, hand } = thrust;
  const flat = (p: Point): Point => ({ x: p.x, y: tip.y + (p.y - tip.y) * 0.5 + SHADOW_DROP });
  const near = flat(tip);
  const far = flat(
    thrust.swung > 0 ? step(tip, way, -SHADOW_SWUNG) : step(hand, way, -SHADOW_BEHIND),
  );
  const end = reach(near, far, bodies, SHADOW_REACH);
  const length = Math.hypot(end.x - near.x, end.y - near.y);
  if (length <= SHADOW_LEAST) {
    return;
  }
  const whole = Math.hypot(far.x - near.x, far.y - near.y);
  const half = Math.min(1, length / whole) * SHADOW_HALF;
  const across = turn(along(near, end), Math.PI / 2);
  const wedge = [near, step(end, across, half), step(end, across, -half)];
  if (wedge.some((p) => inBands(p, bodies))) {
    return;
  }
  painter.fillStyle(SHADOW, 0.96 * alpha);
  painter.fillPoints(wedge, true);
  painter.lineStyle(0.45, STEEL_EDGE, 0.85 * alpha);
  painter.strokePoints(wedge, true);
}

// --- The opening ------------------------------------------------------------------------

/** The notch at `land`: its mouth corners out on the rim and its bottom in the body. */
export function notchOf(land: Landing): readonly [Point, Point, Point] {
  const out = { x: Math.cos(land.angle), y: Math.sin(land.angle) };
  const side = turn(out, Math.PI / 2);
  const mouth = step(land.at, out, NOTCH_OUT);
  return [
    step(mouth, side, NOTCH_HALF),
    step(mouth, side, -NOTCH_HALF),
    step(land.at, out, -NOTCH_IN),
  ];
}

/**
 * The opening: the notch cut where the dagger went in, charcoal with an iron
 * outline, both lips lit in A's edge. The gold star beside it is the
 * renderer's. Left out where a corner would lie in a band.
 */
export function paintOpening(
  painter: SignaturePainter,
  land: Landing,
  bodies: readonly BarBody[],
  alpha: number,
): void {
  const notch = notchOf(land);
  if (notch.some((p) => inBands(p, bodies))) {
    return;
  }
  const [left, right, deep] = notch;
  painter.fillStyle(SHADOW, alpha);
  painter.fillPoints(notch, true);
  painter.lineStyle(0.5, IRON, alpha);
  painter.strokePoints(notch, true);
  stroke(painter, [left, deep], 0.7, STEEL_EDGE, 0.95 * alpha);
  stroke(painter, [right, deep], 0.7, STEEL_EDGE, 0.95 * alpha);
}

// --- The payoffs ------------------------------------------------------------------------

/** What a lead adds over its opening, on one struck hit. */
export type LeadPayoff = (
  painter: SignaturePainter,
  frame: ImpactFrame,
  hit: ImpactHit,
  land: Landing,
) => void;

/** How many points round a mark are tried against the bands. */
const MARK_POINTS = 12;

/** Whether any point of a disc of `radius` round `at` lies in a band. */
function discInBands(at: Point, radius: number, bodies: readonly BarBody[]): boolean {
  for (let index = 0; index < MARK_POINTS; index += 1) {
    const angle = (index * 2 * Math.PI) / MARK_POINTS;
    if (
      inBands({ x: at.x + Math.cos(angle) * radius, y: at.y + Math.sin(angle) * radius }, bodies)
    ) {
      return true;
    }
  }
  return false;
}

/** E's crit flash at the landing, weight 1, on a critted hit; left out where its under-star would reach a band. */
const critFlash: LeadPayoff = (painter, frame, hit, land) => {
  const alpha = blowAlpha(frame.age, frame.reducedMotion);
  if (!hit.critical || alpha <= 0 || discInBands(land.at, MARK_UNDER, bandsOf(frame))) {
    return;
  }
  paintCritFlash(painter, land.at, 1, alpha);
};

/** 1M1's clamped parry at the foe's hand, when the stab cut a skill short. */
const parry: LeadPayoff = (painter, frame, hit) => {
  clampedParry(painter, frame, hit, swingOf(frame, hit));
};

/** How far round the Assassin's hand the glint reaches, u: A's star. */
const GLINT_REACH = 5;

/** A's glint at the Assassin's hand, once per strike, when it took Energy; left out where it would reach a band. */
function glintOn(painter: SignaturePainter, frame: ImpactFrame): void {
  if (frame.caster !== undefined && !discInBands(frame.caster, GLINT_REACH, bandsOf(frame))) {
    paintGlint(painter, frame);
  }
}

// --- The lead ---------------------------------------------------------------------------

/** The hits a lead struck: a blocked or missed lead sends no damage, and has none. */
function struckHits(frame: ImpactFrame): ImpactHit[] {
  return frame.hits.filter((hit) => hit.damage > 0);
}

/** The thrust onto `hit` from the hand on `side`, when the Assassin is on the frame and the landing clears. */
function thrustOn(
  frame: ImpactFrame,
  hit: ImpactHit,
  land: Landing,
  side: number,
): Thrust | undefined {
  if (frame.caster === undefined || frame.casterFeet === undefined) {
    return undefined;
  }
  const hand = handOf(frame.caster, along(frame.casterFeet, hit.at), side);
  return thrustOf(hand, land, bandsOf(frame));
}

/**
 * A lead's impact: on every struck hit whose landing clears, the shadow on
 * the floor, the thrust and the opening over it, then the crit flash and
 * the skill's own payoff; Golden Lotus's glint once at the hand. With the
 * Assassin gone, only what the hit gives: the opening and the payoffs.
 */
function leadImpact(side: number, payoff?: LeadPayoff, glint = false): ImpactArt {
  return {
    life: () => AIR_CAP,
    paintGround(painter, frame) {
      const alpha = shadowAlpha(frame.age, frame.reducedMotion);
      if (alpha <= 0) {
        return;
      }
      for (const hit of struckHits(frame)) {
        const land = landingOf(frame, hit);
        const thrust = land === undefined ? undefined : thrustOn(frame, hit, land, side);
        if (thrust !== undefined) {
          paintShadow(painter, thrust, bandsOf(frame), alpha);
        }
      }
    },
    paintAir(painter, frame) {
      const alpha = thrustAlpha(frame.age, frame.reducedMotion);
      if (alpha <= 0) {
        return;
      }
      const bodies = bandsOf(frame);
      const k = frame.reducedMotion ? 0 : clamp01(frame.age / WHOLE_SECONDS);
      for (const hit of struckHits(frame)) {
        const land = landingOf(frame, hit);
        if (land === undefined) {
          continue;
        }
        const thrust = thrustOn(frame, hit, land, side);
        if (thrust !== undefined) {
          paintThrust(painter, thrust, bodies, k, alpha);
        }
        paintOpening(painter, land, bodies, alpha);
        critFlash(painter, frame, hit, land);
        payoff?.(painter, frame, hit, land);
      }
      if (glint && struckHits(frame).length > 0) {
        glintOn(painter, frame);
      }
    },
    bounds: strikeBounds,
    casterBounds: handBounds,
  };
}

/** A lead's signature, its hand picked by `skillId`'s chain role. */
function lead(skillId: string, payoff?: LeadPayoff, glint = false): SkillSignature {
  return capped({ impact: leadImpact(sideOf(skillId), payoff, glint) });
}

// --- The seven --------------------------------------------------------------------------

/** Jagged Strike (#5691): the lead; the Bleeding drop is the renderer's. */
export const JAGGED_STRIKE = lead("assassin.jagged-strike");

/** Leaping Mantis Sting (#5691): the lead; the Crippled dust is the renderer's. */
export const LEAPING_MANTIS_STING = lead("assassin.leaping-mantis-sting");

/** Golden Lotus Strike (#5691): the lead, and A's glint when it took Energy. */
export const GOLDEN_LOTUS_STRIKE = lead("assassin.golden-lotus-strike", undefined, true);

/** Black Mantis Thrust (#5691): the lead; the wind-up is the renderer's bar and pose. */
export const BLACK_MANTIS_THRUST = lead("assassin.black-mantis-thrust");

/** Golden Fox Strike (#5691): the lead; unblockable has no tell. */
export const GOLDEN_FOX_STRIKE = lead("assassin.golden-fox-strike");

/** Disrupting Stab (#5691): the lead, and 1M1's clamped parry when it cut; the disable is the lock layer's. */
export const DISRUPTING_STAB = lead("assassin.disrupting-stab", parry);

/** Desperate Strike (#5691): the lead; the Health bonus has no tell. */
export const DESPERATE_STRIKE = lead("assassin.desperate-strike");
