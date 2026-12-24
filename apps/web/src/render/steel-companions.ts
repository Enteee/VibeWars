/**
 * The steel companions (#5682, #5683, Ranger slices 1P1 and 1P2 of #5273),
 * after `docs/art/5273-steel-companions-study.md`: board P, Beast Mastery's
 * heals and raises, Comfort Animal, Revive Animal, Companionship and Heal as
 * One, and its as One pair, Rampage as One and Feral Aggression.
 *
 * The heals tend the beast, in two marks read off each hit, never off the
 * skill:
 *
 * - **the tend**, on a hit with `healed`: the Ranger's hand passing across
 *   the healed body, a tawny band swept sideways with fur ticks left behind
 *   it, along the pet's spine head to tail, or across the Ranger's chest
 *   along her facing when the hit is her own;
 * - **the rouse**, on a hit with `raised`: a flat tawny ring flung out at the
 *   raised pet's feet with six fur flecks, standing in for the respawn
 *   column (`RISE_SKILLS`).
 *
 * One cast for the four, three fur ticks gathering into the hand point,
 * which says nothing of where the heal will land. Heal as One lays the
 * elite gold hairline on its tend and rouse, never on its cast.
 *
 * The as One pair is worn, each keyed on its own status, with no stance band:
 *
 * - **the hackles** (Rampage as One, on the Ranger and on the pet): a
 *   gold-lined ridge of raised fur, along the pet's back and across the
 *   Ranger's shoulders, its teeth leaning back while that body moves;
 * - **the fury** (Feral Aggression, on the pet): board O's crossed rakes on
 *   the pet's bare rim.
 *
 * Nothing is drawn between two bodies, nothing keys on an amount, and nothing
 * reaches past r+8 or over a body's bar line. Under reduced motion each beat
 * holds its end state.
 */

import { ACTOR_RADIUS } from "./arena-snapshot.js";
import type { CastBeat } from "./attack-clock.js";
import { VIEW_SQUASH } from "./camera.js";
import { FIZZLE_SECONDS, FLASH_SECONDS } from "./cast-beats.js";
import { CREATURE_DRAWN_RADIUS } from "./creature-shape.js";
import type { Box } from "./graphics-cull.js";
import { AIR_CAP, capped, clamp01, STILL_FLASH } from "./signature-kit.js";
import type {
  CastArt,
  CastFrame,
  ImpactArt,
  ImpactFrame,
  ImpactHit,
  OnBodyFrame,
  Point,
  SignaturePainter,
  SignatureTable,
  SkillSignature,
} from "./skill-signatures.js";
import { STACK_HEIGHT } from "./sprite-stack.js";
import { quadrupedBack } from "./stack-beasts.js";
import { bondBounds, paintRakes, petPoint, settled, wornMark } from "./steel-bonds.js";
import { TAWNY, TAWNY_DARK, TAWNY_LIT } from "./steel-pounces.js";
import { ELITE_GOLD, lerpPoint, step, turn } from "./steel-vocab.js";

/** The pet's drawn radius, px: every pet is the wolf, a `beast`. */
export const PET_RADIUS = CREATURE_DRAWN_RADIUS.beast;
/** The tend's length on a body of radius `r`, px: rim to rim and a hand past each. */
export const tendLength = (r: number): number => 2 * r + 4;
/** How long the hand's pass takes, s. */
export const TEND_SECONDS = 0.4;
/** How long the rouse takes to fling out, s, and how long it lasts. */
export const ROUSE_SECONDS = 0.5;
export const ROUSE_LIFE = 1.6;
/** How far up the screen the tend lies over the feet, px: the pet's spine, the Ranger's chest. */
export const SPINE_UP = 3.6;
export const CHEST_UP = 4.9;
/** The band's width, its outline's, and its bulge up the screen at its middle, px. */
const BAND_WIDE = 2.4;
const OUTLINE = 1.2;
const BULGE = 1.6;
/** The band's points, the hand point's radius, and the gap between fur ticks, px. */
const BAND_POINTS = 9;
const HAND_R = 1.7;
const TICK_APART = 4;
/** The rouse's fling, r+1 to r+7, and its drop below the feet, px. */
const ROUSE_FROM = 1;
const ROUSE_TO = 7;
const ROUSE_DROP = 2;
/** The cast's hand point: forward of the feet by a share of the body, and up, px. */
const HAND_FORWARD = 0.8 * ACTOR_RADIUS;
const HAND_UP = 2.5;
/** The cast's ticks: how far out they start and end, their length and spread. */
const CAST_FROM = 5;
const CAST_TO = 1.5;
const CAST_TICK = 3;
const CAST_SPREAD = 0.7;
/**
 * The hackles' ridge: on a pet ahead of its middle and behind it, in radii; on
 * a standing body half its length, in radii, and how high the shoulders are
 * (the garments' `shoulderY`), in its `tall`; and its width, px.
 */
const RIDGE_AHEAD = 0.25;
const RIDGE_BEHIND = 0.85;
const RIDGE_HALF = 0.55;
const SHOULDER_UP = 1.7 / STACK_HEIGHT;
const RIDGE_WIDE = 1.4;
/** Where each tooth stands along the ridge, half its base, its height and its lean on the move, px. */
const TEETH = [0.12, 0.37, 0.62, 0.87];
const TOOTH_HALF = 0.9;
const TOOTH_TALL = 2.2;
const TOOTH_LEAN = 1.1;

/** A body a mark lies on: its feet, the way it faces, and its drawn radius. */
interface Tended {
  readonly at: Point;
  readonly facing: Point;
  readonly radius: number;
  /** Whether it is the Ranger's own body, read as the hit at her feet. */
  readonly ranger: boolean;
}

/**
 * The body a hit is, or `undefined` when whose body it is cannot be read:
 * the Ranger's when its feet are hers, at a body's radius; any other is a
 * pet, at the wolf's. Never from `tall`: a knocked-down player is low too.
 */
export function tendedOf(frame: ImpactFrame, hit: ImpactHit): Tended | undefined {
  const feet = frame.casterFeet;
  if (feet === undefined) {
    return undefined;
  }
  const ranger = feet.x === hit.at.x && feet.y === hit.at.y;
  return {
    at: hit.at,
    facing: hit.facing,
    radius: ranger ? ACTOR_RADIUS : PET_RADIUS,
    ranger,
  };
}

/** A stroke with a dark outline under it. */
function outlined(
  painter: SignaturePainter,
  points: readonly Point[],
  width: number,
  colour: number,
  alpha: number,
): void {
  painter.lineStyle(width + OUTLINE, TAWNY_DARK, alpha);
  painter.strokePoints(points, false);
  painter.lineStyle(width, colour, alpha);
  painter.strokePoints(points, false);
}

/** A lit dot with a dark edge. */
function dot(
  painter: SignaturePainter,
  at: Point,
  radius: number,
  colour: number,
  edge: number,
  alpha: number,
): void {
  painter.fillStyle(colour, alpha);
  painter.fillCircle(at.x, at.y, radius);
  painter.lineStyle(edge, TAWNY_DARK, alpha);
  painter.strokeCircle(at.x, at.y, radius);
}

// --- The tend ----------------------------------------------------------------------

/**
 * The tend on `body`: the hand passes across it over `TEND_SECONDS`
 * (`k` 0..1), always sideways, the way the family heals: along the spine
 * head to tail on the pet, across the chest the way she faces on the
 * Ranger, east or west by its facing's x alone, a body facing straight
 * north or south counting as east, a lit point at the band's leading end
 * and a fur tick left every 4 px, leaning back off the band.
 */
function paintTend(
  painter: SignaturePainter,
  body: Tended,
  k: number,
  alpha: number,
  elite: boolean,
): void {
  const east = body.facing.x >= 0 ? 1 : -1;
  const v = { x: body.ranger ? east : -east, y: 0 };
  const up = { x: 0, y: -1 };
  const len = tendLength(body.radius);
  const middle = { x: body.at.x, y: body.at.y - (body.ranger ? CHEST_UP : SPINE_UP) };
  const start = step(middle, v, -len / 2);
  const band = Array.from({ length: BAND_POINTS }, (_, index) => {
    const t = (index / (BAND_POINTS - 1)) * k;
    return step(step(start, v, len * t), up, BULGE * Math.sin(Math.PI * t));
  });
  outlined(painter, band, BAND_WIDE, TAWNY, alpha);
  painter.lineStyle(1, TAWNY_LIT, alpha);
  painter.strokePoints(band.slice(-3), false);
  if (elite) {
    painter.lineStyle(0.6, ELITE_GOLD, alpha);
    painter.strokePoints(band, false);
  }
  dot(painter, band[BAND_POINTS - 1] ?? start, HAND_R, TAWNY_LIT, 0.6, alpha);
  for (let d = 3; d < len * k - 3; d += TICK_APART) {
    const root = step(step(start, v, d), up, BULGE * Math.sin((Math.PI * d) / len) + 1.3);
    const tip = step(step(root, v, -1.4), up, 1.8);
    painter.lineStyle(0.8, TAWNY_LIT, 0.9 * alpha);
    painter.lineBetween(root.x, root.y, tip.x, tip.y);
  }
}

/** The tend's alpha at `age`: whole through the pass, then gone by the air cap. */
function tendAlpha(age: number): number {
  return age > TEND_SECONDS ? Math.max(0, 1 - (age - TEND_SECONDS) / (AIR_CAP - TEND_SECONDS)) : 1;
}

// --- The rouse ---------------------------------------------------------------------

/** A flat oval's outline round `c`, from angle `from` to `to`. */
function arc(c: Point, rx: number, ry: number, from: number, to: number, count: number): Point[] {
  return Array.from({ length: count + 1 }, (_, index) => {
    const a = from + ((to - from) * index) / count;
    return { x: c.x + Math.cos(a) * rx, y: c.y + Math.sin(a) * ry };
  });
}

/**
 * The rouse at `feet`: a flat ring flung r+1 to r+7 over `ROUSE_SECONDS`
 * (`k` 0..1), a dark ring under a tawny one, its upper arc lit, and six fur
 * flecks thrown with it, never past r+7. Nothing on the body itself.
 */
function paintRouse(
  painter: SignaturePainter,
  feet: Point,
  k: number,
  alpha: number,
  elite: boolean,
): void {
  const c = { x: feet.x, y: feet.y + ROUSE_DROP };
  const rx = PET_RADIUS + ROUSE_FROM + (ROUSE_TO - ROUSE_FROM) * k;
  const ry = rx * VIEW_SQUASH;
  const ring = arc(c, rx, ry, 0, 2 * Math.PI, 24);
  painter.lineStyle(2.6, TAWNY_DARK, alpha);
  painter.strokePoints(ring, true);
  painter.lineStyle(1.4, TAWNY, alpha);
  painter.strokePoints(ring, true);
  const lit = arc(c, rx, ry, Math.PI, 2 * Math.PI, 12);
  painter.lineStyle(0.7, TAWNY_LIT, alpha);
  painter.strokePoints(lit, false);
  if (elite) {
    painter.lineStyle(0.4, ELITE_GOLD, alpha);
    painter.strokePoints(lit, false);
  }
  const out = PET_RADIUS + ROUSE_FROM + 0.5 + (ROUSE_TO - ROUSE_FROM - 0.5) * k;
  for (let index = 0; index < 6; index += 1) {
    const a = 0.3 + (index * Math.PI) / 3;
    const fleck = { x: c.x + Math.cos(a) * out, y: c.y + Math.sin(a) * 0.5 * out };
    dot(painter, fleck, 1.1, index % 2 === 1 ? TAWNY_LIT : TAWNY, 0.4, alpha);
  }
}

/** The rouse's alpha at `age`: whole through the fling, then gone by its life. */
function rouseAlpha(age: number): number {
  return age > ROUSE_SECONDS
    ? Math.max(0, 1 - (age - ROUSE_SECONDS) / (ROUSE_LIFE - ROUSE_SECONDS))
    : 1;
}

// --- The cast ----------------------------------------------------------------------

/** Where the cast's ticks stand, 0 to 1, and how strong they are, for a beat. */
function castOf(beat: CastBeat, reducedMotion: boolean): { k: number; alpha: number } {
  if (beat.phase === "casting") {
    return { k: reducedMotion ? 1 : clamp01(beat.progress), alpha: 1 };
  }
  if (beat.phase === "released") {
    return { k: 1, alpha: 1 - clamp01(beat.since / FLASH_SECONDS) };
  }
  return {
    k: reducedMotion ? 1 : clamp01(beat.progress),
    alpha: 1 - clamp01(beat.since / FIZZLE_SECONDS),
  };
}

/** The Ranger's hand point for the cast: ahead of her feet along her facing, and up. */
export function castHand(feet: Point, facing: Point): Point {
  const ahead = step(feet, facing, HAND_FORWARD);
  return { x: ahead.x, y: ahead.y - HAND_UP };
}

/**
 * The cast, one for the four: at the hand point, three fur ticks 0.7 rad
 * apart gathering from 8 px out to 1.5 px as the bar fills, and the hand
 * point forming. Released, it fades at 1.5 px; stopped, where it stood.
 */
export const TEND_CAST: CastArt = {
  paintGround() {
    // Nothing at the feet: the cast is at the hand.
  },
  paintAir(painter, frame: CastFrame) {
    const { k, alpha } = castOf(frame.beat, frame.reducedMotion);
    if (alpha <= 0) {
      return;
    }
    const hand = castHand(frame.feet, frame.facing);
    dot(painter, hand, 1.8, TAWNY_LIT, 0.5, alpha * (0.25 + 0.75 * k));
    const inner = CAST_FROM - (CAST_FROM - CAST_TO) * k;
    for (const spread of [-CAST_SPREAD, 0, CAST_SPREAD]) {
      const way = turn(frame.facing, spread);
      const outer = step(hand, way, inner + CAST_TICK);
      const near = step(hand, way, inner);
      outlined(painter, [outer, near], 1.3, TAWNY, alpha);
      painter.lineStyle(0.6, TAWNY_LIT, alpha);
      painter.lineBetween((outer.x + near.x) / 2, (outer.y + near.y) / 2, near.x, near.y);
    }
  },
};

// --- The hackles -------------------------------------------------------------------

/** Whether the frame's body is a pet, lying along the ground, and not one that stands. */
const isPet = ({ radius }: OnBodyFrame): boolean => radius < ACTOR_RADIUS;

/** The ridge: along the drawn back from front to back on a pet, level across the shoulders on a standing body. */
export function ridgeOf(frame: OnBodyFrame): [Point, Point] {
  const { at, radius, tall } = frame;
  if (isPet(frame)) {
    const back = quadrupedBack();
    return [petPoint(frame, RIDGE_AHEAD, back), petPoint(frame, -RIDGE_BEHIND, back)];
  }
  const y = at.y - tall * SHOULDER_UP;
  return [
    { x: at.x - radius * RIDGE_HALF, y },
    { x: at.x + radius * RIDGE_HALF, y },
  ];
}

/** How far the teeth lean against the way the body moves: along the ground on a pet, sideways on a standing body. */
function leanOf(frame: OnBodyFrame): Point {
  const { x, y } = frame.moving ?? { x: 0, y: 0 };
  return { x: -x * TOOTH_LEAN, y: isPet(frame) ? -y * TOOTH_LEAN * VIEW_SQUASH : 0 };
}

/**
 * The hackles: the ridge with its gold hairline and four lit teeth standing
 * up the screen off it, rising from `startedAt`, so again on a recast, and
 * leaning back while this body moves.
 */
function paintHackles(painter: SignaturePainter, frame: OnBodyFrame, alpha: number): void {
  const [front, back] = ridgeOf(frame);
  outlined(painter, [front, back], RIDGE_WIDE, TAWNY, alpha);
  painter.lineStyle(0.5, ELITE_GOLD, alpha);
  painter.lineBetween(front.x, front.y, back.x, back.y);
  const tall = TOOTH_TALL * settled(frame);
  const lean = leanOf(frame);
  for (const along of TEETH) {
    const root = lerpPoint(front, back, along);
    const tooth = [
      { x: root.x + TOOTH_HALF, y: root.y },
      { x: root.x - TOOTH_HALF, y: root.y },
      { x: root.x + lean.x, y: root.y - tall + lean.y },
    ];
    painter.fillStyle(TAWNY_LIT, alpha);
    painter.fillPoints(tooth, true);
    painter.lineStyle(0.5, TAWNY_DARK, alpha);
    painter.strokePoints(tooth, true);
  }
}

/** Everything the hackles reach: board O's box, and up to a standing body's top. */
function hacklesBounds(x: number, y: number, tall: number, radius: number): Box {
  const box = bondBounds(x, y, tall, radius);
  return { ...box, top: Math.min(box.top, y - tall) };
}

/** The as One pair's fade in: a recast while worn never fades it again. */
function asOneIn(frame: OnBodyFrame): number {
  return frame.renewedAt === null ? settled(frame) : 1;
}

// --- The skills ---------------------------------------------------------------------

/** The box round a hit's feet: the Ranger's tend, the rouse, inside r+8 of a body. */
export function companionBounds(at: Point): Box {
  const reach = ACTOR_RADIUS + 8;
  return { left: at.x - reach, top: at.y - reach, right: at.x + reach, bottom: at.y + reach };
}

/** The tend on every healed hit, the rouse on every raised one, each on its own body. */
function care(elite: boolean, apart: boolean): ImpactArt {
  const still = (frame: ImpactFrame): boolean => frame.reducedMotion;
  const art: ImpactArt = {
    life(frame) {
      const raised = frame.hits.some((hit) => hit.raised);
      if (still(frame)) {
        return raised ? ROUSE_SECONDS : STILL_FLASH;
      }
      return raised ? ROUSE_LIFE : AIR_CAP;
    },
    paintGround(painter, frame) {
      const k = still(frame) ? 1 : clamp01(frame.age / ROUSE_SECONDS);
      const alpha = still(frame) ? 1 : rouseAlpha(frame.age);
      if (alpha <= 0) {
        return;
      }
      for (const hit of frame.hits) {
        if (hit.raised) {
          paintRouse(painter, hit.at, k, alpha, elite);
        }
      }
    },
    paintAir(painter, frame) {
      const k = still(frame) ? 1 : clamp01(frame.age / TEND_SECONDS);
      const alpha = still(frame) ? 1 : tendAlpha(frame.age);
      if (alpha <= 0) {
        return;
      }
      for (const hit of frame.hits) {
        const body = hit.healed >= 1 ? tendedOf(frame, hit) : undefined;
        if (body !== undefined) {
          paintTend(painter, body, k, alpha, elite);
        }
      }
    },
    bounds: (x, y) => companionBounds({ x, y }),
  };
  return apart ? { ...art, hitBounds: companionBounds } : art;
}

function careSignature(elite: boolean, apart: boolean): SkillSignature {
  return capped({ cast: TEND_CAST, impact: care(elite, apart) });
}

/** Comfort Animal: the cast; the tend along a living pet's spine, or the rouse at a dead one's feet. */
export const COMFORT_ANIMAL = careSignature(false, false);
/** Revive Animal: the cast; a rouse at each raised pet's feet, its hits apart. */
export const REVIVE_ANIMAL = careSignature(false, true);
/** Companionship: the cast; the tend on the one healed body, the Ranger's chest or the pet's spine. */
export const COMPANIONSHIP = careSignature(false, false);
/** Heal as One: the cast, no gold; the gold-ridged tend on each healed body, the gold-arced rouse. */
export const HEAL_AS_ONE = careSignature(true, true);
/** Rampage as One: the hackles on both bodies, each at its own radius and its own `moving`. */
export const RAMPAGE_AS_ONE = capped({
  onBody: { ...wornMark("rampage-as-one", paintHackles, asOneIn), bounds: hacklesBounds },
});
/** Feral Aggression: the furies' crossed rakes on the pet's bare rim, nothing on the Ranger. */
export const FERAL_AGGRESSION = capped({
  onBody: wornMark("feral-aggression", paintRakes, asOneIn),
});

export const STEEL_COMPANIONS_SIGNATURES: SignatureTable = {
  // Beast Mastery, the heals and the raises: the hand across and the beast shaking itself up (#5682).
  "ranger.comfort-animal": COMFORT_ANIMAL,
  "ranger.revive-animal": REVIVE_ANIMAL,
  "ranger.companionship": COMPANIONSHIP,
  "ranger.heal-as-one": HEAL_AS_ONE,
  "ranger.rampage-as-one": RAMPAGE_AS_ONE,
  "ranger.feral-aggression": FERAL_AGGRESSION,
};
