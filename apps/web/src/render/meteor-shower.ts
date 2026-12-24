/**
 * Meteor Shower's signature look (#5272, ADR-0070), built from the study
 * in docs/art/5272-meteor-study.md: each strike is foretold by a growing
 * shadow and a burning rock falling from the upper left, along the house
 * light (docs/art/visual-style.md), and lands in a white-hearted flash
 * and a burst of thrown rock. The first strike leaves a cracked scorch
 * whose cracks glow after each hit, fading once the area ends. All of it
 * is a pure function of the match clock and the pulse schedule, so an
 * observer or a replay sees the same. No Phaser here.
 */

import type { Box } from "./graphics-cull.js";
import type {
  GroundPulseArt,
  GroundPulseFrame,
  Point,
  SignaturePainter,
  SignatureTable,
} from "./skill-signatures.js";

/** How long before a strike its shadow and rock show, s. */
export const TELEGRAPH_SECONDS = 1;
/**
 * A strike that lands as the area does (pulse 1, `delaySeconds: 0`) is
 * only a streak, s: before it if the clock reads the area that early,
 * and hanging over the impact for as long after.
 */
export const STREAK_SECONDS = 0.15;
/** The impact's flash, s, and how far it reaches, a share of the radius. */
export const FLASH_SECONDS = 0.15;
export const FLASH_SCALE = 1.3;
/** The shock ring running out past the flash, s, and how far, a share of the radius. */
const RING_SECONDS = 0.35;
const RING_SCALE = 1.6;
/** Thrown rock's flight, s: out, up and back down onto the ground. */
export const DEBRIS_SECONDS = 0.6;
/** How many chunks a strike throws: the fewest, and how many more at most. */
export const DEBRIS_MIN = 8;
const DEBRIS_SPREAD = 4;
/** How long the inner third of the scorch's cracks glows after a strike, s. */
const EMBER_SECONDS = 1;
/** Where the rock falls from, world px off the strike: up and to the left, along the light. */
export const FALL_FROM: Point = { x: -80, y: -130 };
/** The shadow's radius a second before the strike, a share of the area's: it grows to all of it. */
export const SHADOW_FROM = 0.3;
/** The rock's radius, world px. */
const ROCK_RADIUS = 7;
/** The pool's share of its alpha under the scorch. */
const POOL_UNDER_SCORCH = 0.65;

/** The study's colours: the §1 danger pair, a white heart, cold brown rock and near-black soot. */
const FIRE = 0xff8a3d;
const GOLD = 0xffd23d;
const PALE = 0xffe890;
const WHITE = 0xffffff;
export const ROCK_GLOW = 0xff9040;
export const ROCK = 0x3a2b22;
const ROCK_LIT = 0x6e5a4b;
const ROCK_EDGE = 0x1c1410;
export const SHADOW = 0x000000;
const SOOT = 0x140e0a;
const CRACK = 0x090604;
const CRACK_EMBER = 0x8a3c18;
/** The lit rim every dark mark keeps so it reads on a dark floor: fire-signatures' ember. */
const EMBER = 0xd2541c;
/** How many glowing seams an ember rim breaks into, fewest and most, and their share of the edge. */
const SEAMS = { least: 3, most: 5 };
const SEAM_SHARE = 0.6;

/** A fixed draw in 0..1 for the `index`th thing of the area seeded `seed`. */
export function noise(seed: number, index: number): number {
  let hash = Math.imul(seed ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(index + 1, 0xc2b2ae35);
  hash ^= hash >>> 16;
  hash = Math.imul(hash, 0x7feb352d);
  hash ^= hash >>> 15;
  hash = Math.imul(hash, 0x846ca68b);
  hash ^= hash >>> 16;
  return (hash >>> 0) / 2 ** 32;
}

/** How long before `pulse` its rock shows: a full second, or a streak if the area is younger. */
function leadOf(pulse: number, startedAt: number): number {
  return pulse - startedAt >= TELEGRAPH_SECONDS ? TELEGRAPH_SECONDS : STREAK_SECONDS;
}

/** Where the rock is, `t` 0..1 through its fall onto `x`, `y`: speeding up as it drops. */
export function rockAt(x: number, y: number, t: number): Point {
  const left = 1 - t * t;
  return { x: x + FALL_FROM.x * left, y: y + FALL_FROM.y * left };
}

/** The shadow's radius, `t` 0..1 through the telegraph: whole, and still, under reduced motion. */
export function shadowRadius(radius: number, t: number, reducedMotion: boolean): number {
  return reducedMotion ? radius : radius * (SHADOW_FROM + (1 - SHADOW_FROM) * t);
}

/** A lumpy outline of `corners` points round `at`, `radius` across, turned `spin`, set by `seed`. */
export function blob(
  at: Point,
  radius: number,
  corners: number,
  spin: number,
  seed: number,
): Point[] {
  return Array.from({ length: corners }, (_, index) => {
    const angle = spin + (2 * Math.PI * index) / corners;
    const reach = radius * (0.78 + 0.22 * noise(seed, index));
    return { x: at.x + Math.cos(angle) * reach, y: at.y + Math.sin(angle) * reach };
  });
}

/** The stretch of the closed `outline` from `from` to `to` px round it, `lengths` its sides. */
function alongOutline(
  outline: readonly Point[],
  lengths: readonly number[],
  from: number,
  to: number,
): Point[] {
  const points: Point[] = [];
  let start = 0;
  for (const [index, length] of lengths.entries()) {
    const end = start + length;
    const corner = outline[index];
    const next = outline[(index + 1) % outline.length];
    if (corner !== undefined && next !== undefined && length > 0 && end > from && start < to) {
      const at = (along: number): Point => {
        const share = (along - start) / length;
        return {
          x: corner.x + (next.x - corner.x) * share,
          y: corner.y + (next.y - corner.y) * share,
        };
      };
      if (points.length === 0) {
        points.push(at(Math.max(from, start)));
      }
      points.push(at(Math.min(to, end)));
    }
    start = end;
  }
  return points;
}

/**
 * The ember edge round a dark mark's `outline`, at `alpha`: three to
 * five glowing seams set by `seed`, not an outline. Dark-only marks
 * vanish on a dark floor, and soot never carries a read alone.
 */
export function paintEmberRim(
  painter: SignaturePainter,
  outline: readonly Point[],
  alpha: number,
  seed: number,
): void {
  const lengths = outline.map((corner, index) => {
    const next = outline[(index + 1) % outline.length] ?? corner;
    return Math.hypot(next.x - corner.x, next.y - corner.y);
  });
  const total = lengths.reduce((sum, length) => sum + length, 0);
  const seams = SEAMS.least + Math.floor(noise(seed, 900) * (SEAMS.most - SEAMS.least + 1));
  painter.lineStyle(1.5, EMBER, 0.45 * alpha);
  for (let seam = 0; seam < seams; seam += 1) {
    const from = ((seam + (1 - SEAM_SHARE) * noise(seed, 910 + seam)) / seams) * total;
    painter.strokePoints(
      alongOutline(outline, lengths, from, from + (SEAM_SHARE * total) / seams),
      false,
    );
  }
}

/**
 * Six stacked black discs, soft at the edge and about half dark at the
 * heart, ringed in ember that brightens as the strike nears, gold inside
 * it for the last third: a still ember ring under reduced motion.
 */
function paintShadow(painter: SignaturePainter, frame: GroundPulseFrame, t: number): void {
  const radius = shadowRadius(frame.radius, t, frame.reducedMotion);
  for (let ring = 0; ring < 6; ring += 1) {
    painter.fillStyle(SHADOW, 0.1);
    painter.fillCircle(frame.x, frame.y, radius * (1 - (0.7 * ring) / 5));
  }
  painter.lineStyle(2, EMBER, frame.reducedMotion ? 0.6 : 0.35 + 0.45 * t);
  painter.strokeCircle(frame.x, frame.y, radius);
  if (!frame.reducedMotion && t > 2 / 3) {
    painter.lineStyle(1, GOLD, 0.4 * t);
    painter.strokeCircle(frame.x, frame.y, radius - 1.5);
  }
}

/**
 * The trail back up the fall from `head`: an outer wedge of fire 3 to 7
 * rock radii long as the rock speeds up (`t` 0..1), a gold one inside,
 * and four embers shed along it, all at `alpha`.
 */
function paintTrail(painter: SignaturePainter, head: Point, t: number, alpha: number): void {
  const fall = Math.hypot(FALL_FROM.x, FALL_FROM.y);
  const back = { x: FALL_FROM.x / fall, y: FALL_FROM.y / fall };
  const side = { x: -back.y, y: back.x };
  const wedge = (length: number, width: number, colour: number, strength: number): void => {
    painter.fillStyle(colour, strength * alpha);
    painter.fillTriangle(
      head.x + side.x * width,
      head.y + side.y * width,
      head.x - side.x * width,
      head.y - side.y * width,
      head.x + back.x * length,
      head.y + back.y * length,
    );
  };
  const length = ROCK_RADIUS * (3 + 4 * t);
  wedge(length, ROCK_RADIUS, FIRE, 0.5);
  wedge(length * 0.7, ROCK_RADIUS * 0.7, GOLD, 0.75);
  for (let ember = 1; ember <= 4; ember += 1) {
    const along = length * (0.25 + 0.25 * ember);
    const off = (ember % 2 === 0 ? 1 : -1) * ROCK_RADIUS * 0.6;
    painter.fillStyle(GOLD, alpha * (1 - ember / 5));
    painter.fillCircle(
      head.x + back.x * along + side.x * off,
      head.y + back.y * along + side.y * off,
      1.2,
    );
  }
}

/** The burning rock at `at`: a glow, a dark-edged basalt blob, its lit north-west face, hot cracks behind. */
function paintRock(painter: SignaturePainter, at: Point, seed: number): void {
  painter.fillStyle(ROCK_GLOW, 0.22);
  painter.fillCircle(at.x, at.y, ROCK_RADIUS * 1.6);
  const body = blob(at, ROCK_RADIUS, 8, noise(seed, 50), seed);
  painter.fillStyle(ROCK, 1);
  painter.fillPoints(body, true);
  painter.lineStyle(0.7, ROCK_EDGE, 1);
  painter.strokePoints(body, true);
  painter.fillStyle(ROCK_LIT, 1);
  painter.fillPoints(blob({ x: at.x - 2, y: at.y - 2.4 }, ROCK_RADIUS * 0.5, 6, 0, seed + 1), true);
  // Its cracks on the trailing side, up the fall, where it burns.
  const fall = Math.hypot(FALL_FROM.x, FALL_FROM.y);
  const back = { x: FALL_FROM.x / fall, y: FALL_FROM.y / fall };
  for (const [index, colour] of [FIRE, GOLD].entries()) {
    const turn = index === 0 ? 0.5 : -0.4;
    const cos = Math.cos(turn);
    const sin = Math.sin(turn);
    const dir = { x: back.x * cos - back.y * sin, y: back.x * sin + back.y * cos };
    painter.lineStyle(1.2, colour, 1);
    painter.lineBetween(
      at.x + dir.x * ROCK_RADIUS * 0.2,
      at.y + dir.y * ROCK_RADIUS * 0.2,
      at.x + dir.x * ROCK_RADIUS * 0.85,
      at.y + dir.y * ROCK_RADIUS * 0.85,
    );
  }
}

/** The flash, `age` s after the strike: four discs out to 1.3 R and a ring at its rim. */
function paintFlash(painter: SignaturePainter, frame: GroundPulseFrame, age: number): void {
  const { x, y, radius, reducedMotion } = frame;
  // Under reduced motion it holds still: one frame of it at full strength.
  const fade = reducedMotion ? 1 : 1 - age / FLASH_SECONDS;
  const discs: readonly [number, number, number][] = [
    [FLASH_SCALE, FIRE, 0.4],
    [1, GOLD, 0.65],
    [0.62, PALE, 0.85],
    [0.32, WHITE, 0.95],
  ];
  for (const [share, colour, alpha] of discs) {
    painter.fillStyle(colour, alpha * fade);
    painter.fillCircle(x, y, radius * share);
  }
  painter.lineStyle(1, GOLD, fade);
  painter.strokeCircle(x, y, radius * FLASH_SCALE);
}

/** The shock ring, `age` s after the strike, running out past the flash and thinning. */
function paintRing(painter: SignaturePainter, frame: GroundPulseFrame, age: number): void {
  const out = 1 - (1 - age / RING_SECONDS) ** 2;
  painter.lineStyle(1 + 2 * (1 - out), PALE, 0.7 * (1 - out));
  painter.strokeCircle(
    frame.x,
    frame.y,
    frame.radius * (FLASH_SCALE + (RING_SCALE - FLASH_SCALE) * out),
  );
}

/** How many chunks the `strike`th strike of the area seeded `seed` throws. */
export function debrisCount(seed: number, strike: number): number {
  return DEBRIS_MIN + Math.floor(noise(seed, 100 + strike) * (DEBRIS_SPREAD + 1));
}

/**
 * The `strike`th strike's thrown rock, `age` s after it: each chunk's
 * ground point runs out from 0.22 R to 0.8 to 1.3 R while it rises and
 * falls back, its shadow under it, cast south-east by its height.
 */
function paintDebris(
  painter: SignaturePainter,
  frame: GroundPulseFrame,
  strike: number,
  age: number,
): void {
  const { x, y, radius, seed } = frame;
  const t = age / DEBRIS_SECONDS;
  const count = debrisCount(seed, strike);
  for (let index = 0; index < count; index += 1) {
    const key = 1000 * (strike + 1) + 16 * index;
    const angle = (2 * Math.PI * (index + 0.7 * noise(seed, key))) / count;
    const lands = 0.8 + 0.5 * noise(seed, key + 1);
    const out = radius * (0.22 + (lands - 0.22) * t);
    const height = radius * (0.2 + 0.2 * noise(seed, key + 2)) * 4 * t * (1 - t);
    const ground = { x: x + Math.cos(angle) * out, y: y + Math.sin(angle) * out };
    const size = 2.5 + 3 * noise(seed, key + 3);
    painter.fillStyle(SHADOW, 0.35);
    painter.fillCircle(ground.x + 0.35 * height, ground.y + 0.35 * height, size * 0.8);
    const at = { x: ground.x, y: ground.y - height };
    const spin = 2 * Math.PI * noise(seed, key + 4) + age * 12;
    const chunk = blob(at, size, 6, spin, seed + key);
    // Every other chunk still burns: a glow, a hot rim and core, cooling as it lands.
    const burning = index % 2 === 0;
    if (burning) {
      painter.fillStyle(ROCK_GLOW, 0.3 * (1 - t));
      painter.fillCircle(at.x, at.y, size * 1.7);
    }
    painter.fillStyle(ROCK, 1);
    painter.fillPoints(chunk, true);
    painter.fillStyle(ROCK_LIT, 1);
    painter.fillCircle(at.x - size * 0.3, at.y - size * 0.3, size * 0.4);
    if (burning) {
      painter.lineStyle(1, FIRE, 1 - t);
      painter.strokePoints(chunk, true);
      painter.fillStyle(GOLD, 1 - t);
      painter.fillCircle(at.x + size * 0.25, at.y + size * 0.25, size * 0.3);
    }
  }
}

/**
 * The scorch the first strike leaves at `alpha`: three jittered blobs of
 * soot, the outer one rimmed in ember, and seven radial cracks, the inner
 * third of each glowing `heat`.
 */
function paintScorch(
  painter: SignaturePainter,
  frame: GroundPulseFrame,
  heat: number,
  alpha: number,
): void {
  const { x, y, radius, seed } = frame;
  for (const [index, share] of [1.05, 0.8, 0.5].entries()) {
    const at = {
      x: x + (noise(seed, 200 + index) - 0.5) * 4,
      y: y + (noise(seed, 210 + index) - 0.5) * 4,
    };
    const outline = blob(at, radius * share, 12, noise(seed, 220 + index), seed + 300 * index);
    painter.fillStyle(SOOT, 0.3 * alpha);
    painter.fillPoints(outline, true);
    if (index === 0) {
      paintEmberRim(painter, outline, alpha, seed);
    }
  }
  const cracks = 7;
  for (let index = 0; index < cracks; index += 1) {
    const angle = (2 * Math.PI * (index + 0.6 * noise(seed, 400 + index))) / cracks;
    let from: Point = {
      x: x + Math.cos(angle) * radius * 0.08,
      y: y + Math.sin(angle) * radius * 0.08,
    };
    for (let step = 1; step <= 3; step += 1) {
      const bend = angle + (noise(seed, 410 + 4 * index + step) - 0.5) * 0.6;
      const reach = radius * (0.08 + (0.85 * step) / 3);
      const to = { x: x + Math.cos(bend) * reach, y: y + Math.sin(bend) * reach };
      painter.lineStyle(
        0.9,
        step === 1 && heat > 0 ? CRACK_EMBER : CRACK,
        alpha * (step === 1 && heat > 0 ? heat : 1),
      );
      painter.lineBetween(from.x, from.y, to.x, to.y);
      from = to;
    }
  }
}

/** How hot the scorch's cracks are at `clock`: from the last strike, cooling over `EMBER_SECONDS`. */
function heatOf(frame: GroundPulseFrame): number {
  let heat = 0;
  for (const pulse of frame.pulses) {
    const age = frame.clock - pulse;
    if (age >= 0 && age < EMBER_SECONDS) {
      heat = Math.max(heat, 1 - age / EMBER_SECONDS);
    }
  }
  return heat;
}

/** Whether the scorch lies under the area at `frame`: from its first strike on. */
function scorched(frame: GroundPulseFrame): boolean {
  const first = frame.pulses[0];
  return first !== undefined && frame.clock >= first;
}

/** Whether `pulse`'s rock is in the air at `frame`: its telegraph, 0..1 through, if so. */
function falling(frame: GroundPulseFrame, pulse: number): number | undefined {
  const age = frame.clock - pulse;
  const lead = leadOf(pulse, frame.startedAt);
  return age < 0 && age >= -lead && pulse < frame.endsAt ? 1 + age / lead : undefined;
}

export const METEOR_SHOWER: GroundPulseArt = {
  paintGround(painter: SignaturePainter, frame: GroundPulseFrame): void {
    if (scorched(frame)) {
      paintScorch(painter, frame, heatOf(frame), 1);
    }
    for (const pulse of frame.pulses) {
      const t = falling(frame, pulse);
      // Under reduced motion only a full second ahead: never the streak's.
      const foreseen = leadOf(pulse, frame.startedAt) === TELEGRAPH_SECONDS;
      if (t !== undefined && (!frame.reducedMotion || foreseen)) {
        paintShadow(painter, frame, t);
      }
    }
  },
  paintBurst(painter: SignaturePainter, frame: GroundPulseFrame): void {
    for (const pulse of frame.pulses) {
      const age = frame.clock - pulse;
      if (age >= 0 && age < FLASH_SECONDS) {
        paintFlash(painter, frame, age);
      }
      if (!frame.reducedMotion && age >= 0 && age < RING_SECONDS) {
        paintRing(painter, frame, age);
      }
    }
  },
  paintAir(painter: SignaturePainter, frame: GroundPulseFrame): void {
    if (frame.reducedMotion) {
      return;
    }
    for (const [strike, pulse] of frame.pulses.entries()) {
      const age = frame.clock - pulse;
      const t = falling(frame, pulse);
      if (t !== undefined) {
        const head = rockAt(frame.x, frame.y, t);
        paintTrail(painter, head, t, 1);
        paintRock(painter, head, frame.seed + strike);
      } else if (age >= 0) {
        if (age < DEBRIS_SECONDS) {
          paintDebris(painter, frame, strike, age);
        }
        if (age < STREAK_SECONDS) {
          paintTrail(painter, frame, 1, 1 - age / STREAK_SECONDS);
        }
      }
    }
  },
  paintAftermath(painter: SignaturePainter, frame: GroundPulseFrame, alpha: number): void {
    paintScorch(painter, frame, heatOf(frame), alpha);
  },
  poolShare(frame: GroundPulseFrame): number {
    return scorched(frame) ? POOL_UNDER_SCORCH : 1;
  },
  aftermathSeconds: 1.5,
  shake: { ms: 140, intensity: 0.003 },
  ownFire: false,
  bounds(x: number, y: number, radius: number): Box {
    const reach = RING_SCALE * radius;
    return {
      left: x + FALL_FROM.x - ROCK_RADIUS * 2,
      top: y + FALL_FROM.y - ROCK_RADIUS * 2,
      right: x + reach,
      bottom: y + reach,
    };
  },
};

export const METEOR_SHOWER_SIGNATURES: SignatureTable = {
  "elementalist.meteor-shower": { groundPulse: METEOR_SHOWER },
};
