/**
 * Air Magic's strikes and shots (#5287, ADR-0070), slice 4 of #5273: a
 * look per skill, chosen from its name and description, in the air
 * family's language: pale violet-white, forks, arcs, gusts and sparks.
 * Lightning is instant: a bolt is there whole the frame it lands,
 * re-jitters twice and fades to an afterimage, so it never reads as
 * Fire's travel. Red and blue never large; the violet stays off blue.
 *
 * Every look is pure: it paints through a `SignaturePainter` from the
 * frame it is given, so the same frame paints the same shapes. Under
 * reduced motion each holds one still bolt: no re-jitter, no flicker,
 * no afterglow, and never a flash.
 */

import { paintRing, SHADOW, WHITE } from "./fire-signatures.js";
import type { Box } from "./graphics-cull.js";
import { noise } from "./meteor-shower.js";
import {
  ageOf,
  capped,
  chestOf,
  clamp01,
  easeOut,
  flicker,
  headOf,
  none,
} from "./signature-kit.js";
import type {
  CastArt,
  ImpactArt,
  ImpactFrame,
  ImpactHit,
  Point,
  ProjectileFrame,
  SignaturePainter,
  SignatureTable,
  SkillSignature,
} from "./skill-signatures.js";

/** The air family's colours (#5273): a white core, a pale violet glow, never a saturated blue. */
export const CORE = 0xffffff;
export const GLOW = 0xa77bff;
export const DEEP = 0x6f55c4;
/** Weakness's sag: a sickly, dim violet. */
const SICK = 0x8c7c9c;
/** Wind: pale gusts, and the dust they kick up. */
export const GUST = 0xe6eaf2;
export const DUST = 0xb0a088;
/** A ground crack's dark, lit along its edge so it reads on the darkest floor. */
export const CRACK = 0x120e1c;

/** How long a bolt holds and re-jitters, s, and how long its afterimage takes to fade. */
export const BOLT_HOLD = 0.1;
export const BOLT_FADE = 0.1;
/** How many shapes a bolt takes while it holds: the first, and two re-jitters. */
const BOLT_SHAPES = 3;
/** How high over its target a bolt from the sky starts, world px, and how far to the side. */
export const SKY = 200;
const SKY_LEAN = 40;
/** The margin round a body any air look may paint, world px. */
const REACH = 70;

/** Where a bolt from the sky onto `to` starts: high over it, leaning a little, set by `seed`. */
export function skyOver(to: Point, seed: number): Point {
  return { x: to.x - SKY_LEAN * (noise(seed, 900) - 0.3), y: to.y - SKY };
}

/** A strike's box: its bodies' reach round it, and the sky over it. */
export function airBounds(x: number, y: number, radius: number): Box {
  const reach = Math.max(radius, 22) + REACH;
  return { left: x - reach - SKY_LEAN, top: y - SKY - reach, right: x + reach, bottom: y + reach };
}

/**
 * A lightning bolt's jagged line from `from` to `to` (#5287): kinks every
 * 9 px or so, each thrown up to `jag` px across the line, least near its
 * ends. The same `seed` gives the same line; its ends are `from` and `to`.
 * Kinks scale with length rather than the study's fixed 7, so a body's
 * short crackle arcs stay simple and the 200 px sky bolt stays jagged.
 */
export function lightningPath(seed: number, from: Point, to: Point, jag: number): Point[] {
  const length = Math.hypot(to.x - from.x, to.y - from.y);
  const kinks = Math.min(16, Math.max(3, Math.round(length / 9)));
  const across =
    length === 0
      ? { x: 0, y: 0 }
      : {
          x: -(to.y - from.y) / length,
          y: (to.x - from.x) / length,
        };
  const path: Point[] = [from];
  for (let kink = 1; kink < kinks; kink += 1) {
    const along = (kink + (noise(seed, 40 + kink) - 0.5) * 0.6) / kinks;
    const swing = (noise(seed, kink) * 2 - 1) * jag * Math.sin(Math.PI * along) ** 0.5;
    path.push({
      x: from.x + (to.x - from.x) * along + across.x * swing,
      y: from.y + (to.y - from.y) * along + across.y * swing,
    });
  }
  path.push(to);
  return path;
}

/** Which of its shapes a bolt `age` s old is in: it re-jitters while it holds, then keeps its last. */
export function shapeOf(age: number, reducedMotion: boolean): number {
  return reducedMotion ? 0 : Math.min(BOLT_SHAPES - 1, Math.floor(age / (BOLT_HOLD / BOLT_SHAPES)));
}

/** A bolt's strength `age` s after it struck: whole while it holds, then an afterimage fading out. */
export function boltStrength(age: number): number {
  return age <= BOLT_HOLD ? 1 : 0.6 * (1 - clamp01((age - BOLT_HOLD) / BOLT_FADE));
}

/**
 * A bolt along `path` at `strength`: a violet glow round a white core,
 * `width` px across, with `forks` short side forks off its kinks.
 */
export function paintBolt(
  painter: SignaturePainter,
  path: readonly Point[],
  strength: number,
  seed: number,
  width = 1.6,
  forks = 2,
): void {
  if (strength <= 0) {
    return;
  }
  const branches: Point[][] = [];
  for (let fork = 0; fork < forks && path.length > 2; fork += 1) {
    const kink = 1 + Math.floor(noise(seed, 60 + fork) * (path.length - 2));
    const from = path[kink];
    const next = path[kink + 1];
    if (from === undefined || next === undefined) {
      continue;
    }
    const heading = Math.atan2(next.y - from.y, next.x - from.x);
    const angle =
      heading + (noise(seed, 70 + fork) < 0.5 ? -1 : 1) * (0.5 + 0.5 * noise(seed, 80 + fork));
    const reach = 8 + 10 * noise(seed, 90 + fork);
    const to = { x: from.x + Math.cos(angle) * reach, y: from.y + Math.sin(angle) * reach };
    branches.push(lightningPath(seed + 17 * (fork + 1), from, to, 3));
  }
  painter.lineStyle(width * 4, GLOW, 0.35 * strength);
  painter.strokePoints(path, false);
  for (const branch of branches) {
    painter.lineStyle(width * 2.5, GLOW, 0.3 * strength);
    painter.strokePoints(branch, false);
    painter.lineStyle(width * 0.6, CORE, 0.8 * strength);
    painter.strokePoints(branch, false);
  }
  painter.lineStyle(width, CORE, strength);
  painter.strokePoints(path, false);
}

/** A bolt from `from` to `to`, `age` s after it struck: re-jittered while it holds, then fading. */
export function paintStrikeBolt(
  painter: SignaturePainter,
  from: Point,
  to: Point,
  frame: ImpactFrame,
  seed: number,
  width = 1.6,
  jag = 10,
): void {
  const age = ageOf(frame);
  const shape = seed + 101 * shapeOf(age, frame.reducedMotion);
  paintBolt(painter, lightningPath(shape, from, to, jag), boltStrength(age), shape, width);
}

/** A small white flash on a body's chest, `t` 0..1 through, with a violet halo; never past the body. */
export function paintChestFlash(painter: SignaturePainter, at: Point, t: number, radius = 5): void {
  const fade = 1 - clamp01(t);
  painter.fillStyle(GLOW, 0.35 * fade);
  painter.fillCircle(at.x, at.y, radius * 1.9);
  painter.fillStyle(WHITE, fade);
  painter.fillCircle(at.x, at.y, radius * (0.6 + 0.4 * fade));
}

/** `count` sparks thrown out over the ground from `at`, `t` 0..1 through, flat as the floor. */
export function paintSparks(
  painter: SignaturePainter,
  at: Point,
  spread: number,
  count: number,
  t: number,
  seed: number,
): void {
  const fade = 1 - clamp01(t);
  for (let spark = 0; spark < count; spark += 1) {
    const angle = 2 * Math.PI * noise(seed, 200 + spark);
    const out = spread * (0.4 + 0.6 * noise(seed, 220 + spark)) * easeOut(clamp01(t));
    painter.fillStyle(spark % 3 === 0 ? GLOW : CORE, fade);
    painter.fillCircle(at.x + Math.cos(angle) * out, at.y + Math.sin(angle) * out * 0.5, 1);
  }
}

/** A brief crackle over a body: short arcs round it at `strength`, re-jittered with `shape`. */
function paintCrackle(
  painter: SignaturePainter,
  hit: ImpactHit,
  strength: number,
  shape: number,
  colour = GLOW,
  sag = 0,
): void {
  if (strength <= 0) {
    return;
  }
  for (let arc = 0; arc < 3; arc += 1) {
    const height = hit.tall * (0.25 + 0.6 * noise(shape, 300 + arc)) * (1 - sag);
    const side = (noise(shape, 310 + arc) - 0.5) * 16;
    const from = { x: hit.at.x + side, y: hit.at.y - height };
    const to = { x: from.x + (noise(shape, 320 + arc) - 0.5) * 12, y: from.y + 5 + 4 * sag };
    painter.lineStyle(1, colour, strength);
    painter.strokePoints(lightningPath(shape + arc, from, to, 2.5), false);
  }
}

/** The shared strike on a body (#5287): the chest flash, sparks at its feet, a violet crackle. */
export function paintStruck(
  painter: SignaturePainter,
  hit: ImpactHit,
  frame: ImpactFrame,
  seed: number,
  flash = 5,
): void {
  const age = ageOf(frame);
  paintChestFlash(painter, chestOf(hit), age / 0.15, flash);
  paintCrackle(
    painter,
    hit,
    0.8 * (1 - clamp01(age / 0.3)),
    seed + 7 * shapeOf(age, frame.reducedMotion),
  );
}

/** The sparks a strike throws at a body's feet: on the ground, under it. */
export function paintStruckGround(
  painter: SignaturePainter,
  hit: ImpactHit,
  frame: ImpactFrame,
  seed: number,
): void {
  paintSparks(painter, hit.at, 16, 8, ageOf(frame) / 0.4, seed);
}

/** A strike with a bolt from the sky onto each body it hit: Lightning Strike, the family's baseline. */
function skyStrike(options: {
  life: number;
  to?: (hit: ImpactHit) => Point;
  width?: number;
  flash?: number;
  ground?: (painter: SignaturePainter, frame: ImpactFrame) => void;
  air?: (painter: SignaturePainter, frame: ImpactFrame) => void;
}): ImpactArt {
  const to = options.to ?? chestOf;
  return {
    life: () => options.life,
    paintGround(painter, frame) {
      for (const [index, hit] of frame.hits.entries()) {
        paintStruckGround(painter, hit, frame, frame.seed + index);
      }
      options.ground?.(painter, frame);
    },
    paintAir(painter, frame) {
      for (const [index, hit] of frame.hits.entries()) {
        const seed = frame.seed * 31 + index;
        const end = to(hit);
        paintStrikeBolt(painter, skyOver(end, seed), end, frame, seed, options.width);
        paintStruck(painter, hit, frame, seed, options.flash);
      }
      options.air?.(painter, frame);
    },
    bounds: airBounds,
  };
}

/** The unit vector back along a shot's flight, and the one across it. */
export function axesOf(heading: number): { back: Point; side: Point } {
  return {
    back: { x: -Math.cos(heading), y: -Math.sin(heading) },
    side: { x: -Math.sin(heading), y: Math.cos(heading) },
  };
}

/** `at` moved `along` px back down the flight and `across` px to its side. */
export function offset(
  at: Point,
  axes: { back: Point; side: Point },
  along: number,
  across: number,
): Point {
  return {
    x: at.x + axes.back.x * along + axes.side.x * across,
    y: at.y + axes.back.y * along + axes.side.y * across,
  };
}

/** How far back a shot's tail may reach: its length, or as far as it has flown. */
export function tailOf(frame: ProjectileFrame, length: number): number {
  return Math.min(length, Math.hypot(frame.at.x - frame.from.x, frame.at.y - frame.from.y));
}

/** Which shape a crackling shot is in at `clock`: it re-jitters every 50 ms, held under reduced motion. */
function shotShape(frame: ProjectileFrame): number {
  return frame.seed + 101 * Math.floor(flicker(frame.clock, frame.reducedMotion, 20));
}

/** A shot's shadow on the ground under it. */
export function paintShotShadow(
  painter: SignaturePainter,
  frame: ProjectileFrame,
  radius: number,
): void {
  painter.fillStyle(SHADOW, 0.25);
  painter.fillCircle(frame.at.x + 3, frame.at.y + 5, radius);
}

/** The first body a shot struck. */
function firstHit(frame: ImpactFrame): ImpactHit | undefined {
  return frame.hits[0];
}

// --- Lightning Orb ------------------------------------------------------

const ORB_RADIUS = 4.5;

export const LIGHTNING_ORB: SkillSignature = capped({
  projectile: {
    paintGround(painter, frame) {
      paintShotShadow(painter, frame, ORB_RADIUS);
    },
    paintAir(painter, frame) {
      // A crackling sphere of arcs: small bolts lash out of it and back.
      const shape = shotShape(frame);
      painter.fillStyle(GLOW, 0.3);
      painter.fillCircle(frame.at.x, frame.at.y, ORB_RADIUS * 2);
      for (let arc = 0; arc < 4; arc += 1) {
        const angle = 2 * Math.PI * noise(shape, 400 + arc);
        const reach = ORB_RADIUS * (1.6 + 1.4 * noise(shape, 410 + arc));
        const to = {
          x: frame.at.x + Math.cos(angle) * reach,
          y: frame.at.y + Math.sin(angle) * reach,
        };
        painter.lineStyle(1, CORE, 0.9);
        painter.strokePoints(lightningPath(shape + arc, frame.at, to, 2), false);
      }
      painter.fillStyle(GLOW, 0.8);
      painter.fillCircle(frame.at.x, frame.at.y, ORB_RADIUS);
      painter.fillStyle(CORE, 1);
      painter.fillCircle(frame.at.x, frame.at.y, ORB_RADIUS * 0.6);
    },
  },
  impact: {
    life: () => 0.45,
    paintGround(painter, frame) {
      for (const [index, hit] of frame.hits.entries()) {
        paintStruckGround(painter, hit, frame, frame.seed + index);
      }
    },
    paintAir(painter, frame) {
      const age = ageOf(frame);
      for (const [index, hit] of frame.hits.entries()) {
        // It bursts into a starburst of forks off the chest.
        const chest = chestOf(hit);
        const seed = frame.seed * 31 + index;
        const shape = seed + 101 * shapeOf(age, frame.reducedMotion);
        const out = 0.6 + 0.4 * easeOut(clamp01(age / 0.08));
        for (let fork = 0; fork < 7; fork += 1) {
          const angle = (2 * Math.PI * (fork + noise(seed, 420 + fork) * 0.5)) / 7;
          const reach = (14 + 8 * noise(seed, 430 + fork)) * out;
          const to = { x: chest.x + Math.cos(angle) * reach, y: chest.y + Math.sin(angle) * reach };
          paintBolt(
            painter,
            lightningPath(shape + fork, chest, to, 3),
            boltStrength(age),
            shape,
            1.1,
            0,
          );
        }
        paintStruck(painter, hit, frame, seed);
      }
    },
    bounds: airBounds,
  },
});

// --- Shock Arrow --------------------------------------------------------

const SHOCK_ARROW_STREAK = 30;

/** Energy coming back: a violet-white mote, `t` 0..1 of its way from `from` to the caster. */
function paintMote(painter: SignaturePainter, from: Point, to: Point, t: number): void {
  if (t <= 0 || t >= 1) {
    return;
  }
  const at = {
    x: from.x + (to.x - from.x) * t,
    y: from.y + (to.y - from.y) * t - Math.sin(t * Math.PI) * 10,
  };
  painter.fillStyle(GLOW, 0.5 * (1 - t * 0.5));
  painter.fillCircle(at.x, at.y, 3);
  painter.fillStyle(CORE, 1 - t * 0.5);
  painter.fillCircle(at.x, at.y, 1.5);
}

export const SHOCK_ARROW: SkillSignature = capped({
  projectile: {
    paintGround(painter, frame) {
      paintShotShadow(painter, frame, 1.5);
    },
    paintAir(painter, frame) {
      // A thin, very fast white streak with sparks flicking off its tail.
      const axes = axesOf(frame.heading);
      const length = frame.reducedMotion ? 10 : tailOf(frame, SHOCK_ARROW_STREAK);
      const tail = offset(frame.at, axes, length, 0);
      painter.lineStyle(3, GLOW, 0.4);
      painter.lineBetween(frame.at.x, frame.at.y, tail.x, tail.y);
      painter.lineStyle(1, CORE, 1);
      painter.lineBetween(frame.at.x, frame.at.y, tail.x, tail.y);
      const shape = shotShape(frame);
      for (let spark = 0; spark < 4; spark += 1) {
        const along = length * (0.5 + 0.5 * noise(shape, 440 + spark));
        const at = offset(frame.at, axes, along, (noise(shape, 450 + spark) - 0.5) * 7);
        painter.fillStyle(CORE, 0.9);
        painter.fillCircle(at.x, at.y, 0.8);
      }
      painter.fillStyle(WHITE, 1);
      painter.fillCircle(frame.at.x, frame.at.y, 1.6);
    },
  },
  impact: {
    life: () => 0.45,
    paintGround: none,
    paintAir(painter, frame) {
      const age = ageOf(frame);
      const t = age / 0.25;
      for (const hit of frame.hits) {
        // A sharp spark: four thin rays round a white point.
        const chest = chestOf(hit);
        const reach = 9 * (0.5 + 0.5 * easeOut(clamp01(t * 3)));
        painter.lineStyle(1.2, CORE, 1 - clamp01(t));
        for (let ray = 0; ray < 4; ray += 1) {
          const angle = Math.PI / 4 + (ray * Math.PI) / 2;
          painter.lineBetween(
            chest.x,
            chest.y,
            chest.x + Math.cos(angle) * reach,
            chest.y + Math.sin(angle) * reach,
          );
        }
        paintChestFlash(painter, chest, t, 3);
      }
      const struck = firstHit(frame);
      if (frame.energy && struck !== undefined && frame.caster !== undefined) {
        paintMote(painter, chestOf(struck), frame.caster, frame.reducedMotion ? 0.5 : age / 0.45);
      }
    },
    bounds: airBounds,
  },
});

// --- Lightning Javelin --------------------------------------------------

const JAVELIN_LENGTH = 22;

/** The way a body was struck from: from the caster, or from the left once it has gone. */
function strikeAxis(frame: ImpactFrame, hit: ImpactHit): Point {
  const caster = frame.caster;
  const dx = caster === undefined ? -1 : caster.x - hit.at.x;
  const dy = caster === undefined ? 0 : caster.y - hit.at.y;
  const length = Math.hypot(dx, dy);
  return length === 0 ? { x: -1, y: 0 } : { x: dx / length, y: dy / length };
}

export const LIGHTNING_JAVELIN: SkillSignature = capped({
  projectile: {
    paintGround(painter, frame) {
      paintShotShadow(painter, frame, 2);
    },
    paintAir(painter, frame) {
      // A long straight javelin of light, current rippling down its shaft.
      const axes = axesOf(frame.heading);
      const length = frame.reducedMotion ? JAVELIN_LENGTH : tailOf(frame, JAVELIN_LENGTH);
      const tail = offset(frame.at, axes, length, 0);
      painter.lineStyle(5, GLOW, 0.35);
      painter.lineBetween(frame.at.x, frame.at.y, tail.x, tail.y);
      painter.lineStyle(1.6, CORE, 1);
      painter.lineBetween(frame.at.x, frame.at.y, tail.x, tail.y);
      const phase = flicker(frame.clock, frame.reducedMotion, 30);
      const ripple: Point[] = [];
      for (let step = 0; step <= 8; step += 1) {
        const along = (length * step) / 8;
        ripple.push(offset(frame.at, axes, along, Math.sin(phase + step * 1.3) * 1.8));
      }
      painter.lineStyle(0.8, GLOW, 0.9);
      painter.strokePoints(ripple, false);
      const tip = offset(frame.at, axes, -3, 0);
      const left = offset(frame.at, axes, 2, 2);
      const right = offset(frame.at, axes, 2, -2);
      painter.fillStyle(WHITE, 1);
      painter.fillTriangle(tip.x, tip.y, left.x, left.y, right.x, right.y);
    },
  },
  impact: {
    life: () => 0.5,
    paintGround(painter, frame) {
      for (const [index, hit] of frame.hits.entries()) {
        paintStruckGround(painter, hit, frame, frame.seed + index);
      }
    },
    paintAir(painter, frame) {
      const age = ageOf(frame);
      for (const [index, hit] of frame.hits.entries()) {
        // It pins the body with a crack: a short bolt through it, and a bright ring.
        const chest = chestOf(hit);
        const back = strikeAxis(frame, hit);
        const from = { x: chest.x + back.x * 16, y: chest.y + back.y * 16 };
        const to = { x: chest.x - back.x * 10, y: chest.y - back.y * 10 + 4 };
        paintStrikeBolt(painter, from, to, frame, frame.seed * 31 + index, 1.8, 3);
        if (!frame.reducedMotion) {
          paintRing(painter, chest, 3, 16, age / 0.3, CORE);
        }
        paintStruck(painter, hit, frame, frame.seed * 31 + index, 6);
      }
    },
    bounds: airBounds,
  },
});

// --- Lightning Bolt -----------------------------------------------------

const BOLT_SHOT_LENGTH = 28;

export const LIGHTNING_BOLT: SkillSignature = capped({
  projectile: {
    paintGround(painter, frame) {
      paintShotShadow(painter, frame, 2.5);
    },
    paintAir(painter, frame) {
      // A forked bolt writhing along its flight.
      const axes = axesOf(frame.heading);
      const length = frame.reducedMotion ? BOLT_SHOT_LENGTH : tailOf(frame, BOLT_SHOT_LENGTH);
      const shape = shotShape(frame);
      const tail = offset(frame.at, axes, length, 0);
      paintBolt(painter, lightningPath(shape, tail, frame.at, 4), 1, shape, 1.4, 2);
      painter.fillStyle(WHITE, 1);
      painter.fillCircle(frame.at.x, frame.at.y, 2);
    },
  },
  impact: {
    life: () => 0.5,
    paintGround(painter, frame) {
      const age = ageOf(frame);
      for (const [index, hit] of frame.hits.entries()) {
        // A branching discharge into the ground round its feet, flat as the floor.
        const seed = frame.seed * 31 + index;
        const shape = seed + 101 * shapeOf(age, frame.reducedMotion);
        for (let fork = 0; fork < 4; fork += 1) {
          const angle = 2 * Math.PI * (fork / 4 + 0.2 * noise(seed, 460 + fork));
          const reach = 14 + 8 * noise(seed, 470 + fork);
          const to = {
            x: hit.at.x + Math.cos(angle) * reach,
            y: hit.at.y + Math.sin(angle) * reach * 0.5,
          };
          paintBolt(
            painter,
            lightningPath(shape + fork, hit.at, to, 2.5),
            boltStrength(age),
            shape,
            1,
            1,
          );
        }
        paintStruckGround(painter, hit, frame, seed);
      }
    },
    paintAir(painter, frame) {
      for (const [index, hit] of frame.hits.entries()) {
        const seed = frame.seed * 31 + index;
        paintStrikeBolt(painter, chestOf(hit), hit.at, frame, seed, 1.4, 4);
        paintStruck(painter, hit, frame, seed);
      }
    },
    bounds: airBounds,
  },
});

// --- Lightning Strike and Lightning Hammer ------------------------------

export const LIGHTNING_STRIKE: SkillSignature = capped({ impact: skyStrike({ life: 0.5 }) });

const HAMMER_CRACK_SECONDS = 0.9;

/** A cracked ring in the ground round `at`, at `alpha`: dark seams lit violet along one edge. */
export function paintCrackRing(
  painter: SignaturePainter,
  at: Point,
  alpha: number,
  seed: number,
): void {
  for (let seam = 0; seam < 7; seam += 1) {
    const angle = (2 * Math.PI * (seam + noise(seed, 480 + seam) * 0.6)) / 7;
    const from = { x: at.x + Math.cos(angle) * 5, y: at.y + Math.sin(angle) * 2.5 };
    const reach = 14 + 8 * noise(seed, 490 + seam);
    const to = { x: at.x + Math.cos(angle) * reach, y: at.y + Math.sin(angle) * reach * 0.5 };
    const path = lightningPath(seed + seam, from, to, 2);
    painter.lineStyle(2.4, CRACK, 0.8 * alpha);
    painter.strokePoints(path, false);
    painter.lineStyle(0.8, GLOW, 0.7 * alpha);
    painter.strokePoints(
      path.map((point) => ({ x: point.x, y: point.y - 1 })),
      false,
    );
  }
}

export const LIGHTNING_HAMMER: SkillSignature = capped({
  impact: skyStrike({
    life: HAMMER_CRACK_SECONDS,
    // Heavier than Lightning Strike: a thick bolt, a deeper flash, the ground cracked.
    width: 3.2,
    flash: 7,
    to: (hit) => ({ x: hit.at.x, y: hit.at.y - hit.tall * 0.3 }),
    ground(painter, frame) {
      const age = ageOf(frame);
      for (const [index, hit] of frame.hits.entries()) {
        paintCrackRing(
          painter,
          hit.at,
          1 - clamp01(age / HAMMER_CRACK_SECONDS),
          frame.seed + index,
        );
        if (!frame.reducedMotion) {
          paintRing(painter, hit.at, 6, 26, age / 0.35, GLOW);
        }
      }
    },
  }),
});

// --- Enervating Charge --------------------------------------------------

const SAG_SECONDS = 0.6;

export const ENERVATING_CHARGE: SkillSignature = capped({
  impact: skyStrike({
    life: SAG_SECONDS,
    air(painter, frame) {
      // Sickly, dim static clings to the body and sags with it: the Weakness read.
      const age = ageOf(frame);
      const t = clamp01(age / SAG_SECONDS);
      const shape = frame.seed + 13 * Math.floor(flicker(age, frame.reducedMotion, 16));
      for (const [index, hit] of frame.hits.entries()) {
        paintCrackle(painter, hit, 0.7 * (1 - t), shape + index, SICK, 0.4 * t);
      }
    },
  }),
});

// --- Mind Shock ---------------------------------------------------------

export const MIND_SHOCK: SkillSignature = capped({
  impact: skyStrike({
    life: 0.6,
    to: headOf,
    ground(painter, frame) {
      // The bonus, which knocks it down, flattens a ring of sparks out over the ground.
      const age = ageOf(frame);
      for (const [index, hit] of frame.hits.entries()) {
        if (hit.knocked) {
          paintSparks(painter, hit.at, 34, 16, age / 0.45, frame.seed + 50 + index);
          if (!frame.reducedMotion) {
            paintRing(painter, hit.at, 8, 34, age / 0.4, CORE);
          }
        }
      }
    },
    air(painter, frame) {
      // On the bonus a second bolt strikes beside the first, and the head blasts.
      for (const [index, hit] of frame.hits.entries()) {
        if (hit.knocked) {
          const head = headOf(hit);
          const seed = frame.seed * 31 + index + 7;
          paintStrikeBolt(painter, { x: head.x + 30, y: head.y - SKY }, head, frame, seed, 1.4);
          paintChestFlash(painter, head, ageOf(frame) / 0.2, 6);
        }
      }
    },
  }),
});

// --- Blinding Flash -----------------------------------------------------

const BLIND_SECONDS = 0.35;
/** How long its flare blazes, s: the family's brightest frame, and a small one. */
const FLARE_SECONDS = 0.2;

export const BLINDING_FLASH: SkillSignature = capped({
  impact: {
    life: () => BLIND_SECONDS,
    paintGround: none,
    paintAir(painter, frame) {
      for (const hit of frame.hits) {
        const head = headOf(hit);
        if (frame.reducedMotion) {
          // Never a flash under reduced motion: a soft glow that holds still.
          painter.fillStyle(CORE, 0.35);
          painter.fillCircle(head.x, head.y, 7);
          continue;
        }
        // No bolt: a blinding white flare at the head, rays out of it.
        const t = clamp01(frame.age / FLARE_SECONDS);
        const fade = 1 - clamp01(frame.age / BLIND_SECONDS);
        const reach = 8 + 6 * easeOut(t);
        painter.fillStyle(CORE, 0.8 * fade);
        for (let ray = 0; ray < 8; ray += 1) {
          const angle = (ray * Math.PI) / 4 + Math.PI / 8;
          const across = { x: -Math.sin(angle) * 1.4, y: Math.cos(angle) * 1.4 };
          painter.fillTriangle(
            head.x + across.x,
            head.y + across.y,
            head.x - across.x,
            head.y - across.y,
            head.x + Math.cos(angle) * reach * (ray % 2 === 0 ? 1 : 0.7),
            head.y + Math.sin(angle) * reach * (ray % 2 === 0 ? 1 : 0.7),
          );
        }
        painter.fillStyle(GLOW, 0.4 * fade);
        painter.fillCircle(head.x, head.y, 9);
        painter.fillStyle(WHITE, 1 - t);
        painter.fillCircle(head.x, head.y, 6);
      }
    },
    bounds: airBounds,
  },
});

// --- Gale ---------------------------------------------------------------

const GALE_SECONDS = 0.7;
const GUST_SECONDS = 0.45;

export const GALE: SkillSignature = capped({
  impact: {
    life: () => GALE_SECONDS,
    paintGround(painter, frame) {
      // Dust kicked up at the feet as it falls.
      const age = ageOf(frame);
      const t = clamp01(age / GALE_SECONDS);
      for (const [index, hit] of frame.hits.entries()) {
        const away = strikeAxis(frame, hit);
        for (let puff = 0; puff < 5; puff += 1) {
          const out = (6 + 14 * noise(frame.seed + index, 500 + puff)) * (0.4 + 0.6 * easeOut(t));
          const side = (noise(frame.seed + index, 510 + puff) - 0.5) * 18;
          painter.fillStyle(DUST, 0.45 * (1 - t));
          painter.fillCircle(
            hit.at.x - away.x * out - away.y * side,
            hit.at.y - away.y * out * 0.5 + away.x * side * 0.5 - 2 * t,
            2.5 + 3 * t,
          );
        }
      }
    },
    paintAir(painter, frame) {
      // Wind, not lightning: pale gust streaks sweep across the body from the caster's side.
      const age = ageOf(frame);
      const t = clamp01(age / GUST_SECONDS);
      for (const [index, hit] of frame.hits.entries()) {
        const away = strikeAxis(frame, hit);
        const across = { x: -away.y, y: away.x };
        for (let streak = 0; streak < 5; streak += 1) {
          const height = hit.tall * (0.15 + 0.8 * noise(frame.seed + index, 520 + streak));
          const lag = 0.15 * noise(frame.seed + index, 530 + streak);
          const sweep = -28 + 60 * clamp01((frame.reducedMotion ? 0.5 : t) - lag);
          const bend = (noise(frame.seed + index, 540 + streak) - 0.5) * 4;
          const points: Point[] = [];
          for (let step = 0; step <= 4; step += 1) {
            const along = sweep - step * 5;
            points.push({
              x: hit.at.x - away.x * along + across.x * bend * Math.sin(step),
              y: hit.at.y - height - away.y * along * 0.5 + Math.sin(step * 0.9) * 1.5,
            });
          }
          painter.lineStyle(1.4, GUST, 0.75 * (1 - t));
          painter.strokePoints(points, false);
        }
      }
    },
    bounds: airBounds,
  },
});

// --- Shock --------------------------------------------------------------

const SHOCK_CAST: CastArt = {
  paintGround: none,
  paintAir(painter, frame) {
    // The hand fizzles with current: tiny arcs round it, re-jittered as it builds.
    const shape = frame.seed + 101 * Math.floor(flicker(frame.clock, frame.reducedMotion, 20));
    if (frame.beat.phase !== "casting") {
      return;
    }
    const grow = frame.reducedMotion ? 1 : frame.beat.progress;
    painter.fillStyle(GLOW, 0.35 + 0.3 * grow);
    painter.fillCircle(frame.hand.x, frame.hand.y, 3 + 2 * grow);
    for (let arc = 0; arc < 3; arc += 1) {
      const angle = 2 * Math.PI * noise(shape, 560 + arc);
      const reach = 4 + 5 * grow;
      const to = {
        x: frame.hand.x + Math.cos(angle) * reach,
        y: frame.hand.y + Math.sin(angle) * reach,
      };
      painter.lineStyle(0.9, CORE, 0.9);
      painter.strokePoints(lightningPath(shape + arc, frame.hand, to, 1.5), false);
    }
  },
};

export const SHOCK: SkillSignature = capped({
  cast: SHOCK_CAST,
  impact: {
    life: () => 0.5,
    paintGround(painter, frame) {
      // A ring of sparks on the ground as it drops.
      const age = ageOf(frame);
      for (const [index, hit] of frame.hits.entries()) {
        paintSparks(painter, hit.at, 24, 12, age / 0.4, frame.seed + index);
        if (!frame.reducedMotion) {
          paintRing(painter, hit.at, 6, 22, age / 0.35, GLOW);
        }
      }
    },
    paintAir(painter, frame) {
      // A point-blank discharge from the hand into the body.
      for (const [index, hit] of frame.hits.entries()) {
        const seed = frame.seed * 31 + index;
        const chest = chestOf(hit);
        const from = frame.caster ?? { x: chest.x - 14, y: chest.y - 6 };
        paintStrikeBolt(painter, from, chest, frame, seed, 1.8, 5);
        paintStruck(painter, hit, frame, seed);
      }
    },
    bounds: airBounds,
  },
});

// --- Shell Shock --------------------------------------------------------

const GLASS_SECONDS = 0.5;

/** A cracked-glass pattern of light over a body at `alpha`: seams out of its chest, a ring joining them. */
export function paintCrackedGlass(
  painter: SignaturePainter,
  hit: ImpactHit,
  alpha: number,
  seed: number,
): void {
  const chest = chestOf(hit);
  const ends: Point[] = [];
  for (let seam = 0; seam < 6; seam += 1) {
    const angle = (2 * Math.PI * (seam + noise(seed, 580 + seam) * 0.5)) / 6;
    const reach = 9 + 5 * noise(seed, 590 + seam);
    const end = {
      x: chest.x + Math.cos(angle) * reach,
      y: chest.y + Math.sin(angle) * reach * 1.2,
    };
    ends.push({ x: chest.x + (end.x - chest.x) * 0.55, y: chest.y + (end.y - chest.y) * 0.55 });
    painter.lineStyle(0.9, CORE, alpha);
    painter.strokePoints(lightningPath(seed + seam, chest, end, 1.5), false);
  }
  painter.lineStyle(0.7, GLOW, alpha * 0.8);
  painter.strokePoints(ends, true);
}

export const SHELL_SHOCK: SkillSignature = capped({
  impact: {
    life: () => 0.55,
    paintGround(painter, frame) {
      for (const [index, hit] of frame.hits.entries()) {
        paintStruckGround(painter, hit, frame, frame.seed + index);
      }
    },
    paintAir(painter, frame) {
      const age = ageOf(frame);
      const [target, ...adjacent] = frame.hits;
      if (target === undefined) {
        return;
      }
      const seed = frame.seed * 31;
      paintStrikeBolt(painter, skyOver(chestOf(target), seed), chestOf(target), frame, seed);
      // Overcast: small bolts jump from the target to the foes beside it.
      for (const [index, hit] of adjacent.entries()) {
        paintStrikeBolt(painter, chestOf(target), chestOf(hit), frame, seed + 1 + index, 1, 5);
      }
      for (const [index, hit] of frame.hits.entries()) {
        paintStruck(painter, hit, frame, seed + index, index === 0 ? 5 : 3);
        // Then the glass cracks over the body: the Cracked Armor read, flickering out.
        const glass = frame.reducedMotion
          ? 1
          : clamp01((age - 0.08) / 0.07) * (1 - clamp01((age - 0.15) / (GLASS_SECONDS - 0.15)));
        const shimmer = frame.reducedMotion ? 1 : 0.75 + 0.25 * Math.cos(age * 60);
        paintCrackedGlass(painter, hit, 0.9 * glass * shimmer, frame.seed + 70 + index);
      }
    },
    bounds: airBounds,
  },
});

export const AIR_STRIKES_SIGNATURES: SignatureTable = {
  // Air Magic strikes and projectiles (#5287).
  "elementalist.lightning-orb": LIGHTNING_ORB,
  "elementalist.shock-arrow": SHOCK_ARROW,
  "elementalist.lightning-javelin": LIGHTNING_JAVELIN,
  "elementalist.lightning-bolt": LIGHTNING_BOLT,
  "elementalist.lightning-strike": LIGHTNING_STRIKE,
  "elementalist.lightning-hammer": LIGHTNING_HAMMER,
  "elementalist.enervating-charge": ENERVATING_CHARGE,
  "elementalist.mind-shock": MIND_SHOCK,
  "elementalist.blinding-flash": BLINDING_FLASH,
  "elementalist.gale": GALE,
  "elementalist.shock": SHOCK,
  "elementalist.shell-shock": SHELL_SHOCK,
};
