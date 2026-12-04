import type { Vec2 } from "@vibewars/game-core";
import { describe, expect, it } from "vitest";

import { shapesOverlap, shapeVertices } from "../geometry.js";
import { loadAllMaps } from "../loader.js";
import { mapDataSchema, type MapData } from "../schema.js";
import heightsData from "../../training/training-heights/map.json" with { type: "json" };
import { findSymmetry } from "./map-symmetry.js";
import {
  alreadyRoughened,
  fitRoughened,
  MAX_NAV_NODES,
  navNodeCount,
  roughenMap,
} from "./roughen-map.js";

/** Every map, loaded once: validating them all takes longer than one test may. */
const MAPS = new Map(loadAllMaps().map((map) => [map.id, map]));

function loadMap(id: string): MapData {
  const map = MAPS.get(id);
  if (map === undefined) throw new Error(`no ${id}`);
  return map;
}

const HALLS = ["hall-of-heroes-king", "hall-of-heroes-capture", "hall-of-heroes-relic"];

/** How far the farthest of `points`, moved by `image`, is from the nearest of `onto`. */
function worstImage(
  points: readonly Vec2[],
  onto: readonly Vec2[],
  image: (point: Vec2) => Vec2,
): number {
  return Math.max(
    ...points.map((point) => {
      const moved = image(point);
      return Math.min(...onto.map((other) => Math.hypot(other.x - moved.x, other.y - moved.y)));
    }),
  );
}

describe("roughenMap (#4369)", () => {
  it("grows no water over a ramp beside it", () => {
    const canyon = loadMap("arena-canyon");
    const ramp = canyon.transitions.find(({ id }) => id === "bridge-ledge-ramp");
    if (ramp === undefined) throw new Error("no bridge-ledge-ramp");
    // A deep pool ten units west of the ramp.
    const pool = {
      kind: "polygon" as const,
      points: [
        { x: 1220, y: 800 },
        { x: 1440, y: 800 },
        { x: 1440, y: 1010 },
        { x: 1220, y: 1010 },
      ],
    };
    const map: MapData = {
      ...canyon,
      // Without the stream, which runs through the pool: their shores would share a seam.
      water: [
        ...(canyon.water ?? []).filter(({ id }) => id !== "bed-stream"),
        { id: "test-pool", layer: 1, depth: "deep", area: pool },
      ],
    };
    const water = roughenMap(map).map.water?.find(({ id }) => id === "test-pool");
    expect(shapeVertices(water?.area ?? pool).length).toBeGreaterThan(4);
    expect(shapesOverlap(water?.area ?? pool, ramp.area)).toBe(false);
  }, 60_000);

  it("leaves a basin as authored, and its neighbours pin to it (#4381)", () => {
    const canyon = loadMap("arena-canyon");
    const basin = {
      kind: "polygon" as const,
      points: [
        { x: 1220, y: 800 },
        { x: 1440, y: 800 },
        { x: 1440, y: 1010 },
        { x: 1220, y: 1010 },
      ],
    };
    const map: MapData = {
      ...canyon,
      water: [
        ...(canyon.water ?? []),
        { id: "test-basin", layer: 1, depth: "deep", basin: true, area: basin },
      ],
    };
    const report = roughenMap(map);
    expect(report.map.water?.find(({ id }) => id === "test-basin")?.area).toEqual(basin);
    expect(report.notes).toContain("test-basin: a basin, stayed as authored");
  }, 60_000);

  it("refuses mirror mode on a map with no symmetry", () => {
    expect(() => roughenMap(loadMap("arena-canyon"), { mirror: true })).toThrow(/no symmetry/);
  });

  it.each(HALLS)("gives %s's three teams the same edges, turned", (id) => {
    const map = loadMap(id);
    const outline = map.bounds.kind === "outline" ? map.bounds.outline : [];
    const shapes = [
      ...(map.water ?? []).map(({ area }) => ({ kind: "water", points: shapeVertices(area) })),
      ...(map.zones ?? []).map(({ area }) => ({ kind: "zone", points: shapeVertices(area) })),
      { kind: "edge", points: outline },
    ];
    const symmetry = findSymmetry(map.width, map.height, map.teams, shapes);
    expect(symmetry).toHaveLength(3);
    expect(alreadyRoughened(map)).toBe(true);
    // Team 0's edge, turned, is team 1's: within rounding to whole units.
    for (const image of symmetry ?? []) {
      expect(worstImage(outline, outline, image)).toBeLessThanOrEqual(1.5);
      for (const { points } of shapes) {
        const onto = shapes.map((other) => worstImage(points, other.points, image));
        expect(Math.min(...onto)).toBeLessThanOrEqual(1.5);
      }
    }
  });

  it.each([...MAPS.values()].filter((map) => !alreadyRoughened(map)).map((map) => map.id))(
    "roughens %s, still unroughened, into a map the schema and the bots take",
    (id) => {
      const out = roughenMap(loadMap(id)).map;
      const checked = mapDataSchema.safeParse(out);
      expect(checked.success ? [] : checked.error.issues.map(({ message }) => message)).toEqual([]);
      expect(navNodeCount(out)).toBeLessThanOrEqual(MAX_NAV_NODES);
    },
    120_000,
  );
});

describe("fitRoughened (#4411)", () => {
  // The Heights as authored has 204 nodes; roughened, 209 at scale 1, 196 at 0.75 and 201 at 0.42.
  const heights = mapDataSchema.parse(heightsData);

  it("gives what roughenMap does when scale 1 passes", () => {
    const fit = fitRoughened(heights, { maxNodes: MAX_NAV_NODES, checks: [] });
    expect(fit.fits && fit.scale).toBe(1);
    expect(fit.fits && fit.report.map).toEqual(roughenMap(heights).map);
  });

  it("backs off to a lower scale when scale 1 goes over the node cap", () => {
    const fit = fitRoughened(heights, { maxNodes: 200, checks: [] });
    if (!fit.fits) throw new Error(JSON.stringify(fit.failures));
    expect(fit.scale).toBe(0.75);
    expect(navNodeCount(fit.report.map)).toBeLessThanOrEqual(200);
  });

  it("backs off when a balance check fails, and refuses when every scale fails one", () => {
    const tries: number[] = [];
    const fit = fitRoughened(heights, {
      checks: [
        {
          name: "a check only the authored shapes pass",
          run: (map) => {
            tries.push(navNodeCount(map));
            return { pass: false, measured: `${String(tries.length)} tries` };
          },
        },
      ],
    });
    expect(fit).toEqual({
      fits: false,
      failures: [{ check: "a check only the authored shapes pass", measured: "4 tries" }],
    });
    expect(tries).toHaveLength(4);
  });

  it("refuses a map no scale brings under the cap, naming the count", () => {
    expect(fitRoughened(heights, { maxNodes: 190, checks: [] })).toEqual({
      fits: false,
      failures: [{ check: "nav nodes", measured: "201, at most 190" }],
    });
  });
});

describe("roughening pits (#4703)", () => {
  const heights = mapDataSchema.parse(heightsData);
  const xs = (points: readonly Vec2[]): readonly number[] => [
    Math.min(...points.map(({ x }) => x)),
    Math.max(...points.map(({ x }) => x)),
  ];

  it("leaves a pit a tunnel runs into as its rect", () => {
    expect(roughenMap(heights, { only: "pit" }).map.pits).toEqual(heights.pits);
  });

  it("gives a ragged rim, east and west ends put, every ramp's foot still on it", () => {
    const open: MapData = { ...heights, tunnels: [] };
    const { pits } = roughenMap(open, { only: "pit" }).map;
    for (const [index, pit] of pits.entries()) {
      const before = heights.pits[index];
      if (before === undefined) throw new Error("no pit");
      expect(pit.footprint.kind).toBe("polygon");
      expect(shapeVertices(pit.footprint).length).toBeGreaterThan(4);
      expect(xs(shapeVertices(pit.footprint))).toEqual(xs(shapeVertices(before.footprint)));
    }
    // The schema holds every ramp into a pit up to its rim, and the rim simple.
    expect(() => mapDataSchema.parse({ ...open, pits })).not.toThrow();
  }, 60_000);
});
