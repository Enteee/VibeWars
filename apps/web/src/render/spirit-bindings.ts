import type { CreatureLook } from "@vibewars/game-core";
import type { CombatMessage } from "@vibewars/game-session";

import { isSpiritLook } from "./creature-shape.js";
import { seeded } from "./dark-strikes.js";
import type { Box } from "./graphics-cull.js";
import { clamp01, easeOut } from "./signature-kit.js";
import type {
  CastArt,
  CastFrame,
  Point,
  SignaturePainter,
  SignatureTable,
  SkillSignature,
} from "./skill-signatures.js";
import { drink, SHARD_DROP, SHARD_LEN, SHARD_W } from "./spirit-channel-vocab.js";
import { lineOf, MEND_SPREAD, mendThread } from "./spirit-mend-vocab.js";
import {
  along,
  ashBand,
  ashDrift,
  ashGather,
  ashPile,
  brokenChord,
  chain,
  dir,
  DRIFT_REACH,
  flake,
  GATHER_RING,
  LAND_SPAN,
  MARK_GLOW,
  paintMark,
  paintStance,
  PILE_REACH,
  pin,
  puff,
  secondShard,
  SPIRIT_CORE,
  spiritKind,
  STAKE_TALL,
  STANCE_BELOW,
  STANCE_REACH,
  stake,
  step,
  tornRing,
  urn,
} from "./spirit-vocab.js";

/**
 * Communing, the binding (#5511, ADR-0070), Ritualist slice 7A1 of #5273
 * (docs/art/5273-spirit-bindings-study.md). Every binding ritual is cast
 * the same way, the bind: a chain of iron links laid from the hand to the
 * ground ahead, one link a sixth of the cast, snapping taut onto a stake on
 * release, dropping loose when stopped. Its spirit condenses inward onto
 * its stance as it first stands, 400 ms, and leaves on the wind, 600 ms,
 * the stakes and its pile fading after. A spirit that pays health for its
 * aura sheds ash off the torso onto a pile that stays for its life, and
 * its mark lights. The figure is the renderer's (#4428): the arrival lifts
 * and fades it in, the wind fades it out, nothing repaints it.
 */

/** The look every binding spirit wears, whichever of the twelve it is. */
export const BINDING_LOOK: CreatureLook = "binding-spirit";

// --- The bind -------------------------------------------------------------------

/** How many links the bind lays at the full cast, and how far ahead of the feet it lands, px. */
export const BIND_LINKS = 6;
export const BIND_REACH = 50;
/** How long the snap and the drop play, s. */
export const BIND_END_SECONDS = 0.3;
/** How far ash rises off the hand and how loose links scatter, px past the bind's reach. */
const BIND_SPILL = 22;

/** Where the bind's chain lands: `BIND_REACH` ahead of the feet, the way the hand is. */
export function bindEnd(frame: Pick<CastFrame, "hand" | "feet">): Point {
  const { hand, feet } = frame;
  const dx = hand.x - feet.x;
  const dy = hand.y - feet.y;
  const l = Math.hypot(dx, dy);
  const d = l === 0 ? { x: 1, y: 0 } : { x: dx / l, y: dy / l };
  return { x: feet.x + d.x * BIND_REACH, y: feet.y + d.y * BIND_REACH };
}

/** How many links the bind has laid: `ceil(progress * 6)`, one at least; all six once let go. */
export function bindLinks(frame: Pick<CastFrame, "beat">): number {
  const { beat } = frame;
  const progress = beat.phase === "released" ? 1 : beat.progress;
  return Math.max(1, Math.ceil(BIND_LINKS * clamp01(progress)));
}

/** Where the snap or the drop is, 0..1; 0 while casting. */
function endOf(frame: CastFrame): number {
  return frame.beat.phase === "casting" ? 0 : clamp01(frame.beat.since / BIND_END_SECONDS);
}

const UP = { x: 0, y: -1 };

export const SPIRIT_BIND: CastArt = {
  paintGround(painter, frame) {
    const { beat } = frame;
    const end = bindEnd(frame);
    const fade = 1 - endOf(frame);
    if (beat.phase === "released") {
      stake(painter, end, fade);
    } else if (beat.phase === "stopped") {
      // The links drop loose where they were, scattered on the ground under them.
      const rnd = seeded(frame.seed + 11);
      for (let index = 0; index < bindLinks(frame); index += 1) {
        const p = along(frame.hand, end, (index + 0.5) / BIND_LINKS);
        const q = { x: p.x + (rnd() - 0.5) * 6, y: p.y + 6 + (rnd() - 0.5) * 4 };
        chain(painter, q, { x: q.x + 2.6, y: q.y }, 1, 0, 0.8 * fade);
      }
    }
  },
  paintAir(painter, frame) {
    const { beat, hand } = frame;
    const end = bindEnd(frame);
    const rnd = seeded(frame.seed + 5);
    if (beat.phase === "stopped") {
      if (!frame.reducedMotion) {
        ashDrift(painter, hand, 4, UP, 0.7, rnd, 0.6 * (1 - endOf(frame)));
      }
      return;
    }
    const links = bindLinks(frame);
    const progress = beat.phase === "released" ? 1 : clamp01(beat.progress);
    const fade = 1 - endOf(frame);
    const sag = beat.phase === "released" ? 0 : 5 * progress;
    chain(painter, hand, along(hand, end, links / BIND_LINKS), links, sag, fade);
    if (!frame.reducedMotion) {
      ashDrift(
        painter,
        hand,
        3 + Math.round(progress * 3),
        UP,
        0.25 + progress * 0.3,
        rnd,
        0.8 * fade,
      );
    }
    if (beat.phase === "released") {
      // The last link flashes as the chain snaps taut.
      painter.fillStyle(SPIRIT_CORE, 0.5 * fade);
      painter.fillCircle(end.x, end.y - 5, 3.2);
      painter.fillStyle(SPIRIT_CORE, 0.95 * fade);
      painter.fillCircle(end.x, end.y - 5, 1.6);
    }
  },
};

/** The bind's box from the caster's hand and feet: the chain to the ground ahead and the ash off the hand. */
export function bindBounds(hand: Point, feet: Point): Box {
  const end = bindEnd({ hand, feet });
  return {
    left: Math.min(hand.x, end.x) - BIND_SPILL,
    top: Math.min(hand.y, end.y - STAKE_TALL) - BIND_SPILL - 8,
    right: Math.max(hand.x, end.x) + BIND_SPILL,
    bottom: Math.max(hand.y, end.y) + BIND_SPILL,
  };
}

/** A binding ritual's signature: its bind; its spirit's looks are keyed on the body (#5511). */
export const BINDING_RITUAL: SkillSignature = { cast: SPIRIT_BIND };

// --- The payment -----------------------------------------------------------------

/** How many flakes a payment of `amount` sheds: up to 15 three, up to 30 five, more seven. */
export function flakesFor(amount: number): number {
  return amount <= 15 ? 3 : amount <= 30 ? 5 : 7;
}

/** The most ash a pile holds, flakes: Union's longest life. */
export const PILE_CAP = 28;

/** The pile after a payment of `amount` onto `pile` flakes. */
export function pileAfter(pile: number, amount: number): number {
  return Math.min(PILE_CAP, pile + flakesFor(amount));
}

// --- Beats -----------------------------------------------------------------------

export const ARRIVE_SECONDS = 0.4;
export const WIND_SECONDS = 0.6;
/** How long the stakes and the pile take to fade once the wind has blown, s. */
export const WIND_FADE_SECONDS = 0.4;
export const LINKS_SECONDS = 0.6;
export const CRUMBLE_SECONDS = 0.5;
/** How long a payoff keeps the mark lit, s. */
export const LIT_SECONDS = 0.3;
/** How far the arrival brings the figure down from, px. */
export const ARRIVE_DROP = 10;

/** How a body stands while it arrives, `t` 0..1: its figure's lift and alpha, its chains, its mark. */
export function arrivalLook(
  t: number,
  reducedMotion: boolean,
): {
  readonly lift: number;
  readonly figureAlpha: number;
  readonly taut: number;
  readonly stanceAlpha: number;
  readonly markAlpha: number;
  readonly lit: boolean;
} {
  if (reducedMotion) {
    // A still: standing, taut, the mark lit for its first frame alone.
    return { lift: 0, figureAlpha: 1, taut: 1, stanceAlpha: 1, markAlpha: 1, lit: t <= 0 };
  }
  const k = clamp01(t);
  return {
    lift: ARRIVE_DROP * (1 - k),
    figureAlpha: Math.min(1, k * 1.2),
    taut: clamp01((k - 0.65) / 0.35),
    stanceAlpha: Math.min(1, 0.3 + k),
    markAlpha: clamp01((k - 0.5) * 2),
    lit: k > 0.9,
  };
}

/** How the wind leaves a spirit, `t` 0..1 over its blow and fade: the figure, the stance and the pile. */
export function windLook(
  t: number,
  reducedMotion: boolean,
): { readonly figureAlpha: number; readonly taut: number; readonly stanceAlpha: number } {
  const total = WIND_SECONDS + WIND_FADE_SECONDS;
  const blow = clamp01((t * total) / WIND_SECONDS);
  const fade = clamp01((t * total - WIND_SECONDS) / WIND_FADE_SECONDS);
  if (reducedMotion) {
    // The figure at half alpha for the blow, then gone; the stakes and the pile left.
    return { figureAlpha: blow < 1 ? 0.5 : 0, taut: 1, stanceAlpha: 1 };
  }
  return {
    figureAlpha: Math.max(0, 1 - blow * 1.1),
    taut: 1 - blow,
    stanceAlpha: Math.max(0.25, 1 - blow * 0.8) * (1 - fade),
  };
}

/** One spirit as its standing look, arrival or wind sees it. */
export interface SpiritFrame {
  /** Its feet, world px, lifted by its layer, and the way it faces, radians. */
  readonly at: Point;
  readonly facing: number;
  /** How tall the figure stands, px, and how far it bobs over its feet. */
  readonly tall: number;
  readonly bob: number;
  /** The skill that summoned it, which picks its stance and mark; `undefined` for none. */
  readonly skillId: string | undefined;
  /** The ash on its pile, flakes. */
  readonly pile: number;
  readonly reducedMotion: boolean;
  readonly seed: number;
}

/** Where the mark sits on a figure `tall` px high: at the chest. */
export function chestOf(frame: Pick<SpiritFrame, "at" | "tall" | "bob">, lift = 0): Point {
  return { x: frame.at.x, y: frame.at.y - frame.tall * 0.55 - frame.bob - lift };
}

function facingOf(frame: SpiritFrame): Point {
  return { x: Math.cos(frame.facing), y: Math.sin(frame.facing) };
}

/** The ground under a spirit: its stance, chains `taut` 0..1, and its pile, at `alpha`. */
export function paintSpiritGround(
  painter: SignaturePainter,
  frame: SpiritFrame,
  taut = 1,
  alpha = 1,
): void {
  if (frame.pile > 0) {
    ashPile(painter, frame.at, frame.pile, seeded(frame.seed + 3), alpha);
  }
  const kind = spiritKind(frame.skillId);
  if (kind !== undefined) {
    paintStance(painter, kind.stance, frame.at, facingOf(frame), taut, alpha, kind.lid === true);
  }
}

/** The mark at a spirit's chest, `lift` px over it, lit or not, at `alpha`: none for an unknown kind. */
export function paintSpiritMark(
  painter: SignaturePainter,
  frame: SpiritFrame,
  lit: boolean,
  alpha = 1,
  lift = 0,
): void {
  const kind = spiritKind(frame.skillId);
  if (kind !== undefined && alpha > 0) {
    paintMark(painter, kind.mark, chestOf(frame, lift), lit, alpha);
  }
}

/** The arrival's ash, gathering inward to where the figure condenses: none under reduced motion. */
export function paintArrivalAsh(painter: SignaturePainter, frame: SpiritFrame, t: number): void {
  if (!frame.reducedMotion && t < 0.95) {
    ashGather(painter, frame.at, 10, clamp01(t), seeded(frame.seed + 17), 0.9);
  }
}

/** The wind's ash off the torso, up and away, `t` 0..1 over its blow and fade: none under reduced motion. */
export function paintWindAsh(painter: SignaturePainter, frame: SpiritFrame, t: number): void {
  const blow = clamp01((t * (WIND_SECONDS + WIND_FADE_SECONDS)) / WIND_SECONDS);
  if (!frame.reducedMotion && blow < 1) {
    ashDrift(
      painter,
      { x: frame.at.x, y: frame.at.y - frame.tall * 0.5 },
      7,
      { x: 0.33, y: -0.94 },
      blow,
      seeded(frame.seed + 23),
      0.9,
    );
  }
}

/** How far the snapped links lie from the feet, px. */
const SNAPPED_SPREAD = 9;

/** Three snapped links on the ground at a killed spirit's feet `at`, `t` 0..1. */
export function paintSnapped(painter: SignaturePainter, at: Point, t: number, seed: number): void {
  const rnd = seeded(seed + 29);
  const alpha = 0.9 * (1 - clamp01((t - 0.6) / 0.4));
  for (let index = 0; index < 3; index += 1) {
    const q = { x: at.x + (rnd() - 0.5) * 2 * SNAPPED_SPREAD, y: at.y + 2 + (rnd() - 0.5) * 5 };
    chain(painter, q, { x: q.x + 2.9, y: q.y + 0.6 }, 1, 0, alpha);
  }
}

/** The crumble's `n` flakes falling off the torso of a spirit's standing figure to its feet, `t` 0..1. */
export function paintCrumble(
  painter: SignaturePainter,
  { at, tall }: Pick<SpiritFrame, "at" | "tall">,
  n: number,
  t: number,
  seed: number,
): void {
  const rnd = seeded(seed + 31);
  const k = clamp01(t);
  for (let index = 0; index < n; index += 1) {
    const x = at.x + (rnd() - 0.5) * 14 + (rnd() - 0.5) * 6 * k;
    const y0 = at.y - tall * 0.6 + rnd() * tall * 0.3;
    const y = y0 + (at.y + 2 - y0) * Math.min(1, k * (0.35 + rnd() * 0.7));
    flake(painter, { x, y }, 1.8 + rnd() * 1.3, rnd, 1 - clamp01((k - 0.8) / 0.2));
  }
}

/**
 * Everything a spirit's looks may paint for a body at `x`, `y`, a figure
 * `tall` px high bobbing up to `bob`: its stance, pile and snapped links,
 * the arrival's ring of ash, the wind's drift and the crumble, its mark.
 */
export function spiritBounds(x: number, y: number, tall: number, bob = 0): Box {
  const side = Math.max(STANCE_REACH, (GATHER_RING + 4) * 1.3 + 3.2, DRIFT_REACH + 4, PILE_REACH);
  const top = Math.max(
    tall * 0.55 + bob + ARRIVE_DROP + MARK_GLOW,
    12 + (GATHER_RING + 4) * 1.3 * 0.7 + 3.2,
    tall * 0.5 + DRIFT_REACH + 4,
  );
  return { left: x - side, top: y - top - 2, right: x + side, bottom: y + STANCE_BELOW + 4 };
}

// --- Arrivals and departures -------------------------------------------------------

/**
 * Where a spirit was last seen: what its wind, or a nature spirit's plain end
 * (#5607), needs once it is gone.
 */
export interface SpiritSeen {
  readonly id: string;
  /** Binding or nature (#5607): the scene ends each its own way. */
  readonly creatureLook: CreatureLook;
  readonly position: Point;
  readonly layer: number;
  readonly radius: number;
  readonly facing: number;
  readonly team: number;
  readonly ownerId: string | undefined;
  readonly creatureSkillId: string | undefined;
}

/** What `spiritChanges` reads off a body. */
export interface SpiritBody {
  readonly id: string;
  readonly position: Point;
  readonly layer: number;
  readonly radius: number;
  readonly facing: number;
  readonly creatureLook: CreatureLook | undefined;
  readonly creatureSkillId: string | undefined;
  readonly ownerId: string | undefined;
  readonly dead: boolean;
}

/**
 * The spirits that arrived and left between `previous` and `actors`, and
 * what to remember for the next snapshot: `risenChanges`' contract. An
 * arrival is a living spirit, binding or nature (#5607), whose id was not
 * seen; a departure, a seen id that is gone. With no `previous`, a scene's
 * first snapshot, nothing arrived.
 */
export function spiritChanges<T extends SpiritBody>(
  previous: ReadonlyMap<string, SpiritSeen> | undefined,
  actors: readonly T[],
  teamOf: (actor: T) => number,
): { arrived: T[]; left: SpiritSeen[]; seen: Map<string, SpiritSeen> } {
  const seen = new Map<string, SpiritSeen>();
  const arrived: T[] = [];
  for (const actor of actors) {
    const look = actor.creatureLook;
    if (look === undefined || !isSpiritLook(look) || actor.dead) {
      continue;
    }
    seen.set(actor.id, {
      id: actor.id,
      creatureLook: look,
      position: actor.position,
      layer: actor.layer,
      radius: actor.radius,
      facing: actor.facing,
      team: teamOf(actor),
      ownerId: actor.ownerId,
      creatureSkillId: actor.creatureSkillId,
    });
    if (previous !== undefined && !previous.has(actor.id)) {
      arrived.push(actor);
    }
  }
  const left =
    previous === undefined
      ? []
      : [...previous].filter(([id]) => !seen.has(id)).map(([, last]) => last);
  return { arrived, left, seen };
}

// --- The shooters' lands and Restoration's burst (#5512) ---------------------------

/**
 * The binding spirits that shoot: their own weapon message carries their
 * land. Board A's six, and Channeling board F's Fury and Bloodsong (#5635).
 */
export const SPIRIT_SHOOTERS: ReadonlySet<string> = new Set([
  "ritualist.pain",
  "ritualist.anguish",
  "ritualist.shadowsong",
  "ritualist.dissonance",
  "ritualist.disenchantment",
  "ritualist.wanderlust",
  "ritualist.gaze-of-fury",
  "ritualist.bloodsong",
]);

/** How long a land plays, s; the shooter's lit mark is `LIT_SECONDS`. */
export const LAND_SECONDS = 0.4;
/** How long Restoration's burst plays, from the urn's tip to the ash settled, s. */
export const BURST_SECONDS = 0.8;

/** What `spiritShotOf` reads off a snapshot creature. */
export interface ShotCreature {
  readonly look: CreatureLook;
  readonly skillId: string | null;
}

/** One shooter's shot that landed something (#5512): its own events in its one weapon message. */
export interface SpiritShot {
  readonly spiritId: string;
  /** The skill that summoned the shooter: one of `SPIRIT_SHOOTERS`. */
  readonly kind: string;
  /** The body it landed on: Bloodsong's `life-stolen`'s, else the first `damage`'s, else the first payoff's. */
  readonly targetId: string | undefined;
  /** Its `damage` events on the target: Anguish's double is 2. */
  readonly damages: number;
  /** Each payoff, read only for its own kind's spirit. */
  readonly blinded: boolean;
  readonly interrupted: boolean;
  readonly removed: boolean;
  readonly knockedDown: boolean;
  /** Bloodsong's drink (#5635): a `life-stolen` on the target. */
  readonly drank: boolean;
  /** Bloodsong's steal back (#5635): a `heal` on the spirit itself in the same message, as it drank. */
  readonly stoleBack: boolean;
  /** The health it paid for the shot, its `sacrifice` on itself (Wanderlust's 54); 0 for none. */
  readonly sacrifice: number;
}

/** The event each shooter's land beyond the puff keys on. */
const PAYOFF: Readonly<Record<string, string>> = {
  "ritualist.shadowsong": "status-applied",
  "ritualist.dissonance": "interrupted",
  "ritualist.disenchantment": "status-removed",
  "ritualist.wanderlust": "knocked-down",
  // Its blow deals 0 and logs no `damage` (#5635): the steal is the land.
  "ritualist.bloodsong": "life-stolen",
};

/**
 * The shot `message` is, when it is a shooting binding spirit's weapon
 * message that landed: `creatureOf` is a body's creature in the snapshot.
 * A player's or a minion's swing, a holder's, and a missed, blocked or
 * obstructed shot, which has no payoff event, bring nothing.
 */
export function spiritShotOf(
  message: CombatMessage,
  creatureOf: (id: string) => ShotCreature | undefined,
): SpiritShot | undefined {
  if (message.cause !== "weapon") {
    return undefined;
  }
  const spiritId = message.casterSessionId;
  const creature = creatureOf(spiritId);
  const kind = creature?.skillId ?? undefined;
  if (creature?.look !== BINDING_LOOK || kind === undefined || !SPIRIT_SHOOTERS.has(kind)) {
    return undefined;
  }
  const payoff = message.events.find(
    (event) =>
      event.kind === PAYOFF[kind] &&
      (event.kind !== "status-applied" || event.statusId === "blind"),
  );
  const payoffTarget = payoff !== undefined && "targetId" in payoff ? payoff.targetId : undefined;
  // Bloodsong's drink is preferred over a `damage` that also lands (#5635): its target is the steal's.
  const targetId =
    (PAYOFF[kind] === "life-stolen" ? payoffTarget : undefined) ??
    message.events.find((event) => event.kind === "damage")?.targetId ??
    payoffTarget;
  const on = (kinds: string): boolean =>
    PAYOFF[kind] === kinds &&
    payoff !== undefined &&
    "targetId" in payoff &&
    payoff.targetId === targetId;
  const damages = message.events.filter(
    (event) => event.kind === "damage" && event.targetId === targetId,
  ).length;
  const sacrifice = message.events.reduce(
    (sum, event) =>
      event.kind === "sacrifice" && event.targetId === spiritId ? sum + event.amount : sum,
    0,
  );
  const drank = on("life-stolen");
  const shot = {
    spiritId,
    kind,
    targetId,
    damages,
    blinded: on("status-applied"),
    interrupted: on("interrupted"),
    removed: on("status-removed"),
    knockedDown: on("knocked-down"),
    drank,
    stoleBack:
      drank && message.events.some((event) => event.kind === "heal" && event.targetId === spiritId),
    sacrifice,
  };
  const landed =
    damages > 0 ||
    shot.blinded ||
    shot.interrupted ||
    shot.removed ||
    shot.knockedDown ||
    shot.drank;
  return landed || sacrifice > 0 ? shot : undefined;
}

/** Restoration's burst (#5512): the owner whose urn tipped, and the bodies it raised. */
export interface RestorationBurst {
  readonly ownerId: string;
  readonly raised: readonly string[];
}

/** The burst `message` is, when it is Restoration's end raising someone; nobody raised sends no message. */
export function restorationBurstOf(message: CombatMessage): RestorationBurst | undefined {
  if (message.cause !== "skill" || message.skillId !== "ritualist.restoration") {
    return undefined;
  }
  const raised = message.events.flatMap((event) =>
    event.kind === "resurrected" ? [event.targetId] : [],
  );
  return raised.length > 0 ? { ownerId: message.casterSessionId, raised } : undefined;
}

/**
 * `ownerId`'s Restoration in `bodies`, the drawn ones first and then the
 * just-left: an id join, never a time. The sim kills an owner's older
 * Restoration before it binds another, so the match is unique.
 */
export function urnOf<T extends Pick<SpiritSeen, "ownerId" | "creatureSkillId">>(
  ownerId: string,
  bodies: Iterable<T>,
): T | undefined {
  for (const body of bodies) {
    if (body.ownerId === ownerId && body.creatureSkillId === "ritualist.restoration") {
      return body;
    }
  }
  return undefined;
}

/** A body a land or the burst draws on: its feet, how tall it stands and its radius, px. */
export interface LandBody {
  readonly at: Point;
  readonly tall: number;
  readonly radius: number;
}

/** Where on a body `tall` px high a land sits: the hit at the chest, the band at the eyes, the chord at the hands. */
const HIT_AT = 0.55;
export const EYES_AT = 0.85;
const HANDS_AT = 0.45;

function heightOf(body: LandBody, share: number): Point {
  return { x: body.at.x, y: body.at.y - body.tall * share };
}

/**
 * `shot`'s land on `target`, `t` 0..1 over `LAND_SECONDS`, shot from
 * `from` (the shooter's feet; straight on when unknown): on `air` the
 * puff, the second shard, the band, the chord and the torn ring, on
 * `ground` the pin. Bloodsong's drink (#5635) takes the puff's place on
 * `air`, and its steal back runs on `ground` from the target's feet to the
 * shooter's, `fromTall` px high, the mend climbing it on `air`, only on its
 * heal and with the shooter known. Under reduced motion each is a still
 * held the whole land, the torn ring at its half-way frame, the steal back
 * laid whole; the puff, one frame.
 */
export function paintSpiritLand(
  air: SignaturePainter,
  ground: SignaturePainter,
  shot: SpiritShot,
  target: LandBody,
  from: Point | undefined,
  t: number,
  reducedMotion: boolean,
  seed: number,
  fromTall?: number,
): void {
  const k = clamp01(t);
  const fade = 1 - clamp01((k - 0.7) / 0.3);
  const d = from === undefined ? { x: 0, y: 1 } : dir(from, target.at);
  const hit = step(heightOf(target, HIT_AT), d, -target.radius * 0.6);
  if (shot.drank) {
    // The drink is preferred over the plain land whenever the steal landed (#5635).
    const thrower = from ?? step(target.at, d, -100);
    drink(air, target, thrower, reducedMotion ? 1 : k, seeded(seed + 37), fade);
    if (shot.stoleBack && from !== undefined && fromTall !== undefined) {
      mendThread(
        ground,
        air,
        target.at,
        from,
        fromTall,
        reducedMotion ? 1 : k,
        seeded(seed + 43),
        fade,
      );
    }
  } else if (shot.damages > 0 && (!reducedMotion || k * LAND_SECONDS < PUFF_STILL_SECONDS)) {
    puff(air, hit, d, reducedMotion ? 0.3 : k, seeded(seed + 37), fade);
  }
  if (shot.kind === "ritualist.anguish" && shot.damages >= 2) {
    secondShard(air, step(hit, d, target.radius * 0.1), d, fade);
  }
  if (shot.blinded) {
    const eyes = heightOf(target, EYES_AT);
    ashBand(air, eyes, reducedMotion ? 1 : easeOut(clamp01(k / 0.3)), fade);
    if (!reducedMotion) {
      ashDrift(air, eyes, 4, UP, k * 0.6, seeded(seed + 41), 0.7 * fade);
    }
  }
  if (shot.interrupted) {
    const snap = reducedMotion ? 1 : easeOut(clamp01(k / 0.4));
    brokenChord(air, heightOf(target, HANDS_AT), 3 * snap, reducedMotion ? 1 : 1 - k, fade);
  }
  if (shot.removed) {
    const slide = reducedMotion ? 0.5 : k;
    const c = { x: target.at.x, y: target.at.y - target.tall * HIT_AT * (1 - slide) };
    tornRing(air, c, target.radius + 3 + 6 * slide, (1 - slide * 0.6) * fade);
  }
  if (shot.knockedDown) {
    pin(ground, target.at, target.radius, reducedMotion ? 1 : easeOut(clamp01(k / 0.25)), fade);
  }
}

/** How long the reduced-motion puff shows, s: one frame at the slowest frame the scene draws. */
const PUFF_STILL_SECONDS = 0.05;

/**
 * Everything a land may paint on a body at `at`, `tall` px high and
 * `radius` round; with `back`, Bloodsong's shooter (#5635), its steal back
 * along the ground to it and the mend climbing it.
 */
export function landBounds({ at, tall, radius }: LandBody, back?: LandBody): Box {
  const side = Math.max(radius + DRIFT_REACH, radius + 9 + 2, LAND_SPAN + 6);
  // The drink's shard thrown from straight under, and its flakes pulled out toward a shooter below.
  const drunk = radius * 0.45 + SHARD_LEN + SHARD_W + SHARD_DROP + 2;
  const below = Math.max(radius * 0.6 + 7 + 2, (radius + 9) * 0.45 + 2, drunk + 6);
  const land: Box = {
    left: at.x - side,
    top: at.y - Math.max(tall * HIT_AT, tall * EYES_AT) - DRIFT_REACH - 4,
    right: at.x + side,
    bottom: at.y + below + 2,
  };
  if (back === undefined) {
    return land;
  }
  const spread = MEND_SPREAD + 2;
  return {
    left: Math.min(land.left, back.at.x - spread),
    top: Math.min(land.top, lineOf(back.at, back.tall) - 1),
    right: Math.max(land.right, back.at.x + spread),
    bottom: Math.max(land.bottom, back.at.y + back.tall * 0.2 + 9),
  };
}

/** How big the urn draws in the burst, over its stance. */
const BURST_URN = 1.6;

/**
 * Restoration's burst, `t` 0..1 over `BURST_SECONDS`: on `ground` the urn
 * tipping at `urnAt` toward the first raised body and the ash running along
 * the ground to each of `raised`; on `air` the ash gathering into each, a
 * core settling in. With no urn known the ash only settles at each raised
 * body. Under reduced motion, the tipped urn and the ash settled, no running.
 */
export function paintRestorationBurst(
  ground: SignaturePainter,
  air: SignaturePainter,
  urnAt: Point | undefined,
  raised: readonly LandBody[],
  t: number,
  reducedMotion: boolean,
  seed: number,
): void {
  const k = reducedMotion ? 1 : clamp01(t);
  const fade = 1 - clamp01((clamp01(t) - 0.85) / 0.15);
  const rnd = seeded(seed + 43);
  if (urnAt !== undefined) {
    const first = raised[0];
    urn(
      ground,
      urnAt,
      first === undefined ? 0 : Math.min(1, k * 2),
      first === undefined ? { x: 1, y: 0 } : dir(urnAt, first.at),
      fade,
      BURST_URN,
    );
  }
  for (const body of raised) {
    if (urnAt !== undefined && !reducedMotion) {
      const d = dir(urnAt, body.at);
      const reach = Math.min(1, k * 1.4);
      const from = step(urnAt, d, 5);
      const to = step(body.at, d, -body.radius);
      for (let index = 0; index < 6; index += 1) {
        const p = along(from, to, ((index + 0.5) / 6) * reach);
        flake(
          ground,
          { x: p.x + (rnd() - 0.5) * 5, y: p.y + (rnd() - 0.5) * 3 },
          1.9 + rnd() * 1.2,
          rnd,
          0.9 * fade,
        );
      }
    }
    const settle = urnAt === undefined ? k : clamp01((k - 0.6) / 0.4);
    if (settle > 0) {
      ashGather(air, body.at, 8, settle, rnd, 0.9 * fade);
      air.fillStyle(SPIRIT_CORE, 0.6 * settle * fade);
      air.fillCircle(body.at.x, body.at.y - 12 * (1 - settle), 3 * settle);
    }
  }
}

/** Everything the burst may paint: the urn at `urnAt`, the run and the settle at each of `raised`. */
export function burstBounds(urnAt: Point | undefined, raised: readonly LandBody[]): Box {
  const gather = (GATHER_RING + 4) * 1.3 + 3.2;
  const boxes: Box[] = raised.map(({ at }) => ({
    left: at.x - gather,
    top: at.y - 12 - gather * 0.7,
    right: at.x + gather,
    bottom: at.y - 12 + gather * 0.7,
  }));
  if (urnAt !== undefined) {
    // The tipped urn slides 5 toward the body, its mouth 4.2 past its centre and 3.4 wide.
    const reach = 1.3 * BURST_URN * (5 + 4.2 + 3.4) + 4;
    boxes.push({
      left: urnAt.x - reach,
      top: urnAt.y - reach,
      right: urnAt.x + reach,
      bottom: urnAt.y + reach,
    });
  }
  return {
    left: Math.min(...boxes.map((box) => box.left)),
    top: Math.min(...boxes.map((box) => box.top)),
    right: Math.max(...boxes.map((box) => box.right)),
    bottom: Math.max(...boxes.map((box) => box.bottom)),
  };
}

export const SPIRIT_BINDINGS_SIGNATURES: SignatureTable = {
  // Communing board A, the holders (#5511): the bind; the spirit's looks are keyed on its body.
  "ritualist.shelter": BINDING_RITUAL,
  "ritualist.union": BINDING_RITUAL,
  "ritualist.displacement": BINDING_RITUAL,
  "ritualist.earthbind": BINDING_RITUAL,
  "ritualist.soothing": BINDING_RITUAL,
  // The shooters and Restoration (#5512): the bind; the lands and the burst read their messages.
  "ritualist.pain": BINDING_RITUAL,
  "ritualist.anguish": BINDING_RITUAL,
  "ritualist.shadowsong": BINDING_RITUAL,
  "ritualist.dissonance": BINDING_RITUAL,
  "ritualist.disenchantment": BINDING_RITUAL,
  "ritualist.wanderlust": BINDING_RITUAL,
  "ritualist.restoration": BINDING_RITUAL,
  // Restoration board C, the menders (#5570): the bind; the two that heal one ally at a time thread
  // their pulse along the ground, Life's rain reads its own message.
  "ritualist.recuperation": BINDING_RITUAL,
  "ritualist.life": BINDING_RITUAL,
  "ritualist.recovery": BINDING_RITUAL,
  // Channeling board F, the spirits (#5635): Gaze of Fury lays its chain along the facing to the
  // spirit it turns, the three binds; Agony pinches each foe a pulse hurt, the signet gathers ash
  // into its caster's hand on Energy. The shots, the burst and the turn read their messages.
  "ritualist.bloodsong": BINDING_RITUAL,
  "ritualist.destruction": BINDING_RITUAL,
  // Spawning Power board I, the creation triggers and the spirit (#5672).
  "ritualist.empowerment": BINDING_RITUAL,
};
