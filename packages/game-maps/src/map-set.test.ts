import {
  BUNDLE_REACH_UNITS,
  LONG_BOW_RANGE,
  NAV_COPY_TOLERANCE,
  navCopy,
  MatchSimulation,
  MINIMAL_GW_INSPIRED_PVP_V1,
  buildNavGraph,
  Vec,
  distancePointToSegment,
  dropOffEnds,
  loadoutOf,
  nearestStandable,
  STARTER_BUILDS,
  TRAINING_SCENARIOS,
  resolveLoadout,
  type Segment,
  type Vec2,
} from "@vibewars/game-core";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

import {
  allWallSegments,
  pointInShape,
  shapesOverlap,
  shapeVertices,
  wallToSegments,
} from "./geometry.js";
import { layeredFinder } from "./layered-finder.test-support.js";
import { matchLayers } from "./layers.js";
import { mapNavGraphs } from "./nav-graphs.js";
import { loadAllMaps, loadMap } from "./loader.js";
import layerTest from "../test-maps/layer-test/map.json" with { type: "json" };
import outlineTest from "../test-maps/outline-test/map.json" with { type: "json" };
import structuresData from "../test-maps/structures/map.json" with { type: "json" };
import heightsData from "../training/training-heights/map.json" with { type: "json" };
import canyonData from "../tutorial/tutorial-canyon/map.json" with { type: "json" };
import {
  ELEVATION_STEP,
  MAX_OUTLINE_NAV_POINTS,
  MAX_OUTLINE_POINTS,
  OUTSIDE_KINDS,
  WALL_DECOR_KINDS,
  mapDataSchema,
  validateMapData,
  type MapData,
  type Shape,
} from "./schema.js";

/**
 * Every arena, old and new (#444): valid, fair by a half turn about its
 * centre, every spawn standing clear, and every spawn able to walk to
 * every other.
 */

const RADIUS = MINIMAL_GW_INSPIRED_PVP_V1.collision.playerRadius;
/** How far a body landing off a drop-off stands from any wall but the cliff under it (#3688). */
const LANDING_CLEARANCE = 24;
/** The arenas #444 added: the spawn-distance rule is theirs (the two small mode arenas are small by design). */
const NEW_ARENAS = new Set(["arena-crossroads", "arena-long-hall", "arena-canyon"]);
/**
 * The 2.5D rebuilds (#3064): asymmetric by design. Their fairness is the balance bench and the
 * walk and high-ground checks (map-balance.test.ts), not a half turn.
 */
const REBUILT = new Set([
  "arena-canyon",
  "arena-crossroads",
  "ember-pits",
  "frozen-crossing",
  "sandstone-steps",
  "ashen-courtyard",
  "canthan-terraces",
  "moss-vale",
  "sunken-bastion",
  "elonian-plateau",
  "shiverpeak-pass",
  "blackwater-ford",
  "barrow-field",
  "jungle-ruins",
  "brazen-causeway",
  "cinder-sanctum",
  "broken-tower",
  "hollow-deep",
  "mosslit-cairns",
  "scarred-earth",
  "wardens-gallery",
  "guild-hall-isle",
  "hall-of-heroes-capture",
  "hall-of-heroes-king",
  "hall-of-heroes-relic",
  "threefold-keep",
]);
// A start line (#2692) is an area, where every test here wants a point.
const MAPS = loadAllMaps().map((map) => ({
  ...map,
  objectives: map.objectives.filter((objective) => objective.kind !== "start-line"),
}));
const TOLERANCE = 1;

const turned = (map: MapData, point: Vec2): Vec2 => ({
  x: map.width - point.x,
  y: map.height - point.y,
});

/** Whether an objective stands in a three-team map's third base (#2700). */
const ofThirdBase = (objective: MapData["objectives"][number]): boolean =>
  ("team" in objective && objective.team === 2) || ("base" in objective && objective.base === 2);

/** Every map in `dir` beside `maps/`, the tutorial's or training's, which `loadAllMaps` leaves out. */
const mapsIn = (dir: string): MapData[] => {
  const root = fileURLToPath(new URL(`../${dir}/`, import.meta.url));
  return readdirSync(root, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) =>
      validateMapData(JSON.parse(readFileSync(join(root, entry.name, "map.json"), "utf8"))),
    );
};

/** `map` as loaded: every gate shut, every breakable standing. */
const asLoaded = (map: MapData): MapData => ({
  ...map,
  walls: [
    ...map.walls,
    ...map.gates.map(({ wall }) => wall),
    ...(map.breakables ?? []).map(({ wall }) => wall),
  ],
});

/**
 * Whether a body of `team` must reach `objective` for its match (#4663): its
 * own shrine, the foe's Guild Lord, where its own flag starts, and every
 * shared objective and relic. A ghost's start and a guard it need not.
 */
const mustReach = (objective: MapData["objectives"][number], team: number): boolean => {
  switch (objective.kind) {
    case "resurrection-shrine":
    case "flag-spawn":
      return objective.team === team;
    case "guild-lord":
      return objective.team !== team;
    case "ghost-spawn":
    case "guard":
    case "start-line":
      return false;
    default:
      return true;
  }
};

/** Where round an objective a body may stand to reach it: its centre, then two rings inside reach. */
const REACH_SPOTS: readonly Vec2[] = [
  { x: 0, y: 0 },
  ...[0.5, 0.9].flatMap((fraction) =>
    Array.from({ length: 16 }, (_, index) => ({
      x: Math.cos((index * Math.PI) / 8) * fraction * BUNDLE_REACH_UNITS,
      y: Math.sin((index * Math.PI) / 8) * fraction * BUNDLE_REACH_UNITS,
    })),
  ),
];

/**
 * Every objective of `map` some spawn of its cannot walk into reach of, on
 * the objective's layer, with `walled`'s walls (#4663).
 */
const unreached = (map: MapData, walled: MapData): string[] => {
  const finder = layeredFinder(walled, RADIUS);
  return map.spawnPoints.flatMap((spawn) => {
    const reachable = finder.reachableFrom(spawn.position, spawn.layer);
    return map.objectives.flatMap((objective) =>
      objective.kind === "start-line" ||
      !mustReach(objective, spawn.team) ||
      REACH_SPOTS.some((spot) => reachable.has(Vec.add(objective.position, spot), objective.layer))
        ? []
        : [`${JSON.stringify(spawn.position)} to ${JSON.stringify(objective)}`],
    );
  });
};

const near = (a: Vec2, b: Vec2): boolean => Vec.distance(a, b) <= TOLERANCE;

const sameSegment = (a: Segment, b: Segment): boolean =>
  (near(a.a, b.a) && near(a.b, b.b)) || (near(a.a, b.b) && near(a.b, b.a));

describe.each(MAPS.map((map) => [map.id, map] as const))("%s (#444)", (_, map) => {
  const walls = allWallSegments(map.walls);
  const bounds = { width: map.width, height: map.height };

  it.skipIf(REBUILT.has(map.id))(
    "is the same map turned half round its centre: walls, spawns and shrines, the teams swapped",
    () => {
      for (const wall of walls) {
        const image = { a: turned(map, wall.a), b: turned(map, wall.b) };
        expect(
          walls.some((other) => sameSegment(other, image)),
          JSON.stringify(wall),
        ).toBe(true);
      }
      // A third base (#2700) has no image: the turn swaps the first two teams.
      for (const spawn of map.spawnPoints.filter((each) => each.team !== 2)) {
        const image = turned(map, spawn.position);
        expect(
          map.spawnPoints.some((other) => other.team !== spawn.team && near(other.position, image)),
          JSON.stringify(spawn),
        ).toBe(true);
      }
      for (const objective of map.objectives.filter((each) => !ofThirdBase(each))) {
        const image = turned(map, objective.position);
        // A shared objective, the flag stand (#1225), the altar (#1374) or a
        // capture point (#1378), has another of its kind at its image, or is it.
        const mirrored = map.objectives.some(
          (other) =>
            other.kind === objective.kind &&
            ("team" in other && "team" in objective ? other.team !== objective.team : true) &&
            near(other.position, image),
        );
        expect(mirrored, JSON.stringify(objective)).toBe(true);
      }
    },
  );

  it("has at least three spawns a team, each clear of every wall by a body", () => {
    for (const team of [0, 1]) {
      expect(map.spawnPoints.filter((spawn) => spawn.team === team).length).toBeGreaterThanOrEqual(
        3,
      );
    }
    // Each on its own layer (#3344): clear of that layer's walls, on that layer's floor.
    const layerWalls = matchLayers(map).walls;
    const graphs = mapNavGraphs(map, RADIUS);
    for (const { position, layer } of map.spawnPoints) {
      for (const wall of layerWalls[layer] ?? []) {
        expect(
          distancePointToSegment(position, wall),
          JSON.stringify(position),
        ).toBeGreaterThanOrEqual(RADIUS);
      }
      const graph = graphs[layer];
      if (graph === undefined) throw new Error(`no layer ${String(layer)}`);
      // On the map, and not inside a wall's outline either.
      expect(nearestStandable(graph, position)).toEqual(position);
    }
  });

  it("lets every spawn walk to every other", () => {
    const finder = layeredFinder(map, RADIUS);
    for (const from of map.spawnPoints) {
      for (const to of map.spawnPoints) {
        if (from !== to) {
          expect(
            finder.find(from.position, from.layer, to.position, to.layer),
            `${JSON.stringify(from.position)} to ${JSON.stringify(to.position)}`,
          ).toBeDefined();
        }
      }
    }
  });

  it("lets every spawn walk into reach of every objective it needs, every gate shut (#4663)", () => {
    expect(unreached(map, asLoaded(map))).toEqual([]);
  });

  it("lands a body off every drop-off clear of every wall below but the cliff it drops down (#3688)", () => {
    const graphs = mapNavGraphs(map, RADIUS);
    for (const dropOff of matchLayers(map).dropOffs) {
      const below = graphs[dropOff.layer - 1];
      if (below === undefined) throw new Error(`no layer under ${String(dropOff.layer)}`);
      const { landing } = dropOffEnds(dropOff, RADIUS);
      for (const wall of below.walls.flatMap((each) =>
        pastEdge(each, dropOff.edge, dropOff.outward),
      )) {
        expect(
          distancePointToSegment(landing, wall),
          JSON.stringify(dropOff.edge),
        ).toBeGreaterThanOrEqual(LANDING_CLEARANCE);
      }
    }
  });

  it("lets a fighter at each spawn reach the enemy across the arena and hit, without snagging", () => {
    // Swords, so every hit is a walk into reach: ~26 s across a 4800-wide arena, so 30 s for
    // each 4800 of width; the large arenas (#2609) walk ~33 s.
    const sworded = STARTER_BUILDS.find((build) => build.name === "June Star Burst (W/E)");
    if (sworded === undefined) throw new Error("no June Star Burst (W/E)");
    const fighter = loadoutOf(sworded);
    expect(fighter.equipment.weaponSets[0].mainHand.weaponId).toBe("sword");
    const ruleset = MINIMAL_GW_INSPIRED_PVP_V1;
    const resolved = resolveLoadout(
      {
        primaryProfession: fighter.primaryProfession,
        secondaryProfession: fighter.secondaryProfession,
        allocatedRanks: fighter.attributeRanks,
        equipment: fighter.equipment,
      },
      ruleset.combat,
    );
    const team0 = map.spawnPoints.filter((spawn) => spawn.team === 0);
    for (const [k, spawn] of team0.entries()) {
      // The enemy spawn across from it: on a turned map, its image.
      const image = turned(map, spawn.position);
      const across = map.spawnPoints
        .filter((other) => other.team === 1)
        .reduce((best, other) =>
          Vec.distance(other.position, image) < Vec.distance(best.position, image) ? other : best,
        );
      const sim = new MatchSimulation({
        seed: `reach-${String(k)}`,
        ruleset,
        walls,
        layers: matchLayers(map),
        bounds,
        participants: [
          { id: "a", team: 0, at: spawn },
          { id: "b", team: 1, at: across },
        ].map(({ id, team, at }) => ({
          id,
          team,
          skillBar: [],
          attributeRanks: resolved.attributeRanks,
          equipment: resolved.weaponSets[0].equipment,
          baseEnergyPips: resolved.weaponSets[0].baseEnergyPips,
          maxHealth: 1e7,
          spawn: at.position,
          layer: at.layer,
          facing: 0,
        })),
      });
      sim.requestAttack("a", "b");
      let hit = false;
      const seconds = 30 * Math.max(1, map.width / 4800);
      for (let tick = 0; tick < seconds * ruleset.tickRateHz && !hit; tick += 1) {
        hit = sim
          .step(1 / ruleset.tickRateHz)
          .log.some((entry) =>
            entry.events.some((event) => event.kind === "damage" && event.targetId === "b"),
          );
      }
      expect(hit, `from ${JSON.stringify(spawn.position)}`).toBe(true);
    }
  });

  it.runIf(NEW_ARENAS.has(map.id))(
    "keeps every spawn at least two longbow ranges from the nearest enemy spawn",
    () => {
      for (const spawn of map.spawnPoints) {
        const nearest = Math.min(
          ...map.spawnPoints
            .filter((other) => other.team !== spawn.team)
            .map((other) => Vec.distance(spawn.position, other.position)),
        );
        expect(nearest, JSON.stringify(spawn)).toBeGreaterThanOrEqual(2 * LONG_BOW_RANGE);
      }
    },
  );
});

describe.each([...mapsIn("tutorial"), ...mapsIn("training")].map((map) => [map.id, map] as const))(
  "%s, outside the arena set (#4663)",
  (_, map) => {
    it("lets every spawn walk to every other", () => {
      const finder = layeredFinder(map, RADIUS);
      for (const from of map.spawnPoints) {
        for (const to of map.spawnPoints) {
          expect(
            finder.find(from.position, from.layer, to.position, to.layer),
            `${JSON.stringify(from.position)} to ${JSON.stringify(to.position)}`,
          ).toBeDefined();
        }
      }
    });

    it("lets every spawn walk into reach of every objective it needs, every gate shut", () => {
      expect(unreached(map, asLoaded(map))).toEqual([]);
    });
  },
);

describe("the arena set (#444)", () => {
  it("is the two mode arenas of #2550, three of #444 (#2547 took the rest), the guild hall (#1222), Broken Tower (#2551), The Courtyard (#2552), Scarred Earth (#2551), the medium arenas Sandstone Steps and Frozen Crossing (#2604), Ashen Courtyard and Moss Vale (#2605) and the large Canthan Terraces and Sunken Bastion (#2607), Shiverpeak Pass and Elonian Plateau (#2609)", () => {
    expect(MAPS.map((map) => map.id).sort()).toEqual(
      [
        "ember-pits",
        "jungle-ruins",
        "guild-hall-isle",
        "broken-tower",
        "cinder-sanctum",
        "threefold-keep",
        "hall-of-heroes-king",
        "hall-of-heroes-relic",
        "hall-of-heroes-capture",
        "barrow-field",
        "elite-zaishen-battle",
        "hollow-deep",
        "blackwater-ford",
        "mosslit-cairns",
        "wardens-gallery",
        "brazen-causeway",
        "scarred-earth",
        "sandstone-steps",
        "frozen-crossing",
        "ashen-courtyard",
        "moss-vale",
        "canthan-terraces",
        "sunken-bastion",
        "shiverpeak-pass",
        "elonian-plateau",
        ...NEW_ARENAS,
      ].sort(),
    );
  });

  it("plays Kill Count on Ember Pits, Priest Annihilation on Jungle Ruins (#2550), Guild Battle on Guild Hall Isle, Relic Run on Broken Tower, King of the Hill on The Courtyard and Hall of Heroes (#2552), Capture Points on Scarred Earth and Annihilation everywhere else (#476, #1186, #1222, #1374, #1377, #1378, #2551, #2552)", () => {
    expect(MAPS.filter((map) => map.mode === "kill-count").map((map) => map.id)).toEqual([
      "ember-pits",
    ]);
    expect(MAPS.filter((map) => map.mode === "priest-annihilation").map((map) => map.id)).toEqual([
      "barrow-field",
      "blackwater-ford",
      "brazen-causeway",
      "jungle-ruins",
    ]);
    expect(MAPS.filter((map) => map.mode === "guild-battle").map((map) => map.id)).toEqual([
      "guild-hall-isle",
    ]);
    expect(MAPS.filter((map) => map.mode === "relic-run").map((map) => map.id)).toEqual([
      "broken-tower",
      "cinder-sanctum",
      "hall-of-heroes-relic",
    ]);
    expect(MAPS.filter((map) => map.mode === "king-of-the-hill").map((map) => map.id)).toEqual([
      "hall-of-heroes-king",
      "threefold-keep",
    ]);
    expect(MAPS.filter((map) => map.mode === "capture-points").map((map) => map.id)).toEqual([
      "hall-of-heroes-capture",
      "mosslit-cairns",
      "scarred-earth",
      "wardens-gallery",
    ]);
    expect(MAPS.filter((map) => map.mode === "annihilation")).toHaveLength(MAPS.length - 15);
  });
});

describe("Guild Hall Isle (#1222, #3445)", () => {
  const isle = MAPS.find((map) => map.id === "guild-hall-isle");
  if (isle === undefined) throw new Error("no guild-hall-isle");
  const finder = layeredFinder(isle, RADIUS);

  it("seats eight a team, for an 8v8", () => {
    for (const team of [0, 1]) {
      expect(isle.spawnPoints.filter((spawn) => spawn.team === team)).toHaveLength(8);
    }
  });

  it("lets every spawn walk to the enemy Guild Lord, up on his hall", () => {
    for (const spawn of isle.spawnPoints) {
      const lord = isle.objectives.find(
        (objective) => objective.kind === "guild-lord" && objective.team !== spawn.team,
      );
      if (lord === undefined) throw new Error(`no enemy lord for team ${String(spawn.team)}`);
      expect(
        finder.find(spawn.position, spawn.layer, lord.position, lord.layer),
        JSON.stringify(spawn),
      ).toBeDefined();
    }
  });

  it("guards each base as GW1 does, point-symmetric (#1223)", () => {
    const centre = { x: isle.width / 2, y: isle.height / 2 };
    const guards = isle.objectives.flatMap((objective) =>
      objective.kind === "guard" ? [objective] : [],
    );
    for (const team of [0, 1]) {
      const roles = guards.filter((each) => each.team === team).map((each) => each.role);
      expect(roles.sort()).toEqual([
        "archer",
        "archer",
        "archer",
        "bodyguard",
        "footman",
        "footman",
        "knight",
        "knight",
      ]);
      const lord = isle.objectives.find(
        (objective) => objective.kind === "guild-lord" && objective.team === team,
      );
      if (lord === undefined) throw new Error(`no lord for team ${String(team)}`);
      for (const near of guards.filter(
        (each) => each.team === team && (each.role === "bodyguard" || each.role === "knight"),
      )) {
        expect(
          Math.hypot(near.position.x - lord.position.x, near.position.y - lord.position.y),
        ).toBeLessThanOrEqual(150);
      }
    }
    for (const each of guards.filter((guard) => guard.team === 0)) {
      const mirror = {
        x: 2 * centre.x - each.position.x,
        y: 2 * centre.y - each.position.y,
      };
      expect(
        guards.some(
          (other) =>
            other.team === 1 &&
            other.role === each.role &&
            other.position.x === mirror.x &&
            other.position.y === mirror.y,
        ),
        JSON.stringify(each),
      ).toBe(true);
    }
  });

  it("leaves every spawn a clear walk out of its base, past its own guards (#1294)", () => {
    const { creatureRadius, playerRadius } = MINIMAL_GW_INSPIRED_PVP_V1.collision;
    const stand = isle.objectives.find((objective) => objective.kind === "flag-stand");
    if (stand === undefined) throw new Error("no flag stand");
    for (const spawn of isle.spawnPoints) {
      const path = finder.find(spawn.position, spawn.layer, stand.position, stand.layer);
      if (path === undefined) throw new Error(`no way out from ${JSON.stringify(spawn)}`);
      path.forEach((point, index) => {
        const from = index === 0 ? { ...spawn.position, layer: spawn.layer } : path[index - 1];
        if (from === undefined) return;
        const out: Segment = { a: from, b: point };
        for (const guard of isle.objectives) {
          if (guard.kind !== "guard" || guard.team !== spawn.team) continue;
          if (guard.layer !== from.layer && guard.layer !== point.layer) continue;
          expect(
            distancePointToSegment(guard.position, out),
            JSON.stringify({ spawn, guard }),
          ).toBeGreaterThanOrEqual(playerRadius + creatureRadius);
        }
      });
    }
  });

  it("keeps a 200-unit circle round the flag stand clear on its dais's layer", () => {
    const stand = isle.objectives.find((objective) => objective.kind === "flag-stand");
    if (stand === undefined) throw new Error("no flag stand");
    for (const wall of allWallSegments(isle.walls.filter((each) => each.layer === stand.layer))) {
      expect(distancePointToSegment(stand.position, wall)).toBeGreaterThan(200);
    }
  });

  it("puts the flag stand at the centre, and lets each flag walk to it (#1225)", () => {
    const stand = isle.objectives.find((objective) => objective.kind === "flag-stand");
    expect(stand?.position).toEqual({ x: isle.width / 2, y: isle.height / 2 });
    const spawns = isle.objectives.filter((objective) => objective.kind === "flag-spawn");
    expect(spawns.map((spawn) => spawn.team).sort()).toEqual([0, 1]);
    for (const spawn of spawns) {
      const shrine = isle.objectives.find(
        (objective) => objective.kind === "resurrection-shrine" && objective.team === spawn.team,
      );
      if (shrine === undefined || stand === undefined) throw new Error("no shrine or stand");
      expect(Vec.distance(spawn.position, shrine.position)).toBeLessThan(200);
      expect(
        finder.find(spawn.position, spawn.layer, stand.position, stand.layer),
        JSON.stringify(spawn),
      ).toBeDefined();
    }
  });
});
describe("Scarred Earth (#3440)", () => {
  const earth = loadMap("scarred-earth");
  const middle = earth.width / 2;
  const points = earth.objectives.flatMap((objective) =>
    objective.kind === "capture-point" ? [objective] : [],
  );
  const mirrored = (point: Vec2): Vec2 => ({ x: earth.width - point.x, y: point.y });
  const craters = earth.pits.filter((pit) => pit.id.endsWith("-crater"));
  /** The map as loaded: every trench gate shut, every palisade standing. */
  const shut: MapData = {
    ...earth,
    walls: [
      ...earth.walls,
      ...earth.gates.map(({ wall }) => wall),
      ...(earth.breakables ?? []).map(({ wall }) => wall),
    ],
  };

  it("seats eight a team on the ground for 4v4 and 8v8, the east camp the west's mirror", () => {
    expect(earth.teamSizes).toEqual([4, 8]);
    for (const team of [0, 1]) {
      const own = earth.spawnPoints.filter((spawn) => spawn.team === team);
      expect(own).toHaveLength(8);
      for (const spawn of own) expect(spawn.layer).toBe(earth.groundLayer);
    }
    for (const spawn of earth.spawnPoints.filter((each) => each.team === 0)) {
      expect(
        earth.spawnPoints.some(
          (other) => other.team === 1 && near(other.position, mirrored(spawn.position)),
        ),
        JSON.stringify(spawn),
      ).toBe(true);
    }
  });

  it("has five points: the centre on the great deck on the axis, two mirrored pairs on the hulks", () => {
    expect(points).toHaveLength(5);
    const centre = points.filter((point) => point.position.x === middle);
    expect(centre).toEqual([{ kind: "capture-point", layer: 3, position: { x: middle, y: 1400 } }]);
    for (const point of points.filter((each) => each.position.x !== middle)) {
      expect(point.layer).toBe(2);
      expect(
        points.some((other) => other !== point && near(other.position, mirrored(point.position))),
        JSON.stringify(point),
      ).toBe(true);
    }
  });

  it("is the same map mirrored east to west: walls, decks, ramps, pits, tunnels and gates", () => {
    const image = (shape: Parameters<typeof wallToSegments>[0]) =>
      wallToSegments(shape).map(({ a, b }) => ({ a: mirrored(a), b: mirrored(b) }));
    const all = [
      ...earth.walls,
      ...earth.decks.map(({ footprint }) => footprint),
      ...earth.transitions.map(({ area }) => area),
      ...earth.pits.map(({ footprint }) => footprint),
      ...earth.tunnels.map(({ footprint }) => footprint),
      ...earth.gates.map(({ wall }) => wall),
      ...(earth.breakables ?? []).map(({ wall }) => wall),
    ];
    const sides = all.flatMap((shape) => wallToSegments(shape));
    for (const shape of all) {
      for (const side of image(shape)) {
        expect(
          sides.some((other) => sameSegment(other, side)),
          JSON.stringify(shape),
        ).toBe(true);
      }
    }
  });

  it("mirrors every lever, the twin opening the same trench's gates", () => {
    const levers = earth.switches ?? [];
    expect(levers).toHaveLength(4);
    for (const lever of levers) {
      const image = mirrored(lever.position);
      const twin = levers.find(
        ({ position }) => Math.abs(position.x - image.x) < 1 && Math.abs(position.y - image.y) < 1,
      );
      expect(twin?.layer, lever.id).toBe(lever.layer);
      expect(twin?.targets, lever.id).toEqual(lever.targets);
    }
  });

  it("puts a crater beside every point's hulk, ten craters in all, each with a slope out", () => {
    expect(craters).toHaveLength(10);
    for (const crater of craters) {
      expect(
        earth.transitions.filter(
          ({ to, area }) => to === earth.groundLayer && shapesOverlap(area, crater.footprint),
        ),
        crater.id,
      ).not.toHaveLength(0);
    }
    for (const point of points) {
      const hulk = earth.decks.find(
        (deck) => deck.layer === 2 && pointInShape(point.position, deck.footprint),
      );
      if (hulk === undefined) throw new Error(`no hulk under ${JSON.stringify(point)}`);
      const gap = Math.min(
        ...craters.flatMap((crater) =>
          shapeVertices(crater.footprint).flatMap((corner) =>
            wallToSegments(hulk.footprint).map((side) => distancePointToSegment(corner, side)),
          ),
        ),
      );
      expect(gap, hulk.id).toBeLessThanOrEqual(200);
    }
  });

  it("keeps every spawn 200 or more from every zone and crater", () => {
    const keepOff = [
      ...(earth.zones ?? []).map(({ area }) => area),
      ...craters.map(({ footprint }) => footprint),
    ];
    for (const { position } of earth.spawnPoints) {
      for (const area of keepOff) {
        expect(pointInShape(position, area)).toBe(false);
        for (const side of wallToSegments(area)) {
          expect(
            distancePointToSegment(position, side),
            JSON.stringify(position),
          ).toBeGreaterThanOrEqual(200);
        }
      }
    }
  });

  it("lets every spawn walk to every point with the trench gates shut and the palisades standing", () => {
    const finder = layeredFinder(shut, RADIUS);
    for (const spawn of earth.spawnPoints) {
      for (const point of points) {
        expect(
          finder.find(spawn.position, spawn.layer, point.position, point.layer),
          JSON.stringify([spawn, point]),
        ).toBeDefined();
      }
    }
  });

  it("gives each hulk point two stairs up, and the great deck one from each side", () => {
    for (const point of points.filter(({ layer }) => layer === 2)) {
      const hulk = earth.decks.find(
        (deck) => deck.layer === 2 && pointInShape(point.position, deck.footprint),
      );
      if (hulk === undefined) throw new Error("no hulk");
      expect(
        earth.transitions.filter(({ to, area }) => to === 2 && shapesOverlap(area, hulk.footprint)),
        hulk.id,
      ).toHaveLength(2);
    }
    expect(earth.transitions.filter(({ to }) => to === 3)).toHaveLength(2);
  });
});

describe("Threefold Keep (#2699, #3443)", () => {
  const keep = MAPS.find((map) => map.id === "threefold-keep");
  if (keep === undefined) throw new Error("no threefold-keep");
  const altar = keep.objectives.find((objective) => objective.kind === "altar");
  if (altar === undefined) throw new Error("no altar on threefold-keep");
  const gates = keep.gates.map((gate) => gate.id).sort();

  it("seats three teams of eight, each with a ghost, and plays the Keep's rules", () => {
    expect(keep).toMatchObject({ teams: 3, keep: true, teamSizes: [4, 8] });
    for (const team of [0, 1, 2]) {
      expect(keep.spawnPoints.filter((spawn) => spawn.team === team)).toHaveLength(8);
      expect(
        keep.objectives.filter(
          (objective) => objective.kind === "ghost-spawn" && objective.team === team,
        ),
      ).toHaveLength(1);
    }
  });

  it("raises the altar on the tower over the hill, at the centre", () => {
    expect(altar).toMatchObject({ layer: 3, position: { x: keep.width / 2, y: keep.height / 2 } });
    expect(keep.decks.find((deck) => deck.id === "tower")?.layer).toBe(3);
    expect(keep.decks.find((deck) => deck.id === "hill")?.layer).toBe(2);
  });

  it("shuts the three approaches' gates, and any one lever opens all three", () => {
    expect(gates).toEqual(["north-gate", "south-east-gate", "south-west-gate"]);
    for (const gate of keep.gates) expect(gate.opener, gate.id).toEqual({ kind: "switch" });
    expect(keep.switches).toHaveLength(3);
    for (const lever of keep.switches ?? [])
      expect([...lever.targets].sort(), lever.id).toEqual(gates);
  });

  it("lets every spawn walk up to the altar with every gate shut", () => {
    const shut = { ...keep, walls: [...keep.walls, ...keep.gates.map((gate) => gate.wall)] };
    const finder = layeredFinder(shut, RADIUS);
    for (const spawn of keep.spawnPoints) {
      expect(
        finder.find(spawn.position, spawn.layer, altar.position, altar.layer),
        JSON.stringify(spawn),
      ).toBeDefined();
    }
  });
});

describe("the Hall's three maps (#2700, #3442)", () => {
  const halls = ["king", "relic", "capture"].map((mode) => loadMap(`hall-of-heroes-${mode}`));
  const [king] = halls;
  if (king === undefined) throw new Error("no hall-of-heroes-king");

  it("are one place: the same outline, layers, structures, walls and spawns, for three teams", () => {
    for (const map of halls) {
      expect(map).toMatchObject({
        name: "Hall of Heroes",
        teams: 3,
        teamSizes: [8],
        halls: true,
        width: 5000,
        height: 4400,
        biome: "hall",
        ascentAct: "heavenly",
        layers: 4,
        groundLayer: 1,
        bounds: king.bounds,
        pits: king.pits,
        tunnels: king.tunnels,
        decks: king.decks,
        overhangs: king.overhangs,
        transitions: king.transitions,
        dropOffs: king.dropOffs,
        walls: king.walls,
        water: king.water,
        zones: king.zones,
        gates: king.gates,
        switches: king.switches,
        breakables: king.breakables,
        spawnPoints: king.spawnPoints,
      });
    }
  });

  it("keeps each file's own objectives: the dais centre and a court spot per team", () => {
    const centre = { x: 2500, y: 2200 };
    const kinds = halls.map((map) =>
      map.objectives.map(({ kind }) => kind).sort((a, b) => a.localeCompare(b)),
    );
    expect(kinds).toEqual([
      ["altar", "ghost-spawn", "ghost-spawn", "ghost-spawn"],
      ["altar", "relic-spawn", "relic-spawn", "relic-spawn"],
      [
        "capture-point",
        "capture-point",
        "capture-point",
        "capture-point",
        "resurrection-shrine",
        "resurrection-shrine",
        "resurrection-shrine",
      ],
    ]);
    for (const map of halls) {
      expect(
        map.objectives.some(
          (each) =>
            (each.kind === "altar" || each.kind === "capture-point") &&
            each.layer === 3 &&
            near(each.position, centre),
        ),
        map.id,
      ).toBe(true);
    }
  });

  it("has 4 capture points: the dais and the three galleries, two of them the third base's", () => {
    const points = halls[2]?.objectives.filter((each) => each.kind === "capture-point") ?? [];
    expect(points).toHaveLength(4);
    // A two-team match keeps the dais and the gallery between the first two bases.
    expect(points.filter((each) => each.base === 2)).toHaveLength(2);
    expect(points.filter((each) => each.layer === 2)).toHaveLength(3);
  });

  it("puts each court objective nearer its own spawns than any other team's", () => {
    for (const map of halls) {
      for (const objective of map.objectives) {
        if (!("team" in objective)) continue;
        const nearest = map.spawnPoints.reduce((best, spawn) =>
          Vec.distance(spawn.position, objective.position) <
          Vec.distance(best.position, objective.position)
            ? spawn
            : best,
        );
        expect(nearest.team, `${map.id} ${objective.kind}`).toBe(objective.team);
      }
    }
  });

  it("has a crypt door at each mouth, shut as loaded, and each team's lever opens all three", () => {
    expect(king.gates).toHaveLength(3);
    expect(king.switches).toHaveLength(3);
    const doors = king.gates.map(({ id }) => id).sort((a, b) => a.localeCompare(b));
    for (const lever of king.switches ?? []) {
      expect(
        [...lever.targets].sort((a, b) => a.localeCompare(b)),
        lever.id,
      ).toEqual(doors);
    }
    for (const gate of king.gates) {
      expect(gate.wall.layer, gate.id).toBe(0);
      expect(
        king.tunnels.some(({ footprint }) => shapesOverlap(footprint, gate.wall)) ||
          king.pits.some(({ footprint }) => shapesOverlap(footprint, gate.wall)),
        gate.id,
      ).toBe(true);
    }
  });

  it("uses no lift, and counts 3 doors and 3 breakable walls: 6 toggles", () => {
    expect(king.transitions.filter(({ lift }) => lift !== null)).toEqual([]);
    expect(king.gates.length + (king.breakables?.length ?? 0)).toBe(6);
  });

  it("raises the altar on a dais of six stairs over a plinth, every team reaching it", () => {
    expect(king.transitions.filter(({ to }) => to === 3)).toHaveLength(6);
    const finder = layeredFinder(king, RADIUS);
    for (const team of [0, 1, 2]) {
      const spawn = king.spawnPoints.find((each) => each.team === team);
      if (spawn === undefined) throw new Error(`no spawn for team ${String(team)}`);
      expect(finder.find(spawn.position, spawn.layer, { x: 2500, y: 2200 }, 3)).toBeDefined();
    }
  });
});

describe("Cinder Sanctum (#2695)", () => {
  const sanctum = MAPS.find((each) => each.id === "cinder-sanctum");
  if (sanctum === undefined) throw new Error("no cinder-sanctum");

  it("carries the foe's relic to its own ghost, with no altar", () => {
    expect([sanctum.relicTarget, sanctum.relicCarry]).toEqual(["own-ghost", "foe"]);
    expect(sanctum.objectives.some((each) => each.kind === "altar")).toBe(false);
  });

  it("keeps its nav graph to 600 nodes", () => {
    const bounds = { width: sanctum.width, height: sanctum.height };
    const graph = buildNavGraph(allWallSegments(sanctum.walls), bounds, RADIUS, []);
    expect(graph.nodes.length).toBeLessThanOrEqual(600);
  });
});

describe("the ramps of every layered map (ADR-0051)", () => {
  const layered = [
    ...loadAllMaps(),
    mapDataSchema.parse(layerTest),
    mapDataSchema.parse(structuresData),
  ].filter((map) => map.layers > 1);

  it.each(layered.map((map) => [map.id, map] as const))(
    "%s links both layers at every ramp",
    (_, map) => {
      const withRamps = layeredFinder(map, RADIUS).nodeCount;
      const without = layeredFinder({ ...map, transitions: [] }, RADIUS).nodeCount;
      expect(withRamps - without).toBeGreaterThanOrEqual(2 * map.transitions.length);
    },
  );

  // Pulling a deck in from the outline once left Ashen Courtyard's barbican
  // stairs topping out into a gap (#4815).
  const STEP = { n: [0, -1], s: [0, 1], e: [1, 0], w: [-1, 0] } as const;
  it.each(layered.map((map) => [map.id, map] as const))(
    "%s tops every stair above the ground out onto a deck",
    (_, map) => {
      for (const { id, area, to, uphill } of map.transitions) {
        if (area.kind !== "rect" || to <= map.groundLayer) continue;
        const [dx, dy] = STEP[uphill];
        const half = (dx === 0 ? area.height : area.width) / 2 + 4;
        const head = {
          x: area.x + area.width / 2 + dx * half,
          y: area.y + area.height / 2 + dy * half,
        };
        const decked = map.decks.some(
          (deck) => deck.layer === to && pointInShape(head, deck.footprint),
        );
        expect(decked, `${id} ${String(head.x)},${String(head.y)}`).toBe(true);
      }
    },
  );
});

describe("the indoor shapes of every map (#4721)", () => {
  const lit = [...loadAllMaps(), ...mapsIn("tutorial"), ...mapsIn("training")];

  it.each(lit.map((map) => [map.id, map] as const))(
    "%s darkens no deck of an indoor shape's own layer: a deck there stands in the sun",
    (_, map) => {
      for (const { layer, footprint } of map.lighting?.indoor ?? []) {
        const decks = map.decks.filter((deck) => deck.layer === layer);
        const xs = shapeVertices(footprint).map(({ x }) => x);
        const ys = shapeVertices(footprint).map(({ y }) => y);
        for (let x = Math.min(...xs) + 5; x < Math.max(...xs); x += 10) {
          for (let y = Math.min(...ys) + 5; y < Math.max(...ys); y += 10) {
            if (!pointInShape({ x, y }, footprint)) continue;
            for (const deck of decks) {
              expect(
                pointInShape({ x, y }, deck.footprint),
                `${deck.id} at ${String(x)},${String(y)}`,
              ).toBe(false);
            }
          }
        }
      }
    },
  );
});

describe("The Warden's Gallery (#3441)", () => {
  const gallery = loadMap("wardens-gallery");
  const middle = gallery.width / 2;
  const points = gallery.objectives.flatMap((objective) =>
    objective.kind === "capture-point" ? [objective] : [],
  );
  const mirrored = (point: Vec2): Vec2 => ({ x: gallery.width - point.x, y: point.y });
  /** The map as loaded: every undercroft gate shut, every statue standing. */
  const shut: MapData = {
    ...gallery,
    walls: [
      ...gallery.walls,
      ...gallery.gates.map(({ wall }) => wall),
      ...(gallery.breakables ?? []).map(({ wall }) => wall),
    ],
  };

  it("seats eight a team on the floor for 8v8, the east vestibule the west's mirror", () => {
    expect(gallery.teamSizes).toEqual([8]);
    for (const team of [0, 1]) {
      const own = gallery.spawnPoints.filter((spawn) => spawn.team === team);
      expect(own).toHaveLength(8);
      for (const spawn of own) expect(spawn.layer).toBe(gallery.groundLayer);
    }
    for (const spawn of gallery.spawnPoints.filter((each) => each.team === 0)) {
      expect(
        gallery.spawnPoints.some(
          (other) => other.team === 1 && near(other.position, mirrored(spawn.position)),
        ),
        JSON.stringify(spawn),
      ).toBe(true);
    }
  });

  it("has seven points: the centre on the great plinth's top, a mirrored trio a team", () => {
    expect(points).toHaveLength(7);
    expect(points.filter((point) => point.position.x === middle)).toEqual([
      { kind: "capture-point", layer: 3, position: { x: middle, y: 1250 } },
    ]);
    const west = points.filter((point) => point.position.x < middle);
    expect(west.map(({ layer }) => layer)).toEqual([1, 2, 1]);
    for (const point of points.filter((each) => each.position.x !== middle)) {
      expect(
        points.some(
          (other) => other.layer === point.layer && near(other.position, mirrored(point.position)),
        ),
        JSON.stringify(point),
      ).toBe(true);
    }
  });

  it("is the same map mirrored east to west: walls, decks, stairs, pits, undercrofts and gates", () => {
    const image = (shape: Parameters<typeof wallToSegments>[0]) =>
      wallToSegments(shape).map(({ a, b }) => ({ a: mirrored(a), b: mirrored(b) }));
    const all = [
      ...gallery.walls,
      ...gallery.decks.map(({ footprint }) => footprint),
      ...gallery.transitions.map(({ area }) => area),
      ...gallery.pits.map(({ footprint }) => footprint),
      ...gallery.tunnels.map(({ footprint }) => footprint),
      ...gallery.gates.map(({ wall }) => wall),
      ...(gallery.breakables ?? []).map(({ wall }) => wall),
      ...(gallery.water ?? []).map(({ area }) => area),
    ];
    const sides = all.flatMap((shape) => wallToSegments(shape));
    for (const shape of all) {
      for (const side of image(shape)) {
        expect(
          sides.some((other) => sameSegment(other, side)),
          JSON.stringify(shape),
        ).toBe(true);
      }
    }
  });

  it("puts four levers on the great plinth's base, each twin opening the same undercroft's gates", () => {
    const levers = gallery.switches ?? [];
    const base = gallery.decks.find(({ id }) => id === "great-plinth-base");
    if (base === undefined) throw new Error("no great-plinth-base");
    expect(levers).toHaveLength(4);
    for (const lever of levers) {
      expect(lever.layer, lever.id).toBe(base.layer);
      expect(pointInShape(lever.position, base.footprint), lever.id).toBe(true);
      const image = mirrored(lever.position);
      const twin = levers.find(
        ({ position }) => Math.abs(position.x - image.x) < 1 && Math.abs(position.y - image.y) < 1,
      );
      expect(twin?.targets, lever.id).toEqual(lever.targets);
    }
  });

  it("keeps every spawn 200 or more from every zone and pool", () => {
    const keepOff = [
      ...(gallery.zones ?? []).map(({ area }) => area),
      ...(gallery.water ?? []).map(({ area }) => area),
    ];
    for (const { position } of gallery.spawnPoints) {
      for (const area of keepOff) {
        expect(pointInShape(position, area)).toBe(false);
        for (const side of wallToSegments(area)) {
          expect(
            distancePointToSegment(position, side),
            JSON.stringify(position),
          ).toBeGreaterThanOrEqual(200);
        }
      }
    }
  });

  it("lets every spawn walk to every point with the undercroft gates shut and the statues standing", () => {
    const finder = layeredFinder(shut, RADIUS);
    for (const spawn of gallery.spawnPoints) {
      for (const point of points) {
        expect(
          finder.find(spawn.position, spawn.layer, point.position, point.layer),
          JSON.stringify([spawn, point]),
        ).toBeDefined();
      }
    }
  });

  it("climbs each plinth by a stair on every face, the great plinth's top by two, each balcony by one at each end", () => {
    const stairsOnto = (id: string): number => {
      const deck = gallery.decks.find((each) => each.id === id);
      if (deck === undefined) throw new Error(`no ${id}`);
      return gallery.transitions.filter(
        ({ to, area }) => to === deck.layer && shapesOverlap(area, deck.footprint),
      ).length;
    };
    for (const id of ["west-plinth", "east-plinth", "great-plinth-base"]) {
      expect(stairsOnto(id), id).toBe(4);
    }
    expect(stairsOnto("great-plinth-top")).toBe(2);
    for (const id of gallery.decks.map((deck) => deck.id).filter((id) => id.endsWith("-balcony"))) {
      expect(stairsOnto(id), id).toBe(2);
    }
  });
});

describe("the structures test map's looks by route (#3067, #3078)", () => {
  const structures = mapDataSchema.parse(structuresData);
  const finder = layeredFinder(structures, RADIUS);
  const spawn = { x: 100, y: 500 };

  it.each([
    ["the platform", { x: 300, y: 380 }, 2],
    ["the tower, up its ladder", { x: 435, y: 160 }, 3],
    ["the wall-walk", { x: 1000, y: 144 }, 2],
    ["the terrace", { x: 500, y: 780 }, 2],
    ["the log over the gorge", { x: 1000, y: 670 }, 2],
    ["the gorge's floor, under the log", { x: 1000, y: 560 }, 0],
    ["the stone bridge", { x: 1550, y: 480 }, 2],
    ["the plank bridge", { x: 1550, y: 785 }, 2],
    ["under the stone bridge", { x: 1550, y: 480 }, 1],
    ["the ledge", { x: 200, y: 1135 }, 2],
    ["the ruin, round its gap", { x: 980, y: 1280 }, 2],
    ["the ruin's gap, on the ground", { x: 910, y: 1280 }, 1],
    ["the arch's top", { x: 1330, y: 1215 }, 2],
    ["under the arch", { x: 1330, y: 1215 }, 1],
    ["the gatehouse roof", { x: 1800, y: 1100 }, 2],
    ["the passage under the gatehouse", { x: 1800, y: 1100 }, 1],
    ["the rooftop", { x: 300, y: 1500 }, 2],
    ["the end of the pier", { x: 1280, y: 1580 }, 2],
    ["the plinth", { x: 1710, y: 1640 }, 2],
  ] as const)("reaches %s from the ground", (_, to, layer) => {
    const route = finder.find(spawn, structures.groundLayer, to, layer);
    expect(route).toBeDefined();
    expect(route?.at(-1)).toMatchObject({ ...to, layer });
  });
});

describe("Training Heights' layers by route (#2973)", () => {
  const heights = mapDataSchema.parse(heightsData);
  const finder = layeredFinder(heights, RADIUS);
  const spawn = { x: 120, y: 450 };

  it.each([
    ["the west pit's floor", { x: 640, y: 590 }, 0],
    ["the tunnel", { x: 840, y: 585 }, 0],
    ["the east pit's floor", { x: 1060, y: 520 + 110 }, 0],
    ["the bridge", { x: 600, y: 450 }, 2],
    ["the platform", { x: 600, y: 210 }, 3],
  ] as const)("reaches %s from the ground", (_, to, layer) => {
    const route = finder.find(spawn, heights.groundLayer, to, layer);
    expect(route).toBeDefined();
    expect(route?.at(-1)).toMatchObject({ ...to, layer });
  });
});

describe("Tutorial Canyon playthrough (#4665)", () => {
  const canyon = mapDataSchema.parse(canyonData);
  const streams = (canyon.paving ?? []).filter(({ look }) => look === "lava");

  /** Whether `shape` ends east and west in one point, a tip, not an upright ruled edge. */
  const tapers = (shape: Parameters<typeof shapeVertices>[0]): boolean => {
    const xs = shapeVertices(shape).map(({ x }) => x);
    const ends = [Math.min(...xs), Math.max(...xs)];
    return ends.every((end) => xs.filter((x) => x === end).length === 1);
  };

  it("runs every lava stream out to a tip at each end, never a ruled square end", () => {
    expect(streams).toHaveLength(3);
    for (const { id, area } of streams) expect(tapers(area), id).toBe(true);
  });

  it("keeps each gorge's stream inside it, to its tips", () => {
    for (const [stream, gorge] of [
      ["lower-stream", "lower-gorge"],
      ["south-stream", "south-gorge"],
    ] as const) {
      const lava = streams.find(({ id }) => id === stream)?.area;
      const pit = canyon.pits.find(({ id }) => id === gorge)?.footprint;
      if (lava === undefined || pit === undefined) throw new Error(`no ${stream} or ${gorge}`);
      for (const point of shapeVertices(lava)) {
        expect(pointInShape(point, pit), `${stream} ${JSON.stringify(point)}`).toBe(true);
      }
    }
  });
});

describe("Guild Hall Isle playthrough (#4667)", () => {
  const isle = MAPS.find((map) => map.id === "guild-hall-isle");
  if (isle === undefined) throw new Error("no guild-hall-isle");
  const finder = layeredFinder(isle, RADIUS);
  const { creatureRadius } = MINIMAL_GW_INSPIRED_PVP_V1.collision;
  const npcs = isle.objectives.flatMap((objective) =>
    objective.kind === "guard" || objective.kind === "guild-lord" ? [objective] : [],
  );

  it("stands every guard and both Lords a body clear of every wall on their layer", () => {
    for (const npc of npcs) {
      for (const wall of allWallSegments(isle.walls.filter((each) => each.layer === npc.layer))) {
        expect(distancePointToSegment(npc.position, wall), JSON.stringify(npc)).toBeGreaterThan(
          creatureRadius,
        );
      }
    }
  });

  it("lets every guard and both Lords walk to the flag stand, none stranded off the fight", () => {
    const stand = isle.objectives.find((objective) => objective.kind === "flag-stand");
    if (stand === undefined) throw new Error("no flag stand");
    for (const npc of npcs) {
      expect(
        finder.find(npc.position, npc.layer, stand.position, stand.layer),
        JSON.stringify(npc),
      ).toBeDefined();
    }
  });
});

describe("Scarred Earth playthrough (#4673)", () => {
  const scarred = loadMap("scarred-earth");
  const shut = { ...scarred, walls: [...scarred.walls, ...scarred.gates.map(({ wall }) => wall)] };
  const firstSpawns = [0, 1].map((team) => {
    const spawn = scarred.spawnPoints.find((point) => point.team === team);
    if (spawn === undefined) throw new Error(`no spawn for team ${String(team)}`);
    return spawn;
  });
  const mirrored = ({ x, y }: Vec2): Vec2 => ({ x: scarred.width - x, y });

  /** How far `point` stands outside `shape`: 0 inside it. */
  const clearance = (point: Vec2, shape: Parameters<typeof wallToSegments>[0]): number =>
    pointInShape(point, shape)
      ? 0
      : Math.min(...wallToSegments(shape).map((edge) => distancePointToSegment(point, edge)));

  /** Every capture point and lever, each a place a player walks to, gates open or shut. */
  const places = [
    ...scarred.objectives.flatMap((objective) =>
      objective.kind === "capture-point"
        ? [
            [
              `the capture point at ${JSON.stringify(objective.position)}`,
              objective.position,
              objective.layer,
            ] as const,
          ]
        : [],
    ),
    ...(scarred.switches ?? []).map(({ id, position, layer }) => [id, position, layer] as const),
  ];

  it.each(places)("lets both teams walk onto %s, the gates open or shut", (_, to, layer) => {
    for (const finder of [layeredFinder(scarred, RADIUS), layeredFinder(shut, RADIUS)]) {
      for (const spawn of firstSpawns) {
        const route = finder.find(spawn.position, spawn.layer, to, layer);
        expect(route, `team ${String(spawn.team)}`).toBeDefined();
        expect(route?.at(-1)).toMatchObject({ ...to, layer });
      }
    }
  });

  // Cinders lay half in the sunken trenches, half on a stair's treads and half
  // out on the rock rim; each now lies wholly on the ground around it.
  it("lays every floor prop clear of the trenches, the stairs and the rock rim", () => {
    if (scarred.bounds.kind !== "outline") throw new Error("scarred-earth has no outline");
    const ground = { kind: "polygon", points: scarred.bounds.outline } as const;
    const sunk = [
      ...scarred.tunnels.map(({ footprint }) => footprint),
      ...scarred.transitions.map(({ area }) => area),
    ];
    const floor = scarred.decor.filter(
      (prop) => prop.layer === scarred.groundLayer && !WALL_DECOR_KINDS.includes(prop.kind),
    );
    expect(floor.length).toBeGreaterThan(0);
    for (const prop of floor) {
      for (const shape of sunk)
        expect(clearance(prop.at, shape), prop.id).toBeGreaterThanOrEqual(30);
      expect(pointInShape(prop.at, ground), prop.id).toBe(true);
      expect(
        Math.min(...wallToSegments(ground).map((edge) => distancePointToSegment(prop.at, edge))),
        prop.id,
      ).toBeGreaterThanOrEqual(60);
    }
  });

  // brazier-4 lit the east side of the north trench and left the west dark;
  // the map is mirrored east to west, so its fires are too.
  it("burns each fire across the map from a twin, so neither side is darker", () => {
    const fires = (scarred.lighting?.lights ?? []).filter(({ id }) =>
      ["torch-", "fire-", "brazier-"].some((prefix) => id.startsWith(prefix)),
    );
    for (const fire of fires) {
      const twin = mirrored(fire.position);
      const match = fires.find(
        (other) => other.layer === fire.layer && Vec.distance(other.position, twin) <= 1,
      );
      expect(match, fire.id).toBeDefined();
    }
  });

  it("lights each team's camp with a fire, not only the shrine's", () => {
    const fires = (scarred.lighting?.lights ?? []).filter(({ id }) => id.startsWith("brazier-"));
    for (const team of [0, 1]) {
      const lit = scarred.spawnPoints.some(
        (spawn) =>
          spawn.team === team &&
          fires.some(
            (fire) =>
              fire.layer === spawn.layer &&
              Vec.distance(fire.position, spawn.position) <= fire.radius,
          ),
      );
      expect(lit, `team ${String(team)}`).toBe(true);
    }
  });
});

describe("Blackwater Ford playthrough (#4679)", () => {
  const ford = loadMap("blackwater-ford");
  const twinned = (shape: Shape, others: readonly Shape[]): boolean => {
    const corners = shapeVertices(shape).map((corner) => turned(ford, corner));
    return others.some((other) =>
      corners.every((corner) => shapeVertices(other).some((at) => near(at, corner))),
    );
  };

  it("lays each mire on both banks, its rough half-turn twin, not on one team's alone", () => {
    // The reed mires are hand-drawn twins, not exact ones; a mire by one ford alone is 1385 off.
    const middle = (shape: Shape): Vec2 =>
      Vec.scale(shapeVertices(shape).reduce(Vec.add), 1 / shapeVertices(shape).length);
    for (const zone of ford.zones ?? []) {
      const to = turned(ford, middle(zone.area));
      const twin = (ford.zones ?? []).some(
        (other) => other.kind === zone.kind && Vec.distance(middle(other.area), to) <= 120,
      );
      expect(twin, zone.id).toBe(true);
    }
  });

  it("silts a weir on each team's side of the river, each the other's half-turn twin", () => {
    for (const weir of ford.breakables ?? []) {
      expect(
        twinned(
          weir.wall,
          (ford.breakables ?? []).map(({ wall }) => wall),
        ),
        weir.id,
      ).toBe(true);
    }
  });

  it("gives every bank wall and rock out on open ground its half-turn twin", () => {
    const open = ford.walls.filter(
      (wall) =>
        wall.layer === ford.groundLayer &&
        !ford.decks.some((deck) => shapesOverlap(wall, deck.footprint)),
    );
    expect(open.length).toBeGreaterThan(0);
    for (const wall of open) {
      expect(twinned(wall, open), JSON.stringify(shapeVertices(wall)[0])).toBe(true);
    }
  });
});

describe("Crossroads playthrough (#4666)", () => {
  const crossroads = loadMap("arena-crossroads");
  const shut = {
    ...crossroads,
    walls: [...crossroads.walls, ...crossroads.gates.map(({ wall }) => wall)],
  };
  const finders = [crossroads, shut].map((map) => layeredFinder(map, RADIUS));
  const firstSpawns = [0, 1].map((team) => {
    const spawn = crossroads.spawnPoints.find((point) => point.team === team);
    if (spawn === undefined) throw new Error(`no spawn for team ${String(team)}`);
    return spawn;
  });

  /** A point on every deck and down in the cellar, each a place a player walks to. */
  const places = [
    ["the west row's roofs", { x: 1100, y: 1150 }, 2],
    ["the tannery roof", { x: 1100, y: 1900 }, 2],
    ["the inn roof", { x: 3060, y: 1100 }, 2],
    ["the warehouse roof", { x: 3300, y: 1900 }, 2],
    ["the plank bridge", { x: 1285, y: 1510 }, 2],
    ["the stone bridge", { x: 3095, y: 1510 }, 2],
    ["the belfry", { x: 3275, y: 1015 }, 3],
    ["the gatehouse roof", { x: 2200, y: 420 }, 2],
    ["the cellar's west tunnel", { x: 1815, y: 1550 }, 0],
    ["the cellar's south tunnel", { x: 2150, y: 1855 }, 0],
  ] as const;

  it.each(places)("lets both teams walk onto %s, the portcullis open or shut", (_, to, layer) => {
    for (const finder of finders) {
      for (const spawn of firstSpawns) {
        const route = finder.find(spawn.position, spawn.layer, to, layer);
        expect(route, `team ${String(spawn.team)}`).toBeDefined();
        expect(route?.at(-1)).toMatchObject({ ...to, layer });
      }
    }
  });
});

describe("Broken Tower playthrough (#4668)", () => {
  const tower = loadMap("broken-tower");
  const shut = {
    ...tower,
    walls: [...tower.walls, ...tower.gates.map(({ wall }) => wall)],
  };
  const finders = [tower, shut].map((map) => layeredFinder(map, RADIUS));
  const firstSpawns = [0, 1].map((team) => {
    const spawn = tower.spawnPoints.find((point) => point.team === team);
    if (spawn === undefined) throw new Error(`no spawn for team ${String(team)}`);
    return spawn;
  });

  /** A point on every deck and down in the cellar, each a place a player walks to. */
  const places = [
    ["the hill's terrace", { x: 2712, y: 1100 }, 2],
    ["the stump's top, the altar", { x: 2712, y: 1392 }, 3],
    ["the west rubble terrace", { x: 1828, y: 1062 }, 2],
    ["the east rubble terrace", { x: 3577, y: 1722 }, 2],
    ["the north spill", { x: 2656, y: 440 }, 2],
    ["the south spill", { x: 2768, y: 2344 }, 2],
    ["the south ledge", { x: 1844, y: 2080 }, 2],
    ["the north ledge", { x: 3580, y: 704 }, 2],
    ["the cellar's west shaft", { x: 1585, y: 1766 }, 0],
    ["the cellar's gallery", { x: 2712, y: 2139 }, 0],
    ["the cellar's east shaft", { x: 3839, y: 1766 }, 0],
  ] as const;

  it.each(places)("lets both teams walk onto %s, the gates open or shut", (_, to, layer) => {
    for (const finder of finders) {
      for (const spawn of firstSpawns) {
        const route = finder.find(spawn.position, spawn.layer, to, layer);
        expect(route, `team ${String(spawn.team)}`).toBeDefined();
        expect(route?.at(-1)).toMatchObject({ ...to, layer });
      }
    }
  });

  it("stands every brazier, torch and fire on the ground, none out on the rock", () => {
    if (tower.bounds.kind !== "outline") throw new Error("broken-tower has no outline");
    const ground = { kind: "polygon", points: tower.bounds.outline } as const;
    const marked = (tower.lighting?.lights ?? []).filter(({ id }) =>
      ["torch-", "fire-", "brazier-"].some((prefix) => id.startsWith(prefix)),
    );
    expect(marked.length).toBeGreaterThan(0);
    for (const light of marked) {
      expect(pointInShape(light.position, ground), light.id).toBe(true);
    }
  });

  // Turned about the altar, but drawn the same way up: a 2.5D beam stood on
  // its head would lean over open ground and hide whoever is behind it.
  it("lays a fallen beam, its walls and all, by each team's relic, the same way up", () => {
    const altar = tower.objectives.find((objective) => objective.kind === "altar");
    if (altar === undefined) throw new Error("broken-tower has no altar");
    const rects = tower.walls.flatMap((wall) => (wall.kind === "rect" ? [wall] : []));
    expect(tower.overhangs.length).toBe(2);
    for (const beam of tower.overhangs) {
      if (beam.footprint.kind !== "rect") throw new Error(`${beam.id} is not a rect`);
      const { x, y, width, height } = beam.footprint;
      const twin = tower.overhangs.find(
        (other) => other.footprint.kind === "rect" && other.footprint.x !== x,
      )?.footprint;
      expect(twin, beam.id).toMatchObject({
        x: 2 * altar.position.x - x - width,
        y: 2 * altar.position.y - y - height,
        width,
        height,
      });
      if (twin?.kind !== "rect") throw new Error(`${beam.id} has no twin`);
      const under = rects.filter(
        (wall) =>
          wall.x < x + width + 60 &&
          wall.x + wall.width > x - 60 &&
          wall.y < y + height + 60 &&
          wall.y + wall.height > y - 60,
      );
      expect(under.length, beam.id).toBe(3);
      for (const wall of under) {
        expect(rects, JSON.stringify(wall)).toContainEqual({
          ...wall,
          x: twin.x + x + width - wall.x - wall.width,
          y: twin.y + wall.y - y,
        });
      }
    }
  });
});

describe("Warden's Gallery playthrough (#4669)", () => {
  const gallery = loadMap("wardens-gallery");

  it("hangs its banner as cloth, not a canopy of leaves indoors", () => {
    const banner = gallery.overhangs.find(({ id }) => id === "hanging-banner");
    expect(banner?.look).toBe("awning");
  });
});

describe("Threefold Keep playthrough (#4671)", () => {
  const keep = loadMap("threefold-keep");
  const shut = { ...keep, walls: [...keep.walls, ...keep.gates.map(({ wall }) => wall)] };
  const open = layeredFinder(keep, RADIUS);
  const firstSpawns = [0, 1, 2].map((team) => {
    const spawn = keep.spawnPoints.find((point) => point.team === team);
    if (spawn === undefined) throw new Error(`no spawn for team ${String(team)}`);
    return spawn;
  });

  /** A point on every deck and lever, each a place a player walks to, gates open or shut. */
  const places = [
    ["the north wall walk", { x: 2500, y: 1050 }, 2],
    ["the south-east wall walk", { x: 3496, y: 2775 }, 2],
    ["the south-west wall walk", { x: 1504, y: 2775 }, 2],
    ["the hill", { x: 2400, y: 1640 }, 2],
    ["the tower's top, the altar", { x: 2500, y: 2200 }, 3],
    ...(keep.switches ?? []).map(({ id, position, layer }) => [id, position, layer] as const),
  ] as const;

  it.each(places)("lets every team walk onto %s, the gates open or shut", (_, to, layer) => {
    for (const finder of [open, layeredFinder(shut, RADIUS)]) {
      for (const spawn of firstSpawns) {
        const route = finder.find(spawn.position, spawn.layer, to, layer);
        expect(route, `team ${String(spawn.team)}`).toBeDefined();
        expect(route?.at(-1)).toMatchObject({ ...to, layer });
      }
    }
  });

  it.each(keep.tunnels.map(({ id, footprint }) => [id, footprint] as const))(
    "lets every team walk through %s with the gates open",
    (_, footprint) => {
      const middle = {
        x: footprint.x + footprint.width / 2,
        y: footprint.y + footprint.height / 2,
      };
      for (const spawn of firstSpawns) {
        const route = open.find(spawn.position, spawn.layer, middle, 0);
        expect(route, `team ${String(spawn.team)}`).toBeDefined();
        expect(route?.at(-1)).toMatchObject({ ...middle, layer: 0 });
      }
    },
  );

  // The hill's three plank arms bridge the court to the wall walks; a prop
  // on the court beneath one was drawn under the planks, clipped at their edge.
  it("hides no prop under the hill's bridge arms", () => {
    const hill = keep.decks.find(({ id }) => id === "hill");
    if (hill === undefined) throw new Error("threefold-keep has no hill");
    const under = keep.decor.filter(
      (prop) => prop.layer < hill.layer && pointInShape(prop.at, hill.footprint),
    );
    expect(under.map(({ id }) => id)).toEqual([]);
  });

  it("hangs no wall piece but on its own deck's wall, none under another deck", () => {
    const hung = keep.decor.filter(({ kind }) => WALL_DECOR_KINDS.includes(kind));
    expect(hung.length).toBeGreaterThan(0);
    for (const prop of hung) {
      const over = keep.decks.filter(
        (deck) => deck.layer > prop.layer && pointInShape(prop.at, deck.footprint),
      );
      expect(over.length, prop.id).toBeLessThanOrEqual(1);
    }
  });
});

describe("Jungle Ruins playthrough (#4672)", () => {
  const ruins = loadMap("jungle-ruins");
  const centre = { x: ruins.width / 2, y: ruins.height / 2 };
  const zones = ruins.zones ?? [];

  /** The mean of `shape`'s corners. */
  const middle = (shape: Parameters<typeof shapeVertices>[0]): { x: number; y: number } => {
    const points = shapeVertices(shape);
    const sum = points.reduce((acc, { x, y }) => ({ x: acc.x + x, y: acc.y + y }), { x: 0, y: 0 });
    return { x: sum.x / points.length, y: sum.y / points.length };
  };

  it("gives each zone a twin of its own kind half a turn away, so neither team's corner is worse", () => {
    expect(zones).toHaveLength(2);
    for (const zone of zones) {
      const at = middle(zone.area);
      const twin = { x: 2 * centre.x - at.x, y: 2 * centre.y - at.y };
      const match = zones.find(
        (other) =>
          other.kind === zone.kind &&
          Math.hypot(middle(other.area).x - twin.x, middle(other.area).y - twin.y) < 60,
      );
      expect(match, zone.id).toBeDefined();
    }
  });
});

describe("Ember Pits playthrough (#4670)", () => {
  const pits = loadMap("ember-pits");
  /** How far north of its footprint a tall piece's art stands over the floor behind it. */
  const TALL_ART = 80;
  const tall = [
    ...pits.decks
      .filter(({ look }) => look === "tower")
      .map(({ footprint, layer }) => ({ shape: footprint, layer: layer - 1 })),
    ...pits.transitions
      .filter(({ look }) => look === "lift")
      .map(({ area, from }) => ({ shape: area, layer: from })),
  ];

  it("stands no decor where the basalt column or its lift cage draws over it", () => {
    expect(tall).toHaveLength(2);
    for (const { shape, layer } of tall) {
      const xs = shapeVertices(shape).map(({ x }) => x);
      const ys = shapeVertices(shape).map(({ y }) => y);
      for (const prop of pits.decor.filter((d) => d.layer === layer)) {
        const under =
          prop.at.x >= Math.min(...xs) &&
          prop.at.x <= Math.max(...xs) &&
          prop.at.y >= Math.min(...ys) - TALL_ART &&
          prop.at.y <= Math.max(...ys);
        expect(under, prop.id).toBe(false);
      }
    }
  });
});

/**
 * The walk of a map playthrough (#4687 step 2): each team, from its first
 * spawn, onto every deck and lever and through every tunnel, with the
 * breakable walls broken or standing and the switched decks down or raised;
 * and up every stair in a straight line.
 */
function itWalks(map: MapData): void {
  const standing = {
    ...map,
    walls: [...map.walls, ...(map.breakables ?? []).map(({ wall }) => wall)],
  };
  const raised = { ...standing, decks: map.decks.filter(({ switched }) => switched === null) };
  const finders = [standing, raised].map((map) => layeredFinder(map, RADIUS));
  const open = layeredFinder(map, RADIUS);
  const firstSpawns = [0, 1].map((team) => {
    const spawn = map.spawnPoints.find((point) => point.team === team);
    if (spawn === undefined) throw new Error(`no spawn for team ${String(team)}`);
    return spawn;
  });
  /**
   * The point of `footprint` nearest its middle that no deck above covers,
   * a body clear of its layer's walls.
   */
  const onDeck = (deck: MapData["decks"][number]): Vec2 => {
    const corners = shapeVertices(deck.footprint);
    const xs = corners.map(({ x }) => x);
    const ys = corners.map(({ y }) => y);
    const middle = {
      x: (Math.min(...xs) + Math.max(...xs)) / 2,
      y: (Math.min(...ys) + Math.max(...ys)) / 2,
    };
    const above = map.decks.filter(({ layer }) => layer > deck.layer);
    const sides = map.walls
      .filter(({ layer }) => layer === deck.layer)
      .flatMap((wall) => wallToSegments(wall));
    const candidates = [];
    for (let x = Math.min(...xs); x <= Math.max(...xs); x += 20) {
      for (let y = Math.min(...ys); y <= Math.max(...ys); y += 20) {
        const point = { x, y };
        if (
          pointInShape(point, deck.footprint) &&
          !above.some(({ footprint }) => pointInShape(point, footprint)) &&
          sides.every((side) => distancePointToSegment(point, side) > RADIUS)
        ) {
          candidates.push(point);
        }
      }
    }
    const best = candidates.sort((a, b) => Vec.distance(a, middle) - Vec.distance(b, middle))[0];
    if (best === undefined) throw new Error(`${deck.id} is covered`);
    return best;
  };
  const places = [
    ...map.decks.map((deck) => [deck.id, onDeck(deck), deck.layer, deck.switched] as const),
    ...(map.switches ?? []).map(({ id, position, layer }) => [id, position, layer, null] as const),
  ];

  it.each(places)("lets every team walk onto %s", (_, to, layer, switched) => {
    for (const finder of switched === null ? finders : [open]) {
      for (const spawn of firstSpawns) {
        const route = finder.find(spawn.position, spawn.layer, to, layer);
        expect(route, `team ${String(spawn.team)}`).toBeDefined();
        expect(route?.at(-1)).toMatchObject({ ...to, layer });
      }
    }
  });

  it.each(map.tunnels.map(({ id, footprint }) => [id, footprint] as const))(
    "lets every team walk through %s",
    (_, footprint) => {
      const middle = {
        x: footprint.x + footprint.width / 2,
        y: footprint.y + footprint.height / 2,
      };
      for (const finder of finders) {
        for (const spawn of firstSpawns) {
          const route = finder.find(spawn.position, spawn.layer, middle, 0);
          expect(route, `team ${String(spawn.team)}`).toBeDefined();
          expect(route?.at(-1)).toMatchObject({ ...middle, layer: 0 });
        }
      }
    },
  );

  // Every stair climbs straight from its foot to its head: no detour round
  // a wall or prop, so its art and its collision agree.
  const STEP = { n: [0, -1], s: [0, 1], e: [1, 0], w: [-1, 0] } as const;
  it.each(map.transitions.map((t) => [t.id, t] as const))("climbs %s straight", (_, t) => {
    if (t.area.kind !== "rect") throw new Error(`${t.id} is not a rect`);
    const [dx, dy] = STEP[t.uphill];
    const { x, y, width, height } = t.area;
    const centre = { x: x + width / 2, y: y + height / 2 };
    const half = (dx === 0 ? height : width) / 2 + RADIUS + 10;
    const foot = { x: centre.x - dx * half, y: centre.y - dy * half };
    const head = { x: centre.x + dx * half, y: centre.y + dy * half };
    const route = open.find(foot, t.from, head, t.to) ?? [];
    let length = 0;
    let from = foot;
    for (const point of route) {
      length += Math.hypot(point.x - from.x, point.y - from.y);
      from = point;
    }
    expect(route.at(-1)).toMatchObject({ ...head, layer: t.to });
    expect(length).toBeLessThanOrEqual(2 * half + 20);
  });
}

describe("Moss Vale playthrough (#4687)", () => {
  const vale = loadMap("moss-vale");
  /** `point` reflected across the river, the map's west-east mirror line. */
  const mirrored = (point: Vec2): Vec2 => ({ x: vale.width - point.x, y: point.y });
  const twins = [
    ["spring-west", "spring-east"],
    ["bog-west", "bog-east"],
    ["rill-west", "rill-east"],
  ] as const;

  it("gives each team the same spring, bog and rill: roughening had made the west spring 1.8 times the east one", () => {
    const areas = [...(vale.zones ?? []), ...(vale.water ?? [])];
    const outline = (id: string): readonly Vec2[] => {
      const found = areas.find((area) => area.id === id);
      if (found === undefined) throw new Error(`no ${id}`);
      return shapeVertices(found.area);
    };
    for (const [west, east] of twins) {
      const reflected = outline(west).map(mirrored);
      const twin = outline(east);
      expect(reflected, west).toHaveLength(twin.length);
      for (const point of reflected) {
        expect(
          twin.some((other) => near(point, other)),
          `${west} ${String(point.x)},${String(point.y)}`,
        ).toBe(true);
      }
    }
  });

  it("lights each torch's twin across the river: the east arch had none", () => {
    const lights = vale.lighting?.lights ?? [];
    for (const light of lights) {
      const at = mirrored(light.position);
      expect(
        lights.some((other) => other.layer === light.layer && near(other.position, at)),
        light.id,
      ).toBe(true);
    }
  });

  itWalks(vale);
});

describe("Shiverpeak Pass playthrough (#4690)", () => {
  const pass = loadMap("shiverpeak-pass");

  it("ends the south ridge at the map's edge: it ran 108 past it into the void", () => {
    if (pass.bounds.kind !== "outline") throw new Error("Shiverpeak Pass has no outline");
    const edge = pass.bounds.outline;
    /** How far `point` lies outside the outline; 0 inside it. */
    const outside = (point: Vec2): number => {
      if (pointInShape(point, { kind: "polygon", points: edge })) return 0;
      return Math.min(
        ...edge.map((a, index) => {
          const b = edge[(index + 1) % edge.length] ?? a;
          const along = Vec.sub(b, a);
          const t = Math.max(
            0,
            Math.min(1, Vec.dot(Vec.sub(point, a), along) / Vec.dot(along, along)),
          );
          return Vec.distance(point, Vec.add(a, Vec.scale(along, t)));
        }),
      );
    };
    const ground = [...pass.walls, ...(pass.breakables ?? []).map(({ wall }) => wall)].filter(
      ({ layer }) => layer === pass.groundLayer,
    );
    for (const [index, wall] of ground.entries()) {
      for (const corner of shapeVertices(wall)) {
        expect(
          outside(corner),
          `wall ${String(index)} ${String(corner.x)},${String(corner.y)}`,
        ).toBeLessThanOrEqual(12);
      }
    }
  });

  itWalks(pass);
});

describe("Hall of Heroes (all three: capture, king, relic) playthrough (#4674)", () => {
  const halls = ["hall-of-heroes-capture", "hall-of-heroes-king", "hall-of-heroes-relic"].map(
    (id) => loadMap(id),
  );

  it.each(halls.map((map) => [map.id, map] as const))(
    "lets every team in %s walk to every lever, doors open or shut, and through every crypt with them open",
    (_, map) => {
      const shut = { ...map, walls: [...map.walls, ...map.gates.map(({ wall }) => wall)] };
      const open = layeredFinder(map, RADIUS);
      const spawns = [0, 1, 2].map((team) => {
        const spawn = map.spawnPoints.find((point) => point.team === team);
        if (spawn === undefined) throw new Error(`no spawn for team ${String(team)}`);
        return spawn;
      });
      const levers = (map.switches ?? []).map(({ position, layer }) => ({ to: position, layer }));
      const crypts = map.tunnels.map(({ footprint }) => ({
        to: { x: footprint.x + footprint.width / 2, y: footprint.y + footprint.height / 2 },
        layer: 0,
      }));
      expect(levers).toHaveLength(3);
      for (const [finder, places] of [
        [open, [...levers, ...crypts]],
        [layeredFinder(shut, RADIUS), levers],
      ] as const) {
        for (const { to, layer } of places) {
          for (const spawn of spawns) {
            const route = finder.find(spawn.position, spawn.layer, to, layer);
            expect(route?.at(-1), `team ${String(spawn.team)}`).toMatchObject({ ...to, layer });
          }
        }
      }
    },
  );
});

describe("Ashen Courtyard playthrough (#4677)", () => {
  const courtyard = loadMap("ashen-courtyard");

  it("lays the spawn yards' dirt with ragged edges, not ruled ones", () => {
    for (const id of ["west-yard-dirt", "east-yard-dirt"]) {
      const dirt = courtyard.paving?.find((paving) => paving.id === id);
      if (dirt === undefined) throw new Error(`no ${id}`);
      const points = shapeVertices(dirt.area);
      const sides = points.map((a, i) => {
        const b = points[(i + 1) % points.length] ?? a;
        return Math.hypot(b.x - a.x, b.y - a.y);
      });
      expect(Math.max(...sides), id).toBeLessThanOrEqual(120);
    }
  });

  it("leaves rubble at both stumps of the fallen south-east corner", () => {
    const walk = (id: string) => {
      const deck = courtyard.decks.find((each) => each.id === id);
      if (deck === undefined) throw new Error(`no ${id}`);
      return shapeVertices(deck.footprint);
    };
    const east = walk("east-walk");
    const south = walk("south-walk-east");
    const stumps = [
      { x: Math.max(...east.map(({ x }) => x)) - 168, y: Math.max(...east.map(({ y }) => y)) },
      { x: Math.max(...south.map(({ x }) => x)), y: Math.max(...south.map(({ y }) => y)) - 168 },
    ];
    const rubble = courtyard.decor.filter(
      ({ kind, layer }) =>
        layer === courtyard.groundLayer && ["rubble-heap", "fallen-masonry", "rock"].includes(kind),
    );
    for (const stump of stumps) {
      const near = rubble.filter(({ at }) => Math.hypot(at.x - stump.x, at.y - stump.y) <= 260);
      expect(near.length, `${String(stump.x)},${String(stump.y)}`).toBeGreaterThanOrEqual(3);
    }
  });
});

describe("Canyon playthrough (#4675)", () => {
  const canyon = loadMap("arena-canyon");
  const rim = canyon.decks.find((deck) => deck.id === "south-rim");

  it("leaves the seep alcove and the canyon floor's props open to the sky: not under the south rim, not lit as indoors", () => {
    if (!rim) throw new Error("no south-rim deck");
    const indoor = canyon.lighting?.indoor.filter((shape) => shape.layer === 1);
    if (!indoor) throw new Error("no lighting");
    const seep = canyon.water?.find((water) => water.id === "seep");
    const mire = canyon.zones?.find((zone) => zone.id === "river-mire");
    if (!seep || !mire) throw new Error("no seep or river-mire");
    const below = [
      ...shapeVertices(seep.area),
      ...shapeVertices(mire.area),
      ...canyon.decor.filter((prop) => prop.layer === 1).map((prop) => prop.at),
    ];
    const cliff = canyon.walls.filter((wall) => wall.layer === 1);
    for (const point of below.filter((at) => !cliff.some((wall) => pointInShape(at, wall)))) {
      expect(pointInShape(point, rim.footprint), `${String(point.x)},${String(point.y)}`).toBe(
        false,
      );
      const dark = indoor.filter(({ footprint }) => pointInShape(point, footprint));
      expect(dark, `${String(point.x)},${String(point.y)}`).toEqual([]);
    }
  });
});

describe("Barrow Field playthrough (#4678)", () => {
  const barrow = loadMap("barrow-field");
  const turn = ({ x, y }: Vec2): Vec2 => ({ x: barrow.width - x, y: barrow.height - y });

  it("roofs a lean-to beside each team's barrow, its half-turn twin, not one team's alone", () => {
    for (const roof of barrow.overhangs) {
      const corners = shapeVertices(roof.footprint).map(turn);
      const twinned = barrow.overhangs.some(
        (other) =>
          other.layer === roof.layer &&
          other.look === roof.look &&
          corners.every((corner) => shapeVertices(other.footprint).some((at) => near(at, corner))),
      );
      expect(twinned, roof.id).toBe(true);
    }
  });

  it("lays no ground prop under a barrow's deck", () => {
    const hidden = barrow.decor.filter(
      (prop) =>
        !WALL_DECOR_KINDS.includes(prop.kind) &&
        barrow.decks.some(
          (deck) => deck.layer > prop.layer && pointInShape(prop.at, deck.footprint),
        ),
    );
    expect(hidden.map(({ id }) => id)).toEqual([]);
  });
});

describe("Canthan Terraces playthrough (#4681)", () => {
  const terraces = loadMap("canthan-terraces");

  it("dresses every raised terrace with props of its own, not only the valley floor", () => {
    for (const deck of terraces.decks.filter(({ look }) => look === "terrace")) {
      const above = terraces.decks.filter(({ layer }) => layer > deck.layer);
      const own = terraces.decor.filter(
        ({ at, layer }) =>
          layer === deck.layer &&
          pointInShape(at, deck.footprint) &&
          !above.some(({ footprint }) => pointInShape(at, footprint)),
      );
      expect(own.length, deck.id).toBeGreaterThanOrEqual(4);
    }
  });
});

describe("The Elite Zaishen Battle playthrough (#4683)", () => {
  const zaishen = loadMap("elite-zaishen-battle");

  // The four terraces were bare 3800-wide slabs: one prop each, or none.
  it("dresses every terrace with floor props of its own", () => {
    for (const deck of zaishen.decks.filter(({ look }) => look === "terrace")) {
      const above = zaishen.decks.filter(({ layer }) => layer > deck.layer);
      const own = zaishen.decor.filter(
        ({ at, layer, kind }) =>
          layer === deck.layer &&
          !WALL_DECOR_KINDS.includes(kind) &&
          pointInShape(at, deck.footprint) &&
          !above.some(({ footprint }) => pointInShape(at, footprint)),
      );
      expect(own.length, deck.id).toBeGreaterThanOrEqual(5);
    }
  });

  // The walk (#4683 step 2): each team, from its first spawn, onto every
  // deck and lever, the portcullises open or shut, and into both undercrofts.
  const shut = {
    ...zaishen,
    walls: [...zaishen.walls, ...zaishen.gates.map(({ wall }) => wall)],
  };
  const open = layeredFinder(zaishen, RADIUS);
  const firstSpawns = [0, 1].map((team) => {
    const spawn = zaishen.spawnPoints.find((point) => point.team === team);
    if (spawn === undefined) throw new Error(`no spawn for team ${String(team)}`);
    return spawn;
  });
  /** Inside `deck`, clear of every deck above it. */
  const onDeck = (id: string): { x: number; y: number } => {
    const deck = zaishen.decks.find((d) => d.id === id);
    if (deck?.footprint.kind !== "rect") throw new Error(`no rect deck ${id}`);
    const { x, y, width, height } = deck.footprint;
    const above = zaishen.decks.filter(
      ({ layer, footprint }) => layer > deck.layer && footprint.kind === "rect",
    );
    const ys = [0.5, 0.15, 0.85].map((share) => y + height * share);
    const point = ys
      .map((at) => ({ x: x + width / 2 + 60, y: at }))
      .find((p) => !above.some(({ footprint }) => pointInShape(p, footprint)));
    if (point === undefined) throw new Error(`${id} is covered`);
    return point;
  };
  const places = [
    ...zaishen.decks.map(({ id, layer }) => [id, onDeck(id), layer] as const),
    ...(zaishen.switches ?? []).map(({ id, position, layer }) => [id, position, layer] as const),
  ];

  it.each(places)("lets every team walk onto %s, the portcullises open or shut", (_, to, layer) => {
    for (const finder of [open, layeredFinder(shut, RADIUS)]) {
      for (const spawn of firstSpawns) {
        const route = finder.find(spawn.position, spawn.layer, to, layer);
        expect(route, `team ${String(spawn.team)}`).toBeDefined();
        expect(route?.at(-1)).toMatchObject({ ...to, layer });
      }
    }
  });

  it.each(zaishen.tunnels.map(({ id, footprint }) => [id, footprint] as const))(
    "lets every team walk through %s",
    (_, footprint) => {
      const middle = {
        x: footprint.x + footprint.width / 2,
        y: footprint.y + footprint.height / 2,
      };
      for (const spawn of firstSpawns) {
        const route = open.find(spawn.position, spawn.layer, middle, 0);
        expect(route, `team ${String(spawn.team)}`).toBeDefined();
        expect(route?.at(-1)).toMatchObject({ ...middle, layer: 0 });
      }
    },
  );

  // Every stair climbs straight from its foot to its head: no detour round
  // a wall or prop, so its art and its collision agree.
  const STEP = { n: [0, -1], s: [0, 1], e: [1, 0], w: [-1, 0] } as const;
  it.each(zaishen.transitions.map((t) => [t.id, t] as const))("climbs %s straight", (_, t) => {
    if (t.area.kind !== "rect") throw new Error(`${t.id} is not a rect`);
    const [dx, dy] = STEP[t.uphill];
    const { x, y, width, height } = t.area;
    const centre = { x: x + width / 2, y: y + height / 2 };
    const half = (dx === 0 ? height : width) / 2 + RADIUS + 10;
    const foot = { x: centre.x - dx * half, y: centre.y - dy * half };
    const head = { x: centre.x + dx * half, y: centre.y + dy * half };
    const route = open.find(foot, t.from, head, t.to) ?? [];
    let length = 0;
    let from = foot;
    for (const point of route) {
      length += Math.hypot(point.x - from.x, point.y - from.y);
      from = point;
    }
    expect(route.at(-1)).toMatchObject({ ...head, layer: t.to });
    expect(length).toBeLessThanOrEqual(2 * half + 20);
  });
});

describe("Training Hall playthrough (#4693)", () => {
  const hall = mapsIn("training").find((map) => map.id === "training-hall");
  if (hall === undefined) throw new Error("no training-hall");
  const walled = (point: Vec2): boolean => hall.walls.some((wall) => pointInShape(point, wall));
  /** Where the hall's scenarios stand a body: every team-0 spawn and every dummy. */
  const bodies = [
    ...hall.spawnPoints.filter(({ team }) => team === 0).map(({ position }) => position),
    ...TRAINING_SCENARIOS.filter(({ mapId }) => mapId === hall.id).flatMap(({ dummies }) =>
      dummies.map(({ position }) => position),
    ),
  ];

  it("walls its north, west and east edges: the floor no longer ends in the void", () => {
    for (let x = 5; x < hall.width; x += 10)
      expect(walled({ x, y: 5 }), `north ${String(x)}`).toBe(true);
    for (let y = 5; y < hall.height; y += 10) {
      expect(walled({ x: 5, y }), `west ${String(y)}`).toBe(true);
      expect(walled({ x: hall.width - 5, y }), `east ${String(y)}`).toBe(true);
    }
  });

  it("lights it indoors, a lamp in each quarter: it was unlit", () => {
    const lighting = hall.lighting;
    if (lighting === undefined) throw new Error("the hall is unlit");
    expect(lighting.indoor.map(({ footprint }) => footprint)).toContainEqual({
      kind: "rect",
      x: 0,
      y: 0,
      width: hall.width,
      height: hall.height,
    });
    for (const north of [true, false]) {
      for (const west of [true, false]) {
        const lamp = lighting.lights.some(
          ({ position: { x, y } }) => x < hall.width / 2 === west && y < hall.height / 2 === north,
        );
        expect(lamp, `${north ? "north" : "south"}-${west ? "west" : "east"}`).toBe(true);
      }
    }
  });

  it("stands every scenario's body a body clear of the walls, and in sight of the player", () => {
    expect(bodies.length).toBeGreaterThan(20);
    const player = hall.spawnPoints.find(({ team }) => team === 0)?.position;
    if (player === undefined) throw new Error("no team 0 spawn");
    for (const body of bodies) {
      for (const wall of hall.walls) {
        const corners = shapeVertices(wall);
        const apart = Math.min(
          ...corners.map((a, i) =>
            distancePointToSegment(body, { a, b: corners[(i + 1) % corners.length] ?? a }),
          ),
        );
        expect(apart, JSON.stringify(body)).toBeGreaterThanOrEqual(RADIUS);
      }
      for (let t = 0; t <= 1; t += 0.02) {
        const on = { x: player.x + (body.x - player.x) * t, y: player.y + (body.y - player.y) * t };
        expect(walled(on), `sight of ${JSON.stringify(body)}`).toBe(false);
      }
    }
  });
});

describe("Training Field playthrough (#4692)", () => {
  const field = mapsIn("training").find((map) => map.id === "training-field");
  if (field === undefined) throw new Error("no training-field");
  const walled = (point: Vec2): boolean => field.walls.some((wall) => pointInShape(point, wall));

  it("walls all four edges: the field no longer ends in the void", () => {
    for (let x = 5; x < field.width; x += 10) {
      expect(walled({ x, y: 5 }), `north ${String(x)}`).toBe(true);
      expect(walled({ x, y: field.height - 5 }), `south ${String(x)}`).toBe(true);
    }
    for (let y = 5; y < field.height; y += 10) {
      expect(walled({ x: 5, y }), `west ${String(y)}`).toBe(true);
      expect(walled({ x: field.width - 5, y }), `east ${String(y)}`).toBe(true);
    }
  });

  it("lights it outdoors under a sun, on outdoor ground: it was unlit, on a hall's floor", () => {
    expect(field.biome).toBe("wilds");
    const lighting = field.lighting;
    if (lighting === undefined) throw new Error("the field is unlit");
    expect(lighting.sun?.intensity).toBeGreaterThan(0);
    expect(lighting.indoor).toEqual([]);
  });

  it("keeps every spawn, dummy and patrol waypoint a body clear of the walls", () => {
    const points = [
      ...field.spawnPoints.map(({ position }) => position),
      ...TRAINING_SCENARIOS.filter(({ mapId }) => mapId === field.id).flatMap(({ dummies }) =>
        dummies.flatMap((dummy) => [
          dummy.position,
          ...(dummy.behaviour.kind === "patrol" ? dummy.behaviour.waypoints : []),
        ]),
      ),
    ];
    expect(points.length).toBeGreaterThan(5);
    for (const point of points) {
      for (const wall of field.walls) {
        const corners = shapeVertices(wall);
        const apart = Math.min(
          ...corners.map((a, i) =>
            distancePointToSegment(point, { a, b: corners[(i + 1) % corners.length] ?? a }),
          ),
        );
        expect(apart, JSON.stringify(point)).toBeGreaterThanOrEqual(RADIUS);
      }
    }
  });
});

describe("Training Pillars playthrough (#4695)", () => {
  const pillars = mapsIn("training").find((map) => map.id === "training-pillars");
  if (pillars === undefined) throw new Error("no training-pillars");
  const walled = (point: Vec2): boolean => pillars.walls.some((wall) => pointInShape(point, wall));
  const player = pillars.spawnPoints.find(({ team }) => team === 0)?.position;
  if (player === undefined) throw new Error("no team 0 spawn");
  /** Whether the straight line from the player to `point` crosses no wall. */
  const inSight = (point: Vec2): boolean => {
    for (let t = 0; t <= 1; t += 0.01) {
      if (
        walled({ x: player.x + (point.x - player.x) * t, y: player.y + (point.y - player.y) * t })
      )
        return false;
    }
    return true;
  };
  const dummies = TRAINING_SCENARIOS.filter(({ mapId }) => mapId === pillars.id).flatMap(
    ({ dummies }) => dummies,
  );

  it("walls its north, west and east edges: the floor no longer ends in the void", () => {
    for (let x = 5; x < pillars.width; x += 10)
      expect(walled({ x, y: 5 }), `north ${String(x)}`).toBe(true);
    for (let y = 5; y < pillars.height; y += 10) {
      expect(walled({ x: 5, y }), `west ${String(y)}`).toBe(true);
      expect(walled({ x: pillars.width - 5, y }), `east ${String(y)}`).toBe(true);
    }
  });

  it("lights it indoors, a lamp in each quarter: it was unlit", () => {
    const lighting = pillars.lighting;
    if (lighting === undefined) throw new Error("the pillars hall is unlit");
    expect(lighting.indoor.map(({ footprint }) => footprint)).toContainEqual({
      kind: "rect",
      x: 0,
      y: 0,
      width: pillars.width,
      height: pillars.height,
    });
    for (const north of [true, false]) {
      for (const west of [true, false]) {
        const lamp = lighting.lights.some(
          ({ position: { x, y } }) =>
            x < pillars.width / 2 === west && y < pillars.height / 2 === north,
        );
        expect(lamp, `${north ? "north" : "south"}-${west ? "west" : "east"}`).toBe(true);
      }
    }
  });

  it("stands every spawn and dummy a body clear of the walls; still hides only the hidden one", () => {
    const bodies = [
      ...pillars.spawnPoints.map(({ position }) => position),
      ...dummies.map(({ position }) => position),
    ];
    for (const body of bodies) {
      for (const wall of pillars.walls) {
        const corners = shapeVertices(wall);
        const apart = Math.min(
          ...corners.map((a, i) =>
            distancePointToSegment(body, { a, b: corners[(i + 1) % corners.length] ?? a }),
          ),
        );
        expect(apart, JSON.stringify(body)).toBeGreaterThanOrEqual(RADIUS);
      }
    }
    expect(dummies.map(({ id }) => id).sort()).toEqual(["far", "hidden"]);
    for (const dummy of dummies)
      expect(inSight(dummy.position), dummy.id).toBe(dummy.id !== "hidden");
  });
});

describe("The Hollow Deep playthrough (#4686)", () => {
  const deep = loadMap("hollow-deep");
  /** `point` turned half a turn about the map's middle, its symmetry. */
  const turned = (point: Vec2): Vec2 => ({ x: deep.width - point.x, y: deep.height - point.y });

  it("gives each team the same shelf mire and glow pool: roughening had made the south-east mire 1.2 times and the east pool 1.25 times their twins", () => {
    const areas = [...(deep.zones ?? []), ...(deep.water ?? [])];
    const outline = (id: string): readonly Vec2[] => {
      const found = areas.find((area) => area.id === id);
      if (found === undefined) throw new Error(`no ${id}`);
      return shapeVertices(found.area);
    };
    for (const [first, second] of [
      ["north-west-shelf-mire", "south-east-shelf-mire"],
      ["west-glow-pool", "east-glow-pool"],
    ] as const) {
      const twin = outline(second);
      expect(outline(first), first).toHaveLength(twin.length);
      for (const point of outline(first).map(turned)) {
        expect(
          twin.some((other) => near(point, other)),
          `${first} ${String(point.x)},${String(point.y)}`,
        ).toBe(true);
      }
    }
  });

  // The walk (#4686 step 2): each team, from its first spawn, onto every deck,
  // switch and objective, with the gates open or shut.
  const shut = { ...deep, walls: [...deep.walls, ...deep.gates.map(({ wall }) => wall)] };
  const finders = [deep, shut].map((map) => layeredFinder(map, RADIUS));
  const firstSpawns = [0, 1].map((team) => {
    const spawn = deep.spawnPoints.find((point) => point.team === team);
    if (spawn === undefined) throw new Error(`no spawn for team ${String(team)}`);
    return spawn;
  });
  /** The point of `deck` nearest its middle that no deck above covers or crowds: the crown sits on the dais. */
  const onDeck = (deck: MapData["decks"][number]): Vec2 => {
    const corners = shapeVertices(deck.footprint);
    const middle = Vec.scale(corners.reduce(Vec.add), 1 / corners.length);
    const xs = corners.map(({ x }) => x);
    const ys = corners.map(({ y }) => y);
    const above = deep.decks.filter(({ layer }) => layer > deck.layer);
    // Clear of the walls round a deck above, by more than a player.
    const margin = RADIUS + 20;
    const clear = [-margin, 0, margin].flatMap((x) => [-margin, 0, margin].map((y) => ({ x, y })));
    const candidates = [];
    for (let x = Math.min(...xs); x <= Math.max(...xs); x += 20) {
      for (let y = Math.min(...ys); y <= Math.max(...ys); y += 20) {
        const point = { x, y };
        if (
          pointInShape(point, deck.footprint) &&
          !above.some(({ footprint }) =>
            clear.some((offset) => pointInShape(Vec.add(point, offset), footprint)),
          )
        ) {
          candidates.push(point);
        }
      }
    }
    const best = candidates.sort((c, d) => Vec.distance(c, middle) - Vec.distance(d, middle))[0];
    if (best === undefined) throw new Error(`${deck.id} is covered`);
    return best;
  };
  const places = [
    ...deep.decks.map((deck) => [deck.id, onDeck(deck), deck.layer] as const),
    ...(deep.switches ?? []).map(({ id, position, layer }) => [id, position, layer] as const),
    ...deep.objectives.flatMap((objective) =>
      objective.kind === "ghost-spawn"
        ? [[`ghost spawn ${String(objective.team)}`, objective.position, objective.layer] as const]
        : [],
    ),
  ];
  it.each(places)("walks from each spawn to %s", (_, to, layer) => {
    for (const finder of finders) {
      for (const spawn of firstSpawns) {
        expect(
          finder.find(spawn.position, spawn.layer, to, layer),
          `team ${String(spawn.team)}`,
        ).toBeDefined();
      }
    }
  });
});

describe("Sandstone Steps playthrough (#4689)", () => {
  const steps = loadMap("sandstone-steps");
  // The walk (#4689 step 2): each team, from each of its spawns, onto every
  // deck, the plaza lever and each run of the under-pass, with the
  // portcullises open or shut.
  const shut = { ...steps, walls: [...steps.walls, ...steps.gates.map(({ wall }) => wall)] };
  const finders = [steps, shut].map((map) => layeredFinder(map, RADIUS));
  /** The point of `deck` nearest its middle that no deck above covers, by more than a player. */
  const onDeck = (deck: MapData["decks"][number]): Vec2 => {
    const corners = shapeVertices(deck.footprint);
    const middle = Vec.scale(corners.reduce(Vec.add), 1 / corners.length);
    const xs = corners.map(({ x }) => x);
    const ys = corners.map(({ y }) => y);
    const above = steps.decks.filter(({ layer }) => layer > deck.layer);
    const margin = RADIUS + 20;
    const clear = [-margin, 0, margin].flatMap((x) => [-margin, 0, margin].map((y) => ({ x, y })));
    const candidates = [];
    for (let x = Math.min(...xs); x <= Math.max(...xs); x += 20) {
      for (let y = Math.min(...ys); y <= Math.max(...ys); y += 20) {
        const point = { x, y };
        if (
          pointInShape(point, deck.footprint) &&
          !above.some(({ footprint }) =>
            clear.some((offset) => pointInShape(Vec.add(point, offset), footprint)),
          )
        ) {
          candidates.push(point);
        }
      }
    }
    const best = candidates.sort((c, d) => Vec.distance(c, middle) - Vec.distance(d, middle))[0];
    if (best === undefined) throw new Error(`${deck.id} is covered`);
    return best;
  };
  const places = [
    ...steps.decks.map((deck) => [deck.id, onDeck(deck), deck.layer] as const),
    ...(steps.switches ?? []).map(({ id, position, layer }) => [id, position, layer] as const),
    // The under-pass, each leg and each side of the portcullises: the cell
    // between them is reached down the well shaft.
    ["under-pass-west", { x: 800, y: 1200 }, 0] as const,
    ["under-pass-north, west of the gates", { x: 1000, y: 1020 }, 0] as const,
    ["under-pass-north, between the gates", { x: 1235, y: 1020 }, 0] as const,
    ["under-pass-north, east of the gates", { x: 1550, y: 1020 }, 0] as const,
    ["under-pass-east", { x: 1800, y: 1150 }, 0] as const,
  ];
  it.each(places)("walks from each spawn to %s", (_, to, layer) => {
    for (const finder of finders) {
      for (const spawn of steps.spawnPoints) {
        expect(
          finder.find(spawn.position, spawn.layer, to, layer),
          `team ${String(spawn.team)} at ${JSON.stringify(spawn.position)}`,
        ).toBeDefined();
      }
    }
  });
});

describe("a ground outline's nav nodes (#3066)", () => {
  it("keeps the L-shaped test map's ground graph small", () => {
    const nodes = layeredFinder(mapDataSchema.parse(outlineTest), RADIUS).nodeCount;
    expect(nodes).toBeLessThanOrEqual(600);
  });

  it("keeps a full outline on the largest map, round its walls, within the budget", () => {
    const largest = MAPS.reduce((most, map) =>
      map.width * map.height > most.width * most.height ? map : most,
    );
    // A ring of the most points, hugging the map's edge: a jagged ring in and
    // out, as many corners as its nav copy may keep (#4303), each side
    // roughened by points within the copy's tolerance.
    const step = MAX_OUTLINE_POINTS / MAX_OUTLINE_NAV_POINTS;
    const outline = Array.from({ length: MAX_OUTLINE_POINTS }, (_, k) => {
      const angle = (k / MAX_OUTLINE_POINTS) * 2 * Math.PI;
      const jag = k % (2 * step);
      const reach = 0.47 + (0.03 * Math.abs(jag - step)) / step;
      const rough = k % step === 0 ? 0 : (k % 2 === 0 ? 1 : -1) * (NAV_COPY_TOLERANCE / 3);
      return {
        x: largest.width / 2 + Math.cos(angle) * (largest.width * reach + rough),
        y: largest.height / 2 + Math.sin(angle) * (largest.height * reach + rough),
      };
    });
    expect(
      navCopy(outline, { tolerance: NAV_COPY_TOLERANCE, grow: "in" }).length,
    ).toBeLessThanOrEqual(MAX_OUTLINE_NAV_POINTS);
    const outlined: MapData = {
      ...largest,
      bounds: { kind: "outline", outline, outside: "rock" },
    };
    const nodes = layeredFinder(outlined, RADIUS).nodeCount;
    expect(nodes).toBeLessThanOrEqual(600);
  });
});

describe("matchLayers: the land outside an outline", () => {
  const outlined = mapDataSchema.parse(outlineTest);

  it.each(OUTSIDE_KINDS)("%s is seen across only if it is a drop or water", (outside) => {
    if (outlined.bounds.kind !== "outline") {
      throw new Error("outline-test has no outline");
    }
    const layers = matchLayers({ ...outlined, bounds: { ...outlined.bounds, outside } });
    expect(layers.outline?.blocksSight).toBe(outside !== "cliff" && outside !== "deep-water");
  });
});

/** How far out past a drop-off's edge a wall must reach to stand beside its landing, not under its edge. */
const PAST_EDGE = 0.5;

/**
 * The part of `wall` out past `edge` the way `outward` points: none of the
 * cliff under a drop-off's edge, which a landing stands a body's
 * clearance off by design (#3688).
 */
function pastEdge(wall: Segment, edge: Segment, outward: Vec2): Segment[] {
  const out = (point: Vec2): number =>
    (point.x - edge.a.x) * outward.x + (point.y - edge.a.y) * outward.y - PAST_EDGE;
  const [a, b] = [out(wall.a), out(wall.b)];
  if (a < 0 && b < 0) return [];
  if (a >= 0 && b >= 0) return [wall];
  const share = a / (a - b);
  const cut = {
    x: wall.a.x + (wall.b.x - wall.a.x) * share,
    y: wall.a.y + (wall.b.y - wall.a.y) * share,
  };
  return [a >= 0 ? { a: wall.a, b: cut } : { a: cut, b: wall.b }];
}

describe("Mosslit Cairns playthrough (#4688)", () => {
  const cairns = loadMap("mosslit-cairns");
  /** `point` reflected west to east, the map's mirror line. */
  const mirrored = (point: Vec2): Vec2 => ({ x: cairns.width - point.x, y: point.y });

  it("gives each team the same spring and mire: roughening had made the east spring 1.6 times the west one, the west mire 1.5 times the east one", () => {
    const outline = (id: string): readonly Vec2[] => {
      const found = (cairns.zones ?? []).find((zone) => zone.id === id);
      if (found === undefined) throw new Error(`no ${id}`);
      return shapeVertices(found.area);
    };
    for (const [west, east] of [
      ["west-spring", "east-spring"],
      ["west-mire", "east-mire"],
    ] as const) {
      const reflected = outline(west).map(mirrored);
      const twin = outline(east);
      expect(reflected, west).toHaveLength(twin.length);
      for (const point of reflected) {
        expect(
          twin.some((other) => near(point, other)),
          `${west} ${String(point.x)},${String(point.y)}`,
        ).toBe(true);
      }
    }
  });

  it("dresses each moss bank with floor props of its own: they were bare slabs, one prop each", () => {
    for (const id of ["west-moss-bank", "east-moss-bank"]) {
      const bank = cairns.decks.find((deck) => deck.id === id);
      if (bank === undefined) throw new Error(`no ${id}`);
      const own = cairns.decor.filter(
        ({ at, layer }) => layer === bank.layer && pointInShape(at, bank.footprint),
      );
      expect(own.length, id).toBeGreaterThanOrEqual(4);
    }
  });

  itWalks(cairns);
});

describe("Training Wilds playthrough (#4696)", () => {
  const wilds = mapsIn("training").find((map) => map.id === "training-wilds");
  if (wilds === undefined) throw new Error("no training-wilds");

  it("stands no rock under the ridge's lip: drawn lifted, the ridge was painted over by it", () => {
    for (const deck of wilds.decks) {
      const corners = shapeVertices(deck.footprint);
      const west = Math.min(...corners.map(({ x }) => x));
      const east = Math.max(...corners.map(({ x }) => x));
      const north = Math.min(...corners.map(({ y }) => y));
      for (const wall of wilds.walls.filter(({ layer }) => layer < deck.layer)) {
        const rise = (deck.layer - wall.layer) * ELEVATION_STEP;
        const lip: Shape = {
          kind: "rect",
          x: west,
          y: north - rise,
          width: east - west,
          height: rise,
        };
        expect(shapesOverlap(wall, lip), `${deck.id} ${JSON.stringify(wall)}`).toBe(false);
      }
    }
  });
});

describe("Sunken Bastion playthrough (#4691)", () => {
  const bastion = loadMap("sunken-bastion");

  itWalks(bastion);
  if (bastion.bounds.kind !== "outline") throw new Error("sunken-bastion has no outline");
  const ground = { kind: "polygon", points: bastion.bounds.outline } as const;
  const rim = wallToSegments(ground);
  const fromRim = (at: Vec2): number =>
    Math.min(...rim.map((edge) => distancePointToSegment(at, edge)));

  // The east courtyard's flagstones were laid over the east cellar's
  // stairwell, painting over its steps; now they stop round its mouth.
  it("lays no paving over a cellar mouth", () => {
    expect(bastion.pits.length).toBeGreaterThan(0);
    for (const { id, area } of bastion.paving ?? []) {
      for (const pit of bastion.pits) {
        expect(shapesOverlap(area, pit.footprint), `${id} over ${pit.id}`).toBe(false);
      }
    }
  });

  // The south moat ran on past the rock rim to the edge of the map.
  it("keeps the moat inside the cave", () => {
    for (const { id, area } of bastion.water ?? []) {
      for (const point of shapeVertices(area)) {
        expect(pointInShape(point, ground), `${id} ${JSON.stringify(point)}`).toBe(true);
      }
    }
  });

  // A sword, a chain pile and a grave slab lay half out on the rock.
  it("stands every floor prop clear of the rock rim", () => {
    const floor = bastion.decor.filter(
      (prop) => prop.layer === bastion.groundLayer && !WALL_DECOR_KINDS.includes(prop.kind),
    );
    expect(floor.length).toBeGreaterThan(0);
    for (const prop of floor) {
      expect(pointInShape(prop.at, ground), prop.id).toBe(true);
      expect(fromRim(prop.at), prop.id).toBeGreaterThanOrEqual(40);
    }
  });
});

describe("Cinder Sanctum playthrough (#4682)", () => {
  const sanctum = loadMap("cinder-sanctum");

  itWalks(sanctum);

  // A brazier stood with its legs across the cave wall, and cinders lay half
  // out on the rock; each now stands wholly on the cave floor.
  it("stands every floor prop and light clear of the cave wall", () => {
    if (sanctum.bounds.kind !== "outline") throw new Error("cinder-sanctum has no outline");
    const ground = { kind: "polygon", points: sanctum.bounds.outline } as const;
    const rim = wallToSegments(ground);
    const fromRim = (at: Vec2): number =>
      Math.min(...rim.map((edge) => distancePointToSegment(at, edge)));
    const floor = sanctum.decor.filter(
      (prop) => prop.layer === sanctum.groundLayer && !WALL_DECOR_KINDS.includes(prop.kind),
    );
    expect(floor.length).toBeGreaterThan(0);
    for (const prop of floor) {
      expect(pointInShape(prop.at, ground), prop.id).toBe(true);
      expect(fromRim(prop.at), prop.id).toBeGreaterThanOrEqual(40);
    }
    for (const light of sanctum.lighting?.lights ?? []) {
      expect(fromRim(light.position), light.id).toBeGreaterThanOrEqual(30);
    }
  });

  // The camps were twinned about the canvas centre, 12 px off the centre the
  // spawns turn about, so the east camp sat short of its spawns.
  it("lays the east camp as the west camp turned about the spawns' centre", () => {
    const xs = sanctum.spawnPoints.map(({ position }) => position.x);
    const ys = sanctum.spawnPoints.map(({ position }) => position.y);
    const centre = {
      x: (Math.min(...xs) + Math.max(...xs)) / 2,
      y: (Math.min(...ys) + Math.max(...ys)) / 2,
    };
    const camp = (id: string): Vec2[] => {
      const area = sanctum.paving?.find((paving) => paving.id === id)?.area;
      if (area?.kind !== "polygon") throw new Error(`${id} is not a polygon`);
      return area.points;
    };
    expect(camp("east-camp")).toEqual(
      camp("west-camp").map(({ x, y }) => ({ x: 2 * centre.x - x, y: 2 * centre.y - y })),
    );
  });
});

describe("Training Heights playthrough (#4694)", () => {
  const heights = mapDataSchema.parse(heightsData);

  itWalks(heights);

  // The ground ran to the map's rectangle and stopped at black: a third of
  // the player's first screen was void. Now a cliff drops away past it.
  it("drops to a cliff past every edge: the ground ended in the void", () => {
    expect(heights.bounds).toEqual({
      kind: "outline",
      outline: [
        { x: 0, y: 0 },
        { x: heights.width, y: 0 },
        { x: heights.width, y: heights.height },
        { x: 0, y: heights.height },
      ],
      outside: "cliff",
    });
  });

  // The walk (#4694 step 2): from the player's spawn to every dummy the
  // heights scenario stands, and in at each hearth house's door.
  const finder = layeredFinder(heights, RADIUS);
  const player = heights.spawnPoints.find(({ team }) => team === 0);
  if (player === undefined) throw new Error("no team 0 spawn");
  const places = [
    ...TRAINING_SCENARIOS.filter(({ mapId }) => mapId === heights.id).flatMap(({ dummies }) =>
      dummies.map(({ id, position, layer }) => [id, position, layer] as const),
    ),
    ["the west hearth house", { x: 110, y: 680 }, heights.groundLayer] as const,
    ["the east hearth house", { x: 1090, y: 90 }, heights.groundLayer] as const,
  ];
  it("walks to all five dummies and both houses", () => {
    expect(places).toHaveLength(7);
  });
  it.each(places)("walks from the spawn to %s", (_, to, layer) => {
    expect(finder.find(player.position, player.layer, to, layer)).toBeDefined();
  });
});

describe("Frozen Crossing playthrough (#4685)", () => {
  const crossing = loadMap("frozen-crossing");

  itWalks(crossing);
});

describe("Frozen Crossing fog (#4859)", () => {
  const crossing = loadMap("frozen-crossing");

  // The ice's fog banks ran on under the snow banks, which drew their grey
  // over the snow as dark smudges.
  it("lays no fog bank on the river ice under a deck", () => {
    const banks = crossing.atmosphere?.fog ?? [];
    expect(banks.some(({ layer }) => layer === 0)).toBe(true);
    for (const [i, bank] of banks.entries()) {
      for (const deck of crossing.decks.filter(({ layer }) => layer > bank.layer)) {
        expect(shapesOverlap(bank.area, deck.footprint), `bank ${String(i)} ${deck.id}`).toBe(
          false,
        );
      }
    }
  });
});
