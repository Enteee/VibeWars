import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import crossroads from "@vibewars/game-maps/maps/arena-crossroads/map.json" with { type: "json" };
import elonianPlateau from "@vibewars/game-maps/maps/elonian-plateau/map.json" with { type: "json" };
import jungleRuins from "@vibewars/game-maps/maps/jungle-ruins/map.json" with { type: "json" };
import threefoldKeep from "@vibewars/game-maps/maps/threefold-keep/map.json" with { type: "json" };
import { validateMapData } from "@vibewars/game-maps/schema";
import { describe, expect, it } from "vitest";

import { fill, put, type Placed } from "../../vector/display-list.js";
import { polygonPath, seededRandom } from "../../vector/path.js";
import { compose } from "../composition/compose.js";
import { ENV2_DECOR, interpretMap, type DeckPlatform } from "../composition/map-interpretation.js";
import { envLight } from "../lighting/light.js";
import {
  asIs,
  defineComponent,
  nothingBuilt,
  partRandom,
  place,
  placing,
  within,
  LAYER_ORDER,
  UPRIGHT,
  type Built,
  type Component,
  type ComponentDefinition,
} from "./component.js";
import { MATERIALS, SHARED, type MaterialId } from "../materials/library.js";
import { DECOR_COMPONENTS, fernProp } from "./nature.js";
import {
  ruinedWall,
  stoneDeck,
  wallCracks,
  wallDebris,
  wallFace,
  wallFootGrowth,
  wallFoundation,
  wallTop,
} from "./structures.js";

const scene = () => interpretMap(validateMapData(structuredClone(jungleRuins)));

const empty = (): Built => nothingBuilt();
const LIGHT = envLight(undefined);

const square: ComponentDefinition<null> = {
  id: "test-square",
  category: "details",
  material: "fieldstone",
  origin: { x: 0, y: 0 },
  dimensions: { width: 10, height: 10 },
  variants: ["a", "b"],
  rotation: { min: -30, max: 30 },
  scale: { min: 0.5, max: 2 },
  layers: ["floor"],
  build: (built) => {
    put(
      built.floor,
      fill(
        polygonPath([
          { x: 10, y: 0 },
          { x: 10, y: 10 },
          { x: 0, y: 10 },
        ]),
        0,
      ),
    );
  },
};

describe("defineComponent", () => {
  it("throws at load on an unknown material, no or repeated variants, or an empty range", () => {
    const marble = "marble" as MaterialId;
    expect(() => defineComponent({ ...square, material: marble })).toThrow(/unknown material/);
    expect(() => defineComponent({ ...square, variants: [] })).toThrow(/no variants/);
    expect(() => defineComponent({ ...square, variants: ["a", "a"] })).toThrow(/twice/);
    expect(() => defineComponent({ ...square, scale: { min: 2, max: 1 } })).toThrow(/range/);
    expect(() => defineComponent({ ...square, layers: [] })).toThrow(/no layers/);
  });
});

describe("place", () => {
  const component = defineComponent(square);
  const random = () => 0.5;

  it("throws on an unknown variant, a turn or scale out of range, and an undeclared plane", () => {
    const at = { x: 0, y: 0 };
    const go = (transform: Partial<Parameters<typeof place>[3]>) => () => {
      place(empty(), component, null, { ...asIs(component, at), ...transform }, random, LIGHT);
    };
    expect(go({ variant: "c" })).toThrow(/unknown variant c/);
    expect(go({ rotation: 31 })).toThrow(/rotation/);
    expect(go({ scale: 3 })).toThrow(/scale/);
    const sideways = defineComponent({ ...square, id: "test-sideways", layers: ["top"] });
    expect(() => {
      place(empty(), sideways, null, asIs(sideways), random, LIGHT);
    }).toThrow(/does not declare/);
  });

  it("moves, turns and scales what it draws about its origin", () => {
    const built = empty();
    place(
      built,
      component,
      null,
      { at: { x: 100, y: 50 }, rotation: 0, scale: 2, variant: "b" },
      random,
      LIGHT,
    );
    expect(built.floor[0]?.box).toEqual({ left: 100, top: 50, right: 120, bottom: 70 });
  });

  it("keeps every placement the map asks for inside the component's ranges", () => {
    const random = seededRandom("within");
    for (let i = 0; i < 200; i += 1) {
      const asked = { rotation: random() * 360, scale: random() * 3, variant: i };
      for (const each of [component, fernProp] as Component<unknown>[]) {
        const transform = within(each, { x: 0, y: 0 }, asked);
        expect(transform.rotation).toBeGreaterThanOrEqual(each.rotation.min);
        expect(transform.rotation).toBeLessThanOrEqual(each.rotation.max);
        expect(transform.scale).toBeGreaterThanOrEqual(each.scale.min);
        expect(transform.scale).toBeLessThanOrEqual(each.scale.max);
        expect(each.variants).toContain(transform.variant);
      }
    }
    expect(fernProp.rotation).toEqual(UPRIGHT);
  });

  it("builds a deck in steps finer than its faces, to the same paints as in one go (#4932, #5164)", () => {
    const platform = scene().decks.reduce((most, one) =>
      one.edges.length > most.edges.length ? one : most,
    );
    const spec = { platform, floorLift: 0 };
    const [whole, stepped] = [empty(), empty()];
    place(whole, stoneDeck, spec, asIs(stoneDeck), seededRandom("deck"), LIGHT);
    const steps = [
      ...placing(stepped, stoneDeck, spec, asIs(stoneDeck), seededRandom("deck"), LIGHT),
    ];
    // A step a face and more: a long face lays its stones over steps.
    expect(steps.length).toBeGreaterThan(platform.edges.length);
    expect(stepped).toEqual(whole);
  });

  it("opens the way under an arch in its south face, from the foot up, as legacy does (#5093)", () => {
    const mouths = (platform: DeckPlatform) => {
      const built = empty();
      place(
        built,
        stoneDeck,
        { platform, floorLift: 0 },
        asIs(stoneDeck),
        seededRandom("arch"),
        LIGHT,
      );
      return built.side.filter(({ paint }) => paint.kind === "fill" && paint.colour === SHARED.ink);
    };
    const plateau = interpretMap(validateMapData(structuredClone(elonianPlateau)));
    const arch = plateau.decks.find(({ id }) => id === "natural-arch");
    const south = arch?.edges.find(({ normal }) => normal.y > 0);
    const foot = south?.face[3];
    if (arch === undefined || foot === undefined) {
      throw new Error("Elonian Plateau has no natural arch with a south face");
    }
    expect(arch.look).toBe("arch");
    const [mouth, ...more] = mouths(arch);
    expect(more).toHaveLength(0);
    // Walked north–south: a round mouth in the middle half of its south face.
    expect(mouth?.box.bottom).toBeCloseTo(foot.y);
    expect(((mouth?.box.left ?? 0) + (mouth?.box.right ?? 0)) / 2).toBeCloseTo(2270);
    expect((mouth?.box.right ?? 0) - (mouth?.box.left ?? 0)).toBeCloseTo(250);
    expect(mouths({ ...arch, look: "platform" })).toHaveLength(0);
  });

  it("opens a gatehouse's passage in its south face, an iron grid across it, as legacy does (#5146)", () => {
    const passages = (platform: DeckPlatform) => {
      const built = empty();
      place(
        built,
        stoneDeck,
        { platform, floorLift: 0 },
        asIs(stoneDeck),
        seededRandom("gatehouse"),
        LIGHT,
      );
      return built.side.filter(({ paint }) => paint.kind === "fill" && paint.colour === SHARED.ink);
    };
    const town = interpretMap(validateMapData(structuredClone(crossroads)));
    const gatehouse = town.decks.find(({ id }) => id === "gatehouse-roof");
    const foot = gatehouse?.edges.find(({ normal }) => normal.y > 0)?.face[3];
    if (gatehouse === undefined || foot === undefined) {
      throw new Error("Crossroads has no gatehouse with a south face");
    }
    const [passage, ...more] = passages(gatehouse);
    expect(more).toHaveLength(0);
    // The middle half of its 480-wide face, over the portcullis' 240.
    expect(passage?.box.bottom).toBeCloseTo(foot.y);
    expect(((passage?.box.left ?? 0) + (passage?.box.right ?? 0)) / 2).toBeCloseTo(2200);
    expect((passage?.box.right ?? 0) - (passage?.box.left ?? 0)).toBeCloseTo(240);
    expect(passages({ ...gatehouse, look: "rooftop" })).toHaveLength(0);
  });

  it("lays a slabs deck's top as it did before decks drew their own pattern (#5052)", () => {
    const tops = scene()
      .decks.filter(({ material }) => MATERIALS[material].pattern === "slabs")
      .map((platform) => {
        const built = empty();
        place(
          built,
          stoneDeck,
          { platform, floorLift: 0 },
          asIs(stoneDeck),
          seededRandom(platform.id),
          LIGHT,
        );
        return built.top;
      });
    expect(tops.length).toBeGreaterThan(0);
    expect(createHash("sha256").update(JSON.stringify(tops)).digest("hex")).toMatchInlineSnapshot(
      `"b7b9126f823589651e1b7c82d325a1332c9bfb298aa6284e2f358b87b73f1be1"`,
    );
  });
});

describe("the ruined wall", () => {
  const piece = scene().walls.find(({ segments }) => segments.some(({ seen }) => seen));

  it("is its parts, drawn in layer order", () => {
    if (piece === undefined) {
      throw new Error("Jungle Ruins has no seen wall");
    }
    const parts = [wallFoundation, wallDebris, wallFootGrowth, wallFace, wallCracks, wallTop];
    expect(ruinedWall.layers).toEqual(LAYER_ORDER);
    const ranks = parts.map(({ layers }) => LAYER_ORDER.indexOf(layers[0] ?? "floor"));
    expect(ranks).toEqual([...ranks].sort((a, b) => a - b));

    const whole = empty();
    place(whole, ruinedWall, piece, asIs(ruinedWall), seededRandom("wall"), LIGHT);
    const seed = seededRandom("wall")();
    const separately = empty();
    for (const part of parts) {
      place(separately, part, piece, asIs(part), partRandom(seed, part.id), LIGHT);
    }
    expect(whole).toEqual(separately);
    expect(whole.floor.length).toBeGreaterThan(0);
    expect(whole.side.length).toBeGreaterThan(0);
    expect(whole.top.length).toBeGreaterThan(0);
  });

  it("builds a keep's curtain wall in steps, to the same paints as in one go (#5175)", () => {
    const walls = interpretMap(validateMapData(structuredClone(threefoldKeep))).walls;
    const curtain = walls.reduce((most, one) => (one.top.length > most.top.length ? one : most));
    const [whole, stepped] = [empty(), empty()];
    place(whole, ruinedWall, curtain, asIs(ruinedWall), seededRandom("wall"), LIGHT);
    const steps = [
      ...placing(stepped, ruinedWall, curtain, asIs(ruinedWall), seededRandom("wall"), LIGHT),
    ];
    // Its top alone is thousands of stones: one frame could not lay them all.
    expect(steps.length).toBeGreaterThan(10);
    expect(stepped).toEqual(whole);
  });

  it("grows a fern at its foot and a vine over its top only on a stone that takes moss (#5094)", () => {
    // A long seen side: the fern wants one over 60, the vine a top over 120.
    const long = scene().walls.find(({ segments }) =>
      segments.some(
        ({ seen, top }) => seen && Math.hypot(top[1].x - top[0].x, top[1].y - top[0].y) > 130,
      ),
    );
    if (long === undefined) {
      throw new Error("Jungle Ruins has no long seen wall");
    }
    const flat = (list: readonly Placed[]): Placed[] =>
      list.flatMap((p) => (p.paint.kind === "clip" ? [p, ...flat(p.paint.paints)] : [p]));
    const plants = (built: Built): number =>
      flat([...built.floor, ...built.top]).filter(
        (p) => p.paint.kind === "stroke" && p.paint.colour === SHARED.plantDark,
      ).length;
    const mossy = empty();
    place(mossy, ruinedWall, long, asIs(ruinedWall), seededRandom("wall"), LIGHT);
    expect(MATERIALS[long.material].wear.moss).toBeGreaterThan(0);
    expect(plants(mossy)).toBeGreaterThan(0);

    const bare = empty();
    const granite = { ...long, material: "frost-granite" as const };
    expect(MATERIALS["frost-granite"].wear.moss).toBe(0);
    place(bare, ruinedWall, granite, asIs(ruinedWall), seededRandom("wall"), LIGHT);
    expect(plants(bare)).toBe(0);
    expect(bare.floor.length).toBeGreaterThan(0);
  });
});

describe("composition", () => {
  it("is deterministic: the same scene composes to the same paints", () => {
    const [a, b] = [compose(scene()), compose(scene())];
    expect(a.planes).toEqual(b.planes);
    expect(a.cell(3, 4)).toEqual(b.cell(3, 4));
  });

  it("has a component for every decor kind env2 draws", () => {
    expect([...DECOR_COMPONENTS.keys()].sort()).toEqual([...ENV2_DECOR].sort());
  });
});

describe("the simulation", () => {
  it("imports nothing from the environment's art (§9)", () => {
    const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../../../..");
    const source = path.join(root, "packages/game-core/src");
    const files = readdirSync(source, { recursive: true, encoding: "utf8" }).filter((file) =>
      file.endsWith(".ts"),
    );
    expect(files.length).toBeGreaterThan(0);
    for (const file of files) {
      expect(readFileSync(path.join(source, file), "utf8"), file).not.toMatch(
        /from "[^"]*(render\/environment|apps\/web)[^"]*"/,
      );
    }
  });
});
