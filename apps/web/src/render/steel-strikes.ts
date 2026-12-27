/**
 * The steel strikes (#5656, Ranger slice 1N1 of #5273), after
 * `docs/art/5273-steel-strikes-study.md`: board N, Beast Mastery's seven pet
 * attacks that are not a Pounce or a Lunge. The beast tears: the delivery is
 * board M's (`steel-pounces.ts`), armed by the Ranger and landed by the pet,
 * and only the landing reaches the client. Where board M's spring arrives,
 * board N's strike is already there: one short ragged tawny rent on the
 * foe's near rim at chest height, leaning a little toward the pet, that
 * opens and closes in 300 ms. Nothing travels. Ferocious Strike's, the one
 * elite, is a sixth longer, a third broader and gold-rimmed; on a lying foe
 * the tear lies lower and shorter.
 *
 * The near side is board M's own read, kept by the strike's seed, and the
 * foe's `tall` is read once beside it: nothing follows the pet if it walks
 * on, nor the foe if it stands up. Each rider is one bold thing at the
 * tear, keyed on its own field of the hit that carries it, and borrowed
 * whole: board A's barb dust behind the feet on `applied` crippled (the
 * hobble), board H's burst without its gold ring on `applied` poison (the
 * venom), board B's daze stars from the rent on `applied` dazed, and
 * Melandru's Assault's spread, a smaller tear on each later hit with
 * `damage`, on that foe's rim facing the first. Nothing keys on an amount,
 * nothing of ours loops, and nothing reaches past r+8 or over the bar line.
 * Under reduced motion each landing holds one frame.
 */

import { ACTOR_RADIUS } from "./arena-snapshot.js";
import type { Box } from "./graphics-cull.js";
import { capped } from "./signature-kit.js";
import type {
  ImpactArt,
  ImpactFrame,
  ImpactHit,
  Point,
  SignaturePainter,
  SignatureTable,
  SkillSignature,
} from "./skill-signatures.js";
import { LYING_LIFTS, STACK_STEP } from "./sprite-stack.js";
import { HANDOVER_SECONDS, dustPuffs, struck } from "./steel-arrows.js";
import { daze } from "./steel-interrupts.js";
import {
  REACH_PAST,
  SHADOW,
  STILL_SECONDS,
  TAWNY,
  TAWNY_DARK,
  TAWNY_LIT,
  barOf,
  fadeOf,
  hitReadOf,
  loc,
  pounceBounds,
  progressOf,
  shape,
  sideOf,
  type Foe,
  type HitRead,
} from "./steel-pounces.js";
import { paintVenomBurst, type BurstDrop } from "./steel-venoms.js";
import { ELITE_GOLD } from "./steel-vocab.js";

/** How long each beat plays, s: the tear, and its riders. */
export const TEAR_SECONDS = 0.3;
export const HOBBLE_SECONDS = HANDOVER_SECONDS;
export const VENOM_SECONDS = 0.5;
export const DAZE_SECONDS = HANDOVER_SECONDS;
/** Where each beat holds under reduced motion, as a share of its life: the tear open, the drops out. */
const TEAR_STILL = 0.45;
const VENOM_STILL = 0.6;
const HOBBLE_STILL = 0.5;
/** The spread's tear, as a share of the plain one. */
export const SPREAD_SCALE = 0.62;
/** A lying foe's tear, as a share of a standing one's length. */
const LOW_LONG = 0.72;
/** The tallest a lying figure stands, in radii: a lift over its head and visor, under any flat body. */
const LYING_TALLEST = (LYING_LIFTS + 1) * STACK_STEP;

/** How the tear is cut: Ferocious Strike's heavy one, a lying foe's low one, the spread's smaller one. */
interface Cut {
  readonly heavy: boolean;
  readonly low: boolean;
  readonly scale: number;
}

/** Whether a body `tall` high lies: a lying figure's height, never a standing one's nor a flat body's. */
export function lies(tall: number, radius: number): boolean {
  return tall < LYING_TALLEST * radius;
}

/** The tear's centre, local px about the foe's feet, side +1: on the near rim at chest height, or lower and further in on a lying foe. */
function centreOf(foe: Foe, low: boolean): Point {
  return low ? { x: foe.radius - 5, y: 3 } : { x: foe.radius - 4, y: -3 };
}

/** How open the tear is at `k`: opening over its first 30 %, held, closing from 60 %. */
function openAt(k: number): number {
  return Math.min(1, k / 0.3) * (k > 0.6 ? Math.max(0, 1 - (k - 0.6) / 0.4) : 1);
}

// --- The tear ----------------------------------------------------------------------

/** The tear's axis, px, side +1: 22 px long at full size, its top end leaning toward the pet. */
const AXIS = { x: 3.6, y: -10.5 } as const;
/** Its half breadth at the middle, px: the plain rent's and the heavy one's. */
const TEAR_HALF = 3.3;
const HEAVY_HALF = 4.3;
/** How far the flaps flare past the lips, px. */
const FLAP_PAST = 3.4;
/** The torn flaps: where each sits along the rent, -1 to 1, and which lip it flares off. */
const FLAPS = [
  [-0.45, 1],
  [0.35, 1],
  [-0.2, -1],
  [0.55, -1],
] as const;
/** How many steps along the rent each lip has. */
const LIP_STEPS = 8;

/**
 * The tear: one ragged rent, tawny lips round a dark split, leaning toward
 * the pet, its two lips zigging out of step so it is torn and not a leaf,
 * two lit flaps flaring off each lip, the north-west light along its west
 * lip and a soft shadow under it. It opens over the first 30 % of its life,
 * holds and closes from 60 %. Every point is held inside r+8 of the foe and
 * under its bar line.
 */
function paintTear(painter: SignaturePainter, foe: Foe, k: number, cut: Cut): void {
  const w = openAt(k);
  if (w <= 0) {
    return;
  }
  const alpha = 0.97;
  const long = cut.scale * (cut.low ? LOW_LONG : 1) * (cut.heavy ? 1.16 : 1);
  const half = (cut.heavy ? HEAVY_HALF : TEAR_HALF) * cut.scale * w;
  const c = centreOf(foe, cut.low);
  const ax = { x: AXIS.x * long, y: AXIS.y * long };
  const length = Math.hypot(ax.x, ax.y);
  const n = { x: -ax.y / length, y: ax.x / length };
  const local = (q: number, off: number): Point => ({
    x: c.x + ax.x * q + n.x * off,
    y: c.y + ax.y * q + n.y * off,
  });
  const at = (p: Point): Point => loc(foe, p.x, p.y);
  const lipA: Point[] = [];
  const lipB: Point[] = [];
  const slitA: Point[] = [];
  const slitB: Point[] = [];
  for (let index = 0; index <= LIP_STEPS; index += 1) {
    const q = -1 + (2 * index) / LIP_STEPS;
    const envelope = Math.sqrt(Math.max(0, 1 - q * q));
    const jagA = index % 2 === 0 ? 1 : 0.55;
    const jagB = index % 2 === 1 ? 1 : 0.55;
    lipA.push(local(q, half * envelope * jagA));
    lipB.push(local(q, -half * envelope * jagB));
    slitA.push(local(q * 0.86, half * 0.38 * envelope));
    slitB.push(local(q * 0.86, -half * 0.38 * envelope));
  }
  const outline = [...lipA, ...[...lipB].reverse()];
  // Its shadow, cast down and to the east, inside the reach as the rent is.
  painter.fillStyle(SHADOW, 0.35 * alpha);
  painter.fillPoints(
    outline.map((p) => loc(foe, p.x + foe.side * 0.84, p.y + 1.12)),
    true,
  );
  const flare = FLAP_PAST * w * cut.scale * (cut.heavy ? 1.25 : 1);
  for (const [q, lip] of FLAPS) {
    const envelope = Math.sqrt(1 - q * q);
    const base = half * envelope * 0.8 * lip;
    const tip = (half * envelope + flare) * lip;
    shape(
      painter,
      [local(q - 0.13, base), local(q + 0.05, tip), local(q + 0.13, base)].map(at),
      TAWNY_LIT,
      TAWNY_DARK,
      0.9,
      alpha,
    );
  }
  const rent = outline.map(at);
  shape(painter, rent, TAWNY, TAWNY_DARK, cut.heavy ? 1.6 : 1.3, alpha);
  painter.fillStyle(TAWNY_DARK, alpha);
  painter.fillPoints([...slitA, ...[...slitB].reverse()].map(at), true);
  // The lit lip, the west one: lip A is the pet's side.
  painter.lineStyle(0.9, TAWNY_LIT, 0.9 * alpha);
  painter.strokePoints((foe.side > 0 ? lipB : lipA).slice(1, LIP_STEPS).map(at), false);
  if (cut.heavy) {
    painter.lineStyle(1, ELITE_GOLD, alpha);
    painter.strokePoints(rent, true);
  }
}

// --- The riders --------------------------------------------------------------------

/** The hobble's puffs: from r-4 out on the far side and 6 px down, trailing off down the far rim, side +1. */
const HOBBLE_IN = 4;
const HOBBLE_DOWN = 6;
const HOBBLE_WAY = { x: -2 / Math.sqrt(5), y: 1 / Math.sqrt(5) } as const;

/**
 * The hobble, on `applied` crippled: board A's barb's three dust puffs with
 * no shaft and no barbs, set behind the feet on the far side from the pet
 * and trailing off the far lower rim, so they clear the figure, swelling and
 * fading over 400 ms before the renderer's Crippled dust takes over.
 */
function paintHobble(painter: SignaturePainter, foe: Foe, t: number): void {
  const from = {
    x: foe.at.x - foe.side * (foe.radius - HOBBLE_IN),
    y: foe.at.y + HOBBLE_DOWN,
  };
  const ground = { x: foe.side * HOBBLE_WAY.x, y: HOBBLE_WAY.y };
  const across = { x: -foe.side * HOBBLE_WAY.y, y: HOBBLE_WAY.x };
  dustPuffs(painter, from, 0, ground, across, t);
}

/** The venom's three drops round the line toward the pet, side +1: the middle one flies farthest. */
const VENOM_DROPS = [
  { turn: -1.1, reach: 4 },
  { turn: -0.15, reach: 5.5 },
  { turn: 0.85, reach: 4 },
] as const;
const VENOM_EAST: readonly BurstDrop[] = VENOM_DROPS;
const VENOM_WEST: readonly BurstDrop[] = VENOM_DROPS.map((drop) => ({ ...drop, turn: -drop.turn }));

/**
 * The venom, on `applied` poison: board H's burst without its gold ring, a
 * venom bead in the split and three drops thrown out of the rent toward the
 * pet's side, fading from 80 % of its 500 ms before the renderer's bubbles.
 */
function paintVenom(painter: SignaturePainter, foe: Foe, low: boolean, k: number): void {
  const c = centreOf(foe, low);
  const entry = loc(foe, c.x, c.y);
  const drops = foe.side > 0 ? VENOM_EAST : VENOM_WEST;
  const back = { x: foe.side, y: 0 };
  paintVenomBurst(painter, entry, back, foe.top, k, fadeOf(k, 0.8), drops, false);
}

// --- The seven ---------------------------------------------------------------------

/** How a board N strike lands: the tear's cut, and its riders. */
interface Strike {
  /** Ferocious Strike's heavy gold-rimmed tear. */
  readonly heavy?: true;
  /** Board A's dust on `applied` crippled: Maiming Strike. */
  readonly hobble?: true;
  /** Board H's burst, no ring, on `applied` poison: Poisonous Bite. */
  readonly venom?: true;
  /** Board B's daze stars on `applied` dazed: Bestial Mauling. */
  readonly daze?: true;
  /** The smaller tear on each later hit with damage: Melandru's Assault. */
  readonly spread?: true;
}

/**
 * The strike's read of the hit at `index`: the struck foe by board M's
 * near side, any other hit facing the struck foe, x only, one straight
 * north or south counting as west; each with its `tall` then.
 */
function readAt(frame: ImpactFrame, foe: ImpactHit, index: number): HitRead {
  const hit = frame.hits[index] ?? foe;
  return hitReadOf(frame, foe, index, () => ({
    side: hit === foe ? sideOf(frame, foe) : foe.at.x > hit.at.x ? 1 : -1,
    tall: hit.tall,
  }));
}

/** The frame round `hit` for its marks: its live feet and bar line, its kept side. */
function foeOf(frame: ImpactFrame, hit: ImpactHit, read: HitRead): Foe {
  return {
    at: hit.at,
    side: read.side,
    radius: frame.radius,
    reach: frame.radius + REACH_PAST,
    top: barOf(hit),
  };
}

/** The box round any hit's feet, up to any bar line over it: the spread on each splashed foe. */
export function spreadBounds(at: Point): Box {
  return pounceBounds(at.x, at.y, ACTOR_RADIUS);
}

/**
 * The hobble on `hit` alone (board O, #5668): Maiming Strike's dust at the
 * frame's age, its side read from `casterFeet` as the strike reads it, for a
 * message whose crippled hit took no damage of its own.
 */
export function hobble(painter: SignaturePainter, frame: ImpactFrame, hit: ImpactHit): void {
  const index = frame.hits.indexOf(hit);
  const t = progressOf(frame, HOBBLE_SECONDS, HOBBLE_STILL);
  paintHobble(painter, foeOf(frame, hit, readAt(frame, hit, index)), t);
}

function land(strike: Strike): ImpactArt {
  const seconds = Math.max(
    TEAR_SECONDS,
    strike.hobble === true ? HOBBLE_SECONDS : 0,
    strike.venom === true ? VENOM_SECONDS : 0,
    strike.daze === true ? DAZE_SECONDS : 0,
  );
  const life = (frame: ImpactFrame): number =>
    frame.reducedMotion ? Math.max(seconds, STILL_SECONDS) : seconds;
  // Whether a beat of `beat` s still shows: under reduced motion each holds for the strike's life.
  const showing = (frame: ImpactFrame, beat: number): boolean =>
    frame.age < (frame.reducedMotion ? life(frame) : beat);
  // Each hit of the strike with the foe's frame round it and whether it lay, for every hit `keep` takes.
  const each = (
    frame: ImpactFrame,
    keep: (hit: ImpactHit, index: number, first: number) => boolean,
    paint: (hit: ImpactHit, foe: Foe, low: boolean) => void,
  ): void => {
    const first = struck(frame);
    if (first === undefined) {
      return;
    }
    const firstIndex = frame.hits.indexOf(first);
    frame.hits.forEach((hit, index) => {
      if (keep(hit, index, firstIndex)) {
        const read = readAt(frame, first, index);
        paint(hit, foeOf(frame, hit, read), lies(read.tall, frame.radius));
      }
    });
  };
  const art: ImpactArt = {
    life,
    paintGround(painter, frame) {
      if (strike.hobble !== true || !showing(frame, HOBBLE_SECONDS)) {
        return;
      }
      const t = progressOf(frame, HOBBLE_SECONDS, HOBBLE_STILL);
      each(
        frame,
        (hit) => hit.applied.includes("crippled"),
        (_, foe) => {
          paintHobble(painter, foe, t);
        },
      );
    },
    paintAir(painter, frame) {
      if (showing(frame, TEAR_SECONDS)) {
        const k = progressOf(frame, TEAR_SECONDS, TEAR_STILL);
        const heavy = strike.heavy === true;
        each(
          frame,
          (_, index, first) => index === first,
          (_, foe, low) => {
            paintTear(painter, foe, k, { heavy, low, scale: 1 });
          },
        );
        if (strike.spread === true) {
          each(
            frame,
            (hit, index, first) => index > first && hit.damage >= 1,
            (_, foe) => {
              paintTear(painter, foe, k, { heavy: false, low: false, scale: SPREAD_SCALE });
            },
          );
        }
      }
      if (strike.venom === true && showing(frame, VENOM_SECONDS)) {
        const k = progressOf(frame, VENOM_SECONDS, VENOM_STILL);
        each(
          frame,
          (hit) => hit.applied.includes("poison"),
          (_, foe, low) => {
            paintVenom(painter, foe, low, k);
          },
        );
      }
      if (strike.daze === true) {
        each(
          frame,
          (hit) => hit.applied.includes("dazed"),
          (hit, foe, low) => {
            const c = centreOf(foe, low);
            daze(painter, frame, hit, foe.top, loc(foe, c.x, c.y));
          },
        );
      }
    },
    bounds: pounceBounds,
  };
  return strike.spread === true ? { ...art, hitBounds: spreadBounds } : art;
}

function strikeSignature(strike: Strike): SkillSignature {
  return capped({ impact: land(strike) });
}

/** Brutal Strike: the tear alone; its low-Health bonus is an amount. */
export const BRUTAL_STRIKE = strikeSignature({});
/** Maiming Strike: the tear; board A's dust behind the feet on a Crippled. */
export const MAIMING_STRIKE = strikeSignature({ hobble: true });
/** Poisonous Bite: the tear; board H's burst, no ring, three drops, on a Poison. */
export const POISONOUS_BITE = strikeSignature({ venom: true });
/** Bestial Mauling: the tear, low on a lying foe; board B's daze stars on a Dazed. */
export const BESTIAL_MAULING = strikeSignature({ daze: true });
/** Scavenger Strike: Brutal Strike's twin on the frame; the Ranger's Energy is off it. */
export const SCAVENGER_STRIKE = strikeSignature({});
/** Ferocious Strike: the heavy tear under the gold rim, nothing else. */
export const FEROCIOUS_STRIKE = strikeSignature({ heavy: true });
/** Melandru's Assault: the tear; the smaller tear on each foe its splash struck. */
export const MELANDRUS_ASSAULT = strikeSignature({ spread: true });

export const STEEL_STRIKES_SIGNATURES: SignatureTable = {
  // Beast Mastery, the strikes: the tear, the hobble, the venom, the daze, the spread and the gold rim (#5656).
  "ranger.brutal-strike": BRUTAL_STRIKE,
  "ranger.maiming-strike": MAIMING_STRIKE,
  "ranger.poisonous-bite": POISONOUS_BITE,
  "ranger.bestial-mauling": BESTIAL_MAULING,
  "ranger.scavenger-strike": SCAVENGER_STRIKE,
  "ranger.ferocious-strike": FEROCIOUS_STRIKE,
  "ranger.melandrus-assault": MELANDRUS_ASSAULT,
};
