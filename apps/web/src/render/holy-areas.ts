/**
 * Smiting Prayers' areas (#5331, ADR-0070), Monk slice 1 of #5273, in the
 * Holy family's language (holy-strikes.ts): judgement from above, light
 * falling onto a spot in a warm-edged shaft. A symbol on the ground lies
 * at the foe's spot and is a square and a cross, never a ring under the
 * caster: that is the elite sigil's place (#5274). Kirin's Wrath is
 * centred on the caster, but as a fence of standing spikes, not a disc.
 *
 * Every look is pure: the same frame paints the same shapes. Under reduced
 * motion the symbol stands at its resting line, the column without its
 * throb, and every one of Kirin's spikes lit, with no sweep.
 */

import { noise } from "./meteor-shower.js";
import { areaBox, clamp01, live, TURN } from "./signature-kit.js";
import type {
  GroundPulseArt,
  GroundPulseFrame,
  Point,
  Shake,
  SignaturePainter,
  SignatureTable,
} from "./skill-signatures.js";
import {
  HOLY_CORE,
  HOLY_EDGE,
  HOLY_GLOW,
  HOLY_GOLD,
  HOLY_LIGHT,
  holyMotes,
  holyRay,
  RAY_HEIGHT,
} from "./holy-strikes.js";
import { ellipse } from "./water-strikes.js";

/** Smiting never jolts the camera: it is crisp, not heavy. */
const STILL: Shake = { ms: 0, intensity: 0 };
/** How flat a mark on the ground lies: its depth for its width. */
const FLAT = 0.5;
/** The least an area fades to in its last second; its aftermath carries it on to nothing. */
const END_FLOOR = 0.3;
const AFTERMATH = 0.5;

/** How far through `seconds` the last pulse is, 0..1, or `undefined` once it has played. */
function pulseOf(frame: GroundPulseFrame, seconds: number): number | undefined {
  if (frame.reducedMotion) {
    return undefined;
  }
  let latest: number | undefined;
  for (const pulse of frame.pulses) {
    const age = frame.clock - pulse;
    if (age >= 0 && age < seconds) {
      latest = latest === undefined ? age / seconds : Math.min(latest, age / seconds);
    }
  }
  return latest;
}

/** How bright an area still is: whole until its last second, then down to `END_FLOOR`. */
function endFade(frame: GroundPulseFrame): number {
  return END_FLOOR + (1 - END_FLOOR) * clamp01(frame.endsAt - frame.clock);
}

/** The area's centre. */
function centreOf(frame: GroundPulseFrame): Point {
  return { x: frame.x, y: frame.y };
}

// --- Symbol of Wrath ----------------------------------------------------

/** The symbol's half-width, px, and how long a pulse flares it, s. */
const SYMBOL_RADIUS = 16;
const SYMBOL_FLARE = 0.2;
const SYMBOL_MOTES = 6;

/** A square and a cross etched in light on the ground at `at`, seen at a slant, `flare` 0..1 brighter. */
function paintSymbol(painter: SignaturePainter, at: Point, flare: number, alpha: number): void {
  const half = SYMBOL_RADIUS;
  const deep = half * FLAT;
  const cross = half * 1.35;
  const square = [
    { x: at.x - half, y: at.y - deep },
    { x: at.x + half, y: at.y - deep },
    { x: at.x + half, y: at.y + deep },
    { x: at.x - half, y: at.y + deep },
  ];
  if (flare > 0) {
    painter.fillStyle(HOLY_GLOW, 0.3 * flare * alpha);
    painter.fillPoints(ellipse(at, half * 1.4, FLAT), true);
  }
  const width = 1.5 + flare * 0.8;
  for (const [line, colour, shown] of [
    [width * 2, HOLY_EDGE, 0.6],
    [width, HOLY_GOLD, 0.95],
    [width * 0.45, HOLY_CORE, 0.6 + 0.4 * flare],
  ] as const) {
    painter.lineStyle(line, colour, shown * alpha);
    painter.strokePoints(square, true);
    painter.lineBetween(at.x - cross, at.y, at.x + cross, at.y);
    painter.lineBetween(at.x, at.y - cross * FLAT, at.x, at.y + cross * FLAT);
  }
}

/**
 * Symbol of Wrath (#5331): a gold square and cross etched on the ground
 * at the foe's spot. Each pulse its lines flare, a thin ray drops on its
 * centre and motes rise. It fades out in its last second.
 */
export const SYMBOL_OF_WRATH: GroundPulseArt = live({
  paintGround(painter, frame) {
    const pulse = pulseOf(frame, SYMBOL_FLARE);
    const flare = pulse === undefined ? 0 : 1 - pulse;
    paintSymbol(painter, centreOf(frame), flare, endFade(frame));
  },
  paintBurst(painter, frame) {
    const pulse = pulseOf(frame, SYMBOL_FLARE);
    if (pulse !== undefined) {
      holyMotes(painter, centreOf(frame), SYMBOL_MOTES, 8, frame.seed, pulse, endFade(frame));
    }
  },
  paintAir(painter, frame) {
    const pulse = pulseOf(frame, SYMBOL_FLARE);
    if (pulse !== undefined) {
      holyRay(painter, centreOf(frame), 3, RAY_HEIGHT, 0.15 + pulse * 1.85, endFade(frame));
    }
  },
  paintAftermath(painter, frame, alpha) {
    if (alpha > 0) {
      paintSymbol(painter, centreOf(frame), 0, END_FLOOR * alpha);
    }
  },
  poolShare: () => 0.5,
  aftermathSeconds: AFTERMATH,
  shake: STILL,
  ownFire: false,
  bounds: (x, y, radius) => areaBox(x, y, radius, RAY_HEIGHT),
});

// --- Ray of Judgment ----------------------------------------------------

/** The column's width and the glow under it, px; how long a pulse throbs, s; its sparks. */
const COLUMN_WIDTH = 12;
const COLUMN_GLOW = 20;
const THROB_SECONDS = 0.25;
const THROB_SPARKS = 8;
/** How strong the column stands over the bodies in it, so they stay seen through it. */
const COLUMN_ALPHA = 0.75;

/**
 * Ray of Judgment (#5331): a thick, steady column of light onto the spot
 * with the ground glowing under it. Each pulse a brighter throb runs down
 * it, with white-hot sparks at its base. In its last second it thins and
 * fades. Burning is the condition's own look.
 */
export const RAY_OF_JUDGMENT: GroundPulseArt = live({
  paintGround(painter, frame) {
    const pulse = pulseOf(frame, THROB_SECONDS);
    const throb = pulse === undefined ? 0 : 1 - pulse;
    const fade = endFade(frame);
    painter.fillStyle(HOLY_EDGE, 0.3 * fade);
    painter.fillPoints(ellipse(centreOf(frame), COLUMN_GLOW, FLAT), true);
    painter.fillStyle(HOLY_GLOW, (0.5 + 0.3 * throb) * fade);
    painter.fillPoints(ellipse(centreOf(frame), COLUMN_GLOW * 0.85, FLAT), true);
  },
  paintBurst(painter, frame) {
    const pulse = pulseOf(frame, THROB_SECONDS);
    if (pulse === undefined) {
      return;
    }
    const pulseIndex = frame.pulses.filter((at) => at <= frame.clock).length;
    for (let spark = 0; spark < THROB_SPARKS; spark += 1) {
      const index = pulseIndex * THROB_SPARKS + spark;
      const angle = noise(frame.seed, 1000 + index) * TURN;
      const out = COLUMN_WIDTH * (0.5 + 0.6 * noise(frame.seed, 1100 + index)) * (0.6 + pulse);
      painter.fillStyle(HOLY_CORE, 0.95 * (1 - pulse));
      painter.fillCircle(
        frame.x + Math.cos(angle) * out,
        frame.y + Math.sin(angle) * out * FLAT - 6 * pulse * noise(frame.seed, 1200 + index),
        1.2,
      );
    }
  },
  paintAir(painter, frame) {
    const pulse = pulseOf(frame, THROB_SECONDS);
    const fade = endFade(frame);
    const width = COLUMN_WIDTH * fade;
    holyRay(painter, centreOf(frame), width, RAY_HEIGHT, 1, COLUMN_ALPHA * fade);
    if (pulse !== undefined) {
      holyRay(painter, centreOf(frame), width * 0.55, RAY_HEIGHT, 1, 0.5 * (1 - pulse) * fade);
    }
  },
  paintAftermath(painter, frame, alpha) {
    if (alpha > 0) {
      painter.fillStyle(HOLY_GLOW, 0.5 * END_FLOOR * alpha);
      painter.fillPoints(ellipse(centreOf(frame), COLUMN_GLOW * 0.85, FLAT), true);
    }
  },
  poolShare: () => 0.5,
  aftermathSeconds: AFTERMATH,
  shake: STILL,
  ownFire: false,
  bounds: (x, y, radius) => areaBox(x, y, radius, RAY_HEIGHT),
});

// --- Kirin's Wrath ------------------------------------------------------

/** How many spikes stand round the ring, how tall, px, and how long a pulse's sweep takes, s. */
const SPIKES = 16;
const SPIKE_HEIGHT = 10;
const SPIKE_LIT = 8;
const SWEEP_SECONDS = 0.3;
/** How far behind the sweep's head a spike stays lit, rad, and how dim the rest stand. */
const SWEEP_TRAIL = 1.2;
const SPIKE_DIM = 0.25;

/** How lit spike `index` is, 0.25..1: all of them under reduced motion, else the sweep's trail. */
function spikeLit(frame: GroundPulseFrame, index: number): number {
  if (frame.reducedMotion) {
    return 1;
  }
  const pulse = pulseOf(frame, SWEEP_SECONDS);
  if (pulse === undefined) {
    return SPIKE_DIM;
  }
  // The sweep runs once round as the pulse plays; a spike lights as it passes, then dims behind it.
  const behind = pulse * TURN - (index / SPIKES) * TURN;
  return behind < 0 ? SPIKE_DIM : Math.max(SPIKE_DIM, 1 - behind / SWEEP_TRAIL);
}

/** The spikes on one side of the ring: those behind the caster, or before. */
function paintSpikes(painter: SignaturePainter, frame: GroundPulseFrame, back: boolean): void {
  const fade = endFade(frame);
  for (let index = 0; index < SPIKES; index += 1) {
    const angle = (index / SPIKES) * TURN;
    if (Math.sin(angle) < 0 !== back) {
      continue;
    }
    const lit = spikeLit(frame, index);
    const base = {
      x: frame.x + Math.cos(angle) * frame.radius,
      y: frame.y + Math.sin(angle) * frame.radius * FLAT,
    };
    const height = SPIKE_HEIGHT + SPIKE_LIT * lit;
    const width = 1.4 + lit;
    for (const [share, colour, shown, tall] of [
      [1.5, HOLY_EDGE, 0.55, 1],
      [1, lit > 0.6 ? HOLY_LIGHT : HOLY_GOLD, 0.5 + 0.5 * lit, 1],
      [0.4, HOLY_CORE, lit > 0.6 ? lit : 0, 0.85],
    ] as const) {
      if (shown <= 0) {
        continue;
      }
      painter.fillStyle(colour, shown * fade);
      painter.fillTriangle(
        base.x - width * share,
        base.y,
        base.x + width * share,
        base.y,
        base.x,
        base.y - height * tall,
      );
    }
  }
}

/**
 * Kirin's Wrath (#5331): a fence of short light spikes on a ring round
 * the caster's spot. Each pulse a sweep runs round it, lighting them in
 * turn. The spikes behind the caster stand under the bodies, the ones in
 * front over them.
 */
export const KIRINS_WRATH: GroundPulseArt = live({
  paintGround(painter, frame) {
    const fade = endFade(frame);
    const ring = ellipse(centreOf(frame), frame.radius, FLAT);
    painter.lineStyle(1.6, HOLY_EDGE, 0.45 * fade);
    painter.strokePoints(ring, true);
    painter.lineStyle(0.8, HOLY_GOLD, 0.7 * fade);
    painter.strokePoints(ring, true);
  },
  paintBurst(painter, frame) {
    paintSpikes(painter, frame, true);
  },
  paintAir(painter, frame) {
    paintSpikes(painter, frame, false);
  },
  paintAftermath(painter, frame, alpha) {
    if (alpha > 0) {
      painter.lineStyle(0.8, HOLY_GOLD, 0.7 * END_FLOOR * alpha);
      painter.strokePoints(ellipse(centreOf(frame), frame.radius, FLAT), true);
    }
  },
  poolShare: () => 0.4,
  aftermathSeconds: AFTERMATH,
  shake: STILL,
  ownFire: false,
  bounds: (x, y, radius) => areaBox(x, y, radius, SPIKE_HEIGHT + SPIKE_LIT),
});

export const HOLY_AREAS_SIGNATURES: SignatureTable = {
  // Smiting Prayers: strikes, shot and areas (#5331).
  "monk.symbol-of-wrath": { groundPulse: SYMBOL_OF_WRATH },
  "monk.ray-of-judgment": { groundPulse: RAY_OF_JUDGMENT },
  "monk.kirins-wrath": { groundPulse: KIRINS_WRATH },
};
