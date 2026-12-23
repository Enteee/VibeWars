import {
  MINIMAL_GW_INSPIRED_PVP_V1 as RULESET,
  MatchSimulation,
  type Vec2,
} from "@vibewars/game-core";
import { ELEVATION_STEP, type MapData } from "@vibewars/game-maps/schema";
import { mapSimulationFields } from "@vibewars/game-maps/match-fields";
import type Phaser from "phaser";
import { describe, expect, it, vi } from "vitest";

import {
  FLAT_STRUCTURE,
  type ArenaSnapshot,
  type MapStructure,
  type RenderableWall,
} from "./arena-snapshot.js";
import type { BakedDecor } from "./arena-scene.js";
import { standingDraw, type Occluder } from "./layer-surfaces.js";
import { OVERHANG_FADED_ALPHA, type OverhangBody, type OverhangCover } from "./overhang-art.js";
import { recordingGraphics, type RecordingGraphics } from "./recording-graphics.js";
import { characterBand, renderOrder, type RenderItem } from "./render-order.js";
import type { Environment2 } from "./environment/env2.js";
import type { EnvironmentLayer } from "./environment/environment-layer.js";
import { DECK_TILES } from "./texture-pack/materials.js";
import { coversOutline, hiddenSpots, type GateBody, type PaintedFill } from "./visibility-gate.js";

// Phaser probes for a browser when it loads: the scene needs a base class,
// and the triangulation its shapes are filled by.
vi.mock("phaser", async () => {
  const { createRequire } = await import("node:module");
  const path = await import("node:path");
  const require = createRequire(import.meta.url);
  // Phaser's own earcut, which its package does not export by name.
  const Earcut = require(
    path.join(path.dirname(require.resolve("phaser/package.json")), "src/geom/polygon/Earcut.js"),
  ) as (points: readonly number[]) => number[];
  class Vector2 {
    public x: number;
    public y: number;
    constructor(x: number, y: number) {
      this.x = x;
      this.y = y;
    }
  }
  /** The ground quad (#4309) paints in a shader, nothing a Graphics records. */
  class Shader {
    setOrigin(): this {
      return this;
    }
  }
  return {
    default: {
      Scene: Object,
      // The static cull asks whether a cover is a Graphics (#4310): here, any object is.
      GameObjects: { Shader, Graphics: Object },
      BlendModes: { ADD: 1, MULTIPLY: 2 },
      Geom: { Polygon: { Earcut } },
      Math: { Vector2 },
      // The convex fill node (#5244) extends one.
      Renderer: { WebGL: { RenderNodes: { FillPath: Object } } },
    },
  };
});

const { ArenaScene, outsideTriangles, paintDecor } = await import("./arena-scene.js");
const { gateWalls, toRenderableWall } = await import("../match-view.js");
const { ARENA_MAPS } = await import("../net/loaded-maps.test-support.js");
const { breakableDescriptors, gateDescriptor, mapStructure, wallDescriptor } =
  await import("../net/maps.js");
const { TRAINING_MAPS } = await import("../training/maps.js");
const { drawsStair, drawsWall, ENV2_DECOR } =
  await import("./environment/composition/map-interpretation.js");

/** The grid the sweep stands a body on, in world units (#3251). */
const STEP = 8;
const RADIUS = RULESET.collision.playerRadius;

/**
 * Maps whose geometry hides a body, each until its issue is fixed. A
 * listed map that no longer hides one fails as a stale entry, so this
 * only shrinks.
 */
const KNOWN_HIDDEN: readonly { readonly mapId: string; readonly issue: number }[] = [];

/** The scene's private parts the gate drives and reads. */
interface GatedScene {
  snapshot: ArenaSnapshot;
  arena: { width: number; height: number };
  mapGraphics: RecordingGraphics | undefined;
  ground: unknown;
  add: unknown;
  make: unknown;
  textures: unknown;
  occluders: readonly Occluder[];
  structurePainter: {
    coversDrawn: readonly { cover: OverhangCover; graphics: RecordingGraphics }[];
    structureAt(item: RenderItem): RecordingGraphics;
  };
  drawnActors: readonly OverhangBody[];
  reducedMotion: boolean;
  fadeOverhangs(dt: number): void;
  drawMap(): void;
  setEnvironment(env2: Environment2): void;
  bakeDecor(depth: number, entries: readonly BakedDecor[]): readonly unknown[];
}

/** `map` drawn by the scene's own map drawing: every fill it painted, and its occluders. */
function paint(
  map: Pick<MapData, "width" | "height">,
  structure: MapStructure,
  walls: readonly RenderableWall[],
): { fills: PaintedFill[]; occluders: readonly Occluder[]; scene: GatedScene } {
  const scene = new ArenaScene() as unknown as GatedScene;
  const made: RecordingGraphics[] = [];
  const graphics = (): RecordingGraphics => {
    const g = recordingGraphics();
    made.push(g);
    return g;
  };
  scene.add = new Proxy(
    { graphics },
    { get: (_object, key) => (key === "graphics" ? graphics : () => recordingGraphics()) },
  );
  // The grain's stencil shapes mask, they paint nothing: not recorded.
  scene.make = { graphics: () => recordingGraphics() };
  // The land outside a map's outline is a texture, under the floor: none is made.
  scene.textures = { exists: () => true };
  // env2 draws its ground, walls and stairs as baked tiles, not Graphics fills: not recorded (#5206).
  scene.setEnvironment({
    layer: () =>
      ({
        setTint: () => undefined,
        fadeTunnel: () => undefined,
        destroy: () => undefined,
      }) as unknown as EnvironmentLayer,
    drawsStair,
    drawsWall,
    decor: ENV2_DECOR,
  });
  // Still decor is baked into a texture (#4017): recorded as a graphics at its depth would paint it.
  scene.bakeDecor = (depth, entries) => {
    const g = graphics().setDepth(depth);
    g.what = "decor";
    for (const { commands, tint, lift } of entries) {
      paintDecor(g as unknown as Phaser.GameObjects.Graphics, commands, tint, lift);
    }
    return [];
  };
  scene.arena = { width: map.width, height: map.height };
  scene.snapshot = { ...scene.snapshot, walls, structure, breakables: [], lifts: [] };
  // The baked stone (#4309, #4310) the scene's own walls and decks are laid in.
  scene.ground = {
    mapId: "",
    top: { key: "", scale: 1 },
    face: { key: "", scale: 1 },
    paving: { key: "", scale: 1 },
    decks: Object.fromEntries(DECK_TILES.map((tile) => [tile, { key: "", scale: 1 }])),
  };
  scene.mapGraphics = graphics().setDepth(renderOrder({ kind: "terrain" }));
  const painter = scene.structurePainter;
  const structureAt = painter.structureAt.bind(painter);
  painter.structureAt = (item) => {
    const g = structureAt(item);
    g.what = JSON.stringify(item);
    return g;
  };
  scene.drawMap();
  const covers = new Map(painter.coversDrawn.map(({ cover, graphics: g }) => [g, cover]));
  return {
    fills: made.flatMap((g) =>
      g.fills.map(({ polygon }) => ({
        polygon,
        depth: g.depth,
        what: g.what || (covers.has(g) ? "cover" : "map"),
        fadesOver: covers.get(g) ?? null,
      })),
    ),
    occluders: scene.occluders,
    scene,
  };
}

/** Every point a body may stand on `map`, per layer, on the grid, where it draws. */
function standingBodies(map: MapData, structure: MapStructure): GateBody[] {
  const sim = new MatchSimulation({
    seed: "visibility-gate",
    ruleset: RULESET,
    teamCount: map.teams,
    ...mapSimulationFields(map, map.teams),
    participants: [],
  });
  const bodies: GateBody[] = [];
  for (let layer = 0; layer < sim.layerCount; layer += 1) {
    for (let y = STEP / 2; y < map.height; y += STEP) {
      for (let x = STEP / 2; x < map.width; x += STEP) {
        const point: Vec2 = { x, y };
        if (!sim.standable(point, layer)) {
          continue;
        }
        // On a map of one layer a body draws where it stands, as `liftActors` has it.
        const drawn =
          structure.layerCount === 1
            ? { lift: 0, layer }
            : standingDraw(structure, [], point, layer, RADIUS);
        bodies.push({
          stands: { x, y, layer },
          x,
          y: y - drawn.lift,
          r: RADIUS,
          layer: drawn.layer,
          depth: renderOrder({
            kind: "character",
            band: characterBand(drawn.layer),
            part: "body",
          }),
        });
      }
    }
  }
  return bodies;
}

/** A deck of layer 1 over 100..200 × 100..200, as painted and as it hides, on a map whose ground is 0. */
const DECK_OUTLINE: readonly Vec2[] = [
  { x: 100, y: 100 },
  { x: 200, y: 100 },
  { x: 200, y: 200 },
  { x: 100, y: 200 },
];
const DECK_FILL: PaintedFill = {
  polygon: DECK_OUTLINE,
  depth: renderOrder({ kind: "deck", deckLayer: 1 }),
  what: "deck 1",
  fadesOver: null,
};
const DECK_OCCLUDER: Occluder = {
  outline: DECK_OUTLINE,
  left: 100,
  top: 100,
  right: 200,
  bottom: 200,
  lowLift: 0,
  highLift: 0,
  hidesThrough: 0,
  exempt: null,
  tunnel: null,
};

/** A body standing at (150, 150) on `layer` of a two-layer map. */
function bodyOn(layer: number): GateBody {
  return {
    stands: { x: 150, y: 150, layer },
    x: 150,
    y: 150,
    r: RADIUS,
    layer,
    depth: renderOrder({ kind: "character", band: characterBand(layer), part: "body" }),
  };
}

describe("hiddenSpots (#3251)", () => {
  it("finds no body under a deck that is an occluder: its outline shows", () => {
    expect(
      hiddenSpots({ fills: [DECK_FILL], occluders: [DECK_OCCLUDER], bodies: [bodyOn(0)] }),
    ).toEqual([]);
  });

  it("finds the body under a deck painted with no occluder, and names the deck", () => {
    const spots = hiddenSpots({ fills: [DECK_FILL], occluders: [], bodies: [bodyOn(0)] });
    expect(spots.map(({ fill, uncovered }) => [fill.what, uncovered.length])).toEqual([
      ["deck 1", 48],
    ]);
  });

  it("finds a body under a fill painted over the hidden outline itself", () => {
    const over = { ...DECK_FILL, depth: renderOrder({ kind: "hidden-outline" }), what: "over" };
    expect(coversOutline(over)).toBe(true);
    expect(coversOutline(DECK_FILL)).toBe(false);
    const spots = hiddenSpots({ fills: [over], occluders: [DECK_OCCLUDER], bodies: [bodyOn(0)] });
    expect(spots.map(({ fill }) => fill.what)).toEqual(["over"]);
  });

  it("finds no body on the deck's own layer: it draws over the deck", () => {
    expect(hiddenSpots({ fills: [DECK_FILL], occluders: [], bodies: [bodyOn(1)] })).toEqual([]);
  });
});

describe("overhangs (#3293)", () => {
  /** An awning of layer 1 over the deck's square, on a map whose ground is 0. */
  const AWNING: OverhangCover = { layer: 1, outline: DECK_OUTLINE, top: ELEVATION_STEP };
  const AWNING_FILL: PaintedFill = {
    polygon: DECK_OUTLINE,
    depth: renderOrder({ kind: "overhang", layer: 1 }),
    what: "cover",
    fadesOver: AWNING,
  };

  it("counts an overhang over a body as see-through, as it fades, with no occluder", () => {
    expect(hiddenSpots({ fills: [AWNING_FILL], occluders: [], bodies: [bodyOn(0)] })).toEqual([]);
  });

  it("would find the body were the same fill never faded", () => {
    const solid = { ...AWNING_FILL, fadesOver: null };
    expect(hiddenSpots({ fills: [solid], occluders: [], bodies: [bodyOn(0)] })).toHaveLength(1);
  });

  it("counts the roof as faded over a body north of it whose ring runs under it (#4772)", () => {
    // The roof drawn a layer up; the body's centre 10 north of it, its ring under it.
    const drawn = DECK_OUTLINE.map(({ x, y }) => ({ x, y: y - ELEVATION_STEP }));
    const roof = { ...AWNING_FILL, polygon: drawn };
    const y = 100 - ELEVATION_STEP - 10;
    const north = { ...bodyOn(0), stands: { x: 150, y, layer: 0 }, y };
    expect(hiddenSpots({ fills: [roof], occluders: [], bodies: [north] })).toEqual([]);
    const solid = { ...roof, fadesOver: null };
    expect(hiddenSpots({ fills: [solid], occluders: [], bodies: [north] })).toHaveLength(1);
  });

  it("draws an awning the scene fades to at most 0.35 over a body under it", () => {
    const structure: MapStructure = {
      ...FLAT_STRUCTURE,
      layerCount: 2,
      biome: "desert",
      overhangs: [
        {
          id: "awning",
          layer: 1,
          footprint: { kind: "rect", x: 100, y: 100, width: 100, height: 100 },
          look: "awning",
        },
      ],
    };
    const { fills, occluders, scene } = paint({ width: 400, height: 400 }, structure, []);
    const awning = fills.filter(({ fadesOver }) => fadesOver !== null);
    expect(awning.length).toBeGreaterThan(0);
    expect(awning.every(({ depth }) => depth > bodyOn(0).depth)).toBe(true);
    expect(hiddenSpots({ fills, occluders, bodies: [bodyOn(0)] })).toEqual([]);
    const [drawn] = scene.structurePainter.coversDrawn;
    scene.reducedMotion = true;
    scene.drawnActors = [];
    scene.fadeOverhangs(1 / 60);
    expect(drawn?.graphics.alpha).toBe(1);
    scene.drawnActors = [{ id: "under", position: { x: 150, y: 150 }, layer: 0, radius: 14 }];
    scene.fadeOverhangs(1 / 60);
    expect(drawn?.graphics.alpha).toBeLessThanOrEqual(OVERHANG_FADED_ALPHA);
  });
});

describe("recordingGraphics (#3251)", () => {
  it("takes a call it does not know as a chaining no-op", () => {
    const g = recordingGraphics();
    const lineStyle: unknown = Reflect.get(g, "lineStyle");
    expect(typeof lineStyle === "function" && lineStyle(2, 0xffffff, 1)).toBe(g);
  });

  it("throws on a fill it does not record, so the gate never passes blind", () => {
    const g = recordingGraphics();
    for (const fill of ["fill", "fillSomethingNew"]) {
      expect(() => Reflect.get(g, fill), fill).toThrow(fill);
    }
  });

  it("records every fill it does know", () => {
    const g = recordingGraphics();
    g.fillStyle(0xffffff, 0.5).fillRect(0, 0, 10, 10).fillCircle(0, 0, 5);
    // A wall face's shade (#4310): as solid as its least solid corner.
    g.fillGradientStyle(0, 0, 0, 0, 1, 1, 0.25, 1).fillTriangle(0, 0, 10, 0, 0, 10);
    expect(g.fills.map(({ alpha }) => alpha)).toEqual([0.5, 0.5, 0.25]);
  });
});

describe("the visibility gate's sweep (#3251)", () => {
  const maps = [...ARENA_MAPS, ...TRAINING_MAPS.values()];
  it.each(maps.map((map) => [map.id, map] as const))(
    "%s hides no body",
    { timeout: 60_000 },
    (_id, map) => {
      const { structure, wallLayers, gateLayers, gateLooks } = mapStructure(map.id);
      const walls = gateWalls(
        map.gates.map(gateDescriptor),
        gateLayers,
        gateLooks,
        map.walls.map((wall, at) => toRenderableWall(wallDescriptor(wall), wallLayers[at] ?? 0)),
        [],
        breakableDescriptors(map),
      )([], []).walls;
      const { fills, occluders } = paint(map, structure, walls);
      const overOutline = fills
        .filter(coversOutline)
        .map(({ what, depth }) => `${what} at ${String(depth)}`);
      const bodies = standingBodies(map, structure);
      const spots = hiddenSpots({ fills, occluders, bodies });
      const report = spots
        .slice(0, 20)
        .map(
          ({ body, fill, uncovered }) =>
            `layer ${String(body.stands.layer)} (${String(body.stands.x)}, ${String(body.stands.y)}) under ${fill.what} at ${String(fill.depth)}: ${uncovered.map((p) => `(${p.x.toFixed(0)}, ${p.y.toFixed(0)})`).join(" ")}`,
        );
      const known = KNOWN_HIDDEN.find((entry) => entry.mapId === map.id);
      if (known === undefined) {
        expect({ overOutline, spots: spots.length, report }).toEqual({
          overOutline: [],
          spots: 0,
          report: [],
        });
      } else {
        expect(
          spots.length,
          `${map.id} hides no body now: drop its KNOWN_HIDDEN entry (#${String(known.issue)})`,
        ).toBeGreaterThan(0);
      }
    },
  );
});

describe("outsideTriangles (#3484)", () => {
  const area = ([a, b, c]: readonly [Vec2, Vec2, Vec2]): number =>
    Math.abs((b.x - a.x) * (c.y - a.y) - (c.x - a.x) * (b.y - a.y)) / 2;
  const notch = [
    { x: 100, y: 100 },
    { x: 900, y: 100 },
    { x: 900, y: 500 },
    { x: 500, y: 300 },
    { x: 100, y: 500 },
  ];

  it.each([
    ["clockwise", notch],
    ["counter-clockwise", [...notch].reverse()],
  ])("covers the rectangle less a %s outline, and nothing inside it", (_winding, outline) => {
    const triangles = outsideTriangles(outline, 1000, 600);
    const sum = triangles.reduce((total, triangle) => total + area(triangle), 0);
    // The notch: 800 by 400, less the triangle cut out of its bottom edge.
    expect(sum).toBeCloseTo(1000 * 600 - (800 * 400 - (800 * 200) / 2));
    for (const [a, b, c] of triangles) {
      const middle = { x: (a.x + b.x + c.x) / 3, y: (a.y + b.y + c.y) / 3 };
      const inside =
        middle.x > 100 &&
        middle.x < 900 &&
        middle.y > 100 &&
        middle.y < 500 &&
        middle.y < 300 + (200 * Math.abs(middle.x - 500)) / 400;
      expect(inside).toBe(false);
    }
  });
});
