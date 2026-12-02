import { describe, expect, it } from "vitest";

import { pointInPolygon, type Polygon, type Segment } from "./geometry.js";
import {
  buildLayeredNavGraph,
  buildNavGraph,
  createLayeredPathFinder,
  createPathFinder,
  AVOID_COST,
  HARMFUL_ZONE_COST,
  lengthInCircle,
  isStandable,
  navGraphFor,
  walkIsClear,
  walkableOutline,
  type NavGraph,
  type NavDropOff,
  type NavLayer,
  type NavTeleport,
  type NavTransition,
} from "./pathing.js";
import { vec2 } from "./vec2.js";

const RADIUS = 14;
const BOUNDS = { width: 1600, height: 800 };

const rect = (x: number, y: number, width: number, height: number): Polygon => [
  vec2(x, y),
  vec2(x + width, y),
  vec2(x + width, y + height),
  vec2(x, y + height),
];
const wall = (shape: Polygon): Segment[] =>
  shape.flatMap((a, at) => {
    const b = shape[(at + 1) % shape.length];
    return b === undefined ? [] : [{ a, b }];
  });

/** The `layer-test` shape with a ramp at each end of the bridge. */
const DECK = rect(500, 300, 600, 200);
const WEST = rect(350, 300, 170, 200);
const EAST = rect(1080, 300, 170, 200);
const TRANSITIONS: readonly NavTransition[] = [
  { from: 0, to: 1, area: WEST, pace: 1 },
  { from: 0, to: 1, area: EAST, pace: 1 },
];
const WEST_PORTAL = vec2(435, 400);
const EAST_PORTAL = vec2(1165, 400);

function graphs(groundWalls: readonly Segment[] = []): readonly NavGraph[] {
  const layers: readonly NavLayer[] = [
    { walls: groundWalls, water: [], walkable: [], open: [] },
    { walls: [], water: [], walkable: [DECK, WEST, EAST], open: [] },
  ];
  return buildLayeredNavGraph(layers, [], BOUNDS, RADIUS, []).map((gated) => navGraphFor(gated, 0));
}

function finder(groundWalls: readonly Segment[] = []) {
  return createLayeredPathFinder(graphs(groundWalls), TRANSITIONS);
}

describe("a ramp's waypoints (#2972)", () => {
  // A ramp with a way up, reaching onto the deck: 140 long, Training Heights' length.
  const RAMP = rect(380, 300, 140, 200);
  const CLIMBS: readonly NavTransition[] = [
    { from: 0, to: 1, area: RAMP, uphill: vec2(1, 0), pace: 1 },
  ];

  // A second storey: its ramp ends past the deck, so the deck's outline runs across its top.
  const UPPER_RAMP = rect(1000, 300, 140, 200);
  const UPPER_DECK = rect(1120, 300, 400, 200);
  const UPPER_CLIMBS: readonly NavTransition[] = [
    { from: 1, to: 2, area: UPPER_RAMP, uphill: vec2(1, 0), pace: 1 },
  ];

  const navOf = (walkable: readonly (readonly Polygon[])[]): readonly NavGraph[] =>
    buildLayeredNavGraph(
      walkable.map((areas) => ({ walls: [], water: [], walkable: areas, open: [] })),
      [],
      BOUNDS,
      RADIUS,
      [],
    ).map((gated) => navGraphFor(gated, 0));
  const ramp = navOf([[], [DECK, RAMP]]);
  const storeys = navOf([[], [DECK, UPPER_RAMP], [UPPER_DECK, UPPER_RAMP]]);

  /** Every leg of a route is walkable on the layer its body is on, so the route cache keeps it. */
  const expectEveryLegClear = (
    nav: readonly NavGraph[],
    transitions: readonly NavTransition[],
    from: ReturnType<typeof vec2>,
    fromLayer: number,
    to: ReturnType<typeof vec2>,
    toLayer: number,
  ): void => {
    const route = createLayeredPathFinder(nav, transitions).find(from, fromLayer, to, toLayer);
    expect(route).toBeDefined();
    let at = from;
    let layer = fromLayer;
    for (const waypoint of route ?? []) {
      const graph = nav[layer];
      expect(graph !== undefined && walkIsClear(graph, at, waypoint)).toBe(true);
      at = waypoint;
      layer = waypoint.layer;
    }
  };

  it("keeps its waypoints in sight of a body coming down from the deck", () => {
    expectEveryLegClear(ramp, CLIMBS, vec2(800, 400), 1, vec2(200, 400), 0);
  });

  it("keeps its waypoints in sight of a body going up from the ground", () => {
    expectEveryLegClear(ramp, CLIMBS, vec2(200, 400), 0, vec2(800, 400), 1);
  });

  it("keeps its waypoints in sight of a body climbing from the deck to the next storey", () => {
    expectEveryLegClear(storeys, UPPER_CLIMBS, vec2(700, 400), 1, vec2(1400, 400), 2);
  });

  describe("going down a ramp whose foot stands out past its deck (#3177)", () => {
    // Climbing south onto the deck from the ground, its top on the deck's north edge.
    const NORTH_RAMP = rect(700, 180, 80, 140);
    // Climbing south from the deck onto a second storey, its foot on the deck's south edge.
    const MID_RAMP = rect(560, 480, 80, 140);
    const UPPER = rect(500, 600, 600, 150);
    const DOWN: readonly NavTransition[] = [
      { from: 0, to: 1, area: NORTH_RAMP, uphill: vec2(0, 1), pace: 1 },
      { from: 1, to: 2, area: MID_RAMP, uphill: vec2(0, 1), pace: 1 },
    ];
    /** A ramp's side walls, on both its layers. */
    const sides = (area: Polygon): Segment[] => {
      const [a, b, c, d] = area;
      return a === undefined || b === undefined || c === undefined || d === undefined
        ? []
        : [
            { a: b, b: c },
            { a: d, b: a },
          ];
    };
    const nav = buildLayeredNavGraph(
      [
        { walls: [], water: [], walkable: [], open: sides(NORTH_RAMP) },
        {
          walls: [],
          water: [],
          walkable: [DECK, NORTH_RAMP, MID_RAMP],
          open: [...sides(NORTH_RAMP), ...sides(MID_RAMP)],
        },
        { walls: [], water: [], walkable: [UPPER, MID_RAMP], open: sides(MID_RAMP) },
      ],
      [],
      BOUNDS,
      RADIUS,
      [],
    ).map((gated) => navGraphFor(gated, 0));
    const finder = createLayeredPathFinder(nav, DOWN);

    it("walks to the ramp's top on the deck before its foot below", () => {
      const route = finder.find(vec2(950, 330), 1, vec2(740, 60), 0);
      const foot = route?.findIndex(({ layer }) => layer === 0) ?? -1;
      expect(foot).toBeGreaterThan(0);
      const top = route?.[foot - 1];
      expect(top?.layer).toBe(1);
      expect(top !== undefined && pointInPolygon(top, NORTH_RAMP)).toBe(true);
      expect(top?.y).toBeGreaterThan(route?.[foot]?.y ?? Number.POSITIVE_INFINITY);
    });

    it("keeps its waypoints in sight from the deck to the ground", () => {
      expectEveryLegClear(nav, DOWN, vec2(950, 330), 1, vec2(740, 60), 0);
    });

    it("keeps its waypoints in sight from the second storey to the ground, by both ramps", () => {
      expectEveryLegClear(nav, DOWN, vec2(1000, 680), 2, vec2(740, 60), 0);
    });
  });
});

describe("paths across layers (ADR-0051)", () => {
  it("routes over the bridge by its ramp, one waypoint for the ramp, on the far layer", () => {
    expect(finder().find(vec2(300, 400), 0, vec2(800, 400), 1)).toEqual([
      { ...WEST_PORTAL, layer: 1 },
      { x: 800, y: 400, layer: 1 },
    ]);
  });

  it("walks straight under the bridge on the ground", () => {
    expect(finder().find(vec2(300, 400), 0, vec2(1400, 400), 0)).toEqual([
      { x: 1400, y: 400, layer: 0 },
    ]);
  });

  it("takes no shortcut up through a deck", () => {
    const path = finder().find(vec2(800, 100), 0, vec2(800, 400), 1);
    expect(path?.[0]?.layer).toBe(1);
    expect(path?.length).toBe(2);
    expect([WEST_PORTAL.x, EAST_PORTAL.x]).toContain(path?.[0]?.x);
  });

  it("goes back by a ramp to leave a deck, never off its edge", () => {
    const path = finder().find(vec2(800, 400), 1, vec2(800, 100), 0);
    expect(path?.[0]?.layer).toBe(0);
    expect([WEST_PORTAL.x, EAST_PORTAL.x]).toContain(path?.[0]?.x);
  });

  it("refuses a goal on a layer that has no floor there", () => {
    expect(finder().find(vec2(800, 400), 1, vec2(800, 100), 1)).toBeUndefined();
  });

  it("passes the opening a ramp shares with its deck", () => {
    expect(finder().find(vec2(400, 400), 1, vec2(800, 400), 1)).toEqual([
      { x: 800, y: 400, layer: 1 },
    ]);
  });

  it("goes over the deck between two ground points a wall parts", () => {
    const river = wall(rect(890, -10, 20, 820));
    expect(finder(river).find(vec2(300, 400), 0, vec2(1400, 400), 0)).toEqual([
      { ...WEST_PORTAL, layer: 1 },
      { ...EAST_PORTAL, layer: 0 },
      { x: 1400, y: 400, layer: 0 },
    ]);
  });

  it("starts a body at a deck's edge from the nearest spot it fits on", () => {
    const path = finder().find(vec2(800, 300), 1, vec2(800, 400), 1);
    expect(path?.[0]).toMatchObject({ x: 800, layer: 1 });
    expect(path?.[0]?.y).toBeGreaterThan(300 + RADIUS);
    expect(path?.at(-1)).toEqual({ x: 800, y: 400, layer: 1 });
  });

  it("gives a ramp no link where a body does not fit on both layers", () => {
    const narrow = rect(350, 300, 170, 10);
    const layers: readonly NavLayer[] = [
      { walls: [], water: [], walkable: [], open: [] },
      { walls: [], water: [], walkable: [DECK, narrow], open: [] },
    ];
    const built = buildLayeredNavGraph(layers, [], BOUNDS, RADIUS, []).map((gated) =>
      navGraphFor(gated, 0),
    );
    const none = createLayeredPathFinder(built, [{ from: 0, to: 1, area: narrow, pace: 1 }]);
    expect(none.find(vec2(300, 400), 0, vec2(800, 400), 1)).toBeUndefined();
  });

  it("routes in through a ramp's open low end, its rim enclosing nothing (#2975)", () => {
    // The west ramp's rim: every edge but its low one, at x = 350.
    const rim: Segment[] = [
      { a: vec2(350, 300), b: vec2(520, 300) },
      { a: vec2(520, 300), b: vec2(520, 500) },
      { a: vec2(520, 500), b: vec2(350, 500) },
    ];
    const layers: readonly NavLayer[] = [
      { walls: [], water: [], walkable: [], open: rim },
      { walls: [], water: [], walkable: [DECK, WEST], open: [] },
    ];
    const built = buildLayeredNavGraph(layers, [], BOUNDS, RADIUS, []).map((gated) =>
      navGraphFor(gated, 0),
    );
    const [ground] = built;
    const [west] = TRANSITIONS;
    if (ground === undefined || west === undefined) throw new Error("no ground or ramp");
    expect(isStandable(ground, WEST_PORTAL)).toBe(true);
    const path = createLayeredPathFinder(built, [west]).find(vec2(435, 200), 0, vec2(800, 400), 1);
    expect(path?.at(-1)).toEqual({ x: 800, y: 400, layer: 1 });
    expect(path?.some(({ x, layer }) => layer === 0 && x < 350)).toBe(true);
  });

  it("counts every layer's nodes and both sides of each portal", () => {
    const built = graphs();
    const nodes = built.reduce((sum, graph) => sum + graph.nodes.length, 0);
    expect(createLayeredPathFinder(built, TRANSITIONS).nodeCount).toBe(nodes + 4);
  });

  it("finds on one layer exactly the path the plain finder does", () => {
    const pillar = wall(rect(700, 300, 100, 200));
    const graph = buildNavGraph(pillar, BOUNDS, RADIUS, []);
    const from = vec2(300, 400);
    const to = vec2(1200, 400);
    const plain = createPathFinder(graph).find(from, to);
    const layered = createLayeredPathFinder([graph], []).find(from, 0, to, 0);
    expect(layered?.map(({ x, y }) => vec2(x, y))).toEqual(plain);
    expect(layered?.every((waypoint) => waypoint.layer === 0)).toBe(true);
  });
});

describe("a layer's walkable areas (ADR-0051)", () => {
  const [ground, deck] = graphs();

  it("stands anywhere on the ground, and only on the areas above it", () => {
    expect(ground !== undefined && isStandable(ground, vec2(800, 100))).toBe(true);
    expect(deck !== undefined && isStandable(deck, vec2(800, 400))).toBe(true);
    expect(deck !== undefined && isStandable(deck, vec2(800, 100))).toBe(false);
  });

  it("does not stand at a deck's very edge", () => {
    expect(deck !== undefined && isStandable(deck, vec2(800, 304))).toBe(false);
  });

  it("leaves no edge inside the overlap of a deck and its ramp", () => {
    const outline = walkableOutline([DECK, WEST]);
    const crosses = outline.filter(
      ({ a, b }) =>
        (a.x === 500 && b.x === 500 && a.y !== b.y) || (a.x === 520 && b.x === 520 && a.y !== b.y),
    );
    expect(crosses).toEqual([]);
  });

  it("leaves no edge where two areas meet end to end, a pit and its tunnel (#2973)", () => {
    const pit = rect(500, 520, 200, 130);
    const tunnel = rect(700, 550, 280, 70);
    const outline = walkableOutline([pit, tunnel]);
    const shared = outline.filter(({ a, b }) => a.x === 700 && b.x === 700);
    // The pit's east side above and below the tunnel's mouth, and nothing across it.
    expect(shared.map(({ a, b }) => [Math.min(a.y, b.y), Math.max(a.y, b.y)]).sort()).toEqual([
      [520, 550],
      [620, 650],
    ]);
  });

  it("keeps an outer side two overlapping areas share", () => {
    const outline = walkableOutline([DECK, WEST]);
    const south = outline.filter(({ a, b }) => a.y === 500 && b.y === 500);
    const uncovered = Array.from({ length: 76 }, (_, at) => 350 + at * 10).filter(
      (x) => !south.some(({ a, b }) => Math.min(a.x, b.x) <= x && x <= Math.max(a.x, b.x)),
    );
    expect(uncovered).toEqual([]);
  });
});

describe("a teleport's way (#3030)", () => {
  // A wall right down the ground, but for a gap at its foot.
  const DIVIDE = wall(rect(796, -10, 8, 770));
  const ENTRY = rect(380, 80, 40, 40);
  const ACROSS: NavTeleport = { from: 0, area: ENTRY, to: 0, exit: vec2(1200, 100) };

  function ground(): readonly NavGraph[] {
    return [buildNavGraph(DIVIDE, BOUNDS, RADIUS, [])];
  }

  it("routes through an on teleport when that is shorter: into its entry, on from its exit", () => {
    const path = createLayeredPathFinder(ground(), [], [ACROSS]).find(
      vec2(300, 100),
      0,
      vec2(1300, 100),
      0,
    );
    expect(path).toEqual([
      { x: 400, y: 100, layer: 0, teleport: true },
      { x: 1200, y: 100, layer: 0 },
      { x: 1300, y: 100, layer: 0 },
    ]);
  });

  it("walks round when it is off, given to no finder", () => {
    const path = createLayeredPathFinder(ground(), []).find(vec2(300, 100), 0, vec2(1300, 100), 0);
    expect(path?.some(({ teleport }) => teleport === true)).toBe(false);
    expect(path?.some(({ y }) => y > 700)).toBe(true);
  });

  it("goes one way only: never from the exit back to the entry", () => {
    const path = createLayeredPathFinder(ground(), [], [ACROSS]).find(
      vec2(1200, 150),
      0,
      vec2(400, 150),
      0,
    );
    expect(path?.some(({ teleport }) => teleport === true)).toBe(false);
    expect(path?.some(({ y }) => y > 700)).toBe(true);
  });

  it("goes round an on entry it does not mean to take, its area given as a zone", () => {
    const graph = buildNavGraph([], BOUNDS, RADIUS, [{ polygon: ENTRY, cost: HARMFUL_ZONE_COST }]);
    const path = createLayeredPathFinder([graph], [], [ACROSS]).find(
      vec2(300, 100),
      0,
      vec2(500, 100),
      0,
    );
    expect(path?.some(({ teleport }) => teleport === true)).toBe(false);
    expect(path?.at(-1)).toEqual({ x: 500, y: 100, layer: 0 });
    const route = [vec2(300, 100), ...(path ?? [])];
    const inside = route.slice(1).some((point, at) =>
      Array.from({ length: 21 }, (_, k) => k / 20).some((t) => {
        const from = route[at] ?? point;
        const x = from.x + (point.x - from.x) * t;
        const y = from.y + (point.y - from.y) * t;
        return x > 380 && x < 420 && y > 80 && y < 120;
      }),
    );
    expect(inside).toBe(false);
  });

  it("takes a teleport whose entry lies away from the goal, when its exit is by it", () => {
    // Clear straight on, but back into the entry and out by the goal is shorter.
    const behind: NavTeleport = {
      from: 0,
      area: rect(180, 80, 40, 40),
      to: 0,
      exit: vec2(650, 300),
    };
    const path = createLayeredPathFinder(ground(), [], [behind]).find(
      vec2(300, 100),
      0,
      vec2(700, 100),
      0,
    );
    expect(path).toEqual([
      { x: 200, y: 100, layer: 0, teleport: true },
      { x: 650, y: 300, layer: 0 },
      { x: 700, y: 100, layer: 0 },
    ]);
  });

  it("still walks a clear straight line no teleport could beat", () => {
    const path = createLayeredPathFinder(ground(), [], [ACROSS]).find(
      vec2(1300, 300),
      0,
      vec2(1300, 500),
      0,
    );
    expect(path).toEqual([{ x: 1300, y: 500, layer: 0 }]);
  });

  it("takes a body onto another layer, past the ramps, and counts its two vertices", () => {
    const up: NavTeleport = { from: 0, area: rect(230, 80, 40, 40), to: 1, exit: vec2(700, 400) };
    const built = graphs();
    const paths = createLayeredPathFinder(built, TRANSITIONS, [up]);
    expect(paths.nodeCount).toBe(createLayeredPathFinder(built, TRANSITIONS).nodeCount + 2);
    expect(paths.find(vec2(200, 100), 0, vec2(800, 400), 1)).toEqual([
      { x: 250, y: 100, layer: 0, teleport: true },
      { x: 700, y: 400, layer: 1 },
      { x: 800, y: 400, layer: 1 },
    ]);
  });
});

describe("drop-offs and climbing pace (#3069)", () => {
  /** The deck's north edge, mid-span: stepped off northwards onto the ground. */
  const NORTH: NavDropOff = {
    layer: 1,
    edge: { a: vec2(700, 300), b: vec2(900, 300) },
    outward: vec2(0, -1),
  };
  const viaRamp = (route: readonly { readonly x: number }[] | undefined): boolean =>
    (route ?? []).some(({ x }) => x < 520 || x > 1080);

  it("paths down a drop-off, and never up it", () => {
    const down = createLayeredPathFinder(graphs(), TRANSITIONS, [], [NORTH]);
    const off = down.find(vec2(800, 400), 1, vec2(800, 150), 0);
    expect(off).toBeDefined();
    expect(viaRamp(off)).toBe(false);
    expect(off?.find(({ layer }) => layer === 0)).toMatchObject({ x: 800, y: 285 });
    const up = down.find(vec2(800, 150), 0, vec2(800, 400), 1);
    expect(up).toBeDefined();
    expect(viaRamp(up)).toBe(true);
    expect(viaRamp(finder().find(vec2(800, 400), 1, vec2(800, 150), 0))).toBe(true);
  });

  // Two ways up the deck's east end side by side: a north half and a south half.
  const NORTH_HALF = rect(1080, 300, 170, 100);
  const SOUTH_HALF = rect(1080, 400, 170, 100);
  const sideBySide = (northPace: number, southPace: number) =>
    createLayeredPathFinder(
      buildLayeredNavGraph(
        [
          { walls: [], water: [], walkable: [], open: [] },
          { walls: [], water: [], walkable: [DECK, NORTH_HALF, SOUTH_HALF], open: [] },
        ],
        [],
        BOUNDS,
        RADIUS,
        [],
      ).map((gated) => navGraphFor(gated, 0)),
      [
        { from: 0, to: 1, area: NORTH_HALF, uphill: vec2(-1, 0), pace: northPace },
        { from: 0, to: 1, area: SOUTH_HALF, uphill: vec2(-1, 0), pace: southPace },
      ],
    );
  const southward = (route: readonly { readonly y: number }[] | undefined): boolean =>
    (route ?? []).some(({ y }) => y > 400);

  it("takes a ramp over a ladder when the detour is shorter than the ladder", () => {
    // Lined up with the north half: straight up it, unless it is a ladder.
    const from = vec2(1320, 340);
    const to = vec2(900, 340);
    expect(southward(sideBySide(1, 1).find(from, 0, to, 1))).toBe(false);
    expect(southward(sideBySide(0.5, 1).find(from, 0, to, 1))).toBe(true);
    // Far from the deck's west ramp, a ladder still beats the long way round.
    const far = createLayeredPathFinder(graphs(), [
      { from: 0, to: 1, area: WEST, uphill: vec2(1, 0), pace: 1 },
      { from: 0, to: 1, area: EAST, uphill: vec2(-1, 0), pace: 0.5 },
    ]);
    const route = far.find(vec2(1320, 400), 0, vec2(1000, 400), 1);
    expect(route).toBeDefined();
    expect((route ?? []).some(({ x }) => x < 520)).toBe(false);
  });
});

describe("a route that avoids bodies (#3702)", () => {
  /** Open ground with walls `walls` alone. */
  const flat = (walls: readonly Segment[]) =>
    createLayeredPathFinder(
      buildLayeredNavGraph(
        [{ walls, water: [], walkable: [], open: [] }],
        [],
        BOUNDS,
        RADIUS,
        [],
      ).map((gated) => navGraphFor(gated, 0)),
      [],
    );
  const from = vec2(300, 400);
  const to = vec2(900, 400);

  it("measures a segment's length inside a circle", () => {
    expect(lengthInCircle(vec2(0, 0), vec2(10, 0), vec2(5, 0), 2)).toBeCloseTo(4);
    expect(lengthInCircle(vec2(0, 0), vec2(10, 0), vec2(0, 0), 2)).toBeCloseTo(2);
    expect(lengthInCircle(vec2(0, 0), vec2(10, 0), vec2(5, 5), 2)).toBe(0);
  });

  it("goes round a pillar the other way when a body stands on the shorter one", () => {
    // A pillar a touch below the line: the way over it is the shorter.
    const finder = flat(wall(rect(560, 330, 80, 160)));
    const over = finder.find(from, 0, to, 0);
    expect(over?.some((point) => point.y < 330)).toBe(true);
    const body = { at: vec2(600, 300), layer: 0, radius: 40 };
    const under = finder.find(from, 0, to, 0, { avoid: [body] });
    expect(under?.every((point) => point.y > 330)).toBe(true);
    // A body on another layer is not in the way.
    expect(finder.find(from, 0, to, 0, { avoid: [{ ...body, layer: 1 }] })).toEqual(over);
  });

  it("raises a lone corridor's cost but keeps it walkable", () => {
    // A wall from top to bottom but for one gap.
    const finder = flat([
      { a: vec2(600, 0), b: vec2(600, 360) },
      { a: vec2(600, 440), b: vec2(600, 800) },
    ]);
    const plain = finder.find(from, 0, to, 0);
    const avoided = finder.find(from, 0, to, 0, {
      avoid: [{ at: vec2(600, 400), layer: 0, radius: 40 }],
    });
    expect(plain).toEqual([{ ...to, layer: 0 }]);
    // Still through the gap, the only way: hugging its sides, past less of the body.
    expect(avoided?.at(-1)).toEqual({ ...to, layer: 0 });
    expect(avoided?.every((point) => point.x === 900 || Math.abs(point.y - 400) < 60)).toBe(true);
    expect(AVOID_COST).toBeGreaterThan(1);
  });
});

describe("reachableFrom (#4606)", () => {
  // The ground parted by a wall the whole way down, its east strip reached
  // only by a teleport, one way; a walled-off pocket; the deck's north
  // edge a drop-off, one way down.
  const DIVIDE = wall(rect(1300, -10, 8, 820));
  const POCKET = wall(rect(100, 600, 150, 120));
  const ACROSS: NavTeleport = {
    from: 0,
    area: rect(200, 100, 40, 40),
    to: 0,
    exit: vec2(1450, 400),
  };
  const NORTH: NavDropOff = {
    layer: 1,
    edge: { a: vec2(700, 300), b: vec2(900, 300) },
    outward: vec2(0, -1),
  };
  const paths = createLayeredPathFinder(
    graphs([...DIVIDE, ...POCKET]),
    TRANSITIONS,
    [ACROSS],
    [NORTH],
  );
  const grid = [0, 1].flatMap((layer) =>
    Array.from({ length: 32 }, (_, i) =>
      Array.from({ length: 16 }, (_, j) => ({ point: vec2(25 + 50 * i, 25 + 50 * j), layer })),
    ).flat(),
  );

  it.each([
    { name: "the west ground", from: vec2(200, 200), layer: 0 },
    { name: "the east strip, past the teleport", from: vec2(1450, 600), layer: 0 },
    { name: "the deck", from: vec2(800, 400), layer: 1 },
    { name: "inside the pocket", from: vec2(175, 660), layer: 0 },
    { name: "a deck's edge, off its clearance", from: vec2(800, 302), layer: 1 },
    { name: "off the deck", from: vec2(800, 150), layer: 1 },
  ])("from $name, has a way exactly where find finds one", ({ from, layer }) => {
    const reachable = paths.reachableFrom(from, layer);
    const found = grid.map(
      ({ point, layer: to }) => paths.find(from, layer, point, to) !== undefined,
    );
    expect(grid.map(({ point, layer: to }) => reachable.has(point, to))).toEqual(found);
    // Neither everywhere nor nowhere: the grid tells the sides apart.
    expect(new Set(found)).toEqual(new Set([true, false]));
  });
});
