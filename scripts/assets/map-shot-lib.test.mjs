import { describe, expect, it } from "vitest";

import { ZOOM_NAMES, zoomList } from "./map-shot-lib.mjs";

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
