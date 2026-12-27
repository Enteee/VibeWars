/**
 * The Necromancer's souls (ADR-0070), the dark souls study (#6105,
 * docs/art/5273-dark-souls-study.md): the takes (#6115), Signet of Sorrow,
 * Signet of Lost Souls, Gaze of Contempt, Angorodon's Gaze, Grenth's Balance
 * and Foul Feast; and the worn (#6116), Reaper's Mark, Icy Veins, Wail of
 * Doom, Masochism, Hexer's Vigor and Vital Transfer. Blood goes to the hand (`lifeThread`, #5332); a soul goes to the
 * **eyes**. The **wisp** is a pale head on a tapering tail over its smoke,
 * torn from a chest where it leaves a **hollow** ring, and the **arrival**
 * lights both the Necromancer's eyes. It flies only on a real gain; a target
 * that gave nothing gets the **shut puff**, with no pale in it.
 *
 * A flight runs 0.35 s and its arrival 0.3 s. Once the caster has gone
 * nothing flies and no beam is cast: the body's side plays alone. Under
 * reduced motion each look is one still for 0.3 s: the wisp half way with
 * the eyes lit, the pour whole, the tears at full length, the motes on the
 * ground, the clots on the Necromancer.
 *
 * The three hexes wear the curses' leech under a second mark of their own,
 * told apart by where it sits: the **sickle** down one side, the **veins**
 * over the whole body, the **mouth** in the middle. What two of them pay at
 * their bearer's death rides the trigger's message, never the hex's end.
 */

import { ACTOR_RADIUS } from "./arena-snapshot.js";
import { EYES_AT, GATHER, priced, worn } from "./dark-gifts.js";
import { DARK_CAST, eliteEdge, hex, RING_BRASS } from "./dark-statuses.js";
import { gazeBeam } from "./dark-steals.js";
import {
  across,
  airFade,
  between,
  DARK_DEEP,
  DARK_PULSE,
  DARK_RIM,
  DARK_SMOKE,
  darkPulse,
  darkSmoke,
  hitSeed,
  lifeThread,
  moved,
  smokePool,
  tendril,
  threadBeat,
  towards,
} from "./dark-strikes.js";
import type { Box } from "./graphics-cull.js";
import {
  AIR_CAP,
  boundsAround,
  CASTER_HAND,
  chestOf,
  clamp01,
  easeOut,
  none,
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
import { TALLEST_BODY } from "./spirit-menders.js";
import { ellipse } from "./water-strikes.js";

/** A soul's light core, inside its `DARK_PULSE` head. */
export const SOUL_CORE = 0xf1eaff;
/** Inside Wail of Doom's mouth: the darkest thing a hex puts on a body. */
const MOUTH_BLACK = 0x07050a;

/** How long a wisp flies, its arrival shows and any still stands, s. */
export const FLIGHT_SECONDS = 0.35;
export const ARRIVAL_SECONDS = 0.3;
export const STILL_SECONDS = 0.3;
/** How far a flight bows off its straight line, px; Angorodon's, over its own thread. */
const BOW = 8;
const BOW_OVER_THREAD = 22;

/** How far through `seconds` from `start` it is, 0..1; `still` under reduced motion. */
function through(frame: ImpactFrame, start: number, seconds: number, still = 1): number {
  return frame.reducedMotion ? still : clamp01((frame.age - start) / seconds);
}

/** What is left of a look fading out over `seconds` from `start`; whole under reduced motion. */
function left(frame: ImpactFrame, start: number, seconds: number): number {
  return 1 - through(frame, start, seconds, 0);
}

// --- Places -----------------------------------------------------------------------

/** The caster's feet and its height, read off its hand; `undefined` once it has gone. */
function casterBody(frame: ImpactFrame): { feet: Point; tall: number } | undefined {
  const { caster, casterFeet } = frame;
  return caster === undefined || casterFeet === undefined
    ? undefined
    : { feet: casterFeet, tall: Math.max(8, casterFeet.y - caster.y) / CASTER_HAND };
}

/** Between the caster's eyes: where every flight ends and a gaze begins. */
export function casterEyes(frame: ImpactFrame): Point | undefined {
  const body = casterBody(frame);
  return body && { x: body.feet.x, y: body.feet.y - body.tall * EYES_AT };
}

/** Between a struck body's eyes: where the tears start. */
export function hitEyes(hit: ImpactHit): Point {
  return { x: hit.at.x, y: hit.at.y - hit.tall * EYES_AT };
}

/** The caster's hand held out to `at`'s side, at half its height: clear of its eyes. */
export function handToward(frame: ImpactFrame, at: Point): Point | undefined {
  const body = casterBody(frame);
  return (
    body && {
      x: body.feet.x + (at.x < body.feet.x ? -1 : 1) * ACTOR_RADIUS,
      y: body.feet.y - body.tall * 0.5,
    }
  );
}

/** Whether `hit` is the caster's own body: a hit carries no id, but stands on its feet. */
function isCaster(frame: ImpactFrame, hit: ImpactHit): boolean {
  const feet = frame.casterFeet;
  return feet !== undefined && Math.hypot(hit.at.x - feet.x, hit.at.y - feet.y) < 1;
}

/** Whether the caster gained anything: Energy, or Health on its own body. */
function gained(frame: ImpactFrame): boolean {
  return frame.energy || frame.hits.some((hit) => hit.healed > 0 && isCaster(frame, hit));
}

// --- The wisp ----------------------------------------------------------------------

/** The way something runs, `q` 0..1 along it. */
type Course = (q: number) => Point;

/** From `from` to `to`, bowed `bow` px off the line, up the screen; down for a sag below 0. */
function bowed(from: Point, to: Point, bow: number): Course {
  const n = across(towards(from, to));
  const up = n.y > 0 || (n.y === 0 && n.x > 0) ? -1 : 1;
  return (q) => moved(between(from, to, q), n, up * bow * Math.sin(q * Math.PI));
}

/** The points of `course` from `a` to `b` of its way. */
function stretch(course: Course, a: number, b: number): Point[] {
  return Array.from({ length: 13 }, (_, index) => course(a + ((b - a) * index) / 12));
}

/** The way `course` heads at `q`. */
function heading(course: Course, q: number): Point {
  return towards(course(Math.max(0, q - 0.08)), course(Math.min(1, q + 0.02)));
}

/** A soul at `at` heading along `d`: a pale head with a light core on a tapering tail, over its smoke. */
function soul(painter: SignaturePainter, at: Point, d: Point, size: number, alpha: number): void {
  const side = across(d);
  const tail = (wide: number, long: number): Point[] => [
    moved(at, side, wide * size),
    moved(moved(at, d, -long * 0.5 * size), side, wide * 0.75 * size),
    moved(moved(at, d, -long * size), side, -1.6 * size),
    moved(moved(at, d, -long * 0.5 * size), side, -wide * 0.45 * size),
    moved(at, side, -wide * size),
  ];
  for (const [wide, long, head, colour, tailShown, headShown] of [
    [4.2, 14, 4.4, DARK_DEEP, 0.5, 0.5],
    [3, 12, 3.4, DARK_PULSE, 0.7, 0.95],
  ] as const) {
    painter.fillStyle(colour, tailShown * alpha);
    painter.fillPoints(tail(wide, long), true);
    painter.fillStyle(colour, headShown * alpha);
    painter.fillCircle(at.x, at.y, head * size);
  }
  painter.fillStyle(SOUL_CORE, alpha);
  painter.fillCircle(at.x, at.y, 1.7 * size);
}

/**
 * A soul flying from `from` to `to`, `k` 0..1 of its time, bowed `bow` px, on
 * the smoke it draws out behind it, which follows it into the eyes. `still`
 * holds it half way. Nothing before it leaves or once it has landed.
 */
export function wisp(
  painter: SignaturePainter,
  from: Point,
  to: Point,
  k: number,
  bow: number,
  still: boolean,
): void {
  if (!still && (k <= 0 || k >= 1)) {
    return;
  }
  const q = still ? 0.5 : k * k * (3 - 2 * k);
  const course = bowed(from, to, bow);
  const trail = stretch(course, Math.max(0, (q - 0.6) / 0.4), q);
  tendril(painter, trail, 2, 0.8);
  painter.lineStyle(0.7, DARK_PULSE, 0.55);
  painter.strokePoints(trail, false);
  soul(painter, course(q), heading(course, q), 1, 1);
}

/** Half the way between the lit eyes, px. */
const EYE_SIDE = ACTOR_RADIUS * 0.32;

/** The arrival: both eyes lit pale round `eyes`, `k` 0..1 how bright. */
export function arrival(painter: SignaturePainter, eyes: Point, k: number): void {
  if (k <= 0) {
    return;
  }
  painter.fillStyle(DARK_DEEP, 0.45 * k);
  painter.fillCircle(eyes.x, eyes.y, 7);
  for (const side of [-1, 1]) {
    painter.fillStyle(DARK_PULSE, 0.9 * k);
    painter.fillCircle(eyes.x + side * EYE_SIDE, eyes.y, 3.2);
    painter.fillStyle(SOUL_CORE, k);
    painter.fillCircle(eyes.x + side * EYE_SIDE, eyes.y, 1.6);
  }
}

/** Where a soul was torn out: a hollow ring at the chest `at`. */
export function hollow(painter: SignaturePainter, at: Point, alpha: number): void {
  if (alpha <= 0) {
    return;
  }
  painter.fillStyle(DARK_DEEP, 0.8 * alpha);
  painter.fillCircle(at.x, at.y, 6);
  painter.lineStyle(1.4, DARK_PULSE, 0.8 * alpha);
  painter.strokeCircle(at.x, at.y, 6);
}

/** How long the shut puff takes to shut, then stands, then fades, s. */
const SHUT_SECONDS = 0.12;
const PUFF_FADE_FROM = 0.3;
const PUFF_LIFE = 0.5;

/** Nothing came: a puff of smoke on `hit`'s chest that shuts and sinks, no pale in it. */
export function shutPuff(
  painter: SignaturePainter,
  frame: ImpactFrame,
  hit: ImpactHit,
  start: number,
): void {
  const alpha = left(frame, start + PUFF_FADE_FROM, PUFF_LIFE - PUFF_FADE_FROM);
  if (alpha <= 0 || (!frame.reducedMotion && frame.age < start)) {
    return;
  }
  const at = chestOf(hit);
  const size = 1.5 - 0.5 * easeOut(through(frame, start, SHUT_SECONDS));
  painter.fillStyle(DARK_DEEP, 0.6 * alpha);
  painter.fillCircle(at.x, at.y, 5 * size);
  painter.fillStyle(DARK_SMOKE, 0.9 * alpha);
  painter.fillCircle(at.x, at.y, 3.6 * size);
  painter.lineStyle(0.8, DARK_RIM, 0.6 * alpha);
  painter.strokeCircle(at.x, at.y, 3.6 * size);
  // Curls fall only in motion.
  const k = through(frame, start, PUFF_LIFE, 0);
  darkSmoke(painter, at, hit.at.y, hitSeed(frame, 0), k, 0.8 * alpha);
}

/** A soul torn out of `from` at `start` s, then the caster's eyes lit: its hollow alone once the caster has gone. */
function take(
  painter: SignaturePainter,
  frame: ImpactFrame,
  from: Point,
  start: number,
  bow: number,
): void {
  if (!frame.reducedMotion && frame.age < start) {
    return;
  }
  hollow(painter, from, left(frame, start + 0.2, 0.25));
  const eyes = casterEyes(frame);
  if (eyes === undefined) {
    return;
  }
  const landed = start + FLIGHT_SECONDS;
  wisp(painter, from, eyes, through(frame, start, FLIGHT_SECONDS), bow, frame.reducedMotion);
  if (frame.reducedMotion || frame.age >= landed) {
    arrival(painter, eyes, left(frame, landed + 0.12, ARRIVAL_SECONDS - 0.12));
  }
}

// --- What each look shares ------------------------------------------------------------

/** How far past a body's feet or the caster's hand a take paints sideways and down, px. */
const BESIDE = 32;
/** How far over the caster's hand it paints: the lit eyes and their smoke, a bowed flight's last stretch. */
const OVER_HAND = 32;

function bodyBox(at: Point): Box {
  return {
    left: at.x - BESIDE,
    top: at.y - TALLEST_BODY - BESIDE,
    right: at.x + BESIDE,
    bottom: at.y + BESIDE,
  };
}

function handBox(hand: Point): Box {
  return {
    left: hand.x - BESIDE,
    top: hand.y - OVER_HAND,
    right: hand.x + BESIDE,
    bottom: hand.y + TALLEST_BODY,
  };
}

/** A take playing `life` s, or its still: what it paints over the bodies, and `more` of its hooks. */
function taking(
  life: number,
  paintAir: ImpactArt["paintAir"],
  more: Partial<ImpactArt> = {},
): ImpactArt {
  const lifeOf = (frame: ImpactFrame): number => (frame.reducedMotion ? STILL_SECONDS : life);
  const { paintGround = none } = more;
  return {
    bounds: boundsAround,
    casterBounds: handBox,
    hitBounds: bodyBox,
    ...more,
    life: lifeOf,
    paintGround(painter, frame) {
      if (frame.age < lifeOf(frame)) {
        paintGround(painter, frame);
      }
    },
    paintAir(painter, frame) {
      if (frame.age < lifeOf(frame)) {
        paintAir(painter, frame);
      }
    },
  };
}

// --- Signet of Sorrow: the tears -------------------------------------------------------

/** How long the tears run and then fade, s, how far, share of the height, and each off the middle, px. */
const TEAR_SECONDS = 0.4;
const TEAR_FADE = 0.2;
const TEAR_RUN = 0.7;
const TEAR_SIDE = ACTOR_RADIUS * 0.36;

/** Signet of Sorrow (#6115): two pale tears run from the foe's eyes down its body. */
export const SIGNET_OF_SORROW: SkillSignature = {
  cast: GATHER,
  impact: taking(TEAR_SECONDS + TEAR_FADE, (painter, frame) => {
    const run = easeOut(through(frame, 0, TEAR_SECONDS));
    const alpha = left(frame, TEAR_SECONDS, TEAR_FADE);
    for (const hit of frame.hits.filter(({ damage }) => damage >= 1)) {
      const eyes = hitEyes(hit);
      const end = eyes.y + hit.tall * TEAR_RUN * run;
      for (const side of [-1, 1]) {
        const x = eyes.x + side * TEAR_SIDE;
        painter.lineStyle(3.6, DARK_DEEP, 0.85 * alpha);
        painter.lineBetween(x, eyes.y, x, end);
        painter.lineStyle(1.4, DARK_PULSE, 0.8 * alpha);
        painter.lineBetween(x, eyes.y, x, end);
        painter.fillStyle(DARK_PULSE, 0.95 * alpha);
        painter.fillCircle(x, end, 2.4);
        painter.fillStyle(SOUL_CORE, alpha);
        painter.fillCircle(x, end, 1.1);
      }
    }
  }),
};

// --- Signet of Lost Souls ----------------------------------------------------------------

/** Signet of Lost Souls (#6115): the foe's soul to the eyes on a gain; else the shut puff on its chest. */
export const SIGNET_OF_LOST_SOULS: SkillSignature = {
  cast: GATHER,
  impact: taking(
    FLIGHT_SECONDS + ARRIVAL_SECONDS,
    (painter, frame) => {
      const foe = frame.hits.find((hit) => hit.targeted);
      if (foe === undefined) {
        return;
      }
      if (gained(frame)) {
        take(painter, frame, chestOf(foe), 0, BOW);
      } else {
        shutPuff(painter, frame, foe, 0);
      }
    },
    { emptyTarget: true },
  ),
};

// --- Gaze of Contempt: the brass motes ------------------------------------------------------

/** A gaze: how long its beam takes to reach, s, and its width, px, as Vampiric Gaze's. */
const GAZE_SECONDS = 0.1;
const GAZE_WIDTH = 2.2;
/** When the beam of Contempt starts to go, how long it takes, s. */
const GAZE_FADE_FROM = 0.2;
const GAZE_FADE = 0.2;
/** The motes: how long they fall and then fade, s, the most drawn, and where they stand round the body. */
const FALL_SECONDS = 0.4;
const MOTE_FADE = 0.1;
const COUNT_MOST = 4;
const MOTE_OUT = ACTOR_RADIUS + 2.5;
const MOTE_FLAT = 0.42;
const MOTE_LIFT = 0.55;
const CONTEMPT_LIFE = GAZE_SECONDS + FALL_SECONDS + MOTE_FADE;

/** The enchantments lost, `k` 0..1 of their fall: whole brass motes, four at most, down before the body. */
function motes(
  painter: SignaturePainter,
  frame: ImpactFrame,
  hit: ImpactHit,
  k: number,
  alpha: number,
): void {
  const count = Math.min(COUNT_MOST, hit.removedEnchantments);
  for (let index = 0; index < count; index += 1) {
    const angle = (Math.PI * (index + 0.5)) / count;
    const x = hit.at.x + Math.cos(angle) * MOTE_OUT;
    const floor = hit.at.y + Math.sin(angle) * MOTE_OUT * MOTE_FLAT;
    const y = floor - hit.tall * MOTE_LIFT * (1 - k * k);
    if (!frame.reducedMotion) {
      darkSmoke(painter, { x, y }, y + 8, hitSeed(frame, index), 0.4, 0.7 * alpha, 1);
    }
    painter.fillStyle(DARK_DEEP, 0.7 * alpha);
    painter.fillCircle(x, y, 3.4);
    painter.fillStyle(RING_BRASS, alpha);
    painter.fillCircle(x, y, 2.4);
  }
}

/** Gaze of Contempt (#6115): the beam from the eyes, and a brass mote falls for each enchantment lost; none, the shut puff. */
export const GAZE_OF_CONTEMPT: SkillSignature = {
  cast: DARK_CAST,
  impact: taking(
    CONTEMPT_LIFE,
    (painter, frame) => {
      const foe = frame.hits.find((hit) => hit.targeted);
      if (foe === undefined) {
        return;
      }
      const eyes = casterEyes(frame);
      if (eyes !== undefined) {
        const reached = between(eyes, chestOf(foe), through(frame, 0, GAZE_SECONDS));
        gazeBeam(painter, eyes, reached, GAZE_WIDTH, left(frame, GAZE_FADE_FROM, GAZE_FADE), true);
      }
      if (foe.removedEnchantments > 0) {
        const alpha = left(frame, GAZE_SECONDS + FALL_SECONDS, MOTE_FADE);
        motes(painter, frame, foe, through(frame, GAZE_SECONDS, FALL_SECONDS), alpha);
      } else {
        shutPuff(painter, frame, foe, GAZE_SECONDS);
      }
    },
    {
      emptyTarget: true,
      paintGround(painter, frame) {
        const foe = frame.hits.find((hit) => hit.targeted && hit.removedEnchantments > 0);
        if (foe !== undefined) {
          const k = through(frame, GAZE_SECONDS, FALL_SECONDS);
          const alpha = left(frame, GAZE_SECONDS + FALL_SECONDS, MOTE_FADE);
          smokePool(painter, { x: foe.at.x, y: foe.at.y + 2 }, 6 + 8 * k, 0.7 * k * alpha);
        }
      },
    },
  ),
};

// --- Angorodon's Gaze ---------------------------------------------------------------------

/** How long its thread takes to the hand, s, and the pulse there, px. */
const THREAD_SECONDS = 0.3;
const HAND_PULSE = 5;

/** Angorodon's Gaze (#6115): Vampiric Gaze's beam and Blood's thread to the held-out hand; on Energy a soul to the eyes over it. */
export const ANGORODONS_GAZE: SkillSignature = {
  cast: DARK_CAST,
  impact: taking(GAZE_SECONDS + FLIGHT_SECONDS + ARRIVAL_SECONDS, (painter, frame) => {
    const foe = frame.hits.find((hit) => hit.damage >= 1 && !isCaster(frame, hit));
    if (foe === undefined) {
      return;
    }
    const chest = chestOf(foe);
    const eyes = casterEyes(frame);
    const hand = handToward(frame, foe.at);
    if (eyes !== undefined && hand !== undefined) {
      // Once it has reached, the beam dims under the thread running back.
      const dim = airFade(frame) * (1 - 0.65 * through(frame, GAZE_SECONDS, 0.15, 0));
      const reached = between(eyes, chest, through(frame, 0, GAZE_SECONDS));
      gazeBeam(painter, eyes, reached, GAZE_WIDTH, dim, true);
      const beat = threadBeat(frame, GAZE_SECONDS, THREAD_SECONDS);
      lifeThread(painter, chest, hand, hitSeed(frame, 0), beat);
      darkPulse(painter, hand, HAND_PULSE, beat.pulse);
    }
    if (frame.energy) {
      take(painter, frame, chest, GAZE_SECONDS, BOW_OVER_THREAD);
    }
  }),
};

// --- Grenth's Balance: the pour --------------------------------------------------------------

/** The pour: how long it takes to cross and to play in all, s, its width and sag, px, and its souls. */
const POUR_REACH = 0.3;
export const POUR_SECONDS = 0.5;
const POUR_WIDTH = 5;
const POUR_SAG = 4;
const POUR_SOULS = [0.25, 0.52, 0.8];
/** The swell on the taker, px. */
const SWELL = 7;

/** Grenth's Balance (#6115): one pour from the body that lost Health to the one that gained it, three souls on it. */
export const GRENTHS_BALANCE: SkillSignature = {
  cast: DARK_CAST,
  impact: taking(POUR_SECONDS, (painter, frame) => {
    const giver = frame.hits.find((hit) => hit.healthLost > 0);
    const taker = frame.hits.find((hit) => hit.healed > 0);
    const reach = easeOut(through(frame, 0, POUR_REACH));
    const alpha = left(frame, POUR_REACH, POUR_SECONDS - POUR_REACH);
    if (giver !== undefined && taker !== undefined) {
      const course = bowed(chestOf(giver), chestOf(taker), -POUR_SAG);
      tendril(painter, stretch(course, 0, reach), POUR_WIDTH, 0.9 * alpha);
      // Landed, the souls run on into the taker.
      const on = 0.2 * through(frame, POUR_REACH, POUR_SECONDS - POUR_REACH, 0);
      for (const at of POUR_SOULS) {
        const q = at * reach + on;
        soul(painter, course(q), heading(course, q), 0.8, alpha);
      }
    }
    if (giver !== undefined) {
      hollow(painter, chestOf(giver), alpha);
    }
    if (taker !== undefined && reach >= 1) {
      darkPulse(painter, chestOf(taker), SWELL, alpha);
    }
  }),
};

// --- Foul Feast: the clots ---------------------------------------------------------------------

/** The thread: how long its clots take to the hand, s, each behind the last, its width and sag, px. */
const FEAST_SECONDS = 0.3;
const CLOT_STAGGER = 0.03;
const FEAST_WIDTH = 1.6;
const FEAST_SAG = 3;
const CLOT = 3.4;
/** How far the clots lift off an ally whose Necromancer has gone, and how far apart clots lie on one body, px. */
const CLOT_LIFT = 6;
const CLOT_APART = 6;

/** One condition on its way: a dark clot, lit on its shoulder. */
function clot(painter: SignaturePainter, at: Point, alpha: number): void {
  painter.fillStyle(DARK_DEEP, 0.5 * alpha);
  painter.fillCircle(at.x, at.y, CLOT * 1.35);
  painter.fillStyle(DARK_SMOKE, 0.95 * alpha);
  painter.fillCircle(at.x, at.y, CLOT);
  painter.fillStyle(DARK_RIM, 0.8 * alpha);
  painter.fillCircle(at.x - CLOT * 0.3, at.y - CLOT * 0.3, CLOT * 0.45);
}

/** `count` clots side by side round `at`. */
function clotsAt(painter: SignaturePainter, at: Point, count: number, alpha: number): void {
  for (let index = 0; index < count; index += 1) {
    clot(painter, { x: at.x + (index - (count - 1) / 2) * CLOT_APART, y: at.y }, alpha);
  }
}

/** The ally's conditions, `count` of them, drawn along a smoke thread from `chest` to the hand. */
function drawOff(
  painter: SignaturePainter,
  frame: ImpactFrame,
  chest: Point,
  hand: Point,
  count: number,
): void {
  const alpha = left(frame, FEAST_SECONDS, 0.15);
  if (alpha <= 0) {
    return;
  }
  const course = bowed(chest, hand, -FEAST_SAG);
  const run = FEAST_SECONDS - CLOT_STAGGER * (count - 1);
  // The thread is out ahead of its first clot.
  const reach = easeOut(through(frame, 0, run));
  tendril(painter, stretch(course, 0, reach), FEAST_WIDTH, 0.9 * alpha);
  if (!frame.reducedMotion) {
    for (let index = 0; index < count; index += 1) {
      const t = through(frame, CLOT_STAGGER * index, run);
      if (t < 1) {
        clot(painter, course(t * t), 1);
      }
    }
  }
  if (frame.reducedMotion || frame.age >= run) {
    darkPulse(painter, hand, HAND_PULSE, alpha);
  }
}

/**
 * Foul Feast (#6115): a clot for each condition taken off the ally, four at
 * most, along a smoke thread to the hand, then a soul to the eyes. Taken off
 * the Necromancer's own body, the clots only land there.
 */
export const FOUL_FEAST: SkillSignature = {
  cast: DARK_CAST,
  impact: taking(
    FEAST_SECONDS + FLIGHT_SECONDS + ARRIVAL_SECONDS,
    (painter, frame) => {
      const fed =
        frame.hits.find((hit) => hit.removedIds.length > 0 && !isCaster(frame, hit)) ??
        frame.hits.find((hit) => hit.removedIds.length > 0);
      if (fed === undefined) {
        return;
      }
      const count = Math.min(COUNT_MOST, fed.removedIds.length);
      const chest = chestOf(fed);
      const hand = handToward(frame, fed.at);
      const body = casterBody(frame);
      const own = isCaster(frame, fed);
      if (hand === undefined || body === undefined) {
        const k = easeOut(through(frame, 0, FEAST_SECONDS));
        const lifted = { x: chest.x, y: chest.y - CLOT_LIFT * k };
        clotsAt(painter, lifted, count, left(frame, FEAST_SECONDS / 2, FEAST_SECONDS / 2));
      } else {
        if (!own) {
          drawOff(painter, frame, chest, hand, count);
        }
        if (own || frame.reducedMotion) {
          const middle = { x: body.feet.x, y: body.feet.y - body.tall * 0.5 };
          clotsAt(painter, middle, count, left(frame, FEAST_SECONDS / 2, FEAST_SECONDS / 2));
        }
      }
      if (gained(frame)) {
        take(painter, frame, chest, FEAST_SECONDS, BOW);
      }
    },
    { removalHits: true },
  ),
};

// --- The worn: on a standing body ----------------------------------------------------------------

/** A point off the middle of a worn body: `x` radii aside, `y` half heights down. */
function offMiddle(frame: OnBodyFrame, x: number, y: number): Point {
  const middle = upBody(frame, 0.5, x);
  return { x: middle.x, y: middle.y + (y * frame.tall) / 2 };
}

/** A pale line over its dark casing, `wide` px within `cased`. */
function paleLine(
  painter: SignaturePainter,
  points: readonly Point[],
  cased: number,
  wide: number,
  alpha: number,
): void {
  painter.lineStyle(cased, DARK_DEEP, 0.85 * alpha);
  painter.strokePoints(points, false);
  painter.lineStyle(wide, DARK_PULSE, 0.9 * alpha);
  painter.strokePoints(points, false);
}

/** A mark that only pays on its trigger's own message: never on the cast that put it on. */
function pays(frame: ImpactFrame): boolean {
  return frame.energy && !frame.hits.some((hit) => hit.marked);
}

// --- Reaper's Mark: the sickle ---------------------------------------------------------------------

/** The blade: how far out it lies, radii, how thick at its belly, and its turn from the crown down the left. */
const BLADE_OUT = 0.9;
const BLADE_THICK = 0.36;
const BLADE_FROM = -Math.PI * 0.4;
const BLADE_TURN = -Math.PI * 0.92;
const BLADE_POINTS = 14;
/** How far over the ground a soul leaves a corpse, px. */
const CORPSE_LIFT = 6;

/** The sickle: a crescent from the crown down the left side to the hip, pale on its cutting edge. */
export function paintSickle(
  painter: SignaturePainter,
  frame: OnBodyFrame,
  formed: number,
  alpha: number,
): void {
  const edge = (thick: number): Point[] =>
    Array.from({ length: BLADE_POINTS + 1 }, (_, index) => {
      const t = index / BLADE_POINTS;
      const angle = BLADE_FROM + BLADE_TURN * t * formed;
      const out = BLADE_OUT - thick * Math.sin(t * Math.PI);
      return offMiddle(frame, Math.cos(angle) * out, Math.sin(angle) * out);
    });
  const back = edge(0);
  const cutting = edge(BLADE_THICK);
  painter.fillStyle(DARK_RIM, 0.65 * alpha);
  painter.fillPoints([...back, ...[...cutting].reverse()], true);
  painter.lineStyle(1.2, DARK_DEEP, 0.9 * alpha);
  painter.strokePoints(back, false);
  painter.lineStyle(1.3, DARK_PULSE, 0.95 * alpha);
  painter.strokePoints(cutting, false);
}

/** Reaper's Mark (#6116): the leech and the sickle; its bearer's death sends the soul from the corpse to the eyes. */
export const REAPERS_MARK: SkillSignature = {
  cast: DARK_CAST,
  onBody: hex(paintSickle, { under: eliteEdge }),
  impact: taking(
    FLIGHT_SECONDS + ARRIVAL_SECONDS,
    (painter, frame) => {
      const eyes = casterEyes(frame);
      if (!pays(frame) || eyes === undefined) {
        return;
      }
      if (frame.source !== undefined) {
        take(painter, frame, { x: frame.source.x, y: frame.source.y - CORPSE_LIFT }, 0, BOW);
      } else {
        // Whose death it was cannot be told: no soul out of empty ground.
        arrival(painter, eyes, left(frame, 0.12, ARRIVAL_SECONDS - 0.12));
      }
    },
    { energyOnly: true, diedBearer: "reapers-mark", sourceBounds: bodyBox },
  ),
};

// --- Icy Veins: the veins and the burst ---------------------------------------------------------------

/** The veins: how many trunks, the first's angle, and how far out they run, radii. */
const TRUNKS = 5;
const TRUNK_FROM = -Math.PI / 2 + 0.25;
const TRUNK_OUT = 0.9;
/** The burst: how long its ring opens and its souls run, then the pulse on each foe, s. */
export const BURST_SECONDS = 0.3;
const STRUCK_SECONDS = 0.25;
const BURST_FLAT = 0.42;
const STRUCK_PULSE = 6;

/** The veins: five pale trunks from the heart to the rim, each forked once. No frost: that is the chills'. */
export function paintVeins(
  painter: SignaturePainter,
  frame: OnBodyFrame,
  formed: number,
  alpha: number,
): void {
  const heart = offMiddle(frame, 0, -0.1);
  for (let index = 0; index < TRUNKS; index += 1) {
    const angle = TRUNK_FROM + (index / TRUNKS) * Math.PI * 2;
    const on = (out: number, turn: number): Point =>
      between(
        heart,
        offMiddle(
          frame,
          Math.cos(angle + turn) * TRUNK_OUT * out,
          Math.sin(angle + turn) * TRUNK_OUT * out,
        ),
        formed,
      );
    const fork = on(0.5, 0.22);
    paleLine(painter, [heart, fork, on(1, -0.05)], 2.6, 1.1, alpha);
    paleLine(painter, [fork, on(0.95, 0.5)], 2.6, 1.1, alpha);
  }
  painter.fillStyle(DARK_PULSE, 0.95 * alpha);
  painter.fillCircle(heart.x, heart.y, 2);
}

/** Whether a frame is the burst at a bearer's death, not the cast: that has a target, veins put on or not. */
function bursts(frame: ImpactFrame): boolean {
  return !frame.hits.some((hit) => hit.marked || hit.targeted);
}

/**
 * Icy Veins (#6116): the leech and the veins; at its bearer's death a pale
 * ring opens round the corpse and a soul runs low to each foe it hurt, with
 * one dark pulse there. Nothing goes to the Necromancer.
 */
export const ICY_VEINS: SkillSignature = {
  cast: DARK_CAST,
  onBody: hex(paintVeins, { under: eliteEdge }),
  impact: taking(
    BURST_SECONDS + STRUCK_SECONDS,
    (painter, frame) => {
      if (!bursts(frame)) {
        return;
      }
      const run = through(frame, 0, BURST_SECONDS);
      const landed = frame.reducedMotion || run >= 1;
      const pulse = landed ? left(frame, BURST_SECONDS, STRUCK_SECONDS) : 0;
      for (const hit of frame.hits.filter(({ damage }) => damage >= 1)) {
        if (!landed || frame.reducedMotion) {
          const course = bowed(frame.at, hit.at, 0);
          const q = run * run;
          soul(painter, course(q), heading(course, q), 0.85, 1);
        }
        darkPulse(painter, chestOf(hit), STRUCK_PULSE, pulse);
      }
    },
    {
      paintGround(painter, frame) {
        if (!bursts(frame)) {
          return;
        }
        const out = frame.radius * easeOut(through(frame, 0, BURST_SECONDS));
        const alpha = left(frame, BURST_SECONDS, STRUCK_SECONDS);
        paleLine(painter, closed(ellipse(frame.at, out, BURST_FLAT)), 3.6, 1.6, alpha);
        for (const hit of frame.hits.filter(({ damage }) => damage >= 1)) {
          const reached = between(frame.at, hit.at, through(frame, 0, BURST_SECONDS) ** 2);
          tendril(painter, [frame.at, reached], 1.6, 0.8 * alpha);
        }
      },
    },
  ),
};

/** `points` with the first again at the end: a loop for an open stroke. */
function closed(points: readonly Point[]): Point[] {
  return [...points, ...points.slice(0, 1)];
}

// --- Wail of Doom: the mouth -------------------------------------------------------------------------

/** The mouth: how wide, radii, how tall, half heights, and how far over the middle. */
const MOUTH_WIDE = 0.42;
const MOUTH_TALL = 0.54;
const MOUTH_UP = -0.1;
/** How far down the three wails hang, half heights: the middle one's, the outer ones'. */
const WAIL_MIDDLE = 0.85;
const WAIL_SIDE = 0.7;

/** The mouth: a black hole in the chest with a lit lip, three wails hanging from it. */
export function paintMouth(
  painter: SignaturePainter,
  frame: OnBodyFrame,
  formed: number,
  alpha: number,
): void {
  for (const side of [-1, 0, 1]) {
    const down = MOUTH_UP + (side === 0 ? WAIL_MIDDLE : WAIL_SIDE) * formed;
    const wail = [offMiddle(frame, side * 0.3, 0.2), offMiddle(frame, side * 0.4, down)];
    painter.lineStyle(2.8, DARK_DEEP, 0.9 * alpha);
    painter.strokePoints(wail, false);
    painter.lineStyle(0.9, DARK_RIM, 0.8 * alpha);
    painter.strokePoints(wail, false);
  }
  const lip = Array.from({ length: 20 }, (_, index) => {
    const angle = (index / 20) * Math.PI * 2;
    return offMiddle(
      frame,
      Math.cos(angle) * MOUTH_WIDE * formed,
      MOUTH_UP + Math.sin(angle) * MOUTH_TALL * formed,
    );
  });
  painter.fillStyle(MOUTH_BLACK, 0.98 * alpha);
  painter.fillPoints(lip, true);
  painter.lineStyle(1.5, DARK_RIM, 0.95 * alpha);
  painter.strokePoints(lip, true);
}

/** Wail of Doom (#6116): the price before the smoke; the leech, and the mouth over any other mark. */
export const WAIL_OF_DOOM: SkillSignature = {
  cast: priced(2, DARK_CAST),
  onBody: hex(paintMouth, { under: eliteEdge }),
};

// --- Masochism: the coil ------------------------------------------------------------------------------

/** The coil: its turns, from how far out to how far in, radii. */
const COIL_TURNS = 1.5;
const COIL_OUT = 0.62;
const COIL_IN = 0.2;
const COIL_POINTS = 24;
/** How long its soul takes from the heart to the eyes, s, and its bow, px. */
export const LIFT_SECONDS = 0.25;
const LIFT_BOW = 3;

/** The coil: a pale soul wound a turn and a half round the heart. */
export function paintCoil(
  painter: SignaturePainter,
  frame: OnBodyFrame,
  formed: number,
  alpha: number,
): void {
  const points = Array.from({ length: COIL_POINTS + 1 }, (_, index) => {
    const t = index / COIL_POINTS;
    const angle = Math.PI * 0.6 + t * Math.PI * 2 * COIL_TURNS * formed;
    const out = COIL_OUT + (COIL_IN - COIL_OUT) * t;
    return offMiddle(frame, Math.cos(angle) * out, Math.sin(angle) * out);
  });
  paleLine(painter, points, 3.2, 1.4, alpha);
  const head = points[COIL_POINTS] ?? frame.at;
  painter.fillStyle(DARK_PULSE, alpha);
  painter.fillCircle(head.x, head.y, 2.6);
  painter.fillStyle(SOUL_CORE, alpha);
  painter.fillCircle(head.x, head.y, 1.2);
}

/** Masochism (#6116): the coil round the heart; each sacrifice lifts a soul from it to the eyes. */
export const MASOCHISM: SkillSignature = {
  cast: DARK_CAST,
  onBody: worn(paintCoil),
  impact: taking(
    LIFT_SECONDS + ARRIVAL_SECONDS,
    (painter, frame) => {
      const body = casterBody(frame);
      const eyes = casterEyes(frame);
      if (!pays(frame) || body === undefined || eyes === undefined) {
        return;
      }
      const heart = { x: body.feet.x, y: body.feet.y - body.tall * 0.5 };
      const k = through(frame, 0, LIFT_SECONDS);
      wisp(painter, heart, eyes, k, LIFT_BOW, frame.reducedMotion);
      if (k >= 1) {
        arrival(painter, eyes, left(frame, LIFT_SECONDS + 0.12, ARRIVAL_SECONDS - 0.12));
      }
    },
    { energyOnly: true },
  ),
};

// --- Hexer's Vigor: the hip souls ------------------------------------------------------------------------

/** Where the two souls sit: aside, radii, down, half heights, and their size. */
const HIP_OUT = 0.86;
const HIP_DOWN = 0.5;
const HIP_SOUL = 0.85;
/** Torn off: how far out and down, px, and for how much of the end beat, 300 ms of its 600. */
const FLUNG_OUT = 12;
const FLUNG_DOWN = 6;
const FLUNG_SHARE = 0.5;

/** The two souls at the hips, tails up the flanks, `flung` 0..1 of the way off. */
function hipSouls(
  painter: SignaturePainter,
  frame: OnBodyFrame,
  flung: number,
  alpha: number,
): void {
  for (const side of [-1, 1]) {
    const hip = offMiddle(frame, side * HIP_OUT, HIP_DOWN);
    const at = { x: hip.x + side * FLUNG_OUT * flung, y: hip.y + FLUNG_DOWN * flung };
    const aside = side * (flung - 0.25);
    const long = Math.hypot(aside, 1);
    soul(painter, at, { x: aside / long, y: 1 / long }, HIP_SOUL, alpha);
  }
}

/** The hip souls as worn, coming up out of nothing as they form. */
export function paintHipSouls(
  painter: SignaturePainter,
  frame: OnBodyFrame,
  formed: number,
  alpha: number,
): void {
  hipSouls(painter, frame, 0, formed * alpha);
}

/** Hexer's Vigor (#6116): a soul at each hip; a non-hex skill tears both off outward, else they fade in place. */
export const HEXERS_VIGOR: SkillSignature = {
  cast: DARK_CAST,
  onBody: worn(paintHipSouls, {
    end(painter, frame, t) {
      if (frame.spentBy === null || frame.reducedMotion) {
        hipSouls(painter, frame, 0, 1 - t);
      } else if (t < FLUNG_SHARE) {
        const k = t / FLUNG_SHARE;
        hipSouls(painter, frame, easeOut(k), 1 - 0.5 * k);
      }
    },
  }),
};

// --- Vital Transfer: Blood's gift ----------------------------------------------------------------------------

/** Vital Transfer (#6116): the price before the smoke; Blood's thread from the hand to an ally it healed. */
export const VITAL_TRANSFER: SkillSignature = {
  cast: priced(2, DARK_CAST),
  impact: taking(AIR_CAP, (painter, frame) => {
    const hand = frame.caster;
    if (hand === undefined) {
      return;
    }
    const beat = threadBeat(frame, 0, THREAD_SECONDS);
    for (const hit of frame.hits.filter(({ healed }) => healed > 0)) {
      const chest = chestOf(hit);
      lifeThread(painter, hand, chest, hitSeed(frame, 0), beat);
      darkPulse(painter, chest, HAND_PULSE, beat.pulse);
    }
  }),
};

/** The dark souls, the takes (#6115) and the worn (#6116), by skill id; `signatures/necromancer.ts` spreads it. */
export const DARK_SOULS_SIGNATURES: SignatureTable = {
  "necromancer.signet-of-sorrow": SIGNET_OF_SORROW,
  "necromancer.signet-of-lost-souls": SIGNET_OF_LOST_SOULS,
  "necromancer.gaze-of-contempt": GAZE_OF_CONTEMPT,
  "necromancer.angorodons-gaze": ANGORODONS_GAZE,
  "necromancer.grenths-balance": GRENTHS_BALANCE,
  "necromancer.foul-feast": FOUL_FEAST,
  "necromancer.reapers-mark": REAPERS_MARK,
  "necromancer.icy-veins": ICY_VEINS,
  "necromancer.wail-of-doom": WAIL_OF_DOOM,
  "necromancer.masochism": MASOCHISM,
  "necromancer.hexers-vigor": HEXERS_VIGOR,
  "necromancer.blood-renewal-lite": VITAL_TRANSFER,
};
