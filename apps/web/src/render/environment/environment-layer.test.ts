import type Phaser from "phaser";
import { describe, expect, it, vi } from "vitest";

import { fileMap } from "../../net/maps.js";
import type { Box } from "../vector/path.js";
import type * as composition from "./composition/compose.js";
import { compose } from "./composition/compose.js";
import { interpretMap } from "./composition/map-interpretation.js";
import { environment2 } from "./env2.js";
import { TILE } from "./environment-layer.js";

vi.mock("./composition/compose.js", async (importOriginal) => {
  const real = await importOriginal<typeof composition>();
  return { ...real, compose: vi.fn(real.compose) };
});

/** A 2D context that takes every call and draws nothing. */
const blank: unknown = new Proxy(() => undefined, {
  get: (_, name) => (name === Symbol.toPrimitive ? () => 0 : blank),
  apply: () => blank,
  set: () => true,
});

interface FakeImage {
  readonly at: Point;
  visible: boolean;
}
interface Point {
  readonly x: number;
  readonly y: number;
}

/** A scene that keeps the textures made and the images shown, and draws nothing. */
function fakeScene(): {
  readonly scene: Phaser.Scene;
  readonly live: Set<string>;
  readonly images: Set<FakeImage>;
} {
  const live = new Set<string>();
  const images = new Set<FakeImage>();
  const image = (x: number, y: number, key: string): unknown => {
    const shown: FakeImage = { at: { x, y }, visible: true };
    images.add(shown);
    const self = {
      texture: { key },
      frame: { name: "" },
      setOrigin: () => self,
      setScale: () => self,
      setDepth: () => self,
      setTint: () => self,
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
  const scene = {
    add: { image },
    textures: {
      createCanvas: (key: string) => {
        live.add(key);
        return { context: blank, refresh: () => undefined, add: () => undefined };
      },
      remove: (key: string) => {
        live.delete(key);
      },
    },
  };
  return { scene: scene as unknown as Phaser.Scene, live, images };
}

const map = fileMap("jungle-ruins");
if (map === undefined) {
  throw new Error("no jungle-ruins");
}
const world: Box = { left: 0, top: 0, right: map.width, bottom: map.height };
const corner: Box = { left: 0, top: 0, right: 640, bottom: 360 };

describe("environment layer", () => {
  it("composes once per map load, and a still camera bakes nothing new", () => {
    vi.mocked(compose).mockClear();
    const { scene } = fakeScene();
    const layer = environment2(interpretMap(map), Infinity).layer(scene, world);
    layer.update(corner, 1, 1, 0, true);
    const baked = layer.cost().tilesBaked;
    expect(baked).toBeGreaterThan(0);
    for (let frame = 1; frame < 100; frame += 1) {
      layer.update(corner, 1, 1, frame / 60, true);
    }
    expect(compose).toHaveBeenCalledTimes(1);
    expect(layer.cost().tilesBaked).toBe(baked);
    expect(layer.cost().firstViewMs).toBeDefined();
    layer.destroy();
  });

  it("bakes and shows only the tiles near the camera", () => {
    const { scene, images } = fakeScene();
    const layer = environment2(interpretMap(map), Infinity).layer(scene, world);
    layer.update(corner, 1, 1, 0, true);
    const reach = (at: Point): boolean => at.x < corner.right + TILE && at.y < corner.bottom + TILE;
    expect([...images].every(({ at }) => reach(at))).toBe(true);
    const far: Box = {
      left: world.right - 640,
      top: world.bottom - 360,
      right: world.right,
      bottom: world.bottom,
    };
    layer.update(far, 1, 1, 0, true);
    const nearTiles = [...images].filter(({ at }) => at.x === 0 && at.y === 0);
    expect(nearTiles.length).toBeGreaterThan(0);
    expect(nearTiles.every(({ visible }) => !visible)).toBe(true);
    layer.destroy();
  });

  it("frees every texture on destroy", () => {
    const { scene, live, images } = fakeScene();
    const layer = environment2(interpretMap(map), Infinity).layer(scene, world);
    layer.update(corner, 1, 1, 0, false);
    expect(layer.cost().textureBytes).toBeGreaterThan(0);
    expect(live.size).toBeGreaterThan(0);
    layer.destroy();
    expect(layer.cost().textureBytes).toBe(0);
    expect(live.size).toBe(0);
    expect(images.size).toBe(0);
  });
});
