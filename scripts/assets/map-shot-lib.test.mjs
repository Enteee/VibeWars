import { describe, expect, it } from "vitest";

import { ZOOM_NAMES, compareLayout, zoomList } from "./map-shot-lib.mjs";

describe("zoomList (#4923)", () => {
  it("reads the steps named, in the order given", () => {
    expect(zoomList("wide,close")).toEqual(["wide", "close"]);
    expect(zoomList("near")).toEqual(["near"]);
  });

  it("reads all as every step, closest first", () => {
    expect(zoomList("all")).toEqual(ZOOM_NAMES);
  });

  it("refuses a name that is no step, an empty name, and a name twice", () => {
    expect(() => zoomList("far")).toThrow(/--zoom wants/);
    expect(() => zoomList("near,")).toThrow(/--zoom wants/);
    expect(() => zoomList("near,near")).toThrow(/twice/);
  });
});

describe("compareLayout (#4923)", () => {
  it("halves two 1280 px shots into 1600 px, side by side", () => {
    expect(compareLayout(1280, 720, 1600)).toEqual({
      width: 1600,
      height: 450,
      cell: { width: 800, height: 450 },
      lefts: [0, 800],
    });
  });

  it("never scales small shots up", () => {
    expect(compareLayout(600, 400, 1600)).toEqual({
      width: 1200,
      height: 400,
      cell: { width: 600, height: 400 },
      lefts: [0, 600],
    });
  });
});
