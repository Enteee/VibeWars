/**
 * Restoration board E, the hand heals (#5618, ADR-0070): the Ritualist's
 * six heals from its own hand, after `docs/art/5273-spirit-heals-study.md`.
 * The cast gathers ash into the reaching hand; the land spills it off the
 * hand to the caster's foot (the spout), runs it along the floor to the
 * ally (the run) and climbs the ally as board C's mend, only where a heal
 * landed. Each skill adds one helper keyed on a frame field: the cleanse
 * (Mend Body and Soul), the price (Spirit Light), the boon light
 * (Wielder's Boon), the grip cleanse (Mending Grip), the lid light
 * (Soothing Memories) and the mirror (Ghostmirror Light). No amount drives
 * any of it. The shapes are `spirit-heal-vocab.ts`.
 */

import { ACTOR_RADIUS } from "./arena-snapshot.js";
import { type Rnd, seeded } from "./dark-strikes.js";
import type { Box } from "./graphics-cull.js";
import { CASTER_HAND, clamp01 } from "./signature-kit.js";
import type {
  CastArt,
  ImpactArt,
  ImpactFrame,
  ImpactHit,
  Point,
  SignaturePainter,
  SignatureTable,
  SkillSignature,
} from "./skill-signatures.js";
import { cleanse } from "./spirit-guard-vocab.js";
import {
  handCast,
  handRun,
  handShed,
  lidLight,
  boonLight,
  gripCleanse,
  mirrorAt,
  mirrorRun,
  price,
  priceRing,
  drainRun,
  drainTake,
  drainAt,
  sear,
  standUp,
  runAt,
  spout,
  spoutAt,
  SPOUT_OUT,
} from "./spirit-heal-vocab.js";
import { mend, threadClimb, underBar } from "./spirit-mend-vocab.js";
import { pulseBounds, TALLEST_BODY } from "./spirit-menders.js";
import { dir, DRIFT_REACH } from "./spirit-vocab.js";
import { SHED_SECONDS } from "./spirit-weapons.js";
import { CASTER_TALL } from "./steel-vocab.js";

/** The six hand heals of board E's first slice, by the skill's name. */
export type HandHeal =
  | "mend-body-and-soul"
  | "spirit-light"
  | "wielders-boon"
  | "mending-grip"
  | "soothing-memories"
  | "ghostmirror-light";

/** How long a hand heal plays, s: the spout, the run, the climb and the hold. */
export const HEAL_SECONDS = 1.2;
/** The share of a hand heal at its end over which it fades. */
const FADE = 0.15;
/** How far round the caster's feet the spout, the price and the lid light reach, px. */
const CASTER_REACH = ACTOR_RADIUS * SPOUT_OUT + 5 + DRIFT_REACH + 9;

// --- The cast ----------------------------------------------------------------------

/** Every hand heal's cast: ash gathering into the reaching hand; stopped, it drifts off. */
export const HAND_CAST: CastArt = {
  paintGround() {
    // The ash rises into the hand.
  },
  paintAir(painter, frame) {
    const rnd = seeded(frame.seed + 7);
    const { beat } = frame;
    if (beat.phase === "released") {
      // The land is the spout.
      return;
    }
    if (beat.phase === "stopped") {
      if (!frame.reducedMotion) {
        const k = clamp01(beat.since / SHED_SECONDS);
        handShed(painter, frame.feet, CASTER_TALL, frame.facing, k, rnd);
      }
      return;
    }
    // Under reduced motion it stands gathered, whatever the progress.
    const k = frame.reducedMotion ? 1 : clamp01(beat.progress);
    handCast(painter, frame.feet, CASTER_TALL, frame.facing, k, rnd);
  },
};

// --- The land ----------------------------------------------------------------------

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

/**
 * The run's end: the body the heal was cast on, or, cast on the caster
 * itself, its one hit. Ghostmirror Light is never cast on its caster, so
 * its caster's hit is the mirror's, never the end.
 */
function endOf(kind: HandHeal, frame: ImpactFrame): ImpactHit | undefined {
  const targeted = frame.hits.find((hit) => hit.targeted);
  return targeted ?? (kind === "ghostmirror-light" ? undefined : frame.hits[0]);
}

/** Ghostmirror Light's heal on its own caster: the hit that is not the one it was cast on. */
function mirrorOf(kind: HandHeal, frame: ImpactFrame): ImpactHit | undefined {
  return kind === "ghostmirror-light"
    ? frame.hits.find((hit) => !hit.targeted && hit.healed >= 1)
    : undefined;
}

/** Where the heal is, 0..1; a reduced-motion still stands at its last frame. */
function healAt(frame: ImpactFrame): number {
  return frame.reducedMotion ? 1 : clamp01(frame.age / HEAL_SECONDS);
}

function fadeOf(t: number, reducedMotion: boolean): number {
  return reducedMotion ? 1 : 1 - clamp01((t - (1 - FADE)) / FADE);
}

/** Which way the caster reaches: toward the run's end, or along its facing for a heal on itself. */
function reachOf(frame: ImpactFrame, caster: Caster, end: ImpactHit | undefined): Point {
  if (end?.targeted === true) {
    return dir(caster.feet, end.at);
  }
  return frame.shoutedFrom?.facing ?? { x: 1, y: 0 };
}

/** Whether the frame has anything to draw: a body, or the price on a heal at full Health. */
function plays(kind: HandHeal, frame: ImpactFrame): boolean {
  return frame.hits.length > 0 || (kind === "spirit-light" && frame.casterPaid > 0);
}

/**
 * A hand heal's land (#5618): the spout off the caster's reaching hand,
 * the run along the floor to the body it was cast on and the mend
 * climbing it where a heal landed; on itself, the spout to its own foot,
 * no run. The helper of `kind` over it. Under reduced motion the last
 * frame, held for the art's life.
 */
function landOf(kind: HandHeal): ImpactArt {
  return {
    life: (frame) => (plays(kind, frame) ? HEAL_SECONDS : 0),
    paintGround(painter, frame) {
      const caster = casterOf(frame);
      if (frame.age >= HEAL_SECONDS) {
        return;
      }
      const t = healAt(frame);
      const alpha = fadeOf(t, frame.reducedMotion);
      const end = endOf(kind, frame);
      if (caster !== undefined && kind === "spirit-light" && frame.casterPaid > 0) {
        priceRing(painter, caster.feet, t, alpha);
      }
      if (caster !== undefined && end?.targeted === true) {
        handRun(painter, caster.feet, end.at, runAt(t), seeded(frame.seed + 47), alpha);
      }
      const mirror = mirrorOf(kind, frame);
      if (mirror !== undefined && end !== undefined) {
        mirrorRun(painter, end.at, mirror.at, mirrorAt(t), seeded(frame.seed + 59), alpha);
      }
    },
    paintAir(painter, frame) {
      if (frame.age >= HEAL_SECONDS) {
        return;
      }
      const t = healAt(frame);
      const alpha = fadeOf(t, frame.reducedMotion);
      const end = endOf(kind, frame);
      const caster = casterOf(frame);
      if (caster !== undefined) {
        const d = reachOf(frame, caster, end);
        if (end !== undefined) {
          spout(painter, caster.feet, caster.tall, d, spoutAt(t), seeded(frame.seed + 43), alpha);
        }
        if (kind === "spirit-light" && frame.casterPaid > 0) {
          price(painter, caster.feet, caster.tall, d, t, seeded(frame.seed + 61), alpha);
        }
        const facing = frame.shoutedFrom?.facing;
        if (kind === "soothing-memories" && frame.energy && facing !== undefined) {
          lidLight(painter, caster.feet, caster.tall, facing, t, seeded(frame.seed + 67), alpha);
        }
      }
      if (end !== undefined) {
        const arrived = threadClimb(runAt(t));
        if (end.healed >= 1 && arrived > 0) {
          mend(painter, end.at, end.tall, arrived, seeded(frame.seed + 53), alpha);
        }
        if (arrived > 0) {
          helperAt(kind, painter, end, arrived, seeded(frame.seed + 71), alpha);
        }
      }
      const mirror = mirrorOf(kind, frame);
      const back = threadClimb(mirrorAt(t));
      if (mirror !== undefined && back > 0) {
        mend(painter, mirror.at, mirror.tall, back, seeded(frame.seed + 73), alpha);
      }
    },
    bounds: (x, y, radius) => pulseBounds(x, y, radius),
    casterBounds: (hand) => healCasterBounds(hand),
    hitBounds: (at) => pulseBounds(at.x, at.y, 0),
    emptyTarget: true,
  };
}

/** The helper `kind` draws on the run's end once the run arrives, `k` 0..1. */
function helperAt(
  kind: HandHeal,
  painter: SignaturePainter,
  end: ImpactHit,
  k: number,
  rnd: Rnd,
  alpha: number,
): void {
  if (kind === "mend-body-and-soul" && end.removedIds.length > 0) {
    const held = underBar(painter, end.at, end.tall);
    cleanse(held, end.at, end.tall, end.removedIds.length, k, rnd, alpha);
  } else if (kind === "wielders-boon" && end.healed >= 2) {
    boonLight(painter, end.at, end.tall, end.facing, k, rnd, alpha);
  } else if (kind === "mending-grip" && end.removed >= 1) {
    gripCleanse(painter, end.at, end.tall, end.facing, k, rnd, alpha);
  }
}

/**
 * What a hand heal paints round its caster, from the frame's caster `hand`
 * (#5403): the reaching hand, the spout to the foot, the price's ring and
 * flakes, the lid light at the off hand.
 */
export function healCasterBounds(hand: Point): Box {
  return {
    left: hand.x - CASTER_REACH,
    top: hand.y - CASTER_REACH,
    right: hand.x + CASTER_REACH,
    bottom: hand.y + TALLEST_BODY * CASTER_HAND + CASTER_REACH,
  };
}

/** A hand heal's signature: the cast and the land of `kind`. */
export function handHeal(kind: HandHeal): SkillSignature {
  const impact = landOf(kind);
  const removal = kind === "mend-body-and-soul" || kind === "mending-grip";
  return { cast: HAND_CAST, impact: removal ? { ...impact, removalHits: true } : impact };
}

// --- Board E's second slice (#5619) ------------------------------------------------

/** A costly hand's art: plays for `HEAL_SECONDS` when the frame has a hit of its kind, else never. */
function costly(
  has: (frame: ImpactFrame) => boolean,
  art: Pick<ImpactArt, "paintGround" | "paintAir">,
): ImpactArt {
  return {
    life: (frame) => (has(frame) ? HEAL_SECONDS : 0),
    paintGround(painter, frame) {
      if (frame.age < HEAL_SECONDS && has(frame)) {
        art.paintGround(painter, frame);
      }
    },
    paintAir(painter, frame) {
      if (frame.age < HEAL_SECONDS && has(frame)) {
        art.paintAir(painter, frame);
      }
    },
    bounds: (x, y, radius) => pulseBounds(x, y, radius),
    hitBounds: (at) => pulseBounds(at.x, at.y, 0),
  };
}

/** Flesh of My Flesh's raised body: the corpse it stood up. */
function raisedOf(frame: ImpactFrame): ImpactHit | undefined {
  return frame.hits.find((hit) => hit.raised);
}

/**
 * Flesh of My Flesh's raise: 7E1's spout and run from the caster's hand to
 * the corpse and the mend climbing it as it stands; the price at the
 * caster's hem when it paid. No raise: nothing.
 */
const FLESH_RAISE: ImpactArt = {
  ...costly((frame) => raisedOf(frame) !== undefined, {
    paintGround(painter, frame) {
      const raised = raisedOf(frame);
      const caster = casterOf(frame);
      if (raised === undefined || caster === undefined) {
        return;
      }
      const t = healAt(frame);
      const alpha = fadeOf(t, frame.reducedMotion);
      if (frame.casterPaid > 0) {
        priceRing(painter, caster.feet, t, alpha);
      }
      handRun(painter, caster.feet, raised.at, runAt(t), seeded(frame.seed + 47), alpha);
    },
    paintAir(painter, frame) {
      const raised = raisedOf(frame);
      if (raised === undefined) {
        return;
      }
      const t = healAt(frame);
      const alpha = fadeOf(t, frame.reducedMotion);
      const caster = casterOf(frame);
      if (caster !== undefined) {
        const d = dir(caster.feet, raised.at);
        spout(painter, caster.feet, caster.tall, d, spoutAt(t), seeded(frame.seed + 43), alpha);
        if (frame.casterPaid > 0) {
          price(painter, caster.feet, caster.tall, d, t, seeded(frame.seed + 61), alpha);
        }
      }
      const arrived = threadClimb(runAt(t));
      if (arrived > 0) {
        mend(painter, raised.at, raised.tall, arrived, seeded(frame.seed + 53), alpha);
      }
    },
  }),
  casterBounds: (hand) => healCasterBounds(hand),
};

/** Spirit Transfer's spirit: the body it drained, never picked by `damage`. */
function drainedOf(frame: ImpactFrame): ImpactHit | undefined {
  return frame.hits.find((hit) => !hit.targeted && hit.healthLost >= 1);
}

/** Spirit Transfer's ally: the body it was cast on, or, cast on the caster, the one it healed. */
function drainedTo(frame: ImpactFrame, spirit: ImpactHit): ImpactHit | undefined {
  return (
    frame.hits.find((hit) => hit.targeted) ??
    frame.hits.find((hit) => hit !== spirit && hit.healed >= 1)
  );
}

/**
 * Spirit Transfer's drain: board D's take at the spirit's feet, board C's
 * thread from there to the ally and the mend climbing it where a heal
 * landed. No spout. No spirit: nothing.
 */
const SPIRIT_DRAIN: ImpactArt = {
  ...costly((frame) => drainedOf(frame) !== undefined, {
    paintGround(painter, frame) {
      const spirit = drainedOf(frame);
      if (spirit === undefined) {
        return;
      }
      const t = healAt(frame);
      const alpha = fadeOf(t, frame.reducedMotion);
      const ally = drainedTo(frame, spirit);
      drainRun(painter, spirit.at, ally?.at, t, seeded(frame.seed + 47), alpha);
    },
    paintAir(painter, frame) {
      const spirit = drainedOf(frame);
      if (spirit === undefined) {
        return;
      }
      const t = healAt(frame);
      const alpha = fadeOf(t, frame.reducedMotion);
      drainTake(painter, spirit.at, spirit.tall, t, seeded(frame.seed + 61), alpha);
      const ally = drainedTo(frame, spirit);
      const arrived = threadClimb(drainAt(t));
      if (ally !== undefined && ally.healed >= 1 && arrived > 0) {
        mend(painter, ally.at, ally.tall, arrived, seeded(frame.seed + 53), alpha);
      }
    },
  }),
  emptyTarget: true,
};

/** Draw Spirit's spirit: the one it was cast on, where it stands now. */
function drawnOf(frame: ImpactFrame): ImpactHit | undefined {
  return frame.hits.find((hit) => hit.targeted);
}

/** Draw Spirit's arrival: ash gathering at the drawn spirit's feet, where it stands now. */
const SPIRIT_DRAW: ImpactArt = {
  ...costly((frame) => drawnOf(frame) !== undefined, {
    paintGround() {
      // The gather stands off the ground.
    },
    paintAir(painter, frame) {
      const spirit = drawnOf(frame);
      if (spirit === undefined) {
        return;
      }
      const t = healAt(frame);
      const alpha = fadeOf(t, frame.reducedMotion);
      standUp(painter, spirit.at, spirit.tall, t, seeded(frame.seed + 79), alpha);
    },
  }),
  emptyTarget: true,
};

/** Whether Cautery Signet cleared anything: a body it took a condition off, or its caster burning. */
function seared(frame: ImpactFrame): boolean {
  return frame.hits.some((hit) => hit.removed >= 1 || hit.burned);
}

/**
 * Cautery Signet: board C's cleanse at every body it cleared, at any range,
 * and the sear at its burning caster's chest. No run. Nothing cleared:
 * nothing.
 */
const CAUTERY: ImpactArt = {
  ...costly(seared, {
    paintGround() {
      // The cleanse and the sear stand on the bodies.
    },
    paintAir(painter, frame) {
      const t = healAt(frame);
      const alpha = fadeOf(t, frame.reducedMotion);
      frame.hits.forEach((hit, index) => {
        if (hit.removed >= 1) {
          const held = underBar(painter, hit.at, hit.tall);
          const rnd = seeded(frame.seed + 83 + index);
          cleanse(held, hit.at, hit.tall, hit.removedIds.length, t, rnd, alpha);
        }
        if (hit.burned) {
          sear(painter, hit.at, hit.tall, t, seeded(frame.seed + 89 + index), alpha);
        }
      });
    },
  }),
  removalHits: true,
};

/** Board E's costly hands (#5619): 7E1's cast and the impact of each. */
export const FLESH_OF_MY_FLESH: SkillSignature = { cast: HAND_CAST, impact: FLESH_RAISE };
export const SPIRIT_TRANSFER: SkillSignature = { cast: HAND_CAST, impact: SPIRIT_DRAIN };
export const DRAW_SPIRIT: SkillSignature = { cast: HAND_CAST, impact: SPIRIT_DRAW };
export const CAUTERY_SIGNET: SkillSignature = { cast: HAND_CAST, impact: CAUTERY };

export const SPIRIT_HEALS_SIGNATURES: SignatureTable = {
  // Restoration board E, the hand heals (#5618): the spout off the hand, the run along the floor, the
  // climb where a heal landed; one helper each, keyed on a frame field.
  "ritualist.mend-body-and-soul": handHeal("mend-body-and-soul"),
  "ritualist.spirit-light": handHeal("spirit-light"),
  "ritualist.wielders-boon": handHeal("wielders-boon"),
  "ritualist.mending-grip": handHeal("mending-grip"),
  "ritualist.soothing-memories": handHeal("soothing-memories"),
  "ritualist.ghostmirror-light": handHeal("ghostmirror-light"),
  // Restoration board E, the costly hands (#5619): the raise, the drain and the arrival.
  "ritualist.flesh-of-my-flesh": FLESH_OF_MY_FLESH,
  "ritualist.spirit-transfer": SPIRIT_TRANSFER,
  "ritualist.draw-spirit": DRAW_SPIRIT,
};
