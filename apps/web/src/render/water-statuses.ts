/**
 * Water Magic's hexes and enchantments (#5305, ADR-0070), slice 9 of
 * #5273: a look per status on the body that carries it, in the water
 * language of #5296 (white ice over a deep teal shadow, crystalline and
 * heavy, mist with a lit rim). As with Fire's (#5283) and Air's (#5293),
 * each is a small mark in a band of its own: the four slows at the feet
 * and shins, each its own shape so they stay told apart from each other
 * and from #5296's frost creep; Blurred Vision across the eyes; the
 * armours on the body; Mist Form in its lower half; Swirling Aura round
 * the waist. Saturated blue marks friends, so none of them fills with it.
 *
 * Under reduced motion each holds a still frame: no chips, no chain sway,
 * no orbit, no shimmer, no streaming wisps.
 */

import { noise } from "./meteor-shower.js";
import {
  bodyBounds,
  clamp01,
  easeOut,
  elapsed,
  type Ellipse,
  feetOf,
  holds,
  none,
  on,
  TURN,
  upBody,
} from "./signature-kit.js";
import { RIM } from "./water-areas.js";
import type {
  OnBodyFrame,
  Point,
  SignaturePainter,
  SignatureTable,
  SkillSignature,
} from "./skill-signatures.js";
import {
  CYAN,
  DEEP_TEAL,
  ellipse,
  ICE,
  iceShards,
  MIST,
  paintMist,
  TEAL,
} from "./water-strikes.js";

/** How long a status takes to settle on the body after it lands, s. */
const GROW_SECONDS = 0.3;

/** How far it has grown on, 0..1: whole under reduced motion. */
function grownOf(frame: OnBodyFrame): number {
  return frame.reducedMotion ? 1 : easeOut(clamp01(elapsed(frame) / GROW_SECONDS));
}

/** The way a body walks, for motion: none under reduced motion. */
function walking(frame: OnBodyFrame): Point | undefined {
  return frame.reducedMotion ? undefined : frame.moving;
}

/** Whether an angle round a body lies on its near half, down the screen. */
function near(angle: number): boolean {
  return Math.sin(angle) >= 0;
}

/** `painter`, every fill and line `alpha` as strong: an end beat thinning out (#5313). */
export function fading(painter: SignaturePainter, alpha: number): SignaturePainter {
  return {
    fillStyle: (colour, strength) => painter.fillStyle(colour, strength * alpha),
    lineStyle: (width, colour, strength) => painter.lineStyle(width, colour, strength * alpha),
    fillCircle: (x, y, radius) => painter.fillCircle(x, y, radius),
    fillPoints: (points, close) => painter.fillPoints(points, close),
    strokePoints: (points, close) => painter.strokePoints(points, close),
    fillTriangle: (x0, y0, x1, y1, x2, y2) => painter.fillTriangle(x0, y0, x1, y1, x2, y2),
    lineBetween: (x0, y0, x1, y1) => painter.lineBetween(x0, y0, x1, y1),
    strokeCircle: (x, y, radius) => painter.strokeCircle(x, y, radius),
  };
}

// --- Ice Prison: a smooth ice block over the feet ------------------------

/** The block's reach round the feet, and its height, a share of the body's. */
const PRISON_SHARE = 0.62;
const PRISON_TALL = 0.2;
const PRISON_POINTS = 10;

/**
 * The block's half, near or far: its wall between the feet ellipse and the
 * same ellipse lifted to the shins. Smooth, never cracked (that is
 * Shatterstone's), with a teal shadow along its foot and a lit top edge.
 */
function paintBlock(painter: SignaturePainter, frame: OnBodyFrame, front: boolean): void {
  if (!holds(frame)) {
    return;
  }
  const feet = feetOf(frame);
  const lift = frame.tall * PRISON_TALL * grownOf(frame);
  const [from, to] = front ? [0, Math.PI] : [Math.PI, TURN];
  const foot: Point[] = [];
  const top: Point[] = [];
  for (let k = 0; k < PRISON_POINTS; k += 1) {
    const angle = from + ((to - from) * k) / (PRISON_POINTS - 1);
    foot.push(on(feet, angle, PRISON_SHARE));
    top.push(on(feet, angle, PRISON_SHARE, lift));
  }
  const wall = [...foot, ...[...top].reverse()];
  if (!front) {
    // The far wall, seen from inside: shadowed.
    painter.fillStyle(DEEP_TEAL, 0.7);
    painter.fillPoints(wall, true);
    painter.lineStyle(1, ICE, 0.7);
    painter.strokePoints(top, false);
    return;
  }
  // Its top face, frosted: the feet stand in it, seen dimly through.
  const face = Array.from({ length: 2 * PRISON_POINTS }, (_, k) =>
    on(feet, (TURN * k) / (2 * PRISON_POINTS), PRISON_SHARE, lift),
  );
  painter.fillStyle(CYAN, 0.6);
  painter.fillPoints(face, true);
  painter.lineStyle(0.8, 0xffffff, 0.7);
  painter.strokePoints(face, true);
  painter.fillStyle(ICE, 0.85);
  painter.fillPoints(wall, true);
  // Its lower third in shadow, so it stands on pale stone.
  painter.fillStyle(CYAN, 0.8);
  const band = foot.map((point) => ({ x: point.x, y: point.y - lift * 0.35 }));
  painter.fillPoints([...foot, ...band.reverse()], true);
  // Two smooth facets catch the light.
  for (const k of [3, 6]) {
    const low = foot[k] ?? feet;
    const high = top[k] ?? feet;
    painter.lineStyle(0.8, 0xffffff, 0.55);
    painter.lineBetween(low.x, low.y - 1, high.x, high.y + 1);
  }
  painter.lineStyle(1.6, DEEP_TEAL, 0.75);
  painter.strokePoints(foot, false);
  painter.lineStyle(1, 0xffffff, 0.9);
  painter.strokePoints(top, false);
}

export const ICE_PRISON: SkillSignature = {
  onBody: {
    paintUnder(painter, frame) {
      paintBlock(painter, frame, false);
    },
    paintOver(painter, frame) {
      paintBlock(painter, frame, true);
    },
    bounds: bodyBounds(1.5, 4),
  },
};

// --- Teinai's Prison: a cage of ice bars round the ankles ----------------

const CAGE_BARS = 12;
const CAGE_SHARE = 0.92;
const CAGE_TALL = 0.32;

/** The cage's half: thin upright bars, teal-edged, between a foot ring and a top ring. */
function paintCage(painter: SignaturePainter, frame: OnBodyFrame, front: boolean): void {
  if (!holds(frame)) {
    return;
  }
  const feet = feetOf(frame);
  const lift = frame.tall * CAGE_TALL * grownOf(frame);
  for (let bar = 0; bar < CAGE_BARS; bar += 1) {
    const angle = (TURN * (bar + 0.5)) / CAGE_BARS;
    if (near(angle) !== front) {
      continue;
    }
    const low = on(feet, angle, CAGE_SHARE);
    const high = on(feet, angle, CAGE_SHARE, lift);
    painter.lineStyle(2.2, TEAL, front ? 0.85 : 0.55);
    painter.lineBetween(low.x, low.y, high.x, high.y);
    painter.lineStyle(0.9, ICE, front ? 1 : 0.7);
    painter.lineBetween(low.x - 0.4, low.y, high.x - 0.4, high.y);
  }
  const [from, to] = front ? [0, Math.PI] : [Math.PI, TURN];
  for (const up of [0, lift]) {
    const ring = Array.from({ length: 9 }, (_, k) =>
      on(feet, from + ((to - from) * k) / 8, CAGE_SHARE, up),
    );
    painter.lineStyle(1.4, DEEP_TEAL, front ? 0.7 : 0.45);
    painter.strokePoints(ring, false);
    painter.lineStyle(0.7, ICE, front ? 0.9 : 0.6);
    painter.strokePoints(ring, false);
  }
}

export const TEINAIS_PRISON: SkillSignature = {
  onBody: {
    paintUnder(painter, frame) {
      paintCage(painter, frame, false);
    },
    paintOver(painter, frame) {
      paintCage(painter, frame, true);
    },
    bounds: bodyBounds(1.5, 4),
  },
};

// --- Winter's Embrace: frost tendrils round the legs ---------------------

const TENDRILS = 3;
const TENDRIL_POINTS = 12;
/** How high the tendrils climb, a share of the body's height, and how wide they wind, radii. */
const TENDRIL_TALL = 0.42;
const TENDRIL_WIDE = 0.5;
const TENDRIL_TURNS = 1.25;
/** A step while it walks, s: each one chips ice off the tendrils. */
const STEP_SECONDS = 0.35;
const CHIPS = 6;

/**
 * The tendrils' near or far stretches, wound round the legs, each with a
 * frost bud at its tip; walking, a few flecks chip off on every step (it
 * hurts to move), and still, they rest calm.
 */
function paintTendrils(painter: SignaturePainter, frame: OnBodyFrame, front: boolean): void {
  if (!holds(frame)) {
    return;
  }
  const r = frame.radius;
  const grown = grownOf(frame);
  const point = (angle: number, s: number): Point => ({
    x: frame.at.x + Math.cos(angle) * r * TENDRIL_WIDE * (1 - 0.3 * s),
    y: frame.at.y + Math.sin(angle) * r * 0.2 - frame.tall * TENDRIL_TALL * s,
  });
  for (let tendril = 0; tendril < TENDRILS; tendril += 1) {
    const start = (TURN * (tendril + 0.3 * noise(frame.seed, 1400 + tendril))) / TENDRILS;
    // Each stretch between two points goes on the side its middle is on.
    let run: Point[] = [];
    const flush = (): void => {
      if (run.length > 1) {
        painter.lineStyle(2.4, TEAL, 0.7);
        painter.strokePoints(run, false);
        painter.lineStyle(1.1, ICE, 0.95);
        painter.strokePoints(run, false);
      }
      run = [];
    };
    for (let step = 0; step < TENDRIL_POINTS - 1; step += 1) {
      const s0 = (step / (TENDRIL_POINTS - 1)) * grown;
      const s1 = ((step + 1) / (TENDRIL_POINTS - 1)) * grown;
      const a0 = start + TURN * TENDRIL_TURNS * s0;
      const a1 = start + TURN * TENDRIL_TURNS * s1;
      if (near((a0 + a1) / 2) !== front) {
        flush();
        continue;
      }
      if (run.length === 0) {
        run.push(point(a0, s0));
      }
      run.push(point(a1, s1));
    }
    flush();
    const tipAngle = start + TURN * TENDRIL_TURNS * grown;
    if (near(tipAngle) === front) {
      const tip = point(tipAngle, grown);
      painter.fillStyle(TEAL, 0.8);
      painter.fillCircle(tip.x, tip.y + 0.4, 1.6);
      painter.fillStyle(ICE, 1);
      painter.fillCircle(tip.x, tip.y, 1.3);
    }
  }
  const way = walking(frame);
  if (!front || way === undefined) {
    return;
  }
  // Chips off the trailing shin with every step.
  const time = elapsed(frame);
  const step = Math.floor(time / STEP_SECONDS);
  const t = (time % STEP_SECONDS) / STEP_SECONDS;
  const side = step % 2 === 0 ? -1 : 1;
  const shin = upBody(frame, 0.18, -way.x * 0.35 + side * 0.15);
  iceShards(painter, shin, CHIPS, r * 0.6, t, frame.seed + step, 2);
}

export const WINTERS_EMBRACE: SkillSignature = {
  onBody: {
    paintUnder(painter, frame) {
      paintTendrils(painter, frame, false);
    },
    paintOver(painter, frame) {
      paintTendrils(painter, frame, true);
    },
    bounds: bodyBounds(1.4, 14),
  },
};

// --- Icy Shackles: manacles joined by a short chain ----------------------

/** Where the ankles are, radii out from the middle, and the chain's links and slack, px. */
const ANKLE_SIDE = 0.4;
const ANKLE_UP = 0.08;
const LINKS = 6;
const SLACK = 4;
/** How far the chain swings while the body walks, px, and how fast, rad/s. */
const SWAY = 3;
const SWAY_PACE = 9;

/** An ice manacle round an ankle at `at`: a teal-shadowed band, lit on top. */
function paintManacle(painter: SignaturePainter, at: Point, wide: number): void {
  painter.fillStyle(DEEP_TEAL, 0.85);
  painter.fillPoints(ellipse({ x: at.x, y: at.y + 1 }, wide, 0.55), true);
  painter.fillStyle(ICE, 0.95);
  painter.fillPoints(ellipse(at, wide * 0.85, 0.45), true);
  painter.lineStyle(0.6, 0xffffff, 0.9);
  painter.lineBetween(at.x - wide * 0.6, at.y - wide * 0.25, at.x + wide * 0.5, at.y - wide * 0.3);
}

export const ICY_SHACKLES: SkillSignature = {
  onBody: {
    paintUnder: none,
    paintOver(painter, frame) {
      if (!holds(frame)) {
        return;
      }
      const r = frame.radius;
      const wide = 2.5 + 0.12 * r;
      const left = upBody(frame, ANKLE_UP, -ANKLE_SIDE);
      const right = upBody(frame, ANKLE_UP, ANKLE_SIDE);
      const way = walking(frame);
      const swing = way === undefined ? 0 : Math.sin(elapsed(frame) * SWAY_PACE) * SWAY;
      // The chain hangs between them, sagging; walking, it trails and swings with the stride.
      const trail = way === undefined ? 0 : -way.x * SWAY;
      for (let link = 0; link < LINKS; link += 1) {
        const s = (link + 0.5) / LINKS;
        const sag = Math.sin(Math.PI * s);
        const at = {
          x: left.x + (right.x - left.x) * s + (trail + swing * 0.5) * sag,
          y: left.y + 1 + (SLACK + Math.abs(swing) * 0.4) * sag,
        };
        const flat = link % 2 === 0 ? 0.5 : 0.9;
        painter.lineStyle(1.8, DEEP_TEAL, 0.8);
        painter.strokePoints(ellipse(at, 1.8, flat), true);
        painter.lineStyle(0.8, ICE, 1);
        painter.strokePoints(ellipse(at, 1.6, flat), true);
      }
      paintManacle(painter, left, wide);
      paintManacle(painter, right, wide);
    },
    bounds: bodyBounds(1, 12),
  },
};

// --- Blurred Vision: a wavering mist veil across the eyes ----------------

/** The eyes' height, a share of the body's; the veil's half width and half height, radii. */
const EYES = 0.86;
const VEIL_WIDE = 0.75;
const VEIL_HALF_TALL = 0.15;
const VEIL_POINTS = 11;
const VEIL_GLINTS = 3;
const SHIMMER_PACE = 2.4;

/** The veil's edge at `side` (-1 top, 1 bottom), wavering with `phase`. */
function veilEdge(eyes: Point, half: number, tall: number, side: number, phase: number): Point[] {
  return Array.from({ length: VEIL_POINTS }, (_, k) => {
    const s = k / (VEIL_POINTS - 1);
    const wave = Math.sin(s * 7 + side + phase) * tall * 0.35;
    return { x: eyes.x + (s - 0.5) * 2 * half, y: eyes.y + side * tall + wave };
  });
}

/** How far east the veil blows as it ends, radii, and how long that takes, s. */
const VEIL_BLOW = 0.3;
const VEIL_END_SECONDS = 0.5;

/** The veil across the eyes, `east` px blown off and `thin` of its height left. */
function paintVeil(
  painter: SignaturePainter,
  frame: OnBodyFrame,
  east: number,
  thin: number,
): void {
  const eyes = upBody(frame, EYES, east / frame.radius);
  const half = frame.radius * VEIL_WIDE * grownOf(frame);
  const tall = frame.radius * VEIL_HALF_TALL * thin;
  const phase = frame.reducedMotion ? 0 : elapsed(frame) * SHIMMER_PACE;
  const top = veilEdge(eyes, half, tall, -1, phase);
  const bottom = veilEdge(eyes, half, tall, 1, phase);
  painter.fillStyle(MIST, 0.55);
  painter.fillPoints([...top, ...[...bottom].reverse()], true);
  painter.lineStyle(0.8, ICE, 0.9);
  painter.strokePoints(top, false);
  painter.strokePoints(bottom, false);
  // The hairline under it: teal, on the lit rim so it holds on dark floors.
  const hairline = bottom.map((point) => ({ x: point.x, y: point.y + 0.9 }));
  painter.lineStyle(1.4, RIM, 0.7);
  painter.strokePoints(hairline, false);
  painter.lineStyle(0.6, TEAL, 0.95);
  painter.strokePoints(hairline, false);
  // Refraction: small glints that ride the wave's phase along the veil.
  for (let glint = 0; glint < VEIL_GLINTS; glint += 1) {
    const s = (glint + 0.5 + 0.3 * Math.sin(phase + glint * 2)) / VEIL_GLINTS;
    const x = eyes.x + (s * 2 - 1) * half * 0.85;
    const y = eyes.y + Math.sin(s * 7 + phase) * tall * 0.3;
    painter.lineStyle(0.6, 0xffffff, 0.9);
    painter.lineBetween(x - 1.2, y, x + 1.2, y);
    painter.lineBetween(x, y - 1.2, x, y + 1.2);
  }
}

export const BLURRED_VISION: SkillSignature = {
  onBody: {
    paintUnder: none,
    paintOver(painter, frame) {
      if (holds(frame)) {
        paintVeil(painter, frame, 0, 1);
      }
    },
    bounds: bodyBounds(1, 6),
    // It thins and blows off east (#5313).
    end: {
      seconds: VEIL_END_SECONDS,
      paint(painter, frame, t) {
        const blown = frame.reducedMotion ? 0 : easeOut(t);
        const fade = frame.reducedMotion ? 1 - t : 0.65 * (1 - t);
        paintVeil(fading(painter, fade), frame, blown * VEIL_BLOW * frame.radius, 1 - 0.5 * blown);
      },
    },
  },
};

// --- Armor of Mist: a soft mist shell, wisps streaming while it walks ----

/** The shell round the body: its middle, a share of the height; its half-width and its puffs, radii. */
const SHELL_MIDDLE = 0.48;
const SHELL_WIDE = 0.86;
const PUFF_ROUND = 0.1;
const SHELL_PUFFS = 11;
const WISPS = 5;
const WISP_POINTS = 6;
const WISP_LENGTH = 1.3;

/** A soft outline hugging the body: faint mist, lit on its rim. */
function shellOf(frame: OnBodyFrame, wide: number, deep: number): Point[] {
  const middle = upBody(frame, SHELL_MIDDLE);
  const across = frame.radius * wide;
  const tall = frame.tall * deep;
  return Array.from({ length: 24 }, (_, k) => {
    const angle = (TURN * k) / 24;
    return { x: middle.x + Math.cos(angle) * across, y: middle.y + Math.sin(angle) * tall };
  });
}

/** How far the shell lifts as it ends, a share of the height, and how long that takes, s. */
const SHELL_LIFT = 0.15;
const SHELL_END_SECONDS = 0.6;

/** The shell's puffs, each with a lit rim, `lift` px up and `spread` as wide: never a cloud. */
function paintPuffs(
  painter: SignaturePainter,
  frame: OnBodyFrame,
  alpha: number,
  lift: number,
  spread: number,
): void {
  const shell = shellOf(frame, SHELL_WIDE * spread, 0.55);
  for (let puff = 0; puff < SHELL_PUFFS; puff += 1) {
    const at = shell[Math.floor((puff * shell.length) / SHELL_PUFFS)];
    if (at === undefined) {
      continue;
    }
    const round = frame.radius * PUFF_ROUND * (1 + 0.4 * noise(frame.seed, 1450 + puff));
    painter.fillStyle(MIST, 0.4 * alpha);
    painter.fillCircle(at.x, at.y - lift, round);
    painter.lineStyle(0.6, ICE, 0.5 * alpha);
    painter.strokeCircle(at.x, at.y - lift, round);
  }
}

export const ARMOR_OF_MIST: SkillSignature = {
  onBody: {
    paintUnder: none,
    paintOver(painter, frame) {
      if (!holds(frame)) {
        return;
      }
      // It settles in from faint, never from nothing.
      const grown = 0.3 + 0.7 * grownOf(frame);
      const way = walking(frame);
      const strength = way === undefined ? 0.55 : 1;
      // Puffs straddling the body's edge.
      paintPuffs(painter, frame, strength * grown, 0, 1);
      if (way === undefined) {
        return;
      }
      // Wisps streaming back off the shell, away from the way it walks: it is quick.
      const r = frame.radius;
      const time = elapsed(frame);
      for (let wisp = 0; wisp < WISPS; wisp += 1) {
        const from = upBody(frame, 0.2 + 0.14 * wisp, -way.x * SHELL_WIDE);
        const points = Array.from({ length: WISP_POINTS }, (_, k) => {
          const s = k / (WISP_POINTS - 1);
          const wave = Math.sin(time * 10 - s * 5 + wisp * 2) * 1.5 * s;
          return {
            x: from.x - way.x * WISP_LENGTH * r * s - way.y * wave,
            y: from.y - way.y * WISP_LENGTH * r * s + way.x * wave,
          };
        });
        painter.lineStyle(2.4, MIST, 0.35 * grown);
        painter.strokePoints(points, false);
        painter.lineStyle(0.7, ICE, 0.6 * grown);
        painter.strokePoints(points, false);
      }
    },
    bounds: bodyBounds(SHELL_WIDE + WISP_LENGTH + 0.2, 8),
    // The shell lifts off and thins above the body (#5313).
    end: {
      seconds: SHELL_END_SECONDS,
      paint(painter, frame, t) {
        const lifted = frame.reducedMotion ? 0 : easeOut(t);
        paintPuffs(
          painter,
          frame,
          0.55 * (1 - t),
          lifted * SHELL_LIFT * frame.tall,
          1 + 0.15 * lifted,
        );
      },
    },
  },
};

// --- Armor of Frost: hard frost plates on shoulders and chest ------------

/** The shoulders: a share of the height up, radii out; the chest plate a share up. */
const SHOULDERS = 0.66;
const SHOULDER_SIDE = 0.48;
const CHEST = 0.52;
const GLINT_SECONDS = 1.6;

/** An angular frost plate centred at `at`, `size` px: an ice face over a teal under-facet. */
function paintPlate(painter: SignaturePainter, at: Point, size: number, tilt: number): void {
  const corner = (angle: number, out: number): Point => ({
    x: at.x + Math.cos(angle + tilt) * size * out,
    y: at.y + Math.sin(angle + tilt) * size * out * 0.75,
  });
  const top = corner(-Math.PI / 2, 1);
  const right = corner(0, 1.2);
  const low = corner(Math.PI / 2, 0.9);
  const left = corner(Math.PI, 1.2);
  painter.fillStyle(TEAL, 0.9);
  painter.fillTriangle(left.x, left.y, low.x, low.y + 1, right.x, right.y);
  painter.fillStyle(ICE, 1);
  painter.fillTriangle(left.x, left.y, top.x, top.y, right.x, right.y);
  painter.lineStyle(0.6, DEEP_TEAL, 0.8);
  painter.lineBetween(left.x, left.y, right.x, right.y);
}

export const ARMOR_OF_FROST: SkillSignature = {
  onBody: {
    paintUnder: none,
    paintOver(painter, frame) {
      if (!holds(frame)) {
        return;
      }
      const r = frame.radius;
      const size = (1.8 + 0.12 * r) * grownOf(frame);
      paintPlate(painter, upBody(frame, SHOULDERS, -SHOULDER_SIDE), size, -0.35);
      paintPlate(painter, upBody(frame, SHOULDERS, SHOULDER_SIDE), size, 0.35);
      paintPlate(painter, upBody(frame, CHEST), size * 0.85, 0);
      // A glint runs across the plates in turn.
      const which = frame.reducedMotion
        ? 1
        : Math.floor(elapsed(frame) / (GLINT_SECONDS / 3) + noise(frame.seed, 1500) * 3) % 3;
      const glint = upBody(frame, which === 2 ? CHEST : SHOULDERS, (which - 1) * SHOULDER_SIDE);
      const shine = { x: glint.x - size * 0.3, y: glint.y - size * 0.35 };
      painter.lineStyle(0.7, 0xffffff, 0.95);
      painter.lineBetween(shine.x - 2, shine.y, shine.x + 2, shine.y);
      painter.lineBetween(shine.x, shine.y - 2, shine.x, shine.y + 2);
    },
    bounds: bodyBounds(1.2, 6),
  },
};

// --- Frigid Armor: a thin ice skin with a rime edge, cold motes rising ---

const RIME_BEADS = 14;
const MOTES = 5;
const MOTE_RISE = 10;
const MOTE_SECONDS = 1.8;

export const FRIGID_ARMOR: SkillSignature = {
  onBody: {
    paintUnder: none,
    paintOver(painter, frame) {
      if (!holds(frame)) {
        return;
      }
      // It settles in from faint, never from nothing.
      const grown = 0.3 + 0.7 * grownOf(frame);
      // A thin, crisp skin, no plates: a pale line with rime beaded along it.
      const skin = shellOf(frame, 0.95, 0.5);
      painter.lineStyle(1.6, TEAL, 0.45 * grown);
      painter.strokePoints(skin, true);
      painter.lineStyle(0.8, CYAN, 0.85 * grown);
      painter.strokePoints(skin, true);
      for (let bead = 0; bead < RIME_BEADS; bead += 1) {
        const at = skin[Math.floor((bead * skin.length) / RIME_BEADS)];
        if (at !== undefined) {
          painter.fillStyle(ICE, 0.9 * grown);
          painter.fillCircle(at.x, at.y, 0.6 + 0.5 * noise(frame.seed, 1600 + bead));
        }
      }
      // Cold motes rising off the shoulders: no fire takes here.
      const time = elapsed(frame);
      for (let mote = 0; mote < MOTES; mote += 1) {
        const rise = (time / MOTE_SECONDS + mote / MOTES) % 1;
        const side = (mote % 2 === 0 ? -1 : 1) * (0.3 + 0.3 * noise(frame.seed, 1620 + mote));
        const at = upBody(frame, 0.78, side);
        painter.fillStyle(CYAN, 0.7 * (1 - rise) * grown);
        painter.fillCircle(at.x, at.y - rise * MOTE_RISE, 1.1);
      }
    },
    bounds: bodyBounds(1.05, MOTE_RISE + 4),
  },
};

// --- Mist Form: the lower body dissolves into slow-swirling mist ---------

const MIST_PUFFS = 9;
const MIST_TALL = 0.45;
const MIST_PACE = 0.5;

/** The swirl's puffs on the near or far side of the lower body, each with a lit rim (#5289). */
function paintMistForm(painter: SignaturePainter, frame: OnBodyFrame, front: boolean): void {
  if (!holds(frame)) {
    return;
  }
  const r = frame.radius;
  const grown = grownOf(frame);
  const time = elapsed(frame);
  for (let puff = 0; puff < MIST_PUFFS; puff += 1) {
    const s = puff / (MIST_PUFFS - 1);
    const angle = TURN * (noise(frame.seed, 1700 + puff) + time * MIST_PACE * (1 - 0.5 * s));
    if (near(angle) !== front) {
      continue;
    }
    // Widest at the ground, gathering in toward the waist.
    const out = r * (0.68 - 0.3 * s);
    const at = {
      x: frame.at.x + Math.cos(angle) * out,
      y: frame.at.y + Math.sin(angle) * out * 0.3 - frame.tall * MIST_TALL * s,
    };
    const round = r * (0.26 - 0.1 * s) * grown;
    painter.fillStyle(MIST, front ? 0.45 : 0.3);
    painter.fillCircle(at.x, at.y, round);
    painter.lineStyle(0.8, ICE, front ? 0.6 : 0.4);
    painter.strokeCircle(at.x, at.y, round);
  }
  if (!front) {
    return;
  }
  // Three thin swirl arcs turning through it.
  for (let arc = 0; arc < 3; arc += 1) {
    const from = time * MIST_PACE * TURN + (TURN * arc) / 3;
    const band: Ellipse = {
      x: frame.at.x,
      y: frame.at.y - frame.tall * MIST_TALL * (0.2 + 0.3 * arc),
      across: r * (0.7 - 0.15 * arc),
      deep: r * 0.2,
    };
    const points = Array.from({ length: 6 }, (_, k) => on(band, from + (1.4 * k) / 5));
    painter.lineStyle(0.8, ICE, 0.55 * grown);
    painter.strokePoints(points, false);
  }
  paintMist(painter, frame.at, r * 0.85, 0.8 * grown, frame.seed);
}

export const MIST_FORM: SkillSignature = {
  onBody: {
    paintUnder(painter, frame) {
      paintMistForm(painter, frame, false);
    },
    paintOver(painter, frame) {
      paintMistForm(painter, frame, true);
    },
    bounds: bodyBounds(1, 4),
  },
};

// --- Swirling Aura: water droplets orbiting the waist --------------------

const DROPLETS = 7;
const WAIST = 0.42;
/** The orbit sits this far outside the body, world px, flattened to this share. */
const ORBIT_OUT = 1;
const ORBIT_DEEP = 0.42;
const ORBIT_PACE = 1.4;
/** Where the droplets fly: round the waist, `grown` of the way out. */
function orbitOf(frame: OnBodyFrame): Ellipse {
  const r = frame.radius;
  const waist = upBody(frame, WAIST);
  return {
    x: waist.x,
    y: waist.y,
    across: (r + ORBIT_OUT) * grownOf(frame),
    deep: (r + ORBIT_OUT) * ORBIT_DEEP,
  };
}

/** One droplet at `at`: a teal-edged bead with a lit glint, `alpha` as strong. */
function paintDrop(painter: SignaturePainter, at: Point, front: boolean, alpha: number): void {
  const size = front ? 1.8 : 1.4;
  painter.fillStyle(TEAL, (front ? 0.9 : 0.6) * alpha);
  painter.fillCircle(at.x, at.y + 0.4, size);
  painter.fillStyle(CYAN, (front ? 0.95 : 0.7) * alpha);
  painter.fillCircle(at.x, at.y, size * 0.8);
  painter.fillStyle(0xffffff, 0.9 * alpha);
  painter.fillCircle(at.x - size * 0.3, at.y - size * 0.3, size * 0.3);
}

/** The droplets on the near or far side of their orbit, each with a short tail. */
function paintDroplets(painter: SignaturePainter, frame: OnBodyFrame, front: boolean): void {
  if (!holds(frame)) {
    return;
  }
  const orbit = orbitOf(frame);
  const turn = elapsed(frame) * ORBIT_PACE;
  for (let drop = 0; drop < DROPLETS; drop += 1) {
    const angle = turn + (TURN * drop) / DROPLETS;
    if (near(angle) !== front) {
      continue;
    }
    const at = on(orbit, angle);
    paintDrop(painter, at, front, 1);
    // A short tail behind it on its orbit.
    const tail = on(orbit, angle - 0.35);
    painter.lineStyle(0.8, CYAN, front ? 0.6 : 0.4);
    painter.lineBetween(at.x, at.y, tail.x, tail.y);
  }
}

/** The share of its end beat the droplets spend falling; the rest is the splash. */
const FALL_SHARE = 0.55;
const DROPS_END_SECONDS = 0.5;

/** The droplets stop where they are, fall to the ground under them and splash (#5313). */
function paintDropsEnd(painter: SignaturePainter, frame: OnBodyFrame, t: number): void {
  const orbit = orbitOf(frame);
  const turn = elapsed(frame) * ORBIT_PACE;
  const falling = clamp01(t / FALL_SHARE);
  const splash = clamp01((t - FALL_SHARE) / (1 - FALL_SHARE));
  for (let drop = 0; drop < DROPLETS; drop += 1) {
    const angle = turn + (TURN * drop) / DROPLETS;
    const front = near(angle);
    const from = on(orbit, angle);
    if (frame.reducedMotion) {
      paintDrop(painter, from, front, 1 - t);
      continue;
    }
    const ground = from.y + frame.at.y - orbit.y;
    if (splash === 0) {
      paintDrop(
        painter,
        { x: from.x, y: from.y + (ground - from.y) * falling * falling },
        front,
        1,
      );
      continue;
    }
    // A tiny splash ring, and the wet mark it leaves.
    painter.fillStyle(DEEP_TEAL, 0.45 * (1 - splash));
    painter.fillCircle(from.x, ground, 1.6);
    painter.lineStyle(0.7, CYAN, 0.8 * (1 - splash));
    painter.strokeCircle(from.x, ground, 1 + 2.5 * splash);
  }
}

export const SWIRLING_AURA: SkillSignature = {
  onBody: {
    paintUnder(painter, frame) {
      paintDroplets(painter, frame, false);
    },
    paintOver(painter, frame) {
      paintDroplets(painter, frame, true);
    },
    bounds: bodyBounds(1, ORBIT_OUT + 4),
    end: { seconds: DROPS_END_SECONDS, paint: paintDropsEnd },
  },
};

export const WATER_STATUSES_SIGNATURES: SignatureTable = {
  // Water Magic hexes and enchantments (#5305).
  "elementalist.ice-prison": ICE_PRISON,
  "elementalist.teinais-prison": TEINAIS_PRISON,
  "elementalist.winters-embrace": WINTERS_EMBRACE,
  "elementalist.icy-shackles": ICY_SHACKLES,
  "elementalist.blurred-vision": BLURRED_VISION,
  "elementalist.armor-of-mist": ARMOR_OF_MIST,
  "elementalist.armor-of-frost": ARMOR_OF_FROST,
  "elementalist.frigid-armor": FRIGID_ARMOR,
  "elementalist.mist-form": MIST_FORM,
  "elementalist.swirling-aura": SWIRLING_AURA,
};
