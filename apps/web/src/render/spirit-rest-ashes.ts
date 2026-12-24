import { ACTOR_RADIUS } from "./arena-snapshot.js";
import { seeded } from "./dark-strikes.js";
import type { Box } from "./graphics-cull.js";
import { CASTER_HAND, clamp01, easeOut } from "./signature-kit.js";
import type {
  ImpactArt,
  ImpactFrame,
  ImpactHit,
  Point,
  SignatureTable,
  SkillSignature,
} from "./skill-signatures.js";
import type { AshKind } from "./spirit-ash-vocab.js";
import { ashItem, payoutBounds } from "./spirit-ashes.js";
import {
  gatherBounds,
  gatherCasterBounds,
  SHARDS_SECONDS,
  SPIRIT_GATHER,
} from "./spirit-channel.js";
import { SHARD_LEN, SHARD_W, shardIn } from "./spirit-channel-vocab.js";
import { price, priceRing } from "./spirit-heal-vocab.js";
import { HAND_CAST, HEAL_SECONDS, healCasterBounds } from "./spirit-heals.js";
import { HEADROOM, underBar } from "./spirit-mend-vocab.js";
import { TALLEST_BODY } from "./spirit-menders.js";
import { DRIFT_REACH, pin, pinStake } from "./spirit-vocab.js";

/**
 * Channeling, the ashes and the offering (#5661, ADR-0070), Ritualist
 * slice 7H2 of #5273 (docs/art/5273-spirit-rest-study.md, rows 4, 5, 6 and
 * 8). Board H invents nothing:
 *
 * - **The three items** (Grasping Was Kuurong, Cruel Was Daoshen,
 *   Destructive Was Glaive) are 7D1's `ashItem` with three new lids: the
 *   cast, the urn held and the plain unlit drop are 7D1's. The lit drop is
 *   cut: there is no `paid` flag, and lighting the end off the payout would
 *   join two messages by time.
 * - **The payout** is the drop message's own impact (`ASH_PAYOUT`): 7F1's
 *   shard standing in each foe it hurt, pointing away from the holder's
 *   pinned feet, and board A's pin driven in at each foe it knocked down.
 *   Nothing at the holder, between, or round the radius.
 * - **The offering** (`OFFERING`, at the caster): 7F1's gather on `energy`
 *   and 7E1's price on `casterPaid`, each on its own field. The price
 *   missing is the read for "a spirit was near"; no spirit is lit.
 *
 * No amount drives any look, and nothing reaches a body's line.
 */

/** How long the payout's shards and pins stand, s: 7F1's shards. */
export const ASH_PAYOUT_SECONDS = SHARDS_SECONDS;
/** How long the offering's price scatters, s: 7E1's land. */
export const PRICE_SECONDS = HEAL_SECONDS;
/** The share of the payout over which a pin drives in: Wanderlust's. */
const PIN_DRIVE = 0.25;
/** The share of a look at its end over which it fades. */
const FADE = 0.2;
/** How far under a hit's feet a pin's stake and its shadow reach, px. */
const PIN_BELOW = pinStake({ x: 0, y: 0 }, ACTOR_RADIUS).y + 1.4;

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

// --- The payout ------------------------------------------------------------------------

/** Whether `hit` is paid: hurt or knocked by the drop, never the cast's own mark. */
export function paidHit(hit: ImpactHit): boolean {
  return !hit.marked && (hit.damage >= 1 || hit.knocked);
}

/** Where the payout is, 0..1; a reduced-motion still stands at its last frame. */
function payoutAt(frame: ImpactFrame): number {
  return frame.reducedMotion ? 1 : clamp01(frame.age / ASH_PAYOUT_SECONDS);
}

/** Where a shard is thrown from: the holder's feet pinned on the first frame, or straight under. */
function thrownFrom(frame: ImpactFrame, hit: ImpactHit): Point {
  return frame.shoutedFrom?.at ?? { x: hit.at.x, y: hit.at.y + 100 };
}

/**
 * The drop's payout (#5661), the shared impact of the three items: at each
 * hit that is not `marked`, 7F1's unlit shard standing in it on `damage`,
 * and board A's pin at its feet on `knocked`, the stake driving in over
 * its first quarter. Each keys on its own field. The same for any amount.
 * Under reduced motion every shard and pin stands from the first frame.
 */
export const ASH_PAYOUT: ImpactArt = {
  life: (frame) => (frame.hits.some(paidHit) ? ASH_PAYOUT_SECONDS : 0),
  paintGround(painter, frame) {
    if (frame.age >= ASH_PAYOUT_SECONDS) {
      return;
    }
    const t = payoutAt(frame);
    const high = frame.reducedMotion ? 1 : easeOut(clamp01(t / PIN_DRIVE));
    for (const hit of frame.hits) {
      if (!hit.marked && hit.knocked) {
        pin(
          underBar(painter, hit.at, hit.tall),
          hit.at,
          ACTOR_RADIUS,
          high,
          fadeOf(t, frame.reducedMotion),
        );
      }
    }
  },
  paintAir(painter, frame) {
    if (frame.age >= ASH_PAYOUT_SECONDS) {
      return;
    }
    const alpha = fadeOf(payoutAt(frame), frame.reducedMotion);
    frame.hits.forEach((hit, index) => {
      if (!hit.marked && hit.damage >= 1) {
        shardIn(
          painter,
          { at: hit.at, tall: hit.tall, radius: ACTOR_RADIUS },
          thrownFrom(frame, hit),
          seeded(frame.seed + 89 + index),
          { lit: false, alpha },
        );
      }
    });
  },
  bounds: payoutBoundsOf,
  hitBounds: (at) => payoutBoundsOf(at.x, at.y, 0),
};

/** Everything the payout paints on a foe at `x`, `y`: its shard and puff, its pin, on the tallest body. */
export function payoutBoundsOf(x: number, y: number, radius: number): Box {
  const r = Math.max(radius, ACTOR_RADIUS);
  const side = r + SHARD_LEN + SHARD_W + DRIFT_REACH;
  return {
    left: x - side,
    top: y - TALLEST_BODY - HEADROOM - 1,
    right: x + side,
    bottom: y + Math.max(r + SHARD_LEN + SHARD_W + 2, PIN_BELOW),
  };
}

// --- The offering -----------------------------------------------------------------------

interface Caster {
  readonly feet: Point;
  readonly tall: number;
}

/** The caster on the frame, its height read off its hand; `undefined` once it has gone. */
function casterOf(frame: ImpactFrame): Caster | undefined {
  if (frame.caster === undefined || frame.casterFeet === undefined) {
    return undefined;
  }
  const tall = Math.max(8, frame.casterFeet.y - frame.caster.y) / CASTER_HAND;
  return { feet: frame.casterFeet, tall };
}

/** Where the price is, 0..1; a reduced-motion still stands scattered. */
function priceAt(frame: ImpactFrame): number {
  return frame.reducedMotion ? 1 : clamp01(frame.age / PRICE_SECONDS);
}

/**
 * Offering of Spirit's land (#5661), at the caster: 7F1's gather closing
 * on the reaching hand only on `energy` (Signet of Spirits' beat, its
 * art unchanged), and 7E1's price at the hem only on `casterPaid > 0`,
 * three flakes leaning along her pinned facing. Each on its own field: a
 * spirit near is the gather alone, full Energy and a spirit near is the
 * cast alone. Never sized by the price. Under reduced motion the gather
 * closed on the hand and the price scattered.
 */
export const OFFERING: ImpactArt = {
  life(frame) {
    if (casterOf(frame) === undefined) {
      return 0;
    }
    return Math.max(SPIRIT_GATHER.life(frame), frame.casterPaid > 0 ? PRICE_SECONDS : 0);
  },
  paintGround(painter, frame) {
    const caster = casterOf(frame);
    if (caster === undefined || frame.casterPaid <= 0 || frame.age >= PRICE_SECONDS) {
      return;
    }
    const t = priceAt(frame);
    priceRing(painter, caster.feet, t, fadeOf(t, frame.reducedMotion));
  },
  paintAir(painter, frame) {
    const caster = casterOf(frame);
    if (caster === undefined) {
      return;
    }
    SPIRIT_GATHER.paintAir(painter, frame);
    if (frame.casterPaid <= 0 || frame.age >= PRICE_SECONDS) {
      return;
    }
    const t = priceAt(frame);
    const d = frame.shoutedFrom?.facing ?? { x: 1, y: 0 };
    price(
      painter,
      caster.feet,
      caster.tall,
      d,
      t,
      seeded(frame.seed + 97),
      fadeOf(t, frame.reducedMotion),
    );
  },
  bounds: (x, y, radius) => union(gatherBounds(x, y, radius), payoutBounds(x, y)),
  casterBounds: (hand) => union(gatherCasterBounds(hand), healCasterBounds(hand)),
};

// --- The three items, whole -------------------------------------------------------------

/** Board H's three items, by the name on the urn. */
export type RestItem = Extract<AshKind, "kuurong" | "daoshen" | "glaive">;

/** An item of board H (#5661): 7D1's cast, urn held and unlit drop, with its own lid; the payout on its drop message. */
export function restItem(kind: RestItem): SkillSignature {
  return { ...ashItem(kind), impact: ASH_PAYOUT };
}

/** Offering of Spirit: 7E1's hand cast, and the gather and the price at the caster. */
export const OFFERING_OF_SPIRIT: SkillSignature = { cast: HAND_CAST, impact: OFFERING };

export const SPIRIT_REST_ASHES_SIGNATURES: SignatureTable = {
  // Channeling board H, the ashes and the offering (#5661): the mallet, the crescent and the blade on
  // board D's urn, its cast, hold and unlit drop; the drop message's shard in each foe hurt and board
  // A's pin at each foe knocked. Offering's gather on Energy and its price on the Health it paid.
  "ritualist.grasping-was-kuurong": restItem("kuurong"),
  "ritualist.cruel-was-daoshen": restItem("daoshen"),
  "ritualist.destructive-was-glaive": restItem("glaive"),
  "ritualist.offering-of-spirit": OFFERING_OF_SPIRIT,
};
