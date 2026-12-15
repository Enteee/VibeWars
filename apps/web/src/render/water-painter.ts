import type { Vec2 } from "@vibewars/game-core";

import { WATER_LOOK, type WaterLook } from "./arena-palette.js";
import type { MapWater } from "./arena-snapshot.js";
import { grownBy, overlaps, type Box } from "./graphics-cull.js";
import {
  outlineBox,
  RIPPLE_DRIFT,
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

/**
 * How one kind of water moves over env2's surface (#5206). `line` is 1
 * CSS px in world units; `ripples` draws every frame at render time
 * `seconds`, held still under reduced motion, only what meets `view`
 * (#5267), in the shape's own coordinates.
 */
export interface WaterArt {
  readonly look: WaterLook;
  ripples(
    painter: WaterPainter,
    shape: WaterShape,
    line: number,
    seconds: number,
    still: boolean,
    view: Box,
  ): void;
}

export type WaterArtKey = "water-deep" | "water-shallow";

export function waterArtKey(depth: MapWater["depth"]): WaterArtKey {
  return depth === "deep" ? "water-deep" : "water-shallow";
}

/** World units deep water sits under the floor: the far shore's sunk wall is this tall. */
const WATER_SUNK = 6;

/**
 * Water's motion from its look's colours (#4058): deep water's rings
 * swelling, the ripples, and a basin's spout.
 */
function proceduralWater(depth: MapWater["depth"]): WaterArt {
  const look = WATER_LOOK[depth];
  return {
    look,
    ripples(painter, shape, line, seconds, still, view) {
      if (look.rings > 0 && !still) {
        paintRingPulse(painter, shape, line, seconds, look, view);
      }
      if (!shape.basin) {
        paintRings(
          painter,
          shape.ripples,
          line,
          seconds,
          still,
          look.ripple,
          look.rippleAlpha,
          view,
        );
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
        view,
      );
      paintBasinSpout(painter, centre, line, seconds, still, look, view);
    },
  };
}

/** Seconds deep water's rings take to swell outward and come back (#4061). */
export const RING_PULSE_SECONDS = 6;
/** World units a ring's edge swells either way. */
export const RING_PULSE_REACH = 4;
/**
 * World units a ripple's stroke reaches from its centre, drifted to its
 * furthest: one wholly further than this off the view is not drawn (#5267).
 */
export const RIPPLE_REACH = RIPPLE_HALF_LENGTH + RIPPLE_DRIFT;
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
 * flash. Still water has none, and water off `view` draws none (#5267).
 */
export function paintRingPulse(
  painter: Pick<WaterPainter, "shore" | "lineStyle" | "lineBetween">,
  shape: WaterShape,
  line: number,
  seconds: number,
  look: WaterLook,
  view: Box,
): void {
  // Every ring is inside the shore, give or take its swell and its stroke.
  if (!overlaps(grownBy(outlineBox(shape.outline), RING_PULSE_REACH + line), view)) {
    return;
  }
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
function holdsRing(outline: readonly Vec2[], inset: readonly Vec2[]): boolean {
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

/** Whether a ripple at `at`, stroked `line` wide, may show in `view` (#5267). */
function rippleInView(at: Vec2, line: number, view: Box): boolean {
  const reach = RIPPLE_REACH + line;
  return (
    at.x - reach <= view.right &&
    at.x + reach >= view.left &&
    at.y - reach <= view.bottom &&
    at.y + reach >= view.top
  );
}

/**
 * Pale rings on water, each swelling and drifting slowly on its own beat
 * at render time `seconds` (#4058): ellipses, flat as the floor is.
 * One off `view` is skipped (#5267).
 */
export function paintRings(
  painter: Pick<WaterPainter, "lineStyle" | "strokeEllipse">,
  ripples: readonly Ripple[],
  line: number,
  seconds: number,
  still: boolean,
  colour: number,
  alpha: number,
  view: Box,
): void {
  for (const ripple of ripples) {
    if (!rippleInView(ripple.at, line, view)) {
      continue;
    }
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
 * render time `seconds`: a watery zone's (#3052). One off `view` is
 * skipped (#5267).
 */
export function paintRipples(
  painter: Pick<WaterPainter, "lineStyle" | "lineBetween">,
  ripples: readonly Ripple[],
  line: number,
  seconds: number,
  still: boolean,
  colour: number,
  alpha: number,
  view: Box,
): void {
  for (const ripple of ripples) {
    if (!rippleInView(ripple.at, 1.5 * line, view)) {
      continue;
    }
    const drift = rippleDrift(ripple, seconds, still);
    const { x, y } = ripple.at;
    painter.lineStyle(1.5 * line, colour, alpha * rippleSwell(ripple, seconds, still));
    painter.lineBetween(x - RIPPLE_HALF_LENGTH + drift, y, x + RIPPLE_HALF_LENGTH + drift, y);
  }
}

/** A basin's centre piece's radius, a share of the basin's inradius. */
export const BASIN_CENTRE_SHARE = 0.2;
/** Seconds a drop takes to fall from the bowl into the basin. */
const DROP_SECONDS = 1.1;
/** Seconds a ring from a landed drop takes to spread and fade. */
const SPLASH_SECONDS = 1.6;
/** Drops falling from the bowl's lip at once, evenly round it. */
const DROPS = 10;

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

/**
 * Water falling from a basin's bowl at render time `seconds` (#4381):
 * `DROPS` streaks round its lip, each landing in a ring that spreads and
 * fades. `still`, every drop and ring holds at phase 0. Off `view`, none
 * is drawn (#5267).
 */
export function paintBasinSpout(
  painter: Pick<WaterPainter, "lineStyle" | "lineBetween" | "strokeEllipse">,
  centre: BasinCentre,
  line: number,
  seconds: number,
  still: boolean,
  look: WaterLook,
  view: Box,
): void {
  const { at, radius, height } = centre;
  // Its widest splash lands 1.5 radii out and spreads 2 + 0.3 radii more;
  // its drops fall from `height` up.
  const reach = 1.8 * radius + 2 + line;
  const spout = {
    left: at.x - reach,
    top: at.y - height - reach,
    right: at.x + reach,
    bottom: at.y + reach,
  };
  if (!overlaps(spout, view)) {
    return;
  }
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
