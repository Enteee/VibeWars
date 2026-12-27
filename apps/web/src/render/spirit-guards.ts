import { getStatusDefinition, isStatusId, isUnderAnother } from "@vibewars/game-core";
import { ACTOR_RADIUS } from "./arena-snapshot.js";
import { seeded } from "./dark-strikes.js";
import { clamp01, easeOut } from "./signature-kit.js";
import type {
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
  cleanse,
  guardAt,
  type GuardKind,
  paintGuardBand,
  paintGuardCuff,
  paintGuardTag,
  taking,
} from "./spirit-guard-vocab.js";
import { mend, mendRun, threadClimb, underBar } from "./spirit-mend-vocab.js";
import { pulseBounds } from "./spirit-menders.js";
import { HAND_GATHER } from "./spirit-gifts.js";
import { ashBand, ashDrift, ashGather, dir } from "./spirit-vocab.js";
import { barLine, cuffAt, TAG_SCALE, tagAt, underLine } from "./spirit-weapon-vocab.js";
import {
  bearerBounds,
  type HandSeat,
  handSeat,
  SETTLE_LIT_SECONDS,
  SETTLE_SECONDS,
  settleOf,
  SHED_SECONDS,
  WEAPON_LAY,
} from "./spirit-weapons.js";
import { chestAt } from "./steel-vocab.js";

/**
 * Restoration, the weapon spells (#5571, ADR-0070), Ritualist slice 7C2 of
 * #5273 (docs/art/5273-spirit-mend-study.md). Weapon of Warding, Spirit
 * Light Weapon, Weapon of Remedy, Vengeful Weapon, Xinrae's Weapon,
 * Resilient Weapon and Weapon of Shadow take board B's kit as it is: the
 * lay, the settle from the status's own start, the shed. The band is the
 * guard, laid across the blade just past the hand where board B's runs
 * along it, so a defensive weapon spell reads apart before its tag.
 *
 * - **Warding's block**: the bar and the cuff light for the guard beat's
 *   0.25 s while it is worn; it sheds whole on every end, its swing's too.
 * - **Resilient's knot** pulls tight while its bearer wears a hex or a
 *   condition, by the sim's own rule (`isUnderAnother`).
 * - **The steal back** (Remedy, Vengeful, Xinrae's): ash runs along the
 *   ground from the offender's feet to the bearer's and the mend climbs
 *   the bearer, 0.6 s; Remedy's cleanse lifts a flake off a shoulder per
 *   condition it took. Their spent end is a plain fade.
 * - **Shadow's blind**: board A's ash band across each blinded foe's eyes.
 *
 * Nothing is drawn at the frame's caster: the steal backs and Shadow's
 * struck-back come from the Ritualist, wherever it stands. Spawning board
 * I's Weapon of Renewal calls `guardSpell` with its own kind (#5673): the
 * steal backs' plain bar, one link and the return; its work is the gather
 * at the bearer's hand, and every end the plain shed.
 */

/** How long the steal back plays, s, and its tag stays lit at the bearer. */
export const STEAL_SECONDS = 0.6;
export const STEAL_LIT_SECONDS = 0.3;
/** How long Shadow's blind plays at the foe, s. */
export const BLIND_SECONDS = 0.4;
/** How long a reduced-motion still that stands "for one frame" shows, s: one at the slowest the scene draws. */
const STILL_FRAME_SECONDS = 0.05;
/** How far the cleanse's flakes stand drifted in a reduced-motion still. */
const CLEANSE_STILL = 0.3;
/** The share of a look at its end over which it fades. */
const FADE = 0.15;
/** Where board A's blind sits on a body, a share of its height over its feet: the eyes. */
const EYES_AT = 0.85;

// --- On the bearer -----------------------------------------------------------------

/** Whether Resilient is pulled tight now: the sim's own rule, a hex or a condition on its bearer. */
export function pulledTight(frame: OnBodyFrame): boolean {
  const under = getStatusDefinition("resilient-weapon").whileUnder;
  const statuses = frame.worn.filter(isStatusId).map((id) => ({ id }));
  const self = statuses.find((status) => status.id === frame.statusId);
  return under !== undefined && self !== undefined && isUnderAnother(statuses, self, under);
}

/** Whether Warding's bar flares now: a block in the guard beat; one frame of it under reduced motion. */
export function blockLit(frame: OnBodyFrame): boolean {
  const beat = frame.guardBeat;
  if (beat?.kind !== "blocked") {
    return false;
  }
  return !frame.reducedMotion || frame.clock - beat.at < STILL_FRAME_SECONDS;
}

/** The blade's way from the hand to the tip; `undefined` with no blade to lay a bar across. */
function bladeOf(frame: OnBodyFrame, seat: HandSeat): Point | undefined {
  const { tip } = frame;
  if (tip === undefined || Math.hypot(tip.x - seat.hand.x, tip.y - seat.hand.y) < 0.5) {
    return undefined;
  }
  return dir(seat.hand, tip);
}

interface Worn {
  readonly alpha: number;
  /** The cuff's lit edge and its tag. */
  readonly lit: boolean;
  /** The core in the bar: Warding's block. */
  readonly barLit: boolean;
  readonly open: number;
}

/** The worn look: the guard across the blade, the cuff at the hand, its tag out. */
function paintWorn(
  painter: SignaturePainter,
  frame: OnBodyFrame,
  kind: GuardKind,
  worn: Worn,
): void {
  const seat = handSeat(frame);
  const held = underLine(painter, seat.top);
  const bd = bladeOf(frame, seat);
  if (bd !== undefined) {
    paintGuardBand(held, seat.hand, bd, kind, seeded(frame.seed + 7), {
      alpha: worn.alpha,
      lit: worn.barLit,
      tight: kind === "resilient" && pulledTight(frame),
      top: seat.top,
    });
  }
  paintGuardCuff(held, seat.hand, seat.out, kind, {
    lit: worn.lit,
    open: worn.open,
    alpha: worn.alpha,
    top: seat.top,
  });
}

/** The settle: ash gathering onto the bar past the hand, the bar filling across, the cuff shutting lit at the end. */
function paintSettle(
  painter: SignaturePainter,
  frame: OnBodyFrame,
  kind: GuardKind,
  k: number,
): void {
  const lit = k >= 1 - SETTLE_LIT_SECONDS / SETTLE_SECONDS;
  if (frame.reducedMotion) {
    // A still: the bar laid, the cuff shut, its tag lit for the beat.
    paintWorn(painter, frame, kind, { alpha: 1, lit, barLit: false, open: 0 });
    return;
  }
  paintWorn(painter, frame, kind, { alpha: 0.3 + 0.7 * k, lit, barLit: false, open: 0 });
  const seat = handSeat(frame);
  const bd = bladeOf(frame, seat);
  const mid = bd === undefined ? seat.hand : guardAt(seat.hand, bd, kind, seat.top);
  // The ash gathers to the bar from a ring that shrinks; held under the line.
  ashGather(
    underLine(painter, seat.top),
    { x: mid.x, y: mid.y + 12 },
    8,
    k,
    seeded(frame.seed + 17),
  );
}

/** Each guard's own skill: the one whose steal back spends it. */
const SKILL_OF: Readonly<Record<GuardKind, string>> = {
  warding: "ritualist.weapon-of-warding",
  light: "ritualist.spirit-light-weapon",
  remedy: "ritualist.weapon-of-remedy",
  vengeful: "ritualist.vengeful-weapon",
  xinrae: "ritualist.xinraes-weapon",
  resilient: "ritualist.resilient-weapon",
  shadow: "ritualist.weapon-of-shadow",
  renewal: "ritualist.weapon-of-renewal",
};

/**
 * A guard's end: the plain shed (the cuff springing open unlit, the links
 * and the tag dropping, the bar's ash drifting up) when it ran out, was
 * replaced or was spent by any other skill, and for Warding on every end;
 * the plain fade, the worn look at half alpha, when its own steal back
 * spent it.
 */
function shedOf(kind: GuardKind): OnBodyEnd {
  const own = SKILL_OF[kind];
  return {
    seconds: SHED_SECONDS,
    paint(painter, frame, t) {
      const spent = kind !== "warding" && frame.spentBy === own;
      if (frame.reducedMotion || spent) {
        paintWorn(painter, frame, kind, { alpha: 0.5, lit: false, barLit: false, open: 0 });
        return;
      }
      const k = clamp01(t);
      const seat = handSeat(frame);
      const held = underLine(painter, seat.top);
      const bd = bladeOf(frame, seat);
      if (bd !== undefined) {
        paintGuardBand(held, seat.hand, bd, kind, seeded(frame.seed + 7), {
          alpha: 1 - k * 0.8,
          tight: kind === "resilient" && pulledTight(frame),
          top: seat.top,
        });
        ashDrift(
          held,
          guardAt(seat.hand, bd, kind, seat.top),
          5,
          { x: 0.29, y: -0.96 },
          k,
          seeded(frame.seed + 19),
          0.9,
        );
      }
      paintGuardCuff(held, seat.hand, seat.out, kind, {
        open: k,
        alpha: 1 - k * 0.4,
        top: seat.top,
      });
    },
  };
}

/** A guard worn on a body (#5571): the settle, the worn look, Warding's block, the shed. */
function bearerArt(kind: GuardKind): OnBodyArt {
  return {
    paintUnder() {
      // The whole look is on the hand and the blade.
    },
    paintOver(painter, frame) {
      const k = settleOf(frame);
      if (k !== undefined) {
        paintSettle(painter, frame, kind, k);
        return;
      }
      const flare = kind === "warding" && blockLit(frame);
      paintWorn(painter, frame, kind, { alpha: 1, lit: flare, barLit: flare, open: 0 });
    },
    bounds: bearerBounds,
    end: shedOf(kind),
    wantsTip: true,
  };
}

// --- The steal back ------------------------------------------------------------------

/** The kinds that steal back when their bearer is struck. */
const STEALS: readonly GuardKind[] = ["remedy", "vengeful", "xinrae"];

/** What tells a steal back's ends, on a strike's hit or a frame's. */
type StealHit = Pick<ImpactHit, "damage" | "healed" | "marked" | "removed">;

/** A steal back's two ends: the offender it took from and the bearer it gave to. */
export interface Steal {
  readonly offender: ImpactHit;
  readonly bearer: ImpactHit;
}

/**
 * `frame`'s steal back for `kind` (#5571): a hit that took damage (the
 * offender, `life-stolen` counting) and another a heal reached or, for
 * Remedy, one it took a status off (the bearer); `undefined` with either
 * missing. Never the cast's own mark.
 */
export function stealOf(kind: GuardKind, frame: Pick<ImpactFrame, "hits">): Steal | undefined {
  return STEALS.includes(kind) ? stealBetween(frame, kind === "remedy") : undefined;
}

/**
 * The two ends of a steal back on `frame`: a hit that took damage (the
 * offender, `life-stolen` counting) and another a heal reached or, with
 * `removal`, one a status was taken off (the bearer); `undefined` with
 * either missing. Never the cast's own mark. Channeling's Nightmare Weapon
 * (#5636) finds its steal by it, on a frame or on the strike itself (#5935).
 */
export function stealBetween<Hit extends StealHit>(
  frame: { readonly hits: readonly Hit[] },
  removal = false,
): { readonly offender: Hit; readonly bearer: Hit } | undefined {
  const offender = frame.hits.find((hit) => !hit.marked && hit.damage >= 1);
  const bearer = frame.hits.find(
    (hit) => hit !== offender && !hit.marked && (hit.healed >= 1 || (removal && hit.removed >= 1)),
  );
  return offender === undefined || bearer === undefined ? undefined : { offender, bearer };
}

/** Whether `hit` is Shadow's blind landing: Blind on a foe, not the cast's own mark. */
export function blinded(hit: ImpactHit): boolean {
  return !hit.marked && hit.applied.includes("blind");
}

function fadeOf(t: number, reducedMotion: boolean, share = FADE): number {
  return reducedMotion ? 1 : 1 - clamp01((t - (1 - share)) / share);
}

/** Where the steal back is, 0..1; a reduced-motion still stands whole. */
function stealAt(frame: ImpactFrame): number {
  return frame.reducedMotion ? 1 : clamp01(frame.age / STEAL_SECONDS);
}

/** How far the steal back has faded at its end, 1 whole; a reduced-motion still never fades. */
export function stealFade(frame: ImpactFrame): number {
  return fadeOf(stealAt(frame), frame.reducedMotion);
}

/**
 * The steal back's ground (#5571): the ash run along the ground from the
 * offender's feet to the bearer's, and the flakes taken off the offender.
 * Nightmare Weapon's steal (#5636) plays it as it is.
 */
export function paintStealRun(
  painter: SignaturePainter,
  frame: ImpactFrame,
  { offender, bearer }: Steal,
): void {
  const t = stealAt(frame);
  const fade = fadeOf(t, frame.reducedMotion);
  mendRun(painter, offender.at, bearer.at, t, seeded(frame.seed + 61), fade);
  if (!frame.reducedMotion) {
    taking(painter, offender.at, bearer.at, t, seeded(frame.seed + 67), fade);
  }
}

/** The steal back's climb (#5571): the mend climbing the bearer once the run arrives. */
export function paintStealClimb(
  painter: SignaturePainter,
  frame: ImpactFrame,
  { bearer }: Steal,
): void {
  const climb = threadClimb(stealAt(frame));
  if (climb > 0) {
    mend(painter, bearer.at, bearer.tall, climb, seeded(frame.seed + 71), stealFade(frame));
  }
}

/** Where a body's tag hangs off its cuff at the rim's front, with no blade to read: board B's seat. */
export function rimTagAt(hit: ImpactHit): Point {
  const top = barLine(hit.at, hit.tall);
  const hand = cuffAt(
    { x: hit.at.x + hit.facing.x * ACTOR_RADIUS, y: chestAt(hit.at, hit.tall).y },
    top,
  );
  return tagAt(hand, hit.facing, 0, top);
}

/**
 * A guard's work (#5571): nothing for the cast's own message, the land
 * being the settle on the body. The steal backs run their thread along the
 * ground from the offender to the bearer, the mend climbing the bearer, the
 * tag lit there and Remedy's cleanse off its shoulders; Shadow's blind
 * bands each blinded foe's eyes.
 */
function workOf(kind: GuardKind): ImpactArt {
  const art: ImpactArt = {
    life(frame) {
      if (stealOf(kind, frame) !== undefined) {
        return STEAL_SECONDS;
      }
      return kind === "shadow" && frame.hits.some(blinded) ? BLIND_SECONDS : 0;
    },
    paintGround(painter, frame) {
      const steal = stealOf(kind, frame);
      if (steal === undefined || frame.age >= STEAL_SECONDS) {
        return;
      }
      paintStealRun(painter, frame, steal);
    },
    paintAir(painter, frame) {
      const steal = stealOf(kind, frame);
      if (steal !== undefined && frame.age < STEAL_SECONDS) {
        paintSteal(painter, frame, kind, steal);
      }
      if (kind === "shadow" && frame.age < BLIND_SECONDS) {
        const t = frame.reducedMotion ? 1 : clamp01(frame.age / BLIND_SECONDS);
        const width = frame.reducedMotion ? 1 : easeOut(clamp01(t / 0.3));
        for (const hit of frame.hits.filter(blinded)) {
          const eyes = { x: hit.at.x, y: hit.at.y - hit.tall * EYES_AT };
          ashBand(
            underBar(painter, hit.at, hit.tall),
            eyes,
            width,
            fadeOf(t, frame.reducedMotion, 0.3),
          );
        }
      }
    },
    bounds: pulseBounds,
    hitBounds: (at) => pulseBounds(at.x, at.y, 0),
  };
  return kind === "remedy" ? { ...art, removalHits: true } : art;
}

/** The steal back's air: the mend climbing the bearer once the run arrives, its tag lit, Remedy's cleanse. */
function paintSteal(
  painter: SignaturePainter,
  frame: ImpactFrame,
  kind: GuardKind,
  steal: Steal,
): void {
  const { bearer } = steal;
  const t = stealAt(frame);
  const fade = fadeOf(t, frame.reducedMotion);
  paintStealClimb(painter, frame, steal);
  const held = underBar(painter, bearer.at, bearer.tall);
  if (frame.age < STEAL_LIT_SECONDS) {
    paintGuardTag(held, kind, rimTagAt(bearer), TAG_SCALE, true, fade);
  }
  if (kind === "remedy") {
    cleanse(
      held,
      bearer.at,
      bearer.tall,
      bearer.removedIds.length,
      frame.reducedMotion ? CLEANSE_STILL : t,
      seeded(frame.seed + 73),
      fade,
    );
  }
}

/**
 * A guard's signature (#5571): board B's lay, the guard on the bearer, and
 * its work. Weapon of Renewal's work is 7F1's gather at the bearer's hand,
 * on the rider message the bearer's own attack skill sends (#5673).
 */
export function guardSpell(kind: GuardKind): SkillSignature {
  return {
    cast: WEAPON_LAY,
    onBody: bearerArt(kind),
    impact: kind === "renewal" ? HAND_GATHER : workOf(kind),
  };
}

export const SPIRIT_GUARDS_SIGNATURES: SignatureTable = {
  // Restoration board C, the weapon spells (#5571): board B's lay, the guard across the blade, the
  // shed; the steal backs and Shadow's blind read their messages.
  "ritualist.weapon-of-warding": guardSpell("warding"),
  "ritualist.spirit-light-weapon": guardSpell("light"),
  "ritualist.weapon-of-remedy": guardSpell("remedy"),
  "ritualist.vengeful-weapon": guardSpell("vengeful"),
  "ritualist.xinraes-weapon": guardSpell("xinrae"),
  "ritualist.resilient-weapon": guardSpell("resilient"),
  "ritualist.weapon-of-shadow": guardSpell("shadow"),
  // Spawning Power board I, the weapon-spell hands (#5673).
  "ritualist.weapon-of-renewal": guardSpell("renewal"),
};
