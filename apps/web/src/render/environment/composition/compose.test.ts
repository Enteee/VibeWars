import { describe, expect, it } from "vitest";

import { fileMap } from "../../../net/maps.js";
import { ENV2_MAPS } from "../env2-maps.js";
import { SHARED } from "../materials/library.js";
import { compose } from "./compose.js";
import { interpretMap } from "./map-interpretation.js";

describe("a plane's underlay (#5060)", () => {
  for (const mapId of ENV2_MAPS) {
    it(`is the floor of every ${mapId} plane with one, flat, and the same each time`, () => {
      const map = fileMap(mapId);
      if (map === undefined) {
        throw new Error(`no ${mapId}`);
      }
      const scene = interpretMap(map);
      const { planes } = compose(scene);
      for (const { key, underlay } of planes) {
        const floor = key === "ground" || key.startsWith("deck-") || key.startsWith("floor-");
        expect(underlay.length > 0, key).toBe(floor);
        expect(underlay.every(({ paint }) => paint.kind === "fill")).toBe(true);
      }
      // Each water body in its own colour, on its layer's plane.
      const colours = planes.flatMap(({ underlay }) =>
        underlay.flatMap(({ paint }) => (paint.kind === "fill" ? [paint.colour] : [])),
      );
      for (const { depth } of scene.water) {
        expect(colours).toContain(depth === "deep" ? SHARED.deep : SHARED.shallow);
      }
      expect(compose(interpretMap(map)).planes.map(({ underlay }) => underlay)).toEqual(
        planes.map(({ underlay }) => underlay),
      );
    });
  }
});

describe("water below the ground (#5074)", () => {
  it("is drawn on a plane of its own layer, sunk where the legacy renderer draws it", () => {
    const map = fileMap("moss-vale");
    if (map === undefined) {
      throw new Error("no moss-vale");
    }
    const scene = interpretMap(map);
    const { planes } = compose(scene);
    const sunk = new Set(
      scene.water.filter(({ layer }) => layer < scene.ground).map(({ layer }) => layer),
    );
    expect(sunk.size).toBeGreaterThan(0);
    for (const layer of sunk) {
      const plane = planes.find(({ key }) => key === `floor-${String(layer)}`);
      expect(plane?.item).toEqual({ kind: "water", layer, part: "surface" });
      expect(
        plane?.strata.some((stratum) => stratum.kind === "static" && stratum.placed.length > 0),
      ).toBe(true);
    }
  });
});
