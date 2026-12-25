/**
 * The Assassin's board A, the chain (epic #5273): the seven leads (#5691),
 * Jagged Strike, Leaping Mantis Sting, Golden Lotus Strike, Black Mantis
 * Thrust, Golden Fox Strike, Disrupting Stab and Desperate Strike, as the
 * asset-designer's study draws them (docs/art/5273-steel-daggers-study.md,
 * #5680), and the six answers (#5851), Fox Fangs, Wild Strike, Jungle
 * Strike, Golden Fang Strike, Lotus Strike and Temple Strike; then board
 * B's six duals (#5852), Death Blossom, Horns of the Ox, Trampling Ox,
 * Exhausting Assault, Nine Tail Strike and Blades of Steel
 * (docs/art/5273-steel-duals-study.md, #5690), and its two elites (#5883),
 * Fox's Promise and Flashing Blades; then board C's off-hands out of order
 * (docs/art/5273-steel-offhands-study.md, #5855), the first four (#5884),
 * Falling Spider, Falling Lotus Strike, Black Spider Strike and Repeating
 * Strike, and the last three (#5893), Golden Phoenix Strike, Moebius Strike
 * and Golden Skull Strike; then Critical Strikes' board D, its six dagger
 * attacks (docs/art/5273-steel-crits-study.md, #5918; D1, #5930), Black Lotus
 * Strike, Unsuspecting Strike, Malicious Strike, Twisting Fangs, Critical
 * Strike and Shattering Assault.
 *
 * One idea across the board: a lead reads as an opening, an off-hand as
 * the answer to it. A short straight
 * thrust from the main hand to the landing, its cast shadow dropped flat
 * under it in the figure's own charcoal, and a notch cut in the foe's rim
 * where the dagger went in, beside the renderer's gold star. Nothing stays
 * in the body; nothing is held past the strike.
 *
 * An answer is the same thrust from the off hand to the same landing, its
 * notch closed by a steel latch laid level across the mouth. It landed, so
 * the server found this Assassin's lead mark on the foe: the hit alone
 * proves it, and nothing drawn points back at the lead's message. Jungle
 * Strike throws the shadow wide, a spoke to each foe it splashed; Temple
 * Strike, the elite, wears A's gold along the blade's back and the latch.
 *
 * A dual spends what the answer closed: both blades at once, one from each
 * hand, meeting at that one landing, with no notch and no latch. The skill
 * throws both, so both are always drawn; a second gold star past the
 * renderer's says both landed. Death Blossom throws the spokes to every foe
 * it splashed, the two Oxen's knockdown is A's fall under the lying foe.
 *
 * The elites are worn, and the gold goes on their marks. Fox's Promise is the
 * pledge: the rest daggers' own shadows at the hips, cut in two when her own
 * attack fails, plainly fading otherwise. Flashing Blades stands two blades up
 * on the stance band, J's flare on a block, and its counter is a lead's thrust
 * onto an attacker the blade reaches; past that, nothing of ours.
 *
 * An off-hand out of order was let in by something other than a lead, so it
 * lays the bolt: the answer's latch on an uncut rim. An iron eye on the
 * bolt's up-screen end says the foe's hex let it in. The two Fallings stoop:
 * the thrust comes down on the lying foe's near side, slid toward the
 * Assassin clear of the bands, and the bolt lies level on the body. The hit
 * proves the foe was down, or hexed; nothing here reads its pose or its
 * statuses. The eye on the down-screen end is her own enchantment's: always
 * on Golden Phoenix Strike, which throws the spokes too, and on Golden Skull
 * Strike only when its Daze landed. Moebius Strike follows a dual, so it has
 * no eye; it and Golden Skull Strike wear the gold.
 *
 * Critical Strikes' six are the same leads and duals, and a critical goes all
 * the way in: the run-through, the blade's shadow come out on the far side of
 * the foe. A dual's one flag does not say which blade crit, so it has one
 * sliver between the two; Critical Strike, sure of both, forks. Malicious
 * Strike has no chain, so it is the thrust on an uncut rim.
 *
 * The landing is A's chest point turned about the foe until it lies in no
 * bar band, chosen once per strike; when neither way clears, nothing of
 * ours is drawn. The blade swings about the landing to keep its hilt and
 * blur out of the bands, and what still enters one is cut where it would.
 * The payoffs are borrowed: A's glint and fall, K's clamp on it, 1M1's
 * clamped parry, E's crit flash and breaker, D's opener, the venoms' smear
 * and the payoffs' return. Keyed on `skillId` only; no amount drives a look.
 */

import { getSkill } from "@vibewars/game-core";
import { ACTOR_RADIUS } from "./arena-snapshot.js";
import { ATTACK_STAR_COLOUR } from "./body-impacts.js";
import { ASSASSIN_TONES } from "./character/definitions/assassin.js";
import { STANCE_BAND_OFFSET } from "./body-rings.js";
import type { Box } from "./graphics-cull.js";
import { GUARD_BEAT_SECONDS } from "./guard-beats.js";
import { AIR_CAP, capped, clamp01, none } from "./signature-kit.js";
import type {
  ImpactArt,
  ImpactFrame,
  ImpactHit,
  OnBodyArt,
  OnBodyFrame,
  Point,
  SignaturePainter,
  SignatureTable,
  SkillSignature,
} from "./skill-signatures.js";
import { OPENER_BACK, OPENER_ON, openerAlpha, paintOpener } from "./steel-axe.js";
import { STRIKE_SECONDS } from "./steel-arrows.js";
import { paintFlare, PLACES, placeAt } from "./steel-blocks.js";
import {
  blowAlpha,
  FALL_SECONDS,
  handBounds,
  level,
  paintGlint,
  strikeBounds,
  swingOf,
} from "./steel-blows.js";
import { clampedParry } from "./steel-brawl.js";
import { paintClampedFall } from "./steel-footing.js";
import { bandsOf } from "./steel-hammers.js";
import { RETURN_STAR, returned } from "./steel-payoffs.js";
import { fadeOver, progressOf } from "./steel-preparations.js";
import { STAR_STEP } from "./steel-scythes.js";
import { FADE_SECONDS } from "./steel-stances.js";
import { heldStance, MARK_UNDER, paintBreaker, paintCritFlash, throwOf } from "./steel-sweeps.js";
import { MOTION, OPENER_DROPS, OPENER_REACH } from "./steel-swords.js";
import { paintSmear } from "./steel-venoms.js";
import {
  along,
  type BarBody,
  CASTER_TALL,
  chestAt,
  ELITE_GOLD,
  IRON,
  lerpPoint,
  lineY,
  overBandAt,
  SPARK,
  star,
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
export const HILT_REACH = 1.6;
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
export const GUARD_WIDE = 1.4;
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
/** The latch: half its length across the mouth, how far round it the bands are kept off (half its iron), its least length, u. */
const LATCH_HALF = 4.2;
const LATCH_REACH = 1.3;
const LATCH_LEAST = 3;
/** The latch's lit line, in from its ends, and the elite's gold line, out from it, u. */
const LATCH_LIT_IN = 0.8;
const LATCH_GOLD_OUT = 1.1;
/** The bolt's eye, u: its ring's radius, its iron and lit line, and how far it reaches from its centre. */
const EYE_RADIUS = 1.4;
const EYE_IRON = 1.1;
const EYE_LIT = 0.35;
const EYE_REACH = 1.95;
/** Ends whose heights differ by less than this lie level, u. */
const EYE_LEVEL = 0.01;
/** The stoop's landing, u: under the lying foe's feet and in toward the Assassin, and its slide's step and most. */
const STOOP_DOWN = 5;
const STOOP_IN = 9;
const STOOP_SLIDE_STEP = 0.2;
const STOOP_SLIDE_MAX = 4;
/** How far aside of the hand the return may stand to clear the bands, and its step, u. */
const RETURN_ASIDE_MAX = 8;
const RETURN_ASIDE_STEP = 0.5;
/** How far the venoms' smear reaches either side of its run, u: its drip and the drip's dark rim. */
const SMEAR_REACH = 2.3;
/** A spoke: its half width at the foe and at the neighbour, how far round it the bands are kept off, its least length, u. */
const SPOKE_NEAR = 3;
const SPOKE_FAR = 1.5;
const SPOKE_REACH = 1;
const SPOKE_LEAST = 2;
/** The renderer's star out along the landing's normal, the second star's radius, and how far round one the bands are kept off, u. */
const STAR_AT = 4.2;
const STAR_RADIUS = 2.6;
const STAR_REACH = 1;
/** The run-through: from and to past the foe's rim, its half width at the foe, the least left worth drawing, u. */
const RUN_FROM = 1;
const RUN_TO = 8;
const RUN_HALF = 2.8;
const RUN_LEAST = 2.5;
/** Its rim, wider than the shadow's: on the dark floors the rim is what shows. */
const RUN_RIM = 0.6;
const RUN_LIT = 0.95;
/** How long it takes to come out, s. */
const RUN_SECONDS = 0.08;
/** A splashed neighbour's star: in from its rim toward the foe, up, and its radius, u. */
const SMALL_IN = 2;
const SMALL_UP = 2;
const SMALL_RADIUS = 1.8;

// --- The hand and the landing -----------------------------------------------------------

/**
 * A hand of the Assassin at `caster` (the frame's hand-height point) toward
 * `way`, A's hand rule: `side` rad off the line, flattened as the floor is,
 * on the rim, r+1 off. `MAIN_HAND` for a lead, `OFF_HAND` for an answer, both for a dual.
 */
export function handOf(caster: Point, way: Point, side: number): Point {
  return step(caster, level(turn(way, side)), ACTOR_RADIUS + 1);
}

/** The hands a skill's thrusts come from, by its chain role: the role, not the pose, picks them. */
export function handsOf(skillId: string): readonly number[] {
  switch (getSkill(skillId)?.attack?.chain?.role) {
    case "dual":
      return [MAIN_HAND, OFF_HAND];
    case "off-hand":
      return [OFF_HAND];
    default:
      return [MAIN_HAND];
  }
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
export function reach(from: Point, to: Point, bodies: readonly BarBody[], grown: number): Point {
  let last = from;
  for (let index = 1; index <= REACH_PIECES; index += 1) {
    const p = index === REACH_PIECES ? to : lerpPoint(from, to, index / REACH_PIECES);
    if (inBands(p, bodies, grown)) {
      break;
    }
    last = p;
  }
  return last;
}

/** Where a dagger meets the foe: the point, its angle about the foe's centre, and whether its mark lies level there. */
export interface Landing {
  readonly at: Point;
  readonly angle: number;
  readonly flat?: boolean;
}

/** The landing point at `angle` about `centre`. */
export function landingAt(centre: Point, angle: number): Point {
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
 * `hit`'s turn, chosen once, on the strike's first painted frame, and kept
 * for its life, the fall's. A frame of the same strike at the same age or
 * earlier, or past its life, is a fresh strike and chooses again.
 */
function turnOf(frame: ImpactFrame, hit: ImpactHit): number | undefined {
  const key = `${String(frame.seed)}:${String(frame.hits.indexOf(hit))}`;
  const kept = turns.get(key);
  const fresh = kept === undefined || frame.age <= kept.age || frame.age - kept.age > FALL_SECONDS;
  let chosen = kept?.turn;
  if (fresh) {
    chosen = landingTurn(frame, hit);
    if (turns.size >= TURNS_KEPT) {
      turns.clear();
    }
    turns.set(key, { age: frame.age, turn: chosen });
  }
  return chosen;
}

/**
 * The landing on `hit`: its kept turn, applied to each frame's live bodies.
 * None when no turn clears, nor when the kept one lies in a band of bodies
 * that moved since it was chosen.
 */
export function landingOf(frame: ImpactFrame, hit: ImpactHit): Landing | undefined {
  const chosen = turnOf(frame, hit);
  if (chosen === undefined) {
    return undefined;
  }
  const angle = towardAngle(frame, hit) + chosen;
  const at = landingAt(chestAt(hit.at, hit.tall), angle);
  return inBands(at, bandsOf(frame), LANDING_REACH) ? undefined : { at, angle };
}

/**
 * The stoop's landing on a lying `hit`: by its near side, slid on toward the
 * Assassin until the level bolt's mouth and both its ends clear every band.
 * None past 4 u of slide, nor with the Assassin gone: there is no way in.
 */
export function stoopLandingOf(frame: ImpactFrame, hit: ImpactHit): Landing | undefined {
  if (frame.casterFeet === undefined) {
    return undefined;
  }
  const bodies = bandsOf(frame);
  const toward = along(hit.at, frame.casterFeet);
  const near = step({ x: hit.at.x, y: hit.at.y + STOOP_DOWN }, toward, STOOP_IN);
  const slides = Math.round(STOOP_SLIDE_MAX / STOOP_SLIDE_STEP);
  for (let index = 0; index <= slides; index += 1) {
    const at = step(near, toward, STOOP_SLIDE_STEP * index);
    const angle = Math.atan2(at.y - hit.at.y, at.x - hit.at.x);
    const land = { at, angle, flat: true };
    const { mouth, out, ends } = latchLine(land);
    if ([mouth, ...ends].every((p) => latchClears(p, out, bodies))) {
      return land;
    }
  }
  return undefined;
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
 * out where an end of it would lie in a band. The elite's gold hairline runs
 * along the blade's back.
 */
export function paintThrust(
  painter: SignaturePainter,
  thrust: Thrust,
  bodies: readonly BarBody[],
  k: number,
  alpha: number,
  elite = false,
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
  const guard =
    shown > GUARD_SHOWN && !guardEnds(hilt, way).some((p) => inBands(p, bodies, GUARD_WIDE / 2));
  paintBlade(painter, hilt, tip, way, alpha, { guard, elite });
}

/** The guard's two ends, across the blade just past its hilt. */
export function guardEnds(hilt: Point, way: Point): Point[] {
  const side = turn(way, Math.PI / 2);
  const guard = step(hilt, way, GUARD_IN);
  return [step(guard, side, GUARD_HALF), step(guard, side, -GUARD_HALF)];
}

/** The blade itself, `hilt` to `tip`: iron, steel and A's edge line, with its guard and the elite's gold hairline. */
export function paintBlade(
  painter: SignaturePainter,
  hilt: Point,
  tip: Point,
  way: Point,
  alpha: number,
  { guard, elite }: { readonly guard: boolean; readonly elite: boolean },
): void {
  const side = turn(way, Math.PI / 2);
  stroke(painter, [hilt, tip], 3, IRON, alpha);
  stroke(painter, [hilt, tip], 1.7, STEEL, alpha);
  const back = [step(step(hilt, way, 1), side, -0.45), step(step(tip, way, -0.8), side, -0.3)];
  stroke(painter, back, 0.55, STEEL_EDGE, 0.95 * alpha);
  if (guard) {
    stroke(painter, guardEnds(hilt, way), GUARD_WIDE, IRON, alpha);
  }
  if (elite) {
    const hair = [step(step(hilt, way, 1), side, 0.5), step(step(tip, way, -0.8), side, 0.35)];
    stroke(painter, hair, 0.5, ELITE_GOLD, alpha);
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
  paintCloth(painter, wedge, alpha);
}

/** A dagger's shadow filled: the cloth's charcoal with A's edge for a rim, `rim` wide, `lit` strong. */
export function paintCloth(
  painter: SignaturePainter,
  points: readonly Point[],
  alpha: number,
  rim = 0.45,
  lit = 0.85,
): void {
  painter.fillStyle(SHADOW, 0.96 * alpha);
  painter.fillPoints(points, true);
  painter.lineStyle(rim, STEEL_EDGE, lit * alpha);
  painter.strokePoints(points, true);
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

// --- The answer -------------------------------------------------------------------------

/** The latch's two ends. */
type Latch = readonly [Point, Point];

/** The latch's line at `land`, uncut: across the notch's mouth, or level on the screen on a lying foe. */
function latchLine(land: Landing): {
  readonly mouth: Point;
  readonly out: Point;
  readonly ends: Latch;
} {
  const out = { x: Math.cos(land.angle), y: Math.sin(land.angle) };
  const side = land.flat === true ? { x: 1, y: 0 } : turn(out, Math.PI / 2);
  const mouth = step(land.at, out, NOTCH_OUT);
  return { mouth, out, ends: [step(mouth, side, LATCH_HALF), step(mouth, side, -LATCH_HALF)] };
}

/** Whether the latch at `p`, grown 1 u, and the elite's gold line over it clear the bands. */
function latchClears(p: Point, out: Point, bodies: readonly BarBody[]): boolean {
  return (
    !inBands(p, bodies, LATCH_REACH) && !inBands(step(p, out, LATCH_GOLD_OUT), bodies, LATCH_REACH)
  );
}

/**
 * The latch at `land`, its two ends level across the notch's mouth, each
 * brought in until it clears the bands; none under 3 u.
 */
export function latchOf(land: Landing, bodies: readonly BarBody[]): Latch | undefined {
  const { out, ends } = latchLine(land);
  const from = (end: Point, other: Point): Point | undefined => {
    for (let index = 0; index <= REACH_PIECES; index += 1) {
      const p = lerpPoint(end, other, index / REACH_PIECES);
      if (latchClears(p, out, bodies)) {
        return p;
      }
    }
    return undefined;
  };
  const a = from(ends[0], ends[1]);
  const b = from(ends[1], ends[0]);
  return a === undefined || b === undefined ? undefined : longEnough([a, b]);
}

/** `latch`, unless it was cut under 3 u. */
function longEnough(latch: Latch): Latch | undefined {
  const [a, b] = latch;
  return Math.hypot(b.x - a.x, b.y - a.y) < LATCH_LEAST ? undefined : latch;
}

/**
 * The latch: iron under steel with the lit line, laid over the notch, which
 * it closes, or on an uncut rim, the bolt. The elite's gold hairline runs
 * along it, on the outside.
 */
export function paintLatch(
  painter: SignaturePainter,
  land: Landing,
  latch: Latch | undefined,
  alpha: number,
  elite: boolean,
): void {
  if (latch === undefined) {
    return;
  }
  const [a, b] = latch;
  const way = along(a, b);
  stroke(painter, latch, 2.6, IRON, alpha);
  stroke(painter, latch, 1.3, STEEL, alpha);
  const lit = [step(a, way, LATCH_LIT_IN), step(b, way, -LATCH_LIT_IN)];
  stroke(painter, lit, 0.5, STEEL_EDGE, 0.95 * alpha);
  if (elite) {
    const out = { x: Math.cos(land.angle), y: Math.sin(land.angle) };
    const gold = [step(a, out, LATCH_GOLD_OUT), step(b, out, LATCH_GOLD_OUT)];
    stroke(painter, gold, 0.6, ELITE_GOLD, alpha);
  }
}

// --- The bolt's eye ---------------------------------------------------------------------

/** What let an off-hand in out of order: the foe's hex, or the Assassin's own enchantment. */
export type Eye = "hex" | "enchantment";

/**
 * Which of a bolt's `ends` carries the eye, 0 or 1: the up-screen one for
 * the hex, by the halo over the head, the other for the enchantment, by the
 * ring at the feet. On a level bolt the hex takes the end away from the
 * Assassin and the enchantment the one toward; with the Assassin gone, the
 * up-screen end.
 */
export function eyeEndOf(ends: Latch, casterFeet: Point | undefined, eye: Eye): 0 | 1 {
  const [a, b] = ends;
  const up = a.y <= b.y ? 0 : 1;
  if (Math.abs(a.y - b.y) >= EYE_LEVEL) {
    return eye === "hex" ? up : up === 0 ? 1 : 0;
  }
  if (casterFeet === undefined) {
    return up;
  }
  const from = (p: Point): number => Math.hypot(p.x - casterFeet.x, p.y - casterFeet.y);
  const far = from(a) >= from(b) ? 0 : 1;
  return eye === "hex" ? far : far === 0 ? 1 : 0;
}

/**
 * The bolt at `land` with its `eye`: the latch, the eye's end drawn on in
 * toward the other until the ring clears the bands too; none under 3 u.
 */
export function eyedLatchOf(
  land: Landing,
  bodies: readonly BarBody[],
  casterFeet: Point | undefined,
  eye: Eye,
): { readonly latch: Latch; readonly eye: Point } | undefined {
  const whole = latchOf(land, bodies);
  if (whole === undefined) {
    return undefined;
  }
  const end = eyeEndOf(whole, casterFeet, eye);
  const other = whole[end === 0 ? 1 : 0];
  for (let index = 0; index < REACH_PIECES; index += 1) {
    const at = lerpPoint(whole[end], other, index / REACH_PIECES);
    if (!inBands(at, bodies, EYE_REACH)) {
      const latch = longEnough(end === 0 ? [at, other] : [other, at]);
      return latch && { latch, eye: at };
    }
  }
  return undefined;
}

/** The eye: an iron ring with A's lit line round it, on the bolt's end. */
function paintEye(painter: SignaturePainter, at: Point, alpha: number): void {
  painter.lineStyle(EYE_IRON, IRON, alpha);
  painter.strokeCircle(at.x, at.y, EYE_RADIUS);
  painter.lineStyle(EYE_LIT, STEEL_EDGE, 0.95 * alpha);
  painter.strokeCircle(at.x, at.y, EYE_RADIUS);
}

// --- The spokes -------------------------------------------------------------------------

/**
 * A splash's spoke from the `foe`'s feet to a splashed `neighbour`'s
 * near rim, a flat wedge narrowing toward it, cut where either edge, grown
 * 1 u, would enter a band; none under 2 u, as between two bodies that overlap.
 */
export function spokeOf(
  foe: Point,
  neighbour: Point,
  bodies: readonly BarBody[],
): readonly Point[] | undefined {
  const way = along(foe, neighbour);
  const side = turn(way, Math.PI / 2);
  const whole =
    Math.hypot(neighbour.x - foe.x, neighbour.y - foe.y) - (ACTOR_RADIUS - 2) - (ACTOR_RADIUS + 1);
  if (whole < SPOKE_LEAST) {
    return undefined;
  }
  const from = step(foe, way, ACTOR_RADIUS - 2);
  const edges = (k: number): readonly [Point, Point] => {
    const p = step(from, way, whole * k);
    const half = SPOKE_NEAR + (SPOKE_FAR - SPOKE_NEAR) * k;
    return [step(p, side, half), step(p, side, -half)];
  };
  let shown: number | undefined;
  for (let index = 0; index <= REACH_PIECES; index += 1) {
    if (edges(index / REACH_PIECES).some((p) => inBands(p, bodies, SPOKE_REACH))) {
      break;
    }
    shown = index / REACH_PIECES;
  }
  if (shown === undefined || whole * shown < SPOKE_LEAST) {
    return undefined;
  }
  const [nearLeft, nearRight] = edges(0);
  const [farLeft, farRight] = edges(shown);
  return [nearLeft, farLeft, farRight, nearRight];
}

/**
 * The spokes from `foe` to every body the strike splashed: the thrust's
 * shadow thrown wide, in its charcoal and its rim. The gold star on each
 * neighbour is the renderer's.
 */
function paintSpokes(
  painter: SignaturePainter,
  frame: ImpactFrame,
  foe: ImpactHit,
  alpha: number,
): void {
  const bodies = bandsOf(frame);
  for (const hit of struckHits(frame)) {
    const spoke = hit.targeted ? undefined : spokeOf(foe.at, hit.at, bodies);
    if (spoke !== undefined) {
      painter.fillStyle(SHADOW, 0.96 * alpha);
      painter.fillPoints(spoke, true);
      painter.lineStyle(0.45, STEEL_EDGE, 0.85 * alpha);
      painter.strokePoints(spoke, true);
    }
  }
}

// --- The stars --------------------------------------------------------------------------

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

/** A gold star of ours beside the renderer's, left out where it, grown 1 u, would reach a band. */
function paintStar(
  painter: SignaturePainter,
  at: Point,
  radius: number,
  bodies: readonly BarBody[],
  alpha: number,
): void {
  if (!discInBands(at, radius + STAR_REACH, bodies)) {
    star(painter, at, radius, ATTACK_STAR_COLOUR, alpha);
  }
}

/** Where the second star sits: a step past the renderer's, along the landing's outward normal. */
export function secondStarAt(land: Landing): Point {
  const out = { x: Math.cos(land.angle), y: Math.sin(land.angle) };
  return step(land.at, out, STAR_AT + STAR_STEP);
}

/** Where a `neighbour` splashed twice from `foe` wears its second small star: beside the first, along the spoke's tangent. */
export function smallStarAt(foe: Point, neighbour: Point): Point {
  const back = along(neighbour, foe);
  const rim = step(neighbour, back, ACTOR_RADIUS - SMALL_IN);
  return step({ x: rim.x, y: rim.y - SMALL_UP }, turn(back, Math.PI / 2), STAR_AT);
}

/** The second small star on every body the strike splashed twice, once for each blow that landed on `foe`. */
function paintSplashStars(
  painter: SignaturePainter,
  frame: ImpactFrame,
  foe: ImpactHit,
  alpha: number,
): void {
  const bodies = bandsOf(frame);
  for (const hit of struckHits(frame)) {
    if (!hit.targeted && hit.damage >= 2) {
      paintStar(painter, smallStarAt(foe.at, hit.at), SMALL_RADIUS, bodies, alpha);
    }
  }
}

// --- The run-through ----------------------------------------------------------------------

/** Where the line from `from` along `way` leaves the circle of `radius` about `centre`; `from` lies inside it. */
function exitOf(centre: Point, from: Point, way: Point, radius: number): Point {
  const x = from.x - centre.x;
  const y = from.y - centre.y;
  const on = x * way.x + y * way.y;
  const off = x * x + y * y - radius * radius;
  return step(from, way, Math.sqrt(Math.max(0, on * on - off)) - on);
}

/**
 * The run-through's sliver behind the foe at `centre` (its chest point, as
 * the landing's): where the line from the landing along `way` leaves r+1 and
 * r+8 about it, cut before any band. None with under 2.5 u left.
 */
export function runThroughOf(
  centre: Point,
  land: Landing,
  way: Point,
  bodies: readonly BarBody[],
): readonly [Point, Point] | undefined {
  const from = exitOf(centre, land.at, way, ACTOR_RADIUS + RUN_FROM);
  const full = exitOf(centre, land.at, way, ACTOR_RADIUS + RUN_TO);
  if (inBands(from, bodies, RUN_HALF + RUN_RIM / 2)) {
    return undefined;
  }
  let to = from;
  for (let index = 1; index <= REACH_PIECES; index += 1) {
    const share = index / REACH_PIECES;
    const p = lerpPoint(from, full, share);
    if (inBands(p, bodies, RUN_HALF * (1 - share) + RUN_RIM / 2)) {
      break;
    }
    to = p;
  }
  return Math.hypot(to.x - from.x, to.y - from.y) < RUN_LEAST ? undefined : [from, to];
}

/** The way straight in at `land`. */
function inwardOf(land: Landing): Point {
  return { x: -Math.cos(land.angle), y: -Math.sin(land.angle) };
}

/** The run-through along each of `ways`, come out over its first 80 ms, whole at once under reduced motion. */
function paintRunThrough(
  painter: SignaturePainter,
  frame: ImpactFrame,
  hit: ImpactHit,
  land: Landing,
  ways: readonly Point[],
  alpha: number,
): void {
  const out = frame.reducedMotion ? 1 : clamp01(frame.age / RUN_SECONDS);
  if (out <= 0) {
    return;
  }
  const bodies = bandsOf(frame);
  for (const way of ways) {
    const run = runThroughOf(chestAt(hit.at, hit.tall), land, way, bodies);
    if (run === undefined) {
      continue;
    }
    const [from, to] = run;
    const side = turn(way, Math.PI / 2);
    const sliver = [
      step(from, side, RUN_HALF),
      lerpPoint(from, to, out),
      step(from, side, -RUN_HALF),
    ];
    paintCloth(painter, sliver, alpha, RUN_RIM, RUN_LIT);
  }
}

// --- The payoffs ------------------------------------------------------------------------

/** What a strike adds over its thrusts and its mark, on one struck hit; `thrust` while the Assassin is on the frame. */
export type ChainPayoff = (
  painter: SignaturePainter,
  frame: ImpactFrame,
  hit: ImpactHit,
  land: Landing,
  thrust: Thrust | undefined,
) => void;

/** E's crit flash at the landing, weight 1, on a critted hit; left out where its under-star would reach a band. */
const critFlash: ChainPayoff = (painter, frame, hit, land) => {
  const alpha = blowAlpha(frame.age, frame.reducedMotion);
  if (!hit.critical || alpha <= 0 || discInBands(land.at, MARK_UNDER, bandsOf(frame))) {
    return;
  }
  paintCritFlash(painter, land.at, 1, alpha);
};

/** 1M1's clamped parry at the foe's hand, when the stab cut a skill short. */
const parry: ChainPayoff = (painter, frame, hit) => {
  clampedParry(painter, frame, hit, swingOf(frame, hit));
};

/** E's breaker, when the strike took a stance: thrown along the dagger's line, each piece left out over a bar. */
const breaker: ChainPayoff = (painter, frame, hit) => {
  const alpha = blowAlpha(frame.age, frame.reducedMotion);
  if (alpha <= 0 || !heldStance(hit.removedIds)) {
    return;
  }
  const way = throwOf(swingOf(frame, hit).from, hit.at);
  const radius = ACTOR_RADIUS + STANCE_BAND_OFFSET;
  paintBreaker(painter, frame, hit.at, radius, way, alpha, bandsOf(frame));
};

/**
 * D's opener at the landing along the thrust's line, straight in with the
 * Assassin gone, when the strike opened a Deep Wound; left out where its cut
 * or its drops would reach a band.
 */
const opener: ChainPayoff = (painter, frame, hit, land, thrust) => {
  const alpha = openerAlpha(frame.age, frame.reducedMotion);
  if (alpha <= 0 || !hit.applied.includes("deep-wound")) {
    return;
  }
  const way = thrust?.way ?? inwardOf(land);
  const back = step(land.at, way, -OPENER_BACK);
  const on = step(land.at, way, OPENER_ON + OPENER_DROPS);
  const bodies = bandsOf(frame);
  const last = reach(back, on, bodies, OPENER_REACH);
  if (inBands(back, bodies, OPENER_REACH) || last.x !== on.x || last.y !== on.y) {
    return;
  }
  paintOpener(painter, land.at, way, alpha);
};

/** The venoms' smear run down from the landing, when the strike Poisoned; left out where it would reach a band. */
const smear: ChainPayoff = (painter, frame, hit, land) => {
  const alpha = fadeOver(frame, STRIKE_SECONDS);
  if (
    alpha <= 0 ||
    !hit.applied.includes("poison") ||
    inBands(land.at, bandsOf(frame), SMEAR_REACH)
  ) {
    return;
  }
  const place = { entry: land.at, top: lineY(hit) };
  paintSmear(painter, place, progressOf(frame, STRIKE_SECONDS), alpha);
};

/** `painter`, leaving out each star and each dot that would reach a band. */
function clearOf(painter: SignaturePainter, bodies: readonly BarBody[]): SignaturePainter {
  return {
    fillStyle: (colour, alpha) => painter.fillStyle(colour, alpha),
    lineStyle: (width, colour, alpha) => painter.lineStyle(width, colour, alpha),
    lineBetween: (x0, y0, x1, y1) => painter.lineBetween(x0, y0, x1, y1),
    strokeCircle: (x, y, radius) => painter.strokeCircle(x, y, radius),
    strokePoints: (points, close) => painter.strokePoints(points, close),
    fillTriangle: (x0, y0, x1, y1, x2, y2) => painter.fillTriangle(x0, y0, x1, y1, x2, y2),
    fillCircle: (x, y, radius) => {
      if (!discInBands({ x, y }, radius, bodies)) {
        painter.fillCircle(x, y, radius);
      }
    },
    fillPoints: (points, close) => {
      if (!points.some((p) => inBands(p, bodies))) {
        painter.fillPoints(points, close);
      }
    },
  };
}

/**
 * Where the return stands: at `hand`, or slid aside from the foe at `from`
 * until its star clears the bands. A lying foe's line is low enough to cover
 * a hand due west of it. None past 8 u: the hand is behind the foe's bar.
 */
export function returnHandOf(
  hand: Point,
  from: Point,
  bodies: readonly BarBody[],
): Point | undefined {
  const aside = { x: hand.x < from.x ? -1 : 1, y: 0 };
  for (let slid = 0; slid <= RETURN_ASIDE_MAX; slid += RETURN_ASIDE_STEP) {
    const at = step(hand, aside, slid);
    if (!discInBands(at, RETURN_STAR, bodies)) {
      return at;
    }
  }
  return undefined;
}

/** The payoffs' return by the hand the thrust came from, its motes along the blade's line, when it took Energy. */
const energyReturn: ChainPayoff = (painter, frame, hit, _land, thrust) => {
  if (thrust === undefined || !frame.energy) {
    return;
  }
  const bodies = bandsOf(frame);
  const hand = returnHandOf(thrust.hand, hit.at, bodies);
  if (hand !== undefined) {
    returned(clearOf(painter, bodies), frame, hand, thrust.way);
  }
};

/** How far round the Assassin's hand the glint reaches, u: A's star. */
const GLINT_REACH = 5;

/** A's glint at the Assassin's hand, once per strike, when it took Energy; left out where it would reach a band. */
function glintOn(painter: SignaturePainter, frame: ImpactFrame): void {
  if (frame.caster !== undefined && !discInBands(frame.caster, GLINT_REACH, bandsOf(frame))) {
    paintGlint(painter, frame);
  }
}

// --- The strike -------------------------------------------------------------------------

/** The hits a strike landed: a blocked, missed or out-of-sequence one sends no damage, and has none. */
function struckHits(frame: ImpactFrame): ImpactHit[] {
  return frame.hits.filter((hit) => hit.damage > 0);
}

/** The thrust onto `hit` from the hand on `side`, when the Assassin is on the frame and the landing clears. */
export function thrustOn(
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

/** What a strike of the chain draws past its thrusts. */
interface ChainLook {
  /**
   * What it leaves at the landing: a lead's opening, an off-hand's answer to
   * one, its bolt when no lead let it in, a dual's stars alone, or nothing
   * for an attack with no chain.
   */
  readonly mark: "opening" | "answer" | "bolt" | "dual" | "chainless";
  /** What let a bolt in, as the eye on one of its ends. */
  readonly eye?: Eye;
  /** The status a hit must have applied to show the `eye`; absent, every hit shows it. */
  readonly eyeWhen?: string;
  /** The strike comes down on a lying foe. */
  readonly stoop?: boolean;
  readonly payoff?: ChainPayoff;
  /** How many damage events light a dual's second star; absent, 2: one a blow. */
  readonly bothAt?: number;
  /** A's glint at the hand, when it took Energy. */
  readonly glint?: boolean;
  /** A's gold hairline on the blade and the latch. */
  readonly elite?: boolean;
  /**
   * A spoke to each body splashed: Jungle Strike's when its bonus splashed
   * (`bonus`), Death Blossom's and Golden Phoenix Strike's with every blow (`blow`). Only the body it was
   * used on is stabbed.
   */
  readonly spokes?: "bonus" | "blow";
  /** A's fall under a foe the strike knocked down, held under the bars as K's. */
  readonly fall?: boolean;
  /**
   * The shadow come out behind a critted foe: one sliver, or a `fork`, one on
   * each blade's line when both blows landed.
   */
  readonly runThrough?: "sliver" | "fork";
}

/**
 * A strike's impact: on every struck hit whose landing clears, the shadow on
 * the floor and the run-through behind a critted foe, a thrust from each of
 * `hands` and the mark over them, then the crit flash and the skill's own
 * payoff; the glint once at the hand. With the Assassin gone, only what the
 * hit gives: the mark, the run-through straight in and the payoffs.
 */
function chainImpact(hands: readonly number[], look: ChainLook): ImpactArt {
  const elite = look.elite === true;
  const { mark, spokes } = look;
  const targetedOnly = mark === "dual" || mark === "bolt" || spokes !== undefined;
  const landOf = look.stoop === true ? stoopLandingOf : landingOf;
  const stabbed = (frame: ImpactFrame): ImpactHit[] =>
    targetedOnly ? struckHits(frame).filter((hit) => hit.targeted) : struckHits(frame);
  const falls = (hit: ImpactHit): boolean => look.fall === true && hit.knocked;
  /** The lines a critical runs through on: the one blade's, or straight in where the blade that crit is not known. */
  const waysOf = (hit: ImpactHit, land: Landing, thrusts: readonly Thrust[]): Point[] => {
    const known = hands.length === 1 || (look.runThrough === "fork" && hit.damage >= 2);
    return known && thrusts.length > 0 ? thrusts.map((thrust) => thrust.way) : [inwardOf(land)];
  };
  return {
    life: (frame) => (stabbed(frame).some(falls) ? FALL_SECONDS : AIR_CAP),
    paintGround(painter, frame) {
      for (const hit of stabbed(frame)) {
        if (falls(hit) && turnOf(frame, hit) !== undefined) {
          paintClampedFall(painter, frame, hit.at, swingOf(frame, hit).from);
        }
      }
      const alpha = shadowAlpha(frame.age, frame.reducedMotion);
      if (alpha <= 0) {
        return;
      }
      for (const hit of stabbed(frame)) {
        const land = landOf(frame, hit);
        // Jungle Strike's two damage events, the blow and its bonus: the foe was Crippled, and the strike splashed.
        // A blow's splash runs from the foe itself, so it needs no landing.
        if (spokes === "blow" || (spokes === "bonus" && land !== undefined && hit.damage >= 2)) {
          paintSpokes(painter, frame, hit, alpha);
        }
        if (land === undefined) {
          continue;
        }
        const thrusts = hands
          .map((side) => thrustOn(frame, hit, land, side))
          .filter((thrust) => thrust !== undefined);
        for (const thrust of thrusts) {
          paintShadow(painter, thrust, bandsOf(frame), alpha);
        }
        if (look.runThrough !== undefined && hit.critical) {
          paintRunThrough(painter, frame, hit, land, waysOf(hit, land, thrusts), alpha);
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
      for (const hit of stabbed(frame)) {
        if (spokes === "blow") {
          paintSplashStars(painter, frame, hit, alpha);
        }
        const land = landOf(frame, hit);
        if (land === undefined) {
          continue;
        }
        const thrusts = hands.map((side) => thrustOn(frame, hit, land, side));
        for (const thrust of thrusts) {
          if (thrust !== undefined) {
            paintThrust(painter, thrust, bodies, k, alpha, elite);
          }
        }
        if (mark === "opening" || mark === "answer") {
          paintOpening(painter, land, bodies, alpha);
        }
        const seen = look.eyeWhen === undefined || hit.applied.includes(look.eyeWhen);
        if (look.eye !== undefined && seen) {
          const eyed = eyedLatchOf(land, bodies, frame.casterFeet, look.eye);
          paintLatch(painter, land, eyed?.latch, alpha, elite);
          if (eyed !== undefined) {
            paintEye(painter, eyed.eye, alpha);
          }
        } else if (mark === "answer" || mark === "bolt") {
          paintLatch(painter, land, latchOf(land, bodies), alpha, elite);
        }
        // Two damage events on a dual, one a blade: both landed.
        if (mark === "dual" && hit.damage >= (look.bothAt ?? 2)) {
          paintStar(painter, secondStarAt(land), STAR_RADIUS, bodies, alpha);
        }
        critFlash(painter, frame, hit, land, thrusts[0]);
        look.payoff?.(painter, frame, hit, land, thrusts[0]);
      }
      if (look.glint === true && struckHits(frame).length > 0) {
        glintOn(painter, frame);
      }
    },
    bounds: strikeBounds,
    casterBounds: handBounds,
    // A spoke to a neighbour on screen draws with the foe off it.
    ...(spokes !== undefined ? { hitBounds: (at: Point) => strikeBounds(at.x, at.y) } : {}),
  };
}

// --- The elites' marks ------------------------------------------------------------------

/** How a rest dagger lies along the forearm: this far off the way she faces, rad, the main hand's side positive. */
export const REST_TURN = 2.5;
/** The rest shadow's half width at the hilt and at the point, u; the gold thread's stand off its long side. */
const REST_WIDE = 1.9;
const REST_POINT = 0.5;
const THREAD_OFF = 0.2;
/** The break: its share of the end, 250 ms of it; the halves' parting at its start and over it, u; the cut's spark, u. */
const BREAK_SHARE = GUARD_BEAT_SECONDS / FADE_SECONDS;
const PART_FROM = 1;
const PART_BY = 5;
const CUT_SPARK = 2.4;
/** The blades up, on J's two flanks; the grip that far below the band's middle, so a neighbour due south keeps its bars. */
const FLANKS = [PLACES[0], PLACES[2]].filter((angle) => angle !== undefined);
const GRIP_SUNK = 1.2;
const GRIP_KNOB = 1.3;
const UP: Point = { x: 0, y: -1 };
/** How far past the body's rim the worn elites reach, u: the flare's splinters, off the band. */
const WORN_REACH = 13;
/** How far from the landing the hand may be for the counter's thrust, u: any foe in melee range, no archer. */
export const COUNTER_REACH = 37;

/** A rest dagger's shadow on the floor, hilt to point. */
interface RestShadow {
  readonly hilt: Point;
  readonly point: Point;
}

/** Both rest daggers' shadows: each reversed along its forearm, flattened about the hand and dropped as the thrust's. */
export function restShadows(frame: OnBodyFrame): RestShadow[] {
  return [MAIN_HAND, OFF_HAND].map((side) => {
    const hand = handOf(frame.at, frame.facing, side);
    const point = step(hand, turn(frame.facing, Math.sign(side) * REST_TURN), BLADE);
    return {
      hilt: { x: hand.x, y: hand.y + SHADOW_DROP },
      point: { x: point.x, y: hand.y + (point.y - hand.y) * 0.5 + SHADOW_DROP },
    };
  });
}

/** A length of rest shadow, `wide` to `narrow` half across, the elite's gold thread along its long side. */
function paintSliver(
  painter: SignaturePainter,
  from: Point,
  to: Point,
  wide: number,
  narrow: number,
  alpha: number,
): void {
  const side = turn(along(from, to), Math.PI / 2);
  paintCloth(
    painter,
    [
      step(from, side, wide),
      step(to, side, narrow),
      step(to, side, -narrow),
      step(from, side, -wide),
    ],
    alpha,
  );
  const thread = [step(from, side, wide + THREAD_OFF), step(to, side, narrow + THREAD_OFF)];
  stroke(painter, thread, 0.5, ELITE_GOLD, alpha);
}

/** The pledge: both rest shadows whole. */
function paintPledge(painter: SignaturePainter, frame: OnBodyFrame, alpha: number): void {
  for (const { hilt, point } of restShadows(frame)) {
    paintSliver(painter, hilt, point, REST_WIDE, REST_POINT, alpha);
  }
}

/** The break, `k` 0..1 through: each shadow cut across the middle, its halves parting along the blade, a spark at the cut. */
function paintBreak(painter: SignaturePainter, frame: OnBodyFrame, k: number): void {
  const gap = PART_FROM + PART_BY * k;
  const middle = REST_WIDE / 2 + REST_POINT / 2;
  const alpha = 1 - 0.8 * k;
  for (const { hilt, point } of restShadows(frame)) {
    const way = along(hilt, point);
    const cut = lerpPoint(hilt, point, 0.5);
    paintSliver(painter, step(hilt, way, -gap), step(cut, way, -gap), REST_WIDE, middle, alpha);
    paintSliver(painter, step(cut, way, gap), step(point, way, gap), middle, REST_POINT, alpha);
    star(painter, cut, CUT_SPARK * (1 - 0.5 * k), SPARK, 0.9 - 0.6 * k, 6);
  }
}

/** Whether her own failed attack ended it: a removal's skill, a spell, is not one, and a run-out names none. */
function brokenByMiss(frame: OnBodyFrame): boolean {
  return (
    frame.endedBySwing || (frame.spentBy !== null && getSkill(frame.spentBy)?.type === "attack")
  );
}

/** Everything a worn elite may paint: about the feet, whatever the body's height. */
function wornBounds(x: number, y: number, _tall: number, radius: number): Box {
  const out = radius + WORN_REACH;
  return { left: x - out, top: y - out, right: x + out, bottom: y + out };
}

const PLEDGE: OnBodyArt = {
  paintUnder(painter, frame) {
    paintPledge(painter, frame, 1);
  },
  paintOver: none,
  bounds: wornBounds,
  end: {
    seconds: FADE_SECONDS,
    paint(painter, frame, t) {
      if (!brokenByMiss(frame)) {
        paintPledge(painter, frame, 1 - t);
      } else if (t <= BREAK_SHARE) {
        paintBreak(painter, frame, frame.reducedMotion ? 0.5 : t / BREAK_SHARE);
      }
    },
  },
};

/** The blades up: never dimmed, as the frame does not say whether she attacks. */
const BLADES_UP: OnBodyArt = {
  paintUnder: none,
  paintOver(painter, frame) {
    for (const angle of FLANKS) {
      const grip = step(placeAt(frame.at, frame.radius, angle), UP, -GRIP_SUNK);
      paintBlade(painter, grip, step(grip, UP, BLADE), UP, 1, { guard: true, elite: true });
      painter.fillStyle(IRON, 1);
      painter.fillCircle(grip.x, grip.y, GRIP_KNOB);
    }
    paintFlare(painter, frame);
  },
  bounds: wornBounds,
};

/** The counter's thrusts: from the main hand to each struck attacker it reaches. */
function counterThrusts(frame: ImpactFrame): Thrust[] {
  return struckHits(frame).flatMap((hit) => {
    const land = landingOf(frame, hit);
    const thrust = land === undefined ? undefined : thrustOn(frame, hit, land, MAIN_HAND);
    if (thrust === undefined) {
      return [];
    }
    const { hand, tip } = thrust;
    return Math.hypot(tip.x - hand.x, tip.y - hand.y) <= COUNTER_REACH ? [thrust] : [];
  });
}

/** The counter; it declines a message that struck nobody (#5935). An attacker past its reach is still taken: a strike has no positions. */
const COUNTER: ImpactArt = {
  takes: (strike) => strike.hits.some((hit) => hit.damage > 0),
  life: () => AIR_CAP,
  paintGround(painter, frame) {
    const alpha = shadowAlpha(frame.age, frame.reducedMotion);
    if (alpha <= 0) {
      return;
    }
    for (const thrust of counterThrusts(frame)) {
      paintShadow(painter, thrust, bandsOf(frame), alpha);
    }
  },
  paintAir(painter, frame) {
    const k = frame.reducedMotion ? 0 : clamp01(frame.age / WHOLE_SECONDS);
    const alpha = thrustAlpha(frame.age, frame.reducedMotion);
    for (const thrust of counterThrusts(frame)) {
      paintThrust(painter, thrust, bandsOf(frame), k, alpha);
    }
  },
  bounds: strikeBounds,
  casterBounds: handBounds,
};

/** A lead's signature, its hand picked by `skillId`'s chain role. */
function lead(skillId: string, look: Omit<ChainLook, "mark"> = {}): SkillSignature {
  return capped({ impact: chainImpact(handsOf(skillId), { ...look, mark: "opening" }) });
}

/** An off-hand's signature, its hand picked the same way. */
function answer(skillId: string, look: Omit<ChainLook, "mark"> = {}): SkillSignature {
  return capped({ impact: chainImpact(handsOf(skillId), { ...look, mark: "answer" }) });
}

/** An off-hand's signature when no lead let it in. */
function offHand(skillId: string, look: Omit<ChainLook, "mark"> = {}): SkillSignature {
  return capped({ impact: chainImpact(handsOf(skillId), { ...look, mark: "bolt" }) });
}

/** A dual's signature, a thrust from each hand. */
export function dual(skillId: string, look: Omit<ChainLook, "mark"> = {}): SkillSignature {
  return capped({ impact: chainImpact(handsOf(skillId), { ...look, mark: "dual" }) });
}

/** The signature of an attack with no chain, the main hand's. */
function chainless(skillId: string, look: Omit<ChainLook, "mark"> = {}): SkillSignature {
  return capped({ impact: chainImpact(handsOf(skillId), { ...look, mark: "chainless" }) });
}

// --- The seven leads --------------------------------------------------------------------

/** Jagged Strike (#5691): the lead; the Bleeding drop is the renderer's. */
export const JAGGED_STRIKE = lead("assassin.jagged-strike");

/** Leaping Mantis Sting (#5691): the lead; the Crippled dust is the renderer's. */
export const LEAPING_MANTIS_STING = lead("assassin.leaping-mantis-sting");

/** Golden Lotus Strike (#5691): the lead, and A's glint when it took Energy. */
export const GOLDEN_LOTUS_STRIKE = lead("assassin.golden-lotus-strike", { glint: true });

/** Black Mantis Thrust (#5691): the lead; the wind-up is the renderer's bar and pose. */
export const BLACK_MANTIS_THRUST = lead("assassin.black-mantis-thrust");

/** Golden Fox Strike (#5691): the lead; unblockable has no tell. */
export const GOLDEN_FOX_STRIKE = lead("assassin.golden-fox-strike");

/** Disrupting Stab (#5691): the lead, and 1M1's clamped parry when it cut; the disable is the lock layer's. */
export const DISRUPTING_STAB = lead("assassin.disrupting-stab", { payoff: parry });

/** Desperate Strike (#5691): the lead; the Health bonus has no tell. */
export const DESPERATE_STRIKE = lead("assassin.desperate-strike");

// --- The six answers --------------------------------------------------------------------

/** Fox Fangs (#5851): the answer; unblockable has no tell. */
export const FOX_FANGS = answer("assassin.fox-fangs");

/** Wild Strike (#5851): the answer, and E's breaker when it took a stance. */
export const WILD_STRIKE = answer("assassin.wild-strike", { payoff: breaker });

/** Jungle Strike (#5851): the answer, and on a Crippled foe the spokes to each neighbour it splashed. */
export const JUNGLE_STRIKE = answer("assassin.jungle-strike", { spokes: "bonus" });

/** Golden Fang Strike (#5851): the answer, and D's opener when it opened a Deep Wound. */
export const GOLDEN_FANG_STRIKE = answer("assassin.golden-fang-strike", { payoff: opener });

/** Lotus Strike (#5851): the answer, and A's glint when it took Energy. */
export const LOTUS_STRIKE = answer("assassin.lotus-strike", { glint: true });

/** Temple Strike (#5851, elite): the answer in A's gold, and the clamped parry when it cut a spell; Dazed and Blind are the renderer's. */
export const TEMPLE_STRIKE = answer("assassin.temple-strike", { payoff: parry, elite: true });

// --- The six duals ----------------------------------------------------------------------

/** Death Blossom (#5852): the dual, a spoke to each foe it splashed, and a second small star on one splashed twice. */
export const DEATH_BLOSSOM = dual("assassin.death-blossom", { spokes: "blow" });

/** Horns of the Ox (#5852): the dual, and A's fall when it knocked the lone foe down. */
export const HORNS_OF_THE_OX = dual("assassin.horns-of-the-ox", { fall: true });

/** Trampling Ox (#5852): the dual, and A's fall when it knocked the Crippled foe down. */
export const TRAMPLING_OX = dual("assassin.trampling-ox", { fall: true });

/** Exhausting Assault (#5852): the dual, and the clamped parry when it cut a skill; the Overcast has no tell. */
export const EXHAUSTING_ASSAULT = dual("assassin.exhausting-assault", { payoff: parry });

/** Nine Tail Strike (#5852): the dual; unblockable has no tell. */
export const NINE_TAIL_STRIKE = dual("assassin.nine-tail-strike");

/** Blades of Steel (#5852): the dual; the bonus and the recharging count have no tell. */
export const BLADES_OF_STEEL = dual("assassin.blades-of-steel");

// --- The two elites ---------------------------------------------------------------------

/** Fox's Promise (#5883): the pledge, and its break on her own failed attack. */
export const FOXS_PROMISE: SkillSignature = { onBody: PLEDGE };

/** Flashing Blades (#5883): the blades up, J's flare on a block, and the counter. */
export const FLASHING_BLADES = capped({ onBody: BLADES_UP, impact: COUNTER });

// --- The off-hands out of order ---------------------------------------------------------

/** Falling Spider (#5884): the stoop, and the venoms' smear when it Poisoned. */
export const FALLING_SPIDER = offHand("assassin.falling-spider", { stoop: true, payoff: smear });

/** Falling Lotus Strike (#5884): the stoop, and the payoffs' return when it took Energy. */
export const FALLING_LOTUS_STRIKE = offHand("assassin.falling-lotus-strike", {
  stoop: true,
  payoff: energyReturn,
});

/** Black Spider Strike (#5884): the bolt with the hex's eye, and the smear when it Poisoned. */
export const BLACK_SPIDER_STRIKE = offHand("assassin.black-spider-strike", {
  eye: "hex",
  payoff: smear,
});

/** Repeating Strike (#5884): the bolt alone; the longer recharge has no tell but the bar's. */
export const REPEATING_STRIKE = offHand("assassin.repeating-strike");

/** Golden Phoenix Strike (#5893): the bolt with her enchantment's eye, and a spoke to each foe it splashed. */
export const GOLDEN_PHOENIX_STRIKE = offHand("assassin.golden-phoenix-strike", {
  eye: "enchantment",
  spokes: "blow",
});

/** Moebius Strike (#5893, elite): the bolt in A's gold; the recharge of her other attacks has no tell but the bar's. */
export const MOEBIUS_STRIKE = offHand("assassin.moebius-strike", { elite: true });

/** Golden Skull Strike (#5893, elite): the bolt in A's gold, and her enchantment's eye when it Dazed. */
export const GOLDEN_SKULL_STRIKE = offHand("assassin.golden-skull-strike", {
  elite: true,
  eye: "enchantment",
  eyeWhen: "dazed",
});

// --- Critical Strikes, the six dagger attacks -------------------------------------------

/** Black Lotus Strike (#5930): the lead, and the glint for its Energy, the hex's or the critical's. */
export const BLACK_LOTUS_STRIKE = lead("assassin.black-lotus-strike", {
  glint: true,
  runThrough: "sliver",
});

/** Unsuspecting Strike (#5930): the lead; its heavier blow on a healthy foe has no tell but the float. */
export const UNSUSPECTING_STRIKE = lead("assassin.unsuspecting-strike", { runThrough: "sliver" });

/** Malicious Strike (#5930): the thrust alone; on a conditioned foe it always crits, and always runs through. */
export const MALICIOUS_STRIKE = chainless("assassin.malicious-strike", { runThrough: "sliver" });

/** Twisting Fangs (#5930): the dual, and D's opener for its Deep Wound; the Bleeding drop is the renderer's. */
export const TWISTING_FANGS = dual("assassin.twisting-fangs", {
  payoff: opener,
  runThrough: "sliver",
});

/** Critical Strike (#5930): the dual, both blades sure to crit, so the run-through forks; the glint for its Energy. */
export const CRITICAL_STRIKE = dual("assassin.critical-strike", {
  glint: true,
  runThrough: "fork",
});

/** Shattering Assault (#5930, elite): the dual in A's gold; the motes of the stripped enchantments are the renderer's. */
export const SHATTERING_ASSAULT = dual("assassin.shattering-assault", {
  elite: true,
  runThrough: "sliver",
});

export const STEEL_DAGGERS_SIGNATURES: SignatureTable = {
  // Dagger Mastery, the leads (#5691): the thrust, its shadow and the opening.
  "assassin.jagged-strike": JAGGED_STRIKE,
  "assassin.leaping-mantis-sting": LEAPING_MANTIS_STING,
  "assassin.golden-lotus-strike": GOLDEN_LOTUS_STRIKE,
  "assassin.black-mantis-thrust": BLACK_MANTIS_THRUST,
  "assassin.golden-fox-strike": GOLDEN_FOX_STRIKE,
  "assassin.disrupting-stab": DISRUPTING_STAB,
  "assassin.desperate-strike": DESPERATE_STRIKE,
  // Dagger Mastery, the answers (#5851): the off-hand thrust and the latch.
  "assassin.fox-fangs": FOX_FANGS,
  "assassin.wild-strike": WILD_STRIKE,
  "assassin.jungle-strike": JUNGLE_STRIKE,
  "assassin.golden-fang-strike": GOLDEN_FANG_STRIKE,
  "assassin.lotus-strike": LOTUS_STRIKE,
  "assassin.temple-strike": TEMPLE_STRIKE,
  // Dagger Mastery, the duals (#5852): both thrusts at one landing.
  "assassin.death-blossom": DEATH_BLOSSOM,
  "assassin.horns-of-the-ox": HORNS_OF_THE_OX,
  "assassin.trampling-ox": TRAMPLING_OX,
  "assassin.exhausting-assault": EXHAUSTING_ASSAULT,
  "assassin.nine-tail-strike": NINE_TAIL_STRIKE,
  "assassin.blades-of-steel": BLADES_OF_STEEL,
  // Dagger Mastery, the elites (#5883): the pledge and its break, the blades up and the counter.
  "assassin.foxs-promise": FOXS_PROMISE,
  "assassin.flashing-blades": FLASHING_BLADES,
  // Dagger Mastery, the off-hands out of order (C1, #5884): the bolt and the stoop.
  "assassin.falling-spider": FALLING_SPIDER,
  "assassin.falling-lotus-strike": FALLING_LOTUS_STRIKE,
  "assassin.black-spider-strike": BLACK_SPIDER_STRIKE,
  "assassin.repeating-strike": REPEATING_STRIKE,
  // Dagger Mastery, the enchanted and the elites (C2, #5893): the enchantment eye, the spokes, the hairline.
  "assassin.golden-phoenix-strike": GOLDEN_PHOENIX_STRIKE,
  "assassin.moebius-strike": MOEBIUS_STRIKE,
  "assassin.golden-skull-strike": GOLDEN_SKULL_STRIKE,
  // Critical Strikes, the six dagger attacks (D1, #5930): the run-through, the fork and the chainless mark.
  "assassin.black-lotus-strike": BLACK_LOTUS_STRIKE,
  "assassin.unsuspecting-strike": UNSUSPECTING_STRIKE,
  "assassin.malicious-strike": MALICIOUS_STRIKE,
  "assassin.twisting-fangs": TWISTING_FANGS,
  "assassin.critical-strike": CRITICAL_STRIKE,
  "assassin.shattering-assault": SHATTERING_ASSAULT,
};
