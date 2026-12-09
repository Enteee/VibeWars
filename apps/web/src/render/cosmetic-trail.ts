/**
 * The weapon trail cosmetic (ADR-0056, #3579): a thin ribbon behind a
 * melee swing's arc, from where the strike began to where the weapon's
 * tip is now, fading out after the hit. It reads the swing's clip and
 * never changes it: the swing's timing and silhouette are the weapon
 * mark's alone. A spell's raise, a wind-up, a settle and a ranged
 * attack get none; under reduced motion there is none.
 *
 * No Phaser here, so the ribbon can be tested in Node.
 */

import { getWeapon, RANGE_MELEE } from "@vibewars/game-core";

import type { AttackFrame, CastBeat } from "./attack-clock.js";
import type { Painter } from "./body-painter.js";
import { weaponTipAt } from "./weapon-mark.js";
import type { Point } from "./weapon-mark-geometry.js";

/** The longest a ribbon shows, seconds: the longest strike, then its fade. */
export const SWING_TRAIL_SECONDS = 0.25;
/**
 * How long a ribbon fades out after the hit, seconds: eased, so it is
 * seen at a swing's rhythm, and short enough that the slowest strike
 * and its fade stay within `SWING_TRAIL_SECONDS`.
 */
export const SWING_FADE_SECONDS = 0.11;
/** A ribbon's strongest alpha, at the weapon: ADR-0056 §4's ground budget. */
export const SWING_TRAIL_ALPHA = 0.35;
/** The ribbon's width at the weapon, a share of the body's radius, inside ADR-0056 §4's 0.6. */
export const SWING_WIDTH_OF_BODY = 0.5;
/** How wide and how strong the ribbon's tail is, a share of its head: it never thins to nothing. */
const SWING_TAIL_WIDTH = 0.4;
const SWING_TAIL_ALPHA = 0.5;
/** How many pieces the arc is drawn in. */
const SWING_SAMPLES = 8;

/** A ribbon: the tip's path, oldest first, how opaque and how wide it is at its newest end. */
export interface SwingRibbon {
  readonly points: readonly Point[];
  readonly alpha: number;
  readonly width: number;
}

/** Whether `weaponId` is swung in melee: its reach is `RANGE_MELEE`. */
export function isMeleeWeapon(weaponId: string | undefined): boolean {
  return weaponId !== undefined && getWeapon(weaponId)?.range === RANGE_MELEE;
}

/**
 * The ribbon behind `weaponId`'s swing at `frame`, held by the body at
 * `at`; `undefined` when there is none to draw. It grows with the strike
 * and fades over `SWING_FADE_SECONDS` from the hit, through the hold and
 * into the recovery. A spell's release strikes too (#3320): while `beat`
 * is a spell under way, or one released within `SWING_TRAIL_SECONDS`,
 * there is none. `sweepOf` gives the path a weapon baked into its figure
 * strikes along (#4920), asked only once there is a ribbon; its tip is
 * at `weaponId`'s mark's without one, or while that path is `undefined`.
 */
export function swingRibbon(
  at: { readonly x: number; readonly y: number; readonly r: number; readonly facing: number },
  weaponId: string | undefined,
  frame: AttackFrame,
  beat: CastBeat | undefined,
  reducedMotion: boolean,
  sweepOf?: () => ((progress: number) => Point) | undefined,
): SwingRibbon | undefined {
  const { clip } = frame;
  const spell =
    beat?.phase === "casting" || (beat?.phase === "released" && beat.since < SWING_TRAIL_SECONDS);
  if (reducedMotion || spell || !isMeleeWeapon(weaponId)) {
    return undefined;
  }
  let upTo: number;
  let alpha: number;
  switch (clip.phase) {
    case "strike":
      upTo = clip.progress;
      alpha = SWING_TRAIL_ALPHA;
      break;
    case "hold":
    case "recover":
      upTo = 1;
      // Eased: it stays strong past the hit, then goes.
      alpha = SWING_TRAIL_ALPHA * (1 - (clip.sinceHit / SWING_FADE_SECONDS) ** 2);
      break;
    case "rest":
    case "wind-up":
    case "raise":
    case "settle":
      return undefined;
  }
  if (upTo <= 0 || alpha <= 0) {
    return undefined;
  }
  const sweep = sweepOf?.();
  const width = at.r * SWING_WIDTH_OF_BODY;
  const points: Point[] = [];
  for (let k = 0; k <= SWING_SAMPLES; k += 1) {
    const progress = (upTo * k) / SWING_SAMPLES;
    const tip =
      sweep === undefined
        ? weaponTipAt(at.x, at.y, at.r, at.facing, weaponId, {
            clip: { phase: "strike", progress },
            hit: frame.hit,
          })
        : sweep(progress);
    if (tip !== undefined) {
      points.push(clearOfBody(tip, at, width));
    }
  }
  return points.length < 2 ? undefined : { points, alpha, width };
}

/**
 * A strike's path for a weapon baked into its figure (#4920), which has
 * only its wind-up's and its strike's tips: round `centre` from `from`
 * to `to` the short way, its distance from `centre` eased between theirs.
 */
export function sweepRound(centre: Point, from: Point, to: Point): (progress: number) => Point {
  const a = Math.atan2(from.y - centre.y, from.x - centre.x);
  const turn = Math.atan2(to.y - centre.y, to.x - centre.x) - a;
  const span = Math.atan2(Math.sin(turn), Math.cos(turn));
  const near = Math.hypot(from.x - centre.x, from.y - centre.y);
  const far = Math.hypot(to.x - centre.x, to.y - centre.y);
  return (progress) => {
    const angle = a + span * progress;
    const away = near + (far - near) * progress;
    return { x: centre.x + away * Math.cos(angle), y: centre.y + away * Math.sin(angle) };
  };
}

/**
 * `tip` pushed out from the body at `at` until a ribbon `width` wide
 * along it lies wholly past the body's rim, where the light rim cannot
 * swallow it.
 */
function clearOfBody(
  tip: Point,
  at: { readonly x: number; readonly y: number; readonly r: number },
  width: number,
): Point {
  const dx = tip.x - at.x;
  const dy = tip.y - at.y;
  const away = Math.hypot(dx, dy);
  const least = at.r + width / 2;
  if (away >= least || away === 0) {
    return tip;
  }
  return { x: at.x + (dx * least) / away, y: at.y + (dy * least) / away };
}

/** Paint `ribbon` in `colour`: each piece wider and stronger toward the weapon. */
export function paintSwingRibbon(painter: Painter, ribbon: SwingRibbon, colour: number): void {
  const { points } = ribbon;
  const pieces = points.length - 1;
  for (let i = 1; i <= pieces; i += 1) {
    const from = points[i - 1];
    const to = points[i];
    if (from === undefined || to === undefined) {
      continue;
    }
    const share = i / pieces;
    painter.lineStyle(
      ribbon.width * (SWING_TAIL_WIDTH + (1 - SWING_TAIL_WIDTH) * share),
      colour,
      ribbon.alpha * (SWING_TAIL_ALPHA + (1 - SWING_TAIL_ALPHA) * share),
    );
    painter.beginPath();
    painter.moveTo(from.x, from.y);
    painter.lineTo(to.x, to.y);
    painter.strokePath();
  }
}
