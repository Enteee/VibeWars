import { describe, expect, it } from "vitest";

import { DETAIL_SCALES, fill, paintBoxOf, placed, type DetailLevel } from "./display-list.js";
import type { Path } from "./path.js";

const square: Path = [
  { op: "move", x: 0, y: 0 },
  { op: "line", x: 10, y: 0 },
  { op: "line", x: 10, y: 10 },
  { op: "close" },
];

/** The colours a bake at `scale` fills, one paint per level, each its own colour. */
function baked(scale: number): number[] {
  const filled: number[] = [];
  let style = "";
  const context = {
    save: () => undefined,
    restore: () => undefined,
    setTransform: () => undefined,
    beginPath: () => undefined,
    moveTo: () => undefined,
    lineTo: () => undefined,
    closePath: () => undefined,
    set fillStyle(value: string) {
      style = value;
    },
    fill: () => {
      filled.push(Number(/rgb\((\d+)/.exec(style)?.[1]));
    },
  } as unknown as CanvasRenderingContext2D;
  const levels: DetailLevel[] = ["form", "detail", "fine"];
  const list = levels.map((level, index) => placed(fill(square, (index + 1) << 16), level));
  paintBoxOf(context, list, { left: 0, top: 0, right: 10, bottom: 10 }, scale);
  return filled;
}

describe("display list", () => {
  it("keeps only form paints in a bake below DETAIL_SCALES.detail", () => {
    expect(baked(DETAIL_SCALES.detail * 0.9)).toEqual([1]);
  });

  it("adds detail paints at DETAIL_SCALES.detail and fine ones at DETAIL_SCALES.fine", () => {
    expect(baked(DETAIL_SCALES.detail)).toEqual([1, 2]);
    expect(baked(DETAIL_SCALES.fine)).toEqual([1, 2, 3]);
  });
});
