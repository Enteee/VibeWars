import { ACTOR_RADIUS } from "./arena-snapshot.js";
import { seeded } from "./dark-strikes.js";
import type { Box } from "./graphics-cull.js";
import { CASTER_HAND, clamp01, easeOut } from "./signature-kit.js";
import type {
  CastArt,
  ImpactArt,
  ImpactFrame,
  ImpactHit,
  OnBodyArt,
  Point,
  SignaturePainter,
  SignatureTable,
} from "./skill-signatures.js";
import { PAYOUT_SECONDS, ashItem, payoutBounds } from "./spirit-ashes.js";
import { take, takeRing } from "./spirit-ash-vocab.js";
import { BIND_END_SECONDS, bindLinks, EYES_AT, LAND_SECONDS } from "./spirit-bindings.js";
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
import { castHand, price, priceRing } from "./spirit-heal-vocab.js";
import { HAND_CAST, healCasterBounds } from "./spirit-heals.js";
import { mend, underBar } from "./spirit-mend-vocab.js";
import { MEND_SECONDS, pulseBounds, TALLEST_BODY } from "./spirit-menders.js";
import {
  BIND_SHORT,
  BIND_STEP,
  bindLay,
  bindStake,
  bindTo,
  boundAt,
  FLASH_UP,
  layLinkAt,
  looseLink,
  lordEnd,
  lordForm,
  lordOf,
  lordTell,
  SPENT_SECONDS,
  spentReach,
  spentRing,
} from "./spirit-spend-vocab.js";
import { ashBand, ashDrift, dir, DRIFT_REACH, STAKE_TALL } from "./spirit-vocab.js";
import { BAR_OVER, barLine, underLine } from "./spirit-weapon-vocab.js";
import { SETTLE_LIT_SECONDS, SETTLE_SECONDS, SHED_SECONDS, settleOf } from "./spirit-weapons.js";
import { CASTER_TALL } from "./steel-vocab.js";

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

// --- Spawning Power board J, the signets and the lords (#5678) ----------------------

/** How long the chain to a spirit and a lord's price play, s. */
export const TAKEN_SECONDS = 0.6;
/** How far round the spirit's feet the stake, the flash and the chain's last links reach, px. */
const TAKEN_REACH = BIND_SHORT + 2 * BIND_STEP + 4;
/** How far round a lord-tell wearer the forming, the laid end and the loose links' drift reach, px. */
const LORD_REACH = 30 + DRIFT_REACH;

/** The caster on the frame, its height read off its hand, as 7E1 reads it; `undefined` once gone. */
function casterOf(frame: ImpactFrame): { feet: Point; tall: number } | undefined {
  if (frame.caster === undefined || frame.casterFeet === undefined) {
    return undefined;
  }
  return {
    feet: frame.casterFeet,
    tall: Math.max(8, frame.casterFeet.y - frame.caster.y) / CASTER_HAND,
  };
}

/**
 * `painter` with each point near one end of a chain held under that end's
 * body line: within `TAKEN_REACH` of the hand `hand` under `handTop`, of the
 * spirit's end `end` under `endTop`. The middle runs free between them.
 */
function heldAtEnds(
  painter: SignaturePainter,
  hand: Point,
  handTop: number,
  end: Point,
  endTop: number,
): SignaturePainter {
  const topOf = (p: Point): number =>
    Math.hypot(p.x - hand.x, p.y - hand.y) <= TAKEN_REACH
      ? handTop
      : Math.hypot(p.x - end.x, p.y - end.y) <= TAKEN_REACH
        ? endTop
        : -Infinity;
  const hold = (p: Point): Point => ({ x: p.x, y: Math.max(p.y, topOf(p)) });
  return {
    fillStyle: (colour, alpha) => painter.fillStyle(colour, alpha),
    lineStyle: (width, colour, alpha) => painter.lineStyle(width, colour, alpha),
    fillCircle: (x, y, r) => painter.fillCircle(x, Math.max(y, topOf({ x, y }) + r), r),
    strokeCircle: (x, y, r) => painter.strokeCircle(x, Math.max(y, topOf({ x, y }) + r), r),
    fillPoints: (points, close) => painter.fillPoints(points.map(hold), close),
    strokePoints: (points, close) => painter.strokePoints(points.map(hold), close),
    fillTriangle: (x0, y0, x1, y1, x2, y2) => {
      const [a, b, c] = [hold({ x: x0, y: y0 }), hold({ x: x1, y: y1 }), hold({ x: x2, y: y2 })];
      painter.fillTriangle(a.x, a.y, b.x, b.y, c.x, c.y);
    },
    lineBetween: (x0, y0, x1, y1) => {
      const [a, b] = [hold({ x: x0, y: y0 }), hold({ x: x1, y: y1 })];
      painter.lineBetween(a.x, a.y, b.x, b.y);
    },
  };
}

/** The spirit Signet of Binding took: the hit it was cast on. */
function takenSpiritOf(frame: ImpactFrame): ImpactHit | undefined {
  return frame.hits.find((hit) => hit.targeted && !hit.marked);
}

/**
 * Signet of Binding's lay (#5678, study row 8): the chain laid link by link
 * from her hand along her facing, sagging, ash rising off the hand. Let
 * go, nothing: the land is the impact's, so no stake is ever driven at an
 * empty spot. Stopped, the laid links drop loose where they were and the
 * hand's ash drifts off. Under reduced motion the cast bar carries it.
 */
export const SPIRIT_TAKE_CAST: CastArt = {
  paintGround(painter, frame) {
    const { beat } = frame;
    if (frame.reducedMotion || beat.phase !== "stopped" || beat.since >= BIND_END_SECONDS) {
      return;
    }
    const fade = 1 - clamp01(beat.since / BIND_END_SECONDS);
    const hand = castHand(frame.feet, CASTER_TALL, frame.facing);
    const rnd = seeded(frame.seed + 179);
    for (let index = 0; index < bindLinks(frame); index += 1) {
      looseLink(painter, layLinkAt(hand, frame.facing, index), rnd, 0.8 * fade);
    }
  },
  paintAir(painter, frame) {
    const { beat } = frame;
    const hand = castHand(frame.feet, CASTER_TALL, frame.facing);
    const held = underLine(painter, barLine(frame.feet, CASTER_TALL));
    const rnd = seeded(frame.seed + 181);
    if (beat.phase === "stopped") {
      if (!frame.reducedMotion && beat.since < BIND_END_SECONDS) {
        const k = clamp01(beat.since / BIND_END_SECONDS);
        ashDrift(held, hand, 4, UP, 0.7, rnd, 0.6 * (1 - k));
      }
      return;
    }
    if (beat.phase === "released" || frame.reducedMotion) {
      return;
    }
    bindLay(held, hand, frame.facing, bindLinks(frame), clamp01(beat.progress), rnd, false);
  },
};

/**
 * Signet of Binding's land (#5678, row 8): on the spirit it took, the chain
 * snapped taut from her hand to its feet, the core on the last link, and a
 * stake driven there; the price at her hem only when she paid. The spirit's
 * new side is the renderer's team colour. She gone: the stake alone. A
 * failed signet sends no `skill-used`, so no hit and nothing plays.
 */
export const SPIRIT_TAKEN: ImpactArt = {
  life: (frame) => (takenSpiritOf(frame) === undefined ? 0 : TAKEN_SECONDS),
  paintGround(painter, frame) {
    const spirit = takenSpiritOf(frame);
    if (spirit === undefined || frame.age >= TAKEN_SECONDS) {
      return;
    }
    const t = progress(frame, TAKEN_SECONDS);
    const alpha = fadeOf(t, frame.reducedMotion);
    const caster = casterOf(frame);
    if (caster === undefined) {
      bindStake(painter, spirit.at, alpha);
      return;
    }
    bindStake(painter, boundAt(caster.feet, spirit.at), alpha);
    if (frame.casterPaid > 0) {
      priceRing(painter, caster.feet, t, alpha);
    }
  },
  paintAir(painter, frame) {
    const spirit = takenSpiritOf(frame);
    const caster = casterOf(frame);
    if (spirit === undefined || caster === undefined || frame.age >= TAKEN_SECONDS) {
      return;
    }
    const t = progress(frame, TAKEN_SECONDS);
    const d = dir(caster.feet, spirit.at);
    const hand = castHand(caster.feet, caster.tall, d);
    const end = boundAt(caster.feet, spirit.at);
    const held = heldAtEnds(
      painter,
      hand,
      barLine(caster.feet, caster.tall),
      end,
      barLine(spirit.at, spirit.tall),
    );
    // The chain and its flash fade over the land; reduced motion holds them whole.
    bindTo(held, hand, end, frame.reducedMotion ? 1 : 1 - t);
    if (frame.casterPaid > 0) {
      const alpha = fadeOf(t, frame.reducedMotion);
      price(painter, caster.feet, caster.tall, d, t, seeded(frame.seed + 191), alpha);
    }
  },
  bounds: (x, y) => ({
    left: x - TAKEN_REACH,
    top: y - Math.max(STAKE_TALL, FLASH_UP + 3.2) - TAKEN_REACH,
    right: x + TAKEN_REACH,
    bottom: y + TAKEN_REACH,
  }),
  casterBounds: (hand) => healCasterBounds(hand),
  emptyTarget: true,
};

/**
 * Ritual Lord's price (#5678, row 11): 7E1's price at her hem when she
 * paid, and nothing on her `marked` hit: the lead is the status's. Its end,
 * a message holding only `status-expired`, pays nothing and plays nothing.
 */
export const LORD_PRICE: ImpactArt = {
  life: (frame) => (frame.casterPaid > 0 && casterOf(frame) !== undefined ? TAKEN_SECONDS : 0),
  paintGround(painter, frame) {
    const caster = casterOf(frame);
    if (caster === undefined || frame.casterPaid <= 0 || frame.age >= TAKEN_SECONDS) {
      return;
    }
    const t = progress(frame, TAKEN_SECONDS);
    priceRing(painter, caster.feet, t, fadeOf(t, frame.reducedMotion));
  },
  paintAir(painter, frame) {
    const caster = casterOf(frame);
    const facing = frame.shoutedFrom?.facing;
    if (
      caster === undefined ||
      facing === undefined ||
      frame.casterPaid <= 0 ||
      frame.age >= TAKEN_SECONDS
    ) {
      return;
    }
    const t = progress(frame, TAKEN_SECONDS);
    const alpha = fadeOf(t, frame.reducedMotion);
    price(painter, caster.feet, caster.tall, facing, t, seeded(frame.seed + 193), alpha);
  },
  // Her feet are the marked hit: the price round them, as round her hand.
  bounds: (x, y) => healCasterBounds({ x, y }),
  casterBounds: (hand) => healCasterBounds(hand),
};

/**
 * Ritual Lord's lead and Soul Twisting's twist (#5678, rows 11 and 12),
 * told apart by `statusId`: iron at the casting hand for the status's life,
 * never a shell, nothing on the ground. It condenses over the settle, lit
 * for its last part; it ends laid (lit) when a use spent it, any use
 * (Ritual Lord's end always names its own id), dropped when it ran out.
 */
export const LORD_WORN: OnBodyArt = {
  paintUnder() {
    // Nothing on the ground while worn.
  },
  paintOver(painter, frame) {
    const lord = lordOf(frame.statusId);
    if (lord === undefined) {
      return;
    }
    const k = settleOf(frame);
    if (k === undefined) {
      lordTell(painter, lord, frame.at, frame.tall, frame.facing, { alpha: 1, lit: false });
      return;
    }
    const lit = k >= 1 - SETTLE_LIT_SECONDS / SETTLE_SECONDS;
    if (frame.reducedMotion) {
      // A still: the tell at the hand the frame it lands, the lit frame kept.
      lordTell(painter, lord, frame.at, frame.tall, frame.facing, { alpha: 1, lit });
      return;
    }
    const rnd = seeded(frame.seed + 197);
    lordForm(painter, lord, frame.at, frame.tall, frame.facing, k, lit, rnd);
  },
  bounds(x, y, tall, radius) {
    const reach = Math.max(radius, ACTOR_RADIUS) + LORD_REACH;
    return { left: x - reach, top: y - tall - BAR_OVER, right: x + reach, bottom: y + reach };
  },
  end: {
    seconds: SHED_SECONDS,
    paint(painter, frame, t) {
      const lord = lordOf(frame.statusId);
      if (lord === undefined) {
        return;
      }
      lordEnd(painter, lord, frame.at, frame.tall, frame.facing, {
        k: t,
        laid: frame.spentBy !== null,
        still: frame.reducedMotion,
        rnd: seeded(frame.seed + 199),
      });
    },
  },
};

// --- The last ashes (#5679) -----------------------------------------------------------

/** Whether `frame` is Lee Sa's drop: Energy to the holder and nobody hit, never the cast's `marked` hit. */
function leeSaDropped(frame: ImpactFrame): boolean {
  return frame.energy && frame.hits.length === 0;
}

/**
 * Energetic Was Lee Sa's drop (#5679, study row 9): 7F1's gather at the
 * holder's hand on the drop message's own Energy, played at the holder by
 * `energyOnly`. The urn's tip is the status's end, 7D1's, unlit, and never
 * joined to this. At full Energy no message comes and the tip plays alone.
 */
export const LEE_SA_DROP: ImpactArt = {
  life: (frame) => (leeSaDropped(frame) ? SPIRIT_GATHER.life(frame) : 0),
  paintGround() {
    // The gather is all in the air, round the holder.
  },
  paintAir(painter, frame) {
    if (leeSaDropped(frame)) {
      SPIRIT_GATHER.paintAir(painter, frame);
    }
  },
  bounds: gatherBounds,
  casterBounds: gatherCasterBounds,
  energyOnly: true,
};

export const SPIRIT_SPENDS_SIGNATURES: SignatureTable = {
  // Spawning Power board J, the spent spirits (#5681): board E's hand cast, then one spend at the
  // spirit the message destroyed last, level and out under its wind, and each payoff at its hits:
  // Rupture's shards thrown from the spend and its band, the climbs, Consume's take, Reclaim's gather.
  "ritualist.rupture-soul": { cast: HAND_CAST, impact: RUPTURE_SOUL },
  "ritualist.spirit-to-flesh": { cast: HAND_CAST, impact: SPIRIT_TO_FLESH },
  "ritualist.feast-of-souls": { cast: HAND_CAST, impact: FEAST_OF_SOULS },
  "ritualist.reclaim-essence": { cast: HAND_CAST, impact: RECLAIM_ESSENCE },
  "ritualist.consume-soul": { cast: HAND_CAST, impact: CONSUME_SOUL },
  // Spawning Power board J, the signets and the lords (#5678): Creation's gather on Energy; Binding's
  // lay, then the chain snapped taut to the spirit it took, a stake at its feet, and the price;
  // Doom's plain strike; the lords' iron at the casting hand, the lead and the twist, laid or dropped.
  "ritualist.signet-of-binding": { cast: SPIRIT_TAKE_CAST, impact: SPIRIT_TAKEN },
  "ritualist.ritual-lord": { onBody: LORD_WORN, impact: LORD_PRICE },
  "ritualist.soul-twisting": { onBody: LORD_WORN },
  // Spawning Power board J, the last ashes (#5679).
  "ritualist.energetic-was-lee-sa": { ...ashItem("leesa"), impact: LEE_SA_DROP },
};
