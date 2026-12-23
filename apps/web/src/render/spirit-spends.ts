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
import { PAYOUT_SECONDS, payoutBounds } from "./spirit-ashes.js";
import { take, takeRing } from "./spirit-ash-vocab.js";
import { EYES_AT, LAND_SECONDS } from "./spirit-bindings.js";
import {
  GATHER_SECONDS,
  gatherBounds,
  gatherCasterBounds,
  SHARDS_SECONDS,
  shardsBounds,
  SPIRIT_GATHER,
} from "./spirit-channel.js";
import { type ChannelBody, shardIn } from "./spirit-channel-vocab.js";
import { growthShard } from "./spirit-gift-vocab.js";
import { mend, underBar } from "./spirit-mend-vocab.js";
import { MEND_SECONDS, pulseBounds, TALLEST_BODY } from "./spirit-menders.js";
import { SPENT_SECONDS, spentReach, spentRing } from "./spirit-spend-vocab.js";
import { ashBand, ashDrift } from "./spirit-vocab.js";

/**
 * Spawning Power board J, the spent spirits (#5681, study #5670): the
 * spells that destroy a spirit to pay for something. A spirit spent is
 * board A's wind where it stood, the renderer's for any binding spirit
 * that leaves; the spell adds only **the spend** at `spent`, one per
 * message (the last spirit destroyed), and its payoff at the hits the
 * message names, each an earlier board's shape:
 *
 * - **the shard** (7F1's `shardIn`, unlit) in each foe it hurt, thrown
 *   from where the spirit stood, or from the stolen-from foe; 7I2's
 *   upright shard when that place is not known;
 * - **the band** (board A's `ashBand`) across the eyes of each foe Blinded;
 * - **the climb** (7C1's `mend`) on each body it healed;
 * - **the take** (7D1's `take` and `takeRing`) on the foe it stole from;
 * - **the gather** (7F1's `gather`) at her hand when it gave Energy.
 *
 * Each part keys on its own field and draws nothing when it is absent.
 * "How many" is never computed here: no spirit or creature is counted, and
 * no amount sizes anything. Nothing reaches a body's line.
 */

/** Where a spend's shards are thrown from: the spent spirit, or the foe the steal named. */
type ShardsFrom = "spent" | "targeted";

/** The parts a spending spell pays with, each keyed on its own field. */
interface SpendParts {
  /** Shards in each foe it hurt, and where they are thrown from. */
  readonly shards?: ShardsFrom;
  /** The band across the eyes of each foe it Blinded. */
  readonly band?: true;
  /** The climb on each body it healed. */
  readonly climbs?: true;
  /** The take on the foe it stole from. */
  readonly take?: true;
  /** The gather at her hand when it gave Energy. */
  readonly gather?: true;
}

/** The share of a look at its end over which it fades. */
const FADE = 0.2;
const UP = { x: 0, y: -1 };

function union(...boxes: Box[]): Box {
  return {
    left: Math.min(...boxes.map((box) => box.left)),
    top: Math.min(...boxes.map((box) => box.top)),
    right: Math.max(...boxes.map((box) => box.right)),
    bottom: Math.max(...boxes.map((box) => box.bottom)),
  };
}

/** How far a look is, 0..1, over `seconds`: whole under reduced motion. */
function progress(frame: ImpactFrame, seconds: number): number {
  return frame.reducedMotion ? 1 : clamp01(frame.age / seconds);
}

function fadeOf(t: number, reducedMotion: boolean): number {
  return reducedMotion ? 1 : 1 - clamp01((t - (1 - FADE)) / FADE);
}

function bodyOf(hit: ImpactHit): ChannelBody {
  return { at: hit.at, tall: hit.tall, radius: ACTOR_RADIUS };
}

/** The foe a steal named and hurt, never a marked one. */
function takenOf(frame: ImpactFrame): ImpactHit | undefined {
  return frame.hits.find((hit) => !hit.marked && hit.targeted && hit.damage >= 1);
}

/** The hits that take a shard: every hurt one, but the foe a take is drawn on. */
function shardedOf(frame: ImpactFrame, parts: SpendParts): ImpactHit[] {
  if (parts.shards === undefined) {
    return [];
  }
  const taken = parts.take === true ? takenOf(frame) : undefined;
  return frame.hits.filter((hit) => !hit.marked && hit.damage >= 1 && hit !== taken);
}

function blindedOf(frame: ImpactFrame, parts: SpendParts): ImpactHit[] {
  return parts.band === true
    ? frame.hits.filter((hit) => !hit.marked && hit.applied.includes("blind"))
    : [];
}

function healedOf(frame: ImpactFrame, parts: SpendParts): ImpactHit[] {
  return parts.climbs === true ? frame.hits.filter((hit) => !hit.marked && hit.healed >= 1) : [];
}

/** Where a spend's shards are thrown from on `frame`; `undefined` stands them upright. */
function shardOrigin(frame: ImpactFrame, from: ShardsFrom | undefined): Point | undefined {
  return from === "spent" ? frame.spent : takenOf(frame)?.at;
}

/** How long a spending spell's art plays on `frame`: its longest part that has something to draw. */
function lifeOf(frame: ImpactFrame, parts: SpendParts): number {
  return Math.max(
    frame.spent === undefined ? 0 : SPENT_SECONDS,
    shardedOf(frame, parts).length > 0 ? SHARDS_SECONDS : 0,
    blindedOf(frame, parts).length > 0 ? LAND_SECONDS : 0,
    healedOf(frame, parts).length > 0 ? MEND_SECONDS : 0,
    parts.take === true && takenOf(frame) !== undefined ? PAYOUT_SECONDS : 0,
    parts.gather === true && SPIRIT_GATHER.life(frame) > 0 ? GATHER_SECONDS : 0,
  );
}

/** The spend at `spent`, on both painters, over `SPENT_SECONDS`; under reduced motion the ring at its last radius, no flash. */
function paintSpend(
  ground: SignaturePainter | undefined,
  air: SignaturePainter | undefined,
  frame: ImpactFrame,
): void {
  if (frame.spent === undefined || frame.age >= SPENT_SECONDS) {
    return;
  }
  spentRing(ground, air, frame.spent, progress(frame, SPENT_SECONDS), seeded(frame.seed + 151));
}

function paintShards(painter: SignaturePainter, frame: ImpactFrame, parts: SpendParts): void {
  if (frame.age >= SHARDS_SECONDS) {
    return;
  }
  const alpha = fadeOf(progress(frame, SHARDS_SECONDS), frame.reducedMotion);
  const from = shardOrigin(frame, parts.shards);
  shardedOf(frame, parts).forEach((hit, index) => {
    const rnd = seeded(frame.seed + 157 + index);
    if (from === undefined) {
      growthShard(painter, bodyOf(hit), rnd, alpha);
    } else {
      shardIn(painter, bodyOf(hit), from, rnd, { lit: false, alpha });
    }
  });
}

/** Shadowsong's band across each Blinded foe's eyes, easing in over the first 0.3 of the land, with its drift. */
function paintBands(painter: SignaturePainter, frame: ImpactFrame, parts: SpendParts): void {
  if (frame.age >= LAND_SECONDS) {
    return;
  }
  const k = progress(frame, LAND_SECONDS);
  const fade = frame.reducedMotion ? 1 : 1 - clamp01((k - 0.7) / 0.3);
  blindedOf(frame, parts).forEach((hit, index) => {
    const held = underBar(painter, hit.at, hit.tall);
    const eyes = { x: hit.at.x, y: hit.at.y - hit.tall * EYES_AT };
    ashBand(held, eyes, frame.reducedMotion ? 1 : easeOut(clamp01(k / 0.3)), fade);
    if (!frame.reducedMotion) {
      ashDrift(held, eyes, 4, UP, k * 0.6, seeded(frame.seed + 163 + index), 0.7 * fade);
    }
  });
}

function paintClimbs(painter: SignaturePainter, frame: ImpactFrame, parts: SpendParts): void {
  if (frame.age >= MEND_SECONDS) {
    return;
  }
  const t = progress(frame, MEND_SECONDS);
  const alpha = fadeOf(t, frame.reducedMotion);
  healedOf(frame, parts).forEach((hit, index) => {
    mend(painter, hit.at, hit.tall, t, seeded(frame.seed + 167 + index), alpha);
  });
}

/** The take on the foe the steal named, `ground` its ring, `air` its scatter, over 7D1's payout. */
function paintTake(
  ground: SignaturePainter | undefined,
  air: SignaturePainter | undefined,
  frame: ImpactFrame,
): void {
  const taken = takenOf(frame);
  if (taken === undefined || frame.age >= PAYOUT_SECONDS) {
    return;
  }
  const t = progress(frame, PAYOUT_SECONDS);
  const alpha = fadeOf(t, frame.reducedMotion);
  if (ground !== undefined) {
    takeRing(underBar(ground, taken.at, taken.tall), taken.at, t, alpha);
  }
  if (air !== undefined) {
    take(underBar(air, taken.at, taken.tall), taken.at, t, seeded(frame.seed + 173), alpha);
  }
}

/** Everything a spend's payoff paints on a body at `x`, `y`: a shard, a band, a climb or a take, on the tallest body. */
export function spendHitBounds(x: number, y: number, radius: number): Box {
  return union(
    shardsBounds(undefined, {
      at: { x, y },
      tall: TALLEST_BODY,
      radius: Math.max(radius, ACTOR_RADIUS),
    }),
    pulseBounds(x, y, radius),
    payoutBounds(x, y),
  );
}

/** Everything the spend paints round the feet the spirit stood on. */
export function spentBounds(spent: Point): Box {
  return {
    left: spent.x - spentReach.side,
    top: spent.y - spentReach.up,
    right: spent.x + spentReach.side,
    bottom: spent.y + spentReach.down,
  };
}

/** A spending spell's art, from the parts it pays with: one spend at `spent`, and each part at its hits. */
function spendImpact(parts: SpendParts): ImpactArt {
  const art: ImpactArt = {
    life: (frame) => lifeOf(frame, parts),
    paintGround(painter, frame) {
      paintSpend(painter, undefined, frame);
      if (parts.take === true) {
        paintTake(painter, undefined, frame);
      }
    },
    paintAir(painter, frame) {
      paintSpend(undefined, painter, frame);
      paintShards(painter, frame, parts);
      paintBands(painter, frame, parts);
      paintClimbs(painter, frame, parts);
      if (parts.take === true) {
        paintTake(undefined, painter, frame);
      }
      if (parts.gather === true) {
        SPIRIT_GATHER.paintAir(painter, frame);
      }
    },
    bounds: (x, y, radius) =>
      parts.gather === true
        ? union(spendHitBounds(x, y, radius), gatherBounds(x, y, radius))
        : spendHitBounds(x, y, radius),
    spentBounds,
    hitBounds: (at) => spendHitBounds(at.x, at.y, 0),
  };
  return parts.gather === true ? { ...art, casterBounds: gatherCasterBounds } : art;
}

/**
 * Rupture Soul (#5681, study row 1): a shard in each foe it hurt, thrown
 * from where the spirit stood (upright when that is not known), the band
 * across each one it Blinded, and the spend. No foe near: no hit, and the
 * wind alone says the spirit went.
 */
export const RUPTURE_SOUL = spendImpact({ shards: "spent", band: true });

/**
 * Spirit to Flesh (#5681, row 2): the climb on each body it healed, hers,
 * each ally's and any other allied spirit's in the area, and the spend at
 * the touched spirit. No ring: the climbs say who the area reached.
 */
export const SPIRIT_TO_FLESH = spendImpact({ climbs: true });

/**
 * Feast of Souls (#5681, row 3): the climb on each party member it healed,
 * wherever they stand, and one spend at the last spirit destroyed. Nothing
 * joins a heal to a spirit. At her when no one was healed.
 */
export const FEAST_OF_SOULS = spendImpact({ climbs: true });

/**
 * Reclaim Essence (#5681, row 4): 7F1's gather at her hand only when it
 * gave Energy, and one spend at the last of her spirits, which can stand
 * across the map. No spirit: nothing.
 */
export const RECLAIM_ESSENCE = spendImpact({ gather: true });

/**
 * Consume Soul (#5681, row 5): the take on the foe it stole from, the climb
 * on her if it healed her, and a shard in each other foe it hurt (the
 * foe's creatures), thrown from the stolen-from foe, or upright when no hit
 * was named. Never a line from the foe to her.
 */
export const CONSUME_SOUL = spendImpact({ shards: "targeted", climbs: true, take: true });
