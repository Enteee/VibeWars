import { vec2 } from "@vibewars/game-core";
import { describe, expect, it } from "vitest";

import type { DecorCommand } from "./decor-art.js";
import { annulus } from "./objective-art.js";

const AT = vec2(400, 300);
const INNER = 30;
const OUTER = 34;

/** A poly's points, or none for any other command. */
function pointsOf(command: DecorCommand | undefined): readonly { x: number; y: number }[] {
  return command?.kind === "poly" ? command.points : [];
}

/** The area a polygon covers, by the shoelace formula. */
function area(points: readonly { x: number; y: number }[]): number {
  const twice = points.reduce((sum, from, k) => {
    const to = points[(k + 1) % points.length] ?? from;
    return sum + from.x * to.y - to.x * from.y;
  }, 0);
  return Math.abs(twice) / 2;
}

describe("annulus (#4900)", () => {
  it.each([
    ["a whole ring", 0, 1],
    ["half a ring", 0, 0.5],
    ["a contested share", 0.3, 0.75],
  ])("draws %s as triangles covering its share, nothing twice", (_, from, to) => {
    const ring = annulus(AT, INNER, OUTER, from, to, 0xffffff, 0.35);
    const triangles = ring.map(pointsOf);
    expect(triangles.every((points) => points.length === 3)).toBe(true);
    for (const point of triangles.flat()) {
      const radius = Math.hypot(point.x - AT.x, point.y - AT.y);
      expect(radius).toBeGreaterThanOrEqual(INNER - 1e-9);
      expect(radius).toBeLessThanOrEqual(OUTER + 1e-9);
    }
    // Their areas add up to the share's: none overlaps another.
    const share = Math.PI * (OUTER ** 2 - INNER ** 2) * (to - from);
    const covered = triangles.reduce((sum, points) => sum + area(points), 0);
    expect(Math.abs(covered - share) / share).toBeLessThan(0.01);
    // Neighbours meet on the very same corners, no seam between them, and
    // a whole ring ends on the corners it starts from.
    const corners = new Set(
      triangles.flat().map((point) => `${String(point.x)},${String(point.y)}`),
    );
    const steps = ring.length / 2;
    expect(corners.size).toBe(2 * (to - from === 1 ? steps : steps + 1));
  });

  it("draws nothing for an arc of no length", () => {
    expect(annulus(AT, INNER, OUTER, 0.5, 0.5, 0xffffff, 1)).toEqual([]);
  });
});
