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
 *
 * What a band stops at is built once per floor and kept, side by side,
 * in a grid of `CELL` squares, and each band laid joins its layer's grid,
 * so a map's cost grows with its bands, not with their square, and a ray
 * reads only the sides near it (#4993).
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
  return layTransitions(scene).bands;
}

/** The bands laid, and how many blockers laying them built: what #4993's test counts. */
interface Laid {
  readonly bands: TransitionBand[];
  readonly blockers: number;
}

/** `transitions`, and how many blockers laying them built. */
export function layTransitions(scene: EnvironmentScene): Laid {
  const steps = layingTransitions(scene);
  for (;;) {
    const step = steps.next();
    if (step.done === true) {
      return step.value;
    }
  }
}

/**
 * `layTransitions` a hard shape at a time, so a map's load spreads it
 * over frames (#4932). The same bands as `layTransitions`.
 */
export function* layingTransitions(scene: EnvironmentScene): Generator<void, Laid> {
  let built = 0;
  const blocker = (polygon: readonly Point[], solid = true): Blocker => {
    built += 1;
    return blockerOf(polygon, solid);
  };
  const pavings = scene.floors.filter(({ source }) => source === "paving");
  const hards: Hard[] = [
    ...scene.water.map(({ id, layer, outline }): Hard => ({ id, layer, outline, hard: "shore" })),
    ...scene.walls.map(({ id, layer, footprint }): Hard => ({
      id,
      layer,
      outline: footprint,
      hard: "wall-foot",
    })),
    // A deck whose side reaches down to the floor a layer below stands on
    // it, its footprint there; a bridge's side hangs clear of it.
    ...scene.decks
      .filter(({ layer, foot }) =>
        scene.floors.some((floor) => floor.layer === layer - 1 && floor.lift === foot),
      )
      .map(({ id, layer, footprint }): Hard => ({
        id,
        layer: layer - 1,
        outline: footprint,
        hard: "deck-foot",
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
  const statics = new Map<string, BlockerGrid>();
  const insides = new Map<string, (point: Point) => boolean>();
  const bands = new Map<number, BlockerGrid>();
  for (const { hard, floor, rule } of ruled) {
    // Deck faces shift by the floor's lift, so the shapes are per floor; bands are per layer.
    const onFloor = gridOf(statics, floor.id, () => blockersOn(scene, floor, blocker));
    const onLayer = gridOf(bands, floor.layer, () => []);
    const onTheFloor = insides.get(floor.id) ?? insideOf(floor.outline);
    insides.set(floor.id, onTheFloor);
    const own = blocker(hard.outline, false);
    const first = laid.length;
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
      // A ray that ends short of the rule's width stays in `rays`: a side out of it changes nothing.
      const rays = grownBox(reach, NUDGE + 1);
      const [shapes, earlier] = [onFloor.near(reach, rays), onLayer.near(reach, rays)];
      const mine = boxesMeet(own.box, reach);
      const near = [...shapes.blockers, ...(mine ? [own] : []), ...earlier.blockers];
      const segments = [...shapes.segments, ...(mine ? own.segments : []), ...earlier.segments];
      const count = Math.max(1, Math.ceil(Math.hypot(to.x - from.x, to.y - from.y) / STEP));
      const boundary: Point[] = [];
      const far: Point[] = [];
      for (let k = 0; k <= count; k += 1) {
        const t = k / count;
        const at = { x: from.x + (to.x - from.x) * t, y: from.y + (to.y - from.y) * t };
        const n = k === 0 ? bisect(before, normal) : k === count ? bisect(normal, after) : normal;
        const start = { x: at.x + n.x * NUDGE, y: at.y + n.y * NUDGE };
        const clear =
          onTheFloor(start) &&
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
    // A hard shape's own bands do not stop each other: they join only now.
    laid.slice(first).forEach(({ band }) => {
      onLayer.add(blocker(band));
    });
    yield;
  }
  return { bands: laid, blockers: built };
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

const blockerOf = (polygon: readonly Point[], solid: boolean): Blocker => ({
  polygon: solid ? polygon : null,
  segments: sidesOf(polygon),
  box: boxOfPoints(polygon),
});

/**
 * What every band on `floor` stops at, built once for the floor: its own
 * edge and holes, and every shape on it (water, walls, pavings, the stairs
 * up from it, the decks over it and their faces, which are drawn in place
 * on the floor). A band also stops at its own hard shape and at the bands
 * laid before it on its layer, which `layTransitions` adds.
 */
function blockersOn(
  scene: EnvironmentScene,
  floor: FloorRegion,
  blocker: (polygon: readonly Point[], solid?: boolean) => Blocker,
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
  ];
}

/**
 * Blockers in a grid of `CELL` squares, each listed in every cell its box
 * meets, and so is each of their sides, so a lookup reads only the cells
 * it covers. Lookups return in the order the blockers were added, once
 * each: the order the rays read them.
 */
class BlockerGrid {
  private readonly blockers: Blocker[] = [];
  private readonly cells = new Map<string, number[]>();
  private readonly sides: { readonly owner: number; readonly side: Segment; readonly box: Box }[] =
    [];
  private readonly sideCells = new Map<string, number[]>();

  constructor(blockers: readonly Blocker[]) {
    blockers.forEach((blocker) => {
      this.add(blocker);
    });
  }

  add(blocker: Blocker): void {
    const index = this.blockers.length;
    this.blockers.push(blocker);
    file(this.cells, blocker.box, index);
    for (const side of blocker.segments) {
      const box = boxOfPoints([side.a, side.b]);
      file(this.sideCells, box, this.sides.length);
      this.sides.push({ owner: index, side, box });
    }
  }

  /** The blockers whose box meets `box`, and those of their sides that meet `rays`. */
  near(box: Box, rays: Box): { readonly blockers: Blocker[]; readonly segments: Segment[] } {
    const owners = new Set<number>();
    const blockers = this.found(this.cells, box).flatMap((index) => {
      const blocker = this.blockers[index];
      if (blocker === undefined || !boxesMeet(blocker.box, box)) {
        return [];
      }
      owners.add(index);
      return [blocker];
    });
    const segments = this.found(this.sideCells, rays).flatMap((index) => {
      const entry = this.sides[index];
      return entry !== undefined && owners.has(entry.owner) && boxesMeet(entry.box, rays)
        ? [entry.side]
        : [];
    });
    return { blockers, segments };
  }

  /** The indices filed in the cells `box` meets, ascending, once each. */
  private found(cells: ReadonlyMap<string, readonly number[]>, box: Box): number[] {
    const found = new Set<number>();
    forCells(box, (key) => {
      cells.get(key)?.forEach((index) => found.add(index));
    });
    return [...found].sort((a, b) => a - b);
  }
}

/**
 * `insidePolygon(point, outline)`, reading only the sides in the point's
 * row of `CELL`: a side out of it never crosses the ray the test casts.
 */
function insideOf(outline: readonly Point[]): (point: Point) => boolean {
  const rows = new Map<number, [Point, Point][]>();
  outline.forEach((a, i) => {
    const b = outline[(i + outline.length - 1) % outline.length] ?? a;
    for (let row = rowOf(Math.min(a.y, b.y)); row <= rowOf(Math.max(a.y, b.y)); row += 1) {
      const sides = rows.get(row);
      if (sides === undefined) {
        rows.set(row, [[a, b]]);
      } else {
        sides.push([a, b]);
      }
    }
  });
  return (point) => {
    let inside = false;
    for (const [a, b] of rows.get(rowOf(point.y)) ?? []) {
      if (
        a.y > point.y !== b.y > point.y &&
        point.x < ((b.x - a.x) * (point.y - a.y)) / (b.y - a.y) + a.x
      ) {
        inside = !inside;
      }
    }
    return inside;
  };
}

const rowOf = (y: number): number => Math.floor(y / CELL);

/** Files `index` in every cell of `cells` that `box` meets. */
function file(cells: Map<string, number[]>, box: Box, index: number): void {
  forCells(box, (key) => {
    const cell = cells.get(key);
    if (cell === undefined) {
      cells.set(key, [index]);
    } else {
      cell.push(index);
    }
  });
}

/** `key`'s grid in `grids`, built from `blockers` the first time it is asked for. */
function gridOf<K>(
  grids: Map<K, BlockerGrid>,
  key: K,
  blockers: () => readonly Blocker[],
): BlockerGrid {
  const known = grids.get(key);
  if (known !== undefined) {
    return known;
  }
  const grid = new BlockerGrid(blockers());
  grids.set(key, grid);
  return grid;
}

/** Calls `visit` with the key of every grid cell `box` meets. */
function forCells(box: Box, visit: (key: string) => void): void {
  for (let cx = Math.floor(box.left / CELL); cx <= Math.floor(box.right / CELL); cx += 1) {
    for (let cy = Math.floor(box.top / CELL); cy <= Math.floor(box.bottom / CELL); cy += 1) {
      visit(`${String(cx)},${String(cy)}`);
    }
  }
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
