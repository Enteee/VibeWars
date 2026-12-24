/**
 * Earth Magic's enchantments (#5327, ADR-0070), slice 13 of #5273, the last
 * Earth slice: a look per enchantment on the body that wears it, in the
 * earth language of #5310 (ochre, granite and dust, blunt and weighty).
 * Earth's enchantments are a material put on a body: it is crusted on, it
 * stays where it was put, and it comes off in pieces. Four of the nine
 * mean "you are tougher", so each has a material of its own and a height
 * of its own (docs/art/5273-earth-statuses-study.md): slivers stand off
 * the shoulders, plates sit on the shoulders and chest, loops at the
 * waist, haze on the legs, dust at the hands. Red and blue mark foes and
 * friends, so none of them fills large with either.
 *
 * Every look is pure: the same frame paints the same shapes. Under reduced
 * motion each holds one still: no glint slide, no lap, no quiver, no
 * swirl, no trickle, no renewal pulse.
 */

import { noise } from "./meteor-shower.js";
import {
  CRACK,
  DUST,
  DUST_LIT,
  dustPuff,
  GRANITE,
  GRANITE_DARK,
  GRANITE_LIT,
  IRON,
  IRON_LIT,
  OBSIDIAN,
  OBSIDIAN_MID,
  OCHRE,
  stoneChunks,
  stoneOutline,
  type Stone,
} from "./earth-strikes.js";
import {
  ageOf,
  bodyBounds,
  boundsAround,
  capped,
  clamp01,
  easeOut,
  elapsed,
  holds,
  none,
  TURN,
  upBody,
} from "./signature-kit.js";
import type {
  ImpactFrame,
  OnBodyFrame,
  Point,
  SignaturePainter,
  SignatureTable,
  SkillSignature,
} from "./skill-signatures.js";

/** How long a material takes to form on the body after it lands, s: the study's cast beat. */
const FORM_SECONDS = 0.4;
/** How long each end beat plays, s (#5313): the study's last 600 ms. */
const END_SECONDS = 0.6;

/** Armor of Earth's rough earth: a lumpy ochre-brown over the granite shadow edge. */
const EARTH = 0xb67a34;
const EARTH_FACET = 0x6e4a22;
const EARTH_LIT = 0xdba86a;
const EARTH_STONE: Stone = { top: EARTH, edge: GRANITE_DARK };
/** Obsidian Flesh's glass, and the family's only white: its edge glint. */
const GLASS_STONE: Stone = { top: OBSIDIAN_MID, edge: OBSIDIAN };
const WHITE = 0xffffff;
/** Kinetic Armor's force shell. */
const SHELL = 0xd9b27a;
/** Magnetic Aura's iron: dark, with a lit edge, never steel blue. */
const IRON_DARK = 0x2e3034;
const IRON_EDGE = 0xaab2bc;
/** Iron Mist's grey iron dust. */
const IRON_HAZE = 0x767c84;
/** Stoneflesh Aura's matte stone skin. */
const STONE_SKIN = 0x7e7667;

/** How far it has formed on the body, 0..1: whole under reduced motion. */
function formedOf(frame: OnBodyFrame): number {
  return frame.reducedMotion ? 1 : easeOut(clamp01(elapsed(frame) / FORM_SECONDS));
}

/** A look's size scale: 1 on a body of radius 14, the study's. */
function scaleOf(frame: OnBodyFrame): number {
  return frame.radius / 14;
}

/** `count` points round an ellipse at `centre`, `across` and `deep` half-axes, turned `tilt` rad. */
function ring(centre: Point, across: number, deep: number, count: number, tilt = 0): Point[] {
  const cos = Math.cos(tilt);
  const sin = Math.sin(tilt);
  return Array.from({ length: count }, (_, k) => {
    const x = Math.cos((TURN * k) / count) * across;
    const y = Math.sin((TURN * k) / count) * deep;
    return { x: centre.x + x * cos - y * sin, y: centre.y + x * sin + y * cos };
  });
}

/** The end beat's frame: the look's own time held, its status still worn. */
function lastOf(frame: OnBodyFrame): OnBodyFrame {
  return { ...frame, endsAt: null };
}

// --- Armor of Earth: rough earth plates, grit trickling while it walks ---

/** The plates: share of the height up, radii across, size in px at scale 1. Nape first, under. */
const EARTH_PLATES = [
  { up: 0.8, side: 0, size: 3.2 },
  { up: 0.68, side: -0.55, size: 4.4 },
  { up: 0.68, side: 0.55, size: 4.4 },
  { up: 0.5, side: 0, size: 4 },
] as const;
/** How long a grit fleck takes to fall from a plate, s, and how far, px at scale 1. */
const GRIT_SECONDS = 0.7;
const GRIT_FALL = 10;
/** How long the dust dragged behind the feet takes to settle, s. */
const DRAG_SECONDS = 0.8;

/** One rough earth plate: lumpy, with a dark facet to the south-east, a lit rim and two flecks. */
function paintEarthPlate(
  painter: SignaturePainter,
  at: Point,
  size: number,
  alpha: number,
  seed: number,
): void {
  const outline = stoneOutline(at, size, 7, noise(seed, 1900), seed);
  painter.fillStyle(GRANITE_DARK, 0.95 * alpha);
  painter.fillPoints(
    outline.map((point) => ({ x: point.x, y: point.y + 1 })),
    true,
  );
  painter.fillStyle(EARTH, alpha);
  painter.fillPoints(outline, true);
  painter.fillStyle(EARTH_FACET, alpha);
  painter.fillTriangle(at.x, at.y, at.x + size * 0.8, at.y, at.x + size * 0.3, at.y + size * 0.7);
  painter.lineStyle(0.6, EARTH_LIT, 0.8 * alpha);
  painter.strokePoints(outline.slice(3), false);
  painter.fillStyle(GRANITE_DARK, alpha);
  painter.fillCircle(at.x - size * 0.35, at.y - size * 0.1, 0.5);
  painter.fillCircle(at.x + size * 0.1, at.y - size * 0.4, 0.5);
}

export const ARMOR_OF_EARTH: SkillSignature = {
  onBody: {
    paintUnder(painter, frame) {
      const way = frame.reducedMotion ? undefined : frame.moving;
      if (!holds(frame) || way === undefined) {
        return;
      }
      // A low puff dragging behind the feet: the slowness, read without a number.
      const t = (elapsed(frame) / DRAG_SECONDS) % 1;
      const behind = {
        x: frame.at.x - way.x * frame.radius * 0.7,
        y: frame.at.y - way.y * frame.radius * 0.35,
      };
      dustPuff(painter, behind, frame.radius * 0.45, t, frame.seed);
    },
    paintOver(painter, frame) {
      if (!holds(frame)) {
        return;
      }
      const formed = formedOf(frame);
      const scale = scaleOf(frame);
      for (const [index, plate] of EARTH_PLATES.entries()) {
        const at = upBody(frame, plate.up, plate.side);
        paintEarthPlate(
          painter,
          at,
          plate.size * scale * formed,
          0.4 + 0.6 * formed,
          frame.seed + index,
        );
      }
      if (frame.reducedMotion || frame.moving === undefined) {
        return;
      }
      // Grit trickles from under every plate while it walks.
      const time = elapsed(frame);
      for (const [index, plate] of EARTH_PLATES.entries()) {
        const from = upBody(frame, plate.up, plate.side);
        for (let fleck = 0; fleck < 2; fleck += 1) {
          const t = (time / GRIT_SECONDS + fleck / 2 + noise(frame.seed, 1910 + index)) % 1;
          painter.fillStyle(EARTH_LIT, 0.9 * (1 - t));
          painter.fillCircle(
            from.x + (noise(frame.seed, 1920 + index * 2 + fleck) - 0.5) * plate.size * scale,
            from.y + plate.size * scale * 0.6 + GRIT_FALL * scale * t,
            0.7,
          );
        }
      }
    },
    bounds: bodyBounds(1.2, 8),
    // The plates crumble: their earth drops round the feet under a settling puff.
    end: {
      seconds: END_SECONDS,
      paint(painter, frame, t) {
        const scale = scaleOf(frame);
        if (frame.reducedMotion) {
          for (const [index, plate] of EARTH_PLATES.entries()) {
            const at = upBody(frame, plate.up, plate.side);
            paintEarthPlate(painter, at, plate.size * scale, 1 - t, frame.seed + index);
          }
          return;
        }
        const shrink = 1 - easeOut(clamp01(t / 0.4));
        for (const [index, plate] of EARTH_PLATES.entries()) {
          const at = upBody(frame, plate.up, plate.side);
          if (shrink > 0) {
            paintEarthPlate(painter, at, plate.size * scale * shrink, 1, frame.seed + index);
          }
          stoneChunks(
            painter,
            at,
            frame.at.y - at.y,
            3,
            6 * scale,
            t,
            frame.seed + index,
            1.6 * scale,
            EARTH_STONE,
          );
        }
        dustPuff(painter, frame.at, frame.radius * 0.6, t, frame.seed);
      },
    },
  },
};

// --- Obsidian Flesh: the whole body glazed in black glass -----------------

/** The glaze: its middle, a share of the height; its half-width, radii; its half-height, a share. */
const GLAZE_MIDDLE = 0.5;
const GLAZE_WIDE = 0.92;
const GLAZE_TALL = 0.48;
/** The glint: its arc, a share of a turn; how long it takes to slide round, s. */
const GLINT_ARC = 0.14;
const GLINT_SECONDS = 4;
const GLAZE_POINTS = 28;

/** The glaze's outline, risen `formed` of the way from the feet up. */
function glazeOf(frame: OnBodyFrame, formed: number): Point[] {
  const centre = upBody(frame, GLAZE_MIDDLE);
  const top = frame.at.y - frame.tall * (GLAZE_MIDDLE + GLAZE_TALL) * formed;
  return ring(centre, frame.radius * GLAZE_WIDE, frame.tall * GLAZE_TALL, GLAZE_POINTS).map(
    (point) => ({ x: point.x, y: Math.max(point.y, top) }),
  );
}

/** The glaze, its three dim facets and its glass rim, at `alpha`. */
function paintGlaze(
  painter: SignaturePainter,
  frame: OnBodyFrame,
  formed: number,
  alpha: number,
): void {
  const glaze = glazeOf(frame, formed);
  painter.fillStyle(OBSIDIAN, 0.6 * alpha);
  painter.fillPoints(glaze, true);
  const centre = upBody(frame, GLAZE_MIDDLE);
  for (let facet = 0; facet < 3; facet += 1) {
    const from = glaze[Math.floor(((facet * 2 + 1) * GLAZE_POINTS) / 6)];
    const to = glaze[Math.floor(((facet * 2 + 2) * GLAZE_POINTS) / 6) % GLAZE_POINTS];
    if (from !== undefined && to !== undefined) {
      painter.fillStyle(OBSIDIAN_MID, 0.55 * alpha);
      painter.fillTriangle(centre.x, centre.y, from.x, from.y, to.x, to.y);
    }
  }
  painter.lineStyle(0.8, OBSIDIAN_MID, 0.9 * alpha);
  painter.strokePoints(glaze, true);
}

export const OBSIDIAN_FLESH: SkillSignature = {
  onBody: {
    paintUnder: none,
    paintOver(painter, frame) {
      if (!holds(frame)) {
        return;
      }
      const formed = formedOf(frame);
      // The glaze climbs from the feet as it forms.
      paintGlaze(painter, frame, formed, 0.3 + 0.7 * formed);
      // One sharp white edge glint sliding round the glass.
      const start =
        TURN * (elapsed(frame) / GLINT_SECONDS + noise(frame.seed, 1950)) +
        (frame.reducedMotion ? -Math.PI / 2 : 0);
      const centre = upBody(frame, GLAZE_MIDDLE);
      const glint = Array.from({ length: 5 }, (_, k) => {
        const angle = start + (TURN * GLINT_ARC * k) / 4;
        return {
          x: centre.x + Math.cos(angle) * frame.radius * GLAZE_WIDE * 0.8,
          y: centre.y + Math.sin(angle) * frame.tall * GLAZE_TALL * 0.8,
        };
      });
      painter.lineStyle(1, WHITE, 0.9 * formed);
      painter.strokePoints(glint, false);
    },
    bounds: bodyBounds(1.2, 8),
    // The glint goes out, pale cracks run from the middle and the glaze flakes off as glass.
    end: {
      seconds: END_SECONDS,
      paint(painter, frame, t) {
        paintGlaze(painter, frame, 1, 1 - t);
        const centre = upBody(frame, GLAZE_MIDDLE);
        const run = frame.reducedMotion ? 1 : easeOut(clamp01(t / 0.4));
        painter.lineStyle(0.7, GRANITE_LIT, 0.9 * (1 - t));
        for (let crack = 0; crack < 5; crack += 1) {
          const angle = TURN * ((crack + noise(frame.seed, 1960 + crack) * 0.5) / 5);
          const out = run * (0.6 + 0.3 * noise(frame.seed, 1970 + crack));
          painter.lineBetween(
            centre.x,
            centre.y,
            centre.x + Math.cos(angle) * frame.radius * GLAZE_WIDE * out,
            centre.y + Math.sin(angle) * frame.tall * GLAZE_TALL * out,
          );
        }
        if (!frame.reducedMotion) {
          stoneChunks(
            painter,
            centre,
            frame.at.y - centre.y,
            6,
            frame.radius * 0.8,
            t,
            frame.seed,
            1.6 * scaleOf(frame),
            GLASS_STONE,
          );
        }
      },
    },
  },
};

// --- Kinetic Armor: a faint ochre force shell, pulsing on each renewal -----

/** The shell: its middle, a share of the height; its half-width, radii; its half-height, a share. */
const SHELL_MIDDLE = 0.5;
const SHELL_WIDE = 0.9;
const SHELL_TALL = 0.5;
const SHELL_SPECKS = 7;
/** A renewal's pulse: how long it plays, s, and how far its ring swells past the shell, px at scale 1. */
export const RENEW_PULSE_SECONDS = 0.3;
const RENEW_SWELL = 4.5;

/** The shell's outline, `out` px past it. */
function shellOf(frame: OnBodyFrame, out = 0): Point[] {
  return ring(
    upBody(frame, SHELL_MIDDLE),
    frame.radius * SHELL_WIDE + out,
    frame.tall * SHELL_TALL + out,
    24,
  );
}

/** The shell at `alpha`, `bright` brighter for a renewal, with its grit specks. */
function paintShell(
  painter: SignaturePainter,
  frame: OnBodyFrame,
  alpha: number,
  bright: number,
): void {
  const shell = shellOf(frame);
  painter.fillStyle(OCHRE, (0.12 + 0.15 * bright) * alpha);
  painter.fillPoints(shell, true);
  painter.lineStyle(1.8, SHELL, (0.5 + 0.5 * bright) * alpha);
  painter.strokePoints(shell, true);
  // Grit sitting on its surface, drifting slowly round it.
  const drift = elapsed(frame) * 0.15;
  for (let speck = 0; speck < SHELL_SPECKS; speck += 1) {
    const angle = TURN * (speck / SHELL_SPECKS + noise(frame.seed, 2000 + speck) * 0.1) + drift;
    const at = upBody(frame, SHELL_MIDDLE);
    painter.fillStyle(speck % 2 === 0 ? GRANITE_DARK : DUST, 0.9 * alpha);
    painter.fillCircle(
      at.x + Math.cos(angle) * frame.radius * SHELL_WIDE,
      at.y + Math.sin(angle) * frame.tall * SHELL_TALL,
      0.7,
    );
  }
}

/** How far through its renewal pulse the shell is, 0..1; `undefined` once it has played. */
export function renewalOf(frame: OnBodyFrame): number | undefined {
  if (frame.reducedMotion) {
    return undefined;
  }
  const since = elapsed(frame);
  return since < RENEW_PULSE_SECONDS ? since / RENEW_PULSE_SECONDS : undefined;
}

export const KINETIC_ARMOR: SkillSignature = {
  onBody: {
    paintUnder: none,
    paintOver(painter, frame) {
      if (!holds(frame)) {
        return;
      }
      // A renewal (a new `startedAt`) brightens the shell and swells a ring off it.
      const pulse = renewalOf(frame);
      paintShell(painter, frame, 1, pulse === undefined ? 0 : 1 - pulse);
      if (pulse !== undefined) {
        const swell = 1 + RENEW_SWELL * scaleOf(frame) * easeOut(pulse);
        painter.lineStyle(1.2, SHELL, 0.8 * (1 - pulse));
        painter.strokePoints(shellOf(frame, swell), true);
      }
    },
    bounds: bodyBounds(1.2, 8),
    // The shell fades; nothing drops.
    end: {
      seconds: END_SECONDS,
      paint(painter, frame, t) {
        paintShell(painter, lastOf(frame), 1 - t, 0);
      },
    },
  },
};

// --- Magnetic Aura: iron filings orbiting the waist in two crossing loops --

/** The loops: their middle, a share of the height; half-width and half-height, radii; tilt, rad. */
const LOOP_MIDDLE = 0.36;
const LOOP_WIDE = 1.15;
const LOOP_DEEP = 0.4;
const LOOP_TILT = (18 * Math.PI) / 180;
const LOOP_POINTS = 32;
const FILINGS = 5;
/** How long a filing takes to go round once, s. */
const LAP_SECONDS = 3;

/** One loop, `side` 1 or -1 for its tilt, its far or near half. */
function loopHalf(frame: OnBodyFrame, side: 1 | -1, front: boolean): Point[] {
  const points = ring(
    upBody(frame, LOOP_MIDDLE),
    frame.radius * LOOP_WIDE,
    frame.radius * LOOP_DEEP,
    LOOP_POINTS,
    side * LOOP_TILT,
  );
  // The near half runs from the right round the bottom to the left: k 0..half.
  const half = LOOP_POINTS / 2;
  if (front) {
    return points.slice(0, half + 1);
  }
  const first = points[0];
  return first === undefined ? points.slice(half) : [...points.slice(half), first];
}

/** A point on a loop, `angle` round it. */
function onLoop(frame: OnBodyFrame, side: 1 | -1, angle: number, drop = 0): Point {
  const centre = upBody(frame, LOOP_MIDDLE);
  const x = Math.cos(angle) * frame.radius * LOOP_WIDE;
  const y = Math.sin(angle) * frame.radius * LOOP_DEEP;
  const tilt = side * LOOP_TILT;
  return {
    x: centre.x + x * Math.cos(tilt) - y * Math.sin(tilt),
    y: centre.y + x * Math.sin(tilt) + y * Math.cos(tilt) + drop,
  };
}

/** A filing: a short dark dash along its loop with a lit edge. */
function paintFiling(painter: SignaturePainter, at: Point, along: Point, alpha: number): void {
  painter.lineStyle(1.6, IRON_DARK, alpha);
  painter.lineBetween(at.x - along.x, at.y - along.y, at.x + along.x, at.y + along.y);
  painter.lineStyle(0.6, IRON_EDGE, alpha);
  painter.lineBetween(at.x - along.x, at.y - along.y - 0.6, at.x + along.x, at.y + along.y - 0.6);
}

/** The loops' near or far halves and the filings on them, at `alpha`. */
function paintLoops(
  painter: SignaturePainter,
  frame: OnBodyFrame,
  front: boolean,
  alpha: number,
): void {
  const lap = (TURN * elapsed(frame)) / LAP_SECONDS;
  for (const side of [1, -1] as const) {
    const half = loopHalf(frame, side, front);
    painter.lineStyle(1.4, IRON_DARK, 0.7 * alpha);
    painter.strokePoints(
      half.map((point) => ({ x: point.x, y: point.y + 0.8 })),
      false,
    );
    painter.lineStyle(0.7, IRON_EDGE, 0.8 * alpha);
    painter.strokePoints(half, false);
    for (let filing = 0; filing < FILINGS; filing += 1) {
      // The two loops run opposite ways.
      const angle = side * lap + (TURN * filing) / FILINGS + noise(frame.seed, 2050 + filing);
      if (Math.sin(angle) >= 0 !== front) {
        continue;
      }
      const at = onLoop(frame, side, angle);
      const ahead = onLoop(frame, side, angle + 0.12);
      paintFiling(painter, at, { x: ahead.x - at.x, y: ahead.y - at.y }, alpha);
    }
  }
}

export const MAGNETIC_AURA: SkillSignature = {
  onBody: {
    paintUnder(painter, frame) {
      if (holds(frame)) {
        paintLoops(painter, frame, false, 0.4 + 0.6 * formedOf(frame));
      }
    },
    paintOver(painter, frame) {
      if (holds(frame)) {
        paintLoops(painter, frame, true, 0.4 + 0.6 * formedOf(frame));
      }
    },
    bounds: bodyBounds(LOOP_WIDE + 0.2, 6),
    // The loops fade and the filings drop to the feet, landing flat in a small puff.
    end: {
      seconds: END_SECONDS,
      paint(painter, frame, t) {
        const last = lastOf(frame);
        const loops = frame.reducedMotion ? 1 - t : 1 - clamp01(t / 0.4);
        paintLoops(painter, last, false, loops);
        paintLoops(painter, last, true, loops);
        const fall = frame.reducedMotion ? 0 : easeOut(clamp01(t / 0.6)) ** 2;
        for (const side of [1, -1] as const) {
          for (let filing = 0; filing < FILINGS; filing += 1) {
            const angle = (TURN * filing) / FILINGS + noise(frame.seed, 2050 + filing);
            const from = onLoop(last, side, angle);
            const at = { x: from.x, y: from.y + (frame.at.y - from.y) * fall };
            paintFiling(painter, at, { x: 1.2, y: 0 }, 1 - t);
          }
        }
        if (!frame.reducedMotion && t > 0.5) {
          dustPuff(painter, frame.at, frame.radius * 0.5, (t - 0.5) / 0.5, frame.seed, IRON);
        }
      },
    },
  },
};

// --- Sliver Armor: sharp granite slivers standing off the shoulders --------

/** The ridge: its middle, a share of the height; half-width, radii; half-height, a share. */
const RIDGE_MIDDLE = 0.6;
const RIDGE_WIDE = 0.8;
const RIDGE_TALL = 0.3;
const SLIVERS = 9;
/** A sliver's length, px at scale 1: 5 to 8. */
const SLIVER_SHORT = 5;
const SLIVER_LONG = 8;
/** The quiver: a lean of 5° at 6 Hz. */
const QUIVER = (5 * Math.PI) / 180;
const QUIVER_HZ = 6;

/** Every sliver at `length` of its length, leaning by its quiver. */
function paintSlivers(
  painter: SignaturePainter,
  frame: OnBodyFrame,
  length: number,
  alpha: number,
): void {
  const centre = upBody(frame, RIDGE_MIDDLE);
  const scale = scaleOf(frame);
  const time = elapsed(frame);
  for (let sliver = 0; sliver < SLIVERS; sliver += 1) {
    // The north half of the rim, the two at its ends shorter, at the sides.
    const angle = Math.PI * (1.05 + (0.9 * sliver) / (SLIVERS - 1));
    const end = sliver === 0 || sliver === SLIVERS - 1;
    const base = {
      x: centre.x + Math.cos(angle) * frame.radius * RIDGE_WIDE,
      y: centre.y + Math.sin(angle) * frame.tall * RIDGE_TALL,
    };
    const long =
      (end
        ? SLIVER_SHORT * 0.7
        : SLIVER_SHORT + (SLIVER_LONG - SLIVER_SHORT) * noise(frame.seed, 2100 + sliver)) *
      scale *
      length;
    const lean = angle + QUIVER * Math.sin(TURN * QUIVER_HZ * time + sliver * 1.7);
    const tip = { x: base.x + Math.cos(lean) * long, y: base.y + Math.sin(lean) * long };
    const wide = 1.3 * scale;
    const across = { x: -Math.sin(lean) * wide, y: Math.cos(lean) * wide };
    painter.fillStyle(GRANITE_DARK, 0.95 * alpha);
    painter.fillTriangle(
      base.x - across.x,
      base.y - across.y + 0.8,
      base.x + across.x,
      base.y + across.y + 0.8,
      tip.x,
      tip.y + 0.8,
    );
    painter.fillStyle(GRANITE, alpha);
    painter.fillTriangle(
      base.x - across.x,
      base.y - across.y,
      base.x + across.x,
      base.y + across.y,
      tip.x,
      tip.y,
    );
    painter.fillStyle(GRANITE_LIT, alpha);
    painter.fillTriangle(base.x - across.x, base.y - across.y, base.x, base.y, tip.x, tip.y);
    painter.fillStyle(WHITE, 0.8 * alpha);
    painter.fillCircle(tip.x, tip.y, 0.5);
  }
}

export const SLIVER_ARMOR: SkillSignature = {
  onBody: {
    paintUnder: none,
    paintOver(painter, frame) {
      if (holds(frame)) {
        const formed = formedOf(frame);
        paintSlivers(painter, frame, 0.3 + 0.7 * formed, 0.4 + 0.6 * formed);
      }
    },
    bounds: bodyBounds(1.4, 8),
    // The slivers sink back and fade.
    end: {
      seconds: END_SECONDS,
      paint(painter, frame, t) {
        paintSlivers(painter, lastOf(frame), frame.reducedMotion ? 1 : 1 - easeOut(t), 1 - t);
      },
    },
  },
};

// --- Iron Mist: a low grey iron-dust haze clinging to the legs -------------

/** The haze's two rows: share of the height up, half-width in radii, discs, disc size in radii. */
const HAZE_ROWS = [
  { up: 0.02, wide: 1.2, discs: 6, round: 0.3 },
  { up: 0.24, wide: 0.8, discs: 5, round: 0.26 },
] as const;
const HAZE_FLECKS = 8;
/** How long the haze takes to sway once, s. */
const HAZE_SWAY_SECONDS = 2.4;

/** One row of the haze, `settle` 0..1 sunk to the feet, at `alpha`. */
function paintHaze(
  painter: SignaturePainter,
  frame: OnBodyFrame,
  row: 0 | 1,
  alpha: number,
  settle: number,
): void {
  const { up, wide, discs, round } = HAZE_ROWS[row];
  const sway = Math.sin((TURN * elapsed(frame)) / HAZE_SWAY_SECONDS);
  for (let disc = 0; disc < discs; disc += 1) {
    const share = disc / (discs - 1) - 0.5;
    const at = upBody(
      frame,
      up * (1 - settle),
      2 * share * wide + 0.06 * sway * (disc % 2 === 0 ? 1 : -1),
    );
    const size = frame.radius * round * (0.8 + 0.4 * noise(frame.seed, 2150 + row * 10 + disc));
    painter.fillStyle(IRON_HAZE, 0.45 * alpha);
    painter.fillCircle(at.x, at.y, size);
    painter.lineStyle(0.6, IRON_EDGE, 0.35 * alpha);
    painter.strokeCircle(at.x, at.y, size);
    painter.fillStyle(IRON_DARK, 0.8 * alpha);
    painter.fillCircle(at.x + size * 0.3, at.y - size * 0.2, 0.5);
  }
  // Metallic flecks catching light, on the upper row.
  if (row === 1) {
    for (let fleck = 0; fleck < HAZE_FLECKS; fleck += 1) {
      const at = upBody(
        frame,
        (0.04 + 0.28 * noise(frame.seed, 2170 + fleck)) * (1 - settle),
        (noise(frame.seed, 2180 + fleck) - 0.5) * 1.8,
      );
      const catches = 0.5 + 0.5 * Math.sin(elapsed(frame) * 3 + fleck * 2.1);
      painter.fillStyle(IRON_LIT, (0.5 + 0.5 * catches) * alpha);
      painter.fillCircle(at.x, at.y, 0.6);
    }
  }
}

export const IRON_MIST: SkillSignature = {
  onBody: {
    paintUnder(painter, frame) {
      if (holds(frame)) {
        paintHaze(painter, frame, 0, 0.4 + 0.6 * formedOf(frame), 0);
      }
    },
    paintOver(painter, frame) {
      if (holds(frame)) {
        paintHaze(painter, frame, 1, 0.4 + 0.6 * formedOf(frame), 0);
      }
    },
    bounds: bodyBounds(1.6, 6),
    // The haze thins and settles as iron specks round the feet.
    end: {
      seconds: END_SECONDS,
      paint(painter, frame, t) {
        const last = lastOf(frame);
        const settle = frame.reducedMotion ? 0 : easeOut(t);
        paintHaze(painter, last, 0, 1 - t, settle);
        paintHaze(painter, last, 1, 1 - t, settle);
      },
    },
  },
};

// --- Stone Sheath: a shard burst from two bodies, smooth plates on the limbs

/** How long its burst plays, s, and how far its chunks and chips fly, px. */
const SHEATH_SECONDS = 0.6;
const SHEATH_CHUNKS = 22;
const SHEATH_CHIPS = 26;
/** The plates: share of the height up, radii across, length and width at scale 1, px. */
const SHEATH_PLATES = [
  { up: 0.46, side: -0.95, long: 9, wide: 3.2 },
  { up: 0.46, side: 0.95, long: 9, wide: 3.2 },
  { up: 0.14, side: -0.36, long: 7, wide: 3 },
  { up: 0.14, side: 0.36, long: 7, wide: 3 },
] as const;

/**
 * The bodies its burst bursts from: the caster and its ally, each marked by
 * the sheath going on them; the caster's feet alone when none was.
 */
function sheathCentres(frame: ImpactFrame): Point[] {
  const marked = frame.hits.filter((hit) => hit.marked && hit.damage === 0);
  if (marked.length > 0) {
    return marked.map((hit) => hit.at);
  }
  return [frame.casterFeet ?? frame.at];
}

/** A smooth rounded upright bar at `at`: dark edge, granite face, a facet strip and a pale line. */
function paintSheathPlate(
  painter: SignaturePainter,
  at: Point,
  long: number,
  wide: number,
  alpha: number,
): void {
  const half = wide / 2;
  const bar = (dx: number, dy: number): Point[] => {
    const top = at.y - long / 2 + half + dy;
    const low = at.y + long / 2 - half + dy;
    const cap = (y: number, from: number): Point[] =>
      Array.from({ length: 6 }, (_, k) => {
        const angle = from + (Math.PI * k) / 5;
        return { x: at.x + dx + Math.cos(angle) * half, y: y + Math.sin(angle) * half };
      });
    return [...cap(top, Math.PI), ...cap(low, 0)];
  };
  painter.fillStyle(GRANITE_DARK, 0.95 * alpha);
  painter.fillPoints(bar(0.6, 0.8), true);
  painter.fillStyle(GRANITE, alpha);
  painter.fillPoints(bar(0, 0), true);
  painter.fillStyle(GRANITE_DARK, 0.35 * alpha);
  painter.fillPoints(
    [
      { x: at.x + half * 0.2, y: at.y - long / 2 + half },
      { x: at.x + half, y: at.y - long / 2 + half },
      { x: at.x + half, y: at.y + long / 2 - half },
      { x: at.x + half * 0.2, y: at.y + long / 2 - half },
    ],
    true,
  );
  painter.lineStyle(0.6, GRANITE_LIT, 0.9 * alpha);
  painter.lineBetween(
    at.x - half * 0.4,
    at.y - long / 2 + half,
    at.x - half * 0.4,
    at.y + long / 2 - half,
  );
}

/** Every sheath plate, `slid` px down the limb, at `alpha`. */
function paintSheath(
  painter: SignaturePainter,
  frame: OnBodyFrame,
  alpha: number,
  slid: number,
): void {
  const scale = scaleOf(frame);
  for (const plate of SHEATH_PLATES) {
    const at = upBody(frame, plate.up, plate.side);
    paintSheathPlate(
      painter,
      { x: at.x, y: at.y + slid },
      plate.long * scale,
      plate.wide * scale,
      alpha,
    );
  }
}

export const STONE_SHEATH: SkillSignature = capped({
  impact: {
    life: () => SHEATH_SECONDS,
    paintGround(painter, frame) {
      const t = frame.reducedMotion ? 0.2 : clamp01(ageOf(frame) / SHEATH_SECONDS);
      for (const [index, centre] of sheathCentres(frame).entries()) {
        dustPuff(painter, centre, 14, t, frame.seed + index);
      }
    },
    paintAir(painter, frame) {
      const t = frame.reducedMotion ? 0.2 : clamp01(ageOf(frame) / SHEATH_SECONDS);
      for (const [index, centre] of sheathCentres(frame).entries()) {
        const seed = frame.seed * 7 + index;
        const chest = { x: centre.x, y: centre.y - 12 };
        stoneChunks(painter, chest, 12, 6, SHEATH_CHUNKS, t, seed);
        stoneChunks(painter, chest, 12, 8, SHEATH_CHIPS, t, seed + 50, 1.2);
      }
      // The foes near them are struck: chunks landing on each.
      for (const [index, hit] of frame.hits.entries()) {
        if (hit.damage > 0) {
          stoneChunks(
            painter,
            { x: hit.at.x, y: hit.at.y - 14 },
            12,
            3,
            8,
            t,
            frame.seed * 11 + index,
          );
        }
      }
    },
    bounds: boundsAround,
  },
  onBody: {
    paintUnder: none,
    paintOver(painter, frame) {
      if (holds(frame)) {
        paintSheath(painter, frame, 0.4 + 0.6 * formedOf(frame), 0);
      }
    },
    bounds: bodyBounds(1.3, 6),
    // The plates slide off and drop as four chunks.
    end: {
      seconds: END_SECONDS,
      paint(painter, frame, t) {
        if (frame.reducedMotion) {
          paintSheath(painter, frame, 1 - t, 0);
          return;
        }
        const slide = easeOut(clamp01(t / 0.4));
        paintSheath(painter, frame, 1 - slide, 4 * scaleOf(frame) * slide);
        for (const [index, plate] of SHEATH_PLATES.entries()) {
          const at = upBody(frame, plate.up, plate.side);
          stoneChunks(
            painter,
            at,
            frame.at.y - at.y,
            1,
            4,
            t,
            frame.seed + index,
            2 * scaleOf(frame),
          );
        }
      },
    },
  },
});

// --- Stoneflesh Aura: the skin turned to matte stone ----------------------

const SKIN_MIDDLE = 0.5;
const SKIN_WIDE = 0.9;
const SKIN_TALL = 0.47;
const SKIN_SPECKS = 14;
const SKIN_CRACKS = 5;

/** The skin's outline. */
function skinOf(frame: OnBodyFrame): Point[] {
  return ring(upBody(frame, SKIN_MIDDLE), frame.radius * SKIN_WIDE, frame.tall * SKIN_TALL, 24);
}

/** A point on the skin, by its seed's `key`: `share` of the way out from its middle. */
function onSkin(frame: OnBodyFrame, key: number, share: number): Point {
  const angle = TURN * noise(frame.seed, key);
  const out = share * Math.sqrt(noise(frame.seed, key + 1));
  const centre = upBody(frame, SKIN_MIDDLE);
  return {
    x: centre.x + Math.cos(angle) * frame.radius * SKIN_WIDE * out,
    y: centre.y + Math.sin(angle) * frame.tall * SKIN_TALL * out,
  };
}

/** The stone skin: a matte disc, a granite stipple, fine cracks and a facet rim. No highlight. */
function paintSkin(painter: SignaturePainter, frame: OnBodyFrame, alpha: number): void {
  const skin = skinOf(frame);
  painter.fillStyle(STONE_SKIN, 0.55 * alpha);
  painter.fillPoints(skin, true);
  for (let speck = 0; speck < SKIN_SPECKS; speck += 1) {
    const at = onSkin(frame, 2200 + speck * 2, 0.9);
    painter.fillStyle(speck % 2 === 0 ? GRANITE_DARK : GRANITE, 0.7 * alpha);
    painter.fillCircle(at.x, at.y, 0.6);
  }
  painter.lineStyle(0.5, CRACK, 0.7 * alpha);
  for (let crack = 0; crack < SKIN_CRACKS; crack += 1) {
    const from = onSkin(frame, 2240 + crack * 4, 0.7);
    const bend = onSkin(frame, 2242 + crack * 4, 0.8);
    const mid = { x: (from.x + bend.x) / 2 + 1, y: (from.y + bend.y) / 2 - 1 };
    painter.strokePoints([from, mid, { x: (mid.x + bend.x) / 2, y: (mid.y + bend.y) / 2 }], false);
  }
  painter.lineStyle(0.8, GRANITE_DARK, 0.8 * alpha);
  painter.strokePoints(skin, true);
}

export const STONEFLESH_AURA: SkillSignature = {
  onBody: {
    paintUnder: none,
    paintOver(painter, frame) {
      if (holds(frame)) {
        paintSkin(painter, frame, 0.3 + 0.7 * formedOf(frame));
      }
    },
    bounds: bodyBounds(1.2, 8),
    // The stone lifts off in thin flakes that fall round the feet in dust.
    end: {
      seconds: END_SECONDS,
      paint(painter, frame, t) {
        paintSkin(painter, frame, 1 - (frame.reducedMotion ? t : clamp01(t / 0.4)));
        if (frame.reducedMotion) {
          return;
        }
        const centre = upBody(frame, SKIN_MIDDLE);
        stoneChunks(
          painter,
          centre,
          frame.at.y - centre.y,
          6,
          frame.radius * 0.8,
          t,
          frame.seed,
          1.4 * scaleOf(frame),
          { top: STONE_SKIN, edge: GRANITE_DARK },
        );
        dustPuff(painter, frame.at, frame.radius * 0.5, t, frame.seed);
      },
    },
  },
};

// --- Stone Striker: small ochre dust swirls round both hands ---------------

/** The hands: a share of the height up, radii out. */
const HANDS_UP = 0.5;
const HANDS_SIDE = 1;
const SWIRL_ARCS = 3;
const SWIRL_ROUND = 4.5;
/** How long a swirl takes to go round once, s. */
const SWIRL_SECONDS = 2;
const SWIRL_GRIT = 3;
const GRIT_DRIFT = 6;

/** Both hands' swirls, `loose` 0..1 opened out, at `alpha`. */
function paintSwirls(
  painter: SignaturePainter,
  frame: OnBodyFrame,
  alpha: number,
  loose: number,
): void {
  const scale = scaleOf(frame);
  const time = elapsed(frame);
  const spin = (TURN * time) / SWIRL_SECONDS;
  for (const side of [-1, 1] as const) {
    const hand = upBody(frame, HANDS_UP, side * HANDS_SIDE);
    // Two low dust discs under the swirl.
    painter.fillStyle(DUST, 0.35 * alpha);
    painter.fillCircle(hand.x - 1.5 * scale, hand.y + 1.5 * scale, 2.4 * scale);
    painter.fillCircle(hand.x + 1.5 * scale, hand.y + 2 * scale, 2 * scale);
    painter.lineStyle(0.5, DUST_LIT, 0.3 * alpha);
    painter.strokeCircle(hand.x - 1.5 * scale, hand.y + 1.5 * scale, 2.4 * scale);
    for (let arc = 0; arc < SWIRL_ARCS; arc += 1) {
      const from = side * spin + (TURN * arc) / SWIRL_ARCS;
      const points = Array.from({ length: 5 }, (_, k) => {
        const angle = from + (k / 4) * 1.6;
        // Spiralling in towards the hand.
        const round = SWIRL_ROUND * scale * (1 + loose) * (1 - 0.35 * (k / 4));
        return { x: hand.x + Math.cos(angle) * round, y: hand.y + Math.sin(angle) * round * 0.6 };
      });
      painter.lineStyle(1.1, arc === 0 ? OCHRE : DUST, 0.85 * alpha);
      painter.strokePoints(points, false);
    }
    // Grit drifting off.
    for (let grit = 0; grit < SWIRL_GRIT; grit += 1) {
      const t = (time / SWIRL_SECONDS + grit / SWIRL_GRIT) % 1;
      const angle = TURN * noise(frame.seed, 2300 + grit + (side + 1) * 5);
      const out = SWIRL_ROUND * scale + GRIT_DRIFT * scale * (t + loose);
      painter.fillStyle(OCHRE, 0.9 * (1 - t) * alpha);
      painter.fillCircle(hand.x + Math.cos(angle) * out, hand.y + Math.sin(angle) * out * 0.6, 0.6);
    }
  }
}

export const STONE_STRIKER: SkillSignature = {
  onBody: {
    paintUnder: none,
    paintOver(painter, frame) {
      if (holds(frame)) {
        paintSwirls(painter, frame, 0.4 + 0.6 * formedOf(frame), 0);
      }
    },
    bounds: bodyBounds(HANDS_SIDE + 1, 6),
    // The swirls loosen and the dust drifts off.
    end: {
      seconds: END_SECONDS,
      paint(painter, frame, t) {
        paintSwirls(painter, lastOf(frame), 1 - t, frame.reducedMotion ? 0 : easeOut(t));
      },
    },
  },
};

export const EARTH_STATUSES_SIGNATURES: SignatureTable = {
  // Earth Magic enchantments (#5327).
  "elementalist.armor-of-earth": ARMOR_OF_EARTH,
  "elementalist.obsidian-flesh": OBSIDIAN_FLESH,
  "elementalist.kinetic-armor": KINETIC_ARMOR,
  "elementalist.magnetic-aura": MAGNETIC_AURA,
  "elementalist.sliver-armor": SLIVER_ARMOR,
  "elementalist.iron-mist": IRON_MIST,
  "elementalist.stone-sheath": STONE_SHEATH,
  "elementalist.stoneflesh-aura": STONEFLESH_AURA,
  "elementalist.stone-striker": STONE_STRIKER,
};
