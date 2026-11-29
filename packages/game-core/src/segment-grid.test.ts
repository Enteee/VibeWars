import { describe, expect, it } from "vitest";

import { firstHit, hasLineOfSight, segment, type Segment } from "./geometry.js";
import { createRng } from "./rng.js";
import { indexSegments, segmentsAlong, segmentsInBox } from "./segment-grid.js";
import { vec2, type Vec2 } from "./vec2.js";

/** A roughened edge's worth of sides (#4303): short ones on whole units, some on a cell's border. */
function sides(seed: number, count: number): Segment[] {
  const rng = createRng(seed);
  const point = (): Vec2 =>
    vec2(Math.round(rng.nextFloat() * 1000), Math.round(rng.nextFloat() * 800));
  return Array.from({ length: count }, (_, at) => {
    const a = at % 5 === 0 ? vec2(128, Math.round(rng.nextFloat() * 800)) : point();
    const reach = at % 7 === 0 ? 400 : 60;
    const b = vec2(
      a.x + Math.round((rng.nextFloat() - 0.5) * reach),
      at % 3 === 0 ? a.y : a.y + Math.round((rng.nextFloat() - 0.5) * reach),
    );
    return segment(a, b);
  });
}

describe("the segment grid (#4303)", () => {
  const indexed = indexSegments(sides(7, 400));
  const plain = [...indexed];
  const rng = createRng(11);
  const point = (): Vec2 =>
    vec2(Math.round(rng.nextFloat() * 1200) - 100, Math.round(rng.nextFloat() * 1000) - 100);
  const lines = Array.from({ length: 2000 }, (_, at) => {
    const from = point();
    // Some lines straight down or across, on a cell's border.
    if (at % 9 === 0) return [vec2(128, from.y), vec2(128, point().y)] as const;
    if (at % 11 === 0) return [vec2(from.x, 192), vec2(point().x, 192)] as const;
    return [from, point()] as const;
  });

  it("answers sight exactly as the full scan does", () => {
    for (const [from, to] of lines) {
      expect(hasLineOfSight(from, to, indexed)).toBe(hasLineOfSight(from, to, plain));
    }
  });

  it("finds the same first hit as the full scan", () => {
    for (const [from, to] of lines) {
      expect(firstHit(from, to, indexed)).toEqual(firstHit(from, to, plain));
    }
  });

  it("hands back every side that meets a line, and fewer than all", () => {
    let total = 0;
    for (const [from, to] of lines) {
      const near = new Set(segmentsAlong(indexed, from, to));
      total += near.size;
      for (const side of plain) {
        if (!hasLineOfSight(from, to, [side])) {
          expect(near.has(side)).toBe(true);
        }
      }
    }
    expect(total / lines.length).toBeLessThan(plain.length / 2);
  });

  it("hands back every side in a box, in the list's order", () => {
    for (let at = 0; at < 500; at++) {
      const low = point();
      const high = vec2(low.x + rng.nextFloat() * 100, low.y + rng.nextFloat() * 100);
      const near = segmentsInBox(indexed, low, high);
      expect(near.map((side) => plain.indexOf(side))).toEqual(
        near.map((side) => plain.indexOf(side)).sort((x, y) => x - y),
      );
      const inside = plain.filter(
        ({ a, b }) =>
          Math.max(a.x, b.x) >= low.x &&
          Math.min(a.x, b.x) <= high.x &&
          Math.max(a.y, b.y) >= low.y &&
          Math.min(a.y, b.y) <= high.y,
      );
      // A side whose box overlaps the query's is a candidate.
      for (const side of inside) {
        expect(near).toContain(side);
      }
    }
  });

  it("leaves a short list unindexed: every query is the list itself", () => {
    const few = indexSegments(sides(3, 10));
    expect(segmentsAlong(few, vec2(0, 0), vec2(10, 10))).toBe(few);
    expect(segmentsInBox(few, vec2(0, 0), vec2(10, 10))).toBe(few);
  });
});
