import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

import {
  MATCH_MODES,
  MAX_HARMFUL_ZONE_POINTS,
  circleIntersectsSegment,
  hasLineOfSight,
} from "@vibewars/game-core";

import { allWallSegments } from "./geometry.js";
import {
  DECK_LOOKS,
  DECOR_KINDS,
  DECOR_LIP_CLEARANCE,
  DECOR_STAIR_CLEARANCE,
  ELEVATION_STEP,
  LIT_DECOR,
  MAX_ANIMATED_DECOR,
  MAX_DECOR,
  MAX_AFTER_CROSSINGS,
  MAX_FOG_BANKS,
  MAX_LIGHTS,
  MAX_MAP_LIGHTS,
  MAX_PAVING,
  MAX_OUTLINE_NAV_POINTS,
  MAX_OUTLINE_POINTS,
  MAX_PLUMES,
  MAX_SHAFTS,
  MAX_WATER_BODIES,
  MAX_WATER_POINTS,
  MAX_ZONES,
  MAX_ZONE_PATH_POINTS,
  MapValidationError,
  TRANSITION_LOOKS,
  WALL_DECOR_KINDS,
  WALL_DECOR_SNAP,
  decorRefusal,
  mapDataSchema,
  validateMapData,
  type Wall,
} from "./schema.js";
import layerTest from "../test-maps/layer-test/map.json" with { type: "json" };
import outlineTest from "../test-maps/outline-test/map.json" with { type: "json" };
import heights from "../training/training-heights/map.json" with { type: "json" };
import structures from "../test-maps/structures/map.json" with { type: "json" };
import liftsTest from "../test-maps/lifts/map.json" with { type: "json" };
import switchedTest from "../test-maps/switched/map.json" with { type: "json" };

const validMap = {
  id: "arena-test",
  name: "Arena Test",
  mode: "annihilation",
  teamSizes: [1],
  teams: 2,
  width: 100,
  height: 100,
  bounds: { kind: "rect" },
  layers: 1,
  biome: "hall",
  ascentAct: null,
  groundLayer: 0,
  pits: [],
  tunnels: [],
  decks: [],
  overhangs: [],
  transitions: [],
  dropOffs: [],
  walls: [
    { kind: "rect", layer: 0, x: 10, y: 10, width: 5, height: 5 },
    {
      kind: "polygon",
      layer: 0,
      points: [
        { x: 0, y: 0 },
        { x: 10, y: 0 },
        { x: 5, y: 10 },
      ],
    },
  ],
  spawnPoints: [{ team: 0, layer: 0, position: { x: 50, y: 50 } }],
  gates: [],
  decor: [],
  objectives: [],
};

describe("validateMapData", () => {
  it("accepts a well-formed map", () => {
    const parsed = validateMapData(validMap);
    expect(parsed.id).toBe("arena-test");
    expect(parsed.walls).toHaveLength(2);
  });

  it("rejects a non-kebab-case id", () => {
    expect(() => validateMapData({ ...validMap, id: "Arena Test" })).toThrow(MapValidationError);
  });

  it("rejects an empty name", () => {
    expect(() => validateMapData({ ...validMap, name: "" })).toThrow(MapValidationError);
  });

  it("refuses a map without a mode, or with one no match plays (#476)", () => {
    const { mode: _mode, ...modeless } = validMap;
    expect(() => validateMapData(modeless)).toThrow(MapValidationError);
    expect(() => validateMapData({ ...validMap, mode: "crag" })).toThrow(MapValidationError);
  });

  it("takes one start line on an annihilation map, on the map (#2692)", () => {
    const line = (x: number) => ({
      kind: "start-line",
      layer: 0,
      area: { kind: "rect", x, y: 0, width: 10, height: 10 },
    });
    const annihilation = { ...validMap, mode: "annihilation" };
    expect(validateMapData({ ...annihilation, objectives: [line(0)] }).objectives).toHaveLength(1);
    expect(() => validateMapData({ ...annihilation, objectives: [line(0), line(20)] })).toThrow(
      MapValidationError,
    );
    expect(() => validateMapData({ ...annihilation, objectives: [line(-5)] })).toThrow(
      /must lie on the map/,
    );
  });

  it("refuses a map without team sizes, or with none, a repeated one or one no mode plays (#2108)", () => {
    const { teamSizes: _teamSizes, ...sizeless } = validMap;
    expect(() => validateMapData(sizeless)).toThrow(MapValidationError);
    for (const teamSizes of [[], [2, 2], [3], [16], [0], [1.5]]) {
      expect(() => validateMapData({ ...validMap, teamSizes }), JSON.stringify(teamSizes)).toThrow(
        MapValidationError,
      );
    }
    expect(validateMapData({ ...validMap, teamSizes: [8, 1, 4, 2] }).teamSizes).toEqual([
      8, 1, 4, 2,
    ]);
  });

  it("refuses a map without two or three teams, a spawn of none of them, or three on a two-team mode (#2682)", () => {
    const { teams: _teams, ...teamless } = validMap;
    expect(() => validateMapData(teamless)).toThrow(MapValidationError);
    for (const teams of [0, 1, 4, 2.5]) {
      expect(() => validateMapData({ ...validMap, teams }), String(teams)).toThrow(
        MapValidationError,
      );
    }
    const third = { team: 2, layer: 0, position: { x: 50, y: 50 } };
    const threeTeams = { ...validMap, spawnPoints: [...validMap.spawnPoints, third] };
    expect(() => validateMapData(threeTeams)).toThrow(/spawn 1 is team 2, not one of 2/);
    expect(validateMapData({ ...threeTeams, teams: 3 }).teams).toBe(3);
    for (const mode of ["kill-count", "guild-battle"]) {
      expect(() => validateMapData({ ...threeTeams, teams: 3, mode }), mode).toThrow(
        `a ${mode} map has two teams, not 3`,
      );
    }
  });

  it("knows exactly game-core's modes", () => {
    expect([...mapDataSchema.shape.mode.options].sort()).toEqual(Object.keys(MATCH_MODES).sort());
  });

  it("rejects non-positive dimensions", () => {
    expect(() => validateMapData({ ...validMap, width: 0 })).toThrow(MapValidationError);
    expect(() => validateMapData({ ...validMap, height: -10 })).toThrow(MapValidationError);
  });

  it("rejects a rect wall with a non-positive size", () => {
    expect(() =>
      validateMapData({
        ...validMap,
        walls: [{ kind: "rect", layer: 0, x: 0, y: 0, width: 0, height: 5 }],
      }),
    ).toThrow(MapValidationError);
  });

  it("rejects a polygon wall with fewer than 3 points", () => {
    expect(() =>
      validateMapData({
        ...validMap,
        walls: [
          {
            kind: "polygon",
            layer: 0,
            points: [
              { x: 0, y: 0 },
              { x: 1, y: 1 },
            ],
          },
        ],
      }),
    ).toThrow(MapValidationError);
  });

  it("takes `rock: true` on a rect or a polygon wall, and nothing else for it (#4379)", () => {
    const [rect, polygon] = validMap.walls;
    const withRock = (rock: unknown): boolean =>
      mapDataSchema.safeParse({
        ...validMap,
        walls: [
          { ...rect, rock },
          { ...polygon, rock },
        ],
      }).success;
    expect(withRock(true)).toBe(true);
    expect(withRock(false)).toBe(false);
    expect(withRock("yes")).toBe(false);
  });

  it("rejects an unrecognized wall kind rather than silently dropping it", () => {
    expect(() =>
      validateMapData({
        ...validMap,
        walls: [{ kind: "circle", x: 0, y: 0, radius: 5 }],
      }),
    ).toThrow(MapValidationError);
  });

  it("requires at least one spawn point", () => {
    expect(() => validateMapData({ ...validMap, spawnPoints: [] })).toThrow(MapValidationError);
  });

  it("rejects a negative team index", () => {
    expect(() =>
      validateMapData({ ...validMap, spawnPoints: [{ team: -1, position: { x: 0, y: 0 } }] }),
    ).toThrow(MapValidationError);
  });

  it("rejects a completely malformed value rather than throwing an unhelpful native error", () => {
    expect(() => validateMapData(null)).toThrow(MapValidationError);
    expect(() => validateMapData("not a map")).toThrow(MapValidationError);
    expect(() => validateMapData(42)).toThrow(MapValidationError);
  });

  it("names the failing field(s) in the error message", () => {
    try {
      validateMapData({ ...validMap, width: -1 });
      expect.fail("expected validateMapData to throw");
    } catch (error) {
      expect(error).toBeInstanceOf(MapValidationError);
      expect((error as Error).message).toContain("width");
    }
  });
});

/**
 * The render bench's reference map (#3255) is in no list a player sees,
 * so this is what validates it.
 */
describe("the bench's reference map", () => {
  const map = validateMapData(
    JSON.parse(
      readFileSync(fileURLToPath(new URL("../bench/reference-map.json", import.meta.url)), "utf8"),
    ),
  );

  it("is valid and has what a map draws: layers, a deck, a ramp, a pit with a tunnel, lights, a zone", () => {
    expect(map.layers).toBeGreaterThan(1);
    expect(map.decks.length).toBeGreaterThan(0);
    expect(map.transitions.length).toBeGreaterThan(0);
    expect(map.pits.length).toBeGreaterThan(0);
    expect(map.tunnels.length).toBeGreaterThan(0);
    expect(map.lighting?.lights.length).toBeGreaterThan(0);
    expect(map.zones?.length).toBeGreaterThan(0);
  });
});

/**
 * The render bench's flat baseline (#3444), which the tutorial's e2e also
 * walks, is in no list a player sees either.
 */
describe("the bench's flat map", () => {
  const map = validateMapData(
    JSON.parse(
      readFileSync(fileURLToPath(new URL("../bench/flat-map.json", import.meta.url)), "utf8"),
    ),
  );

  it("is valid and flat: one layer, its ground, no pit, tunnel, deck or transition, no act", () => {
    expect(map.id).toBe("bench-flat");
    expect(map.layers).toBe(1);
    expect(map.groundLayer).toBe(0);
    expect(map.pits).toEqual([]);
    expect(map.tunnels).toEqual([]);
    expect(map.decks).toEqual([]);
    expect(map.transitions).toEqual([]);
    expect(map.ascentAct).toBeNull();
    expect(map.teams).toBe(2);
  });
});

/**
 * The training arenas (#2 §4.4) are not in `maps/`, so `loadAllMaps` never
 * sees them; this is what validates them instead.
 */
describe("every training map", () => {
  const root = fileURLToPath(new URL("../training/", import.meta.url));
  const maps = readdirSync(root, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => ({
      dir: entry.name,
      map: validateMapData(JSON.parse(readFileSync(join(root, entry.name, "map.json"), "utf8"))),
    }));
  const pillars = maps.find(({ map }) => map.id === "training-pillars")?.map;
  const PLAYER_RADIUS = 14;
  // RANGE_SPELL in game-core's skill catalog.
  const RANGE_SPELL = 420;

  it("ships the open hall, the pillared one, the open field, the heights and the wilds", () => {
    expect(maps.map(({ map }) => map.id).sort()).toEqual([
      "training-field",
      "training-hall",
      "training-heights",
      "training-pillars",
      "training-wilds",
    ]);
  });

  it("is named for its directory, compact, and spawns one player against dummy slots", () => {
    for (const { dir, map } of maps) {
      expect(map.id).toBe(dir);
      // The field (#497) is big enough to run in, the heights (#2937) to climb in,
      // the wilds (#3024) to walk between its zones.
      const roomy = ["training-field", "training-heights", "training-wilds"].includes(map.id);
      expect(map.width, map.id).toBeLessThanOrEqual(roomy ? 1400 : 600);
      expect(map.height, map.id).toBeLessThanOrEqual(roomy ? 900 : 450);
      expect(
        map.spawnPoints.filter((s) => s.team === 0),
        map.id,
      ).toHaveLength(1);
      expect(map.spawnPoints.filter((s) => s.team === 1).length, map.id).toBeGreaterThan(0);
    }
  });

  it("training-heights has decks on layers 2 and 3 over its ground on 1, and a ramp joining each pair (#2937, #2973)", () => {
    const heights = maps.find(({ map }) => map.id === "training-heights")?.map;
    if (heights === undefined) throw new Error("no training-heights");
    expect(heights.groundLayer).toBe(1);
    expect(heights.decks.map(({ layer }) => layer).sort()).toEqual([2, 3]);
    expect(heights.transitions.map(({ from, to }) => [from, to])).toEqual(
      expect.arrayContaining([
        [0, 1],
        [1, 2],
        [2, 3],
      ]),
    );
  });

  it("training-heights' pit ramps are each at least 110 long, climbing, for their route cache (#2972, #2973)", () => {
    const heights = maps.find(({ map }) => map.id === "training-heights")?.map;
    if (heights === undefined) throw new Error("no training-heights");
    const pitRamps = heights.transitions.filter(({ to }) => to === heights.groundLayer);
    expect(pitRamps).toHaveLength(2);
    for (const { area, uphill } of pitRamps) {
      if (area.kind !== "rect") throw new Error("a pit ramp is a rect");
      expect(uphill === "e" || uphill === "w" ? area.width : area.height).toBeGreaterThanOrEqual(
        110,
      );
    }
  });

  it("keeps every spawn inside the bounds and out of the walls", () => {
    for (const { map } of maps) {
      const segments = allWallSegments(map.walls);
      for (const { position } of map.spawnPoints) {
        const at = `${map.id} (${String(position.x)}, ${String(position.y)})`;
        expect(position.x, at).toBeGreaterThanOrEqual(PLAYER_RADIUS);
        expect(position.x, at).toBeLessThanOrEqual(map.width - PLAYER_RADIUS);
        expect(position.y, at).toBeGreaterThanOrEqual(PLAYER_RADIUS);
        expect(position.y, at).toBeLessThanOrEqual(map.height - PLAYER_RADIUS);
        for (const segment of segments) {
          expect(circleIntersectsSegment(position, PLAYER_RADIUS, segment), at).toBe(false);
        }
      }
    }
  });

  it("training-pillars hides a dummy slot behind a wall, and has one in sight but out of range", () => {
    expect(pillars).toBeDefined();
    if (pillars === undefined) {
      return;
    }
    const segments = allWallSegments(pillars.walls);
    const player = pillars.spawnPoints.find((s) => s.team === 0)?.position;
    expect(player).toBeDefined();
    if (player === undefined) {
      return;
    }
    const slots = pillars.spawnPoints.filter((s) => s.team === 1).map((s) => s.position);
    const seen = slots.filter((slot) => hasLineOfSight(player, slot, segments));
    expect(seen.length).toBeLessThan(slots.length);
    expect(seen.length).toBeGreaterThan(0);
    expect(
      seen.some((slot) => Math.hypot(slot.x - player.x, slot.y - player.y) > RANGE_SPELL),
    ).toBe(true);
  });
});

/**
 * Walls never overlap, in any map, bundled or training. The walk's
 * `nearestStandable` (#310) tells inside from outside by counting wall
 * sides crossed, which holds only while no point is inside two walls.
 */
describe("every map's walls", () => {
  interface Point {
    readonly x: number;
    readonly y: number;
  }
  const maps = ["../maps/", "../training/"].flatMap((dir) => {
    const root = fileURLToPath(new URL(dir, import.meta.url));
    return readdirSync(root, { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .map((entry) =>
        validateMapData(JSON.parse(readFileSync(join(root, entry.name, "map.json"), "utf8"))),
      );
  });

  function outline(wall: Wall): Point[] {
    return wall.kind === "rect"
      ? [
          { x: wall.x, y: wall.y },
          { x: wall.x + wall.width, y: wall.y },
          { x: wall.x + wall.width, y: wall.y + wall.height },
          { x: wall.x, y: wall.y + wall.height },
        ]
      : wall.points;
  }

  function edges(points: readonly Point[]): [Point, Point][] {
    return points.map((point, i) => [point, points[(i + 1) % points.length] ?? point]);
  }

  /** Which side of the line `a`→`b` `p` is on: 0 on it. */
  function side(a: Point, b: Point, p: Point): number {
    return Math.sign((b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x));
  }

  /** Two edges that cross, not merely touch or run along each other. */
  function cross([a, b]: [Point, Point], [c, d]: [Point, Point]): boolean {
    return side(c, d, a) * side(c, d, b) < 0 && side(a, b, c) * side(a, b, d) < 0;
  }

  /** `p` inside the outline, and not on it. */
  function strictlyInside(p: Point, points: readonly Point[]): boolean {
    let inside = false;
    for (const [a, b] of edges(points)) {
      if (side(a, b, p) === 0 && Math.min(a.x, b.x) <= p.x && p.x <= Math.max(a.x, b.x)) {
        if (Math.min(a.y, b.y) <= p.y && p.y <= Math.max(a.y, b.y)) {
          return false;
        }
      }
      if (a.y > p.y !== b.y > p.y && a.x + ((p.y - a.y) / (b.y - a.y)) * (b.x - a.x) > p.x) {
        inside = !inside;
      }
    }
    return inside;
  }

  it("finds an overlap where there is one", () => {
    const a = outline({ kind: "rect", layer: 0, x: 0, y: 0, width: 10, height: 10 });
    const plus = outline({ kind: "rect", layer: 0, x: 4, y: -5, width: 2, height: 20 });
    const within = outline({ kind: "rect", layer: 0, x: 2, y: 2, width: 2, height: 2 });
    const beside = outline({ kind: "rect", layer: 0, x: 10, y: 0, width: 5, height: 10 });
    expect(edges(a).some((e) => edges(plus).some((f) => cross(e, f)))).toBe(true);
    expect(within.some((p) => strictlyInside(p, a))).toBe(true);
    expect(edges(a).some((e) => edges(beside).some((f) => cross(e, f)))).toBe(false);
    expect(beside.some((p) => strictlyInside(p, a))).toBe(false);
  });

  // Walls on other layers do not meet (ADR-0051): a rim's pillar stands on the cliff below it.
  it("never overlaps two walls on one layer", () => {
    expect(maps.length).toBeGreaterThan(4);
    for (const map of maps) {
      const outlines = map.walls.map(outline);
      outlines.forEach((a, i) => {
        outlines.slice(i + 1).forEach((b, k) => {
          if (map.walls[i]?.layer !== map.walls[i + 1 + k]?.layer) return;
          const pair = `${map.id}: walls ${String(i)} and ${String(i + 1 + k)}`;
          expect(
            edges(a).some((e) => edges(b).some((f) => cross(e, f))),
            pair,
          ).toBe(false);
          expect(
            a.some((p) => strictlyInside(p, b)) || b.some((p) => strictlyInside(p, a)),
            pair,
          ).toBe(false);
        });
      });
    }
  });
});

describe("resurrection shrines (#1186)", () => {
  const priestMap = {
    ...validMap,
    mode: "priest-annihilation",
    walls: [{ kind: "rect", layer: 0, x: 45, y: 0, width: 10, height: 40 }],
    spawnPoints: [
      { team: 0, layer: 0, position: { x: 20, y: 50 } },
      { team: 1, layer: 0, position: { x: 80, y: 50 } },
    ],
    objectives: [
      { kind: "resurrection-shrine", layer: 0, team: 0, position: { x: 20, y: 80 } },
      { kind: "resurrection-shrine", layer: 0, team: 1, position: { x: 80, y: 20 } },
    ],
  };
  const shrine = (team: number, x: number, y: number) => ({
    kind: "resurrection-shrine",
    layer: 0,
    team,
    position: { x, y },
  });

  it("accepts one shrine per spawning team, clear of the walls", () => {
    expect(validateMapData(priestMap).objectives).toHaveLength(2);
  });

  it("refuses an objective with no layer, or one off the map's layers (#2900)", () => {
    const { layer: _layer, ...layerless } = shrine(0, 20, 80);
    const objectives = (first: object) => [first, shrine(1, 80, 20)];
    expect(() => validateMapData({ ...priestMap, objectives: objectives(layerless) })).toThrow(
      MapValidationError,
    );
    expect(() =>
      validateMapData({ ...priestMap, objectives: objectives({ ...layerless, layer: 1 }) }),
    ).toThrow(/layer 1 is not one of the map's/);
  });

  it("refuses objectives missing altogether", () => {
    const { objectives: _objectives, ...without } = validMap;
    expect(() => validateMapData(without)).toThrow(MapValidationError);
  });

  it("refuses a team with no shrine, or two", () => {
    expect(() => validateMapData({ ...priestMap, objectives: [shrine(0, 20, 80)] })).toThrow(
      /team 1 has 0/,
    );
    expect(() =>
      validateMapData({
        ...priestMap,
        objectives: [...priestMap.objectives, shrine(1, 80, 80)],
      }),
    ).toThrow(/team 1 has 2/);
  });

  it("refuses a shrine off the map, against a wall, or of a team with no spawns", () => {
    for (const bad of [shrine(1, 99, 20), shrine(1, 50, 20), shrine(2, 80, 80)]) {
      expect(() =>
        validateMapData({ ...priestMap, objectives: [shrine(0, 20, 80), shrine(1, 80, 20), bad] }),
      ).toThrow(MapValidationError);
    }
    expect(() =>
      validateMapData({ ...priestMap, objectives: [shrine(0, 20, 80), shrine(1, 50, 20)] }),
    ).toThrow(/a body clear of every wall/);
  });

  it("refuses a shrine on a map of any other mode", () => {
    expect(() => validateMapData({ ...validMap, objectives: [shrine(0, 50, 50)] })).toThrow(
      /annihilation map has no resurrection shrine/,
    );
  });
});

describe("guild battle maps (#1222)", () => {
  const objective = (kind: string, team: number, x: number, y: number) => ({
    kind,
    layer: 0,
    team,
    position: { x, y },
  });
  const guildMap = {
    ...validMap,
    mode: "guild-battle",
    walls: [{ kind: "rect", layer: 0, x: 45, y: 0, width: 10, height: 40 }],
    spawnPoints: [
      { team: 0, layer: 0, position: { x: 20, y: 50 } },
      { team: 1, layer: 0, position: { x: 80, y: 50 } },
    ],
    objectives: [
      objective("resurrection-shrine", 0, 20, 80),
      objective("resurrection-shrine", 1, 80, 20),
      objective("guild-lord", 0, 20, 20),
      objective("guild-lord", 1, 80, 80),
      objective("flag-spawn", 0, 30, 60),
      objective("flag-spawn", 1, 70, 60),
      { kind: "flag-stand", layer: 0, position: { x: 50, y: 70 } },
    ],
  };

  it("accepts one shrine, Guild Lord and flag spawn per spawning team, and one stand", () => {
    expect(validateMapData(guildMap).objectives).toHaveLength(7);
  });

  it("takes a Storm Beacon on Priest Annihilation only with a flag spawn per team (#2694)", () => {
    const shrines = [
      objective("resurrection-shrine", 0, 20, 80),
      objective("resurrection-shrine", 1, 80, 20),
    ];
    const beacon = { kind: "storm-beacon", layer: 0, position: { x: 50, y: 70 } };
    const priest = { ...guildMap, mode: "priest-annihilation" };
    expect(
      validateMapData({
        ...priest,
        objectives: [
          ...shrines,
          beacon,
          objective("flag-spawn", 0, 30, 60),
          objective("flag-spawn", 1, 70, 60),
        ],
      }).objectives,
    ).toHaveLength(5);
    expect(() => validateMapData({ ...priest, objectives: [...shrines, beacon] })).toThrow(
      /team 0 has 0 flag spawns, not one/,
    );
    expect(() =>
      validateMapData({
        ...priest,
        objectives: [...shrines, objective("flag-spawn", 0, 30, 60)],
      }),
    ).toThrow(/priest-annihilation map has no flag spawn/);
  });

  it("refuses a guild battle map with no flag stand, or two (#1225)", () => {
    expect(() =>
      validateMapData({
        ...guildMap,
        objectives: guildMap.objectives.filter((candidate) => candidate.kind !== "flag-stand"),
      }),
    ).toThrow(/guild-battle map has 0 flag stands, not one/);
    expect(() =>
      validateMapData({
        ...guildMap,
        objectives: [
          ...guildMap.objectives,
          { kind: "flag-stand", layer: 0, position: { x: 50, y: 80 } },
        ],
      }),
    ).toThrow(/guild-battle map has 2 flag stands, not one/);
  });

  it("refuses a team with no flag spawn (#1225)", () => {
    expect(() =>
      validateMapData({
        ...guildMap,
        objectives: guildMap.objectives.filter(
          (candidate) =>
            !(candidate.kind === "flag-spawn" && "team" in candidate && candidate.team === 1),
        ),
      }),
    ).toThrow(/team 1 has 0 flag spawns/);
  });

  it("refuses flags on a map of any other mode (#1225)", () => {
    expect(() =>
      validateMapData({
        ...validMap,
        objectives: [{ kind: "flag-stand", layer: 0, position: { x: 50, y: 50 } }],
      }),
    ).toThrow(/annihilation map has no flag stand/);
    expect(() =>
      validateMapData({ ...validMap, objectives: [objective("flag-spawn", 0, 50, 50)] }),
    ).toThrow(/annihilation map has no flag spawn/);
  });

  it("refuses a flag stand against a wall (#1225)", () => {
    expect(() =>
      validateMapData({
        ...guildMap,
        objectives: [
          ...guildMap.objectives.filter((candidate) => candidate.kind !== "flag-stand"),
          { kind: "flag-stand", layer: 0, position: { x: 50, y: 20 } },
        ],
      }),
    ).toThrow(/a body clear of every wall/);
  });

  it("refuses a team with no Guild Lord, or two", () => {
    expect(() =>
      validateMapData({
        ...guildMap,
        objectives: guildMap.objectives.filter(
          (candidate) =>
            !(candidate.kind === "guild-lord" && "team" in candidate && candidate.team === 1),
        ),
      }),
    ).toThrow(/team 1 has 0 Guild Lords/);
    expect(() =>
      validateMapData({
        ...guildMap,
        objectives: [...guildMap.objectives, objective("guild-lord", 0, 30, 70)],
      }),
    ).toThrow(/team 0 has 2 Guild Lords/);
  });

  it("refuses a team with no shrine", () => {
    expect(() =>
      validateMapData({
        ...guildMap,
        objectives: guildMap.objectives.filter(
          (candidate) =>
            !(
              candidate.kind === "resurrection-shrine" &&
              "team" in candidate &&
              candidate.team === 0
            ),
        ),
      }),
    ).toThrow(/team 0 has 0 resurrection shrines/);
  });

  it("refuses a Guild Lord against a wall", () => {
    expect(() =>
      validateMapData({
        ...guildMap,
        objectives: [...guildMap.objectives.slice(0, 3), objective("guild-lord", 1, 50, 20)],
      }),
    ).toThrow(/a body clear of every wall/);
  });

  it("refuses a Guild Lord on a map of any other mode", () => {
    expect(() =>
      validateMapData({
        ...guildMap,
        mode: "priest-annihilation",
      }),
    ).toThrow(/priest-annihilation map has no Guild Lord/);
    expect(() =>
      validateMapData({ ...validMap, objectives: [objective("guild-lord", 0, 50, 50)] }),
    ).toThrow(/annihilation map has no Guild Lord/);
  });
});

describe("guild battle guards (#1223)", () => {
  const guard = (team: number, role: string, x: number, y: number) => ({
    kind: "guard",
    layer: 0,
    team,
    role,
    position: { x, y },
  });
  const guildMap = {
    ...validMap,
    mode: "guild-battle",
    walls: [],
    spawnPoints: [
      { team: 0, layer: 0, position: { x: 20, y: 50 } },
      { team: 1, layer: 0, position: { x: 80, y: 50 } },
    ],
    objectives: [
      { kind: "resurrection-shrine", layer: 0, team: 0, position: { x: 20, y: 80 } },
      { kind: "resurrection-shrine", layer: 0, team: 1, position: { x: 80, y: 20 } },
      { kind: "guild-lord", layer: 0, team: 0, position: { x: 20, y: 20 } },
      { kind: "guild-lord", layer: 0, team: 1, position: { x: 80, y: 80 } },
      { kind: "flag-spawn", layer: 0, team: 0, position: { x: 30, y: 60 } },
      { kind: "flag-spawn", layer: 0, team: 1, position: { x: 70, y: 60 } },
      { kind: "flag-stand", layer: 0, position: { x: 50, y: 70 } },
    ],
  };

  it("accepts any number of guards a team, or none", () => {
    expect(validateMapData(guildMap).objectives).toHaveLength(7);
    const guarded = {
      ...guildMap,
      objectives: [
        ...guildMap.objectives,
        guard(0, "bodyguard", 30, 30),
        guard(0, "knight", 40, 30),
        guard(0, "knight", 30, 40),
        guard(1, "archer", 70, 70),
      ],
    };
    expect(validateMapData(guarded).objectives).toHaveLength(11);
  });

  it("refuses a second bodyguard on one team", () => {
    expect(() =>
      validateMapData({
        ...guildMap,
        objectives: [
          ...guildMap.objectives,
          guard(1, "bodyguard", 70, 70),
          guard(1, "bodyguard", 60, 70),
        ],
      }),
    ).toThrow(/team 1 has 2 bodyguards, at most one/);
  });

  it("refuses a role it does not know", () => {
    expect(() =>
      validateMapData({
        ...guildMap,
        objectives: [...guildMap.objectives, guard(0, "catapult", 30, 30)],
      }),
    ).toThrow();
  });

  it("refuses a guard on a map of any other mode", () => {
    expect(() =>
      validateMapData({ ...validMap, objectives: [guard(0, "knight", 50, 50)] }),
    ).toThrow(/annihilation map has no guard/);
  });
});

describe("relic run maps (#1374)", () => {
  const relicMap = {
    ...validMap,
    mode: "relic-run",
    relicTarget: "altar",
    relicCarry: "own",
    walls: [],
    spawnPoints: [
      { team: 0, layer: 0, position: { x: 20, y: 50 } },
      { team: 1, layer: 0, position: { x: 80, y: 50 } },
    ],
    objectives: [
      { kind: "relic-spawn", layer: 0, team: 0, position: { x: 20, y: 30 } },
      { kind: "relic-spawn", layer: 0, team: 1, position: { x: 80, y: 70 } },
      { kind: "altar", layer: 0, position: { x: 50, y: 50 } },
    ],
  };

  it("accepts one relic spawn per spawning team and one altar", () => {
    expect(validateMapData(relicMap).objectives).toHaveLength(3);
  });

  it("refuses a relic run map with no altar, or two", () => {
    expect(() =>
      validateMapData({
        ...relicMap,
        objectives: relicMap.objectives.filter((candidate) => candidate.kind !== "altar"),
      }),
    ).toThrow(/relic-run map has 0 altars, not one/);
    expect(() =>
      validateMapData({
        ...relicMap,
        objectives: [
          ...relicMap.objectives,
          { kind: "altar", layer: 0, position: { x: 50, y: 70 } },
        ],
      }),
    ).toThrow(/relic-run map has 2 altars, not one/);
  });

  it("refuses a team with no relic spawn", () => {
    expect(() =>
      validateMapData({
        ...relicMap,
        objectives: relicMap.objectives.filter(
          (candidate) => !(candidate.kind === "relic-spawn" && candidate.team === 1),
        ),
      }),
    ).toThrow(/team 1 has 0 relic spawns, not one/);
  });

  it("refuses relics on a map of any other mode", () => {
    expect(() =>
      validateMapData({
        ...validMap,
        objectives: [{ kind: "altar", layer: 0, position: { x: 50, y: 50 } }],
      }),
    ).toThrow(/annihilation map has no altar/);
  });
});

describe("capture points maps (#1378)", () => {
  const point = (x: number, y: number) => ({ kind: "capture-point", layer: 0, position: { x, y } });
  const base = (team: number, x: number) => ({
    kind: "resurrection-shrine",
    layer: 0,
    team,
    position: { x, y: 50 },
  });
  const bases = [base(0, 15), base(1, 85)];
  const captureMap = {
    ...validMap,
    mode: "capture-points",
    walls: [],
    spawnPoints: [
      { team: 0, layer: 0, position: { x: 20, y: 50 } },
      { team: 1, layer: 0, position: { x: 80, y: 50 } },
    ],
    objectives: [point(30, 30), point(50, 50), point(70, 70), ...bases],
  };

  it("accepts one to five capture points", () => {
    expect(validateMapData(captureMap).objectives).toHaveLength(5);
    expect(
      validateMapData({ ...captureMap, objectives: [point(50, 50), ...bases] }).objectives,
    ).toHaveLength(3);
  });

  it("refuses a team with no base shrine (#2845)", () => {
    expect(() =>
      validateMapData({ ...captureMap, objectives: [point(50, 50), base(0, 15)] }),
    ).toThrow(/team 1 has 0 resurrection shrines, not one/);
    expect(() => validateMapData({ ...captureMap, objectives: [point(50, 50)] })).toThrow(
      /team 0 has 0 resurrection shrines, not one/,
    );
  });

  it("refuses a capture points map with none, or eight", () => {
    expect(() => validateMapData({ ...captureMap, objectives: [] })).toThrow(
      /capture-points map has 0 capture points, not 1 to 7/,
    );
    const eight = [20, 30, 40, 50, 60, 70, 80, 90].map((x) => point(x, 30));
    expect(() => validateMapData({ ...captureMap, objectives: eight })).toThrow(
      /capture-points map has 8 capture points, not 1 to 7/,
    );
  });

  it("refuses capture points on a map of any other mode", () => {
    expect(() => validateMapData({ ...validMap, objectives: [point(50, 50)] })).toThrow(
      /annihilation map has no capture point/,
    );
  });
});

describe("king of the hill maps (#1377)", () => {
  const hillMap = {
    ...validMap,
    mode: "king-of-the-hill",
    ghostLevel: 24,
    walls: [],
    spawnPoints: [
      { team: 0, layer: 0, position: { x: 20, y: 50 } },
      { team: 1, layer: 0, position: { x: 80, y: 50 } },
    ],
    objectives: [
      { kind: "ghost-spawn", layer: 0, team: 0, position: { x: 20, y: 30 } },
      { kind: "ghost-spawn", layer: 0, team: 1, position: { x: 80, y: 70 } },
      { kind: "altar", layer: 0, position: { x: 50, y: 50 } },
    ],
  };

  it("accepts one ghost spawn per spawning team and one altar", () => {
    expect(validateMapData(hillMap).objectives).toHaveLength(3);
  });

  it("refuses a team with no ghost spawn", () => {
    expect(() =>
      validateMapData({
        ...hillMap,
        objectives: hillMap.objectives.filter(
          (candidate) => !(candidate.kind === "ghost-spawn" && candidate.team === 1),
        ),
      }),
    ).toThrow(/team 1 has 0 ghost spawns, not one/);
  });

  it("refuses a king of the hill map with no altar", () => {
    expect(() =>
      validateMapData({
        ...hillMap,
        objectives: hillMap.objectives.filter((candidate) => candidate.kind !== "altar"),
      }),
    ).toThrow(/king-of-the-hill map has 0 altars, not one/);
  });

  it("refuses a king of the hill map with no ghost level (#2689)", () => {
    const { ghostLevel: _, ...levelless } = hillMap;
    expect(() => validateMapData(levelless)).toThrow(
      /king-of-the-hill map has ghosts, so a ghostLevel/,
    );
  });
});

describe("ghost maps (#2689)", () => {
  const ghostMap = {
    ...validMap,
    ghostLevel: 20,
    objectives: [{ kind: "ghost-spawn", layer: 0, team: 0, position: { x: 50, y: 50 } }],
  };

  it("accepts one ghost spawn per spawning team on a map of any mode with a ghost level", () => {
    expect(validateMapData(ghostMap).ghostLevel).toBe(20);
  });

  it("refuses a ghost spawn on a map with no ghost level", () => {
    const { ghostLevel: _, ...levelless } = ghostMap;
    expect(() => validateMapData(levelless)).toThrow(/annihilation map has no ghost spawn/);
  });

  it("refuses a ghost level with no ghost spawn, or one Heroes' Ascent has not", () => {
    expect(() => validateMapData({ ...ghostMap, objectives: [] })).toThrow(
      /team 0 has 0 ghost spawns, not one/,
    );
    expect(() => validateMapData({ ...ghostMap, ghostLevel: 22 })).toThrow(/ghostLevel/);
  });

  describe("gates (#2691)", () => {
    const opener = { kind: "plate", plate: { x: 50, y: 50 }, team: null };
    const gate = {
      id: "north",
      wall: { kind: "rect", layer: 0, x: 80, y: 40, width: 8, height: 40 },
      opener,
      blocks: "all",
      look: "door",
    };

    it("rejects a one-way gate whose plate is outside, or with no altar to be inside of", () => {
      const altar = { kind: "altar", layer: 0, position: { x: 50, y: 60 } };
      const oneWay = { ...gate, opener: { ...opener, oneWay: true } };
      const outside = { ...gate, opener: { ...opener, oneWay: true, plate: { x: 150, y: 60 } } };
      expect(() => validateMapData({ ...validMap, gates: [oneWay] })).toThrow(/altar/);
      expect(() => validateMapData({ ...validMap, objectives: [altar], gates: [outside] })).toThrow(
        /altar/,
      );
    });

    it("accepts a neutral gate with its plate clear of every wall", () => {
      expect(validateMapData({ ...validMap, gates: [gate] }).gates).toHaveLength(1);
    });

    it("refuses a plate off the map, and a team that does not spawn", () => {
      expect(() =>
        validateMapData({
          ...validMap,
          gates: [{ ...gate, opener: { ...opener, plate: { x: -5, y: 0 } } }],
        }),
      ).toThrow(/gate north/);
      expect(() =>
        validateMapData({ ...validMap, gates: [{ ...gate, opener: { ...opener, team: 7 } }] }),
      ).toThrow(/gate north/);
    });
  });

  describe("switches (#3025)", () => {
    const door = {
      id: "door",
      wall: { kind: "rect", layer: 0, x: 80, y: 40, width: 8, height: 40 },
      opener: { kind: "switch" },
      blocks: "all",
      look: "door",
    };
    const plated = {
      id: "plated",
      wall: { kind: "rect", layer: 0, x: 120, y: 40, width: 8, height: 40 },
      opener: { kind: "plate", plate: { x: 50, y: 50 }, team: null },
      blocks: "all",
      look: "door",
    };
    const lever = { id: "lever", layer: 0, position: { x: 50, y: 50 }, targets: ["door"] };

    it("accepts a switch that names a switch's gate", () => {
      const map = validateMapData({ ...validMap, gates: [door], switches: [lever] });
      expect(map.switches).toEqual([lever]);
    });

    it("refuses a target that is no gate, and one that is a plate's gate", () => {
      expect(() =>
        validateMapData({
          ...validMap,
          gates: [door],
          switches: [{ ...lever, targets: ["door", "nowhere"] }],
        }),
      ).toThrow(
        /switch lever names nowhere, which is no gate, teleport, switched deck or lever lift/,
      );
      expect(() =>
        validateMapData({
          ...validMap,
          gates: [door, plated],
          switches: [{ ...lever, targets: ["door", "plated"] }],
        }),
      ).toThrow(/switch lever names plated, a plate's gate/);
    });

    it("refuses a switch's gate that no switch names", () => {
      expect(() => validateMapData({ ...validMap, gates: [door] })).toThrow(
        /gate door opens by switch, and no switch names it/,
      );
    });

    it("refuses a switch off its layer's ground, on a missing layer, or twice by id", () => {
      expect(() =>
        validateMapData({
          ...validMap,
          gates: [door],
          switches: [{ ...lever, position: { x: -20, y: 50 } }],
        }),
      ).toThrow(/switch lever needs a body clear/);
      expect(() =>
        validateMapData({ ...validMap, gates: [door], switches: [{ ...lever, layer: 3 }] }),
      ).toThrow(/switches.0.layer/);
      expect(() =>
        validateMapData({ ...validMap, gates: [door], switches: [lever, lever] }),
      ).toThrow(/switch id lever is used twice/);
    });

    it("refuses more than six", () => {
      const many = Array.from({ length: 7 }, (_, at) => ({ ...lever, id: `lever-${String(at)}` }));
      expect(() => validateMapData({ ...validMap, gates: [door], switches: many })).toThrow(
        /switches/,
      );
    });
  });

  describe("teleports (#3030)", () => {
    const teleport = {
      id: "portal",
      from: {
        layer: 0,
        area: {
          kind: "polygon",
          points: [
            { x: 60, y: 60 },
            { x: 80, y: 60 },
            { x: 80, y: 80 },
            { x: 60, y: 80 },
          ],
        },
      },
      to: { layer: 0, position: { x: 30, y: 70 } },
      enabled: true,
    };
    const lever = { id: "lever", layer: 0, position: { x: 50, y: 30 }, targets: ["portal"] };

    it("accepts a portal, and a switch that names it", () => {
      expect(validateMapData({ ...validMap, teleports: [teleport] }).teleports).toEqual([teleport]);
      const off = { ...teleport, enabled: false };
      expect(
        validateMapData({ ...validMap, teleports: [off], switches: [lever] }).teleports,
      ).toEqual([off]);
    });

    it("refuses an exit off its layer's ground, or in a portal's entry", () => {
      expect(() =>
        validateMapData({
          ...validMap,
          teleports: [{ ...teleport, to: { layer: 0, position: { x: -20, y: 70 } } }],
        }),
      ).toThrow(/teleport portal needs its exit clear/);
      expect(() =>
        validateMapData({
          ...validMap,
          teleports: [{ ...teleport, to: { layer: 0, position: { x: 70, y: 70 } } }],
        }),
      ).toThrow(/teleport portal has its exit in a teleport's entry/);
    });

    it("refuses an exit in deep water", () => {
      const pool = {
        id: "pool",
        layer: 0,
        depth: "deep",
        area: { kind: "rect", x: 20, y: 60, width: 20, height: 20 },
      };
      expect(() => validateMapData({ ...validMap, water: [pool], teleports: [teleport] })).toThrow(
        /teleport portal has its exit in deep water/,
      );
    });

    it("refuses a portal that starts off with no switch to turn it on", () => {
      expect(() =>
        validateMapData({ ...validMap, teleports: [{ ...teleport, enabled: false }] }),
      ).toThrow(/teleport portal starts off, and no switch names it/);
    });

    it("refuses an id a gate or another portal holds", () => {
      const door = {
        id: "portal",
        wall: { kind: "rect", layer: 0, x: 80, y: 20, width: 8, height: 20 },
        opener: { kind: "switch" },
        blocks: "all",
        look: "door",
      };
      expect(() =>
        validateMapData({ ...validMap, gates: [door], teleports: [teleport], switches: [lever] }),
      ).toThrow(/teleport id portal is used twice/);
      expect(() => validateMapData({ ...validMap, teleports: [teleport, teleport] })).toThrow(
        /teleport id portal is used twice/,
      );
    });

    it("counts a switched portal against the gates' eight", () => {
      const gates = Array.from({ length: 8 }, (_, at) => ({
        id: `gate-${String(at)}`,
        wall: { kind: "rect", layer: 0, x: 90, y: 5 + at * 11, width: 4, height: 8 },
        opener: { kind: "plate", plate: { x: 50, y: 50 }, team: null },
        blocks: "all",
        look: "door",
      }));
      expect(validateMapData({ ...validMap, gates, teleports: [teleport] }).gates).toHaveLength(8);
      expect(() =>
        validateMapData({ ...validMap, gates, teleports: [teleport], switches: [lever] }),
      ).toThrow(/9 gates, breakables, switched teleports, switched decks and lifts, more than 8/);
    });
  });

  describe("barriers and breakable walls (#3031)", () => {
    const barrier = {
      id: "shimmer",
      wall: { kind: "rect", layer: 0, x: 80, y: 40, width: 8, height: 40 },
      opener: { kind: "plate", plate: { x: 50, y: 50 }, team: null },
      blocks: "bodies-and-shots",
      look: "door",
    };
    const crack = {
      id: "crack",
      wall: { kind: "rect", layer: 0, x: 120, y: 40, width: 8, height: 40 },
      health: 800,
    };

    it("accepts a barrier gate and a breakable wall", () => {
      const map = validateMapData({ ...validMap, gates: [barrier], breakables: [crack] });
      expect(map.gates[0]?.blocks).toBe("bodies-and-shots");
      expect(map.breakables).toEqual([crack]);
    });

    it("refuses a gate that says not what it blocks", () => {
      const { blocks: _, ...silent } = barrier;
      expect(() => validateMapData({ ...validMap, gates: [silent] })).toThrow(/blocks/);
    });

    it("refuses health outside 100 to 5000, and an id used twice", () => {
      expect(() =>
        validateMapData({ ...validMap, breakables: [{ ...crack, health: 99 }] }),
      ).toThrow(/health/);
      // A target (#4527) falls to one shot; it still has some.
      expect(() =>
        validateMapData({ ...validMap, breakables: [{ ...crack, health: 1, target: true }] }),
      ).not.toThrow();
      expect(() =>
        validateMapData({ ...validMap, breakables: [{ ...crack, health: 0, target: true }] }),
      ).toThrow(/health/);
      expect(() =>
        validateMapData({ ...validMap, breakables: [{ ...crack, health: 5001 }] }),
      ).toThrow(/health/);
      expect(() => validateMapData({ ...validMap, breakables: [crack, crack] })).toThrow(
        /breakable id crack is used twice/,
      );
    });

    it("opens a gate on a breakable the map has, and on no other (#4527)", () => {
      const felled = {
        ...barrier,
        id: "bridge",
        opener: { kind: "breakable", breakable: "crack" },
      };
      expect(() =>
        validateMapData({ ...validMap, gates: [felled], breakables: [crack] }),
      ).not.toThrow();
      expect(() => validateMapData({ ...validMap, gates: [felled] })).toThrow(
        /gate bridge opens on breakable crack, which the map has not/,
      );
    });

    it("opens a gate on two or more statues, each named once, and a breakable on none (#4581)", () => {
      const east = { ...crack, id: "east", statue: true };
      const west = {
        ...crack,
        id: "west",
        statue: true,
        wall: { kind: "rect", layer: 0, x: 140, y: 40, width: 8, height: 40 },
      };
      const struck = {
        ...barrier,
        id: "vault",
        opener: { kind: "statues", statues: ["east", "west"], withinSeconds: 3 },
      };
      expect(() =>
        validateMapData({ ...validMap, gates: [struck], breakables: [east, west] }),
      ).not.toThrow();
      expect(() =>
        validateMapData({
          ...validMap,
          gates: [struck],
          breakables: [east, { ...west, statue: undefined }],
        }),
      ).toThrow(/gate vault opens on statue west, which the map has not/);
      const twice = { ...struck, opener: { ...struck.opener, statues: ["east", "east"] } };
      expect(() =>
        validateMapData({ ...validMap, gates: [twice], breakables: [east, west] }),
      ).toThrow(/names twice/);
      const alone = { ...struck, opener: { ...struck.opener, statues: ["east"] } };
      expect(() => validateMapData({ ...validMap, gates: [alone], breakables: [east] })).toThrow();
      const felled = { ...barrier, id: "bridge", opener: { kind: "breakable", breakable: "east" } };
      expect(() => validateMapData({ ...validMap, gates: [felled], breakables: [east] })).toThrow(
        /gate bridge opens on breakable east, which the map has not, or is a statue/,
      );
      expect(() =>
        validateMapData({ ...validMap, breakables: [{ ...east, target: true }] }),
      ).toThrow(/a target or a statue, not both/);
    });

    it("takes a hidden switch (#4581)", () => {
      const lever = {
        id: "lever",
        layer: 0,
        position: { x: 30, y: 60 },
        targets: ["door"],
        hidden: true,
      };
      const door = { ...barrier, id: "door", opener: { kind: "switch" } };
      expect(
        validateMapData({ ...validMap, gates: [door], switches: [lever] }).switches?.[0]?.hidden,
      ).toBe(true);
    });

    it("refuses one over a switch or a plate", () => {
      const lever = { id: "lever", layer: 0, position: { x: 124, y: 60 }, targets: ["door"] };
      const door = { ...barrier, id: "door", opener: { kind: "switch" } };
      expect(() =>
        validateMapData({ ...validMap, gates: [door], switches: [lever], breakables: [crack] }),
      ).toThrow(/breakable crack covers switch lever/);
      const plated = { ...barrier, opener: { ...barrier.opener, plate: { x: 135, y: 60 } } };
      expect(() => validateMapData({ ...validMap, gates: [plated], breakables: [crack] })).toThrow(
        /breakable crack covers gate shimmer's plate/,
      );
    });

    it("counts each breakable against the gates' eight", () => {
      const gates = Array.from({ length: 7 }, (_, at) => ({
        ...barrier,
        id: `gate-${String(at)}`,
        wall: { kind: "rect", layer: 0, x: 90, y: 5 + at * 11, width: 4, height: 8 },
      }));
      expect(validateMapData({ ...validMap, gates, breakables: [crack] }).gates).toHaveLength(7);
      expect(() =>
        validateMapData({
          ...validMap,
          gates,
          breakables: [crack, { ...crack, id: "crack-2" }],
        }),
      ).toThrow(/9 gates, breakables, switched teleports, switched decks and lifts, more than 8/);
    });
  });
});

describe("layers, decks and transitions (#2826, ADR-0051)", () => {
  const ramp = (from: number, to: number, x = 350) => ({
    id: `ramp-${String(from)}-${String(x)}`,
    from,
    to,
    area: { kind: "rect", x, y: 300, width: 170, height: 200 },
    uphill: "e",
    look: "ramp",
    lift: null,
  });
  const deck = (id: string, layer: number) => ({
    id,
    layer,
    footprint: { kind: "rect", x: 500, y: 300, width: 600, height: 200 },
    look: "platform",
    switched: null,
  });
  const accepts = (overrides: object): void => {
    expect(() => validateMapData({ ...layerTest, ...overrides })).not.toThrow();
  };
  const refuses = (overrides: object, message: RegExp): void => {
    expect(() => validateMapData({ ...layerTest, ...overrides })).toThrow(message);
  };
  const spawnAt = (layer: number, x: number, y: number) => [
    ...layerTest.spawnPoints,
    { team: 0, layer, position: { x, y } },
  ];

  it("validates the test map, which is out of the rotation", () => {
    expect(validateMapData(layerTest).layers).toBe(2);
    expect(validateMapData(layerTest).decks).toHaveLength(1);
  });

  it("requires every new field", () => {
    const { layers: _layers, ...noLayers } = layerTest;
    expect(() => validateMapData(noLayers)).toThrow(/layers/);
    const [first, ...rest] = layerTest.spawnPoints;
    const { layer: _layer, ...unlayered } = first ?? { layer: 0 };
    refuses({ spawnPoints: [unlayered, ...rest] }, /spawnPoints\.0\.layer/);
    const { groundLayer: _ground, ...noGround } = layerTest;
    expect(() => validateMapData(noGround)).toThrow(/groundLayer/);
    const { biome: _biome, ...noBiome } = layerTest;
    expect(() => validateMapData(noBiome)).toThrow(/biome/);
    refuses({ biome: "tundra" }, /biome/);
    accepts({ biome: "desert" });
    const [ramp0, ...ramps] = layerTest.transitions;
    const { uphill: _uphill, ...noUphill } = ramp0 ?? { uphill: "e" };
    refuses({ transitions: [noUphill, ...ramps] }, /transitions\.0\.uphill/);
  });

  it("requires a deck's and a transition's look (#3067)", () => {
    const [bridge] = layerTest.decks;
    const { look: _deckLook, ...plainDeck } = bridge ?? { look: "platform" };
    refuses({ decks: [plainDeck] }, /decks\.0\.look/);
    const [ramp0, ...ramps] = layerTest.transitions;
    const { look: _rampLook, ...plainRamp } = ramp0 ?? { look: "ramp" };
    refuses({ transitions: [plainRamp, ...ramps] }, /transitions\.0\.look/);
    refuses({ transitions: [{ ...ramp0, look: "slide" }, ...ramps] }, /transitions\.0\.look/);
  });

  it("refuses a tower too big to rush, a ladder wide enough for two, a wall-walk over no wall (#3067)", () => {
    const [bridge] = layerTest.decks;
    refuses({ decks: [{ ...bridge, look: "tower" }] }, /decks\.0\.footprint: tower bridge is 600/);
    const [ramp0, ...ramps] = layerTest.transitions;
    refuses(
      { transitions: [{ ...ramp0, look: "ladder" }, ...ramps] },
      /transitions\.0\.area: ladder 0 is 200\.0 wide/,
    );
    refuses(
      { decks: [{ ...bridge, look: "wall-walk" }] },
      /decks\.0\.footprint: wall-walk bridge does not lie over walls on layer 0/,
    );
    // A wall-walk may stand out past its wall by 8, here over the ramps' heads.
    const wallUnder = { kind: "rect", layer: 0, x: 524, y: 300, width: 552, height: 200 };
    const walk = { kind: "rect", x: 516, y: 300, width: 568, height: 200 };
    accepts({
      walls: [...layerTest.walls, wallUnder],
      decks: [{ ...bridge, footprint: walk, look: "wall-walk" }],
    });
    refuses(
      {
        walls: [...layerTest.walls, wallUnder],
        decks: [{ ...bridge, footprint: { ...walk, x: 510, width: 580 }, look: "wall-walk" }],
      },
      /wall-walk bridge does not lie over walls/,
    );
  });

  it("takes a drop-off on a raised edge onto standable ground, and no other (#3069)", () => {
    // The bridge's north edge, y 300, well clear of the ramps at its ends.
    const north = { layer: 1, from: { x: 600, y: 300 }, to: { x: 760, y: 300 } };
    accepts({ dropOffs: [north] });
    accepts({ dropOffs: [{ ...north, from: north.to, to: north.from }] });
    refuses({ dropOffs: [{ ...north, layer: 0 }] }, /dropOffs\.0: drop-off 0 is not a stretch/);
    refuses(
      { dropOffs: [{ ...north, from: { x: 600, y: 400 }, to: { x: 760, y: 400 } }] },
      /dropOffs\.0: drop-off 0 is not on layer 1's edge/,
    );
    const wallBelow = { kind: "rect", layer: 0, x: 640, y: 270, width: 40, height: 29 };
    refuses(
      { walls: [...layerTest.walls, wallBelow], dropOffs: [north] },
      /drop-off 0 lands where a body cannot stand on layer 0/,
    );
    const pool = (depth: string) => ({
      id: "moat",
      layer: 0,
      depth,
      area: { kind: "rect", x: 560, y: 200, width: 240, height: 98 },
    });
    accepts({ water: [pool("shallow")], dropOffs: [north] });
    refuses(
      { water: [pool("deep")], dropOffs: [north] },
      /drop-off 0 lands where a body cannot stand on layer 0/,
    );
    refuses({ dropOffs: Array.from({ length: 17 }, () => north) }, /dropOffs/);
    refuses({ dropOffs: undefined }, /dropOffs/);
  });

  it("lets a wall-walk span a stone gate below it, never an energy barrier or a gap (#3104)", () => {
    const [bridge] = layerTest.decks;
    const walk = { kind: "rect", x: 516, y: 300, width: 568, height: 200 };
    const westWall = { kind: "rect", layer: 0, x: 524, y: 300, width: 176, height: 200 };
    const eastWall = { kind: "rect", layer: 0, x: 900, y: 300, width: 176, height: 200 };
    const gate = {
      id: "gatehouse",
      wall: { kind: "rect", layer: 0, x: 700, y: 300, width: 200, height: 200 },
      opener: { kind: "plate", plate: { x: 450, y: 400 }, team: null },
      blocks: "all",
      look: "portcullis",
    };
    const walls = [...layerTest.walls, westWall, eastWall];
    const decks = [{ ...bridge, footprint: walk, look: "wall-walk" }];
    accepts({ walls, decks, gates: [gate] });
    refuses(
      { walls, decks, gates: [{ ...gate, blocks: "bodies-and-shots" }] },
      /wall-walk bridge does not lie over walls on layer 0, energy barrier gatehouse is no floor/,
    );
    refuses({ walls, decks }, /wall-walk bridge does not lie over walls on layer 0$/m);
    // A gate on another layer is no floor for this walk.
    refuses(
      { walls, decks, gates: [{ ...gate, wall: { ...gate.wall, layer: 1 } }] },
      /wall-walk bridge does not lie over walls on layer 0/,
    );
  });

  it("refuses a plinth too big or too high, a pier over no water (#3078)", () => {
    const [bridge] = layerTest.decks;
    refuses(
      { decks: [{ ...bridge, look: "plinth" }] },
      /decks\.0\.footprint: plinth bridge is 600/,
    );
    const base = { kind: "rect", x: 500, y: 300, width: 200, height: 200 };
    const onPlinth = [
      ...layerTest.spawnPoints.slice(0, 3),
      { team: 1, layer: 1, position: { x: 650, y: 400 } },
    ];
    accepts({ decks: [{ ...bridge, footprint: base, look: "plinth" }], spawnPoints: onPlinth });
    refuses(
      {
        layers: 3,
        decks: [{ ...bridge, layer: 2, footprint: base, look: "plinth" }],
        transitions: [ramp(1, 2)],
      },
      /decks\.0\.layer: plinth bridge is on layer 2, not one step above the ground/,
    );
    refuses(
      { decks: [{ ...bridge, look: "pier" }] },
      /decks\.0\.footprint: pier bridge stands over no water/,
    );
    const harbour = {
      id: "harbour",
      layer: 0,
      depth: "deep",
      area: { kind: "rect", x: 700, y: 520, width: 200, height: 100 },
    };
    refuses(
      { decks: [{ ...bridge, look: "pier" }], water: [harbour] },
      /pier bridge stands over no water/,
    );
    accepts({
      decks: [{ ...bridge, look: "pier" }],
      water: [{ ...harbour, area: { ...harbour.area, y: 400 } }],
    });
  });

  it("validates the structures test map, every look on it once (#3067) and its drop-offs (#3069)", () => {
    const map = validateMapData(structures);
    expect(new Set(map.decks.map(({ look }) => look))).toEqual(new Set(DECK_LOOKS));
    expect(new Set(map.transitions.map(({ look }) => look))).toEqual(new Set(TRANSITION_LOOKS));
    expect(map.dropOffs).toHaveLength(2);
  });

  it("refuses a layer outside the map's, naming the field", () => {
    refuses({ spawnPoints: spawnAt(2, 600, 400) }, /spawnPoints\.4\.layer: layer 2/);
    refuses(
      { walls: [{ kind: "rect", layer: 2, x: 780, y: 120, width: 40, height: 40 }] },
      /walls\.0\.layer: layer 2/,
    );
    refuses(
      { objectives: [], mode: "annihilation", decks: [deck("a", 2)] },
      /decks\.0\.layer: layer 2/,
    );
    refuses(
      { transitions: [...layerTest.transitions, ramp(2, 3)] },
      /transitions\.2\.from: layer 2/,
    );
    refuses({ transitions: [...layerTest.transitions, ramp(1, 2)] }, /transitions\.2\.to: layer 2/);
  });

  it("refuses a transition that does not go one layer up", () => {
    refuses(
      { transitions: [...layerTest.transitions, ramp(1, 0)] },
      /transitions\.2\.to: .*not one above/,
    );
    refuses(
      { layers: 3, transitions: [...layerTest.transitions, ramp(0, 2)] },
      /transitions\.2\.to: .*not one above/,
    );
  });

  it("refuses a deck outside the map, naming decks", () => {
    refuses(
      {
        decks: [
          {
            id: "bridge",
            layer: 1,
            footprint: { kind: "rect", x: 500, y: 300, width: 1200, height: 200 },
            look: "platform",
            switched: null,
          },
        ],
      },
      /decks\.0\.footprint: .*outside the map/,
    );
  });

  it("refuses a transition outside the map", () => {
    refuses(
      { transitions: [...layerTest.transitions, ramp(0, 1, 1500)] },
      /transitions\.2\.area: .*outside the map/,
    );
  });

  it("refuses a ramp too short uphill for a route over it, and keeps one long enough (#2995)", () => {
    const [, far] = layerTest.transitions;
    const uphillBy = (width: number) => ({
      transitions: [
        {
          id: "ramp-new-1",
          from: 0,
          to: 1,
          area: { kind: "rect", x: 520 - width, y: 300, width, height: 200 },
          uphill: "e",
          look: "ramp",
          lift: null,
        },
        ...(far === undefined ? [] : [far]),
      ],
    });
    refuses(uphillBy(100), /transitions\.0: transition 0 is 100\.0 long uphill/);
    accepts(uphillBy(140));
  });

  it("refuses a transition from a deck that touches none", () => {
    refuses(
      {
        layers: 3,
        decks: [...layerTest.decks, deck("upper", 2)],
        transitions: [
          ...layerTest.transitions,
          {
            id: "ramp-new-2",
            from: 1,
            to: 2,
            area: { kind: "rect", x: 100, y: 100, width: 50, height: 50 },
            uphill: "n",
            look: "ramp",
            lift: null,
          },
        ],
      },
      /transitions\.2\.from: transition 2 touches no deck on layer 1/,
    );
  });

  describe("walls inside a ramp (#3665)", () => {
    // ramp-1 climbs east from layer 0 to the bridge on 1, over x 350-520, y 300-500.
    const across = (x: number, layer: number) => ({
      kind: "rect",
      layer,
      x,
      y: 300,
      width: 14,
      height: 200,
    });
    const gate = (x: number) => ({
      id: "door",
      wall: across(x, 1),
      opener: { kind: "plate", plate: { x: 650, y: 330 }, team: null },
      blocks: "bodies-and-shots",
      look: "door",
    });

    it("refuses a gate inside a ramp on its upper layer", () => {
      refuses(
        { gates: [gate(430)] },
        /gates\.0\.wall: layer-test: gate door stands inside transition ramp-1 on its layer 1/,
      );
    });

    it("refuses a plain wall inside a ramp on its lower layer", () => {
      refuses(
        {
          walls: [
            ...layerTest.walls,
            { kind: "rect", layer: 0, x: 400, y: 380, width: 40, height: 40 },
          ],
        },
        /walls\.2: layer-test: wall 2 stands inside transition ramp-1 on its layer 0/,
      );
    });

    it("refuses a breakable inside a ramp", () => {
      refuses(
        { breakables: [{ id: "crack", wall: across(450, 0), health: 800 }] },
        /breakables\.0\.wall: layer-test: breakable crack stands inside transition ramp-1/,
      );
    });

    it("accepts a gate across the ramp's top edge", () => {
      accepts({ gates: [gate(520)] });
    });

    it("accepts walls along the ramp's long edges", () => {
      accepts({
        walls: [
          ...layerTest.walls,
          { kind: "rect", layer: 0, x: 350, y: 280, width: 170, height: 20 },
          { kind: "rect", layer: 0, x: 350, y: 500, width: 170, height: 20 },
        ],
      });
    });

    it("accepts a wall under a ramp on a layer it does not join", () => {
      accepts({
        layers: 3,
        decks: [
          ...layerTest.decks,
          {
            ...deck("top", 2),
            footprint: { kind: "rect", x: 700, y: 300, width: 200, height: 200 },
          },
        ],
        transitions: [...layerTest.transitions, ramp(1, 2, 530)],
        walls: [
          ...layerTest.walls,
          { kind: "rect", layer: 0, x: 600, y: 380, width: 40, height: 40 },
        ],
      });
    });
  });

  it("refuses a deck on the ground, a duplicate id, and a deck no transition reaches", () => {
    refuses({ decks: [...layerTest.decks, deck("ground", 0)] }, /decks\.1\.layer: deck ground/);
    refuses({ decks: [...layerTest.decks, deck("bridge", 1)] }, /decks\.1\.id: deck id bridge/);
    refuses({ transitions: [] }, /decks\.0: deck bridge has no transition/);
    refuses(
      {
        transitions: [
          {
            id: "ramp-new-3",
            from: 0,
            to: 1,
            area: { kind: "rect", x: 10, y: 10, width: 50, height: 50 },
            uphill: "e",
            look: "ramp",
            lift: null,
          },
        ],
      },
      /decks\.0: deck bridge has no transition/,
    );
  });

  it("refuses a layer above the ground with no deck", () => {
    refuses(
      { decks: [], spawnPoints: layerTest.spawnPoints.slice(0, 2) },
      /layers: layer 1 has no deck/,
    );
  });

  it("refuses a spawn off its layer's walkable area or on its walls", () => {
    refuses({ spawnPoints: spawnAt(1, 200, 100) }, /spawnPoints\.4: spawn 4 must be/);
    refuses({ spawnPoints: spawnAt(1, 800, 400) }, /spawnPoints\.4: spawn 4 must be/);
    refuses({ spawnPoints: spawnAt(1, 700, 301) }, /spawnPoints\.4: spawn 4 must be/);
  });

  it("walks a body across where a ramp meets the deck", () => {
    accepts({ spawnPoints: spawnAt(1, 510, 400) });
  });

  it("refuses an objective or a plate that does not stand clear on its own layer", () => {
    const capture = (layer: number, x: number, y: number) => ({
      mode: "capture-points",
      spawnPoints: layerTest.spawnPoints,
      objectives: [
        { kind: "capture-point", layer, position: { x, y } },
        { kind: "resurrection-shrine", layer: 0, team: 0, position: { x: 200, y: 200 } },
        { kind: "resurrection-shrine", layer: 0, team: 1, position: { x: 1400, y: 200 } },
      ],
    });
    accepts(capture(1, 600, 400));
    refuses(capture(1, 200, 100), /objectives\.0: objective 0 must be/);
    refuses(capture(1, 800, 400), /objectives\.0: objective 0 must be/);
    const plate = (layer: number, x: number, y: number) => ({
      gates: [
        {
          id: "g",
          opener: { kind: "plate", plate: { x, y }, team: null },
          blocks: "all",
          look: "door",
          wall: { kind: "rect", layer, x: 950, y: 320, width: 20, height: 20 },
        },
      ],
    });
    accepts(plate(1, 600, 400));
    refuses(plate(1, 200, 100), /gates\.0: gate g/);
    refuses(plate(1, 800, 400), /gates\.0: gate g/);
  });

  it("reads only a position's own layer for clearance", () => {
    // Layer 1's wall stands at (800, 420): on the ground the spot is clear.
    accepts({ spawnPoints: spawnAt(0, 800, 420) });
    accepts({
      walls: [
        { kind: "rect", layer: 0, x: 780, y: 400, width: 40, height: 40 },
        { kind: "rect", layer: 1, x: 780, y: 400, width: 40, height: 40 },
      ],
      spawnPoints: layerTest.spawnPoints,
    });
    refuses({ spawnPoints: spawnAt(1, 782, 420) }, /spawnPoints\.4/);
  });
});

describe("lighting (#2986, ADR-0052)", () => {
  const ambient = { colour: 0x8090a0, intensity: 0.8 };
  const light = {
    id: "torch",
    position: { x: 10, y: 10 },
    layer: 0,
    radius: 30,
    colour: 0xffaa55,
    intensity: 1,
    flicker: 0.3,
  };
  const lighting = {
    ambient,
    indoorAmbient: ambient,
    indoor: [{ layer: 0, footprint: { kind: "rect", x: 0, y: 0, width: 20, height: 20 } }],
    sun: { elevationDeg: 45, colour: 0xfff0d0, intensity: 0.5 },
    lights: [light],
  };
  const accepts = (value: unknown): boolean =>
    mapDataSchema.safeParse({ ...validMap, lighting: value }).success;
  const withLights = (lights: unknown[]): boolean => accepts({ ...lighting, lights });

  it("is optional", () => {
    expect(mapDataSchema.safeParse(validMap).success).toBe(true);
  });

  it("accepts a whole lighting, and one with no sun", () => {
    expect(accepts(lighting)).toBe(true);
    expect(accepts({ ...lighting, sun: undefined })).toBe(true);
  });

  it("refuses a light off the map, or on a layer it does not have", () => {
    expect(withLights([{ ...light, position: { x: 101, y: 10 } }])).toBe(false);
    expect(withLights([{ ...light, position: { x: 10, y: -1 } }])).toBe(false);
    expect(withLights([{ ...light, layer: 1 }])).toBe(false);
  });

  it("refuses a radius of zero, a flicker over 1 and a colour out of range", () => {
    expect(withLights([{ ...light, radius: 0 }])).toBe(false);
    expect(withLights([{ ...light, flicker: 1.1 }])).toBe(false);
    expect(withLights([{ ...light, colour: 0x1000000 }])).toBe(false);
  });

  it("refuses two lights with one id", () => {
    expect(withLights([light, light])).toBe(false);
  });

  it("refuses an indoor shape with no layer, or on a layer the map does not have (#4721)", () => {
    const [room] = lighting.indoor;
    expect(accepts({ ...lighting, indoor: [room?.footprint] })).toBe(false);
    expect(accepts({ ...lighting, indoor: [{ ...room, layer: 1 }] })).toBe(false);
  });

  it("refuses an indoor shape over a deck of its own layer, not of another (#4721)", () => {
    const over = (layer: number): boolean =>
      mapDataSchema.safeParse({
        ...layerTest,
        lighting: {
          ...lighting,
          indoor: [{ layer, footprint: { kind: "rect", x: 600, y: 350, width: 100, height: 100 } }],
        },
      }).success;
    expect(over(0)).toBe(true);
    expect(over(1)).toBe(false);
  });

  it("holds at most MAX_MAP_LIGHTS, and names the limit when over (#4374)", () => {
    const many = (count: number): unknown[] =>
      Array.from({ length: count }, (_, index) => ({ ...light, id: `torch-${String(index)}` }));
    expect(MAX_MAP_LIGHTS).toBe(24);
    expect(MAX_MAP_LIGHTS).toBeLessThan(MAX_LIGHTS);
    expect(withLights(many(MAX_MAP_LIGHTS))).toBe(true);
    expect(() =>
      validateMapData({ ...validMap, lighting: { ...lighting, lights: many(MAX_MAP_LIGHTS + 1) } }),
    ).toThrow(String(MAX_MAP_LIGHTS));
  });
});

describe("atmosphere (#3032)", () => {
  const bank = { layer: 0, area: { kind: "rect", x: 10, y: 10, width: 40, height: 30 } };
  const plume = { id: "vent", layer: 0, position: { x: 50, y: 50 }, kind: "steam" };
  const atmosphere = {
    fog: [bank],
    plumes: [plume],
    shafts: [],
    weather: { kind: "rain", intensity: 0.5 },
  };
  const accepts = (value: unknown): boolean =>
    mapDataSchema.safeParse({ ...validMap, atmosphere: value }).success;

  it("is optional, and may be empty", () => {
    expect(mapDataSchema.safeParse(validMap).success).toBe(true);
    expect(accepts({ fog: [], plumes: [], shafts: [], weather: null })).toBe(true);
    expect(accepts(atmosphere)).toBe(true);
  });

  it("refuses a fog bank or a plume on a layer the map does not have", () => {
    expect(accepts({ ...atmosphere, fog: [{ ...bank, layer: 1 }] })).toBe(false);
    expect(accepts({ ...atmosphere, plumes: [{ ...plume, layer: 1 }] })).toBe(false);
  });

  it("refuses a fog bank or a plume off the map", () => {
    const area = { kind: "rect", x: 80, y: 10, width: 40, height: 30 };
    expect(accepts({ ...atmosphere, fog: [{ ...bank, area }] })).toBe(false);
    expect(accepts({ ...atmosphere, plumes: [{ ...plume, position: { x: 101, y: 5 } }] })).toBe(
      false,
    );
  });

  it("refuses two plumes with one id, and an unknown kind", () => {
    expect(accepts({ ...atmosphere, plumes: [plume, plume] })).toBe(false);
    expect(accepts({ ...atmosphere, plumes: [{ ...plume, kind: "ash" }] })).toBe(false);
  });

  it("refuses an intensity outside 0 to 1", () => {
    expect(accepts({ ...atmosphere, weather: { kind: "snow", intensity: 1.1 } })).toBe(false);
    expect(accepts({ ...atmosphere, weather: { kind: "snow", intensity: -0.1 } })).toBe(false);
  });

  it(`holds at most ${String(MAX_FOG_BANKS)} fog banks and ${String(MAX_PLUMES)} plumes`, () => {
    const plumes = (count: number): unknown[] =>
      Array.from({ length: count }, (_, index) => ({ ...plume, id: `vent-${String(index)}` }));
    expect(accepts({ ...atmosphere, fog: Array(MAX_FOG_BANKS).fill(bank) })).toBe(true);
    expect(accepts({ ...atmosphere, fog: Array(MAX_FOG_BANKS + 1).fill(bank) })).toBe(false);
    expect(accepts({ ...atmosphere, plumes: plumes(MAX_PLUMES) })).toBe(true);
    expect(accepts({ ...atmosphere, plumes: plumes(MAX_PLUMES + 1) })).toBe(false);
  });
});

describe("the Ascent's acts (#3589)", () => {
  const bank = { layer: 0, area: { kind: "rect", x: 10, y: 10, width: 40, height: 30 } };
  const shaft = { id: "shaft", layer: 0, position: { x: 50, y: 50 }, radius: 20 };
  const weather = (kind: string) => ({ kind, intensity: 0.5 });
  const accepts = (ascentAct: unknown, atmosphere?: unknown): boolean =>
    mapDataSchema.safeParse({
      ...validMap,
      ascentAct,
      ...(atmosphere === undefined ? {} : { atmosphere }),
    }).success;
  const air = (fog: unknown[], shafts: unknown[], kind: string | null) => ({
    fog,
    plumes: [],
    shafts,
    weather: kind === null ? null : weather(kind),
  });

  it("is required, an act or null", () => {
    const { ascentAct: _, ...without } = validMap;
    expect(mapDataSchema.safeParse(without).success).toBe(false);
    expect(accepts("purgatory")).toBe(false);
    for (const act of [null, "volcanic", "underworld", "heavenly"]) {
      expect(accepts(act), String(act)).toBe(true);
    }
  });

  it("asks a volcanic map with an atmosphere for embers", () => {
    expect(accepts("volcanic", air([], [], "embers"))).toBe(true);
    expect(accepts("volcanic", air([], [], null))).toBe(false);
    expect(accepts("volcanic", air([], [], "rain"))).toBe(false);
  });

  it("asks an underworld map for fog, and no weather but rain", () => {
    expect(accepts("underworld", air([bank], [], null))).toBe(true);
    expect(accepts("underworld", air([bank], [], "rain"))).toBe(true);
    expect(accepts("underworld", air([], [], null))).toBe(false);
    expect(accepts("underworld", air([bank], [], "snow"))).toBe(false);
    expect(accepts("underworld", air([bank], [], "embers"))).toBe(false);
  });

  it("asks a heavenly map for motes and a shaft", () => {
    expect(accepts("heavenly", air([], [shaft], "motes"))).toBe(true);
    expect(accepts("heavenly", air([], [], "motes"))).toBe(false);
    expect(accepts("heavenly", air([], [shaft], null))).toBe(false);
  });

  it("keeps embers, motes and shafts to the act that asks for them", () => {
    expect(accepts(null, air([], [], "snow"))).toBe(true);
    expect(accepts(null, air([], [], "embers"))).toBe(false);
    expect(accepts(null, air([], [], "motes"))).toBe(false);
    expect(accepts(null, air([], [shaft], null))).toBe(false);
    expect(accepts("underworld", air([bank], [shaft], null))).toBe(false);
  });

  it(`refuses a shaft off the map or on a layer it lacks, two with one id, and more than ${String(MAX_SHAFTS)}`, () => {
    const heaven = (shafts: unknown[]) => accepts("heavenly", air([], shafts, "motes"));
    const shafts = (count: number): unknown[] =>
      Array.from({ length: count }, (_, index) => ({ ...shaft, id: `shaft-${String(index)}` }));
    expect(heaven([{ ...shaft, position: { x: 101, y: 5 } }])).toBe(false);
    expect(heaven([{ ...shaft, layer: 1 }])).toBe(false);
    expect(heaven([{ ...shaft, radius: 0 }])).toBe(false);
    expect(heaven([shaft, shaft])).toBe(false);
    expect(heaven(shafts(MAX_SHAFTS))).toBe(true);
    expect(heaven(shafts(MAX_SHAFTS + 1))).toBe(false);
  });

  it("asks nothing of a map without an atmosphere", () => {
    expect(accepts("heavenly")).toBe(true);
    expect(accepts("volcanic")).toBe(true);
  });
});

describe("paving (#3210)", () => {
  const road = (overrides: object = {}) => ({
    id: "road",
    layer: 0,
    look: "cobbles",
    area: { kind: "rect", x: 10, y: 40, width: 80, height: 20 },
    ...overrides,
  });
  const accepts = (paving: unknown[]): void => {
    expect(() => validateMapData({ ...validMap, paving })).not.toThrow();
  };
  const refuses = (paving: unknown[], message: RegExp): void => {
    expect(() => validateMapData({ ...validMap, paving })).toThrow(message);
  };

  it("is optional, and may be cobbles, flagstones, dirt or lava, a rectangle or a polygon", () => {
    expect(validateMapData(validMap).paving).toBeUndefined();
    const square = {
      kind: "polygon",
      points: [
        { x: 20, y: 20 },
        { x: 60, y: 20 },
        { x: 50, y: 70 },
      ],
    };
    accepts([
      road(),
      road({ id: "square", look: "flagstones", area: square }),
      road({ id: "track", look: "dirt" }),
      road({ id: "stream", look: "lava" }),
    ]);
  });

  it("refuses an unknown look, a layer the map has not, and an area off the map", () => {
    refuses([road({ look: "marble" })], /paving\.0\.look/);
    refuses([road({ layer: 1 })], /paving\.0\.layer: layer 1/);
    refuses(
      [road({ area: { kind: "rect", x: 80, y: 40, width: 40, height: 20 } })],
      /paving\.0\.area: paving road is outside the map/,
    );
  });

  it("refuses a used id", () => {
    refuses([road(), road({ look: "dirt" })], /paving\.1\.id: paving id road is used twice/);
  });

  it(`holds at most ${String(MAX_PAVING)} pavings`, () => {
    const pavings = (count: number): unknown[] =>
      Array.from({ length: count }, (_, at) => road({ id: `road-${String(at)}` }));
    accepts(pavings(MAX_PAVING));
    refuses(pavings(MAX_PAVING + 1), /paving: /);
  });
});

describe("decor (#4013)", () => {
  const room = {
    ...validMap,
    width: 2000,
    height: 2000,
    walls: [
      ...validMap.walls,
      { kind: "rect", layer: 0, x: 1400, y: 1400, width: 200, height: 200 },
    ],
    water: [
      {
        id: "pond",
        layer: 0,
        depth: "deep",
        area: { kind: "rect", x: 400, y: 1400, width: 200, height: 200 },
      },
    ],
  };
  const prop = (overrides: object = {}) => ({
    id: "crates",
    kind: "crates",
    at: { x: 1000, y: 1000 },
    layer: 0,
    rotation: 0,
    scale: 1,
    variant: 0,
    ...overrides,
  });
  const brazierLight = {
    id: "brazier-a",
    position: { x: 1030, y: 1000 },
    layer: 0,
    radius: 140,
    colour: 0xffaa55,
    intensity: 1,
    flicker: 0.4,
  };
  const lit = (lights: unknown[]) => ({
    ambient: { colour: 0x8090a0, intensity: 0.8 },
    indoorAmbient: { colour: 0x8090a0, intensity: 0.8 },
    indoor: [],
    lights,
  });
  const accepts = (decor: unknown[], extra: object = {}): void => {
    expect(() => validateMapData({ ...room, ...extra, decor })).not.toThrow();
  };
  const refuses = (decor: unknown[], message: RegExp, extra: object = {}): void => {
    expect(() => validateMapData({ ...room, ...extra, decor })).toThrow(message);
  };
  const many = (count: number, kind: string): unknown[] =>
    Array.from({ length: count }, (_, at) =>
      prop({ id: `${kind}-${String(at)}`, kind, at: { x: 700 + (at % 12) * 50, y: 700 + at * 5 } }),
    );

  it("is required, and may be empty", () => {
    const { decor: _decor, ...without } = validMap;
    expect(() => validateMapData(without)).toThrow(/decor/);
    expect(validateMapData(validMap).decor).toEqual([]);
  });

  it("takes every floor kind that needs no light, turned, scaled and varied", () => {
    const floor = DECOR_KINDS.filter(
      (kind) => LIT_DECOR[kind] === undefined && !WALL_DECOR_KINDS.includes(kind),
    );
    accepts(
      floor.map((kind, at) =>
        prop({
          id: kind,
          kind,
          at: { x: 250 + at * 60, y: 900 },
          rotation: 359.5,
          scale: 1.5,
          variant: 3,
        }),
      ),
    );
  });

  it("takes a fallen body (#4553) in each of its four poses, never a fifth", () => {
    const body = (variant: number) =>
      prop({
        id: `fallen-${String(variant)}`,
        kind: "fallen-body",
        variant,
        at: { x: 700 + variant * 60, y: 900 },
      });
    accepts([0, 1, 2, 3].map(body));
    refuses([body(4)], /decor\.0\.variant/);
  });

  it("lets a reed stand in shallow water, never in deep (#4019)", () => {
    const reed = (at: { x: number; y: number }) => prop({ id: "reed", kind: "reed", at });
    const marsh = {
      water: [
        ...room.water,
        {
          id: "shallows",
          layer: 0,
          depth: "shallow",
          area: { kind: "rect", x: 800, y: 600, width: 200, height: 200 },
        },
      ],
    };
    accepts([reed({ x: 900, y: 700 })], marsh);
    refuses([reed({ x: 500, y: 1500 })], /decor\.0\.at: decor reed is in deep water/, marsh);
  });

  it("refuses a used id, a layer the map has not, and a scale, turn or variant out of range", () => {
    refuses([prop(), prop()], /decor\.1\.id: decor id crates is used twice/);
    refuses([prop({ layer: 1 })], /decor\.0\.layer: layer 1/);
    refuses([prop({ scale: 0.5 })], /decor\.0\.scale/);
    refuses([prop({ rotation: 360 })], /decor\.0\.rotation/);
    refuses([prop({ variant: 4 })], /decor\.0\.variant/);
    refuses([prop({ kind: "ruin" })], /decor\.0\.kind/);
  });

  it("refuses a prop off the map, in a wall, in deep water or in a spawn bubble", () => {
    refuses(
      [prop({ at: { x: 2100, y: 1000 } })],
      /decor\.0\.at: decor crates is off its layer's floor/,
    );
    refuses([prop({ at: { x: 1500, y: 1500 } })], /decor\.0\.at: decor crates is in a wall/);
    refuses([prop({ at: { x: 500, y: 1500 } })], /decor\.0\.at: decor crates is in deep water/);
    refuses(
      [prop({ at: { x: 200, y: 200 } })],
      /decor\.0\.at: decor crates is within 300 of a spawn point/,
    );
  });

  it(`holds at most ${String(MAX_DECOR)} props, ${String(MAX_ANIMATED_DECOR)} of them moving`, () => {
    accepts(many(MAX_DECOR, "crates"));
    refuses(many(MAX_DECOR + 1, "crates"), /decor: /);
    accepts(many(MAX_ANIMATED_DECOR, "fern"));
    refuses(
      many(MAX_ANIMATED_DECOR + 1, "tree"),
      new RegExp(`decor\\.${String(MAX_ANIMATED_DECOR)}\\.kind: at most`),
    );
  });

  it("refuses a brazier without a brazier- light beside it on its layer", () => {
    const brazier = prop({ id: "fire", kind: "brazier" });
    accepts([brazier], { lighting: lit([brazierLight]) });
    refuses([brazier], /decor\.0\.at: decor fire needs a brazier- light/);
    refuses([brazier], /decor\.0\.at: decor fire needs/, {
      lighting: lit([{ ...brazierLight, id: "torch-a" }]),
    });
    refuses([brazier], /decor\.0\.at: decor fire needs/, {
      lighting: lit([{ ...brazierLight, position: { x: 1041, y: 1000 } }]),
    });
  });

  it("refuses a fire in water, even shallow, where a reed may stand (#4669)", () => {
    const pool = {
      id: "pool",
      layer: 0,
      depth: "shallow",
      area: { kind: "rect", x: 950, y: 950, width: 100, height: 100 },
    };
    const wet = { lighting: lit([brazierLight]), water: [...room.water, pool] };
    refuses(
      [prop({ id: "fire", kind: "brazier" })],
      /decor\.0\.at: decor fire is a fire, in water/,
      wet,
    );
    accepts([prop({ id: "reed", kind: "reed" })], wet);
  });
});

describe("decor beside a stair (#4733)", () => {
  // layer-test's ramp-1 climbs from the ground to the bridge deck over
  // x 350 to 520, y 300 to 500; the deck starts at x 500. No spawn here, so
  // no spawn bubble hides the rule.
  const map = { ...validateMapData(layerTest), spawnPoints: [] };
  const floor = (x: number, y: number, layer: number) => ({
    kind: "skull" as const,
    at: { x, y },
    layer,
    rotation: 0,
  });
  const by = DECOR_STAIR_CLEARANCE;

  it("refuses a floor prop on the stair, or within 30 of it on either layer it joins", () => {
    expect(decorRefusal(map, floor(435, 400, 0))).toBe("is within 30 of transition ramp-1");
    expect(decorRefusal(map, floor(435, 500 + by - 1, 0))).toMatch(/ramp-1/);
    expect(decorRefusal(map, floor(520 + by - 1, 400, 1))).toMatch(/ramp-1/);
  });

  it("takes a floor prop 31 from the stair, on either layer", () => {
    expect(decorRefusal(map, floor(435, 500 + by + 1, 0))).toBeUndefined();
    expect(decorRefusal(map, floor(520 + by + 1, 400, 1))).toBeUndefined();
  });

  it("takes a wall piece on the wall beside a stair", () => {
    const wall = { kind: "rect" as const, layer: 0, x: 380, y: 200, width: 100, height: 80 };
    const walled = { ...map, walls: [...map.walls, wall] };
    expect(
      decorRefusal(walled, { kind: "banner-torn", at: { x: 430, y: 280 }, layer: 0, rotation: 0 }),
    ).toBeUndefined();
  });

  it("takes a floor prop under a stair that does not join its layer", () => {
    const [ramp] = map.transitions;
    if (ramp === undefined) throw new Error("layer-test has no ramp");
    const above = { ...map, transitions: [{ ...ramp, from: 1, to: 2 }] };
    expect(decorRefusal(above, floor(435, 400, 0))).toBeUndefined();
  });
});

describe("decor behind a deck's lip (#4766)", () => {
  // layer-test's bridge deck, layer 1 over the ground, spans x 500 to 1100,
  // y 300 to 500. No stair or spawn here, so neither hides the rule.
  const map = { ...validateMapData(layerTest), spawnPoints: [], transitions: [] };
  const [bridge] = map.decks;
  if (bridge === undefined) throw new Error("layer-test has no deck");
  const floor = (x: number, y: number) => ({
    kind: "skull" as const,
    at: { x, y },
    layer: 0,
    rotation: 0,
  });

  it("refuses a ground prop 40 north of a one-step deck, inside its x-span", () => {
    expect(decorRefusal(map, floor(800, 260))).toBe("is hidden behind deck bridge's lip");
    expect(decorRefusal(map, floor(800, 300 - ELEVATION_STEP - DECOR_LIP_CLEARANCE + 1))).toMatch(
      /lip/,
    );
  });

  it("takes a ground prop 100 north, 10 south, or past the deck's x-span", () => {
    expect(decorRefusal(map, floor(800, 200))).toBeUndefined();
    expect(decorRefusal(map, floor(800, 510))).toBeUndefined();
    expect(decorRefusal(map, floor(1150, 260))).toBeUndefined();
  });

  it("refuses 130 north of a two-step deck, which stands twice as tall", () => {
    const tall = { ...map, decks: [{ ...bridge, layer: 2 }] };
    expect(decorRefusal(tall, floor(800, 170))).toMatch(/lip/);
    expect(decorRefusal(map, floor(800, 170))).toBeUndefined();
  });

  it("follows a polygon deck's slanted north edge", () => {
    const footprint = {
      kind: "polygon" as const,
      points: [
        { x: 500, y: 500 },
        { x: 800, y: 300 },
        { x: 1100, y: 500 },
      ],
    };
    const slanted = { ...map, decks: [{ ...bridge, footprint }] };
    // The edge passes y 400 at x 650.
    expect(decorRefusal(slanted, floor(650, 340))).toMatch(/lip/);
    expect(decorRefusal(slanted, floor(650, 300))).toBeUndefined();
  });

  it("leaves a prop on the deck's own layer, and a wall piece, to their own rules", () => {
    expect(decorRefusal(map, { ...floor(800, 320), layer: 1 })).toBeUndefined();
    const wall = { kind: "rect" as const, layer: 0, x: 700, y: 180, width: 200, height: 80 };
    const walled = { ...map, walls: [...map.walls, wall] };
    expect(
      decorRefusal(walled, { kind: "banner-torn", at: { x: 800, y: 260 }, layer: 0, rotation: 0 }),
    ).toBeUndefined();
  });
});

describe("wall decor (#4297)", () => {
  // The room's wall on layer 0 faces the camera along y = 1600, x 1400 to 1600.
  const room = {
    ...validMap,
    width: 2000,
    height: 2000,
    walls: [
      ...validMap.walls,
      { kind: "rect", layer: 0, x: 1400, y: 1400, width: 200, height: 200 },
    ],
  };
  const hung = (overrides: object = {}) => ({
    id: "banner",
    kind: "banner-torn",
    at: { x: 1500, y: 1600 },
    layer: 0,
    rotation: 0,
    scale: 1,
    variant: 1,
    ...overrides,
  });
  const torch = {
    id: "torch-a",
    position: { x: 1500, y: 1620 },
    layer: 0,
    radius: 150,
    colour: 0xffb060,
    intensity: 1,
    flicker: 0.4,
  };
  const lighting = (lights: unknown[]) => ({
    ambient: { colour: 0x8090a0, intensity: 0.8 },
    indoorAmbient: { colour: 0x8090a0, intensity: 0.8 },
    indoor: [],
    lights,
  });
  const check =
    (decor: unknown[], extra: object = {}) =>
    () =>
      validateMapData({ ...room, ...extra, decor });

  it("takes a wall piece on a camera-facing edge, within the snap", () => {
    expect(check([hung()])).not.toThrow();
    expect(check([hung({ at: { x: 1450, y: 1600 + WALL_DECOR_SNAP } })])).not.toThrow();
  });

  it("hangs where a floor piece is refused as in the wall", () => {
    expect(check([hung({ kind: "skull" })])).toThrow(/decor banner is in a wall/);
  });

  it("refuses a wall piece on an edge facing away, or off every edge", () => {
    expect(check([hung({ at: { x: 1500, y: 1400 } })])).toThrow(
      /decor banner is not within 2 of a camera-facing wall edge/,
    );
    expect(check([hung({ at: { x: 1500, y: 1603 } })])).toThrow(/camera-facing wall edge/);
    expect(check([hung({ at: { x: 1000, y: 1000 } })])).toThrow(/camera-facing wall edge/);
  });

  it("refuses a wall piece on a side turned more than 75 degrees from the camera (#4685)", () => {
    // Its west side runs from (520, 700) to (500, 500): outward, it points
    // a tenth down the screen, a sliver to the camera.
    const steep = {
      walls: [
        ...room.walls,
        {
          kind: "polygon",
          layer: 0,
          points: [
            { x: 500, y: 500 },
            { x: 600, y: 500 },
            { x: 600, y: 700 },
            { x: 520, y: 700 },
          ],
        },
      ],
    };
    expect(check([hung({ at: { x: 560, y: 700 } })], steep)).not.toThrow();
    expect(check([hung({ at: { x: 510, y: 600 } })], steep)).toThrow(
      /decor banner is not within 2 of a camera-facing wall edge/,
    );
  });

  it("refuses a wall piece on a wall's side along the map's frame (#4675)", () => {
    const framed = {
      walls: [...room.walls, { kind: "rect", layer: 0, x: 100, y: 1800, width: 200, height: 200 }],
    };
    expect(check([hung({ at: { x: 200, y: 2000 } })], framed)).toThrow(
      /decor banner is not within 2 of a camera-facing wall edge on its layer, off the map's frame/,
    );
  });

  it("refuses a turned wall piece: it mirrors through its variant only", () => {
    expect(check([hung({ rotation: 90 })])).toThrow(
      /decor banner is a wall piece and does not turn/,
    );
  });

  it("refuses a lit piece without its torch- light beside it", () => {
    for (const kind of ["torch-bracket-lit", "torch-candle-niche"]) {
      expect(check([hung({ kind })], { lighting: lighting([torch]) })).not.toThrow();
      expect(check([hung({ kind })])).toThrow(/needs a torch- light within 40/);
      expect(
        check([hung({ kind })], { lighting: lighting([{ ...torch, id: "brazier-a" }]) }),
      ).toThrow(/needs a torch- light/);
      expect(
        check([hung({ kind })], {
          lighting: lighting([{ ...torch, position: { x: 1500, y: 1641 } }]),
        }),
      ).toThrow(/needs a torch- light/);
    }
    expect(LIT_DECOR).toEqual({
      brazier: "brazier-",
      "torch-bracket-lit": "torch-",
      "torch-candle-niche": "torch-",
    });
  });
});

describe("water (#2983)", () => {
  const pond = (overrides: object = {}) => ({
    id: "pond",
    layer: 0,
    depth: "deep",
    area: { kind: "rect", x: 200, y: 600, width: 200, height: 100 },
    ...overrides,
  });
  const accepts = (water: unknown[], overrides: object = {}): void => {
    expect(() => validateMapData({ ...layerTest, ...overrides, water })).not.toThrow();
  };
  const refuses = (water: unknown[], message: RegExp, overrides: object = {}): void => {
    expect(() => validateMapData({ ...layerTest, ...overrides, water })).toThrow(message);
  };
  /** A polygon of `count` points round a circle at (800, 650). */
  const round = (count: number) => ({
    kind: "polygon",
    points: Array.from({ length: count }, (_, at) => ({
      x: 800 + 60 * Math.cos((at / count) * 2 * Math.PI),
      y: 650 + 60 * Math.sin((at / count) * 2 * Math.PI),
    })),
  });

  it("is optional, and may be deep or shallow, a rectangle or a polygon", () => {
    expect(validateMapData(layerTest).water).toBeUndefined();
    accepts([pond(), pond({ id: "ford", depth: "shallow", area: round(MAX_WATER_POINTS) })]);
  });

  it("takes a deep basin and refuses a shallow one (#4381)", () => {
    accepts([pond({ basin: true })]);
    refuses(
      [pond({ basin: true, depth: "shallow" })],
      /water\.0\.basin: water pond is a basin, so it must be deep/,
    );
  });

  it("takes a glow pool and refuses a glowing basin (#5149)", () => {
    accepts([
      pond({ glow: true }),
      pond({ id: "ford", depth: "shallow", glow: true, area: round(12) }),
    ]);
    refuses(
      [pond({ basin: true, glow: true })],
      /water\.0\.glow: water pond is a basin, so it cannot glow/,
    );
    const hollowDeep = validateMapData(
      JSON.parse(
        readFileSync(
          fileURLToPath(new URL("../maps/hollow-deep/map.json", import.meta.url)),
          "utf8",
        ),
      ),
    );
    expect(hollowDeep.water?.filter((body) => body.glow === true).map((body) => body.id)).toEqual([
      "west-glow-pool",
      "east-glow-pool",
    ]);
  });

  it("refuses more points than a curved shore needs, and more bodies than a map draws", () => {
    refuses([pond({ area: round(MAX_WATER_POINTS + 1) })], /water\.0\.area\.points/);
    const many = Array.from({ length: MAX_WATER_BODIES + 1 }, (_, at) =>
      pond({
        id: `pool-${String(at)}`,
        area: { kind: "rect", x: at * 40, y: 750, width: 30, height: 30 },
      }),
    );
    refuses(many, /water: /);
  });

  it("refuses a layer the map has not, and a used id", () => {
    refuses([pond({ layer: 2 })], /water\.0\.layer: layer 2/);
    refuses(
      [pond(), pond({ area: { kind: "rect", x: 900, y: 600, width: 50, height: 50 } })],
      /water\.1\.id: water id pond is used twice/,
    );
  });

  it("puts water above the ground on a deck of its layer", () => {
    accepts([pond({ layer: 1, area: { kind: "rect", x: 700, y: 320, width: 60, height: 60 } })]);
    refuses([pond({ layer: 1 })], /water pond on layer 1 is not on a deck/);
  });

  it("refuses two bodies of water overlapping on one layer, not on two", () => {
    const under = { kind: "rect", x: 700, y: 320, width: 60, height: 60 };
    refuses(
      [pond(), pond({ id: "other", depth: "shallow", area: { ...pond().area, x: 300 } })],
      /water other overlaps water pond/,
    );
    accepts([pond({ area: under }), pond({ id: "above", layer: 1, area: under })]);
  });

  it("keeps deep water off a spawn, an objective, a gate and a ramp", () => {
    const onSpawn = { kind: "rect", x: 150, y: 350, width: 100, height: 100 };
    refuses([pond({ area: onSpawn })], /deep water pond covers a spawn \(spawnPoints\.0\)/);
    refuses([pond()], /deep water pond covers an objective, start line \(objectives\.0\)/, {
      objectives: [
        {
          kind: "start-line",
          layer: 0,
          area: { kind: "rect", x: 350, y: 650, width: 100, height: 20 },
        },
      ],
    });
    const gate = {
      id: "sluice",
      wall: { kind: "rect", layer: 0, x: 250, y: 580, width: 8, height: 30 },
      opener: { kind: "plate", plate: { x: 300, y: 500 }, team: null },
      blocks: "all",
      look: "door",
    };
    refuses([pond()], /deep water pond covers a gate \(gates\.0\)/, { gates: [gate] });
    const atRamp = { kind: "rect", x: 300, y: 450, width: 100, height: 100 };
    refuses([pond({ area: atRamp })], /deep water pond covers a transition \(transitions\.0\)/);
  });

  it("lets shallow water run into a ramp and hold an objective", () => {
    const atRamp = { kind: "rect", x: 300, y: 450, width: 100, height: 100 };
    accepts([pond({ depth: "shallow", area: atRamp })]);
    accepts([pond({ depth: "shallow" })], {
      objectives: [
        {
          kind: "start-line",
          layer: 0,
          area: { kind: "rect", x: 350, y: 650, width: 100, height: 20 },
        },
      ],
    });
  });

  it("keeps shallow water off a spawn, which it would slow (#3463)", () => {
    const onSpawn = { kind: "rect", x: 150, y: 350, width: 100, height: 100 };
    refuses(
      [pond({ depth: "shallow", area: onSpawn })],
      /shallow water pond covers a spawn \(spawnPoints\.0\)/,
    );
  });
});

describe("below the ground: pits and tunnels (#2973)", () => {
  const accepts = (overrides: object): void => {
    expect(() => validateMapData({ ...heights, ...overrides })).not.toThrow();
  };
  const refuses = (overrides: object, message: RegExp): void => {
    expect(() => validateMapData({ ...heights, ...overrides })).toThrow(message);
  };
  const [westPit, eastPit] = heights.pits;
  const tunnel = {
    id: "tunnel",
    footprint: { kind: "rect", x: 700, y: 550, width: 280, height: 70 },
  };

  it("validates Heights, whose layer 0 is its pits and tunnel under the ground on 1", () => {
    accepts({});
  });

  it("refuses a ground on 1 with no pit, and pits under a ground on 0", () => {
    refuses({ pits: [], tunnels: [] }, /groundLayer: the ground is layer 1/);
    refuses({ groundLayer: 0 }, /groundLayer: pits and tunnels are below the ground/);
  });

  it("refuses a tunnel that touches no pit", () => {
    refuses(
      { pits: [westPit], tunnels: [{ ...tunnel, footprint: { ...tunnel.footprint, x: 720 } }] },
      /tunnels\.0: tunnel tunnel touches no pit/,
    );
    accepts({ pits: [westPit, eastPit], tunnels: [tunnel] });
  });

  it("refuses a pit whose floor, one step below it, draws past the south edge (#3997)", () => {
    const reaching = (bottom: number) => ({
      pits: heights.pits.map((pit, index) =>
        index === 0
          ? { ...pit, footprint: { ...pit.footprint, height: bottom - pit.footprint.y } }
          : pit,
      ),
    });
    refuses(
      reaching(heights.height),
      /pits\.0\.footprint: training-heights: pit west-pit ends less than 56 above the south edge/,
    );
    accepts(reaching(heights.height - ELEVATION_STEP));
  });

  it("refuses a pit ramp whose high edge is off its pit's edge, or that climbs the wrong way", () => {
    const pitRamp = (x: number, uphill: string) => ({
      transitions: heights.transitions.map((transition) =>
        transition.to === 1 &&
        transition.from === 0 &&
        transition.area.kind === "rect" &&
        transition.area.x === 500
          ? { ...transition, area: { ...transition.area, x }, uphill }
          : transition,
      ),
    });
    refuses(pitRamp(510, "w"), /transitions\.3\.area: transition 3 goes up to the ground/);
    refuses(pitRamp(500, "e"), /transitions\.3\.area: transition 3 goes up to the ground/);
  });

  describe("a polygon pit (#4703)", () => {
    // West pit's rect, with a point jutting out of its north rim.
    const rim = [
      { x: 500, y: 520 },
      { x: 560, y: 520 },
      { x: 580, y: 500 },
      { x: 600, y: 520 },
      { x: 700, y: 520 },
      { x: 700, y: 650 },
      { x: 500, y: 650 },
    ];
    const withWestRim = (points: readonly object[], tunnels: readonly object[] = []) => ({
      pits: heights.pits.map((pit, index) =>
        index === 0 ? { ...pit, footprint: { kind: "polygon", points } } : pit,
      ),
      tunnels,
    });

    it("accepts a ragged rim, either way round", () => {
      accepts(withWestRim(rim));
      accepts(withWestRim([...rim].reverse()));
    });

    it("refuses a rim that crosses itself", () => {
      // Its south corners swapped: a bow tie.
      refuses(
        withWestRim([...rim.slice(0, 5), ...rim.slice(5).reverse()]),
        /pits\.0\.footprint: .*pit west-pit's rim crosses itself/,
      );
    });

    it("refuses a rim a north-south line crosses more than twice", () => {
      const hooked = [
        ...rim.slice(0, 5),
        { x: 700, y: 600 },
        { x: 650, y: 600 },
        { x: 650, y: 620 },
        { x: 700, y: 620 },
        ...rim.slice(5),
      ];
      refuses(withWestRim(hooked), /pits\.0\.footprint: .*pit west-pit's rim turns back on itself/);
    });

    it("refuses a tunnel running into it: only a rect pit has tunnels", () => {
      refuses(
        withWestRim(rim, [tunnel]),
        /pits\.0\.footprint: .*pit west-pit is a polygon, and tunnel tunnel runs into it/,
      );
    });

    it("refuses one whose floor, a step below its south-most corner, draws past the south edge", () => {
      const deep = rim.map((point) =>
        point.y === 650 && point.x === 500 ? { x: 500, y: heights.height - 20 } : point,
      );
      refuses(
        withWestRim(deep),
        /pits\.0\.footprint: training-heights: pit west-pit ends less than 56 above the south edge/,
      );
    });
  });

  it("refuses a ramp too narrow for a body", () => {
    refuses(
      {
        transitions: heights.transitions.map((transition, index) =>
          index === 3 && transition.area.kind === "rect"
            ? { ...transition, area: { ...transition.area, height: 30 } }
            : transition,
        ),
      },
      /transitions\.3\.area: transition 3 is 30\.0 wide/,
    );
  });
});

describe("effect zones (ADR-0053, #3024)", () => {
  const strip = (overrides: object = {}) => ({
    id: "strip",
    kind: "scorched",
    layer: 0,
    area: { kind: "rect", x: 200, y: 600, width: 60, height: 100 },
    ...overrides,
  });
  const accepts = (zones: unknown[]): void => {
    expect(() => validateMapData({ ...layerTest, zones })).not.toThrow();
  };
  const refuses = (zones: unknown[], message: RegExp): void => {
    expect(() => validateMapData({ ...layerTest, zones })).toThrow(message);
  };

  it("is optional, and may be a rectangle or a polygon on any of the map's layers", () => {
    expect(validateMapData(layerTest).zones).toBeUndefined();
    accepts([
      strip(),
      strip({
        id: "wedge",
        layer: 1,
        area: {
          kind: "polygon",
          points: [
            { x: 0, y: 0 },
            { x: 80, y: 0 },
            { x: 0, y: 80 },
          ],
        },
      }),
    ]);
  });

  it("refuses a layer the map has not, and a used id", () => {
    refuses([strip({ layer: 2 })], /zones\.0\.layer: layer 2/);
    refuses([strip(), strip()], /zones\.1\.id: zone id strip is used twice/);
  });

  it("refuses a kind game-core has no rule for, and an area off the map", () => {
    refuses([strip({ kind: "lava" })], /zones\.0\.kind/);
    refuses(
      [strip({ area: { kind: "rect", x: -10, y: 0, width: 50, height: 50 } })],
      /zone strip is outside the map/,
    );
  });

  it("holds at most MAX_ZONES", () => {
    const many = Array.from({ length: MAX_ZONES + 1 }, (_, at) => strip({ id: `z-${String(at)}` }));
    refuses(many, /zones: /);
  });

  it("holds the harmful zones' corners at MAX_HARMFUL_ZONE_POINTS, a rectangle's four counted", () => {
    const rects = (count: number) =>
      Array.from({ length: count }, (_, at) =>
        strip({
          id: `z-${String(at)}`,
          area: {
            kind: "rect",
            x: 10 + (at % 8) * 70,
            y: 10 + Math.floor(at / 8) * 70,
            width: 20,
            height: 20,
          },
        }),
      );
    accepts(rects(MAX_HARMFUL_ZONE_POINTS / 4));
    refuses(
      rects(MAX_HARMFUL_ZONE_POINTS / 4 + 1),
      new RegExp(
        `zones: harmful zones and teleport entries have ${String(MAX_HARMFUL_ZONE_POINTS + 4)} corners`,
      ),
    );
    // A teleport's entry is ground routes go round too (#3030).
    const portal = {
      id: "portal",
      from: {
        layer: 0,
        area: {
          kind: "polygon",
          points: [
            { x: 1300, y: 600 },
            { x: 1340, y: 600 },
            { x: 1340, y: 640 },
            { x: 1300, y: 640 },
          ],
        },
      },
      to: { layer: 0, position: { x: 1450, y: 620 } },
      enabled: true,
    };
    expect(() =>
      validateMapData({
        ...layerTest,
        zones: rects(MAX_HARMFUL_ZONE_POINTS / 4),
        teleports: [portal],
      }),
    ).toThrow(/teleport entries have/);
  });

  describe("timed and moving hazards (#3029)", () => {
    const schedule = { periodSeconds: 4, activeSeconds: 1, offsetSeconds: 0 };
    const path = {
      points: [
        { x: 230, y: 650 },
        { x: 530, y: 650 },
      ],
      speed: 120,
    };

    it("takes a strike kind with a schedule or a path", () => {
      accepts([strip({ kind: "vent", schedule }), strip({ id: "rocks", kind: "rockfall", path })]);
    });

    it("refuses a strike kind with neither, or both", () => {
      refuses([strip({ kind: "gas-spout" })], /zone strip strikes: it needs a schedule or a path/);
      refuses(
        [strip({ kind: "rockfall", schedule, path })],
        /zone strip strikes: it needs a schedule or a path, not both/,
      );
    });

    it("refuses a schedule or a path on standing ground", () => {
      refuses([strip({ schedule })], /zone strip stands: it has no schedule or path/);
      refuses([strip({ path })], /zone strip stands: it has no schedule or path/);
    });

    it("refuses a period with no room for the telegraph, and an offset outside it", () => {
      refuses(
        [strip({ kind: "vent", schedule: { ...schedule, periodSeconds: 1.5 } })],
        /zones\.0\.schedule\.periodSeconds: zone strip's period is shorter/,
      );
      refuses(
        [strip({ kind: "vent", schedule: { ...schedule, offsetSeconds: 4 } })],
        /zones\.0\.schedule\.offsetSeconds: zone strip's offset is not within its period/,
      );
    });

    it("refuses a path of one point, and one that rolls off the map", () => {
      refuses(
        [strip({ kind: "rockfall", path: { ...path, points: [path.points[0]] } })],
        /zones\.0\.path\.points/,
      );
      refuses(
        [
          strip({
            kind: "rockfall",
            path: { ...path, points: [path.points[0], { x: 1590, y: 650 }] },
          }),
        ],
        /zones\.0\.path: zone strip moves outside the map/,
      );
    });

    it("holds a path at MAX_ZONE_PATH_POINTS", () => {
      const toAndFro = (count: number) =>
        Array.from({ length: count }, (_, at) => path.points[at % 2] ?? path.points[0]);
      const rolling = (count: number) =>
        strip({ kind: "rockfall", path: { ...path, points: toAndFro(count) } });
      accepts([rolling(MAX_ZONE_PATH_POINTS)]);
      refuses([rolling(MAX_ZONE_PATH_POINTS + 1)], /zones\.0\.path\.points/);
    });
  });
});

describe("a ground outline (#3066)", () => {
  const accepts = (overrides: object): void => {
    expect(() => validateMapData({ ...outlineTest, ...overrides })).not.toThrow();
  };
  const refuses = (overrides: object, message: RegExp): void => {
    expect(() => validateMapData({ ...outlineTest, ...overrides })).toThrow(message);
  };
  const outline = (points: readonly { x: number; y: number }[]) => ({
    bounds: { kind: "outline", outline: points, outside: "rock" },
  });

  it("loads the L-shaped test map, and a map that is its rectangle", () => {
    expect(validateMapData(outlineTest).bounds.kind).toBe("outline");
    accepts({ bounds: { kind: "rect" } });
  });

  it("refuses a map without bounds: absent is not a rectangle", () => {
    const { bounds: _bounds, ...noBounds } = outlineTest;
    expect(() => validateMapData(noBounds)).toThrow(/bounds/);
  });

  it("refuses an outline off the map", () => {
    refuses(
      outline([
        { x: -10, y: 0 },
        { x: 1600, y: 0 },
        { x: 1600, y: 1200 },
      ]),
      /outline must lie on the map/,
    );
  });

  it("refuses an outline that crosses itself", () => {
    refuses(
      outline([
        { x: 0, y: 0 },
        { x: 1600, y: 1200 },
        { x: 1600, y: 0 },
        { x: 0, y: 1200 },
      ]),
      /must not cross itself/,
    );
  });

  it("refuses an outline of too few or too many points", () => {
    refuses(
      outline([
        { x: 0, y: 0 },
        { x: 1600, y: 0 },
      ]),
      /bounds/,
    );
    const ring = Array.from({ length: MAX_OUTLINE_POINTS + 1 }, (_, k) => {
      const angle = (k / (MAX_OUTLINE_POINTS + 1)) * 2 * Math.PI;
      return { x: 800 + 590 * Math.cos(angle), y: 600 + 590 * Math.sin(angle) };
    });
    refuses(outline(ring), /bounds/);
  });

  it("refuses an outline whose nav copy keeps more than MAX_OUTLINE_NAV_POINTS corners (#4303)", () => {
    const jagged = Array.from({ length: MAX_OUTLINE_POINTS }, (_, k) => {
      const angle = (k / MAX_OUTLINE_POINTS) * 2 * Math.PI;
      const reach = k % 2 === 0 ? 590 : 560;
      return {
        x: Math.round(800 + reach * Math.cos(angle)),
        y: Math.round(600 + reach * Math.sin(angle)),
      };
    });
    refuses(
      outline(jagged),
      new RegExp(
        `outline has \\d+ corners for the bots, more than ${String(MAX_OUTLINE_NAV_POINTS)}`,
      ),
    );
  });

  it("refuses a spawn outside the outline, in the L's missing corner", () => {
    refuses(
      {
        spawnPoints: [
          ...outlineTest.spawnPoints,
          { team: 0, layer: 0, position: { x: 1300, y: 1000 } },
        ],
      },
      /spawn 2 must be on its layer's walkable area/,
    );
  });

  it("refuses a ground wall past the outline, and takes one lying on it (#4815)", () => {
    const past = { kind: "rect", layer: 0, x: 20, y: 300, width: 100, height: 60 };
    refuses({ walls: [...outlineTest.walls, past] }, /wall 1 must be inside the ground's outline/);
    // Its corners on the ground, its side across the L's inner corner.
    const across = {
      kind: "polygon",
      layer: 0,
      points: [
        { x: 900, y: 500 },
        { x: 1300, y: 500 },
        { x: 900, y: 700 },
      ],
    };
    refuses(
      { walls: [...outlineTest.walls, across] },
      /wall 1 must be inside the ground's outline/,
    );
    // A side along the top edge, a corner on each of its ends.
    const along = {
      kind: "polygon",
      layer: 0,
      points: [
        { x: 40, y: 60 },
        { x: 1540, y: 40 },
        { x: 800, y: 300 },
      ],
    };
    accepts({ walls: [...outlineTest.walls, along] });
  });
});

describe("switched decks and gate looks (#3068)", () => {
  const refuses = (overrides: object, message: RegExp): void => {
    expect(() => validateMapData({ ...switchedTest, ...overrides })).toThrow(message);
  };
  const [ropeBridge, drawbridge, planks] = switchedTest.decks;
  const withDrawbridge = (switched: object) => ({
    decks: [
      ropeBridge,
      { ...drawbridge, switched: { ...drawbridge?.switched, ...switched } },
      planks,
    ],
  });

  it("validates the switched test map, every gate look on it", () => {
    const map = validateMapData(switchedTest);
    expect(map.decks.filter(({ switched }) => switched !== null)).toHaveLength(3);
    expect(map.gates.map(({ look }) => look).sort()).toEqual(["portcullis", "secret"]);
  });

  it("refuses a switch naming a fixed deck, an unknown one, or a gate sharing a deck's id", () => {
    refuses(
      { switches: [{ id: "lever", layer: 1, position: { x: 660, y: 760 }, targets: ["nowhere"] }] },
      /switch lever names nowhere, which is no gate, teleport, switched deck or lever lift/,
    );
    refuses(
      { decks: [ropeBridge, { ...drawbridge, switched: null }, planks] },
      /switch drawbridge-lever names drawbridge, which is no gate, teleport, switched deck or lever lift/,
    );
    refuses(
      {
        gates: switchedTest.gates.map((gate, at) =>
          at === 0 ? { ...gate, id: "drawbridge" } : gate,
        ),
      },
      /gate id drawbridge is used twice among gates and decks/,
    );
  });

  it("counts switched decks in the toggle budget", () => {
    const gate = switchedTest.gates[1];
    refuses(
      {
        gates: [
          ...switchedTest.gates,
          { ...gate, id: "spare-a", wall: { ...gate?.wall, y: 100 } },
          { ...gate, id: "spare-b", wall: { ...gate?.wall, y: 500 } },
          { ...gate, id: "spare-c", wall: { ...gate?.wall, y: 700 } },
          { ...gate, id: "spare-d", wall: { ...gate?.wall, y: 900 } },
        ],
      },
      /9 gates, breakables, switched teleports, switched decks and lifts, more than 8/,
    );
  });

  it("refuses a spawn or an objective standing on a switched deck", () => {
    refuses(
      {
        spawnPoints: [
          ...switchedTest.spawnPoints,
          { team: 0, layer: 2, position: { x: 1550, y: 480 } },
        ],
      },
      /spawnPoints\.2: spawn 2 stands on a switched deck/,
    );
  });

  it("refuses a switched deck that cannot do what it says", () => {
    refuses(withDrawbridge({ hinge: null }), /has a hinge only if it pushes off/);
    refuses(withDrawbridge({ whenDown: "fall", once: true }), /bridge-stone, which cannot fall/);
    refuses(
      {
        decks: [
          { ...ropeBridge, switched: { ...ropeBridge?.switched, once: false } },
          drawbridge,
          planks,
        ],
      },
      /deck rope-bridge falls, so it goes down once/,
    );
    refuses(
      {
        decks: [
          ropeBridge,
          drawbridge,
          { ...planks, switched: { ...planks?.switched, startsUp: false } },
        ],
      },
      /deck crumbling-floor collapses under crossings, so it starts up and falls/,
    );
    refuses(
      {
        decks: [
          ropeBridge,
          drawbridge,
          { ...planks, switched: { ...planks?.switched, afterCrossings: MAX_AFTER_CROSSINGS + 1 } },
        ],
      },
      /decks\.2\.switched\.afterCrossings/,
    );
    refuses(
      { switches: switchedTest.switches.filter(({ id }) => id !== "rope-lever") },
      /deck rope-bridge is switched, and no switch names it nor do crossings bring it down/,
    );
  });
});

describe("lifts (#3079)", () => {
  const refuses = (overrides: object, message: RegExp): void => {
    expect(() => validateMapData({ ...liftsTest, ...overrides })).toThrow(message);
  };
  const [timerLift, leverLift] = liftsTest.transitions;
  const withTimerLift = (changes: object) => ({
    transitions: [{ ...timerLift, ...changes }, leverLift],
  });

  it("validates the lifts test map, a timer lift and a lever lift on it", () => {
    const map = validateMapData(liftsTest);
    expect(map.transitions.map(({ lift }) => lift?.kind)).toEqual(["timer", "lever"]);
  });

  it("refuses a lift's look without a lift to run, and a lift that looks like a ramp", () => {
    refuses(withTimerLift({ lift: null }), /transition timer-lift looks a lift but does not run/);
    refuses(withTimerLift({ look: "ramp" }), /lift timer-lift must look a lift/);
  });

  it("refuses a lift that goes nowhere above its foot", () => {
    refuses(withTimerLift({ to: 0 }), /transition 0 goes to 0, not one above 0/);
  });

  it("refuses a lever lift no switch names, and a switch naming a timer lift", () => {
    refuses({ switches: [] }, /lever lift lever-lift is named by no switch/);
    const [lever, ...levers] = liftsTest.switches;
    refuses(
      { switches: [{ ...lever, targets: ["timer-lift"] }, ...levers] },
      /names timer-lift, which is no gate, teleport, switched deck or lever lift/,
    );
  });

  it("refuses a timer lift that rests less than a tick at an end", () => {
    refuses(
      withTimerLift({ lift: { kind: "timer", restSeconds: 0.01, travelSeconds: 2 } }),
      /restSeconds/,
    );
  });

  it("refuses a transition id used twice", () => {
    refuses(withTimerLift({ id: "lever-lift" }), /transition id lever-lift is used twice/);
  });

  it("counts lifts in the toggle budget", () => {
    const spare = (at: number) => ({
      id: `spare-${String(at)}`,
      wall: { kind: "rect", layer: 0, x: 100 + at * 60, y: 900, width: 20, height: 60 },
      opener: { kind: "plate", plate: { x: 110 + at * 60, y: 850 }, team: null },
      blocks: "all",
      look: "portcullis",
    });
    refuses(
      { gates: [0, 1, 2, 3, 4, 5, 6].map(spare) },
      /9 gates, breakables, switched teleports, switched decks and lifts, more than 8/,
    );
  });
});

describe("overhangs (#3293)", () => {
  const awning = (id: string, layer = 1, x = 500) => ({
    id,
    layer,
    footprint: { kind: "rect", x, y: 300, width: 120, height: 80 },
    look: "awning",
  });
  const refuses = (overrides: object, message: RegExp): void => {
    expect(() => validateMapData({ ...layerTest, ...overrides })).toThrow(message);
  };

  it("accepts an awning, a lean-to and a canopy over the ground, with no way up", () => {
    const overhangs = [
      awning("awning"),
      { ...awning("lean-to", 1, 700), look: "lean-to" },
      { ...awning("canopy", 1, 900), look: "canopy" },
    ];
    expect(validateMapData({ ...layerTest, overhangs }).overhangs).toHaveLength(3);
  });

  it("requires the field", () => {
    const { overhangs: _overhangs, ...none } = layerTest;
    expect(() => validateMapData(none)).toThrow(/overhangs/);
  });

  it("accepts a fallen stone beam (#4717)", () => {
    const overhangs = [{ ...awning("fallen-beam"), look: "stone" }];
    expect(validateMapData({ ...layerTest, overhangs }).overhangs[0]?.look).toBe("stone");
  });

  it("draws no shipped beam or lintel as leaves (#4717)", () => {
    const root = fileURLToPath(new URL("../maps/", import.meta.url));
    const maps = readdirSync(root, { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .map((entry) =>
        validateMapData(JSON.parse(readFileSync(join(root, entry.name, "map.json"), "utf8"))),
      );
    const leafy = maps.flatMap((map) =>
      map.overhangs
        .filter(({ id, look }) => /beam|lintel/.test(id) && look === "canopy")
        .map(({ id }) => `${map.id}/${id}`),
    );
    expect(leafy).toEqual([]);
  });

  it("refuses an id used twice", () => {
    refuses({ overhangs: [awning("a"), awning("a", 1, 900)] }, /overhang id a is used twice/);
  });

  it("refuses a layer out of range, or on the ground", () => {
    refuses({ overhangs: [awning("high", 2)] }, /layer 2 is not one of the map's 2/);
    refuses({ overhangs: [awning("low", 0)] }, /overhang low is on layer 0, not above the ground/);
  });

  it("refuses an unknown look", () => {
    refuses({ overhangs: [{ ...awning("tent"), look: "tent" }] }, /overhangs\.0\.look/);
  });

  it("refuses more than 12", () => {
    const many = Array.from({ length: 13 }, (_, k) => awning(`a${String(k)}`, 1, 100 * k));
    refuses({ overhangs: many }, /overhangs/);
  });

  it("refuses a footprint over the ground's edge or off it, and takes one inside (#4550)", () => {
    const off = {
      ...awning("off"),
      footprint: { kind: "rect", x: -300, y: 300, width: 120, height: 80 },
    };
    refuses({ overhangs: [off] }, /overhang off must be inside the ground's outline/);
    const edge = {
      ...awning("edge"),
      footprint: { kind: "rect", x: -60, y: 300, width: 120, height: 80 },
    };
    refuses({ overhangs: [edge] }, /overhang edge must be inside the ground's outline/);
    expect(validateMapData({ ...layerTest, overhangs: [awning("inside")] }).overhangs).toHaveLength(
      1,
    );
  });

  it("refuses one whose corners are on the ground but whose side crosses the outline (#4550)", () => {
    // A notch down from the top edge, its tip under the awning's top side.
    const notched = {
      kind: "outline",
      outline: [
        { x: 0, y: 0 },
        { x: 480, y: 0 },
        { x: 560, y: 340 },
        { x: 640, y: 0 },
        { x: 1600, y: 0 },
        { x: 1600, y: 800 },
        { x: 0, y: 800 },
      ],
      outside: "rock",
    };
    refuses(
      { bounds: notched, overhangs: [awning("notch")] },
      /overhang notch must be inside the ground's outline/,
    );
    const clear = awning("clear", 1, 900);
    expect(
      validateMapData({ ...layerTest, bounds: notched, overhangs: [clear] }).overhangs,
    ).toHaveLength(1);
  });
});
