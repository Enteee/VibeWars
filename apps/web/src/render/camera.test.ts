import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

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

  it("keeps an arc's curves on the ellipse, whatever its height", () => {
    // The ellipse is written from the ring's own side point, not from
    // HEIGHT_SCALE: the arc's control points must not depend on the lift.
    const cx = 0.3;
    const z = 2;
    const r = 1.5;
    const centre = ringPoint(cx, z, r, 0);
    let at = ringPoint(cx, z, r, 0);
    for (const c of ringArc(cx, z, r, 0, Math.PI * 2)) {
      if (c.op !== "cubic") continue;
      for (const t of [0.25, 0.5, 0.75]) {
        const u = 1 - t;
        const x =
          u * u * u * at.x + 3 * u * u * t * c.c1x + 3 * u * t * t * c.c2x + t * t * t * c.x;
        const y =
          u * u * u * at.y + 3 * u * u * t * c.c1y + 3 * u * t * t * c.c2y + t * t * t * c.y;
        const e = ((x - cx) / r) ** 2 + ((y - centre.y) / (r * VIEW_SQUASH)) ** 2;
        expect(e).toBeCloseTo(1, 2);
      }
      at = { x: c.x, y: c.y };
    }
  });
});

describe("the one squash (#4985)", () => {
  it("is declared in camera.ts alone: no other render module squashes its own ground", () => {
    const dir = path.dirname(fileURLToPath(import.meta.url));
    // A declaration of a squash, not a use of `VIEW_SQUASH`.
    const own = /SQUASH\w*\s*=(?!=)/;
    expect(own.test("const SQUASH = 0.45;")).toBe(true);
    expect(own.test("y * VIEW_SQUASH;")).toBe(false);
    const offenders = readdirSync(dir, { recursive: true, encoding: "utf8" })
      .filter((f) => f.endsWith(".ts") && !f.endsWith(".test.ts") && f !== "camera.ts")
      .flatMap((f) =>
        readFileSync(path.join(dir, f), "utf8")
          .split("\n")
          .filter((line) => own.test(line))
          .map((line) => `${f}: ${line.trim()}`),
      );
    expect(offenders).toEqual([]);
  });
});
