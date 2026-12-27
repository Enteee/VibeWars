import type Phaser from "phaser";
import { describe, expect, it, vi } from "vitest";

import "../../net/loaded-maps.test-support.js";
import { fileMap } from "../../net/maps.js";
import { ZOOM_RATE } from "../camera-rig.js";
import { fill, placed } from "../vector/display-list.js";
import { renderOrder } from "../render-order.js";
import { insidePolygon, polygonPath, type Box } from "../vector/path.js";
import type * as composition from "./composition/compose.js";
import { composing, GROUND_FLOOR, groundBedOf } from "./composition/compose.js";
import { interpretMap } from "./composition/map-interpretation.js";
import { environment2 } from "./env2.js";
import {
  BAKE_BUDGET_MS,
  BAKE_SCALES,
  bakeScale,
  FINER_SHARE,
  HOLE_BUDGET_MS,
  KEPT_BYTES,
  STALE_SHARE,
  TEXTURE_BUDGET,
  TILE,
  trimmed,
  type EnvironmentLayer,
} from "./environment-layer.js";

vi.mock("./composition/compose.js", async (importOriginal) => {
  const real = await importOriginal<typeof composition>();
  return { ...real, composing: vi.fn(real.composing) };
});

/** A 2D context that takes every call and draws nothing. */
const blank: unknown = new Proxy(() => undefined, {
  get: (_, name) => (name === Symbol.toPrimitive ? () => 0 : blank),
  apply: () => blank,
  set: () => true,
});

interface FakeImage {
  readonly at: Point;
  readonly key: string;
  depth: number;
  visible: boolean;
  /** World units per texture px: 1 / its bake scale, for a tile. */
  scale: number;
  alpha: number;
}
/** Vector shapes made on the fake scene: their triangles, in fill order. */
interface FakeShapes {
  depth: number;
  visible: boolean;
  alpha: number;
  readonly triangles: { readonly colour: number; readonly corners: readonly Point[] }[];
}
interface Point {
  readonly x: number;
  readonly y: number;
}

/**
 * A scene that keeps the textures made, the images shown and the shapes
 * drawn, and draws nothing. `baking` runs on every texture made: a test
 * can let a fake clock tick on it.
 */
function fakeScene(baking: () => void = () => undefined): {
  readonly scene: Phaser.Scene;
  readonly live: Set<string>;
  readonly images: Set<FakeImage>;
  readonly shapes: Set<FakeShapes>;
  readonly bytes: Map<string, number>;
  /** By texture: the calls made on its context, by name, in order. */
  readonly calls: Map<string, string[]>;
} {
  const live = new Set<string>();
  const bytes = new Map<string, number>();
  const calls = new Map<string, string[]>();
  const images = new Set<FakeImage>();
  const shapes = new Set<FakeShapes>();
  const image = (x: number, y: number, key: string): unknown => {
    const shown: FakeImage = { at: { x, y }, key, depth: 0, visible: true, scale: 1, alpha: 1 };
    images.add(shown);
    const self = {
      texture: { key },
      frame: { name: "" },
      setOrigin: () => self,
      setScale: (scale: number) => {
        shown.scale = scale;
        return self;
      },
      setDepth: (depth: number) => {
        shown.depth = depth;
        return self;
      },
      setTint: () => self,
      setAlpha: (alpha: number) => {
        shown.alpha = alpha;
        return self;
      },
      setFrame: () => self,
      setVisible: (visible: boolean) => {
        shown.visible = visible;
        return self;
      },
      destroy: () => {
        images.delete(shown);
      },
    };
    return self;
  };
  const graphics = (): unknown => {
    const drawn: FakeShapes = { depth: 0, visible: true, alpha: 1, triangles: [] };
    shapes.add(drawn);
    let colour = 0;
    const self = {
      setDepth: (depth: number) => {
        drawn.depth = depth;
        return self;
      },
      setVisible: (visible: boolean) => {
        drawn.visible = visible;
        return self;
      },
      setAlpha: (alpha: number) => {
        drawn.alpha = alpha;
        return self;
      },
      fillStyle: (fill: number) => {
        colour = fill;
        return self;
      },
      fillTriangle: (...xy: number[]) => {
        const [ax = 0, ay = 0, bx = 0, by = 0, cx = 0, cy = 0] = xy;
        drawn.triangles.push({
          colour,
          corners: [
            { x: ax, y: ay },
            { x: bx, y: by },
            { x: cx, y: cy },
          ],
        });
        return self;
      },
      destroy: () => {
        shapes.delete(drawn);
      },
    };
    return self;
  };
  const scene = {
    add: { image, graphics },
    textures: {
      createCanvas: (key: string, width: number, height: number) => {
        baking();
        live.add(key);
        bytes.set(key, width * height * 4);
        const called: string[] = [];
        calls.set(key, called);
        // Its context's calls, by name, kept; each draws nothing.
        const context = new Proxy(
          {},
          {
            get: (_, name) => () => {
              called.push(String(name));
              return blank;
            },
            set: () => true,
          },
        );
        return { context, canvas: { key }, refresh: () => undefined, add: () => undefined };
      },
      remove: (key: string) => {
        live.delete(key);
        bytes.delete(key);
      },
    },
  };
  return { scene: scene as unknown as Phaser.Scene, live, images, shapes, bytes, calls };
}

/** The bytes of the tiles of `scene` hidden, out of view, and of its motion textures. */
function keptBytes({ images, bytes }: ReturnType<typeof fakeScene>): {
  hidden: number;
  shown: number;
  motion: number;
} {
  let hidden = 0;
  let shown = 0;
  for (const { key, visible } of images) {
    if (/^env2-\d+$/.test(key)) {
      if (visible) {
        shown += bytes.get(key) ?? 0;
      } else {
        hidden += bytes.get(key) ?? 0;
      }
    }
  }
  let motion = 0;
  for (const [key, made] of bytes) {
    if (key.startsWith("env2-motion-")) {
      motion += made;
    }
  }
  return { hidden, shown, motion };
}

const map = fileMap("jungle-ruins");
if (map === undefined) {
  throw new Error("no jungle-ruins");
}
const world: Box = { left: 0, top: 0, right: map.width, bottom: map.height };
const corner: Box = { left: 0, top: 0, right: 640, bottom: 360 };

/** Whether `at` lies in the triangle `corners`, edges included. */
function inTriangle(at: Point, corners: readonly Point[]): boolean {
  const [a, b, c] = corners;
  if (a === undefined || b === undefined || c === undefined) {
    return false;
  }
  const side = (p: Point, q: Point) => (q.x - p.x) * (at.y - p.y) - (q.y - p.y) * (at.x - p.x);
  const [ab, bc, ca] = [side(a, b), side(b, c), side(c, a)];
  return (ab >= 0 && bc >= 0 && ca >= 0) || (ab <= 0 && bc <= 0 && ca <= 0);
}

/** Updates `layer` on `view`, at a still `zoom`, until nothing waits to compose or bake; the frames that took. */
function settle(layer: EnvironmentLayer, view: Box, reducedMotion = true, zoom = 1): number {
  let frames = 0;
  do {
    layer.update(view, zoom, zoom, 1, 0, reducedMotion, false);
    frames += 1;
  } while (layer.baking() && frames < 1000);
  return frames;
}

describe("environment layer", () => {
  it("composes once per map load, and a still camera bakes nothing new", () => {
    vi.mocked(composing).mockClear();
    const { scene } = fakeScene();
    const layer = environment2(interpretMap(map), Infinity).layer(scene, world, []);
    settle(layer, corner);
    const baked = layer.cost().tilesBaked;
    expect(baked).toBeGreaterThan(0);
    for (let frame = 0; frame < 100; frame += 1) {
      layer.update(corner, 1, 1, 1, frame / 60, true, false);
    }
    expect(composing).toHaveBeenCalledTimes(1);
    expect(layer.cost().tilesBaked).toBe(baked);
    expect(layer.cost().firstViewMs).toBeDefined();
    // At a settled scale nothing stands in: painted and sharp on one frame (#5114).
    expect(layer.cost().firstPaintMs).toBe(layer.cost().firstViewMs);
    layer.destroy();
  });

  it("bakes and shows only the tiles near the camera", () => {
    const { scene, images } = fakeScene();
    const layer = environment2(interpretMap(map), Infinity).layer(scene, world, []);
    settle(layer, corner);
    const reach = (at: Point): boolean => at.x < corner.right + TILE && at.y < corner.bottom + TILE;
    expect([...images].every(({ at }) => reach(at))).toBe(true);
    const far: Box = {
      left: world.right - 640,
      top: world.bottom - 360,
      right: world.right,
      bottom: world.bottom,
    };
    layer.update(far, 1, 1, 1, 0, true, false);
    // A tile's image sits where its plane's paint starts in it, trimmed (#4932).
    const nearTiles = [...images].filter(({ at }) => at.x < TILE && at.y < TILE);
    expect(nearTiles.length).toBeGreaterThan(0);
    expect(nearTiles.every(({ visible }) => !visible)).toBe(true);
    layer.destroy();
  });

  it("spreads composing and a first view over frames, and ends with the same tiles", () => {
    const at = (images: Set<FakeImage>): string[] =>
      [...images]
        .filter(({ visible }) => visible)
        .map(({ at: { x, y } }) => `${String(x)},${String(y)}`)
        .sort();
    const whole = fakeScene();
    const once = environment2(interpretMap(map), Infinity).layer(whole.scene, world, []);
    // Composed in one frame, drawn whole in the next.
    expect(settle(once, corner)).toBe(2);
    const spread = fakeScene();
    const layer = environment2(interpretMap(map), 20).layer(spread.scene, world, []);
    expect(settle(layer, corner)).toBeGreaterThan(4);
    expect(layer.baking()).toBe(false);
    expect(at(spread.images)).toEqual(at(whole.images));
    once.destroy();
    layer.destroy();
  });

  it("has its first view baked on the frame no tile in it is pending, not before (#4933)", () => {
    const { scene } = fakeScene();
    const layer = environment2(interpretMap(map), 20).layer(scene, world, []);
    let frames = 0;
    while (!layer.viewBaked() && frames < 1000) {
      expect(layer.baking()).toBe(true);
      layer.update(corner, 1, 1, 1, 0, true, false);
      frames += 1;
    }
    expect(frames).toBeGreaterThan(4);
    expect(layer.baking()).toBe(false);
    // A later view still pending does not hide the map again.
    layer.update(
      { ...world, left: world.right - 640, top: world.bottom - 360 },
      1,
      1,
      1,
      0,
      true,
      false,
    );
    expect(layer.viewBaked()).toBe(true);
    layer.destroy();
  });

  it("bakes a tile too dear for a frame over frames, from where it stopped, and shows it only once done (#5161)", () => {
    // Each look at the clock costs 1 ms of a 12 ms budget: no tile here paints in one frame.
    let clock = 0;
    const now = vi.spyOn(performance, "now").mockImplementation(() => (clock += 1));
    const fake = fakeScene();
    const layer = environment2(interpretMap(map), 12).layer(fake.scene, world, []);
    const tile = /^env2-\d+$/;
    let parted = 0;
    let frames = 0;
    do {
      layer.update(corner, 1, 1, 1, 0, true, false);
      frames += 1;
      const shown = new Set([...fake.images].map(({ key }) => key));
      // A texture made but not shown is a bake part painted: its floor's colour shows meanwhile.
      if ([...fake.live].some((key) => tile.test(key) && !shown.has(key))) {
        parted += 1;
        expect([...fake.shapes].some(({ visible }) => visible)).toBe(true);
      }
    } while (layer.baking() && frames < 5000);
    expect(layer.baking()).toBe(false);
    expect(parted).toBeGreaterThan(1);
    // Each tile's texture made once, however many frames it took, and none left behind.
    const made = [...fake.bytes.keys()].filter((key) => tile.test(key));
    expect(made.length).toBe(layer.cost().tilesBaked);
    expect([...fake.images].filter(({ key }) => tile.test(key)).length).toBe(made.length);
    layer.destroy();
    now.mockRestore();
  });

  it("counts a bake part painted in its textures, and lets it go with its texture on a zoom (#5161)", () => {
    let clock = 0;
    const now = vi.spyOn(performance, "now").mockImplementation(() => (clock += 1));
    const fake = fakeScene();
    const layer = environment2(interpretMap(map), 12).layer(fake.scene, world, []);
    const tile = /^env2-\d+$/;
    const shown = (): Set<string> => new Set([...fake.images].map(({ key }) => key));
    let parted: string[] = [];
    for (let frame = 0; parted.length === 0 && frame < 5000; frame += 1) {
      layer.update(corner, 1, 1, 1, 0, true, false);
      parted = [...fake.live].filter((key) => tile.test(key) && !shown().has(key));
    }
    expect(parted.length).toBeGreaterThan(0);
    // What is part painted is live texture, and the peak sees it.
    const live = [...fake.bytes].reduce(
      (sum, [key, bytes]) => sum + (tile.test(key) ? bytes : 0),
      0,
    );
    expect(layer.cost().textureBytes).toBeGreaterThanOrEqual(live);
    expect(layer.cost().peakTextureBytes).toBeGreaterThanOrEqual(live);
    // A zoom mid-bake: the part painted at the old scale go, their textures with them.
    let frames = 0;
    do {
      layer.update(corner, 2, 2, 1, 0, true, false);
      frames += 1;
    } while (layer.baking() && frames < 5000);
    expect(layer.baking()).toBe(false);
    for (const key of parted) {
      expect(fake.live.has(key)).toBe(false);
    }
    layer.destroy();
    now.mockRestore();
  });

  it("draws its ground again over a tunnel's cover, at the cover's depth, and fades it with the cut-away (#5094)", () => {
    const fake = fakeScene();
    const cover: Box = { left: 1840, top: 1345, right: 3560, bottom: 1475 };
    const layer = environment2(interpretMap(map), Infinity).layer(fake.scene, world, [
      { item: { kind: "tunnel-cover", deckLayer: 1 }, pieces: [cover], tunnel: 0 },
    ]);
    const view = { left: 2000, top: 1200, right: 2640, bottom: 1560 };
    settle(layer, view);
    const depth = renderOrder({ kind: "tunnel-cover", deckLayer: 1 });
    const covers = [...fake.images].filter((image) => image.depth === depth);
    expect(covers.length).toBeGreaterThan(0);
    // Each holds only what of its tile the cover reaches.
    for (const { at, key } of covers) {
      expect(at.x).toBeGreaterThanOrEqual(cover.left);
      expect(at.y).toBeGreaterThanOrEqual(cover.top);
      expect(fake.bytes.get(key)).toBeLessThanOrEqual(
        (TILE + 2) * (cover.bottom - cover.top + 2) * 4,
      );
    }
    layer.fadeTunnel(0, 0.15);
    expect(covers.every(({ alpha }) => alpha === 0.15)).toBe(true);
    expect([...fake.images].filter(({ alpha }) => alpha !== 1)).toHaveLength(covers.length);
    // A tile baked while it is cut away is cut away too.
    settle(layer, { ...view, left: 3000, right: 3640 });
    const later = [...fake.images].filter(
      (image) => image.depth === depth && !covers.includes(image),
    );
    expect(later.length).toBeGreaterThan(0);
    expect(later.every(({ alpha }) => alpha === 0.15)).toBe(true);
    layer.destroy();
  });

  it("copies a cover's tile from the ground's, baked just before it, with no paint of its own (#5128)", () => {
    const fake = fakeScene();
    const cover: Box = { left: 1840, top: 1345, right: 3560, bottom: 1475 };
    const layer = environment2(interpretMap(map), Infinity).layer(fake.scene, world, [
      { item: { kind: "tunnel-cover", deckLayer: 1 }, pieces: [cover], tunnel: 0 },
    ]);
    settle(layer, { left: 2000, top: 1200, right: 2640, bottom: 1560 });
    const depth = renderOrder({ kind: "tunnel-cover", deckLayer: 1 });
    const made = (key: string): number => Number(key.slice("env2-".length));
    const tileOf = ({ at }: FakeImage): string =>
      `${String(Math.floor(at.x / TILE))},${String(Math.floor(at.y / TILE))}`;
    const grounds = new Map(
      [...fake.images]
        .filter((image) => image.depth === renderOrder(GROUND_FLOOR))
        .map((image) => [tileOf(image), image]),
    );
    const covers = [...fake.images].filter((image) => image.depth === depth);
    expect(covers.length).toBeGreaterThan(0);
    for (const one of covers) {
      const called = fake.calls.get(one.key) ?? [];
      expect(called.filter((name) => name === "drawImage")).toHaveLength(1);
      expect(called.filter((name) => /^(fill|stroke)/.test(name))).toEqual([]);
      const ground = grounds.get(tileOf(one));
      expect(made(ground?.key ?? "env2-Infinity")).toBeLessThan(made(one.key));
    }
    expect(layer.cost().coverTilesCopied).toBe(covers.length);
    layer.destroy();
  });

  it("paints a cover's tile as the ground when the ground's tile is not baked at its scale (#5128)", () => {
    const fake = fakeScene();
    const cover: Box = { left: 1840, top: 1345, right: 3560, bottom: 1475 };
    // Its centre is tile (7, 5)'s, which the cover reaches and no deck does.
    const view: Box = { left: 1600, top: 1228, right: 2240, bottom: 1588 };
    const layer = environment2(interpretMap(map), 12).layer(fake.scene, world, [
      { item: { kind: "tunnel-cover", deckLayer: 1 }, pieces: [cover], tunnel: 0 },
    ]);
    settle(layer, view);
    const copied = layer.cost().coverTilesCopied;
    const made = (key: string): number => Number(key.slice("env2-".length));
    const tiles = (): FakeImage[] => [...fake.images].filter(({ key }) => /^env2-\d+$/.test(key));
    const before = Math.max(...tiles().map(({ key }) => made(key)));
    // A zoom step leaves every tile stale. That frame the budget runs out
    // on the first, the centre's ground, once its cells are dealt, and not after.
    let calls = 0;
    const now = vi.spyOn(performance, "now").mockImplementation(() => {
      calls += 1;
      return calls === 3 ? Infinity : 0;
    });
    layer.update(view, 2, 2, 1, 0, true, false);
    now.mockRestore();
    const tileOf = ({ at }: FakeImage): string =>
      `${String(Math.floor(at.x / TILE))},${String(Math.floor(at.y / TILE))}`;
    const fresh = tiles().filter(({ key }) => made(key) > before);
    const grounds = new Set(
      fresh.filter(({ depth }) => depth === renderOrder(GROUND_FLOOR)).map(tileOf),
    );
    const covers = fresh.filter(
      ({ depth }) => depth === renderOrder({ kind: "tunnel-cover", deckLayer: 1 }),
    );
    const painted = covers.filter((one) => !grounds.has(tileOf(one)));
    expect(painted.map(tileOf)).toEqual(["7,5"]);
    for (const one of painted) {
      const called = fake.calls.get(one.key) ?? [];
      expect(called).not.toContain("drawImage");
      expect(called.some((name) => name.startsWith("fill"))).toBe(true);
    }
    expect(layer.cost().coverTilesCopied - copied).toBe(covers.length - 1);
    layer.destroy();
  });

  it("hides a tunnel until its cover's tiles bake: its pieces in the ground's floor colour, faded with the cut-away (#5094)", () => {
    const cover: Box = { left: 1840, top: 1345, right: 3560, bottom: 1475 };
    const view = { left: 2000, top: 1200, right: 2640, bottom: 1560 };
    const depth = renderOrder({ kind: "tunnel-cover", deckLayer: 1 });
    const fake = fakeScene();
    // A budget no bake fits in: composing still takes a step a frame.
    const layer = environment2(interpretMap(map), -1).layer(fake.scene, world, [
      { item: { kind: "tunnel-cover", deckLayer: 1 }, pieces: [cover], tunnel: 0 },
    ]);
    for (let frames = 0; fake.shapes.size === 0 && frames < 100_000; frames += 1) {
      layer.update(view, 1, 1, 1, 0, true, false);
    }
    layer.update(view, 1, 1, 1, 0, true, false);
    expect(layer.cost().tilesBaked).toBe(0);
    const shapes = [...fake.shapes].find((one) => one.depth === depth);
    const ground = [...fake.shapes].find((one) => one.depth === renderOrder(GROUND_FLOOR));
    if (shapes === undefined || ground === undefined) {
      throw new Error("no cover underlay");
    }
    expect(shapes.visible).toBe(true);
    expect(new Set(shapes.triangles.map(({ colour }) => colour))).toEqual(
      new Set([ground.triangles[0]?.colour]),
    );
    // Every point of the cover is under its shapes; nothing beside it is.
    for (let y = cover.top - 15; y < cover.bottom + 20; y += 10) {
      for (let x = cover.left - 15; x < cover.right + 20; x += 10) {
        const inCover = x > cover.left && x < cover.right && y > cover.top && y < cover.bottom;
        const under = shapes.triangles.some(({ corners }) => inTriangle({ x, y }, corners));
        expect(under).toBe(inCover);
      }
    }
    layer.fadeTunnel(0, 0.15);
    expect(shapes.alpha).toBe(0.15);
    expect(ground.alpha).toBe(1);
    layer.destroy();
    // Once its tiles bake it is hidden; a layer made mid cut-away starts faded.
    const baked = fakeScene();
    const later = environment2(interpretMap(map), Infinity).layer(baked.scene, world, [
      { item: { kind: "tunnel-cover", deckLayer: 1 }, pieces: [cover], tunnel: 0 },
    ]);
    later.fadeTunnel(0, 0.4);
    settle(later, view);
    const hidden = [...baked.shapes].find((one) => one.depth === depth);
    expect(hidden?.visible).toBe(false);
    expect(hidden?.alpha).toBe(0.4);
    later.destroy();
  });

  it("draws a pit's near lip as its ground again, at the ground deck's depth, never faded (#5094)", () => {
    const fake = fakeScene();
    const lip: Box = { left: 2100, top: 1400, right: 2220, bottom: 1455 };
    const view = { left: 2000, top: 1200, right: 2640, bottom: 1560 };
    const depth = renderOrder({ kind: "deck", deckLayer: 1 });
    const layer = environment2(interpretMap(map), Infinity).layer(fake.scene, world, [
      { item: { kind: "deck", deckLayer: 1 }, pieces: [lip], tunnel: undefined },
    ]);
    settle(layer, view);
    const lips = [...fake.images].filter((image) => image.depth === depth);
    expect(lips.length).toBeGreaterThan(0);
    for (const { at } of lips) {
      expect(at.x).toBeGreaterThanOrEqual(lip.left);
      expect(at.y).toBeGreaterThanOrEqual(lip.top);
    }
    layer.fadeTunnel(0, 0.15);
    expect([...fake.images].every(({ alpha }) => alpha === 1)).toBe(true);
    expect([...fake.shapes].every(({ alpha }) => alpha === 1)).toBe(true);
    layer.destroy();
  });

  it("keeps KEPT_BYTES of tiles beyond those in view, however many planes it has", () => {
    const fake = fakeScene();
    const layer = environment2(interpretMap(map), Infinity).layer(fake.scene, world, []);
    // Down the map and back up a column over: the planes reach more than KEPT_BYTES of tiles.
    let mostHidden = 0;
    for (const [x, down] of [
      [0, true],
      [640, false],
    ] as const) {
      for (let step = 0; step * TILE + 360 <= world.bottom; step += 1) {
        const y = down ? step * TILE : world.bottom - 360 - step * TILE;
        settle(layer, { left: x, top: y, right: x + 640, bottom: y + 360 });
        const { hidden } = keptBytes(fake);
        expect(hidden).toBeLessThanOrEqual(KEPT_BYTES);
        mostHidden = Math.max(mostHidden, hidden);
      }
    }
    expect(mostHidden).toBeGreaterThan(KEPT_BYTES / 2);
    layer.destroy();
  });

  it("bakes a view zoomed out from 2 with no more than KEPT_BYTES of tiles beside it (#5037)", () => {
    const fake = fakeScene();
    const layer = environment2(interpretMap(map), Infinity).layer(fake.scene, world, []);
    const close = { left: 0, top: 0, right: 320, bottom: 180 };
    let frames = 0;
    do {
      layer.update(close, 2, 2, 1, 0, true, false);
      frames += 1;
    } while (layer.baking() && frames < 1000);
    const zoomed = layer.cost().peakTextureBytes;
    // Wide on a 720 px view, and a jump far across the map with it.
    for (const left of [0, world.right / 2]) {
      const wide = { left, top: 0, right: left + 860, bottom: 484 };
      frames = 0;
      do {
        layer.update(wide, 720 / 860, 720 / 860, 1, 0, true, false);
        expect(keptBytes(fake).hidden).toBeLessThanOrEqual(KEPT_BYTES);
        frames += 1;
      } while (layer.baking() && frames < 1000);
    }
    const { peakTextureBytes, peakViewBytes } = layer.cost();
    // The peak is the wide view's, so it says what that bake kept beside it.
    expect(peakTextureBytes).toBeGreaterThan(zoomed);
    expect(peakTextureBytes - peakViewBytes).toBeLessThanOrEqual(
      KEPT_BYTES + keptBytes(fake).motion,
    );
    layer.destroy();
  });

  it("keeps tiles beyond those in view only up to TEXTURE_BUDGET screens in all, and never drops one in view (#5037)", () => {
    const fake = fakeScene();
    const layer = environment2(interpretMap(map), Infinity).layer(fake.scene, world, []);
    let tight = false;
    let over = false;
    // Views ever smaller on the same tiles: their screens shrink, the tiles in view do not.
    for (const [index, width] of [640, 240, 200, 160, 64].entries()) {
      const height = width * (9 / 16);
      const y = index * TILE;
      const view = { left: 0, top: y, right: width, bottom: y + height };
      const budget = TEXTURE_BUDGET * width * height * 4;
      let frames = 0;
      do {
        layer.update(view, 1, 1, 1, 0, true, false);
        const { hidden, shown } = keptBytes(fake);
        expect(hidden).toBeLessThanOrEqual(Math.max(0, Math.min(KEPT_BYTES, budget - shown)));
        frames += 1;
      } while (layer.baking() && frames < 1000);
      const { hidden, shown } = keptBytes(fake);
      expect(layer.baking()).toBe(false);
      if (shown > budget) {
        // Over budget: the view keeps every tile it needs and nothing else.
        over = true;
        expect(hidden).toBe(0);
        expect(layer.cost().textureBytes - keptBytes(fake).motion).toBe(shown);
      } else if (budget - shown < KEPT_BYTES && hidden > 0) {
        tight = true;
      }
    }
    expect(tight).toBe(true);
    expect(over).toBe(true);
    layer.destroy();
  });

  it("drops the tiles baked finer before those at its scale, though seen since (#5181)", () => {
    const fake = fakeScene();
    const layer = environment2(interpretMap(map), Infinity).layer(fake.scene, world, []);
    const at = (row: number): Box => ({
      left: 0,
      top: row * TILE,
      right: 480,
      bottom: row * TILE + 270,
    });
    /** The tiles alive, each as its row and the scale it was baked at. */
    const alive = (): string[] =>
      [...fake.images]
        .filter(({ key }) => /^env2-\d+$/.test(key))
        .map((one) => `${String(Math.floor(one.at.y / TILE))}@${String(1 / one.scale)}`);
    // Rows 3 on at its scale; then rows 0 on baked finer at its level, form, and seen last, at 0.75 again.
    settle(layer, at(3), true, 0.75);
    settle(layer, at(0), true, 0.99);
    settle(layer, at(0), true, 0.75);
    const before = alive();
    expect(before).toContain("0@1");
    const current = before.filter(
      (tile) => tile.endsWith("@0.75") && Number(tile.split("@")[0]) >= 2,
    );
    expect(current).not.toEqual([]);
    settle(layer, at(6), true, 0.75);
    const after = alive();
    // Finer tiles go while every one at its scale stays; how many finer fit
    // the spare after them depends on how much each tile paints.
    const finer = (tiles: string[]): number => tiles.filter((tile) => tile.endsWith("@1")).length;
    expect(finer(after)).toBeLessThan(finer(before));
    expect(after).toEqual(expect.arrayContaining(current));
    layer.destroy();
  });

  it("keeps the peak of its textures, which a zoom in and back out leaves behind it", () => {
    const { scene } = fakeScene();
    const layer = environment2(interpretMap(map), Infinity).layer(scene, world, []);
    settle(layer, corner);
    const before = layer.cost().textureBytes;
    let frames = 0;
    do {
      layer.update(corner, 4, 4, 1, 0, true, false);
      frames += 1;
    } while (layer.baking() && frames < 1000);
    settle(layer, corner);
    const { textureBytes, peakTextureBytes, peakBakeScale, peakTiles } = layer.cost();
    expect(textureBytes).toBeLessThanOrEqual(before);
    expect(peakTextureBytes).toBeGreaterThan(textureBytes);
    // Reached zoomed in, so at that zoom's bake scale (#5037).
    expect(peakBakeScale).toBe(bakeScale(4, 1));
    expect(peakTiles).toBeGreaterThan(0);
  });

  it("reports its load's frames at the 95th percentile and at the worst", () => {
    const { scene } = fakeScene();
    const layer = environment2(interpretMap(map), 0).layer(scene, world, []);
    settle(layer, corner);
    const { loadFrameMs, loadFrameP95Ms } = layer.cost();
    expect(loadFrameP95Ms).toBeGreaterThan(0);
    expect(loadFrameP95Ms).toBeLessThanOrEqual(loadFrameMs);
  });

  it("shows every floor plane's underlay over the whole view before a tile bakes (#5060)", () => {
    const fake = fakeScene();
    // A budget no bake fits in: composing still takes a step a frame.
    const layer = environment2(interpretMap(map), -1).layer(fake.scene, world, []);
    for (let frames = 0; fake.shapes.size === 0 && frames < 100_000; frames += 1) {
      layer.update(corner, 1, 1, 1, 0, true, false);
    }
    layer.update(corner, 1, 1, 1, 0, true, false);
    expect(layer.cost().tilesBaked).toBe(0);
    expect(layer.cost().textureBytes).toBe(0);
    const scene = interpretMap(map);
    const floors = new Set([
      renderOrder(GROUND_FLOOR),
      ...scene.decks.map(({ layer: deckLayer }) => renderOrder({ kind: "deck", deckLayer })),
    ]);
    expect(new Set([...fake.shapes].map(({ depth }) => depth))).toEqual(floors);
    const ground = [...fake.shapes].find(({ depth }) => depth === renderOrder(GROUND_FLOOR));
    const floor = scene.floors.find(({ source }) => source === "ground");
    if (ground === undefined || floor === undefined) {
      throw new Error("no ground");
    }
    // Its tiles in view are not baked, so the ground's underlay shows.
    expect(ground.visible).toBe(true);
    // Every point of the view on the ground's floor is under one of its shapes; none in a hole is.
    let covered = 0;
    for (let y = corner.top + 5; y < corner.bottom; y += 10) {
      for (let x = corner.left + 5; x < corner.right; x += 10) {
        const at = { x, y };
        const onFloor =
          insidePolygon(at, floor.outline) && !floor.holes.some((hole) => insidePolygon(at, hole));
        const under = ground.triangles.some(({ corners }) => inTriangle(at, corners));
        expect(under).toBe(onFloor);
        covered += onFloor ? 1 : 0;
      }
    }
    expect(covered).toBeGreaterThan(0);
    layer.destroy();
  });

  it("after a jump, bakes the tiles nearest the new view's centre first, the topmost plane first (#5060)", () => {
    const fake = fakeScene();
    const layer = environment2(interpretMap(map), Infinity).layer(fake.scene, world, []);
    settle(layer, corner);
    const before = new Set(fake.images);
    const far: Box = { left: 1800, top: 1200, right: 2440, bottom: 1560 };
    layer.update(far, 1, 1, 1, 0, true, false);
    const centre = { x: (far.left + far.right) / 2, y: (far.top + far.bottom) / 2 };
    // A trimmed tile's image sits in its tile: its tile's centre from where it starts.
    const fromCentre = ({ at }: FakeImage): number =>
      Math.hypot(
        (Math.floor(at.x / TILE) + 0.5) * TILE - centre.x,
        (Math.floor(at.y / TILE) + 0.5) * TILE - centre.y,
      );
    const baked = [...fake.images].filter(
      (one) => !before.has(one) && !one.key.startsWith("env2-motion-"),
    );
    expect(new Set(baked.map(({ depth }) => depth)).size).toBeGreaterThan(1);
    // Not plane by plane: a deck's tiles never wait for the ground under it (#5060).
    const order = baked.map((one) => [fromCentre(one), -one.depth] as const);
    expect(order).toEqual([...order].sort(([a, b], [c, d]) => a - c || b - d));
    layer.destroy();
  });

  it("hides the underlay while every tile in view is baked, through a zoom step (#5060)", () => {
    const fake = fakeScene();
    const layer = environment2(interpretMap(map), Infinity).layer(fake.scene, world, []);
    settle(layer, corner);
    const shapes = [...fake.shapes];
    expect(shapes.length).toBeGreaterThan(0);
    expect(shapes.some(({ visible }) => visible)).toBe(false);
    const tiles = new Set(fake.images);
    layer.update(corner, 2, 2, 1, 0, true, false);
    expect([...fake.images].some((one) => tiles.has(one))).toBe(false);
    expect([...fake.shapes]).toEqual(shapes);
    expect(shapes.every(({ triangles }) => triangles.length > 0)).toBe(true);
    expect(shapes.some(({ visible }) => visible)).toBe(false);
    layer.destroy();
  });

  it("frees every texture on destroy", () => {
    const { scene, live, images, shapes } = fakeScene();
    const layer = environment2(interpretMap(map), Infinity).layer(scene, world, []);
    settle(layer, corner, false);
    expect(layer.cost().textureBytes).toBeGreaterThan(0);
    expect(live.size).toBeGreaterThan(0);
    layer.destroy();
    expect(layer.cost().textureBytes).toBe(0);
    expect(live.size).toBe(0);
    expect(images.size).toBe(0);
    expect(shapes.size).toBe(0);
  });
});

describe("a map shown before its first view is baked (#5945)", () => {
  /** A layer on a fake clock, each step composed and each texture made taking `COST` ms of it. */
  const COST = 4;
  const loading = (): {
    fake: ReturnType<typeof fakeScene>;
    layer: EnvironmentLayer;
    /** Updates once on `view`; the clock's ms it took. */
    frame: (shown: boolean, view?: Box, zoom?: number) => number;
    done: () => void;
  } => {
    let clock = 0;
    const now = vi.spyOn(performance, "now").mockImplementation(() => clock);
    const fake = fakeScene(() => {
      clock += COST;
    });
    const steps = composing(interpretMap(map));
    vi.mocked(composing).mockImplementationOnce(function* () {
      for (;;) {
        clock += COST;
        const step = steps.next();
        if (step.done === true) {
          return step.value;
        }
        yield;
      }
    });
    const layer = environment2(interpretMap(map)).layer(fake.scene, world, []);
    return {
      fake,
      layer,
      frame: (shown, view = corner, zoom = 1) => {
        const started = clock;
        layer.update(view, zoom, zoom, 1, 0, true, shown);
        return clock - started;
      },
      done: () => {
        layer.destroy();
        now.mockRestore();
      },
    };
  };

  it("composes for HOLE_BUDGET_MS a frame while shown, for BAKE_BUDGET_MS while not", () => {
    const { frame, done } = loading();
    // The step past the budget still finishes.
    expect(frame(false)).toBe(BAKE_BUDGET_MS + COST);
    expect(frame(true)).toBe(HOLE_BUDGET_MS + COST);
    expect(frame(false)).toBe(BAKE_BUDGET_MS + COST);
    done();
  });

  it("fills the world with the ground's floor colour while shown and composing, and only then", () => {
    const { fake, layer, frame, done } = loading();
    frame(false);
    expect(fake.shapes.size).toBe(0);
    frame(true);
    frame(true);
    const [bed, ...others] = [...fake.shapes];
    if (bed === undefined) {
      throw new Error("no bed");
    }
    expect(others).toEqual([]);
    expect(bed.depth).toBe(renderOrder(GROUND_FLOOR));
    expect(new Set(bed.triangles.map(({ colour }) => colour))).toEqual(
      new Set([groundBedOf(interpretMap(map))]),
    );
    for (const at of [
      { x: 1, y: 1 },
      { x: world.right / 2, y: world.bottom / 2 },
      { x: world.right - 1, y: world.bottom - 1 },
    ]) {
      expect(bed.triangles.some(({ corners }) => inTriangle(at, corners))).toBe(true);
    }
    for (let frames = 0; fake.shapes.has(bed) && frames < 1000; frames += 1) {
      frame(true);
    }
    // Gone on the frame the composition is done, each floor's own underlay in its place.
    expect(fake.shapes.has(bed)).toBe(false);
    expect(fake.shapes.size).toBeGreaterThan(0);
    expect(layer.viewBaked()).toBe(false);
    done();
  });

  it("frees its floor colour when destroyed still composing", () => {
    const { fake, frame, done } = loading();
    frame(true);
    expect(fake.shapes.size).toBe(1);
    done();
    expect(fake.shapes.size).toBe(0);
  });

  it("bakes for HOLE_BUDGET_MS a frame until its first view is baked, then for BAKE_BUDGET_MS", () => {
    const { fake, layer, frame, done } = loading();
    while (fake.shapes.size === 0) {
      frame(false);
    }
    const hidden = frame(false);
    expect(hidden).toBeGreaterThan(0);
    expect(hidden).toBeLessThanOrEqual(BAKE_BUDGET_MS + COST);
    const shown = frame(true);
    expect(shown).toBeGreaterThan(BAKE_BUDGET_MS + COST);
    expect(shown).toBeLessThanOrEqual(HOLE_BUDGET_MS + COST);
    for (let frames = 0; !layer.viewBaked() && frames < 1000; frames += 1) {
      frame(true);
    }
    expect(layer.viewBaked()).toBe(true);
    // A jump after it: holes again, but a walk's frames are not to stall.
    const far = { ...world, left: world.right - 640, top: world.bottom - 360 };
    expect(frame(true, far)).toBeLessThanOrEqual(BAKE_BUDGET_MS + COST);
    done();
  });

  it("gives a stale tile STALE_SHARE of the raised budget too", () => {
    const { layer, frame, done } = loading();
    while (layer.cost().firstPaintMs === undefined) {
      frame(false);
    }
    expect(layer.viewBaked()).toBe(false);
    // A closer view, every tile in it stale, none a hole.
    const spent = frame(true, { left: 100, top: 100, right: 400, bottom: 260 }, 2);
    expect(spent).toBeGreaterThan(BAKE_BUDGET_MS * STALE_SHARE + COST);
    expect(spent).toBeLessThan(HOLE_BUDGET_MS);
    done();
  });
});

describe("a wheel zoom (#5096)", () => {
  const NEAR = 1.125;
  const CLOSE = 1.565;

  /**
   * A notch's zooms from `from` to `to`, a frame each at 60 Hz, eased as
   * `stepCamera` eases them: until within 1 % of `to`, and as many frames
   * again in that last 1 %, as near as an eased zoom ever gets.
   */
  function eased(from: number, to: number): number[] {
    const zooms: number[] = [];
    let zoom = from;
    const step = (): void => {
      zoom += (to - zoom) * (1 - Math.exp(-ZOOM_RATE / 60));
      zooms.push(zoom);
    };
    while (Math.abs(to - zoom) > 0.01 * to) {
      step();
    }
    const far = zooms.length;
    for (let frame = 0; frame < far; frame += 1) {
      step();
    }
    return zooms;
  }

  const isTile = ({ key }: FakeImage): boolean => /^env2-\d+$/.test(key);

  /** The tiles shown, each as its plane's depth and the tile its trimmed image starts in, sorted. */
  const shownTiles = (images: Set<FakeImage>): string[] =>
    [...images]
      .filter((one) => isTile(one) && one.visible)
      .map(
        ({ depth, at }) =>
          `${String(depth)} ${String(Math.floor(at.x / TILE))},${String(Math.floor(at.y / TILE))}`,
      )
      .sort();

  /** Where a moving look is shown. */
  const movingShown = (images: Set<FakeImage>): string[] =>
    [...images]
      .filter(({ key }) => key.startsWith("env2-motion-"))
      .map(({ at }) => `${String(at.x)},${String(at.y)}`);

  /** A layer baked on `view` at a still `zoom`, each bake 4 ms of a 12 ms budget on a fake clock. */
  const bakedAt = (
    zoom: number,
    view = corner,
  ): {
    fake: ReturnType<typeof fakeScene>;
    layer: EnvironmentLayer;
    done: () => void;
  } => {
    let clock = 0;
    const now = vi.spyOn(performance, "now").mockImplementation(() => clock);
    const fake = fakeScene(() => {
      clock += 4;
    });
    const layer = environment2(interpretMap(map), 12).layer(fake.scene, world, []);
    settle(layer, view, true, zoom);
    return {
      fake,
      layer,
      done: () => {
        layer.destroy();
        now.mockRestore();
      },
    };
  };

  // Targets on, and just over, a scale's or a level's threshold: an eased zoom stops just under them.
  for (const to of [CLOSE, 1.51, 1.305]) {
    it(`never shows a hole on the way in to ${String(to)}, and rebakes each tile once, at the notch's scale`, () => {
      const { fake, layer, done } = bakedAt(NEAR);
      const tiles = shownTiles(fake.images);
      const moving = movingShown(fake.images);
      expect(tiles.length).toBeGreaterThan(0);
      expect(moving.length).toBeGreaterThan(0);
      const baked = layer.cost().tilesBaked;
      let spread = false;
      for (const zoom of eased(NEAR, to)) {
        layer.update(corner, zoom, to, 1, 0, true, false);
        spread ||= layer.baking();
        // Every tile in view shown, once, stale or rebaked; no floor colour over any.
        expect(shownTiles(fake.images)).toEqual(tiles);
        expect([...fake.shapes].some(({ visible }) => visible)).toBe(false);
        expect(movingShown(fake.images)).toEqual(expect.arrayContaining(moving));
      }
      // The rebake took frames, so the stand-ins were what showed meanwhile.
      expect(spread).toBe(true);
      expect(layer.baking()).toBe(false);
      expect(layer.cost().tilesBaked - baked).toBe(tiles.length);
      for (const one of [...fake.images].filter(isTile)) {
        expect(one.scale).toBe(1 / bakeScale(to, 1));
      }
      done();
    });
  }

  // Within one level: fine, then detail.
  for (const [from, to] of [
    [2, 1.49],
    [1.25, 1],
  ] as const) {
    it(`rebakes no tile on the way out from ${String(from)} to ${String(to)}: those baked finer stay, never magnified (#5181)`, () => {
      const { fake, layer, done } = bakedAt(from);
      const tiles = shownTiles(fake.images);
      const baked = layer.cost().tilesBaked;
      for (const zoom of eased(from, to)) {
        layer.update(corner, zoom, to, 1, 0, true, false);
        expect(shownTiles(fake.images)).toEqual(tiles);
        for (const one of [...fake.images].filter(isTile)) {
          expect(1 / one.scale).toBeGreaterThanOrEqual(zoom);
        }
        expect(layer.cost().tilesBaked).toBe(baked);
      }
      expect(layer.baking()).toBe(false);
      expect(layer.cost().tilesBaked).toBe(baked);
      for (const one of [...fake.images].filter(isTile)) {
        expect(one.scale).toBe(1 / bakeScale(from, 1));
      }
      done();
    });
  }

  // A real view on real maps, every plane (#5181): hollow-deep's fit FINER_SHARE of the budget at 1.75, sandstone-steps' not.
  for (const [id, rebakes] of [
    ["hollow-deep", false],
    ["sandstone-steps", true],
  ] as const) {
    it(
      `keeps the tiles in view baked finer on the way out from ${String(CLOSE)} to 1.35 on ${id}, ${rebakes ? "rebaking some to fit" : "every one, within"} FINER_SHARE of its TEXTURE_BUDGET (#5181)`,
      { timeout: 60_000 },
      () => {
        const real = fileMap(id);
        if (real === undefined) {
          throw new Error(`no ${id}`);
        }
        const fake = fakeScene();
        const bounds: Box = { left: 0, top: 0, right: real.width, bottom: real.height };
        const layer = environment2(interpretMap(real), Infinity).layer(fake.scene, bounds, []);
        /** A 1920 × 1080 view on the map's centre at `zoom`. */
        const at = (zoom: number): Box => ({
          left: real.width / 2 - 960 / zoom,
          top: real.height / 2 - 540 / zoom,
          right: real.width / 2 + 960 / zoom,
          bottom: real.height / 2 + 540 / zoom,
        });
        /** The tiles shown baked at `scale`. */
        const shownAt = (scale: number): string[] =>
          shownTiles(new Set([...fake.images].filter((one) => one.scale === 1 / scale)));
        settle(layer, at(CLOSE), true, CLOSE);
        const before = shownAt(1.75);
        for (const zoom of eased(CLOSE, 1.35)) {
          layer.update(at(zoom), zoom, 1.35, 1, 0, true, false);
        }
        settle(layer, at(1.35), true, 1.35);
        const kept = shownAt(1.75);
        const rebaked = shownAt(1.5).filter((tile) => before.includes(tile));
        expect(kept).not.toEqual([]);
        expect(rebaked.length > 0).toBe(rebakes);
        expect(keptBytes(fake).shown).toBeLessThanOrEqual(
          TEXTURE_BUDGET * FINER_SHARE * 1920 * 1080 * 4,
        );
        layer.destroy();
      },
    );
  }

  // Across a level: fine to detail, detail to form, and both in one zoom. A distant zoom draws simpler, not smaller (#4996).
  for (const [from, to] of [
    [CLOSE, NEAR],
    [1.25, 0.85],
    [CLOSE, 0.85],
  ] as const) {
    it(`rebakes each tile once at the new level on the way out from ${String(from)} to ${String(to)}, never magnified (#5181)`, () => {
      const { fake, layer, done } = bakedAt(from);
      const tiles = shownTiles(fake.images);
      const baked = layer.cost().tilesBaked;
      const zooms = eased(from, to);
      for (const zoom of zooms) {
        layer.update(corner, zoom, to, 1, 0, true, false);
        for (const one of [...fake.images].filter(isTile)) {
          expect(1 / one.scale).toBeGreaterThanOrEqual(zoom);
        }
      }
      const last = zooms[zooms.length - 1] ?? to;
      for (let frames = 0; layer.baking() && frames < 1000; frames += 1) {
        layer.update(corner, last, to, 1, 0, true, false);
      }
      expect(layer.baking()).toBe(false);
      expect(shownTiles(fake.images)).toEqual(tiles);
      expect(layer.cost().tilesBaked - baked).toBe(tiles.length);
      done();
    });
  }

  /** A 1280 × 720 screen's bytes. */
  const SCREEN = 1280 * 720 * 4;

  /** The view of a 1280 × 720 screen at `zoom`, centred on the map: it grows as the camera zooms out. */
  const screenAt = (zoom: number): Box => {
    const [x, y] = [map.width / 2, map.height / 2];
    const [half, halfHeight] = [640 / zoom, 360 / zoom];
    return { left: x - half, top: y - halfHeight, right: x + half, bottom: y + halfHeight };
  };

  // Targets on a scale, which an eased zoom stops just above, and the Wide step from the closest.
  for (const [from, to] of [
    [2, 1],
    [1.5, 0.75],
    [2, 720 / 860],
  ] as const) {
    it(`zooms out from ${String(from)} to ${String(to)} as the view grows, to the target's scale, never over TEXTURE_BUDGET screens`, () => {
      const { fake, layer, done } = bakedAt(from, screenAt(from));
      const zooms = eased(from, to);
      for (const zoom of zooms) {
        layer.update(screenAt(zoom), zoom, to, 1, 0, true, false);
        expect(layer.cost().textureBytes).toBeLessThanOrEqual(TEXTURE_BUDGET * SCREEN);
      }
      const last = zooms[zooms.length - 1] ?? to;
      for (let frames = 0; layer.baking() && frames < 1000; frames += 1) {
        layer.update(screenAt(last), last, to, 1, 0, true, false);
        expect(layer.cost().textureBytes).toBeLessThanOrEqual(TEXTURE_BUDGET * SCREEN);
      }
      expect(layer.baking()).toBe(false);
      for (const one of [...fake.images].filter((image) => isTile(image) && image.visible)) {
        // At the target's scale, or baked finer and kept (#5181): never magnified.
        expect(one.scale).toBeLessThanOrEqual(1 / bakeScale(to, 1));
      }
      done();
    });
  }

  for (const [from, to] of [
    [NEAR, CLOSE],
    [1, 2],
    [1.5, 2],
  ] as const) {
    it(`zooms in from ${String(from)} to ${String(to)} as the view shrinks, rebaking each tile once, never over TEXTURE_BUDGET screens`, () => {
      const { fake, layer, done } = bakedAt(from, screenAt(from));
      const baked = layer.cost().tilesBaked;
      // The tiles' bytes: the budget leaves out the looks that move (#5037).
      const tiles = (): number => layer.cost().textureBytes - keptBytes(fake).motion;
      const zooms = eased(from, to);
      for (const zoom of zooms) {
        layer.update(screenAt(zoom), zoom, to, 1, 0, true, false);
        expect(tiles()).toBeLessThanOrEqual(TEXTURE_BUDGET * SCREEN);
      }
      const last = zooms[zooms.length - 1] ?? to;
      for (let frames = 0; layer.baking() && frames < 1000; frames += 1) {
        layer.update(screenAt(last), last, to, 1, 0, true, false);
        expect(tiles()).toBeLessThanOrEqual(TEXTURE_BUDGET * SCREEN);
      }
      expect(layer.baking()).toBe(false);
      const shown = [...fake.images].filter((image) => isTile(image) && image.visible);
      expect(layer.cost().tilesBaked - baked).toBe(shown.length);
      for (const one of shown) {
        expect(one.scale).toBe(1 / bakeScale(to, 1));
      }
      done();
    });
  }

  it("paints its first view with stale tiles standing in, and is sharp only once they are rebaked (#5114)", () => {
    // Only the tiles at (0, 0) and (1, 0) are in this view, and they are the nearest the corner's centre.
    const small: Box = { left: 240, top: 100, right: 280, bottom: 110 };
    const dry = environment2(interpretMap(map), Infinity).layer(fakeScene().scene, world, []);
    settle(dry, small, true, NEAR);
    const near = dry.cost().tilesBaked;
    dry.destroy();
    expect(near).toBeGreaterThan(1);
    let clock = 0;
    let free = 0;
    const now = vi.spyOn(performance, "now").mockImplementation(() => clock);
    const fake = fakeScene(() => {
      clock += free > 0 ? 0 : 100;
      free -= 1;
    });
    const layer = environment2(interpretMap(map), 12).layer(fake.scene, world, []);
    // Composed, then the corner's nearest tiles baked and the rest left without a texture.
    for (let frame = 0; frame < 2; frame += 1) {
      free = near;
      layer.update(corner, NEAR, NEAR, 1, 0, true, false);
    }
    expect([...fake.shapes].some(({ visible }) => visible)).toBe(true);
    expect(layer.cost().firstPaintMs).toBeUndefined();
    // A notch in on the baked tiles: every one stands in for its rebake.
    free = 0;
    layer.update(small, CLOSE, CLOSE, 1, 0, true, false);
    expect(layer.baking()).toBe(true);
    expect([...fake.shapes].some(({ visible }) => visible)).toBe(false);
    const painted = layer.cost().firstPaintMs;
    expect(painted).toBe(clock);
    expect(layer.cost().firstViewMs).toBeUndefined();
    settle(layer, small, true, CLOSE);
    expect(layer.cost().firstPaintMs).toBe(painted);
    expect(layer.cost().firstViewMs).toBeGreaterThan(painted ?? Infinity);
    layer.destroy();
    now.mockRestore();
  });

  it("shows a plane's underlay for a tile with no texture, not for one with a stale one", () => {
    const { fake, layer, done } = bakedAt(NEAR);
    const far: Box = { left: 1800, top: 1200, right: 2440, bottom: 1560 };
    // The near tiles go stale, and the far ones have none: those show the floor's colour.
    layer.update(far, CLOSE, CLOSE, 1, 0, true, false);
    expect(layer.baking()).toBe(true);
    expect([...fake.shapes].some(({ visible }) => visible)).toBe(true);
    settle(layer, far, true, CLOSE);
    layer.update(corner, CLOSE, CLOSE, 1, 0, true, false);
    expect([...fake.shapes].some(({ visible }) => visible)).toBe(false);
    done();
  });

  /** A tile image's plane depth and the tile its trimmed image starts in. */
  const tileOf = ({ depth, at }: FakeImage): string =>
    `${String(depth)} ${String(Math.floor(at.x / TILE))},${String(Math.floor(at.y / TILE))}`;

  /**
   * Updates `layer` once on `view` at a still `zoom`; the tiles baked in
   * it, in the order baked, each with the scale of the image it replaced,
   * if it replaced one.
   */
  const bakedIn = (
    fake: ReturnType<typeof fakeScene>,
    layer: EnvironmentLayer,
    view: Box,
    zoom: number,
  ): { tile: string; at: Point; was: number | undefined }[] => {
    const before = new Set(fake.images);
    const shown = new Map(
      [...fake.images].filter((one) => isTile(one) && one.visible).map((one) => [tileOf(one), one]),
    );
    layer.update(view, zoom, zoom, 1, 0, true, false);
    return [...fake.images]
      .filter((one) => isTile(one) && !before.has(one))
      .map((one) => {
        const was = shown.get(tileOf(one));
        return {
          tile: tileOf(one),
          at: one.at,
          was: was === undefined ? undefined : 1 / was.scale,
        };
      });
  };

  it("rebakes stale tiles after the holes, and for no more than STALE_SHARE of the budget (#5157)", () => {
    const { fake, layer, done } = bakedAt(NEAR);
    // A notch in, and a step east: the tiles still in view go stale, those come into it are holes.
    const east: Box = {
      left: corner.left + 2 * TILE,
      top: 100,
      right: corner.right + 2 * TILE,
      bottom: 300,
    };
    // Each bake costs 4 ms of the 12 ms budget, and the bake past a deadline still finishes.
    const share = Math.floor((12 * STALE_SHARE) / 4) + 1;
    let both = false;
    let frames = 0;
    do {
      const baked = bakedIn(fake, layer, east, CLOSE);
      const rebakes = baked.filter(({ was }) => was !== undefined);
      // No hole baked after a rebake in a frame.
      const firstRebake = baked.findIndex(({ was }) => was !== undefined);
      if (firstRebake >= 0) {
        expect(baked.slice(firstRebake).every(({ was }) => was !== undefined)).toBe(true);
      }
      both ||= rebakes.length > 0 && rebakes.length < baked.length;
      expect(rebakes.length).toBeLessThanOrEqual(share);
      // While a hole waits, its floor's colour showing, no rebake spends its time.
      if ([...fake.shapes].some(({ visible }) => visible)) {
        expect(rebakes).toEqual([]);
      }
      frames += 1;
    } while (layer.baking() && frames < 1000);
    expect(layer.baking()).toBe(false);
    expect(both).toBe(true);
    done();
  });

  it("rebakes the stale tiles shown magnified, the nearest the view's centre first, and leaves those baked finer (#5157, #5181)", () => {
    const { fake, layer, done } = bakedAt(NEAR);
    // A notch in to 1.75, part rebaked: its nearest tiles at 1.75, the rest still at 1.25.
    bakedIn(fake, layer, corner, CLOSE);
    expect(layer.baking()).toBe(true);
    // Then out to 1.5: the tiles at 1.25 are shown magnified, those at 1.75 minified, and kept.
    const order: { at: Point; was: number | undefined }[] = [];
    for (let frame = 0; frame < 1000 && (frame === 0 || layer.baking()); frame += 1) {
      order.push(...bakedIn(fake, layer, corner, 1.45));
    }
    const shown = order.map(({ was }) => was);
    expect(shown).toContain(1.25);
    expect(shown).not.toContain(1.75);
    expect(
      [...fake.images].some((one) => isTile(one) && one.visible && one.scale === 1 / 1.75),
    ).toBe(true);
    // The nearest the centre first: a trimmed image starts in its tile, so by tile.
    const [midX, midY] = [(corner.left + corner.right) / 2, (corner.top + corner.bottom) / 2];
    const far = ({ at }: { at: Point }): number =>
      Math.hypot(
        (Math.floor(at.x / TILE) + 0.5) * TILE - midX,
        (Math.floor(at.y / TILE) + 0.5) * TILE - midY,
      );
    const distances = order.filter(({ was }) => was === 1.25).map(far);
    expect(distances).toEqual([...distances].sort((a, b) => a - b));
    done();
  });
});

describe("a tile's bake scale", () => {
  it("is never below the camera's and gives whole px per tile", () => {
    for (const scale of BAKE_SCALES) {
      expect(Number.isInteger(TILE * scale)).toBe(true);
    }
    for (let wanted = 0.5; wanted <= 2; wanted += 0.01) {
      expect(bakeScale(wanted, 1)).toBeGreaterThanOrEqual(wanted - 1e-9);
    }
  });

  it("bakes the Wide step of a 720 px view at 0.875, not 1 (#5037)", () => {
    expect(bakeScale(720 / 860, 1)).toBe(0.875);
  });
});

describe("a tile's trim", () => {
  const tile: Box = { left: 256, top: 0, right: 512, bottom: 256 };
  const square = (left: number, top: number, side: number) =>
    placed(
      fill(
        polygonPath([
          { x: left, y: top },
          { x: left + side, y: top },
          { x: left + side, y: top + side },
          { x: left, y: top + side },
        ]),
        0x808080,
      ),
    );

  it("holds only what reaches the tile, grown to whole px", () => {
    const box = trimmed(tile, [[square(300.3, 10, 20)], [square(500, 200, 100)]], 1.25, "form");
    expect(box).toEqual({ left: 300, top: 9.6, right: 512, bottom: 256 });
    const px = (from: number, to: number) => (to - from) * 1.25;
    expect(Number.isInteger(px(tile.left, box?.left ?? 0))).toBe(true);
    expect(Number.isInteger(px(tile.top, box?.top ?? 0))).toBe(true);
  });

  it("is nothing when nothing reaches the tile, or only a finer level", () => {
    expect(trimmed(tile, [[square(0, 0, 50)]], 1, "detail")).toBeUndefined();
    const fine = { ...square(300, 10, 20), level: "detail" as const };
    expect(trimmed(tile, [[fine]], 1, "form")).toBeUndefined();
    expect(trimmed(tile, [[fine]], 1, "detail")).toBeDefined();
  });
});
