import { describe, expect, it } from "vitest";

import { HEIGHT_SCALE, VIEW_SQUASH, project, ring, ringArc, ringPoint } from "./camera.js";
import { pathBounds } from "./vector/path.js";

describe("the camera", () => {
  it("lifts a point of height h straight up by h × HEIGHT_SCALE", () => {
    const ground = project({ x: 3, y: 2, z: 0 });
    const raised = project({ x: 3, y: 2, z: 5 });
    expect(raised.x).toBe(ground.x);
    expect(raised.y - ground.y).toBeCloseTo(5 * HEIGHT_SCALE);
  });

  it("squashes the ground's depth: a point nearer the camera is lower on screen", () => {
    expect(project({ x: 0, y: 1, z: 0 }).y).toBeCloseTo(-VIEW_SQUASH);
    expect(project({ x: 0, y: -1, z: 0 }).y).toBeCloseTo(VIEW_SQUASH);
  });

  it("draws a ground ring of radius 1 as an ellipse 2 wide and 2 × VIEW_SQUASH tall", () => {
    const b = pathBounds(ring(0, 0, 1));
    expect(b.maxX - b.minX).toBeCloseTo(2, 3);
    expect(b.maxY - b.minY).toBeCloseTo(2 * VIEW_SQUASH, 3);
  });

  it("draws a raised ring as the ground ring shifted up by its height", () => {
    const ground = pathBounds(ring(0.5, 0, 1));
    const raised = pathBounds(ring(0.5, 1.2, 1));
    expect(raised.minX).toBeCloseTo(ground.minX);
    expect(raised.maxX).toBeCloseTo(ground.maxX);
    expect(raised.minY - ground.minY).toBeCloseTo(1.2 * HEIGHT_SCALE);
    expect(raised.maxY - ground.maxY).toBeCloseTo(1.2 * HEIGHT_SCALE);
  });

  it("dips a ring's near half below its side points by r × VIEW_SQUASH", () => {
    const near = [
      { op: "move" as const, ...ringPoint(0, 0.3, 0.8, Math.PI) },
      ...ringArc(0, 0.3, 0.8, Math.PI, 0),
    ];
    const b = pathBounds(near);
    expect(b.maxY).toBeCloseTo(0.3);
    expect(b.minY).toBeCloseTo(0.3 - 0.8 * VIEW_SQUASH, 3);
  });
});
