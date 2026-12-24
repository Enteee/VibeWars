/**
 * Healing Prayers' enchantments (#5371, ADR-0070), Monk slice 3B of #5273,
 * the heals a body wears (docs/art/5273-holy-worn-study.md). A Smiting
 * enchantment is a brand, edged gold, harm worn. A Healing one is a **lamp**:
 * a soft light with a white heart and no edge, in a place no Smiting mark
 * uses: the heart side, both shoulders, the cradle under the feet, the weapon
 * hand. Regeneration is the **breath**: half its pips in gold motes rising
 * along the skin for as long as it lasts, Restful Breeze's parked.
 *
 * When an enchantment heals, its **answer** plays on the healed body for
 * 0.6 s: the mark flares in its place and a bloom opens on the chest, 4 px
 * and 1 more per 18 health healed, with the settle's motes. No pour and no
 * pool, for nothing came from the sky, but for Patient Spirit's burst. The
 * answer is the impact keyed on the enchantment's own skill id, and paints
 * only for a hit the heal reached (`healed > 0`; `removed > 0` for the
 * Spotless pair): the cast's own `marked` hit paints nothing, and a heal on a
 * full-health wearer sends nothing at all. `frame.caster` is the Monk who
 * cast it, never the wearer, so nothing is drawn from it.
 *
 * Everything worn stays inside r+6 over the body; the cradle lies under it.
 * Every look is pure. Under reduced motion every breath is parked, a lamp is
 * whole, an answer is its bloom frame with the flare held and the motes
 * standing, and the ends are gone at once.
 */

import { ACTOR_RADIUS } from "./arena-snapshot.js";
import { bloom, HEAL_SECONDS, hexPane, pool, pourWidth, settle } from "./holy-mend.js";
import { HOLY_CAST } from "./holy-statuses.js";
import { HOLY_CORE, HOLY_LIGHT, HOLY_MOTE, holyMotes, mote } from "./holy-strikes.js";
import { noise } from "./meteor-shower.js";
import {
  bodyBounds,
  chestOf,
  clamp01,
  easeOut,
  elapsed,
  holds,
  none,
  TURN,
} from "./signature-kit.js";
import type {
  ImpactArt,
  ImpactFrame,
  ImpactHit,
  OnBodyArt,
  OnBodyEnd,
  OnBodyFrame,
  Point,
  SignaturePainter,
  SignatureTable,
  SkillSignature,
} from "./skill-signatures.js";

/** How high the body's centre stands, of its height: the study's places are measured from it. */
const CENTRE_UP = 0.4;
/** The weapon hand, as Strength of Honor's: its height up the body and its radii out. */
const HAND_UP = 0.5;
const HAND_SIDE = 0.95;

/** A heart-side lamp's radius, radii; a shoulder or hand lamp's; the covenant ring's. */
export const LAMP = 0.22;
const HAND_LAMP = 0.2;
const COVENANT = 0.3;
/** The Spotless point's radius, radii. */
const POINT = 0.14;

/** How long a mark takes to form, s, and how long a timed one's end plays. */
const FORM_SECONDS = 0.4;
export const END_SECONDS = 0.6;

/** How long one breath mote takes to rise, s, and its size, px. */
const BREATH_SECONDS = 1.6;
const BREATH_MOTE = 1.1;

/** The answer's bloom: 4 px, and 1 more per 18 health healed. */
const BLOOM_FROM = 4;
const BLOOM_PER = 18;
/** How far through the answer its settle starts, of its two-beat life. */
const SETTLE_FROM = 0.4;

/** Every worn mark's reach: one radius and 6 px round the body. */
const WORN_BOUNDS = bodyBounds(1, 6);

/** The smudge of a condition, as Smite Condition's study draws it. */
const SMUDGE = 0x6e6a5c;

// --- The places ------------------------------------------------------------------

/** A body's centre, its feet `at` and `tall` high: the study's places are measured from it. */
function centreOf(at: Point, tall: number): Point {
  return { x: at.x, y: at.y - tall * CENTRE_UP };
}

/** The heart side: upper left of the centre, inside the rim. */
export function heartSide(at: Point, tall: number, radius: number): Point {
  const centre = centreOf(at, tall);
  return { x: centre.x - radius * 0.5, y: centre.y - radius * 0.5 };
}

/** The brow: the top of the body, inside the rim. */
function browOf(at: Point, tall: number, radius: number): Point {
  const centre = centreOf(at, tall);
  return { x: centre.x, y: centre.y - radius * 0.7 };
}

/** The two shoulders, inside the rim. */
function shouldersOf(at: Point, tall: number, radius: number): readonly Point[] {
  const centre = centreOf(at, tall);
  return [-1, 1].map((side) => ({
    x: centre.x + side * radius * 0.62,
    y: centre.y - radius * 0.42,
  }));
}

/** The weapon hand: Strength of Honor's place, where the cast glow forms. */
function handOf(frame: OnBodyFrame): Point {
  return { x: frame.at.x + frame.radius * HAND_SIDE, y: frame.at.y - frame.tall * HAND_UP };
}

// --- The shapes ------------------------------------------------------------------

/** A soft lamp at `at`, `size` px: a light halo and a white heart, no edge; `flare` 0..1 its answer. */
function lampAt(
  painter: SignaturePainter,
  at: Point,
  size: number,
  lit: number,
  flare: number,
): void {
  if (flare > 0) {
    painter.fillStyle(HOLY_LIGHT, 0.3 * flare);
    painter.fillCircle(at.x, at.y, size * (1.6 + flare * 1.2));
  }
  painter.fillStyle(HOLY_LIGHT, 0.35 * lit);
  painter.fillCircle(at.x, at.y, size * 1.25);
  painter.fillStyle(HOLY_LIGHT, 0.75 * lit);
  painter.fillCircle(at.x, at.y, size);
  painter.fillStyle(HOLY_CORE, Math.min(1, 0.95 * lit + 0.05 * flare));
  painter.fillCircle(at.x, at.y, size * 0.5);
}

/** The heart-side lamp's shapes: each names its skill. */
export type LampKind = "spark" | "ring" | "tear" | "seed";

/**
 * The heart-side lamp of `kind` at `at`, `radius` the body's: the spark a
 * four-point star, the ring filling from the bottom (`fill` 0..1), the tear
 * a drop, the seed a lamp with three grains.
 */
function paintLamp(
  painter: SignaturePainter,
  at: Point,
  radius: number,
  kind: LampKind,
  lit: number,
  flare: number,
  fill = 0,
): void {
  const size = radius * LAMP;
  if (kind === "spark") {
    const arm = size * 1.7 * (1 + flare * 0.5);
    lampAt(painter, at, size * 0.7, lit, flare);
    painter.lineStyle(1.2, flare > 0 ? HOLY_CORE : HOLY_LIGHT, 0.9 * lit);
    painter.lineBetween(at.x - arm, at.y, at.x + arm, at.y);
    painter.lineBetween(at.x, at.y - arm, at.x, at.y + arm);
  } else if (kind === "ring") {
    painter.fillStyle(HOLY_LIGHT, 0.25 * lit);
    painter.fillCircle(at.x, at.y, size * 1.3);
    painter.lineStyle(1.2, HOLY_LIGHT, 0.9 * lit);
    painter.strokeCircle(at.x, at.y, size);
    if (fill > 0) {
      // The circle with everything above the level pressed down onto it: the lit part.
      const level = at.y + size - 2 * size * clamp01(fill);
      const inner = size * 0.85;
      painter.fillStyle(HOLY_CORE, 0.95 * lit);
      painter.fillPoints(
        Array.from({ length: 24 }, (_, index) => {
          const angle = (TURN * index) / 24;
          return {
            x: at.x + Math.cos(angle) * inner,
            y: Math.max(level, at.y + Math.sin(angle) * inner),
          };
        }),
        true,
      );
    }
    if (flare > 0) {
      painter.fillStyle(HOLY_LIGHT, 0.4 * flare);
      painter.fillCircle(at.x, at.y, size * (1.4 + flare));
    }
  } else if (kind === "tear") {
    const high = size * 1.6;
    painter.fillStyle(HOLY_LIGHT, 0.3 * lit + 0.3 * flare);
    painter.fillCircle(at.x, at.y, size * 1.3);
    painter.fillStyle(HOLY_LIGHT, 0.85 * lit);
    painter.fillPoints(
      Array.from({ length: 13 }, (_, index) => {
        const angle = (TURN * index) / 12;
        const round = size * 0.75 * (1 - 0.35 * Math.sin(angle));
        return {
          x: at.x + Math.cos(angle) * round * 0.85,
          y: at.y + high * 0.15 + Math.sin(angle) * round,
        };
      }),
      true,
    );
    painter.fillTriangle(
      at.x,
      at.y - high * 0.7,
      at.x - size * 0.45,
      at.y - high * 0.05,
      at.x + size * 0.45,
      at.y - high * 0.05,
    );
    painter.fillStyle(HOLY_CORE, 0.95 * lit);
    painter.fillCircle(at.x, at.y + high * 0.2, size * 0.3);
  } else {
    lampAt(painter, at, size * 0.8, lit, flare);
    for (let grain = 0; grain < 3; grain += 1) {
      const angle = -TURN / 4 + (grain - 1) * (TURN / 5) + TURN / 20;
      painter.fillStyle(flare > 0 ? HOLY_CORE : HOLY_MOTE, 0.95 * lit);
      painter.fillCircle(
        at.x + Math.cos(angle) * size * 1.5,
        at.y + Math.sin(angle) * size * 1.5,
        1.1,
      );
    }
  }
}

/** The cradle: a soft pale arc under the front third of the feet ellipse, no edge; `flare` 0..1 its answer. */
function paintCradle(
  painter: SignaturePainter,
  at: Point,
  radius: number,
  lit: number,
  flare: number,
): void {
  const wide = radius * 1.15;
  const deep = radius * 0.5;
  const arc = Array.from({ length: 13 }, (_, index) => {
    const angle = TURN * 0.08 + (index / 12) * TURN * 0.34;
    return { x: at.x + Math.cos(angle) * wide, y: at.y + Math.sin(angle) * deep };
  });
  if (flare > 0) {
    painter.fillStyle(HOLY_LIGHT, 0.35 * flare);
    painter.fillPoints(
      Array.from({ length: 20 }, (_, index) => {
        const angle = (TURN * index) / 20;
        return { x: at.x + Math.cos(angle) * wide * 1.1, y: at.y + Math.sin(angle) * deep * 1.1 };
      }),
      true,
    );
  }
  painter.lineStyle(2.6, HOLY_LIGHT, 0.75 * lit);
  painter.strokePoints(arc, false);
  painter.lineStyle(1.1, HOLY_CORE, 0.95 * lit);
  painter.strokePoints(arc.slice(3, 10), false);
}

/** Healer's Covenant: a thin soft ring round the weapon hand, open in the middle. */
function paintCovenant(painter: SignaturePainter, hand: Point, radius: number, lit: number): void {
  const size = radius * COVENANT;
  painter.fillStyle(HOLY_LIGHT, 0.2 * lit);
  painter.fillCircle(hand.x, hand.y, size * 1.35);
  painter.lineStyle(1.4, HOLY_LIGHT, 0.85 * lit);
  painter.strokeCircle(hand.x, hand.y, size);
  painter.lineStyle(0.7, HOLY_CORE, 0.95 * lit);
  painter.strokeCircle(hand.x, hand.y, size * 0.72);
}

/** The Spotless shawl: Words of Comfort's arc round the shoulders, and the white point at the brow or the heart. */
function paintShawl(
  painter: SignaturePainter,
  at: Point,
  tall: number,
  radius: number,
  mind: boolean,
  lit: number,
  lift: number,
): void {
  const chest = { x: at.x, y: at.y - tall * 0.55 };
  const across = radius * 1.15;
  const up = Math.min(across * 0.75, tall * 0.45 + 1);
  painter.lineStyle(2.8, HOLY_LIGHT, 0.55 * lit + 0.35 * lift);
  painter.strokePoints(
    Array.from({ length: 15 }, (_, step) => {
      const angle = Math.PI + (step / 14) * Math.PI;
      return { x: chest.x + Math.cos(angle) * across, y: chest.y + Math.sin(angle) * up };
    }),
    false,
  );
  const point = mind ? browOf(at, tall, radius) : chest;
  lampAt(painter, point, radius * POINT, lit, lift);
}

/** The places a breath's motes park along the skin, as Restful Breeze's and every still frame's. */
function parked(frame: OnBodyFrame, count: number): Point[] {
  const centre = centreOf(frame.at, frame.tall);
  const r = frame.radius;
  return Array.from({ length: count }, (_, index) => {
    const t = (index + 0.5) / count;
    return {
      x: centre.x + (t - 0.5) * r * 1.3,
      y: centre.y + r * 0.5 - r * 1.1 * (0.3 + 0.5 * Math.sin(t * Math.PI)),
    };
  });
}

/** One breath mote: a gold mote in a faint halo. */
function breathMote(painter: SignaturePainter, at: Point, size: number, alpha: number): void {
  painter.fillStyle(HOLY_LIGHT, 0.25 * alpha);
  painter.fillCircle(at.x, at.y, size * 2);
  painter.fillStyle(HOLY_MOTE, 0.9 * alpha);
  painter.fillCircle(at.x, at.y, size);
}

/**
 * The breath: `count` motes along the skin, each rising from the waist to the
 * shoulder over 1.6 s, spread through the rise so `count` are in the air at
 * once; `still`, and under reduced motion, parked. `past` s carries them on
 * after the status has gone, as its end.
 */
export function paintBreath(
  painter: SignaturePainter,
  frame: OnBodyFrame,
  count: number,
  still: boolean,
  alpha: number,
  past = 0,
): void {
  if (still || frame.reducedMotion) {
    for (const at of parked(frame, count)) {
      breathMote(painter, at, BREATH_MOTE, alpha);
    }
    return;
  }
  const centre = centreOf(frame.at, frame.tall);
  const r = frame.radius;
  const now = (frame.clock + past) / BREATH_SECONDS + noise(frame.seed, 800);
  for (let index = 0; index < count; index += 1) {
    const rise = (now + index / count) % 1;
    breathMote(
      painter,
      {
        x: centre.x + (noise(frame.seed, 810 + index) - 0.5) * r * 1.2,
        y: centre.y + r * 0.5 - rise * r * 0.92,
      },
      BREATH_MOTE,
      alpha * Math.sin(rise * Math.PI),
    );
  }
}

// --- Worn ------------------------------------------------------------------------

/** How far a mark has formed: whole under reduced motion and for a kept one with no start. */
function formedOf(frame: OnBodyFrame): number {
  return frame.reducedMotion || frame.startedAt === null
    ? 1
    : easeOut(clamp01(elapsed(frame) / FORM_SECONDS));
}

/**
 * How full Patient Spirit's ring is: from empty as it lands to full as it runs
 * out, clamped there. One with no end never fills.
 */
export function fillOf(frame: OnBodyFrame): number {
  const { startedAt, endsAt } = frame;
  if (startedAt === null || endsAt === null || endsAt <= startedAt) {
    return 0;
  }
  return clamp01((frame.clock - startedAt) / (endsAt - startedAt));
}

/** One enchantment's look: what it paints under and over the body, lit 0..1. */
interface Look {
  readonly under?: (painter: SignaturePainter, frame: OnBodyFrame, lit: number) => void;
  readonly over?: (painter: SignaturePainter, frame: OnBodyFrame, lit: number) => void;
}

/** The plain end: the mark going out over 0.6 s from its last frame; nothing under reduced motion. */
function fade(look: Look): OnBodyEnd["paint"] {
  return (painter, frame, t) => {
    if (!frame.reducedMotion) {
      look.over?.(painter, frame, 1 - t);
    }
  };
}

/** A worn look: formed in over 0.4 s, and `end` as it leaves; none for a kept or end-less one. */
function wear(look: Look, end?: OnBodyEnd["paint"]): OnBodyArt {
  return {
    paintUnder(painter, frame) {
      if (holds(frame)) {
        look.under?.(painter, frame, formedOf(frame));
      }
    },
    paintOver(painter, frame) {
      if (holds(frame)) {
        look.over?.(painter, frame, formedOf(frame));
      }
    },
    bounds: WORN_BOUNDS,
    ...(end === undefined ? {} : { end: { seconds: END_SECONDS, paint: end } }),
  };
}

/** A heart-side lamp of `kind`, worn. */
function lampLook(kind: LampKind): Look {
  return {
    over(painter, frame, lit) {
      const at = heartSide(frame.at, frame.tall, frame.radius);
      paintLamp(painter, at, frame.radius, kind, lit, 0, kind === "ring" ? fillOf(frame) : 0);
    },
  };
}

/** A breath of `count` motes, `still` for Restful Breeze. */
function breathLook(count: number, still = false): Look {
  return {
    over(painter, frame, lit) {
      paintBreath(painter, frame, count, still, lit);
    },
  };
}

/** A rising breath's end: its motes carried on up to the shoulder, fading. */
function breathEnd(count: number): OnBodyEnd["paint"] {
  return (painter, frame, t) => {
    if (!frame.reducedMotion) {
      paintBreath(painter, frame, count, false, 1 - t, t * END_SECONDS);
    }
  };
}

/** Restful Breeze's end: the parked motes scattering sideways and falling. */
function scatter(count: number): OnBodyEnd["paint"] {
  return (painter, frame, t) => {
    if (frame.reducedMotion) {
      return;
    }
    const r = frame.radius;
    for (const [index, at] of parked(frame, count).entries()) {
      const side = (index + 0.5) / count - 0.5;
      breathMote(
        painter,
        {
          x: at.x + side * r * 1.4 * t + (noise(frame.seed, 830 + index) - 0.5) * 3 * t,
          y: at.y + r * 0.9 * t * t + noise(frame.seed, 840 + index) * 2 * t,
        },
        BREATH_MOTE * (1 - 0.4 * t),
        1 - t * 0.7,
      );
    }
  };
}

const HANDS: Look = {
  over(painter, frame, lit) {
    for (const at of shouldersOf(frame.at, frame.tall, frame.radius)) {
      lampAt(painter, at, frame.radius * HAND_LAMP, lit, 0);
    }
  },
};

/** Supportive Spirit: the cradle under the feet. */
const CRADLE: Look = {
  under(painter, frame, lit) {
    paintCradle(painter, frame.at, frame.radius, lit, 0);
  },
};

/** Live Vicariously: a soft lamp on the weapon hand, no edge. */
const HAND_LAMP_LOOK: Look = {
  over(painter, frame, lit) {
    lampAt(painter, handOf(frame), frame.radius * HAND_LAMP, lit, 0);
  },
};

/** Healer's Covenant: the open ring round the Monk's own weapon hand. */
const COVENANT_LOOK: Look = {
  over(painter, frame, lit) {
    paintCovenant(painter, handOf(frame), frame.radius, lit);
  },
};

/** The Spotless shawl, its point at the brow for `mind`, at the heart for the soul. */
function shawlLook(mind: boolean): Look {
  return {
    over(painter, frame, lit) {
      paintShawl(painter, frame.at, frame.tall, frame.radius, mind, lit, 0);
    },
  };
}

// --- The answer ------------------------------------------------------------------

/** The answer's bloom for `healedFor` health, px: 4, and 1 more per 18. */
export function answerBloom(healedFor: number): number {
  return BLOOM_FROM + healedFor / BLOOM_PER;
}

/** The answer's beat, 0..2: grown by 1, gone by 2; its bloom frame, 1, held under reduced motion. */
function beatOf(frame: ImpactFrame): number {
  return frame.reducedMotion ? 1 : clamp01(frame.age / HEAL_SECONDS) * 2;
}

/** How lit the answer's flare is at beat `k`: full as it lands, out by its end. */
function flareAt(k: number): number {
  return k <= 1 ? 1 : Math.max(0, 2 - k);
}

/** The bodies an answer reached: those it healed. */
function answered(frame: ImpactFrame): ImpactHit[] {
  return frame.hits.filter((hit) => hit.healed > 0);
}

/** A hit body's places: its feet, height and a body's radius (the frame's may be an area's). */
function placeOf(hit: ImpactHit): { at: Point; tall: number; radius: number } {
  return { at: hit.at, tall: hit.tall, radius: ACTOR_RADIUS };
}

/**
 * The answer on `hit` at beat `k`: the bloom on its chest sized by the heal,
 * and its settle's motes, standing under reduced motion.
 */
function answerAir(
  painter: SignaturePainter,
  frame: ImpactFrame,
  hit: ImpactHit,
  index: number,
  k: number,
): void {
  const size = answerBloom(hit.healedFor);
  bloom(painter, chestOf(hit), Math.min(2, k), 1, size);
  const motes = 3 + Math.round(size / 2);
  if (frame.reducedMotion) {
    holyMotes(
      painter,
      { x: hit.at.x, y: hit.at.y - hit.tall * 0.15 },
      motes,
      hit.tall * 0.35,
      frame.seed * 31 + index,
      0.4,
    );
  } else if (k > SETTLE_FROM) {
    settle(painter, frame, hit, motes, Math.min(1, (k - SETTLE_FROM) * 1.2), index);
  }
}

/** What an answer flares on each body it reached, at its mark's place; under the body or over it. */
interface Flare {
  readonly under?: (painter: SignaturePainter, hit: ImpactHit, flare: number) => void;
  readonly over?: (painter: SignaturePainter, hit: ImpactHit, flare: number) => void;
}

/**
 * An answer: on each body the heal reached, `flare` at the mark's place and
 * the bloom with its settle, for the heal's 0.6 s. A hit it did not heal (the
 * cast's own `marked` one) paints nothing.
 */
function answer(flare: Flare = {}): ImpactArt {
  return {
    life: () => HEAL_SECONDS,
    paintGround(painter, frame) {
      const k = beatOf(frame);
      for (const hit of answered(frame)) {
        flare.under?.(painter, hit, flareAt(k));
      }
    },
    paintAir(painter, frame) {
      const k = beatOf(frame);
      for (const [index, hit] of answered(frame).entries()) {
        flare.over?.(painter, hit, flareAt(k));
        answerAir(painter, frame, hit, index, k);
      }
    },
    bounds: answerBounds,
  };
}

/** An answer's box round a body at `x`, `y`: its bloom and settle over the chest, its pool under the feet. */
function answerBounds(
  x: number,
  y: number,
): { left: number; top: number; right: number; bottom: number } {
  const reach = ACTOR_RADIUS * 2 + pourWidth(0);
  return { left: x - reach, top: y - reach * 3, right: x + reach, bottom: y + reach };
}

/** A heart-side lamp of `kind` flaring on the healed body. */
function lampFlare(kind: LampKind): Flare {
  return {
    over(painter, hit, flare) {
      const { at, tall, radius } = placeOf(hit);
      paintLamp(painter, heartSide(at, tall, radius), radius, kind, 1, flare, 1);
    },
  };
}

/** Healing Hands: both shoulder lamps flaring. */
const HANDS_FLARE: Flare = {
  over(painter, hit, flare) {
    const { at, tall, radius } = placeOf(hit);
    for (const shoulder of shouldersOf(at, tall, radius)) {
      lampAt(painter, shoulder, radius * HAND_LAMP, 1, flare);
    }
  },
};

/** Supportive Spirit: the cradle flaring under the flat body. */
const CRADLE_FLARE: Flare = {
  under(painter, hit, flare) {
    paintCradle(painter, hit.at, ACTOR_RADIUS, 1, flare);
  },
};

/** Patient Spirit's burst: the biggest answer, and the only one with the pool under the feet. */
const PATIENT_BURST: ImpactArt = {
  ...answer(lampFlare("ring")),
  paintGround(painter, frame) {
    const k = beatOf(frame);
    for (const hit of answered(frame)) {
      pool(painter, hit, ACTOR_RADIUS, pourWidth(hit.healedFor), k < 1 ? k : Math.max(0, 2 - k));
    }
  },
};

/** Healing Seed: the seed flaring at the first body healed, a bloom on each, and motes carrying from it to the rest. */
const SEED_SPREAD: ImpactArt = {
  ...answer(),
  paintAir(painter, frame) {
    const k = beatOf(frame);
    const healed = answered(frame);
    const [first, ...rest] = healed;
    if (first === undefined) {
      return;
    }
    lampFlare("seed").over?.(painter, first, flareAt(k));
    const from = heartSide(first.at, first.tall, ACTOR_RADIUS);
    const travel = frame.reducedMotion ? 1 : clamp01(k);
    for (const [index, hit] of rest.entries()) {
      const to = chestOf(hit);
      for (let step = 0; step < 4; step += 1) {
        const along = clamp01(travel - step * 0.12);
        if (along <= 0 || along >= 1) {
          continue;
        }
        const bow = Math.sin(along * Math.PI) * 6 * (noise(frame.seed, 850 + index) + 0.5);
        mote(
          painter,
          { x: from.x + (to.x - from.x) * along, y: from.y + (to.y - from.y) * along - bow },
          1.1,
          0.95,
        );
      }
    }
    for (const [index, hit] of healed.entries()) {
      answerAir(painter, frame, hit, index, k);
    }
  },
};

/** How long a Spotless lift takes to rise and to break, s. */
const LIFT_RISE = 0.15;
const LIFT_BREAK = 0.25;

/** The bodies a Spotless pulse took something off. */
function cleansed(frame: ImpactFrame): ImpactHit[] {
  return frame.hits.filter((hit) => hit.removed > 0);
}

/** The condition's smudge off the left shoulder: rising `rise` 0..1, eaten from below by a white flash `burn` 0..1. */
function smudgeLift(
  painter: SignaturePainter,
  frame: ImpactFrame,
  hit: ImpactHit,
  index: number,
  rise: number,
  burn: number,
): void {
  const centre = centreOf(hit.at, hit.tall);
  const at = { x: centre.x - ACTOR_RADIUS * 0.62, y: centre.y - ACTOR_RADIUS * 0.42 - 4 * rise };
  if (burn < 1) {
    painter.fillStyle(SMUDGE, 0.85 * (1 - burn));
    painter.fillCircle(at.x, at.y - 1.2 * burn, 3 * (1 - 0.5 * burn));
    painter.fillCircle(at.x + 1.8, at.y - 1.6, 2 * (1 - burn));
  }
  if (burn > 0) {
    painter.fillStyle(HOLY_CORE, 0.9 * (1 - burn));
    painter.fillCircle(at.x, at.y + 1.5 * (1 - burn), 3.2 * burn);
    holyMotes(painter, at, 6, 4, frame.seed * 31 + index, frame.reducedMotion ? 0.4 : burn);
  }
}

/**
 * Spotless Mind and Soul: for each body a pulse took something off, the
 * shawl brightening for the lift and the mark leaving: the hex's pane rising
 * and shattering for the mind, the condition's smudge burning off for the
 * soul. A pulse that took nothing paints nothing.
 */
function spotlessLift(mind: boolean): ImpactArt {
  return {
    life: () => HEAL_SECONDS,
    paintGround: none,
    paintAir(painter, frame) {
      const rise = frame.reducedMotion ? 1 : clamp01(frame.age / LIFT_RISE);
      const broken = frame.reducedMotion ? 0.4 : clamp01((frame.age - LIFT_RISE) / LIFT_BREAK);
      const lift = flareAt(beatOf(frame));
      for (const [index, hit] of cleansed(frame).entries()) {
        paintShawl(painter, hit.at, hit.tall, ACTOR_RADIUS, mind, 0, lift);
        if (mind) {
          if (broken < 1) {
            hexPane(painter, { ...frame, radius: ACTOR_RADIUS }, hit, rise, broken);
          }
        } else {
          smudgeLift(painter, frame, hit, index, rise, broken);
        }
      }
    },
    bounds: answerBounds,
  };
}

// --- The thirteen ----------------------------------------------------------------

const BREEZE_BREATH = breathLook(4);
const MENDING_BREATH = breathLook(2);
const RESTFUL_BREATH = breathLook(5, true);
const SPARK = lampLook("spark");
const PATIENT = lampLook("ring");
const SORROW = lampLook("tear");
const SEED = lampLook("seed");
const MIND = shawlLook(true);
const SOUL = shawlLook(false);

/** Healing Breeze (#5371): the breath, four rising motes; the last leave to the shoulder. */
export const HEALING_BREEZE: SkillSignature = {
  cast: HOLY_CAST,
  onBody: wear(BREEZE_BREATH, breathEnd(4)),
};
/** Mending (maintained): two rising motes; the upkeep mote on the brass ring is the renderer's. */
export const MENDING: SkillSignature = {
  cast: HOLY_CAST,
  onBody: wear(MENDING_BREATH, breathEnd(2)),
};
/** Vigorous Spirit: the spark at the heart side; every swing and spell answers with a bloom. */
export const VIGOROUS_SPIRIT: SkillSignature = {
  cast: HOLY_CAST,
  onBody: wear(SPARK),
  impact: answer(lampFlare("spark")),
};
/** Patient Spirit: a ring filling over its 2 s; full, the burst with the pool. Stripped early, the ring goes out. */
export const PATIENT_SPIRIT: SkillSignature = {
  cast: HOLY_CAST,
  onBody: wear(PATIENT, fade(PATIENT)),
  impact: PATIENT_BURST,
};
/** Live Vicariously (maintained): a soft lamp on the wearer's hand; the answer blooms on the Monk, nothing crosses. */
export const LIVE_VICARIOUSLY: SkillSignature = {
  cast: HOLY_CAST,
  onBody: wear(HAND_LAMP_LOOK),
  impact: answer(),
};
/** Dwayna's Sorrow: a tear at the heart side, fading as it ends; a wearer's death blooms on every living ally. */
export const DWAYNAS_SORROW: SkillSignature = {
  cast: HOLY_CAST,
  onBody: wear(SORROW, fade(SORROW)),
  impact: answer(),
};
/** Healer's Covenant (elite, maintained): the open ring round the Monk's own weapon hand. */
export const HEALERS_COVENANT: SkillSignature = {
  onBody: wear(COVENANT_LOOK),
};
/** Spotless Mind: the shawl with its point at the brow; each hex taken off lifts and shatters. */
export const SPOTLESS_MIND: SkillSignature = {
  cast: HOLY_CAST,
  onBody: wear(MIND, fade(MIND)),
  impact: spotlessLift(true),
};
/** Spotless Soul: the shawl with its point at the heart; each condition taken off burns away. */
export const SPOTLESS_SOUL: SkillSignature = {
  cast: HOLY_CAST,
  onBody: wear(SOUL, fade(SOUL)),
  impact: spotlessLift(false),
};
/** Healing Hands (elite): two shoulder lamps; each hit answers with both flaring. */
export const HEALING_HANDS: SkillSignature = {
  cast: HOLY_CAST,
  onBody: wear(HANDS),
  impact: answer(HANDS_FLARE),
};
/** Healing Seed: the seed lamp with its grains; a hit blooms on the wearer and every ally it reached. */
export const HEALING_SEED: SkillSignature = {
  cast: HOLY_CAST,
  onBody: wear(SEED),
  impact: SEED_SPREAD,
};
/** Restful Breeze: five parked motes; acting scatters them. */
export const RESTFUL_BREEZE: SkillSignature = {
  cast: HOLY_CAST,
  onBody: wear(RESTFUL_BREATH, scatter(5)),
};
/** Supportive Spirit: the cradle under the feet; hit while down, it flares under the flat body. */
export const SUPPORTIVE_SPIRIT: SkillSignature = {
  cast: HOLY_CAST,
  onBody: wear(CRADLE),
  impact: answer(CRADLE_FLARE),
};

export const HOLY_WORN_SIGNATURES: SignatureTable = {
  // Healing Prayers: enchantments (#5371).
  "monk.healing-breeze": HEALING_BREEZE,
  "monk.mending": MENDING,
  "monk.vigorous-spirit": VIGOROUS_SPIRIT,
  "monk.patient-spirit": PATIENT_SPIRIT,
  "monk.live-vicariously": LIVE_VICARIOUSLY,
  "monk.dwaynas-sorrow": DWAYNAS_SORROW,
  "monk.healers-covenant": HEALERS_COVENANT,
  "monk.spotless-mind": SPOTLESS_MIND,
  "monk.spotless-soul": SPOTLESS_SOUL,
  "monk.healing-hands": HEALING_HANDS,
  "monk.healing-seed": HEALING_SEED,
  "monk.restful-breeze": RESTFUL_BREEZE,
  "monk.supportive-spirit": SUPPORTIVE_SPIRIT,
};
