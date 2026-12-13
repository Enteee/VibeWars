import { afterEach, describe, expect, it, vi } from "vitest";

import { ARENA_ATLAS_JSON, ARENA_ATLAS_SVG } from "./arena-atlas.js";

// Phaser probes for a browser when it loads: the scene and the ground quad only need base classes.
vi.mock("phaser", () => ({
  default: {
    Scene: Object,
    GameObjects: { Shader: Object },
    TintModes: { MULTIPLY: 0, FILL: 1 },
    BlendModes: { MULTIPLY: 2 },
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

/** Each import of env2's chunk, and the maps it was asked for (#4933). */
const env2Chunk = vi.hoisted(() => ({ imports: 0, maps: [] as string[] }));
vi.mock("./environment/env2.js", () => {
  env2Chunk.imports += 1;
  return {
    mapEnvironment2: (mapId: string) => {
      env2Chunk.maps.push(mapId);
      return { decor: new Set(), mapId };
    },
  };
});

/**
 * The worker's ground bakes (#5040): a floor fails at once, as with no
 * worker, unless a test hands one out; and each floor taken into textures.
 */
const groundBakes = vi.hoisted(() => ({
  floor: (_request: { mapId: string }): Promise<unknown> => Promise.reject(new Error("no worker")),
  zones: (): Promise<unknown> => Promise.resolve({ kind: "zones", zones: [] }),
  textured: [] as string[],
}));
vi.mock("./texture-pack/ground-bake.js", async (original) => ({
  ...(await original<object>()),
  groundBaker: () => ({
    floor: (request: { mapId: string }) => groundBakes.floor(request),
    zones: () => groundBakes.zones(),
  }),
}));
vi.mock("./texture-pack/ground-quad.js", async (original) => ({
  ...(await original<object>()),
  groundTextures: (_textures: unknown, bake: { mapId: string }) => {
    groundBakes.textured.push(bake.mapId);
    return { mapId: bake.mapId };
  },
}));

const { ArenaScene, DIAGRAM_RING_SCALE, drawDiagramRing, drawRing, texturedWall } =
  await import("./arena-scene.js");
const { forceRenderer, rendererOf } = await import("./environment/env2-maps.js");
// Loaded once here, not in the tunnel tests: the first import is most of
// their time (#3672).
const { ARENA_MAPS, mapStructure } = await import("../net/maps.js");
const { TRAINING_MAPS } = await import("../training/maps.js");
const { TUTORIAL_CANYON } = await import("../tutorial/canyon-map.js");
const { FLAT_STRUCTURE } = await import("./arena-snapshot.js");
const { ZONE_LOOK } = await import("./zone-look.js");
const { splitZones } = await import("./cover-pieces.js");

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
  it("fades the paving over the viewer's tunnel with its cover, and back once they leave", () => {
    const { structure } = mapStructure("arena-long-hall");
    const fading = (): { alpha: number; setAlpha(alpha: number): unknown } => ({
      alpha: 1,
      setAlpha(alpha: number) {
        this.alpha = alpha;
        return this;
      },
    });
    const cover = { ground: fading(), seam: fading(), grain: [fading()] };
    const over = fading();
    const elsewhere = fading();
    const self = { team: "self", position: { x: 1620, y: 1450 }, layer: structure.ground - 1 };
    const scene = Object.assign(new ArenaScene(), {
      snapshot: { structure, actors: [self] },
      tunnelCovers: new Map([[0, cover]]),
      pavingDrawn: {
        overTunnels: new Map([
          [0, [over]],
          [1, [elsewhere]],
        ]),
      },
      reducedMotion: true,
    }) as unknown as { cutAwayTunnels(dt: number): void };

    scene.cutAwayTunnels(0.016);
    expect(over.alpha).toBe(cover.ground.alpha);
    expect(over.alpha).toBeLessThan(1);
    expect(elsewhere.alpha).toBe(1);
    // Its grain goes with it (#3484).
    expect(cover.grain[0]?.alpha).toBe(cover.ground.alpha);

    self.layer = structure.ground;
    scene.cutAwayTunnels(0.016);
    expect(over.alpha).toBe(1);
  });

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
      grain: [],
    }));
    const self = { team: "self", position: { x: 1620, y: 1450 }, layer: structure.ground - 1 };
    let altHeld = false;
    let heldBelow = false;
    const scene = Object.assign(new ArenaScene(), {
      snapshot: { structure, actors: [self] },
      tunnelCovers: new Map(covers.map((cover, at) => [at, cover])),
      alt: { held: () => altHeld, dispose: () => undefined },
      heldBelow: () => heldBelow,
      reducedMotion: true,
    }) as unknown as { cutAwayTunnels(dt: number): void };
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
    const cover = { ground: fading(), seam: fading(), grain: [fading()] };
    const otherCover = { ground: fading(), seam: fading(), grain: [fading()] };
    const over = { surface: fading(), ripples: fading() };
    const overOther = { surface: fading(), ripples: fading() };
    const outside = fading();
    const self = { team: "self", position: { x: 1620, y: 1450 }, layer: structure.ground - 1 };
    const scene = Object.assign(new ArenaScene(), {
      snapshot: { structure, actors: [self] },
      tunnelCovers: new Map([
        [0, cover],
        [1, otherCover],
      ]),
      waterOverTunnels: new Map([
        [0, over],
        [1, overOther],
      ]),
      structureGraphics: new Map([["water", outside]]),
      reducedMotion: true,
    }) as unknown as { cutAwayTunnels(dt: number): void };

    scene.cutAwayTunnels(0.016);
    expect(cover.ground.alpha).toBeLessThan(1);
    expect(over.surface.alpha).toBe(cover.ground.alpha);
    expect(over.ripples.alpha).toBe(cover.ground.alpha);
    expect(overOther.surface.alpha).toBe(1);
    expect(overOther.ripples.alpha).toBe(1);
    expect(outside.alpha).toBe(1);

    self.layer = structure.ground;
    scene.cutAwayTunnels(0.016);
    expect(over.surface.alpha).toBe(1);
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
    const cover = { ground: fading(), seam: fading(), grain: [fading()] };
    const over = fading();
    const outside = fading();
    const self = { team: "self", position: { x: 2250, y: 1460 }, layer: structure.ground - 1 };
    const scene = Object.assign(new ArenaScene(), {
      snapshot: { structure, actors: [self] },
      tunnelCovers: new Map([[0, cover]]),
      zonesOverTunnels: new Map([[0, new Map([[structure.ground, over]])]]),
      zoneGraphics: new Map([[structure.ground, outside]]),
      reducedMotion: true,
    }) as unknown as { cutAwayTunnels(dt: number): void };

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
    const scene = Object.assign(new ArenaScene(), {
      snapshot: { structure, actors: [], clock: 0 },
      tunnelCovers: new Map([[0, cover]]),
      zoneGrounds: { ...structure, grounds, shores: [] },
      zoneGraphics: new Map([[structure.ground, chain()]]),
      zonesOverTunnels: new Map([[0, new Map([[structure.ground, chain()]])]]),
      add: { graphics: chain },
      now: 0,
      reducedMotion: true,
    }) as unknown as { drawZones(): void };

    scene.drawZones();
    expect(overTube.alpha).toBe(0.3);
    expect(rest.alpha).toBe(1);

    cover.ground.alpha = 1;
    scene.drawZones();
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
    const cover = { ground: fading(), seam: fading(), grain: [fading()] };
    const otherCover = { ground: fading(), seam: fading(), grain: [fading()] };
    const [top, side] = [fading(), fading()];
    const overOther = fading();
    const solid = fading();
    const self = { team: "self", position: { x: 1620, y: 1450 }, layer: structure.ground - 1 };
    const scene = Object.assign(new ArenaScene(), {
      snapshot: { structure, actors: [self] },
      tunnelCovers: new Map([
        [0, cover],
        [1, otherCover],
      ]),
      decksOverTunnels: new Map([
        [0, [top, side]],
        [1, [overOther]],
      ]),
      structureGraphics: new Map([["deck", solid]]),
      reducedMotion: true,
    }) as unknown as { cutAwayTunnels(dt: number): void };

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
    const cover = { ground: fading(), seam: fading(), grain: [fading()] };
    const [wallOver, tunnelWall] = [fading(), fading()];
    const [iceOver, iceElsewhere] = [fading(), fading()];
    const style = (tunnels: readonly number[]) => ({ tunnels });
    const self = { team: "self", position: { x: 1620, y: 1450 }, layer: structure.ground - 1 };
    const scene = Object.assign(new ArenaScene(), {
      snapshot: { structure, actors: [self] },
      tunnelCovers: new Map([[0, cover]]),
      wallsOverTunnels: new Map([[0, [wallOver]]]),
      structureGraphics: new Map([["wall", tunnelWall]]),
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
    }) as unknown as { cutAwayTunnels(dt: number): void };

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
    const cover = { ground: fading(), seam: { ...fading(), visible: false }, grain: [fading()] };
    const [box, stone, deck, paving] = [fading(), fading(), fading(), fading()];
    const self = { team: "self", position: { x: 2400, y: 600 }, layer: structure.ground };
    let altHeld = false;
    const scene = Object.assign(new ArenaScene(), {
      snapshot: { structure, actors: [self] },
      tunnelCovers: new Map([[0, cover]]),
      wallsOverTunnels: new Map([[0, [box]]]),
      wallTexturesOverTunnels: new Map([[0, [stone]]]),
      decksOverTunnels: new Map([[0, [deck]]]),
      pavingDrawn: { overTunnels: new Map([[0, [paving]]]) },
      alt: { held: () => altHeld, dispose: () => undefined },
      heldBelow: () => false,
      reducedMotion: true,
    }) as unknown as { cutAwayTunnels(dt: number): void };

    expect(structure.tunnels.length).toBeGreaterThan(0);
    scene.cutAwayTunnels(0.016);
    expect([box.alpha, stone.alpha]).toEqual([1, 1]);

    altHeld = true;
    scene.cutAwayTunnels(0.016);
    expect(box.alpha).toBeLessThan(1);
    expect(stone.alpha).toBe(box.alpha);
    // Alt shows the tunnel's shape, never what is in it.
    expect([cover.ground.alpha, cover.grain[0]?.alpha, deck.alpha, paving.alpha]).toEqual([
      1, 1, 1, 1,
    ]);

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
      grain: [fading()],
    }));
    const decks = structure.tunnels.map(() => fading());
    const self = { team: "self", position: { x: 2400, y: 600 }, layer: structure.ground };
    const scene = Object.assign(new ArenaScene(), {
      snapshot: { structure, actors: [self] },
      tunnelCovers: new Map(covers.map((cover, at) => [at, cover])),
      decksOverTunnels: new Map(decks.map((deck, at) => [at, [deck]])),
      alt: { held: () => true, dispose: () => undefined },
      heldBelow: () => false,
      reducedMotion: true,
    }) as unknown as { cutAwayTunnels(dt: number): void };

    scene.cutAwayTunnels(0.016);
    expect(covers.every(({ seam }) => seam.alpha === 1)).toBe(true);
    expect(
      [...covers.flatMap(({ ground, grain }) => [ground, ...grain]), ...decks].map(
        ({ alpha }) => alpha,
      ),
    ).toEqual([...covers.flatMap(() => [1, 1]), ...decks.map(() => 1)]);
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
    const cover = { ground: fading(), seam: fading(), grain: [fading()] };
    const arch = fading();
    const self = {
      id: "me",
      team: "self",
      position: { x: 1620, y: 1450 },
      layer: structure.ground - 1,
    };
    const scene = Object.assign(new ArenaScene(), {
      snapshot: { structure, actors: [self] },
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
      drawnActors: [self],
      reducedMotion: true,
    }) as unknown as {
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
  const sceneLog = (): {
    scene: object;
    sprites: string[];
    stencils: number[];
    wallTextures: unknown[];
    overTunnels: Map<number, unknown[]>;
  } => {
    const sprites: string[] = [];
    const stencils: number[] = [];
    const chain = (): object =>
      new Proxy({}, { get: (_target, name) => (name === "then" ? undefined : () => chain()) });
    const overTunnels = new Map<number, unknown[]>();
    const tile = (key: string) => ({ key, scale: 128 });
    const scene = Object.assign(new ArenaScene(), {
      wallTextures: [],
      decksOverTunnels: new Map(),
      wallTexturesOverTunnels: overTunnels,
      ground: { face: tile("ground-face"), top: tile("ground-top") },
      make: { graphics: chain },
      add: {
        graphics: chain,
        tileSprite: (_x: number, _y: number, _w: number, _h: number, key: string) => {
          sprites.push(key);
          return chain();
        },
        stencil: (_x: number, _y: number, _c: unknown, options: { stencilClearValue: number }) => {
          stencils.push(options.stencilClearValue);
          return chain();
        },
      },
    });
    return {
      scene,
      sprites,
      stencils,
      get wallTextures() {
        return (scene as unknown as { wallTextures: unknown[] }).wallTextures;
      },
      overTunnels,
    };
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
  }

  it("lays the face stone, then the top stone, each through a stencil shut round it", () => {
    const { scene, sprites, stencils } = sceneLog();
    (scene as Draws).drawWallTextures(layers(undefined), 1, undefined);
    expect(sprites).toEqual(["ground-face", "ground-top"]);
    // The box is shut first, and opened again after the tops.
    expect(stencils[0]).toBe(1);
    expect(stencils.at(-1)).toBe(0);
  });

  it("puts the stone of a wall over a tunnel with that tunnel, to fade with its cover", () => {
    const log = sceneLog();
    (log.scene as Draws).drawWallTextures(layers(7), 1, undefined);
    expect(log.overTunnels.get(7)).toHaveLength(2);
    // Only the stencils stay with the map's own textures.
    expect(log.wallTextures).toHaveLength(log.stencils.length);
  });

  it("leaves a rock wall out of the stone's stencil: it is one rock in its own art (#4379)", async () => {
    const { stencilSteps } = await import("./wall-tops.js");
    const built = { kind: "rect" as const, layer: 0, x: 0, y: 0, width: 100, height: 40 };
    const lit = { wallStroke: 0, wallLit: 0 } as unknown as Parameters<typeof texturedWall>[3];
    const rock = texturedWall({ ...built, rock: true }, 0, 56, lit, undefined);
    expect(rock.drawn.textured).toBe(false);
    expect(texturedWall(built, 0, 56, lit, undefined).drawn.textured).toBe(true);
    // It opens no stone; it only shuts what of a wall before it it covers.
    expect(stencilSteps([rock.drawn], undefined, "top").filter(({ open }) => open)).toEqual([]);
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
    const scene = Object.assign(new ArenaScene(), {
      snapshot: { structure: { ...FLAT_STRUCTURE, layerCount: 2 }, walls: [], actors: [] },
      arena: { width: 400, height: 400 },
      schedule: (task: () => void) => tasks.push(task),
      activeLighting: () => undefined,
      drawOutside: record("outside"),
      drawPaving: record("paving"),
      splitWater: record("split water"),
      buildWaterCells: record("water cells"),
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
    }) as unknown as {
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
    expect(ran).toEqual(["outside", "paving"]);
    expect(scene.warm).toBe(false);
    await drain();
    expect(ran).toEqual([
      "outside",
      "paving",
      "split water",
      "water cells",
      "zone grounds",
      "lighting",
      "map",
    ]);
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
    const scene = Object.assign(new ArenaScene(), {
      snapshot: { structure, clock: 0 },
      add: { graphics: () => graphics },
      now: 0,
      reducedMotion: true,
      zoneGroundsOf: () => structure.zones.map(() => undefined),
      fillShape: (_: unknown, shape: unknown) => filled.push(shape),
      strokeShape: () => undefined,
    }) as unknown as { drawZones(): void };

    scene.drawZones();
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
  /** A floor bake each test resolves itself, in the order it likes. */
  const deferredFloors = () => {
    const pending = new Map<string, () => void>();
    groundBakes.floor = ({ mapId }) =>
      new Promise((resolve) => {
        pending.set(mapId, () => {
          resolve({ kind: "floor", mapId, ms: 1 });
        });
      });
    return (mapId: string): void => {
      pending.get(mapId)?.();
    };
  };
  const original = groundBakes.floor;
  afterEach(() => {
    groundBakes.floor = original;
    groundBakes.textured = [];
    vi.restoreAllMocks();
  });

  it("resolves, logs nothing and takes no textures when the scene stops before the floor is in", async () => {
    const bake = deferredFloors();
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

  it("keeps the last of two overlapping loads' ground, whichever floor comes in first", async () => {
    for (const order of [
      ["hall-of-heroes-relic", "hall-of-heroes-king"],
      ["hall-of-heroes-king", "hall-of-heroes-relic"],
    ]) {
      const bake = deferredFloors();
      const scene = new ArenaScene() as unknown as Loading;
      const first = scene.loadGround({ mapId: "hall-of-heroes-relic", zones: [] });
      const second = scene.loadGround({ mapId: "hall-of-heroes-king", zones: [] });
      order.forEach(bake);
      await Promise.all([first, second]);
      expect(scene.ground?.mapId).toBe("hall-of-heroes-king");
    }
  });

  it("still rejects a floor that fails to bake on a live scene", async () => {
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
  /** Loads map `mapId`: the worker's floor bake is not these tests', only the renderer it takes. */
  const load = async (scene: ReturnType<typeof loading>, mapId: string): Promise<void> => {
    await scene.loadGround({ mapId, zones: [] }).catch(() => undefined);
  };

  it("draws a map in ENV2_MAPS with env2, and builds env2 for no other", async () => {
    const scene = loading();
    env2Chunk.maps.length = 0;
    // Every map is in ENV2_MAPS since #5202: only a forced one is legacy.
    try {
      forceRenderer("legacy");
      await load(scene, "hall-of-heroes-king");
    } finally {
      forceRenderer(undefined);
    }
    expect(scene.env2).toBeUndefined();
    expect(env2Chunk.maps).toEqual([]);
    await load(scene, "jungle-ruins");
    // Its env2 builds while the floor bakes, which here fails at once.
    await vi.waitFor(() => {
      expect(scene.env2?.mapId).toBe("jungle-ruins");
    });
    expect(env2Chunk.maps).toEqual(["jungle-ruins"]);
    // Its chunk is the session's one import, whichever map took it first.
    expect(env2Chunk.imports).toBe(1);
    // Not the previous map's env2, even before the next map's floor is in.
    void load(scene, "hall-of-heroes-king");
    expect(scene.env2).toBeUndefined();
  });

  it("draws Jungle Ruins, Frozen Crossing, Arena Long Hall, Ember Pits, Moss Vale, Canthan Terraces, Elonian Plateau, Sunken Bastion, Barrow Field, Shiverpeak Pass, Blackwater Ford, Scarred Earth, Mosslit Cairns, The Hollow Deep, Crossroads, Sandstone Steps, Cinder Sanctum, Canyon, Broken Tower, the Elite Zaishen Battle, Guild Hall Isle, The Warden's Gallery, Threefold Keep, Ashen Courtyard, Brazen Causeway and the Hall of Heroes in all three modes with env2: every map (#5153, #5144, #5158, #5164, #5165, #5174, #5175, #5152, #5200, #5202)", () => {
    const env2 = ARENA_MAPS.filter((map) => rendererOf(map.id) === "env2").map((map) => map.id);
    expect(env2).toHaveLength(ARENA_MAPS.length);
    expect(env2.sort()).toEqual([
      "arena-canyon",
      "arena-crossroads",
      "arena-long-hall",
      "ashen-courtyard",
      "barrow-field",
      "blackwater-ford",
      "brazen-causeway",
      "broken-tower",
      "canthan-terraces",
      "cinder-sanctum",
      "elite-zaishen-battle",
      "elonian-plateau",
      "ember-pits",
      "frozen-crossing",
      "guild-hall-isle",
      "hall-of-heroes-capture",
      "hall-of-heroes-king",
      "hall-of-heroes-relic",
      "hollow-deep",
      "jungle-ruins",
      "moss-vale",
      "mosslit-cairns",
      "sandstone-steps",
      "scarred-earth",
      "shiverpeak-pass",
      "sunken-bastion",
      "threefold-keep",
      "wardens-gallery",
    ]);
  });

  it("draws the five training maps and the tutorial's canyon with env2 (#5204)", () => {
    const env2 = [...TRAINING_MAPS.keys(), TUTORIAL_CANYON.id].filter(
      (mapId) => rendererOf(mapId) === "env2",
    );
    expect(env2.sort()).toEqual([
      "training-field",
      "training-hall",
      "training-heights",
      "training-pillars",
      "training-wilds",
      "tutorial-canyon",
    ]);
  });

  it("draws any map with the renderer ?renderer= forces", async () => {
    try {
      forceRenderer("legacy");
      expect(rendererOf("jungle-ruins")).toBe("legacy");
      const scene = loading();
      await load(scene, "jungle-ruins");
      expect(scene.env2).toBeUndefined();
      forceRenderer("env2");
      expect(rendererOf("hall-of-heroes-king")).toBe("env2");
      env2Chunk.maps.length = 0;
      await load(scene, "hall-of-heroes-king");
      await vi.waitFor(() => {
        expect(scene.env2?.mapId).toBe("hall-of-heroes-king");
      });
      expect(env2Chunk.maps).toEqual(["hall-of-heroes-king"]);
    } finally {
      forceRenderer(undefined);
    }
  });

  it("has a map in view at once on legacy, on env2 once its first view is baked", () => {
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
    physique: { height: "average" as const, build: "average" as const },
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
