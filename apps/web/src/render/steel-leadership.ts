/**
 * The Steel leaders (1F2, #5933), after
 * `docs/art/5273-steel-leadership-study.md`: Paragon board F, Leadership's
 * signets, its tests and the leader's own. What a leader does without a
 * word: no ring on the ground and no bark.
 *
 * - **The clasp** (a signet's cast): an iron clasp on the spear's shaft under
 *   its head, a gold line growing in it, and a steel ring tightening onto it;
 *   lit as it lets go, gone at once when stopped.
 * - **The raised line** (Signet of Return lands): a steel post with a gold
 *   spine, levered from flat to upright beside the body it raised. No light.
 * - **The jaws** (a skill that tests its foe): two steel arcs either side of
 *   it. Held, they shut, gold lit; failed, they stand open and grey, and fade.
 *   A full Paragon's Glowing Signet sends no Energy event, so it reads as failed.
 * - **The gathering** (Leader's Comfort): six gold-lined strokes drawn in to
 *   the leader from all round.
 * - **The temper** (worn): the Warrior's sliver with a gold spine. Focused
 *   Anger has the elite's ticks and hairline; Natural Temper's gold is out
 *   while its bearer is enchanted. One sliver a body, shared with the
 *   Warrior's (`ownsSliver`).
 *
 * No amount is drawn: the company counted, the Energy, the adrenaline and
 * the heal are in the numbers.
 */

import { findStatusDefinition } from "@vibewars/game-core";
import { ACTOR_RADIUS } from "./arena-snapshot.js";
import { FLASH_SECONDS } from "./cast-beats.js";
import type { Box } from "./graphics-cull.js";
import { clamp01, none, STILL_FLASH, TURN } from "./signature-kit.js";
import type {
  CastArt,
  ImpactArt,
  ImpactFrame,
  ImpactHit,
  OnBodyArt,
  OnBodyFrame,
  Point,
  SignaturePainter,
  SignatureTable,
} from "./skill-signatures.js";
import { SPINE } from "./steel-commands.js";
import {
  arc,
  frontOf,
  on,
  ownsSliver,
  paintSliver,
  RIM_IN,
  RIM_OUT,
  SLIVER_SPAN,
} from "./steel-signets.js";
import { PARAGON_GOLD } from "./steel-spears.js";
import { FADE_SECONDS } from "./steel-stances.js";
import { FOE_STEEL, IRON, SPARK, star, STEEL, STEEL_EDGE, stroke } from "./steel-vocab.js";

/** A square box `reach` round `x`, `y`. */
function square(x: number, y: number, reach: number): Box {
  return { left: x - reach, top: y - reach, right: x + reach, bottom: y + reach };
}

// --- The clasp ----------------------------------------------------------------------------

/** How far down the shaft from the spear's tip the clasp sits, and its half-length, u. */
export const CLASP_DOWN = 7;
const CLASP_HALF = 3.4;
/** The ring's radius as the cast starts and how far it tightens, u. */
const RING_FROM = 10;
const RING_IN = 6;
const CLASP_STAR = 6;

/** Every Paragon signet's cast: the clasp closing on the spear. */
export const CLASP: CastArt = {
  paintGround: none,
  paintAir(painter, { beat, hand, feet, reducedMotion }) {
    if (beat.phase === "stopped" || (beat.phase === "released" && beat.since >= FLASH_SECONDS)) {
      return;
    }
    const k = beat.phase === "released" || reducedMotion ? 1 : clamp01(beat.progress);
    // `hand` is the spear's tip, and its butt stands by the feet: the line between lies on the shaft near the tip only.
    const along = Math.atan2(hand.y - feet.y, hand.x - feet.x);
    const p = on(hand, -CLASP_DOWN, along);
    const shaft = (share: number): Point[] => [
      on(p, -CLASP_HALF * share, along),
      on(p, CLASP_HALF * share, along),
    ];
    if (k < 1) {
      painter.lineStyle(1, STEEL, 0.45 + 0.5 * k);
      painter.strokeCircle(p.x, p.y, RING_FROM - RING_IN * k);
    }
    stroke(painter, shaft(1), 5, IRON, 1);
    stroke(painter, shaft(0.8), 3, STEEL, 1);
    if (k > 0) {
      stroke(painter, shaft(0.7 * k), 1.4, PARAGON_GOLD, 1);
    }
    if (beat.phase === "released") {
      star(painter, p, CLASP_STAR, SPARK, 0.95);
    }
  },
};

// --- The raised line ----------------------------------------------------------------------

/** How long the line plays, s, and the share of it the levering takes. */
export const RAISED_SECONDS = 0.6;
export const RAISED_UP = 0.6;
/** The post's foot, left of the body's middle past its bar, and its length, u. */
export const POST_X = ACTOR_RADIUS + 11;
export const POST = 2 * ACTOR_RADIUS + 4;
const POST_FOOT = 2.6;
const POST_STAR = 4;
const POST_LOSS = 0.85;

/** Signet of Return's land: the post levered up beside each body it raised; upright and still under reduced motion. */
export const RAISED_LINE: ImpactArt = {
  life: () => RAISED_SECONDS,
  paintGround(painter, frame) {
    if (frame.age > RAISED_SECONDS) {
      return;
    }
    const t = frame.reducedMotion ? RAISED_UP : clamp01(frame.age / RAISED_SECONDS);
    const up = Math.min(1, t / RAISED_UP);
    const alpha = 1 - (Math.max(0, t - RAISED_UP) / (1 - RAISED_UP)) * POST_LOSS;
    for (const { at, raised } of frame.hits) {
      if (!raised) {
        continue;
      }
      const foot = { x: at.x - POST_X, y: at.y + ACTOR_RADIUS };
      const post = (share: number): Point => on(foot, POST * share, (-Math.PI / 2) * up);
      stroke(painter, [post(0), post(1)], 5, IRON, alpha);
      stroke(painter, [post(0.02), post(0.98)], 3.4, STEEL, alpha);
      stroke(painter, [post(0.06), post(0.94)], 1.3, PARAGON_GOLD, alpha);
      painter.fillStyle(IRON, alpha);
      painter.fillCircle(foot.x, foot.y, POST_FOOT);
      if (up === 1) {
        star(painter, post(1), POST_STAR, SPARK, 0.9 * alpha);
      }
    }
  },
  paintAir: none,
  bounds: (x, y) => square(x, y, POST_X + POST_STAR),
};

// --- The jaws -----------------------------------------------------------------------------

/** How long the jaws stand before they fade, s; with the fade, their whole life. */
export const JAWS_STAND = 0.2;
export const JAWS_SECONDS = JAWS_STAND + FADE_SECONDS;
/** How long a held test takes to shut them, s. */
const JAWS_SHUT = 0.08;
/** Each jaw's half-span, rad, and where it stands past the body's edge, open and shut, u. */
const JAW_SPAN = 0.62;
export const JAW_OPEN = 7;
export const JAW_CLOSED = 2.6;
const JAW_STAR = 4;

/** What a Paragon asks of its foe: `held` reads the answer off the message. */
export type FoeTest = (frame: ImpactFrame, foe: ImpactHit) => boolean;

/** The jaws round the foe a skill tests, held or not; drawn shut or open, still, under reduced motion. */
function paintJaws(painter: SignaturePainter, frame: ImpactFrame, held: FoeTest): void {
  const foe = frame.hits.find((hit) => hit.targeted);
  if (foe === undefined || frame.age > JAWS_SECONDS) {
    return;
  }
  const shut = held(frame, foe);
  const k = !shut ? 0 : frame.reducedMotion ? 1 : clamp01(frame.age / JAWS_SHUT);
  const r = ACTOR_RADIUS + JAW_OPEN + (JAW_CLOSED - JAW_OPEN) * k;
  const alpha = frame.reducedMotion ? 1 : 1 - clamp01((frame.age - JAWS_STAND) / FADE_SECONDS);
  for (const middle of [0, Math.PI]) {
    const run = (share: number): Point[] =>
      arc(foe.at, r, middle - JAW_SPAN * share, middle + JAW_SPAN * share);
    stroke(painter, run(1), 4.2, IRON, alpha);
    stroke(painter, run(0.95), 2.6, shut ? STEEL : FOE_STEEL, alpha);
    if (shut) {
      stroke(painter, run(0.85), 1.2, PARAGON_GOLD, alpha);
      if (k === 1) {
        star(painter, on(foe.at, r + 1, middle), JAW_STAR, SPARK, 0.95 * alpha);
      }
    }
  }
}

/**
 * The jaws as an impact: a failed test sends no event, so this plays on an
 * empty target. Over the bodies, as a foe knocked down lies across a jaw;
 * under reduced motion only for the still flash, then on the ground.
 */
export function jaws(held: FoeTest): ImpactArt {
  const grounded = (frame: ImpactFrame): boolean => frame.reducedMotion && frame.age >= STILL_FLASH;
  return {
    emptyTarget: true,
    life: () => JAWS_SECONDS,
    paintGround(painter, frame) {
      if (grounded(frame)) {
        paintJaws(painter, frame, held);
      }
    },
    paintAir(painter, frame) {
      if (!grounded(frame)) {
        paintJaws(painter, frame, held);
      }
    },
    bounds: (x, y) => square(x, y, ACTOR_RADIUS + JAW_OPEN + JAW_STAR),
  };
}

// --- The gathering ------------------------------------------------------------------------

/** The strokes, how many; none at screen-up, the bar's. */
export const GATHERED = 6;
/** Each stroke's ends past the body's edge as it starts, and how far each is drawn in, u. */
const GATHER_FAR = 13;
const GATHER_NEAR = 4;
const FAR_IN = 9;
const NEAR_IN = 7;

/** The six strokes round `c`, `k` of the way in. */
function paintGathering(painter: SignaturePainter, c: Point, k: number): void {
  const alpha = 1 - k * 0.4;
  for (let index = 0; index < GATHERED; index += 1) {
    const a = (index / GATHERED) * TURN;
    const run = [
      on(c, ACTOR_RADIUS + GATHER_FAR - FAR_IN * k, a),
      on(c, ACTOR_RADIUS + GATHER_NEAR - NEAR_IN * k, a),
    ];
    stroke(painter, run, 3.4, IRON, alpha);
    stroke(painter, run, 2.2, STEEL, alpha);
    stroke(painter, run, 1, PARAGON_GOLD, alpha);
  }
}

/** The leader's own hit, if its heal gave it health. */
function leaderHealed(frame: ImpactFrame): ImpactHit | undefined {
  return frame.age > FADE_SECONDS
    ? undefined
    : frame.hits.find((hit) => hit.healed >= 1 && !hit.targeted);
}

/** Leader's Comfort's land; its first frame held, off the body, under reduced motion. */
export const GATHERING: ImpactArt = {
  life: () => FADE_SECONDS,
  paintGround(painter, frame) {
    const leader = leaderHealed(frame);
    if (leader !== undefined && frame.reducedMotion) {
      paintGathering(painter, leader.at, 0);
    }
  },
  paintAir(painter, frame) {
    const leader = leaderHealed(frame);
    if (leader === undefined || frame.reducedMotion) {
      return;
    }
    const k = clamp01(frame.age / FADE_SECONDS);
    painter.fillStyle(STEEL_EDGE, 0.6 * (1 - k));
    painter.fillCircle(leader.at.x, leader.at.y, 3 + 3 * k);
    paintGathering(painter, leader.at, k);
  },
  bounds: (x, y) => square(x, y, ACTOR_RADIUS + GATHER_FAR + 2),
};

// --- The temper ---------------------------------------------------------------------------

/** How much of itself a temper whose gold is out keeps. */
export const TEMPER_OUT = 0.55;
/** The spine's place, in from the body's edge, and its width, u. */
const TEMPER_IN = (RIM_IN + RIM_OUT) / 2 - 0.3;
const TEMPER_SPINE = SPINE + 0.3;

const enchanted = ({ worn }: OnBodyFrame): boolean =>
  worn.some((id) => findStatusDefinition(id)?.category === "enchantment");

/** A worn fury: the sliver with the gold spine. `whileBare`: the gold is out while its bearer is enchanted. */
function temper({ elite, whileBare }: { elite: boolean; whileBare: boolean }): OnBodyArt {
  const paint = (painter: SignaturePainter, frame: OnBodyFrame, alpha: number): void => {
    if (!ownsSliver(frame.statusId, frame.worn)) {
      return;
    }
    const out = whileBare && enchanted(frame);
    paintSliver(painter, frame, elite, out ? alpha * TEMPER_OUT : alpha);
    if (!out) {
      const a = frontOf(frame.facing, SLIVER_SPAN);
      const half = SLIVER_SPAN * 0.85;
      const spine = arc(frame.at, frame.radius - TEMPER_IN, a - half, a + half);
      stroke(painter, spine, TEMPER_SPINE, PARAGON_GOLD, alpha);
    }
  };
  return {
    paintUnder: none,
    paintOver(painter, frame) {
      paint(painter, frame, 1);
    },
    bounds: (x, y, _tall, radius) => square(x, y, radius + 1),
    end: {
      seconds: FADE_SECONDS,
      paint(painter, frame, t) {
        if (!frame.reducedMotion) {
          paint(painter, frame, 1 - t);
        }
      },
    },
  };
}

export const STEEL_LEADERSHIP_SIGNATURES: SignatureTable = {
  "paragon.signet-of-return": { cast: CLASP, impact: RAISED_LINE },
  "paragon.glowing-signet": { cast: CLASP, impact: jaws((frame) => frame.energy) },
  // `knocked` is a knock-down in this message, not one already there: the daze is the answer.
  "paragon.awe": { impact: jaws((_, foe) => foe.applied.includes("dazed")) },
  "paragon.leaders-comfort": { impact: GATHERING },
  "paragon.focused-anger": { onBody: temper({ elite: true, whileBare: false }) },
  "paragon.natural-temper": { onBody: temper({ elite: false, whileBare: true }) },
};
