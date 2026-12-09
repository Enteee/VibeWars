import { describe, expect, it } from "vitest";

import { STACK_BAKE_RADIUS, STACK_BAKE_SCALE, stackFrameSize } from "../render/stack-atlas.js";
import { HEIGHT_SCALE } from "../render/figure-body.js";
import { DERVISH_POC } from "../render/character/poc-dervish.js";
import { STACK_HEADINGS, STACK_HEIGHT, bucketFacing, stackBadge } from "../render/sprite-stack.js";
import {
  FOUR_HEADINGS,
  SHEET_POSES,
  SHEET_TEAMS,
  parseLookId,
  sheetLayout,
} from "./character-sheet.js";

describe("parseLookId", () => {
  it("reads a bare profession as an average body without a cape", () => {
    expect(parseLookId("dervish")).toEqual({
      id: "dervish",
      primary: "dervish",
      secondary: undefined,
      physique: { height: "average", build: "average" },
      cape: false,
      poc: false,
    });
  });

  it("reads dervish+poc as the PoC Dervish (#4912)", () => {
    expect(parseLookId("dervish+poc")).toMatchObject({ primary: "dervish", poc: true });
  });

  it("reads a secondary, a height, a build and a cape in any order", () => {
    expect(parseLookId("warrior/monk+cape+heavy+tall")).toMatchObject({
      primary: "warrior",
      secondary: "monk",
      physique: { height: "tall", build: "heavy" },
      cape: true,
    });
  });

  it.each([
    "",
    "knight",
    "warrior/knight",
    "warrior/monk/ranger",
    "warrior+huge",
    "warrior+tall+tall",
    "warrior+poc",
    "dervish/monk+poc",
    "dervish+poc+cape",
  ])("refuses %j", (id) => {
    expect(() => parseLookId(id)).toThrow();
  });
});

describe("sheetLayout", () => {
  const radius = STACK_BAKE_RADIUS;
  const toWorld = 1 / STACK_BAKE_SCALE;

  it("makes a cell the PoC Dervish's frame fits, beside a stacked look (#4912)", () => {
    const layout = sheetLayout([parseLookId("dervish"), parseLookId("dervish+poc")], radius);
    expect(layout.cell.width).toBeCloseTo(DERVISH_POC.bounds.width * toWorld);
    expect(layout.cell.height - layout.cell.feetY).toBeGreaterThanOrEqual(
      (DERVISH_POC.bounds.height - DERVISH_POC.bounds.feetY) * toWorld - 1e-9,
    );
    expect(layout.cell.feetY).toBeGreaterThanOrEqual(DERVISH_POC.bounds.feetY * toWorld - 1e-9);
  });

  it("puts every heading in a row and every pose of each team in a column, ally first", () => {
    const layout = sheetLayout([parseLookId("dervish")], radius);
    expect(layout.rows).toBe(STACK_HEADINGS);
    expect(layout.columns).toBe(SHEET_POSES.length * SHEET_TEAMS.length);
    expect(layout.cells).toHaveLength(layout.rows * layout.columns);
    const firstRow = layout.cells.filter((cell) => cell.row === 0);
    expect(firstRow.map((cell) => `${cell.team}:${cell.pose}`)).toEqual([
      "ally:stand",
      "ally:contact-a",
      "ally:pass-a",
      "ally:cast",
      "enemy:stand",
      "enemy:contact-a",
      "enemy:pass-a",
      "enemy:cast",
    ]);
    expect(firstRow.map((cell) => cell.column)).toEqual([0, 1, 2, 3, 4, 5, 6, 7]);
    expect(layout.cells.map((cell) => cell.bucket)).toEqual(layout.cells.map((cell) => cell.row));
  });

  it("sizes its cells to the largest frame of any look in it", () => {
    const average = stackFrameSize({ height: "average", build: "average" });
    const below = (average.height - average.feetY) * toWorld;
    const cell = sheetLayout([parseLookId("dervish")], radius).cell;
    expect(cell.width).toBe(average.width * toWorld);
    expect(cell.height).toBeCloseTo(cell.feetY + below, 9);
    expect(cell.feetY).toBeGreaterThanOrEqual(average.feetY * toWorld);
    const big = stackFrameSize({ height: "tall", build: "heavy" });
    const both = sheetLayout([parseLookId("dervish"), parseLookId("warrior+tall+heavy")], radius);
    expect(both.cell.width).toBe(big.width * toWorld);
    expect(both.cell.feetY).toBeGreaterThan(cell.feetY);
    expect(both.cell.width).toBeGreaterThan(average.width * toWorld);
  });

  it("clears the badge on the tallest head in it", () => {
    for (const id of ["dervish", "warrior+tall", "monk+short"]) {
      const look = parseLookId(id);
      const badge = stackBadge(radius, STACK_HEIGHT * HEIGHT_SCALE[look.physique.height]);
      expect(sheetLayout([look], radius).cell.feetY).toBeGreaterThanOrEqual(
        badge.rise + badge.radius + 1,
      );
    }
  });

  it("scales its cells with the body's radius", () => {
    const look = [parseLookId("dervish")];
    expect(sheetLayout(look, 2 * radius).cell.width).toBe(2 * sheetLayout(look, radius).cell.width);
  });

  it("wants a look", () => {
    expect(() => sheetLayout([], radius)).toThrow();
  });
});

describe("FOUR_HEADINGS", () => {
  it("face the camera, three-quarters to it, side on and away, y down the screen", () => {
    const facings = FOUR_HEADINGS.map(({ bucket }) => bucketFacing(bucket));
    expect(facings.map((facing) => Math.round(Math.sin(facing) * 100) / 100)).toEqual([
      1, 0.71, 0, -1,
    ]);
  });
});
