import arenaCanyon from "@vibewars/game-maps/maps/arena-canyon/map.json" with { type: "json" };
import arenaLongHall from "@vibewars/game-maps/maps/arena-long-hall/map.json" with { type: "json" };
import ashenCourtyard from "@vibewars/game-maps/maps/ashen-courtyard/map.json" with { type: "json" };
import emberPits from "@vibewars/game-maps/maps/ember-pits/map.json" with { type: "json" };
import mossVale from "@vibewars/game-maps/maps/moss-vale/map.json" with { type: "json" };
import frozenCrossing from "@vibewars/game-maps/maps/frozen-crossing/map.json" with { type: "json" };
import jungleRuins from "@vibewars/game-maps/maps/jungle-ruins/map.json" with { type: "json" };
import sandstoneSteps from "@vibewars/game-maps/maps/sandstone-steps/map.json" with { type: "json" };
import scarredEarth from "@vibewars/game-maps/maps/scarred-earth/map.json" with { type: "json" };
import { ELEVATION_STEP, validateMapData, type MapData } from "@vibewars/game-maps/schema";
import { describe, expect, it } from "vitest";

import { ARENA_MAPS } from "../../../net/loaded-maps.test-support.js";
import { fileMap } from "../../../net/maps.js";
import { TRAINING_MAPS } from "../../../training/maps.js";
import { TUTORIAL_CANYON } from "../../../tutorial/canyon-map.js";
import {
  boxesMeet,
  boxOfPoints,
  distanceToOutline,
  insidePolygon,
  type Point,
} from "../../vector/path.js";
import { ENV2_DECOR, interpretMap, WALL_HEIGHT } from "./map-interpretation.js";

/** The PoC map (#4925), read the way the client reads it. */
const map = (): MapData => validateMapData(structuredClone(jungleRuins));

/** Every map the game draws, each with env2 (#5206). */
const EVERY_MAP = [...ARENA_MAPS, ...TRAINING_MAPS.values(), TUTORIAL_CANYON].map(({ id }) => id);

describe("interpretMap on Jungle Ruins", () => {
  const scene = interpretMap(map());
  const source = map();

  it("lists every wall, deck, stair, pit, tunnel, water and prop the map has", () => {
    expect(scene.mapId).toBe("jungle-ruins");
    // A wall that holds up a deck is the deck's side, which the deck draws.
    expect(scene.walls).toHaveLength(18);
    expect(scene.walls.length).toBeLessThan(source.walls.length);
    expect(scene.decks).toHaveLength(source.decks.length);
    expect(scene.water).toHaveLength(6);
    expect(scene.decor).toHaveLength(source.decor.length);
    // A tunnel is entered by a pit: the pit is its opening.
    expect(source.tunnels).toHaveLength(1);
    expect(scene.openings).toHaveLength(source.pits.length);
    expect(scene.stairs.length).toBeGreaterThan(0);
    expect(scene.stairs.length).toBeLessThanOrEqual(source.transitions.length);
  });

  it("gives every floor a material, the ground first, and each paving a boundary", () => {
    expect(
      scene.floors.some(({ source: kind, layer }) => kind === "ground" && layer === scene.ground),
    ).toBe(true);
    const pavings = scene.floors.filter(({ source: kind }) => kind === "paving");
    expect(pavings).toHaveLength(4);
    for (const floor of scene.floors) {
      expect(floor.material).toEqual(expect.any(String));
      expect(floor.outline.length).toBeGreaterThanOrEqual(3);
    }
  });

  it("splits the props between env2's components and the legacy art", () => {
    for (const prop of scene.decor) {
      expect(prop.drawnBy).toBe(ENV2_DECOR.has(prop.kind) ? "env2" : "legacy");
    }
    expect(scene.decor.some(({ drawnBy }) => drawnBy === "env2")).toBe(true);
  });

  it("gives every wall segment a lifted top and a face down to its foot", () => {
    for (const wall of scene.walls) {
      expect(wall.height).toBe(WALL_HEIGHT);
      expect(wall.segments).toHaveLength(wall.footprint.length);
      expect(wall.corners).toHaveLength(wall.footprint.length);
      for (const segment of wall.segments) {
        const [a, b] = segment.top;
        expect(a.y).toBeCloseTo(segment.from.y - wall.lift - wall.height);
        expect(b.y).toBeCloseTo(segment.to.y - wall.lift - wall.height);
        expect(segment.face).toHaveLength(4);
        expect(Math.hypot(segment.normal.x, segment.normal.y)).toBeCloseTo(1);
      }
      expect(wall.segments.some(({ seen }) => seen)).toBe(true);
    }
  });

  it("casts the sun's shadow of every wall and deck", () => {
    expect(scene.light.shadowPerHeight).toBeGreaterThan(0);
    for (const wall of scene.walls) {
      expect(wall.shadow.length).toBeGreaterThan(0);
      for (const ring of wall.shadow) {
        expect(ring.length).toBeGreaterThanOrEqual(3);
      }
    }
  });

  it("is deterministic", () => {
    expect(interpretMap(map())).toEqual(scene);
  });

  it("does not change the map it reads", () => {
    const read = map();
    const before = structuredClone(read);
    interpretMap(read);
    expect(read).toEqual(before);
  });
});

describe("interpretMap on a malformed map", () => {
  it("throws for a wall with too few points", () => {
    const broken = map();
    const [wall] = broken.walls;
    if (wall === undefined) {
      throw new Error("Jungle Ruins has no wall");
    }
    const bad: MapData = {
      ...broken,
      walls: [
        {
          kind: "polygon",
          layer: wall.layer,
          points: [
            { x: 0, y: 0 },
            { x: 10, y: 0 },
          ],
        },
      ],
    };
    expect(() => interpretMap(bad)).toThrow(/malformed/);
  });

  it("throws for a deck on a layer the map does not have", () => {
    const broken = map();
    const [deck] = broken.decks;
    if (deck === undefined) {
      throw new Error("Jungle Ruins has no deck");
    }
    expect(() =>
      interpretMap({ ...broken, decks: [{ ...deck, layer: broken.layers + 1 }] }),
    ).toThrow(/malformed/);
  });
});

describe("interpretMap on Frozen Crossing (#5037)", () => {
  const scene = interpretMap(validateMapData(structuredClone(frozenCrossing)));

  it("draws its snowdrifts, rocks, rubble heaps and floor cracks by env2 and the other decor by legacy", () => {
    const byEnv2 = new Set(
      scene.decor.filter(({ drawnBy }) => drawnBy === "env2").map(({ kind }) => kind),
    );
    expect([...byEnv2].sort()).toEqual([
      "floor-crack",
      "grave-slab",
      "rock",
      "rubble-heap",
      "snowdrift",
    ]);
    expect(scene.decor.some(({ drawnBy }) => drawnBy === "legacy")).toBe(true);
  });
});

describe("interpretMap on Arena Long Hall (#5051)", () => {
  const scene = interpretMap(validateMapData(structuredClone(arenaLongHall)));

  it("draws its cairns, rocks, wall growth and plants by env2, and its crypt dressing by legacy", () => {
    const byEnv2 = new Set(
      scene.decor.filter(({ drawnBy }) => drawnBy === "env2").map(({ kind }) => kind),
    );
    expect([...byEnv2].sort()).toEqual([
      "cairn",
      "creeping-vines",
      "fern",
      "grave-slab",
      "moss-patch",
      "moss-run",
      "puddle",
      "rock",
      "roots",
    ]);
    const byLegacy = new Set(
      scene.decor.filter(({ drawnBy }) => drawnBy === "legacy").map(({ kind }) => kind),
    );
    expect(byLegacy).toContain("bones");
    expect(byLegacy).toContain("iron-grating");
  });

  it("reads its ladder as a ladder", () => {
    expect(scene.stairs.some(({ look }) => look === "ladder")).toBe(true);
  });
});

describe("interpretMap on Ember Pits (#5064)", () => {
  const scene = interpretMap(validateMapData(structuredClone(emberPits)));

  it("draws its cinders, floor cracks, fallen masonry and rubble by env2, and its crypt dressing by legacy", () => {
    const byEnv2 = new Set(
      scene.decor.filter(({ drawnBy }) => drawnBy === "env2").map(({ kind }) => kind),
    );
    expect([...byEnv2].sort()).toEqual(["cinders", "fallen-masonry", "floor-crack", "rubble-heap"]);
    const byLegacy = new Set(
      scene.decor.filter(({ drawnBy }) => drawnBy === "legacy").map(({ kind }) => kind),
    );
    expect([...byLegacy].sort()).toEqual([
      "ash-drift",
      "bone-scatter",
      "broken-sword",
      "broken-urn",
      "chain-pile",
      "iron-grating",
      "rune-circle",
      "shield-plaque",
      "skull",
      "torch-bracket-unlit",
      "wall-crack",
    ]);
  });
});

describe("interpretMap on Moss Vale (#5074)", () => {
  const scene = interpretMap(validateMapData(structuredClone(mossVale)));

  it("leaves its drawbridge to the arena scene, which draws it up or down", () => {
    const ids = scene.decks.map(({ id }) => id);
    expect(ids).not.toContain("drawbridge");
    expect(ids).toHaveLength(mossVale.decks.length - 1);
    expect(scene.floors.map(({ id }) => id)).not.toContain("drawbridge");
  });

  it("lays its cobbles as cobblestone", () => {
    const cobbles = new Set(
      mossVale.paving.filter(({ look }) => look === "cobbles").map(({ id }) => id),
    );
    const laid = scene.floors.filter(({ id }) => cobbles.has(id));
    expect(laid.map(({ material }) => material)).toEqual(["cobblestone", "cobblestone"]);
  });

  it("draws its dead trees, grave slab and wild growth by env2, and its crypt dressing by legacy", () => {
    const byEnv2 = new Set(
      scene.decor.filter(({ drawnBy }) => drawnBy === "env2").map(({ kind }) => kind),
    );
    expect([...byEnv2].sort()).toEqual([
      "cairn",
      "creeping-vines",
      "dead-tree",
      "fern",
      "grave-slab",
      "moss-patch",
      "moss-run",
      "puddle",
      "rock",
      "roots",
      "tree",
    ]);
    const byLegacy = new Set(
      scene.decor.filter(({ drawnBy }) => drawnBy === "legacy").map(({ kind }) => kind),
    );
    expect([...byLegacy].sort()).toEqual([
      "ash-drift",
      "bone-scatter",
      "bones",
      "broken-sword",
      "broken-urn",
      "chain-pile",
      "cobweb",
      "hanging-chain",
      "skull",
      "torch-bracket-unlit",
    ]);
  });
});

describe("interpretMap on Scarred Earth (#5125)", () => {
  const scene = interpretMap(validateMapData(structuredClone(scarredEarth)));

  it("draws its cinders, fallen masonry, floor crack and grave slabs by env2, and its braziers and crypt dressing by legacy", () => {
    const byEnv2 = new Set(
      scene.decor.filter(({ drawnBy }) => drawnBy === "env2").map(({ kind }) => kind),
    );
    expect([...byEnv2].sort()).toEqual(["cinders", "fallen-masonry", "floor-crack", "grave-slab"]);
    const byLegacy = new Set(
      scene.decor.filter(({ drawnBy }) => drawnBy === "legacy").map(({ kind }) => kind),
    );
    expect([...byLegacy].sort()).toEqual([
      "ash-drift",
      "banner-torn",
      "bone-scatter",
      "brazier",
      "broken-sword",
      "broken-urn",
      "carved-relief",
      "chain-pile",
      "cobweb",
      "hanging-chain",
      "iron-grating",
      "rune-circle",
      "shield-plaque",
      "skull",
      "torch-bracket-unlit",
    ]);
  });
});

describe("interpretMap on Sandstone Steps (#5140)", () => {
  const scene = interpretMap(validateMapData(structuredClone(sandstoneSteps)));

  it("draws its rock, rubble, fallen masonry and floor cracks by env2, and its wall crack, torches, bones and crypt dressing by legacy", () => {
    const byEnv2 = new Set(
      scene.decor.filter(({ drawnBy }) => drawnBy === "env2").map(({ kind }) => kind),
    );
    expect([...byEnv2].sort()).toEqual(["fallen-masonry", "floor-crack", "rock", "rubble-heap"]);
    const byLegacy = new Set(
      scene.decor.filter(({ drawnBy }) => drawnBy === "legacy").map(({ kind }) => kind),
    );
    expect([...byLegacy].sort()).toEqual([
      "ash-drift",
      "banner-torn",
      "bone-scatter",
      "broken-sword",
      "broken-urn",
      "chain-pile",
      "cobweb",
      "iron-grating",
      "rune-circle",
      "shield-plaque",
      "skull",
      "torch-bracket-unlit",
      "wall-crack",
    ]);
  });
});

describe("interpretMap on Canyon (#5144)", () => {
  const scene = interpretMap(validateMapData(structuredClone(arenaCanyon)));

  it("shades only the floor its rims stand over, not the canyon their bays wrap", () => {
    const distanceTo = (p: Point, ring: readonly Point[]): number =>
      Math.min(
        ...ring.map((a, i) => {
          const b = ring[(i + 1) % ring.length] ?? a;
          const [dx, dy] = [b.x - a.x, b.y - a.y];
          const t = Math.max(
            0,
            Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy)),
          );
          return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy));
        }),
      );
    // Twice the farthest a one-step deck throws its shadow.
    const reach = 2 * scene.light.shadowPerHeight * ELEVATION_STEP;
    let floorLit = 0;
    for (const rim of scene.decks.filter(({ look }) => look === "terrace")) {
      expect(rim.shadow.length).toBeGreaterThan(0);
      for (let y = 10; y < arenaCanyon.height; y += 20) {
        for (let x = 10; x < arenaCanyon.width; x += 20) {
          const p = { x, y };
          if (insidePolygon(p, rim.footprint) || distanceTo(p, rim.footprint) <= reach) {
            continue;
          }
          floorLit += 1;
          expect(
            rim.shadow.some((ring) => insidePolygon(p, ring)),
            `${rim.id} at ${String(x)},${String(y)}`,
          ).toBe(false);
        }
      }
    }
    expect(floorLit).toBeGreaterThan(0);
  });

  it("draws its rock, rubble, fallen masonry and floor cracks by env2, and its wall cracks, torches, bones and gallery dressing by legacy", () => {
    const byEnv2 = new Set(
      scene.decor.filter(({ drawnBy }) => drawnBy === "env2").map(({ kind }) => kind),
    );
    expect([...byEnv2].sort()).toEqual(["fallen-masonry", "floor-crack", "rock", "rubble-heap"]);
    const byLegacy = new Set(
      scene.decor.filter(({ drawnBy }) => drawnBy === "legacy").map(({ kind }) => kind),
    );
    expect([...byLegacy].sort()).toEqual([
      "ash-drift",
      "banner-torn",
      "bone-scatter",
      "bones",
      "broken-sword",
      "broken-urn",
      "chain-pile",
      "cobweb",
      "hanging-chain",
      "iron-grating",
      "rune-circle",
      "shield-plaque",
      "skull",
      "torch-bracket-unlit",
      "wall-crack",
    ]);
  });
});

describe("interpretMap on Ashen Courtyard (#5160)", () => {
  const scene = interpretMap(validateMapData(structuredClone(ashenCourtyard)));
  const paving = (id: string) => scene.floors.find((floor) => floor.id === id);

  it("cuts the south passage's stair pit out of the barbican flags laid over it", () => {
    const holes = paving("barbican-flags")?.holes ?? [];
    expect(holes).toHaveLength(1);
    expect(holes.some((hole) => insidePolygon({ x: 2560, y: 3624 }, hole))).toBe(true);
  });

  it("cuts nothing out of a paving with no pit under it, nor out of one laid below the ground", () => {
    expect(paving("gate-road")?.holes).toEqual([]);
    expect(paving("well-court-flags")?.holes).toEqual([]);
  });
});

describe("a paving's holes (#5160)", () => {
  for (const mapId of EVERY_MAP) {
    it(`lie within the paving on ${mapId}, cut from convex pits`, () => {
      const map = fileMap(mapId);
      if (map === undefined) {
        throw new Error(`no ${mapId}`);
      }
      const scene = interpretMap(map);
      for (const floor of scene.floors.filter(({ source }) => source === "paving")) {
        for (const hole of floor.holes) {
          for (const corner of hole) {
            expect(
              insidePolygon(corner, floor.outline) ||
                distanceToOutline(corner, floor.outline) < 1e-6,
              floor.id,
            ).toBe(true);
          }
        }
      }
      // Only a paving on the ground is cut: the tutorial's streams lie in its gorges, below it (#5204).
      const pavings = scene.floors.filter(
        ({ source, layer }) => source === "paving" && layer === scene.ground,
      );
      const pits = scene.floors.find(({ source }) => source === "ground")?.holes ?? [];
      for (const pit of pits) {
        if (pavings.some(({ outline }) => boxesMeet(boxOfPoints(outline), boxOfPoints(pit)))) {
          expect(convex(pit)).toBe(true);
        }
      }
    });
  }

  it("leaves Arena Long Hall's hall floors whole: its pits lie outside them", () => {
    const scene = interpretMap(validateMapData(structuredClone(arenaLongHall)));
    for (const id of ["west-hall-floor", "east-hall-floor"]) {
      expect(scene.floors.find((floor) => floor.id === id)?.holes, id).toEqual([]);
    }
  });
});

/** Whether `points` turn one way only. */
function convex(points: readonly Point[]): boolean {
  const turns = points.map((b, i) => {
    const a = points[(i + points.length - 1) % points.length] ?? b;
    const c = points[(i + 1) % points.length] ?? b;
    return Math.sign((b.x - a.x) * (c.y - b.y) - (b.y - a.y) * (c.x - b.x));
  });
  return !(turns.includes(1) && turns.includes(-1));
}
