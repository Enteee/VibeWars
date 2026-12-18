/**
 * The Dark family's language (#5332, ADR-0070), first drawn by Necromancer
 * slice 1 of #5273, Blood Magic's life-steals and strikes; the later Dark
 * slices draw the same smoke. Dark is taking: things are drawn out of the
 * victim and pulled toward the caster, against Holy's light from above and
 * Fire's burst outward. Its smoke curls down and pools; nothing rises.
 *
 * Its blood is a dark wine maroon, only in thin threads, droplets and short
 * drips, always wrapped in violet-black smoke: red marks foes
 * (`FOE_COLOUR`) and is never large, so no pool, flash or area is maroon.
 *
 * Every tendril, curl and pool keeps a thin, faint lit violet edge. On the
 * darkest floors it is what brings the violet-black back (the #5289 rule);
 * thin and faint, it does not grey the smoke on a pale one (the study,
 * #5334).
 */

import { boundsAround, capped, clamp01, AIR_CAP } from "./fire-signatures.js";
import { noise } from "./meteor-shower.js";
import type {
  ImpactFrame,
  ImpactHit,
  Point,
  SignaturePainter,
  SkillSignature,
} from "./skill-signatures.js";
import { ellipse } from "./water-strikes.js";

/** The Dark family's colours: the smoke, its violet-black core and the lit edge it keeps. */
export const DARK_SMOKE = 0x4a3660;
export const DARK_DEEP = 0x1e1626;
export const DARK_RIM = 0x8d74a8;
/** Blood: a droplet, its shadow half and its one light. Only ever small. */
export const MAROON = 0x6e1a2c;
export const MAROON_DEEP = 0x3d0e18;
export const MAROON_LIT = 0xa04458;
/** Lifebane's and Wallow's sickly tint, in flecks and cracks. */
export const DARK_GREEN = 0x8fae4f;
export const DARK_GREEN_DEEP = 0x4d6b2a;
/** The pale violet beat at the caster's hand, the gaze's heart, Touch of Agony's cracks. */
export const DARK_PULSE = 0xb9a0d8;

/** A full turn, rad. */
export const TURN = 2 * Math.PI;
/** How flat a pool lies: its depth for its width. */
const FLAT = 0.42;
/** The lit edge: how wide a line, and how strong at most. */
const RIM_WIDTH = 0.8;
const RIM_ALPHA = 0.35;
/** How many segments a thread or lash bends through. */
const SEGMENTS = 14;
/** How fast a thread wavers in motion, rad/s. */
const SWAY = 5;
/** How long the pulse at the hand beats once a thread arrives, s. */
const PULSE_SECONDS = 0.15;
/** When the air art starts to fade, s, to be gone by the cap. */
const FADE_FROM = 0.45;
/** How far over the caster's hand its eyes are, px: where a gaze leaves and comes back. */
const EYES_OVER_HAND = 8;
/** How far west a look reaches from when its caster has gone, px: a fixed side, never invented. */
export const WEST = 48;

export type Rnd = () => number;

/** A seeded run of numbers in 0..1: the same seed gives the same run, frame after frame. */
export function seeded(seed: number): Rnd {
  let index = 0;
  return () => {
    index += 1;
    return noise(seed, index);
  };
}

/** One hit's seed: its strike's and its place among the hits, so no two threads waver as one. */
export function hitSeed(frame: ImpactFrame, index: number): number {
  return frame.seed * 31 + index * 7 + 1;
}

// --- Geometry -------------------------------------------------------------

/** The unit direction from `a` to `b`. */
export function towards(a: Point, b: Point): Point {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const length = Math.hypot(dx, dy) || 1;
  return { x: dx / length, y: dy / length };
}

/** A direction's left-hand normal. */
export function across(d: Point): Point {
  return { x: -d.y, y: d.x };
}

/** `p` moved `by` px along `d`. */
export function moved(p: Point, d: Point, by: number): Point {
  return { x: p.x + d.x * by, y: p.y + d.y * by };
}

/** `t` of the way from `a` to `b`, raised `lift` px. */
export function between(a: Point, b: Point, t: number, lift = 0): Point {
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t - lift };
}

/** A body's middle: half its height up from its feet. */
export function middleOf(hit: ImpactHit): Point {
  return { x: hit.at.x, y: hit.at.y - hit.tall * 0.5 };
}

/** The caster's eyes, a touch over its hand: where a gaze leaves and its thread comes back. */
export function eyesOf(hand: Point): Point {
  return { x: hand.x, y: hand.y - EYES_OVER_HAND };
}

/** Where a reach comes from once the caster has gone: the west of `at`, a fixed side. */
export function westOf(at: Point, by = WEST): Point {
  return { x: at.x - by, y: at.y };
}

/** The point `t` of the way along a path, by its points. */
function pointAt(points: readonly Point[], t: number): Point {
  const along = clamp01(t) * (points.length - 1);
  const index = Math.min(points.length - 2, Math.floor(along));
  const from = points[index] ?? { x: 0, y: 0 };
  return between(from, points[index + 1] ?? from, along - index);
}

/** A path cut at `k` of its way: its points up to there and the point it ends on. */
export function cut(points: readonly Point[], k: number): Point[] {
  const along = clamp01(k) * (points.length - 1);
  return [...points.slice(0, Math.floor(along) + 1), pointAt(points, k)];
}

/**
 * A wavering path from `a` to `b`: a sine wave of `amp` px across it plus a
 * little jitter, both nothing at its ends, sagging `sag` px down in the
 * middle (smoke hangs), its wave turned on by `sway` rad.
 */
export function wavePath(
  a: Point,
  b: Point,
  amp: number,
  sag: number,
  rnd: Rnd,
  sway = 0,
): Point[] {
  const side = across(towards(a, b));
  const phase = rnd() * TURN;
  const points: Point[] = [];
  for (let index = 0; index <= SEGMENTS; index += 1) {
    const t = index / SEGMENTS;
    const bow = Math.sin(t * Math.PI);
    const wave =
      Math.sin(t * TURN * 1.5 + phase + sway) * amp * bow + (rnd() - 0.5) * amp * 0.4 * bow;
    points.push(moved(between(a, b, t, -bow * sag), side, wave));
  }
  return points;
}

// --- Smoke and blood ------------------------------------------------------

/** One line along `points` at `width`, `colour` and `alpha`. */
function stroke(
  painter: SignaturePainter,
  points: readonly Point[],
  width: number,
  colour: number,
  alpha: number,
): void {
  painter.lineStyle(width, colour, alpha);
  painter.strokePoints(points, false);
}

/**
 * A smoke tendril along `points`, `width` px: the violet-black core wide and
 * soft, the smoke over it, a thin dark line in its middle, and a thin lit
 * edge along its top.
 */
export function tendril(
  painter: SignaturePainter,
  points: readonly Point[],
  width: number,
  alpha: number,
): void {
  if (alpha <= 0 || points.length < 2) {
    return;
  }
  stroke(painter, points, width * 1.8, DARK_DEEP, 0.45 * alpha);
  stroke(painter, points, width, DARK_SMOKE, 0.9 * alpha);
  stroke(painter, points, width * 0.35, DARK_DEEP, 0.8 * alpha);
  stroke(
    painter,
    points.map((point) => ({ x: point.x, y: point.y - width * 0.55 })),
    RIM_WIDTH,
    DARK_RIM,
    RIM_ALPHA * alpha,
  );
}

/**
 * A maroon droplet, `radius` px: its shadow half, its body and a one-pixel
 * light, streaked back along `d` by `speed` (0 for a drop standing still).
 */
export function droplet(
  painter: SignaturePainter,
  at: Point,
  radius: number,
  d: Point,
  speed: number,
  alpha: number,
): void {
  if (alpha <= 0) {
    return;
  }
  if (speed > 0) {
    const tail = moved(at, d, -radius * (1 + speed * 3));
    painter.lineStyle(radius * 1.1, MAROON_DEEP, 0.7 * alpha);
    painter.lineBetween(tail.x, tail.y, at.x, at.y);
    painter.lineStyle(radius * 0.7, MAROON, 0.9 * alpha);
    painter.lineBetween(tail.x, tail.y, at.x, at.y);
  }
  painter.fillStyle(MAROON_DEEP, 0.85 * alpha);
  painter.fillCircle(at.x, at.y, radius * 1.15);
  painter.fillStyle(MAROON, alpha);
  painter.fillCircle(at.x, at.y, radius * 0.85);
  painter.fillStyle(MAROON_LIT, 0.9 * alpha);
  painter.fillCircle(at.x - radius * 0.3, at.y - radius * 0.3, radius * 0.3);
}

/** `count` short drips running down from `at`, `length` px at most, a droplet at each end. */
export function drips(
  painter: SignaturePainter,
  at: Point,
  count: number,
  rnd: Rnd,
  length: number,
  alpha: number,
): void {
  for (let index = 0; index < count; index += 1) {
    const x = at.x + (index - (count - 1) / 2) * 2.6 + (rnd() - 0.5);
    const end = { x, y: at.y + length * (0.5 + rnd() * 0.5) };
    painter.lineStyle(1.2, MAROON_DEEP, 0.8 * alpha);
    painter.lineBetween(x, at.y, end.x, end.y);
    painter.lineStyle(0.7, MAROON, 0.9 * alpha);
    painter.lineBetween(x, at.y, end.x, end.y);
    droplet(painter, end, 1, { x: 0, y: 1 }, 0, alpha);
  }
}

/** How a life thread looks: its width, how far it waves and sags, px, and how many drops it carries. */
export interface ThreadLook {
  readonly width: number;
  readonly amp: number;
  readonly sag: number;
  readonly drops: number;
}

/** A steal's thread, a touch's short thick one, and the sacrifice's thin one (Dark Pact). */
export const THREAD: ThreadLook = { width: 2.4, amp: 3.5, sag: 3, drops: 8 };
export const THICK: ThreadLook = { width: 4, amp: 2, sag: 1, drops: 9 };
export const THIN: ThreadLook = { width: 1.6, amp: 2, sag: 2, drops: 3 };

/** Where a thread is: how far it has got (0..1), how strong it shows, and its wave's turn, rad. */
export interface ThreadBeat {
  readonly k: number;
  readonly alpha: number;
  readonly sway: number;
  /** The pulse at its end as it arrives: 1 as it lands, 0 once it has beaten. */
  readonly pulse: number;
}

/** The air art's fade: whole until it starts to go, gone by the cap. Whole under reduced motion. */
export function airFade(frame: ImpactFrame, from = FADE_FROM): number {
  return frame.reducedMotion ? 1 : 1 - clamp01((frame.age - from) / (AIR_CAP - from));
}

/**
 * A thread leaving at `start` s and arriving `seconds` later, accelerating
 * as it goes; arrived, still and with its pulse whole under reduced motion.
 */
export function threadBeat(frame: ImpactFrame, start: number, seconds: number): ThreadBeat {
  if (frame.reducedMotion) {
    return { k: 1, alpha: 1, sway: 0, pulse: 1 };
  }
  const t = clamp01((frame.age - start) / seconds);
  const arrived = frame.age - start - seconds;
  return {
    k: t * t,
    alpha: airFade(frame),
    sway: frame.age * SWAY,
    pulse: arrived < 0 ? 0 : 1 - clamp01(arrived / PULSE_SECONDS),
  };
}

/**
 * The life thread, the visual for every steal: a wavering smoke tendril
 * from `from` (the body) to `to` (the caster's hand), maroon droplets
 * riding in it, bunched near the body and streaked near the hand, because
 * it accelerates as it arrives. `beat.k` is how far it has got. Its pulse
 * is `darkPulse`, drawn once by the caller however many threads arrive.
 */
export function lifeThread(
  painter: SignaturePainter,
  from: Point,
  to: Point,
  seed: number,
  beat: ThreadBeat,
  look: ThreadLook = THREAD,
): void {
  if (beat.k <= 0 || beat.alpha <= 0) {
    return;
  }
  const rnd = seeded(seed);
  const path = wavePath(from, to, look.amp, look.sag, rnd, beat.sway);
  tendril(painter, cut(path, beat.k), look.width, beat.alpha);
  const d = towards(from, to);
  const side = across(d);
  for (let index = 0; index < look.drops; index += 1) {
    const t = ((index + 0.5) / look.drops) ** 0.65 * beat.k;
    const at = moved(pointAt(path, t), side, (rnd() - 0.5) * look.width * 0.6);
    droplet(painter, at, 1.1 + rnd() * 0.5, d, t > 0.55 ? (t - 0.55) * 2 : 0, beat.alpha);
  }
}

/**
 * The dark pulse where a thread arrives: a violet-black disc with a pale
 * violet ring, `radius` px, swelling a little as its `strength` fades.
 */
export function darkPulse(
  painter: SignaturePainter,
  at: Point,
  radius: number,
  strength: number,
): void {
  if (strength <= 0) {
    return;
  }
  const r = radius * (1 + 0.3 * (1 - strength));
  painter.fillStyle(DARK_DEEP, 0.5 * strength);
  painter.fillCircle(at.x, at.y, r * 1.3);
  painter.fillStyle(DARK_SMOKE, 0.9 * strength);
  painter.fillCircle(at.x, at.y, r);
  painter.lineStyle(1, DARK_PULSE, 0.85 * strength);
  painter.strokeCircle(at.x, at.y, r * 0.8);
  painter.fillStyle(DARK_PULSE, 0.9 * strength);
  painter.fillCircle(at.x, at.y, r * 0.3);
}

/**
 * Smoke that curls down: `count` curls from `from`, each a chain of discs
 * wandering down toward `floorY` and thinning, `k` how far they have
 * fallen (0..1). It falls into the pool `smokePool` lays on the ground.
 * Never under reduced motion: there the pool stands alone.
 */
export function darkSmoke(
  painter: SignaturePainter,
  from: Point,
  floorY: number,
  seed: number,
  k: number,
  alpha: number,
  count = 2,
): void {
  if (alpha <= 0 || k <= 0) {
    return;
  }
  const rnd = seeded(seed);
  for (let curl = 0; curl < count; curl += 1) {
    let x = from.x + (rnd() - 0.5) * 8;
    let y = from.y;
    const drift = (rnd() - 0.5) * 3;
    for (let step = 0; step < 5; step += 1) {
      const t = step / 5;
      const r = 3.2 * (1 - t * 0.6) * (0.6 + 0.4 * k);
      painter.fillStyle(DARK_DEEP, 0.35 * alpha);
      painter.fillCircle(x, y, r * 1.3);
      painter.fillStyle(DARK_SMOKE, 0.8 * alpha * (1 - t * 0.4));
      painter.fillCircle(x, y, r);
      painter.fillStyle(DARK_RIM, 0.2 * alpha);
      painter.fillCircle(x - r * 0.3, y - r * 0.3, r * 0.45);
      x += drift + Math.sin(t * TURN + curl) * 1.5;
      y += (floorY - from.y) * (0.22 + rnd() * 0.08) * k;
    }
  }
}

/** A smoke pool on the ground, `radius` px across its half-width, with the thin lit edge. */
export function smokePool(
  painter: SignaturePainter,
  at: Point,
  radius: number,
  alpha: number,
): void {
  if (alpha <= 0) {
    return;
  }
  painter.fillStyle(DARK_DEEP, 0.4 * alpha);
  painter.fillPoints(ellipse(at, radius * 1.2, FLAT * 0.98), true);
  painter.fillStyle(DARK_SMOKE, 0.75 * alpha);
  painter.fillPoints(ellipse(at, radius, FLAT), true);
  painter.fillStyle(DARK_DEEP, 0.6 * alpha);
  painter.fillPoints(ellipse(at, radius * 0.5, FLAT * 0.95), true);
  painter.lineStyle(0.9, DARK_RIM, 0.3 * alpha);
  painter.strokePoints(ellipse(at, radius, FLAT), true);
}

/** A pool's growth and fade: from `start`, grown `grow` s on, gone by `life`. Whole when still. */
export function poolBeat(
  frame: ImpactFrame,
  start: number,
  grow: number,
  life: number,
): { size: number; alpha: number } {
  if (frame.reducedMotion) {
    return { size: 1, alpha: 1 };
  }
  if (frame.age < start) {
    return { size: 0, alpha: 0 };
  }
  const t = clamp01((frame.age - start) / grow);
  const fade = Math.max(0.05, Math.min(0.3, life - start - grow));
  return { size: 1 - (1 - t) ** 2, alpha: 1 - clamp01((frame.age - (life - fade)) / fade) };
}

/** What one layer of a Dark strike paints. */
type Paint = (painter: SignaturePainter, frame: ImpactFrame) => void;

/**
 * `frame` with only the bodies it damaged: a steal also heals its caster,
 * a hit with no damage, and nothing is drawn for that (#5332).
 */
function struckOnly(frame: ImpactFrame): ImpactFrame {
  return frame.hits.every((hit) => hit.damage >= 1)
    ? frame
    : { ...frame, hits: frame.hits.filter((hit) => hit.damage >= 1) };
}

/** A Dark strike playing `life` s: nothing on either layer past it, its air under the cap. */
export function darkImpact(life: number, paintGround: Paint, paintAir: Paint): SkillSignature {
  return capped({
    impact: {
      life: () => life,
      paintGround(painter, frame) {
        const struck = struckOnly(frame);
        if (frame.age < life && struck.hits.length > 0) {
          paintGround(painter, struck);
        }
      },
      paintAir(painter, frame) {
        const struck = struckOnly(frame);
        if (frame.age < life && struck.hits.length > 0) {
          paintAir(painter, struck);
        }
      },
      bounds: boundsAround,
    },
  });
}
