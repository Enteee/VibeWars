import type { CombatMessage } from "@vibewars/game-session";
import { afterEach, describe, expect, it, vi } from "vitest";

import { ARENA_ATLAS_JSON, ARENA_ATLAS_SVG } from "./arena-atlas.js";
import type { Box } from "./graphics-cull.js";
import type * as SkillSignatures from "./skill-signatures.js";
import type { StructureHost } from "./structure-painter.js";

// Phaser probes for a browser when it loads: the scene and the ground quad only need base classes.
vi.mock("phaser", () => ({
  default: {
    Scene: Object,
    GameObjects: { Shader: Object },
    TintModes: { MULTIPLY: 0, FILL: 1 },
    BlendModes: { MULTIPLY: 2 },
    // The convex fill node (#5244) extends one.
    Renderer: { WebGL: { RenderNodes: { FillPath: Object } } },
    Math: {
      Vector2: class {
        readonly x: number;
        readonly y: number;
        constructor(x: number, y: number) {
          this.x = x;
          this.y = y;
        }
      },
    },
  },
}));

/** A view that holds every zone, so drawZones culls none of them (#5267). */
const EVERYWHERE: Box = { left: -1e6, top: -1e6, right: 1e6, bottom: 1e6 };

/**
 * Each import of env2's chunk, and the maps it was asked for (#4933); it knows no `NO_MAP`.
 * Of two loads that overlap, vitest gives the second the real env2: it cannot mock
 * one module for two imports at once. That one needs the maps loaded below, so no
 * test here may reset the modules (#5969).
 */
const env2Chunk = vi.hoisted(() => ({ imports: 0, maps: [] as string[] }));
const NO_MAP = vi.hoisted(() => "no-such-map");
vi.mock("./environment/env2.js", () => {
  env2Chunk.imports += 1;
  return {
    mapEnvironment2: (mapId: string) => {
      env2Chunk.maps.push(mapId);
      if (mapId === NO_MAP) {
        throw new Error(`env2: no map ${mapId}`);
      }
      return { decor: new Set(), mapId };
    },
  };
});

/**
 * The worker's ground bakes (#5040): a stone bake fails at once, as with
 * no worker, unless a test hands one out; and each stone taken into textures.
 */
const groundBakes = vi.hoisted(() => ({
  stone: (_request: { mapId: string }): Promise<unknown> => Promise.reject(new Error("no worker")),
  zones: (): Promise<unknown> => Promise.resolve({ kind: "zones", zones: [] }),
  textured: [] as string[],
}));
vi.mock("./texture-pack/ground-bake.js", async (original) => ({
  ...(await original<object>()),
  groundBaker: () => ({
    stone: (request: { mapId: string }) => groundBakes.stone(request),
    zones: () => groundBakes.zones(),
  }),
}));
vi.mock("./texture-pack/ground-textures.js", async (original) => ({
  ...(await original<object>()),
  groundTextures: (_textures: unknown, bake: { mapId: string }) => {
    groundBakes.textured.push(bake.mapId);
    return { mapId: bake.mapId };
  },
}));
/** The look every skill has while a test sets one, in place of its own. */
const signature = vi.hoisted(() => ({ look: undefined as object | undefined }));
vi.mock("./skill-signatures.js", async (original) => {
  const actual = await original<typeof SkillSignatures>();
  return {
    ...actual,
    signatureOf: (skillId: string) => signature.look ?? actual.signatureOf(skillId),
  };
});

const { ArenaScene, DIAGRAM_RING_SCALE, MAX_QUEUED_EFFECTS, drawDiagramRing, drawRing } =
  await import("./arena-scene.js");
// Loaded once here, not in the tunnel tests: the first import is most of
// their time (#3672).
await import("../net/loaded-maps.test-support.js");
const { mapStructure } = await import("../net/maps.js");
const { FLAT_STRUCTURE } = await import("./arena-snapshot.js");
const { ZONE_LOOK } = await import("./zone-look.js");
const { splitZones } = await import("./cover-pieces.js");
const { signatureOf } = await import("./skill-signatures.js");
const { StructurePainter } = await import("./structure-painter.js");

/** A scene with `fields` put on it, and `painted` on its structure painter. */
function sceneWith(fields: object, painted: object): InstanceType<typeof ArenaScene> {
  const scene = Object.assign(new ArenaScene(), fields);
  Object.assign((scene as unknown as { structurePainter: object }).structurePainter, painted);
  return scene;
}

describe("ArenaScene preload (#1671)", () => {
  it("queues the icon sheet and its map, and nothing else, whatever the catalog", () => {
    const queued: string[] = [];
    const load = {
      svg: (_key: string, url: string) => queued.push(url),
      json: (_key: string, url: string) => queued.push(url),
      image: (_key: string, url: string) => queued.push(url),
    };
    ArenaScene.prototype.preload.call(Object.assign(Object.create(ArenaScene.prototype), { load }));
    expect(queued).toEqual([`/${ARENA_ATLAS_SVG}`, `/${ARENA_ATLAS_JSON}`]);
  });
});

/** A Graphics that writes down each stroke it is asked for. */
function strokeLog(): { g: Parameters<typeof drawRing>[0]; log: string[] } {
  const log: string[] = [];
  const g = {
    lineStyle: (width: number, colour: number, alpha: number) =>
      log.push(`line ${String(width)} ${colour.toString(16)} ${String(alpha)}`),
    strokeCircle: (x: number, y: number, radius: number) =>
      log.push(`circle ${String(x)},${String(y)} r${String(radius)}`),
    beginPath: () => undefined,
    arc: (x: number, y: number, radius: number) =>
      log.push(`arc ${String(x)},${String(y)} r${String(radius)}`),
    strokePath: () => undefined,
  };
  return { g: g as unknown as Parameters<typeof drawRing>[0], log };
}

describe("the hover ring (#2831, #3716)", () => {
  it("draws the pointer's ring as it always has: radius 12, a 1.5 line, eight dashes on the ground", () => {
    const solid = strokeLog();
    drawRing(solid.g, 10, 20, false, 1);
    expect(solid.log).toEqual(["line 1.5 d7dee8 0.8", "circle 10,20 r12"]);
    const dashed = strokeLog();
    drawRing(dashed.g, 10, 20, true, 1);
    expect(dashed.log).toEqual(["line 1.5 d7dee8 0.8", ...Array(8).fill("arc 10,20 r12")]);
  });

  it("draws a diagram's fixed ring larger, over a dark under-stroke twice as wide", () => {
    const { g, log } = strokeLog();
    drawDiagramRing(g, { x: 5, y: 6, dashed: true });
    const radius = 12 * DIAGRAM_RING_SCALE;
    const line = 1.5 * DIAGRAM_RING_SCALE;
    expect(log).toEqual([
      `line ${String(2 * line)} 0 0.5`,
      ...Array(8).fill(`arc 5,6 r${String(radius)}`),
      `line ${String(line)} d7dee8 0.8`,
      ...Array(8).fill(`arc 5,6 r${String(radius)}`),
    ]);
  });
});

describe("the target's marks (#1151, #4413)", () => {
  const foe = { id: "foe", team: "enemy" as const, dead: false, radius: 14 };

  it("rings your target, and not the frame after Esc's clear lands", () => {
    const scene = Object.assign(new ArenaScene(), {
      snapshot: { targetId: "foe" },
    }) as unknown as {
      snapshot: { targetId: string | undefined };
      drawTargetRing(g: unknown, actor: unknown): void;
    };
    const actor = { ...foe, position: { x: 10, y: 20 } };
    const targeted = strokeLog();
    scene.drawTargetRing(targeted.g, actor);
    expect(targeted.log).toEqual(["line 2 ffd866 1", "circle 10,20 r23"]);
    scene.snapshot = { targetId: undefined };
    const cleared = strokeLog();
    scene.drawTargetRing(cleared.g, actor);
    expect(cleared.log).toEqual([]);
  });

  it("outlines your off-screen target's edge marker, and not once cleared", () => {
    const strokes: number[] = [];
    const g = {
      clear: () => undefined,
      fillStyle: () => undefined,
      fillPoints: () => undefined,
      lineStyle: (_width: number, colour: number) => strokes.push(colour),
      strokePoints: () => undefined,
    };
    const scene = Object.assign(new ArenaScene(), {
      markerGraphics: g,
      view: { x: 0, y: 0, zoom: 1 },
      scale: { width: 400, height: 300 },
      cover: { top: 0, bottom: 0, keepOut: [] },
      drawnActors: [{ ...foe, position: { x: 5_000, y: 0 } }],
      snapshot: { targetId: "foe", stand: undefined, altar: undefined, capturePoints: [] },
    }) as unknown as { snapshot: { targetId: string | undefined }; updateEdgeMarkers(): void };
    scene.updateEdgeMarkers();
    expect(strokes).toEqual([0xffd866]);
    scene.snapshot = { ...scene.snapshot, targetId: undefined };
    strokes.length = 0;
    scene.updateEdgeMarkers();
    expect(strokes).toHaveLength(1);
    expect(strokes).not.toContain(0xffd866);
  });
});

describe("ArenaScene shutdown (#3087)", () => {
  it("forgets every lever, so the next match's first sight of one throws nothing", () => {
    const scene = new ArenaScene() as unknown as {
      readonly leverFlips: Map<string, { readonly up: boolean; readonly at: number | undefined }>;
      shutdown(): void;
    };
    scene.leverFlips.set("side-room-lever", { up: false, at: 12 });
    scene.shutdown();
    expect(scene.leverFlips.size).toBe(0);
  });
});

describe("ArenaScene tunnel cutaway (#3272)", () => {
  it("shows no tunnel's outline without Alt or the below hold, even to a body inside (#4402)", () => {
    const { structure } = mapStructure("arena-long-hall");
    const fading = (alpha: number): { alpha: number; setAlpha(alpha: number): unknown } => ({
      alpha,
      setAlpha(next: number) {
        this.alpha = next;
        return this;
      },
    });
    const covers = structure.tunnels.map(() => ({
      ground: fading(1),
      seam: { ...fading(1), visible: true },
    }));
    const self = { team: "self", position: { x: 1620, y: 1450 }, layer: structure.ground - 1 };
    let altHeld = false;
    let heldBelow = false;
    const scene = sceneWith(
      {
        snapshot: { structure, actors: [self] },
        alt: { held: () => altHeld, dispose: () => undefined },
        heldBelow: () => heldBelow,
        reducedMotion: true,
      },
      { tunnelCovers: new Map(covers.map((cover, at) => [at, cover])) },
    ) as unknown as { cutAwayTunnels(dt: number): void };
    const seams = (): [number, boolean][] => covers.map(({ seam }) => [seam.alpha, seam.visible]);

    expect(structure.tunnels.length).toBeGreaterThan(1);
    scene.cutAwayTunnels(0.016);
    expect(seams()).toEqual(covers.map(() => [0, false]));

    altHeld = true;
    scene.cutAwayTunnels(0.016);
    expect(seams()).toEqual(covers.map(() => [1, true]));

    altHeld = false;
    heldBelow = true;
    scene.cutAwayTunnels(0.016);
    expect(seams()).toEqual(covers.map(() => [1, true]));
  });

  it("fades the water over the viewer's tunnel with its cover, and no other water (#3350)", () => {
    const { structure } = mapStructure("arena-long-hall");
    const fading = (): { alpha: number; setAlpha(alpha: number): unknown } => ({
      alpha: 1,
      setAlpha(alpha: number) {
        this.alpha = alpha;
        return this;
      },
    });
    const cover = { ground: fading(), seam: fading() };
    const otherCover = { ground: fading(), seam: fading() };
    const over = { ripples: fading() };
    const overOther = { ripples: fading() };
    const outside = fading();
    const self = { team: "self", position: { x: 1620, y: 1450 }, layer: structure.ground - 1 };
    const scene = sceneWith(
      {
        snapshot: { structure, actors: [self] },
        waterOverTunnels: new Map([
          [0, over],
          [1, overOther],
        ]),
        reducedMotion: true,
      },
      {
        tunnelCovers: new Map([
          [0, cover],
          [1, otherCover],
        ]),
        structureGraphics: new Map([["water", outside]]),
      },
    ) as unknown as { cutAwayTunnels(dt: number): void };

    scene.cutAwayTunnels(0.016);
    expect(cover.ground.alpha).toBeLessThan(1);
    expect(over.ripples.alpha).toBe(cover.ground.alpha);
    expect(overOther.ripples.alpha).toBe(1);
    expect(outside.alpha).toBe(1);

    self.layer = structure.ground;
    scene.cutAwayTunnels(0.016);
    expect(over.ripples.alpha).toBe(1);
  });

  it("fades the zone marks over the viewer's tunnel with its cover, and no others (#5068)", () => {
    const { structure } = mapStructure("ember-pits");
    const fading = (): { alpha: number; setAlpha(alpha: number): unknown } => ({
      alpha: 1,
      setAlpha(alpha: number) {
        this.alpha = alpha;
        return this;
      },
    });
    const cover = { ground: fading(), seam: fading() };
    const over = fading();
    const outside = fading();
    const self = { team: "self", position: { x: 2250, y: 1460 }, layer: structure.ground - 1 };
    const scene = sceneWith(
      {
        snapshot: { structure, actors: [self] },
        zonesOverTunnels: new Map([[0, new Map([[structure.ground, over]])]]),
        zoneGraphics: new Map([[structure.ground, outside]]),
        reducedMotion: true,
      },
      { tunnelCovers: new Map([[0, cover]]) },
    ) as unknown as { cutAwayTunnels(dt: number): void };

    scene.cutAwayTunnels(0.016);
    expect(cover.ground.alpha).toBeLessThan(1);
    expect(over.alpha).toBe(cover.ground.alpha);
    expect(outside.alpha).toBe(1);

    self.position = { x: 2250, y: 1300 };
    self.layer = structure.ground;
    scene.cutAwayTunnels(0.016);
    expect(over.alpha).toBe(1);
    expect(outside.alpha).toBe(1);
  });

  it("draws the zone ground over a tunnel at its cover's alpha, the rest whole (#5068)", () => {
    const { structure } = mapStructure("ember-pits");
    const chain = (): object =>
      new Proxy({}, { get: (_target, name) => (name === "then" ? undefined : () => chain()) });
    const image = (): {
      alpha: number;
      setPosition(): unknown;
      setAlpha(alpha: number): unknown;
    } => ({
      alpha: 1,
      setPosition() {
        return this;
      },
      setAlpha(alpha: number) {
        this.alpha = alpha;
        return this;
      },
    });
    const [rest, overTube] = [image(), image()];
    const lava = structure.zones.findIndex((zone) => zone.kind === "molten");
    const grounds = structure.zones.map((_zone, index) => ({
      material: { bounds: { left: 0, top: 0, width: 1, height: 1 }, outline: [] },
      art: undefined,
      key: `zone-${String(index)}`,
      pieces:
        index === lava
          ? [
              { tunnel: undefined, image: rest, caustics: undefined },
              { tunnel: 0, image: overTube, caustics: undefined },
            ]
          : [{ tunnel: undefined, image: image(), caustics: undefined }],
    }));
    const cover = { ground: { alpha: 0.3 } };
    const scene = sceneWith(
      {
        snapshot: { structure, actors: [], clock: 0 },
        zoneGrounds: { ...structure, grounds, shores: [] },
        zoneGraphics: new Map([[structure.ground, chain()]]),
        zonesOverTunnels: new Map([[0, new Map([[structure.ground, chain()]])]]),
        add: { graphics: chain },
        now: 0,
        reducedMotion: true,
      },
      { tunnelCovers: new Map([[0, cover]]) },
    ) as unknown as { drawZones(view: Box): void };

    scene.drawZones(EVERYWHERE);
    expect(overTube.alpha).toBe(0.3);
    expect(rest.alpha).toBe(1);

    cover.ground.alpha = 1;
    scene.drawZones(EVERYWHERE);
    expect(overTube.alpha).toBe(1);
  });

  it("fades the decks over the viewer's tunnel with its cover, and no other deck (#3352)", () => {
    const { structure } = mapStructure("arena-long-hall");
    const fading = (): { alpha: number; setAlpha(alpha: number): unknown } => ({
      alpha: 1,
      setAlpha(alpha: number) {
        this.alpha = alpha;
        return this;
      },
    });
    const cover = { ground: fading(), seam: fading() };
    const otherCover = { ground: fading(), seam: fading() };
    const [top, side] = [fading(), fading()];
    const overOther = fading();
    const solid = fading();
    const self = { team: "self", position: { x: 1620, y: 1450 }, layer: structure.ground - 1 };
    const scene = sceneWith(
      { snapshot: { structure, actors: [self] }, reducedMotion: true },
      {
        tunnelCovers: new Map([
          [0, cover],
          [1, otherCover],
        ]),
        decksOverTunnels: new Map([
          [0, [top, side]],
          [1, [overOther]],
        ]),
        structureGraphics: new Map([["deck", solid]]),
      },
    ) as unknown as { cutAwayTunnels(dt: number): void };

    scene.cutAwayTunnels(0.016);
    expect(cover.ground.alpha).toBeLessThan(1);
    expect(top.alpha).toBe(cover.ground.alpha);
    expect(side.alpha).toBe(cover.ground.alpha);
    expect(overOther.alpha).toBe(1);
    expect(solid.alpha).toBe(1);

    self.layer = structure.ground;
    scene.cutAwayTunnels(0.016);
    expect(top.alpha).toBe(1);
    expect(side.alpha).toBe(1);
  });

  it("fades a wall and a breakable over the viewer's tunnel with its cover, and nothing else (#3418)", () => {
    const { structure } = mapStructure("arena-long-hall");
    const fading = (): { alpha: number; setAlpha(alpha: number): unknown } => ({
      alpha: 1,
      setAlpha(alpha: number) {
        this.alpha = alpha;
        return this;
      },
    });
    const cover = { ground: fading(), seam: fading() };
    const [wallOver, tunnelWall] = [fading(), fading()];
    const [iceOver, iceElsewhere] = [fading(), fading()];
    const style = (tunnels: readonly number[]) => ({ tunnels });
    const self = { team: "self", position: { x: 1620, y: 1450 }, layer: structure.ground - 1 };
    const scene = sceneWith(
      {
        snapshot: { structure, actors: [self] },
        breakableDrawings: new Map([
          ["ice-wall", { graphics: iceOver }],
          ["far-wall", { graphics: iceElsewhere }],
        ]),
        breakableStyle: {
          walls: new Map([
            ["ice-wall", style([0])],
            ["far-wall", style([])],
          ]),
        },
        reducedMotion: true,
      },
      {
        tunnelCovers: new Map([[0, cover]]),
        wallsOverTunnels: new Map([[0, [wallOver]]]),
        structureGraphics: new Map([["wall", tunnelWall]]),
      },
    ) as unknown as { cutAwayTunnels(dt: number): void };

    scene.cutAwayTunnels(0.016);
    expect(cover.ground.alpha).toBeLessThan(1);
    expect(wallOver.alpha).toBe(cover.ground.alpha);
    expect(iceOver.alpha).toBe(cover.ground.alpha);
    expect(tunnelWall.alpha).toBe(1);
    expect(iceElsewhere.alpha).toBe(1);

    self.layer = structure.ground;
    scene.cutAwayTunnels(0.016);
    expect(wallOver.alpha).toBe(1);
    expect(iceOver.alpha).toBe(1);
  });

  it("fades the wall over a tunnel, not its cover, while Alt shows its outline from outside (#4544)", () => {
    // Any map with a tunnel: the walls over it are the scene's to say (#4586).
    const { structure } = mapStructure("arena-long-hall");
    const fading = (): { alpha: number; setAlpha(alpha: number): unknown } => ({
      alpha: 1,
      setAlpha(alpha: number) {
        this.alpha = alpha;
        return this;
      },
    });
    const cover = { ground: fading(), seam: { ...fading(), visible: false } };
    const [box, stone, deck] = [fading(), fading(), fading()];
    const self = { team: "self", position: { x: 2400, y: 600 }, layer: structure.ground };
    let altHeld = false;
    const scene = sceneWith(
      {
        snapshot: { structure, actors: [self] },
        alt: { held: () => altHeld, dispose: () => undefined },
        heldBelow: () => false,
        reducedMotion: true,
      },
      {
        tunnelCovers: new Map([[0, cover]]),
        wallsOverTunnels: new Map([[0, [box]]]),
        wallTexturesOverTunnels: new Map([[0, [stone]]]),
        decksOverTunnels: new Map([[0, [deck]]]),
      },
    ) as unknown as { cutAwayTunnels(dt: number): void };

    expect(structure.tunnels.length).toBeGreaterThan(0);
    scene.cutAwayTunnels(0.016);
    expect([box.alpha, stone.alpha]).toEqual([1, 1]);

    altHeld = true;
    scene.cutAwayTunnels(0.016);
    expect(box.alpha).toBeLessThan(1);
    expect(stone.alpha).toBe(box.alpha);
    // Alt shows the tunnel's shape, never what is in it.
    expect([cover.ground.alpha, deck.alpha]).toEqual([1, 1]);

    altHeld = false;
    scene.cutAwayTunnels(0.016);
    expect([box.alpha, stone.alpha]).toEqual([1, 1]);
  });

  it("leaves every cover piece of an arena map whole under Alt: no wall is over its tunnels (#4544)", () => {
    const { structure } = mapStructure("arena-long-hall");
    const fading = (): { alpha: number; setAlpha(alpha: number): unknown } => ({
      alpha: 1,
      setAlpha(alpha: number) {
        this.alpha = alpha;
        return this;
      },
    });
    const covers = structure.tunnels.map(() => ({
      ground: fading(),
      seam: { ...fading(), visible: false },
    }));
    const decks = structure.tunnels.map(() => fading());
    const self = { team: "self", position: { x: 2400, y: 600 }, layer: structure.ground };
    const scene = sceneWith(
      {
        snapshot: { structure, actors: [self] },
        alt: { held: () => true, dispose: () => undefined },
        heldBelow: () => false,
        reducedMotion: true,
      },
      {
        tunnelCovers: new Map(covers.map((cover, at) => [at, cover])),
        decksOverTunnels: new Map(decks.map((deck, at) => [at, [deck]])),
      },
    ) as unknown as { cutAwayTunnels(dt: number): void };

    scene.cutAwayTunnels(0.016);
    expect(covers.every(({ seam }) => seam.alpha === 1)).toBe(true);
    expect([...covers.map(({ ground }) => ground), ...decks].map(({ alpha }) => alpha)).toEqual([
      ...covers.map(() => 1),
      ...decks.map(() => 1),
    ]);
  });

  it("gives a walked-under top over the viewer's tunnel the lower of its two fades (#3352)", async () => {
    const { OVERHANG_FADED_ALPHA } = await import("./overhang-art.js");
    const { structure } = mapStructure("arena-long-hall");
    const fading = (): { alpha: number; setAlpha(alpha: number): unknown } => ({
      alpha: 1,
      setAlpha(alpha: number) {
        this.alpha = alpha;
        return this;
      },
    });
    const cover = { ground: fading(), seam: fading() };
    const arch = fading();
    const self = {
      id: "me",
      team: "self",
      position: { x: 1620, y: 1450 },
      layer: structure.ground - 1,
    };
    const scene = sceneWith(
      { snapshot: { structure, actors: [self] }, drawnActors: [self], reducedMotion: true },
      {
        tunnelCovers: new Map([[0, cover]]),
        coversDrawn: [
          {
            cover: {
              layer: structure.ground + 1,
              outline: [
                { x: 1570, y: 1400 },
                { x: 1670, y: 1400 },
                { x: 1670, y: 1500 },
                { x: 1570, y: 1500 },
              ],
              top: 40,
            },
            graphics: arch,
            tunnel: 0,
            overhang: 1,
          },
        ],
      },
    ) as unknown as {
      cutAwayTunnels(dt: number): void;
      fadeOverhangs(dt: number): void;
    };

    // In the tunnel, under the arch: the cut-away is the lower.
    scene.cutAwayTunnels(0.016);
    scene.fadeOverhangs(0.016);
    expect(cover.ground.alpha).toBeLessThan(OVERHANG_FADED_ALPHA);
    expect(arch.alpha).toBe(cover.ground.alpha);

    // Out of the tunnel, still under the arch: the overhang's fade is.
    self.layer = structure.ground;
    scene.cutAwayTunnels(0.016);
    scene.fadeOverhangs(0.016);
    expect(arch.alpha).toBe(OVERHANG_FADED_ALPHA);

    self.position = { x: 2400, y: 600 };
    scene.cutAwayTunnels(0.016);
    scene.fadeOverhangs(0.016);
    expect(arch.alpha).toBe(1);
  });
});

describe("ArenaScene wall tops and faces (#3808, #4310)", () => {
  /** A scene whose factories write down the sprites they make. */
  const painterLog = (): { painter: Draws; sprites: string[]; stencils: number[] } => {
    const sprites: string[] = [];
    const stencils: number[] = [];
    const chain = (): object =>
      new Proxy({}, { get: (_target, name) => (name === "then" ? undefined : () => chain()) });
    const tile = (key: string) => ({ key, scale: 128 });
    const host = {
      scene: {
        make: { graphics: chain },
        add: {
          graphics: chain,
          tileSprite: (_x: number, _y: number, _w: number, _h: number, key: string) => {
            sprites.push(key);
            return chain();
          },
          stencil: (
            _x: number,
            _y: number,
            _c: unknown,
            options: { stencilClearValue: number },
          ) => {
            stencils.push(options.stencilClearValue);
            return chain();
          },
        },
      },
      arena: () => ({ width: 0, height: 0 }),
      snapshot: () => ({}),
      surface: () => ({ face: tile("ground-face"), top: tile("ground-top") }),
    };
    const painter = new StructurePainter(host as unknown as StructureHost);
    return { painter, sprites, stencils };
  };
  const square = [
    { x: 0, y: 0 },
    { x: 100, y: 0 },
    { x: 100, y: 100 },
  ];
  const layers = (group: number | undefined) =>
    new Map([
      [
        1,
        [
          {
            drawn: { group, textured: true, faces: [square], top: [square] },
            shades: [[0.5, 0.5, 1]],
            wall: { kind: "rect", x: 0, y: 0, width: 100, height: 100 },
            top: 0,
            lit: { wallStroke: 0, wallLit: 0 },
          },
        ],
      ],
    ]);
  interface Draws {
    drawWallTextures(...args: unknown[]): void;
    readonly wallTextures: readonly unknown[];
    readonly wallTexturesOverTunnels: ReadonlyMap<number, readonly unknown[]>;
  }

  it("lays the face stone, then the top stone, each through a stencil shut round it", () => {
    const { painter, sprites, stencils } = painterLog();
    painter.drawWallTextures(layers(undefined), 1, undefined);
    expect(sprites).toEqual(["ground-face", "ground-top"]);
    // The box is shut first, and opened again after the tops.
    expect(stencils[0]).toBe(1);
    expect(stencils.at(-1)).toBe(0);
  });

  it("puts the stone of a wall over a tunnel with that tunnel, to fade with its cover", () => {
    const { painter, stencils } = painterLog();
    painter.drawWallTextures(layers(7), 1, undefined);
    expect(painter.wallTexturesOverTunnels.get(7)).toHaveLength(2);
    // Only the stencils stay with the map's own textures.
    expect(painter.wallTextures).toHaveLength(stencils.length);
  });
});

describe("ArenaScene figures over the map (#4323)", () => {
  it("draws a figure whose feet a wall covers as a team-colour silhouette, and one in front in full", async () => {
    const { teamColour } = await import("./arena-snapshot.js");
    const { occludersOf, WALL_HEIGHT } = await import("./layer-surfaces.js");
    const wall = { kind: "rect" as const, layer: 0, x: 150, y: 400, width: 100, height: 40 };
    const structure = { ...FLAT_STRUCTURE, layerCount: 2 };
    const figure = () => {
      const image = {
        alpha: 1,
        texture: { key: "stack" },
        frame: { name: "f" },
        setAlpha(alpha: number) {
          image.alpha = alpha;
          return image;
        },
        setFlipX: () => image,
        setOrigin: () => image,
        setDisplaySize: () => image,
        setPosition: () => image,
        setDepth: () => image,
        tint: 0xffffff,
        tintMode: 0,
        setTint(tint: number) {
          image.tint = tint;
          return image;
        },
        setTintMode(mode: number) {
          image.tintMode = mode;
          return image;
        },
        setVisible: () => image,
      };
      return image;
    };
    const actor = (id: string, y: number) => ({
      id,
      team: "enemy" as const,
      layer: 0,
      radius: 14,
      position: { x: 200, y },
    });
    const behind = actor("behind", 400 - WALL_HEIGHT / 2);
    const front = actor("front", 460);
    const frame = { name: "f", radius: 14, width: 40, height: 60, feetX: 20, feetY: 55 };
    const images = new Map([
      ["behind", figure()],
      ["front", figure()],
    ]);
    const scene = Object.assign(new ArenaScene(), {
      arena: { width: 800, height: 800 },
      stackTexture: "stack",
      occluders: occludersOf([wall], structure),
      bodyFigures: images,
      drawnActors: [behind, front],
      figures: [behind, front].map((each) => ({
        actor: each,
        frame,
        texture: "stack",
        band: 0,
        rise: 0,
        alpha: 1,
      })),
      bodyTint: () => undefined,
    }) as unknown as { updateBodyFigures(): void };

    scene.updateBodyFigures();
    expect(images.get("behind")).toMatchObject({
      alpha: 0.8,
      tintMode: 1,
      tint: teamColour("enemy"),
    });
    expect(images.get("front")).toMatchObject({ alpha: 1, tintMode: 0, tint: 0xffffff });
  });
});

describe("ArenaScene warmup in steps (#4318)", () => {
  /** A scene in steps whose map work only records what ran, its schedule held by the test. */
  const warmingScene = () => {
    const ran: string[] = [];
    const tasks: (() => void)[] = [];
    const record = (unit: string) => (): void => {
      ran.push(unit);
    };
    const scene = sceneWith(
      {
        snapshot: { structure: { ...FLAT_STRUCTURE, layerCount: 2 }, walls: [], actors: [] },
        arena: { width: 400, height: 400 },
        schedule: (task: () => void) => tasks.push(task),
        activeLighting: () => undefined,
        zoneGroundsOf: record("zone grounds"),
        drawMap: record("map"),
        lightingPass: {
          destroy: () => undefined,
          showInSteps: (...args: unknown[]) => {
            const schedule = args[6] as (task: () => void) => void;
            return new Promise<void>((resolve) => {
              schedule(() => {
                ran.push("lighting");
                resolve();
              });
            });
          },
        },
      },
      { drawOutside: record("outside") },
    ) as unknown as {
      readonly warm: boolean;
      setWarmup(warmup: "now" | "steps"): void;
      warmedUp(): Promise<void>;
      warmUpInSteps(): void;
      markRosterBaked(): void;
      endWarmup(): void;
      shutdown(): void;
    };
    scene.setWarmup("steps");
    let warm = false;
    void scene.warmedUp().then(() => {
      warm = true;
    });
    /** Runs every task held, the promises between them settled. */
    const drain = async (): Promise<void> => {
      for (let i = 0; i < 50; i += 1) {
        await new Promise<void>((resolve) => {
          setTimeout(resolve, 0);
        });
        tasks.shift()?.();
      }
    };
    return { scene, ran, tasks, drain, warm: () => warm };
  };

  it("makes each texture, then the lighting, then the map, one a task, draws then, and is warm after the roster", async () => {
    const { scene, ran, tasks, drain, warm } = warmingScene();
    scene.warmUpInSteps();
    expect(ran).toEqual([]);
    tasks.shift()?.();
    expect(ran).toEqual(["outside"]);
    tasks.shift()?.();
    expect(ran).toEqual(["outside", "zone grounds"]);
    expect(scene.warm).toBe(false);
    await drain();
    expect(ran).toEqual(["outside", "zone grounds", "lighting", "map"]);
    // The fight draws, its bodies discs, while the roster still bakes.
    expect(scene.warm).toBe(true);
    expect(warm()).toBe(false);
    scene.markRosterBaked();
    await drain();
    expect(warm()).toBe(true);
  });

  it("paints nothing more once the scene shuts down mid-steps", async () => {
    const { scene, ran, tasks, drain, warm } = warmingScene();
    scene.warmUpInSteps();
    tasks.shift()?.();
    scene.shutdown();
    scene.markRosterBaked();
    await drain();
    expect(ran).toEqual(["outside"]);
    expect(warm()).toBe(false);
  });

  it("is warm at once after a lost context, its steps left doing nothing", async () => {
    const { scene, ran, tasks, drain, warm } = warmingScene();
    scene.warmUpInSteps();
    tasks.shift()?.();
    scene.endWarmup();
    await drain();
    expect(warm()).toBe(true);
    expect(ran).toEqual(["outside"]);
  });
});

describe("ArenaScene zones before their materials (#4311)", () => {
  /** A Graphics that records each call by name and its arguments. */
  const recording = () => {
    const calls: { name: string; args: unknown[] }[] = [];
    const graphics: object = new Proxy(
      {},
      {
        get:
          (_, name) =>
          (...args: unknown[]) => {
            calls.push({ name: String(name), args });
            return graphics;
          },
      },
    );
    return { calls, graphics };
  };

  it("fills every zone flat in its own colour while it has no baked ground, in pieces when split by a tunnel (#5068)", () => {
    const { structure } = mapStructure("ember-pits");
    expect(structure.zones.length).toBeGreaterThan(0);
    const { calls, graphics } = recording();
    const filled: unknown[] = [];
    const scene = sceneWith(
      {
        snapshot: { structure, clock: 0 },
        add: { graphics: () => graphics },
        now: 0,
        reducedMotion: true,
        zoneGroundsOf: () => structure.zones.map(() => undefined),
      },
      {
        fillShape: (_: unknown, shape: unknown) => filled.push(shape),
        strokeShape: () => undefined,
      },
    ) as unknown as { drawZones(view: Box): void };

    scene.drawZones(EVERYWHERE);
    const fills = calls.filter((call) => call.name === "fillStyle").map((call) => call.args[0]);
    const split = splitZones(structure);
    expect(split.some((pieces) => pieces.length > 1)).toBe(true);
    for (const [index, zone] of structure.zones.entries()) {
      expect(fills).toContain(ZONE_LOOK[zone.kind].fill);
      const pieces = split[index] ?? [];
      if (pieces.length <= 1) {
        expect(filled).toContain(zone.area);
      }
      for (const { outline } of pieces.length <= 1
        ? []
        : pieces.filter(({ outline }) => outline.length >= 3)) {
        expect(filled).toContainEqual({ kind: "polygon", points: outline });
      }
    }
  });
});

describe("ArenaScene lifts before their state (#4380)", () => {
  it("draws each lift's platform at rest at its foot while the snapshot has no lifts", async () => {
    const { liftFrame } = await import("./lift-art.js");
    const { arenaPalette } = await import("./arena-palette.js");
    const { structure } = mapStructure("elonian-plateau");
    const palette = arenaPalette(structure);
    const frames = structure.transitions
      .filter((transition) => transition.lift !== null)
      .map((transition) => ({
        frame: liftFrame(structure, transition, 1, palette),
        upperLayer: Math.max(transition.from, transition.to),
      }));
    expect(frames).toHaveLength(3);
    const planks: number[] = [];
    let fill = -1;
    const graphics: object = new Proxy(
      {},
      {
        get: (_, name) =>
          name === "fillStyle"
            ? (colour: number) => {
                fill = colour;
                return graphics;
              }
            : name === "fillRect"
              ? (_x: number, y: number) => {
                  if (fill === palette.rampTop) {
                    planks.push(y);
                  }
                  return graphics;
                }
              : () => graphics,
      },
    );
    const scene = Object.assign(new ArenaScene(), {
      snapshot: { lifts: [], structure },
      liftFrames: frames,
      add: { graphics: () => graphics },
    }) as unknown as { drawLifts(): void };

    scene.drawLifts();
    expect(planks).toEqual(frames.map(({ frame }) => frame.top - frame.foot));
  });
});

describe("the cape layer (#4312)", () => {
  /** A scene whose atlas names each cape frame by its state, the body's cape trailing a run. */
  async function caped(reducedMotion: boolean) {
    const { newCapeMotion, stepCapeMotion } = await import("./cape-motion.js");
    const motion = newCapeMotion();
    for (let i = 0; i < 60; i += 1) {
      stepCapeMotion(motion, 1 / 60, { x: 0, y: 0, r: 14, vx: 180, vy: 0, wind: 0 });
    }
    const actor = { id: "a", team: "self", cosmetics: {}, cape: {} };
    const scene = Object.assign(new ArenaScene(), {
      reducedMotion,
      capes: new Map([["a", { motion, x: 0, y: 0 }]]),
      stackAtlas: { capeFrame: (_look: unknown, _bucket: number, state: string) => ({ state }) },
    }) as unknown as {
      figureCape(
        actor: unknown,
        heading: number,
      ): { frame: unknown; draw: { state: string; angle: number; scaleY: number } } | undefined;
    };
    // Heading 0 faces +x, the way it ran.
    return scene.figureCape(actor, 0);
  }

  it("hangs still under reduced motion, at angle 0, and trails a run otherwise", async () => {
    const still = await caped(true);
    expect(still?.frame).toEqual({ state: "hang" });
    expect(still?.draw).toEqual({ state: "hang", angle: 0, scaleY: 1 });
    expect((await caped(false))?.draw.state).toBe("trail");
  });
});

describe("a ground left mid-bake (#5040)", () => {
  interface Loading {
    ground: { mapId: string } | undefined;
    loadGround(request: { mapId: string; zones: [] }): Promise<number>;
    shutdown(): void;
  }
  /** A stone bake each test resolves itself, in the order it likes. */
  const deferredStones = () => {
    const pending = new Map<string, () => void>();
    groundBakes.stone = ({ mapId }) =>
      new Promise((resolve) => {
        pending.set(mapId, () => {
          resolve({ kind: "stone", mapId, ms: 1 });
        });
      });
    return (mapId: string): void => {
      pending.get(mapId)?.();
    };
  };
  const original = groundBakes.stone;
  afterEach(() => {
    groundBakes.stone = original;
    groundBakes.textured = [];
    vi.restoreAllMocks();
  });

  it("resolves, logs nothing and takes no textures when the scene stops before the stone is in", async () => {
    const bake = deferredStones();
    const errors = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const scene = new ArenaScene() as unknown as Loading;
    const loading = scene.loadGround({ mapId: "hall-of-heroes-king", zones: [] });
    scene.shutdown();
    bake("hall-of-heroes-king");
    await expect(loading).resolves.toBe(1);
    expect(groundBakes.textured).toEqual([]);
    expect(scene.ground).toBeUndefined();
    expect(errors).not.toHaveBeenCalled();
  });

  it("keeps the last of two overlapping loads' ground, whichever stone comes in first", async () => {
    for (const order of [
      ["hall-of-heroes-relic", "hall-of-heroes-king"],
      ["hall-of-heroes-king", "hall-of-heroes-relic"],
    ]) {
      const bake = deferredStones();
      const scene = new ArenaScene() as unknown as Loading;
      const first = scene.loadGround({ mapId: "hall-of-heroes-relic", zones: [] });
      const second = scene.loadGround({ mapId: "hall-of-heroes-king", zones: [] });
      order.forEach(bake);
      await Promise.all([first, second]);
      expect(scene.ground?.mapId).toBe("hall-of-heroes-king");
    }
  });

  it("still rejects a stone that fails to bake on a live scene", async () => {
    const scene = new ArenaScene() as unknown as Loading;
    await expect(scene.loadGround({ mapId: "hall-of-heroes-king", zones: [] })).rejects.toThrow(
      "no worker",
    );
  });
});

describe("ArenaScene env2 per map (#4932, #4933)", () => {
  const loading = () =>
    new ArenaScene() as unknown as {
      env2: { mapId: string } | undefined;
      environment: { viewBaked(): boolean } | undefined;
      loadGround(request: { mapId: string; zones: [] }): Promise<number>;
      mapInView(): boolean;
      mapShown(): boolean;
      showMapUnbaked(): void;
      setEnvironment(env2: undefined): void;
    };
  /** Loads map `mapId`: the worker's stone bake is not these tests', only the renderer it takes. */
  const load = async (scene: ReturnType<typeof loading>, mapId: string): Promise<void> => {
    await scene.loadGround({ mapId, zones: [] }).catch(() => undefined);
  };

  it("draws a map with env2, the previous map's never", async () => {
    const scene = loading();
    env2Chunk.maps.length = 0;
    await load(scene, "jungle-ruins");
    // Its env2 builds while the stone bakes, which here fails at once.
    await vi.waitFor(() => {
      expect(scene.env2?.mapId).toBe("jungle-ruins");
    });
    expect(env2Chunk.maps).toEqual(["jungle-ruins"]);
    // Its chunk is the session's one import, whichever map took it first.
    expect(env2Chunk.imports).toBe(1);
    // Not the previous map's env2, even before the next map's stone is in.
    void load(scene, "hall-of-heroes-king");
    expect(scene.env2).toBeUndefined();
  });

  it("fails the load of a map env2 has none for, its stone baked or not, never drawing it blank (#5233)", async () => {
    const original = groundBakes.stone;
    groundBakes.stone = ({ mapId }) => Promise.resolve({ kind: "stone", mapId, ms: 1 });
    try {
      const scene = loading();
      await expect(scene.loadGround({ mapId: NO_MAP, zones: [] })).rejects.toThrow(
        `env2: no map ${NO_MAP}`,
      );
      expect(scene.env2).toBeUndefined();
      expect(groundBakes.textured).not.toContain(NO_MAP);
    } finally {
      groundBakes.stone = original;
    }
  });

  it("has a map in view at once before its env2 is loaded, then once its first view is baked", () => {
    const scene = loading();
    expect(scene.mapInView()).toBe(true);
    let baked = false;
    Object.assign(scene, {
      env2: { mapId: "jungle-ruins" },
      environment: { viewBaked: () => baked },
    });
    expect(scene.mapInView()).toBe(false);
    baked = true;
    expect(scene.mapInView()).toBe(true);
  });

  it("shows an env2 map unbaked once the countdown runs, until the next map", () => {
    const scene = loading();
    const unbaked = () => {
      Object.assign(scene, {
        env2: { mapId: "jungle-ruins" },
        environment: { viewBaked: () => false, destroy: () => undefined },
      });
    };
    unbaked();
    expect(scene.mapShown()).toBe(false);
    scene.showMapUnbaked();
    expect(scene.mapInView()).toBe(false);
    expect(scene.mapShown()).toBe(true);
    scene.setEnvironment(undefined);
    unbaked();
    expect(scene.mapShown()).toBe(false);
  });
});

describe("ArenaScene a Dervish not holding its scythe (#4919)", () => {
  const dervish = (weaponId: string, offhandId?: "shield" | "focus") => ({
    id: `dervish-${weaponId}`,
    team: "ally" as const,
    layer: 0,
    radius: 14,
    position: { x: 200, y: 200 },
    dead: false,
    creatureLook: undefined,
    profession: "dervish" as const,
    secondaryProfession: undefined,
    cape: undefined,
    cosmetics: {},
    formed: false,
    weaponId,
    offhandId,
    castProgress: undefined,
  });
  const HELD_FRAME = { name: "f", radius: 14, width: 10, height: 10, pivotX: 5, pivotY: 5 };
  /** A scene whose atlases record what they are asked for. */
  const holdingScene = (actors: readonly ReturnType<typeof dervish>[]) => {
    const asked: { readonly item: string }[] = [];
    const reaches: unknown[] = [];
    const keyed: unknown[] = [];
    const looks: unknown[] = [];
    const scene = Object.assign(new ArenaScene(), {
      snapshot: { actors },
      stackAtlas: {
        bake: (baked: Iterable<unknown>) => {
          looks.push(...baked);
          return Promise.resolve();
        },
        bakeLater: () => undefined,
      },
      heldAtlas: {
        frame: (look: { readonly item: string }) => {
          asked.push(look);
          return HELD_FRAME;
        },
        bakeNow: (baked: Iterable<{ readonly item: string }>) => asked.push(...baked),
        bakeReaches: (baked: Iterable<unknown>) => reaches.push(...baked),
        bakeKeys: (look: unknown) => keyed.push(look),
      },
    }) as unknown as {
      heldDraws: { readonly id: string; readonly x: number; readonly y: number }[];
      bakeRoster(): void;
      bakesWeapon(actor: unknown): boolean;
      stackLook(actor: unknown): { readonly armed: boolean };
      queueHeld(actor: unknown, heading: number, pose: "stand", dip: number): unknown;
    };
    return { scene, asked, reaches, keyed, looks };
  };

  it("holds a sword, a staff and a focus, or a wand and a shield apart from its figure, with no stacker arms", () => {
    // A staff is two-handed: its focus is carried, not drawn (#4348).
    for (const [actor, items] of [
      [dervish("sword"), ["sword"]],
      [dervish("staff", "focus"), ["staff"]],
      [dervish("wand", "shield"), ["wand", "shield"]],
    ] as const) {
      const { scene, asked } = holdingScene([actor]);
      expect(scene.bakesWeapon(actor)).toBe(false);
      expect(scene.stackLook(actor).armed).toBe(false);
      expect(() => scene.queueHeld(actor, 4, "stand", 0)).not.toThrow();
      expect(scene.heldDraws.some((draw) => draw.id.includes("#arm-"))).toBe(false);
      expect(scene.heldDraws.length).toBeGreaterThan(0);
      expect(new Set(asked.map((look) => look.item))).toEqual(new Set(items));
    }
  });

  it("holds a sword and shield, or a bow, at its definition's grips in all 16 headings", async () => {
    const { characterGrip } = await import("./character/atlas.js");
    const { DERVISH } = await import("./character/definitions/dervish.js");
    for (const actor of [dervish("sword", "shield"), dervish("longbow")]) {
      const { scene } = holdingScene([actor]);
      for (let bucket = 0; bucket < 16; bucket += 1) {
        scene.heldDraws = [];
        scene.queueHeld(actor, bucket, "stand", 0);
        const grips = (["r", "l"] as const).map((hand) =>
          characterGrip(DERVISH, bucket, "stand", hand),
        );
        expect(scene.heldDraws.length).toBe(actor.offhandId === undefined ? 1 : 2);
        for (const draw of scene.heldDraws) {
          const at = grips.some(
            (grip) =>
              Math.abs(draw.x - (200 + grip.dx * 14)) < 1e-9 &&
              Math.abs(draw.y - (200 + grip.dy * 14)) < 1e-9,
          );
          expect(at, `${actor.id} ${String(bucket)}`).toBe(true);
        }
      }
    }
  });

  it("bakes the roster's held items, and no arms, for it; its scythe only into its figure", () => {
    const scythe = dervish("scythe");
    const { scene, asked, reaches, keyed, looks } = holdingScene([
      dervish("sword"),
      dervish("staff", "focus"),
      scythe,
    ]);
    expect(scene.bakesWeapon(scythe)).toBe(true);
    expect(() => {
      scene.bakeRoster();
    }).not.toThrow();
    expect(asked.map((look) => look.item).sort()).toEqual(["focus", "staff", "sword"]);
    expect(reaches).toEqual([]);
    expect(keyed).toEqual([]);
    expect(
      looks.filter((look) => (look as { readonly armed?: boolean }).armed === true),
    ).toHaveLength(1);
  });
});

describe("the Signet's collar (#5556)", () => {
  it("springs under a binding spirit whose wind blows, once the frame has let it go", () => {
    const spirit = {
      id: "spirit",
      creatureLook: "binding-spirit",
      position: { x: 40, y: 60 },
      radius: 12,
      facing: 0,
      layer: 0,
    };
    const scene = Object.assign(new ArenaScene(), {
      drawnActors: [],
      spiritWinds: [{ seen: { id: "spirit" }, body: spirit, pile: 0, startedAt: 0 }],
      summonedGone: new Map(),
      signetCollars: [],
    }) as unknown as {
      signetCollars: { body: { at: { x: number; y: number }; tall: number } }[];
      addSignetConsumed(ids: readonly string[]): void;
    };
    scene.addSignetConsumed(["spirit", "nobody"]);
    expect(scene.signetCollars.map((collar) => collar.body)).toEqual([
      { at: { x: 40, y: 60 }, tall: 12, radius: 12, facing: { x: 1, y: 0 } },
    ]);
  });
});

describe("where a spent body stood (#5681)", () => {
  /** A scene with nothing drawn, `gone` spirits left at the last change, `winds` blowing and `risen` gone. */
  function spending(
    gone: readonly [string, number][],
    winds: readonly [string, number][],
    risen: readonly [string, number][] = [],
  ): { spentAt(id: string | undefined): { x: number; y: number } | undefined } {
    const seen = (id: string, x: number) => ({ id, position: { x, y: 60 } });
    return Object.assign(new ArenaScene(), {
      drawnActors: [],
      spiritGone: new Map(gone.map(([id, x]) => [id, seen(id, x)])),
      spiritWinds: winds.map(([id, x]) => ({ seen: seen(id, x), body: {}, pile: 0, startedAt: 0 })),
      summonedGone: new Map(risen.map(([id, x]) => [id, seen(id, x)])),
    });
  }

  it("finds a binding spirit that left at the last change, by its id", () => {
    expect(spending([["spirit", 40]], []).spentAt("spirit")).toEqual({ x: 40, y: 60 });
  });

  it("finds one whose wind still blows, by its id", () => {
    expect(
      spending(
        [],
        [
          ["other", 10],
          ["spirit", 70],
        ],
      ).spentAt("spirit"),
    ).toEqual({ x: 70, y: 60 });
  });

  it("finds a minion among the risen gone first", () => {
    expect(spending([["minion", 40]], [], [["minion", 90]]).spentAt("minion")).toEqual({
      x: 90,
      y: 60,
    });
  });

  it("finds nothing for an id in none, or no id", () => {
    const scene = spending([["spirit", 40]], [["spirit", 40]]);
    expect(scene.spentAt("nobody")).toBeUndefined();
    expect(scene.spentAt(undefined)).toBeUndefined();
  });
});

describe("whether a struck body is a summoned one (#6035)", () => {
  /** What Banishing Strike's one hit reads, its `look` drawn still or `gone` with the last snapshot change. */
  function summoned(look: string | undefined, gone: boolean): object[] | undefined {
    const body = {
      id: "foe",
      creatureLook: look,
      position: { x: 40, y: 60 },
      radius: 12,
      facing: 0,
      layer: 0,
      dead: false,
      statuses: [],
    };
    const me = { ...body, id: "me", creatureLook: undefined };
    const scene = new ArenaScene() as unknown as {
      snapshot: object;
      drawnActors: object[];
      signatureStrikes: object[];
      observeRisen(): void;
      addSignatureStrike(strike: object): void;
      strikeFrame(live: object | undefined): { readonly hits: object[] } | undefined;
    };
    for (const actors of [[me, body], gone ? [me] : [me, body]]) {
      scene.snapshot = { actors };
      scene.drawnActors = actors;
      scene.observeRisen();
    }
    scene.addSignatureStrike({
      skillId: "dervish.banishing-strike",
      casterId: "me",
      hits: [{ id: "foe", applied: [] }],
      fallen: [],
    });
    return scene.strikeFrame(scene.signatureStrikes[0])?.hits;
  }

  it.each(["bone-minion", "nature-spirit", "binding-spirit"])(
    "is so for a %s drawn, and for one the strike killed that has left",
    (look) => {
      expect(summoned(look, false)).toMatchObject([{ summoned: true, dead: false }]);
      expect(summoned(look, true)).toMatchObject([
        { summoned: true, dead: true, at: { x: 40, y: 60 } },
      ]);
    },
  );

  it("is not so for a player or a beast", () => {
    expect(summoned(undefined, false)).toMatchObject([{ summoned: false }]);
    expect(summoned("beast", false)).toMatchObject([{ summoned: false }]);
  });
});

describe("whose death a payoff is for (#6116)", () => {
  /** The `source` Reaper's Mark's payoff draws from, its message read before the snapshot of the deaths is drawn. */
  function source(...died: readonly string[]): object | undefined {
    const body = (id: string, x: number, worn: readonly string[], dead = false) => ({
      id,
      position: { x, y: 60 },
      radius: 12,
      facing: 0,
      layer: 0,
      dead,
      statuses: worn.map((status) => ({ id: status })),
    });
    const scene = new ArenaScene() as unknown as {
      snapshot: object;
      drawnActors: object[];
      signatureStrikes: object[];
      observeRisen(): void;
      addSignatureStrike(strike: object): void;
      strikeFrame(live: object | undefined): { readonly source: object | undefined } | undefined;
    };
    const draw = (actors: object[]): void => {
      scene.snapshot = { actors };
      scene.drawnActors = actors;
      scene.observeRisen();
    };
    const alive = [
      body("me", 0, []),
      body("a", 40, ["reapers-mark"]),
      body("b", 80, ["reapers-mark"]),
      body("c", 120, []),
    ];
    draw(alive);
    draw(alive);
    scene.addSignatureStrike({
      skillId: "necromancer.reapers-mark",
      casterId: "me",
      energy: true,
      hits: [],
      fallen: [],
    });
    draw(
      alive.map(({ id, position, statuses }) =>
        died.includes(id)
          ? body(id, position.x, [], true)
          : body(
              id,
              position.x,
              statuses.map((status) => status.id),
            ),
      ),
    );
    return scene.strikeFrame(scene.signatureStrikes[0])?.source;
  }

  it("is the one body that wore the mark before and is dead now", () => {
    expect(source("a")).toEqual({ x: 40, y: 60 });
    expect(source("b", "c")).toEqual({ x: 80, y: 60 });
  });

  it("is nobody's when two wearers died at once, or none did", () => {
    expect(source("a", "b")).toBeUndefined();
    expect(source("c")).toBeUndefined();
  });
});

describe("whether a signet's caster had a word for it (#5990)", () => {
  const SIGNET = "paragon.signet-of-aggression";
  /** A caster wearing `worn`, whose use of `skillId` ended `ended` at `at`, asked at 10 s. */
  function hadWord(worn: readonly string[], ended?: string, at = 10, skillId = SIGNET): boolean {
    const scene = Object.assign(new ArenaScene(), {
      clock: { read: () => 10 },
    }) as unknown as {
      spentEnds: { add(message: object, clock: number): void };
      hadWord(caster: object, skillId: string): boolean;
    };
    if (ended !== undefined) {
      const events = [{ kind: "status-expired", targetId: "me", statusId: ended }];
      scene.spentEnds.add({ cause: "skill", skillId, events }, at);
    }
    return scene.hadWord({ id: "me", statuses: worn.map((id) => ({ id })) }, SIGNET);
  }

  it("is so under a shout or a chant, not under an echo or nothing", () => {
    expect(hadWord(["burning-shield", "song-of-power"])).toBe(true);
    expect(hadWord(["the-power-is-yours"])).toBe(true);
    expect(hadWord(["mending-refrain"])).toBe(false);
    expect(hadWord([])).toBe(false);
  });

  it("is so when its own use just ended the word, not another's, nor one spent as the cast began", () => {
    expect(hadWord([], "song-of-power")).toBe(true);
    // A word for the next skill: its end is logged under its own.
    expect(hadWord([], "lyric-of-zeal", 10, "paragon.lyric-of-zeal")).toBe(true);
    expect(hadWord([], "song-of-power", 10, "paragon.remedy-signet")).toBe(false);
    expect(hadWord([], "mending-refrain")).toBe(false);
    expect(hadWord([], "song-of-concentration", 9)).toBe(false);
  });
});

const { CANE, INK } = await import("./steel-rituals.js");

describe("the ground rituals' standing and ends (#5607)", () => {
  /** A painter keeping the fill colour of each shape it draws. */
  function painted(): { readonly colours: number[] } & Record<string, unknown> {
    const colours: number[] = [];
    let fill = -1;
    const shape = (): void => {
      colours.push(fill);
    };
    return {
      colours,
      fillStyle: (colour: number) => {
        fill = colour;
      },
      lineStyle: (_width: number, colour: number) => {
        fill = colour;
      },
      fillCircle: shape,
      strokeCircle: shape,
      fillPoints: shape,
      strokePoints: shape,
      fillTriangle: shape,
      lineBetween: shape,
    };
  }

  const body = (id: string, at: Record<string, unknown> = {}): Record<string, unknown> => ({
    id,
    creatureLook: "nature-spirit",
    creatureSkillId: "ranger.brambles",
    position: { x: 40, y: 60 },
    radius: 12.5,
    facing: 0,
    layer: 2,
    dead: false,
    knockedDown: false,
    ...at,
  });

  interface RitualScene {
    drawRituals(air: unknown, view: Box): void;
    addSpiritDeaths(ids: readonly string[]): void;
    ritualEnds: { killed: boolean; layer: number }[];
    spiritLinks: unknown[];
  }

  /** A scene holding `drawnActors`, every layer's ground the one recorded painter. */
  function ritualScene(drawnActors: readonly Record<string, unknown>[]): {
    ground: ReturnType<typeof painted>;
    layers: number[];
    scene: RitualScene;
  } {
    const ground = painted();
    const layers: number[] = [];
    const scene = Object.assign(new ArenaScene(), {
      drawnActors,
      now: 10,
      reducedMotion: false,
      spiritSeen: undefined,
      spiritGone: new Map(),
      spiritBodies: new Map(),
      spiritArrivals: new Map(),
      spiritLinks: [],
      ritualEnds: [],
      spiritSeed: 0,
      signatureGroundOf: (layer: number) => {
        layers.push(layer);
        return ground;
      },
    }) as unknown as RitualScene;
    return { ground, layers, scene };
  }

  it("draws a planted ritual's patch on its layer's ground and its token in the air", () => {
    const { ground, layers, scene } = ritualScene([body("stag")]);
    const air = painted();
    scene.drawRituals(air, EVERYWHERE);
    expect(layers).toEqual([2]);
    expect(ground.colours).toContain(CANE);
    expect(ground.colours).not.toContain(INK);
    expect(air.colours).toContain(INK);
  });

  it("draws nothing new for a nature spirit whose skill has no spirit body, nor a binding one", () => {
    const { ground, scene } = ritualScene([
      body("salve", { creatureSkillId: "ranger.troll-unguent" }),
      body("ghost", { creatureLook: "binding-spirit", creatureSkillId: "ritualist.shelter" }),
      body("gone", { dead: true }),
    ]);
    const air = painted();
    scene.drawRituals(air, EVERYWHERE);
    expect(ground.colours).toEqual([]);
    expect(air.colours).toEqual([]);
  });

  it("gives a killed nature spirit its killed end, and a binding one its snapped links", () => {
    const { scene } = ritualScene([
      body("stag"),
      body("ghost", { creatureLook: "binding-spirit", creatureSkillId: "ritualist.shelter" }),
    ]);
    scene.addSpiritDeaths(["stag", "ghost"]);
    expect(scene.ritualEnds.map((end) => [end.killed, end.layer])).toEqual([[true, 2]]);
    expect(scene.spiritLinks).toHaveLength(1);
  });
});

const { ASH, IRON_LIT, SPIRIT_CORE } = await import("./spirit-vocab.js");

describe("the leech's hook on a spirit (#5604)", () => {
  /** A painter keeping the fill colour of each shape it draws. */
  function painted(): { readonly colours: number[] } & Record<string, unknown> {
    const colours: number[] = [];
    let fill = -1;
    const shape = (): void => {
      colours.push(fill);
    };
    return {
      colours,
      fillStyle: (colour: number) => {
        fill = colour;
      },
      lineStyle: () => undefined,
      fillCircle: shape,
      strokeCircle: shape,
      fillPoints: shape,
      strokePoints: shape,
      fillTriangle: shape,
      lineBetween: shape,
    };
  }

  const spirit = (statuses: readonly Record<string, unknown>[]): Record<string, unknown> => ({
    id: "ghost",
    creatureLook: "binding-spirit",
    creatureSkillId: "ritualist.pain",
    position: { x: 40, y: 60 },
    radius: 12.5,
    facing: 0,
    layer: 0,
    dead: false,
    knockedDown: false,
    hexed: false,
    statuses,
  });

  function drawn(statuses: readonly Record<string, unknown>[]): number[] {
    const body = painted();
    const marks = painted();
    const scene = Object.assign(new ArenaScene(), {
      now: 10,
      reducedMotion: false,
      drawnActors: [],
      cameraView: () => EVERYWHERE,
    }) as unknown as {
      drawOnBody(band: unknown, actor: unknown, tip: undefined): void;
    };
    scene.drawOnBody({ body, marks }, spirit(statuses), undefined);
    return [...body.colours, ...marks.colours];
  }

  it("paints the hook on a binding spirit wearing spiritleech-aura, and nothing on one without", () => {
    const colours = drawn([{ id: "spiritleech-aura", endsAt: 27, durationSeconds: 17 }]);
    expect(colours).toContain(ASH);
    expect(colours.some((colour) => colour === IRON_LIT || colour === SPIRIT_CORE)).toBe(true);
    expect(drawn([])).toEqual([]);
  });
});

const { SPARK } = await import("./steel-vocab.js");

describe("a worn ward's own message (E2)", () => {
  /** The strokes' colours on a body wearing `worn` at 10.1 s, `skillId` fired by `caster` at 10 s. */
  function strokes(worn: readonly string[], skillId: string, caster = "her"): number[] {
    const colours: number[] = [];
    const nothing = (): void => undefined;
    const band = {
      fillStyle: nothing,
      fillCircle: nothing,
      lineStyle: (_width: number, colour: number) => {
        colours.push(colour);
      },
      strokePoints: nothing,
    };
    const scene = Object.assign(new ArenaScene(), {
      now: 10,
      reducedMotion: false,
      drawnActors: [],
      cameraView: () => EVERYWHERE,
    }) as unknown as {
      now: number;
      addFired(message: CombatMessage): void;
      drawOnBody(bands: unknown, actor: unknown, tip: undefined): void;
    };
    scene.addFired({
      casterSessionId: caster,
      cause: "skill",
      skillId,
      weaponId: "",
      attributeId: "",
      doubleStrike: false,
      events: [
        { kind: "status-applied", targetId: "foe", statusId: "bleeding", durationSeconds: 15 },
      ],
    });
    scene.now = 10.1;
    const actor = {
      id: "her",
      position: { x: 40, y: 60 },
      radius: 14,
      facing: 0,
      layer: 0,
      dead: false,
      knockedDown: false,
      hexed: false,
      statuses: worn.map((id) => ({ id, endsAt: 30, durationSeconds: 25 })),
    };
    scene.drawOnBody({ body: band, marks: band }, actor, undefined);
    return colours;
  }

  it("flares the hone of the skill that fired, on its own caster alone", () => {
    const worn = ["assassins-remedy", "sharpen-daggers"];
    const lit = (skillId: string, caster?: string): number =>
      strokes(worn, skillId, caster).filter((colour) => colour === SPARK).length;
    // The Remedy's edge and its nick, or the beaded edge alone.
    expect(lit("assassin.assassins-remedy")).toBe(2);
    expect(lit("assassin.sharpen-daggers")).toBe(1);
    expect(lit("assassin.dark-apostasy")).toBe(0);
    expect(lit("assassin.sharpen-daggers", "foe")).toBe(0);
  });
});

describe("when each status on a body was applied (#6091)", () => {
  it("fills every status worn, and none for one with no end or renewed while on", () => {
    const frames: SkillSignatures.OnBodyFrame[] = [];
    const art = signatureOf("dervish.arcane-zeal")?.onBody;
    if (art === undefined) {
      throw new Error("arcane-zeal has no worn look");
    }
    vi.spyOn(art, "paintUnder").mockImplementation((_painter, frame) => {
      frames.push(frame);
    });
    vi.spyOn(art, "paintOver").mockImplementation(() => undefined);
    const scene = Object.assign(new ArenaScene(), {
      now: 10,
      reducedMotion: false,
      drawnActors: [],
      cameraView: () => EVERYWHERE,
    }) as unknown as { drawOnBody(bands: unknown, actor: unknown, tip: undefined): void };
    const draw = (endsAt: number): void => {
      const statuses = [
        { id: "arcane-zeal", endsAt, durationSeconds: 25 },
        { id: "bleeding", endsAt: 20, durationSeconds: 15 },
        { id: "endless", endsAt: null, durationSeconds: null },
      ];
      const actor = {
        id: "her",
        position: { x: 40, y: 60 },
        radius: 14,
        facing: 0,
        layer: 0,
        dead: false,
        knockedDown: false,
        hexed: false,
        statuses,
      };
      scene.drawOnBody({ body: {}, marks: {} }, actor, undefined);
    };
    draw(30);
    draw(40);
    vi.restoreAllMocks();
    const starts = frames.map(({ wornStartedAt }) => Object.fromEntries(wornStartedAt));
    expect(starts).toEqual([
      { "arcane-zeal": 5, bleeding: 5, endless: null },
      { "arcane-zeal": null, bleeding: 5, endless: null },
    ]);
  });
});

describe("the passing effects of a hidden tab (#5814)", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  const flash = {
    id: 1,
    position: { x: 0, y: 0 },
    radius: 40,
    colour: 0xffffff,
    remainingSeconds: 1,
  };

  /** A scene that has drawn its first frame, and its clock, ms. */
  const drawnScene = () => {
    const clock = { ms: 10_000 };
    vi.spyOn(performance, "now").mockImplementation(() => clock.ms);
    const scene = new ArenaScene() as unknown as {
      areaFlashes: unknown[];
      beaconBolts: unknown[];
      favorDrops: unknown[];
      addAreaFlash(added: typeof flash): void;
      addBeaconBolt(bolt: object): void;
      addFavorDrops(drops: readonly object[]): void;
      update(time: number): void;
    };
    scene.update(clock.ms);
    const addAll = (count: number): void => {
      for (let i = 0; i < count; i += 1) {
        scene.addAreaFlash(flash);
        scene.addBeaconBolt({});
        scene.addFavorDrops([{}]);
      }
    };
    const queued = () => [
      scene.areaFlashes.length,
      scene.beaconBolts.length,
      scene.favorDrops.length,
    ];
    return { scene, clock, addAll, queued };
  };

  it("queues what lands between two frames, the oldest going past the cap", () => {
    const { clock, addAll, queued } = drawnScene();
    clock.ms += 50;
    addAll(3);
    expect(queued()).toEqual([3, 3, 3]);
    addAll(500);
    expect(queued()).toEqual([MAX_QUEUED_EFFECTS, MAX_QUEUED_EFFECTS, MAX_QUEUED_EFFECTS]);
  });

  it("queues nothing while no frame comes, and drops what was playing on the first one back", () => {
    const { scene, clock, addAll, queued } = drawnScene();
    addAll(2);
    clock.ms += 5000;
    addAll(500);
    expect(queued()).toEqual([2, 2, 2]);
    scene.update(clock.ms);
    expect(queued()).toEqual([0, 0, 0]);
    addAll(1);
    expect(queued()).toEqual([1, 1, 1]);
  });
});

describe("ArenaScene an attack skill's shot (#5472, #5756, #5932)", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    signature.look = undefined;
  });

  /** Draws one frame of a shot carrying `attackSkillId`, `art` added to its look; its images, which graphics each hook painted on, and its sprite's shadow. */
  function drawn(attackSkillId: string | undefined, art: { noSprite?: true } = {}): string[] {
    const calls: string[] = [];
    vi.stubGlobal("window", { matchMedia: () => ({ matches: false }) });
    signature.look = {
      projectile: {
        ...art,
        paintGround: () => undefined,
        paintAir: (painter: { name: string }) => calls.push(`air on ${painter.name}`),
        paintOver: (painter: { name: string }) => calls.push(`over on ${painter.name}`),
      },
    };
    const graphics = (name: string): unknown => ({ name, clear: () => undefined });
    const image: Record<string, unknown> = { scaleX: 1, x: 0, y: 0 };
    for (const set of ["setDepth", "setRotation", "setTint", "setAlpha", "setPosition"]) {
      image[set] = () => image;
    }
    const scene = Object.assign(new ArenaScene(), {
      clock: { read: () => 0.1 },
      shotTrails: graphics("trails"),
      shotCores: graphics("cores"),
      add: {
        image: () => {
          calls.push("image");
          return image;
        },
      },
      cameraView: () => EVERYWHERE,
      waterAt: () => undefined,
      bandOf: () => ({
        body: { lineStyle: () => undefined, lineBetween: () => calls.push("shadow") },
      }),
      snapshot: {
        structure: FLAT_STRUCTURE,
        lifts: [],
        projectiles: [
          {
            id: 1,
            skillId: undefined,
            attackSkillId,
            sprite: "spear",
            from: { x: 0, y: 0 },
            to: { x: 100, y: 0 },
            fromLayer: 0,
            toLayer: 0,
            launchedAt: 0,
            flightSeconds: 0.2,
            colour: 0,
            spell: false,
          },
        ],
      },
    }) as unknown as { updateProjectiles(now: number): void; drawShotShadows(now: number): void };
    scene.updateProjectiles(0);
    scene.drawShotShadows(0);
    return calls;
  }

  it("paints its look under the sprite and what sits on the head over it, once a frame", () => {
    expect(drawn("paragon.barbed-spear")).toEqual([
      "image",
      "image",
      "air on trails",
      "over on cores",
      "shadow",
    ]);
  });

  it("paints neither round a weapon's plain shot", () => {
    expect(drawn(undefined)).toEqual(["image", "image", "shadow"]);
  });

  it("creates no image and casts no shadow for a shot that flies without its sprite, a plain weapon's never one", () => {
    expect(drawn("paragon.spear-swipe", { noSprite: true })).toEqual(["air on trails"]);
    expect(drawn(undefined, { noSprite: true })).toEqual(["image", "image", "shadow"]);
  });
});

describe("ArenaScene.reset, as a replay's seek lands (#6134)", () => {
  /** What a jump in time leaves standing. A field that remembers the match goes in `reset`, not here. */
  const KEPT = new Set([
    // What the map and the page are, not the match.
    ...["ground", "zoneBakes", "zonesDone", "structurePainter", "drawnMap", "env2", "groundLoads"],
    ...["environment", "mapOccluders", "occluders", "bands", "decorMoving", "decorBaked"],
    ...["decorSheets", "staticCull", "liftFrames", "waterShapes", "waterSplitFrom", "zoneSplit"],
    ...["waterOverTunnels", "zonesOverTunnels", "atmosphereDrawn", "zoneGrounds", "zoneLit"],
    ...["breakableStyle", "props", "matchMap", "lightingPass", "vignette", "arena"],
    ...["alt", "cover", "screenVignette", "reducedMotion", "pace", "frameAt", "now", "view"],
    ...["figureFill", "groundDepth", "fixedMarkers", "creatureFigures", "characterDefinitions"],
    // What is baked, and how far the baking is.
    ...["stackAtlas", "stackTextures", "rosterBaking", "warmup", "warming", "warm", "rosterDone"],
    ...["inViewWaiters", "shownUnbaked", "warmupGeneration", "warmedUpDone", "bodyFigures"],
    ...["figures", "capeFigures", "heldAtlas", "heldTexture", "heldTextures", "signetsAdding"],
    // Drawn over every frame, from the snapshot alone.
    ...["groundGraphics", "groundIcons", "deckGroundGraphics", "deckGroundIcons", "mapGraphics"],
    ...["hiddenOutlines", "liftGraphics", "rippleGraphics", "cosmeticGraphics", "zoneGraphics"],
    ...["fogGraphics", "plumeGraphics", "shaftGraphics", "weatherGraphics", "markGraphics"],
    ...["signatureAir", "signatureGround", "barrierGraphics", "markerGraphics", "nameUnderline"],
    ...["eliteGlow", "goalGraphics", "gateTeamGraphics", "spawnBubbleGraphics", "propGraphics"],
    ...["shotTrails", "shotCores", "nameLabels", "nameBoxes", "nameTitles", "nameCosmetics"],
    ...["nameGlyphs", "nameSignets", "nameLeads", "bodyGlyphs", "heldImages", "heldDraws"],
    ...["castBadges", "viewerTunnels", "lastViewZoom"],
    // The next snapshot replaces the one, and sets the other.
    ...["snapshot", "clock"],
    // Which of several looks alike comes next.
    ...["strikeSeed", "minionBlowSeed", "particleSeed", "spiritSeed"],
    // Written before each read.
    ...["lightSample", "mote", "streak", "swirl", "wisp", "flameDisc", "glowRing", "domeLayer"],
    ...["corner", "nextCorner"],
  ]);

  const newScene = () => new ArenaScene() as unknown as Record<string, unknown> & { reset(): void };

  it("forgets every field that is not kept for a reason said here", () => {
    const scene = newScene();
    const fresh = newScene();
    const destroy = vi.fn();
    const drawing = { destroy };
    /** Has whatever a drawing is made of. */
    const seen = {
      destroy,
      ...{ image: drawing, team: drawing, glow: undefined, graphics: drawing },
      ...{ ground: drawing, plinth: drawing, vessel: drawing, base: drawing, top: drawing },
    };
    const helpers = new Map<string, () => void>();
    const forgotten = Object.keys(scene).filter(
      (field) => !KEPT.has(field) && typeof scene[field] !== "function",
    );
    for (const field of forgotten) {
      const value = scene[field];
      if (value instanceof Map) {
        scene[field] = new Map([["seen", seen]]);
      } else if (value instanceof Set) {
        scene[field] = new Set(["seen"]);
      } else if (Array.isArray(value)) {
        scene[field] = [seen];
      } else if (value === undefined) {
        scene[field] = 1;
      } else if (typeof value === "object" && value !== null && "clear" in value) {
        helpers.set(field, vi.spyOn(value as { clear(): void }, "clear"));
      }
    }
    scene.shrines = { map: {}, drawings: [seen], occluders: [seen] };
    scene.places = { map: {}, stand: seen, altar: seen, shrines: [seen], occluders: [seen] };
    scene.teleportCooling = { cooling: true, endedAt: 1 };
    scene.reset();
    for (const field of forgotten) {
      const cleared = helpers.get(field);
      if (cleared === undefined) {
        expect(scene[field], field).toEqual(fresh[field]);
      } else {
        expect(cleared, field).toHaveBeenCalled();
      }
    }
    expect(destroy).toHaveBeenCalled();
  });

  it("keeps no name in its list that the scene no longer has", () => {
    const fields = new Set(Object.keys(newScene()));
    expect([...KEPT].filter((field) => !fields.has(field))).toEqual([]);
  });
});
