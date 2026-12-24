/**
 * Earth Magic's areas (#5318, ADR-0070), slice 11 of #5273: four ground
 * areas that pulse and six strikes over an area, in the earth family's
 * language (earth-strikes.ts): ochre, granite and dust, chunks that drop
 * and bounce, cracks left in the ground. Earth is blunt and weighty, so
 * each look is a heave, a slam or a churn of the ground itself; only
 * Sandstorm moves in the air. None of them needs red or blue.
 *
 * Every pulse area keeps a still camera: eight earth elementalists in an
 * 8v8 must not rattle the screen. Only Earthquake and Dragon's Stomp jolt
 * it, lightly.
 *
 * Every look is pure: the same frame paints the same shapes. Under reduced
 * motion each holds one still frame: no wobble, churn, swirl or shake, and
 * Grasping Earth's clods stay where they cling.
 */

import { AREA_ADJACENT, AREA_IN_THE_AREA, AREA_NEARBY } from "@vibewars/game-core";

import {
  ASH,
  ASH_PALE,
  CRACK,
  DUST,
  DUST_LIT,
  dustPuff,
  GRANITE,
  GRANITE_DARK,
  GRANITE_LIT,
  GRANITE_WHITE,
  OCHRE,
  paintCrack,
  paintStone,
  type Stone,
  stoneChunks,
} from "./earth-strikes.js";
import { noise } from "./meteor-shower.js";
import {
  areaBox,
  bodyBounds,
  boundsAround,
  capped,
  chestOf,
  clamp01,
  clockOf,
  easeOut,
  elapsed,
  feetOf,
  holds,
  live,
  on,
  pulseGlow,
  spotIn,
  TURN,
} from "./signature-kit.js";
import type {
  GroundPulseArt,
  GroundPulseFrame,
  ImpactFrame,
  ImpactHit,
  OnBodyFrame,
  Point,
  Shake,
  SignaturePainter,
  SignatureTable,
  SkillSignature,
} from "./skill-signatures.js";
import { fading } from "./water-statuses.js";

/** Soil: Grasping Earth's hands and clods, Churning Earth's turned ground, Ward Against Foes' mud (#5320). */
export const SOIL = 0x6b4a2b;
export const SOIL_LIT = 0x9c7a4f;
const SOIL_DUST = 0x8a6a45;
/** Sandstorm's sand, and its lit streaks. */
const SAND = 0xd8bf8a;
const SAND_LIT = 0xf3e6c8;
/** Crystal Wave's amber quartz: earthy, never Water's icy blue. */
const QUARTZ = 0xf2deb0;
const QUARTZ_DEEP = 0xb8893a;

export const SOIL_STONE: Stone = { top: SOIL_LIT, edge: SOIL };

/** No jolt: overlapping earth areas in an 8v8 must not rattle the screen. */
const STILL: Shake = { ms: 0, intensity: 0 };
/** Earthquake's and Dragon's Stomp's heave: light, under Meteor Shower's. */
const HEAVE: Shake = { ms: 160, intensity: 0.002 };
/** How long a pulse area's ground stays marked once it ends, s. */
const AFTERMATH = 2;
/** How flat a mark on the ground lies: its depth for its width. */
const FLAT = 0.5;

/**
 * A ring round `at`, `radius` across, its edge pushed out by
 * `wobble(angle)` px, `deep` its depth for its width: round, as an
 * area's own circle lies, unless it is a small mark lying flat.
 */
function ringOf(
  at: Point,
  radius: number,
  wobble: (angle: number) => number = () => 0,
  count = 28,
  deep = 1,
): Point[] {
  return Array.from({ length: count }, (_, index) => {
    const angle = (TURN * index) / count;
    const out = radius + wobble(angle);
    return { x: at.x + Math.cos(angle) * out, y: at.y + Math.sin(angle) * out * deep };
  });
}

/** A small mark lying flat on the ground round `at`, `radius` across. */
function markOf(at: Point, radius: number): Point[] {
  return ringOf(at, radius, () => 0, 16, FLAT);
}

/** The age a strike is drawn at: under reduced motion, held at `held` s, its look at its fullest. */
function stillAge(frame: ImpactFrame, held: number): number {
  return frame.reducedMotion ? held : frame.age;
}

/** Where a strike centred on its caster stands: at the caster's feet, or where it struck. */
function centreOf(frame: ImpactFrame): Point {
  return frame.casterFeet ?? frame.at;
}

/**
 * A slab of the ground at `at`, `size` px out, tipped by `tilt` -1..1: a
 * flat granite plate with a dark gap round it, its east side lifted as it
 * tips one way and its west side the other, and a lit top edge.
 */
function paintSlab(
  painter: SignaturePainter,
  at: Point,
  size: number,
  tilt: number,
  alpha: number,
  seed: number,
): void {
  const outline = Array.from({ length: 6 }, (_, corner) => {
    const angle = (TURN * corner) / 6 + 0.4 * noise(seed, 2000 + corner);
    const out = size * (0.8 + 0.3 * noise(seed, 2010 + corner));
    const across = Math.cos(angle);
    return {
      x: at.x + across * out,
      y: at.y + Math.sin(angle) * out * FLAT - tilt * across * 3,
    };
  });
  painter.fillStyle(CRACK, 0.7 * alpha);
  painter.fillPoints(
    outline.map((point) => ({ x: point.x, y: point.y + 2.5 })),
    true,
  );
  painter.fillStyle(GRANITE, 0.6 * alpha);
  painter.fillPoints(outline, true);
  painter.lineStyle(1, GRANITE_LIT, (0.55 + 0.3 * Math.abs(tilt)) * alpha);
  painter.strokePoints(outline.slice(3), false);
}

// --- Unsteady Ground ----------------------------------------------------

/** How many slabs the ground breaks into: one in the middle, the rest round it. */
const SLABS = 7;
/** How fast the slabs wobble, turns a second, and how long a pulse rocks them, s. */
const WOBBLE_PACE = 0.8;
const ROCK_SECONDS = 0.5;
/** How many bits of grit jump as a pulse rocks the slabs. */
const GRIT = 10;

/** Slab `slab`'s middle: the first at the area's heart, the rest in a ring round it. */
function slabCentre(frame: GroundPulseFrame, slab: number): Point {
  if (slab === 0) {
    return { x: frame.x, y: frame.y };
  }
  const angle = (TURN * (slab - 1 + 0.3 * noise(frame.seed, 2020 + slab))) / (SLABS - 1);
  const out = frame.radius * 0.58;
  return { x: frame.x + Math.cos(angle) * out, y: frame.y + Math.sin(angle) * out };
}

/**
 * Unsteady Ground (#5318): the ground cracks into slabs that tilt and
 * wobble; each pulse rocks them harder and grit jumps off them. It leaves
 * its cracks behind.
 */
export const UNSTEADY_GROUND: GroundPulseArt = live({
  paintGround(painter, frame) {
    const clock = clockOf(frame);
    const rock = frame.reducedMotion ? 0 : pulseGlow(frame, clock, ROCK_SECONDS);
    paintCrack(painter, { x: frame.x, y: frame.y }, frame.radius, 8, 0.7, frame.seed, 1);
    for (let slab = 0; slab < SLABS; slab += 1) {
      const phase = TURN * noise(frame.seed, 2030 + slab);
      const tilt = frame.reducedMotion
        ? 0.4 * Math.sign(Math.sin(phase))
        : Math.sin(TURN * WOBBLE_PACE * clock + phase) * (0.35 + 0.65 * rock);
      const size = frame.radius * (slab === 0 ? 0.32 : 0.3);
      paintSlab(painter, slabCentre(frame, slab), size, tilt, 1, frame.seed + slab);
    }
  },
  paintBurst(painter, frame) {
    if (frame.reducedMotion) {
      return;
    }
    const rock = pulseGlow(frame, frame.clock, ROCK_SECONDS);
    if (rock <= 0) {
      return;
    }
    const hop = Math.sin(Math.PI * (1 - rock));
    for (let grit = 0; grit < GRIT; grit += 1) {
      const at = spotIn(frame, frame.radius * 0.9, 2040, grit);
      const high = 5 * hop * (0.5 + 0.5 * noise(frame.seed, 2060 + grit));
      paintStone(
        painter,
        { x: at.x, y: at.y - high },
        1.4,
        grit,
        { top: DUST, edge: GRANITE_DARK },
        rock,
        frame.seed + grit,
      );
    }
  },
  paintAir() {
    // The slabs stay on the ground, under the bodies they unsettle.
  },
  paintAftermath(painter, frame, alpha) {
    paintCrack(
      painter,
      { x: frame.x, y: frame.y },
      frame.radius * 0.9,
      8,
      0.8 * alpha,
      frame.seed,
      1,
    );
  },
  poolShare: () => 0.4,
  aftermathSeconds: AFTERMATH,
  shake: STILL,
  ownFire: false,
  bounds: (x, y, radius) => areaBox(x, y, radius, 12),
});

// --- Eruption -----------------------------------------------------------

/** How many vents open, and how far out from the heart, a share of the radius. */
const VENTS = 3;
const VENT_SPREAD = 0.6;
/** How long a column of ash hangs and drifts, s, how many puffs make it and how high it rises, px. */
const ASH_SECONDS = 1.6;
const COLUMN_PUFFS = 6;
const COLUMN_HIGH = 32;
/** How far a column drifts as it hangs, px a second. */
const DRIFT = 8;
/** How long a vent's spit lasts, s, and how many bits of grit it throws. */
const SPIT_SECONDS = 0.2;
const SPIT_GRIT = 5;
/** How many banks of ash haze hang over the area. */
const HAZE_BANKS = 5;

/** Vent `vent`'s mouth. */
function ventOf(frame: GroundPulseFrame, vent: number): Point {
  return spotIn(frame, frame.radius * VENT_SPREAD, 2100, vent);
}

/** A column of ash out of `vent`, `age` s after it spat. */
function paintColumn(painter: SignaturePainter, vent: Point, age: number, seed: number): void {
  const fade = 1 - clamp01(age / ASH_SECONDS);
  if (fade <= 0) {
    return;
  }
  const up = easeOut(clamp01(age / 0.4));
  for (let puff = 0; puff < COLUMN_PUFFS; puff += 1) {
    const share = puff / (COLUMN_PUFFS - 1);
    const round = (4 + 1.8 * puff) * (0.6 + 0.4 * up);
    const x = vent.x + DRIFT * age * share + (noise(seed, 2110 + puff) - 0.5) * 4;
    const y = vent.y - COLUMN_HIGH * share * up;
    painter.fillStyle(puff % 2 === 0 ? ASH : ASH_PALE, 0.5 * fade);
    painter.fillCircle(x, y, round);
    painter.lineStyle(0.8, DUST_LIT, 0.25 * fade);
    painter.strokeCircle(x, y, round);
  }
}

/**
 * Eruption (#5318): vents open in the ground, and each pulse one of them
 * spits a column of grey-ochre ash and grit that hangs and drifts, so the
 * area grows hazy. It is ash, not fire: no orange heart.
 */
export const ERUPTION: GroundPulseArt = live({
  paintGround(painter, frame) {
    const clock = clockOf(frame);
    const haze = Math.min(frame.pulses.filter((pulse) => pulse <= clock).length, 4) / 4;
    painter.fillStyle(ASH, 0.06 + 0.06 * haze);
    painter.fillCircle(frame.x, frame.y, frame.radius);
    // The ash it has spat hangs low in drifting banks, thicker with each pulse.
    for (let bank = 0; bank < HAZE_BANKS; bank += 1) {
      const at = spotIn(frame, frame.radius * 0.6, 2130, bank);
      const drift = frame.reducedMotion ? 0 : Math.sin(0.4 * clock + bank) * 6;
      painter.fillStyle(ASH_PALE, 0.16 * haze);
      painter.fillCircle(at.x + drift, at.y, frame.radius * 0.32);
    }
    for (let vent = 0; vent < VENTS; vent += 1) {
      const at = ventOf(frame, vent);
      painter.fillStyle(OCHRE, 0.3);
      painter.fillPoints(markOf(at, 13), true);
      painter.fillStyle(ASH, 0.45);
      painter.fillPoints(markOf(at, 10), true);
      painter.fillStyle(CRACK, 0.9);
      painter.fillPoints(markOf(at, 7), true);
      painter.lineStyle(0.8, DUST_LIT, 0.6);
      painter.strokePoints(markOf({ x: at.x, y: at.y - 0.8 }, 7.5), true);
    }
  },
  paintBurst(painter, frame) {
    if (frame.reducedMotion) {
      return;
    }
    for (const [index, pulse] of frame.pulses.entries()) {
      const age = frame.clock - pulse;
      if (age < 0 || age >= SPIT_SECONDS * 2.5) {
        continue;
      }
      const vent = ventOf(frame, index % VENTS);
      const spit = 1 - clamp01(age / SPIT_SECONDS);
      if (spit > 0) {
        painter.fillStyle(ASH_PALE, 0.6 * spit);
        painter.fillPoints(markOf(vent, 7), true);
      }
      const s = age / (SPIT_SECONDS * 2.5);
      for (let grit = 0; grit < SPIT_GRIT; grit += 1) {
        const side = (noise(frame.seed, 2120 + index * 8 + grit) - 0.5) * 14;
        painter.fillStyle(GRANITE_DARK, 0.9 * (1 - s));
        painter.fillCircle(vent.x + side * s, vent.y - 30 * s + 34 * s * s, 1.2);
      }
    }
  },
  paintAir(painter, frame) {
    const clock = clockOf(frame);
    for (const [index, pulse] of frame.pulses.entries()) {
      const age = clock - pulse;
      if (age >= 0) {
        paintColumn(painter, ventOf(frame, index % VENTS), age, frame.seed * 13 + index);
      }
    }
  },
  paintAftermath(painter, frame, alpha) {
    painter.fillStyle(ASH, 0.18 * alpha);
    painter.fillCircle(frame.x, frame.y, frame.radius * 0.8);
    for (let vent = 0; vent < VENTS; vent += 1) {
      painter.fillStyle(CRACK, 0.5 * alpha);
      painter.fillPoints(markOf(ventOf(frame, vent), 4), true);
    }
  },
  poolShare: () => 0.4,
  aftermathSeconds: AFTERMATH,
  shake: STILL,
  ownFire: false,
  bounds: (x, y, radius) => areaBox(x, y, radius, COLUMN_HIGH + 16),
});

// --- Churning Earth -----------------------------------------------------

/** How slowly the soil turns, rad a second, and how far each pulse heaves it on, rad, over `THUD_SECONDS`. */
const CHURN_PACE = 0.35;
const CHURN_THUD = 0.6;
const THUD_SECONDS = 0.45;
/** How many furrows turn like a mill wheel's spokes, and how many clods roll over in them. */
const FURROWS = 4;
const CLODS = 9;

/** How far the soil has turned by `clock`, rad: its slow pace and a heave per landed pulse. */
function churnOf(frame: GroundPulseFrame, clock: number): number {
  let turn = CHURN_PACE * (clock - frame.startedAt);
  for (const pulse of frame.pulses) {
    if (pulse <= clock) {
      turn += CHURN_THUD * easeOut(clamp01((clock - pulse) / THUD_SECONDS));
    }
  }
  return turn;
}

/** The furrows turned `turn` rad round the area, at `alpha`. */
function paintFurrows(
  painter: SignaturePainter,
  frame: GroundPulseFrame,
  turn: number,
  alpha: number,
): void {
  for (let furrow = 0; furrow < FURROWS; furrow += 1) {
    const path = Array.from({ length: 9 }, (_, step) => {
      const s = 0.2 + (0.75 * step) / 8;
      const angle = turn + (TURN * furrow) / FURROWS + 1.1 * s;
      return {
        x: frame.x + Math.cos(angle) * frame.radius * s,
        y: frame.y + Math.sin(angle) * frame.radius * s,
      };
    });
    painter.lineStyle(2.2, CRACK, 0.55 * alpha);
    painter.strokePoints(path, false);
    painter.lineStyle(0.8, SOIL_LIT, 0.5 * alpha);
    painter.strokePoints(
      path.map((point) => ({ x: point.x, y: point.y - 1 })),
      false,
    );
  }
}

/**
 * Churning Earth (#5318): the soil turns over in a slow circle like a mill
 * wheel of earth, clods rolling up and sinking back; each pulse is a
 * heavier turn with a thud of dust.
 */
export const CHURNING_EARTH: GroundPulseArt = live({
  paintGround(painter, frame) {
    const clock = clockOf(frame);
    const turn = churnOf(frame, clock);
    painter.fillStyle(SOIL, 0.3);
    painter.fillCircle(frame.x, frame.y, frame.radius);
    painter.fillStyle(CRACK, 0.15);
    painter.fillCircle(frame.x, frame.y, frame.radius * 0.6);
    painter.lineStyle(1, DUST_LIT, 0.35);
    painter.strokePoints(ringOf({ x: frame.x, y: frame.y }, frame.radius * 0.95), true);
    paintFurrows(painter, frame, turn, 1);
    for (let clod = 0; clod < CLODS; clod += 1) {
      const angle = 1.3 * turn + (TURN * clod) / CLODS;
      const out = frame.radius * (0.35 + 0.5 * noise(frame.seed, 2200 + clod));
      // It rolls up out of the soil, then sinks back under as the churn carries it round.
      const up = Math.sin(angle * 2 + TURN * noise(frame.seed, 2220 + clod));
      if (up < -0.4) {
        continue;
      }
      const at = {
        x: frame.x + Math.cos(angle) * out,
        y: frame.y + Math.sin(angle) * out,
      };
      const size = 3.6 * (0.55 + 0.45 * Math.max(0, up));
      paintStone(
        painter,
        at,
        size,
        angle * 2,
        SOIL_STONE,
        0.6 + 0.4 * Math.max(0, up),
        frame.seed + clod,
      );
    }
  },
  paintBurst(painter, frame) {
    if (frame.reducedMotion) {
      return;
    }
    for (const [index, pulse] of frame.pulses.entries()) {
      const age = frame.clock - pulse;
      if (age >= 0 && age < THUD_SECONDS) {
        dustPuff(
          painter,
          { x: frame.x, y: frame.y },
          frame.radius * 0.6,
          age / THUD_SECONDS,
          frame.seed * 7 + index,
          SOIL_DUST,
        );
      }
    }
  },
  paintAir() {
    // The churn stays in the ground, under the bodies it trips.
  },
  paintAftermath(painter, frame, alpha) {
    painter.fillStyle(SOIL, 0.3 * alpha);
    painter.fillCircle(frame.x, frame.y, frame.radius * 0.85);
    paintFurrows(painter, frame, 0, alpha);
  },
  poolShare: () => 0.4,
  aftermathSeconds: AFTERMATH,
  shake: STILL,
  ownFire: false,
  bounds: (x, y, radius) => areaBox(x, y, radius, 12),
});

// --- Sandstorm ----------------------------------------------------------

/** How many streaks swirl round its wall, and blow across it. */
const WALL_STREAKS = 26;
const CROSS_STREAKS = 10;
/** How fast its wall swirls, rad a second, and how fast sand blows across, px a second. */
const SWIRL = 1.6;
const BLOW = 60;
/** How long a pulse's gust brightens the streaks, s, and the last seconds it thins out over. */
const GUST_SECONDS = 0.5;
const THIN_SECONDS = 2;
/** How high its wall of sand stands, px. */
const WALL_HIGH = 22;

/** How much of the storm is left, 1 until its last seconds, thinning to 0 at its end. */
export function sandLeft(frame: GroundPulseFrame, clock: number): number {
  return clamp01((frame.endsAt - clock) / THIN_SECONDS);
}

/**
 * Sandstorm (#5318): a swirling wall of sand round the area, fine streaks
 * blowing across it and a sandy haze inside; each pulse is a gust that
 * brightens the streaks, and in its last 2 s it thins out. The only Earth
 * area that moves in the air rather than the ground.
 */
export const SANDSTORM: GroundPulseArt = live({
  paintGround(painter, frame) {
    const left = sandLeft(frame, clockOf(frame));
    painter.fillStyle(SAND, 0.16 * left);
    painter.fillCircle(frame.x, frame.y, frame.radius);
    painter.lineStyle(3, DUST, 0.3 * left);
    painter.strokePoints(ringOf({ x: frame.x, y: frame.y }, frame.radius), true);
  },
  paintBurst() {
    // A gust brightens the streaks in the air.
  },
  paintAir(painter, frame) {
    const clock = clockOf(frame);
    const left = sandLeft(frame, clock);
    if (left <= 0) {
      return;
    }
    const gust = frame.reducedMotion ? 0 : pulseGlow(frame, clock, GUST_SECONDS);
    const bright = (0.35 + 0.45 * gust) * left;
    const swirl = SWIRL * (clock - frame.startedAt);
    const walls = Math.ceil(WALL_STREAKS * left);
    for (let streak = 0; streak < walls; streak += 1) {
      const from =
        swirl + (TURN * (streak + 0.5 * noise(frame.seed, 2300 + streak))) / WALL_STREAKS;
      const out = frame.radius * (0.85 + 0.25 * noise(frame.seed, 2330 + streak));
      const high = 3 + WALL_HIGH * noise(frame.seed, 2360 + streak);
      const path = [0, 0.18, 0.36].map((step) => ({
        x: frame.x + Math.cos(from + step) * out,
        y: frame.y + Math.sin(from + step) * out - high,
      }));
      painter.lineStyle(1.6, GRANITE_DARK, 0.25 * left);
      painter.strokePoints(
        path.map((point) => ({ x: point.x, y: point.y + 1 })),
        false,
      );
      painter.lineStyle(1, SAND_LIT, bright);
      painter.strokePoints(path, false);
    }
    const crosses = Math.ceil(CROSS_STREAKS * left);
    const wide = frame.radius * 2;
    for (let streak = 0; streak < crosses; streak += 1) {
      const across =
        ((BLOW * (clock - frame.startedAt) + wide * noise(frame.seed, 2400 + streak)) % wide) -
        frame.radius;
      const row = (noise(frame.seed, 2420 + streak) - 0.5) * 2 * 0.8;
      // Inside the disc: a streak's row cuts its chord; one past the chord's end is not drawn.
      const half = Math.sqrt(Math.max(0, 1 - row * row)) * frame.radius;
      if (Math.abs(across) > half - 8) {
        continue;
      }
      const x = frame.x + across;
      const y = frame.y + row * frame.radius - 4 - 8 * noise(frame.seed, 2440 + streak);
      painter.lineStyle(0.8, SAND_LIT, 0.8 * bright);
      painter.lineBetween(x, y, x + 9, y + 1.2);
    }
  },
  paintAftermath(painter, frame, alpha) {
    painter.fillStyle(SAND, 0.14 * alpha);
    painter.fillCircle(frame.x, frame.y, frame.radius * 0.9);
    for (let ripple = 0; ripple < 4; ripple += 1) {
      const y = frame.y + (ripple - 1.5) * frame.radius * 0.25 * FLAT * 2;
      const half = frame.radius * (0.7 - 0.12 * Math.abs(ripple - 1.5));
      painter.lineStyle(0.8, SAND_LIT, 0.35 * alpha);
      painter.lineBetween(frame.x - half, y, frame.x + half, y + 1.5);
    }
  },
  poolShare: () => 0.3,
  aftermathSeconds: AFTERMATH,
  shake: STILL,
  ownFire: false,
  bounds: (x, y, radius) => areaBox(x, y, radius, WALL_HIGH + 12),
});

// --- Earthquake ---------------------------------------------------------

/** How long its cracks take to fade, s, and how long the plates take to jolt up and drop. */
const QUAKE_SECONDS = 2;
const JOLT_SECONDS = 0.3;
/** How many plates heave round the heart, and how many crack rays run out. */
const PLATES = 5;
const QUAKE_RAYS = 10;
/** How long its dust rolls outward, s, and how many puffs roll. */
const ROLL_SECONDS = 1;
const ROLL_PUFFS = 8;

/**
 * Earthquake (#5318): the ground heaves. A wide crack web opens from the
 * heart, plates of floor jolt up and drop, and dust rolls outward; the
 * cracks fade over 2 s. A foe knocked down kicks a spurt of dust.
 */
export const EARTHQUAKE: SkillSignature = capped({
  impact: {
    life: () => QUAKE_SECONDS,
    paintGround(painter, frame) {
      const age = stillAge(frame, 0.3);
      const open = easeOut(clamp01(age / 0.15));
      const fade = 1 - clamp01((age - 0.3) / (QUAKE_SECONDS - 0.3));
      paintCrack(painter, frame.at, frame.radius * 1.05 * open, QUAKE_RAYS, fade, frame.seed, 1);
      // A broken ring of cracks round the heart.
      painter.lineStyle(1.4, CRACK, 0.7 * fade);
      painter.strokePoints(
        ringOf(
          frame.at,
          frame.radius * 0.45 * open,
          (angle) => 3 * Math.sin(angle * 7 + frame.seed),
        ),
        true,
      );
      const jolt = frame.reducedMotion ? 0 : Math.sin(Math.PI * clamp01(age / JOLT_SECONDS));
      for (let plate = 0; plate < PLATES; plate += 1) {
        const angle = (TURN * (plate + 0.4 * noise(frame.seed, 2500 + plate))) / PLATES;
        const at = {
          x: frame.at.x + Math.cos(angle) * frame.radius * 0.6,
          y: frame.at.y + Math.sin(angle) * frame.radius * 0.6 - 5 * jolt,
        };
        const tilt = (noise(frame.seed, 2510 + plate) - 0.5) * (0.4 + 1.2 * jolt);
        paintSlab(painter, at, frame.radius * 0.22, tilt, fade, frame.seed + plate);
      }
      const roll = age / ROLL_SECONDS;
      for (let puff = 0; puff < ROLL_PUFFS; puff += 1) {
        const angle = (TURN * puff) / ROLL_PUFFS;
        const out = frame.radius * (0.3 + 0.75 * easeOut(clamp01(roll)));
        const at = {
          x: frame.at.x + Math.cos(angle) * out,
          y: frame.at.y + Math.sin(angle) * out,
        };
        dustPuff(painter, at, 10, roll, frame.seed * 31 + puff);
      }
      for (const [index, hit] of frame.hits.entries()) {
        if (hit.knocked) {
          dustPuff(painter, hit.at, 12, age / 0.8, frame.seed * 37 + index);
        }
      }
    },
    paintAir(painter, frame) {
      const age = stillAge(frame, 0.3);
      stoneChunks(painter, frame.at, 0, 8, frame.radius * 0.6, age / 0.6, frame.seed, 3.5);
    },
    shake: HEAVE,
    bounds: boundsAround,
  },
});

// --- Dragon's Stomp -----------------------------------------------------

/** How long the foot takes to come down, s, and how long its print takes to fade. */
const FOOT_DROP = 0.18;
const STOMP_SECONDS = 2;
/** How high over the ground the foot starts, px. */
const FOOT_HIGH = 50;
/** How long its shock ring takes to run out, s, and how many puffs ride it. */
const SHOCK_SECONDS = 0.5;
const SHOCK_PUFFS = 10;

/** A dragon's three-toed foot at `at`, `size` px long: its pad and its toes, each as a shape. */
function footprint(at: Point, size: number): Point[][] {
  const pad = markOf({ x: at.x, y: at.y + size * 0.15 }, size * 0.45).map((point) => ({
    x: point.x,
    y: at.y + size * 0.15 + (point.y - at.y - size * 0.15) * 1.25,
  }));
  const toes = [-0.55, 0, 0.55].map((spread) => {
    const angle = -Math.PI / 2 + spread;
    const along = { x: Math.cos(angle), y: Math.sin(angle) * FLAT };
    const side = { x: -along.y * 2, y: along.x * 0.5 };
    const width = size * 0.2;
    const base = { x: at.x + along.x * size * 0.25, y: at.y + along.y * size * 0.25 };
    const tip = { x: at.x + along.x * size * 0.85, y: at.y + along.y * size * 0.85 };
    const claw = { x: at.x + along.x * size * 1.1, y: at.y + along.y * size * 1.1 };
    return [
      { x: base.x + side.x * width, y: base.y + side.y * width },
      { x: tip.x + side.x * width * 0.5, y: tip.y + side.y * width * 0.5 },
      claw,
      { x: tip.x - side.x * width * 0.5, y: tip.y - side.y * width * 0.5 },
      { x: base.x - side.x * width, y: base.y - side.y * width },
    ];
  });
  return [pad, ...toes];
}

/**
 * Dragon's Stomp (#5318): a huge dragon's foot slams down from above and
 * leaves its three-toed claw print in the ground, and a shock ring of dust
 * and chunks spreads out. The print, not a crack web, sets it apart from
 * Earthquake.
 */
export const DRAGONS_STOMP: SkillSignature = capped({
  impact: {
    life: () => STOMP_SECONDS,
    paintGround(painter, frame) {
      const age = stillAge(frame, 0.35);
      const size = frame.radius * 0.6;
      if (age < FOOT_DROP) {
        // Its shadow, darkening as the foot comes down.
        const s = age / FOOT_DROP;
        painter.fillStyle(GRANITE_DARK, 0.35 * s);
        painter.fillPoints(markOf(frame.at, size * (1.4 - 0.4 * s)), true);
        return;
      }
      const fade = 1 - clamp01((age - 0.5) / (STOMP_SECONDS - 0.5));
      for (const shape of footprint(frame.at, size)) {
        painter.fillStyle(OCHRE, 0.45 * fade);
        painter.fillPoints(
          shape.map((point) => ({ x: point.x, y: point.y + 1.5 })),
          true,
        );
        painter.fillStyle(CRACK, 0.75 * fade);
        painter.fillPoints(shape, true);
        painter.lineStyle(0.8, DUST_LIT, 0.5 * fade);
        painter.strokePoints(
          shape.map((point) => ({ x: point.x, y: point.y - 0.8 })),
          true,
        );
      }
      const u = clamp01((age - FOOT_DROP) / SHOCK_SECONDS);
      const out = frame.radius * easeOut(u);
      painter.lineStyle(2.4, DUST, 0.5 * (1 - u));
      painter.strokePoints(ringOf(frame.at, out), true);
      for (let puff = 0; puff < SHOCK_PUFFS; puff += 1) {
        const angle = (TURN * puff) / SHOCK_PUFFS;
        const at = {
          x: frame.at.x + Math.cos(angle) * out,
          y: frame.at.y + Math.sin(angle) * out,
        };
        dustPuff(painter, at, 9, u, frame.seed * 41 + puff);
      }
    },
    paintAir(painter, frame) {
      const age = stillAge(frame, 0.35);
      const size = frame.radius * 0.6;
      if (age < FOOT_DROP) {
        // The sole, coming down out of the sky.
        const s = easeOut(age / FOOT_DROP);
        const above = { x: frame.at.x, y: frame.at.y - FOOT_HIGH * (1 - s) };
        for (const shape of footprint(above, size * (1.3 - 0.3 * s))) {
          painter.fillStyle(GRANITE_DARK, 0.9);
          painter.fillPoints(shape, true);
          painter.lineStyle(1, OCHRE, 0.8);
          painter.strokePoints(shape, true);
        }
        return;
      }
      stoneChunks(
        painter,
        frame.at,
        0,
        9,
        frame.radius * 0.8,
        (age - FOOT_DROP) / 0.5,
        frame.seed,
        3,
      );
    },
    shake: HEAVE,
    bounds: boundsAround,
  },
});

// --- Aftershock ---------------------------------------------------------

/** How long its ripple takes to run out, s, and how long a bonus jolt throws its chunks. */
const RIPPLE_SECONDS = 0.6;
const JOLT_CHUNKS_SECONDS = 0.4;
const AFTERSHOCK_SECONDS = 1;
/** How many bits of grit hop on the ripple. */
const RIPPLE_GRIT = 12;

/** When the ripple reaches `hit`, s after it set out: its `easeOut` turned back. */
function rippleReaches(frame: ImpactFrame, hit: ImpactHit): number {
  const centre = centreOf(frame);
  const share = clamp01(
    Math.hypot(hit.at.x - centre.x, hit.at.y - centre.y) / Math.max(frame.radius, 1),
  );
  return RIPPLE_SECONDS * (1 - Math.sqrt(1 - share));
}

/** The ripple's crest at `reach` round `centre`: a wave through the soil, dark under a lit top. */
function paintCrest(
  painter: SignaturePainter,
  centre: Point,
  reach: number,
  alpha: number,
  seed: number,
): void {
  const crest = ringOf(centre, reach, (angle) => 1.5 * Math.sin(angle * 12 + seed));
  painter.lineStyle(4, GRANITE_DARK, 0.5 * alpha);
  painter.strokePoints(
    crest.map((point) => ({ x: point.x, y: point.y + 1 })),
    true,
  );
  painter.lineStyle(4.5, DUST, 0.55 * alpha);
  painter.strokePoints(crest, true);
  painter.lineStyle(1.2, DUST_LIT, 0.75 * alpha);
  painter.strokePoints(
    crest.map((point) => ({ x: point.x, y: point.y - 1 })),
    true,
  );
}

/**
 * Aftershock (#5318): a low ripple runs out from the caster through the
 * soil, grit hopping on it. A foe it strikes harder for being down gets a
 * second, sharper jolt: a crack and chunks under its body.
 */
export const AFTERSHOCK: SkillSignature = capped({
  impact: {
    life: () => AFTERSHOCK_SECONDS,
    paintGround(painter, frame) {
      const age = stillAge(frame, 0.3);
      const centre = centreOf(frame);
      const u = clamp01(age / RIPPLE_SECONDS);
      const reach = frame.radius * easeOut(u);
      const fade = 1 - u * u;
      paintCrest(painter, centre, reach, fade, frame.seed);
      paintCrest(painter, centre, reach * 0.7, 0.5 * fade, frame.seed + 1);
      for (let grit = 0; grit < RIPPLE_GRIT; grit += 1) {
        const angle = (TURN * (grit + noise(frame.seed, 2600 + grit))) / RIPPLE_GRIT;
        const hop = frame.reducedMotion ? 0.5 : Math.abs(Math.sin(age * 20 + grit));
        painter.fillStyle(GRANITE, 0.9 * fade);
        painter.fillCircle(
          centre.x + Math.cos(angle) * reach,
          centre.y + Math.sin(angle) * reach - 4 * hop,
          1.2,
        );
      }
      for (const [index, hit] of frame.hits.entries()) {
        const since = age - rippleReaches(frame, hit);
        if (hit.damage === 2 && since >= 0) {
          paintCrack(
            painter,
            hit.at,
            12,
            5,
            1 - clamp01((since - 0.2) / 0.3),
            frame.seed * 43 + index,
          );
        }
      }
    },
    paintAir(painter, frame) {
      const age = stillAge(frame, 0.3);
      for (const [index, hit] of frame.hits.entries()) {
        const since = frame.reducedMotion ? 0.1 : age - rippleReaches(frame, hit);
        if (hit.damage === 2 && since >= 0) {
          stoneChunks(
            painter,
            hit.at,
            0,
            5,
            14,
            since / JOLT_CHUNKS_SECONDS,
            frame.seed * 47 + index,
            2.4,
          );
        }
      }
    },
    bounds: boundsAround,
  },
});

// --- Shockwave ----------------------------------------------------------

/** Its three rings, outer first: in the area, nearby and adjacent, each its own strike. */
export const SHOCK_RINGS = [AREA_IN_THE_AREA, AREA_NEARBY, AREA_ADJACENT] as const;
/** How long after the last each ring sets out, s, how long it takes to burst out, and to fade. */
const RING_GAP = 0.12;
const RING_OUT = 0.3;
const RING_FADE = 0.3;
const SHOCKWAVE_SECONDS = RING_GAP * 2 + RING_OUT + RING_FADE;
/** How bright each ring burns, outer to inner: the inner brightest. */
const RING_BRIGHT = [0.55, 0.75, 1] as const;
/** How many bits of grit each ring throws. */
const RING_GRIT = 10;

/** Ring `ring` at `age`: how far out it has burst, 0..1, and how much of it is left. */
function ringAt(ring: number, age: number, reducedMotion: boolean): { out: number; left: number } {
  if (reducedMotion) {
    return { out: 1, left: 0.8 };
  }
  const since = age - ring * RING_GAP;
  if (since < 0) {
    return { out: 0, left: 0 };
  }
  return {
    out: easeOut(clamp01(since / RING_OUT)),
    left: 1 - clamp01((since - RING_OUT) / RING_FADE),
  };
}

/**
 * Shockwave (#5318): three stone shock rings burst out from the caster one
 * after another, outer first and inner last, each throwing grit; the inner
 * one burns brightest. Its conditions are not drawn.
 */
export const SHOCKWAVE: SkillSignature = capped({
  impact: {
    life: () => SHOCKWAVE_SECONDS,
    paintGround(painter, frame) {
      const centre = centreOf(frame);
      for (const [ring, radius] of SHOCK_RINGS.entries()) {
        const { out, left } = ringAt(ring, frame.age, frame.reducedMotion);
        if (left <= 0) {
          continue;
        }
        const reach = radius * (0.55 + 0.45 * out);
        const bright = (RING_BRIGHT[ring] ?? 1) * left;
        const shape = ringOf(centre, reach, (angle) => 1.5 * Math.sin(angle * 11 + ring));
        painter.lineStyle(4, GRANITE_DARK, 0.5 * bright);
        painter.strokePoints(
          shape.map((point) => ({ x: point.x, y: point.y + 1 })),
          true,
        );
        painter.lineStyle(2.4, GRANITE, 0.7 * bright);
        painter.strokePoints(shape, true);
        painter.lineStyle(1, GRANITE_LIT, bright);
        painter.strokePoints(
          shape.map((point) => ({ x: point.x, y: point.y - 1 })),
          true,
        );
      }
    },
    paintAir(painter, frame) {
      if (frame.reducedMotion) {
        return;
      }
      const centre = centreOf(frame);
      for (const [ring, radius] of SHOCK_RINGS.entries()) {
        const { out, left } = ringAt(ring, frame.age, false);
        if (left <= 0 || out >= 1) {
          continue;
        }
        const reach = radius * (0.55 + 0.45 * out) + 6 * out;
        for (let grit = 0; grit < RING_GRIT; grit += 1) {
          const angle = (TURN * (grit + noise(frame.seed, 2700 + ring * 16 + grit))) / RING_GRIT;
          const at = {
            x: centre.x + Math.cos(angle) * reach,
            y: centre.y + Math.sin(angle) * reach - 5 * Math.sin(Math.PI * out),
          };
          paintStone(
            painter,
            at,
            1.6,
            angle,
            { top: GRANITE_LIT, edge: GRANITE_DARK },
            left,
            frame.seed + grit,
          );
        }
      }
    },
    bounds: (x, y) => areaBox(x, y, 2 * AREA_IN_THE_AREA + 12, 16),
  },
});

// --- Crystal Wave -------------------------------------------------------

/** How many crystals erupt round the caster, and how far out, a share of the strike's radius. */
const QUARTZ_CRYSTALS = 8;
const QUARTZ_RING = 0.55;
/** When the crystals have risen, flash and shatter, s, and its whole life. */
const QUARTZ_RISE = 0.12;
const QUARTZ_FLASH = 0.2;
const QUARTZ_BREAK = 0.25;
const QUARTZ_SECONDS = 0.8;
/** How tall a crystal stands, px, and how many shards fly off a cleansed body. */
const QUARTZ_HIGH = 12;
const BODY_SHARDS = 5;

/** A quartz crystal standing at `base`, `high` px tall, leaning `lean` px. */
function paintQuartz(
  painter: SignaturePainter,
  base: Point,
  high: number,
  lean: number,
  alpha: number,
): void {
  const half = 2.6;
  const shape = [
    { x: base.x - half, y: base.y },
    { x: base.x - half + lean, y: base.y - high * 0.75 },
    { x: base.x + lean * 1.3, y: base.y - high },
    { x: base.x + half + lean, y: base.y - high * 0.75 },
    { x: base.x + half, y: base.y },
  ];
  painter.fillStyle(QUARTZ_DEEP, 0.95 * alpha);
  painter.fillPoints(
    shape.map((point) => ({ x: point.x + 0.8, y: point.y + 0.6 })),
    true,
  );
  painter.fillStyle(QUARTZ, 0.95 * alpha);
  painter.fillPoints(shape, true);
  painter.lineStyle(0.7, GRANITE_WHITE, alpha);
  painter.lineBetween(base.x - half * 0.4, base.y - 1, base.x + lean * 1.1, base.y - high * 0.9);
}

/** A quartz shard flying out from `from` along `angle`, `t` 0..1 through its flight. */
function paintShard(
  painter: SignaturePainter,
  from: Point,
  angle: number,
  far: number,
  t: number,
): void {
  const fade = 1 - clamp01(t);
  if (fade <= 0) {
    return;
  }
  const out = easeOut(clamp01(t));
  const at = {
    x: from.x + Math.cos(angle) * far * out,
    y: from.y + Math.sin(angle) * far * out * FLAT + 6 * out * out,
  };
  const along = { x: Math.cos(angle) * 3, y: Math.sin(angle) * 3 * FLAT };
  painter.fillStyle(QUARTZ, 0.95 * fade);
  painter.fillTriangle(
    at.x + along.x,
    at.y + along.y,
    at.x - along.y,
    at.y + along.x,
    at.x + along.y,
    at.y - along.x,
  );
}

/**
 * Crystal Wave (#5318): pale amber-quartz crystals erupt in a tight ring at
 * the caster's feet, flash and shatter outward; a few shards fly off each
 * foe it strikes, which reads as the cleansing. Earthy quartz, not ice.
 */
export const CRYSTAL_WAVE: SkillSignature = capped({
  impact: {
    life: () => QUARTZ_SECONDS,
    paintGround(painter, frame) {
      const age = stillAge(frame, QUARTZ_FLASH);
      const fade = 1 - clamp01((age - QUARTZ_BREAK) / (QUARTZ_SECONDS - QUARTZ_BREAK));
      const centre = centreOf(frame);
      painter.lineStyle(2, QUARTZ_DEEP, 0.45 * fade);
      painter.strokePoints(ringOf(centre, frame.radius * QUARTZ_RING), true);
      painter.lineStyle(0.8, QUARTZ, 0.6 * fade);
      painter.strokePoints(
        ringOf({ x: centre.x, y: centre.y - 0.8 }, frame.radius * QUARTZ_RING),
        true,
      );
    },
    paintAir(painter, frame) {
      const age = stillAge(frame, QUARTZ_FLASH);
      const centre = centreOf(frame);
      const ring = frame.radius * QUARTZ_RING;
      if (age < QUARTZ_BREAK) {
        const high = QUARTZ_HIGH * easeOut(clamp01(age / QUARTZ_RISE));
        for (let crystal = 0; crystal < QUARTZ_CRYSTALS; crystal += 1) {
          const angle = (TURN * crystal) / QUARTZ_CRYSTALS;
          const base = {
            x: centre.x + Math.cos(angle) * ring,
            y: centre.y + Math.sin(angle) * ring,
          };
          paintQuartz(
            painter,
            base,
            high * (0.7 + 0.5 * noise(frame.seed, 2800 + crystal)),
            Math.cos(angle) * 3,
            1,
          );
        }
        if (age >= QUARTZ_RISE && age < QUARTZ_FLASH) {
          painter.fillStyle(GRANITE_WHITE, 0.35);
          painter.fillPoints(ringOf({ x: centre.x, y: centre.y - QUARTZ_HIGH * 0.5 }, ring), true);
        }
      } else {
        const t = (age - QUARTZ_BREAK) / 0.35;
        for (let crystal = 0; crystal < QUARTZ_CRYSTALS * 2; crystal += 1) {
          const angle =
            (TURN * (crystal + noise(frame.seed, 2820 + crystal))) / (QUARTZ_CRYSTALS * 2);
          const base = {
            x: centre.x + Math.cos(angle) * ring,
            y: centre.y + Math.sin(angle) * ring - QUARTZ_HIGH * 0.5,
          };
          paintShard(painter, base, angle, 26, t);
        }
      }
      for (const [index, hit] of frame.hits.entries()) {
        const t = (age - 0.15) / 0.4;
        if (t < 0) {
          continue;
        }
        for (let shard = 0; shard < BODY_SHARDS; shard += 1) {
          const angle = TURN * noise(frame.seed * 53 + index, 2840 + shard);
          paintShard(painter, chestOf(hit), angle, 14, t);
        }
      }
    },
    bounds: boundsAround,
  },
});

// --- Grasping Earth -----------------------------------------------------

/** How long its hands claw up and grab, s, and how long they take to rise. */
const GRASP_SECONDS = 0.7;
const HANDS_RISE = 0.2;
/** How tall a hand of soil rises, px, and how many fingers it has. */
const HAND_HIGH = 20;
const FINGERS = 3;
/** How many smaller hands claw up round the caster. */
const RING_HANDS = 5;
/** How many clods cling to each foot, and how long they take to crumble when the hex ends, s. */
const CLODS_PER_FOOT = 3;
const CRUMBLE_SECONDS = 0.45;
/** Where the ankles are, radii out from the middle and up the body's height. */
const ANKLE_SIDE = 0.4;
const ANKLE_UP = 0.06;

/** A hand of soil and root rising at `base`, `rise` 0..1 up, its fingers curled toward `toward`. */
function paintHand(
  painter: SignaturePainter,
  base: Point,
  toward: Point,
  rise: number,
  grab: number,
  alpha: number,
): void {
  const reach = Math.atan2(toward.y - base.y, toward.x - base.x);
  const high = HAND_HIGH * rise;
  for (let finger = 0; finger < FINGERS; finger += 1) {
    const spread = (finger - 1) * 5;
    const knuckle = { x: base.x + spread, y: base.y - high * 0.6 };
    const tip = {
      x: knuckle.x + Math.cos(reach) * 6 * grab + spread * 0.3,
      y: base.y - high + Math.sin(reach) * 3 * grab + 4 * grab,
    };
    const path = [{ x: base.x + spread * 0.5, y: base.y }, knuckle, tip];
    painter.lineStyle(4.2, GRANITE_DARK, 0.9 * alpha);
    painter.strokePoints(path, false);
    painter.lineStyle(3, SOIL, alpha);
    painter.strokePoints(path, false);
    painter.lineStyle(0.7, SOIL_LIT, alpha);
    painter.strokePoints(
      path.map((point) => ({ x: point.x - 0.6, y: point.y - 0.4 })),
      false,
    );
  }
}

/** A body's ankle on `side`, -1 west or 1 east: where its clods cling. */
function ankleOf(frame: OnBodyFrame, side: -1 | 1): Point {
  return {
    x: frame.at.x + side * ANKLE_SIDE * frame.radius,
    y: frame.at.y - frame.tall * ANKLE_UP,
  };
}

/** The clods clinging to the feet of the body in `frame`, through `painter`. */
function paintClods(painter: SignaturePainter, frame: OnBodyFrame): void {
  const size = 1.6 + 0.08 * frame.radius;
  for (const side of [-1, 1] as const) {
    const ankle = ankleOf(frame, side);
    for (let clod = 0; clod < CLODS_PER_FOOT; clod += 1) {
      const key = (side + 1) * 4 + clod;
      const at = {
        x: ankle.x + (noise(frame.seed, 2900 + key) - 0.5) * size * 2.4,
        y: ankle.y + (noise(frame.seed, 2910 + key) - 0.5) * size * 1.2,
      };
      paintStone(painter, at, size, key, SOIL_STONE, 1, frame.seed + key);
    }
  }
}

/**
 * Grasping Earth (#5318): hands of soil and root claw up out of the ground
 * and grab at each foe near the caster; on the body, clods of soil cling to
 * the feet, a clump falling off as it walks. Soil, not Earthen Shackles'
 * stone. When the hex ends the clods crumble.
 */
export const GRASPING_EARTH: SkillSignature = capped({
  impact: {
    life: () => GRASP_SECONDS,
    paintGround(painter, frame) {
      const age = stillAge(frame, 0.3);
      const t = age / GRASP_SECONDS;
      for (const [index, hit] of frame.hits.entries()) {
        dustPuff(painter, hit.at, 12, t, frame.seed * 59 + index, SOIL_DUST);
      }
      const centre = centreOf(frame);
      painter.fillStyle(SOIL, 0.3 * (1 - clamp01(t)));
      painter.fillPoints(ringOf(centre, frame.radius * 0.3), true);
    },
    paintAir(painter, frame) {
      const age = stillAge(frame, 0.3);
      const rise = easeOut(clamp01(age / HANDS_RISE));
      const grab = clamp01((age - HANDS_RISE) / 0.15);
      const fade = 1 - clamp01((age - 0.45) / 0.15);
      const centre = centreOf(frame);
      // A ring of smaller hands claws up round the caster, reaching out.
      for (let hand = 0; hand < RING_HANDS; hand += 1) {
        const angle = (TURN * (hand + 0.5 * noise(frame.seed, 2950 + hand))) / RING_HANDS;
        const base = {
          x: centre.x + Math.cos(angle) * frame.radius * 0.35,
          y: centre.y + Math.sin(angle) * frame.radius * 0.35,
        };
        const toward = { x: base.x + Math.cos(angle) * 10, y: base.y + Math.sin(angle) * 10 };
        paintHand(painter, base, toward, 0.6 * rise, grab, fade);
      }
      for (const hit of frame.hits) {
        // The hand rises beside the foe, between it and the caster, and grabs at it.
        const base = {
          x: hit.at.x + (centre.x - hit.at.x) * 0.2,
          y: hit.at.y + (centre.y - hit.at.y) * 0.2 + 2,
        };
        paintHand(painter, base, hit.at, rise, grab, fade);
      }
    },
    bounds: boundsAround,
  },
  onBody: {
    paintUnder(painter, frame) {
      // A small clump drops off a foot while the body walks.
      if (!holds(frame) || frame.reducedMotion || frame.moving === undefined) {
        return;
      }
      const cycle = (elapsed(frame) * 1.5) % 1;
      const side = Math.floor(elapsed(frame) * 1.5) % 2 === 0 ? -1 : 1;
      const ankle = ankleOf(frame, side);
      const feet = feetOf(frame);
      const at = { x: ankle.x, y: ankle.y + (feet.y - ankle.y) * cycle };
      paintStone(painter, at, 1.4, cycle * 3, SOIL_STONE, 1 - cycle, frame.seed + side);
      if (cycle > 0.6) {
        dustPuff(
          painter,
          on(feet, Math.PI / 2, 0.2),
          frame.radius * 0.25,
          (cycle - 0.6) / 0.4,
          frame.seed,
          SOIL_DUST,
        );
      }
    },
    paintOver(painter, frame) {
      if (holds(frame)) {
        paintClods(painter, frame);
      }
    },
    bounds: bodyBounds(1, 10),
    // The clods crumble: soil drops off the feet and a low dust settles.
    end: {
      seconds: CRUMBLE_SECONDS,
      paint(painter, frame, t) {
        if (frame.reducedMotion) {
          paintClods(fading(painter, 1 - t), frame);
          return;
        }
        const feet = feetOf(frame);
        dustPuff(painter, feet, frame.radius * 0.5, 0.3 + 0.7 * t, frame.seed + 5, SOIL_DUST);
        for (const side of [-1, 1] as const) {
          const ankle = ankleOf(frame, side);
          stoneChunks(
            painter,
            ankle,
            feet.y - ankle.y,
            3,
            frame.radius * 0.6,
            t,
            frame.seed + 7 * side,
            1.8,
            SOIL_STONE,
          );
        }
      },
    },
  },
});

export const EARTH_AREAS_SIGNATURES: SignatureTable = {
  // Earth Magic areas (#5318).
  "elementalist.earthquake": EARTHQUAKE,
  "elementalist.dragons-stomp": DRAGONS_STOMP,
  "elementalist.aftershock": AFTERSHOCK,
  "elementalist.shockwave": SHOCKWAVE,
  "elementalist.crystal-wave": CRYSTAL_WAVE,
  "elementalist.grasping-earth": GRASPING_EARTH,
  "elementalist.unsteady-ground": { groundPulse: UNSTEADY_GROUND },
  "elementalist.eruption": { groundPulse: ERUPTION },
  "elementalist.churning-earth": { groundPulse: CHURNING_EARTH },
  "elementalist.sandstorm": { groundPulse: SANDSTORM },
};
