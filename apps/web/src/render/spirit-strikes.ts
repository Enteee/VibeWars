import { ACTOR_RADIUS } from "./arena-snapshot.js";
import { seeded } from "./dark-strikes.js";
import type { Box } from "./graphics-cull.js";
import { CASTER_HAND, clamp01, easeOut, live } from "./signature-kit.js";
import type {
  GroundPulseArt,
  GroundPulseFrame,
  ImpactArt,
  ImpactFrame,
  ImpactHit,
  OnBodyArt,
  OnBodyFrame,
  Point,
  SignaturePainter,
  SignatureTable,
} from "./skill-signatures.js";
import { EYES_AT, LAND_SECONDS } from "./spirit-bindings.js";
import { GATHER_SECONDS, gatherCasterBounds } from "./spirit-channel.js";
import {
  CENTRE_AT,
  type ChannelBody,
  gather,
  gatherPoint,
  SHARD_LEN,
  SHARD_W,
  shardIn,
} from "./spirit-channel-vocab.js";
import { CAST_CORE } from "./spirit-heal-vocab.js";
import { HAND_CAST } from "./spirit-heals.js";
import { HEADROOM, lineOf, mend, underBar } from "./spirit-mend-vocab.js";
import { MEND_SECONDS, pulseBounds, TALLEST_BODY } from "./spirit-menders.js";
import {
  driftUnder,
  handStrike,
  rageFlash,
  RAGE_DROP,
  RAGE_RX,
  RAGE_RY,
  RAGE_SHARD,
  rageRing,
  rageShards,
  RELEASE_CEIL,
  RELEASE_LEN,
  rift,
  riftClose,
  riftFlash,
  riftShards,
  RIFT_LENS,
  RIFT_R,
  RIFT_UNDER,
  RUN_REACH,
  siphon,
} from "./spirit-strike-vocab.js";
import { ashBand, ashDrift, dir, DRIFT_REACH } from "./spirit-vocab.js";

/**
 * Channeling, the hand strikes (#5646, ADR-0070), Ritualist slice 7G1 of
 * #5273 (docs/art/5273-spirit-strikes-study.md). Spirit Burn, Essence
 * Strike, Gaze from Beyond, Channeled Strike and Wielder's Strike share one
 * `impact` art, `HAND_STRIKE`, after 7E1's hand cast:
 *
 * - **The hand strike**: on the `targeted` hit with damage, the release at
 *   the caster's reaching hand and board F's shard standing in the foe in
 *   the same frame. No projectile, so nothing is drawn between the two.
 * - **The gather** (Essence Strike's): board F's gather at the hand, only
 *   on `energy` with a hit present, drawn at the caster (`casterBounds`).
 * - **The band** (Gaze from Beyond's): board A's ash blind once across the
 *   eyes of each hit with `blind` in `applied`, a refresh included.
 *
 * "If a spirit is near" is never computed here: each payoff keys on its
 * own event, and Spirit Burn's Burning is the renderer's. No amount drives
 * any look, and nothing reaches a body's line.
 *
 * Slice 7G2 (#5647) adds the four whose look reaches past the foe, each on
 * its own hook: Spirit Boon Strike's `BOON_STRIKE` (the hand strike and 7C1's
 * climb at each spirit healed, `hitBounds`), Spirit Rift's `SPIRIT_RIFT`
 * (`groundPulse`: the lens, its flash at the pulse, its close) and
 * `RIFT_SHARDS` (the burst message's shards out of the lens), Ancestors'
 * Rage's `RAGE_RING` (`onBody`) and `RAGE_PULSE` (the shards from the
 * bearer's ring, the bearer joined by `bearerStatus` and fed as `source`),
 * and Spirit Siphon's `SPIRIT_SIPHON` (the take on `energyLossHits`, the run
 * to the hand only on `energy`).
 */

/** How long a hand strike plays, s: the shard's stand and the release's thinning, the gather's beat. */
export const STRIKE_SECONDS = GATHER_SECONDS;
/** The share of a look at its end over which it fades. */
const FADE = 0.2;
/** Which way the band's ash drifts off the eyes. */
const UP: Point = { x: 0, y: -1 };

function fadeOf(t: number, reducedMotion: boolean): number {
  return reducedMotion ? 1 : 1 - clamp01((t - (1 - FADE)) / FADE);
}

function union(...boxes: Box[]): Box {
  return {
    left: Math.min(...boxes.map((box) => box.left)),
    top: Math.min(...boxes.map((box) => box.top)),
    right: Math.max(...boxes.map((box) => box.right)),
    bottom: Math.max(...boxes.map((box) => box.bottom)),
  };
}

interface Caster {
  readonly feet: Point;
  readonly tall: number;
}

/** The caster on the frame, its height read off its hand as 7E1 reads it; `undefined` once it has gone. */
function casterOf(frame: ImpactFrame): Caster | undefined {
  if (frame.caster === undefined || frame.casterFeet === undefined) {
    return undefined;
  }
  const tall = Math.max(8, frame.casterFeet.y - frame.caster.y) / CASTER_HAND;
  return { feet: frame.casterFeet, tall };
}

/** The foe the strike landed on: its `targeted` hit with damage. */
function struckOf(frame: ImpactFrame): ImpactHit | undefined {
  return frame.hits.find((hit) => hit.targeted && hit.damage >= 1);
}

/** The hits the strike blinded, a refresh included: `blind` in `applied`. */
function blindedOf(frame: ImpactFrame): ImpactHit[] {
  return frame.hits.filter((hit) => hit.applied.includes("blind"));
}

/** Whether the strike gave its caster Energy with a hit to reach toward, the caster still drawn. */
function gathers(frame: ImpactFrame): boolean {
  return frame.energy && frame.hits.length > 0 && casterOf(frame) !== undefined;
}

function bodyOf(hit: ImpactHit): ChannelBody {
  return { at: hit.at, tall: hit.tall, radius: ACTOR_RADIUS };
}

/**
 * Gaze from Beyond's band on `hit` at `age` s, as Shadowsong's land draws
 * it over `LAND_SECONDS`: board A's ash band once across the eyes, opening,
 * with its drift. Under reduced motion, the band whole for the strike's
 * life. Held under the body's line.
 */
function paintBand(
  painter: SignaturePainter,
  hit: ImpactHit,
  age: number,
  reducedMotion: boolean,
  seed: number,
): void {
  const k = reducedMotion ? 1 : clamp01(age / LAND_SECONDS);
  const fade = reducedMotion ? 1 : 1 - clamp01((k - 0.7) / 0.3);
  if (fade <= 0) {
    return;
  }
  const held = underBar(painter, hit.at, hit.tall);
  const eyes = { x: hit.at.x, y: hit.at.y - hit.tall * EYES_AT };
  ashBand(held, eyes, reducedMotion ? 1 : easeOut(clamp01(k / 0.3)), fade);
  if (!reducedMotion) {
    // Held under the line by where it starts and how far it rises, never pressed flat on it.
    const drift = driftUnder(eyes, UP, k * 0.6, lineOf(hit.at, hit.tall) + RELEASE_CEIL);
    ashDrift(held, drift.from, 4, drift.d, k * 0.6, seeded(seed), 0.7 * fade);
  }
}

/**
 * The Ritualist's hand strike (#5646), every board G1 strike's `impact`:
 * on the `targeted` hit with damage, the release at the caster's hand
 * spending itself toward the foe while board F's shard stands in it,
 * unlit; on `energy` with a hit, the gather at the hand; on `blind` in a
 * hit's `applied`, the band across its eyes. The same for any amount. With
 * the caster gone, the shard alone, thrown from where the caster stood (or
 * from straight under), and no release or gather. A strike that did not
 * land has no hit and shows nothing. Under reduced motion, the shard
 * standing, the release at its hairline, the gather's point in the hand
 * and the band whole, for the strike's life.
 */
export const HAND_STRIKE: ImpactArt = {
  life: (frame) =>
    struckOf(frame) !== undefined || blindedOf(frame).length > 0 || gathers(frame)
      ? STRIKE_SECONDS
      : 0,
  paintGround() {
    // The strike is all in the air: the hand, the foe's rim and its eyes.
  },
  paintAir(painter, frame) {
    if (frame.age >= STRIKE_SECONDS) {
      return;
    }
    const t = frame.reducedMotion ? 1 : clamp01(frame.age / STRIKE_SECONDS);
    const fade = fadeOf(t, frame.reducedMotion);
    const caster = casterOf(frame);
    const struck = struckOf(frame);
    if (struck !== undefined) {
      const foe = bodyOf(struck);
      const rnd = seeded(frame.seed + 101);
      if (caster === undefined) {
        const from = frame.shoutedFrom?.at ?? { x: foe.at.x, y: foe.at.y + 100 };
        shardIn(painter, foe, from, rnd, { lit: false, alpha: fade });
      } else {
        handStrike(painter, caster.feet, caster.tall, foe, t, rnd, fade);
      }
    }
    const aim = struck ?? frame.hits[0];
    if (frame.energy && caster !== undefined && aim !== undefined) {
      const d = dir(caster.feet, aim.at);
      if (frame.reducedMotion) {
        gatherPoint(painter, caster.feet, caster.tall, d, 1);
      } else {
        const g = clamp01(frame.age / GATHER_SECONDS);
        gather(painter, caster.feet, caster.tall, d, g, seeded(frame.seed + 103), fade);
      }
    }
    blindedOf(frame).forEach((hit, index) => {
      paintBand(painter, hit, frame.age, frame.reducedMotion, frame.seed + 107 + index);
    });
  },
  bounds: strikeBounds,
  casterBounds: strikeCasterBounds,
};

/**
 * Everything the strike paints on a foe at `x`, `y`: its shard thrown from
 * any side or straight under, the shard's puff and the band's drift, on
 * the tallest body.
 */
export function strikeBounds(x: number, y: number, radius: number): Box {
  const r = Math.max(radius, ACTOR_RADIUS);
  const side = r + SHARD_LEN + SHARD_W + DRIFT_REACH;
  return {
    left: x - side,
    top: y - TALLEST_BODY - HEADROOM - 1,
    right: x + side,
    bottom: y + r + SHARD_LEN + SHARD_W + 2,
  };
}

/**
 * What the strike paints round its caster, from the frame's caster `hand`
 * (#5403): the release from the chest's reach, its flakes, and the gather's
 * ring and point, on the tallest body.
 */
export function strikeCasterBounds(hand: Point): Box {
  const side = ACTOR_RADIUS + RELEASE_LEN + DRIFT_REACH;
  return union(gatherCasterBounds(hand), {
    left: hand.x - side,
    top: hand.y - TALLEST_BODY * (1 - CASTER_HAND) - HEADROOM - 1,
    right: hand.x + side,
    bottom: hand.y + TALLEST_BODY * (CASTER_HAND - CENTRE_AT) + side,
  });
}

// --- Board G's second slice: past the foe (#5647) ----------------------------------

/** How long the rift's flash plays from its pulse, s. */
export const FLASH_SECONDS = 0.5;
/** How long the rift takes to narrow shut once its flash is spent, s. */
const CLOSE_SECONDS = 0.6;
/** How long the rift's aftermath lasts in all, s: the flash's tail, the close and the pile's fade. */
const RIFT_AFTERMATH = 1.4;
/** How long a rift's shards play from the burst message, s: the flight and the stand. */
export const RIFT_SECONDS = STRIKE_SECONDS;
/** How long a rage pulse plays, s: the ring lit and the shards flown in. */
export const PULSE_SECONDS = STRIKE_SECONDS;
/** How long Spirit Siphon plays, s: the take and the run to the hand. */
export const SIPHON_SECONDS = STRIKE_SECONDS;
/** How the rift's rising ash cycles, s a round. */
const RISE_SECONDS = 2.5;
/** The share of the status life over which the worn ring forms, and fades in its last beat. */
const RING_FORM = 0.08;
const RING_FADE = 0.2;
/** How far the worn ring fades in its last beat: to the sheet's fourth panel. */
const RING_FADED = 0.45;

/** A bearer or a foe the second slice draws at, a hit's. */
function hitBodies(hits: readonly ImpactHit[]): ChannelBody[] {
  return hits.map(bodyOf);
}

/** The foes a strike hurt: its hits with damage. */
function hurtOf(frame: ImpactFrame): ImpactHit[] {
  return frame.hits.filter((hit) => hit.damage >= 1);
}

// --- Spirit Boon Strike ---

/** Spirit Boon Strike's spirits: each hit healed that is not the foe it was cast on. */
function boonedOf(frame: ImpactFrame): ImpactHit[] {
  return frame.hits.filter((hit) => !hit.targeted && hit.healed >= 1);
}

/**
 * Spirit Boon Strike (#5647): 7G1's hand strike on the foe and, at each of
 * the caster's spirits a heal reached, 7C1's mend climbing it as a healing
 * spirit's own does, over `MEND_SECONDS`. No run from the foe and no thread
 * from the caster: no event says where the heal came from. A spirit at
 * full Health sends no heal and climbs nothing. Under reduced motion the
 * climb stands at its top.
 */
export const BOON_STRIKE: ImpactArt = {
  life: (frame) => Math.max(HAND_STRIKE.life(frame), boonedOf(frame).length > 0 ? MEND_SECONDS : 0),
  paintGround() {
    // The strike and the climbs are all on the bodies.
  },
  paintAir(painter, frame) {
    HAND_STRIKE.paintAir(painter, frame);
    if (frame.age >= MEND_SECONDS) {
      return;
    }
    const t = frame.reducedMotion ? 1 : clamp01(frame.age / MEND_SECONDS);
    const fade = fadeOf(t, frame.reducedMotion);
    boonedOf(frame).forEach((hit, index) => {
      mend(painter, hit.at, hit.tall, t, seeded(frame.seed + 53 + index), fade);
    });
  },
  bounds: strikeBounds,
  casterBounds: strikeCasterBounds,
  hitBounds: (at) => union(strikeBounds(at.x, at.y, 0), pulseBounds(at.x, at.y, 0)),
};

// --- Spirit Rift ---

/** How far through its flash the rift is at `clock`, 0..1, or `undefined` with no flash playing. */
function flashOf(frame: GroundPulseFrame, clock: number): number | undefined {
  if (frame.reducedMotion) {
    return undefined;
  }
  let latest: number | undefined;
  for (const pulse of frame.pulses) {
    const age = clock - pulse;
    if (age >= 0 && age < FLASH_SECONDS) {
      latest = latest === undefined ? age / FLASH_SECONDS : Math.min(latest, age / FLASH_SECONDS);
    }
  }
  return latest;
}

/** The rift's centre. */
function riftAt(frame: GroundPulseFrame): Point {
  return { x: frame.x, y: frame.y };
}

/** How far round its cycle the rift's rising ash is; still under reduced motion. */
function riseOf(frame: GroundPulseFrame): number | undefined {
  return frame.reducedMotion ? undefined : (frame.clock - frame.startedAt) / RISE_SECONDS;
}

/**
 * Spirit Rift's area (#5647): the lens open in the ground for the area's
 * life with the reach ring round it (`paintGround`); at its one pulse the
 * lens flashes and throws its ash up (`paintBurst`), the shards being the
 * burst message's; once the area has gone, the flash's tail plays out and
 * the lens narrows to a hairline over an ash pile, then fades
 * (`paintAftermath`). With nobody adjacent the same: no message, no shard.
 * Under reduced motion the lens open with its ash still, no flash, and the
 * close in one step.
 */
export const SPIRIT_RIFT: GroundPulseArt = live({
  paintGround(painter, frame) {
    rift(painter, riftAt(frame), 1, seeded(frame.seed + 131), { rise: riseOf(frame) });
  },
  paintBurst(painter, frame) {
    const flash = flashOf(frame, frame.clock);
    if (flash !== undefined) {
      riftFlash(painter, riftAt(frame), flash, seeded(frame.seed + 137));
    }
  },
  paintAir() {
    // The shards are the burst message's: RIFT_SHARDS.
  },
  paintAftermath(painter, frame, alpha) {
    if (alpha <= 0) {
      return;
    }
    const p = riftAt(frame);
    const since = (1 - alpha) * RIFT_AFTERMATH;
    const gone = frame.clock - since;
    // What was left of the flash as the area went, played out before the lens narrows.
    const played = frame.pulses.filter((pulse) => pulse <= gone);
    const last = played.length > 0 ? Math.max(...played) : undefined;
    const tail =
      last === undefined || frame.reducedMotion ? 0 : Math.max(0, last + FLASH_SECONDS - gone);
    const shut = frame.reducedMotion ? 1 : clamp01((since - tail) / CLOSE_SECONDS);
    const fade = clamp01(alpha / 0.25);
    riftClose(painter, p, shut, seeded(frame.seed + 131), fade, riseOf(frame));
    const flash = flashOf(frame, frame.clock);
    if (flash !== undefined) {
      riftFlash(painter, p, flash, seeded(frame.seed + 137), fade);
    }
  },
  poolShare: () => 0.4,
  aftermathSeconds: RIFT_AFTERMATH,
  shake: { ms: 0, intensity: 0 },
  ownFire: false,
  bounds: riftBounds,
});

/**
 * Everything the rift paints round an area at `x`, `y`: its reach ring,
 * the burst's thrown ash, the pile; all held under the shortest body's
 * line over the lens.
 */
export function riftBounds(x: number, y: number, radius: number): Box {
  const side = Math.max(radius, RIFT_R, RIFT_LENS * 0.8 + DRIFT_REACH) + 1;
  return {
    left: x - side,
    top: y - Math.max(RIFT_UNDER + HEADROOM, Math.max(radius, RIFT_R) * 0.5 + 1),
    right: x + side,
    bottom: y + Math.max(radius, RIFT_R) * 0.5 + 2,
  };
}

/**
 * Spirit Rift's shards (#5647), the burst message's `impact`: from the
 * frame's `at`, the area centre and so the lens, board F's shard flying
 * flat out of it to each hit with damage, then standing in it, unlit.
 * Cracked Armor gets no mark: the worn look is the renderer's. The cast
 * message has no hit and draws nothing. Under reduced motion every shard
 * stands at once.
 */
export const RIFT_SHARDS: ImpactArt = {
  life: (frame) => (hurtOf(frame).length > 0 ? RIFT_SECONDS : 0),
  paintGround() {
    // The flights and the shards are in the air.
  },
  paintAir(painter, frame) {
    if (frame.age >= RIFT_SECONDS) {
      return;
    }
    const t = frame.reducedMotion ? 1 : clamp01(frame.age / RIFT_SECONDS);
    const fade = fadeOf(t, frame.reducedMotion);
    const foes = hitBodies(hurtOf(frame));
    riftShards(painter, frame.at, foes, t, seeded(frame.seed + 149), fade, frame.reducedMotion);
  },
  bounds: (x, y, radius) => {
    // Every foe hurt stands within the reach and its own radius of the lens.
    const reach = radius + ACTOR_RADIUS * 2;
    return union(
      riftBounds(x, y, radius),
      strikeBounds(x, y - reach, reach),
      strikeBounds(x, y + reach, reach),
    );
  },
  hitBounds: (at) => strikeBounds(at.x, at.y, 0),
};

// --- Ancestors' Rage ---

/** How far through the status life the worn ring is, 0..1; 0 with no end. */
function ringPhase(frame: OnBodyFrame): number {
  if (frame.startedAt === null || frame.endsAt === null || frame.endsAt <= frame.startedAt) {
    return 0;
  }
  return clamp01((frame.clock - frame.startedAt) / (frame.endsAt - frame.startedAt));
}

/** The worn ring's alpha at phase `t`: forming, whole, fading in its last beat. */
function ringAlpha(t: number, reducedMotion: boolean): number {
  if (reducedMotion) {
    return 1;
  }
  return (
    clamp01(t / RING_FORM) * (1 - (1 - RING_FADED) * clamp01((t - (1 - RING_FADE)) / RING_FADE))
  );
}

/**
 * Ancestors' Rage worn (#5647): the rage ring at the bearer's hem, unlit,
 * turning once over the status life from the frame's `startedAt` and
 * `endsAt`, forming as it goes on and fading in its last beat. The ring
 * and its back shards lie under the body, its front shards over it. The
 * same on a spirit, at the ghost's feet. Under reduced motion, one phase.
 */
export const RAGE_RING: OnBodyArt = {
  paintUnder(painter, frame) {
    const t = frame.reducedMotion ? 0 : ringPhase(frame);
    const alpha = ringAlpha(ringPhase(frame), frame.reducedMotion);
    rageRing(painter, frame.at, t, seeded(frame.seed + 151), { alpha, half: "back" });
  },
  paintOver(painter, frame) {
    const t = frame.reducedMotion ? 0 : ringPhase(frame);
    const alpha = ringAlpha(ringPhase(frame), frame.reducedMotion);
    const held = underBar(painter, frame.at, frame.tall);
    rageRing(held, frame.at, t, seeded(frame.seed + 151), { alpha, half: "front" });
  },
  bounds: (x, y) => ringBounds(x, y),
};

/** Everything the ring paints round a bearer whose feet are at `x`, `y`: its shards, lit tips and ash. */
export function ringBounds(x: number, y: number): Box {
  const side = RAGE_RX + RAGE_SHARD + CAST_CORE + 1;
  return {
    left: x - side,
    top: y + RAGE_DROP - DRIFT_REACH,
    right: x + side,
    bottom: y + RAGE_DROP + RAGE_RY + RAGE_SHARD + CAST_CORE + 1,
  };
}

/**
 * Ancestors' Rage's pulse (#5647), each pulse message's `impact`: at the
 * bearer (`frame.source`, the snapshot's join), the ring's ellipse and
 * the point each shard leaves it flash core, and board F's shard flies
 * flat from there into each foe hurt, then stands in it, unlit. With the
 * bearer not joined, the land only: a shard upright in each foe. The cast
 * message's `marked` hit has no damage and draws nothing; `caster` is
 * never read, the shards come from the bearer. Under reduced motion the
 * ring lit and the shards standing, no flight.
 */
export const RAGE_PULSE: ImpactArt = {
  life: (frame) => (hurtOf(frame).length > 0 ? PULSE_SECONDS : 0),
  paintGround() {
    // The ring's light and the shards are drawn over the bodies.
  },
  paintAir(painter, frame) {
    if (frame.age >= PULSE_SECONDS) {
      return;
    }
    const hurt = hurtOf(frame);
    if (hurt.length === 0) {
      return;
    }
    const t = frame.reducedMotion ? 0 : clamp01(frame.age / PULSE_SECONDS);
    const fade = fadeOf(t, frame.reducedMotion);
    if (frame.source !== undefined) {
      rageFlash(
        painter,
        frame.source,
        hurt.map((hit) => hit.at),
        t,
        fade,
      );
    }
    rageShards(
      painter,
      frame.source,
      hitBodies(hurt),
      t,
      seeded(frame.seed + 157),
      fade,
      frame.reducedMotion,
    );
  },
  bounds: strikeBounds,
  sourceBounds: (source) => ringBounds(source.x, source.y),
  hitBounds: (at) => strikeBounds(at.x, at.y, 0),
  bearerStatus: "ancestors-rage",
};

// --- Spirit Siphon ---

/** The spirits Spirit Siphon drained: its hits with Energy lost. */
function siphonedOf(frame: ImpactFrame): ImpactHit[] {
  return frame.hits.filter((hit) => hit.energyLost >= 1);
}

/**
 * Spirit Siphon (#5647): board D's take at the feet of each spirit it
 * drained, and, only when its caster gained (`energy`) and is still
 * drawn, the run from the spirit's chest on one straight line to the
 * caster's hand, the core point forming there. No hit: nothing. Under
 * reduced motion the take scattered and the line whole with its point.
 */
export const SPIRIT_SIPHON: ImpactArt = {
  life: (frame) => (siphonedOf(frame).length > 0 ? SIPHON_SECONDS : 0),
  paintGround() {
    // The take and the run stand off the ground.
  },
  paintAir(painter, frame) {
    if (frame.age >= SIPHON_SECONDS) {
      return;
    }
    const t = frame.reducedMotion ? 1 : clamp01(frame.age / SIPHON_SECONDS);
    const fade = fadeOf(t, frame.reducedMotion);
    const caster = frame.energy ? casterOf(frame) : undefined;
    siphonedOf(frame).forEach((hit, index) => {
      siphon(painter, hit, index === 0 ? caster : undefined, t, seeded(frame.seed + 163), fade);
    });
  },
  bounds: (x, y) => siphonBounds(x, y),
  casterBounds: siphonCasterBounds,
  hitBounds: (at) => siphonBounds(at.x, at.y),
  energyLossHits: true,
};

/** Everything the siphon paints at a spirit whose feet are at `x`, `y`: the take's scatter, the run's start at its chest. */
export function siphonBounds(x: number, y: number): Box {
  const side = ACTOR_RADIUS + DRIFT_REACH + RUN_REACH;
  return {
    left: x - side,
    top: y - TALLEST_BODY - HEADROOM - 1,
    right: x + side,
    bottom: y + DRIFT_REACH,
  };
}

/** What the siphon paints round its caster, from the frame's caster `hand` (#5403): the run's end and the point. */
export function siphonCasterBounds(hand: Point): Box {
  const side = ACTOR_RADIUS + RUN_REACH + CAST_CORE;
  return {
    left: hand.x - side,
    top: hand.y - TALLEST_BODY * (1 - CASTER_HAND) - HEADROOM - 1,
    right: hand.x + side,
    bottom: hand.y + TALLEST_BODY * (CASTER_HAND - CENTRE_AT) + side,
  };
}

export const SPIRIT_STRIKES_SIGNATURES: SignatureTable = {
  // Channeling board G, the hand strikes (#5646): the Ritualist throws the shard herself, the
  // release at the hand and the shard in the foe; Essence Strike's gather on Energy, Gaze from
  // Beyond's band on Blind. Spirit Burn's Burning is the renderer's; the other two have no payoff.
  "ritualist.spirit-burn": { cast: HAND_CAST, impact: HAND_STRIKE },
  "ritualist.essence-strike": { cast: HAND_CAST, impact: HAND_STRIKE },
  "ritualist.gaze-from-beyond": { cast: HAND_CAST, impact: HAND_STRIKE },
  "ritualist.channeled-strike": { cast: HAND_CAST, impact: HAND_STRIKE },
  "ritualist.wielders-strike": { cast: HAND_CAST, impact: HAND_STRIKE },
  // Channeling board G, past the foe (#5647): Boon's climb at each spirit it healed; the rift in the
  // ground, its shards out of the lens from the burst message; the rage ring at the bearer's hem,
  // its shards from the ring on each pulse; the siphon's take at a spirit and its run to the hand.
  "ritualist.spirit-boon-strike": { cast: HAND_CAST, impact: BOON_STRIKE },
  "ritualist.spirit-rift": { cast: HAND_CAST, groundPulse: SPIRIT_RIFT, impact: RIFT_SHARDS },
  "ritualist.ancestors-rage": { cast: HAND_CAST, onBody: RAGE_RING, impact: RAGE_PULSE },
  "ritualist.spirit-siphon": { cast: HAND_CAST, impact: SPIRIT_SIPHON },
  // Spawning Power board J, the signets and the lords (#5678).
  "ritualist.doom": { cast: HAND_CAST, impact: HAND_STRIKE },
};
