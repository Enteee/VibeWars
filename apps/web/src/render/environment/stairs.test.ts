import { describe, expect, it } from "vitest";

import type { Placed } from "../vector/display-list.js";
import { seededRandom, type Point } from "../vector/path.js";
import type { Stair } from "./map-interpretation.js";
import { flightOutline, stair, steppedCheek } from "./stairs.js";

/**
 * A flight the way `interpretMap` lays one: `count` treads from the foot
 * at `low` to the head at `high`, each a quad lifted to its upper edge's
 * height, with the south side as a sloped quad when it shows.
 */
function flight(uphill: Stair["uphill"], count: number, withSide = true): Stair {
  const [low, high] = [0, 28];
  const area = { left: 100, top: 200, right: 100 + count * 11, bottom: 260 };
  const along = uphill === "e" || uphill === "w" ? area.right - area.left : area.bottom - area.top;
  const at = (t: number, across: number): Point => {
    switch (uphill) {
      case "n":
        return { x: area.left + across * (area.right - area.left), y: area.bottom - t * along };
      case "s":
        return { x: area.left + across * (area.right - area.left), y: area.top + t * along };
      case "e":
        return { x: area.left + t * along, y: area.top + across * (area.bottom - area.top) };
      case "w":
        return { x: area.right - t * along, y: area.top + across * (area.bottom - area.top) };
    }
  };
  const treads = Array.from({ length: count }, (_, k) => {
    const [t0, t1] = [k / count, (k + 1) / count];
    const flat = (p: Point): Point => ({ x: p.x, y: p.y - (low + t1 * (high - low)) });
    return [flat(at(t0, 0)), flat(at(t1, 0)), flat(at(t1, 1)), flat(at(t0, 1))];
  });
  return {
    id: "test",
    from: 0,
    to: 1,
    area,
    uphill,
    material: "stair-stone",
    low,
    high,
    treads,
    side: withSide
      ? [
          { x: area.left, y: area.bottom - low },
          { x: area.right, y: area.bottom - high },
          { x: area.right, y: area.bottom - low },
          { x: area.left, y: area.bottom - low },
        ]
      : [],
  };
}

/** The box every paint in `list` stays inside. */
const reach = (list: readonly Placed[]) => ({
  left: Math.min(...list.map((p) => p.box.left)),
  top: Math.min(...list.map((p) => p.box.top)),
  right: Math.max(...list.map((p) => p.box.right)),
  bottom: Math.max(...list.map((p) => p.box.bottom)),
});

const draw = (f: Stair, seed = "stair:test"): Placed[] => {
  const out: Placed[] = [];
  stair(out, f, seededRandom(seed));
  return out;
};

describe("the stairs component", () => {
  it("is deterministic for a seed", () => {
    expect(draw(flight("e", 6))).toEqual(draw(flight("e", 6)));
  });

  it("outlines the flight tread by tread, so an across flight steps", () => {
    const f = flight("e", 4);
    const outline = flightOutline(f.treads);
    expect(outline).toHaveLength(f.treads.length * 4);
    // The near (north) edge climbs: each tread's corners sit higher than the last's.
    const northCorners = outline.slice(0, f.treads.length * 2);
    for (let i = 2; i < northCorners.length; i += 2) {
      expect(northCorners[i]?.y).toBeLessThan(northCorners[i - 2]?.y ?? Infinity);
    }
  });

  it("gives an across flight a stepped south cheek down to the lower floor", () => {
    const f = flight("w", 5);
    const floorY = f.area.bottom - f.low;
    const cheek = steppedCheek(f.treads, floorY);
    expect(cheek).toHaveLength(f.treads.length * 2 + 2);
    expect(cheek.slice(-2).every((p) => p.y === floorY)).toBe(true);
    const crest = cheek.slice(0, -2);
    expect(new Set(crest.map((p) => p.y)).size).toBe(f.treads.length);
  });

  it("stays inside the flight's area, lifted by its climb", () => {
    // The widest stroke, the lip at 2.4, grows a paint's box by half of it and 1.
    const INK = 3;
    for (const uphill of ["n", "s", "e", "w"] as const) {
      const f = flight(uphill, 6);
      const box = reach(draw(f));
      expect(box.left).toBeGreaterThanOrEqual(f.area.left - INK);
      expect(box.right).toBeLessThanOrEqual(f.area.right + INK);
      expect(box.top).toBeGreaterThanOrEqual(f.area.top - f.high - INK);
      expect(box.bottom).toBeLessThanOrEqual(f.area.bottom + INK);
    }
  });

  it("draws a cheek face only when the side shows", () => {
    const withSide = draw(flight("e", 6)).length;
    const without = draw(flight("e", 6, false)).length;
    expect(withSide).toBeGreaterThan(without);
  });
});
