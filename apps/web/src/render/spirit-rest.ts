import { ACTOR_RADIUS } from "./arena-snapshot.js";
import { seeded } from "./dark-strikes.js";
import type { Box } from "./graphics-cull.js";
import { clamp01 } from "./signature-kit.js";
import type {
  ImpactArt,
  ImpactFrame,
  ImpactHit,
  OnBodyArt,
  OnBodyFrame,
  Point,
  SignatureTable,
  SkillSignature,
} from "./skill-signatures.js";
import { gatherBounds, gatherCasterBounds, SPIRIT_GATHER } from "./spirit-channel.js";
import { type ChannelBody, shardIn } from "./spirit-channel-vocab.js";
import { castHand } from "./spirit-heal-vocab.js";
import { HAND_CAST } from "./spirit-heals.js";
import { bearerArt, BITE_STILL_SECONDS, GROUND_LAY } from "./spirit-hexes.js";
import { mend } from "./spirit-mend-vocab.js";
import { MEND_SECONDS, pulseBounds, TALLEST_BODY } from "./spirit-menders.js";
import {
  biteAsh,
  DRAG_LEN,
  dragBite,
  hexEnd,
  pinSettle,
  type RestHex,
  SEAT_TALL,
  settlePuff,
  spread,
  tapRun,
  YOKE_HALF,
} from "./spirit-rest-vocab.js";
import { HAND_STRIKE, STRIKE_SECONDS, strikeBounds, strikeCasterBounds } from "./spirit-strikes.js";
import { dir, DRIFT_REACH } from "./spirit-vocab.js";
import { BAR_OVER, TAG_DISC } from "./spirit-weapon-vocab.js";
import { SETTLE_LIT_SECONDS, SETTLE_SECONDS } from "./spirit-weapons.js";

/**
 * Channeling, the hexes and the hand strikes (#5660, ADR-0070), Ritualist
 * slice 7H1 of #5273 (docs/art/5273-spirit-rest-study.md, rows 1, 2, 3, 7
 * and 9). Board H invents nothing:
 *
 * - **The three hexes** are 7B2's pin at a seat each, on 7B2's lay and
 *   `bearerArt`: Painful Bond's yoke across the shoulders, Lamentation's
 *   drag on the ground behind, Renewing Surge's tap from the chest down to
 *   a stake in front. The land is the `onBody` settle from the status's own
 *   start, the end 7B2's 500 ms.
 * - **Each hex's payoff on its own iron**, on its own message: the drag
 *   bite on a hit both `marked` and with damage (`DRAG_BITE`), the tap run
 *   on each pulse's `bitten` hit (`SURGE_TAP`), and the end's Energy as 7F1's
 *   gather at the Ritualist's hand (`energyOnly`).
 * - **The two elites** are 7G1's `HAND_STRIKE` unchanged, with one addition
 *   each: Clamor's spread out of the `targeted` foe into each other foe hit
 *   (`CLAMOR_SPREAD`), Caretaker's 7C1 climb at the caster's own `healed`
 *   hit (`CARETAKER_STRIKE`).
 *
 * "If a spirit, a corpse or an item is near" is never computed here: each
 * payoff keys on its own event and says nothing without it. No amount
 * drives any look, and nothing reaches a body's line.
 */

/** How long the drag bite plays, s. */
export const DRAG_BITE_SECONDS = 0.5;
/** How long the tap run plays, s: under the 1 s pulse, so two never overlap on one bearer. */
export const TAP_RUN_SECONDS = 0.6;
/** The share of a look at its end over which it fades. */
const FADE = 0.2;
/** How far a seat's iron reaches round its point, px: a stake's shadow, a tag's disc. */
const IRON_PAD = Math.max(3.2, TAG_DISC) + 1;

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

/** Everything a look paints round a body at `x`, `y`, `reach` out and under its bar line. */
function round(x: number, y: number, tall: number, reach: number, below = reach): Box {
  return { left: x - reach, top: y - tall - BAR_OVER, right: x + reach, bottom: y + below };
}

/** Whether a settle `k` of the way through is in its lit last part. */
function settleLit(k: number): boolean {
  return k < 1 && k >= 1 - SETTLE_LIT_SECONDS / SETTLE_SECONDS;
}

/** The way "behind" is for a bearer facing `facing`: the drag lies there. */
function behind(facing: Point): Point {
  return { x: -facing.x, y: -facing.y };
}

// --- The three hexes ------------------------------------------------------------------

/**
 * A hex's seat on its bearer (#5660), through 7B2's `bearerArt`: settling
 * over `SETTLE_SECONDS` from the status's start (the stakes drive in, the
 * chains draw taut, ash puffs off each stake, the tag lit in its last
 * beat), worn, and crumbling over 7B2's end. The ground's iron is under
 * the body, the body's over it. Under reduced motion the seat stands
 * seated from the first frame and the end removes it at once.
 */
function seatArt(kind: RestHex, reach: number, below: number): OnBodyArt {
  const seated = (frame: OnBodyFrame, k: number): number => (frame.reducedMotion ? 1 : k);
  return bearerArt({
    under(painter, frame, k) {
      const kk = seated(frame, k);
      pinSettle(painter, kind, frame, behind(frame.facing), kk, settleLit(kk), "under");
    },
    over(painter, frame, k) {
      const kk = seated(frame, k);
      pinSettle(painter, kind, frame, behind(frame.facing), kk, settleLit(kk), "over");
      if (kk < 1) {
        settlePuff(painter, kind, frame, behind(frame.facing), kk, seeded(frame.seed + 61));
      }
    },
    end(painter, frame, t) {
      if (frame.reducedMotion) {
        return;
      }
      hexEnd(painter, kind, frame, behind(frame.facing), t, seeded(frame.seed + 67));
    },
    bounds: (x, y, tall, radius) => round(x, y, tall, Math.max(reach, radius), below),
  });
}

/** How far the yoke reaches out from the feet, px: a stake past each end of the bar, its puff. */
const YOKE_REACH = YOKE_HALF + 1 + IRON_PAD + DRIFT_REACH;
/** How far the drag reaches from the feet on any body, px: the hem, the chain, the stake, its puff. */
const DRAG_REACH = (ACTOR_RADIUS * TALLEST_BODY) / SEAT_TALL + DRAG_LEN + IRON_PAD + DRIFT_REACH;
/** How far the tap reaches from the feet, px: its stake ahead and to the side, its puff. */
const TAP_REACH = 6 + IRON_PAD + DRIFT_REACH;
const TAP_BELOW = 10 + IRON_PAD + DRIFT_REACH;

/** How far under the feet the yoke reaches, px: its stakes, and the end's flakes falling. */
const YOKE_BELOW = 5 + IRON_PAD + 6;

/** Everything a drag paints round a body at `x`, `y`, `tall` high, behind it any way: the bite too. */
function dragBounds(x: number, y: number, tall: number): Box {
  return round(x, y, tall, DRAG_REACH);
}

// --- Lamentation's bite ---------------------------------------------------------------

/** Lamentation biting: a hit its hex went on that also took the damage, and still stands. */
function bites(hit: ImpactHit): boolean {
  return hit.marked && hit.damage >= 1 && !hit.dead;
}

/**
 * Lamentation's bite (#5660), the cast message's `impact`: at each hit both
 * `marked` and with damage, not dead, the laid drag lit along its length
 * (the ground's) and ash thrown up off it (the air's), behind the way the
 * bearer faces, for `DRAG_BITE_SECONDS`. No spirit or corpse near sends no
 * damage, and nothing bites. Under reduced motion the lit chain for one
 * beat, no ash.
 */
export const DRAG_BITE: ImpactArt = {
  life: (frame) => (frame.hits.some(bites) ? DRAG_BITE_SECONDS : 0),
  paintGround(painter, frame) {
    if (frame.age >= DRAG_BITE_SECONDS) {
      return;
    }
    if (frame.reducedMotion && frame.age >= BITE_STILL_SECONDS) {
      return;
    }
    const t = frame.reducedMotion ? 0 : clamp01(frame.age / DRAG_BITE_SECONDS);
    for (const hit of frame.hits.filter(bites)) {
      dragBite(painter, hit, behind(hit.facing), t);
    }
  },
  paintAir(painter, frame) {
    if (frame.reducedMotion || frame.age >= DRAG_BITE_SECONDS) {
      return;
    }
    const t = clamp01(frame.age / DRAG_BITE_SECONDS);
    frame.hits.filter(bites).forEach((hit, index) => {
      biteAsh(painter, hit, behind(hit.facing), t, seeded(frame.seed + 71 + index));
    });
  },
  bounds: (x, y, radius) => {
    // Every foe hexed stands within the area's reach of its centre.
    const r = Math.max(radius, ACTOR_RADIUS) + DRAG_REACH;
    return { left: x - r, top: y - r - TALLEST_BODY - BAR_OVER, right: x + r, bottom: y + r };
  },
  hitBounds: (at) => dragBounds(at.x, at.y, TALLEST_BODY),
};

// --- Renewing Surge's run and end ---------------------------------------------------

/** Renewing Surge's pulse: a damage on the bearer with no `marked`, as 7B2's `bitten`. */
function pulsed(hit: ImpactHit): boolean {
  return hit.damage >= 1 && !hit.marked;
}

/** Renewing Surge's end message: Energy to the Ritualist and nobody hit. */
function ended(frame: ImpactFrame): boolean {
  return frame.energy && frame.hits.length === 0;
}

/**
 * Renewing Surge's payoffs (#5660), each on its own message. On each
 * pulse's `bitten` hit, the tap run down the bearer's front for
 * `TAP_RUN_SECONDS`. On the end's message (Energy, no hit), 7F1's gather at
 * the Ritualist's hand, played at her by `energyOnly` wherever she stands,
 * and never joined to the bearer. The cast's `marked` hit draws nothing.
 * Under reduced motion the run is the ash at the stake for one beat, the
 * gather 7F1's still.
 */
export const SURGE_TAP: ImpactArt = {
  life(frame) {
    if (frame.hits.some(pulsed)) {
      return TAP_RUN_SECONDS;
    }
    return ended(frame) ? SPIRIT_GATHER.life(frame) : 0;
  },
  paintGround() {
    // The run is down the bearer's front, the gather round the hand.
  },
  paintAir(painter, frame) {
    if (ended(frame)) {
      SPIRIT_GATHER.paintAir(painter, frame);
      return;
    }
    if (frame.age >= TAP_RUN_SECONDS) {
      return;
    }
    if (frame.reducedMotion && frame.age >= BITE_STILL_SECONDS) {
      return;
    }
    const t = frame.reducedMotion ? 1 : clamp01(frame.age / TAP_RUN_SECONDS);
    frame.hits.filter(pulsed).forEach((hit, index) => {
      tapRun(painter, hit, t, seeded(frame.seed + 73 + index));
    });
  },
  bounds: (x, y, radius) =>
    union(round(x, y, TALLEST_BODY, TAP_REACH, TAP_BELOW), gatherBounds(x, y, radius)),
  casterBounds: gatherCasterBounds,
  energyOnly: true,
};

// --- Clamor of Souls ------------------------------------------------------------------

/** The foe the strike landed on: its `targeted` hit with damage. */
function struckOf(frame: ImpactFrame): ImpactHit | undefined {
  return frame.hits.find((hit) => hit.targeted && hit.damage >= 1);
}

/** The other foes the splash hurt: each hit with damage that is not the targeted one. */
function splashedOf(frame: ImpactFrame): ImpactHit[] {
  return frame.hits.filter((hit) => !hit.targeted && hit.damage >= 1);
}

function bodyOf(hit: ImpactHit): ChannelBody {
  return { at: hit.at, tall: hit.tall, radius: ACTOR_RADIUS };
}

/** Where a shard with no struck foe to start from is thrown from: the caster's hand, or straight under. */
function thrownFrom(frame: ImpactFrame, hit: ImpactHit): Point {
  if (frame.caster === undefined || frame.casterFeet === undefined) {
    return { x: hit.at.x, y: hit.at.y + 100 };
  }
  // The hand's height read off the frame's, as 7G1's `casterOf` reads it.
  const tall = Math.max(8, frame.casterFeet.y - frame.caster.y) / 0.75;
  return castHand(frame.casterFeet, tall, dir(frame.casterFeet, hit.at));
}

/**
 * Clamor of Souls (#5660): 7G1's `HAND_STRIKE` as it is (the release at
 * the hand, the shard in the `targeted` foe, the gather on `energy`), and
 * the spread: out of the struck foe's chest a straight short streak into
 * each other foe hit, board F's shard standing in each, pointing away from
 * it. The streaks thin with the release; the shards stay for the strike's
 * life. The join is on `targeted` inside the message, never on order. With
 * no struck foe, the shards alone, from the caster's hand (or upright).
 * The same for any amount. Under reduced motion the streaks thinned and the
 * shards standing.
 */
export const CLAMOR_SPREAD: ImpactArt = {
  life: (frame) =>
    Math.max(HAND_STRIKE.life(frame), splashedOf(frame).length > 0 ? STRIKE_SECONDS : 0),
  paintGround(painter, frame) {
    HAND_STRIKE.paintGround(painter, frame);
  },
  paintAir(painter, frame) {
    HAND_STRIKE.paintAir(painter, frame);
    const others = splashedOf(frame);
    if (frame.age >= STRIKE_SECONDS || others.length === 0) {
      return;
    }
    const t = frame.reducedMotion ? 1 : clamp01(frame.age / STRIKE_SECONDS);
    const fade = fadeOf(t, frame.reducedMotion);
    const rnd = seeded(frame.seed + 79);
    const struck = struckOf(frame);
    if (struck === undefined) {
      for (const hit of others) {
        shardIn(painter, bodyOf(hit), thrownFrom(frame, hit), rnd, { lit: false, alpha: fade });
      }
      return;
    }
    spread(painter, struck, others.map(bodyOf), t, rnd, fade);
  },
  bounds: strikeBounds,
  casterBounds: strikeCasterBounds,
  // A streak's end lies inside the struck foe's strike box, a shard in its own foe's.
  hitBounds: (at) => strikeBounds(at.x, at.y, 0),
};

// --- Caretaker's Charge ---------------------------------------------------------------

/** Caretaker's climb: the caster's own hit, healed and never the foe it was cast on. */
function climbedOf(frame: ImpactFrame): ImpactHit[] {
  return frame.hits.filter((hit) => !hit.targeted && hit.healed >= 1);
}

/**
 * Caretaker's Charge (#5660): 7G1's `HAND_STRIKE` as it is, and at the
 * caster's own `healed` hit 7C1's mend climbing her over `MEND_SECONDS`,
 * with no run between foe and caster. Without an item there is no Energy
 * and no heal, and it is exactly the plain strike; at full Health, the
 * gather and no climb. Under reduced motion the climb stands at its top.
 */
export const CARETAKER_STRIKE: ImpactArt = {
  life: (frame) =>
    Math.max(HAND_STRIKE.life(frame), climbedOf(frame).length > 0 ? MEND_SECONDS : 0),
  paintGround(painter, frame) {
    HAND_STRIKE.paintGround(painter, frame);
  },
  paintAir(painter, frame) {
    HAND_STRIKE.paintAir(painter, frame);
    const climbed = climbedOf(frame);
    if (frame.age >= MEND_SECONDS || climbed.length === 0) {
      return;
    }
    const t = frame.reducedMotion ? 1 : clamp01(frame.age / MEND_SECONDS);
    const fade = fadeOf(t, frame.reducedMotion);
    climbed.forEach((hit, index) => {
      mend(painter, hit.at, hit.tall, t, seeded(frame.seed + 83 + index), fade);
    });
  },
  bounds: strikeBounds,
  casterBounds: strikeCasterBounds,
  hitBounds: (at) => union(strikeBounds(at.x, at.y, 0), pulseBounds(at.x, at.y, 0)),
};

// --- The three hexes, whole -------------------------------------------------------------

/** Painful Bond: the lay, the yoke worn. No impact: the +18 has no event, and the cast keeps the generic hex mark. */
export const PAINFUL_BOND: SkillSignature = {
  cast: GROUND_LAY,
  onBody: seatArt("bond", YOKE_REACH, YOKE_BELOW),
};

/** Lamentation: the lay, the drag worn, the bite on its own damage. */
export const LAMENTATION: SkillSignature = {
  cast: GROUND_LAY,
  onBody: seatArt("lament", DRAG_REACH, DRAG_REACH),
  impact: DRAG_BITE,
};

/** Renewing Surge: the lay, the tap worn, the run on each pulse and the gather at the end. */
export const RENEWING_SURGE: SkillSignature = {
  cast: GROUND_LAY,
  onBody: seatArt("surge", TAP_REACH, TAP_BELOW),
  impact: SURGE_TAP,
};

export const SPIRIT_REST_SIGNATURES: SignatureTable = {
  // Channeling board H, the hexes and the hand strikes (#5660): board B's pin at a seat each, the
  // yoke, the drag and the tap, each hex's payoff on its own iron; Clamor's spread out of the struck
  // foe and Caretaker's climb at the caster on board G's hand strike.
  "ritualist.painful-bond": PAINFUL_BOND,
  "ritualist.lamentation": LAMENTATION,
  "ritualist.renewing-surge": RENEWING_SURGE,
  "ritualist.clamor-of-souls": { cast: HAND_CAST, impact: CLAMOR_SPREAD },
  "ritualist.caretakers-charge": { cast: HAND_CAST, impact: CARETAKER_STRIKE },
};
