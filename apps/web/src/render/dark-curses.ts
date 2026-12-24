/**
 * Curses, the attack curses (#5374, ADR-0070), Necromancer slice 3A of
 * #5273 and the fourth of the Dark family, in the language of #5332 and the
 * Blood hexes (docs/art/5273-dark-curses-study.md).
 * Each curse is a Dark hex: the leech at the hex slot and the pool at the
 * feet, as `dark-statuses.ts` draws them, and a mark of its own on the limb
 * of the deed it punishes. The swing is the striking hand, the one toward
 * the body's facing: the weight, the shadow hand, the tether, the smear, the
 * hook and the hand leech hang there. The block is the shield hand, its
 * mirror: rigor's bars and the pane. The body's own hurt is the chest: the
 * sigil. The spirit, which watches the others, perches on the other
 * shoulder. Barbs sit in the rim.
 * A curse answers its trigger with the snap, inward: the mark lights, three
 * cracks drive from it into the chest and a dark pulse runs inside the rim.
 * Nothing leaves the body and nothing is drawn from `caster`, the curse's
 * caster, except Insidious Parasite's thread, and only when that caster is a
 * hit of the same message. The cast arrives under the same id as a `marked`
 * hit with no damage, and the snap paints nothing for it. No miss is drawn:
 * the renderer is never told of one. Pale is only Spiteful Spirit's wisp
 * and Reckless Haste's ghosts. Nothing reaches past r+6. Under reduced
 * motion every mark holds a still, the smear one still ghost, and a snap
 * its mid frame for its 300 ms.
 */

import {
  across,
  airFade,
  between,
  DARK_DEEP,
  DARK_PULSE,
  DARK_RIM,
  DARK_SMOKE,
  darkPulse,
  droplet,
  hitSeed,
  lifeThread,
  moved,
  seeded,
  threadBeat,
  towards,
} from "./dark-strikes.js";
import { pennant, priced, VEIN, worn } from "./dark-gifts.js";
import {
  beadThread,
  bitten,
  DARK_CAST,
  END_SECONDS,
  HEAVY_CAST,
  hex,
  LIT,
  slotOf,
  smokeBead,
  smokeLine,
  tear,
  TEAR_SECONDS,
  wearerOf,
} from "./dark-statuses.js";
import {
  boundsAround,
  capped,
  clamp01,
  easeOut,
  none,
  shoulder,
  TURN,
  upBody,
} from "./signature-kit.js";
import type {
  ImpactArt,
  ImpactFrame,
  OnBodyFrame,
  Point,
  SignaturePainter,
  SignatureTable,
  SkillSignature,
} from "./skill-signatures.js";

// --- The limbs -----------------------------------------------------------------

/** The hands: radii across, share of the height up, as the off hand of Mark of Subversion. */
const HAND_SIDE = 0.95;
const HAND_AT = 0.45;
/** The chest, share of the height up: where the bite's beads leave and the snap's cracks meet. */
const CHEST_AT = 0.55;
/** The body's middle, share of the height up: what the rim marks sit round. */
const MIDDLE_AT = 0.45;

/** The side the striking hand is on: toward the facing, right when it faces straight up or down. */
export function strikeSide(frame: OnBodyFrame): 1 | -1 {
  return frame.facing.x < 0 ? -1 : 1;
}

/** The striking hand: the one toward the body's facing. */
export function strikeHandOf(frame: OnBodyFrame): Point {
  return upBody(frame, HAND_AT, HAND_SIDE * strikeSide(frame));
}

/** The shield hand: the striking hand's mirror. */
export function shieldHandOf(frame: OnBodyFrame): Point {
  return upBody(frame, HAND_AT, -HAND_SIDE * strikeSide(frame));
}

/** The other shoulder, the mirror of the hex slot: the spirit's perch. */
export function perchOf(frame: OnBodyFrame): Point {
  return shoulder(frame.at, frame.radius, frame.tall, -1);
}

export function chestOf(frame: Pick<OnBodyFrame, "at" | "tall" | "radius">): Point {
  return upBody(frame, CHEST_AT);
}

/** A point on the rim round the body's middle, `angle` round, `out` radii from it. */
function rimAt(frame: OnBodyFrame, angle: number, out: number): Point {
  const middle = upBody(frame, MIDDLE_AT);
  return {
    x: middle.x + Math.cos(angle) * frame.radius * out,
    y: middle.y + Math.sin(angle) * frame.radius * out,
  };
}

/** A deep sliver from `at`, `length` px along `d`, `wide` px each side at its root, lit along one edge. */
export function sliver(
  painter: SignaturePainter,
  at: Point,
  d: Point,
  length: number,
  wide: number,
  alpha: number,
): void {
  const side = across(d);
  const tip = moved(at, d, length);
  const left = moved(at, side, wide);
  const right = moved(at, side, -wide);
  painter.fillStyle(DARK_DEEP, 0.95 * alpha);
  painter.fillTriangle(left.x, left.y, tip.x, tip.y, right.x, right.y);
  painter.lineStyle(0.5, DARK_RIM, 0.7 * alpha);
  painter.lineBetween(left.x, left.y, tip.x, tip.y);
}

// --- The snap ------------------------------------------------------------------

/** How long a snap plays, s, and where it stands under reduced motion. */
export const SNAP_SECONDS = 0.3;
const SNAP_STILL = 0.5;
/** How far apart its three cracks start, px, and how far the side ones reach of the middle one's. */
const CRACK_APART = 2;
const CRACK_SIDE = 0.72;

/** How far through its snap a struck body is, 0..1, `delay` s late: held halfway under reduced motion. */
export function snapBeat(frame: ImpactFrame, delay = 0): number {
  return frame.reducedMotion ? SNAP_STILL : clamp01((frame.age - delay) / SNAP_SECONDS);
}

/**
 * The snap on `wearer`, `k` of the way: the mark at `from` flashes lit,
 * three deep cracks drive from it toward the chest, and a dark pulse runs
 * inside the rim. Inward: nothing leaves the body.
 */
export function snap(
  painter: SignaturePainter,
  wearer: OnBodyFrame,
  from: Point,
  k: number,
  alpha: number,
): void {
  if (k <= 0 || k >= 1 || alpha <= 0) {
    return;
  }
  const chest = chestOf(wearer);
  const d = towards(from, chest);
  const side = across(d);
  const reach = Math.min(1, k * 1.6) * Math.hypot(chest.x - from.x, chest.y - from.y) * 0.8;
  const fade = 1 - Math.max(0, k - 0.5) * 2;
  painter.fillStyle(DARK_RIM, 0.85 * fade * alpha);
  painter.fillCircle(from.x, from.y, 3.2 * (0.6 + k));
  for (const lane of [-1, 0, 1]) {
    const start = moved(from, side, lane * CRACK_APART);
    const tip = moved(start, d, reach * (lane === 0 ? 1 : CRACK_SIDE));
    painter.lineStyle(1.6, DARK_DEEP, 0.95 * alpha);
    painter.lineBetween(start.x, start.y, tip.x, tip.y);
    painter.lineStyle(0.5, DARK_RIM, 0.7 * fade * alpha);
    painter.lineBetween(start.x, start.y, tip.x, tip.y);
  }
  darkPulse(painter, chest, (wearer.radius / 14) * (4 + 7 * k) * 0.8, (1 - 0.6 * k) * alpha);
}

/**
 * A curse's answer (#5374): the snap on every body its trigger hurt, from
 * the limb `limbOf` names. A cast's `marked` hit has no damage and paints
 * nothing; `caster` is never drawn from.
 */
export function curseSnap(limbOf: (wearer: OnBodyFrame) => Point): ImpactArt {
  return {
    life: () => SNAP_SECONDS,
    paintGround: none,
    paintAir(painter, frame) {
      if (frame.age >= SNAP_SECONDS) {
        return;
      }
      const k = snapBeat(frame);
      for (const hit of bitten(frame)) {
        const wearer = wearerOf(frame, hit);
        snap(painter, wearer, limbOf(wearer), k, 1);
      }
    },
    bounds: boundsAround,
  };
}

// --- Faintheartedness: the weight -------------------------------------------------

/** The weight: its lump's radius, px, and how far below the hand it hangs, radii. */
const WEIGHT = 3.4;
const WEIGHT_HANG = 0.42;
/** How far it drags the hand down, radii. */
const WEIGHT_SAG = 0.22;

/** A smoke lump on a short cord dragging the striking hand toward the hip. */
function paintWeight(
  painter: SignaturePainter,
  frame: OnBodyFrame,
  formed: number,
  alpha: number,
): void {
  const s = strikeSide(frame);
  const r = frame.radius;
  const raised = strikeHandOf(frame);
  const hand = { x: raised.x - s * formed, y: raised.y + formed * r * WEIGHT_SAG };
  const lump = WEIGHT * (0.5 + 0.5 * formed);
  const at = { x: hand.x + s * 1.5, y: hand.y + r * WEIGHT_HANG * formed };
  smokeLine(painter, [hand, { x: at.x, y: at.y - lump * 0.6 }], 1.1, alpha);
  painter.fillStyle(DARK_DEEP, 0.5 * alpha);
  painter.fillCircle(at.x, at.y + 0.6, lump * 1.1);
  painter.fillStyle(DARK_SMOKE, 0.95 * alpha);
  painter.fillCircle(at.x, at.y, lump);
  painter.fillStyle(DARK_DEEP, 0.8 * alpha);
  painter.fillCircle(at.x, at.y + lump * 0.25, lump * 0.55);
  painter.lineStyle(LIT, DARK_RIM, 0.85 * alpha);
  painter.lineBetween(at.x - lump * 0.6, at.y - lump * 0.65, at.x + lump * 0.5, at.y - lump * 0.85);
  smokeBead(painter, hand, 2, alpha);
}

/** Faintheartedness (#5374): the leech and the weight on the striking hand. Worn only. */
export const FAINTHEARTEDNESS: SkillSignature = {
  cast: DARK_CAST,
  onBody: hex(paintWeight),
};

// --- Shadow of Fear: the shadow hand -------------------------------------------------

/** Four deep fingers closed over the striking hand from above, a smoke palm behind; `formed` closes the grip. */
function paintShadowHand(
  painter: SignaturePainter,
  frame: OnBodyFrame,
  formed: number,
  alpha: number,
): void {
  const s = strikeSide(frame);
  const hand = strikeHandOf(frame);
  const palm = { x: hand.x - s * 0.8, y: hand.y - 5.2 + formed * 1.2 };
  painter.fillStyle(DARK_DEEP, 0.55 * alpha);
  painter.fillCircle(palm.x, palm.y, 3.8);
  painter.fillStyle(DARK_SMOKE, 0.95 * alpha);
  painter.fillCircle(palm.x, palm.y - 0.4, 3.1);
  painter.lineStyle(LIT, DARK_RIM, 0.85 * alpha);
  painter.lineBetween(palm.x - 2.6, palm.y - 1.8, palm.x + 2.2, palm.y - 2.4);
  for (let finger = 0; finger < 4; finger += 1) {
    const t = (finger - 1.5) / 1.5;
    const root = { x: palm.x + t * 2.6, y: palm.y + 1.6 };
    const middle = { x: root.x + t * 0.6, y: root.y + 3 * (0.6 + 0.4 * formed) };
    const tip = { x: root.x - t * 0.9 * formed, y: root.y + 5.6 * (0.5 + 0.5 * formed) };
    painter.lineStyle(1.7, DARK_DEEP, 0.95 * alpha);
    painter.strokePoints([root, middle, tip], false);
    painter.lineStyle(0.5, DARK_RIM, 0.55 * alpha);
    painter.lineBetween(root.x, root.y, middle.x, middle.y);
    painter.fillStyle(DARK_RIM, 0.8 * formed * alpha);
    painter.fillCircle(tip.x, tip.y, 0.8);
  }
}

/** Shadow of Fear (#5374): the leech and the shadow hand; at its end the fingers loosen as the leech sinks. */
export const SHADOW_OF_FEAR: SkillSignature = {
  cast: DARK_CAST,
  onBody: hex(paintShadowHand, {
    end(painter, frame, t) {
      paintShadowHand(painter, frame, frame.reducedMotion ? 0.5 : 1 - t, 1 - t);
    },
  }),
};

// --- Meekness: the tether ---------------------------------------------------------

/** The stake: how far before the hand it stands, px, below the feet, radii, and its half-width and height, px. */
const STAKE_AHEAD = 2;
const STAKE_DOWN = 0.2;
const STAKE_WIDE = 1.6;
const STAKE_TALL = 5.5;
/** How far the cord sags forward and down, px. */
const TETHER_SAG = 0.6;

/** Where the stake is driven into the ground: before the body, under the striking hand. */
function stakeOf(frame: OnBodyFrame): Point {
  const hand = strikeHandOf(frame);
  return {
    x: hand.x + strikeSide(frame) * STAKE_AHEAD,
    y: frame.at.y + frame.radius * STAKE_DOWN,
  };
}

/** The stake: a deep wedge lit along its forward side, on a small smoke disc. */
function paintStake(
  painter: SignaturePainter,
  frame: OnBodyFrame,
  formed: number,
  alpha: number,
): void {
  if (formed <= 0.3) {
    return;
  }
  const s = strikeSide(frame);
  const ground = stakeOf(frame);
  painter.fillStyle(DARK_DEEP, 0.5 * alpha);
  painter.fillCircle(ground.x, ground.y + 1, 2.6 * 1.12);
  painter.fillStyle(DARK_SMOKE, 0.92 * alpha);
  painter.fillCircle(ground.x, ground.y + 1, 2.6);
  const top = ground.y - STAKE_TALL * formed;
  painter.fillStyle(DARK_DEEP, 0.98 * alpha);
  painter.fillTriangle(
    ground.x - STAKE_WIDE,
    top,
    ground.x + STAKE_WIDE,
    top,
    ground.x,
    ground.y + 0.5,
  );
  painter.lineStyle(0.6, DARK_RIM, 0.8 * alpha);
  painter.lineBetween(ground.x + s * STAKE_WIDE, top, ground.x, ground.y + 0.5);
}

/** The sagging cord from the striking hand down to the stake's head. */
function paintTether(
  painter: SignaturePainter,
  frame: OnBodyFrame,
  formed: number,
  alpha: number,
): void {
  const s = strikeSide(frame);
  const hand = strikeHandOf(frame);
  const ground = stakeOf(frame);
  const head = { x: ground.x, y: ground.y - 4 * formed };
  const half = between(hand, ground, 0.5);
  const sag = { x: half.x + s * 3 * TETHER_SAG, y: half.y + 2 * TETHER_SAG };
  smokeLine(painter, [hand, sag, head], 1, formed * alpha);
  smokeBead(painter, hand, 2, alpha);
}

/**
 * Meekness (#5374): the price, three droplets, then the smoke; the leech, the
 * cord from the striking hand and the stake in the ground before the body.
 * At its end the stake sinks and the cord goes down with the leech.
 */
export const MEEKNESS: SkillSignature = {
  cast: priced(3, DARK_CAST),
  onBody: hex(paintTether, { under: paintStake }),
};

// --- Reckless Haste: the smear ------------------------------------------------------

/** One cycle of the ghosts, s, and how far they trail forward and up, px. */
const SMEAR_CYCLE = 0.8;
const SMEAR_AHEAD = 3;
const SMEAR_UP = 7.5;
/** A ghost's radius, px: pale, with a deep core. */
const GHOST = 2.6;

/** Three pale ghosts of the striking hand trailing it forward and up, `phase` along their cycle; one, still, under reduced motion. */
function paintSmear(
  painter: SignaturePainter,
  frame: OnBodyFrame,
  formed: number,
  alpha: number,
): void {
  const s = strikeSide(frame);
  const hand = strikeHandOf(frame);
  const phase = frame.reducedMotion ? 0 : (frame.clock / SMEAR_CYCLE) % 1;
  for (const ghost of frame.reducedMotion ? [1] : [3, 2, 1]) {
    const along = ((ghost + phase * 3) % 4) / 4;
    const at = {
      x: hand.x + s * (1 + Math.sin(along * Math.PI) * SMEAR_AHEAD),
      y: hand.y - along * SMEAR_UP * formed,
    };
    painter.fillStyle(DARK_PULSE, (0.42 - along * 0.3) * alpha);
    painter.fillCircle(at.x, at.y, GHOST * (1 - along * 0.3));
    painter.fillStyle(DARK_DEEP, (0.7 - along * 0.4) * alpha);
    painter.fillCircle(at.x, at.y + 0.3, 1.1);
  }
  painter.lineStyle(0.6, DARK_RIM, 0.55 * alpha);
  painter.strokePoints(
    [
      { x: hand.x + s * 0.5, y: hand.y + 0.5 },
      { x: hand.x + s * 3.5, y: hand.y - 4 },
      { x: hand.x + s * 2.5, y: hand.y - 7 },
    ],
    false,
  );
  smokeBead(painter, hand, 2.2, alpha);
}

/** Reckless Haste (#5374): the leech and the smear, cycling on the match clock. No miss is drawn. */
export const RECKLESS_HASTE: SkillSignature = {
  cast: DARK_CAST,
  onBody: hex(paintSmear),
};

// --- Price of Failure: the hook -------------------------------------------------------

/** A J of smoke hanging over the striking hand, its one barb pointing down at it. */
function paintHook(
  painter: SignaturePainter,
  frame: OnBodyFrame,
  formed: number,
  alpha: number,
): void {
  const s = strikeSide(frame);
  const hand = strikeHandOf(frame);
  const top = { x: hand.x - s * 3.5, y: hand.y - 7.5 * formed };
  const bend = { x: hand.x + s * 3.2, y: hand.y - 5.5 * formed };
  const tip = { x: hand.x + s * 2.2, y: hand.y - 2.2 * formed };
  painter.lineStyle(2.2, DARK_DEEP, 0.95 * alpha);
  painter.strokePoints([top, bend, tip], false);
  painter.lineStyle(1.2, DARK_SMOKE, 0.95 * alpha);
  painter.strokePoints([top, bend, tip], false);
  painter.lineStyle(0.55, DARK_RIM, 0.8 * alpha);
  painter.lineBetween(top.x, top.y, bend.x, bend.y);
  sliver(painter, tip, towards(bend, tip), 2.6, 1.1, alpha);
  smokeBead(painter, hand, 2, alpha);
}

/** Price of Failure (#5374): the leech and the hook; when a swing goes wide, the snap from the striking hand. */
export const PRICE_OF_FAILURE: SkillSignature = capped({
  cast: DARK_CAST,
  onBody: hex(paintHook),
  impact: curseSnap(strikeHandOf),
});

// --- Insidious Parasite: the hand leech ---------------------------------------------------

/** How far up the arm its segments reach, share of the way to the chest. */
const PARASITE_REACH = 0.55;
/** Its head, px. */
const PARASITE_HEAD = 3.2;
/** How long its bite takes, s; the thread to the caster's hand leaves at the bite's start. */
const PARASITE_BITE = 0.3;
const PARASITE_THREAD = 0.3;

/** A small leech, its head on the striking hand with a maroon bead, three segments up the arm. */
function paintHandLeech(
  painter: SignaturePainter,
  frame: OnBodyFrame,
  formed: number,
  alpha: number,
): void {
  const hand = strikeHandOf(frame);
  const chest = chestOf(frame);
  for (let segment = 3; segment >= 1; segment -= 1) {
    const t = (segment / 3) * PARASITE_REACH * formed;
    const at = between(hand, chest, t);
    smokeBead(
      painter,
      { x: at.x, y: at.y - Math.sin(t * Math.PI) * 2 },
      3 * (0.9 - t * 0.9),
      alpha * (1 - t * 0.3),
    );
  }
  const head = PARASITE_HEAD * (0.55 + 0.45 * formed);
  smokeBead(painter, hand, head, alpha);
  droplet(
    painter,
    { x: hand.x + head * 0.1, y: hand.y + head * 0.15 },
    1.1,
    { x: 0, y: 1 },
    0,
    alpha * formed,
  );
}

/**
 * Insidious Parasite (#5374): the leech and the hand leech. The one curse
 * that takes, so it answers with Blood's bite: when the bearer hits, both
 * leeches pulse and three beads go from the chest into the hand leech; a
 * life thread runs on to the caster's hand only when the caster is healed
 * in the same message, so a caster out of view draws nothing.
 */
export const INSIDIOUS_PARASITE: SkillSignature = capped({
  cast: DARK_CAST,
  onBody: hex(paintHandLeech),
  impact: {
    life: () => PARASITE_BITE + PARASITE_THREAD,
    paintGround: none,
    paintAir(painter, frame) {
      const k = frame.reducedMotion ? SNAP_STILL : clamp01(frame.age / PARASITE_BITE);
      const gained = frame.hits.some((hit) => hit.healed >= 1 && hit.damage === 0);
      const beat = threadBeat(frame, 0, PARASITE_THREAD);
      for (const [index, hit] of bitten(frame).entries()) {
        const wearer = wearerOf(frame, hit);
        const hand = strikeHandOf(wearer);
        if (frame.age < PARASITE_BITE) {
          beadThread(painter, chestOf(wearer), hand, Math.min(1, k * 1.6 + 0.1), 1 - 0.5 * k);
          const pulse = frame.reducedMotion ? 1 : 1 - k;
          darkPulse(painter, hand, 3.2, pulse);
          darkPulse(painter, slotOf(wearer), 3.2, pulse);
        }
        if (gained && frame.caster !== undefined) {
          lifeThread(painter, hand, frame.caster, hitSeed(frame, index), beat);
        }
      }
      if (gained && frame.caster !== undefined && bitten(frame).length > 0) {
        darkPulse(painter, frame.caster, 5, beat.pulse);
      }
    },
    bounds: boundsAround,
  },
});

// --- Spiteful Spirit: the spirit -----------------------------------------------------------

/** The wisp's radius, px, and how far round the rim its tail curls. */
const WISP = 4.6;
const WISP_TAIL = 0.75;
/** How long a shard flies to each other struck body, s, before its snap. */
const SHARD_FLIGHT = 0.15;

/** A hunched pale wisp on the other shoulder under a deep hood, two maroon eyes, a thin tail down the rim. */
function paintSpirit(
  painter: SignaturePainter,
  frame: OnBodyFrame,
  formed: number,
  alpha: number,
): void {
  const at = perchOf(frame);
  const r = WISP * (0.5 + 0.5 * formed);
  const tail = Array.from({ length: 4 }, (_, index) =>
    rimAt(frame, TURN * 0.625 - (index / 3) * WISP_TAIL * formed, 1.05),
  );
  painter.lineStyle(1.8, DARK_DEEP, 0.7 * alpha);
  painter.strokePoints(tail, false);
  painter.lineStyle(1, DARK_SMOKE, 0.8 * alpha);
  painter.strokePoints(tail, false);
  painter.fillStyle(DARK_DEEP, 0.6 * alpha);
  painter.fillCircle(at.x, at.y + 1, r * 1.1);
  painter.fillStyle(DARK_PULSE, 0.55 * alpha);
  painter.fillCircle(at.x, at.y, r);
  const hood = [
    { x: at.x - r * 0.95, y: at.y + r * 0.1 },
    { x: at.x - r * 0.3, y: at.y - r * 1.05 },
    { x: at.x + r * 0.75, y: at.y - r * 0.95 },
    { x: at.x + r * 0.95, y: at.y + r * 0.05 },
  ];
  painter.fillStyle(DARK_DEEP, 0.95 * alpha);
  painter.fillPoints(hood, true);
  painter.lineStyle(0.6, DARK_RIM, 0.85 * alpha);
  painter.strokePoints(hood.slice(0, 3), false);
  for (const side of [-1, 1]) {
    droplet(
      painter,
      { x: at.x + side * r * 0.3, y: at.y + r * 0.05 },
      0.9,
      { x: 0, y: 1 },
      0,
      alpha,
    );
  }
}

/** A shard flung from `from` to `to`, `t` of the way, a smoke trail behind it. */
function paintShard(
  painter: SignaturePainter,
  from: Point,
  to: Point,
  t: number,
  alpha: number,
): void {
  const at = between(from, to, t);
  const back = between(from, to, Math.max(0, t - 0.3));
  painter.lineStyle(1.8, DARK_SMOKE, 0.4 * alpha);
  painter.lineBetween(back.x, back.y, at.x, at.y);
  painter.lineStyle(0.9, DARK_DEEP, 0.5 * alpha);
  painter.lineBetween(back.x, back.y, at.x, at.y);
  sliver(painter, at, towards(from, to), 4.2, 1.4, alpha);
}

/**
 * Spiteful Spirit (#5374, elite): the leech and the pale wisp on the other
 * shoulder. When the bearer attacks or uses a skill, the snap drives into
 * the first struck body from its perch, and a shard flies from it to each
 * other struck body, whose snap follows from where the shard went in.
 * Blocked on the bearer, the first struck ally is the one they fly from.
 */
export const SPITEFUL_SPIRIT: SkillSignature = capped({
  cast: DARK_CAST,
  onBody: hex(paintSpirit),
  impact: {
    life: (frame) => (frame.reducedMotion ? SNAP_SECONDS : SHARD_FLIGHT + SNAP_SECONDS),
    paintGround: none,
    paintAir(painter, frame) {
      const [first, ...others] = bitten(frame).map((hit) => wearerOf(frame, hit));
      if (first === undefined) {
        return;
      }
      const perch = perchOf(first);
      const k = snapBeat(frame);
      if (k < 1) {
        darkPulse(painter, perch, 3 + 2 * k, frame.reducedMotion ? 1 : 1 - k);
      }
      snap(painter, first, perch, k, 1);
      const from = chestOf(first);
      const flight = frame.reducedMotion ? 0.5 : clamp01(frame.age / SHARD_FLIGHT);
      for (const other of others) {
        const chest = chestOf(other);
        const entry = moved(chest, towards(chest, from), other.radius * 0.8);
        if (frame.reducedMotion || flight < 1) {
          paintShard(painter, from, entry, flight, 1);
        }
        snap(painter, other, entry, snapBeat(frame, frame.reducedMotion ? 0 : SHARD_FLIGHT), 1);
      }
    },
    bounds: boundsAround,
  },
});

// --- Mark of Pain: the sigil ---------------------------------------------------------------

/** The sigil's ring, px, and how far its five spokes reach, radii. */
const SIGIL_RING = 3.2;
const SIGIL_SPOKE = 0.62;

/** A deep ring burnt on the chest, five spokes out from it, each lit along its top. */
function paintSigil(
  painter: SignaturePainter,
  frame: OnBodyFrame,
  formed: number,
  alpha: number,
): void {
  const chest = chestOf(frame);
  const ring = SIGIL_RING * formed;
  painter.fillStyle(DARK_DEEP, 0.6 * alpha);
  painter.fillCircle(chest.x, chest.y, ring * 1.3);
  painter.lineStyle(1.8, DARK_SMOKE, 0.95 * alpha);
  painter.strokeCircle(chest.x, chest.y, ring);
  painter.lineStyle(0.6, DARK_RIM, 0.55 * alpha);
  painter.strokeCircle(chest.x, chest.y, ring);
  for (let spoke = 0; spoke < 5; spoke += 1) {
    const angle = -TURN / 4 + (spoke / 5) * TURN;
    const d = { x: Math.cos(angle), y: Math.sin(angle) };
    const from = moved(chest, d, ring * 1.1);
    const to = moved(chest, d, Math.max(ring * 1.1, frame.radius * SIGIL_SPOKE * formed));
    painter.lineStyle(1.6, DARK_DEEP, 0.95 * alpha);
    painter.lineBetween(from.x, from.y, to.x, to.y);
    painter.lineStyle(0.5, DARK_RIM, 0.6 * alpha);
    painter.lineBetween(from.x, from.y - 0.4, to.x, to.y - 0.4);
  }
  painter.fillStyle(DARK_DEEP, 0.95 * alpha);
  painter.fillCircle(chest.x, chest.y, ring * 0.45);
}

/**
 * Mark of Pain (#5374): the leech and the sigil. Its bearer is not in its
 * trigger's frame: the snap plays on each foe the splash struck, from the
 * top of its rim, and nothing flies. With no one beside it, nothing plays.
 */
export const MARK_OF_PAIN: SkillSignature = capped({
  cast: DARK_CAST,
  onBody: hex(paintSigil),
  impact: curseSnap((wearer) => rimAt(wearer, -TURN / 4, 0.85)),
});

// --- Barbs: the barbs --------------------------------------------------------------------------

/** Where the three barbs sit round the rim, rad, and how far in from it their tips go, radii. */
const BARB_ANGLES = [-0.55, 0.3, 2.65];
const BARB_OUT = 1.05;
const BARB_IN = 0.68;

/** Three deep hooks set into the rim, lit along their shafts, a drop under each. */
function paintBarbs(
  painter: SignaturePainter,
  frame: OnBodyFrame,
  formed: number,
  alpha: number,
): void {
  for (const angle of BARB_ANGLES) {
    const root = rimAt(frame, angle, BARB_OUT);
    const tip = rimAt(frame, angle, BARB_OUT - (BARB_OUT - BARB_IN) * formed);
    painter.lineStyle(1.6, DARK_DEEP, 0.95 * alpha);
    painter.lineBetween(root.x, root.y, tip.x, tip.y);
    painter.lineStyle(0.5, DARK_RIM, 0.8 * alpha);
    painter.lineBetween(root.x, root.y - 0.5, tip.x, tip.y - 0.5);
    // The barb turns back out from the tip, the hook that will not come out.
    sliver(
      painter,
      tip,
      towards(tip, moved(root, across(towards(root, tip)), 2.4)),
      2.2,
      0.8,
      alpha,
    );
    droplet(painter, { x: tip.x, y: tip.y + 2.2 }, 0.9, { x: 0, y: 1 }, 0, alpha * formed);
  }
}

/** Barbs (#5374): the leech and three barbs in the rim. Worn only: the extra is inside another skill's number. */
export const BARBS: SkillSignature = {
  cast: DARK_CAST,
  onBody: hex(paintBarbs),
};

// --- Rigor Mortis: the bars ----------------------------------------------------------------

/** Three straight deep bars across the shield arm from the shoulder to the hand, the hand a stiff lit ring. */
function paintRigor(
  painter: SignaturePainter,
  frame: OnBodyFrame,
  formed: number,
  alpha: number,
): void {
  const hand = shieldHandOf(frame);
  const top = shoulder(frame.at, frame.radius * 0.6, frame.tall, strikeSide(frame) === 1 ? -1 : 1);
  const d = towards(top, hand);
  const side = across(d);
  painter.lineStyle(1, DARK_DEEP, 0.6 * formed * alpha);
  painter.lineBetween(top.x, top.y, hand.x, hand.y);
  for (let bar = 0; bar < 3; bar += 1) {
    const at = between(top, hand, 0.15 + (bar / 2) * 0.65);
    const half = 3.6 * formed * (1 - bar * 0.12);
    const a = moved(at, side, half);
    const b = moved(at, side, -half);
    painter.lineStyle(2.4, DARK_DEEP, 0.95 * alpha);
    painter.lineBetween(a.x, a.y, b.x, b.y);
    painter.lineStyle(1.2, DARK_SMOKE, 0.95 * alpha);
    painter.lineBetween(a.x, a.y, b.x, b.y);
    painter.lineStyle(0.6, DARK_RIM, 0.85 * alpha);
    painter.lineBetween(a.x, a.y - 0.7, b.x, b.y - 0.7);
  }
  painter.fillStyle(DARK_SMOKE, 0.95 * alpha);
  painter.fillCircle(hand.x, hand.y, 2.6 * formed);
  painter.lineStyle(0.7, DARK_RIM, 0.9 * alpha);
  painter.strokeCircle(hand.x, hand.y, 2.6 * formed);
}

/** Rigor Mortis (#5374): the leech and the bars down the shield arm. Worn only. */
export const RIGOR_MORTIS: SkillSignature = {
  cast: DARK_CAST,
  onBody: hex(paintRigor),
};

// --- Defile Defenses: the pane ---------------------------------------------------------------

/** The pane: its half-width and height, px. */
const PANE_WIDE = 4.2;
const PANE_TALL = 9;
/** How long before its end a status left for its end beat to be the shatter, s: it was spent. */
const SPENT_EARLY = 0.25;

/** The pane's four corners at the shield hand, `formed` large. */
function paneOf(frame: OnBodyFrame, formed: number): Point[] {
  const m = -strikeSide(frame);
  const hand = shieldHandOf(frame);
  const w = PANE_WIDE * formed;
  const tall = PANE_TALL * formed;
  const top = { x: hand.x + m * 0.5, y: hand.y - tall * 0.75 };
  const bottom = { x: hand.x - m * 0.5, y: hand.y + tall * 0.25 };
  return [
    { x: top.x - m * 0.8 * w, y: top.y },
    { x: top.x + m * w, y: top.y + 0.8 },
    { x: bottom.x + m * 0.9 * w, y: bottom.y },
    { x: bottom.x - m * 0.7 * w, y: bottom.y - 0.6 },
  ];
}

/** A dark slab held up at the shield hand, lit along its top, a lit crack across it. */
function paintPane(
  painter: SignaturePainter,
  frame: OnBodyFrame,
  formed: number,
  alpha: number,
): void {
  const corners = paneOf(frame, formed);
  const [a, b, c, d] = corners;
  if (a === undefined || b === undefined || c === undefined || d === undefined) {
    return;
  }
  painter.fillStyle(DARK_DEEP, 0.97 * alpha);
  painter.fillPoints(corners, true);
  painter.fillStyle(DARK_SMOKE, 0.9 * alpha);
  painter.fillPoints(
    corners.map((corner, index) => ({ x: corner.x, y: corner.y + (index < 2 ? 0.9 : -0.9) })),
    true,
  );
  painter.lineStyle(0.8, DARK_RIM, 0.9 * alpha);
  painter.lineBetween(a.x, a.y, b.x, b.y);
  const hand = shieldHandOf(frame);
  painter.lineStyle(0.55, DARK_RIM, 0.7 * alpha);
  painter.strokePoints(
    [
      between(a, b, 0.6),
      { x: hand.x - 0.8, y: hand.y - 1.5 },
      { x: hand.x + 0.9, y: hand.y + 0.5 },
      between(d, c, 0.4),
    ],
    false,
  );
}

/** The pane shattering inward, `t` of the way: five shards fly from it toward the chest. */
function paintShatter(painter: SignaturePainter, frame: OnBodyFrame, t: number): void {
  const corners = paneOf(frame, 1);
  const chest = chestOf(frame);
  const rnd = seeded(frame.seed * 7 + 5);
  const k = frame.reducedMotion ? 0.5 : t;
  for (let shard = 0; shard < 5; shard += 1) {
    const [a, b] = [corners[shard % 4], corners[(shard + 2) % 4]];
    if (a === undefined || b === undefined) {
      continue;
    }
    const from = between(a, b, 0.2 + rnd() * 0.6);
    const to = between(from, chest, 0.85);
    paintShard(painter, from, to, Math.min(1, k * (0.7 + rnd() * 0.5)), 1 - t);
  }
}

const PANE_SINKS = hex(paintPane);
const PANE_SHATTERS = hex(paintPane, { end: paintShatter });

/**
 * Defile Defenses (#5374): the leech and the pane. When the bearer blocks,
 * the snap from the shield hand, and the hex ends: its end beat is then the
 * pane shattering inward as the leech sinks, one beat with the snap. Run out,
 * it sinks with the leech.
 */
export const DEFILE_DEFENSES: SkillSignature = capped({
  cast: DARK_CAST,
  onBody: {
    ...PANE_SINKS,
    end: {
      seconds: END_SECONDS,
      paint(painter, frame, t) {
        const spent = frame.endsAt !== null && frame.endsAt - frame.clock > SPENT_EARLY;
        (spent ? PANE_SHATTERS : PANE_SINKS).end?.paint(painter, frame, t);
      },
    },
  },
  impact: curseSnap(shieldHandOf),
});

// --- Order of Apostasy: the torn ring ---------------------------------------------------------

/** When the price falls from the casting hand after the tear, s, and how long it falls. */
const APOSTASY_PRICE_AT = 0.2;
const APOSTASY_PRICE = 0.3;
const APOSTASY_SECONDS = 0.6;

/**
 * Order of Apostasy (#5374, elite): the long smoke; the vein and the pennant
 * with its torn brass ring at the tip, on every body the order is on. Its
 * beat: on the foe a party member's hit stripped, the brass ring tears in
 * two over it, whoever hit; on the caster, one droplet per Monk enchantment
 * it paid for gathers on the casting hand and falls, late. Nothing is drawn from
 * `caster`, the hitter.
 */
export const ORDER_OF_APOSTASY: SkillSignature = capped({
  cast: HEAVY_CAST,
  onBody: worn(pennant("torn"), { vein: VEIN }),
  impact: {
    life: () => APOSTASY_SECONDS,
    paintGround: none,
    paintAir(painter, frame) {
      if (frame.age >= APOSTASY_SECONDS) {
        return;
      }
      const alpha = airFade(frame);
      const t = frame.reducedMotion ? 1 : easeOut(clamp01(frame.age / TEAR_SECONDS));
      const fall = frame.reducedMotion
        ? 0.5
        : clamp01((frame.age - APOSTASY_PRICE_AT) / APOSTASY_PRICE);
      for (const [index, hit] of frame.hits.entries()) {
        if (hit.removed > 0) {
          tear(painter, frame, hit, index, t, alpha);
        }
        // The Necromancer's price: its own health lost, or a hitter's damage to it.
        const paid = Math.max(hit.healthLost, hit.removed > 0 ? 0 : hit.damage);
        if (paid > 0) {
          const wearer = wearerOf(frame, hit);
          const hand = upBody(wearer, HAND_AT, -HAND_SIDE);
          const drop = Math.max(4, wearer.at.y - hand.y);
          for (let bead = 0; bead < paid; bead += 1) {
            const x = hand.x + (bead - (paid - 1) / 2) * 2.4;
            droplet(
              painter,
              { x, y: hand.y + 2 + drop * fall },
              1.1,
              { x: 0, y: 1 },
              0.4 * fall,
              alpha,
            );
          }
        }
      }
    },
    bounds: boundsAround,
    removalHits: true,
  },
});

export const DARK_CURSES_SIGNATURES: SignatureTable = {
  // Curses: the attack curses (#5374).
  "necromancer.faintheartedness": FAINTHEARTEDNESS,
  "necromancer.shadow-of-fear": SHADOW_OF_FEAR,
  "necromancer.meekness": MEEKNESS,
  "necromancer.reckless-haste": RECKLESS_HASTE,
  "necromancer.price-of-failure": PRICE_OF_FAILURE,
  "necromancer.insidious-parasite": INSIDIOUS_PARASITE,
  "necromancer.spiteful-spirit": SPITEFUL_SPIRIT,
  "necromancer.mark-of-pain": MARK_OF_PAIN,
  "necromancer.barbs": BARBS,
  "necromancer.rigor-mortis": RIGOR_MORTIS,
  "necromancer.defile-defenses": DEFILE_DEFENSES,
  "necromancer.order-of-apostasy": ORDER_OF_APOSTASY,
};
