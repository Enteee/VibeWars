import { describe, expect, it } from "vitest";

import {
  cutToConvex,
  evenOddStrips,
  insideOf,
  insidePolygon,
  pathBox,
  pathRings,
  polygonPath,
  joinPaths,
  seededRandom,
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

describe("a path's box (#5955)", () => {
  it("holds every end and control point of its commands, and is empty for none", () => {
    expect(
      pathBox([
        { op: "move", x: 3, y: 4 },
        { op: "line", x: -2, y: 5 },
        { op: "quad", cx: 9, cy: 1, x: 4, y: 4 },
        { op: "cubic", c1x: 0, c1y: -7, c2x: 1, c2y: 12, x: 2, y: 2 },
        { op: "close" },
      ]),
    ).toEqual({ left: -2, top: -7, right: 9, bottom: 12 });
    expect(pathBox([{ op: "close" }])).toEqual({ left: 0, top: 0, right: 0, bottom: 0 });
  });
});

describe("an outline asked of many points (#5955)", () => {
  it("has the same points inside as insidePolygon, its corners' own rows and those past it included", () => {
    const random = seededRandom("inside");
    const deal = (): number => Math.round(random() * 600 - 200);
    for (let shape = 0; shape < 20; shape += 1) {
      const outline = Array.from({ length: 3 + shape }, () => ({ x: deal(), y: deal() }));
      const inside = insideOf(outline);
      const points = Array.from({ length: 300 }, () => ({ x: deal(), y: deal() }));
      for (const at of [...points, ...outline, { x: 0, y: -900 }, { x: 0, y: 900 }]) {
        expect(inside(at)).toBe(insidePolygon(at, outline));
      }
    }
  });
});
