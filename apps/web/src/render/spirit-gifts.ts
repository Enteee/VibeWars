import { getStatusDefinition, isStatusId, isUnderAnother } from "@vibewars/game-core";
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
  OnBodyFrame,
  SignaturePainter,
  SkillSignature,
} from "./skill-signatures.js";
import {
  gatherBounds,
  gatherCasterBounds,
  SHARDS_SECONDS,
  SPIRIT_GATHER,
} from "./spirit-channel.js";
import {
  CLEANSE_DRIFT,
  CLEANSE_FLAKE,
  CLEANSE_FROM,
  countedCleanse,
  type Dome,
  domeOf,
  type Family,
  formFlakes,
  GIFT_FAMILIES,
  GIFTS,
  type GiftTag,
  giftShell,
  growthShard,
  paintGiftTag,
  SHED_FALL,
  SHED_OUT,
  shellForm,
  shellShed,
  TAG_CAP,
  TAG_K,
  tagReach,
  tagSlot,
} from "./spirit-gift-vocab.js";
import { bearerArt } from "./spirit-hexes.js";
import { mend } from "./spirit-mend-vocab.js";
import { MEND_SECONDS, pulseBounds } from "./spirit-menders.js";
import { ashDrift, PILE_REACH } from "./spirit-vocab.js";
import { barLine, SHELL_OUT, shouldersAt, underLine } from "./spirit-weapon-vocab.js";
import { handSeat, SETTLE_LIT_SECONDS, SETTLE_SECONDS, SHED_SECONDS } from "./spirit-weapons.js";
import { CASTER_TALL, chestAt } from "./steel-vocab.js";

/**
 * Spawning Power board I, the shell and the quiet ones (#5671, study
 * #5662): board B's Armor of Unfeeling shell worn ten ways.
 *
 * - **The forming** (`shellForming`, the cast for all ten): ash rising
 *   from round the feet onto the shoulders, the family's shell condensing
 *   in. Stopped, the ash blows off; released, nothing (the land is the
 *   settle).
 * - **The worn look** (`GIFT_WORN`, one `onBody` art for all ten): one
 *   shell on the seat per body, the first family of creation, rider and
 *   plain worn with a look, painted by the first such status in `worn`;
 *   the row of that family's tags under the chest, each status its own.
 *   Board B's Armor of Unfeeling keeps the seat over all three.
 * - **The settle**: the forming's last flakes arriving, and the status's
 *   own tag lit for the settle's last part.
 * - **The armed state** (`armed`): the half shell thickened and run on
 *   while Spirit's Strength is under a weapon spell by the sim's own rule,
 *   or Renewing Memories is worn beside an item.
 * - **The shed**: the last of the seated family crumbles off and falls to
 *   the feet; any other drops its tag.
 *
 * "If a spirit is near" is never computed here, and no amount drives a look.
 */

/** Board B's Armor of Unfeeling: its shell keeps the seat over every gift. */
const UNFEELING = "armor-of-unfeeling";
/** How far a tag drops as its status ends, px. */
const TAG_DROP = 6;
/** How far the cast's stopped ash drifts off the shoulders, as board B's condense. */
const STOPPED_FLAKES = 4;
/** The last part of the settle in which the forming's flakes still arrive. */
const SETTLE_FROM = 0.7;

/** Each gift status's tag. */
const TAG_OF = new Map<string, GiftTag>(
  (Object.keys(GIFTS) as GiftTag[]).map((tag) => [GIFTS[tag].statusId, tag]),
);

/**
 * The gift statuses that have a look: those whose skill's row is built by
 * `giftEnchantment`, as `onBodyOf` finds them. Kept here because an art
 * module cannot read the signature table it is part of.
 */
const LOOKS = new Set<string>();

/** The gift statuses with a look in `worn`, in `worn`'s order. */
function giftsIn(worn: readonly string[]): string[] {
  return worn.filter((id) => LOOKS.has(id));
}

function familyOf(statusId: string): Family | undefined {
  const tag = TAG_OF.get(statusId);
  return tag === undefined ? undefined : GIFTS[tag].family;
}

/**
 * The family whose shell holds the seat on a body wearing `worn`: the first
 * of creation, rider and plain with a worn status that has a look.
 * `undefined` with none, or while Armor of Unfeeling keeps the seat.
 */
export function seatedFamily(worn: readonly string[]): Family | undefined {
  if (worn.includes(UNFEELING)) {
    return undefined;
  }
  const gifts = giftsIn(worn);
  return GIFT_FAMILIES.find((family) => gifts.some((id) => familyOf(id) === family));
}

/** The status that paints the seated shell on a body wearing `worn`: the first of its family in `worn`. */
export function shellPainter(worn: readonly string[]): string | undefined {
  const family = seatedFamily(worn);
  return family === undefined ? undefined : giftsIn(worn).find((id) => familyOf(id) === family);
}

/** The tag row on a body wearing `worn`: the seated family's tags with a look, in `GIFTS` order, `TAG_CAP` at most. */
export function tagRow(worn: readonly string[]): GiftTag[] {
  const family = seatedFamily(worn);
  const gifts = giftsIn(worn);
  return (Object.keys(GIFTS) as GiftTag[])
    .filter((tag) => GIFTS[tag].family === family && gifts.includes(GIFTS[tag].statusId))
    .slice(0, TAG_CAP);
}

/**
 * Whether the half shell is armed on `frame`'s body: Spirit's Strength worn
 * under a weapon spell, the sim's own `whileUnder` rule; or Renewing
 * Memories worn beside an item. A state, never a payoff.
 */
export function armed(frame: Pick<OnBodyFrame, "worn">): boolean {
  const statuses = frame.worn.filter(isStatusId).map((id) => ({ id }));
  const strength = statuses.find((status) => status.id === "spirits-strength");
  const under = getStatusDefinition("spirits-strength").whileUnder;
  if (strength !== undefined && under !== undefined && isUnderAnother(statuses, strength, under)) {
    return true;
  }
  return (
    statuses.some((status) => status.id === "renewing-memories") &&
    statuses.some((status) => getStatusDefinition(status.id).category === "item")
  );
}

/** The side a hand at `x` stands on of feet at `feetX`: 1 right, -1 left; straight up or down picks the right. */
function sideOf(x: number, feetX: number): number {
  return x < feetX - 0.5 ? -1 : 1;
}

/** The weapon side of `frame`'s body: where its hand stands, following the blade. */
export function weaponSide(frame: OnBodyFrame): number {
  return sideOf(handSeat(frame).hand.x, frame.at.x);
}

function domeOn(frame: OnBodyFrame): Dome {
  return domeOf(shouldersAt(frame.at, frame.tall), frame.radius, barLine(frame.at, frame.tall));
}

/** Whether a settle `k` of the way through is in its lit last part. */
function settleLit(k: number): boolean {
  return k >= 1 - SETTLE_LIT_SECONDS / SETTLE_SECONDS;
}

/** One gift status's part of the worn look, its settle `k` of the way (1 once worn). */
function giftOver(painter: SignaturePainter, frame: OnBodyFrame, k: number): void {
  const d = domeOn(frame);
  const top = barLine(frame.at, frame.tall);
  const settling = k < 1;
  if (settling && !frame.reducedMotion) {
    // The forming's last flakes arriving onto the seat.
    const rnd = seeded(frame.seed + 5);
    formFlakes(painter, d, frame.at, frame.radius, SETTLE_FROM + (1 - SETTLE_FROM) * k, rnd);
  }
  const family = seatedFamily(frame.worn);
  if (family === undefined) {
    return;
  }
  if (shellPainter(frame.worn) === frame.statusId) {
    giftShell(painter, family, d, top, {
      side: weaponSide(frame),
      armed: family === "rider" && armed(frame),
    });
  }
  const row = tagRow(frame.worn);
  const tag = TAG_OF.get(frame.statusId);
  const index = tag === undefined ? -1 : row.indexOf(tag);
  if (tag !== undefined && index >= 0) {
    const slot = tagSlot(chestAt(frame.at, frame.tall), index, row.length);
    paintGiftTag(painter, tag, slot, TAG_K, settling && settleLit(k));
  }
}

/** One gift status's end, `t` of the way: the crumble for the last of the seated family, else its tag dropping. */
function giftEnd(painter: SignaturePainter, frame: OnBodyFrame, t: number): void {
  if (frame.reducedMotion) {
    // Gone the frame it ends.
    return;
  }
  const family = seatedFamily(frame.worn);
  if (family === undefined) {
    return;
  }
  const others = giftsIn(frame.worn).filter(
    (id) => id !== frame.statusId && familyOf(id) === family,
  );
  if (shellPainter(frame.worn) === frame.statusId && others.length === 0) {
    shellShed(painter, family, domeOn(frame), frame.at, barLine(frame.at, frame.tall), {
      side: weaponSide(frame),
      t,
      rnd: seeded(frame.seed + 37),
    });
    return;
  }
  const row = tagRow(frame.worn);
  const tag = TAG_OF.get(frame.statusId);
  const index = tag === undefined ? -1 : row.indexOf(tag);
  if (tag !== undefined && index >= 0) {
    const slot = tagSlot(chestAt(frame.at, frame.tall), index, row.length);
    paintGiftTag(painter, tag, { x: slot.x, y: slot.y + TAG_DROP * t }, TAG_K, false, 1 - t);
  }
}

/** Everything the worn look paints round a body at `x`, `y`: the shell and its link, the row, the settle, the fall. */
export function giftBounds(x: number, y: number, tall: number, radius: number): Box {
  // The link's ring past the half shell's end, or a forming flake's start beside the feet.
  const reach = Math.max(radius + SHELL_OUT + 1.6 + 4.6 + SHED_OUT, radius + 12 + 2.4);
  const fall = y - tall * 0.7 + SHED_FALL + 3;
  return {
    left: x - reach,
    top: y - tall - 8,
    right: x + reach,
    bottom: Math.max(fall, y + PILE_REACH, y + tagReach() + TAG_K * 4),
  };
}

/** The one worn look for all ten, told apart by `statusId`. */
export const GIFT_WORN: OnBodyArt = bearerArt({
  over: giftOver,
  end: giftEnd,
  bounds: giftBounds,
  wantsTip: true,
});

/** The forming for `family`'s gifts: ash rising onto the caster's shoulders, the shell condensing. */
export function shellForming(family: Family): CastArt {
  return {
    paintGround() {
      // The ash rises onto the body.
    },
    paintAir(loose, frame: CastFrame) {
      const { beat } = frame;
      if (frame.reducedMotion || beat.phase === "released") {
        // Still, the cast bar carries it; released, the land is the settle.
        return;
      }
      const top = barLine(frame.feet, CASTER_TALL);
      const painter = underLine(loose, top);
      const c = shouldersAt(frame.feet, CASTER_TALL);
      const d = domeOf(c, ACTOR_RADIUS, top);
      const rnd = seeded(frame.seed + 5);
      if (beat.phase === "stopped") {
        // Stopped short, the ash blows off both shoulders, level and down.
        const k = clamp01(beat.since / SHED_SECONDS);
        for (const out of [-1, 1]) {
          const from = { x: c.x + out * d.rx, y: d.base.y };
          ashDrift(
            painter,
            from,
            STOPPED_FLAKES / 2,
            { x: out * 0.9, y: 0.44 },
            k,
            rnd,
            0.7 * (1 - k),
          );
        }
        return;
      }
      shellForm(painter, family, d, frame.feet, ACTOR_RADIUS, top, {
        side: sideOf(frame.hand.x, frame.feet.x),
        k: clamp01(beat.progress),
        rnd,
      });
    },
  };
}

const FORMINGS: Readonly<Record<Family, CastArt>> = {
  creation: shellForming("creation"),
  rider: shellForming("rider"),
  plain: shellForming("plain"),
};

/** A gift enchantment's row: its family's forming and the one worn look. */
export function giftEnchantment(tag: GiftTag): Required<Pick<SkillSignature, "cast" | "onBody">> {
  const { statusId, family } = GIFTS[tag];
  LOOKS.add(statusId);
  return { cast: FORMINGS[family], onBody: GIFT_WORN };
}

// --- The creation payoffs (#5672) -------------------------------------------------------

/** How long the counted cleanse drifts, s: the study's 0.6 s, the climb's. */
export const CLEANSE_SECONDS = 0.6;
/** The share of a payoff at its end over which it fades. */
const PAYOFF_FADE = 0.2;

function payoffFade(t: number, reducedMotion: boolean): number {
  return reducedMotion ? 1 : 1 - clamp01((t - (1 - PAYOFF_FADE)) / PAYOFF_FADE);
}

function union(...boxes: Box[]): Box {
  return {
    left: Math.min(...boxes.map((box) => box.left)),
    top: Math.min(...boxes.map((box) => box.top)),
    right: Math.max(...boxes.map((box) => box.right)),
    bottom: Math.max(...boxes.map((box) => box.bottom)),
  };
}

function healed(hit: ImpactHit): boolean {
  return hit.healed >= 1;
}

function struck(hit: ImpactHit): boolean {
  return hit.damage >= 1;
}

function cleansed(hit: ImpactHit): boolean {
  return hit.removed >= 1;
}

/** Each `healed` hit's climb, `frame.age` into `MEND_SECONDS`; settled under reduced motion. */
function paintClimbs(painter: SignaturePainter, frame: ImpactFrame, seed: number): void {
  if (frame.age >= MEND_SECONDS) {
    return;
  }
  const t = frame.reducedMotion ? 1 : clamp01(frame.age / MEND_SECONDS);
  const fade = payoffFade(t, frame.reducedMotion);
  frame.hits.filter(healed).forEach((hit, index) => {
    mend(painter, hit.at, hit.tall, t, seeded(frame.seed + seed + index), fade);
  });
}

/** Everything a climb paints round a body at `x`, `y`: 7C1's pulse box. */
function climbBounds(x: number, y: number): Box {
  return pulseBounds(x, y, 0);
}

/** The counted cleanse's flakes and trails round a body at `x`, `y`, up to the climb's top. */
function cleanseBounds(x: number, y: number): Box {
  const reach = CLEANSE_FROM + CLEANSE_DRIFT + CLEANSE_FLAKE * 1.2 + 1;
  return { left: x - reach, top: climbBounds(x, y).top, right: x + reach, bottom: y };
}

/**
 * Boon of Creation's payoff (#5672), on the trigger's own message: 7C1's
 * mend climbing her `healed` hit over `MEND_SECONDS`, with no hand fall,
 * and 7F1's gather at her hand on `energy`, played at her by `energyOnly`.
 * Full Health, the gather alone; full Energy, the climb alone. The same for
 * any amount. Nothing for the cast's `marked` hit. Under reduced motion
 * the climb settled and the gather 7F1's still.
 */
export const BOON_PAYOFF: ImpactArt = {
  life: (frame) => Math.max(frame.hits.some(healed) ? MEND_SECONDS : 0, SPIRIT_GATHER.life(frame)),
  paintGround() {
    // The climb and the gather are in the air.
  },
  paintAir(painter, frame) {
    SPIRIT_GATHER.paintAir(painter, frame);
    paintClimbs(painter, frame, 89);
  },
  bounds: (x, y, radius) => union(climbBounds(x, y), gatherBounds(x, y, radius)),
  casterBounds: gatherCasterBounds,
  hitBounds: (at) => climbBounds(at.x, at.y),
  energyOnly: true,
};

/** How long Explosive Growth's shards stand, s: 7F1's shards. */
export const GROWTH_SECONDS = SHARDS_SECONDS;

/** Everything a growth shard paints round a body at `x`, `y`, up to the climb's top. */
function shardBounds(x: number, y: number): Box {
  const reach = ACTOR_RADIUS + 6;
  return { left: x - reach, top: climbBounds(x, y).top, right: x + reach, bottom: y };
}

/**
 * Explosive Growth's payoff (#5672): on each hit with damage, board F's
 * shard dropped in from straight over the foe, standing upright and
 * pointing at nothing, since the message does not say where the creature
 * stood. Grey, never electric. The same for any amount. Under reduced
 * motion each shard stands for its life.
 */
export const GROWTH_SHARDS: ImpactArt = {
  life: (frame) => (frame.hits.some(struck) ? GROWTH_SECONDS : 0),
  paintGround() {
    // The shards stand in the foes.
  },
  paintAir(painter, frame) {
    if (frame.age >= GROWTH_SECONDS) {
      return;
    }
    const t = frame.reducedMotion ? 1 : clamp01(frame.age / GROWTH_SECONDS);
    const fade = payoffFade(t, frame.reducedMotion);
    const rnd = seeded(frame.seed + 97);
    for (const hit of frame.hits.filter(struck)) {
      growthShard(painter, { at: hit.at, tall: hit.tall, radius: ACTOR_RADIUS }, rnd, fade);
    }
  },
  bounds: (x, y) => shardBounds(x, y),
  hitBounds: (at) => shardBounds(at.x, at.y),
};

/**
 * Spirit's Gift's payoff (#5672): the climb on each `healed` hit, hers
 * included, and the counted cleanse on each hit with `removed`, one flake
 * per condition; `removalHits` brings an ally only cleansed. No thread
 * joins them to her or to the creature. Under reduced motion the climb
 * settled and each flake at its end.
 */
export const GIFT_PAYOFF: ImpactArt = {
  life: (frame) =>
    Math.max(
      frame.hits.some(healed) ? MEND_SECONDS : 0,
      frame.hits.some(cleansed) ? CLEANSE_SECONDS : 0,
    ),
  paintGround() {
    // The climbs and the flakes are in the air.
  },
  paintAir(painter, frame) {
    paintClimbs(painter, frame, 101);
    if (frame.age >= CLEANSE_SECONDS) {
      return;
    }
    const t = frame.reducedMotion ? 1 : clamp01(frame.age / CLEANSE_SECONDS);
    const fade = payoffFade(t, frame.reducedMotion);
    frame.hits.filter(cleansed).forEach((hit, index) => {
      countedCleanse(
        painter,
        hit.at,
        hit.tall,
        hit.removed,
        t,
        seeded(frame.seed + 103 + index),
        fade,
      );
    });
  },
  bounds: (x, y) => union(climbBounds(x, y), cleanseBounds(x, y)),
  hitBounds: (at) => union(climbBounds(at.x, at.y), cleanseBounds(at.x, at.y)),
  removalHits: true,
};
