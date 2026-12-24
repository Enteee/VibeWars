/**
 * Domination Magic's interrupts, disables and thieveries (#5373, ADR-0070),
 * Mesmer slice 3 of #5273, on #5350's glass (`arcane-vocab.ts`) and the
 * study's lock vocabulary (docs/art/5273-arcane-interrupts-study.md).
 *
 * Each skill's strike is the instant: the cast at the hand (a glint, a
 * signet's seal, Blackout's grey), the straight thread to the foe's hand,
 * and the snap there, two pink hairlines over the cast glow gone grey,
 * drawn only when the interrupt landed (`interrupted` on the hit). An
 * interrupt that found nothing to cut draws the thread and a faint flash.
 * What it leaves, a lock, a fan, a shutter or a borrowed pane, is not a
 * strike: the lock layer draws it from the `skill-disabled` events
 * (`skill-locks.ts`, `arcane-locks.ts`).
 *
 * Two marks are not locks. Hex Breaker's band is a glass hoop over the
 * shoulders, worn while the stance holds; the hex it breaks shatters
 * outward from the hex slot as the band goes, and the hex's caster takes
 * the spark. Chaos Storm is the first Arcane ground: a lilac disc with six
 * small panes standing over it; a pulse runs a pink ring across it and
 * sparks every foe inside.
 *
 * Nothing reaches r+6 over a body's top; its bar stays clear. Every look is
 * pure. Under reduced motion each holds one frame: the snap held, the ring
 * at 60 %, the panes still, the shards standing outside the band.
 */

import { AREA_NEARBY } from "@vibewars/game-core";
import type { Body } from "./arcane-statuses.js";
import { handOf, snapOn } from "./arcane-strikes.js";
import {
  ARCANE_GLASS,
  ARCANE_PANE,
  ARCANE_PINK,
  ARCANE_PLUM,
  ARCANE_WEARY,
  handRing,
  mindThread,
  mote,
  seal,
  shard,
  shardDust,
  spark,
  sparkle,
} from "./arcane-vocab.js";
import type { Box } from "./graphics-cull.js";
import { noise } from "./meteor-shower.js";
import {
  areaBox,
  bodyBounds,
  capped,
  clamp01,
  clockOf,
  easeOut,
  elapsed,
  headOf,
  holds,
  live,
  none,
} from "./signature-kit.js";
import type {
  CastArt,
  GroundPulseArt,
  GroundPulseFrame,
  ImpactArt,
  ImpactFrame,
  ImpactHit,
  OnBodyArt,
  OnBodyFrame,
  Point,
  Shake,
  SignaturePainter,
  SignatureTable,
  SkillSignature,
} from "./skill-signatures.js";
import { stackBadge } from "./sprite-stack.js";

/** How long a strike plays, s: the snap's pink and its grey half beat. */
const STRIKE_LIFE = 0.5;
/** How long the thread takes to draw on, holds, and fades, s. */
const THREAD_DRAW = 0.08;
const THREAD_HOLD = 0.15;
const THREAD_FADE = 0.1;
/** How long the faint flash of an interrupt that cut nothing shows, s. */
const MISS_FLASH = 0.1;
/** Nothing past this over a body's top, px: the health bar starts at r+8. */
const REACH = 6;
/** Power Leak's motes off the head: the study's eight. */
const LEAK_MOTES = 8;
/** Blackout's grey, a skill gone, on its dark edge. */
const GREY_EDGE = 0x4a4650;
/** No jolt: a storm on each side of an 8v8 must not rattle the screen. */
const STILL: Shake = { ms: 0, intensity: 0 };

/** A body's top, where r+6 is counted from. */
function topOf(hit: ImpactHit): number {
  return hit.at.y - hit.tall;
}

/** The thread's reach, drawing on from the hand, and its fade: whole under reduced motion. */
function threadOf(frame: ImpactFrame): { reach: number; alpha: number } {
  if (frame.reducedMotion) {
    return { reach: 1, alpha: 1 };
  }
  return {
    reach: clamp01(frame.age / THREAD_DRAW),
    alpha: 1 - clamp01((frame.age - THREAD_HOLD) / THREAD_FADE),
  };
}

/** A strike's box: its nearby radius round its point, the heads over it. */
function interruptBounds(x: number, y: number, radius: number): Box {
  const reach = Math.max(radius, AREA_NEARBY) + 30;
  return { left: x - reach, top: y - reach - 50, right: x + reach, bottom: y + reach };
}

/** A seed of its own for each hit. */
function seedOf(frame: ImpactFrame, hit: ImpactHit): number {
  return frame.seed + Math.round(hit.at.x * 7 + hit.at.y * 13);
}

// --- Casts -----------------------------------------------------------------

/** How a cast shows at the hand: a glyph ring's glint, a signet's seal, or Blackout's grey. */
type Cast = "hand" | "seal" | "grey";

/** The cast in the caster's hand while it grows: nothing once let go. */
export function castOf(kind: Cast): CastArt {
  return {
    paintGround: none,
    paintAir(painter, frame) {
      if (frame.beat.phase !== "casting") {
        return;
      }
      const grow = frame.reducedMotion ? 1 : 0.5 + 0.5 * frame.beat.progress;
      if (kind === "hand") {
        handRing(painter, frame.hand, grow);
      } else if (kind === "seal") {
        seal(painter, frame.hand, 9, grow);
      } else {
        // The one grey cast on the Arcane boards: a disc gathering at the reaching hand.
        painter.fillStyle(ARCANE_WEARY, 0.45);
        painter.fillCircle(frame.hand.x, frame.hand.y, 4.5 * grow);
        painter.fillStyle(ARCANE_GLASS, 0.8);
        painter.fillCircle(frame.hand.x, frame.hand.y, 2.4 * grow);
      }
    },
  };
}

// --- The strikes -------------------------------------------------------------

/** What a skill adds at a hit, `still` under reduced motion. */
export type Extra = (
  painter: SignaturePainter,
  frame: ImpactFrame,
  hit: ImpactHit,
  still: boolean,
) => void;

/** How an interrupt or disable plays. */
export interface Strike {
  /** Blackout touches: it has no thread. */
  readonly thread: boolean;
  readonly extra?: Extra;
}

/**
 * An interrupt or a disable (#5373): on every body it was cast at, the
 * thread from the caster's hand to that body's hand, and the snap there
 * only when it cut a cast short; else a faint flash for a frame, the cast
 * that still went. It plays on the body it was cast on even when nothing
 * happened to it (`emptyTarget`), which is that other case.
 */
export function interrupting(look: Strike): ImpactArt {
  return {
    life: () => STRIKE_LIFE,
    paintGround: none,
    paintAir(painter, frame) {
      const still = frame.reducedMotion;
      for (const hit of frame.hits) {
        const hand = handOf(frame, hit);
        if (look.thread && frame.caster !== undefined) {
          const { reach, alpha } = threadOf(frame);
          mindThread(painter, frame.caster, hand, reach, alpha);
        }
        if (hit.interrupted) {
          snapOn(painter, frame, hit);
        } else if (still || frame.age < MISS_FLASH) {
          sparkle(painter, hand, 2.2, 0.5);
        }
        look.extra?.(painter, frame, hit, still);
      }
    },
    bounds: interruptBounds,
    emptyTarget: true,
  };
}

/** Power Leak's energy: eight motes rising off the head, under r+6, when the interrupt landed. */
const leaked: Extra = (painter, frame, hit, still) => {
  if (!hit.interrupted) {
    return;
  }
  const head = headOf(hit);
  const k = still ? 0.6 : easeOut(clamp01(frame.age / 0.4));
  const alpha = still ? 1 : 1 - clamp01((frame.age - 0.3) / 0.2);
  // The column is short: it must stay under the bar, so the motes spread sideways.
  const room = head.y - (topOf(hit) - REACH) - 2;
  const seed = seedOf(frame, hit);
  for (let index = 0; index < LEAK_MOTES; index += 1) {
    const share = (index + 0.5) / LEAK_MOTES;
    const rise = room * k * (0.3 + 0.7 * noise(seed, 1100 + index));
    mote(painter, { x: head.x + (share - 0.5) * 18, y: head.y - rise }, alpha);
  }
};

/** Blackout's touch: a grey flash at the foe's hand and the caster's, as the shutters form on both. */
const touched: Extra = (painter, frame, hit, still) => {
  const alpha = still ? 1 : 1 - clamp01(frame.age / 0.3);
  if (alpha <= 0) {
    return;
  }
  const hands: (Point | undefined)[] = [handOf(frame, hit), frame.caster];
  for (const hand of hands) {
    if (hand === undefined) {
      continue;
    }
    painter.fillStyle(ARCANE_WEARY, 0.45 * alpha);
    painter.fillCircle(hand.x, hand.y, 4.5);
    painter.fillStyle(ARCANE_GLASS, 0.8 * alpha);
    painter.fillCircle(hand.x, hand.y, 2.4);
    painter.lineStyle(0.9, GREY_EDGE, 0.8 * alpha);
    painter.strokeCircle(hand.x, hand.y, 5.5);
  }
};

const HAND_CAST = castOf("hand");

/** Power Leak (#5373): the snap, and eight motes off the head; it leaves no lock. */
export const POWER_LEAK: SkillSignature = capped({
  cast: HAND_CAST,
  impact: interrupting({ thread: true, extra: leaked }),
});

/** Power Lock (#5373): the snap; the lock layer hardens its grey into the first lock. */
export const POWER_LOCK: SkillSignature = capped({
  cast: HAND_CAST,
  impact: interrupting({ thread: true }),
});

/** Power Block (#5373, elite): the snap; the lock layer's fan, gold for its first second. */
export const POWER_BLOCK: SkillSignature = capped({
  cast: HAND_CAST,
  impact: interrupting({ thread: true }),
});

/** Complicate (#5373): the snap; a lock on the foe, and on each foe near it with the same skill. */
export const COMPLICATE: SkillSignature = capped({
  cast: HAND_CAST,
  impact: interrupting({ thread: true }),
});

/** Blackout (#5373): a skill, a touch, no thread; the grey flash, and a shutter on both bodies. */
export const BLACKOUT: SkillSignature = capped({
  cast: castOf("grey"),
  impact: interrupting({ thread: false, extra: touched }),
});

/** Psychic Distraction (#5373, elite): the snap on the foe; the caster wears the notched shutter. */
export const PSYCHIC_DISTRACTION: SkillSignature = capped({
  cast: HAND_CAST,
  impact: interrupting({ thread: true }),
});

/** Signet of Distraction (#5373): the thread from the seal, the snap; a lock with its ticks. */
export const SIGNET_OF_DISTRACTION: SkillSignature = capped({
  cast: castOf("seal"),
  impact: interrupting({ thread: true }),
});

/** Arcane Thievery (#5373): no interrupt, no snap; a plain lock, and the copy rides to the caster. */
export const ARCANE_THIEVERY: SkillSignature = capped({
  cast: HAND_CAST,
  impact: interrupting({ thread: true }),
});

/** Arcane Larceny (#5373, elite): Arcane Thievery's twin here, gold for the elite's second. */
export const ARCANE_LARCENY: SkillSignature = capped({
  cast: HAND_CAST,
  impact: interrupting({ thread: true }),
});

/** Simple Thievery (#5373, elite): the snap when it cut a skill, then Arcane Thievery's marks. */
export const SIMPLE_THIEVERY: SkillSignature = capped({
  cast: HAND_CAST,
  impact: interrupting({ thread: true }),
});

// --- Hex Breaker ---------------------------------------------------------------

/** The band: radii past the body's edge, and how far round it reaches, rad. */
const BAND_OUT = 1.25;
const BAND_SPAN = (2 * Math.PI) / 3;
/** How many points draw it, and how long it takes to grow out along the shoulders, s. */
const BAND_POINTS = 13;
export const BAND_FORM = 0.3;
/** How long the band takes to go, s, and how early a status must leave to have been broken. */
export const BAND_END = 0.3;
export const BROKEN_EARLY = 0.25;
/** The shards a broken hex throws outward from the hex slot. */
const BREAK_SHARDS = 6;

/** Reused every frame: the band's points, and the glass line along its middle. */
const BAND: { x: number; y: number }[] = Array.from({ length: BAND_POINTS }, () => ({
  x: 0,
  y: 0,
}));
const BAND_MIDDLE: readonly Point[] = BAND.slice(3, BAND_POINTS - 3);

/** The centre the band curves round: one radius down from `body`'s top. */
function bandCentreOf(body: Body): Point {
  return { x: body.at.x, y: body.at.y - body.tall + body.radius };
}

/** The top of the band over `body` (#5461). */
export function hoopTopOf(body: Body): Point {
  const centre = bandCentreOf(body);
  return { x: centre.x, y: centre.y - body.radius - BAND_OUT };
}

/** How far over the top of the profession badge's rim the charms hang, u (#5479). */
export const CHARM_GAP = 1;
/** What every charm over a body is drawn at, against its first cut (#5479). */
export const CHARM_SIZE = 1.6;
/** How far over its row the tallest charm mark reaches at its first cut, u: a keeper's sheet and its glow. */
export const CHARM_REACH = 6.6;
/** How far over the badge's rim the health bar's bottom stands, u (`drawHealthBar`). */
const BAR_FLOOR = 8;

/**
 * Where the charms over `body` hang (#5479): `CHARM_GAP` over the rim
 * of the badge `drawFigureBadge` draws on it, so they never sit on its
 * glyph, and never lower than the band's top. A body with no badge keeps
 * the same rule; the gap over a badge it lacks is harmless. The row is
 * capped so the tallest charm stays under the health bar, which lets it
 * dip into the rim by up to 2.6 u: the bar is what must read.
 */
export function charmRowOf(body: Body): Point {
  const badge = stackBadge(body.radius, body.tall / body.radius);
  const rim = body.at.y - badge.rise - badge.radius - 1;
  const row = Math.min(hoopTopOf(body).y, rim - CHARM_GAP);
  const cap = rim - BAR_FLOOR + CHARM_REACH * CHARM_SIZE;
  return { x: body.at.x, y: Math.max(row, cap) };
}

/** The band over `frame`'s body, `k` of its span grown, in the scratch points. */
function bandPoints(frame: OnBodyFrame, k: number): readonly Point[] {
  const r = frame.radius;
  const centre = bandCentreOf(frame);
  const span = BAND_SPAN * Math.min(1, k);
  for (let index = 0; index < BAND_POINTS; index += 1) {
    const point = BAND[index];
    if (point !== undefined) {
      const angle = -Math.PI / 2 - span / 2 + (span * index) / (BAND_POINTS - 1);
      point.x = centre.x + Math.cos(angle) * (r + BAND_OUT);
      point.y = centre.y + Math.sin(angle) * (r + BAND_OUT);
    }
  }
  return BAND;
}

/** The band: a glass hoop on plum over the shoulders, two clasps; pink when it breaks or flares (#5426). */
export function paintBand(
  painter: SignaturePainter,
  frame: OnBodyFrame,
  k: number,
  alpha: number,
  pink: boolean,
): void {
  if (alpha <= 0) {
    return;
  }
  const points = bandPoints(frame, k);
  painter.lineStyle(2.2, ARCANE_PLUM, 0.9 * alpha);
  painter.strokePoints(points, false);
  painter.lineStyle(1.5, pink ? ARCANE_PINK : ARCANE_PANE, 0.85 * alpha);
  painter.strokePoints(points, false);
  painter.lineStyle(0.7, ARCANE_GLASS, (pink ? 0.6 : 0.9) * alpha);
  painter.strokePoints(BAND_MIDDLE, false);
  for (const end of [BAND[0], BAND[BAND_POINTS - 1]]) {
    if (end !== undefined) {
      painter.fillStyle(ARCANE_PLUM, 0.9 * alpha);
      painter.fillCircle(end.x, end.y, 1);
      painter.fillStyle(ARCANE_GLASS, 0.9 * alpha);
      painter.fillCircle(end.x, end.y, 0.55);
    }
  }
}

/** The hex that met the band shattering outward, away from the head, `k` of its flight. */
function breakOut(painter: SignaturePainter, frame: OnBodyFrame, k: number, alpha: number): void {
  const slot = {
    x: frame.at.x + 0.82 * frame.radius,
    y: frame.at.y - frame.tall + 0.2 * frame.radius,
  };
  for (let index = 0; index < BREAK_SHARDS; index += 1) {
    // Out to the right and a little up: away from the head, and under the bar.
    const angle =
      -0.45 + (1.1 * index) / (BREAK_SHARDS - 1) + (noise(frame.seed, 1200 + index) - 0.5) * 0.2;
    const out = (4 + 8 * noise(frame.seed, 1210 + index)) * k;
    const at = { x: slot.x + Math.cos(angle) * out, y: slot.y + Math.sin(angle) * out + 3 * k * k };
    shard(painter, at, angle, 2.6 + noise(frame.seed, 1220 + index) * 1.2, alpha);
  }
}

/**
 * Hex Breaker's band (#5373): grown from the top of the body along both
 * shoulders, worn while the stance holds. It goes with the hex it broke,
 * which shatters outward as the band flares pink; a stance run out unmet is
 * the same fade with no shards. A stance that left well before its end was
 * broken: the end beat can tell no other way.
 */
const BAND_ART: OnBodyArt = {
  paintUnder: none,
  paintOver(painter, frame) {
    if (!holds(frame)) {
      return;
    }
    const k = frame.reducedMotion ? 1 : easeOut(clamp01(elapsed(frame) / BAND_FORM));
    paintBand(painter, frame, k, 1, false);
  },
  bounds: bodyBounds(1.4, 8),
  end: {
    seconds: BAND_END,
    paint(painter, frame, t) {
      const broken = frame.endsAt === null || frame.endsAt - frame.clock > BROKEN_EARLY;
      const alpha = 1 - t;
      paintBand(painter, frame, 1, alpha, broken);
      if (broken) {
        breakOut(painter, frame, frame.reducedMotion ? 0.8 : easeOut(clamp01(t / 0.6)), alpha);
      }
    },
  },
};

/**
 * Hex Breaker's break (#5373): a message under the stance's own id whose
 * hit is the hex's caster, who takes the damage; `frame.caster` is the
 * wearer. The thread runs from the wearer to that caster's head and the
 * spark lands there. The stance's cast, its marked wearer, plays nothing.
 */
const BREAK: ImpactArt = {
  life: () => STRIKE_LIFE,
  paintGround: none,
  paintAir(painter, frame) {
    const still = frame.reducedMotion;
    for (const hit of frame.hits) {
      if (hit.damage < 1) {
        continue;
      }
      const head = headOf(hit);
      if (frame.caster !== undefined) {
        const { reach, alpha } = threadOf(frame);
        mindThread(painter, frame.caster, head, reach, alpha, 0.8);
      }
      if (still || frame.age >= THREAD_DRAW) {
        spark(painter, head, 4, still ? 1 : 1 - clamp01((frame.age - 0.3) / 0.2));
      }
    }
  },
  bounds: interruptBounds,
};

/** Hex Breaker (#5373): the band, and the spark on the hex's caster when it breaks a hex. */
export const HEX_BREAKER: SkillSignature = capped({ onBody: BAND_ART, impact: BREAK });

// --- Chaos Storm -----------------------------------------------------------------

/** How long a pulse's ring runs out across the storm, s. */
const RING_SECONDS = 0.4;
/** Under reduced motion, where the ring holds, a share of the radius, and for how long after a pulse, s. */
const STILL_RING = 0.6;
const STILL_RING_SECONDS = 0.3;
/** The six panes standing over it: how far out, a share of the radius, how high, px, and how fast they drift, rad/s. */
const STORM_PANES = 6;
const PANE_OUT = 0.72;
const PANE_HIGH = 9;
const DRIFT = 0.4;
/** How long its dust stays once it has gone, s. */
const STORM_AFTERMATH = 1.2;

/** How far the latest pulse's ring has run at `clock`, 0..1, and its alpha; none past its beat. */
function ringOf(frame: GroundPulseFrame): { k: number; alpha: number } {
  for (const pulse of frame.pulses) {
    const age = frame.clock - pulse;
    if (frame.reducedMotion) {
      if (age >= 0 && age < STILL_RING_SECONDS) {
        return { k: STILL_RING, alpha: 1 };
      }
    } else if (age >= 0 && age < RING_SECONDS) {
      return { k: age / RING_SECONDS, alpha: 1 - age / RING_SECONDS };
    }
  }
  return { k: 0, alpha: 0 };
}

/**
 * Chaos Storm (#5373): the first Arcane ground. A lilac disc the size of
 * adjacent on its plum rim, with #5289's lit glass rim for the dark floors;
 * six small panes standing in the air over it, drifting round; a pulse runs
 * a pink ring out across it, which is its hit radius, and flashes the panes.
 * Its end is the lilac dust settling where it stood.
 */
const STORM: GroundPulseArt = live({
  paintGround(painter, frame) {
    painter.fillStyle(ARCANE_PANE, 0.14);
    painter.fillCircle(frame.x, frame.y, frame.radius);
    painter.lineStyle(1.3, ARCANE_PLUM, 0.75);
    painter.strokeCircle(frame.x, frame.y, frame.radius);
    painter.lineStyle(0.9, ARCANE_GLASS, 0.45);
    painter.strokeCircle(frame.x, frame.y, frame.radius + 1.1);
  },
  paintBurst(painter, frame) {
    const { k, alpha } = ringOf(frame);
    if (alpha <= 0) {
      return;
    }
    const radius = frame.radius * (0.4 + 0.6 * k);
    painter.lineStyle(2, ARCANE_PLUM, 0.5 * alpha);
    painter.strokeCircle(frame.x, frame.y, radius);
    painter.lineStyle(1.1, ARCANE_PINK, 0.9 * alpha);
    painter.strokeCircle(frame.x, frame.y, radius);
  },
  paintAir(painter, frame) {
    const clock = clockOf(frame);
    const phase = frame.reducedMotion ? 0 : (clock - frame.startedAt) * DRIFT;
    const flash = ringOf(frame).alpha;
    for (let index = 0; index < STORM_PANES; index += 1) {
      const angle = (index / STORM_PANES) * 2 * Math.PI + phase;
      const bob = frame.reducedMotion ? 0 : 1.5 * Math.sin(clock * 2 + index);
      const x = frame.x + Math.cos(angle) * frame.radius * PANE_OUT;
      const y = frame.y + Math.sin(angle) * frame.radius * PANE_OUT * 0.5 - PANE_HIGH - bob;
      // The far ones a touch fainter.
      const depth = 0.7 + 0.15 * (Math.sin(angle) + 1);
      const pane = [
        { x: x - 1.5, y: y - 2.1 + 0.3 },
        { x: x + 1.5, y: y - 2.1 - 0.3 },
        { x: x + 1.5, y: y + 2.1 - 0.3 },
        { x: x - 1.5, y: y + 2.1 + 0.3 },
      ];
      painter.fillStyle(ARCANE_PANE, 0.45 * depth);
      painter.fillPoints(pane, true);
      painter.lineStyle(0.9, ARCANE_PLUM, 0.85 * depth);
      painter.strokePoints(pane, true);
      if (flash > 0) {
        sparkle(painter, { x, y }, 2.6, 0.8 * flash);
      }
    }
  },
  paintAftermath(painter, frame, alpha) {
    shardDust(painter, { x: frame.x, y: frame.y }, frame.radius * 0.6, alpha, frame.seed);
  },
  poolShare: () => 0.4,
  aftermathSeconds: STORM_AFTERMATH,
  shake: STILL,
  ownFire: false,
  bounds: (x, y, radius) => areaBox(x, y, radius, PANE_HIGH + 6),
});

/** A pulse on a foe inside: a pink spark at the head and one mote lifting off it, under r+6. */
const STORM_HIT: ImpactArt = {
  life: () => STRIKE_LIFE,
  paintGround: none,
  paintAir(painter, frame) {
    const still = frame.reducedMotion;
    const k = still ? 0.5 : clamp01(frame.age / 0.4);
    const alpha = still ? 1 : 1 - k;
    for (const hit of frame.hits) {
      if (hit.damage < 1) {
        continue;
      }
      const head = headOf(hit);
      spark(painter, head, 3.2, alpha);
      const room = head.y - (topOf(hit) - REACH) - 2;
      mote(painter, { x: head.x + 3, y: head.y - room * k }, alpha);
    }
  },
  bounds: interruptBounds,
};

/** Chaos Storm (#5373): the storm on the ground and in the air, and its spark on every foe a pulse hits. */
export const CHAOS_STORM: SkillSignature = capped({ groundPulse: STORM, impact: STORM_HIT });

export const ARCANE_INTERRUPTS_SIGNATURES: SignatureTable = {
  // Domination Magic: interrupts, disables and thieveries (#5373).
  "mesmer.power-leak": POWER_LEAK,
  "mesmer.power-lock": POWER_LOCK,
  "mesmer.power-block": POWER_BLOCK,
  "mesmer.complicate": COMPLICATE,
  "mesmer.blackout": BLACKOUT,
  "mesmer.psychic-distraction": PSYCHIC_DISTRACTION,
  "mesmer.signet-of-distraction": SIGNET_OF_DISTRACTION,
  "mesmer.chaos-storm": CHAOS_STORM,
  "mesmer.hex-breaker": HEX_BREAKER,
  "mesmer.arcane-thievery": ARCANE_THIEVERY,
  "mesmer.arcane-larceny": ARCANE_LARCENY,
  "mesmer.simple-thievery": SIMPLE_THIEVERY,
};
