import { createHash } from "node:crypto";

import jungleRuins from "@vibewars/game-maps/maps/jungle-ruins/map.json" with { type: "json" };
import { validateMapData } from "@vibewars/game-maps/schema";
import { describe, expect, it } from "vitest";

import { boxesMeet, boxOfPoints, insidePolygon, type Point } from "../../vector/path.js";
import type { MaterialId } from "../materials/library.js";
import { TRANSITION_RULES } from "../materials/transitions.js";
import {
  interpretMap,
  type EnvironmentScene,
  type FloorRegion,
  type WallPiece,
  type WaterRegion,
} from "./map-interpretation.js";
import { blockersBuilt, transitions, type TransitionBand } from "./transitions.js";

const rect = (x: number, y: number, width: number, height: number): Point[] => [
  { x, y },
  { x: x + width, y },
  { x: x + width, y: y + height },
  { x, y: y + height },
];

const paving = (id: string, outline: Point[], material: MaterialId): FloorRegion => ({
  id,
  layer: 1,
  outline,
  holes: [],
  material,
  lift: 0,
  source: "paving",
});

const water = (id: string, outline: Point[]): WaterRegion => ({
  id,
  layer: 1,
  depth: "deep",
  outline,
  lift: 0,
});

const wall = (id: string, footprint: Point[]): WallPiece => ({
  id,
  layer: 1,
  footprint,
  material: "fieldstone",
  lift: 0,
  height: 28,
  top: footprint,
  segments: [],
  corners: footprint,
  shadow: footprint,
});

/** A jungle-floor ground over `outline`, with `holes` cut out and these shapes on it. */
function scene(
  outline: Point[],
  on: {
    readonly holes?: Point[][];
    readonly pavings?: FloorRegion[];
    readonly water?: WaterRegion[];
    readonly walls?: WallPiece[];
  },
): EnvironmentScene {
  const holes = on.holes ?? [];
  return {
    mapId: "fixture",
    biome: "jungle",
    width: 1000,
    height: 1000,
    ground: 1,
    outline,
    shadowPerHeight: { x: 0, y: 0 },
    floors: [
      {
        id: "ground",
        layer: 1,
        outline,
        holes,
        material: "jungle-floor",
        lift: 0,
        source: "ground",
      },
      ...(on.pavings ?? []),
    ],
    walls: on.walls ?? [],
    decks: [],
    stairs: [],
    openings: holes.map((hole, i) => ({ id: `pit-${String(i)}`, outline: hole })),
    water: on.water ?? [],
    decor: [],
    lights: [],
    combat: [],
  };
}

/** A band that is not there: no points, so a test that expected one fails on its count. */
const none: TransitionBand = {
  id: "none",
  layer: 1,
  lift: 0,
  boundary: [],
  band: [],
  rule: { soft: "jungle-floor", hard: "shore", width: 0, edge: "rocky", details: [] },
};

/** The band's far edge: each boundary point's partner, where the band reached past it. */
function farPoints(band: TransitionBand): Point[] {
  return band.boundary.flatMap((at, k) => {
    const far = band.band[band.band.length - 1 - k];
    return far === undefined || Math.hypot(far.x - at.x, far.y - at.y) < 1e-6 ? [] : [far];
  });
}

const distanceToLine = (point: Point, line: readonly Point[]): number =>
  Math.min(
    ...line.slice(1).map((b, i) => {
      const a = line[i] ?? b;
      const [dx, dy] = [b.x - a.x, b.y - a.y];
      const t = Math.max(
        0,
        Math.min(1, ((point.x - a.x) * dx + (point.y - a.y) * dy) / (dx * dx + dy * dy || 1)),
      );
      return Math.hypot(point.x - (a.x + t * dx), point.y - (a.y + t * dy));
    }),
  );

const width = (band: TransitionBand): number =>
  Math.max(
    0,
    ...band.boundary.map((at, k) => {
      const far = band.band[band.band.length - 1 - k] ?? at;
      return Math.hypot(far.x - at.x, far.y - at.y);
    }),
  );

/** `n` dirt pavings 50 wide, ten a row 40 apart, on one ground floor. */
const pavingField = (n: number): EnvironmentScene =>
  scene(rect(0, 0, 1000, 1000), {
    pavings: Array.from({ length: n }, (_, i) =>
      paving(
        `camp-${String(i)}`,
        rect(50 + (i % 10) * 90, 50 + Math.floor(i / 10) * 90, 50, 50),
        "camp-dirt",
      ),
    ),
  });

describe("transitions", () => {
  const dirt = paving("camp", rect(400, 400, 200, 200), "camp-dirt");
  const pit = rect(620, 420, 60, 60);
  const fixture = scene(rect(0, 0, 1000, 1000), {
    holes: [pit],
    pavings: [dirt],
    water: [water("pond", rect(100, 100, 150, 150))],
    walls: [wall("wall", rect(380, 300, 240, 20))],
  });

  it("lays every band within its rule's width of its boundary, on its soft side", () => {
    const bands = transitions(fixture);
    const hard = new Map([
      ["camp", dirt.outline],
      ["pond", rect(100, 100, 150, 150)],
    ]);
    // A wall has no row: it borders nothing, but no band runs into it.
    expect(new Set(bands.map(({ id }) => id.split(":")[0]))).toEqual(new Set(hard.keys()));
    for (const band of bands) {
      const outline = hard.get(band.id.split(":")[0] ?? "") ?? [];
      for (const point of farPoints(band)) {
        expect(distanceToLine(point, band.boundary)).toBeLessThanOrEqual(band.rule.width + 1e-6);
        expect(insidePolygon(point, outline)).toBe(false);
        expect(insidePolygon(point, rect(380, 300, 240, 20))).toBe(false);
      }
    }
  });

  it("stops short of a hole: no band point inside a pit", () => {
    const bands = transitions(fixture);
    // The pit is 20 units east of the paving: the band there is less than half of that.
    const east = farPoints(bands.find(({ id }) => id === "camp:ground:1") ?? bands[0] ?? none);
    const facing = east.filter(({ y }) => y > 425 && y < 475);
    expect(facing.length).toBeGreaterThan(0);
    for (const { x } of facing) {
      expect(x - 600).toBeLessThan(10);
    }
    expect(Math.max(...east.map(({ x }) => x - 600))).toBeGreaterThan(20);
    for (const band of bands) {
      for (const point of band.band) {
        expect(insidePolygon(point, pit)).toBe(false);
      }
    }
  });

  it("shrinks a band in a strip narrower than twice its width to under half the strip", () => {
    // A 40-unit causeway between two ponds: the shore's rule is 30 wide.
    const strip = scene(rect(0, 0, 400, 1000), {
      water: [water("north", rect(0, 0, 400, 480)), water("south", rect(0, 520, 400, 480))],
    });
    const bands = transitions(strip);
    expect(bands.length).toBeGreaterThan(0);
    for (const band of bands) {
      expect(width(band)).toBeLessThan(20);
    }
    // The later band stops at the earlier one: their far edges never cross.
    const [north, south] = ["north:ground:2", "south:ground:0"].map(
      (id) => bands.find((band) => band.id === id) ?? none,
    );
    expect(farPoints(north ?? none).length).toBeGreaterThan(0);
    expect(farPoints(south ?? none).length).toBeGreaterThan(0);
    for (const point of farPoints(south ?? none)) {
      expect(insidePolygon(point, (north ?? none).band)).toBe(false);
    }
  });

  it("is deterministic, and moving one region moves only its own bands", () => {
    expect(transitions(fixture)).toEqual(transitions(fixture));
    const moved = scene(rect(0, 0, 1000, 1000), {
      holes: [pit],
      pavings: [dirt],
      water: [water("pond", rect(110, 120, 150, 150))],
      walls: [wall("wall", rect(380, 300, 240, 20))],
    });
    const others = (bands: TransitionBand[]) => bands.filter(({ id }) => !id.startsWith("pond:"));
    expect(others(transitions(moved))).toEqual(others(transitions(fixture)));
    expect(transitions(moved)).not.toEqual(transitions(fixture));
  });

  it("builds blockers in linear, not quadratic, proportion to the pavings (#4993)", () => {
    const builds = (n: number): number => {
      const before = blockersBuilt();
      transitions(pavingField(n));
      return blockersBuilt() - before;
    };
    const [few, many] = [builds(20), builds(80)];
    expect(few).toBeGreaterThan(20);
    // Four times the pavings: about four times the builds, where every hard edge
    // rebuilding every shape and band would be sixteen.
    expect(many / few).toBeLessThan(5);
  });

  it("keeps a pair with no rule hard: no band", () => {
    const bare = scene(rect(0, 0, 1000, 1000), {
      pavings: [paving("deck-ish", rect(400, 400, 200, 200), "terrace-stone")],
    });
    expect(transitions(bare)).toEqual([]);
  });
});

describe("transitions on Jungle Ruins", () => {
  const scene = interpretMap(validateMapData(structuredClone(jungleRuins)));
  const bands = transitions(scene);

  it("borders the shore, the camps and the forecourts", () => {
    const hards = new Set(bands.map(({ rule }) => rule.hard));
    expect(hards).toEqual(new Set(["shore", "camp-dirt", "limestone-slabs"]));
  });

  it("never crosses a hard gameplay edge: no band point in a pit, a wall, a deck or its face", () => {
    for (const band of bands) {
      const hard = [
        ...scene.openings.map(({ outline }) => outline),
        ...scene.walls
          .filter(({ layer, id }) => layer === band.layer && !band.id.startsWith(`${id}:`))
          .map(({ footprint }) => footprint),
        ...scene.decks
          .filter(({ layer }) => layer === band.layer + 1)
          .flatMap(({ footprint, edges }) => [footprint, ...edges.map(({ face }) => face)]),
      ];
      for (const point of farPoints(band)) {
        for (const outline of hard) {
          expect(insidePolygon(point, outline)).toBe(false);
        }
      }
    }
  });

  it("clips a later rule's band by an earlier one's", () => {
    const order = (band: TransitionBand) => TRANSITION_RULES.indexOf(band.rule);
    for (const later of bands) {
      for (const earlier of bands) {
        if (
          earlier.layer !== later.layer ||
          order(earlier) >= order(later) ||
          !boxesMeet(boxOfPoints(earlier.band), boxOfPoints(later.band))
        ) {
          continue;
        }
        for (const point of farPoints(later)) {
          expect(insidePolygon(point, earlier.band)).toBe(false);
        }
      }
    }
  });
});

/** Every arena and training map. */
const MAPS = import.meta.glob<unknown>(
  [
    "../../../../../../packages/game-maps/maps/*/map.json",
    "../../../../../../packages/game-maps/training/*/map.json",
  ],
  { eager: true, import: "default" },
);

/** `map`'s scene, or null for a map whose looks env2 has no material for yet. */
function sceneOf(map: unknown): EnvironmentScene | null {
  try {
    return interpretMap(validateMapData(structuredClone(map)));
  } catch (error) {
    if (error instanceof Error && error.message.startsWith("env2 has no material")) {
      return null;
    }
    throw error;
  }
}

describe("transitions on every map env2 draws", () => {
  it("lays the same bands as before the blocker index (#4993)", () => {
    const scenes: EnvironmentScene[] = Object.keys(MAPS)
      .sort()
      .flatMap((file) => {
        const scene = sceneOf(MAPS[file]);
        return scene === null ? [] : [scene];
      });
    expect(scenes.length).toBeGreaterThan(10);
    // Each map's band count and the digest of its bands, as JSON.
    const digests = Object.fromEntries(
      scenes.map((scene) => {
        const bands = transitions(scene);
        const digest = createHash("sha256").update(JSON.stringify(bands)).digest("hex");
        return [scene.mapId, `${String(bands.length)} ${digest}`];
      }),
    );
    for (const n of [20, 80]) {
      const bands = transitions(pavingField(n));
      const digest = createHash("sha256").update(JSON.stringify(bands)).digest("hex");
      digests[`paving-field-${String(n)}`] = `${String(bands.length)} ${digest}`;
    }
    expect(digests).toMatchSnapshot();
  });
});
