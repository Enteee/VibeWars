import { describe, expect, it } from "vitest";

import {
  cutToConvex,
  evenOddStrips,
  pathRings,
  polygonPath,
  joinPaths,
  type Point,
  type Strip,
} from "./path.js";

const area = (points: readonly Point[]): number =>
  Math.abs(
    points.reduce((sum, a, i) => {
      const b = points[(i + 1) % points.length] ?? a;
      return sum + a.x * b.y - b.x * a.y;
    }, 0) / 2,
  );
const inStrip = (at: Point, [a, b, c, d]: Strip): boolean => {
  if (at.y < a.y || at.y > d.y) {
    return false;
  }
  const t = (at.y - a.y) / (d.y - a.y);
  return at.x >= a.x + (d.x - a.x) * t && at.x <= b.x + (c.x - b.x) * t;
};

describe("a fill's even-odd strips", () => {
  const outer = [
    { x: 0, y: 0 },
    { x: 100, y: 10 },
    { x: 90, y: 80 },
    { x: 40, y: 100 },
    { x: -10, y: 60 },
  ];
  const hole = [
    { x: 30, y: 30 },
    { x: 60, y: 35 },
    { x: 45, y: 60 },
  ];
  const strips = evenOddStrips(pathRings(joinPaths([polygonPath(outer), polygonPath(hole)])));

  it("covers the outline but its hole, and nothing twice", () => {
    const total = strips.reduce((sum, strip) => sum + area(strip), 0);
    expect(total).toBeCloseTo(area(outer) - area(hole), 6);
    expect(strips.some((strip) => inStrip({ x: 45, y: 42 }, strip))).toBe(false);
    expect(strips.some((strip) => inStrip({ x: 80, y: 40 }, strip))).toBe(true);
    expect(strips.some((strip) => inStrip({ x: 120, y: 40 }, strip))).toBe(false);
  });
});

describe("a polygon cut to a convex one (#5160)", () => {
  const square = (left: number, top: number, side: number): Point[] => [
    { x: left, y: top },
    { x: left + side, y: top },
    { x: left + side, y: top + side },
    { x: left, y: top + side },
  ];

  it("is what of it lies inside, whichever way the convex one turns", () => {
    const overlap = square(5, 5, 10);
    expect(area(cutToConvex(square(0, 0, 10), overlap))).toBeCloseTo(25);
    expect(area(cutToConvex(square(0, 0, 10), [...overlap].reverse()))).toBeCloseTo(25);
  });

  it("is empty where they do not meet", () => {
    expect(cutToConvex(square(0, 0, 10), square(20, 0, 10))).toEqual([]);
  });

  it("keeps a concave outline's notch out", () => {
    // An L: the square (0,0)-(20,20) less its top right quarter.
    const l = [
      { x: 0, y: 0 },
      { x: 10, y: 0 },
      { x: 10, y: 10 },
      { x: 20, y: 10 },
      { x: 20, y: 20 },
      { x: 0, y: 20 },
    ];
    expect(area(cutToConvex(l, square(5, 5, 10)))).toBeCloseTo(75);
  });
});
