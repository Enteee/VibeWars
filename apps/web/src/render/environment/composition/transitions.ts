/**
 * Map 2.0's surface transitions (#4928, epic #4915 §16.4): where two
 * materials meet, a band on the softer side, generated from the scene's
 * gameplay geometry. A band never moves an edge: its boundary is the
 * gameplay edge, unchanged, and it spreads only over its own floor, short
 * of every hole, wall, deck, stair, water and other paving on it. It is
 * pure, and draws nothing: `ground.ts` draws a band, `compose.ts` places it.
 *
 * Each side of a hard shape gives one band, walked every few units: at
 * each step a ray goes out over the soft side, and the band reaches as
 * far as the rule's width or less than half way to the first thing the
 * ray meets, whichever is nearer. So a band stops short of a hole, a
 * narrow strip gets a band less than half as wide as it is, and a band
 * laid later stops at one laid before it.
 */

import {
  boxesMeet,
  boxOfPoints,
  grownBox,
  insidePolygon,
  type Box,
  type Point,
} from "../../vector/path.js";
import { TRANSITION_RULES, transitionRule, type TransitionRule } from "../materials/transitions.js";
import type { EnvironmentScene, FloorRegion } from "./map-interpretation.js";

/** One generated border, along one side of a hard shape. */
export interface TransitionBand {
  /** Stable: the hard shape's id, its floor's, and the side's index. */
  readonly id: string;
  readonly layer: number;
  /** How far up its floor draws, world units. */
  readonly lift: number;
  /** The gameplay edge, unchanged, walked from one corner to the next. */
  readonly boundary: readonly Point[];
  /** The closed outline drawn, soft side only: `boundary`, then its far edge back. */
  readonly band: readonly Point[];
  readonly rule: TransitionRule;
}

/** How often a side is walked, world units. */
const STEP = 8;
/** The share of the way to the first thing met a band may reach. */
const REACH = 0.45;
/** How far off its edge a ray starts, so it never meets its own side. */
const NUDGE = 0.5;

/** A hard shape on a floor: where a band starts. */
interface Hard {
  readonly id: string;
  readonly layer: number;
  readonly outline: readonly Point[];
  readonly hard: TransitionRule["hard"];
}

interface Segment {
  readonly a: Point;
  readonly b: Point;
}

/** The bands of `scene`, in `TRANSITION_RULES` order. Deterministic. */
export function transitions(scene: EnvironmentScene): TransitionBand[] {
  const pavings = scene.floors.filter(({ source }) => source === "paving");
  const hards: Hard[] = [
    ...scene.water.map(({ id, layer, outline }): Hard => ({ id, layer, outline, hard: "shore" })),
    ...scene.walls.map(({ id, layer, footprint }): Hard => ({
      id,
      layer,
      outline: footprint,
      hard: "wall-foot",
    })),
    ...pavings.map(({ id, layer, outline, material }): Hard => ({
      id,
      layer,
      outline,
      hard: material,
    })),
  ];
  const ruled = hards.flatMap((hard) => {
    const floor = floorUnder(scene, hard);
    const rule = floor === undefined ? undefined : transitionRule(floor.material, hard.hard);
    return floor === undefined || rule === undefined ? [] : [{ hard, floor, rule }];
  });
  ruled.sort((a, b) => TRANSITION_RULES.indexOf(a.rule) - TRANSITION_RULES.indexOf(b.rule));

  const laid: TransitionBand[] = [];
  for (const { hard, floor, rule } of ruled) {
    const blockers = blockersOn(scene, floor, hard, laid);
    const outward = outwardNormals(hard.outline);
    hard.outline.forEach((from, index) => {
      const to = hard.outline[(index + 1) % hard.outline.length] ?? from;
      const normal = outward[index];
      if (normal === undefined || (from.x === to.x && from.y === to.y)) {
        return;
      }
      const before = outward[(index + outward.length - 1) % outward.length] ?? normal;
      const after = outward[(index + 1) % outward.length] ?? normal;
      const reach = grownBox(boxOfPoints([from, to]), rule.width / REACH);
      const near = blockers.filter(({ box }) => boxesMeet(box, reach));
      const segments = near.flatMap(({ segments: s }) => s);
      const count = Math.max(1, Math.ceil(Math.hypot(to.x - from.x, to.y - from.y) / STEP));
      const boundary: Point[] = [];
      const far: Point[] = [];
      for (let k = 0; k <= count; k += 1) {
        const t = k / count;
        const at = { x: from.x + (to.x - from.x) * t, y: from.y + (to.y - from.y) * t };
        const n = k === 0 ? bisect(before, normal) : k === count ? bisect(normal, after) : normal;
        const start = { x: at.x + n.x * NUDGE, y: at.y + n.y * NUDGE };
        const clear =
          insidePolygon(start, floor.outline) &&
          !near.some(({ polygon }) => polygon !== null && insidePolygon(start, polygon));
        const width = clear ? Math.min(rule.width, REACH * firstHit(start, n, segments)) : 0;
        boundary.push(at);
        far.push({ x: at.x + n.x * width, y: at.y + n.y * width });
      }
      if (far.every((point, k) => sameAs(point, boundary[k]))) {
        return;
      }
      laid.push({
        id: `${hard.id}:${floor.id}:${String(index)}`,
        layer: hard.layer,
        lift: floor.lift,
        boundary,
        band: [...boundary, ...far.reverse()],
        rule,
      });
    });
  }
  return laid;
}

/** The floor `hard` lies on: its layer's ground, or the deck under it. */
function floorUnder(scene: EnvironmentScene, hard: Hard): FloorRegion | undefined {
  const box = boxOfPoints(hard.outline);
  const middle = { x: (box.left + box.right) / 2, y: (box.top + box.bottom) / 2 };
  return scene.floors.find(
    (floor) =>
      floor.layer === hard.layer &&
      floor.source !== "paving" &&
      (floor.source === "ground" || insidePolygon(middle, floor.outline)),
  );
}

/** What a band on `floor` stops at: a polygon it may not start in, and the sides a ray meets. */
interface Blocker {
  readonly polygon: readonly Point[] | null;
  readonly segments: readonly Segment[];
  readonly box: Box;
}

const blocker = (polygon: readonly Point[], solid = true): Blocker => ({
  polygon: solid ? polygon : null,
  segments: sidesOf(polygon),
  box: boxOfPoints(polygon),
});

/**
 * Everything a band of `hard` on `floor` stops at: the floor's own edge
 * and holes, every other shape on it (water, walls, pavings, the stairs up
 * from it, the decks over it and their faces, which are drawn in place on
 * the floor), its own shape, and the bands laid before it there.
 */
function blockersOn(
  scene: EnvironmentScene,
  floor: FloorRegion,
  hard: Hard,
  laid: readonly TransitionBand[],
): Blocker[] {
  const layer = floor.layer;
  const above = scene.decks.filter((deck) => deck.layer === layer + 1);
  return [
    blocker(floor.outline, false),
    ...floor.holes.map((hole) => blocker(hole)),
    ...scene.water.filter((body) => body.layer === layer).map(({ outline }) => blocker(outline)),
    ...scene.walls
      .filter((wall) => wall.layer === layer)
      .map(({ footprint }) => blocker(footprint)),
    ...scene.floors
      .filter((other) => other.source === "paving" && other.layer === layer)
      .map(({ outline }) => blocker(outline)),
    ...scene.stairs
      .filter((stair) => Math.min(stair.from, stair.to) === layer)
      .map(({ area }) =>
        blocker([
          { x: area.left, y: area.top },
          { x: area.right, y: area.top },
          { x: area.right, y: area.bottom },
          { x: area.left, y: area.bottom },
        ]),
      ),
    ...above.map(({ footprint }) => blocker(footprint)),
    ...above.flatMap(({ edges }) =>
      edges.map(({ face }) => blocker(face.map(({ x, y }) => ({ x, y: y + floor.lift })))),
    ),
    blocker(hard.outline, false),
    ...laid.filter((band) => band.layer === layer).map(({ band }) => blocker(band)),
  ];
}

/** Each side of `outline`, as a unit normal pointing out of it. */
function outwardNormals(outline: readonly Point[]): readonly Point[] {
  return outline.map((from, i) => {
    const to = outline[(i + 1) % outline.length] ?? from;
    const length = Math.hypot(to.x - from.x, to.y - from.y) || 1;
    const n = { x: (to.y - from.y) / length, y: -(to.x - from.x) / length };
    const mid = { x: (from.x + to.x) / 2 + n.x * NUDGE, y: (from.y + to.y) / 2 + n.y * NUDGE };
    return insidePolygon(mid, outline) ? { x: -n.x, y: -n.y } : n;
  });
}

/** The unit direction half way between two unit normals: a corner's. */
function bisect(a: Point, b: Point): Point {
  const [x, y] = [a.x + b.x, a.y + b.y];
  const length = Math.hypot(x, y);
  return length < 1e-6 ? b : { x: x / length, y: y / length };
}

/** How far a ray from `from` along `direction` goes before it meets one of `segments`. */
function firstHit(from: Point, direction: Point, segments: readonly Segment[]): number {
  let best = Infinity;
  for (const { a, b } of segments) {
    const [ex, ey] = [b.x - a.x, b.y - a.y];
    const denominator = direction.x * ey - direction.y * ex;
    if (Math.abs(denominator) < 1e-9) {
      continue;
    }
    const [wx, wy] = [a.x - from.x, a.y - from.y];
    const t = (wx * ey - wy * ex) / denominator;
    const u = (wx * direction.y - wy * direction.x) / denominator;
    if (t > 1e-6 && u >= 0 && u <= 1 && t < best) {
      best = t;
    }
  }
  return best;
}

function sidesOf(polygon: readonly Point[]): Segment[] {
  return polygon.map((a, i) => ({ a, b: polygon[(i + 1) % polygon.length] ?? a }));
}

const sameAs = (a: Point, b: Point | undefined): boolean =>
  b !== undefined && Math.abs(a.x - b.x) < 1e-9 && Math.abs(a.y - b.y) < 1e-9;
