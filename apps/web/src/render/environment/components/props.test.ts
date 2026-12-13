import { describe, expect, it } from "vitest";

import { paintBox } from "../../vector/display-list.js";
import { seededRandom } from "../../vector/path.js";
import { envLight } from "../lighting/light.js";
import { MATERIALS, SHARED } from "../materials/library.js";
import { lighter } from "../materials/tones.js";
import { WALL_HEIGHT } from "../composition/map-interpretation.js";
import { nothingBuilt, place, within, type Component } from "./component.js";
import { crackDetail, rubbleDetail } from "./details.js";
import {
  boulderProp,
  creepingVinesProp,
  fallenBranch,
  groundMoss,
  groundRoots,
  mossProp,
  mossRunProp,
  rootsProp,
} from "./nature.js";
import type { AscentAct, Biome } from "@vibewars/game-maps/schema";
import {
  cairnProp,
  cratesProp,
  puddleProp,
  rockProp,
  rubbleHeapProp,
  cindersProp,
  floorCrackProp,
  fallenMasonryProp,
  deadTreeProp,
  graveSlabProp,
  snowdriftProp,
  treeProp,
  type DecorSite,
} from "./props.js";

const LIGHT = envLight(undefined);
/** A rock's largest boulder is 18.6 across and stands 0.9 of that; a drift or a heap never reaches so high. */
const ROCK_FOOT = 20;
const SUN = envLight({
  ambient: { colour: 0xffffff, intensity: 0.5 },
  indoorAmbient: { colour: 0xffffff, intensity: 0.5 },
  sun: { elevationDeg: 50, colour: 0xffffff, intensity: 1 },
  lights: [],
  indoor: [],
});

/** `component` placed at the origin in `variant`, life size, by one seed. */
function built(
  component: Component<DecorSite>,
  variant: number,
  seed = "props",
  biome: Biome = "snow",
  ascentAct: AscentAct | null = null,
) {
  const out = nothingBuilt();
  place(
    out,
    component,
    { biome, ascentAct },
    within(component, { x: 0, y: 0 }, { rotation: 0, scale: 1, variant }),
    seededRandom(seed),
    SUN,
  );
  return out;
}

/** Every paint's box across `planes`: their union. */
function extent(planes: ReturnType<typeof built>["floor"][]) {
  const boxes = planes.flat().map((p) => paintBox(p.paint));
  return {
    left: Math.min(...boxes.map((b) => b.left)),
    right: Math.max(...boxes.map((b) => b.right)),
    top: Math.min(...boxes.map((b) => b.top)),
    bottom: Math.max(...boxes.map((b) => b.bottom)),
  };
}

describe("Arena Long Hall's cairns and wall growth (#5051)", () => {
  it.each([
    ["moss-run", mossRunProp],
    ["creeping-vines", creepingVinesProp],
  ])(
    "%s is deterministic by seed and grows up the wall plane from a spill on the floor",
    (_, component) => {
      const a = built(component, 0, "hall", "wilds");
      expect(a).toEqual(built(component, 0, "hall", "wilds"));
      expect(a).not.toEqual(built(component, 0, "other", "wilds"));
      expect(a.floor.length).toBeGreaterThan(0);
      expect(a.side.length).toBeGreaterThan(0);
      expect(a.top).toEqual([]);
      // Up the wall's face to near its top, and never far over it: a curl, not a tree.
      const side = extent([a.side]);
      expect(side.top).toBeLessThan(-WALL_HEIGHT / 2);
      expect(side.top).toBeGreaterThan(-WALL_HEIGHT - 4);
      expect(side.bottom).toBeLessThan(4);
    },
  );

  it("a cairn stands as tall as a rock, within a footprint of its width, and its variants differ", () => {
    const variants = cairnProp.variants.map((_, variant) =>
      built(cairnProp, variant, "hall", "wilds"),
    );
    for (const [variant, cairn] of variants.entries()) {
      const { left, right, top } = extent([cairn.floor]);
      expect(top, `cairn ${String(variant)}`).toBeLessThan(-ROCK_FOOT);
      expect(Math.max(-left, right), `cairn ${String(variant)}`).toBeLessThan(
        cairnProp.dimensions.width,
      );
    }
    expect(new Set(variants.map((cairn) => JSON.stringify(cairn))).size).toBe(variants.length);
  });
});

describe("Ember Pits' cinders, floor cracks and fallen masonry (#5064)", () => {
  it.each([
    ["cinders", cindersProp],
    ["floor-crack", floorCrackProp],
    ["fallen-masonry", fallenMasonryProp],
  ])(
    "%s stays within its dimensions around its origin, and its variants differ",
    (_, component) => {
      const variants = component.variants.map((_, variant) =>
        built(component, variant, "pits", "volcanic"),
      );
      const { width, height } = component.dimensions;
      for (const [variant, drawn] of variants.entries()) {
        const { left, right, top, bottom } = extent([drawn.floor]);
        expect(Math.max(-left, right), String(variant)).toBeLessThanOrEqual(width);
        expect(Math.max(-top, bottom), String(variant)).toBeLessThanOrEqual(height);
      }
      expect(new Set(variants.map((drawn) => JSON.stringify(drawn))).size).toBe(variants.length);
    },
  );
});

describe("Moss Vale's dead tree and grave slab (#5074)", () => {
  it.each([
    ["dead-tree", deadTreeProp],
    ["grave-slab", graveSlabProp],
  ])(
    "%s stays within its dimensions around its origin, and its variants differ",
    (_, component) => {
      const variants = component.variants.map((_, variant) =>
        built(component, variant, "vale", "wilds"),
      );
      const { width, height } = component.dimensions;
      for (const [variant, drawn] of variants.entries()) {
        const { left, right, top, bottom } = extent([
          drawn.floor,
          ...drawn.moving.map((moving) => [...moving.parts]),
        ]);
        expect(Math.max(-left, right), String(variant)).toBeLessThanOrEqual(width);
        expect(Math.max(-top, bottom), String(variant)).toBeLessThanOrEqual(height);
      }
      expect(new Set(variants.map((drawn) => JSON.stringify(drawn))).size).toBe(variants.length);
    },
  );

  it("draws the same dead tree for the same seed, and its limbs are the part that creaks", () => {
    const once = built(deadTreeProp, 0, "vale", "wilds");
    expect(built(deadTreeProp, 0, "vale", "wilds")).toEqual(once);
    expect(once.moving.length).toBe(1);
    expect(once.moving[0]?.motion.kind).toBe("sway");
    expect(once.moving[0]?.parts.length).toBeGreaterThan(0);
  });

  it("lays the grave slab flat: nothing moves, and it draws low", () => {
    const slab = built(graveSlabProp, 0, "vale", "wilds");
    expect(slab.moving).toEqual([]);
    expect(-extent([slab.floor]).top).toBeLessThan(deadTreeProp.dimensions.height / 2);
  });
});

describe("the props env2 draws (#4933)", () => {
  it.each([
    ["crates", cratesProp],
    ["tree", treeProp],
    ["puddle", puddleProp],
    ["snowdrift", snowdriftProp],
    ["rock", rockProp],
    ["rubble-heap", rubbleHeapProp],
    ["cairn", cairnProp],
    ["cinders", cindersProp],
    ["floor-crack", floorCrackProp],
    ["fallen-masonry", fallenMasonryProp],
  ])("%s is deterministic and draws into the floor plane only", (_, component) => {
    for (let variant = 0; variant < component.variants.length; variant += 1) {
      const [a, b] = [built(component, variant), built(component, variant)];
      expect(a).toEqual(b);
      expect(a.floor.length).toBeGreaterThan(0);
      expect(a.side).toEqual([]);
      expect(a.top).toEqual([]);
    }
  });

  it("rocks stand and a snowdrift and a rubble heap lie low (#5037)", () => {
    const reach = (component: typeof rockProp, variant: number) =>
      Math.min(...built(component, variant).floor.map((p) => paintBox(p.paint).top));
    for (let variant = 0; variant < rockProp.variants.length; variant += 1) {
      expect(reach(rockProp, variant), `rock ${String(variant)}`).toBeLessThan(-ROCK_FOOT);
    }
    expect(reach(snowdriftProp, 2)).toBeGreaterThan(-ROCK_FOOT);
    expect(reach(rubbleHeapProp, 2)).toBeGreaterThan(-ROCK_FOOT);
  });

  it("a heavenly rock is the act's bare wall stone, a heights rock under no act keeps its moss (#5175)", () => {
    const fills = (ascentAct: AscentAct | null) =>
      built(rockProp, 0, "keep", "heights", ascentAct).floor.flatMap(({ paint }) =>
        paint.kind === "fill" ? [paint.colour] : [],
      );
    const heavenly = fills("heavenly");
    expect(heavenly).toContain(lighter(MATERIALS["heavenly-wall"].base, 0.2));
    expect(heavenly).not.toContain(SHARED.moss);
    const heights = fills(null);
    expect(heights).toContain(lighter(MATERIALS["mossy-wall-stone"].base, 0.2));
    expect(heights).toContain(SHARED.moss);
  });

  it("crates stand on their foot: every variant reaches up the screen from the origin", () => {
    for (let variant = 0; variant < cratesProp.variants.length; variant += 1) {
      const boxes = built(cratesProp, variant).floor.map((p) => paintBox(p.paint));
      expect(Math.min(...boxes.map((b) => b.top))).toBeLessThan(-10);
    }
  });

  it("a stack of crates draws more than one crate", () => {
    const one = built(cratesProp, cratesProp.variants.indexOf("one")).floor.length;
    const stack = built(cratesProp, cratesProp.variants.indexOf("stack")).floor.length;
    expect(stack).toBeGreaterThan(one * 3);
  });

  it("a tree's crown is the part that sways, above its trunk, and holds still indoors", () => {
    for (const variant of ["round", "small", "broad", "pine"]) {
      const out = built(treeProp, treeProp.variants.indexOf(variant));
      expect(out.moving).toHaveLength(1);
      const [crown] = out.moving;
      expect(crown?.pivot).toEqual({ x: 0, y: 0 });
      expect(crown?.motion.amplitude).toBeLessThanOrEqual(0.02);
      const boxes = crown?.parts.map((p) => paintBox(p.paint)) ?? [];
      expect(Math.max(...boxes.map((b) => b.bottom))).toBeLessThan(0);
    }
  });

  it("casts no sun shadow where there is no sun, but keeps its contact shadow", () => {
    const sunless = nothingBuilt();
    place(
      sunless,
      cratesProp,
      { biome: "snow", ascentAct: null },
      within(cratesProp, { x: 0, y: 0 }, { rotation: 0, scale: 1, variant: 0 }),
      seededRandom("props"),
      LIGHT,
    );
    const sunny = built(cratesProp, 0);
    expect(sunless.floor.length).toBe(sunny.floor.length);
    expect(sunless.floor).not.toEqual(sunny.floor);
  });

  it("a puddle lies flat: nothing reaches above the ground by more than its own depth", () => {
    const boxes = built(puddleProp, 0).floor.map((p) => paintBox(p.paint));
    expect(Math.min(...boxes.map((b) => b.top))).toBeGreaterThan(-16);
    expect(built(puddleProp, 0).moving).toEqual([]);
  });

  it("refuses a rotation: it would turn height sideways", () => {
    expect(() =>
      place(
        nothingBuilt(),
        cratesProp,
        { biome: "snow", ascentAct: null },
        { at: { x: 0, y: 0 }, rotation: 30, scale: 1, variant: "one" },
        seededRandom("props"),
        LIGHT,
      ),
    ).toThrow(/rotation/);
  });
});

describe("what scatter keeps off a stair or a gorge (#5204)", () => {
  /** How far from its origin `component` draws in any direction, life size, over many seeds. */
  function reach<Spec>(component: Component<Spec>, spec: Spec): number {
    let furthest = 0;
    for (let variant = 0; variant < component.variants.length; variant += 1) {
      for (let seed = 0; seed < 200; seed += 1) {
        const out = nothingBuilt();
        place(
          out,
          component,
          spec,
          within(component, { x: 0, y: 0 }, { rotation: 0, scale: 1, variant }),
          seededRandom(`reach-${String(seed)}`),
          LIGHT,
        );
        const { left, right, top, bottom } = extent([out.floor]);
        furthest = Math.max(furthest, -left, right, -top, bottom);
      }
    }
    return furthest;
  }

  it.each([crackDetail, rubbleDetail, boulderProp, groundRoots, groundMoss, fallenBranch])(
    "$id draws within its declared width",
    (detail) => {
      expect(reach(detail, MATERIALS["jungle-floor"])).toBeLessThanOrEqual(
        detail.dimensions.width / 2,
      );
    },
  );

  it.each([rootsProp, mossProp])("the map's $id draws within its declared width", (prop) => {
    expect(reach(prop, { biome: "wilds", ascentAct: null })).toBeLessThanOrEqual(
      prop.dimensions.width / 2,
    );
  });
});
