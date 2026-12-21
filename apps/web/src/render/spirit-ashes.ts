import { findStatusDefinition } from "@vibewars/game-core";
import { ACTOR_RADIUS } from "./arena-snapshot.js";
import { seeded } from "./dark-strikes.js";
import { clamp01 } from "./fire-signatures.js";
import type { Box } from "./graphics-cull.js";
import type {
  CastArt,
  CastFrame,
  ImpactArt,
  ImpactFrame,
  ImpactHit,
  OnBodyArt,
  OnBodyEnd,
  OnBodyFrame,
  SignaturePainter,
  SkillSignature,
} from "./skill-signatures.js";
import {
  type AshKind,
  ashOut,
  ashSeat,
  castAshes,
  condense,
  dusting,
  heldAshes,
  type Holder,
  settle,
  take,
  takeRing,
} from "./spirit-ash-vocab.js";
import { cleanse } from "./spirit-guard-vocab.js";
import { HEADROOM, underBar } from "./spirit-mend-vocab.js";
import { TALLEST_BODY } from "./spirit-menders.js";
import { ashDrift, ashGather, ashPile, DRIFT_REACH, GATHER_RING } from "./spirit-vocab.js";
import { BAR_OVER, barLine, offHandOf, underLine, URN_DROP } from "./spirit-weapon-vocab.js";
import { SHED_SECONDS, settleOf } from "./spirit-weapons.js";
import { CASTER_TALL } from "./steel-vocab.js";

/**
 * Restoration, the paying ashes (#5603, ADR-0070), Ritualist slice 7D1 of
 * #5273 (docs/art/5273-spirit-ashes-study.md). Protective Was Kaolai,
 * Generous Was Tsungrai, Defiant Was Xinrae, Blind Was Mingson, Pure Was Li
 * Ming, Resilient Was Xiko and Lively Was Naomei hold board B's urn in the
 * off hand, told apart by lid and tag, never by hue.
 *
 * - **The cast** gathers ash into the off hand; the urn condenses, the lid
 *   shuts last. Stopped short, the flakes drift off.
 * - **Held**: the status's first 0.4 s the urn forms in the hand, then it
 *   is held, unlit; Xiko's tag and rim light while its holder wears a
 *   condition or a hex, by catalog category.
 * - **The drop** is the plain end, the same unlit tip however it ended: the
 *   lid slides off, the tag falls, the ash runs out low.
 * - **The payout** is the drop message's own impact at the bodies it hit:
 *   the condense on a raised body, the dusting on a blinded one, board C's
 *   cleanse on one that lost a status, the take on one a steal hurt, the
 *   settle on one a heal reached. Nothing for the cast's own mark.
 *
 * Nothing is drawn at the frame's caster; nothing reads an amount; nothing
 * reaches a body's health bar line.
 */

/** How long a payout plays at its hit, s. */
export const PAYOUT_SECONDS = 0.6;
/** How long the urn's thread of ash takes to rise, s: Vorizun's. */
const THREAD_SECONDS = 1.6;
/** The share of a payout at its end over which it fades. */
const FADE = 0.15;

/** The items whose drop takes statuses off: their impact asks for a removal-only hit. */
const CLEANSING: readonly AshKind[] = ["liming", "xiko"];

// --- The cast ----------------------------------------------------------------------

/** The caster as a holder: the cast frame carries its feet and facing, a player's size. */
function casterOf(frame: CastFrame): Holder {
  return { at: frame.feet, tall: CASTER_TALL, radius: ACTOR_RADIUS, facing: frame.facing };
}

/** An item's cast: the gather into the off hand, the urn condensing; stopped, the flakes drift off. */
function castOf(kind: AshKind): CastArt {
  return {
    paintGround() {
      // The ash gathers into the hand.
    },
    paintAir(painter, frame) {
      const holder = casterOf(frame);
      const held = underLine(painter, barLine(holder.at, holder.tall));
      const rnd = seeded(frame.seed + 5);
      const { beat } = frame;
      if (beat.phase === "released") {
        // The land is the urn forming on the body.
        return;
      }
      if (beat.phase === "stopped") {
        if (!frame.reducedMotion) {
          const k = clamp01(beat.since / SHED_SECONDS);
          ashDrift(held, ashSeat(holder), 4, { x: 0.6, y: -0.8 }, k, rnd, 0.7 * (1 - k));
        }
        return;
      }
      castAshes(held, kind, holder, clamp01(beat.progress), rnd);
    },
  };
}

// --- Held --------------------------------------------------------------------------

/** Whether Xiko is lit now: its holder wears a condition or a hex, by catalog category. */
export function xikoLit(frame: Pick<OnBodyFrame, "worn">): boolean {
  return frame.worn.some((id) => {
    const category = findStatusDefinition(id)?.category;
    return category === "condition" || category === "hex";
  });
}

function holderOf(frame: OnBodyFrame): Holder {
  return { at: frame.at, tall: frame.tall, radius: frame.radius, facing: frame.facing };
}

/** The drop: the same unlit tip for every end; under reduced motion the fallen urn, lid off, pile under it. */
function dropOf(kind: AshKind): OnBodyEnd {
  return {
    seconds: SHED_SECONDS,
    paint(painter, frame, t) {
      const holder = holderOf(frame);
      const held = underLine(painter, barLine(frame.at, frame.tall));
      const rnd = seeded(frame.seed + 7);
      if (frame.reducedMotion) {
        heldAshes(held, kind, holder, rnd, { tip: 1, drop: 1, thread: 0.35 });
        ashPile(held, ashSeat(holder, 1), 6, seeded(frame.seed + 23), 0.9);
        return;
      }
      const k = clamp01(t);
      heldAshes(held, kind, holder, rnd, { tip: k, drop: k, thread: k, alpha: 1 - k * 0.5 });
      ashOut(held, holder, k, seeded(frame.seed + 23));
    },
  };
}

/** Everything the held urn paints round a body at `x`, `y`: the urn off the disc, its drop and its run. */
export function holderBounds(x: number, y: number, tall: number, radius: number): Box {
  const reach = radius + 14 + DRIFT_REACH;
  return {
    left: x - reach,
    top: y - tall - BAR_OVER,
    right: x + reach,
    bottom: y + URN_DROP + reach,
  };
}

/** An item held on a body: the urn forming in the hand, held, Xiko's light, the drop. */
function heldOf(kind: AshKind): OnBodyArt {
  return {
    paintUnder() {
      // The whole look is in the off hand.
    },
    paintOver(painter, frame) {
      const holder = holderOf(frame);
      const held = underLine(painter, barLine(frame.at, frame.tall));
      const lit = kind === "xiko" && xikoLit(frame);
      const rnd = seeded(frame.seed + 7);
      const k = settleOf(frame);
      if (k !== undefined && !frame.reducedMotion) {
        heldAshes(held, kind, holder, rnd, { alpha: 0.3 + 0.7 * k, lit, thread: k });
        // The urn forms whole out of ash condensing into the hand.
        const hand = offHandOf(frame.at, frame.tall, frame.radius, frame.facing);
        ashGather(held, { x: hand.x, y: hand.y + 6 }, 6, k, seeded(frame.seed + 17));
        return;
      }
      heldAshes(held, kind, holder, rnd, {
        lit,
        thread: frame.reducedMotion ? 0.35 : (frame.clock / THREAD_SECONDS) % 1,
      });
    },
    bounds: holderBounds,
    end: dropOf(kind),
  };
}

// --- The payout --------------------------------------------------------------------

/** Whether `hit` gets a payout: anything the drop did to it, never the cast's own mark. */
export function paid(hit: ImpactHit): boolean {
  return (
    !hit.marked &&
    (hit.raised ||
      hit.applied.includes("blind") ||
      hit.removed >= 1 ||
      hit.damage >= 1 ||
      hit.healed >= 1)
  );
}

/** How far a payout reaches from the feet it lands at, px: the condense's ring, the take's scatter. */
const PAYOUT_REACH = Math.max(GATHER_RING * 1.3 + 8, 5 + DRIFT_REACH + 12);

/** Everything a payout paints round the feet at `x`, `y`, under the tallest body's line. */
export function payoutBounds(x: number, y: number): Box {
  return {
    left: x - PAYOUT_REACH,
    top: y - TALLEST_BODY - HEADROOM,
    right: x + PAYOUT_REACH,
    bottom: y + PAYOUT_REACH,
  };
}

interface Payout {
  readonly t: number;
  readonly fade: number;
}

function payoutAt(frame: ImpactFrame): Payout {
  if (frame.reducedMotion) {
    return { t: 1, fade: 1 };
  }
  const t = clamp01(frame.age / PAYOUT_SECONDS);
  return { t, fade: 1 - clamp01((t - (1 - FADE)) / FADE) };
}

/** One hit's payout in the air, in the card's order: condense, dusting, cleanse, take, settle. */
function paintPayout(
  painter: SignaturePainter,
  frame: ImpactFrame,
  hit: ImpactHit,
  index: number,
): void {
  const { t, fade } = payoutAt(frame);
  const held = underBar(painter, hit.at, hit.tall);
  const rnd = (n: number) => seeded(frame.seed + 31 * index + n);
  if (hit.raised) {
    condense(held, hit.at, t, rnd(1), fade);
  }
  if (hit.applied.includes("blind")) {
    dusting(held, hit.at, hit.tall, t, rnd(2), fade);
  }
  if (hit.removed >= 1) {
    cleanse(held, hit.at, hit.tall, hit.removed, t, rnd(3), fade);
  }
  if (hit.damage >= 1) {
    take(held, hit.at, t, rnd(4), fade);
  }
  if (hit.healed >= 1) {
    settle(held, hit.at, hit.tall, t, rnd(5), fade);
  }
}

/** An item's payout: the drop message's own impact, at each body it hit. */
function payoutOf(kind: AshKind): ImpactArt {
  const art: ImpactArt = {
    life(frame) {
      return frame.hits.some(paid) ? PAYOUT_SECONDS : 0;
    },
    paintGround(painter, frame) {
      if (frame.age >= PAYOUT_SECONDS) {
        return;
      }
      const { t, fade } = payoutAt(frame);
      for (const hit of frame.hits) {
        if (paid(hit) && hit.damage >= 1) {
          takeRing(underBar(painter, hit.at, hit.tall), hit.at, t, fade);
        }
      }
    },
    paintAir(painter, frame) {
      if (frame.age >= PAYOUT_SECONDS) {
        return;
      }
      frame.hits.forEach((hit, index) => {
        if (paid(hit)) {
          paintPayout(painter, frame, hit, index);
        }
      });
    },
    bounds: (x, y) => payoutBounds(x, y),
    hitBounds: (at) => payoutBounds(at.x, at.y),
  };
  return CLEANSING.includes(kind) ? { ...art, removalHits: true } : art;
}

/** An item's signature (#5603): the cast, the urn held, the drop, and the drop's payout. */
export function ashItem(kind: AshKind): SkillSignature {
  return { cast: castOf(kind), onBody: heldOf(kind), impact: payoutOf(kind) };
}
