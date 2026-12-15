import { describe, expect, it } from "vitest";

import { convexFan } from "./convex-fan.js";

/** Twice the signed area of `polygon`'s outline. */
function outlineArea(polygon: readonly number[]): number {
  let area = 0;
  for (let i = 0; i < polygon.length; i += 2) {
    const j = (i + 2) % polygon.length;
    area += (polygon[i] ?? 0) * (polygon[j + 1] ?? 0) - (polygon[j] ?? 0) * (polygon[i + 1] ?? 0);
  }
  return Math.abs(area);
}

/** Twice the area `triangles` cover, each counted unsigned. */
function coveredArea(polygon: readonly number[], triangles: readonly number[]): number {
  let area = 0;
  for (let i = 0; i < triangles.length; i += 3) {
    const [a, b, c] = [triangles[i] ?? 0, triangles[i + 1] ?? 0, triangles[i + 2] ?? 0];
    const ax = polygon[a * 2] ?? 0;
    const ay = polygon[a * 2 + 1] ?? 0;
    const cross =
      ((polygon[b * 2] ?? 0) - ax) * ((polygon[c * 2 + 1] ?? 0) - ay) -
      ((polygon[b * 2 + 1] ?? 0) - ay) * ((polygon[c * 2] ?? 0) - ax);
    area += Math.abs(cross);
  }
  return area;
}

/** A circle as Phaser's `arc` gives it: `steps` points round, and the first again. */
function circle(x: number, y: number, radius: number, steps: number): number[] {
  const points: number[] = [];
  for (let step = 0; step <= steps; step += 1) {
    const angle = (step / steps) * Math.PI * 2;
    points.push(x + Math.cos(angle) * radius, y + Math.sin(angle) * radius);
  }
  return points;
}

describe("convexFan", () => {
  it("fans a convex polygon from its first point, covering exactly its area", () => {
    const square = [0, 0, 10, 0, 10, 10, 0, 10];
    expect(convexFan(square)).toEqual([0, 1, 2, 0, 2, 3]);
    for (const polygon of [
      square,
      [0, 0, 0, 10, 10, 10, 10, 0],
      circle(3, -2, 7.5, 40),
      [0, 0, 4, 1, 1, 5],
    ]) {
      const fan = convexFan(polygon);
      expect(fan).toBeDefined();
      expect(coveredArea(polygon, fan ?? [])).toBeCloseTo(outlineArea(polygon), 9);
    }
  });

  it("takes repeated points and points on a side", () => {
    const closed = [0, 0, 10, 0, 10, 10, 0, 10, 0, 0];
    const doubled = [0, 0, 5, 0, 5, 0, 10, 0, 10, 10, 0, 10];
    for (const polygon of [closed, doubled]) {
      const fan = convexFan(polygon);
      expect(coveredArea(polygon, fan ?? [])).toBeCloseTo(200, 9);
    }
  });

  it("leaves a concave, self-crossing, spiked or flat polygon to earcut", () => {
    const ell = [0, 0, 10, 0, 10, 4, 4, 4, 4, 10, 0, 10];
    // Turns one way at every corner, but winds round twice.
    const star = [0, 10, 6, -8, -9.5, 3, 9.5, 3, -6, -8];
    const spike = [0, 0, 10, 0, 20, 0, 10, 0, 10, 10];
    const flat = [0, 0, 5, 0, 10, 0];
    const bowtie = [0, 0, 10, 10, 10, 0, 0, 10];
    for (const polygon of [ell, star, spike, flat, bowtie, [0, 0, 0, 0, 0, 0], [0, 0, 1, 1]]) {
      expect(convexFan(polygon)).toBeUndefined();
    }
  });
});
