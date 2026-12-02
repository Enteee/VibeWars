import { pointInPolygon, type Vec2 } from "@vibewars/game-core";
import { describe, expect, it } from "vitest";

import { rockWallArt, type RockTones } from "./rock-wall.js";

const TONES: RockTones = { rock: 0x606060, rockLit: 0xa0a0a0, rockShade: 0x303030 };

/** `outline` as a fan from its first corner: right for a convex outline. */
function fan(outline: readonly Vec2[]): readonly (readonly Vec2[])[] {
  const [first] = outline;
  return first === undefined
    ? []
    : outline.slice(1, -1).map((corner, at) => [first, corner, outline[at + 2] ?? corner]);
}

/** A hexagon of radius `r` round `centre`, as the standing stones are. */
function hexagon(centre: Vec2, r: number): readonly Vec2[] {
  return Array.from({ length: 6 }, (_, k) => ({
    x: centre.x + r * Math.cos((k * Math.PI) / 3),
    y: centre.y + r * Math.sin((k * Math.PI) / 3),
  }));
}

/** The brightness of a grey or tone: its three channels summed. */
function brightness(colour: number): number {
  return ((colour >> 16) & 0xff) + ((colour >> 8) & 0xff) + (colour & 0xff);
}

/** Whether `point` is inside `outline`, or on its edge within a hair. */
function within(point: Vec2, outline: readonly Vec2[]): boolean {
  if (pointInPolygon(point, outline)) {
    return true;
  }
  return outline.some((from, k) => {
    const to = outline[(k + 1) % outline.length] ?? from;
    const length = Math.hypot(to.x - from.x, to.y - from.y);
    const cross = (to.x - from.x) * (point.y - from.y) - (to.y - from.y) * (point.x - from.x);
    const t =
      ((point.x - from.x) * (to.x - from.x) + (point.y - from.y) * (to.y - from.y)) /
      (length * length);
    return Math.abs(cross / length) < 1e-6 && t >= -1e-9 && t <= 1 + 1e-9;
  });
}

/** The top's facets: the fills after the top's ground, one per corner. */
function topFacets(outline: readonly Vec2[], triangles: readonly (readonly Vec2[])[], seed = 3) {
  const art = rockWallArt({ outline, triangles }, [], seed, TONES);
  return art.fills.slice(triangles.length, triangles.length + outline.length);
}

describe("rockWallArt (#4379)", () => {
  it("fans one facet per corner from a point inside the outline", () => {
    const outline = hexagon({ x: 100, y: 100 }, 40);
    const art = rockWallArt({ outline, triangles: fan(outline) }, [], 3, TONES);
    const facets = topFacets(outline, fan(outline));
    expect(facets).toHaveLength(outline.length);
    for (const { points } of art.fills) {
      for (const point of points) {
        expect(within(point, outline), JSON.stringify(point)).toBe(true);
      }
    }
  });

  it("keeps every facet of a concave outline inside it", () => {
    // An L: its centre is outside it, and a fan from one point leaves it.
    const outline: Vec2[] = [
      { x: 0, y: 0 },
      { x: 100, y: 0 },
      { x: 100, y: 20 },
      { x: 20, y: 20 },
      { x: 20, y: 100 },
      { x: 0, y: 100 },
    ];
    const triangles = [
      [outline[0], outline[1], outline[2]],
      [outline[0], outline[2], outline[3]],
      [outline[0], outline[3], outline[4]],
      [outline[0], outline[4], outline[5]],
    ].map((corners) => corners.flatMap((corner) => (corner === undefined ? [] : [corner])));
    const art = rockWallArt({ outline, triangles }, [], 5, TONES);
    expect(topFacets(outline, triangles, 5)).toHaveLength(outline.length);
    for (const { points } of art.fills) {
      // Each facet's centre too, so a facet that crosses the notch fails.
      const centre = {
        x: points.reduce((sum, { x }) => sum + x, 0) / points.length,
        y: points.reduce((sum, { y }) => sum + y, 0) / points.length,
      };
      for (const point of [...points, centre]) {
        expect(within(point, outline), JSON.stringify(point)).toBe(true);
      }
    }
  });

  it("lights a facet facing the north-west sun brighter than one facing south-east", () => {
    const outline = hexagon({ x: 100, y: 100 }, 40);
    const facets = topFacets(outline, fan(outline));
    // Corners 3-4 face west-north-west, 0-1 east-south-east (y grows south).
    const northWest = facets[3]?.colours[0] ?? 0;
    const southEast = facets[0]?.colours[0] ?? 0;
    expect(brightness(northWest)).toBeGreaterThan(brightness(southEast));
  });

  it("draws the same rock every time, and a different one for another seed", () => {
    const outline = hexagon({ x: 100, y: 100 }, 40);
    const once = rockWallArt({ outline, triangles: fan(outline) }, [], 7, TONES);
    expect(rockWallArt({ outline, triangles: fan(outline) }, [], 7, TONES)).toEqual(once);
    const tip = (seed: number): Vec2 | undefined =>
      topFacets(outline, fan(outline), seed)[0]?.points[2];
    expect(tip(7)).not.toEqual(tip(8));
  });

  it("shows one rock whatever its size: as many facets on a 30 as on a 120 unit wall", () => {
    const small = hexagon({ x: 100, y: 100 }, 15);
    const large = hexagon({ x: 100, y: 100 }, 60);
    const face = (outline: readonly Vec2[]) => {
      const [from, to] = [outline[0], outline[1]];
      return from === undefined || to === undefined
        ? []
        : [
            {
              polygon: [from, to, { x: to.x, y: to.y - 56 }, { x: from.x, y: from.y - 56 }],
              shades: [0.5, 0.5, 1, 1],
            },
          ];
    };
    const smallArt = rockWallArt({ outline: small, triangles: fan(small) }, face(small), 2, TONES);
    const largeArt = rockWallArt({ outline: large, triangles: fan(large) }, face(large), 2, TONES);
    expect(largeArt.fills).toHaveLength(smallArt.fills.length);
  });

  it("splits a face into two or three upright facets, darker at their foot", () => {
    const outline = hexagon({ x: 100, y: 100 }, 40);
    const [from, to] = [outline[0] ?? { x: 0, y: 0 }, outline[1] ?? { x: 0, y: 0 }];
    const face = {
      polygon: [from, to, { x: to.x, y: to.y - 56 }, { x: from.x, y: from.y - 56 }],
      shades: [0.5, 0.5, 1, 1],
    };
    const art = rockWallArt({ outline, triangles: fan(outline) }, [face], 4, TONES);
    const facets = art.fills.slice(fan(outline).length + 2 * outline.length);
    expect(facets.length).toBeGreaterThanOrEqual(2);
    expect(facets.length).toBeLessThanOrEqual(3);
    for (const { colours } of facets) {
      const [foot = 0, , top = 0] = colours;
      expect(brightness(foot)).toBeLessThan(brightness(top));
    }
  });
});
