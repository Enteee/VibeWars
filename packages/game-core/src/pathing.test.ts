import { describe, expect, it } from "vitest";

import {
  closestPointOnSegment,
  distancePointToSegment,
  distanceSegmentToSegment,
  resolveCircleSegmentCollision,
  lengthInPolygon,
  pointInPolygon,
  segment,
  type Polygon,
  type Segment,
} from "./geometry.js";
import {
  MAX_HARMFUL_ZONE_POINTS,
  NAV_COPY_TOLERANCE,
  harmfulNavCopies,
  navCopy,
} from "./nav-copy.js";
import {
  buildGatedNavGraph,
  buildNavGraph,
  createPathFinder,
  HARMFUL_ZONE_COST,
  isStandable,
  navGraphFor,
  minRampLength,
  nearestStandable,
  RAMP_WAYPOINT_MOST_INSET,
  costZone,
  shallowWaterZones,
  walkCost,
  walkIsClear,
  type CostArea,
  type NavGraph,
  type NavZone,
} from "./pathing.js";
import { createRng, type SimulationRng } from "./rng.js";
import { DENSE_FIELD } from "./tools/tick-bench.js";
import { add, distance, dot, scale, sub, vec2, type Vec2 } from "./vec2.js";

const CLEARANCE = 14;

/** A rectangle's four sides, as a map's rect wall becomes. */
function rect(x: number, y: number, width: number, height: number): Segment[] {
  const a = vec2(x, y);
  const b = vec2(x + width, y);
  const c = vec2(x + width, y + height);
  const d = vec2(x, y + height);
  return [segment(a, b), segment(b, c), segment(c, d), segment(d, a)];
}

/** The three walls of Arena Alpha, removed in #2547, kept as a fixture. */
const ARENA_ALPHA = [
  ...rect(440, 0, 24, 260),
  ...rect(440, 380, 24, 260),
  ...rect(300, 300, 120, 24),
];
const ARENA_BOUNDS = { width: 960, height: 640 };

function length(from: Vec2, path: readonly Vec2[]): number {
  let total = 0;
  let at = from;
  for (const next of path) {
    total += distance(at, next);
    at = next;
  }
  return total;
}

function everyLegClear(walls: readonly Segment[], from: Vec2, path: readonly Vec2[]): boolean {
  let at = from;
  for (const next of path) {
    const leg = segment(at, next);
    if (walls.some((wall) => distanceSegmentToSegment(leg, wall) < CLEARANCE - 0.5)) {
      return false;
    }
    at = next;
  }
  return true;
}

describe("createPathFinder", () => {
  it("goes straight when nothing is in the way", () => {
    const graph = buildNavGraph([], undefined, CLEARANCE, []);
    expect(createPathFinder(graph).find(vec2(0, 0), vec2(300, 40))).toEqual([vec2(300, 40)]);
  });

  it("goes round a wall by its two outward corners, on the shorter side", () => {
    const walls = rect(200, 100, 40, 200);
    const graph = buildNavGraph(walls, undefined, CLEARANCE, []);
    // 180 is nearer the top (100) than the bottom (300).
    expect(createPathFinder(graph).find(vec2(100, 180), vec2(340, 180))).toEqual([
      vec2(185, 85),
      vec2(255, 85),
      vec2(340, 180),
    ]);
  });

  it("crosses Arena Alpha from spawn to spawn, round the low wall and through the gap", () => {
    const graph = buildNavGraph(ARENA_ALPHA, ARENA_BOUNDS, CLEARANCE, []);
    const from = vec2(80, 320);
    const to = vec2(880, 320);
    const path = createPathFinder(graph).find(from, to);
    expect(path).toBeDefined();
    const found = path ?? [];
    expect(everyLegClear(ARENA_ALPHA, from, found)).toBe(true);
    // By hand: under the low wall's corners (285, 339) and (435, 339),
    // then through the gap to the far spawn.
    const shortest = Math.hypot(205, 19) + 150 + Math.hypot(445, 19);
    expect(length(from, found)).toBeGreaterThanOrEqual(shortest * 0.99);
    expect(length(from, found)).toBeLessThanOrEqual(shortest * 1.01);
  });

  it("never routes outside the map's edge", () => {
    const graph = buildNavGraph(ARENA_ALPHA, ARENA_BOUNDS, CLEARANCE, []);
    for (const node of graph.nodes) {
      expect(node.x).toBeGreaterThanOrEqual(CLEARANCE);
      expect(node.y).toBeGreaterThanOrEqual(CLEARANCE);
      expect(node.x).toBeLessThanOrEqual(ARENA_BOUNDS.width - CLEARANCE);
      expect(node.y).toBeLessThanOrEqual(ARENA_BOUNDS.height - CLEARANCE);
    }
  });

  it("finds nothing when the goal is walled in", () => {
    const walls = rect(400, 400, 200, 200);
    const graph = buildNavGraph(walls, undefined, CLEARANCE, []);
    expect(createPathFinder(graph).find(vec2(100, 100), vec2(500, 500))).toBeUndefined();
  });

  it("lets a body pressed against a wall step away round it", () => {
    const walls = [segment(vec2(100, 0), vec2(100, 200))];
    const graph = buildNavGraph(walls, undefined, CLEARANCE, []);
    const from = vec2(100 + CLEARANCE, 100);
    const path = createPathFinder(graph).find(from, vec2(40, 100));
    expect(path).toBeDefined();
    expect(everyLegClear(walls, from, path ?? [])).toBe(true);
  });

  it("finds nothing, and ends, for an end that is not a number (#2735)", () => {
    const walls = rect(200, 100, 40, 200);
    const finder = createPathFinder(buildNavGraph(walls, undefined, CLEARANCE, []));
    expect(finder.find(vec2(100, 180), vec2(Number.NaN, 180))).toBeUndefined();
    expect(finder.find(vec2(Number.NaN, Number.NaN), vec2(340, 180))).toBeUndefined();
    expect(finder.find(vec2(100, 180), vec2(Number.POSITIVE_INFINITY, 180))).toBeUndefined();
    // It still finds the way after.
    expect(finder.find(vec2(100, 180), vec2(340, 180))).toHaveLength(3);
  });

  it("does not hand back the spot a body already stands on", () => {
    const walls = rect(200, 100, 40, 200);
    const graph = buildNavGraph(walls, undefined, CLEARANCE, []);
    const corner = vec2(185, 85);
    const path = createPathFinder(graph).find(corner, vec2(340, 280)) ?? [];
    expect(path.length).toBeGreaterThan(0);
    expect(distance(path[0] ?? corner, corner)).toBeGreaterThan(1);
  });
});

describe("corner nodes (#3451)", () => {
  const offset = CLEARANCE + 1;
  const nodesOf = (walls: readonly Segment[]): readonly Vec2[] =>
    buildNavGraph(walls, undefined, CLEARANCE, []).nodes;

  it("puts one node off a lone rect's corner, on its outward diagonal", () => {
    expect(nodesOf(rect(200, 100, 40, 200))).toEqual([
      vec2(200 - offset, 100 - offset),
      vec2(240 + offset, 100 - offset),
      vec2(240 + offset, 300 + offset),
      vec2(200 - offset, 300 + offset),
    ]);
  });

  it("puts no node inside a rect wide enough to hold one", () => {
    const nodes = nodesOf(rect(200, 100, 200, 200));
    expect(nodes).toHaveLength(4);
    expect(nodes.filter(({ x, y }) => x > 200 && x < 400 && y > 100 && y < 300)).toEqual([]);
  });

  it("puts no node off a polygon's concave corner", () => {
    // An L of rock: its inner corner, at (400, 400), faces the open ground.
    const points = [
      vec2(300, 300),
      vec2(500, 300),
      vec2(500, 400),
      vec2(400, 400),
      vec2(400, 500),
      vec2(300, 500),
    ];
    const walls = points.map((point, at) =>
      segment(point, points[(at + 1) % points.length] ?? point),
    );
    const nodes = nodesOf(walls);
    expect(nodes).toHaveLength(5);
    expect(nodes.filter(({ x, y }) => Math.hypot(x - 400, y - 400) < 2 * offset)).toEqual([]);
  });

  it("bends off a corner's sides when another wall crowds its outward node", () => {
    // A second rock just off the first's corner at (200, 200): the outward
    // node is too close to it, and the way between the two still needs a bend.
    const near = 200 + offset + CLEARANCE / 2;
    const walls = [...rect(100, 100, 100, 100), ...rect(near, near, 100, 100)];
    const nodes = nodesOf(walls);
    expect(nodes).not.toContainEqual(vec2(200 + offset, 200 + offset));
    expect(nodes).toContainEqual(vec2(200 + offset, 200 - offset));
    expect(nodes).toContainEqual(vec2(200 - offset, 200 + offset));
  });

  it("keeps all four nodes off a lone segment's ends", () => {
    expect(nodesOf([segment(vec2(100, 0), vec2(100, 200))])).toHaveLength(8);
  });
});

describe("gated graphs (#2691)", () => {
  const walls = [...rect(100, 100, 50, 50), ...rect(400, 300, 60, 40)];
  // Lone segments: a gate keeps every corner node, as walls they would too (#3451).
  const gates = [
    [segment(vec2(200, 0), vec2(200, 300))],
    [segment(vec2(300, 250), vec2(300, 500))],
    [segment(vec2(120, 350), vec2(320, 350))],
  ];
  const bounds = { width: 600, height: 500 };

  it("reads each combination off as a full build would make it", () => {
    const gated = buildGatedNavGraph(walls, gates, bounds, CLEARANCE, []);
    for (let closed = 0; closed < 1 << gates.length; closed += 1) {
      const shut = gates.flatMap((gate, at) => ((closed & (1 << at)) === 0 ? [] : gate));
      const { nodes, edges } = navGraphFor(gated, closed);
      const built = buildNavGraph([...walls, ...shut], bounds, CLEARANCE, []);
      expect(nodes).toEqual(built.nodes);
      expect(edges).toEqual(built.edges);
    }
  });

  it("knows the combination's walls", () => {
    const gated = buildGatedNavGraph(walls, gates, bounds, CLEARANCE, []);
    expect(walkIsClear(navGraphFor(gated, 0), vec2(150, 200), vec2(260, 200))).toBe(true);
    expect(walkIsClear(navGraphFor(gated, 1), vec2(150, 200), vec2(260, 200))).toBe(false);
  });
});

describe("minRampLength (#2995)", () => {
  it("is the length at which a ramp's waypoint inset reaches its cap", () => {
    expect(minRampLength(14)).toBeCloseTo(107.14, 2);
    expect((14 + 1) / minRampLength(14)).toBeCloseTo(RAMP_WAYPOINT_MOST_INSET);
  });
});

describe("nearestStandable (#310)", () => {
  const graph = buildNavGraph(ARENA_ALPHA, ARENA_BOUNDS, CLEARANCE, []);

  it("returns a free point unchanged", () => {
    expect(nearestStandable(graph, vec2(200, 150))).toEqual(vec2(200, 150));
  });

  it("pushes a point inside a wall out of its nearest side, clear by the clearance", () => {
    // The top wall is x 440-464: 444 is nearest its left side.
    expect(nearestStandable(graph, vec2(444, 100))).toEqual(vec2(440 - CLEARANCE - 1, 100));
    expect(nearestStandable(graph, vec2(462, 100))).toEqual(vec2(464 + CLEARANCE + 1, 100));
    // The low wall is y 300-324, and 30 units from its ends: out of the top.
    expect(nearestStandable(graph, vec2(360, 310))).toEqual(vec2(360, 300 - CLEARANCE - 1));
  });

  it("pushes a point too near a wall away from it", () => {
    expect(nearestStandable(graph, vec2(430, 100))).toEqual(vec2(440 - CLEARANCE - 1, 100));
  });

  it("pulls a point off the map back onto it", () => {
    expect(nearestStandable(graph, vec2(-50, 150))).toEqual(vec2(CLEARANCE, 150));
    expect(nearestStandable(graph, vec2(2000, 900))).toEqual(
      vec2(ARENA_BOUNDS.width - CLEARANCE, ARENA_BOUNDS.height - CLEARANCE),
    );
  });

  it("finds a spot that fits, and that the path finder reaches, for any click", () => {
    const finder = createPathFinder(graph);
    const rng = createRng(310);
    for (let i = 0; i < 400; i += 1) {
      const click = vec2(rng.nextFloat() * 1100 - 70, rng.nextFloat() * 780 - 70);
      const spot = nearestStandable(graph, click);
      expect(ARENA_ALPHA.every((wall) => distancePointToSegment(spot, wall) >= CLEARANCE)).toBe(
        true,
      );
      expect(
        finder.find(vec2(80, 320), spot),
        `${String(click.x)},${String(click.y)}`,
      ).toBeDefined();
    }
  });
});

// ---------------------------------------------------------------------------
// The reference (#267): `findPath`, its `isClear` and `buildNavGraph`, and
// the geometry they ran on, exactly as they were on main before the path
// finder replaced them, renamed only. The finder must take the same path,
// tie-breaks included, and the graph must have the same edges, because the
// simulation is deterministic. It lives only here.
// ---------------------------------------------------------------------------

/** The point on `seg` closest to `point`. */
function refClosestPointOnSegment(point: Vec2, seg: Segment): Vec2 {
  const ab = sub(seg.b, seg.a);
  const abLengthSquared = dot(ab, ab);
  if (abLengthSquared < 1e-12) {
    // Degenerate (zero-length) segment: both endpoints are the same point.
    return seg.a;
  }
  const t = dot(sub(point, seg.a), ab) / abLengthSquared;
  const clampedT = Math.max(0, Math.min(1, t));
  return add(seg.a, scale(ab, clampedT));
}

function refDistancePointToSegment(point: Vec2, seg: Segment): number {
  return distance(point, refClosestPointOnSegment(point, seg));
}
/**
 * Classic orientation-based segment intersection test (does `p1->p2` cross
 * `p3->p4`), including shared-endpoint and collinear-overlap cases.
 */
function refSegmentsIntersect(s1: Segment, s2: Segment): boolean {
  const { a: p1, b: p2 } = s1;
  const { a: p3, b: p4 } = s2;

  const d1 = refCross(sub(p4, p3), sub(p1, p3));
  const d2 = refCross(sub(p4, p3), sub(p2, p3));
  const d3 = refCross(sub(p2, p1), sub(p3, p1));
  const d4 = refCross(sub(p2, p1), sub(p4, p1));

  if (((d1 > 0 && d2 < 0) || (d1 < 0 && d2 > 0)) && ((d3 > 0 && d4 < 0) || (d3 < 0 && d4 > 0))) {
    return true;
  }

  if (d1 === 0 && refIsOnSegment(p3, p4, p1)) return true;
  if (d2 === 0 && refIsOnSegment(p3, p4, p2)) return true;
  if (d3 === 0 && refIsOnSegment(p1, p2, p3)) return true;
  if (d4 === 0 && refIsOnSegment(p1, p2, p4)) return true;

  return false;
}

/**
 * The shortest distance between two segments: 0 if they touch or cross,
 * otherwise the nearest of their four endpoints to the other segment.
 */
function refDistanceSegmentToSegment(s: Segment, t: Segment): number {
  if (refSegmentsIntersect(s, t)) {
    return 0;
  }
  return Math.min(
    refDistancePointToSegment(s.a, t),
    refDistancePointToSegment(s.b, t),
    refDistancePointToSegment(t.a, s),
    refDistancePointToSegment(t.b, s),
  );
}

function refCross(a: Vec2, b: Vec2): number {
  return a.x * b.y - a.y * b.x;
}

/** Whether `point` lies on the closed segment `[a, b]`, given they are collinear. */
function refIsOnSegment(a: Vec2, b: Vec2, point: Vec2): boolean {
  return (
    Math.min(a.x, b.x) <= point.x &&
    point.x <= Math.max(a.x, b.x) &&
    Math.min(a.y, b.y) <= point.y &&
    point.y <= Math.max(a.y, b.y)
  );
}
/**
 * Collision leaves a body touching a wall at about exactly `clearance`,
 * so a walk is clear a hair closer than that: a hero pressed against a
 * wall must still be able to step away from it.
 */
const CLEAR_TOLERANCE = 0.5;

/** A waypoint closer than this to where a body stands is where it already is. */
const ARRIVED = 1e-6;

function refIsClear(graph: Pick<NavGraph, "walls" | "clearance">, from: Vec2, to: Vec2): boolean {
  const walk = segment(from, to);
  const least = graph.clearance - CLEAR_TOLERANCE;
  const left = Math.min(from.x, to.x) - least;
  const right = Math.max(from.x, to.x) + least;
  const top = Math.min(from.y, to.y) - least;
  const bottom = Math.max(from.y, to.y) + least;
  return graph.walls.every(
    (wall) =>
      // Nowhere near: the cheap test first, as it settles most walls.
      Math.max(wall.a.x, wall.b.x) < left ||
      Math.min(wall.a.x, wall.b.x) > right ||
      Math.max(wall.a.y, wall.b.y) < top ||
      Math.min(wall.a.y, wall.b.y) > bottom ||
      refDistanceSegmentToSegment(walk, wall) >= least,
  );
}

/**
 * The graph for `walls` in a `bounds`-sized map, for bodies of radius
 * `clearance`. Without `bounds` the field has no edge.
 */
function referenceBuildNavGraph(
  walls: readonly Segment[],
  bounds: { readonly width: number; readonly height: number } | undefined,
  clearance: number,
): NavGraph {
  const offset = clearance + 1;
  const inside = (point: Vec2): boolean =>
    bounds === undefined ||
    (point.x >= clearance &&
      point.y >= clearance &&
      point.x <= bounds.width - clearance &&
      point.y <= bounds.height - clearance);

  const key = (end: Vec2): string => `${String(end.x)},${String(end.y)}`;
  const corners = new Map<string, { readonly at: Vec2; readonly walls: number[] }>();
  walls.forEach((wall, at) => {
    for (const end of [wall.a, wall.b]) {
      const known = corners.get(key(end));
      if (known === undefined) {
        corners.set(key(end), { at: end, walls: [at] });
      } else {
        known.walls.push(at);
      }
    }
  });
  // A solid (#3451): walls joined end to end, two at every corner, round.
  const group = walls.map((_, at) => at);
  const root = (at: number): number => {
    let top = at;
    while (group[top] !== top) top = group[top] ?? top;
    return top;
  };
  for (const { walls: there } of corners.values()) {
    for (const other of there) group[root(other)] = root(there[0] ?? other);
  }
  const solid = new Set(walls.map((_, at) => root(at)));
  corners.forEach(({ walls: there }) => {
    if (there.length !== 2) solid.delete(root(there[0] ?? 0));
  });
  walls.forEach((_, at) => {
    if (walls.filter((__, other) => root(other) === root(at)).length < 3) solid.delete(root(at));
  });
  const inSolid = (point: Vec2): boolean =>
    [...solid].some(
      (shape) =>
        walls.filter(
          (wall, at) =>
            root(at) === shape &&
            wall.a.y > point.y !== wall.b.y > point.y &&
            point.x <
              wall.a.x + ((point.y - wall.a.y) * (wall.b.x - wall.a.x)) / (wall.b.y - wall.a.y),
        ).length %
          2 ===
        1,
    );
  const nodes: Vec2[] = [];
  for (const { at: corner, walls: there } of corners.values()) {
    const [one, two] = there.map((at) => walls[at]);
    // A solid's corner: only where the way round it bends, straight back
    // through the corner into the wedge between its two sides.
    const bends =
      there.length === 2 && one !== undefined && two !== undefined && solid.has(root(there[0] ?? 0))
        ? (node: Vec2): boolean => {
            const u = sub(key(one.a) === key(corner) ? one.b : one.a, corner);
            const v = sub(key(two.a) === key(corner) ? two.b : two.a, corner);
            const back = sub(corner, node);
            const across = u.x * v.y - u.y * v.x;
            const alongU = (back.x * v.y - back.y * v.x) / across;
            const alongV = (u.x * back.y - u.y * back.x) / across;
            return across === 0 || (alongU > 0 && alongV > 0);
          }
        : (): boolean => true;
    const outward: Vec2[] = [];
    const aside: Vec2[] = [];
    let open = false;
    for (const [dx, dy] of [
      [-1, -1],
      [1, -1],
      [-1, 1],
      [1, 1],
    ] as const) {
      const node = vec2(corner.x + dx * offset, corner.y + dy * offset);
      const fits = walls.every((wall) => refDistancePointToSegment(node, wall) >= clearance);
      open ||= bends(node) && !inSolid(node);
      if (fits && inside(node) && !inSolid(node)) {
        (bends(node) ? outward : aside).push(node);
      }
    }
    // No outward node fits, though one is in the open: the way past
    // bends off the corner's sides.
    nodes.push(...(outward.length > 0 || !open ? outward : aside));
  }

  const graph = { walls, clearance };
  const edges = nodes.map((node, i) =>
    nodes.flatMap((other, j) => (i !== j && refIsClear(graph, node, other) ? [j] : [])),
  );
  const costs = edges.map((seen, i) =>
    seen.map((j) => distance(nodes[i] ?? vec2(0, 0), nodes[j] ?? vec2(0, 0))),
  );
  return {
    walls,
    outlineWalls: 0,
    walkable: [],
    bounds,
    clearance,
    nodes,
    edges,
    costs,
    zones: [],
  };
}

/**
 * The shortest way for a body from `from` to `to`: the waypoints after
 * `from`, ending at `to`, or `undefined` if there is none. A* with the
 * straight-line distance as its estimate.
 */
function referenceFindPath(graph: NavGraph, from: Vec2, to: Vec2): readonly Vec2[] | undefined {
  if (refIsClear(graph, from, to)) {
    return [to];
  }

  // The graph's nodes, then `from`, then `to`.
  const count = graph.nodes.length;
  const start = count;
  const goal = count + 1;
  const point = (i: number): Vec2 =>
    i === start ? from : i === goal ? to : (graph.nodes[i] ?? to);
  const toGoal = new Set<number>();
  graph.nodes.forEach((node, i) => {
    if (refIsClear(graph, node, to)) {
      toGoal.add(i);
    }
  });
  const neighbours = (i: number): readonly number[] => {
    const next =
      i === start
        ? graph.nodes.flatMap((node, j) =>
            distance(node, from) > ARRIVED && refIsClear(graph, from, node) ? [j] : [],
          )
        : (graph.edges[i] ?? []);
    return toGoal.has(i) ? [...next, goal] : next;
  };

  const cost = new Map<number, number>([[start, 0]]);
  const cameFrom = new Map<number, number>();
  const open = new Set<number>([start]);
  const closed = new Set<number>();
  while (open.size > 0) {
    let current = start;
    let best = Number.POSITIVE_INFINITY;
    for (const i of open) {
      const estimate = (cost.get(i) ?? Number.POSITIVE_INFINITY) + distance(point(i), to);
      if (estimate < best) {
        best = estimate;
        current = i;
      }
    }
    if (current === goal) {
      const path: Vec2[] = [];
      for (
        let at: number | undefined = goal;
        at !== undefined && at !== start;
        at = cameFrom.get(at)
      ) {
        path.push(point(at));
      }
      return path.reverse();
    }
    open.delete(current);
    closed.add(current);
    const here = cost.get(current) ?? Number.POSITIVE_INFINITY;
    for (const next of neighbours(current)) {
      if (closed.has(next)) {
        continue;
      }
      const through = here + distance(point(current), point(next));
      if (through < (cost.get(next) ?? Number.POSITIVE_INFINITY)) {
        cost.set(next, through);
        cameFrom.set(next, current);
        open.add(next);
      }
    }
  }
  return undefined;
}

/** Every map the server ships (packages/game-maps/maps), as their walls become segments. */
const SERVER_MAPS: readonly {
  readonly name: string;
  readonly walls: readonly Segment[];
  readonly bounds: { readonly width: number; readonly height: number };
}[] = [
  { name: "arena-alpha", walls: ARENA_ALPHA, bounds: ARENA_BOUNDS },
  { name: "arena-open", walls: rect(420, 250, 60, 100), bounds: { width: 900, height: 600 } },
  // Ember Pits as it was before its 2.5D rebuild (#3225), kept as a fixture: its walls only.
  {
    name: "ember-pits",
    walls: [
      ...rect(1706, 1000, 90, 90),
      ...rect(1004, 710, 90, 90),
      ...rect(1500, 1206, 90, 90),
      ...rect(1210, 504, 90, 90),
      ...rect(1210, 1206, 90, 90),
      ...rect(1500, 504, 90, 90),
      ...rect(1004, 1000, 90, 90),
      ...rect(1706, 710, 90, 90),
      ...rect(900, 400, 1000, 40),
      ...rect(900, 1360, 1000, 40),
      ...rect(560, 600, 60, 200),
      ...rect(2180, 1000, 60, 200),
      ...rect(560, 1000, 60, 200),
      ...rect(2180, 600, 60, 200),
      ...rect(700, 150, 120, 60),
      ...rect(1980, 1590, 120, 60),
      ...rect(1980, 150, 120, 60),
      ...rect(700, 1590, 120, 60),
    ],
    bounds: { width: 2800, height: 1800 },
  },
  {
    name: "jungle-ruins",
    walls: [
      ...rect(450, 520, 630, 40),
      ...rect(1920, 1040, 630, 40),
      ...rect(1320, 520, 360, 40),
      ...rect(1320, 1040, 360, 40),
      ...rect(1920, 520, 630, 40),
      ...rect(450, 1040, 630, 40),
      ...rect(240, 700, 30, 200),
      ...rect(2730, 700, 30, 200),
      ...rect(1440, 740, 120, 120),
      ...rect(900, 220, 100, 100),
      ...rect(2000, 1280, 100, 100),
      ...rect(2000, 220, 100, 100),
      ...rect(900, 1280, 100, 100),
      ...rect(640, 660, 60, 80),
      ...rect(2300, 860, 60, 80),
    ],
    bounds: { width: 3000, height: 1600 },
  },
];

/** The hand-built maps above, which have no edge. */
const TEST_MAPS: readonly { readonly name: string; readonly walls: readonly Segment[] }[] = [
  { name: "one block", walls: rect(200, 100, 40, 200) },
  { name: "one wall", walls: [segment(vec2(100, 0), vec2(100, 200))] },
  { name: "a walled-in box", walls: rect(400, 400, 200, 200) },
  { name: "no walls", walls: [] },
];

const MAPS = [
  ...SERVER_MAPS,
  ...TEST_MAPS.map((map) => ({ ...map, bounds: { width: 800, height: 800 }, edgeless: true })),
];

/**
 * A point to path from or to: anywhere on the map, often inside a wall
 * (so unreachable); on a node; or just off a wall, inside clearance.
 */
function samplePoint(
  rng: SimulationRng,
  graph: NavGraph,
  walls: readonly Segment[],
  bounds: { readonly width: number; readonly height: number },
): Vec2 {
  const kind = rng.nextInt(0, 4);
  const node = graph.nodes[rng.nextInt(0, Math.max(1, graph.nodes.length))];
  const wall = walls[rng.nextInt(0, Math.max(1, walls.length))];
  if (kind === 1 && node !== undefined) {
    return node;
  }
  if (kind === 2 && wall !== undefined) {
    const along = add(wall.a, scale(sub(wall.b, wall.a), rng.nextFloat()));
    const direction = sub(wall.b, wall.a);
    const normal = scale(vec2(-direction.y, direction.x), 1 / Math.hypot(direction.x, direction.y));
    const side = rng.nextFloat() < 0.5 ? -1 : 1;
    return add(along, scale(normal, side * rng.nextFloat() * (CLEARANCE + 2)));
  }
  return vec2(rng.nextFloat() * bounds.width, rng.nextFloat() * bounds.height);
}

describe("the path finder against the reference (#267)", () => {
  it("builds the same graph, nodes and edges, as the reference", () => {
    for (const map of MAPS) {
      const bounds = "edgeless" in map ? undefined : map.bounds;
      expect(buildNavGraph(map.walls, bounds, CLEARANCE, []), map.name).toEqual(
        referenceBuildNavGraph(map.walls, bounds, CLEARANCE),
      );
    }
  });

  it("finds exactly the reference's path, or its none, for 400 random queries a map", () => {
    let unreachable = 0;
    let routed = 0;
    for (const map of MAPS) {
      const bounds = "edgeless" in map ? undefined : map.bounds;
      const graph = buildNavGraph(map.walls, bounds, CLEARANCE, []);
      const reference = referenceBuildNavGraph(map.walls, bounds, CLEARANCE);
      const finder = createPathFinder(graph);
      const rng = createRng(0x267 + map.name.length);
      for (let query = 0; query < 400; query += 1) {
        const from = samplePoint(rng, graph, map.walls, map.bounds);
        const to = samplePoint(rng, graph, map.walls, map.bounds);
        const expected = referenceFindPath(reference, from, to);
        expect(finder.find(from, to), `${map.name} #${String(query)}`).toEqual(expected);
        unreachable += expected === undefined ? 1 : 0;
        routed += expected !== undefined && expected.length > 1 ? 1 : 0;
      }
    }
    // The sample reaches every case: no path at all, and a way round walls.
    expect(unreachable).toBeGreaterThan(100);
    expect(routed).toBeGreaterThan(100);
  });

  it("keeps nothing from one query to the next, and two finders agree", () => {
    const graph = buildNavGraph(ARENA_ALPHA, ARENA_BOUNDS, CLEARANCE, []);
    const finder = createPathFinder(graph);
    const a = [vec2(80, 320), vec2(880, 320)] as const;
    const b = [vec2(450, 100), vec2(450, 500)] as const;
    const first = finder.find(...a);
    expect(finder.find(...b)).toEqual(createPathFinder(graph).find(...b));
    expect(finder.find(...a)).toEqual(first);
    expect(first).toEqual(referenceFindPath(graph, ...a));
  });
});

// ---------------------------------------------------------------------------
// The scan of all walls (#542): `isStandable` and `nearestStandable` as they
// were before the wall grid, which must give every answer they gave.
// ---------------------------------------------------------------------------

function scanIsStandable(graph: NavGraph, point: Vec2): boolean {
  const { bounds, clearance } = graph;
  if (
    bounds !== undefined &&
    (point.x < clearance ||
      point.y < clearance ||
      point.x > bounds.width - clearance ||
      point.y > bounds.height - clearance)
  ) {
    return false;
  }
  let crossings = 0;
  for (const wall of graph.walls) {
    if (distancePointToSegment(point, wall) < clearance) {
      return false;
    }
    const { a, b } = wall;
    if (a.y > point.y !== b.y > point.y) {
      const x = a.x + ((point.y - a.y) / (b.y - a.y)) * (b.x - a.x);
      if (x > point.x) {
        crossings += 1;
      }
    }
  }
  return crossings % 2 === 0;
}

function scanNearestStandable(graph: NavGraph, point: Vec2): Vec2 {
  const { bounds, clearance } = graph;
  const onMap =
    bounds === undefined
      ? point
      : vec2(
          Math.min(Math.max(point.x, clearance), bounds.width - clearance),
          Math.min(Math.max(point.y, clearance), bounds.height - clearance),
        );
  if (scanIsStandable(graph, onMap)) {
    return onMap;
  }
  let best = onMap;
  let bestDistance = Number.POSITIVE_INFINITY;
  const consider = (candidate: Vec2): void => {
    const away = distance(onMap, candidate);
    if (away < bestDistance && scanIsStandable(graph, candidate)) {
      best = candidate;
      bestDistance = away;
    }
  };
  const offset = clearance + 1;
  for (const wall of graph.walls) {
    const along = sub(wall.b, wall.a);
    const span = Math.hypot(along.x, along.y);
    if (span === 0) {
      continue;
    }
    const normal = vec2(-along.y / span, along.x / span);
    const foot = closestPointOnSegment(onMap, wall);
    consider(add(foot, scale(normal, offset)));
    consider(add(foot, scale(normal, -offset)));
  }
  for (const node of graph.nodes) {
    consider(node);
  }
  return best;
}

describe("the wall grid against a scan of every wall (#542)", () => {
  const FIELDS = [
    ...MAPS,
    { name: "dense field", walls: DENSE_FIELD.walls, bounds: DENSE_FIELD.bounds },
  ];
  const QUERIES = 2000;

  it("calls a walk clear exactly when the scan does, for 2000 random walks a map", () => {
    let clear = 0;
    let blocked = 0;
    for (const map of FIELDS) {
      const bounds = "edgeless" in map ? undefined : map.bounds;
      const graph = buildNavGraph(map.walls, bounds, CLEARANCE, []);
      const rng = createRng(0x542 + map.name.length);
      for (let i = 0; i < QUERIES; i += 1) {
        const from = samplePoint(rng, graph, map.walls, map.bounds);
        const to = samplePoint(rng, graph, map.walls, map.bounds);
        const direct = walkIsClear(graph, from, to);
        expect(direct, `${map.name}: ${JSON.stringify([from, to])}`).toBe(
          refIsClear(graph, from, to),
        );
        if (direct) {
          clear += 1;
        } else {
          blocked += 1;
        }
      }
    }
    // Both answers came up, plenty of times.
    expect(clear).toBeGreaterThan(QUERIES);
    expect(blocked).toBeGreaterThan(QUERIES);
  });

  it("finds the same nearest standable spot as the scan, for 2000 random points a map", () => {
    let moved = 0;
    for (const map of FIELDS) {
      const bounds = "edgeless" in map ? undefined : map.bounds;
      const graph = buildNavGraph(map.walls, bounds, CLEARANCE, []);
      const rng = createRng(0x5420 + map.name.length);
      for (let i = 0; i < QUERIES; i += 1) {
        const point = samplePoint(rng, graph, map.walls, map.bounds);
        const spot = nearestStandable(graph, point);
        expect(spot, `${map.name}: ${JSON.stringify(point)}`).toEqual(
          scanNearestStandable(graph, point),
        );
        if (spot.x !== point.x || spot.y !== point.y) {
          moved += 1;
        }
      }
    }
    // Plenty of points were inside or too near a wall, which is where the ray counts.
    expect(moved).toBeGreaterThan(QUERIES);
  });

  it("answers a field with no walls, and a walk or point off the grid, as the scan does", () => {
    const empty = buildNavGraph([], undefined, CLEARANCE, []);
    expect(createPathFinder(empty).find(vec2(-5000, 3), vec2(9000, -7))).toEqual([vec2(9000, -7)]);
    expect(nearestStandable(empty, vec2(-1e6, 1e6))).toEqual(vec2(-1e6, 1e6));
    const pillar = buildNavGraph(rect(100, 100, 50, 50), undefined, CLEARANCE, []);
    // Left of the grid, level with the pillar: the ray crosses both its sides.
    expect(nearestStandable(pillar, vec2(-500, 125))).toEqual(vec2(-500, 125));
    // Inside it, further than the clearance from every side, so only the
    // ray says so: pushed out, as the scan pushes it.
    expect(nearestStandable(pillar, vec2(125, 125))).not.toEqual(vec2(125, 125));
    expect(nearestStandable(pillar, vec2(125, 125))).toEqual(
      scanNearestStandable(pillar, vec2(125, 125)),
    );
  });

  it("finds every dense-field pillar's middle inside it, by the ray alone", () => {
    const graph = buildNavGraph(DENSE_FIELD.walls, DENSE_FIELD.bounds, CLEARANCE, []);
    // Each pillar's four sides, top side first: its middle is 40 in from (a.x, a.y).
    for (let i = 0; i < DENSE_FIELD.walls.length; i += 4) {
      const top = DENSE_FIELD.walls[i];
      if (top === undefined) {
        continue;
      }
      const middle = vec2(top.a.x + 40, top.a.y + 40);
      const spot = nearestStandable(graph, middle);
      expect(spot, JSON.stringify(middle)).not.toEqual(middle);
      expect(spot, JSON.stringify(middle)).toEqual(scanNearestStandable(graph, middle));
    }
  });
});

describe("harmful zones (#3026)", () => {
  const FIELD = { width: 1000, height: 1000 };
  /** A 100-wide strip across x 250..350, from `top` to `bottom`. */
  const strip = (top: number, bottom: number) => [
    vec2(250, top),
    vec2(350, top),
    vec2(350, bottom),
    vec2(250, bottom),
  ];
  const harmful = (polygon: Polygon): CostArea => ({ polygon, cost: HARMFUL_ZONE_COST });
  const from = vec2(100, 500);
  const to = vec2(500, 500);
  const length = (path: readonly Vec2[]): number =>
    path.reduce((sum, point, at) => sum + distance(path[at - 1] ?? from, point), 0);

  it("measures the part of a walk inside a zone", () => {
    expect(lengthInPolygon(from, to, strip(0, 1000))).toBeCloseTo(100);
    expect(lengthInPolygon(vec2(300, 500), to, strip(0, 1000))).toBeCloseTo(50);
    expect(lengthInPolygon(from, vec2(200, 500), strip(0, 1000))).toBe(0);
    expect(walkCost([costZone(harmful(strip(0, 1000)))], from, to)).toBeCloseTo(
      400 + (HARMFUL_ZONE_COST - 1) * 100,
    );
  });

  it("goes round a strip when the way round is not much longer", () => {
    const zone = strip(400, 600);
    const path = createPathFinder(buildNavGraph([], FIELD, 14, [harmful(zone)])).find(from, to);
    if (path === undefined) throw new Error("no path");
    expect(path.at(-1)).toEqual(to);
    // Round, not through: no part of it in the strip, and under 200 longer.
    let at = from;
    for (const point of path) {
      expect(lengthInPolygon(at, point, zone)).toBe(0);
      at = point;
    }
    expect(length(path)).toBeLessThan(400 + 200);
  });

  it("puts no node in a zone's notch, only off its convex corners (#3521)", () => {
    // An L: five convex corners, and a concave one at (350, 400).
    const zone = [
      vec2(250, 300),
      vec2(450, 300),
      vec2(450, 400),
      vec2(350, 400),
      vec2(350, 600),
      vec2(250, 600),
    ];
    const { nodes } = buildNavGraph([], FIELD, 14, [harmful(zone)]);
    expect(nodes).toHaveLength(5);
    for (const node of nodes) {
      expect(distance(node, vec2(350, 400))).toBeGreaterThan(30);
    }
  });

  it("crosses a strip when the way round is far longer, at its cost", () => {
    const zone = strip(100, 900);
    const path = createPathFinder(buildNavGraph([], FIELD, 14, [harmful(zone)])).find(from, to);
    expect(path).toEqual([to]);
  });

  it("finds the same paths as before on a map with no zones", () => {
    const walls = [segment(vec2(300, 300), vec2(300, 700))];
    const plain = createPathFinder(buildNavGraph(walls, FIELD, 14, [])).find(from, to);
    const elsewhere = createPathFinder(
      buildNavGraph(walls, FIELD, 14, [
        harmful(strip(940, 990).map(({ x, y }) => vec2(x + 600, y))),
      ]),
    ).find(from, to);
    expect(plain).toBeDefined();
    expect(elsewhere).toEqual(plain);
  });

  // Crossing the 100-wide strip of shallow water costs 100 / 0.75 - 100 ≈ 33
  // more than walking straight (#3463). Round its end, 15 out from each
  // corner: 2 × hypot(135, half + 15) + 130 long.
  const ford = (half: number): readonly NavZone[] =>
    shallowWaterZones([[strip(500 - half, 500 + half)]]);

  it("goes round shallow water when the way round is 30 longer", () => {
    const [zone] = ford(50);
    if (zone === undefined) throw new Error("no ford");
    const path = createPathFinder(buildNavGraph([], FIELD, 14, [zone])).find(from, to);
    if (path === undefined) throw new Error("no path");
    let at = from;
    for (const point of path) {
      expect(lengthInPolygon(at, point, zone.polygon)).toBe(0);
      at = point;
    }
    expect(length(path)).toBeCloseTo(400 + 29.4, 0);
  });

  it("wades through shallow water when the way round is 60 longer", () => {
    const path = createPathFinder(buildNavGraph([], FIELD, 14, ford(80))).find(from, to);
    expect(path).toEqual([to]);
  });

  // A harmful strip whose south end stands in a wide pool of shallow water
  // (#3468): its corners on the water side are the only short way round.
  const [pool] = shallowWaterZones([
    [[vec2(150, 550), vec2(450, 550), vec2(450, 900), vec2(150, 900)]],
  ]);
  if (pool === undefined) throw new Error("no pool");
  const offCorners = (zones: readonly CostArea[]): number =>
    buildNavGraph([], FIELD, 14, zones).nodes.length;

  it("goes round a harmful zone through the shallow water it stands in", () => {
    const zone = strip(100, 600);
    const zones = [harmful(zone), pool];
    const path = createPathFinder(buildNavGraph([], FIELD, 14, zones)).find(from, to);
    if (path === undefined) throw new Error("no path");
    expect(path.at(-1)).toEqual(to);
    const costs = zones.map(costZone);
    let at = from;
    let cost = 0;
    let wet = 0;
    for (const point of path) {
      expect(lengthInPolygon(at, point, zone)).toBe(0);
      wet += lengthInPolygon(at, point, pool.polygon);
      cost += walkCost(costs, at, point);
      at = point;
    }
    expect(wet).toBeGreaterThan(0);
    expect(cost).toBeLessThan(walkCost(costs, from, to));
  });

  it("drops a corner inside another area that costs as much", () => {
    const zone = harmful(strip(400, 600));
    const overlapping = harmful(strip(550, 650).map(({ x, y }) => vec2(x + 50, y)));
    // Each loses the one corner that lies inside the other: the first's
    // (365, 615) and the second's (285, 535). Three of each stay.
    expect(offCorners([zone, overlapping])).toBe(offCorners([]) + 6);
  });

  it("drops a water corner inside a harmful zone", () => {
    const zone = harmful(strip(100, 600));
    const inside = shallowWaterZones([[strip(560, 900).map(({ x, y }) => vec2(x + 60, y))]]);
    // The pool's north-west off-corner (295, 545) lies in the harmful strip
    // and goes; the strip's (365, 615) lies in the cheaper pool and stays.
    expect(offCorners([zone, ...inside])).toBe(offCorners([]) + 4 + 3);
  });
});

describe("mirror images (#3596)", () => {
  const width = 960;
  const mirror = (point: Vec2): Vec2 => vec2(width - point.x, point.y);
  const mirrorWall = (wall: Segment): Segment => segment(mirror(wall.a), mirror(wall.b));
  // Slanted sides, so a push-out lands off the grid of round numbers.
  const quad = [vec2(300, 180), vec2(390, 250), vec2(330, 340), vec2(250, 270)];
  const shapes = [
    { centre: vec2(170, 320), sides: rect(140, 280, 60, 80) },
    {
      centre: vec2(317.5, 260),
      sides: quad.map((corner, index) =>
        segment(corner, quad[(index + 1) % quad.length] ?? corner),
      ),
    },
  ];
  // A bar straight across a walk: round either end costs the same.
  const bar = rect(200, 470, 120, 20);
  const west = [...shapes.flatMap(({ sides }) => sides), ...bar];
  const walls = [...west, ...west.map(mirrorWall)];
  const graph = buildNavGraph(walls, ARENA_BOUNDS, CLEARANCE, []);

  it("lets a body a wall pushed out stand there, as its mirror image does", () => {
    const rng = createRng(3596);
    for (const [shape, wall] of shapes.flatMap((shape) =>
      shape.sides.flatMap((wall) => Array.from({ length: 500 }, () => [shape, wall] as const)),
    )) {
      const along = rng.nextFloat();
      const angle = rng.nextFloat() * 2 * Math.PI;
      const depth = rng.nextFloat() * CLEARANCE;
      const touch = add(
        add(wall.a, scale(sub(wall.b, wall.a), along)),
        vec2(depth * Math.cos(angle), depth * Math.sin(angle)),
      );
      const pushed = resolveCircleSegmentCollision(touch, CLEARANCE, wall);
      const image = resolveCircleSegmentCollision(mirror(touch), CLEARANCE, mirrorWall(wall));
      const foot = closestPointOnSegment(touch, wall);
      if (
        // Pushed inwards, from inside the wall.
        dot(sub(pushed, foot), sub(foot, shape.centre)) <= 0 ||
        // Pushed into another side's clearance, at a corner.
        walls.some((other) => other !== wall && distancePointToSegment(pushed, other) < CLEARANCE)
      ) {
        continue;
      }
      expect(isStandable(graph, pushed)).toBe(true);
      expect(isStandable(graph, image)).toBe(true);
    }
  });

  it("goes round a wall either way alike the way its mirror image does", () => {
    const finder = createPathFinder(graph);
    const from = vec2(260, 420);
    const to = vec2(260, 560);
    const path = finder.find(from, to) ?? [];
    // The end nearer the map's centre.
    expect(path).toEqual([vec2(335, 455), vec2(335, 505), to]);
    expect(finder.find(mirror(from), mirror(to))).toEqual(path.map(mirror));
  });

  it("walks the mirror image of a path from and to the mirror images", () => {
    const finder = createPathFinder(graph);
    const rng = createRng(3597);
    for (let i = 0; i < 200; i += 1) {
      const from = nearestStandable(graph, vec2(rng.nextFloat() * width, rng.nextFloat() * 640));
      const to = nearestStandable(graph, vec2(rng.nextFloat() * width, rng.nextFloat() * 640));
      const path = finder.find(from, to);
      const image = finder.find(mirror(from), mirror(to));
      expect(image?.length).toBe(path?.length);
      (path ?? []).forEach((waypoint, index) => {
        const reflected = mirror(waypoint);
        expect(image?.[index]?.x).toBeCloseTo(reflected.x, 6);
        expect(image?.[index]?.y).toBeCloseTo(reflected.y, 6);
      });
    }
  });
});

describe("navCopy (#4303)", () => {
  /** A roughened pond: 240 corners round (600, 600), ragged at three scales. */
  const RAGGED: Polygon = Array.from({ length: 240 }, (_, at) => {
    const angle = (at / 240) * Math.PI * 2;
    const radius =
      300 + 40 * Math.sin(7 * angle) + 18 * Math.sin(23 * angle) + 7 * Math.sin(61 * angle);
    return vec2(
      Math.round(600 + Math.cos(angle) * radius),
      Math.round(600 + Math.sin(angle) * radius),
    );
  });
  const onOutline = (point: Vec2, polygon: Polygon): boolean =>
    polygon.some(
      (a, at) =>
        distancePointToSegment(point, segment(a, polygon[(at + 1) % polygon.length] ?? a)) < 1e-6,
    );

  it("grows out over every corner of the full polygon, with far fewer of its own", () => {
    const copy = navCopy(RAGGED, { tolerance: NAV_COPY_TOLERANCE, grow: "out" });
    expect(copy.length).toBeLessThan(RAGGED.length / 3);
    for (const point of RAGGED) {
      expect(pointInPolygon(point, copy) || onOutline(point, copy), JSON.stringify(point)).toBe(
        true,
      );
    }
  });

  it("shrinks a walkable outline so it lies inside the full one", () => {
    const copy = navCopy(RAGGED, { tolerance: NAV_COPY_TOLERANCE, grow: "in" });
    expect(copy.length).toBeLessThan(RAGGED.length / 3);
    for (const point of copy) {
      expect(pointInPolygon(point, RAGGED) || onOutline(point, RAGGED)).toBe(true);
    }
    for (const point of RAGGED) {
      expect(!pointInPolygon(point, copy) || onOutline(point, copy), JSON.stringify(point)).toBe(
        true,
      );
    }
  });

  it("keeps a plain rectangle as it is", () => {
    const rectangle = [vec2(0, 0), vec2(100, 0), vec2(100, 50), vec2(0, 50)];
    expect(navCopy(rectangle, { tolerance: NAV_COPY_TOLERANCE, grow: "out" })).toBe(rectangle);
  });

  it("keeps a hand-drawn shape with a small jog as it is", () => {
    const stair = [
      vec2(0, 0),
      vec2(200, 0),
      vec2(200, 80),
      vec2(104, 80),
      vec2(100, 86),
      vec2(0, 86),
    ];
    expect(navCopy(stair, { tolerance: NAV_COPY_TOLERANCE, grow: "in" })).toBe(stair);
  });

  it("copies harmful zones coarser until they fit the bots' budget, still covering them", () => {
    const fine = navCopy(RAGGED, { tolerance: NAV_COPY_TOLERANCE, grow: "out" }).length;
    const ponds = Array.from(
      { length: Math.floor(MAX_HARMFUL_ZONE_POINTS / fine) + 1 },
      () => RAGGED,
    );
    const copies = harmfulNavCopies(ponds);
    const corners = copies.reduce((sum, copy) => sum + copy.length, 0);
    expect(corners).toBeLessThan(fine * ponds.length);
    expect(corners).toBeLessThanOrEqual(MAX_HARMFUL_ZONE_POINTS);
    for (const point of RAGGED) {
      expect(pointInPolygon(point, copies[0] ?? []) || onOutline(point, copies[0] ?? [])).toBe(
        true,
      );
    }
  });

  it("keeps harmful zones at the finest copy when they fit", () => {
    const copies = harmfulNavCopies([RAGGED]);
    expect(copies[0]).toEqual(navCopy(RAGGED, { tolerance: NAV_COPY_TOLERANCE, grow: "out" }));
  });

  it("gives a sliver too thin to keep its hull", () => {
    // 40 corners 10 units apart, never more than 5 off a line: roughened, and nothing to keep.
    const sliver = Array.from({ length: 40 }, (_, at) =>
      at < 20 ? vec2(at * 10, at % 2) : vec2((39 - at) * 10, 4 + (at % 2)),
    );
    const copy = navCopy(sliver, { tolerance: NAV_COPY_TOLERANCE, grow: "out" });
    expect(copy.length).toBeGreaterThanOrEqual(3);
    for (const point of sliver) {
      expect(pointInPolygon(point, copy) || onOutline(point, copy)).toBe(true);
    }
  });
});
