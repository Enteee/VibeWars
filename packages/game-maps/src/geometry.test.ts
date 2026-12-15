import { describe, expect, it } from "vitest";

import {
  boundPolygon,
  distancePointToSegment,
  pointInBoundedPolygon,
  pointInPolygon,
  type Polygon,
} from "@vibewars/game-core";

import { allWallSegments, pointInShape, wallToSegments } from "./geometry.js";
import { matchLayers } from "./layers.js";
import { loadMap } from "./loader.js";
import type { Wall } from "./schema.js";

describe("wallToSegments", () => {
  it("turns a rect into 4 segments forming its perimeter", () => {
    const wall: Wall = { kind: "rect", layer: 0, x: 0, y: 0, width: 10, height: 5 };
    const segments = wallToSegments(wall);
    expect(segments).toHaveLength(4);

    // Every corner should appear as an endpoint of exactly two segments.
    const corners = [
      { x: 0, y: 0 },
      { x: 10, y: 0 },
      { x: 10, y: 5 },
      { x: 0, y: 5 },
    ];
    for (const corner of corners) {
      const touching = segments.filter(
        (s) =>
          (s.a.x === corner.x && s.a.y === corner.y) || (s.b.x === corner.x && s.b.y === corner.y),
      );
      expect(touching).toHaveLength(2);
    }
  });

  it("turns a polygon into N segments closed back to the first point", () => {
    const wall: Wall = {
      kind: "polygon",
      layer: 0,
      points: [
        { x: 0, y: 0 },
        { x: 10, y: 0 },
        { x: 5, y: 10 },
      ],
    };
    const segments = wallToSegments(wall);
    expect(segments).toHaveLength(3);
    // The closing segment connects the last point back to the first.
    const closing = segments[2];
    expect(closing).toEqual({ a: { x: 5, y: 10 }, b: { x: 0, y: 0 } });
  });

  it("handles a larger polygon without losing or duplicating an edge", () => {
    const wall: Wall = {
      kind: "polygon",
      layer: 0,
      points: [
        { x: 0, y: 0 },
        { x: 10, y: 0 },
        { x: 10, y: 10 },
        { x: 5, y: 15 },
        { x: 0, y: 10 },
      ],
    };
    expect(wallToSegments(wall)).toHaveLength(5);
  });
});

describe("allWallSegments", () => {
  it("flattens multiple walls into one segment list", () => {
    const walls: Wall[] = [
      { kind: "rect", layer: 0, x: 0, y: 0, width: 10, height: 10 },
      { kind: "rect", layer: 0, x: 20, y: 20, width: 5, height: 5 },
    ];
    expect(allWallSegments(walls)).toHaveLength(8);
  });

  it("returns an empty list for no walls", () => {
    expect(allWallSegments([])).toEqual([]);
  });
});

describe("pointInShape", () => {
  it("answers on a roughened outline of hundreds of points as on a small polygon (#4369)", () => {
    // A jagged ring of 400 points, banded by height: every point, every
    // side's middle and a spread of points round it answer as every side
    // counted one by one does, on a side or by the even-odd count.
    const ring = Array.from({ length: 400 }, (_, k) => {
      const angle = (k / 400) * 2 * Math.PI;
      const reach = 900 + (k % 2 === 0 ? 40 : -25) + (k % 7) * 3;
      return {
        x: Math.round(1000 + Math.cos(angle) * reach),
        y: Math.round(1000 + Math.sin(angle) * reach),
      };
    });
    const sideCrosses = (point: { x: number; y: number }, k: number): boolean => {
      const a = ring[k] ?? { x: 0, y: 0 };
      const b = ring[(k + 1) % ring.length] ?? a;
      return (
        a.y > point.y !== b.y > point.y &&
        point.x < a.x + ((point.y - a.y) / (b.y - a.y)) * (b.x - a.x)
      );
    };
    const probes = [
      ...ring,
      ...ring.map((point, k) => {
        const next = ring[(k + 1) % ring.length] ?? point;
        return { x: (point.x + next.x) / 2, y: (point.y + next.y) / 2 };
      }),
      ...Array.from({ length: 2000 }, (_, k) => ({
        x: ((k * 37) % 2100) - 50,
        y: ((k * 53) % 2100) - 50,
      })),
    ];
    for (const point of probes) {
      const onSide = wallToSegments({ kind: "polygon", points: ring }).some(
        (side) => distancePointToSegment(point, side) === 0,
      );
      const crossings = ring.filter((_, k) => sideCrosses(point, k)).length;
      expect(pointInShape(point, { kind: "polygon", points: ring }), JSON.stringify(point)).toBe(
        onSide || crossings % 2 === 1,
      );
    }
  });
});

describe("pointInBoundedPolygon (#5247)", () => {
  /** Every layer polygon a body is tested against each tick. */
  const layerPolygons = (mapId: string): Polygon[] => {
    const layers = matchLayers(loadMap(mapId));
    return [
      ...(layers.outline === undefined ? [] : [layers.outline.polygon]),
      ...layers.pits,
      ...layers.transitions.map((transition) => transition.area),
      ...layers.shallowWater.flat(),
    ];
  };

  /** A grid over the polygon's box and past it, with every corner and side middle. */
  const probes = (polygon: Polygon): { x: number; y: number }[] => {
    const { minX, minY, maxX, maxY } = boundPolygon(polygon);
    const width = maxX - minX;
    const height = maxY - minY;
    const grid: { x: number; y: number }[] = [];
    for (let i = -2; i <= 22; i += 1) {
      for (let j = -2; j <= 22; j += 1) {
        grid.push({ x: minX + (width * i) / 20, y: minY + (height * j) / 20 });
      }
    }
    return [
      ...grid,
      ...polygon,
      ...polygon.map((corner, at) => {
        const next = polygon[(at + 1) % polygon.length] ?? corner;
        return { x: (corner.x + next.x) / 2, y: (corner.y + next.y) / 2 };
      }),
    ];
  };

  it.each(["hall-of-heroes-capture", "arena-long-hall", "guild-hall-isle", "arena-crossroads"])(
    "answers as pointInPolygon on every layer polygon of %s",
    (mapId) => {
      const polygons = layerPolygons(mapId);
      expect(polygons.length).toBeGreaterThan(0);
      for (const polygon of polygons) {
        const bounded = boundPolygon(polygon);
        for (const point of probes(polygon)) {
          expect(pointInBoundedPolygon(point, bounded)).toBe(pointInPolygon(point, polygon));
        }
      }
    },
  );

  it("holds nothing in an empty or a degenerate polygon", () => {
    const line: Polygon = [
      { x: 0, y: 0 },
      { x: 10, y: 0 },
    ];
    for (const polygon of [[], line]) {
      const bounded = boundPolygon(polygon);
      for (const point of [
        { x: 0, y: 0 },
        { x: 5, y: 0 },
        { x: 5, y: 1 },
      ]) {
        expect(pointInBoundedPolygon(point, bounded)).toBe(pointInPolygon(point, polygon));
      }
    }
  });
});
