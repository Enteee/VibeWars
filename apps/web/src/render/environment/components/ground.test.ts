import { describe, expect, it } from "vitest";

import type { Placed } from "../../vector/display-list.js";
import { signedArea, type Path, type Point } from "../../vector/path.js";
import { envLight } from "../lighting/light.js";
import { pitRim } from "./ground.js";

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
