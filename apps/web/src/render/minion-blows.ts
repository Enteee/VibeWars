import type { CreatureLook } from "@vibewars/game-core";
import type { CombatMessage } from "@vibewars/game-session";

import {
  DARK_DEEP,
  DARK_PULSE,
  DARK_SMOKE,
  darkPulse,
  droplet,
  lifeThread,
  MAROON,
  MAROON_DEEP,
  MAROON_LIT,
  type ThreadBeat,
  type ThreadLook,
} from "./dark-strikes.js";
import { colourOf, paintClot } from "./dark-rot.js";
import { clamp01, easeOut, STILL_FLASH } from "./fire-signatures.js";
import type { Point, SignaturePainter } from "./skill-signatures.js";

/**
 * The minion blows (#5416, Necromancer slice 4G of #5273): the looks a
 * minion's own swing carries, from `docs/art/5273-dark-risen-study.md`
 * rows 4, 5 and 11. A minion's swing is a `cause: "weapon"` message, which
 * `signatureStrikeOf` never reads, so this rides the events already in it:
 * the Vampiric Horror's share as a `heal` on the owner, the Jagged
 * Horror's Bleeding, and Order of Undeath's price as a `health-loss` on
 * the owner. A plain swing brings nothing.
 *
 * Every look is pure: the same bodies and age paint the same shapes. Under
 * reduced motion each holds a still: the thread arrived, the clot
 * collapsed, the droplet halfway down.
 */

/** How long a blow plays, s. */
export const MINION_BLOW_SECONDS = 0.6;
/** The feed's life thread: when it leaves the ribs, s, and how long it runs to the hand (row 4). */
const FEED_FROM = 0.05;
const FEED_SECONDS = 0.25;
/** The feed's thread: a maroon cord over Blood's smoke, wide enough to read in a fight. */
const FEED_THREAD: ThreadLook = { width: 3.4, amp: 1.5, sag: 2, drops: 4 };
/** The cord's widths, px: its dark edge, its body and its pale core. */
const CORD = 3.4;
const CORD_BODY = 2.2;
const CORD_CORE = 0.9;
/** The thread's pulse at the hand, px, and how long it beats, s. */
const FEED_PULSE = 7;
const PULSE_SECONDS = 0.2;
/** The bite's bead at the wound, px, and how long it swells, s. */
const BEAD = 3.5;
const BEAD_SWELL = 0.08;
/** The clot: the share of the blow it collapses in (row 5). */
const CLOT_COLLAPSE = 0.7;
/** The jag's gash at the wound, px off it, and its drops to the hem: how many, how big, px. */
const GASH: readonly (readonly [number, number])[] = [
  [-4, -4],
  [-1, -1.5],
  [-2.5, 0.5],
  [1, 2],
  [0, 3.5],
  [3, 5],
];
const GASH_DROPS = 3;
const GASH_DROP = 2.2;
/** The Order's dark edge on the hit, radii, and how long it opens, s (row 11). */
const EDGE = 1;
const EDGE_OPEN = 0.1;
/** The Order's droplet: how far it falls off the chest, px, and how long, s. */
const DROP_FALL = 12;
const DROP_SECONDS = 0.4;
const DROP = 3.5;
/** How far past a body its blow may paint, px, beyond its radius. */
export const BLOW_MARGIN = 10;
/** A body's chest and hand, shares of its height up; the hand radii across. */
const CHEST_AT = 0.55;
const HAND_AT = 0.45;
const HAND_SIDE = 0.95;
/** The hem: radii toward the blow, and radii below the middle, as the study places Bleeding. */
const MIDDLE_AT = 0.45;
const HEM_FRONT = 0.25;
const HEM_DOWN = 0.75;

/** A minion's swing, as far as its looks need: who swung, for whom, and what it carried. */
export interface MinionBlow {
  readonly minionId: string;
  readonly look: CreatureLook;
  readonly ownerId: string;
  /** The body with a `damage` event; `undefined` for none. */
  readonly targetId: string | undefined;
  /** It left Bleeding on the target: the Jagged Horror's. */
  readonly bled: boolean;
  /** Its owner was healed in it: the Vampiric Horror's share. */
  readonly fed: boolean;
  /** Its owner lost health in it: Order of Undeath's price. */
  readonly ownerPaid: boolean;
}

/** A creature as the snapshot has it: its look and whom it answers to. */
export interface BlowCreature {
  readonly look: CreatureLook;
  readonly ownerId: string | null;
}

/**
 * The blow `message` is, when it is a minion's weapon swing or shot that
 * carried a look: `creatureOf` is a body's creature in the snapshot. A
 * player's swing, a masterless creature's and a plain one bring nothing.
 */
export function minionBlowOf(
  message: CombatMessage,
  creatureOf: (id: string) => BlowCreature | undefined,
): MinionBlow | undefined {
  if (message.cause !== "weapon") {
    return undefined;
  }
  const creature = creatureOf(message.casterSessionId);
  const ownerId = creature?.ownerId ?? null;
  if (creature === undefined || ownerId === null) {
    return undefined;
  }
  let targetId: string | undefined;
  let fed = false;
  let ownerPaid = false;
  for (const event of message.events) {
    if (event.kind === "damage" && targetId === undefined) {
      targetId = event.targetId;
    } else if (event.kind === "heal" && event.targetId === ownerId) {
      fed = true;
    } else if (event.kind === "health-loss" && event.targetId === ownerId) {
      ownerPaid = true;
    }
  }
  const bled = message.events.some(
    (event) =>
      event.kind === "status-applied" &&
      event.statusId === "bleeding" &&
      event.targetId === targetId,
  );
  if (!bled && !fed && !ownerPaid) {
    return undefined;
  }
  return {
    minionId: message.casterSessionId,
    look: creature.look,
    ownerId,
    targetId,
    bled,
    fed,
    ownerPaid,
  };
}

/** A body's feet, height and radius, world px. */
export interface BlowBody {
  readonly at: Point;
  readonly tall: number;
  readonly radius: number;
}

/** The bodies a blow is drawn on, where each is now; `undefined` for one not in view. */
export interface BlowBodies {
  readonly minion: BlowBody | undefined;
  readonly target: BlowBody | undefined;
  readonly owner: BlowBody | undefined;
}

/** The box a blow paints inside: its bodies', each `BLOW_MARGIN` past its radius; `undefined` for none. */
export function minionBlowBounds(
  bodies: BlowBodies,
): { left: number; top: number; right: number; bottom: number } | undefined {
  const present = [bodies.minion, bodies.target, bodies.owner].flatMap((body) => body ?? []);
  if (present.length === 0) {
    return undefined;
  }
  const out = (body: BlowBody): number => body.radius + BLOW_MARGIN;
  return {
    left: Math.min(...present.map((body) => body.at.x - out(body))),
    top: Math.min(...present.map((body) => body.at.y - body.tall - out(body))),
    right: Math.max(...present.map((body) => body.at.x + out(body))),
    bottom: Math.max(...present.map((body) => body.at.y + out(body))),
  };
}

function chestOf(body: BlowBody): Point {
  return { x: body.at.x, y: body.at.y - body.tall * CHEST_AT };
}

/** Which side of `body` faces `toward`: right when straight above or below. */
function sideOf(body: BlowBody, toward: BlowBody | undefined): 1 | -1 {
  return toward !== undefined && toward.at.x < body.at.x ? -1 : 1;
}

/** The owner's hand toward the minion, where the feed arrives. */
function handOf(owner: BlowBody, minion: BlowBody | undefined): Point {
  return {
    x: owner.at.x + HAND_SIDE * owner.radius * sideOf(owner, minion),
    y: owner.at.y - owner.tall * HAND_AT,
  };
}

/** The wound: the target's chest, on the side the blow came from. */
function woundOf(target: BlowBody, minion: BlowBody | undefined): Point {
  const chest = chestOf(target);
  return { x: chest.x + 0.5 * target.radius * sideOf(target, minion), y: chest.y };
}

/** The hem, low on the front toward the minion, where Bleeding's clot lands. */
function hemOf(target: BlowBody, minion: BlowBody | undefined): Point {
  return {
    x: target.at.x + HEM_FRONT * target.radius * sideOf(target, minion),
    y: target.at.y - target.tall * MIDDLE_AT + HEM_DOWN * target.tall * 0.5,
  };
}

/** How much of a blow is left past `from` s: whole, then gone by its end; whole under reduced motion. */
function fade(age: number, from: number, reducedMotion: boolean): number {
  return reducedMotion ? 1 : 1 - clamp01((age - from) / (MINION_BLOW_SECONDS - from));
}

/** The feed's thread `age` s in: leaving the ribs, accelerating to the hand; arrived under reduced motion. */
function feedBeat(age: number, reducedMotion: boolean): ThreadBeat {
  if (reducedMotion) {
    return { k: 1, alpha: 1, sway: 0, pulse: 1 };
  }
  const t = clamp01((age - FEED_FROM) / FEED_SECONDS);
  const arrived = age - FEED_FROM - FEED_SECONDS;
  return {
    k: t * t,
    alpha: fade(age, FEED_FROM + FEED_SECONDS * 0.8, false),
    sway: age * 9,
    pulse: arrived < 0 ? 0 : 1 - clamp01(arrived / PULSE_SECONDS),
  };
}

/** The vampiric bite (row 4): a maroon bead at the wound, Blood's life thread from the ribs to the hand. */
function paintFeed(
  painter: SignaturePainter,
  bodies: BlowBodies,
  age: number,
  reducedMotion: boolean,
  seed: number,
): void {
  const { minion, target, owner } = bodies;
  if (target !== undefined) {
    const swell = reducedMotion ? 1 : easeOut(clamp01(age / BEAD_SWELL));
    droplet(
      painter,
      woundOf(target, minion),
      BEAD * swell,
      { x: 0, y: 1 },
      0,
      fade(age, 0.2, reducedMotion),
    );
  }
  if (minion === undefined || owner === undefined) {
    return;
  }
  const beat = feedBeat(age, reducedMotion);
  const hand = handOf(owner, minion);
  const chest = chestOf(minion);
  lifeThread(painter, chest, hand, seed, beat, FEED_THREAD);
  if (beat.k > 0 && beat.alpha > 0) {
    const end = {
      x: chest.x + (hand.x - chest.x) * beat.k,
      y: chest.y + (hand.y - chest.y) * beat.k,
    };
    for (const [width, colour, alpha] of [
      [CORD, MAROON_DEEP, 0.85],
      [CORD_BODY, MAROON, 1],
      [CORD_CORE, MAROON_LIT, 0.95],
    ] as const) {
      painter.lineStyle(width, colour, alpha * beat.alpha);
      painter.lineBetween(chest.x, chest.y, end.x, end.y);
    }
  }
  darkPulse(painter, hand, FEED_PULSE, beat.pulse * beat.alpha);
}

/** Bleeding's clot (row 5), collapsing at the target's hem. */
function paintBled(
  painter: SignaturePainter,
  bodies: BlowBodies,
  age: number,
  reducedMotion: boolean,
): void {
  if (bodies.target === undefined) {
    return;
  }
  const collapse = MINION_BLOW_SECONDS * CLOT_COLLAPSE;
  const k = reducedMotion ? 1 : easeOut(clamp01(age / collapse));
  paintClot(
    painter,
    hemOf(bodies.target, bodies.minion),
    colourOf("bleeding"),
    k,
    fade(age, collapse, reducedMotion),
  );
  // The jag: a torn gash at the wound, shedding drops to the hem, so the
  // bleed reads in a fight before the clot settles.
  const wound = woundOf(bodies.target, bodies.minion);
  const alpha = fade(age, collapse, reducedMotion);
  const torn = GASH.map(([x, y]) => ({ x: wound.x + x, y: wound.y + y }));
  for (const [width, colour, strength] of [
    [3, MAROON_DEEP, 0.9],
    [1.8, MAROON, 1],
    [0.8, MAROON_LIT, 0.9],
  ] as const) {
    painter.lineStyle(width, colour, strength * alpha);
    for (let index = 1; index < torn.length; index += 1) {
      const from = torn[index - 1];
      const to = torn[index];
      if (from !== undefined && to !== undefined) {
        painter.lineBetween(from.x, from.y, to.x, to.y);
      }
    }
  }
  const hem = hemOf(bodies.target, bodies.minion);
  for (let drop = 0; drop < GASH_DROPS; drop += 1) {
    const t = reducedMotion ? (drop + 1) / (GASH_DROPS + 1) : clamp01(age / collapse - drop * 0.25);
    if (t <= 0) {
      continue;
    }
    const at = { x: wound.x + (hem.x - wound.x) * t, y: wound.y + (hem.y - wound.y) * t * t };
    droplet(painter, at, GASH_DROP, { x: 0, y: 1 }, reducedMotion ? 0 : t, alpha);
  }
}

/** Order of Undeath's beat (row 11): the hit's dark edge, and one droplet off the owner's chest. */
function paintPaid(
  painter: SignaturePainter,
  bodies: BlowBodies,
  age: number,
  reducedMotion: boolean,
): void {
  const { minion, target, owner } = bodies;
  if (target !== undefined) {
    const at = woundOf(target, minion);
    const open = reducedMotion ? 1 : easeOut(clamp01(age / EDGE_OPEN));
    const alpha = fade(age, EDGE_OPEN, reducedMotion);
    const r = target.radius * EDGE * (0.6 + 0.4 * open);
    painter.fillStyle(DARK_DEEP, 0.75 * alpha);
    painter.fillCircle(at.x, at.y, r);
    painter.lineStyle(1, DARK_SMOKE, 0.9 * alpha);
    painter.strokeCircle(at.x, at.y, r);
    painter.fillStyle(DARK_PULSE, 0.95 * alpha);
    painter.fillCircle(at.x, at.y, r * 0.35);
  }
  if (owner !== undefined) {
    const fell = reducedMotion ? 0.5 : clamp01(age / DROP_SECONDS);
    const chest = chestOf(owner);
    const at = { x: chest.x, y: chest.y + DROP_FALL * fell * fell };
    const alpha = fade(age, DROP_SECONDS, reducedMotion);
    droplet(painter, at, DROP, { x: 0, y: 1 }, reducedMotion ? 0 : fell, alpha);
    // A pale rim, so the price reads on a dark robe.
    painter.lineStyle(1, MAROON_LIT, 0.9 * alpha);
    painter.strokeCircle(at.x, at.y, DROP * 1.3);
  }
}

/**
 * `blow` `age` s in on `bodies`: each of its looks on the bodies in view;
 * nothing past its life, nor past a still's flash under reduced motion.
 */
export function paintMinionBlow(
  painter: SignaturePainter,
  blow: MinionBlow,
  bodies: BlowBodies,
  age: number,
  reducedMotion: boolean,
  seed: number,
): void {
  if (age < 0 || age >= (reducedMotion ? STILL_FLASH : MINION_BLOW_SECONDS)) {
    return;
  }
  if (blow.bled) {
    paintBled(painter, bodies, age, reducedMotion);
  }
  if (blow.ownerPaid) {
    paintPaid(painter, bodies, age, reducedMotion);
  }
  if (blow.fed) {
    paintFeed(painter, bodies, age, reducedMotion, seed);
  }
}
