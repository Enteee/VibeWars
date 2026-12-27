/**
 * Healing Prayers' direct heals (#5368, ADR-0070), Monk slice 3A of #5273
 * and the third of the Holy family, in #5331's gold
 * (docs/art/5273-holy-healing-study.md). Smiting light strikes: a hard shaft
 * onto the feet with a ring on the ground. Healing light pours: the same gold
 * from the same sky, soft, with no edge, onto the chest, because it goes into
 * the body. What it leaves is a bloom at the heart, motes rising along the
 * skin and a pool under the feet with no ring; the warm edge stays in the
 * cast glow on the weapon hand.
 *
 * The pour's width is the heal's size, the ladder: 7 u at 70 health or less,
 * 14 u at 150 or more, straight between, read from what the heal did
 * (`healedFor`), never from what the skill was worth. The variants come only
 * from the frame: `healed` (a second heal event is a bonus that landed),
 * `healedFor`, `removed` and `energy`. Nothing reads the ally's health or
 * statuses.
 *
 * A heal plays 0.6 s on its target and leaves no mark: nothing is worn past
 * the settle, and nothing reaches past r+6 over the body but the pour, which
 * is sky and may stand above the bars as the ray does. The one thing that
 * outlasts it is Gift of Health's banked hand at `caster`, a fixed 6 s.
 * `caster` is the Monk's hand here: these are direct casts, never triggers.
 *
 * An art that sets `emptyTarget` also lands on the ally a heal found full or
 * dead (every count 0): a faint pour, the ladder's bottom at a third of its
 * light, nothing more; Cure Hex's is its miss. Every look is pure: the same
 * frame paints the same shapes. Under reduced motion a heal is its land
 * frame, the full pour with its bloom and pool and no motes, held for the
 * heal's 0.6 s and then cut.
 */

import { HEX_COLOUR } from "./body-rings.js";
import type { Box } from "./graphics-cull.js";
import { HOLY_CAST } from "./holy-statuses.js";
import {
  HOLY_CORE,
  HOLY_EDGE,
  HOLY_GLOW,
  HOLY_GOLD,
  HOLY_LIGHT,
  HOLY_MOTE,
  holyMotes,
  mote,
  shockRing,
} from "./holy-strikes.js";
import { noise } from "./meteor-shower.js";
import {
  boundsAround,
  CASTER_HAND,
  chestOf,
  clamp01,
  headOf,
  none,
  shoulder,
  TURN,
} from "./signature-kit.js";
import type {
  CastArt,
  CastFrame,
  ImpactArt,
  ImpactFrame,
  ImpactHit,
  Point,
  SignaturePainter,
  SignatureTable,
  SkillSignature,
} from "./skill-signatures.js";
import { ellipse } from "./water-strikes.js";

/** How long a heal plays on its target, s: the study's 0.6 s. */
export const HEAL_SECONDS = 0.6;
/** One beat of a heal, s: the pour lands at one, and is gone at two. */
const BEAT = 0.3;
/** How tall the pour stands over the chest, px: sky, like the ray. */
export const POUR_HEIGHT = 44;
/** The ladder: the pour's width, px, at `LADDER_FROM` health and less, and at `LADDER_TO` and more. */
export const POUR_NARROW = 7;
export const POUR_WIDE = 14;
const LADDER_FROM = 70;
const LADDER_TO = 150;
/** The empty pour's share of the light: a third. */
const EMPTY_LIGHT = 1 / 3;
/** The bloom at the heart, px. */
const BLOOM = 7;
/** How flat a pool lies: its depth for its width. */
const FLAT = 0.4;
/** How far over the chest a miss brightens the sky, px. */
const MISS_HIGH = 40;
/** How high a thread of motes arcs between two bodies, px. */
const THREAD_ARC = 14;
/** The banked hand: how long it stays, s (the catalog's `disable-own-skills`, flat 6), and its disc, px. */
export const BANKED_SECONDS = 6;
const BANKED_DISC = 4;
/** The banked hand's cooled disc. */
export const BANKED_DARK = 0x2b2924;
/** The hex pane's deep step, under the renderer's hex violet. */
const VIOLET_DEEP = 0x5d3fa8;

/** The pour's width for a heal of `healedFor` health: the ladder. */
export function pourWidth(healedFor: number): number {
  return (
    POUR_NARROW +
    (POUR_WIDE - POUR_NARROW) * clamp01((healedFor - LADDER_FROM) / (LADDER_TO - LADDER_FROM))
  );
}

/** How many motes a heal's settle throws: five for the narrowest pour, ten for the widest. */
function motesFor(width: number): number {
  return Math.round((width * 5) / POUR_NARROW);
}

/** A beat at `age` s, `delay` late: 0 before, 1 as it lands, 2 once it is gone. Landed under reduced motion. */
function beatOf(frame: ImpactFrame, delay = 0, beat = BEAT): number {
  return frame.reducedMotion ? 1 : clamp01((frame.age - delay) / beat / 2) * 2;
}

/** How far it is on, 0..1, and how much of it is left once it fades, 0..1, for a beat `k`. */
function onOf(k: number): number {
  return Math.min(k, 1);
}
function dimOf(k: number): number {
  return k > 1 ? Math.max(0, 2 - k) : 1;
}

/** Whether a heal still plays on its target: for its 0.6 s, still or not. */
function playing(frame: ImpactFrame): boolean {
  return frame.age < HEAL_SECONDS;
}

/** The bodies a heal did something to, and those it found with nothing to do. */
function mended(frame: ImpactFrame): ImpactHit[] {
  return frame.hits.filter((hit) => hit.healed > 0);
}
function untouched(hit: ImpactHit): boolean {
  return hit.healed === 0 && hit.removed === 0;
}

/** A head over a body whose hand is at `hand` and feet at `feet`: up its height from the hand's. */
export function headOver(hand: Point, feet: Point): Point {
  const tall = Math.max(8, feet.y - hand.y) / CASTER_HAND;
  return { x: feet.x, y: feet.y - tall * 0.95 };
}

/** The Monk's head in a strike's frame; `undefined` once it has gone. */
function casterHead(frame: ImpactFrame): Point | undefined {
  return frame.caster === undefined || frame.casterFeet === undefined
    ? undefined
    : headOver(frame.caster, frame.casterFeet);
}

// --- The pour, the bloom, the pool, the settle ----------------------------------

/** The pour's four soft steps out from its heart: their share of its width, colour and alpha. */
const POUR_STEPS: readonly (readonly [number, number, number])[] = [
  [1, HOLY_LIGHT, 0.22],
  [0.72, HOLY_LIGHT, 0.3],
  [0.45, HOLY_CORE, 0.42],
  [0.2, HOLY_CORE, 0.7],
];
/** Its three bands up from the chest: from and to, a share of its height, and their alpha. */
const POUR_BANDS: readonly (readonly [number, number, number])[] = [
  [0, 0.4, 1],
  [0.4, 0.72, 0.55],
  [0.72, 1, 0.22],
];

/**
 * The pour (#5368): soft bands of light from the sky onto `chest`, `width`
 * px across, widening a fifth to the top and fading up it. No edge, no ring.
 * `k` is its beat: coming down to 1, fading to 2.
 */
export function pour(
  painter: SignaturePainter,
  chest: Point,
  width: number,
  k: number,
  alpha = 1,
): void {
  const dim = alpha * dimOf(k);
  if (k <= 0 || dim <= 0) {
    return;
  }
  const on = onOf(k);
  const across = width * (0.4 + 0.6 * on);
  const height = POUR_HEIGHT * (0.6 + 0.4 * on);
  for (const [share, colour, stepAlpha] of POUR_STEPS) {
    const half = (across * share) / 2;
    for (const [from, to, bandAlpha] of POUR_BANDS) {
      painter.fillStyle(colour, stepAlpha * bandAlpha * dim);
      painter.fillPoints(
        [
          { x: chest.x - half * (1 + 0.2 * from), y: chest.y - height * from },
          { x: chest.x + half * (1 + 0.2 * from), y: chest.y - height * from },
          { x: chest.x + half * (1 + 0.2 * to), y: chest.y - height * to },
          { x: chest.x - half * (1 + 0.2 * to), y: chest.y - height * to },
        ],
        true,
      );
    }
  }
}

/** The bloom where light meets the body: a soft gold heart at `chest`, `radius` px. `k` grows it, past 1 fades it. */
export function bloom(
  painter: SignaturePainter,
  chest: Point,
  k: number,
  alpha = 1,
  radius = BLOOM,
): void {
  const dim = alpha * dimOf(k);
  if (k <= 0 || dim <= 0) {
    return;
  }
  const r = radius * (0.5 + 0.5 * onOf(k));
  painter.fillStyle(HOLY_LIGHT, 0.25 * dim);
  painter.fillCircle(chest.x, chest.y, r * 1.4);
  painter.fillStyle(HOLY_LIGHT, 0.55 * dim);
  painter.fillCircle(chest.x, chest.y, r);
  painter.fillStyle(HOLY_CORE, 0.9 * dim);
  painter.fillCircle(chest.x, chest.y, r * 0.55);
}

/** The pool: ground glow under the feet while light pours, no edge and no ring. */
export function pool(
  painter: SignaturePainter,
  hit: ImpactHit,
  radius: number,
  width: number,
  alpha: number,
): void {
  if (alpha <= 0) {
    return;
  }
  layPool(painter, hit.at, width * 1.3 + radius * 0.4, FLAT, alpha);
}

/** The pool's three ellipses on the ground at `at`, the middle one `across` px in radius and `flat` as deep (#6122 keeps one). */
export function layPool(
  painter: SignaturePainter,
  at: Point,
  across: number,
  flat: number,
  alpha: number,
): void {
  painter.fillStyle(HOLY_GLOW, 0.18 * alpha);
  painter.fillPoints(ellipse(at, across * 1.25, flat), true);
  painter.fillStyle(HOLY_GLOW, 0.3 * alpha);
  painter.fillPoints(ellipse(at, across, flat), true);
  painter.fillStyle(HOLY_LIGHT, 0.35 * alpha);
  painter.fillPoints(ellipse(at, across * 0.55, flat), true);
}

/** The settle: `count` gold motes rising along the skin, `k` 0..1 through their rise. Never under reduced motion. */
export function settle(
  painter: SignaturePainter,
  frame: ImpactFrame,
  hit: ImpactHit,
  count: number,
  k: number,
  index: number,
): void {
  if (frame.reducedMotion || k <= 0 || k >= 1) {
    return;
  }
  holyMotes(
    painter,
    { x: hit.at.x, y: hit.at.y - hit.tall * 0.15 },
    count,
    hit.tall * 0.35,
    frame.seed * 31 + index,
    k,
  );
}

/** One heal's pour, bloom and settle over `hit` at beat `k`, the pour `width` across. */
function healAir(
  painter: SignaturePainter,
  frame: ImpactFrame,
  hit: ImpactHit,
  index: number,
  k: number,
  width: number,
): void {
  const chest = chestOf(hit);
  const fade = k < 1 ? 1 : Math.max(0, 1 - (k - 1) * 1.6);
  pour(painter, chest, width, Math.min(2, k), fade);
  restAir(painter, frame, hit, index, k, motesFor(width));
}

/** What follows any heal's light into the body: the bloom from half a beat, `motes` settling from 0.8. */
function restAir(
  painter: SignaturePainter,
  frame: ImpactFrame,
  hit: ImpactHit,
  index: number,
  k: number,
  motes: number,
  radius = BLOOM,
): void {
  if (k > 0.5) {
    bloom(painter, chestOf(hit), (k - 0.5) * 2, 1, radius);
  }
  if (k > 0.8) {
    settle(painter, frame, hit, motes, Math.min(1, (k - 0.8) * 1.4), index);
  }
}

/** The pool's light at beat `k`: in as the pour comes down, out as it goes. */
function poolLight(k: number): number {
  return k < 1 ? k : Math.max(0, 1 - (k - 1) * 1.2);
}

/** The empty pour: the ladder's bottom at a third of its light, and nothing more. */
function emptyPour(painter: SignaturePainter, frame: ImpactFrame, hit: ImpactHit): void {
  const k = beatOf(frame);
  pour(painter, chestOf(hit), POUR_NARROW, k, EMPTY_LIGHT * (k < 1 ? 1 : Math.max(0, 2 - k)));
}

// --- The look of a heal ----------------------------------------------------------

/** How each heal paints a body it healed, and what it paints once per strike. */
export interface Mend {
  /** Over the body it healed: its light. */
  readonly air: (
    painter: SignaturePainter,
    frame: ImpactFrame,
    hit: ImpactHit,
    index: number,
  ) => void;
  /** Under it: its pool. */
  readonly ground?: (painter: SignaturePainter, frame: ImpactFrame, hit: ImpactHit) => void;
  /** Once a strike, while the heal plays: what is at the Monk. */
  readonly once?: (painter: SignaturePainter, frame: ImpactFrame) => void;
  /** Over a body it found with nothing to do; only with `emptyTarget`. */
  readonly empty?: (painter: SignaturePainter, frame: ImpactFrame, hit: ImpactHit) => void;
}

/** A heal's impact: 0.6 s on each body it healed, then gone. */
export function mend(look: Mend): ImpactArt {
  const { air, ground, once, empty } = look;
  return {
    life: () => HEAL_SECONDS,
    paintGround(painter, frame) {
      if (!playing(frame) || ground === undefined) {
        return;
      }
      for (const hit of frame.hits) {
        if (!untouched(hit)) {
          ground(painter, frame, hit);
        }
      }
    },
    paintAir(painter, frame) {
      if (!playing(frame)) {
        return;
      }
      for (const [index, hit] of frame.hits.entries()) {
        if (!untouched(hit)) {
          air(painter, frame, hit, index);
        } else if (empty !== undefined) {
          empty(painter, frame, hit);
        }
      }
      once?.(painter, frame);
    },
    bounds: boundsAround,
    ...(empty === undefined ? {} : { emptyTarget: true }),
  };
}

/** The plain heal on each body: the ladder's pour, the bloom, the settle and the pool; `delay` s late (#5395 reuses it). */
export function plainHeal(delay = 0, beat = BEAT): Required<Pick<Mend, "air" | "ground">> {
  return {
    air(painter, frame, hit, index) {
      healAir(painter, frame, hit, index, beatOf(frame, delay, beat), pourWidth(hit.healedFor));
    },
    ground(painter, frame, hit) {
      pool(
        painter,
        hit,
        frame.radius,
        pourWidth(hit.healedFor),
        poolLight(beatOf(frame, delay, beat)),
      );
    },
  };
}

/** The plain heal, on time. */
const PLAIN = plainHeal();

/** The plain heal on every body it healed and nothing more (#5383): Heal Party's rain. */
export const PLAIN_HEAL: ImpactArt = mend(PLAIN);

// --- Orison of Healing and Heal Other ---------------------------------------------

/** Orison of Healing (#5368): the plain pour, the baseline every other heal varies. */
export const ORISON_OF_HEALING: SkillSignature = {
  cast: HOLY_CAST,
  impact: mend({ ...PLAIN, empty: emptyPour }),
};

/**
 * Heal Other (#5368): the ladder's top for its 151, ten motes. Beside an
 * Orison the width is the only difference, so the look is the same.
 */
export const HEAL_OTHER: SkillSignature = {
  cast: HOLY_CAST,
  impact: mend({ ...PLAIN, empty: emptyPour }),
};

// --- Word of Healing and Words of Comfort ------------------------------------------

/**
 * The word at the mouth over `head`: soft arcs rippling out to the side, two,
 * or three with a white outer one when `big`. `k` 0..1 how far spoken.
 */
export function word(
  painter: SignaturePainter,
  head: Point,
  k: number,
  big: boolean,
  alpha = 1,
): void {
  if (k <= 0 || alpha <= 0) {
    return;
  }
  const mouth = { x: head.x + 3.5, y: head.y + 2 };
  const count = big ? 3 : 2;
  for (let arc = 0; arc < count; arc += 1) {
    const r = (4 + arc * 3.2) * (0.6 + 0.4 * k);
    const points: Point[] = [];
    for (let step = 0; step <= 8; step += 1) {
      const angle = -TURN / 7 + (step / 8) * (TURN / 3.5);
      points.push({ x: mouth.x + Math.cos(angle) * r, y: mouth.y + Math.sin(angle) * r * 0.9 });
    }
    const white = big && arc === count - 1;
    painter.lineStyle(
      big ? 1.4 : 1.1,
      white ? HOLY_CORE : HOLY_LIGHT,
      (0.9 - arc * 0.2) * k * alpha,
    );
    painter.strokePoints(points, false);
  }
  painter.fillStyle(HOLY_CORE, 0.9 * k * alpha);
  painter.fillCircle(mouth.x, mouth.y, 1.3);
}

/** A cast that speaks: the hand's glow, and two arcs at the mouth growing as the cast fills. */
const WORD_CAST: CastArt = {
  paintGround: none,
  paintAir(painter, frame) {
    HOLY_CAST.paintAir(painter, frame);
    if (frame.beat.phase === "casting") {
      const grow = frame.reducedMotion ? 1 : frame.beat.progress;
      word(painter, headOver(frame.hand, frame.feet), grow, false);
    }
  },
};

/**
 * Word of Healing (#5368, elite): the word's two arcs at the Monk's mouth,
 * at full as the pour lands. Its bonus is a second heal event, so
 * `healed === 2` is three arcs with a white outer one; the width follows
 * `healedFor` on its own.
 */
export const WORD_OF_HEALING: SkillSignature = {
  cast: WORD_CAST,
  impact: mend({
    ...PLAIN,
    once(painter, frame) {
      const head = casterHead(frame);
      const healed = mended(frame);
      if (head === undefined || healed.length === 0) {
        return;
      }
      const k = beatOf(frame);
      word(
        painter,
        head,
        1,
        healed.some((hit) => hit.healed >= 2),
        k < 1 ? 1 : Math.max(0, 2 - k),
      );
    },
    empty: emptyPour,
  }),
};

/**
 * The shawl round the shoulders, over the chest: one soft arc, or a white one
 * inside it when `doubled`. Fading, it lifts off upward.
 */
function shawl(
  painter: SignaturePainter,
  hit: ImpactHit,
  radius: number,
  k: number,
  doubled: boolean,
): void {
  const dim = dimOf(k);
  if (k <= 0 || dim <= 0) {
    return;
  }
  const on = onOf(k);
  const chest = chestOf(hit);
  const lift = k > 1 ? (k - 1) * 3 : 0;
  const arcs: readonly (readonly [number, number, number])[] = doubled
    ? [
        [1.25, HOLY_LIGHT, 0.5],
        [1.05, HOLY_CORE, 0.9],
      ]
    : [[1.15, HOLY_LIGHT, 0.7]];
  for (const [share, colour, alpha] of arcs) {
    const across = radius * share * (0.7 + 0.3 * on);
    const up = Math.min(across * 0.75, hit.tall * 0.45 + 1);
    const points: Point[] = [];
    for (let step = 0; step <= 14; step += 1) {
      const angle = Math.PI + (step / 14) * Math.PI;
      points.push({
        x: chest.x + Math.cos(angle) * across,
        y: chest.y - lift + Math.sin(angle) * up,
      });
    }
    painter.lineStyle(doubled ? 2.4 : 2.8, colour, alpha * dim);
    painter.strokePoints(points, false);
  }
}

/**
 * Words of Comfort (#5368): words again, then no column. The light wraps
 * the shoulders as a shawl with the pool under the feet; its bonus on a
 * conditioned ally is a second heal event, `healed === 2`, the inner white arc.
 */
export const WORDS_OF_COMFORT: SkillSignature = {
  cast: WORD_CAST,
  impact: mend({
    air(painter, frame, hit, index) {
      const k = beatOf(frame);
      shawl(painter, hit, frame.radius, k, hit.healed >= 2);
      restAir(painter, frame, hit, index, k, motesFor(pourWidth(hit.healedFor)));
    },
    ground: PLAIN.ground,
    empty: emptyPour,
  }),
};

// --- Dwayna's Kiss -------------------------------------------------------------------

/** The kiss: how long its motes take to rise to the chest, s, and how far past the ring it lies, px. */
const KISS_SECONDS = 0.25;
const KISS_RING = 3.25;

/**
 * Dwayna's Kiss (#5368): the ally's ring lit white as one and six motes rising
 * off it to the chest, then the ladder's pour. Fixed art: nothing is lit per
 * mark, as the frame sees no statuses; the count is in the width.
 */
export const DWAYNAS_KISS: SkillSignature = {
  cast: HOLY_CAST,
  impact: mend({
    air(painter, frame, hit, index) {
      const kiss = frame.reducedMotion ? 1 : clamp01(frame.age / KISS_SECONDS);
      const fade = frame.reducedMotion ? 1 : 1 - clamp01((frame.age - BEAT) / 0.15);
      const ring = frame.radius + KISS_RING;
      const chest = chestOf(hit);
      painter.lineStyle(1.3, HOLY_CORE, 0.9 * (1 - 0.45 * kiss) * fade);
      painter.strokeCircle(hit.at.x, hit.at.y, ring);
      if (!frame.reducedMotion) {
        for (let index = 0; index < 6; index += 1) {
          const angle = (index / 6) * TURN + 0.35;
          const from = {
            x: hit.at.x + ring * Math.cos(angle),
            y: hit.at.y + ring * Math.sin(angle),
          };
          painter.fillStyle(HOLY_CORE, 0.95 * (1 - 0.5 * kiss) * fade);
          painter.fillCircle(from.x, from.y, 1.4);
          if (kiss < 1) {
            mote(
              painter,
              {
                x: from.x + (chest.x - from.x) * kiss,
                y: from.y + (chest.y - from.y) * kiss - Math.sin(kiss * Math.PI) * 3,
              },
              1.1,
              1,
            );
          }
        }
      }
      PLAIN.air(painter, frame, hit, index);
    },
    ground: PLAIN.ground,
    empty: emptyPour,
  }),
};

// --- Cure Hex ------------------------------------------------------------------------

/** The pane: how long it takes to rise out of its slot and to shatter, s, and how far it rises, px. */
const PANE_RISE = 0.15;
const PANE_SHATTER = 0.2;
const PANE_FROM = 4;
/** How late the pour comes after the pane: removal first, heal second, s. */
const CURE_DELAY = 0.1;
/** Cure Hex's heal: the plain one, late, and quicker to fit the heal's 0.6 s. */
const CURED = plainHeal(CURE_DELAY, (HEAL_SECONDS - CURE_DELAY) / 2);

/** A hex's violet pane at `at` on a body of `radius`, `alpha` its light (#5395 reuses it). */
export function paneAt(painter: SignaturePainter, at: Point, radius: number, alpha: number): void {
  const wide = radius * 0.3;
  const tall = radius * 0.36;
  const pane = (share: number): Point[] => [
    { x: at.x - wide * share, y: at.y + tall * 0.3 * share },
    { x: at.x + wide * 0.2 * share, y: at.y - tall * share },
    { x: at.x + wide * share, y: at.y - tall * 0.2 * share },
    { x: at.x - wide * 0.2 * share, y: at.y + tall * share },
  ];
  painter.fillStyle(VIOLET_DEEP, alpha);
  painter.fillPoints(pane(1), true);
  painter.fillStyle(HEX_COLOUR, alpha);
  painter.fillPoints(pane(0.7), true);
}

/** The hex's pane in the shoulder slot: rising `rise` 0..1, shattered upward `shatter` 0..1. */
export function hexPane(
  painter: SignaturePainter,
  frame: ImpactFrame,
  hit: ImpactHit,
  rise: number,
  shatter: number,
): void {
  const slot = shoulder(hit.at, frame.radius, hit.tall, 1);
  const at = { x: slot.x, y: slot.y + PANE_FROM * (1 - rise) };
  if (shatter <= 0) {
    paneAt(painter, at, frame.radius, 1);
    return;
  }
  painter.fillStyle(HOLY_CORE, 0.9 * (1 - shatter * 0.6) * (1 - shatter));
  painter.fillCircle(at.x, at.y, frame.radius * 0.3 * (1 + 0.5 * shatter));
  for (let shard = 0; shard < 7; shard += 1) {
    // Upward: each shard flies into the upper half, wide and flat.
    const angle = -Math.PI + 0.3 + (Math.PI - 0.6) * noise(frame.seed, 600 + shard);
    const far =
      frame.radius * (0.25 + 0.6 * shatter) * (0.6 + 0.5 * noise(frame.seed, 620 + shard));
    const base = { x: at.x + Math.cos(angle) * far, y: at.y + Math.sin(angle) * far * 0.3 };
    const tip = { x: base.x + Math.cos(angle) * 3, y: base.y + Math.sin(angle) * 0.9 };
    painter.fillStyle(HEX_COLOUR, 0.95 - shatter * 0.5);
    painter.fillTriangle(tip.x, tip.y, base.x - 0.8, base.y + 0.8, base.x + 0.8, base.y - 0.8);
  }
}

/**
 * The hex `hit` lost (#5394 reuses it): its pane rising out of the shoulder
 * slot and shattering upward over the first 0.35 s; under reduced motion,
 * risen and part shattered, still.
 */
export function liftPane(painter: SignaturePainter, frame: ImpactFrame, hit: ImpactHit): void {
  const rise = frame.reducedMotion ? 1 : clamp01(frame.age / PANE_RISE);
  const shatter = frame.reducedMotion
    ? 0.4
    : frame.age < PANE_RISE
      ? 0
      : clamp01((frame.age - PANE_RISE) / PANE_SHATTER);
  if (shatter < 1) {
    hexPane(painter, frame, hit, rise, shatter);
  }
}

/** The miss: the sky over the chest brightens a touch, and nothing comes down. */
function miss(painter: SignaturePainter, frame: ImpactFrame, hit: ImpactHit): void {
  const alpha = frame.reducedMotion
    ? 1
    : frame.age < 0.15
      ? frame.age / 0.15
      : 1 - clamp01((frame.age - 0.15) / (HEAL_SECONDS - 0.15));
  if (alpha <= 0) {
    return;
  }
  const chest = chestOf(hit);
  painter.fillStyle(HOLY_LIGHT, 0.3 * alpha);
  painter.fillCircle(chest.x, chest.y - MISS_HIGH, 5);
  painter.fillStyle(HOLY_CORE, 0.55 * alpha);
  painter.fillCircle(chest.x, chest.y - MISS_HIGH, 2);
}

/**
 * Cure Hex (#5368): `removed >= 1` is the hex's violet pane rising out of its
 * slot and shattering upward, then the pour through the shards if
 * `healed >= 1`; a hex taken off a full-health ally is the pane alone. The
 * miss: the sky brightens over the ally, and nothing comes down.
 */
export const CURE_HEX: SkillSignature = {
  cast: HOLY_CAST,
  impact: mend({
    air(painter, frame, hit, index) {
      if (hit.removed >= 1) {
        liftPane(painter, frame, hit);
      }
      if (hit.healed >= 1) {
        CURED.air(painter, frame, hit, index);
      }
    },
    ground(painter, frame, hit) {
      if (hit.healed >= 1) {
        CURED.ground(painter, frame, hit);
      }
    },
    empty: miss,
  }),
};

// --- Healing Whisper -----------------------------------------------------------------

/** How many motes a thread carries to the ear, and how small the whisper's bloom is, px. */
const WHISPER_MOTES = 7;
const WHISPER_BLOOM = 5;
const WHISPER_SETTLE = 5;

/**
 * `count` motes on a thread from `from` to `to`, arcing up: flying along it
 * `k` 0..1, gone once arrived; standing on it under reduced motion.
 */
function thread(
  painter: SignaturePainter,
  frame: ImpactFrame,
  from: Point,
  to: Point,
  count: number,
  k: number,
): void {
  for (let step = 0; step < count; step += 1) {
    const start = (step + 0.6 * noise(frame.seed, 640 + step)) / count;
    const t = frame.reducedMotion ? start : Math.min(1, start * k * 1.2);
    if (!frame.reducedMotion && (k <= 0 || t >= 1)) {
      continue;
    }
    mote(
      painter,
      {
        x: from.x + (to.x - from.x) * t,
        y: from.y + (to.y - from.y) * t - Math.sin(t * Math.PI) * THREAD_ARC,
      },
      1 + (1 - t) * 0.6,
      1,
    );
  }
}

/**
 * Healing Whisper (#5368): no sky. Seven motes on a thread from the Monk's
 * hand to the ally's ear, a white point where they arrive, a 5 u bloom.
 */
export const HEALING_WHISPER: SkillSignature = {
  cast: HOLY_CAST,
  impact: mend({
    air(painter, frame, hit, index) {
      const ear = { x: hit.at.x - frame.radius * 0.5, y: headOf(hit).y + 3 };
      const k = beatOf(frame);
      if (frame.caster !== undefined) {
        thread(painter, frame, frame.caster, ear, WHISPER_MOTES, onOf(k));
      }
      const point = frame.reducedMotion ? 1 : clamp01((k - 0.8) * 5) * dimOf(k);
      if (point > 0) {
        painter.fillStyle(HOLY_CORE, 0.8 * point);
        painter.fillCircle(ear.x, ear.y, 2.2);
      }
      if (!frame.reducedMotion) {
        restAir(painter, frame, hit, index, k, WHISPER_SETTLE, WHISPER_BLOOM);
      }
    },
  }),
};

// --- Jamei's Gaze --------------------------------------------------------------------

/** How far over the Monk's head the eye opens, px. */
const EYE_OVER = 10;

/** The eye over `head`: a bright point. */
function eye(painter: SignaturePainter, head: Point, alpha: number): void {
  if (alpha <= 0) {
    return;
  }
  const at = { x: head.x, y: head.y - EYE_OVER };
  painter.fillStyle(HOLY_LIGHT, 0.5 * alpha);
  painter.fillCircle(at.x, at.y, 3);
  painter.fillStyle(HOLY_CORE, alpha);
  painter.fillCircle(at.x, at.y, 1.4);
}

/** The slant's three steps out from its heart: share of its width, colour, alpha. */
const GAZE_STEPS: readonly (readonly [number, number, number])[] = [
  [1, HOLY_LIGHT, 0.22],
  [0.6, HOLY_LIGHT, 0.32],
  [0.28, HOLY_CORE, 0.6],
];
/** Its bands down from the eye: from and to, a share of its length, and their alpha. */
const GAZE_BANDS: readonly (readonly [number, number, number])[] = [
  [0, 0.3, 0.3],
  [0.3, 0.65, 0.6],
  [0.65, 1, 1],
];

/** The gaze: the pour at a slant from the eye over `head` down to `chest`, `width` across. */
function gaze(
  painter: SignaturePainter,
  head: Point,
  chest: Point,
  width: number,
  k: number,
  alpha: number,
): void {
  const dim = alpha * dimOf(k);
  if (k <= 0 || dim <= 0) {
    return;
  }
  const from = { x: head.x, y: head.y - EYE_OVER };
  const length = Math.hypot(chest.x - from.x, chest.y - from.y) || 1;
  const along = { x: (chest.x - from.x) / length, y: (chest.y - from.y) / length };
  const across = { x: -along.y, y: along.x };
  const wide = width * (0.4 + 0.6 * onOf(k));
  const at = (t: number, side: number): Point => ({
    x: from.x + along.x * length * t + across.x * side,
    y: from.y + along.y * length * t + across.y * side,
  });
  for (const [share, colour, stepAlpha] of GAZE_STEPS) {
    const half = (wide * share) / 2;
    for (const [t0, t1, bandAlpha] of GAZE_BANDS) {
      painter.fillStyle(colour, stepAlpha * bandAlpha * dim);
      painter.fillPoints([at(t0, -half), at(t0, half), at(t1, half), at(t1, -half)], true);
    }
  }
  eye(painter, head, dim);
}

/** Jamei's cast: the hand's glow, and the eye forming over the Monk's head. */
const GAZE_CAST: CastArt = {
  paintGround: none,
  paintAir(painter, frame) {
    HOLY_CAST.paintAir(painter, frame);
    if (frame.beat.phase === "casting") {
      eye(painter, headOver(frame.hand, frame.feet), frame.reducedMotion ? 1 : frame.beat.progress);
    }
  },
};

/**
 * Jamei's Gaze (#5368): Heal Other's light, but at a slant from an eye over
 * the Monk's head onto the ally's chest. With the Monk gone, it falls as a pour.
 */
export const JAMEIS_GAZE: SkillSignature = {
  cast: GAZE_CAST,
  impact: mend({
    air(painter, frame, hit, index) {
      const head = casterHead(frame);
      if (head === undefined) {
        PLAIN.air(painter, frame, hit, index);
        return;
      }
      const k = beatOf(frame);
      const width = pourWidth(hit.healedFor);
      gaze(
        painter,
        head,
        chestOf(hit),
        width,
        Math.min(2, k),
        k < 1 ? 1 : Math.max(0, 1 - (k - 1) * 1.6),
      );
      restAir(painter, frame, hit, index, k, motesFor(width));
    },
    ground: PLAIN.ground,
    empty: emptyPour,
  }),
};

// --- Glimmer of Light ----------------------------------------------------------------

/** The glint: how fast it flashes on, how long it holds, and how long it fades, s; its arm, px. */
const GLINT_ON = 0.05;
const GLINT_HOLD = 0.15;
const GLINT_FADE = 0.15;
const GLINT_ARM = 9;

/**
 * Glimmer of Light (#5368, elite): a four-point star at the chest, white
 * heart and gold arms, no pour and no pool; it fades 0.15 s later with a
 * small bloom and four motes. Two glints read as two heals.
 */
export const GLIMMER_OF_LIGHT: SkillSignature = {
  cast: HOLY_CAST,
  impact: mend({
    air(painter, frame, hit, index) {
      const age = frame.reducedMotion ? GLINT_HOLD : frame.age;
      const on = clamp01(age / GLINT_ON);
      const dim = 1 - clamp01((age - GLINT_HOLD) / GLINT_FADE);
      const chest = chestOf(hit);
      if (on > 0 && dim > 0) {
        const arm = GLINT_ARM * on;
        for (const [dx, dy, share] of [
          [1, 0, 1],
          [0, 1, 1.2],
          [0.7, 0.7, 0.45],
          [0.7, -0.7, 0.45],
        ] as const) {
          const reach = arm * share;
          painter.lineStyle(1.6, HOLY_LIGHT, 0.8 * dim);
          painter.lineBetween(
            chest.x - dx * reach,
            chest.y - dy * reach,
            chest.x + dx * reach,
            chest.y + dy * reach,
          );
          painter.lineStyle(0.8, HOLY_CORE, dim);
          painter.lineBetween(
            chest.x - dx * reach * 0.7,
            chest.y - dy * reach * 0.7,
            chest.x + dx * reach * 0.7,
            chest.y + dy * reach * 0.7,
          );
        }
        painter.fillStyle(HOLY_CORE, dim);
        painter.fillCircle(chest.x, chest.y, 3 * on);
      }
      if (!frame.reducedMotion && frame.age > GLINT_HOLD) {
        const after = (frame.age - GLINT_HOLD) / BEAT;
        bloom(painter, chest, 1 + after, 0.6, WHISPER_BLOOM);
        settle(painter, frame, hit, 4, after, index);
      }
    },
  }),
};

// --- Healing Light -------------------------------------------------------------------

/** Healing Light's return: how many motes fly back to the Monk's hand. */
const RETURN_MOTES = 3;

/**
 * A heal's return (#5394 reuses it): on `energy`, `count` motes leaving the
 * first healed chest after the bloom, on a thread back to the Monk's hand.
 * Nothing without a heal, the energy, or the Monk on screen.
 */
export function giveBack(painter: SignaturePainter, frame: ImpactFrame, count: number): void {
  const [first] = mended(frame);
  if (!frame.energy || frame.caster === undefined || first === undefined) {
    return;
  }
  const k = frame.reducedMotion ? 1 : clamp01((frame.age - BEAT) / BEAT);
  thread(painter, frame, chestOf(first), frame.caster, count, k);
}

/**
 * Healing Light (#5368, elite): the ladder's pour, 10 u for its 104, and on
 * `energy` three motes leaving the chest on a thread back to the Monk's hand.
 */
export const HEALING_LIGHT: SkillSignature = {
  cast: HOLY_CAST,
  impact: mend({
    ...PLAIN,
    once(painter, frame) {
      giveBack(painter, frame, RETURN_MOTES);
    },
    empty: emptyPour,
  }),
};

// --- Ethereal Light ------------------------------------------------------------------

/** The see-through column's dashes up each side, and the motes drifting in it. */
const OUTLINE_DASHES = 10;
const COLUMN_MOTES = 7;

/** The ethereal column: the pour at a third of its light, a wavering dashed outline, motes inside. */
function etherealPour(
  painter: SignaturePainter,
  frame: ImpactFrame,
  chest: Point,
  width: number,
  k: number,
): void {
  const dim = dimOf(k);
  if (k <= 0 || dim <= 0) {
    return;
  }
  pour(painter, chest, width, k, 0.35);
  const on = onOf(k);
  const across = width * (0.4 + 0.6 * on);
  const height = POUR_HEIGHT * (0.6 + 0.4 * on);
  const sway = frame.reducedMotion ? 0 : frame.age * 4;
  for (const side of [-1, 1]) {
    for (let dash = 0; dash < OUTLINE_DASHES; dash += 2) {
      const at = (step: number): Point => {
        const t = step / OUTLINE_DASHES;
        const waver = (noise(frame.seed, 660 + step + (side > 0 ? 20 : 0)) - 0.5) * 2.4;
        return {
          x: chest.x + side * (across / 2) * (1 + 0.2 * t) + waver * Math.cos(sway + step),
          y: chest.y - height * t,
        };
      };
      const from = at(dash);
      const to = at(dash + 1);
      painter.lineStyle(0.9, HOLY_LIGHT, 0.42 * dim);
      painter.lineBetween(from.x, from.y, to.x, to.y);
    }
  }
  const drift = frame.reducedMotion ? 0 : frame.age * 0.6;
  for (let index = 0; index < COLUMN_MOTES; index += 1) {
    const up = (noise(frame.seed, 690 + index) + drift) % 1;
    painter.fillStyle(HOLY_MOTE, 0.7 * dim);
    painter.fillCircle(
      chest.x + (noise(frame.seed, 680 + index) - 0.5) * across * 0.9,
      chest.y - up * height * 0.9,
      1,
    );
  }
}

/** How long the snap and the column's dissolve show on an interrupted Monk, s: the fizzle's. */
const SNAP_SECONDS = 0.2;
/** How many motes the dissolving column throws, and how far they drift, px. */
const DISSOLVE_MOTES = 8;
const DISSOLVE_DRIFT = 12;

/**
 * Ethereal Light's cast: the hand's glow, and, interrupted, the strikes'
 * snap on the Monk (a white pin and a short ring) with the column's motes
 * drifting sideways and down off the hand. The impact never plays.
 */
const ETHEREAL_CAST: CastArt = {
  paintGround: none,
  paintAir(painter, frame: CastFrame) {
    HOLY_CAST.paintAir(painter, frame);
    if (frame.beat.phase !== "stopped") {
      return;
    }
    const t = clamp01(frame.beat.since / SNAP_SECONDS);
    const alpha = 1 - t;
    if (alpha <= 0) {
      return;
    }
    const { hand } = frame;
    painter.fillStyle(HOLY_CORE, 0.9 * alpha);
    painter.fillCircle(hand.x, hand.y, 3);
    shockRing(painter, hand, 12, 0.5 * alpha);
    const out = frame.reducedMotion ? 0.5 : t;
    for (let index = 0; index < DISSOLVE_MOTES; index += 1) {
      const side = (noise(frame.seed, 700 + index) - 0.5) * 2;
      mote(
        painter,
        {
          x: hand.x + side * DISSOLVE_DRIFT * (0.4 + out),
          y: hand.y - 6 * noise(frame.seed, 710 + index) + out * 6,
        },
        1,
        0.55 * alpha,
      );
    }
  },
};

/**
 * Ethereal Light (#5368): a column you can see through, then Orison's bloom,
 * settle and pool. Interrupted, the cast art snaps and nothing lands.
 */
export const ETHEREAL_LIGHT: SkillSignature = {
  cast: ETHEREAL_CAST,
  impact: mend({
    air(painter, frame, hit, index) {
      const k = beatOf(frame);
      const width = pourWidth(hit.healedFor);
      etherealPour(painter, frame, chestOf(hit), width, Math.min(2, k));
      restAir(painter, frame, hit, index, k, motesFor(width));
    },
    ground: PLAIN.ground,
  }),
};

// --- Gift of Health ------------------------------------------------------------------

/** The bundle of light gathered on the palm before it is given, `k` 0..1 how gathered. */
const GIFT_CAST: CastArt = {
  paintGround: none,
  paintAir(painter, frame) {
    if (frame.beat.phase !== "casting") {
      return;
    }
    const grow = frame.reducedMotion ? 1 : frame.beat.progress;
    const { hand } = frame;
    const r = 5 * (0.5 + 0.5 * grow);
    painter.fillStyle(HOLY_EDGE, 0.35);
    painter.fillCircle(hand.x, hand.y, r * 1.6);
    painter.fillStyle(HOLY_LIGHT, 0.45 + 0.3 * grow);
    painter.fillCircle(hand.x, hand.y, r * 1.3);
    painter.fillStyle(HOLY_CORE, 0.9);
    painter.fillCircle(hand.x, hand.y, r);
    const k = frame.reducedMotion ? 0.5 : (frame.clock * 1.5) % 1;
    holyMotes(painter, { x: hand.x, y: hand.y - 2 }, 6, 4, frame.seed, k);
  },
};

/**
 * The banked hand at `hand`: the cast glow's place cooled, a dark disc with
 * a gold rim that thins as `left` 1..0 runs out.
 */
export function bankedHand(painter: SignaturePainter, hand: Point, left: number): void {
  painter.fillStyle(BANKED_DARK, 0.85);
  painter.fillCircle(hand.x, hand.y, BANKED_DISC);
  painter.lineStyle(0.6 + 1.0 * left, HOLY_GOLD, 0.5 + 0.4 * left);
  painter.strokeCircle(hand.x, hand.y, BANKED_DISC);
  painter.fillStyle(HOLY_EDGE, 0.9);
  painter.fillCircle(hand.x, hand.y, 1.1);
}

/** What the banked hand at `hand` paints (#5403): its disc, the rim's widest stroke, and a pixel. */
export function bankedHandBounds(hand: Point): Box {
  const reach = BANKED_DISC + 2 + 1;
  return {
    left: hand.x - reach,
    top: hand.y - reach,
    right: hand.x + reach,
    bottom: hand.y + reach,
  };
}

/** Gift of Health's heal: the plain one. */
const GIFT_HEAL = mend({ ...PLAIN, empty: emptyPour });

/**
 * Gift of Health (#5368): the light gathered into a bundle on the palm, then
 * the ladder's pour on the ally; and the price on the Monk, the banked hand
 * at `caster` for a fixed 6 s from the land, its rim thinning, gone with the
 * Monk. No disable event is read.
 */
export const GIFT_OF_HEALTH: SkillSignature = {
  cast: GIFT_CAST,
  impact: {
    ...GIFT_HEAL,
    life: () => BANKED_SECONDS,
    casterBounds: bankedHandBounds,
    paintAir(painter, frame) {
      GIFT_HEAL.paintAir(painter, frame);
      if (frame.caster !== undefined && frame.age < BANKED_SECONDS) {
        bankedHand(
          painter,
          frame.caster,
          frame.reducedMotion ? 1 : 1 - clamp01(frame.age / BANKED_SECONDS),
        );
      }
    },
  },
};

// --- Healing Touch -------------------------------------------------------------------

/** The palm flash: its radius, px, how many motes it throws, and its own beat, s. */
const PALM = 7;
const PALM_MOTES = 8;
const PALM_BEAT = 0.15;
/** Healing Touch's bloom, a size up from Orison's for the doubled Divine Favor, px. */
const TOUCH_BLOOM = 8;

/** The palm flash where the Monk's palm meets `hit`'s shoulder, on the Monk's side, motes thrown off it (#5395 reuses it). */
export function palmFlash(painter: SignaturePainter, frame: ImpactFrame, hit: ImpactHit): void {
  const side = frame.caster === undefined ? 1 : Math.sign(frame.caster.x - hit.at.x) || 1;
  const contact = { x: hit.at.x + side * frame.radius * 0.8, y: hit.at.y - hit.tall * 0.6 };
  const flash = beatOf(frame, 0, PALM_BEAT);
  const dim = dimOf(flash);
  if (flash <= 0 || dim <= 0) {
    return;
  }
  const r = PALM * (0.5 + 0.5 * onOf(flash));
  painter.fillStyle(HOLY_LIGHT, 0.3 * dim);
  painter.fillCircle(contact.x, contact.y, r * 1.5);
  painter.fillStyle(HOLY_LIGHT, 0.6 * dim);
  painter.fillCircle(contact.x, contact.y, r);
  painter.fillStyle(HOLY_CORE, dim);
  painter.fillCircle(contact.x, contact.y, r * 0.5);
  if (frame.reducedMotion) {
    return;
  }
  for (let step = 0; step < PALM_MOTES; step += 1) {
    const angle = noise(frame.seed, 720 + step) * TURN;
    const far = r * (1 + 0.9 * noise(frame.seed, 740 + step));
    mote(
      painter,
      { x: contact.x + Math.cos(angle) * far, y: contact.y + Math.sin(angle) * far * 0.8 },
      1.1,
      0.8 * dim,
    );
  }
}

/**
 * Healing Touch (#5368): no sky. A flash where the palm meets the ally's
 * shoulder, on the Monk's side, motes thrown off it, and an 8 u bloom.
 */
export const HEALING_TOUCH: SkillSignature = {
  cast: HOLY_CAST,
  impact: mend({
    air(painter, frame, hit, index) {
      palmFlash(painter, frame, hit);
      restAir(painter, frame, hit, index, beatOf(frame), PALM_MOTES, TOUCH_BLOOM);
    },
    ground(painter, frame, hit) {
      pool(painter, hit, frame.radius, POUR_NARROW, 0.6 * poolLight(beatOf(frame)));
    },
    empty: emptyPour,
  }),
};

export const HOLY_MEND_SIGNATURES: SignatureTable = {
  // Healing Prayers: direct heals (#5368).
  "monk.orison-of-healing": ORISON_OF_HEALING,
  "monk.word-of-healing": WORD_OF_HEALING,
  "monk.dwaynas-kiss": DWAYNAS_KISS,
  "monk.heal-other": HEAL_OTHER,
  "monk.cure-hex": CURE_HEX,
  "monk.words-of-comfort": WORDS_OF_COMFORT,
  "monk.healing-whisper": HEALING_WHISPER,
  "monk.jameis-gaze": JAMEIS_GAZE,
  "monk.glimmer-of-light": GLIMMER_OF_LIGHT,
  "monk.healing-light": HEALING_LIGHT,
  "monk.ethereal-light": ETHEREAL_LIGHT,
  "monk.gift-of-health": GIFT_OF_HEALTH,
  "monk.healing-touch": HEALING_TOUCH,
};
