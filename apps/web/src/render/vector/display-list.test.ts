import { describe, expect, it } from "vitest";

import { bakeScale } from "../environment/environment-layer.js";
import {
  clip,
  DETAIL_ZOOMS,
  detailAt,
  fill,
  paintBoxOf,
  placed,
  type DetailLevel,
} from "./display-list.js";
import type { Path } from "./path.js";

const square: Path = [
  { op: "move", x: 0, y: 0 },
  { op: "line", x: 10, y: 0 },
  { op: "line", x: 10, y: 10 },
  { op: "close" },
];

/** A context that records the red of each fill, in order. */
function recording(): { context: CanvasRenderingContext2D; filled: number[] } {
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
    clip: () => undefined,
    set fillStyle(value: string) {
      style = value;
    },
    fill: () => {
      filled.push(Number(/rgb\((\d+)/.exec(style)?.[1]));
    },
  } as unknown as CanvasRenderingContext2D;
  return { context, filled };
}

/** `square` moved right by `x`. */
const squareAt = (x: number): Path =>
  square.map((step) => (step.op === "close" ? step : { ...step, x: step.x + x }));

/**
 * The colours a camera at `zoom` CSS px per unit on a `ratio` px display
 * bakes, as the environment layer bakes a tile: one paint per level, each
 * its own colour.
 */
function baked(zoom: number, ratio = 1): number[] {
  const { context, filled } = recording();
  const levels: DetailLevel[] = ["form", "detail", "fine"];
  const list = levels.map((level, index) => placed(fill(square, (index + 1) << 16), level));
  const box = { left: 0, top: 0, right: 10, bottom: 10 };
  paintBoxOf(context, list, box, bakeScale(zoom, ratio), detailAt(zoom));
  return filled;
}

describe("display list", () => {
  it("keeps only form paints below DETAIL_ZOOMS.detail, on any display", () => {
    expect(baked(DETAIL_ZOOMS.detail * 0.9)).toEqual([1]);
    expect(baked(DETAIL_ZOOMS.detail * 0.9, 2)).toEqual([1]);
  });

  it("adds detail paints at DETAIL_ZOOMS.detail and fine ones at DETAIL_ZOOMS.fine", () => {
    expect(baked(DETAIL_ZOOMS.detail)).toEqual([1, 2]);
    expect(baked(DETAIL_ZOOMS.fine)).toEqual([1, 2, 3]);
  });

  it("draws the same levels at a zoom on a 1x and a 2x display (#4996)", () => {
    for (const zoom of [0.6, 0.85, 1, 1.15, 1.3, 1.6, 2.4]) {
      expect(baked(zoom, 2)).toEqual(baked(zoom, 1));
    }
  });

  it("paints of a clip only those that reach the box baked (#5197)", () => {
    const { context, filled } = recording();
    // A strip of 100 squares, 20 apart, under one clip: a tile 50 wide holds three.
    const inner = Array.from({ length: 100 }, (_, index) =>
      placed(fill(squareAt(index * 20), index << 16)),
    );
    const list = [placed(clip(squareAt(0), inner))];
    paintBoxOf(context, list, { left: 0, top: 0, right: 50, bottom: 10 }, 1, "form");
    expect(filled).toEqual([0, 1, 2]);
  });
});
