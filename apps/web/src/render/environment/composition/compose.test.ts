import { describe, expect, it } from "vitest";
import trainingHall from "@vibewars/game-maps/training/training-hall/map.json" with { type: "json" };
import { validateMapData } from "@vibewars/game-maps/schema";

import { ARENA_MAPS } from "../../../net/loaded-maps.test-support.js";
import { fileMap } from "../../../net/maps.js";
import { TRAINING_MAPS } from "../../../training/maps.js";
import { TUTORIAL_CANYON } from "../../../tutorial/canyon-map.js";
import type { Paint, Placed } from "../../vector/display-list.js";
import { pathBox, seededRandom, smoothPath } from "../../vector/path.js";
import { surface, surfacing } from "../components/surface.js";
import { GLOW_HEART } from "../components/water.js";
import { envLight } from "../lighting/light.js";
import { LAVA_STREAM, MATERIALS, SHARED } from "../materials/library.js";
import { lighter } from "../materials/tones.js";
import { CELL, compose, composing, type Plane } from "./compose.js";
import { interpretMap, type EnvironmentScene, type WaterRegion } from "./map-interpretation.js";

/** Every map the game draws, each with env2 (#5206). */
const EVERY_MAP = [...ARENA_MAPS, ...TRAINING_MAPS.values(), TUTORIAL_CANYON].map(({ id }) => id);

describe("a plane's underlay (#5060)", () => {
  for (const mapId of EVERY_MAP) {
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

describe("Elite Zaishen Battle's decks (#5164)", () => {
  it("are composed a few hundred stones and slabs at a time, not a face or a top a step", () => {
    const map = fileMap("elite-zaishen-battle");
    if (map === undefined) {
      throw new Error("no elite-zaishen-battle");
    }
    const scene = interpretMap(map);
    const pieces = scene.decks.reduce((sum, { edges }) => sum + edges.length + 1, 0);
    const steps = (of: EnvironmentScene): number => [...composing(of)].length;
    // A step a face and one a top made each long face, and the high tier's top, a 50-100 ms frame.
    expect(steps(scene) - steps({ ...scene, decks: [] })).toBeGreaterThan(pieces * 4);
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

describe("a glow pool (#5149)", () => {
  /** Every colour `placed` paints, into its clips. */
  const coloursOf = (placed: readonly Placed[]): number[] =>
    placed.flatMap(({ paint }) => paintColours(paint));
  const paintColours = (paint: Paint): number[] =>
    paint.kind === "clip"
      ? coloursOf(paint.paints)
      : paint.kind === "gradient"
        ? paint.stops.map(({ colour }) => colour)
        : [paint.colour];
  const placedOf = (plane: Plane): Placed[] =>
    plane.strata.flatMap((stratum) => (stratum.kind === "static" ? stratum.placed : []));
  /** `mapId` with the first water body `pick` takes made a glow pool. */
  const withGlow = (
    mapId: string,
    pick: (body: WaterRegion, scene: EnvironmentScene) => boolean,
  ) => {
    const map = fileMap(mapId);
    if (map === undefined) {
      throw new Error(`no ${mapId}`);
    }
    const plain = interpretMap(map);
    const glowing = plain.water.find((body) => pick(body, plain));
    if (glowing === undefined) {
      throw new Error(`no water to light on ${mapId}`);
    }
    const scene: EnvironmentScene = {
      ...plain,
      water: plain.water.map((body) => (body === glowing ? { ...body, glow: true } : body)),
    };
    return { scene, glowing: { ...glowing, glow: true } };
  };

  it("draws one glow body's surface on one self-lit plane of its layer, the plain body none, its shore lit with its floor", () => {
    const { scene, glowing } = withGlow("moss-vale", ({ layer }, { ground }) => layer === ground);
    expect(scene.water.filter(({ glow }) => !glow).length).toBeGreaterThan(0);
    const { planes } = compose(scene);
    const glows = planes.filter(({ key }) => key.startsWith("glow-"));
    expect(glows.map(({ key, item, light }) => ({ key, item, light }))).toEqual([
      {
        key: `glow-${String(glowing.layer)}`,
        item: { kind: "water", layer: glowing.layer, part: "glow" },
        light: "self",
      },
    ]);
    const [glow] = glows;
    if (glow === undefined) {
      throw new Error("no glow plane");
    }
    expect(glow.underlay).toEqual([]);
    expect(coloursOf(placedOf(glow))).toContain(GLOW_HEART);
    expect(coloursOf(placedOf(glow))).toContain(SHARED.glowCell);
    // Inside the glow body's shore: none of it reaches a plain body.
    const box = pathBox(
      smoothPath(
        glowing.outline.map(({ x, y }) => ({ x, y: y - glowing.lift })),
        true,
      ),
    );
    for (const { box: at } of placedOf(glow)) {
      expect(at.left).toBeGreaterThanOrEqual(box.left);
      expect(at.right).toBeLessThanOrEqual(box.right);
    }
    // No other plane paints the glow; the glow body's wet lip stays on its floor, under the light map.
    for (const plane of planes.filter((plane) => plane !== glow)) {
      expect(coloursOf(placedOf(plane)), plane.key).not.toContain(GLOW_HEART);
    }
    const floor = planes.find(({ key }) => key === "ground");
    expect(floor?.light).toBe("light-map");
    expect(
      placedOf(floor ?? glow).some(
        ({ paint, box: at }) =>
          paint.kind === "stroke" &&
          paint.colour === SHARED.wet &&
          at.left < box.left &&
          at.right > box.right,
      ),
    ).toBe(true);
  });

  it("takes its layer's depths on a deck and sunk in a pit", () => {
    for (const [mapId, pick] of [
      [
        "canthan-terraces",
        (body: WaterRegion, { ground }: EnvironmentScene) => body.layer > ground,
      ],
      ["moss-vale", (body: WaterRegion, { ground }: EnvironmentScene) => body.layer < ground],
    ] as const) {
      const { scene, glowing } = withGlow(mapId, pick);
      const glow = compose(scene).planes.find(({ key }) => key.startsWith("glow-"));
      expect(glow?.item, mapId).toEqual({ kind: "water", layer: glowing.layer, part: "glow" });
    }
  });

  it("lights both of Hollow Deep's pools on one plane", () => {
    const map = fileMap("hollow-deep");
    if (map === undefined) {
      throw new Error("no hollow-deep");
    }
    const scene = interpretMap(map);
    expect(scene.water.filter(({ glow }) => glow).map(({ id }) => id)).toEqual([
      "west-glow-pool",
      "east-glow-pool",
    ]);
    expect(
      compose(scene)
        .planes.filter(({ key }) => key.startsWith("glow-"))
        .map(({ key }) => key),
    ).toEqual(["glow-1"]);
  });
});

describe("a ground cell on the map's edge (#5204)", () => {
  it("lays its patches only on the ground, never out over the void past Training Hall's walls", () => {
    // 560 x 420: the last column and row of 160-unit cells run past it.
    const scene = interpretMap(validateMapData(structuredClone(trainingHall)));
    const { cell } = compose(scene);
    let laid = 0;
    for (let cy = 0; cy * CELL < scene.height; cy += 1) {
      for (let cx = 0; cx * CELL < scene.width; cx += 1) {
        const [patches = []] = cell(cx, cy).passes;
        for (const { box } of patches) {
          laid += 1;
          expect(box.right).toBeLessThanOrEqual(scene.width);
          expect(box.bottom).toBeLessThanOrEqual(scene.height);
        }
      }
    }
    expect(laid).toBeGreaterThan(0);
  });
});

describe("a lava stream (#5211)", () => {
  /** How many fills in `placed`, into its clips, paint `colour`. */
  const fillsOf = (placed: readonly Placed[], colour: number): number =>
    placed.reduce(
      (count, { paint }) =>
        count +
        (paint.kind === "clip"
          ? fillsOf(paint.paints, colour)
          : paint.kind === "fill" && paint.colour === colour
            ? 1
            : 0),
      0,
    );
  const placedOf = (plane: Plane): Placed[] =>
    plane.strata.flatMap((stratum) => (stratum.kind === "static" ? stratum.placed : []));
  const canyon = (): EnvironmentScene => {
    const map = fileMap("tutorial-canyon");
    if (map === undefined) {
      throw new Error("no tutorial-canyon");
    }
    return interpretMap(map);
  };

  it("is molten only where a paving looks like lava", () => {
    const scene = canyon();
    expect(scene.floors.filter(({ molten }) => molten).map(({ id }) => id)).toEqual([
      "lower-stream",
      "south-stream",
      "upper-stream",
    ]);
    expect(
      scene.floors.filter(({ source, molten }) => source === "paving" && !molten).length,
    ).toBeGreaterThan(0);
  });

  it("lays one molten sheet per stream, on its layer's self-lit plane and no other", () => {
    const scene = canyon();
    const { planes } = compose(scene);
    const sheets = planes.map((plane) => ({
      key: plane.key,
      light: plane.light,
      sheets: fillsOf(placedOf(plane), LAVA_STREAM.heart),
    }));
    expect(sheets.filter(({ sheets: count }) => count > 0)).toEqual([
      { key: "glow-0", light: "self", sheets: 2 },
      { key: "glow-1", light: "self", sheets: 1 },
    ]);
  });

  it("lays none where no paving is molten", () => {
    const scene = canyon();
    const cold: EnvironmentScene = {
      ...scene,
      floors: scene.floors.map((floor) => ({ ...floor, molten: false })),
    };
    for (const plane of compose(cold).planes) {
      expect(fillsOf(placedOf(plane), LAVA_STREAM.heart), plane.key).toBe(0);
    }
  });
});
