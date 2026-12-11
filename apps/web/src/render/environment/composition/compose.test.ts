import { describe, expect, it } from "vitest";

import { fileMap } from "../../../net/maps.js";
import type { Placed } from "../../vector/display-list.js";
import { seededRandom } from "../../vector/path.js";
import { surface, surfacing } from "../components/surface.js";
import { envLight } from "../lighting/light.js";
import { ENV2_MAPS } from "../env2-maps.js";
import { MATERIALS, SHARED } from "../materials/library.js";
import { lighter } from "../materials/tones.js";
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

describe("Sunken Bastion (#5095)", () => {
  it("has a material for every look, its roofs included", () => {
    const map = fileMap("sunken-bastion");
    if (map === undefined) {
      throw new Error("no sunken-bastion");
    }
    const roofs = map.decks.filter(({ look }) => look === "rooftop" || look === "gatehouse-roof");
    expect(roofs.map(({ look }) => look).sort()).toEqual(["gatehouse-roof", "rooftop"]);
    expect(() => compose(interpretMap(map))).not.toThrow();
  });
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

describe("water above the ground (#5091)", () => {
  it("is drawn on its deck's plane, at the deck's height", () => {
    const map = fileMap("canthan-terraces");
    if (map === undefined) {
      throw new Error("no canthan-terraces");
    }
    const scene = interpretMap(map);
    const { planes } = compose(scene);
    const raised = scene.water.filter(({ layer }) => layer > scene.ground);
    expect(new Set(raised.map(({ layer }) => layer))).toEqual(new Set([2, 3]));
    for (const body of raised) {
      const deck = scene.decks.find(({ layer }) => layer === body.layer);
      expect(body.lift).toBe(deck?.lift);
      const plane = planes.find(({ key }) => key === `deck-${String(body.layer)}`);
      const top = Math.min(...body.outline.map(({ y }) => y)) - body.lift;
      expect(
        plane?.underlay.some(
          ({ paint, box }) =>
            paint.kind === "fill" && paint.colour === SHARED.shallow && box.top === top,
        ),
        body.id,
      ).toBe(true);
    }
  });
});

describe("water over paving (#5091)", () => {
  it("paints after the paddy bunds reaching into it, as the legacy renderer does", () => {
    const map = fileMap("canthan-terraces");
    if (map === undefined) {
      throw new Error("no canthan-terraces");
    }
    const scene = interpretMap(map);
    const { planes } = compose(scene);
    const underlay = planes.find(({ key }) => key === "deck-2")?.underlay ?? [];
    const bund = scene.floors.find(({ id }) => id === "bund-terrace-west");
    const paddy = scene.water.find(({ id }) => id === "paddy-terrace-west");
    if (bund === undefined || paddy === undefined) {
      throw new Error("no west terrace paddy");
    }
    const at = (colour: number, top: number) =>
      underlay.findIndex(
        ({ paint, box }) => paint.kind === "fill" && paint.colour === colour && box.top === top,
      );
    const topOf = (points: readonly { readonly y: number }[], lift: number) =>
      Math.min(...points.map(({ y }) => y)) - lift;
    const paving = at(MATERIALS[bund.material].base, topOf(bund.outline, bund.lift));
    const water = at(SHARED.shallow, topOf(paddy.outline, paddy.lift));
    expect(paving).toBeGreaterThanOrEqual(0);
    expect(water).toBeGreaterThan(paving);
  });
});

describe("Sandstone Steps' cobbled street (#5140)", () => {
  const street = () => {
    const map = fileMap("sandstone-steps");
    const floor =
      map === undefined ? undefined : interpretMap(map).floors.find(({ id }) => id === "street");
    if (floor === undefined) {
      throw new Error("no sandstone-steps street");
    }
    return floor;
  };

  it("is laid a step at a time, never thousands of setts in one frame", () => {
    const { outline, material } = street();
    const out: Placed[] = [];
    const steps = [
      ...surfacing(
        out,
        outline,
        MATERIALS[material],
        seededRandom("street"),
        true,
        envLight(undefined),
      ),
    ];
    expect(MATERIALS[material].pattern).toBe("slabs");
    expect(steps.length).toBeGreaterThan(20);
  });

  it("lays the same setts in steps as in one go", () => {
    const { outline, material } = street();
    const stepped: Placed[] = [];
    const whole: Placed[] = [];
    for (const _ of surfacing(
      stepped,
      outline,
      MATERIALS[material],
      seededRandom("street"),
      true,
      envLight(undefined),
    )) {
      // Drained.
    }
    surface(whole, outline, MATERIALS[material], seededRandom("street"), true, envLight(undefined));
    expect(stepped).toEqual(whole);
  });
});

describe("a map with no sun (#5136)", () => {
  it("composes Hollow Deep with no cast shadow, every stone deck still lit along its front edges", () => {
    const map = fileMap("hollow-deep");
    if (map === undefined) {
      throw new Error("no hollow-deep");
    }
    expect(map.lighting?.sun).toBeUndefined();
    const scene = interpretMap(map);
    expect(scene.light.shadowPerHeight).toBe(0);
    expect(scene.decks.length).toBeGreaterThan(0);
    for (const { id, shadow } of [...scene.decks, ...scene.walls]) {
      expect(shadow, id).toEqual([]);
    }
    const paints = compose(scene).planes.flatMap(({ strata }) =>
      strata.flatMap((stratum) =>
        stratum.kind === "static" ? stratum.placed.map(({ paint }) => paint) : [],
      ),
    );
    const stone = scene.decks.filter(({ material }) => MATERIALS[material].pattern !== "logs");
    expect(stone.length).toBeGreaterThan(0);
    for (const { id, material } of stone) {
      const lip = lighter(MATERIALS[material].highlight, 0.15);
      expect(
        paints.some(
          (paint) => paint.kind === "stroke" && paint.colour === lip && paint.width === 3.2,
        ),
        id,
      ).toBe(true);
    }
  });
});
