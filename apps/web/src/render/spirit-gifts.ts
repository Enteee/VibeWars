import { getStatusDefinition, isStatusId, isUnderAnother } from "@vibewars/game-core";
import { ACTOR_RADIUS } from "./arena-snapshot.js";
import { seeded } from "./dark-strikes.js";
import type { Box } from "./graphics-cull.js";
import { clamp01 } from "./signature-kit.js";
import type {
  CastArt,
  CastFrame,
  ImpactArt,
  ImpactFrame,
  ImpactHit,
  OnBodyArt,
  OnBodyFrame,
  SignaturePainter,
  SignatureTable,
  SkillSignature,
} from "./skill-signatures.js";
import {
  gatherBounds,
  gatherCasterBounds,
  SHARDS_SECONDS,
  shardsBounds,
  SPIRIT_GATHER,
} from "./spirit-channel.js";
import {
  CLEANSE_LIFT,
  CLEANSE_SHOULDERS,
  CLEANSE_TO,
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
import { MEND_SECONDS, pulseBounds, TALLEST_BODY } from "./spirit-menders.js";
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
 * - **The creation payoffs** (#5672): Boon of Creation's climb and gather,
 *   Explosive Growth's upright shards and Spirit's Gift's climb and counted
 *   cleanse, each its enchantment's own `impact` on the trigger's message,
 *   drawn at its hits and never from the creature that set it off.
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

/** The share of a payoff at its end over which it fades. */
const PAYOFF_FADE = 0.2;

function payoffFade(t: number, reducedMotion: boolean): number {
  return reducedMotion ? 1 : 1 - clamp01((t - (1 - PAYOFF_FADE)) / PAYOFF_FADE);
}

/** How far a payoff is, 0..1, over `seconds`: whole under reduced motion. */
function payoffAt(frame: ImpactFrame, seconds: number): number {
  return frame.reducedMotion ? 1 : clamp01(frame.age / seconds);
}

function union(...boxes: Box[]): Box {
  return {
    left: Math.min(...boxes.map((box) => box.left)),
    top: Math.min(...boxes.map((box) => box.top)),
    right: Math.max(...boxes.map((box) => box.right)),
    bottom: Math.max(...boxes.map((box) => box.bottom)),
  };
}

function healedOf(frame: ImpactFrame): ImpactHit[] {
  return frame.hits.filter((hit) => hit.healed >= 1);
}

/** Board C's climb at each of `hits`, from its feet, over `MEND_SECONDS`: no thread, no hand fall. */
function paintClimbs(
  painter: SignaturePainter,
  frame: ImpactFrame,
  hits: readonly ImpactHit[],
): void {
  if (frame.age >= MEND_SECONDS) {
    return;
  }
  const t = payoffAt(frame, MEND_SECONDS);
  const alpha = payoffFade(t, frame.reducedMotion);
  hits.forEach((hit, index) => {
    mend(painter, hit.at, hit.tall, t, seeded(frame.seed + 97 + index), alpha);
  });
}

/** Everything the counted cleanse paints round a body at `x`, `y`: its rows on the tallest body. */
function cleanseBounds(x: number, y: number): Box {
  const side = CLEANSE_TO + 3;
  return {
    left: x - side,
    top: y - TALLEST_BODY * CLEANSE_SHOULDERS - CLEANSE_LIFT - 3,
    right: x + side,
    bottom: y + 3,
  };
}

/**
 * Boon of Creation's payoff (#5672), on the trigger's own message: the
 * climb at her own `healed` hit and 7F1's gather at her hand on
 * `energy`. At full Health the gather alone, played at her by
 * `energyOnly`; at full Energy the climb alone. Her cast message: nothing.
 */
export const BOON_PAYOFF: ImpactArt = {
  life: (frame) =>
    Math.max(healedOf(frame).length > 0 ? MEND_SECONDS : 0, SPIRIT_GATHER.life(frame)),
  paintGround() {
    // The climb and the gather are in the air, on her.
  },
  paintAir(painter, frame) {
    SPIRIT_GATHER.paintAir(painter, frame);
    paintClimbs(painter, frame, healedOf(frame));
  },
  bounds: (x, y, radius) => union(pulseBounds(x, y, radius), gatherBounds(x, y, radius)),
  casterBounds: gatherCasterBounds,
  hitBounds: (at) => pulseBounds(at.x, at.y, 0),
  energyOnly: true,
};

function struckOf(frame: ImpactFrame): ImpactHit[] {
  return frame.hits.filter((hit) => hit.damage >= 1);
}

/** Everything an upright shard paints in a foe at `x`, `y`, on the tallest body. */
function growthBounds(x: number, y: number, radius: number): Box {
  return shardsBounds(undefined, {
    at: { x, y },
    tall: TALLEST_BODY,
    radius: Math.max(radius, ACTOR_RADIUS),
  });
}

/**
 * Explosive Growth's payoff (#5672): an upright shard standing in each
 * foe with `damage`, thrown from straight over it, the same for any
 * count. The creature's place is not on the wire, so nothing points at
 * it. Her cast message: nothing.
 */
export const GROWTH_SHARDS: ImpactArt = {
  life: (frame) => (struckOf(frame).length > 0 ? SHARDS_SECONDS : 0),
  paintGround() {
    // The shards stand in the foes.
  },
  paintAir(painter, frame) {
    if (frame.age >= SHARDS_SECONDS) {
      return;
    }
    const alpha = payoffFade(payoffAt(frame, SHARDS_SECONDS), frame.reducedMotion);
    struckOf(frame).forEach((hit, index) => {
      growthShard(
        painter,
        { at: hit.at, tall: hit.tall, radius: ACTOR_RADIUS },
        seeded(frame.seed + 101 + index),
        alpha,
      );
    });
  },
  bounds: growthBounds,
  hitBounds: (at) => growthBounds(at.x, at.y, 0),
};

/**
 * Spirit's Gift's payoff (#5672): the climb on each hit with `healed`,
 * hers included, and the counted cleanse on each with `removed`, one flake
 * per condition. An ally at full Health with a condition: the flakes
 * alone, its hit made by `removalHits`. Her cast message: nothing.
 */
export const GIFT_PAYOFF: ImpactArt = {
  life: (frame) =>
    frame.hits.some((hit) => hit.healed >= 1 || hit.removed >= 1) ? MEND_SECONDS : 0,
  paintGround() {
    // The climbs and the flakes are on the allies.
  },
  paintAir(painter, frame) {
    paintClimbs(painter, frame, healedOf(frame));
    if (frame.age >= MEND_SECONDS) {
      return;
    }
    const t = payoffAt(frame, MEND_SECONDS);
    const alpha = payoffFade(t, frame.reducedMotion);
    frame.hits.forEach((hit, index) => {
      if (hit.removed >= 1) {
        countedCleanse(
          painter,
          hit.at,
          hit.tall,
          hit.removed,
          t,
          seeded(frame.seed + 103 + index),
          alpha,
        );
      }
    });
  },
  bounds: (x, y, radius) => union(pulseBounds(x, y, radius), cleanseBounds(x, y)),
  hitBounds: (at) => union(pulseBounds(at.x, at.y, 0), cleanseBounds(at.x, at.y)),
  removalHits: true,
};

/**
 * 7F1's gather at the hand of its message's caster on `energy`, played
 * there by `energyOnly` (#5673): Wielder's Zeal's payoff at her hand, and
 * Weapon of Renewal's at the bearer's, its rider's caster. Nothing without
 * `energy`, so neither cast message draws it.
 */
export const HAND_GATHER: ImpactArt = { ...SPIRIT_GATHER, energyOnly: true };

/**
 * Wielder's Remedy's payoff (#5673), on the trigger's own message: the
 * counted cleanse on each hit with `removed`, one flake per condition, at
 * the ally her weapon spell went to, its hit made by `removalHits`. Her
 * cast message's `marked` hit: nothing.
 */
export const REMEDY_CLEANSE: ImpactArt = {
  life: (frame) => (cleansedOf(frame).length > 0 ? MEND_SECONDS : 0),
  paintGround() {
    // The flakes are on the ally.
  },
  paintAir(painter, frame) {
    if (frame.age >= MEND_SECONDS) {
      return;
    }
    const t = payoffAt(frame, MEND_SECONDS);
    const alpha = payoffFade(t, frame.reducedMotion);
    cleansedOf(frame).forEach((hit, index) => {
      countedCleanse(
        painter,
        hit.at,
        hit.tall,
        hit.removed,
        t,
        seeded(frame.seed + 107 + index),
        alpha,
      );
    });
  },
  bounds: (x, y) => cleanseBounds(x, y),
  hitBounds: (at) => cleanseBounds(at.x, at.y),
  removalHits: true,
};

function cleansedOf(frame: ImpactFrame): ImpactHit[] {
  return frame.hits.filter((hit) => hit.removed >= 1 && !hit.marked);
}

export const SPIRIT_GIFTS_SIGNATURES: SignatureTable = {
  // Spawning Power board I, the shell and the quiet ones (#5671): the forming onto the shoulders,
  // the beaded shell and the half shell on board B's dome, the tag row, the armed state, the shed;
  // Channeling's gather on Energy.
  "ritualist.spirit-channeling": { ...giftEnchantment("channeling"), impact: SPIRIT_GATHER },
  "ritualist.sight-beyond-sight": giftEnchantment("sight"),
  "ritualist.ghostly-haste": giftEnchantment("haste"),
  "ritualist.spirits-strength": giftEnchantment("strength"),
  "ritualist.renewing-memories": giftEnchantment("memories"),
  // Spawning Power board I, the creation triggers and the spirit (#5672): the split shell, each
  // paying on its trigger's own message at its hits: Boon's climb and gather, Growth's upright
  // shards, Gift's climb and counted cleanse. Empowerment is board A's aura spirit.
  "ritualist.boon-of-creation": { ...giftEnchantment("boon"), impact: BOON_PAYOFF },
  "ritualist.explosive-growth": { ...giftEnchantment("explosive"), impact: GROWTH_SHARDS },
  "ritualist.spirits-gift": { ...giftEnchantment("gift"), impact: GIFT_PAYOFF },
  // Spawning Power board I, the weapon-spell hands (#5673): Renewal is board C's guard with the
  // return, its gather at the bearer's hand on its rider; Zeal's gather at her hand and Remedy's
  // counted cleanse on the ally, each on its trigger's own message, under the half shell.
  "ritualist.wielders-zeal": { ...giftEnchantment("zeal"), impact: HAND_GATHER },
  "ritualist.wielders-remedy": { ...giftEnchantment("remedy"), impact: REMEDY_CLEANSE },
};
