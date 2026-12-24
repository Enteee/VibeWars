import type { CreatureLook } from "@vibewars/game-core";
import type { CombatMessage } from "@vibewars/game-session";

import { ACTOR_RADIUS } from "./arena-snapshot.js";
import { CREATURE_DRAWN_RADIUS } from "./creature-shape.js";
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
import { BINDING_LOOK, PILE_CAP, SPIRIT_BIND, flakesFor, pileAfter } from "./spirit-bindings.js";
import {
  columnHigh,
  HEADROOM,
  lidUrn,
  lifeColumn,
  lifeRain,
  lineOf,
  mend,
  MEND_SPREAD,
  mendRun,
  type RainBody,
  type RainUrn,
  THREAD_OUT,
  threadClimb,
} from "./spirit-mend-vocab.js";
import { dir, LID_REACH, STANCE_BELOW, STANCE_REACH } from "./spirit-vocab.js";
import { STACK_HEIGHT } from "./sprite-stack.js";

/**
 * Restoration, the spirits (#5570, ADR-0070), Ritualist slice 7C1 of
 * #5273 (docs/art/5273-spirit-mend-study.md). Recuperation, Life,
 * Preservation, Rejuvenation and Recovery bind as board A's twelve do and
 * stand on its stances with their own marks (`SPIRIT_KINDS`); this is
 * their work:
 *
 * - **The pulse** (`MEND_PULSE`, Preservation's and Rejuvenation's
 *   `impact`): the thread runs along the ground from the spirit's feet to
 *   each ally a heal reached and the mend climbs it, 0.6 s. A message with
 *   no heal draws nothing; a spirit not drawn, the mend alone.
 * - **The lit mark** (`spiritMendsOf`): a binding spirit's heal lights its
 *   mark through the scene's `spiritLit`, as a payment does.
 * - **The quiet payment** (`paymentCrumble`): Rejuvenation (and Agony, #5635) sheds one flake
 *   a payment, keyed on its status id, never on the amount or the rate.
 * - **The rain** (`lifeBurstOf`, `lidUrnOf`, `paintLifeRain`): Life's end
 *   lifts the lid off its urn, a column of ash rises and rains onto each
 *   ally it healed, where the mend climbs, 0.8 s.
 *
 * Recuperation and Recovery send nothing: their standing is their whole
 * look. No amount drives any look, and nothing reaches a body's line.
 */

/** How long the pulse plays, s; the drop and the pulse are lit `LIT_SECONDS`. */
export const MEND_SECONDS = 0.6;
/** How long Life's rain plays, from the lid lifting to the mend settled, s. */
export const RAIN_SECONDS = 0.8;
/** How long a reduced-motion still that stands "for one frame" shows, s: one at the slowest the scene draws. */
const STILL_FRAME_SECONDS = 0.05;
/** The share of a look at its end over which it fades. */
const FADE = 0.15;
/** How tall the tallest body stands, px: the Guild Lord's figure (#4173). */
export const TALLEST_BODY = CREATURE_DRAWN_RADIUS["guild-lord"] * STACK_HEIGHT;
/** How far either end of a thread is held in its end's box, px. */
const THREAD_NEAR = 48;

// --- The pulse -----------------------------------------------------------------------

function fadeOf(t: number, reducedMotion: boolean): number {
  return reducedMotion ? 1 : 1 - clamp01((t - (1 - FADE)) / FADE);
}

/** Where the pulse is, 0..1; a reduced-motion still stands whole. */
function pulseAt(frame: ImpactFrame): number {
  return frame.reducedMotion ? 1 : clamp01(frame.age / MEND_SECONDS);
}

function healedOf(frame: ImpactFrame): ImpactFrame["hits"] {
  return frame.hits.filter((hit) => hit.healed >= 1);
}

/**
 * Preservation's and Rejuvenation's pulse (#5570): on the ground the
 * thread from the spirit's feet (`casterFeet`, the impact frame's caster
 * being the spirit) to each ally a heal reached; over it the mend climbing
 * each once its thread arrives. With the spirit not drawn, the mend
 * climbs alone over the whole pulse. Under reduced motion, a still: the
 * thread lies whole and the mend stands full for the pulse.
 */
export const MEND_PULSE: ImpactArt = {
  life: (frame) => (healedOf(frame).length > 0 ? MEND_SECONDS : 0),
  paintGround(painter, frame) {
    const from = frame.casterFeet;
    if (from === undefined || frame.age >= MEND_SECONDS) {
      return;
    }
    const t = pulseAt(frame);
    healedOf(frame).forEach((hit, index) => {
      mendRun(
        painter,
        from,
        hit.at,
        t,
        seeded(frame.seed + 47 + index),
        fadeOf(t, frame.reducedMotion),
      );
    });
  },
  paintAir(painter, frame) {
    if (frame.age >= MEND_SECONDS) {
      return;
    }
    const t = pulseAt(frame);
    const climb = frame.casterFeet === undefined ? t : threadClimb(t);
    if (climb <= 0) {
      return;
    }
    healedOf(frame).forEach((hit, index) => {
      mend(
        painter,
        hit.at,
        hit.tall,
        climb,
        seeded(frame.seed + 53 + index),
        fadeOf(t, frame.reducedMotion),
      );
    });
  },
  bounds: pulseBounds,
  casterBounds: pulseCasterBounds,
};

/** Everything the pulse paints round an ally at `x`, `y`: its mend on the tallest body, the thread's near end. */
export function pulseBounds(x: number, y: number, radius: number): Box {
  const reach = Math.max(radius, ACTOR_RADIUS) + THREAD_NEAR;
  return {
    left: x - reach,
    top: y - Math.max(reach, TALLEST_BODY + HEADROOM),
    right: x + reach,
    bottom: y + reach,
  };
}

/**
 * What the pulse paints round its spirit, from the frame's caster `hand`
 * (#5403): the thread's start out from the feet under it, and the stance
 * it starts from.
 */
export function pulseCasterBounds(hand: Point): Box {
  const reach = Math.max(THREAD_NEAR, STANCE_REACH + THREAD_OUT);
  return {
    left: hand.x - reach,
    top: hand.y - reach,
    right: hand.x + reach,
    bottom: hand.y + TALLEST_BODY * CASTER_HAND + Math.max(reach, STANCE_BELOW),
  };
}

// --- The lit mark ----------------------------------------------------------------------

/**
 * The binding spirit whose heal `message` is (#5570): its caster, when
 * `lookOf` names it a binding spirit and the message holds a `heal`.
 * Preservation's pulse and Rejuvenation's carry the spirit as their
 * source; a player's heal, or a spirit's message with no heal, brings none.
 */
export function spiritMendsOf(
  message: CombatMessage,
  lookOf: (id: string) => CreatureLook | undefined,
): string | undefined {
  return message.cause === "skill" &&
    lookOf(message.casterSessionId) === BINDING_LOOK &&
    message.events.some((event) => event.kind === "heal")
    ? message.casterSessionId
    : undefined;
}

// --- The quiet payment -------------------------------------------------------------------

/** The statuses whose payments shed one flake each: Rejuvenation's, and Agony's (#5635). */
export const QUIET_PAYMENTS: ReadonlySet<string> = new Set(["rejuvenation", "agony"]);

/**
 * What a payment of `amount` for `statusId` sheds onto a pile of `pile`
 * flakes (#5570): Rejuvenation's and Agony's one flake and one more on
 * the pile, whatever the amount and however often; any other, board A's
 * `flakesFor` and `pileAfter`.
 */
export function paymentCrumble(
  statusId: string | undefined,
  amount: number,
  pile: number,
): { readonly flakes: number; readonly pile: number } {
  return statusId !== undefined && QUIET_PAYMENTS.has(statusId)
    ? { flakes: 1, pile: Math.min(PILE_CAP, pile + 1) }
    : { flakes: flakesFor(amount), pile: pileAfter(pile, amount) };
}

// --- Life's rain -----------------------------------------------------------------------------

/** Life's end (#5570): the owner whose urn opened, and the allies its heal reached. */
export interface LifeBurst {
  readonly ownerId: string;
  readonly healed: readonly string[];
}

/** The burst `message` is, when it is Life's end healing someone; nobody healed sends no message. */
export function lifeBurstOf(message: CombatMessage): LifeBurst | undefined {
  if (message.cause !== "skill" || message.skillId !== "ritualist.life") {
    return undefined;
  }
  const healed = [
    ...new Set(message.events.flatMap((event) => (event.kind === "heal" ? [event.targetId] : []))),
  ];
  return healed.length > 0 ? { ownerId: message.casterSessionId, healed } : undefined;
}

/** What `lidUrnOf` reads off a body. */
export interface LidBody {
  readonly id: string;
  readonly ownerId: string | undefined;
  readonly creatureSkillId: string | undefined;
}

/**
 * `ownerId`'s Life whose rain this is (#5570), or with `skillId` its
 * Destruction whose shards these are (#5635): its binding spirit summoned
 * by that skill, not one already `opened`, searched group by group
 * (the just-left before the drawn). Neither is one per owner, so two may
 * stand: the first group with any candidate names the urn only when it
 * holds exactly one. An id join and a count, never a time.
 */
export function lidUrnOf<T extends LidBody>(
  ownerId: string,
  groups: readonly Iterable<T>[],
  opened: ReadonlySet<string>,
  skillId = "ritualist.life",
): T | undefined {
  for (const group of groups) {
    const found = new Map<string, T>();
    for (const body of group) {
      if (body.ownerId === ownerId && body.creatureSkillId === skillId && !opened.has(body.id)) {
        found.set(body.id, body);
      }
    }
    if (found.size > 0) {
      return found.size === 1 ? [...found.values()][0] : undefined;
    }
  }
  return undefined;
}

/** How tall the shortest body the rain touches stands, px: the urn's spirit and each healed body. */
export function rainLow(source: RainUrn | undefined, healed: readonly RainBody[]): number {
  return Math.min(
    ...(source === undefined ? [] : [source.tall]),
    ...healed.map((body) => body.tall),
  );
}

/**
 * Life's rain, `t` 0..1 over `RAIN_SECONDS`: on `ground` the lidded urn at
 * `source` with its lid lifting off toward the first healed body; on `air`
 * the column out of it and the rain onto each of `healed`, the mend
 * climbing each. With no urn, the rain falls on each from under its own
 * line. `shown` culls the urn and each body's rain on its own box. Under
 * reduced motion the lid lies off for the rain, the mend stands full on
 * each healed body for one frame, and there is no column and no rain.
 */
export function paintLifeRain(
  ground: SignaturePainter,
  air: SignaturePainter,
  source: RainUrn | undefined,
  healed: readonly RainBody[],
  t: number,
  reducedMotion: boolean,
  seed: number,
  shown: (box: Box) => boolean = () => true,
): void {
  const k = clamp01(t);
  const fade = fadeOf(k, reducedMotion);
  const low = rainLow(source, healed);
  if (source !== undefined && shown(lifeUrnBounds(source))) {
    const first = healed[0];
    const d = first === undefined ? { x: 1, y: 0 } : dir(source.at, first.at);
    lidUrn(ground, source.at, reducedMotion ? 1 : clamp01(k * 1.6), d, source.tall, fade);
    if (!reducedMotion) {
      lifeColumn(air, source.at, columnHigh(source.tall, low), k, seeded(seed + 59), fade);
    }
  }
  healed.forEach((body, index) => {
    if (!shown(lifeRainBounds(source, body, low))) {
      return;
    }
    const rnd = seeded(seed + 61 + index);
    if (reducedMotion) {
      if (k * RAIN_SECONDS < STILL_FRAME_SECONDS) {
        mend(air, body.at, body.tall, 1, rnd);
      }
      return;
    }
    lifeRain(air, source, body, low, k, rnd, fade);
  });
}

/** Everything the rain paints at its urn: the urn, the lid blown clear, the column under the spirit's line. */
export function lifeUrnBounds({ at, tall }: RainUrn): Box {
  const side = 1.3 * 11 + LID_REACH + 4;
  return {
    left: at.x - side,
    top: lineOf(at, tall) - 1,
    right: at.x + side,
    bottom: at.y + 1.3 * 4.5 + 4,
  };
}

/** Everything the rain paints for one healed `body`: its arc from the urn, or its fall, and its mend. */
export function lifeRainBounds(source: RainUrn | undefined, body: RainBody, low: number): Box {
  const { at, tall } = body;
  const mended: Box = {
    left: at.x - MEND_SPREAD - 2,
    top: lineOf(at, tall) - 1,
    right: at.x + MEND_SPREAD + 2,
    bottom: at.y + tall * 0.2 + 9,
  };
  if (source === undefined) {
    return mended;
  }
  return {
    left: Math.min(mended.left, source.at.x - 6),
    top: Math.min(mended.top, Math.min(source.at.y, at.y) - low - HEADROOM - 1),
    right: Math.max(mended.right, source.at.x + 6),
    bottom: Math.max(mended.bottom, Math.max(source.at.y, at.y) + 4),
  };
}

export const SPIRIT_MENDERS_SIGNATURES: SignatureTable = {
  // Restoration board C, the menders (#5570).
  "ritualist.preservation": { cast: SPIRIT_BIND, impact: MEND_PULSE },
  "ritualist.rejuvenation": { cast: SPIRIT_BIND, impact: MEND_PULSE },
};
