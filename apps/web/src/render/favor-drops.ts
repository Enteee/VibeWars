import type { CombatMessage } from "@vibewars/game-session";

import { clamp01, easeOut } from "./fire-signatures.js";
import { HOLY_CORE, HOLY_LIGHT, HOLY_MOTE } from "./holy-strikes.js";
import type { Point, SignaturePainter } from "./skill-signatures.js";

/**
 * The Divine Favor drop (#5433, docs/art/5273-holy-favor-study.md): the heal
 * of its own every Monk spell brings an ally. It is drawn here, beside the
 * generic impact marks, for every favor heal whatever skill brought it, never
 * by a signature: a white-hearted point falls from r+5.5 over the centre line
 * onto the brow in 300 ms with a short trail of motes, and opens a soft flash
 * there, 0.16 r growing to 0.34 r, and gone. A favor Smiter's Boon doubled is
 * two drops side by side. Under reduced motion the flash stands at the brow at
 * its fullest for the drop's life, and nothing falls. No edge anywhere.
 *
 * No Phaser here, so it can be tested in Node.
 */

/** How high the body's centre stands, of its height (holy-worn's), and the brow over it, radii. */
const CENTRE_UP = 0.4;
export const BROW_UP = 0.64;
/** Where the drop starts over the body's centre: its radius and this, px, under the r+6 band. */
const DROP_FROM = 5.5;
/** The fall, s, and the flash after it, s. */
const FALL_SECONDS = 0.3;
const FLASH_SECONDS = 0.25;
/** How long a drop plays, s. */
export const FAVOR_DROP_SECONDS = FALL_SECONDS + FLASH_SECONDS;
/** The flash's radius as it opens and at its fullest, radii. */
export const FLASH_FROM = 0.16;
export const FLASH_TO = 0.34;
/** The falling point, px, and how far apart two doubled drops fall, radii. */
const POINT = 1.3;
const DOUBLED_APART = 0.14;
/** The trail: how many motes, how far apart along the fall, of the fall, and their size, px. */
const TRAIL_MOTES = 3;
const TRAIL_STEP = 0.12;
const TRAIL_MOTE = 0.8;

/** The status that doubles the favor of a Smiting spell (#2453). */
export const SMITERS_BOON_STATUS = "smiters-boon";

/** A favor heal on a body, as the drop layer keeps it. */
export interface FavorDrop {
  /** The body it falls on, drawn where that body is now. */
  readonly anchorId: string;
  /** Whether Smiter's Boon doubled it (#2453): two drops side by side. */
  readonly doubled: boolean;
}

/** A body's feet, height and radius, world px: where its brow is. */
export interface DropBody {
  readonly at: Point;
  readonly tall: number;
  readonly radius: number;
}

/** The brow of a body: over its centre, inside the rim, where every Divine Favor mark sits. */
export function browOf(at: Point, tall: number, radius: number): Point {
  return { x: at.x, y: at.y - tall * CENTRE_UP - radius * BROW_UP };
}

/**
 * The drops a message brings: one per flagged favor heal, doubled when the
 * caster wears Smiter's Boon in the client's view (`wearsSmitersBoon`). A
 * favor that healed nothing sent no event, so it brings no drop.
 */
export function favorDropsOf(
  message: CombatMessage,
  wearsSmitersBoon: (casterId: string) => boolean | undefined,
): FavorDrop[] {
  const drops = message.events.flatMap((event) =>
    event.kind === "heal" && event.divineFavor === true ? [event.targetId] : [],
  );
  if (drops.length === 0) {
    return [];
  }
  const doubled = wearsSmitersBoon(message.casterSessionId) === true;
  return drops.map((anchorId) => ({ anchorId, doubled }));
}

/** The flash at `brow`, `radius` px: a light halo and a white heart, no edge. */
function flash(painter: SignaturePainter, brow: Point, radius: number, alpha: number): void {
  painter.fillStyle(HOLY_LIGHT, 0.35 * alpha);
  painter.fillCircle(brow.x, brow.y, radius * 1.4);
  painter.fillStyle(HOLY_LIGHT, 0.7 * alpha);
  painter.fillCircle(brow.x, brow.y, radius);
  painter.fillStyle(HOLY_CORE, 0.95 * alpha);
  painter.fillCircle(brow.x, brow.y, radius * 0.5);
}

/** One drop onto `brow` from `from`, `age` s in: the point and its trail falling, then the flash. */
function oneDrop(
  painter: SignaturePainter,
  from: Point,
  brow: Point,
  radius: number,
  age: number,
): void {
  if (age < FALL_SECONDS) {
    const k = age / FALL_SECONDS;
    const fall = (t: number): Point => ({
      x: brow.x,
      y: from.y + (brow.y - from.y) * clamp01(t) * clamp01(t),
    });
    for (let index = TRAIL_MOTES; index >= 1; index -= 1) {
      const behind = k - index * TRAIL_STEP;
      if (behind > 0) {
        const at = fall(behind);
        painter.fillStyle(HOLY_MOTE, 0.8 * (1 - index / (TRAIL_MOTES + 1)));
        painter.fillCircle(at.x, at.y, TRAIL_MOTE);
      }
    }
    const at = fall(k);
    painter.fillStyle(HOLY_LIGHT, 0.6);
    painter.fillCircle(at.x, at.y, POINT * 1.8);
    painter.fillStyle(HOLY_CORE, 1);
    painter.fillCircle(at.x, at.y, POINT);
    return;
  }
  const k = clamp01((age - FALL_SECONDS) / FLASH_SECONDS);
  flash(painter, brow, radius * (FLASH_FROM + (FLASH_TO - FLASH_FROM) * easeOut(k)), 1 - k * k);
}

/** A drop `age` s in on `body`, two side by side when `doubled`; nothing past its life. */
export function paintFavorDrop(
  painter: SignaturePainter,
  body: DropBody,
  age: number,
  doubled: boolean,
  reducedMotion: boolean,
): void {
  if (age < 0 || age >= FAVOR_DROP_SECONDS) {
    return;
  }
  const brow = browOf(body.at, body.tall, body.radius);
  const sides = doubled ? [-DOUBLED_APART, DOUBLED_APART] : [0];
  for (const side of sides) {
    const at = { x: brow.x + side * body.radius, y: brow.y };
    if (reducedMotion) {
      flash(painter, at, body.radius * FLASH_TO, 1);
      continue;
    }
    const from = { x: at.x, y: body.at.y - body.tall * CENTRE_UP - body.radius - DROP_FROM };
    oneDrop(painter, from, at, body.radius, age);
  }
}
