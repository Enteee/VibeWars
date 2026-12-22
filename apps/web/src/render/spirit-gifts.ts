import { getStatusDefinition, isStatusId, isUnderAnother } from "@vibewars/game-core";
import { ACTOR_RADIUS } from "./arena-snapshot.js";
import { seeded } from "./dark-strikes.js";
import { clamp01 } from "./fire-signatures.js";
import type { Box } from "./graphics-cull.js";
import type {
  CastArt,
  CastFrame,
  OnBodyArt,
  OnBodyFrame,
  SignaturePainter,
  SkillSignature,
} from "./skill-signatures.js";
import {
  type Dome,
  domeOf,
  type Family,
  formFlakes,
  GIFT_FAMILIES,
  GIFTS,
  type GiftTag,
  giftShell,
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
