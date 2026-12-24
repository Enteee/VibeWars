/**
 * Divine Favor: the favor, the heals, the boons and the watches (#5433,
 * ADR-0070), Monk slice 5, board A of #5273
 * (docs/art/5273-holy-favor-study.md). Divine Favor is devotion worn in the
 * mind, so **every mark of it sits at the brow**, (0, −0.64 r) from the
 * body's centre, the one place no other Holy mark uses, and nothing here has
 * an edge.
 *
 * - **The seal**: a soft gold disc, 0.18 r, with a white heart and a halo.
 * - **The boon**: the seal with two rays down toward the shoulders, from
 *   (±0.13 r, −0.54 r) to (±0.4 r, −0.34 r). When the boon pays they flare
 *   out to the hands, ±0.82 r, and settle back; at the caster's brow, from
 *   `casterFeet`, so with no caster in view there is no flare.
 * - **The eye**: the seal under a gold lid, an arc 0.22 r round it from 200°
 *   to 340°. When the watch ends the lid drops flat over the seal and fades
 *   with it over 400 ms.
 * - **The end bloom**: what a boon or a watch pays is #5383's shared bloom on
 *   the chest with no pour, 4 u and 1 more per 18 health, capped at 14 u.
 * - **The blaze**: Divine Intervention's fatal blow turned, a 0.45 r white
 *   flash at the brow with six soft rays to 0.63 r, once.
 *
 * The favor's own drop is not here: `favor-drops.ts` draws it for every Monk
 * spell, signature or not. A boon's or a watch's payoff is a trigger heal
 * under its own skill id, so it is this skill's impact again, on a hit the
 * strike did not mark; the cast marks the body it puts the status on. Every
 * worn mark stays inside r+6. Under reduced motion the rays stand out at full
 * without travel, a watch closes in one step with the lid flat and the bloom
 * at full, the blaze stands for its frame with the bloom, and the boon's end
 * is gone at once.
 */

import { AREA_EARSHOT } from "@vibewars/game-core";
import { ACTOR_RADIUS } from "./arena-snapshot.js";
import { browOf } from "./favor-drops.js";
import { cleanse } from "./holy-cleanse.js";
import { arcOf, type Ring } from "./holy-guard.js";
import {
  bloom,
  HEAL_SECONDS,
  headOver,
  ORISON_OF_HEALING,
  pool,
  pour,
  pourWidth,
  settle,
} from "./holy-mend.js";
import {
  lightPoint,
  rising,
  sharedBloom,
  sourceOver,
  SPILL_SECONDS,
  spillAir,
  spillBounds,
  spillGround,
  taper,
  VIGIL_CAST,
} from "./holy-party.js";
import { HOLY_CAST } from "./holy-statuses.js";
import { HOLY_CORE, HOLY_GLOW, HOLY_GOLD, HOLY_LIGHT, HOLY_MOTE } from "./holy-strikes.js";
import { paintBreath } from "./holy-worn.js";
import {
  bodyBounds,
  boundsAround,
  chestOf,
  clamp01,
  easeOut,
  elapsed,
  holds,
  none,
} from "./signature-kit.js";
import type {
  CastArt,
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

/** A degree, rad. */
const DEGREE = Math.PI / 180;

/** The seal's radius, radii. */
export const SEAL = 0.18;
/** The boon's rays: from, to and flared out to, radii from the brow's centre line; their width, px. */
export const RAY_FROM = { x: 0.13, y: -0.54 };
export const RAY_TO = { x: 0.4, y: -0.34 };
export const RAY_FLARED = 0.82;
const RAY_WIDTH = 1.4;
/** The lid: its radius, radii, its width, px, and its span either side of the top, rad (200° to 340°). */
export const LID = 0.22;
const LID_WIDTH = 1.6;
const LID_SPAN = 70 * DEGREE;
/** The blaze: its flash and its six rays' reach, radii. */
export const BLAZE = 0.45;
export const BLAZE_RAYS = 0.63;
const BLAZE_RAY_COUNT = 6;

/** How long a mark takes to form, s; a boon's or a watch's end, s; the flare and the blaze, s. */
const FORM_SECONDS = 0.4;
export const CLOSE_SECONDS = 0.4;
const FLARE_OUT = 0.15;
export const FLARE_SECONDS = 0.6;
const BLAZE_SECONDS = 0.45;
/** Divine Boon's end: how many motes leave upward, and how far, radii. */
const END_MOTES = 4;
const END_MOTE_RISE = 0.9;
/** How many settle motes follow an end bloom. */
const BLOOM_MOTES = 5;
/** Watchful Healing's breath and Watchful Spirit's parked mote. */
const WATCH_BREATH = 2;
const SPIRIT_BREATH = 1;
/** Heaven's Delight: the last quarter of the cast, when its source gathers. */
const DELIGHT_FROM = 0.75;

/** Every worn mark's reach: one radius and 6 px round the body. */
const WORN_BOUNDS = bodyBounds(1, 6);

// --- The places ----------------------------------------------------------------------

/** A body's brow, and its radius, as a worn look sees it. */
function browOn(frame: { at: Point; tall: number; radius: number }): Point {
  return browOf(frame.at, frame.tall, frame.radius);
}

/** A hit body's brow: a body's radius, for the frame's may be an area's. */
function hitBrow(hit: ImpactHit): Point {
  return browOf(hit.at, hit.tall, ACTOR_RADIUS);
}

/** The caster's brow in a strike's frame, from its hand and feet; `undefined` once it has gone. */
export function casterBrow(frame: ImpactFrame): Point | undefined {
  if (frame.caster === undefined || frame.casterFeet === undefined) {
    return undefined;
  }
  const head = headOver(frame.caster, frame.casterFeet);
  const tall = (frame.casterFeet.y - head.y) / 0.95;
  return browOf(frame.casterFeet, tall, ACTOR_RADIUS);
}

// --- The shapes ----------------------------------------------------------------------

/** The seal at `brow`, `radius` a body's: a light halo, the gold disc and a white heart, `lit` 0..1. */
export function seal(painter: SignaturePainter, brow: Point, radius: number, lit: number): void {
  if (lit <= 0) {
    return;
  }
  const size = radius * SEAL;
  painter.fillStyle(HOLY_GLOW, 0.35 * lit);
  painter.fillCircle(brow.x, brow.y, size * 1.5);
  painter.fillStyle(HOLY_LIGHT, 0.9 * lit);
  painter.fillCircle(brow.x, brow.y, size);
  painter.fillStyle(HOLY_CORE, 0.95 * lit);
  painter.fillCircle(brow.x, brow.y, size * 0.45);
}

/** A soft stroke from `from` to `to`, `width` px of `colour`, a faint halo round it, no edge. */
function softStroke(
  painter: SignaturePainter,
  from: Point,
  to: Point,
  width: number,
  colour: number,
  lit: number,
): void {
  painter.lineStyle(width * 2.2, HOLY_GLOW, 0.22 * lit);
  painter.lineBetween(from.x, from.y, to.x, to.y);
  painter.lineStyle(width, colour, 0.9 * lit);
  painter.lineBetween(from.x, from.y, to.x, to.y);
}

/**
 * The boon's two rays off the seal at `brow`, `flare` 0..1 of the way out to
 * the hands, `lit` 0..1; `thin` 0..1 narrows them, as Divine Boon's end does.
 */
export function rays(
  painter: SignaturePainter,
  brow: Point,
  radius: number,
  flare: number,
  lit: number,
  thin = 0,
): void {
  if (lit <= 0) {
    return;
  }
  const out = RAY_TO.x + (RAY_FLARED - RAY_TO.x) * flare;
  for (const side of [-1, 1]) {
    // The brow is (0, −0.64 r); the rays are measured from the centre, so their
    // ends sit this far below it.
    const from = {
      x: brow.x + side * radius * RAY_FROM.x,
      y: brow.y + radius * (RAY_FROM.y + 0.64),
    };
    const to = {
      x: brow.x + side * radius * out,
      y: brow.y + radius * (RAY_TO.y + 0.64),
    };
    softStroke(painter, from, to, RAY_WIDTH * (1 - 0.6 * thin), HOLY_LIGHT, lit);
    if (flare > 0) {
      painter.fillStyle(HOLY_CORE, 0.8 * flare * lit);
      painter.fillCircle(to.x, to.y, 0.9);
    }
  }
}

/** The lid over the seal at `brow`: open as an arc, `shut` 0..1 dropped flat over it, `lit` 0..1. */
export function lid(
  painter: SignaturePainter,
  brow: Point,
  radius: number,
  shut: number,
  lit: number,
): void {
  if (lit <= 0) {
    return;
  }
  const ring: Ring = { at: brow, radius };
  const points = arcOf(ring, radius * LID, -LID_SPAN, LID_SPAN).map((point) => ({
    x: point.x,
    y: point.y + (brow.y - point.y) * shut,
  }));
  painter.lineStyle(LID_WIDTH * 2.2, HOLY_GLOW, 0.22 * lit);
  painter.strokePoints(points, false);
  painter.lineStyle(LID_WIDTH, HOLY_GOLD, 0.95 * lit);
  painter.strokePoints(points, false);
}

/** The blaze at `brow`, `k` 0..1 through it: a white flash with six soft rays, no edge, no ring. */
export function blaze(painter: SignaturePainter, brow: Point, radius: number, k: number): void {
  const lit = k < 0.3 ? 1 : 1 - (k - 0.3) / 0.7;
  if (lit <= 0) {
    return;
  }
  const grow = 0.6 + 0.4 * easeOut(clamp01(k / 0.3));
  for (let index = 0; index < BLAZE_RAY_COUNT; index += 1) {
    const angle = (index / BLAZE_RAY_COUNT) * 2 * Math.PI - Math.PI / 2;
    const reach = radius * BLAZE_RAYS * grow;
    softStroke(
      painter,
      brow,
      { x: brow.x + Math.cos(angle) * reach, y: brow.y + Math.sin(angle) * reach },
      1.4,
      HOLY_CORE,
      lit,
    );
  }
  painter.fillStyle(HOLY_LIGHT, 0.45 * lit);
  painter.fillCircle(brow.x, brow.y, radius * BLAZE * grow);
  painter.fillStyle(HOLY_CORE, 0.95 * lit);
  painter.fillCircle(brow.x, brow.y, radius * BLAZE * grow * 0.6);
}

/** The flare's reach at `age` s: out by 0.15 s, settled back by 0.6 s; out at full under reduced motion. */
function flareAt(age: number, reducedMotion: boolean): number {
  if (age < 0 || age >= FLARE_SECONDS) {
    return 0;
  }
  if (reducedMotion) {
    return 1;
  }
  return age < FLARE_OUT
    ? easeOut(age / FLARE_OUT)
    : 1 - easeOut((age - FLARE_OUT) / (FLARE_SECONDS - FLARE_OUT));
}

// --- The end bloom -------------------------------------------------------------------

/** The end bloom's radius for `healedFor`, px: 4, 1 more per 18, capped at 14. */
export function endBloom(healedFor: number): number {
  return sharedBloom(healedFor);
}

/** The beat of a bloom `age` s in: grown by 1, gone by 2; held at 1 under reduced motion. */
function bloomBeat(frame: ImpactFrame): number {
  return frame.reducedMotion ? 1 : clamp01(frame.age / HEAL_SECONDS) * 2;
}

/** The end bloom on `hit`'s chest, no pour, and the settle after it. */
function endBloomAir(
  painter: SignaturePainter,
  frame: ImpactFrame,
  hit: ImpactHit,
  index: number,
): void {
  const k = bloomBeat(frame);
  bloom(painter, chestOf(hit), Math.min(2, k), 1, endBloom(hit.healedFor));
  if (k > 0.8) {
    settle(painter, frame, hit, BLOOM_MOTES, clamp01((k - 0.8) / 1.2), index);
  }
}

/** The hits a trigger heal reached: unmarked, and healed. */
function paid(frame: ImpactFrame): ImpactHit[] {
  return frame.hits.filter((hit) => hit.healed > 0 && !hit.marked);
}

/** Whether this strike is the cast that put the status on, rather than a payoff. */
function isCast(frame: ImpactFrame): boolean {
  return frame.hits.some((hit) => hit.marked);
}

/** The flare round the caster's hand `hand`: its brow sits above the hand, its rays out to its sides. */
function casterFlareBounds(hand: Point): ReturnType<typeof boundsAround> {
  const reach = ACTOR_RADIUS * (RAY_FLARED + 0.2) + 2;
  return {
    left: hand.x - reach - ACTOR_RADIUS,
    top: hand.y - 40,
    right: hand.x + reach + ACTOR_RADIUS,
    bottom: hand.y + ACTOR_RADIUS,
  };
}

// --- Worn ----------------------------------------------------------------------------

/** How far a mark has formed: whole under reduced motion and for a kept one with no start. */
function formedOf(frame: OnBodyFrame): number {
  return frame.reducedMotion || frame.startedAt === null
    ? 1
    : easeOut(clamp01(elapsed(frame) / FORM_SECONDS));
}

/** One worn Divine Favor look at a body's brow, `lit` 0..1, and what it carries beside. */
type Worn = (painter: SignaturePainter, frame: OnBodyFrame, lit: number) => void;

/** The boon: seal and rays. */
const BOON: Worn = (painter, frame, lit) => {
  const brow = browOn(frame);
  rays(painter, brow, frame.radius, 0, lit);
  seal(painter, brow, frame.radius, lit);
};

/** The eye: seal and open lid; `breath` motes beside it, `still` parked. */
function eye(breath = 0, still = false): Worn {
  return (painter, frame, lit) => {
    const brow = browOn(frame);
    seal(painter, brow, frame.radius, lit);
    lid(painter, brow, frame.radius, 0, lit);
    if (breath > 0) {
      paintBreath(painter, frame, breath, still, lit);
    }
  };
}

/** A boon's end: the seal dimming with the rays over 400 ms; gone at once under reduced motion. */
const BOON_END: OnBodyEnd = {
  seconds: CLOSE_SECONDS,
  paint(painter, frame, t) {
    if (!frame.reducedMotion) {
      BOON(painter, frame, 1 - t);
    }
  },
};

/** Divine Boon's end: the seal dims, the rays thin, and four motes leave upward inside r+6. */
const DIVINE_BOON_END: OnBodyEnd = {
  seconds: CLOSE_SECONDS,
  paint(painter, frame, t) {
    if (frame.reducedMotion) {
      return;
    }
    const brow = browOn(frame);
    const r = frame.radius;
    rays(painter, brow, r, 0, 1 - t, t);
    seal(painter, brow, r, 1 - t);
    for (let index = 0; index < END_MOTES; index += 1) {
      const across = ((index + 0.5) / END_MOTES - 0.5) * r * 0.6;
      painter.fillStyle(HOLY_MOTE, 0.9 * (1 - t));
      painter.fillCircle(brow.x + across, brow.y - r * END_MOTE_RISE * easeOut(t), 0.9);
    }
  },
};

/**
 * A watch's end: the lid drops flat over the seal in one stroke, the first
 * quarter, and fades with it; under reduced motion it stands flat and whole
 * for the beat, one step.
 */
function watchEnd(breath = 0, still = false): OnBodyEnd {
  return {
    seconds: CLOSE_SECONDS,
    paint(painter, frame, t) {
      const brow = browOn(frame);
      const r = frame.radius;
      const shut = frame.reducedMotion ? 1 : easeOut(clamp01(t / 0.25));
      const lit = frame.reducedMotion ? 1 : 1 - clamp01((t - 0.25) / 0.75);
      seal(painter, brow, r, lit);
      lid(painter, brow, r, shut, lit);
      if (breath > 0 && !frame.reducedMotion && still) {
        paintBreath(painter, frame, breath, true, 1 - t);
      }
    },
  };
}

/** A worn look: formed in over 0.4 s, and its end as it leaves. */
function wear(look: Worn, end: OnBodyEnd): OnBodyArt {
  return {
    paintUnder: none,
    paintOver(painter, frame) {
      if (holds(frame)) {
        look(painter, frame, formedOf(frame));
      }
    },
    bounds: WORN_BOUNDS,
    end,
  };
}

// --- The payoffs ---------------------------------------------------------------------

/**
 * A boon's payoff, on a strike it did not cast: the end bloom on every body
 * the trigger heal reached, and the rays flaring out at the caster's brow;
 * no caster in view, no flare.
 */
function boonPaid(painter: SignaturePainter, frame: ImpactFrame): void {
  const reached = paid(frame);
  if (reached.length === 0 || isCast(frame)) {
    return;
  }
  for (const [index, hit] of reached.entries()) {
    if (frame.age < HEAL_SECONDS) {
      endBloomAir(painter, frame, hit, index);
    }
  }
  const brow = casterBrow(frame);
  const flare = flareAt(frame.age, frame.reducedMotion);
  if (brow !== undefined && flare > 0) {
    rays(painter, brow, ACTOR_RADIUS, flare, 1);
    seal(painter, brow, ACTOR_RADIUS, 1);
  }
}

/** A boon's impact: its payoff (or, for Healer's and Smiter's Boons, nothing beyond the worn look). */
function boonLand(pays: boolean): ImpactArt {
  return {
    life: () => Math.max(HEAL_SECONDS, FLARE_SECONDS),
    paintGround: none,
    paintAir(painter, frame) {
      if (pays) {
        boonPaid(painter, frame);
      }
    },
    bounds: boundsAround,
    casterBounds: casterFlareBounds,
  };
}

/** A watch's payoff: the end bloom on every unmarked body its trigger heal reached; `blazes` for Divine Intervention. */
function watchLand(blazes: boolean): ImpactArt {
  return {
    life: () => HEAL_SECONDS,
    paintGround: none,
    paintAir(painter, frame) {
      if (frame.age >= HEAL_SECONDS) {
        return;
      }
      for (const [index, hit] of paid(frame).entries()) {
        if (blazes) {
          const k = frame.reducedMotion ? 0 : clamp01(frame.age / BLAZE_SECONDS);
          if (frame.reducedMotion || frame.age < BLAZE_SECONDS) {
            blaze(painter, hitBrow(hit), ACTOR_RADIUS, k);
          }
        }
        endBloomAir(painter, frame, hit, index);
      }
    },
    bounds: boundsAround,
  };
}

// --- The heals -----------------------------------------------------------------------

/**
 * Signet of Devotion (#5433): a signet's cast and the healing board's pour by
 * the ladder. A signet is not a spell, so no favor falls (the data says so).
 */
export const SIGNET_OF_DEVOTION: SkillSignature = {
  cast: HOLY_CAST,
  ...(ORISON_OF_HEALING.impact === undefined ? {} : { impact: ORISON_OF_HEALING.impact }),
};

/**
 * Divine Healing (#5433): cast on the Monk's own hand; the party board's
 * spill runs out to earshot from the Monk's feet, and each body it crosses
 * blooms with no pour. With no caster in view it spills from the Monk's own
 * body, its first hit.
 */
export const DIVINE_HEALING: SkillSignature = {
  cast: HOLY_CAST,
  impact: {
    life: () => SPILL_SECONDS,
    paintGround(painter, frame) {
      if (frame.age < SPILL_SECONDS) {
        spillGround(painter, frame, frame.casterFeet ?? frame.at, AREA_EARSHOT);
      }
    },
    paintAir(painter, frame) {
      if (frame.age < SPILL_SECONDS) {
        spillAir(painter, frame, frame.casterFeet ?? frame.at, AREA_EARSHOT);
      }
    },
    bounds: spillBounds(AREA_EARSHOT),
  },
};

/** Heaven's Delight's cast: the hand's glow, and the rain source gathering 46 u over the Monk in the last quarter. */
const DELIGHT_CAST: CastArt = {
  paintGround: none,
  paintAir(painter, frame) {
    HOLY_CAST.paintAir(painter, frame);
    if (frame.beat.phase !== "casting") {
      return;
    }
    const grow = frame.reducedMotion
      ? 1
      : clamp01((frame.beat.progress - DELIGHT_FROM) / (1 - DELIGHT_FROM));
    if (grow > 0) {
      lightPoint(painter, sourceOver(frame.feet), 1.5 + 2.5 * grow, 0.4 + 0.6 * grow);
    }
  },
};

/**
 * Heaven's Delight (#5433): from the one source over the Monk a fanned pour
 * onto every body it healed, each by the ladder with its bloom, settle and
 * pool. With no caster in view each pours from straight above, as the rain.
 */
export const HEAVENS_DELIGHT: SkillSignature = {
  cast: DELIGHT_CAST,
  impact: {
    life: () => HEAL_SECONDS,
    paintGround(painter, frame) {
      if (frame.age >= HEAL_SECONDS) {
        return;
      }
      const k = bloomBeat(frame);
      for (const hit of frame.hits) {
        if (hit.healed > 0) {
          pool(painter, hit, 0, pourWidth(hit.healedFor), k < 1 ? k : Math.max(0, 2 - k));
        }
      }
    },
    paintAir(painter, frame) {
      if (frame.age >= HEAL_SECONDS || frame.hits.every((hit) => hit.healed === 0)) {
        return;
      }
      const k = bloomBeat(frame);
      const light = k < 1 ? 1 : Math.max(0, 2 - k);
      const source = frame.casterFeet === undefined ? undefined : sourceOver(frame.casterFeet);
      for (const [index, hit] of frame.hits.entries()) {
        if (hit.healed === 0) {
          continue;
        }
        const chest = chestOf(hit);
        const width = pourWidth(hit.healedFor);
        if (source === undefined) {
          pour(painter, chest, width, Math.min(2, k));
        } else {
          const on = Math.min(1, k);
          const end = {
            x: source.x + (chest.x - source.x) * on,
            y: source.y + (chest.y - source.y) * on,
          };
          taper(painter, source, end, 1.5, width, HOLY_LIGHT, 0.4 * light);
          taper(painter, source, end, 0.6, width * 0.35, HOLY_CORE, 0.75 * light);
        }
        if (k > 0.5) {
          bloom(painter, chest, (k - 0.5) * 2, 1);
        }
        if (k > 0.8) {
          settle(painter, frame, hit, BLOOM_MOTES, clamp01((k - 0.8) * 1.4), index);
        }
      }
      if (source !== undefined) {
        lightPoint(painter, source, 4, light);
      }
    },
    bounds: (x, y) => ({
      left: x - AREA_EARSHOT,
      top: y - AREA_EARSHOT - 80,
      right: x + AREA_EARSHOT,
      bottom: y + AREA_EARSHOT,
    }),
  },
};

/**
 * Blessed Light (#5433, elite): everything at once on one ally: the pour by
 * the ladder, the cleanse board's wipe for the condition it took, and the hex
 * pane lifting off for the hex. The favor is the generic drop.
 */
export const BLESSED_LIGHT: SkillSignature = {
  cast: HOLY_CAST,
  impact: cleanse({
    smudges: (hit) => Math.min(1, hit.removed - hit.removedHexes),
    panes: (hit) => Math.min(1, hit.removedHexes),
  }),
};

// --- The boons -----------------------------------------------------------------------

/**
 * Boon Signet (#5433, elite): the land is a signet's pour; on the Monk the
 * boon. Its payoff, a trigger heal on the next other ally, blooms there with
 * no pour and flares the rays at the Monk's brow; the boon goes in the same
 * tick, its seal dimming.
 */
export const BOON_SIGNET: SkillSignature = {
  cast: HOLY_CAST,
  impact: {
    ...boonLand(true),
    paintGround(painter, frame) {
      if (isCast(frame)) {
        ORISON_OF_HEALING.impact?.paintGround(painter, frame);
      }
    },
    paintAir(painter, frame) {
      if (isCast(frame)) {
        ORISON_OF_HEALING.impact?.paintAir(painter, frame);
      } else {
        boonPaid(painter, frame);
      }
    },
  },
  onBody: wear(BOON, BOON_END),
};

/**
 * Divine Boon (#5433): the boon, maintained, beside the renderer's upkeep mote
 * and banked hand. A Protection or Divine Favor spell on an ally pays a 6.8 u
 * bloom and the flare; its end dims the seal, thins the rays and lets four
 * motes go up.
 */
export const DIVINE_BOON: SkillSignature = {
  cast: HOLY_CAST,
  impact: boonLand(true),
  onBody: wear(BOON, DIVINE_BOON_END),
};

/**
 * Healer's Boon (#5433, elite): the boon, not maintained. No payoff: the
 * ladder widens each pour on its own, and no frame says a spell was boosted.
 */
export const HEALERS_BOON: SkillSignature = {
  cast: HOLY_CAST,
  impact: boonLand(false),
  onBody: wear(BOON, BOON_END),
};

/**
 * Smiter's Boon (#5433): the boon for 4 s. Its only work is the favor's size,
 * two drops side by side, which the generic layer draws.
 */
export const SMITERS_BOON: SkillSignature = {
  cast: HOLY_CAST,
  impact: boonLand(false),
  onBody: wear(BOON, BOON_END),
};

// --- The watches ---------------------------------------------------------------------

/**
 * Watchful Healing (#5433): nothing lands at the cast. Worn, the eye and the
 * worn board's breath. Cut short, the lid drops and the trigger heal blooms;
 * run out, the lid closes on nothing.
 */
export const WATCHFUL_HEALING: SkillSignature = {
  cast: HOLY_CAST,
  impact: watchLand(false),
  onBody: wear(eye(WATCH_BREATH), watchEnd()),
};

/** Watchful Spirit (#5433): the eye and one parked mote, maintained; any end blooms, the board's biggest. */
export const WATCHFUL_SPIRIT: SkillSignature = {
  cast: HOLY_CAST,
  impact: watchLand(false),
  onBody: wear(eye(SPIRIT_BREATH, true), watchEnd(SPIRIT_BREATH, true)),
};

/**
 * Divine Intervention (#5433): the eye alone. The fatal blow turned is the
 * blaze at the brow and the end bloom at the ladder's top; ten seconds with
 * no such blow, the lid closes on nothing.
 */
export const DIVINE_INTERVENTION: SkillSignature = {
  cast: HOLY_CAST,
  impact: watchLand(true),
  onBody: wear(eye(), watchEnd()),
};

/**
 * Unyielding Aura (#5433, elite): the party board's vigil over the corpse,
 * the column on the risen, and the eye on it, maintained. Its end is a death:
 * the lid closes where the renderer's own fall lets it, and nothing heals.
 */
export const UNYIELDING_AURA: SkillSignature = {
  cast: VIGIL_CAST,
  impact: rising(),
  onBody: wear(eye(), watchEnd()),
};

export const HOLY_FAVOR_SIGNATURES: SignatureTable = {
  // Divine Favor: the heals, the boons and the watches (#5433).
  "monk.signet-of-devotion": SIGNET_OF_DEVOTION,
  "monk.divine-healing": DIVINE_HEALING,
  "monk.heavens-delight": HEAVENS_DELIGHT,
  "monk.blessed-light": BLESSED_LIGHT,
  "monk.boon-signet": BOON_SIGNET,
  "monk.divine-boon": DIVINE_BOON,
  "monk.healers-boon": HEALERS_BOON,
  "monk.smiters-boon": SMITERS_BOON,
  "monk.watchful-healing": WATCHFUL_HEALING,
  "monk.watchful-spirit": WATCHFUL_SPIRIT,
  "monk.divine-intervention": DIVINE_INTERVENTION,
  "monk.unyielding-aura": UNYIELDING_AURA,
};
