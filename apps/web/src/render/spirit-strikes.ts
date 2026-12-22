import { ACTOR_RADIUS } from "./arena-snapshot.js";
import { seeded } from "./dark-strikes.js";
import { clamp01, easeOut } from "./fire-signatures.js";
import type { Box } from "./graphics-cull.js";
import type {
  ImpactArt,
  ImpactFrame,
  ImpactHit,
  Point,
  SignaturePainter,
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
import { HEADROOM, lineOf, underBar } from "./spirit-mend-vocab.js";
import { TALLEST_BODY } from "./spirit-menders.js";
import { driftUnder, handStrike, RELEASE_CEIL, RELEASE_LEN } from "./spirit-strike-vocab.js";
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
 */

/** How long a hand strike plays, s: the shard's stand and the release's thinning, the gather's beat. */
export const STRIKE_SECONDS = GATHER_SECONDS;
/** The share of a look at its end over which it fades. */
const FADE = 0.2;
/** Where the scene puts a caster's hand, a share of its height over its feet (`arena-scene.ts`). */
const CASTER_HAND = 0.75;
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
