import { describe, expect, it } from "vitest";

import type { Placed } from "../../vector/display-list.js";
import {
  boxOfPoints,
  distanceToOutline,
  insidePolygon,
  seededRandom,
  signedArea,
  type Path,
  type Point,
} from "../../vector/path.js";
import { envLight } from "../lighting/light.js";
import { pitRim, platesOver } from "./ground.js";

/** The rings a path's moves start, as point lists. */
function rings(path: Path): Point[][] {
  const out: Point[][] = [];
  for (const command of path) {
    if (command.op === "move") {
      out.push([{ x: command.x, y: command.y }]);
    } else if (command.op === "line") {
      out.at(-1)?.push({ x: command.x, y: command.y });
    }
  }
  return out;
}

describe("pitRim", () => {
  const hole = [
    { x: 100, y: 100 },
    { x: 200, y: 100 },
    { x: 200, y: 160 },
    { x: 100, y: 160 },
  ];

  it.each([
    ["clockwise", hole],
    ["anticlockwise", [...hole].reverse()],
  ])("clips to the ground outside a %s hole, never inside it", (_, outline) => {
    const out: Placed[] = [];
    pitRim(out, outline, envLight(undefined), 5);
    const [band] = out;
    if (band?.paint.kind !== "clip") {
      throw new Error("expected one clipped band");
    }
    const [frame, rim] = rings(band.paint.path);
    // Opposite windings: under the nonzero rule the hole is cut out of the frame.
    expect(Math.sign(signedArea(frame ?? []))).toBe(-Math.sign(signedArea(rim ?? [])));
    expect(new Set(rim?.map(({ x, y }) => `${String(x)},${String(y)}`))).toEqual(
      new Set(hole.map(({ x, y }) => `${String(x)},${String(y)}`)),
    );
  });

  it("is wider on the south-east, away from the light", () => {
    const out: Placed[] = [];
    pitRim(out, hole, envLight(undefined), 5);
    const [band] = out;
    if (band?.paint.kind !== "clip") {
      throw new Error("expected one clipped band");
    }
    const boxes = band.paint.paints.map(({ box }) => box);
    const left = Math.min(...boxes.map((box) => box.left));
    const top = Math.min(...boxes.map((box) => box.top));
    const right = Math.max(...boxes.map((box) => box.right));
    const bottom = Math.max(...boxes.map((box) => box.bottom));
    // Past the hole, the band reaches further south-east than north-west.
    expect(right - 200).toBeGreaterThan(100 - left);
    expect(bottom - 160).toBeGreaterThan(100 - top);
  });
});

describe("platesOver (#5052)", () => {
  const box = { left: 0, top: 0, right: 400, bottom: 300 };
  const plates = platesOver(box, seededRandom("plates"), 1);

  it("fills its box, with no gap wider than a joint", () => {
    for (let y = 2; y < box.bottom; y += 7) {
      for (let x = 3; x < box.right; x += 7) {
        const at = { x, y };
        const near = Math.min(
          ...plates.map(({ points }) =>
            insidePolygon(at, points) ? 0 : distanceToOutline(at, points),
          ),
        );
        expect(near, `${String(x)},${String(y)}`).toBeLessThanOrEqual(1.4);
      }
    }
  });

  it("is the same plates for the same seed", () => {
    expect(platesOver(box, seededRandom("plates"), 1)).toEqual(plates);
    expect(platesOver(box, seededRandom("other"), 1)).not.toEqual(plates);
  });

  it("lays its plates in no rows: no two share both a top and a bottom", () => {
    const spans = plates.map(({ points }) => {
      const { top, bottom } = boxOfPoints(points);
      return `${String(Math.round(top))}:${String(Math.round(bottom))}`;
    });
    expect(new Set(spans).size).toBe(spans.length);
  });

  it("is of uneven size", () => {
    const areas = plates
      .filter(({ points }) =>
        points.every((p) =>
          insidePolygon(p, [
            { x: box.left, y: box.top },
            { x: box.right, y: box.top },
            { x: box.right, y: box.bottom },
            { x: box.left, y: box.bottom },
          ]),
        ),
      )
      .map(({ points }) => Math.abs(signedArea(points)));
    expect(Math.max(...areas) / Math.min(...areas)).toBeGreaterThan(2);
  });
});
