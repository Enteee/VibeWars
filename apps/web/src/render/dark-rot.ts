import { cueColourOf } from "./body-conditions.js";
import { chestOf, curseSnap, strikeHandOf, strikeSide } from "./dark-curses.js";
import { priced } from "./dark-gifts.js";
import { burst, darkPalm } from "./dark-steals.js";
import {
  across,
  airFade,
  between,
  DARK_DEEP,
  DARK_PULSE,
  DARK_RIM,
  DARK_SMOKE,
  darkPulse,
  droplet,
  hitSeed,
  lifeThread,
  MAROON_LIT,
  moved,
  seeded,
  smokePool,
  tendril,
  threadBeat,
  towards,
} from "./dark-strikes.js";
import {
  beadThread,
  bitten,
  DARK_CAST,
  HEAVY_CAST,
  hex,
  LIT,
  tear,
  TEAR_SECONDS,
  wearerOf,
} from "./dark-statuses.js";
import type { Box } from "./graphics-cull.js";
import {
  AIR_CAP,
  boundsAround,
  capped,
  clamp01,
  easeOut,
  none,
  TURN,
  upBody,
} from "./signature-kit.js";
import type {
  ImpactArt,
  ImpactFrame,
  ImpactHit,
  OnBodyFrame,
  Point,
  SignaturePainter,
  SignatureTable,
  SkillSignature,
} from "./skill-signatures.js";

/**
 * Curses, the rot and the conditions (#5378, ADR-0070), Necromancer slice 3C
 * of #5273, in the language of #5332, the Blood hexes and the attack curses
 * (docs/art/5273-dark-rot-study.md).
 * A condition goes on by smothering: the clot, a deep blot at the place the
 * condition's cue lives (the striking hand, the breast, the upper flank)
 * that collapses in 400 ms and sheds motes in the cue's own colour, read
 * from `body-conditions.ts`. It leaves nothing worn: the condition is the
 * renderer's cue. A touch is a palm on the chest. A plague rides a smoke
 * thread from the caster's hand into the foe, one mote per condition moved
 * in its cue's colour; the signet's thread is the pale line, no smoke.
 * The rot hexes wear the leech and the pool as every Dark hex does, and a
 * mark at a height of their own: the sores on the belly, the tick at the
 * nape, the shackles at the knees, the crust on the chest. A clot, a mote or
 * a palm plays only for what the message gave: `applied` on the hit. Nothing
 * reaches past r+6. Under reduced motion the clot holds collapsed, the
 * thread stands with its motes, the sores do not weep and the tick holds
 * its mean swell.
 */

/** The body's middle, share of the height up: what the study's places are measured from. */
const MIDDLE_AT = 0.45;

/** A place on the body as the study names it: `front` radii toward the facing, `down` radii below the middle. */
export function placeOf(frame: OnBodyFrame, front: number, down: number): Point {
  return {
    x: frame.at.x + front * strikeSide(frame) * frame.radius,
    y: upBody(frame, MIDDLE_AT).y + down * frame.tall * 0.5,
  };
}

/** The breast, where the plate cracks. */
export function breastOf(frame: OnBodyFrame): Point {
  return placeOf(frame, 0.3, -0.12);
}

/** The upper flank on the facing side, where the poison bubbles rise. */
export function flankOf(frame: OnBodyFrame): Point {
  return placeOf(frame, 0.78, -0.5);
}

/** The belly, low on the front: the sores. */
function bellyOf(frame: OnBodyFrame): Point {
  return placeOf(frame, 0.28, 0.4);
}

/** The nape, behind the head on the hex slot's side: the tick. */
function napeOf(frame: OnBodyFrame): Point {
  return { x: frame.at.x + 0.3 * frame.radius, y: upBody(frame, MIDDLE_AT).y - 0.33 * frame.tall };
}

/** The two knees, low on the rim either side of the feet: the shackles. */
function kneesOf(frame: OnBodyFrame): readonly [Point, Point] {
  const y = upBody(frame, MIDDLE_AT).y + 0.39 * frame.tall;
  return [
    { x: frame.at.x - 0.5 * frame.radius, y },
    { x: frame.at.x + 0.5 * frame.radius, y },
  ];
}

/** Between the knees: where Weaken Knees' snap starts. */
function kneeOf(frame: OnBodyFrame): Point {
  const [left, right] = kneesOf(frame);
  return between(left, right, 0.5);
}

/** The chest, where the crust sits. */
function crustOf(frame: OnBodyFrame): Point {
  return placeOf(frame, 0, -0.15);
}

/** A flat ellipse at `at`, `wide` by `tall` px half-axes. */
function ellipse(
  painter: SignaturePainter,
  at: Point,
  wide: number,
  tall: number,
  colour: number,
  alpha: number,
): void {
  const points = Array.from({ length: 12 }, (_, index) => {
    const angle = (index / 12) * TURN;
    return { x: at.x + Math.cos(angle) * wide, y: at.y + Math.sin(angle) * tall };
  });
  painter.fillStyle(colour, alpha);
  painter.fillPoints(points, true);
}

/** The lit upper edge every mark on the body keeps. */
function litEdge(painter: SignaturePainter, a: Point, b: Point, alpha: number): void {
  painter.lineStyle(LIT * 0.7, DARK_RIM, 0.75 * alpha);
  painter.lineBetween(a.x, a.y, b.x, b.y);
}

/** What draws at the caster's hand after the land, px round it: a price, a heart clot, a thread's end. */
export const HAND_REACH = 24;

export function handBounds(hand: Point): Box {
  return {
    left: hand.x - HAND_REACH,
    top: hand.y - HAND_REACH,
    right: hand.x + HAND_REACH,
    bottom: hand.y + HAND_REACH,
  };
}

// --- The clot --------------------------------------------------------------------------

/** How long a clot plays, s, and the share of that it collapses in. */
export const CLOT_SECONDS = 0.4;
const CLOT_COLLAPSE = 0.7;

/** How far a clot has collapsed, 0..1: collapsed under reduced motion. */
export function clotBeat(frame: Pick<ImpactFrame, "age" | "reducedMotion">): number {
  return frame.reducedMotion ? 1 : easeOut(clamp01(frame.age / (CLOT_SECONDS * CLOT_COLLAPSE)));
}

/** How much of a clot is left: whole, then gone by its end; whole under reduced motion. */
export function clotFade(frame: Pick<ImpactFrame, "age" | "reducedMotion">): number {
  return frame.reducedMotion
    ? 1
    : 1 -
        clamp01((frame.age - CLOT_SECONDS * CLOT_COLLAPSE) / (CLOT_SECONDS * (1 - CLOT_COLLAPSE)));
}

/**
 * The clot at `at`: the smoke clinging as a loose cloud (`k` 0) collapsing
 * to a tight deep blot lit on top (`k` 1), shedding three motes of `colour`,
 * the cue's.
 */
export function paintClot(
  painter: SignaturePainter,
  at: Point,
  colour: number,
  k: number,
  alpha: number,
): void {
  if (alpha <= 0) {
    return;
  }
  const r = 2.4 + 1.2 * (1 - k);
  painter.fillStyle(DARK_SMOKE, 0.35 * alpha);
  painter.fillCircle(at.x + 0.6, at.y + 0.8, r * 1.55 * (1 - 0.45 * k));
  painter.fillStyle(DARK_DEEP, 0.92 * alpha);
  painter.fillCircle(at.x, at.y, r);
  painter.fillStyle(DARK_SMOKE, 0.6 * alpha);
  painter.fillCircle(at.x - r * 0.25, at.y - r * 0.3, r * 0.42);
  litEdge(
    painter,
    { x: at.x - r * 0.75, y: at.y - r * 0.7 },
    { x: at.x + r * 0.45, y: at.y - r * 0.88 },
    alpha,
  );
  for (let mote = 0; mote < 3; mote += 1) {
    const angle = TURN * (0.58 + mote * 0.3);
    const p = moved(at, { x: Math.cos(angle), y: Math.sin(angle) }, r + 0.8 + 3 * k);
    painter.fillStyle(DARK_DEEP, 0.6 * k * alpha);
    painter.fillCircle(p.x + 0.4, p.y + 0.5, 1);
    painter.fillStyle(colour, 0.95 * k * alpha);
    painter.fillCircle(p.x, p.y, 0.9);
  }
}

/** The cue colour of `statusId`, or the Dark pulse for one with no cue. */
export function colourOf(statusId: string): number {
  return cueColourOf(statusId) ?? DARK_PULSE;
}

/** The hits the strike gave `statusId`: a refused or immune condition sends nothing, and gets no clot. */
function given(frame: ImpactFrame, statusId: string): ImpactHit[] {
  return frame.hits.filter((hit) => hit.applied.includes(statusId));
}

/** The clots of `statusId` at `placeAt` on every body the strike gave it. */
export function paintClots(
  painter: SignaturePainter,
  frame: ImpactFrame,
  statusId: string,
  placeAt: (wearer: OnBodyFrame) => Point,
): void {
  const k = clotBeat(frame);
  const alpha = clotFade(frame);
  for (const hit of given(frame, statusId)) {
    paintClot(painter, placeAt(wearerOf(frame, hit)), colourOf(statusId), k, alpha);
  }
}

/** A condition spell's strike: the clot of `statusId` at `placeAt` on each body given it. */
function clot(statusId: string, placeAt: (wearer: OnBodyFrame) => Point): ImpactArt {
  return {
    life: () => CLOT_SECONDS,
    paintGround: none,
    paintAir(painter, frame) {
      paintClots(painter, frame, statusId, placeAt);
    },
    bounds: boundsAround,
  };
}

/** Enfeeble (#5378): the Weakness clot on the striking hand of each body given it. */
export const ENFEEBLE: SkillSignature = capped({
  cast: DARK_CAST,
  impact: clot("weakness", strikeHandOf),
});

/** Enfeebling Blood's price: how many droplets fall from the hand into the caster's pool, and how long, s. */
const BLOOD_DROPS = 3;
const BLOOD_FALL = 0.2;

/** How far the price has fallen, 0..1, `delay` s late: halfway under reduced motion. */
function paidFall(frame: ImpactFrame, delay: number): number {
  return frame.reducedMotion ? 0.5 : clamp01((frame.age - delay) / BLOOD_FALL);
}

/** How much of the price is left: whole while it falls, then gone with a clot's end, `delay` s late. */
function paidFade(frame: ImpactFrame, delay: number): number {
  return clotFade({ ...frame, age: Math.max(0, frame.age - delay) });
}

/** The caster's own pool darkening under the price, `delay` s late: only when it paid and is in view. */
export function paintPaidPool(painter: SignaturePainter, frame: ImpactFrame, delay = 0): void {
  if (frame.casterPaid > 0 && frame.casterFeet !== undefined && frame.age >= delay) {
    const landed = frame.reducedMotion ? 1 : clamp01((frame.age - delay) / BLOOD_FALL);
    smokePool(painter, frame.casterFeet, 9, (0.3 + 0.5 * landed) * paidFade(frame, delay));
  }
}

/** The price (#5378): droplets off the casting hand into the caster's pool, `delay` s late; only when it paid and is in view. */
export function paintPaidDrops(painter: SignaturePainter, frame: ImpactFrame, delay = 0): void {
  const hand = frame.caster;
  const feet = frame.casterFeet;
  if (frame.casterPaid <= 0 || hand === undefined || feet === undefined || frame.age < delay) {
    return;
  }
  const fall = paidFall(frame, delay);
  const rnd = seeded(frame.seed * 13 + 7);
  for (let drop = 0; drop < BLOOD_DROPS; drop += 1) {
    const x = hand.x + (rnd() - 0.5) * 5;
    const y = hand.y + 3 + Math.max(4, feet.y - hand.y - 3) * clamp01(fall * (0.8 + 0.4 * rnd()));
    droplet(
      painter,
      { x, y },
      1.1,
      { x: 0, y: 1 },
      frame.reducedMotion ? 0 : 0.4,
      paidFade(frame, delay),
    );
  }
}

/** How long a price `delay` s late plays, s. */
export function paidSeconds(delay = 0): number {
  return delay + CLOT_SECONDS;
}

/**
 * Enfeebling Blood (#5378): the price first, droplets from the casting hand
 * into the caster's own pool, which darkens; a Weakness clot on each body
 * given it. The price plays only when the caster paid, and is in view.
 */
export const ENFEEBLING_BLOOD: SkillSignature = capped({
  cast: DARK_CAST,
  impact: {
    life: () => CLOT_SECONDS,
    paintGround(painter, frame) {
      paintPaidPool(painter, frame);
    },
    paintAir(painter, frame) {
      paintPaidDrops(painter, frame);
      paintClots(painter, frame, "weakness", strikeHandOf);
    },
    bounds: boundsAround,
    casterBounds: handBounds,
  },
});

/** Weaken Armor (#5378): the Cracked Armor clot on the breast of each body given it. */
export const WEAKEN_ARMOR: SkillSignature = capped({
  cast: DARK_CAST,
  impact: clot("cracked-armor", breastOf),
});

/** How far over the caster's hand its chest is, of the hand's height over its feet. */
const HEART_OVER_HAND = 0.25;

/**
 * Poisoned Heart (#5378): the heart clot on the caster's own chest, from its
 * hand and feet (the caster's own Poison makes no hit), and a flank clot on
 * each foe given Poison.
 */
export const POISONED_HEART: SkillSignature = capped({
  cast: DARK_CAST,
  impact: {
    life: () => CLOT_SECONDS,
    paintGround: none,
    paintAir(painter, frame) {
      const hand = frame.caster;
      const feet = frame.casterFeet;
      if (hand !== undefined && feet !== undefined) {
        const heart = { x: feet.x, y: hand.y - (feet.y - hand.y) * HEART_OVER_HAND };
        paintClot(painter, heart, colourOf("poison"), clotBeat(frame), clotFade(frame));
      }
      paintClots(painter, frame, "poison", flankOf);
    },
    bounds: boundsAround,
    casterBounds: handBounds,
  },
});

/** Envenom's green wisps: how many rise from the torn ring, and how high, px. */
const WISPS = 3;
const WISP_RISE = 6;

/**
 * Envenom Enchantments (#5378): on a body it stripped, the brass ring tears
 * as Strip Enchantment's does, green wisps rising from the break; the flank
 * clot only where the Poison landed. A removal with no Poison is the tear alone.
 */
export const ENVENOM_ENCHANTMENTS: SkillSignature = capped({
  cast: DARK_CAST,
  impact: {
    life: () => CLOT_SECONDS,
    paintGround: none,
    paintAir(painter, frame) {
      const t = frame.reducedMotion ? 1 : easeOut(clamp01(frame.age / TEAR_SECONDS));
      const alpha = clotFade(frame);
      for (const [index, hit] of frame.hits.entries()) {
        if (hit.removed <= 0) {
          continue;
        }
        tear(painter, frame, hit, index, t, alpha);
        const r = wearerOf(frame, hit).radius;
        const rnd = seeded(hitSeed(frame, index) + 40);
        for (let wisp = 0; wisp < WISPS; wisp += 1) {
          const x = hit.at.x - r * 0.6 + r * 0.6 * wisp + (rnd() - 0.5) * 2;
          const y = hit.at.y - WISP_RISE * t - 1.5 * wisp;
          painter.fillStyle(colourOf("poison"), (0.9 - 0.2 * wisp) * t * alpha);
          painter.fillCircle(x, y, 1.1 - 0.2 * wisp);
        }
      }
      paintClots(painter, frame, "poison", flankOf);
    },
    bounds: boundsAround,
    removalHits: true,
  },
});

// --- The palm --------------------------------------------------------------------------

/** How long the palm takes to press, s. */
const PALM_PRESS = 0.08;

/** The palm on `wearer`'s chest: the Dark palm flash and four deep fingers spread up, lit along their tops. */
function paintPalm(painter: SignaturePainter, wearer: OnBodyFrame, k: number, alpha: number): void {
  if (alpha <= 0 || k <= 0) {
    return;
  }
  const chest = chestOf(wearer);
  darkPalm(painter, chest, k * 0.8, DARK_PULSE, alpha);
  const s = -strikeSide(wearer);
  for (let finger = 0; finger < 4; finger += 1) {
    const angle = TURN * (0.69 - finger * 0.07);
    const d = { x: Math.cos(angle) * s, y: Math.sin(angle) };
    const side = across(d);
    const root = moved(chest, d, 2.2 * k);
    const tip = moved(chest, d, (5.4 + (finger === 1 || finger === 2 ? 0.8 : 0)) * k);
    const points = [
      moved(root, side, 1.05),
      moved(tip, side, 0.45),
      moved(tip, side, -0.45),
      moved(root, side, -1.05),
    ];
    painter.fillStyle(DARK_DEEP, 0.92 * alpha);
    painter.fillPoints(points, true);
    litEdge(painter, moved(root, side, 1.05), tip, alpha);
  }
}

/** How far a palm is pressed, 0..1: whole under reduced motion. */
function pressOf(frame: ImpactFrame): number {
  return frame.reducedMotion ? 1 : easeOut(clamp01(frame.age / PALM_PRESS));
}

/**
 * Enfeebling Touch (#5378): the palm on the chest of the body it touched;
 * where Weakness landed, the clot slides out from under it to the striking
 * hand as the palm lifts, 400 ms for both.
 */
export const ENFEEBLING_TOUCH: SkillSignature = capped({
  impact: {
    life: () => CLOT_SECONDS,
    paintGround: none,
    paintAir(painter, frame) {
      const alpha = clotFade(frame);
      const k = clotBeat(frame);
      for (const hit of frame.hits) {
        if (hit.healthLost <= 0 && !hit.applied.includes("weakness")) {
          continue;
        }
        const wearer = wearerOf(frame, hit);
        paintPalm(painter, wearer, pressOf(frame), alpha * (frame.reducedMotion ? 1 : 1 - 0.6 * k));
        if (hit.applied.includes("weakness")) {
          const at = between(chestOf(wearer), strikeHandOf(wearer), k);
          paintClot(painter, at, colourOf("weakness"), k, alpha);
        }
      }
    },
    bounds: boundsAround,
  },
});

// --- The plague ------------------------------------------------------------------------

/** The plague thread: when it reaches its end, s, how its motes ride it, and how far it bows, px. */
const THREAD_REACH = 0.15;
const MOTE_AT = 0.05;
const MOTE_RIDE = 0.22;
const MOTE_APART = 0.05;
const BOW = 3.5;
/** When the fork leaves the target for the copies, s. */
const FORK_AT = 0.18;
/** How long a plague plays, s: until its thread has faded out, at the cap. */
const PLAGUE_SECONDS = AIR_CAP;

/** A point `t` along the bowed thread from `from` to `to`. */
function alongThread(from: Point, to: Point, t: number): Point {
  return moved(between(from, to, t), across(towards(from, to)), Math.sin(t * Math.PI) * BOW);
}

/**
 * The plague thread from `from` into `to`, `start` s into the strike: a smoke
 * tendril, or the pale line for the signet, with one mote per condition in
 * `colours` riding it in. Under reduced motion it stands whole, its motes
 * still along it.
 */
export function paintPlague(
  painter: SignaturePainter,
  frame: ImpactFrame,
  from: Point,
  to: Point,
  colours: readonly number[],
  start: number,
  signet: boolean,
): void {
  const age = frame.age - start;
  if (!frame.reducedMotion && age <= 0) {
    return;
  }
  const alpha = airFade(frame);
  const reach = frame.reducedMotion ? 1 : clamp01(age / THREAD_REACH);
  const points = Array.from({ length: 7 }, (_, index) =>
    alongThread(from, to, (index / 6) * reach),
  );
  if (signet) {
    painter.lineStyle(1.4, DARK_DEEP, 0.6 * alpha);
    painter.strokePoints(points, false);
    painter.lineStyle(0.6, DARK_PULSE, 0.9 * alpha);
    painter.strokePoints(points, false);
  } else {
    tendril(painter, points, 1.7, 0.9 * alpha);
  }
  for (const [index, colour] of colours.entries()) {
    const t = frame.reducedMotion
      ? (index + 1) / (colours.length + 1)
      : clamp01((age - MOTE_AT - index * MOTE_APART) / MOTE_RIDE);
    if (t <= 0 || t >= 1) {
      continue;
    }
    const at = alongThread(from, to, t);
    painter.fillStyle(DARK_DEEP, 0.7 * alpha);
    painter.fillCircle(at.x + 0.4, at.y + 0.5, 1.4);
    painter.fillStyle(colour, 0.95 * alpha);
    painter.fillCircle(at.x, at.y, 1.2);
  }
}

/** The cue colours of what a body was given, in order: the motes its thread carries. */
function motesOf(hit: ImpactHit): number[] {
  return hit.applied.map(colourOf);
}

/** The bodies a plague moved conditions onto, in the message's order: the first is its target. */
function plagued(frame: ImpactFrame): ImpactHit[] {
  return frame.hits.filter((hit) => hit.applied.length > 0);
}

/**
 * A plague's strike: the thread from the caster's hand into the target's
 * chest with its motes, `signet` on the pale line; with `fork`, on from the
 * target into each copy. `palm` presses the palm on every body touched.
 */
function plague(options: { signet: boolean; fork: boolean; palm: boolean }): ImpactArt {
  return {
    life: () => PLAGUE_SECONDS,
    paintGround: none,
    paintAir(painter, frame) {
      if (options.palm) {
        for (const hit of frame.hits) {
          paintPalm(painter, wearerOf(frame, hit), pressOf(frame), airFade(frame));
        }
      }
      const [target, ...copies] = plagued(frame);
      if (target === undefined) {
        return;
      }
      const chest = chestOf(wearerOf(frame, target));
      if (frame.caster !== undefined) {
        paintPlague(painter, frame, frame.caster, chest, motesOf(target), 0, options.signet);
      }
      if (options.fork) {
        for (const copy of copies) {
          const to = chestOf(wearerOf(frame, copy));
          paintPlague(painter, frame, chest, to, motesOf(copy), FORK_AT, options.signet);
        }
      }
    },
    bounds: boundsAround,
    casterBounds: handBounds,
  };
}

/** Plague Touch (#5378): the palm on the chest, the caster's conditions riding the smoke thread into it. */
export const PLAGUE_TOUCH: SkillSignature = capped({
  impact: { ...plague({ signet: false, fork: false, palm: true }), emptyTarget: true },
});

/** Plague Sending (#5378): the price, the thread into the target, then the fork from it to each copy. */
export const PLAGUE_SENDING: SkillSignature = capped({
  cast: priced(2, DARK_CAST),
  impact: plague({ signet: false, fork: true, palm: false }),
});

/** Plague Signet (#5378, elite): the pale signet line, no smoke, one mote per condition. A failed signet sends nothing. */
export const PLAGUE_SIGNET: SkillSignature = capped({
  impact: plague({ signet: true, fork: false, palm: false }),
});

// --- Feast of Corruption ------------------------------------------------------------------

/** Feast's burst: how wide, px, and how long it swells, s; its bite's thread, s. */
const FEAST_BURST = 9;
const FEAST_SWELL = 0.1;
const FEAST_BITE = 0.3;

/**
 * Feast of Corruption (#5378, elite): #5332's burst on every body it struck;
 * on each it also stole from, a hexed one (its damage and its steal, two
 * events), Blood's bite: beads drawn out of the chest and a life thread to
 * the caster's hand. A blocked foe sends no damage and gets nothing.
 */
export const FEAST_OF_CORRUPTION: SkillSignature = capped({
  cast: HEAVY_CAST,
  impact: {
    life: () => PLAGUE_SECONDS,
    paintGround: none,
    paintAir(painter, frame) {
      const alpha = airFade(frame);
      const grow = frame.reducedMotion ? 1 : easeOut(clamp01(frame.age / FEAST_SWELL));
      const beat = threadBeat(frame, 0, FEAST_BITE);
      const k = frame.reducedMotion ? 0.5 : clamp01(frame.age / FEAST_BITE);
      let fed = false;
      for (const [index, hit] of bitten(frame).entries()) {
        const chest = chestOf(wearerOf(frame, hit));
        burst(
          painter,
          chest,
          FEAST_BURST * (0.5 + 0.5 * grow),
          seeded(hitSeed(frame, index) + 150),
          alpha,
        );
        if (hit.damage >= 2 && frame.caster !== undefined) {
          fed = true;
          beadThread(
            painter,
            chest,
            between(chest, frame.caster, 0.2),
            Math.min(1, k * 1.6 + 0.1),
            alpha,
          );
          lifeThread(painter, chest, frame.caster, hitSeed(frame, index), beat);
        }
      }
      if (fed && frame.caster !== undefined) {
        darkPulse(painter, frame.caster, 5, beat.pulse);
      }
    },
    bounds: boundsAround,
    casterBounds: handBounds,
  },
});

// --- The rot hexes -------------------------------------------------------------------------

/** How often the lowest sore weeps a bead, s on the match clock, and how far it falls, px. */
const WEEP_EVERY = 2;
const WEEP_FALL = 5;

/** Suffering's sores: three deep pocks on the belly, maroon cores, the lowest weeping a bead on the match clock. */
function paintSores(
  painter: SignaturePainter,
  frame: OnBodyFrame,
  formed: number,
  alpha: number,
): void {
  const c = bellyOf(frame);
  const s = strikeSide(frame);
  const sores = [
    { x: c.x - 3.2 * s, y: c.y - 1.2 },
    { x: c.x + 1.2 * s, y: c.y - 2.6 },
    { x: c.x + 0.4 * s, y: c.y + 2.4 },
  ];
  for (const [index, at] of sores.entries()) {
    const r = (1.9 + (index === 1 ? 0.4 : 0)) * formed;
    painter.fillStyle(DARK_SMOKE, 0.4 * alpha);
    painter.fillCircle(at.x, at.y, r * 1.3);
    painter.fillStyle(DARK_DEEP, 0.95 * alpha);
    painter.fillCircle(at.x, at.y, r);
    painter.fillStyle(MAROON_LIT, 0.95 * alpha);
    painter.fillCircle(at.x, at.y + r * 0.1, r * 0.5);
    litEdge(
      painter,
      { x: at.x - r * 0.8, y: at.y - r * 0.7 },
      { x: at.x + r * 0.5, y: at.y - r * 0.85 },
      alpha,
    );
  }
  const lowest = sores[2];
  if (!frame.reducedMotion && formed >= 1 && lowest !== undefined) {
    const weep = (frame.clock % WEEP_EVERY) / WEEP_EVERY;
    droplet(
      painter,
      { x: lowest.x, y: lowest.y + 2 + WEEP_FALL * weep },
      1,
      { x: 0, y: 1 },
      weep,
      0.9 * alpha,
    );
  }
}

/** Suffering (#5378): the leech and the sores on the belly. Worn only. */
export const SUFFERING: SkillSignature = {
  cast: DARK_CAST,
  onBody: hex(paintSores),
};

/** How far Parasitic Bond's tick has fed, 0..1: its elapsed share of its time, the mean under reduced motion. */
function swellOf(frame: OnBodyFrame): number {
  const { startedAt, endsAt } = frame;
  if (frame.reducedMotion || startedAt === null || endsAt === null || endsAt <= startedAt) {
    return 0.5;
  }
  return clamp01((frame.clock - startedAt) / (endsAt - startedAt));
}

/** The tick at the nape: a deep body swollen `swell`, lit along its back, three legs a side, a maroon head; `off` lifts it away. */
function paintTickAt(
  painter: SignaturePainter,
  frame: OnBodyFrame,
  swell: number,
  off: number,
  alpha: number,
): void {
  const nape = napeOf(frame);
  const at = { x: nape.x + 4 * off, y: nape.y - 3 * off };
  const wide = 2.3 + 1.6 * swell;
  const tall = 1.7 + 1.3 * swell;
  painter.lineStyle(0.7, DARK_DEEP, 0.9 * alpha);
  for (const side of [-1, 1]) {
    for (let leg = 0; leg < 3; leg += 1) {
      const angle = TURN * (0.5 + side * (0.1 + leg * 0.1));
      const d = { x: Math.cos(angle), y: Math.sin(angle) };
      const hip = moved(at, d, wide * 0.8);
      const knee = moved(at, d, wide * 0.8 + 1.8);
      painter.strokePoints([hip, knee, { x: knee.x, y: knee.y + 1.2 }], false);
    }
  }
  ellipse(painter, at, wide, tall, DARK_DEEP, 0.95 * alpha);
  ellipse(
    painter,
    { x: at.x - wide * 0.2, y: at.y - tall * 0.25 },
    wide * 0.55,
    tall * 0.45,
    DARK_SMOKE,
    0.55 * alpha,
  );
  litEdge(
    painter,
    { x: at.x - wide * 0.8, y: at.y - tall * 0.7 },
    { x: at.x + wide * 0.6, y: at.y - tall * 0.85 },
    alpha,
  );
  painter.fillStyle(MAROON_LIT, 0.95 * alpha);
  painter.fillCircle(at.x - wide * 1.05, at.y + tall * 0.45, 1);
}

/**
 * Parasitic Bond (#5378): the leech and the tick at the nape, swelling as
 * the hex runs. At its end the tick lets go, engorged, as the leech sinks.
 * Its heal, the end's message, has the caster as its only hit: the dark
 * pulse plays there. No thread runs between: no frame sees both bodies.
 */
export const PARASITIC_BOND: SkillSignature = capped({
  cast: DARK_CAST,
  onBody: hex(
    (painter, frame, formed, alpha) => {
      paintTickAt(painter, frame, swellOf(frame) * formed, 0, alpha * Math.min(1, formed * 2));
    },
    {
      end: (painter, frame, t) => {
        const off = frame.reducedMotion ? 0.5 : easeOut(t);
        paintTickAt(painter, frame, 1, off, 1 - t);
      },
    },
  ),
  impact: {
    life: () => FEAST_BITE,
    paintGround: none,
    paintAir(painter, frame) {
      const pulse = frame.reducedMotion ? 1 : 1 - clamp01(frame.age / FEAST_BITE);
      for (const hit of frame.hits) {
        if (hit.healed > 0) {
          darkPulse(painter, chestOf(wearerOf(frame, hit)), 5, pulse);
        }
      }
    },
    bounds: boundsAround,
  },
});

/** Weaken Knees' shackles: a deep band round each knee, lit along its top, and a chain of three links between. */
function paintShackles(
  painter: SignaturePainter,
  frame: OnBodyFrame,
  formed: number,
  alpha: number,
): void {
  const [left, right] = kneesOf(frame);
  for (const at of [left, right]) {
    const wide = 3.8 * formed;
    const tall = 2.2 * formed;
    ellipse(painter, at, wide, tall, DARK_DEEP, 0.95 * alpha);
    ellipse(
      painter,
      { x: at.x, y: at.y - tall * 0.35 },
      wide * 0.85,
      tall * 0.45,
      DARK_SMOKE,
      0.55 * alpha,
    );
    litEdge(
      painter,
      { x: at.x - wide * 0.8, y: at.y - tall * 0.9 },
      { x: at.x + wide * 0.75, y: at.y - tall },
      alpha,
    );
  }
  for (let link = 0; link < 3; link += 1) {
    const t = 0.25 + link * 0.25;
    const at = { x: left.x + (right.x - left.x) * t, y: left.y + 1.2 * Math.sin(t * Math.PI) };
    painter.lineStyle(0.9, DARK_DEEP, 0.95 * alpha * formed);
    painter.strokeCircle(at.x, at.y, 1.1);
    painter.lineStyle(0.35, DARK_RIM, 0.6 * alpha * formed);
    painter.strokeCircle(at.x, at.y - 0.25, 1.1);
  }
}

/**
 * Weaken Knees (#5378, elite): the leech, the shackles and their chain at
 * the knees. Each pulse while the bearer moves snaps from the knees. The
 * cast's own `marked` hit has no damage and paints nothing.
 */
export const WEAKEN_KNEES: SkillSignature = capped({
  cast: DARK_CAST,
  onBody: hex(paintShackles),
  impact: curseSnap(kneeOf),
});

/** Defile Flesh's crust: four deep plates over the chest with lit seams, no maroon. */
function paintCrust(
  painter: SignaturePainter,
  frame: OnBodyFrame,
  formed: number,
  alpha: number,
): void {
  const c = crustOf(frame);
  const w = 5.6 * formed;
  const h = 4.6 * formed;
  const plates: Point[][] = [
    [
      { x: c.x - w, y: c.y - h * 0.6 },
      { x: c.x - 0.4, y: c.y - h },
      { x: c.x - 0.2, y: c.y - 0.3 },
      { x: c.x - w * 0.85, y: c.y + 0.2 },
    ],
    [
      { x: c.x + 0.4, y: c.y - h * 0.9 },
      { x: c.x + w * 0.95, y: c.y - h * 0.45 },
      { x: c.x + w * 0.7, y: c.y + 0.4 },
      { x: c.x + 0.3, y: c.y - 0.1 },
    ],
    [
      { x: c.x - w * 0.8, y: c.y + 0.9 },
      { x: c.x - 0.3, y: c.y + 0.4 },
      { x: c.x - 0.6, y: c.y + h * 0.9 },
      { x: c.x - w * 0.55, y: c.y + h * 0.7 },
    ],
    [
      { x: c.x + 0.5, y: c.y + 0.6 },
      { x: c.x + w * 0.65, y: c.y + 1.1 },
      { x: c.x + w * 0.35, y: c.y + h },
      { x: c.x - 0.1, y: c.y + h * 0.85 },
    ],
  ];
  ellipse(painter, { x: c.x, y: c.y + 0.6 }, w * 1.15, h * 1.15, DARK_SMOKE, 0.35 * alpha);
  for (const plate of plates) {
    const [a, b] = plate;
    painter.fillStyle(DARK_DEEP, 0.94 * alpha);
    painter.fillPoints(plate, true);
    if (a !== undefined && b !== undefined) {
      litEdge(painter, a, b, alpha);
    }
  }
}

/** Defile Flesh (#5378): the price, the leech and the crust on the chest. Worn only: a reduced heal is the healer's number. */
export const DEFILE_FLESH: SkillSignature = {
  cast: priced(2, DARK_CAST),
  onBody: hex(paintCrust),
};

export const DARK_ROT_SIGNATURES: SignatureTable = {
  // Curses: the rot and the conditions (#5378).
  "necromancer.enfeeble": ENFEEBLE,
  "necromancer.enfeebling-blood": ENFEEBLING_BLOOD,
  "necromancer.enfeebling-touch": ENFEEBLING_TOUCH,
  "necromancer.weaken-armor": WEAKEN_ARMOR,
  "necromancer.poisoned-heart": POISONED_HEART,
  "necromancer.envenom-enchantments": ENVENOM_ENCHANTMENTS,
  "necromancer.suffering": SUFFERING,
  "necromancer.parasitic-bond": PARASITIC_BOND,
  "necromancer.weaken-knees": WEAKEN_KNEES,
  "necromancer.defile-flesh": DEFILE_FLESH,
  "necromancer.plague-touch": PLAGUE_TOUCH,
  "necromancer.plague-sending": PLAGUE_SENDING,
  "necromancer.plague-signet": PLAGUE_SIGNET,
  "necromancer.feast-of-corruption": FEAST_OF_CORRUPTION,
};
