import { getSkill } from "@vibewars/game-core";
import { ACTOR_RADIUS } from "./arena-snapshot.js";
import { seeded } from "./dark-strikes.js";
import type { Box } from "./graphics-cull.js";
import { CASTER_HAND, clamp01 } from "./signature-kit.js";
import type {
  CastArt,
  CastFrame,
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
import {
  bearerSide,
  CUT_GLOW,
  cut,
  type Rider,
  type RiderSeat,
  riderTag,
  SHARD_LEN,
  SHARD_W,
  settleRider,
  shedRider,
  splinter,
  wornRider,
  wristWrap,
} from "./spirit-channel-vocab.js";
import {
  paintStealClimb,
  paintStealRun,
  rimTagAt,
  STEAL_LIT_SECONDS,
  STEAL_SECONDS,
  stealBetween,
  stealFade,
} from "./spirit-guards.js";
import { HEADROOM, underBar } from "./spirit-mend-vocab.js";
import { pulseBounds, TALLEST_BODY } from "./spirit-menders.js";
import { dir, DRIFT_REACH, step } from "./spirit-vocab.js";
import { BAR_OVER, bandTip, barLine, handOf, offHandOf, TAG_SCALE } from "./spirit-weapon-vocab.js";
import {
  bearerBounds,
  handSeat,
  LAY_END_SECONDS,
  SETTLE_LIT_SECONDS,
  SETTLE_SECONDS,
  settleOf,
  SHED_SECONDS,
  WEAPON_LAY,
} from "./spirit-weapons.js";
import { CASTER_TALL, chestAt } from "./steel-vocab.js";

/**
 * Channeling, the weapon spells (#5636, ADR-0070), Ritualist slice 7F2 of
 * #5273 (docs/art/5273-spirit-channel-study.md). Weapon of Aggression,
 * Splinter Weapon, Warmonger's Weapon, Wailing Weapon, Nightmare Weapon and
 * Weapon of Fury take board B's kit (`spirit-weapons.ts`): the lay along
 * the facing, the settle from the status's own start, the shed on every
 * end. The six wear one plain band along the blade and the two-link cuff;
 * the tag alone names the skill, and it stays unlit while worn. Four pay off:
 *
 * - **The wrist wrap** (`WRIST_WRAP`): Aggression, the one self-cast
 *   weapon spell by the catalog's `target`, coils three links round the
 *   caster's own wrist in place of the lay.
 * - **The splinters**: at each foe Splinter's rider splashed, 7F1's shard
 *   flies level from the bearer's side (`casterFeet`) and stands in it.
 *   The struck foe is not in the message: nothing there.
 * - **The two cuts**: one iron link shuts on the foe's hand with a core
 *   flash on each `interrupted` hit; Warmonger's on the casting hand (the
 *   off hand), Wailing's on the weapon hand. The tag picks the hand, never
 *   the event.
 * - **The nightmare steal**: 7C2's steal back from the foe Nightmare stole
 *   from to the bearer it healed, its crescent lit at the bearer.
 *
 * Weapon of Fury's Energy and adrenaline, Aggression's speed and
 * Nightmare's −42 have no event of their own: nothing plays for them. No
 * amount drives any look, and nothing reaches a body's line.
 */

/** Each rider's skill: the catalog row its cast is chosen by. */
const SKILL_OF: Readonly<Record<Rider, string>> = {
  aggression: "ritualist.weapon-of-aggression",
  splinter: "ritualist.splinter-weapon",
  warmongers: "ritualist.warmongers-weapon",
  wailing: "ritualist.wailing-weapon",
  nightmare: "ritualist.nightmare-weapon",
  fury: "ritualist.weapon-of-fury",
};

/** How long the splinters play, s, and the share of it the flight takes. */
export const SPLINTER_SECONDS = 0.8;
const FLIGHT_SHARE = 0.35;
/** How long the cut plays at the foe, s, and the share of it the flash holds. */
export const CUT_SECONDS = 0.4;
const FLASH_SHARE = 0.6;
/** The share of a look at its end over which it fades. */
const FADE = 0.2;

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

// --- The wrist wrap ------------------------------------------------------------------

/**
 * Where the caster's weapon wrist is (#5636): 7B1's hand a blade back
 * from the frame's tip (`CastFrame.hand`) toward the chest of a player
 * body at its feet; the forearm's way out, and the line over it.
 */
export function wristOf(frame: Pick<CastFrame, "hand" | "feet" | "facing">): {
  readonly wrist: Point;
  readonly arm: Point;
  readonly top: number;
} {
  const chest = chestAt(frame.feet, CASTER_TALL);
  const wrist = handOf(frame.hand, frame.feet, CASTER_TALL);
  const away = Math.hypot(wrist.x - chest.x, wrist.y - chest.y) > 0.5;
  return {
    wrist,
    arm: away ? dir(chest, wrist) : frame.facing,
    top: barLine(frame.feet, CASTER_TALL),
  };
}

/**
 * Weapon of Aggression's cast (#5636): no chain through the air, three
 * links coiling round the caster's own wrist at once over the ¼ s cast,
 * the coil flashing as it is let go and fading over the lay's end. Stopped
 * short, it fades where it was, unlit. Under reduced motion, drawn coiled.
 */
export const WRIST_WRAP: CastArt = {
  paintGround() {
    // The wrap is all on the wrist.
  },
  paintAir(painter, frame) {
    const { beat } = frame;
    const end = beat.phase === "casting" ? 0 : clamp01(beat.since / LAY_END_SECONDS);
    const { wrist, arm, top } = wristOf(frame);
    const k = beat.phase === "released" ? 1 : clamp01(beat.progress);
    wristWrap(painter, wrist, arm, top, k, seeded(frame.seed + 5), {
      still: frame.reducedMotion,
      lit: beat.phase === "released",
      alpha: 1 - end,
    });
  },
};

// --- On the bearer -------------------------------------------------------------------

/** The rider's seat on `frame`'s body: 7B1's hand and cuff, the band to the tip held under the line. */
function seatOf(frame: OnBodyFrame): RiderSeat {
  const seat = handSeat(frame);
  // The plain band reaches no further than the tip: 7B1's clamp for a band with no point past it.
  const band =
    frame.tip === undefined ? undefined : bandTip(seat.hand, frame.tip, "vital", seat.top);
  return { hand: seat.hand, out: seat.out, tip: band?.tip, top: seat.top };
}

/**
 * A rider's end (#5636): board B's plain shed, the cuff springing open
 * unlit, the links and the tag dropping, the band's ash drifting up; the
 * same for every end (run out, a last hit, a strip, a replacement). Under
 * reduced motion, drawn open.
 */
function shedOf(kind: Rider): OnBodyEnd {
  return {
    seconds: SHED_SECONDS,
    paint(painter, frame, t) {
      shedRider(painter, seatOf(frame), kind, frame.reducedMotion ? 1 : t, seeded(frame.seed + 7));
    },
  };
}

/** A rider worn on a body (#5636): the settle, the worn look unlit, the shed. */
function bearerArt(kind: Rider): OnBodyArt {
  return {
    paintUnder() {
      // The whole look is on the hand and the blade.
    },
    paintOver(painter, frame) {
      const seat = seatOf(frame);
      const rnd = seeded(frame.seed + 7);
      const k = settleOf(frame);
      if (k === undefined) {
        wornRider(painter, seat, kind, rnd);
        return;
      }
      const lit = k >= 1 - SETTLE_LIT_SECONDS / SETTLE_SECONDS;
      if (frame.reducedMotion) {
        // A still: the band on, the cuff shut, its tag lit for the beat.
        wornRider(painter, seat, kind, rnd, { lit });
        return;
      }
      settleRider(painter, seat, kind, k, lit, rnd);
    },
    bounds: bearerBounds,
    end: shedOf(kind),
    wantsTip: true,
  };
}

// --- The splinters -------------------------------------------------------------------

/** Whether `hit` is a foe Splinter's rider splashed: its damage, not the cast's own mark. */
export function splashed(hit: ImpactHit): boolean {
  return !hit.marked && hit.damage >= 1;
}

/** The bearer's height, read off the frame's caster hand; a player's with no hand. */
function bearerTall(frame: ImpactFrame): number {
  if (frame.caster === undefined || frame.casterFeet === undefined) {
    return CASTER_TALL;
  }
  return Math.max(8, frame.casterFeet.y - frame.caster.y) / CASTER_HAND;
}

/** How far a shard reaches round its foe's feet sideways, px: its tip, its length, its puff. */
const SHARD_SIDE = ACTOR_RADIUS + SHARD_LEN + SHARD_W + DRIFT_REACH;

/** Everything a shard paints round a foe's feet at `at`: on the tallest body, its chips under it. */
export function shardBounds(at: Point): Box {
  return {
    left: at.x - SHARD_SIDE,
    top: at.y - TALLEST_BODY - HEADROOM - 1,
    right: at.x + SHARD_SIDE,
    bottom: at.y + ACTOR_RADIUS + SHARD_LEN + SHARD_W + 2,
  };
}

/**
 * What the splinters paint round their bearer, from the frame's caster
 * `hand` (#5403): the flight's start at its side, level with the shard, on
 * any body from the shortest to the tallest.
 */
export function splinterCasterBounds(hand: Point): Box {
  const side = ACTOR_RADIUS + SHARD_LEN;
  return {
    left: hand.x - side,
    top: hand.y - side,
    right: hand.x + side,
    bottom: hand.y + TALLEST_BODY * CASTER_HAND + side,
  };
}

/**
 * Splinter's rider (#5636): at each foe it splashed, a shard flies level
 * from the bearer's side and stands in it; with the bearer not drawn, each
 * stands alone. Nothing at the struck foe, not in the message. Under
 * reduced motion, a shard standing in each, no flight.
 */
const SPLINTERS: ImpactArt = {
  life: (frame) => (frame.hits.some(splashed) ? SPLINTER_SECONDS : 0),
  paintGround(painter, frame) {
    paintSplinters(painter, frame, true);
  },
  paintAir(painter, frame) {
    paintSplinters(painter, frame, false);
  },
  bounds: (x, y) => shardBounds({ x, y }),
  casterBounds: splinterCasterBounds,
  hitBounds: shardBounds,
};

/** The splinters' flights, on the `ground` layer, or their shards standing, on the air. */
function paintSplinters(painter: SignaturePainter, frame: ImpactFrame, ground: boolean): void {
  if (frame.age >= SPLINTER_SECONDS) {
    return;
  }
  const t = frame.reducedMotion ? 1 : clamp01(frame.age / SPLINTER_SECONDS);
  const flown = frame.reducedMotion ? 1 : clamp01(t / FLIGHT_SHARE);
  const fade = fadeOf(t, frame.reducedMotion);
  const feet = frame.casterFeet;
  const tall = bearerTall(frame);
  frame.hits.filter(splashed).forEach((hit, index) => {
    const from = feet === undefined ? undefined : bearerSide(feet, tall, ACTOR_RADIUS, hit.at);
    if ((from !== undefined && flown < 1) !== ground) {
      return;
    }
    const body = { at: hit.at, tall: hit.tall, radius: ACTOR_RADIUS };
    splinter(painter, painter, body, from, flown, seeded(frame.seed + 89 + index), fade);
  });
}

// --- The cuts ------------------------------------------------------------------------

/** Whether `hit` is a foe the rider cut: `interrupted`, not the cast's own mark. */
export function cutHit(hit: ImpactHit): boolean {
  return !hit.marked && hit.interrupted;
}

/**
 * The hand a cut shuts on (#5636): the foe's casting hand, 7B2's off hand,
 * for Warmonger's; its weapon hand, 7B1's no-blade seat, for Wailing.
 * Never a sprite read.
 */
export function cutHand(hit: ImpactHit, cast: boolean): Point {
  return cast
    ? offHandOf(hit.at, hit.tall, ACTOR_RADIUS, hit.facing)
    : step(chestAt(hit.at, hit.tall), hit.facing, ACTOR_RADIUS);
}

/** Everything a cut paints round a foe's feet at `at`: the hand on the tallest body, its ash dropping. */
export function cutBounds(at: Point): Box {
  const side = ACTOR_RADIUS + CUT_GLOW + DRIFT_REACH;
  return {
    left: at.x - side,
    top: at.y - TALLEST_BODY - BAR_OVER - 1,
    right: at.x + side,
    bottom: at.y + DRIFT_REACH + 8,
  };
}

/**
 * Warmonger's or Wailing's rider (#5636): at each `interrupted` hit, one
 * iron link shut on the foe's hand with a core flash, the ash dropping off
 * it. A miss is no hit: nothing. Under reduced motion, the link shut and
 * the flash held for the cut's life.
 */
function cutOf(cast: boolean): ImpactArt {
  return {
    life: (frame) => (frame.hits.some(cutHit) ? CUT_SECONDS : 0),
    paintGround() {
      // The cut is on the foe's hand.
    },
    paintAir(painter, frame) {
      if (frame.age >= CUT_SECONDS) {
        return;
      }
      const t = frame.reducedMotion ? 1 : clamp01(frame.age / CUT_SECONDS);
      const flash = frame.reducedMotion ? 1 : 1 - clamp01(t / FLASH_SHARE);
      frame.hits.filter(cutHit).forEach((hit, index) => {
        const hand = cutHand(hit, cast);
        const out = dir(chestAt(hit.at, hit.tall), hand);
        cut(
          painter,
          hand,
          out,
          barLine(hit.at, hit.tall),
          cast,
          frame.reducedMotion ? 0.5 : t,
          flash,
          seeded(frame.seed + 97 + index),
          fadeOf(t, frame.reducedMotion),
        );
      });
    },
    bounds: (x, y) => cutBounds({ x, y }),
    hitBounds: cutBounds,
  };
}

// --- The nightmare steal ---------------------------------------------------------------

/**
 * What the steal back paints round its bearer, from the frame's caster
 * `hand`: the mend and the run's near end, its feet anywhere from the hand
 * down to the tallest body's.
 */
export function stealCasterBounds(hand: Point): Box {
  return union(
    pulseBounds(hand.x, hand.y, 0),
    pulseBounds(hand.x, hand.y + TALLEST_BODY * CASTER_HAND, 0),
  );
}

/**
 * Nightmare's rider (#5636): 7C2's steal back as it is, when the frame
 * holds the foe it stole from and the bearer it healed. Ash runs along the
 * ground from the foe's feet to the bearer's and the mend climbs the
 * bearer, its crescent lit there for the first 0.3 s. A bearer at full
 * Health has no hit: no run, and the foe keeps the generic burst (#5935).
 */
const NIGHTMARE_STEAL: ImpactArt = {
  takes: (strike) => stealBetween(strike) !== undefined,
  life: (frame) => (stealBetween(frame) === undefined ? 0 : STEAL_SECONDS),
  paintGround(painter, frame) {
    const steal = stealBetween(frame);
    if (steal !== undefined && frame.age < STEAL_SECONDS) {
      paintStealRun(painter, frame, steal);
    }
  },
  paintAir(painter, frame) {
    const steal = stealBetween(frame);
    if (steal === undefined || frame.age >= STEAL_SECONDS) {
      return;
    }
    paintStealClimb(painter, frame, steal);
    if (frame.age < STEAL_LIT_SECONDS) {
      const { bearer } = steal;
      const held = underBar(painter, bearer.at, bearer.tall);
      riderTag(held, "nightmare", rimTagAt(bearer), TAG_SCALE, true, stealFade(frame));
    }
  },
  bounds: pulseBounds,
  casterBounds: stealCasterBounds,
  hitBounds: (at) => pulseBounds(at.x, at.y, 0),
};

// --- The work --------------------------------------------------------------------------

/** Nothing round a body: a rider whose hit paints nothing. */
function nothingBounds(x: number, y: number): Box {
  return { left: x, top: y, right: x, bottom: y };
}

/** A rider that pays off nothing it can see: `life` 0 for every frame, its cast's mark too. */
const NO_WORK: ImpactArt = {
  life: () => 0,
  paintGround() {
    // Nothing of its own: the land is the settle on the body.
  },
  paintAir() {
    // Its effect has no event.
  },
  bounds: nothingBounds,
};

/**
 * A rider's work (#5636): `life` 0 for the cast's own message (its one hit
 * is marked), the land being the settle on the body, so the generic mark
 * never doubles it. Splinter, Warmonger's, Wailing and Nightmare pay off.
 */
function workOf(kind: Rider): ImpactArt {
  switch (kind) {
    case "splinter":
      return SPLINTERS;
    case "warmongers":
      return cutOf(true);
    case "wailing":
      return cutOf(false);
    case "nightmare":
      return NIGHTMARE_STEAL;
    case "aggression":
    case "fury":
      return NO_WORK;
  }
}

/**
 * A rider's signature (#5636): the lay, or Aggression's wrap for a skill
 * the catalog casts on its caster; the rider on the bearer; and its work.
 */
export function riderSpell(kind: Rider): SkillSignature {
  const self = getSkill(SKILL_OF[kind])?.target === "self";
  return {
    cast: self ? WRIST_WRAP : WEAPON_LAY,
    onBody: bearerArt(kind),
    impact: workOf(kind),
  };
}

export const SPIRIT_RIDERS_SIGNATURES: SignatureTable = {
  // Channeling board F, the weapon spells (#5636): board B's lay (Aggression's wrap round its own
  // wrist), one plain band, the two-link cuff and the tag; Splinter's shards, the two cuts and the
  // nightmare steal read the riders' messages.
  "ritualist.weapon-of-aggression": riderSpell("aggression"),
  "ritualist.splinter-weapon": riderSpell("splinter"),
  "ritualist.warmongers-weapon": riderSpell("warmongers"),
  "ritualist.wailing-weapon": riderSpell("wailing"),
  "ritualist.nightmare-weapon": riderSpell("nightmare"),
  "ritualist.weapon-of-fury": riderSpell("fury"),
};
