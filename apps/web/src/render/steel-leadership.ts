/**
 * The Steel leaders (1F2, #5933; 1F3, #5934), after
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
 * - **The wings** (the guardian, worn): steel pinions behind the shoulders,
 *   gold down the leading one, under the body and never turning with it. A
 *   pair for Angelic Bond, the elite's hairline on it; one low wing for
 *   Angelic Protection, whose heal is the green float alone.
 * - **The refusal** (Angelic Bond spent): the saved body's wings thrown open
 *   with light, held, then five feathers fall. Everyone else's slip off
 *   unlit; on running out they only fade, so falling wings mean a save.
 * - **The hot rim** (Burning Shield worn): a buckler's edge on the shield
 *   side with a line of heat along it. A block is a spark on the rim gone
 *   cold, and four embers thrown at a melee attacker it set Burning.
 *
 * No amount is drawn: the company counted, the Energy, the adrenaline and
 * the heal are in the numbers.
 */

import { findStatusDefinition } from "@vibewars/game-core";
import { ACTOR_RADIUS } from "./arena-snapshot.js";
import { FLASH_SECONDS } from "./cast-beats.js";
import type { Box } from "./graphics-cull.js";
import { FLAME_TIP_COLOUR } from "./ground-effect-look.js";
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
import { STACK_HEIGHT } from "./sprite-stack.js";
import { BRAND_FLAME } from "./steel-arrows.js";
import { paintGuard } from "./steel-blows.js";
import { SPINE } from "./steel-commands.js";
import {
  arc,
  frontOf,
  offTop,
  on,
  ownsSliver,
  paintSliver,
  RIM_IN,
  RIM_OUT,
  SLIVER_SPAN,
} from "./steel-signets.js";
import { PARAGON_CREAM, PARAGON_GOLD } from "./steel-spears.js";
import { FADE_SECONDS } from "./steel-stances.js";
import {
  along,
  chestAt,
  ELITE_GOLD,
  FOE_STEEL,
  IRON,
  lerpPoint,
  SPARK,
  star,
  STEEL,
  STEEL_EDGE,
  step,
  stroke,
  SWING_REACH,
} from "./steel-vocab.js";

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
/** The elite's hairline: how far out from the shaft's middle, its half-length and its width, u. */
const HAIR_OUT = 2.2;
const HAIR_HALF = 3;
export const CLASP_HAIR = 0.7;

/** The spear's shaft near its tip `tip`, on a body with its feet at `feet`: the clasp's middle, and the way up the shaft. */
export interface Shaft {
  readonly clasp: Point;
  readonly up: number;
  /** Which side of the shaft is away from the body: 1 right of the way up, -1 left. */
  readonly out: 1 | -1;
}

/** The spear's tip is given, and its butt stands by the feet: the line between lies on the shaft near the tip only. */
export function shaftOf(tip: Point, feet: Point): Shaft {
  const up = Math.atan2(tip.y - feet.y, tip.x - feet.x);
  const out = (tip.x - feet.x) * (feet.y - tip.y) < 0 ? -1 : 1;
  return { clasp: on(tip, -CLASP_DOWN, up), up, out };
}

/** The clasp's colours, for a signet that is no Paragon's (#6117). */
export interface ClaspLook {
  readonly ring: number;
  readonly clasp: number;
  /** The clasp's edge, and the line that grows in it. */
  readonly shade: number;
  readonly line: number;
  /** The elite's hairline, and the star as it lets go. */
  readonly hair: number;
  readonly star: number;
}

export const STEEL_LOOK: ClaspLook = {
  ring: STEEL,
  clasp: STEEL,
  shade: IRON,
  line: PARAGON_GOLD,
  hair: ELITE_GOLD,
  star: SPARK,
};

/** The clasp on `shaft`, its line `k` 0..1 grown, with the hairline down its outer side for an `elite`. */
export function paintClasp(
  painter: SignaturePainter,
  { clasp, up, out }: Shaft,
  k: number,
  elite: boolean,
  alpha = 1,
  look = STEEL_LOOK,
): void {
  const run = (share: number): Point[] => [
    on(clasp, -CLASP_HALF * share, up),
    on(clasp, CLASP_HALF * share, up),
  ];
  stroke(painter, run(1), 5, look.shade, alpha);
  stroke(painter, run(0.8), 3, look.clasp, alpha);
  if (k > 0) {
    stroke(painter, run(0.7 * k), 1.4, look.line, alpha);
  }
  if (elite) {
    const side = on(clasp, HAIR_OUT * out, up + Math.PI / 2);
    const hair = [on(side, -HAIR_HALF, up), on(side, HAIR_HALF, up)];
    stroke(painter, hair, CLASP_HAIR, look.hair, alpha);
  }
}

/** A signet's cast: the clasp closing on the spear, or on the line from the hand to the feet. */
export function claspCast(elite: boolean, look = STEEL_LOOK): CastArt {
  return {
    paintGround: none,
    paintAir(painter, { beat, hand, feet, reducedMotion }) {
      if (beat.phase === "stopped" || (beat.phase === "released" && beat.since >= FLASH_SECONDS)) {
        return;
      }
      const k = beat.phase === "released" || reducedMotion ? 1 : clamp01(beat.progress);
      const shaft = shaftOf(hand, feet);
      const { x, y } = shaft.clasp;
      if (k < 1) {
        painter.lineStyle(1, look.ring, 0.45 + 0.5 * k);
        painter.strokeCircle(x, y, RING_FROM - RING_IN * k);
      }
      paintClasp(painter, shaft, k, elite, 1, look);
      if (beat.phase === "released") {
        star(painter, shaft.clasp, CLASP_STAR, look.star, 0.95);
      }
    },
  };
}

/** Every Paragon signet's cast, and the elite's with the hairline. */
export const CLASP = claspCast(false);
export const ELITE_CLASP = claspCast(true);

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

/** What the gathering paints round a body with its feet at `x`, `y`. */
export const gatheringBounds = (x: number, y: number): Box =>
  square(x, y, ACTOR_RADIUS + GATHER_FAR + 2);

/**
 * A gathering round the leader's feet, where `leaderAt` says it paid her;
 * its first frame held for `held` seconds, off the body, under reduced motion.
 */
export function gathering(
  leaderAt: (frame: ImpactFrame) => Point | undefined,
  held = FADE_SECONDS,
): ImpactArt {
  const gathered = (frame: ImpactFrame): Point | undefined =>
    frame.age > (frame.reducedMotion ? held : FADE_SECONDS) ? undefined : leaderAt(frame);
  return {
    life: () => FADE_SECONDS,
    paintGround(painter, frame) {
      const at = gathered(frame);
      if (at !== undefined && frame.reducedMotion) {
        paintGathering(painter, at, 0);
      }
    },
    paintAir(painter, frame) {
      const at = gathered(frame);
      if (at === undefined || frame.reducedMotion) {
        return;
      }
      const k = clamp01(frame.age / FADE_SECONDS);
      painter.fillStyle(STEEL_EDGE, 0.6 * (1 - k));
      painter.fillCircle(at.x, at.y, 3 + 3 * k);
      paintGathering(painter, at, k);
    },
    bounds: gatheringBounds,
  };
}

/** Leader's Comfort's land: at the leader's own hit, if its heal gave it health. */
export const GATHERING = gathering(
  ({ hits }) => hits.find((hit) => hit.healed >= 1 && !hit.targeted)?.at,
);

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

// --- The wings ----------------------------------------------------------------------------

/** Where the wings grow, body heights up: the shoulders. */
export const WINGS_UP = 0.6;
/** A pinion's tip: rad from screen-up, and how far past the body's edge, u. The leading one first. */
type Tip = readonly [angle: number, past: number];
const FOLDED: readonly Tip[] = [
  [1.02, 8.5],
  [1.36, 8],
  [1.7, 6],
];
const OPENED: readonly Tip[] = [
  [1.02, 25],
  [1.36, 23],
  [1.7, 17],
];
const LOW: readonly Tip[] = [
  [1.78, 8],
  [2.14, 8.5],
  [2.5, 7.5],
];
/** The low wing's leading pinion, the one with the gold. */
const LOW_LEAD = 1;
/** A pinion's half-width folded, and how much an open one gains, u. */
const PINION = 2.6;
const PINION_GAIN = 1.6;
/** How far the wings reach past the body's edge thrown open, u. */
export const REFUSAL_REACH = 25;

interface Pinion {
  readonly root: Point;
  readonly tip: Point;
  readonly half: number;
  readonly gold: boolean;
  readonly elite: boolean;
}

/** One pinion: a blade with a rounded back, gold down the leading one, the elite's hairline beside it. */
function paintPinion(painter: SignaturePainter, pinion: Pinion, alpha: number): void {
  const { root, tip, half, gold, elite } = pinion;
  const way = along(root, tip);
  const across = { x: -way.y, y: way.x };
  const at = (share: number, out: number): Point =>
    step(lerpPoint(root, tip, share), across, out * half);
  const blade = [
    at(0, -0.5),
    at(0.55, -1),
    at(0.88, -0.7),
    tip,
    at(0.88, 0.7),
    at(0.55, 1),
    at(0, 0.5),
  ];
  painter.fillStyle(STEEL, alpha);
  painter.fillPoints(blade, true);
  painter.lineStyle(1, IRON, alpha);
  painter.strokePoints(blade, true);
  if (gold) {
    stroke(painter, [at(0.1, 0), at(0.92, 0)], SPINE + 0.2, PARAGON_GOLD, alpha);
  }
  if (elite) {
    stroke(painter, [at(0.3, -0.75), at(0.85, -0.6)], 0.5, ELITE_GOLD, alpha);
  }
}

/** The shoulders the wings grow from, screen-space: they never turn with the facing. */
const shouldersOf = ({ at, tall }: { readonly at: Point; readonly tall: number }): Point => ({
  x: at.x,
  y: at.y - tall * WINGS_UP,
});

/** Angelic Bond's pair round `c`, `open` 0..1 between folded and thrown open, the leading pinions on top. */
function pair(c: Point, radius: number, open: number): Pinion[] {
  return [-1, 1].flatMap((side) => {
    const root = { x: c.x + side * radius * 0.5, y: c.y - radius * 0.2 };
    return FOLDED.map(([angle, folded], index): Pinion => {
      const past = folded + ((OPENED[index]?.[1] ?? folded) - folded) * open;
      return {
        root,
        tip: on(c, radius + past, -Math.PI / 2 + side * angle),
        half: PINION + PINION_GAIN * open,
        gold: index === 0,
        elite: index === 0,
      };
    }).reverse();
  });
}

/** Angelic Protection's one wing round `c`, screen-left and low. */
function lowWing(c: Point, radius: number): Pinion[] {
  const root = { x: c.x - radius * 0.35, y: c.y + radius * 0.35 };
  return LOW.map(([angle, past], index) => ({
    root,
    tip: on(c, radius + past, -Math.PI / 2 - angle),
    half: PINION,
    gold: index === LOW_LEAD,
    elite: false,
  }));
}

/** How long before its end a status left the snapshot, s, to have been ended early rather than run out. */
const ENDED_EARLY = 0.5;
/** How far down the back the wings slip as they go, u, and how much of themselves they lose. */
export const SLIP = 8;
const SLIP_LOSS = 0.8;

/** Whether a blow ended it: the save's, whose refusal is the wings' end. The other copies end with no event. */
const savedBy = ({ spentBy, endedBySwing }: OnBodyFrame): boolean =>
  spentBy !== null || endedBySwing;

/** Worn wings, under the body; `slips`: they slip down the back when another's save ends them. */
function wings(of: (c: Point, radius: number) => Pinion[], slips: boolean): OnBodyArt {
  return {
    paintUnder(painter, frame) {
      for (const pinion of of(shouldersOf(frame), frame.radius)) {
        paintPinion(painter, pinion, 1);
      }
    },
    paintOver: none,
    bounds: (x, y, tall, radius) => {
      const c = shouldersOf({ at: { x, y }, tall });
      return square(c.x, c.y, radius + 12);
    },
    end: {
      seconds: FADE_SECONDS,
      paint(painter, frame, t) {
        if (slips && savedBy(frame)) {
          return;
        }
        const early = frame.endsAt !== null && frame.endsAt - frame.clock > ENDED_EARLY;
        const falling = slips && early;
        const c = shouldersOf(frame);
        const down = falling && !frame.reducedMotion ? SLIP * t : 0;
        for (const pinion of of({ x: c.x, y: c.y + down }, frame.radius)) {
          paintPinion(painter, pinion, 1 - t * (falling ? SLIP_LOSS : 1));
        }
      },
    },
  };
}

// --- The refusal --------------------------------------------------------------------------

/** How long the refusal plays, s, and the shares of it by which the wings are open and let go. */
export const REFUSAL_SECONDS = 0.6;
export const THROWN_OPEN = 0.15;
export const LET_GO = 0.55;
/** The light under the wings: discs, how far past the body's edge, u, and their alphas; then the cream heart. */
export const LIGHT: readonly (readonly [past: number, alpha: number])[] = [
  [22, 0.1],
  [11, 0.16],
  [1, 0.3],
];
export const HEART = 0.6;
const HEART_PAST = 4;
/** The five feathers as they come loose, u from the shoulders, their half-length and how far they fall. */
export const FEATHERS: readonly Point[] = [
  { x: -30, y: -10 },
  { x: -22, y: 2 },
  { x: 21, y: -4 },
  { x: 31, y: -12 },
  { x: 27, y: 6 },
];
const FEATHER = 4;
const FEATHER_FALL = 18;

function paintLight(painter: SignaturePainter, c: Point, share: number): void {
  for (const [past, alpha] of LIGHT) {
    painter.fillStyle(PARAGON_GOLD, alpha * share);
    painter.fillCircle(c.x, c.y, ACTOR_RADIUS + past);
  }
  painter.fillStyle(PARAGON_CREAM, HEART * share);
  painter.fillCircle(c.x, c.y, ACTOR_RADIUS + HEART_PAST);
}

/** The wings thrown open round `c` and their light, `alpha` of them. */
function paintOpened(
  painter: SignaturePainter,
  c: Point,
  open: number,
  light: number,
  alpha = 1,
): void {
  paintLight(painter, c, light * alpha);
  for (const pinion of pair(c, ACTOR_RADIUS, open)) {
    paintPinion(painter, pinion, alpha);
  }
}

/** The feathers coming down, `k` of the way. */
function paintFeathers(painter: SignaturePainter, c: Point, k: number): void {
  paintLight(painter, c, 0.4 * (1 - k));
  FEATHERS.forEach(({ x, y }, index) => {
    const middle = { x: c.x + x, y: c.y + y + FEATHER_FALL * k };
    const lean = 1.2 + (index % 2) * 0.8;
    const feather: Pinion = {
      root: on(middle, -FEATHER, lean),
      tip: on(middle, FEATHER, lean),
      half: 1.5,
      gold: index % 2 === 0,
      elite: false,
    };
    paintPinion(painter, feather, 1 - k * 0.7);
  });
}

/**
 * Angelic Bond's save: its message heals the saved body and gives nothing,
 * where the cast's gives every ally the status and paints nothing here.
 * Under reduced motion the opened wings stand, then fade with no feathers.
 */
export const REFUSAL: ImpactArt = {
  life: ({ reducedMotion }) => REFUSAL_SECONDS + (reducedMotion ? FADE_SECONDS : 0),
  paintGround(painter, frame) {
    const { age, hits, reducedMotion } = frame;
    if (age > REFUSAL_SECONDS + (reducedMotion ? FADE_SECONDS : 0)) {
      return;
    }
    const t = age / REFUSAL_SECONDS;
    for (const hit of hits) {
      if (hit.healed < 1 || hit.applied.length > 0) {
        continue;
      }
      const c = shouldersOf(hit);
      if (reducedMotion) {
        paintOpened(painter, c, 1, 1, 1 - clamp01((age - REFUSAL_SECONDS) / FADE_SECONDS));
      } else if (t <= LET_GO) {
        const open = clamp01(t / THROWN_OPEN);
        paintOpened(painter, c, open, open * (1 - Math.max(0, t - 0.3)));
      } else {
        paintFeathers(painter, c, clamp01((t - LET_GO) / (1 - LET_GO)));
      }
    }
  },
  paintAir: none,
  bounds: refusalBox,
  hitBounds: ({ x, y }) => refusalBox(x, y),
};

/** The refusal round a body's feet at `x`, `y`: up from its shoulders, and out past its edge. */
function refusalBox(x: number, y: number): Box {
  const reach = ACTOR_RADIUS + REFUSAL_REACH;
  const rise = STACK_HEIGHT * ACTOR_RADIUS * WINGS_UP;
  return { left: x - reach, top: y - rise - reach, right: x + reach, bottom: y + reach };
}

// --- The hot rim --------------------------------------------------------------------------

/** The middle of the renderer's shield arc, off the facing to the shield side, and the rim's half-span, rad. */
const SHIELD_MIDDLE = (75 * Math.PI) / 180;
export const HOT_HALF = 0.55;
/** How far past the body's edge the rim, its line of heat and its embers sit, u. */
const HOT_PAST = 3.4;
const HEAT_OUT = 1.3;
const EMBER_OUT = 3;
/** The three embers' places along the rim, rad. */
const RIM_EMBERS: readonly number[] = [-0.32, 0, 0.32];

/** Where the hot rim's middle sits, slid off the top as every rim mark. */
export const hotAngle = (facing: Point): number =>
  offTop(Math.atan2(facing.y, facing.x) - SHIELD_MIDDLE, HOT_HALF);

function paintEmber(painter: SignaturePainter, at: Point, size: number, alpha: number): void {
  painter.fillStyle(BRAND_FLAME, alpha);
  painter.fillCircle(at.x, at.y, size);
  painter.fillStyle(FLAME_TIP_COLOUR, alpha);
  painter.fillCircle(at.x, at.y, size / 2);
}

/** The buckler's edge, `alpha` of it, and `heat` of the line and embers on it. */
function paintHotRim(
  painter: SignaturePainter,
  frame: OnBodyFrame,
  alpha: number,
  heat: number,
): void {
  const a = hotAngle(frame.facing);
  const r = frame.radius + HOT_PAST;
  const edge = (out: number, share: number): Point[] =>
    arc(frame.at, r + out, a - HOT_HALF * share, a + HOT_HALF * share);
  stroke(painter, edge(0, 1), 4.4, IRON, alpha);
  stroke(painter, edge(0, 0.95), 2.8, STEEL, alpha);
  stroke(painter, edge(-0.6, 0.8), 0.9, PARAGON_GOLD, alpha);
  if (heat <= 0) {
    return;
  }
  stroke(painter, edge(HEAT_OUT, 0.9), 1.2, BRAND_FLAME, heat);
  for (const place of RIM_EMBERS) {
    paintEmber(painter, on(frame.at, r + EMBER_OUT, a + place), 1.4, heat);
  }
}

const BURNING_SHIELD = "paragon.burning-shield";

/** Burning Shield worn; its end the spark on the cold rim for a block, the rim cooling as it fades for a run-out. */
const HOT_RIM: OnBodyArt = {
  paintUnder: none,
  paintOver(painter, frame) {
    paintHotRim(painter, frame, 1, 1);
  },
  bounds: (x, y, _tall, radius) => square(x, y, radius + HOT_PAST + 14),
  end: {
    seconds: FADE_SECONDS,
    paint(painter, frame, t) {
      if (frame.spentBy !== BURNING_SHIELD) {
        paintHotRim(painter, frame, 1 - t, 1 - 2 * t);
        return;
      }
      if (frame.reducedMotion && t * FADE_SECONDS >= STILL_FLASH) {
        return;
      }
      const alpha = frame.reducedMotion ? 1 : 1 - t;
      const a = hotAngle(frame.facing);
      paintHotRim(painter, frame, alpha, 0);
      const middle = on(frame.at, frame.radius + HOT_PAST + 1, a);
      paintGuard(painter, middle, alpha, { x: Math.cos(a), y: Math.sin(a) });
    },
  },
};

/** The embers thrown, how long each flies, s, and how long after the one before. */
export const THROWN_EMBERS = 4;
const EMBER_FLIGHT = 0.25;
const EMBER_GAP = 0.05;
export const EMBERS_SECONDS = EMBER_FLIGHT + (THROWN_EMBERS - 1) * EMBER_GAP;
const EMBER_LIFT = 5;

/** The answer: four embers off the rim to each attacker the block set Burning. Its flames are the Burning cue's. */
export const ANSWER: ImpactArt = {
  life: () => EMBERS_SECONDS,
  paintGround: none,
  paintAir(painter, frame) {
    const from = frame.shoutedFrom;
    if (from === undefined || frame.reducedMotion) {
      return;
    }
    const rim = on(from.at, from.radius + HOT_PAST + 2, hotAngle(from.facing));
    for (const hit of frame.hits) {
      if (!hit.applied.includes("burning")) {
        continue;
      }
      const chest = chestAt(hit.at, hit.tall);
      for (let index = 0; index < THROWN_EMBERS; index += 1) {
        const q = (frame.age - index * EMBER_GAP) / EMBER_FLIGHT;
        if (q < 0 || q >= 1) {
          continue;
        }
        const p = lerpPoint(rim, chest, q);
        const lift = EMBER_LIFT * Math.sin(Math.PI * q);
        paintEmber(painter, { x: p.x, y: p.y - lift }, 2 - index * 0.3, 1);
      }
    }
  },
  bounds: (x, y) => square(x, y, SWING_REACH + 2 * ACTOR_RADIUS),
};

export const STEEL_LEADERSHIP_SIGNATURES: SignatureTable = {
  "paragon.signet-of-return": { cast: CLASP, impact: RAISED_LINE },
  "paragon.glowing-signet": { cast: CLASP, impact: jaws((frame) => frame.energy) },
  // `knocked` is a knock-down in this message, not one already there: the daze is the answer.
  "paragon.awe": { impact: jaws((_, foe) => foe.applied.includes("dazed")) },
  "paragon.leaders-comfort": { impact: GATHERING },
  "paragon.focused-anger": { onBody: temper({ elite: true, whileBare: false }) },
  "paragon.natural-temper": { onBody: temper({ elite: false, whileBare: true }) },
  "paragon.angelic-bond": { onBody: wings((c, r) => pair(c, r, 0), true), impact: REFUSAL },
  "paragon.angelic-protection": { onBody: wings(lowWing, false) },
  "paragon.burning-shield": { onBody: HOT_RIM, impact: ANSWER },
};
