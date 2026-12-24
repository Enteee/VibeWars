import type { CombatMessage } from "@vibewars/game-session";

import { ACTOR_RADIUS } from "./arena-snapshot.js";
import { seeded } from "./dark-strikes.js";
import type { Box } from "./graphics-cull.js";
import { CASTER_HAND, clamp01 } from "./signature-kit.js";
import type {
  ImpactArt,
  ImpactFrame,
  Point,
  SignaturePainter,
  SignatureTable,
} from "./skill-signatures.js";
import {
  SPIRIT_BIND,
  type SpiritFrame,
  WIND_FADE_SECONDS,
  WIND_SECONDS,
  chestOf,
  paintSpiritGround,
  spiritBounds,
} from "./spirit-bindings.js";
import {
  type ChannelBody,
  flight,
  gather,
  GATHER_RX,
  GATHER_RY,
  gatherPoint,
  lidBlown,
  pinch,
  PINCH_LEN,
  PINCH_TOP,
  SHARD_LEN,
  SHARD_W,
  shardIn,
  turn,
  urnMouth,
} from "./spirit-channel-vocab.js";
import { HEADROOM, lineOf } from "./spirit-mend-vocab.js";
import { TALLEST_BODY } from "./spirit-menders.js";
import { DRIFT_REACH, LID_REACH, spiritKind, STANCE_BELOW, STANCE_REACH } from "./spirit-vocab.js";

/**
 * Channeling, the spirits (#5635, ADR-0070), Ritualist slice 7F1 of #5273
 * (docs/art/5273-spirit-channel-study.md). Gaze of Fury's Fury, Bloodsong,
 * Destruction and Agony bind and stand on board A's stances with their own
 * marks (`SPIRIT_KINDS`); this is their work and the signet's:
 *
 * - **The pinch** (`AGONY_PINCH`, Agony's `impact`): at each foe a pulse
 *   took health from, two shards close on the chest and meet in a core
 *   point. Keyed on `healthLost`, never on `damage`; it never reads the
 *   spirit, so a pulse from one not drawn still pinches.
 * - **The gather** (`SPIRIT_GATHER`, the signet's `impact`): only on a cast
 *   that gave its caster Energy, ash drawn in from a full ring to the
 *   reaching hand, drawn at the caster (`casterBounds`).
 * - **The shards** (`destructionBurstOf`, `paintDestructionBurst`):
 *   Destruction's burst flies a shard level out of its urn's mouth to each
 *   foe it hit; with the urn not found uniquely, each stands alone.
 * - **The blown lid** (`paintBlownLid`): Destruction's wind throws its lid
 *   off, every departure, a snapshot read.
 * - **The turn** (`spiritTurnsOf`, `paintSpiritTurn`): the spirit Gaze of
 *   Fury destroyed leaves on the turn, its mark knocked to its feet, in
 *   place of board A's plain wind; Fury condenses by board A's arrival.
 *
 * Fury's and Bloodsong's shots are board A's lands (`spirit-bindings.ts`),
 * Agony's payment the quiet crumble (`spirit-menders.ts`). No amount drives
 * any look, and nothing reaches a body's line.
 */

/** How long the pinch plays, s; it is shut by `PINCH_SHUT` of it. */
export const PINCH_SECONDS = 0.5;
const PINCH_SHUT = 0.4;
/** How long the gather plays, s. */
export const GATHER_SECONDS = 0.6;
/** How long Destruction's shards play, s, and the share of it the flight takes. */
export const SHARDS_SECONDS = 0.8;
const FLIGHT_SHARE = 0.35;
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

// --- The pinch -----------------------------------------------------------------------

function pinchedOf(frame: ImpactFrame): ImpactFrame["hits"] {
  return frame.hits.filter((hit) => hit.healthLost >= 1);
}

/**
 * Agony's pinch (#5635): at each hit with `healthLost`, two shards close on
 * the chest and meet in a core point, the same for any count. No flight
 * and nothing at the spirit. The bind's own cast has no hit: nothing.
 * Under reduced motion, shut whole for the pinch's life.
 */
export const AGONY_PINCH: ImpactArt = {
  life: (frame) => (pinchedOf(frame).length > 0 ? PINCH_SECONDS : 0),
  paintGround() {
    // The pinch is all in the air, on the foe.
  },
  paintAir(painter, frame) {
    if (frame.age >= PINCH_SECONDS) {
      return;
    }
    const t = frame.reducedMotion ? 1 : clamp01(frame.age / PINCH_SECONDS);
    const shut = frame.reducedMotion ? 1 : clamp01(t / PINCH_SHUT);
    pinchedOf(frame).forEach((hit, index) => {
      pinch(
        painter,
        { at: hit.at, tall: hit.tall, radius: ACTOR_RADIUS },
        shut,
        seeded(frame.seed + 79 + index),
        fadeOf(t, frame.reducedMotion),
      );
    });
  },
  bounds: pinchBounds,
  hitBounds: (at) => pinchBounds(at.x, at.y, 0),
};

/** Everything the pinch paints on a foe at `x`, `y`: its shards open, its point, its puff, on the tallest body. */
export function pinchBounds(x: number, y: number, radius: number): Box {
  const side = Math.max(radius, ACTOR_RADIUS) + PINCH_LEN + DRIFT_REACH;
  return {
    left: x - side,
    top: y - TALLEST_BODY - HEADROOM - 1,
    right: x + side,
    bottom: y + PINCH_TOP,
  };
}

// --- The gather ----------------------------------------------------------------------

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
 * Signet of Spirits' gather (#5635): only when the cast gave its caster
 * Energy, ash drawn in from a full ring round the caster to 7E1's reaching
 * hand along its pinned facing, a core point forming there. No spirit is
 * lit: which one counted is not on the wire. No Energy, or the caster
 * gone: nothing. Under reduced motion, the core point in the hand.
 */
export const SPIRIT_GATHER: ImpactArt = {
  life: (frame) => (frame.energy && casterOf(frame) !== undefined ? GATHER_SECONDS : 0),
  paintGround() {
    // The gather is all in the air, round the caster.
  },
  paintAir(painter, frame) {
    const caster = casterOf(frame);
    if (!frame.energy || caster === undefined || frame.age >= GATHER_SECONDS) {
      return;
    }
    const d = frame.shoutedFrom?.facing ?? { x: 1, y: 0 };
    if (frame.reducedMotion) {
      gatherPoint(painter, caster.feet, caster.tall, d, 1);
      return;
    }
    const t = clamp01(frame.age / GATHER_SECONDS);
    gather(painter, caster.feet, caster.tall, d, t, seeded(frame.seed + 83), fadeOf(t, false));
  },
  bounds: gatherBounds,
  casterBounds: gatherCasterBounds,
};

/** How far the gather's flakes reach past its ring, px: a flake and its rim. */
const GATHER_PAD = 4;

/** Everything the gather paints round a caster's feet at `x`, `y`: the ring, the hand on the tallest body. */
export function gatherBounds(x: number, y: number, radius: number): Box {
  const side = Math.max(GATHER_RX, radius) + GATHER_PAD;
  return {
    left: x - side,
    top: y - TALLEST_BODY - HEADROOM - 1,
    right: x + side,
    bottom: y + GATHER_RY + GATHER_PAD,
  };
}

/** What the gather paints round its caster, from the frame's caster `hand` (#5403): its ring and the hand. */
export function gatherCasterBounds(hand: Point): Box {
  const side = GATHER_RX + GATHER_PAD;
  return {
    left: hand.x - side,
    top: hand.y - GATHER_RY - GATHER_PAD - 4,
    right: hand.x + side,
    bottom: hand.y + TALLEST_BODY * CASTER_HAND + GATHER_RY + GATHER_PAD,
  };
}

// --- Destruction's burst ---------------------------------------------------------------

/** Destruction's burst (#5635): the owner whose urn it was, and each foe it hit. */
export interface DestructionBurst {
  readonly ownerId: string;
  readonly struck: readonly string[];
}

/**
 * The burst `message` is, when it is Destruction's end hitting a foe: the
 * sim names the owner and the skill, never the spirit. No foe hit, or a
 * spirit gone inside its first second, sends no message.
 */
export function destructionBurstOf(message: CombatMessage): DestructionBurst | undefined {
  if (message.cause !== "skill" || message.skillId !== "ritualist.destruction") {
    return undefined;
  }
  const struck = [
    ...new Set(
      message.events.flatMap((event) => (event.kind === "damage" ? [event.targetId] : [])),
    ),
  ];
  return struck.length > 0 ? { ownerId: message.casterSessionId, struck } : undefined;
}

/** Destruction's urn as the burst finds it: where it last stood. */
export interface BurstUrn {
  readonly at: Point;
}

/**
 * Destruction's shards, `t` 0..1 over `SHARDS_SECONDS`: with its `urn`
 * found, on `ground` a shard flying level out of the mouth to each of
 * `struck`, then on `air` standing in it; with none, each shard standing
 * alone from the start, thrown from straight on. `shown` culls each foe
 * on its own box. Under reduced motion, a shard in each foe, no flight.
 */
export function paintDestructionBurst(
  ground: SignaturePainter,
  air: SignaturePainter,
  urn: BurstUrn | undefined,
  struck: readonly ChannelBody[],
  t: number,
  reducedMotion: boolean,
  seed: number,
  shown: (box: Box) => boolean = () => true,
): void {
  const k = clamp01(t);
  const fade = fadeOf(k, reducedMotion);
  const mouth = urn === undefined ? undefined : urnMouth(urn.at);
  struck.forEach((body, index) => {
    if (!shown(shardsBounds(urn, body))) {
      return;
    }
    const from = mouth ?? { x: body.at.x, y: body.at.y + 100 };
    const flown = mouth === undefined || reducedMotion ? 1 : clamp01(k / FLIGHT_SHARE);
    if (flown < 1 && mouth !== undefined) {
      flight(ground, mouth, body, flown, fade);
      return;
    }
    shardIn(air, body, from, seeded(seed + 89 + index), { alpha: fade });
  });
}

/** How far a shard reaches round its foe's feet sideways, px: its tip, its length, its puff. */
function shardSide(radius: number): number {
  return radius + SHARD_LEN + SHARD_W + DRIFT_REACH;
}

/** Everything one of Destruction's shards paints: the flight from the urn's mouth, the shard in `body`. */
export function shardsBounds(urn: BurstUrn | undefined, { at, tall, radius }: ChannelBody): Box {
  const side = shardSide(radius);
  const shard: Box = {
    left: at.x - side,
    top: lineOf(at, tall) - 1,
    right: at.x + side,
    bottom: at.y + radius + SHARD_LEN + SHARD_W + 2,
  };
  if (urn === undefined) {
    return shard;
  }
  const mouth = urnMouth(urn.at);
  return union(shard, {
    left: mouth.x - 9,
    top: mouth.y - 9,
    right: mouth.x + 9,
    bottom: mouth.y + 9,
  });
}

// --- The blown lid ---------------------------------------------------------------------

/** How far the wind's blow is, 0..1, at `t` over its blow and fade; and how far its fade. */
function blowOf(t: number): { readonly blow: number; readonly fade: number } {
  const total = WIND_SECONDS + WIND_FADE_SECONDS;
  return {
    blow: clamp01((t * total) / WIND_SECONDS),
    fade: clamp01((t * total - WIND_SECONDS) / WIND_FADE_SECONDS),
  };
}

function facingOf(frame: SpiritFrame): Point {
  return { x: Math.cos(frame.facing), y: Math.sin(frame.facing) };
}

/**
 * Destruction's wind on `ground` (#5635), `t` 0..1 over the blow and fade:
 * its pile, and its urn with the lid thrown off toward its facing and a
 * puff from the mouth, in place of a shut lid fading; `alpha` the wind's
 * stance alpha. Every departure, a snapshot read. Under reduced motion the
 * lid lies off.
 */
export function paintBlownLid(
  ground: SignaturePainter,
  frame: SpiritFrame,
  t: number,
  alpha: number,
): void {
  paintSpiritGround(ground, { ...frame, skillId: undefined }, 1, alpha);
  lidBlown(
    ground,
    frame.at,
    facingOf(frame),
    frame.tall,
    blowOf(t).blow,
    seeded(frame.seed + 97),
    alpha,
    frame.reducedMotion,
  );
}

// --- Gaze of Fury's turn -----------------------------------------------------------------

/**
 * The spirits Gaze of Fury's cast `message` destroyed (#5635), by id: its
 * `creature-destroyed` events. Another skill's destroy brings none.
 */
export function spiritTurnsOf(message: CombatMessage): string[] {
  if (message.cause !== "skill" || message.skillId !== "ritualist.gaze-of-fury") {
    return [];
  }
  return message.events.flatMap((event) =>
    event.kind === "creature-destroyed" ? [event.targetId] : [],
  );
}

/** How the turn leaves the old spirit, `t` 0..1 over the wind's blow and fade. */
export function turnLook(
  t: number,
  reducedMotion: boolean,
): {
  readonly figureAlpha: number;
  readonly taut: number;
  readonly stanceAlpha: number;
  readonly fall: number;
  readonly markAlpha: number;
} {
  if (reducedMotion) {
    // A still: Fury standing by its arrival, the old mark lying at the feet.
    return { figureAlpha: 0, taut: 1, stanceAlpha: 1, fall: 1, markAlpha: 1 };
  }
  const { blow, fade } = blowOf(t);
  return {
    figureAlpha: Math.max(0, 1 - blow * 1.6),
    taut: 1 - blow,
    stanceAlpha: Math.max(0.25, 1 - blow * 0.8) * (1 - fade),
    fall: clamp01(blow * 1.2),
    markAlpha: Math.max(0.55, 1 - blow * 0.4) * (1 - fade),
  };
}

/**
 * The turn of the old spirit `frame` (#5635), `t` 0..1 over the wind: on
 * `ground` its stance going slack and its pile; on `air` its own kind's
 * mark knocked off the chest, thrown and falling to its feet. No wind ash:
 * board A's plain wind is not drawn for it. A spirit of no known kind
 * slackens with no mark. The figure's thinning is the scene's.
 */
export function paintSpiritTurn(
  ground: SignaturePainter,
  air: SignaturePainter,
  frame: SpiritFrame,
  t: number,
): void {
  const look = turnLook(t, frame.reducedMotion);
  paintSpiritGround(ground, frame, look.taut, look.stanceAlpha);
  const kind = spiritKind(frame.skillId);
  if (kind !== undefined && look.markAlpha > 0) {
    turn(
      air,
      kind.mark,
      frame.at,
      chestOf(frame),
      frame.tall,
      facingOf(frame),
      look.fall,
      look.markAlpha,
    );
  }
}

/**
 * Everything the turn and the blown lid paint for a spirit at `x`, `y`,
 * `tall` px high bobbing up to `bob`: board A's box, which holds the
 * knocked mark's throw and fall, and the lid thrown clear of the urn.
 */
export function turnBounds(x: number, y: number, tall: number, bob = 0): Box {
  const lid = 1.3 * 11 + LID_REACH + 4;
  return union(spiritBounds(x, y, tall, bob), {
    left: x - Math.max(lid, STANCE_REACH),
    top: lineOf({ x, y }, tall) - 1,
    right: x + Math.max(lid, STANCE_REACH),
    bottom: y + STANCE_BELOW + 4,
  });
}

export const SPIRIT_CHANNEL_SIGNATURES: SignatureTable = {
  // Channeling board F, the spirits (#5635).
  "ritualist.agony": { cast: SPIRIT_BIND, impact: AGONY_PINCH },
  "ritualist.signet-of-spirits": { impact: SPIRIT_GATHER },
  // Spawning Power board J, the signets and the lords (#5678).
  "ritualist.signet-of-creation": { impact: SPIRIT_GATHER },
};
