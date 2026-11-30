import { describe, expect, it } from "vitest";

import { distancePointToSegment } from "@vibewars/game-core";

import { allWallSegments, pointInShape, wallToSegments } from "./geometry.js";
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
