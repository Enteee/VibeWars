import { describe, expect, it } from "vitest";

import {
  CHORD_PX,
  circleSegments,
  installRoundArcs,
  MAX_SEGMENTS,
  MIN_SEGMENTS,
  type RoundedGraphics,
  writeArc,
  ZOOM_HEADROOM,
} from "./round-arcs.js";

interface Call {
  name: string;
  x?: number;
  y?: number;
}

/** The points `writeArc` lays down for `args`. */
function pointsOf(
  from: number,
  to: number,
  segments: number,
  anticlockwise?: boolean,
  overshoot?: number,
): { x: number; y: number }[] {
  const points: { x: number; y: number }[] = [];
  const sink = { lineTo: (x: number, y: number) => points.push({ x, y }) };
  writeArc(sink, 10, 20, 5, from, to, segments, anticlockwise, overshoot);
  return points;
}

/** The angle of `point` round `pointsOf`'s centre, in [0, 2π). */
function angleOf(point: { x: number; y: number } | undefined): number {
  const angle = Math.atan2((point?.y ?? NaN) - 20, (point?.x ?? NaN) - 10);
  return angle < -1e-9 ? angle + Math.PI * 2 : Math.max(0, angle);
}

/** A prototype that records its path calls, with the round arcs installed. */
function graphics(zoom = 1, scale = 1): { on: RoundedGraphics; calls: Call[] } {
  const calls: Call[] = [];
  const fake = {
    scene: { cameras: { main: { zoom } } },
    scaleX: scale,
    scaleY: -scale,
    beginPath: () => calls.push({ name: "beginPath" }),
    lineTo: (x: number, y: number) => calls.push({ name: "lineTo", x, y }),
    fillPath: () => calls.push({ name: "fillPath" }),
    strokePath: () => calls.push({ name: "strokePath" }),
  };
  const on = fake as unknown as RoundedGraphics;
  installRoundArcs(on);
  return { on, calls };
}

describe("circleSegments", () => {
  it("keeps every chord within CHORD_PX of the circle, or Phaser's own count", () => {
    let last = 0;
    for (let radius = 0.5; radius <= 500; radius += 0.5) {
      const segments = circleSegments(radius);
      expect(segments).toBeGreaterThanOrEqual(Math.max(last, MIN_SEGMENTS));
      expect(segments).toBeLessThanOrEqual(MAX_SEGMENTS);
      if (segments < MAX_SEGMENTS) {
        expect(radius * (1 - Math.cos(Math.PI / segments))).toBeLessThanOrEqual(CHORD_PX + 1e-9);
      }
      last = segments;
    }
  });

  it("gives a small ring few and a large ward all of them", () => {
    expect([2, 6, 50, 100, 203, 400].map(circleSegments)).toEqual([10, 18, 50, 71, 100, 100]);
  });

  it("gives a dot, or no radius at all, the fewest", () => {
    expect([0, 0.01, 0.05].map(circleSegments)).toEqual([MIN_SEGMENTS, MIN_SEGMENTS, MIN_SEGMENTS]);
  });
});

describe("writeArc", () => {
  it("runs from the first angle to the last, every point on the radius", () => {
    const points = pointsOf(0.5, 2, 6);
    expect(points).toHaveLength(7);
    expect(angleOf(points[0])).toBeCloseTo(0.5, 9);
    expect(angleOf(points.at(-1))).toBeCloseTo(2, 9);
    for (const point of points) {
      expect(Math.hypot(point.x - 10, point.y - 20)).toBeCloseTo(5, 9);
    }
  });

  it("goes the other way round anticlockwise", () => {
    expect(angleOf(pointsOf(0.5, 2, 6)[1])).toBeCloseTo(0.75, 9);
    // From 0.5 back through 0 to 2: 2π − 1.5 of the turn.
    const step = (Math.PI * 2 - 1.5) / 6;
    const points = pointsOf(0.5, 2, 6, true);
    expect(angleOf(points[1])).toBeCloseTo(0.5 - step + Math.PI * 2, 9);
    expect(angleOf(points.at(-1))).toBeCloseTo(2, 9);
  });

  it("caps an arc at one turn, and wraps one that ends before it starts", () => {
    expect(angleOf(pointsOf(0, 9, 4)[1])).toBeCloseTo(Math.PI / 2, 9);
    expect(angleOf(pointsOf(2, 0.5, 4)[1])).toBeCloseTo(2 + (Math.PI * 2 - 1.5) / 4, 9);
  });

  it("overshoots past the end and comes back to it", () => {
    const points = pointsOf(0, 1, 10, false, 0.2);
    expect(points).toHaveLength(13);
    expect(angleOf(points[11])).toBeCloseTo(1.1, 9);
    expect(angleOf(points.at(-1))).toBeCloseTo(1, 9);
  });
});

describe("installRoundArcs", () => {
  it.each([
    ["fillCircle", "fillPath"],
    ["strokeCircle", "strokePath"],
  ] as const)("%s opens a path, closes the ring and ends in %s", (name, end) => {
    const { on, calls } = graphics();
    expect(on[name](10, 20, 6)).toBe(on);
    const ring = calls.slice(1, -1);
    expect(calls[0]?.name).toBe("beginPath");
    expect(calls.at(-1)?.name).toBe(end);
    expect(ring.every((call) => call.name === "lineTo")).toBe(true);
    expect(ring).toHaveLength(circleSegments(6 * ZOOM_HEADROOM) + 1);
    expect(ring.at(-1)?.x).toBeCloseTo(ring[0]?.x ?? NaN, 9);
    expect(ring.at(-1)?.y).toBeCloseTo(ring[0]?.y ?? NaN, 9);
  });

  it("counts the camera's zoom and the object's scale", () => {
    const { on, calls } = graphics(2, 3);
    on.fillCircle(0, 0, 4);
    expect(calls).toHaveLength(circleSegments(4 * 2 * 3 * ZOOM_HEADROOM) + 3);
  });

  it("arc only adds points, its share of the circle's, so it joins an open path", () => {
    const { on, calls } = graphics();
    expect(on.arc(0, 0, 50, 0, Math.PI / 2)).toBe(on);
    expect(calls.every((call) => call.name === "lineTo")).toBe(true);
    expect(calls).toHaveLength(Math.ceil(circleSegments(50 * ZOOM_HEADROOM) / 4) + 1);
  });
});
