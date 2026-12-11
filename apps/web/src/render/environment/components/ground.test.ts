import { describe, expect, it } from "vitest";

import type { Placed } from "../../vector/display-list.js";
import {
  boxOfPoints,
  distanceToOutline,
  insidePolygon,
  signedArea,
  type Path,
  type Point,
} from "../../vector/path.js";
import { envLight } from "../lighting/light.js";
import { pitRim, platesOver, slabFloor, type Plate } from "./ground.js";
import { CELL_REACH } from "../composition/compose.js";
import { MATERIALS } from "../materials/library.js";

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
  const plates = platesOver(box, 7, 1);
  const corners = (points: readonly Point[]): Point[] =>
    [
      { x: box.left, y: box.top },
      { x: box.right, y: box.top },
      { x: box.right, y: box.bottom },
      { x: box.left, y: box.bottom },
    ].filter(() => points.length > 0);

  // River ice is laid coarser than scale 1; its plates must still tile (#5052 review).
  const SCALES = [1, MATERIALS["river-ice"].detailScale];

  it.each(SCALES)(
    "fills its box at scale %s, with no gap wider than a joint and its corner",
    (scale) => {
      // The plates round the box lay the edge; the box's own sites lay the rest.
      const around = platesOver(
        {
          left: box.left - 100,
          top: box.top - 100,
          right: box.right + 100,
          bottom: box.bottom + 100,
        },
        7,
        scale,
      );
      for (let y = 2; y < box.bottom; y += 7) {
        for (let x = 3; x < box.right; x += 7) {
          const at = { x, y };
          const near = Math.min(
            ...around.map(({ points }) =>
              insidePolygon(at, points) ? 0 : distanceToOutline(at, points),
            ),
          );
          expect(near, `${String(x)},${String(y)}`).toBeLessThanOrEqual(1.75);
        }
      }
    },
  );

  it("is the same plates for the same salt", () => {
    expect(platesOver(box, 7, 1)).toEqual(plates);
    expect(platesOver(box, 8, 1)).not.toEqual(plates);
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
      .filter(({ points }) => points.every((p) => insidePolygon(p, corners(points))))
      .map(({ points }) => Math.abs(signedArea(points)));
    expect(Math.max(...areas) / Math.min(...areas)).toBeGreaterThan(2);
  });

  it("lays each plate once: two cells side by side lay the plates of both together", () => {
    const left = platesOver({ left: 0, top: 0, right: 160, bottom: 160 }, 7, 1);
    const right = platesOver({ left: 160, top: 0, right: 320, bottom: 160 }, 7, 1);
    const both = platesOver({ left: 0, top: 0, right: 320, bottom: 160 }, 7, 1);
    const bySite = (a: Plate, b: Plate): number => a.site.x - b.site.x || a.site.y - b.site.y;
    expect([...left, ...right].sort(bySite)).toEqual([...both].sort(bySite));
    expect(left.length).toBeGreaterThan(4);
    expect(right.length).toBeGreaterThan(4);
  });

  it.each(SCALES)(
    "reaches no further from a plate's site than a tile bakes cells (CELL_REACH) at scale %s",
    (scale) => {
      for (let salt = 0; salt < 40; salt += 1) {
        for (const { site, points } of platesOver(box, salt, scale)) {
          for (const p of points) {
            expect(Math.hypot(p.x - site.x, p.y - site.y)).toBeLessThan(CELL_REACH);
          }
        }
      }
    },
  );
});

describe("slabFloor", () => {
  /** Each slab's lit edges and mottle, its clip's paints, beside its face's width. */
  const slabs = (material: "cobblestone" | "hall-flagstone") => {
    const out: Placed[] = [];
    const square = [
      { x: 0, y: 0 },
      { x: 400, y: 0 },
      { x: 400, y: 400 },
      { x: 0, y: 400 },
    ];
    let seed = 1;
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (const _ of slabFloor(
      out,
      square,
      MATERIALS[material],
      random,
      false,
      envLight(undefined),
    )) {
      // Laid in one go.
    }
    return out.flatMap(({ paint }) => {
      if (paint.kind !== "clip" || paint.paints.at(-1)?.paint.kind !== "stroke") {
        return [];
      }
      const { left, right } = boxOfPoints(rings(paint.path).flat());
      const fills = paint.paints.filter((one) => one.paint.kind === "fill").length;
      return [{ width: right - left, fills }];
    });
  };

  it("mottles no cobble's sett: a mottle would cover it (#5146)", () => {
    const setts = slabs("cobblestone");
    // A face is its slab's width less 2.6, its corners jittered either
    // way: clear of 16 by a margin; a double is wide enough to keep its mottle.
    const [narrow, wide] = [10, 18];
    expect(setts.filter(({ width }) => width < narrow).length).toBeGreaterThan(100);
    expect(setts.filter(({ width }) => width > wide).length).toBeGreaterThan(10);
    for (const { width, fills } of setts) {
      if (width < narrow || width > wide) {
        expect(fills).toBe(width < narrow ? 0 : 2);
      }
    }
    expect(slabs("hall-flagstone").every(({ fills }) => fills === 2)).toBe(true);
  });
});
