import type { Vec2 } from "@vibewars/game-core";

import { mix, shade, WATER_LOOK, type WaterLook } from "./arena-palette.js";
import type { MapWater } from "./arena-snapshot.js";
import type { LiquidCellsOptions } from "./liquid-cells.js";
import {
  RIPPLE_HALF_LENGTH,
  rippleDrift,
  rippleSwell,
  type Ripple,
  type WaterShape,
} from "./water-shape.js";

/**
 * Water drawn through one lookup keyed by its depth (#2984): today each
 * key paints procedurally; a sprite replaces one by painting its texture
 * at the shape's `anchor` instead.
 */

/** The few drawing calls water needs, in Phaser `Graphics` terms: colours are 0xRRGGBB. */
export interface WaterPainter {
  fillStyle(colour: number, alpha: number): void;
  lineStyle(width: number, colour: number, alpha: number): void;
  /** Fill the closed outline. */
  fillOutline(outline: readonly Vec2[]): void;
  lineBetween(x1: number, y1: number, x2: number, y2: number): void;
  /** Stroke the ellipse `width` × `height` centred on (`x`, `y`). */
  strokeEllipse(x: number, y: number, width: number, height: number): void;
  /**
   * The edges of `outline` that are the water's own shore (#3350): all of
   * them, but where a piece of the water is cut, which meets the next.
   */
  shore(outline: readonly Vec2[]): readonly (readonly [Vec2, Vec2])[];
}

/** The biome's colours deep water's edge takes (#4058): the rest of water is the same everywhere. */
export interface WaterEdge {
  /** The sunk wall on the far shore: the graded floor's pit wall. */
  readonly wall: number;
  /** The stone lip: the biome's wall top. */
  readonly lip: number;
  /** The dark line round the lip. */
  readonly outline: number;
}

/** One layer of the liquid cells' texture, baked into the water (#4058). */
export interface CellLayer {
  /** Texture px to a world unit. */
  readonly scale: number;
}

/**
 * How one kind of water draws. `line` is 1 CSS px in world units;
 * `surface` is drawn once per map, `ripples` every frame at render time
 * `seconds`, held still under reduced motion. `cells` are baked over
 * the surface once per map, tinted `look.cell`.
 */
export interface WaterArt {
  readonly look: WaterLook;
  readonly cells: readonly CellLayer[];
  surface(painter: WaterPainter, shape: WaterShape, line: number, edge: WaterEdge): void;
  ripples(
    painter: WaterPainter,
    shape: WaterShape,
    line: number,
    seconds: number,
    still: boolean,
  ): void;
}

export type WaterArtKey = "water-deep" | "water-shallow";

export function waterArtKey(depth: MapWater["depth"]): WaterArtKey {
  return depth === "deep" ? "water-deep" : "water-shallow";
}

/** World units deep water sits under the floor: the far shore's sunk wall is this tall. */
export const WATER_SUNK = 6;
/** CSS px deep water's lip stands proud of the floor. */
export const LIP_RISE = 3;
/** CSS px wide the lip is, before its dark line. */
const LIP_WIDTH = 4;

/** The liquid cells' texture (#4058), painted once and shared by every water. */
export const WATER_CELLS: LiquidCellsOptions = { seed: 4058, sites: 15, gap: 7, size: 512 };

/** Two layers at different scales, still: drifting, they cost a frame too much (#4078). */
const CELL_LAYERS: readonly CellLayer[] = [{ scale: 0.5 }, { scale: 0.32 }];

/**
 * Water drawn from its look's colours (#4058). Deep: the far shore's
 * sunk wall, the fill, rings darker toward the middle, a stone lip. Shallow:
 * the see-through fill alone, its bank baked as foam over wet ground (#4311).
 */
function proceduralWater(depth: MapWater["depth"]): WaterArt {
  const look = WATER_LOOK[depth];
  return {
    look,
    cells: CELL_LAYERS,
    surface(painter, shape, line, edge) {
      const shore = painter.shore(shape.outline);
      if (look.lip) {
        // The water sits below the floor: on the far shore its wall shows.
        painter.fillStyle(edge.wall, 1);
        painter.fillOutline(shape.outline);
      }
      painter.fillStyle(look.fill, look.fillAlpha);
      painter.fillOutline(look.lip ? sunk(shape.outline, shore) : shape.outline);
      const { width, height } = shape.anchor;
      const wall = look.lip ? WATER_SUNK : 0;
      const step = Math.max(0, Math.min(width, height) / 2 - wall) / (look.rings + 1);
      for (let ring = 1; ring <= look.rings; ring += 1) {
        const inset = insetShore(shape.outline, shore, wall + ring * step);
        if (holdsRing(shape.outline, inset)) {
          painter.fillStyle(look.ring, look.ringAlpha);
          painter.fillOutline(inset);
        }
      }
      if (look.lip) {
        painter.lineStyle((LIP_WIDTH + 2) * line, edge.outline, 1);
        strokeShore(painter, shore, 0);
        for (let rise = 0; rise <= LIP_RISE; rise += 1) {
          painter.lineStyle(LIP_WIDTH * line, edge.lip, 0.6 + (0.4 * rise) / LIP_RISE);
          strokeShore(painter, shore, rise * line);
        }
      }
      if (shape.basin) {
        paintBasinRim(painter, shape.outline, shore, line, edge);
        paintBasinCentre(painter, basinCentre(shape.outline), line, edge, look);
      }
    },
    ripples(painter, shape, line, seconds, still) {
      if (look.rings > 0 && !still) {
        paintRingPulse(painter, shape, line, seconds, look);
      }
      if (!shape.basin) {
        paintRings(painter, shape.ripples, line, seconds, still, look.ripple, look.rippleAlpha);
        return;
      }
      // A basin's centre piece stands over the middle of its water: no ripple shows under it.
      const centre = basinCentre(shape.outline);
      const clear = (ripple: Ripple): boolean =>
        Math.hypot(ripple.at.x - centre.at.x, ripple.at.y - centre.at.y) >
        2 * centre.radius + RIPPLE_HALF_LENGTH;
      paintRings(
        painter,
        shape.ripples.filter(clear),
        line,
        seconds,
        still,
        look.ripple,
        look.rippleAlpha,
      );
      paintBasinSpout(painter, centre, line, seconds, still, look);
    },
  };
}

/** Seconds deep water's rings take to swell outward and come back (#4061). */
export const RING_PULSE_SECONDS = 6;
/** World units a ring's edge swells either way. */
export const RING_PULSE_REACH = 4;
/** How many steps of the swell are baked: one world unit apart, too fine to see step. */
const RING_PULSE_STEPS = 9;

/**
 * Each ring's edge, stroked along the shore only, at each step of the
 * swell from `RING_PULSE_REACH` in to as far out: a flat run of
 * `x1, y1, x2, y2` per ring and step. Baked the first time a piece of
 * water is drawn, so a frame only picks one.
 */
const ringEdges = new WeakMap<readonly Vec2[], readonly (readonly number[])[][]>();

function ringEdgesOf(
  painter: Pick<WaterPainter, "shore">,
  shape: WaterShape,
  look: WaterLook,
): readonly (readonly number[])[][] {
  const known = ringEdges.get(shape.outline);
  if (known !== undefined) {
    return known;
  }
  const shore = painter.shore(shape.outline);
  const isShore = (a: Vec2, b: Vec2): boolean =>
    shore.some(([from, to]) => from.x === a.x && from.y === a.y && to.x === b.x && to.y === b.y);
  const { width, height } = shape.anchor;
  const wall = look.lip ? WATER_SUNK : 0;
  const step = Math.max(0, Math.min(width, height) / 2 - wall) / (look.rings + 1);
  const edges: (readonly number[])[][] = [];
  for (let ring = 1; ring <= look.rings; ring += 1) {
    const steps: (readonly number[])[] = [];
    // Water too narrow for this ring at its deepest swell strokes none of it (#5105).
    const deepest = insetShore(shape.outline, shore, wall + ring * step + RING_PULSE_REACH);
    if (!holdsRing(shape.outline, deepest)) {
      edges.push(steps);
      continue;
    }
    for (let k = 0; k < RING_PULSE_STEPS; k += 1) {
      const swell = RING_PULSE_REACH * ((2 * k) / (RING_PULSE_STEPS - 1) - 1);
      const inset = insetShore(shape.outline, shore, Math.max(0, wall + ring * step - swell));
      const run: number[] = [];
      shape.outline.forEach((a, n) => {
        const b = shape.outline[(n + 1) % shape.outline.length] ?? a;
        const p = inset[n];
        const q = inset[(n + 1) % inset.length];
        if (isShore(a, b) && p !== undefined && q !== undefined) {
          run.push(p.x, p.y, q.x, q.y);
        }
      });
      steps.push(run);
    }
    edges.push(steps);
  }
  ringEdges.set(shape.outline, edges);
  return edges;
}

/**
 * Deep water's rings swelling slowly outward and back over
 * `RING_PULSE_SECONDS` at render time `seconds` (#4061): a pale edge on
 * each, the inner ones a beat behind the outer, faint enough never to
 * flash. Still water has none.
 */
export function paintRingPulse(
  painter: Pick<WaterPainter, "shore" | "lineStyle" | "lineBetween">,
  shape: WaterShape,
  line: number,
  seconds: number,
  look: WaterLook,
): void {
  const edges = ringEdgesOf(painter, shape, look);
  edges.forEach((steps, ring) => {
    const swell = Math.sin((2 * Math.PI * seconds) / RING_PULSE_SECONDS - ring * 0.6);
    const run = steps[Math.round(((swell + 1) / 2) * (RING_PULSE_STEPS - 1))];
    if (run === undefined) {
      return;
    }
    painter.lineStyle(line, look.ripple, look.rippleAlpha * (0.3 + 0.15 * swell));
    for (let k = 0; k + 3 < run.length; k += 4) {
      painter.lineBetween(run[k] ?? 0, run[k + 1] ?? 0, run[k + 2] ?? 0, run[k + 3] ?? 0);
    }
  });
}
/** `shore` stroked `rise` world units up. */
function strokeShore(
  painter: WaterPainter,
  shore: readonly (readonly [Vec2, Vec2])[],
  rise: number,
): void {
  for (const [a, b] of shore) {
    painter.lineBetween(a.x, a.y - rise, b.x, b.y - rise);
  }
}

/**
 * What of `outline` shows `art`'s water (#4058): deep water's is sunk
 * under the far shore's wall, shallow water's the whole of it.
 */
export function waterSurface(
  art: WaterArt,
  outline: readonly Vec2[],
  shore: readonly (readonly [Vec2, Vec2])[],
): readonly Vec2[] {
  return art.look.lip ? sunk(outline, shore) : outline;
}

/** Water's own surface under the far shore's wall: its shore pulled in half the wall, then sunk the other half. */
function sunk(
  outline: readonly Vec2[],
  shore: readonly (readonly [Vec2, Vec2])[],
): readonly Vec2[] {
  return insetShore(outline, shore, WATER_SUNK / 2).map((p) => ({
    x: p.x,
    y: p.y + WATER_SUNK / 2,
  }));
}

/** Square world units the least ring keeps: any smaller is a sliver, not a ring. */
const RING_MIN_AREA = 64;

/** Twice `outline`'s signed area: positive winds clockwise on screen, with y down. */
function signedArea(outline: readonly Vec2[]): number {
  return outline.reduce((sum, p, k) => {
    const q = outline[(k + 1) % outline.length] ?? p;
    return sum + p.x * q.y - q.x * p.y;
  }, 0);
}

/**
 * Whether `inset`, pulled in from `outline`, is still a ring (#5105):
 * wound the same way, more than a sliver, and never crossing itself.
 * Pulled in further than the water is wide, its edges cross over.
 */
export function holdsRing(outline: readonly Vec2[], inset: readonly Vec2[]): boolean {
  const before = signedArea(outline);
  const after = signedArea(inset);
  if (Math.sign(after) !== Math.sign(before) || Math.abs(after) / 2 < RING_MIN_AREA) {
    return false;
  }
  const count = inset.length;
  for (let i = 0; i < count; i += 1) {
    for (let j = i + 2; j < count; j += 1) {
      if (i === 0 && j === count - 1) {
        continue;
      }
      const a = inset[i];
      const b = inset[(i + 1) % count];
      const c = inset[j];
      const d = inset[(j + 1) % count];
      if (
        a !== undefined &&
        b !== undefined &&
        c !== undefined &&
        d !== undefined &&
        segmentsCross(a, b, c, d)
      ) {
        return false;
      }
    }
  }
  return true;
}

/** Whether segment `ab` crosses segment `cd` strictly: a shared end or a graze is no crossing. */
function segmentsCross(a: Vec2, b: Vec2, c: Vec2, d: Vec2): boolean {
  const side = (p: Vec2, q: Vec2, r: Vec2): number =>
    Math.sign((q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x));
  return side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0;
}

/** A mitre may reach this many times the inset at a sharp corner, no further. */
const MITRE_LIMIT = 3;

/**
 * `outline` with its `shore` edges moved `by` inward and its cut edges
 * left where they are, so a piece of water meets the next without a seam.
 */
export function insetShore(
  outline: readonly Vec2[],
  shore: readonly (readonly [Vec2, Vec2])[],
  by: number,
): readonly Vec2[] {
  const area = signedArea(outline);
  // With y down, a positive shoelace sum winds clockwise on screen, and (-dy, dx) points in.
  const inward = area > 0 ? 1 : -1;
  const isShore = (a: Vec2, b: Vec2): boolean =>
    shore.some(([from, to]) => from.x === a.x && from.y === a.y && to.x === b.x && to.y === b.y);
  const edges = outline.map((a, k) => {
    const b = outline[(k + 1) % outline.length] ?? a;
    const length = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    const normal = { x: (-(b.y - a.y) / length) * inward, y: ((b.x - a.x) / length) * inward };
    return { normal, by: isShore(a, b) ? by : 0 };
  });
  return outline.map((p, k) => {
    const before = edges[(k + outline.length - 1) % outline.length];
    const after = edges[k];
    if (before === undefined || after === undefined) {
      return p;
    }
    // The corner where the two moved edges meet: d = n1·m = by1 and n2·m = by2.
    const n1 = before.normal;
    const n2 = after.normal;
    const det = n1.x * n2.y - n1.y * n2.x;
    if (Math.abs(det) < 1e-9) {
      return { x: p.x + n2.x * after.by, y: p.y + n2.y * after.by };
    }
    let mx = (before.by * n2.y - after.by * n1.y) / det;
    let my = (n1.x * after.by - n2.x * before.by) / det;
    const reach = Math.hypot(mx, my);
    const limit = MITRE_LIMIT * Math.max(before.by, after.by);
    if (reach > limit) {
      mx *= limit / reach;
      my *= limit / reach;
    }
    return { x: p.x + mx, y: p.y + my };
  });
}

/**
 * Pale rings on water, each swelling and drifting slowly on its own beat
 * at render time `seconds` (#4058): ellipses, flat as the floor is.
 */
export function paintRings(
  painter: Pick<WaterPainter, "lineStyle" | "strokeEllipse">,
  ripples: readonly Ripple[],
  line: number,
  seconds: number,
  still: boolean,
  colour: number,
  alpha: number,
): void {
  for (const ripple of ripples) {
    const swell = rippleSwell(ripple, seconds, still);
    const width = 2 * RIPPLE_HALF_LENGTH * (0.6 + 0.4 * swell);
    painter.lineStyle(line, colour, alpha * (1 - swell * 0.6));
    painter.strokeEllipse(
      ripple.at.x + rippleDrift(ripple, seconds, still),
      ripple.at.y,
      width,
      width / 2,
    );
  }
}

/**
 * Level ripple strokes, each swelling and drifting on its own beat at
 * render time `seconds`: a watery zone's (#3052).
 */
export function paintRipples(
  painter: Pick<WaterPainter, "lineStyle" | "lineBetween">,
  ripples: readonly Ripple[],
  line: number,
  seconds: number,
  still: boolean,
  colour: number,
  alpha: number,
): void {
  for (const ripple of ripples) {
    const drift = rippleDrift(ripple, seconds, still);
    const { x, y } = ripple.at;
    painter.lineStyle(1.5 * line, colour, alpha * rippleSwell(ripple, seconds, still));
    painter.lineBetween(x - RIPPLE_HALF_LENGTH + drift, y, x + RIPPLE_HALF_LENGTH + drift, y);
  }
}

/** World units wide a basin's stone rim is, just inside its water (#4381). */
export const BASIN_RIM_WIDTH = 16;
/** World units a basin's rim stands over its water: its inner face this tall. */
export const BASIN_RIM_RISE = 8;
/** World units between the dark joints along a basin's rim. */
const BASIN_JOINT_SPACING = 40;
/** A basin's centre piece's radius, a share of the basin's inradius. */
export const BASIN_CENTRE_SHARE = 0.2;
/** Seconds a drop takes to fall from the bowl into the basin. */
const DROP_SECONDS = 1.1;
/** Seconds a ring from a landed drop takes to spread and fade. */
const SPLASH_SECONDS = 1.6;
/** Drops falling from the bowl's lip at once, evenly round it. */
const DROPS = 10;
/** NW, the light's way on every map: a face toward it is lit. */
const TO_LIGHT = { x: -Math.SQRT1_2, y: -Math.SQRT1_2 };

/** Where a basin's centre piece stands and how big it is (#4381). */
export interface BasinCentre {
  readonly at: Vec2;
  readonly radius: number;
  /** World units its bowl stands over the water. */
  readonly height: number;
}

/** `outline`'s centroid, and its centre piece, 0.2 × the inradius there. */
export function basinCentre(outline: readonly Vec2[]): BasinCentre {
  let area = 0;
  let x = 0;
  let y = 0;
  outline.forEach((p, k) => {
    const q = outline[(k + 1) % outline.length] ?? p;
    const cross = p.x * q.y - q.x * p.y;
    area += cross;
    x += (p.x + q.x) * cross;
    y += (p.y + q.y) * cross;
  });
  const at = area === 0 ? (outline[0] ?? { x: 0, y: 0 }) : { x: x / (3 * area), y: y / (3 * area) };
  const inradius = Math.min(
    ...outline.map((p, k) => {
      const q = outline[(k + 1) % outline.length] ?? p;
      const length = Math.hypot(q.x - p.x, q.y - p.y) || 1;
      return Math.abs((q.x - p.x) * (p.y - at.y) - (p.x - at.x) * (q.y - p.y)) / length;
    }),
  );
  const radius = BASIN_CENTRE_SHARE * inradius;
  return { at, radius, height: 1.2 * radius };
}

/** An ellipse's outline, `rx` × `ry` round `at`. */
function ellipse(at: Vec2, rx: number, ry: number): readonly Vec2[] {
  return Array.from({ length: 24 }, (_, k) => {
    const angle = (2 * Math.PI * k) / 24;
    return { x: at.x + rx * Math.cos(angle), y: at.y + ry * Math.sin(angle) };
  });
}

/**
 * A basin's raised stone rim (#4381), `BASIN_RIM_WIDTH` inside its
 * `shore`: dressed stone a step lighter than the biome's wall top, so it
 * reads against the paving round it, its inner face shaded dark down to
 * the water where it faces the camera, a lit lip toward the NW, a dark
 * line on both its edges and a joint every `BASIN_JOINT_SPACING`. It
 * draws over the water only.
 */
function paintBasinRim(
  painter: WaterPainter,
  outline: readonly Vec2[],
  shore: readonly (readonly [Vec2, Vec2])[],
  line: number,
  edge: WaterEdge,
): void {
  const inner = insetShore(outline, shore, BASIN_RIM_WIDTH);
  const isShore = (a: Vec2, b: Vec2): boolean =>
    shore.some(([from, to]) => from.x === a.x && from.y === a.y && to.x === b.x && to.y === b.y);
  const top = mix(edge.lip, 0xffffff, 0.25);
  const lit = mix(edge.lip, 0xffffff, 0.6);
  outline.forEach((a, k) => {
    const b = outline[(k + 1) % outline.length] ?? a;
    const a2 = inner[k] ?? a;
    const b2 = inner[(k + 1) % inner.length] ?? b;
    if (!isShore(a, b)) {
      return;
    }
    const length = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    const mid = { x: (a2.x + b2.x - a.x - b.x) / 2, y: (a2.y + b2.y - a.y - b.y) / 2 };
    const reach = Math.hypot(mid.x, mid.y) || 1;
    const inward = { x: mid.x / reach, y: mid.y / reach };
    if (inward.y > 0.2) {
      painter.fillStyle(shade(edge.lip, 0.6), 1);
      painter.fillOutline([
        a2,
        b2,
        { x: b2.x, y: b2.y + BASIN_RIM_RISE },
        { x: a2.x, y: a2.y + BASIN_RIM_RISE },
      ]);
    }
    painter.fillStyle(top, 1);
    painter.fillOutline([a, b, b2, a2]);
    const toLight = inward.x * TO_LIGHT.x + inward.y * TO_LIGHT.y;
    if (toLight < -0.3) {
      painter.lineStyle(2 * line, lit, 0.9);
      painter.lineBetween(a.x, a.y, b.x, b.y);
    } else if (toLight > 0.3) {
      painter.lineStyle(2 * line, lit, 0.9);
      painter.lineBetween(a2.x, a2.y, b2.x, b2.y);
    }
    painter.lineStyle(1.5 * line, edge.outline, 1);
    painter.lineBetween(a.x, a.y, b.x, b.y);
    painter.lineBetween(a2.x, a2.y, b2.x, b2.y);
    const joints = Math.max(1, Math.round(length / BASIN_JOINT_SPACING));
    painter.lineStyle(line, edge.outline, 0.7);
    for (let j = 0; j < joints; j += 1) {
      const t = j / joints;
      painter.lineBetween(
        a.x + (b.x - a.x) * t,
        a.y + (b.y - a.y) * t,
        a2.x + (b2.x - a2.x) * t,
        a2.y + (b2.y - a2.y) * t,
      );
    }
  });
}

/**
 * A basin's centre piece (#4381): a round pedestal and bowl in the rim's
 * stone, lit from the NW, its contact shadow on the water and still water
 * in the bowl.
 */
function paintBasinCentre(
  painter: WaterPainter,
  centre: BasinCentre,
  line: number,
  edge: WaterEdge,
  look: WaterLook,
): void {
  const { at, radius, height } = centre;
  const top = { x: at.x, y: at.y - height };
  painter.fillStyle(0x000000, 0.3);
  painter.fillOutline(
    ellipse({ x: at.x + 0.3 * radius, y: at.y + 0.2 * radius }, 1.2 * radius, 0.6 * radius),
  );
  const stem = 0.3 * radius;
  painter.fillStyle(shade(edge.lip, 0.35), 1);
  painter.fillOutline(ellipse(at, stem, 0.5 * stem));
  painter.fillOutline([
    { x: at.x - stem, y: top.y },
    { x: at.x + stem, y: top.y },
    { x: at.x + stem, y: at.y },
    { x: at.x - stem, y: at.y },
  ]);
  painter.fillStyle(edge.lip, 1);
  painter.fillOutline([
    { x: at.x - stem, y: top.y },
    { x: at.x - 0.2 * stem, y: top.y },
    { x: at.x - 0.2 * stem, y: at.y },
    { x: at.x - stem, y: at.y },
  ]);
  painter.fillStyle(shade(edge.lip, 0.45), 1);
  painter.fillOutline(ellipse({ x: top.x, y: top.y + 0.2 * radius }, radius, 0.5 * radius));
  painter.fillStyle(edge.lip, 1);
  painter.fillOutline(ellipse(top, radius, 0.5 * radius));
  painter.fillStyle(look.fill, 1);
  painter.fillOutline(
    ellipse({ x: top.x, y: top.y + 0.04 * radius }, 0.78 * radius, 0.36 * radius),
  );
  painter.lineStyle(1.5 * line, mix(edge.lip, 0xffffff, 0.35), 0.9);
  const lip = ellipse(top, radius, 0.5 * radius);
  for (let k = 10; k < 17; k += 1) {
    const p = lip[k];
    const q = lip[k + 1];
    if (p !== undefined && q !== undefined) {
      painter.lineBetween(p.x, p.y, q.x, q.y);
    }
  }
  painter.lineStyle(line, edge.outline, 1);
  painter.strokeEllipse(top.x, top.y, 2 * radius, radius);
}

/**
 * Water falling from a basin's bowl at render time `seconds` (#4381):
 * `DROPS` streaks round its lip, each landing in a ring that spreads and
 * fades. `still`, every drop and ring holds at phase 0.
 */
export function paintBasinSpout(
  painter: Pick<WaterPainter, "lineStyle" | "lineBetween" | "strokeEllipse">,
  centre: BasinCentre,
  line: number,
  seconds: number,
  still: boolean,
  look: WaterLook,
): void {
  const { at, radius, height } = centre;
  const time = still ? 0 : seconds;
  for (let k = 0; k < DROPS; k += 1) {
    const angle = (2 * Math.PI * (k + 0.5)) / DROPS;
    const from = {
      x: at.x + radius * Math.cos(angle),
      y: at.y - height + 0.5 * radius * Math.sin(angle),
    };
    const to = {
      x: at.x + 1.5 * radius * Math.cos(angle),
      y: at.y + 0.75 * radius * Math.sin(angle),
    };
    const fall = (((time / DROP_SECONDS + k / DROPS) % 1) + 1) % 1;
    const dropAt = (p: number): Vec2 => ({
      x: from.x + (to.x - from.x) * Math.sqrt(p),
      y: from.y + (to.y - from.y) * p * p,
    });
    const head = dropAt(fall);
    const tail = dropAt(Math.max(0, fall - 0.15));
    painter.lineStyle(1.5 * line, look.ripple, 0.85);
    painter.lineBetween(tail.x, tail.y, head.x, head.y);
    const spread = (((time / SPLASH_SECONDS + k / DROPS) % 1) + 1) % 1;
    const width = 4 + 0.6 * radius * spread;
    painter.lineStyle(line, look.ripple, look.rippleAlpha * (1 - spread));
    painter.strokeEllipse(to.x, to.y, width, width / 2);
  }
}

export const WATER_ART: Record<WaterArtKey, WaterArt> = {
  "water-deep": proceduralWater("deep"),
  "water-shallow": proceduralWater("shallow"),
};
