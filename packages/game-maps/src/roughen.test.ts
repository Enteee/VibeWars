import { distancePointToSegment, pointInPolygon, type Vec2 } from "@vibewars/game-core";
import { describe, expect, it } from "vitest";

import { shapeVertices } from "./geometry.js";
import { loadAllMaps } from "./loader.js";
import {
  looksRoughened,
  polygonIsSimple,
  ROUGHEN_KEEP_OUT,
  roughenPolygon,
  type RoughenOptions,
} from "./roughen.js";
import { alreadyRoughened } from "./tools/roughen-map.js";
import type { MapData } from "./schema.js";

const square = (x: number, y: number, size: number): Vec2[] => [
  { x, y },
  { x: x + size, y },
  { x: x + size, y: y + size },
  { x, y: y + size },
];

const POND = square(400, 400, 400);

/** Every map, loaded once: validating them all takes longer than one test may. */
const MAPS = new Map(loadAllMaps().map((map) => [map.id, map]));
const ROUGHENED = [
  "arena-canyon",
  "blackwater-ford",
  "broken-tower",
  "cinder-sanctum",
  "elite-zaishen-battle",
  "elonian-plateau",
  "ember-pits",
  "guild-hall-isle",
  "moss-vale",
  "sandstone-steps",
  "scarred-earth",
  "threefold-keep",
];

function loadMap(id: string): MapData {
  const map = MAPS.get(id);
  if (map === undefined) throw new Error(`no ${id}`);
  return map;
}

const options = (extra: Partial<RoughenOptions> = {}): RoughenOptions => ({
  mapId: "test-map",
  elementId: "pond",
  kind: "deep-water",
  keepOut: [],
  pinned: [],
  siblings: [],
  within: { width: 1200, height: 1200 },
  ...extra,
});

/** How far `point` is from the outline of `polygon`. */
function offOutline(point: Vec2, polygon: readonly Vec2[]): number {
  return Math.min(
    ...polygon.map((a, at) =>
      distancePointToSegment(point, { a, b: polygon[(at + 1) % polygon.length] ?? a }),
    ),
  );
}

describe("roughenPolygon (#4303)", () => {
  it("gives the same integer polygon every time, and another for another map", () => {
    const first = roughenPolygon(POND, options());
    const again = roughenPolygon(POND, options());
    const other = roughenPolygon(POND, options({ mapId: "other-map" }));
    expect(first).toBeDefined();
    expect(again).toEqual(first);
    expect(other?.points).not.toEqual(first?.points);
    expect(first?.points.every(({ x, y }) => Number.isInteger(x) && Number.isInteger(y))).toBe(
      true,
    );
    expect(polygonIsSimple(first?.points ?? [])).toBe(true);
    expect(first?.points.some((point) => offOutline(point, POND) > 10)).toBe(true);
  });

  it("moves nothing within 60 units of a keep-out point", () => {
    const spawn = { x: 600, y: 400 };
    const out = roughenPolygon(POND, options({ keepOut: [spawn] }));
    const near = (out?.points ?? []).filter(
      (point) => Math.hypot(point.x - spawn.x, point.y - spawn.y) < ROUGHEN_KEEP_OUT,
    );
    expect(near.length).toBeGreaterThan(0);
    for (const point of near) {
      expect(offOutline(point, POND)).toBeLessThanOrEqual(0.5);
    }
  });

  it("keeps a shallow inside the roughened deep water it lay in", () => {
    const deep = roughenPolygon(POND, options());
    if (deep === undefined) throw new Error("the pond stayed authored");
    const shallow = roughenPolygon(
      square(480, 480, 240),
      options({ elementId: "ford", kind: "shallow-water", inside: deep.points }),
    );
    expect(shallow).toBeDefined();
    expect(shallow?.points.every((point) => pointInPolygon(point, deep.points))).toBe(true);
  });

  it("gives up, undefined, when no amplitude fits", () => {
    expect(roughenPolygon(POND, options({ inside: square(0, 0, 100) }))).toBeUndefined();
  });

  it("wrote the study's point counts into its three maps", () => {
    const counted = (id: string) => {
      const map = loadMap(id);
      const sum = (shapes: readonly { area: Parameters<typeof shapeVertices>[0] }[] = []) =>
        shapes.reduce((total, { area }) => total + shapeVertices(area).length, 0);
      return {
        water: sum(map.water),
        zones: sum(map.zones),
        edge: map.bounds.kind === "outline" ? map.bounds.outline.length : 4,
      };
    };
    expect(counted("blackwater-ford")).toEqual({ water: 327, zones: 76, edge: 428 });
    expect(counted("ember-pits")).toEqual({ water: 0, zones: 266, edge: 309 });
    // Moss Vale's falls pool and pit pools stay as authored, below ground.
    expect(counted("moss-vale")).toEqual({ water: 302, zones: 96, edge: 435 });
  });

  it("leaves a pit's floor as authored, so nothing it holds reaches under the lip", () => {
    for (const id of ROUGHENED) {
      const map = loadMap(id);
      const below = [...(map.water ?? []), ...(map.zones ?? [])].filter(
        ({ layer }) => layer < map.groundLayer,
      );
      for (const { area } of below) {
        expect(looksRoughened(shapeVertices(area), "zone"), id).toBe(false);
      }
    }
    const mossVale = loadMap("moss-vale");
    expect(mossVale.water?.some(({ layer }) => layer < mossVale.groundLayer)).toBe(true);
  });

  it("knows a roughened map, so the tool refuses to roughen it twice", () => {
    for (const id of ROUGHENED) {
      expect(alreadyRoughened(loadMap(id)), id).toBe(true);
    }
    for (const map of MAPS.values()) {
      if (!ROUGHENED.includes(map.id)) {
        expect(alreadyRoughened(map), map.id).toBe(false);
      }
    }
  });
});
