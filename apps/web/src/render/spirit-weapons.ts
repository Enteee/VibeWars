import { isStatusId, isSuppressed } from "@vibewars/game-core";
import { ACTOR_RADIUS } from "./arena-snapshot.js";
import { seeded } from "./dark-strikes.js";
import type { Box } from "./graphics-cull.js";
import { clamp01 } from "./signature-kit.js";
import type {
  CastArt,
  CastFrame,
  ImpactArt,
  ImpactHit,
  OnBodyArt,
  OnBodyEnd,
  OnBodyFrame,
  Point,
  SignaturePainter,
  SignatureTable,
  SkillSignature,
} from "./skill-signatures.js";
import { BIND_LINKS, BIND_REACH } from "./spirit-bindings.js";
import {
  ashDrift,
  ashGather,
  chain,
  dir,
  DRIFT_REACH,
  along,
  SPIRIT_CORE,
  step,
} from "./spirit-vocab.js";
import {
  BAR_OVER,
  type BandKind,
  bandTip,
  barLine,
  GUIDED_REACH,
  handOf,
  paintBand,
  paintCuff,
  paintTag,
  TAG_DISC,
  TAG_OUT,
  underLine,
} from "./spirit-weapon-vocab.js";
import { chestAt } from "./steel-vocab.js";

/**
 * Communing, the weapon spells (#5555, ADR-0070), Ritualist slice 7B1 of
 * #5273 (docs/art/5273-spirit-weapons-study.md). Every weapon spell is
 * cast the same way, the lay: a chain of iron links laid from the hand
 * along the caster's facing, one link a sixth of the cast, snapping taut
 * on release, dropping loose when stopped. On the bearer the ash gathers
 * onto the blade and the cuff shuts, 400 ms from the status's own start;
 * it is worn as the band on the blade, the cuff at the hand and the tag
 * hung off it; it ends in the shed, the cuff springing open, 500 ms. The
 * six differ only by band and tag. Restoration's guards (#5571,
 * `spirit-guards.ts`) take its lay, seat, settle clock and bounds.
 */

// --- The lay -----------------------------------------------------------------------

/** How far along the facing the lay's chain ends, px: short of board A's bind. */
export const LAY_REACH = 0.92 * BIND_REACH;
/** How long the snap and the drop play, s. */
export const LAY_END_SECONDS = 0.3;
/** How far loose links fall under where they were, px. */
const LAY_DROP = 14;

const UP = { x: 0, y: -1 };

/** How many links the lay has laid: `ceil(progress * 6)`, one at least; all six once let go. */
export function layLinks(frame: Pick<CastFrame, "beat">): number {
  const { beat } = frame;
  const progress = beat.phase === "released" ? 1 : beat.progress;
  return Math.max(1, Math.ceil(BIND_LINKS * clamp01(progress)));
}

/** Where the lay's full chain ends: `LAY_REACH` from the hand along the facing. */
export function layEnd(frame: Pick<CastFrame, "hand" | "facing">): Point {
  return step(frame.hand, frame.facing, LAY_REACH);
}

/** Where the snap or the drop is, 0..1; 0 while casting. */
function layEndOf(frame: CastFrame): number {
  return frame.beat.phase === "casting" ? 0 : clamp01(frame.beat.since / LAY_END_SECONDS);
}

/** A weapon spell's cast (#5555): the chain laid from the hand toward the bearer, in place of the glow. */
export const WEAPON_LAY: CastArt = {
  paintGround() {
    // The lay is all in the air, at hand height.
  },
  paintAir(painter, frame) {
    const { beat, hand } = frame;
    const links = layLinks(frame);
    const end = along(hand, layEnd(frame), links / BIND_LINKS);
    const fade = 1 - layEndOf(frame);
    const rnd = seeded(frame.seed + 5);
    if (beat.phase === "stopped") {
      // The links drop loose under where they were and the ash blows off.
      chain(
        painter,
        { x: hand.x, y: hand.y + LAY_DROP * 0.7 },
        { x: end.x, y: end.y + LAY_DROP },
        links,
        4,
        0.8 * fade,
      );
      if (!frame.reducedMotion) {
        ashDrift(painter, hand, 4, { x: 0.6, y: -0.8 }, 0.7, rnd, 0.7 * fade);
      }
      return;
    }
    const progress = beat.phase === "released" ? 1 : clamp01(beat.progress);
    const sag = beat.phase === "released" ? 0 : 4 * (1 - progress * 0.5);
    chain(painter, hand, end, links, sag, fade);
    if (frame.reducedMotion) {
      return;
    }
    ashDrift(painter, hand, 3, UP, 0.35 + progress * 0.3, rnd, 0.8 * fade);
    if (beat.phase === "released") {
      // The last link flashes as the chain snaps taut.
      painter.fillStyle(SPIRIT_CORE, 0.35 * fade);
      painter.fillCircle(end.x, end.y, 5);
      painter.fillStyle(SPIRIT_CORE, 0.9 * fade);
      painter.fillCircle(end.x, end.y, 2.4);
    }
  },
};

// --- On the bearer -----------------------------------------------------------------

/** How long the settle plays from the status's start, and the cuff's lit last part of it, s. */
export const SETTLE_SECONDS = 0.4;
export const SETTLE_LIT_SECONDS = 0.15;
/** How long the shed plays, s. */
export const SHED_SECONDS = 0.5;
/** How long Quickening's band holds each side, s. */
export const QUICKENING_STEP = 0.25;

/** Where a weapon spell sits on a body this frame: the hand and its cuff's way out, and the blade if any. */
export interface Seat {
  readonly hand: Point;
  readonly out: Point;
  readonly band: { readonly tip: Point; readonly share: number } | undefined;
  readonly top: number;
}

/** Where a weapon spell's cuff sits on a body this frame: the hand, its way out, the line over it. */
export type HandSeat = Omit<Seat, "band">;

/**
 * The cuff's seat on `frame`'s body: the hand a blade back from the tip, or
 * the rim's front with no blade. Board C's guards sit on it too (#5571).
 */
export function handSeat(frame: OnBodyFrame): HandSeat {
  const top = barLine(frame.at, frame.tall);
  const chest = chestAt(frame.at, frame.tall);
  if (frame.tip === undefined) {
    return { hand: step(chest, frame.facing, frame.radius), out: frame.facing, top };
  }
  const hand = handOf(frame.tip, frame.at, frame.tall);
  const away = Math.hypot(hand.x - chest.x, hand.y - chest.y) > 0.5;
  return { hand, out: away ? dir(chest, hand) : frame.facing, top };
}

/** The seat on `frame`'s body: on the blade to its tip, or at the rim's front with no blade. */
export function seatOf(frame: OnBodyFrame, kind: BandKind): Seat {
  const seat = handSeat(frame);
  return {
    ...seat,
    band: frame.tip === undefined ? undefined : bandTip(seat.hand, frame.tip, kind, seat.top),
  };
}

/** Whether Brutal does nothing now: the sim's own rule, an enchantment on its bearer (#1916). */
export function dimmed(frame: OnBodyFrame): boolean {
  const statuses = frame.worn.filter(isStatusId).map((id) => ({ id }));
  const self = statuses.find((status) => status.id === frame.statusId);
  return self !== undefined && isSuppressed(statuses, self);
}

interface Worn {
  readonly alpha: number;
  readonly lit: boolean;
  readonly open: number;
}

/** The worn look: the band on the blade, the cuff at the hand, its tag out. */
function paintWorn(
  painter: SignaturePainter,
  frame: OnBodyFrame,
  kind: BandKind,
  worn: Worn,
): void {
  const seat = seatOf(frame, kind);
  const held = underLine(painter, seat.top);
  const dim = kind === "brutal" && dimmed(frame);
  if (seat.band !== undefined) {
    const turn = Math.floor(frame.clock / QUICKENING_STEP) % 2 === 1;
    paintBand(held, seat.hand, seat.band.tip, kind, seeded(frame.seed + 7), {
      alpha: worn.alpha * (dim ? 0.6 : 1),
      dim,
      share: seat.band.share,
      flipped: kind === "quickening" && !frame.reducedMotion && turn,
    });
  }
  paintCuff(held, seat.hand, seat.out, kind, {
    lit: worn.lit,
    open: worn.open,
    alpha: worn.alpha * (dim ? 0.55 : 1),
    links: kind === "ghostly" ? 1 : 2,
    top: seat.top,
  });
}

/** How far into its settle the status is, 0..1; `undefined` past it or with no start. */
export function settleOf(frame: OnBodyFrame): number | undefined {
  if (frame.startedAt === null) {
    return undefined;
  }
  const age = frame.clock - frame.startedAt;
  return age >= 0 && age < SETTLE_SECONDS ? age / SETTLE_SECONDS : undefined;
}

/** The settle: ash gathering onto the blade's middle, the band filling in, the cuff shutting lit at the end. */
function paintSettle(
  painter: SignaturePainter,
  frame: OnBodyFrame,
  kind: BandKind,
  k: number,
): void {
  const lit = k >= 1 - SETTLE_LIT_SECONDS / SETTLE_SECONDS;
  if (frame.reducedMotion) {
    // A still: the band on, the cuff shut, its tag lit for the beat.
    paintWorn(painter, frame, kind, { alpha: 1, lit, open: 0 });
    return;
  }
  paintWorn(painter, frame, kind, { alpha: 0.3 + 0.7 * k, lit, open: 0 });
  const seat = seatOf(frame, kind);
  const mid = seat.band === undefined ? seat.hand : along(seat.hand, seat.band.tip, 0.5);
  // The ash gathers to the middle from a ring that shrinks; held under the line.
  ashGather(
    underLine(painter, seat.top),
    { x: mid.x, y: mid.y + 12 },
    8,
    k,
    seeded(frame.seed + 17),
  );
}

/** A weapon spell's end: the cuff springing open, the links and the tag dropping, the band's ash drifting off. */
function shedOf(kind: BandKind): OnBodyEnd {
  return {
    seconds: SHED_SECONDS,
    paint(painter, frame, t) {
      // Ghostly spent by its one swing is the board's one lit end; every other is plain.
      const spent = kind === "ghostly" && frame.endedBySwing;
      if (frame.reducedMotion) {
        paintWorn(painter, frame, kind, {
          alpha: 0.5,
          lit: spent && t * SHED_SECONDS < SETTLE_LIT_SECONDS,
          open: 0,
        });
        return;
      }
      const k = clamp01(t);
      const seat = seatOf(frame, kind);
      const held = underLine(painter, seat.top);
      if (seat.band !== undefined) {
        paintBand(held, seat.hand, seat.band.tip, kind, seeded(frame.seed + 7), {
          alpha: 1 - k * 0.8,
          share: seat.band.share,
        });
        ashDrift(
          held,
          along(seat.hand, seat.band.tip, 0.55),
          5,
          { x: 0.29, y: -0.96 },
          k,
          seeded(frame.seed + 19),
          0.9,
        );
      }
      paintCuff(held, seat.hand, seat.out, kind, {
        lit: spent,
        open: k,
        alpha: 1 - k * 0.4,
        links: kind === "ghostly" ? 1 : 2,
        top: seat.top,
      });
    },
  };
}

/** Everything a weapon spell paints round a body: the farthest blade, Guided's point, the drift and the tag. */
export function bearerBounds(x: number, y: number, tall: number, radius: number): Box {
  const reach = 2 * tall + radius + GUIDED_REACH + DRIFT_REACH + TAG_OUT + TAG_DISC;
  return { left: x - reach, top: y - tall - BAR_OVER, right: x + reach, bottom: y + reach };
}

/** A weapon spell worn on a body (#5555): the settle, the worn look, the shed. */
function bearerArt(kind: BandKind): OnBodyArt {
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
      paintWorn(painter, frame, kind, { alpha: 1, lit: false, open: 0 });
    },
    bounds: bearerBounds,
    end: shedOf(kind),
    wantsTip: true,
  };
}

// --- Sundering's work --------------------------------------------------------------

/** How long the cleft plays at the victim, s. */
export const CLEFT_SECONDS = 0.4;

/** Whether `hit` is Sundering's rider landing: Cracked Armor on a body, not the cast's own mark. */
export function cleaved(hit: ImpactHit): boolean {
  return !hit.marked && hit.applied.includes("cracked-armor");
}

/** Where the cleft lights on a victim: its rim at chest height, on the side toward the bearer. */
export function cleftAt(hit: ImpactHit, bearer: Point | undefined): Point {
  const chest = chestAt(hit.at, hit.tall);
  const toward = bearer === undefined ? hit.facing : dir(hit.at, bearer);
  return step(chest, toward, ACTOR_RADIUS);
}

/**
 * A weapon spell's strike (#5555): nothing for the cast's own message, the
 * land being the settle on the body; Sundering's rider lights the cleft at
 * each victim with an ash burst.
 */
function workOf(kind: BandKind): ImpactArt {
  return {
    life(frame) {
      return kind === "sundering" && frame.hits.some(cleaved) ? CLEFT_SECONDS : 0;
    },
    paintGround() {
      // The cleft is on the victim's body.
    },
    paintAir(painter, frame) {
      const k = clamp01(frame.age / CLEFT_SECONDS);
      for (const hit of frame.hits.filter(cleaved)) {
        const at = cleftAt(hit, frame.casterFeet);
        const held = underLine(painter, barLine(hit.at, hit.tall));
        const out = dir(frame.casterFeet ?? step(hit.at, hit.facing, 1), hit.at);
        if (!frame.reducedMotion) {
          ashDrift(held, at, 4, { x: -out.x, y: -0.6 }, k, seeded(frame.seed + 13), 0.9);
        }
        paintTag(held, "sundering", at, 1, true, frame.reducedMotion ? 1 : 1 - k * k);
      }
    },
    bounds(x, y, radius) {
      const reach = radius + ACTOR_RADIUS + TAG_DISC + DRIFT_REACH;
      return {
        left: x - reach,
        top: y - reach - 2 * ACTOR_RADIUS,
        right: x + reach,
        bottom: y + reach,
      };
    },
  };
}

/** A weapon spell's signature (#5555): the lay, the bearer's look, and its work. */
export function weaponSpell(kind: BandKind): SkillSignature {
  return { cast: WEAPON_LAY, onBody: bearerArt(kind), impact: workOf(kind) };
}

export const SPIRIT_WEAPONS_SIGNATURES: SignatureTable = {
  // Communing board B, the weapon spells (#5555): the lay, the cuff and band on the bearer, the shed.
  "ritualist.brutal-weapon": weaponSpell("brutal"),
  "ritualist.ghostly-weapon": weaponSpell("ghostly"),
  "ritualist.guided-weapon": weaponSpell("guided"),
  "ritualist.sundering-weapon": weaponSpell("sundering"),
  "ritualist.vital-weapon": weaponSpell("vital"),
  "ritualist.weapon-of-quickening": weaponSpell("quickening"),
  // Channeling board F, the spirits (#5635).
  "ritualist.gaze-of-fury": { cast: WEAPON_LAY },
};
