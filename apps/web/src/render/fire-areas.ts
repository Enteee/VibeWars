/**
 * Fire Magic's ground areas and caster bursts (#5280, ADR-0070), slice 2
 * of #5273: six pulse areas drawn from their pulse schedule, as Meteor
 * Shower is, and three strikes round the caster or off a splash. Each
 * reads apart from the others at game zoom by its shape and its motion,
 * never by its colour: all of them burn in the fire family's ember
 * orange, white-hot core and soot (fire-signatures.ts).
 *
 * Every look is pure: it paints through a `SignaturePainter` from the
 * frame it is given. Under reduced motion an area holds one still frame
 * (its ground and glow, nothing falling or flying), and a strike its
 * brightest moment.
 */

import { AREA_NEARBY } from "@vibewars/game-core";

import {
  AREA_BURST,
  BODY_BURST,
  boundsAround,
  capped,
  clamp01,
  CRUST,
  easeOut,
  EMBER,
  FIRE,
  flicker,
  GOLD,
  HEART,
  PALE,
  paintBurst,
  paintEmbers,
  paintRing,
  paintScorch,
  paintTongue,
  SMOKE,
  SOOT,
  WHITE,
} from "./fire-signatures.js";
import type { Box } from "./graphics-cull.js";
import { blob, noise, paintEmberRim } from "./meteor-shower.js";
import type {
  GroundAuraArt,
  GroundAuraFrame,
  GroundPulseArt,
  GroundPulseFrame,
  ImpactFrame,
  Point,
  Shake,
  SignaturePainter,
  SkillSignature,
} from "./skill-signatures.js";

/** No jolt: six fire areas overlapping in an 8v8 must not rattle the screen. */
const STILL: Shake = { ms: 0, intensity: 0 };
/** Under reduced motion, how far past its middle pulse an area holds, s: its flash long gone. */
const HELD_PAST = 0.5;

/** The clock an area is drawn at: under reduced motion, held past its middle pulse. */
export function clockOf(frame: GroundPulseFrame): number {
  if (!frame.reducedMotion) {
    return frame.clock;
  }
  const middle = frame.pulses[Math.floor((frame.pulses.length - 1) / 2)] ?? frame.startedAt;
  return Math.min(middle + HELD_PAST, frame.endsAt);
}

/** How many of `frame`'s pulses have landed by `clock`. */
function landedBy(frame: GroundPulseFrame, clock: number): number {
  return frame.pulses.filter((pulse) => pulse <= clock).length;
}

/** How bright the last pulse still is at `clock`, 1 as it lands, cooling to 0 over `seconds`. */
export function pulseGlow(frame: GroundPulseFrame, clock: number, seconds: number): number {
  let glow = 0;
  for (const pulse of frame.pulses) {
    const age = clock - pulse;
    if (age >= 0 && age < seconds) {
      glow = Math.max(glow, 1 - age / seconds);
    }
  }
  return glow;
}

/** How far through its life the area is at `clock`, 0..1. */
function lifeShare(frame: GroundPulseFrame, clock: number): number {
  return clamp01((clock - frame.startedAt) / Math.max(frame.endsAt - frame.startedAt, 0.001));
}

/** A spot within `reach` of the area's centre, spread evenly over the disc: the `index`th from `key`. */
export function spotIn(frame: GroundPulseFrame, reach: number, key: number, index: number): Point {
  const angle = 2 * Math.PI * noise(frame.seed, key + 2 * index);
  const out = reach * Math.sqrt(noise(frame.seed, key + 2 * index + 1));
  return { x: frame.x + Math.cos(angle) * out, y: frame.y + Math.sin(angle) * out };
}

/** The box round an area `radius` across, `rise` px of it standing over its centre. */
export function areaBox(x: number, y: number, radius: number, rise: number): Box {
  const reach = radius * 1.25;
  return { left: x - reach, top: y - reach - rise, right: x + reach, bottom: y + reach };
}

/**
 * `art` drawing nothing but its aftermath once its area has run out: a
 * frame read a hair past `endsAt` before the snapshot drops the area.
 */
export function live(art: GroundPulseArt): GroundPulseArt {
  return {
    ...art,
    paintGround(painter, frame) {
      if (frame.clock < frame.endsAt) {
        art.paintGround(painter, frame);
      }
    },
    paintBurst(painter, frame) {
      if (frame.clock < frame.endsAt) {
        art.paintBurst(painter, frame);
      }
    },
    paintAir(painter, frame) {
      if (frame.clock < frame.endsAt) {
        art.paintAir(painter, frame);
      }
    },
  };
}

/** A tongue `paintTongue` draws, with a white heart up its middle at `heart` 0..1. */
function paintHotTongue(
  painter: SignaturePainter,
  base: Point,
  height: number,
  width: number,
  alpha: number,
  lean: number,
  heart: number,
): void {
  paintTongue(painter, base, height, width, alpha, lean);
  if (heart > 0) {
    painter.fillStyle(WHITE, 0.85 * heart * alpha);
    painter.fillTriangle(
      base.x - width * 0.25,
      base.y,
      base.x + width * 0.25,
      base.y,
      base.x + lean * 0.4,
      base.y - height * 0.4,
    );
  }
}

// --- Fire Storm ---------------------------------------------------------
/** How high the swirling column of flecks reaches over the area, world px. */
const STORM_HEIGHT = 70;
const STORM_FLECKS = 14;
/** How long a fleck takes to fall the column, s, and how fast the column turns, rad/s. */
const FLECK_FALL = 0.9;
const STORM_SWIRL = 1.4;
/** Each pulse's rain of drops: how many, how long they fall onto it, s, and from how high. */
const STORM_DROPS = 10;
const DROP_FALL = 0.3;
const DROP_HEIGHT = 55;
/** How long a drop's splash sparks and ring last, s. */
const SPLASH_SECONDS = 0.3;
/** The most soot specks the storm builds up over its 10 s. */
const STORM_SPECKS = 30;

/** Where the `drop`th drop of the `strike`th pulse lands. */
function stormDrop(frame: GroundPulseFrame, strike: number, drop: number): Point {
  return spotIn(frame, frame.radius * 0.9, 2000 + 64 * strike, drop);
}

/** The soot the storm has laid down by `clock`, at `alpha`: more specks the longer it burns, each edged in ember. */
function paintStormSoot(
  painter: SignaturePainter,
  frame: GroundPulseFrame,
  clock: number,
  alpha: number,
): void {
  const specks = Math.round(STORM_SPECKS * lifeShare(frame, clock));
  painter.fillStyle(SOOT, 0.4 * alpha);
  painter.lineStyle(0.8, EMBER, 0.45 * alpha);
  for (let index = 0; index < specks; index += 1) {
    const at = spotIn(frame, frame.radius * 0.92, 700, index);
    const size = 1.5 + 2.5 * noise(frame.seed, 780 + index);
    painter.fillCircle(at.x, at.y, size);
    painter.strokeCircle(at.x, at.y, size);
  }
}

export const FIRE_STORM: GroundPulseArt = live({
  paintGround(painter, frame) {
    const clock = clockOf(frame);
    const glow = pulseGlow(frame, clock, 0.4);
    painter.fillStyle(FIRE, 0.16);
    painter.fillCircle(frame.x, frame.y, frame.radius * 0.95);
    painter.fillStyle(GOLD, 0.08 + 0.17 * glow);
    painter.fillCircle(frame.x, frame.y, frame.radius * 0.6);
    paintStormSoot(painter, frame, clock, 1);
  },
  paintBurst(painter, frame) {
    if (frame.reducedMotion) {
      return;
    }
    // Each drop's splash: a gold ring running out where it landed, and three sparks thrown off it.
    for (const [strike, pulse] of frame.pulses.entries()) {
      const t = (frame.clock - pulse) / SPLASH_SECONDS;
      if (t < 0 || t >= 1) {
        continue;
      }
      for (let drop = 0; drop < STORM_DROPS; drop += 1) {
        const at = stormDrop(frame, strike, drop);
        painter.lineStyle(1, GOLD, 1 - t);
        painter.strokeCircle(at.x, at.y, 1.5 + 4 * t);
        for (let spark = 0; spark < 3; spark += 1) {
          const angle = 2 * Math.PI * (spark / 3 + noise(frame.seed, 2500 + drop));
          const from = 2 + 5 * t;
          painter.lineStyle(1, PALE, 1 - t);
          painter.lineBetween(
            at.x + Math.cos(angle) * from,
            at.y + Math.sin(angle) * from - 3 * t,
            at.x + Math.cos(angle) * (from + 2.5),
            at.y + Math.sin(angle) * (from + 2.5) - 3 * t,
          );
        }
      }
    }
  },
  paintAir(painter, frame) {
    if (frame.reducedMotion) {
      return;
    }
    const { x, y, radius, clock, seed } = frame;
    // The column: flecks of fire falling on a slow swirl over the whole area.
    for (let index = 0; index < STORM_FLECKS; index += 1) {
      const fall = (clock / FLECK_FALL + noise(seed, 900 + index)) % 1;
      const angle = 2 * Math.PI * noise(seed, 920 + index) + clock * STORM_SWIRL;
      const out = radius * (0.25 + 0.65 * noise(seed, 940 + index));
      const at = {
        x: x + Math.cos(angle) * out,
        y: y + Math.sin(angle) * out - STORM_HEIGHT * (1 - fall),
      };
      const alpha = 0.85 * Math.min(1, fall / 0.15);
      painter.lineStyle(1.2, FIRE, alpha);
      painter.lineBetween(at.x, at.y, at.x - 1.5, at.y - 7);
      painter.fillStyle(GOLD, alpha);
      painter.fillCircle(at.x, at.y, 1.3);
    }
    // Each pulse's rain-burst: flaming drops falling hard onto their spots as it lands.
    for (const [strike, pulse] of frame.pulses.entries()) {
      const t = 1 + (clock - pulse) / DROP_FALL;
      if (t < 0 || t >= 1) {
        continue;
      }
      for (let drop = 0; drop < STORM_DROPS; drop += 1) {
        const ground = stormDrop(frame, strike, drop);
        const at = { x: ground.x, y: ground.y - DROP_HEIGHT * (1 - t * t) };
        painter.lineStyle(1.5, FIRE, 0.7);
        painter.lineBetween(at.x, at.y, at.x - 1, at.y - 9);
        painter.fillStyle(FIRE, 1);
        painter.fillCircle(at.x, at.y, 2.2);
        painter.fillStyle(PALE, 1);
        painter.fillCircle(at.x, at.y, 1.1);
      }
    }
  },
  paintAftermath(painter, frame, alpha) {
    paintStormSoot(painter, frame, frame.endsAt, alpha);
  },
  poolShare: (frame) => 0.8 - 0.4 * lifeShare(frame, clockOf(frame)),
  aftermathSeconds: 2,
  shake: STILL,
  ownFire: true,
  bounds: (x, y, radius) => areaBox(x, y, radius, STORM_HEIGHT + 10),
});

// --- Lava Font ----------------------------------------------------------
const LAVA_CRACKS = 6;
/** Each pulse's geyser: how long it spurts, s, and how high, world px. */
const GEYSER_SECONDS = 0.4;
const GEYSER_HEIGHT = 46;
/** Each pulse's thrown lava: how many drops, how long they fly, s, and how long their splats cool. */
const LAVA_DROPS = 12;
const LAVA_FLIGHT = 0.7;
const SPLAT_COOL = 0.8;

/** The `crack`th crack's bends, from near the centre out to the area's edge. */
function lavaCrack(frame: GroundPulseFrame, crack: number): Point[] {
  const { x, y, radius, seed } = frame;
  const angle = (2 * Math.PI * (crack + 0.6 * noise(seed, 3000 + crack))) / LAVA_CRACKS;
  return [0, 1, 2, 3].map((step) => {
    const bend = angle + (step === 0 ? 0 : (noise(seed, 3010 + 4 * crack + step) - 0.5) * 0.7);
    const reach = radius * (0.15 + (0.8 * step) / 3);
    return { x: x + Math.cos(bend) * reach, y: y + Math.sin(bend) * reach };
  });
}

/** Where the `drop`th drop of the `strike`th pulse comes down. */
function lavaLanding(frame: GroundPulseFrame, strike: number, drop: number): Point {
  const angle = 2 * Math.PI * ((drop + noise(frame.seed, 3100 + 16 * strike + drop)) / LAVA_DROPS);
  const out = frame.radius * (0.5 + 0.55 * noise(frame.seed, 3300 + 16 * strike + drop));
  return { x: frame.x + Math.cos(angle) * out, y: frame.y + Math.sin(angle) * out };
}

/**
 * The black crust, rimmed in ember, and its cracks at `alpha`: each crack an ember seam
 * with a gold line glowing `heat` 0..1, a molten well at its end.
 */
function paintCrust(
  painter: SignaturePainter,
  frame: GroundPulseFrame,
  heat: number,
  alpha: number,
): void {
  const crust = blob(frame, frame.radius * 0.88, 12, 0.3, frame.seed + 3400);
  painter.fillStyle(CRUST, 0.6 * alpha);
  painter.fillPoints(crust, true);
  paintEmberRim(painter, crust, alpha, frame.seed + 3400);
  for (let crack = 0; crack < LAVA_CRACKS; crack += 1) {
    const bends = lavaCrack(frame, crack);
    painter.lineStyle(2.4, EMBER, 0.9 * alpha);
    painter.strokePoints(bends, false);
    if (heat > 0) {
      painter.lineStyle(1, GOLD, heat * alpha);
      painter.strokePoints(bends, false);
    }
    const end = bends[bends.length - 1];
    if (end !== undefined && heat > 0) {
      const well = (2.5 + 2 * noise(frame.seed, 3500 + crack)) * (0.8 + 0.4 * heat);
      painter.fillStyle(FIRE, 0.9 * heat * alpha);
      painter.fillPoints(blob(end, well, 6, crack, frame.seed + 3600 + crack), true);
      painter.fillStyle(GOLD, heat * alpha);
      painter.fillCircle(end.x, end.y, well * 0.45);
    }
  }
}

export const LAVA_FONT: GroundPulseArt = live({
  paintGround(painter, frame) {
    const clock = clockOf(frame);
    paintCrust(painter, frame, 0.55 + 0.45 * pulseGlow(frame, clock, 0.6), 1);
    if (frame.reducedMotion) {
      return;
    }
    // The splats of thrown lava, cooling where they came down.
    for (const [strike, pulse] of frame.pulses.entries()) {
      const cool = (clock - pulse - LAVA_FLIGHT) / SPLAT_COOL;
      if (cool < 0 || cool >= 1) {
        continue;
      }
      for (let drop = 0; drop < LAVA_DROPS; drop += 1) {
        const at = lavaLanding(frame, strike, drop);
        painter.fillStyle(EMBER, 0.9 * (1 - cool));
        painter.fillPoints(blob(at, 3, 5, drop, frame.seed + 3700 + drop), true);
        painter.fillStyle(GOLD, 1 - cool);
        painter.fillCircle(at.x, at.y, 1.2);
      }
    }
  },
  paintBurst(painter, frame) {
    const clock = clockOf(frame);
    // The font's throat, bubbling, and each pulse's geyser spurting up out of it.
    const glow = pulseGlow(frame, clock, 0.6);
    painter.fillStyle(FIRE, 0.85);
    painter.fillCircle(frame.x, frame.y, 6 + 2 * glow);
    painter.fillStyle(GOLD, 0.9);
    painter.fillCircle(frame.x, frame.y, 3.5 + 1.5 * glow);
    if (frame.reducedMotion) {
      return;
    }
    for (const pulse of frame.pulses) {
      const t = (clock - pulse) / GEYSER_SECONDS;
      if (t < 0 || t >= 1) {
        continue;
      }
      const height = GEYSER_HEIGHT * easeOut(clamp01(t * 2.5)) * (1 - 0.5 * t);
      const width = 7 * (1 - 0.4 * t);
      const fade = 1 - t * t;
      const { x, y } = frame;
      painter.fillStyle(EMBER, 0.85 * fade);
      painter.fillTriangle(x - width, y, x + width, y, x, y - height);
      painter.fillStyle(FIRE, 0.9 * fade);
      painter.fillTriangle(x - width * 0.6, y, x + width * 0.6, y, x, y - height * 0.85);
      painter.fillStyle(GOLD, fade);
      painter.fillTriangle(x - width * 0.25, y, x + width * 0.25, y, x, y - height * 0.6);
      painter.fillStyle(FIRE, fade);
      painter.fillCircle(x, y - height, width * 0.55);
    }
  },
  paintAir(painter, frame) {
    if (frame.reducedMotion) {
      return;
    }
    // Lava drops thrown off the geyser's head, arcing out and falling back.
    for (const [strike, pulse] of frame.pulses.entries()) {
      const t = (frame.clock - pulse) / LAVA_FLIGHT;
      if (t < 0 || t >= 1) {
        continue;
      }
      for (let drop = 0; drop < LAVA_DROPS; drop += 1) {
        const land = lavaLanding(frame, strike, drop);
        const ground = { x: frame.x + (land.x - frame.x) * t, y: frame.y + (land.y - frame.y) * t };
        const height = GEYSER_HEIGHT * 0.6 * (1 - t) + 26 * 4 * t * (1 - t);
        painter.fillStyle(FIRE, 1);
        painter.fillCircle(ground.x, ground.y - height, 2.3);
        painter.fillStyle(GOLD, 1);
        painter.fillCircle(ground.x - 0.5, ground.y - height - 0.5, 1.1);
      }
    }
  },
  paintAftermath(painter, frame, alpha) {
    // The crust cools black: its seams go dark faster than it fades.
    paintCrust(painter, frame, 0.5 * alpha * alpha, alpha);
  },
  poolShare: (frame) => 0.7 - 0.1 * lifeShare(frame, clockOf(frame)),
  aftermathSeconds: 2,
  shake: { ms: 60, intensity: 0.0015 },
  ownFire: true,
  bounds: (x, y, radius) => areaBox(x, y, radius, GEYSER_HEIGHT + 30),
});

// --- Bed of Coals -------------------------------------------------------
const COALS = 30;
/** How long a pulse's flare takes to cool back to the bed's breath, s. */
const COAL_FLARE = 0.8;
/** Its embers: how many drift up at once, how long each lives, s, and how high it gets, world px. */
const COAL_EMBERS = 7;
const COAL_EMBER_LIFE = 2.4;
const COAL_EMBER_RISE = 26;
/** The heat shimmer's lines over the bed, and the highest it reaches, world px: low and hot. */
const SHIMMER_LINES = 3;
const SHIMMER_HEIGHT = 20;

/** The bed of coals at `alpha`, its edge in ember, their hearts glowing `heat` 0..1, each flickering on its own at `phase`. */
function paintCoals(
  painter: SignaturePainter,
  frame: GroundPulseFrame,
  heat: number,
  phase: number,
  alpha: number,
): void {
  const bed = blob(frame, frame.radius * 0.92, 14, 0.2, frame.seed + 4000);
  painter.fillStyle(SOOT, 0.55 * alpha);
  painter.fillPoints(bed, true);
  paintEmberRim(painter, bed, alpha, frame.seed + 4000);
  for (let coal = 0; coal < COALS; coal += 1) {
    const at = spotIn(frame, frame.radius * 0.85, 4100, coal);
    const size = 2.5 + 2.5 * noise(frame.seed, 4200 + coal);
    const own = clamp01(heat + 0.15 * Math.sin(phase + coal * 2.3));
    painter.fillStyle(CRUST, alpha);
    painter.fillPoints(blob(at, size, 5, coal, frame.seed + 4300 + coal), true);
    painter.fillStyle(EMBER, (0.45 + 0.55 * own) * alpha);
    painter.fillCircle(at.x + 0.3, at.y + 0.3, size * 0.6);
    if (coal % 3 === 0) {
      painter.fillStyle(GOLD, own * alpha);
      painter.fillCircle(at.x + 0.3, at.y + 0.3, size * 0.3);
    }
  }
}

export const BED_OF_COALS: GroundPulseArt = live({
  paintGround(painter, frame) {
    const clock = clockOf(frame);
    const heat = 0.35 + 0.65 * pulseGlow(frame, clock, COAL_FLARE);
    painter.fillStyle(FIRE, 0.1 + 0.12 * heat);
    painter.fillCircle(frame.x, frame.y, frame.radius);
    paintCoals(painter, frame, heat, flicker(clock, frame.reducedMotion, 2), 1);
  },
  paintBurst(painter, frame) {
    if (frame.reducedMotion) {
      return;
    }
    // Heat shimmer: faint wavering lines rising a little way off the bed and fading.
    const { x, y, radius, clock } = frame;
    for (let line = 0; line < SHIMMER_LINES; line += 1) {
      const rise = (clock / 1.6 + line / SHIMMER_LINES) % 1;
      const points = Array.from({ length: 8 }, (_, step) => {
        const across = (step / 7 - 0.5) * 1.4 * radius;
        return {
          x: x + across,
          y: y - SHIMMER_HEIGHT * rise + 1.5 * Math.sin(clock * 6 + step * 1.3 + line),
        };
      });
      painter.lineStyle(1, PALE, 0.18 * (1 - rise));
      painter.strokePoints(points, false);
    }
  },
  paintAir(painter, frame) {
    if (frame.reducedMotion) {
      return;
    }
    // Embers rising lazily off the coals, cooling as they go.
    for (let index = 0; index < COAL_EMBERS; index += 1) {
      const age = (frame.clock / COAL_EMBER_LIFE + noise(frame.seed, 4400 + index)) % 1;
      const cycle = Math.floor(frame.clock / COAL_EMBER_LIFE + noise(frame.seed, 4400 + index));
      const from = spotIn(frame, frame.radius * 0.8, 4500 + 32 * (cycle % 8), index);
      painter.fillStyle(age < 0.5 ? GOLD : EMBER, 1 - age);
      painter.fillCircle(
        from.x + 3 * Math.sin(frame.clock * 1.5 + index),
        from.y - COAL_EMBER_RISE * age,
        1.1,
      );
    }
  },
  paintAftermath(painter, frame, alpha) {
    paintCoals(painter, frame, 0, 0, alpha * alpha);
  },
  poolShare: () => 0.3,
  aftermathSeconds: 2,
  shake: STILL,
  ownFire: true,
  bounds: (x, y, radius) => areaBox(x, y, radius, COAL_EMBER_RISE + 6),
});

// --- Breath of Fire -----------------------------------------------------
/** How long each pulse's flame lick sweeps across the area, s, and how far it turns, rad. */
const LICK_SECONDS = 0.55;
const LICK_SWEEP = 1.1;
/** Half the cone's opening, rad. */
const LICK_SPREAD = 0.42;
/** How long its smoke lingers after the lick, s. */
const BREATH_SMOKE = 1.4;

/** The `strike`th lick, `t` 0..1 through: where it comes from at the edge, and where it points. */
function lickOf(
  frame: GroundPulseFrame,
  strike: number,
  t: number,
): { from: Point; heading: number } {
  const side = 2 * Math.PI * noise(frame.seed, 5000 + strike);
  const turn = noise(frame.seed, 5100 + strike) < 0.5 ? 1 : -1;
  return {
    from: {
      x: frame.x + Math.cos(side) * frame.radius * 1.05,
      y: frame.y + Math.sin(side) * frame.radius * 1.05,
    },
    heading: side + Math.PI + turn * LICK_SWEEP * (t - 0.5),
  };
}

/** A cone from `from` along `heading`, `length` long and `spread` rad either side. */
function cone(from: Point, heading: number, length: number, spread: number): Point[] {
  return [
    from,
    {
      x: from.x + Math.cos(heading - spread) * length,
      y: from.y + Math.sin(heading - spread) * length,
    },
    { x: from.x + Math.cos(heading) * length * 1.1, y: from.y + Math.sin(heading) * length * 1.1 },
    {
      x: from.x + Math.cos(heading + spread) * length,
      y: from.y + Math.sin(heading + spread) * length,
    },
  ];
}

/** The char each lick leaves across the ground, at `alpha`: an ember-edged soot cone along where it ended. */
function paintChar(
  painter: SignaturePainter,
  frame: GroundPulseFrame,
  landed: number,
  alpha: number,
): void {
  for (let strike = 0; strike < landed; strike += 1) {
    const { from, heading } = lickOf(frame, strike, 1);
    const char = cone(from, heading, frame.radius * 1.8, LICK_SPREAD * 0.6);
    painter.fillStyle(SOOT, 0.16 * alpha);
    painter.fillPoints(char, true);
    paintEmberRim(painter, char, alpha, frame.seed + 4500 + strike);
  }
}

export const BREATH_OF_FIRE: GroundPulseArt = live({
  paintGround(painter, frame) {
    const clock = clockOf(frame);
    painter.fillStyle(FIRE, 0.08 + 0.14 * pulseGlow(frame, clock, 0.5));
    painter.fillCircle(frame.x, frame.y, frame.radius);
    paintChar(painter, frame, landedBy(frame, clock), 1);
    if (frame.reducedMotion) {
      return;
    }
    // The smoke each lick leaves, drifting off along it and thinning.
    for (const [strike, pulse] of frame.pulses.entries()) {
      const u = (clock - pulse - 0.2) / BREATH_SMOKE;
      if (u < 0 || u >= 1) {
        continue;
      }
      const { from, heading } = lickOf(frame, strike, 1);
      for (let puff = 0; puff < 5; puff += 1) {
        const along = frame.radius * (0.5 + 0.3 * puff);
        painter.fillStyle(SMOKE, 0.3 * (1 - u));
        painter.fillCircle(
          from.x + Math.cos(heading) * along,
          from.y + Math.sin(heading) * along - 14 * u,
          4 + 8 * u,
        );
      }
    }
  },
  paintBurst(painter, frame) {
    const clock = clockOf(frame);
    for (const [strike, pulse] of frame.pulses.entries()) {
      // Under reduced motion each lick is gone: only its char and glow are held.
      const t = (clock - pulse) / LICK_SECONDS;
      if (frame.reducedMotion || t < 0 || t >= 1) {
        continue;
      }
      const { from, heading } = lickOf(frame, strike, t);
      const length = 2 * frame.radius * easeOut(clamp01(t * 3));
      const fade = t < 0.7 ? 1 : (1 - t) / 0.3;
      const layers: readonly [number, number, number, number][] = [
        [FIRE, 0.55, 1, 1],
        [GOLD, 0.7, 0.8, 0.62],
        [PALE, 0.8, 0.55, 0.3],
      ];
      for (const [colour, alpha, reach, spread] of layers) {
        painter.fillStyle(colour, alpha * fade);
        painter.fillPoints(cone(from, heading, length * reach, LICK_SPREAD * spread), true);
      }
      // Its curling edges: small licks flickering off both sides.
      for (let curl = 0; curl < 4; curl += 1) {
        const along = length * (0.35 + 0.15 * curl);
        const side = curl % 2 === 0 ? 1 : -1;
        const base = {
          x: from.x + Math.cos(heading + side * LICK_SPREAD) * along,
          y: from.y + Math.sin(heading + side * LICK_SPREAD) * along,
        };
        paintTongue(painter, base, 7 + 3 * Math.sin(clock * 20 + curl), 2.2, 0.8 * fade);
      }
    }
  },
  paintAir(painter, frame) {
    if (frame.reducedMotion) {
      return;
    }
    // Sparks flung off each lick's far end.
    for (const [strike, pulse] of frame.pulses.entries()) {
      const t = (frame.clock - pulse) / 0.5;
      if (t < 0 || t >= 1) {
        continue;
      }
      const { from, heading } = lickOf(frame, strike, t);
      const length = 2 * frame.radius * easeOut(clamp01(t * 3));
      const tip = {
        x: from.x + Math.cos(heading) * length,
        y: from.y + Math.sin(heading) * length,
      };
      paintEmbers(painter, tip, 10, 6, t, frame.seed + strike, 16);
    }
  },
  paintAftermath(painter, frame, alpha) {
    paintChar(painter, frame, frame.pulses.length, alpha);
  },
  poolShare: (frame) => 0.8 - 0.4 * lifeShare(frame, clockOf(frame)),
  aftermathSeconds: 2,
  shake: STILL,
  ownFire: true,
  bounds: (x, y, radius) => {
    const box = areaBox(x, y, radius * 1.15, 30);
    return { ...box, left: box.left - 12, right: box.right + 12, bottom: box.bottom + 12 };
  },
});

// --- Searing Heat -------------------------------------------------------
/** How high its dome stands over its rim, a share of the radius. */
const DOME_RISE = 0.45;
/** Each pulse's white-hot flash across the dome, s. */
const DOME_FLASH = 0.22;
/** The dome's collapse before the end, s, and the flame burst it collapses into, s. */
const COLLAPSE_SECONDS = 0.4;
const END_BURST = 0.5;
const END_TONGUES = 10;
const SEARING_AFTERMATH = 2;

/** The dome's outline at `scale` of its size: its near rim round the bottom, its crown over the top. */
function dome(frame: GroundAuraFrame, scale: number): Point[] {
  const radius = frame.radius * scale;
  const crown = radius * (1 + DOME_RISE);
  return Array.from({ length: 25 }, (_, step) => {
    const angle = (Math.PI * step) / 12;
    // 0..12 runs the near rim, left to right under the centre; 12..24 the crown back over it.
    return step <= 12
      ? { x: frame.x - Math.cos(angle) * radius, y: frame.y + Math.sin(angle) * radius }
      : { x: frame.x - Math.cos(angle) * radius, y: frame.y + Math.sin(angle) * crown };
  });
}

/** How far the dome has collapsed at `clock`, 0..1: from `COLLAPSE_SECONDS` before the end. */
function collapseOf(frame: GroundPulseFrame, clock: number): number {
  return clamp01(1 - (frame.endsAt - clock) / COLLAPSE_SECONDS);
}

export const SEARING_HEAT: GroundPulseArt = live({
  paintGround(painter, frame) {
    painter.fillStyle(FIRE, 0.1);
    painter.fillCircle(frame.x, frame.y, frame.radius);
    painter.fillStyle(PALE, 0.08);
    painter.fillCircle(frame.x, frame.y, frame.radius * 0.6);
  },
  paintBurst(painter, frame) {
    const clock = clockOf(frame);
    const collapse = frame.reducedMotion ? 0 : collapseOf(frame, clock);
    const scale = 1 - 0.85 * collapse * collapse;
    const outline = dome(frame, scale);
    // The shimmer: a faint skin, three wavering bands inside it, and a bright rim.
    painter.fillStyle(PALE, 0.07 + 0.2 * collapse);
    painter.fillPoints(outline, true);
    const phase = flicker(clock, frame.reducedMotion, 3);
    for (let band = 1; band <= 3; band += 1) {
      const share = 1 - band * 0.22 + 0.03 * Math.sin(phase + band * 1.7);
      painter.lineStyle(1, PALE, 0.18);
      painter.strokePoints(dome(frame, scale * share).slice(12), false);
    }
    painter.lineStyle(2.5 + 3 * collapse, GOLD, 0.75);
    painter.strokeCircle(frame.x, frame.y, frame.radius * scale);
    painter.lineStyle(1, PALE, 0.9);
    painter.strokeCircle(frame.x, frame.y, frame.radius * scale);
    if (frame.reducedMotion) {
      return;
    }
    // Each pulse: a quick white-hot flash across the whole dome.
    const flash = pulseGlow(frame, clock, DOME_FLASH);
    if (flash > 0) {
      painter.fillStyle(WHITE, 0.32 * flash);
      painter.fillPoints(outline, true);
      painter.lineStyle(1.5, WHITE, flash);
      painter.strokePoints(outline.slice(12), false);
    }
    if (collapse > 0) {
      painter.fillStyle(GOLD, 0.3 * collapse);
      painter.fillPoints(dome(frame, scale * 0.6), true);
    }
  },
  paintAir() {
    // A dome lies over the ground, never over bodies.
  },
  paintAftermath(painter, frame, alpha) {
    // The climax: the dome bursts into a ring of flame running out to the rim (its Burning).
    const elapsed = frame.reducedMotion ? END_BURST * 0.3 : (1 - alpha) * SEARING_AFTERMATH;
    const u = clamp01(elapsed / END_BURST);
    paintScorch(painter, frame, frame.radius * 0.9, alpha, frame.seed);
    if (u >= 1) {
      return;
    }
    paintBurst(painter, frame, frame.radius * 0.7, u, undefined, AREA_BURST);
    const out = frame.radius * (0.2 + 0.8 * easeOut(u));
    for (let index = 0; index < END_TONGUES; index += 1) {
      const angle = (2 * Math.PI * index) / END_TONGUES;
      const base = { x: frame.x + Math.cos(angle) * out, y: frame.y + Math.sin(angle) * out };
      paintHotTongue(painter, base, 20 * (1 - u * u), 3.5, 1 - u, Math.cos(angle) * 4, 1 - u);
    }
  },
  poolShare: () => 0.4,
  aftermathSeconds: SEARING_AFTERMATH,
  shake: STILL,
  ownFire: true,
  bounds: (x, y, radius) => areaBox(x, y, radius, radius * DOME_RISE + 24),
});

// --- Savannah Heat ------------------------------------------------------
/** How long a pulse's new ring of flame takes to catch, s. */
const IGNITE_SECONDS = 0.35;
/** A ring's flames: how tall at the first pulse, and how much taller each pulse after, world px. */
const SAVANNAH_HEIGHT = 7;
const SAVANNAH_GROWTH = 4.5;
/** How far apart a ring's tongues stand, world px. */
const SAVANNAH_GAP = 11;

/** The grass fire at `clock`, `landed` pulses in: a ring of flame for each, its newest still catching. */
function paintBlaze(
  painter: SignaturePainter,
  frame: GroundPulseFrame,
  clock: number,
  landed: number,
): void {
  const newest = frame.pulses[landed - 1] ?? frame.startedAt;
  const ignite = frame.reducedMotion ? 1 : clamp01((clock - newest) / IGNITE_SECONDS);
  const phase = flicker(clock, frame.reducedMotion, 10);
  const heart = clamp01((landed - 3) / 2);
  // The outer ring first, so the inner, taller ones stand in front of it.
  for (let ring = 1; ring <= landed; ring += 1) {
    const radius = frame.radius * (1 - (ring - 1) / 5);
    const count = Math.max(3, Math.round((2 * Math.PI * radius) / SAVANNAH_GAP));
    const grown = ring === landed ? ignite : 1;
    const height = (SAVANNAH_HEIGHT + SAVANNAH_GROWTH * (landed - 1)) * grown;
    for (let tongue = 0; tongue < count; tongue += 1) {
      const angle =
        (2 * Math.PI * (tongue + 0.5 * noise(frame.seed, 6000 + 64 * ring + tongue))) / count;
      const base = {
        x: frame.x + Math.cos(angle) * radius,
        y: frame.y + Math.sin(angle) * radius,
      };
      const sway = Math.sin(phase + tongue * 1.9 + ring);
      paintHotTongue(
        painter,
        base,
        height * (0.8 + 0.2 * sway),
        2.2 + 0.4 * landed,
        0.6 + 0.1 * landed,
        sway * 2,
        heart,
      );
    }
  }
  // By the last pulse the whole area roars: a white-cored blaze at its heart.
  if (landed >= 5) {
    for (let tongue = 0; tongue < 5; tongue += 1) {
      const angle = (2 * Math.PI * tongue) / 5;
      const base = { x: frame.x + Math.cos(angle) * 6, y: frame.y + Math.sin(angle) * 6 };
      const height = (SAVANNAH_HEIGHT + SAVANNAH_GROWTH * 5) * ignite;
      paintHotTongue(painter, base, height, 5, 1, Math.sin(phase + tongue) * 3, 1);
    }
  }
}

/** The grass burnt black behind the fire, at `alpha`: darker the further in it has come, its edge in ember. */
function paintBurnt(
  painter: SignaturePainter,
  frame: GroundPulseFrame,
  landed: number,
  alpha: number,
): void {
  const burnt = blob(frame, frame.radius * 1.02, 16, 0.1, frame.seed + 6500);
  painter.fillStyle(SOOT, 0.07 * landed * alpha);
  painter.fillPoints(burnt, true);
  if (landed > 0) {
    paintEmberRim(painter, burnt, alpha, frame.seed + 6500);
  }
  for (let tuft = 0; tuft < 14; tuft += 1) {
    const at = spotIn(frame, frame.radius * 0.95, 6600, tuft);
    painter.lineStyle(1, SOOT, 0.5 * alpha);
    painter.lineBetween(at.x, at.y, at.x + 1, at.y - 4);
  }
}

export const SAVANNAH_HEAT: GroundPulseArt = live({
  paintGround(painter, frame) {
    const clock = clockOf(frame);
    const landed = landedBy(frame, clock);
    paintBurnt(painter, frame, landed, 1);
    painter.fillStyle(FIRE, 0.05 + 0.04 * landed);
    painter.fillCircle(frame.x, frame.y, frame.radius);
    painter.fillStyle(GOLD, 0.03 * landed);
    painter.fillCircle(frame.x, frame.y, frame.radius * (1 - (landed - 1) / 5));
  },
  paintBurst(painter, frame) {
    const clock = clockOf(frame);
    const landed = landedBy(frame, clock);
    if (landed === 0) {
      return;
    }
    paintBlaze(painter, frame, clock, landed);
    // The newest ring catching: a pale line running round where it lights.
    const newest = frame.pulses[landed - 1] ?? frame.startedAt;
    const t = (clock - newest) / 0.3;
    if (!frame.reducedMotion && t >= 0 && t < 1) {
      painter.lineStyle(3, PALE, 1 - t);
      painter.strokeCircle(frame.x, frame.y, frame.radius * (1 - (landed - 1) / 5));
    }
  },
  paintAir(painter, frame) {
    if (frame.reducedMotion) {
      return;
    }
    // More embers, and higher, the bigger the blaze.
    const landed = landedBy(frame, frame.clock);
    for (let index = 0; index < 3 * landed; index += 1) {
      const age = (frame.clock / 1.2 + noise(frame.seed, 6700 + index)) % 1;
      const from = spotIn(frame, frame.radius * 0.9, 6800, index);
      painter.fillStyle(age < 0.5 ? GOLD : EMBER, 1 - age);
      painter.fillCircle(
        from.x + 4 * Math.sin(frame.clock * 2 + index),
        from.y - (20 + 8 * landed) * age - SAVANNAH_HEIGHT,
        1.2,
      );
    }
  },
  paintAftermath(painter, frame, alpha) {
    paintBurnt(painter, frame, frame.pulses.length, alpha);
  },
  poolShare: () => 0.44,
  aftermathSeconds: 2,
  shake: STILL,
  ownFire: true,
  bounds: (x, y, radius) =>
    areaBox(x, y, radius, SAVANNAH_HEIGHT * 2 + SAVANNAH_GROWTH * 5 + 8 * 5 + 20),
});

// --- Inferno ------------------------------------------------------------
/** How long its ring takes to run out to the adjacent radius, s, and how long it plays, s. */
const INFERNO_RING = 0.35;
const INFERNO_LIFE = 1.85;
/** Its wall of flame round the ring: when it rises and when it has died, s. */
const WALL_FROM = 0.25;
const WALL_PEAK = 0.4;
const WALL_TO = 0.95;
const WALL_TONGUES = 18;
const WALL_HEIGHT = 16;
/** Under reduced motion, the moment held: the ring run out and its wall up. */
const INFERNO_HELD = 0.45;

/** The age a caster burst is drawn at: held at `held` under reduced motion. */
function burstAge(frame: ImpactFrame, held: number): number {
  return frame.reducedMotion ? held : frame.age;
}

export const INFERNO: SkillSignature = capped({
  impact: {
    life: () => INFERNO_LIFE,
    paintGround(painter, frame) {
      const age = burstAge(frame, INFERNO_HELD);
      const radius = Math.max(frame.radius, BODY_BURST);
      const t = clamp01(age / INFERNO_RING);
      const out = radius * easeOut(t);
      // The soot it leaves settling round the ring as the flames die, edged in ember.
      const settle =
        clamp01((age - WALL_PEAK) / 0.3) * (1 - clamp01((age - INFERNO_LIFE + 0.4) / 0.4));
      if (settle > 0) {
        for (let index = 0; index < 10; index += 1) {
          const angle = (2 * Math.PI * (index + noise(frame.seed, 7000 + index))) / 10;
          const at = {
            x: frame.at.x + Math.cos(angle) * out,
            y: frame.at.y + Math.sin(angle) * out,
          };
          const soot = blob(at, 6, 6, angle, frame.seed + 7100 + index);
          painter.fillStyle(SOOT, 0.35 * settle);
          painter.fillPoints(soot, true);
          paintEmberRim(painter, soot, settle, frame.seed + 7100 + index);
        }
      }
      // A flat ring of fire exploding out from the feet, a low glow behind it.
      const ring = 1 - clamp01((age - INFERNO_RING) / 0.35);
      if (ring > 0) {
        painter.fillStyle(FIRE, 0.22 * ring);
        painter.fillCircle(frame.at.x, frame.at.y, out);
        painter.lineStyle(7, FIRE, 0.8 * ring);
        painter.strokeCircle(frame.at.x, frame.at.y, out);
        painter.lineStyle(3, GOLD, ring);
        painter.strokeCircle(frame.at.x, frame.at.y, out);
        painter.lineStyle(1.2, WHITE, ring * (1 - t * 0.5));
        painter.strokeCircle(frame.at.x, frame.at.y, out);
      }
      // Then a wall of flame licking up round the ring's edge.
      const wall =
        age < WALL_PEAK
          ? clamp01((age - WALL_FROM) / (WALL_PEAK - WALL_FROM))
          : 1 - clamp01((age - WALL_PEAK) / (WALL_TO - WALL_PEAK));
      if (wall > 0) {
        const phase = flicker(age, frame.reducedMotion, 14);
        for (let index = 0; index < WALL_TONGUES; index += 1) {
          const angle = (2 * Math.PI * index) / WALL_TONGUES;
          const base = {
            x: frame.at.x + Math.cos(angle) * out,
            y: frame.at.y + Math.sin(angle) * out,
          };
          const height = WALL_HEIGHT * wall * (0.7 + 0.3 * Math.sin(phase + index * 2.1));
          paintTongue(painter, base, height, 3.2, wall, Math.cos(angle) * 3);
        }
      }
    },
    paintAir(painter, frame) {
      const age = burstAge(frame, INFERNO_HELD);
      const radius = Math.max(frame.radius, BODY_BURST);
      paintEmbers(painter, frame.at, radius, 12, age / 0.55, frame.seed, 18);
    },
    bounds: boundsAround,
  },
});

// --- Flame Burst --------------------------------------------------------
/** How long its fireball takes to bloom to the nearby radius, s, and how long it plays, s. */
const BLOOM_SECONDS = 0.4;
const FLAME_BURST_LIFE = 1.9;
/** How high over the feet the fireball's heart sits, world px: the caster's body. */
const BODY_HEART = 14;
const FLAME_BURST_HELD = 0.3;

export const FLAME_BURST: SkillSignature = capped({
  impact: {
    life: () => FLAME_BURST_LIFE,
    paintGround(painter, frame) {
      const age = burstAge(frame, FLAME_BURST_HELD);
      const radius = Math.max(frame.radius, BODY_BURST);
      const t = clamp01(age / BLOOM_SECONDS);
      const grown = radius * easeOut(t);
      const fade = (1 - clamp01((age - 0.25) / 0.45)) * AREA_BURST;
      paintScorch(painter, frame.at, radius * 0.75, 1 - age / FLAME_BURST_LIFE, frame.seed);
      // A round fireball blooming out of the body, lit from the upper left: bigger and fuller than Inferno's ring.
      const heart = { x: frame.at.x, y: frame.at.y - BODY_HEART * (1 - 0.5 * t) };
      const discs: readonly [number, number, number][] = [
        [1, FIRE, 0.55],
        [0.72, GOLD, 0.65],
        [0.45, PALE, 0.75],
        [0.2, WHITE, 0.85],
      ];
      for (const [share, colour, alpha] of discs) {
        painter.fillStyle(colour, alpha * fade);
        painter.fillCircle(heart.x, heart.y, grown * share);
      }
      painter.fillStyle(PALE, 0.35 * fade);
      painter.fillCircle(heart.x - grown * 0.28, heart.y - grown * 0.3, grown * 0.3);
    },
    paintAir(painter, frame) {
      const age = burstAge(frame, FLAME_BURST_HELD);
      const radius = Math.max(frame.radius, BODY_BURST);
      const heart = { x: frame.at.x, y: frame.at.y - BODY_HEART };
      paintBurst(painter, heart, HEART, age / 0.3);
      if (!frame.reducedMotion) {
        paintRing(painter, frame.at, radius * 0.9, radius * 1.35, (age - 0.1) / 0.35);
      }
      paintEmbers(painter, frame.at, radius * 1.1, 18, age / 0.5, frame.seed, 14);
    },
    bounds: boundsAround,
  },
});

// --- Liquid Flame -------------------------------------------------------
/** How long a splashed droplet flies to its foe, s, and how long the whole strike plays, s. */
const DROPLET_FLIGHT = 0.3;
const LIQUID_LIFE = 1.4;
/** How far up a body its splash lands, a share of its height: the torso. */
const TORSO = 0.6;
/** How long the burning drips take to run down the target, s. */
const DRIP_SECONDS = 0.5;

/** A puddle of liquid fire at `at`, `size` across, at `alpha`. */
function paintPuddle(
  painter: SignaturePainter,
  at: Point,
  size: number,
  alpha: number,
  seed: number,
): void {
  painter.fillStyle(FIRE, 0.7 * alpha);
  painter.fillPoints(blob(at, size, 8, seed, seed), true);
  painter.fillStyle(GOLD, 0.8 * alpha);
  painter.fillPoints(blob(at, size * 0.5, 6, seed + 1, seed + 1), true);
}

export const LIQUID_FLAME: SkillSignature = capped({
  impact: {
    life: () => LIQUID_LIFE,
    paintGround(painter, frame) {
      const age = burstAge(frame, 0.35);
      const fade = 1 - clamp01((age - LIQUID_LIFE + 0.6) / 0.6);
      const [target, ...splashed] = frame.hits;
      const at = target?.at ?? frame.at;
      // A puddle spreading under the target as the fire drips off it.
      paintPuddle(painter, at, 6 + 8 * easeOut(clamp01(age / 0.3)), fade, frame.seed);
      // And a splat under each splashed foe once its droplet lands.
      for (const [index, hit] of splashed.entries()) {
        const landed = (age - DROPLET_FLIGHT) / 0.3;
        if (landed >= 0) {
          paintPuddle(
            painter,
            hit.at,
            4 + 4 * easeOut(clamp01(landed)),
            fade,
            frame.seed + 10 * index,
          );
        }
      }
    },
    paintAir(painter, frame) {
      const age = burstAge(frame, 0.05);
      const [target, ...splashed] = frame.hits;
      const feet = target?.at ?? frame.at;
      const torso = { x: feet.x, y: feet.y - (target?.tall ?? BODY_BURST) * TORSO };
      // The splash on the target, flung drops and burning drips running down it.
      paintBurst(painter, torso, 10, age / 0.25, [FIRE, GOLD, PALE]);
      if (frame.reducedMotion) {
        return;
      }
      const drip = clamp01(age / DRIP_SECONDS);
      for (let index = 0; index < 4; index += 1) {
        const x = torso.x + (index - 1.5) * 3.5;
        const y =
          torso.y + (feet.y - torso.y) * drip * (0.7 + 0.3 * noise(frame.seed, 8000 + index));
        painter.fillStyle(FIRE, 1 - drip);
        painter.fillCircle(x, y, 1.6);
        painter.fillStyle(GOLD, 1 - drip);
        painter.fillCircle(x, y, 0.9);
      }
      // A burning droplet arcing out to each splashed foe, and its splat there.
      for (const hit of splashed) {
        const t = age / DROPLET_FLIGHT;
        if (t < 1) {
          for (let trail = 3; trail >= 0; trail -= 1) {
            const at = clamp01(t - 0.06 * trail);
            const x = torso.x + (hit.at.x - torso.x) * at;
            const y = torso.y + (hit.at.y - torso.y) * at - 18 * 4 * at * (1 - at);
            painter.fillStyle(trail === 0 ? FIRE : EMBER, 1 - trail / 4);
            painter.fillCircle(x, y, trail === 0 ? 2.4 : 1.4);
          }
          painter.fillStyle(PALE, 1);
          const x = torso.x + (hit.at.x - torso.x) * t;
          const y = torso.y + (hit.at.y - torso.y) * t - 18 * 4 * t * (1 - t);
          painter.fillCircle(x, y, 1.2);
        } else {
          paintBurst(painter, hit.at, 8, (age - DROPLET_FLIGHT) / 0.25, [FIRE, GOLD, PALE]);
        }
      }
    },
    // Its splash reaches nearby foes round a target with no area of its own.
    bounds: (x, y, radius) => boundsAround(x, y, Math.max(radius, AREA_NEARBY)),
  },
});

// --- Teinai's Heat ------------------------------------------------------
/** How long the ward takes to rise as it is placed, and to sink at its end, s. */
const WARD_RISE = 0.3;
const WARD_SINK = 0.5;
/** Its embers: how many drift in it, and how long one takes to rise and go out, s. */
const HEAT_EMBERS = 10;
const HEAT_EMBER_SECONDS = 2.2;
/** How high an ember rises before it goes out, world px. */
const HEAT_EMBER_RISE = 24;
/** Its shimmer: how many ticks waver up in it, and how long one takes, s. */
const HEAT_TICKS = 14;
const HEAT_TICK_SECONDS = 1.6;
/** The rim once it has cooled, as the ward ends. */
const COOLED = 0x8a4a22;
const HEAT_AFTERMATH = 0.6;
/** The least the edge shows while the ward holds, as it rises and sinks. */
const EDGE_LEAST = 0.3;

/** How far up the ward stands at `frame`, 0..1: rising as it is placed, sinking at its end. */
function wardUp(frame: GroundAuraFrame): number {
  if (frame.reducedMotion) {
    return 1;
  }
  const rise = clamp01((frame.clock - frame.startedAt) / WARD_RISE);
  const sink = clamp01((frame.endsAt - frame.clock) / WARD_SINK);
  return easeOut(Math.min(rise, sink));
}

/**
 * Teinai's Heat (#5299): a ward of heat haze, its dome a faint shimmer
 * with an ember-lit ring at its edge, the read of who is inside. Calm
 * inside, a few embers drifting up, and warm orange, never red.
 */
export const TEINAIS_HEAT: GroundAuraArt = {
  paintGround(painter, frame) {
    if (frame.clock >= frame.endsAt) {
      return;
    }
    const up = wardUp(frame);
    painter.fillStyle(PALE, 0.06 * up);
    painter.fillCircle(frame.x, frame.y, frame.radius);
    // The haze: a warm band just inside the edge.
    painter.lineStyle(frame.radius * 0.2, PALE, 0.12 * up);
    painter.strokeCircle(frame.x, frame.y, frame.radius * 0.9);
    if (frame.reducedMotion) {
      return;
    }
    // The shimmer: short pale ticks wavering up, the air over the heat.
    painter.lineStyle(1, PALE, 0.25 * up);
    for (let index = 0; index < HEAT_TICKS; index += 1) {
      const rise = (frame.clock / HEAT_TICK_SECONDS + noise(frame.seed, 980 + index)) % 1;
      const angle = 2 * Math.PI * noise(frame.seed, 1000 + index);
      const out = frame.radius * 0.8 * Math.sqrt(noise(frame.seed, 1020 + index));
      const x = frame.x + Math.cos(angle) * out + 1.5 * Math.sin(rise * 9 + index);
      const y = frame.y + Math.sin(angle) * out - rise * 10;
      painter.lineBetween(x, y, x, y - 4 * Math.sin(Math.PI * rise));
    }
    for (let index = 0; index < HEAT_EMBERS; index += 1) {
      const rise = (frame.clock / HEAT_EMBER_SECONDS + noise(frame.seed, 900 + index)) % 1;
      const angle = 2 * Math.PI * noise(frame.seed, 920 + index);
      const out = frame.radius * 0.85 * Math.sqrt(noise(frame.seed, 940 + index));
      const x = frame.x + Math.cos(angle) * out + 3 * Math.sin(rise * 6 + index);
      const y = frame.y + Math.sin(angle) * out - rise * HEAT_EMBER_RISE;
      painter.fillStyle(rise < 0.5 ? GOLD : FIRE, 0.8 * (1 - rise) * up);
      painter.fillCircle(x, y, 1 + 0.6 * noise(frame.seed, 960 + index));
    }
  },
  paintEdge(painter, frame) {
    if (frame.clock >= frame.endsAt) {
      return;
    }
    // The edge never fades out of sight while the ward holds: who is inside stays the read.
    const up = Math.max(wardUp(frame), EDGE_LEAST);
    // A faint skin over the dome, and two wavering bands in it.
    painter.fillStyle(PALE, 0.04 * up);
    painter.fillPoints(dome(frame, 1), true);
    const phase = flicker(frame.clock, frame.reducedMotion, 2);
    for (let band = 1; band <= 2; band += 1) {
      const share = 1 - band * 0.25 + 0.03 * Math.sin(phase + band * 1.9);
      painter.lineStyle(1, PALE, 0.16 * up);
      painter.strokePoints(dome(frame, share).slice(12), false);
    }
    // The edge: an ember-lit ring, orange under a hot gold line and a pale hairline.
    painter.lineStyle(4, FIRE, 0.35 * up);
    painter.strokeCircle(frame.x, frame.y, frame.radius);
    painter.lineStyle(1.8, GOLD, 0.7 * up);
    painter.strokeCircle(frame.x, frame.y, frame.radius);
    painter.lineStyle(0.8, PALE, 0.9 * up);
    painter.strokeCircle(frame.x, frame.y, frame.radius);
  },
  paintAftermath(painter, frame, alpha) {
    // The ring cools: a fading brown line where the edge was, and a last few embers.
    if (alpha <= 0) {
      return;
    }
    painter.lineStyle(2, COOLED, 0.6 * alpha);
    painter.strokeCircle(frame.x, frame.y, frame.radius);
    for (let index = 0; index < 4; index += 1) {
      const angle = 2 * Math.PI * noise(frame.seed, 1040 + index);
      const x = frame.x + Math.cos(angle) * frame.radius;
      const y = frame.y + Math.sin(angle) * frame.radius - (1 - alpha) * HEAT_EMBER_RISE * 0.5;
      painter.fillStyle(FIRE, 0.7 * alpha);
      painter.fillCircle(x, y, 1);
    }
  },
  // Its warm floor stands in for the ward's pale blue pool, which would cool it.
  poolShare: () => 0,
  aftermathSeconds: HEAT_AFTERMATH,
  bounds: (x, y, radius) => areaBox(x, y, radius, radius * DOME_RISE + HEAT_EMBER_RISE),
};
