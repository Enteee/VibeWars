/**
 * Water Magic's areas and wards (#5299, ADR-0070), slice 8 of #5273: a
 * pulsing vortex, a still ward, and four hexes struck over an area, in the
 * water family's language (water-strikes.ts): white ice over a teal
 * shadow, shards, frost creep and mist, blue only in thin glints. A ward
 * lies on the ground for many seconds in a fight, so its edge is the read
 * (who is inside) and its inside stays calm. Rust is not frost: a
 * corrosive teal-green, so it reads as its own hex.
 *
 * Every look is pure: the same frame paints the same shapes. Under reduced
 * motion the ward is a still ring and floor, the vortex a still spiral,
 * and a strike one still frame.
 */

import { noise } from "./meteor-shower.js";
import {
  ageOf,
  areaBox,
  bodyBounds,
  boundsAround,
  capped,
  chestOf,
  clamp01,
  easeOut,
  elapsed,
  holds,
  live,
  shoulder,
  TURN,
} from "./signature-kit.js";
import type {
  GroundAuraArt,
  GroundAuraFrame,
  GroundPulseArt,
  ImpactHit,
  OnBodyFrame,
  Point,
  Shake,
  SignaturePainter,
  SignatureTable,
  SkillSignature,
} from "./skill-signatures.js";
import {
  CYAN,
  DEEP_TEAL,
  ellipse,
  frostCreep,
  ICE,
  iceShards,
  MIST,
  paintCrystal,
  paintFlake,
  paintMist,
  TEAL,
} from "./water-strikes.js";

/** The lit rim a dark mark keeps on the darkest floors (#5289), and the wet a splash leaves. */
export const RIM = 0x9fd6d8;
const WET = 0x17282c;
/** Rust's corrosion (#5299): verdigris teal-green over a brown crust. */
const VERDIGRIS = 0x5aa58a;
const CORRODE = 0x7a5a3a;
const CRUST = 0x3a2a1c;

/** No jolt: water lands heavy, but it never rattles the screen. */
const STILL: Shake = { ms: 0, intensity: 0 };

/** A wet mark round `at`, `radius` across at `alpha`: dark water with a lit rim for dark floors. */
function paintWet(painter: SignaturePainter, at: Point, radius: number, alpha: number): void {
  if (alpha <= 0) {
    return;
  }
  painter.fillStyle(WET, 0.35 * alpha);
  painter.fillCircle(at.x, at.y, radius);
  painter.lineStyle(0.7, RIM, 0.45 * alpha);
  painter.strokeCircle(at.x, at.y, radius);
}

// --- Maelstrom ----------------------------------------------------------

/** Its foam arms, and how fast they turn inward, rad/s. */
const MAELSTROM_ARMS = 3;
const MAELSTROM_SPIN = 1.3;
/** How far round an arm winds from the rim to the eye, rad. */
const ARM_WIND = 0.75 * TURN;
/** The eye's share of the radius. */
const EYE = 0.22;
/** Each pulse's surge of spray off the arms, s, and how many drops each arm throws. */
const SURGE_SECONDS = 0.2;
const SURGE_DROPS = 5;
const MAELSTROM_AFTERMATH = 1.5;

/** The vortex's turn at `clock`: held under reduced motion. */
function vortexTurn(frame: GroundAuraFrame): number {
  return frame.reducedMotion ? 0 : (frame.clock - frame.startedAt) * MAELSTROM_SPIN;
}

/** The point `s` (0 at the rim, 1 at the eye) along arm `arm`, turned `turn` rad. */
function armAt(frame: GroundAuraFrame, arm: number, turn: number, s: number): Point {
  const angle = turn + (TURN * arm) / MAELSTROM_ARMS + ARM_WIND * s;
  const out = frame.radius * (1 - (1 - EYE) * s);
  return { x: frame.x + Math.cos(angle) * out, y: frame.y + Math.sin(angle) * out };
}

/** How strong the last pulse's surge still is, 1 as it lands, 0 after `SURGE_SECONDS`. */
function surgeOf(frame: { clock: number; pulses: readonly number[] }): number {
  let surge = 0;
  for (const pulse of frame.pulses) {
    const age = frame.clock - pulse;
    if (age >= 0 && age < SURGE_SECONDS) {
      surge = Math.max(surge, 1 - age / SURGE_SECONDS);
    }
  }
  return surge;
}

/**
 * Maelstrom (#5299): a churning vortex, foam arms winding inward round a
 * dark teal eye with a lit rim; each pulse throws a surge of spray off the
 * arms. It leaves a wet sheen that dries.
 */
export const MAELSTROM: GroundPulseArt = live({
  paintGround(painter, frame) {
    const turn = vortexTurn(frame);
    const surge = frame.reducedMotion ? 0 : surgeOf(frame);
    // Teal water, darker toward the heart, and ripples at its rim.
    painter.fillStyle(TEAL, 0.22);
    painter.fillCircle(frame.x, frame.y, frame.radius);
    painter.fillStyle(TEAL, 0.3);
    painter.fillCircle(frame.x, frame.y, frame.radius * 0.6);
    painter.lineStyle(1, MIST, 0.35);
    painter.strokeCircle(frame.x, frame.y, frame.radius * 0.86);
    painter.strokeCircle(frame.x, frame.y, frame.radius);
    // The eye: dark water, a lit rim so it reads on the darkest floor.
    painter.fillStyle(DEEP_TEAL, 0.55);
    painter.fillCircle(frame.x, frame.y, frame.radius * EYE);
    painter.lineStyle(1, RIM, 0.6);
    painter.strokeCircle(frame.x, frame.y, frame.radius * EYE);
    for (let arm = 0; arm < MAELSTROM_ARMS; arm += 1) {
      const points = Array.from({ length: 13 }, (_, step) => armAt(frame, arm, turn, step / 12));
      // Foam: a deep line under pale water and a white core, brighter as a pulse lands.
      painter.lineStyle(3.2, DEEP_TEAL, 0.6);
      painter.strokePoints(points, false);
      painter.lineStyle(2.4, MIST, 0.6);
      painter.strokePoints(points, false);
      painter.lineStyle(1, ICE, 0.7 + 0.3 * surge);
      painter.strokePoints(points.slice(0, 9), false);
    }
  },
  paintBurst(painter, frame) {
    const surge = frame.reducedMotion ? 0 : surgeOf(frame);
    if (surge <= 0) {
      return;
    }
    const out = 1 - surge;
    const turn = vortexTurn(frame);
    for (let arm = 0; arm < MAELSTROM_ARMS; arm += 1) {
      for (let drop = 0; drop < SURGE_DROPS; drop += 1) {
        const from = armAt(frame, arm, turn, 0.2 + 0.18 * drop);
        const angle = Math.atan2(from.y - frame.y, from.x - frame.x) + 0.6;
        const far = 4 + 10 * out * (0.6 + 0.4 * noise(frame.seed, 300 + arm * 8 + drop));
        painter.fillStyle(ICE, 0.9 * surge);
        painter.fillCircle(
          from.x + Math.cos(angle) * far,
          from.y + Math.sin(angle) * far - 6 * out * (1 - out),
          1.3,
        );
      }
    }
  },
  paintAir() {
    // The vortex stays low on the ground, under the bodies it churns.
  },
  paintAftermath(painter, frame, alpha) {
    paintWet(painter, frame, frame.radius * 0.8, alpha);
    painter.fillStyle(CYAN, 0.08 * alpha);
    painter.fillCircle(
      frame.x - frame.radius * 0.2,
      frame.y - frame.radius * 0.15,
      frame.radius * 0.3,
    );
  },
  poolShare: () => 0.5,
  aftermathSeconds: MAELSTROM_AFTERMATH,
  shake: STILL,
  ownFire: false,
  bounds: (x, y, radius) => areaBox(x, y, radius, 12),
});

// --- Ward Against Harm --------------------------------------------------

/** How far apart its edge crystals stand, world px, and how tall they grow. */
const WARD_GAP = 11;
const WARD_CRYSTAL = 8;
/** The most a crystal grows over `WARD_CRYSTAL`, as a share of it. */
const WARD_GROWTH = 0.75;
/** How long they take to grow as it is placed, and to sink and melt at its end, s. */
const WARD_RISE = 0.3;
const WARD_SINK = 0.6;
/** Its motes: how many rise in it, how long each takes, s, and how high, world px. */
const WARD_MOTES = 8;
const MOTE_SECONDS = 2.8;
const MOTE_FROM = 4;
const MOTE_RISE = 26;
const WARD_AFTERMATH = 1;
/** The least its edge shows while it holds, as it grows and sinks. */
const EDGE_LEAST = 0.3;

/** How far up the ward stands, 0..1: grown as it is placed, sunk at its end; whole under reduced motion. */
function wardUp(frame: GroundAuraFrame): number {
  if (frame.reducedMotion) {
    return 1;
  }
  const rise = clamp01((frame.clock - frame.startedAt) / WARD_RISE);
  const sink = clamp01((frame.endsAt - frame.clock) / WARD_SINK);
  return easeOut(Math.min(rise, sink));
}

/** How far its crystals sink as it ends, a share of their height, and how faint they are then. */
const WARD_SUNK = 0.4;
const SUNK_ALPHA = 0.6;
/** Their alpha while the ward holds. */
const CRYSTAL_ALPHA = 0.95;

/**
 * How tall its crystals stand, a share of their height, and their alpha:
 * grown from nothing as it is placed, sunk to `WARD_SUNK` at `SUNK_ALPHA`
 * at its end, where the aftermath's melting stubs take over unchanged.
 */
function wardCrystals(frame: GroundAuraFrame): { height: number; alpha: number } {
  if (frame.reducedMotion) {
    return { height: 1, alpha: CRYSTAL_ALPHA };
  }
  const rise = easeOut(clamp01((frame.clock - frame.startedAt) / WARD_RISE));
  const sink = easeOut(clamp01((frame.endsAt - frame.clock) / WARD_SINK));
  return {
    height: Math.min(rise, WARD_SUNK + (1 - WARD_SUNK) * sink),
    alpha: Math.min(
      CRYSTAL_ALPHA * Math.max(rise, EDGE_LEAST),
      SUNK_ALPHA + (CRYSTAL_ALPHA - SUNK_ALPHA) * sink,
    ),
  };
}

/** Its crystals round the edge at `height` of their size and `alpha`, far side first so the near ones stand over it. */
function paintWardCrystals(
  painter: SignaturePainter,
  frame: GroundAuraFrame,
  height: number,
  alpha: number,
): void {
  const spots = edgeSpots(frame)
    .map((spot, index) => ({ spot, index }))
    .sort((a, b) => a.spot.y - b.spot.y);
  for (const { spot, index } of spots) {
    const tall = WARD_CRYSTAL * (1 + WARD_GROWTH * noise(frame.seed, 460 + index)) * height;
    // Leaning a little outward, away from the centre, and a little at random.
    const outward = (0.15 * (spot.x - frame.x)) / frame.radius;
    const lean = outward + 0.15 * (noise(frame.seed, 480 + index) - 0.5);
    paintCrystal(painter, spot, tall, 2.6, lean, alpha);
  }
}

/** A hexagon of `radius` round the frame's centre, a corner up. */
function hexagon(frame: GroundAuraFrame, radius: number): Point[] {
  return Array.from({ length: 6 }, (_, index) => {
    const angle = TURN * (index / 6) - Math.PI / 2;
    return { x: frame.x + Math.cos(angle) * radius, y: frame.y + Math.sin(angle) * radius };
  });
}

/** The spots round the ward's edge its crystals stand on. */
function edgeSpots(frame: GroundAuraFrame): Point[] {
  const count = Math.max(8, Math.round((TURN * frame.radius) / WARD_GAP));
  return Array.from({ length: count }, (_, index) => {
    const angle = (TURN * index) / count;
    return {
      x: frame.x + Math.cos(angle) * frame.radius,
      y: frame.y + Math.sin(angle) * frame.radius,
    };
  });
}

/**
 * Ward Against Harm (#5299): a ring of standing ice crystals at its edge,
 * the boundary as the read; a faint frost glyph across the floor and slow
 * white motes rising inside. As it ends the crystals sink and melt.
 */
export const WARD_AGAINST_HARM: GroundAuraArt = {
  paintGround(painter, frame) {
    if (frame.clock >= frame.endsAt) {
      return;
    }
    const up = wardUp(frame);
    // The frost glyph: two hexagons, six spokes and a hub, faint, so the bodies stay the read.
    const glyph = frame.radius * 0.58;
    painter.lineStyle(1, MIST, 0.16 * up);
    painter.strokePoints(hexagon(frame, glyph), true);
    painter.strokePoints(hexagon(frame, frame.radius * 0.36), true);
    paintFlake(painter, frame, glyph, Math.PI / 6, 0.16 * up);
    painter.fillStyle(MIST, 0.16 * up);
    painter.fillCircle(frame.x, frame.y, 2);
    if (frame.reducedMotion) {
      return;
    }
    for (let index = 0; index < WARD_MOTES; index += 1) {
      const rise = (frame.clock / MOTE_SECONDS + noise(frame.seed, 400 + index)) % 1;
      const angle = TURN * noise(frame.seed, 420 + index);
      const out = frame.radius * 0.8 * Math.sqrt(noise(frame.seed, 440 + index));
      const x = frame.x + Math.cos(angle) * out;
      const y = frame.y + Math.sin(angle) * out - MOTE_FROM - rise * (MOTE_RISE - MOTE_FROM);
      const glow = Math.sin(Math.PI * rise) * up;
      painter.fillStyle(CYAN, 0.5 * glow);
      painter.fillCircle(x, y, 1.8);
      painter.fillStyle(0xffffff, 0.8 * glow);
      painter.fillCircle(x, y, 0.8);
    }
  },
  paintEdge(painter, frame) {
    if (frame.clock >= frame.endsAt) {
      return;
    }
    const up = wardUp(frame);
    // The line never fades out of sight while the ward holds: who is inside stays the read.
    const line = Math.max(up, EDGE_LEAST);
    // A deep, teal and ice line first, read on pale stone and dark grass alike, and plain where bodies stand on it.
    painter.lineStyle(3.2, DEEP_TEAL, 0.75 * line);
    painter.strokeCircle(frame.x, frame.y, frame.radius);
    painter.lineStyle(1.6, TEAL, 0.9 * line);
    painter.strokeCircle(frame.x, frame.y, frame.radius);
    painter.lineStyle(0.8, ICE, line);
    painter.strokeCircle(frame.x, frame.y, frame.radius);
    const crystals = wardCrystals(frame);
    paintWardCrystals(painter, frame, crystals.height, crystals.alpha);
  },
  paintAftermath(painter, frame, alpha) {
    // The crystals melt where they stood: sunk stubs over small wet marks, drying.
    for (const spot of edgeSpots(frame)) {
      paintWet(painter, spot, 2.6, alpha);
    }
    paintWardCrystals(painter, frame, WARD_SUNK, SUNK_ALPHA * alpha);
  },
  poolShare: () => 1,
  aftermathSeconds: WARD_AFTERMATH,
  bounds: (x, y, radius) => areaBox(x, y, radius, WARD_CRYSTAL * (1 + WARD_GROWTH) + MOTE_RISE),
};

// --- Deep Freeze --------------------------------------------------------

/** How long the frost takes to burst out to the area's edge, and the rime it leaves to fade, s. */
const FREEZE_BURST = 0.35;
const FREEZE_SECONDS = 2;
/** How many crystals burst out, and the rime flecks it leaves on the ground. */
const FREEZE_SHARDS = 16;
const RIME_FLECKS = 22;

/**
 * Deep Freeze (#5299): frost explodes across the area, white crystals
 * bursting out to its edge, and leaves rime on the ground that fades.
 */
export const DEEP_FREEZE: SkillSignature = capped({
  impact: {
    life: () => FREEZE_SECONDS,
    paintGround(painter, frame) {
      const age = ageOf(frame);
      const out = easeOut(clamp01(age / FREEZE_BURST));
      const fade = 1 - clamp01((age - FREEZE_BURST) / (FREEZE_SECONDS - FREEZE_BURST));
      const reach = frame.radius * out;
      painter.fillStyle(CYAN, 0.16 * fade);
      painter.fillCircle(frame.at.x, frame.at.y, reach);
      painter.lineStyle(1.6, TEAL, 0.6 * fade);
      painter.strokeCircle(frame.at.x, frame.at.y, reach);
      painter.lineStyle(0.8, ICE, 0.8 * fade);
      painter.strokeCircle(frame.at.x, frame.at.y, reach - 1);
      for (let fleck = 0; fleck < RIME_FLECKS; fleck += 1) {
        const angle = TURN * noise(frame.seed, 1000 + fleck);
        const far = reach * Math.sqrt(noise(frame.seed, 1020 + fleck));
        const at = { x: frame.at.x + Math.cos(angle) * far, y: frame.at.y + Math.sin(angle) * far };
        const long = 2 + 2 * noise(frame.seed, 1040 + fleck);
        painter.lineStyle(1.2, TEAL, 0.5 * fade);
        painter.lineBetween(at.x - long, at.y + 0.6, at.x + long, at.y + 0.6);
        painter.lineStyle(0.8, ICE, 0.85 * fade);
        painter.lineBetween(at.x - long, at.y, at.x + long, at.y);
      }
    },
    paintAir(painter, frame) {
      const age = frame.reducedMotion ? FREEZE_BURST * 0.5 : ageOf(frame);
      const t = age / (FREEZE_BURST * 1.6);
      if (t < 0.25 && !frame.reducedMotion) {
        painter.fillStyle(ICE, 0.5 * (1 - t / 0.25));
        painter.fillCircle(frame.at.x, frame.at.y, frame.radius * 0.35);
      }
      iceShards(painter, frame.at, FREEZE_SHARDS, frame.radius, t, frame.seed, 5);
    },
    bounds: boundsAround,
  },
  onBody: frostCreep("rime"),
});

// --- Frozen Burst -------------------------------------------------------

/** How long its nova takes to run out to the nearby radius, s, and how many shards ride it. */
const NOVA_SECONDS = 0.4;
const NOVA_SHARDS = 14;

/**
 * Frozen Burst (#5299): an ice nova out from the caster, a ring of shards
 * shooting outward to the nearby radius.
 */
export const FROZEN_BURST: SkillSignature = capped({
  impact: {
    life: () => NOVA_SECONDS + 0.2,
    paintGround(painter, frame) {
      const u = frame.reducedMotion ? 0.6 : clamp01(ageOf(frame) / NOVA_SECONDS);
      const fade = frame.reducedMotion ? 0.8 : 1 - clamp01((ageOf(frame) - NOVA_SECONDS) / 0.2);
      const reach = frame.radius * easeOut(u);
      painter.lineStyle(4, TEAL, 0.45 * fade);
      painter.strokeCircle(frame.at.x, frame.at.y, reach);
      painter.lineStyle(1.4, ICE, 0.9 * fade);
      painter.strokeCircle(frame.at.x, frame.at.y, reach);
      painter.fillStyle(MIST, 0.15 * fade * (1 - u));
      painter.fillCircle(frame.at.x, frame.at.y, reach);
    },
    paintAir(painter, frame) {
      const u = frame.reducedMotion ? 0.6 : clamp01(ageOf(frame) / NOVA_SECONDS);
      const fade = frame.reducedMotion ? 0.8 : 1 - clamp01((ageOf(frame) - NOVA_SECONDS) / 0.2);
      if (fade <= 0) {
        return;
      }
      const reach = frame.radius * easeOut(u);
      for (let shard = 0; shard < NOVA_SHARDS; shard += 1) {
        const angle = (TURN * (shard + 0.3 * noise(frame.seed, 1100 + shard))) / NOVA_SHARDS;
        const along = { x: Math.cos(angle), y: Math.sin(angle) };
        const tip = { x: frame.at.x + along.x * reach, y: frame.at.y + along.y * reach - 4 };
        const back = { x: tip.x - along.x * 9, y: tip.y - along.y * 9 };
        const side = { x: -along.y * 2.2, y: along.x * 2.2 };
        painter.fillStyle(TEAL, 0.85 * fade);
        painter.fillTriangle(tip.x, tip.y, back.x, back.y, back.x + side.x, back.y + side.y);
        painter.fillStyle(ICE, fade);
        painter.fillTriangle(tip.x, tip.y, back.x, back.y, back.x - side.x, back.y - side.y);
      }
    },
    bounds: boundsAround,
  },
  onBody: frostCreep("needle"),
});

// --- Mirror of Ice ------------------------------------------------------

/** How long a pane of ice stands before it shatters, and the shatter, s. */
const PANE_HOLD = 0.15;
const PANE_SECONDS = 0.5;

/** A pane of ice standing at `at`, `t` 0..1 through its strike: lit, then shattering outward. */
function paintPane(painter: SignaturePainter, at: Point, t: number, seed: number): void {
  const standing = 1 - clamp01((t - PANE_HOLD / PANE_SECONDS) * 4);
  if (standing > 0) {
    const top = at.y - 30;
    painter.fillStyle(CYAN, 0.45 * standing);
    painter.fillPoints(
      [
        { x: at.x - 11, y: at.y - 4 },
        { x: at.x + 11, y: at.y - 4 },
        { x: at.x + 9, y: top },
        { x: at.x - 9, y: top },
      ],
      true,
    );
    painter.lineStyle(1.4, TEAL, 0.8 * standing);
    painter.strokePoints(
      [
        { x: at.x - 11, y: at.y - 4 },
        { x: at.x + 11, y: at.y - 4 },
        { x: at.x + 9, y: top },
        { x: at.x - 9, y: top },
      ],
      true,
    );
    painter.lineStyle(0.8, 0xffffff, 0.9 * standing);
    painter.lineBetween(at.x - 7, top + 3, at.x - 3, at.y - 8);
  }
  const burst = (t * PANE_SECONDS - PANE_HOLD) / (PANE_SECONDS - PANE_HOLD);
  if (burst >= 0) {
    iceShards(painter, { x: at.x, y: at.y - 16 }, 10, 26, burst, seed, 5);
  }
}

/**
 * Mirror of Ice (#5299): a pane of ice flashes up and shatters outward.
 * The strike carries the caster but not the ally (only the foes it hit),
 * so only the caster's pane is drawn; the foes it hit each take a small
 * cold shatter.
 */
export const MIRROR_OF_ICE: SkillSignature = capped({
  impact: {
    life: () => PANE_SECONDS,
    paintGround(painter, frame) {
      const t = frame.reducedMotion ? 0.2 : clamp01(ageOf(frame) / PANE_SECONDS);
      for (const hit of frame.hits) {
        paintMist(painter, hit.at, 10, 1 - t, frame.seed);
      }
    },
    paintAir(painter, frame) {
      const t = frame.reducedMotion ? 0.2 : clamp01(ageOf(frame) / PANE_SECONDS);
      if (frame.casterFeet !== undefined) {
        paintPane(painter, frame.casterFeet, t, frame.seed);
      }
      for (const [index, hit] of frame.hits.entries()) {
        iceShards(painter, chestOf(hit), 6, 14, t, frame.seed * 13 + index, 4);
      }
    },
    bounds: boundsAround,
  },
  onBody: frostCreep("pane"),
});

// --- Rust ---------------------------------------------------------------

/** How long its corrosive splash lasts, s, and how many drops it throws off each foe. */
const RUST_SECONDS = 0.5;
const RUST_DROPS = 8;
/** How many flakes crust each hand, and how long they take to spread as it lands, s. */
const RUST_FLAKES = 4;
const RUST_SPREAD = 0.4;

/** A corrosive splash on `hit`, `t` 0..1 through it: teal-green drops and a stain at the feet. */
function paintCorrosion(painter: SignaturePainter, hit: ImpactHit, t: number, seed: number): void {
  const fade = 1 - clamp01(t);
  if (fade <= 0) {
    return;
  }
  const chest = chestOf(hit);
  const out = easeOut(clamp01(t));
  for (let drop = 0; drop < RUST_DROPS; drop += 1) {
    const angle = TURN * ((drop + noise(seed, 1200 + drop) * 0.6) / RUST_DROPS);
    const far = 14 * out * (0.5 + 0.5 * noise(seed, 1220 + drop));
    painter.fillStyle(drop % 3 === 0 ? CORRODE : VERDIGRIS, 0.9 * fade);
    painter.fillCircle(
      chest.x + Math.cos(angle) * far,
      chest.y + Math.sin(angle) * far * 0.7 + 8 * out * out,
      1.6 - 0.6 * out,
    );
  }
  painter.fillStyle(VERDIGRIS, 0.35 * fade);
  painter.fillCircle(chest.x, chest.y, 6 * (1 - out) + 2);
}

/** Rust's flakes on the hands of the body in `frame`: corrosion, spreading as it lands. */
function paintRustHands(painter: SignaturePainter, frame: OnBodyFrame): void {
  if (!holds(frame)) {
    return;
  }
  const spread = frame.reducedMotion ? 1 : easeOut(clamp01(elapsed(frame) / RUST_SPREAD));
  for (const side of [-1, 1] as const) {
    const hand = shoulder(frame.at, frame.radius, frame.tall * 0.55, side);
    for (let flake = 0; flake < RUST_FLAKES; flake += 1) {
      const key = (side + 1) * 10 + flake;
      const x = hand.x + (noise(frame.seed, 1300 + key) - 0.5) * 6;
      const y = hand.y + (noise(frame.seed, 1320 + key) - 0.5) * 6;
      const size = (1.4 + noise(frame.seed, 1340 + key)) * spread;
      painter.fillStyle(CRUST, 0.85);
      painter.fillCircle(x + 0.4, y + 0.5, size + 0.4);
      painter.fillStyle(flake % 2 === 0 ? VERDIGRIS : CORRODE, 0.95);
      painter.fillCircle(x, y, size);
    }
  }
}

/**
 * Rust (#5299): a corrosive teal-green splash on the foe and those beside
 * it; on the body, flaky corrosion at the hands, where signets are worn.
 */
export const RUST: SkillSignature = capped({
  impact: {
    life: () => RUST_SECONDS,
    paintGround(painter, frame) {
      const t = frame.reducedMotion ? 0.3 : ageOf(frame) / RUST_SECONDS;
      for (const hit of frame.hits) {
        painter.fillStyle(VERDIGRIS, 0.25 * (1 - clamp01(t)));
        painter.fillPoints(ellipse(hit.at, 9, 0.5), true);
      }
    },
    paintAir(painter, frame) {
      const t = frame.reducedMotion ? 0.3 : ageOf(frame) / RUST_SECONDS;
      for (const [index, hit] of frame.hits.entries()) {
        paintCorrosion(painter, hit, t, frame.seed * 17 + index);
      }
    },
    bounds: boundsAround,
  },
  onBody: {
    paintUnder() {
      // Rust sits on the hands, over the body.
    },
    paintOver: paintRustHands,
    bounds: bodyBounds(1.3, 6),
  },
});

export const WATER_AREAS_SIGNATURES: SignatureTable = {
  // Water Magic strikes and projectiles (#5296).
  "elementalist.maelstrom": { groundPulse: MAELSTROM },
  "elementalist.ward-against-harm": { groundAura: WARD_AGAINST_HARM },
  "elementalist.deep-freeze": DEEP_FREEZE,
  "elementalist.frozen-burst": FROZEN_BURST,
  "elementalist.mirror-of-ice": MIRROR_OF_ICE,
  "elementalist.rust": RUST,
};
