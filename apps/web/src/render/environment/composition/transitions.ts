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
import { CELL } from "./compose.js";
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
  const statics = new Map<string, { shapes: BlockerIndex; edge: Rows }>();
  const bandsOn = new Map<number, BlockerIndex>();
  for (const { hard, floor, rule } of ruled) {
    let on = statics.get(floor.id);
    if (on === undefined) {
      on = { shapes: indexOf(blockersOn(scene, floor)), edge: rowsOf(floor.outline) };
      statics.set(floor.id, on);
    }
    const { shapes, edge } = on;
    let bands = bandsOn.get(floor.layer);
    if (bands === undefined) {
      bands = indexOf([]);
      bandsOn.set(floor.layer, bands);
    }
    const own = blocker(hard.outline, false);
    const lain = laid.length;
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
      const near = [
        ...lookup(shapes, reach),
        ...(boxesMeet(own.box, reach) ? [own] : []),
        ...lookup(bands, reach),
      ];
      // A side out of `reach` is met, if at all, past the rule's width, which a band never passes.
      const within = grownBox(reach, NUDGE + 1);
      const segments = near.flatMap(({ segments: s }) =>
        s.filter(({ a, b }) => sideMeets(a, b, within)),
      );
      const count = Math.max(1, Math.ceil(Math.hypot(to.x - from.x, to.y - from.y) / STEP));
      const boundary: Point[] = [];
      const far: Point[] = [];
      for (let k = 0; k <= count; k += 1) {
        const t = k / count;
        const at = { x: from.x + (to.x - from.x) * t, y: from.y + (to.y - from.y) * t };
        const n = k === 0 ? bisect(before, normal) : k === count ? bisect(normal, after) : normal;
        const start = { x: at.x + n.x * NUDGE, y: at.y + n.y * NUDGE };
        const clear =
          insideRows(start, edge) &&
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
    // A band stops at those laid before its hard shape, not at its own shape's other sides.
    for (const { band } of laid.slice(lain)) {
      add(bands, blocker(band));
    }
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

let built = 0;

/** How many blockers `transitions` has built since the module loaded: a test reads its growth. */
export const blockersBuilt = (): number => built;

function blocker(polygon: readonly Point[], solid = true): Blocker {
  built += 1;
  return { polygon: solid ? polygon : null, segments: sidesOf(polygon), box: boxOfPoints(polygon) };
}

/** Blockers, and for each `CELL` square the ones whose box meets it, by index. */
interface BlockerIndex {
  readonly blockers: Blocker[];
  readonly cells: Map<string, number[]>;
}

const cellsOf = (box: Box): string[] => {
  const keys: string[] = [];
  for (let cy = Math.floor(box.top / CELL); cy <= Math.floor(box.bottom / CELL); cy += 1) {
    for (let cx = Math.floor(box.left / CELL); cx <= Math.floor(box.right / CELL); cx += 1) {
      keys.push(`${String(cx)},${String(cy)}`);
    }
  }
  return keys;
};

function indexOf(blockers: readonly Blocker[]): BlockerIndex {
  const index: BlockerIndex = { blockers: [], cells: new Map() };
  for (const one of blockers) {
    add(index, one);
  }
  return index;
}

function add(index: BlockerIndex, one: Blocker): void {
  const at = index.blockers.length;
  index.blockers.push(one);
  for (const key of cellsOf(one.box)) {
    const listed = index.cells.get(key);
    if (listed === undefined) {
      index.cells.set(key, [at]);
    } else {
      listed.push(at);
    }
  }
}

/** The blockers of `index` whose box meets `box`, once each, in the order they were added. */
function lookup(index: BlockerIndex, box: Box): Blocker[] {
  const found = new Set<number>();
  for (const key of cellsOf(box)) {
    for (const at of index.cells.get(key) ?? []) {
      found.add(at);
    }
  }
  return [...found]
    .sort((a, b) => a - b)
    .flatMap((at) => {
      const one = index.blockers[at];
      return one !== undefined && boxesMeet(one.box, box) ? [one] : [];
    });
}

/**
 * The shapes every band on `floor` stops at, built once per floor: the
 * floor's own edge and holes, and every other shape on it (water, walls,
 * pavings, the stairs up from it, the decks over it and their faces, which
 * are drawn in place on the floor). A band also stops at its own hard
 * shape and at the bands laid before it on the layer, which `transitions`
 * adds.
 */
function blockersOn(scene: EnvironmentScene, floor: FloorRegion): Blocker[] {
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

/** A polygon's sides by the `CELL` row their height spans, for an even-odd test of one row. */
type Rows = ReadonlyMap<number, readonly (readonly [Point, Point])[]>;

function rowsOf(polygon: readonly Point[]): Rows {
  const rows = new Map<number, [Point, Point][]>();
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i, i += 1) {
    const [a, b] = [polygon[i], polygon[j]];
    if (a === undefined || b === undefined) {
      continue;
    }
    const last = Math.floor(Math.max(a.y, b.y) / CELL);
    for (let row = Math.floor(Math.min(a.y, b.y) / CELL); row <= last; row += 1) {
      const sides = rows.get(row);
      if (sides === undefined) {
        rows.set(row, [[a, b]]);
      } else {
        sides.push([a, b]);
      }
    }
  }
  return rows;
}

/** `insidePolygon`, reading only the sides in `point`'s row: a side out of it never crosses. */
function insideRows(point: Point, rows: Rows): boolean {
  let inside = false;
  for (const [a, b] of rows.get(Math.floor(point.y / CELL)) ?? []) {
    if (
      a.y > point.y !== b.y > point.y &&
      point.x < ((b.x - a.x) * (point.y - a.y)) / (b.y - a.y) + a.x
    ) {
      inside = !inside;
    }
  }
  return inside;
}

/** Whether the box round side `a`-`b` meets `box`. */
const sideMeets = (a: Point, b: Point, box: Box): boolean =>
  Math.max(a.x, b.x) >= box.left &&
  Math.min(a.x, b.x) <= box.right &&
  Math.max(a.y, b.y) >= box.top &&
  Math.min(a.y, b.y) <= box.bottom;

function sidesOf(polygon: readonly Point[]): Segment[] {
  return polygon.map((a, i) => ({ a, b: polygon[(i + 1) % polygon.length] ?? a }));
}

const sameAs = (a: Point, b: Point | undefined): boolean =>
  b !== undefined && Math.abs(a.x - b.x) < 1e-9 && Math.abs(a.y - b.y) < 1e-9;
