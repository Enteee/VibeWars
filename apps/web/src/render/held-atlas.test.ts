import { describe, expect, it } from "vitest";

import { shaftKeysOf, armClassOf, armItemOf, freeArmClass } from "./arm-geometry.js";
import { BUILD_SHAPES, HEIGHT_SCALE } from "./figure-body.js";
import type { Build, Height } from "@vibewars/game-protocol";
import { HELD_ITEMS } from "./held-pose.js";
import {
  HELD_ATLAS_HEIGHT,
  HELD_ATLAS_SIZE,
  HeldAtlas,
  heldFrameName,
  type HeldLook,
} from "./held-atlas.js";
import type { AtlasSurface, BakeContext } from "./stack-atlas.js";
import { STACK_HEADINGS } from "./sprite-stack.js";

class FakeSurface implements AtlasSurface {
  public readonly key = "held";
  public readonly frames = new Map<string, readonly [number, number, number, number]>();
  public fills = 0;
  public uploads = 0;
  public destroyed = false;
  public readonly context: BakeContext;

  public constructor() {
    const noop = (): void => undefined;
    this.context = {
      fillStyle: "",
      strokeStyle: "",
      lineWidth: 0,
      lineJoin: "miter",
      globalAlpha: 1,
      beginPath: noop,
      moveTo: noop,
      lineTo: noop,
      closePath: noop,
      fill: () => {
        this.fills += 1;
      },
      stroke: noop,
      clearRect: noop,
      save: noop,
      restore: noop,
      rect: noop,
      clip: noop,
    };
  }

  public addFrame(name: string, x: number, y: number, width: number, height: number): void {
    this.frames.set(name, [x, y, width, height]);
  }

  public refresh(): void {
    // nothing to upload
  }

  public refreshRect(): void {
    this.uploads += 1;
  }

  public mirrorRect(): void {
    // nothing to mirror
  }

  public destroy(): void {
    this.destroyed = true;
  }
}

function held(msPerFrame = 0) {
  const surfaces: FakeSurface[] = [];
  const queued: (() => void)[] = [];
  let clock = 0;
  const atlas = new HeldAtlas(
    HELD_ITEMS,
    () => {
      const surface = new FakeSurface();
      surfaces.push(surface);
      return surface;
    },
    (task) => {
      queued.push(task);
    },
    () => {
      clock += msPerFrame;
      return clock;
    },
  );
  /** Runs queued tasks until none are left. */
  const drain = (): number => {
    let tasks = 0;
    for (let next = queued.shift(); next !== undefined; next = queued.shift()) {
      next();
      tasks += 1;
    }
    return tasks;
  };
  return { atlas, surfaces, queued, drain };
}

const SWORD: HeldLook = { item: "sword", accent: 0xff0000 };

describe("HeldAtlas (#4348)", () => {
  it("bakes only the items asked for, and nothing before any is", () => {
    const { atlas, surfaces, drain } = held();
    expect(surfaces).toHaveLength(0);
    atlas.bake([SWORD]);
    drain();
    const names = [...(surfaces[0]?.frames.keys() ?? [])];
    expect(names.length).toBeGreaterThan(0);
    expect(names.every((n) => n.startsWith("sword:"))).toBe(true);
  });

  it("bakes every key frame at all 16 headings, none mirrored", () => {
    const { atlas, surfaces, drain } = held();
    atlas.bake([SWORD]);
    drain();
    const keys = HELD_ITEMS.keysOf("sword");
    expect(atlas.bakedFrames).toBe(keys.length * STACK_HEADINGS);
    for (const key of keys) {
      for (let bucket = 0; bucket < STACK_HEADINGS; bucket++) {
        expect(atlas.frame(SWORD, key, "r", bucket)?.name).toBe(
          heldFrameName(SWORD, key, "r", bucket),
        );
      }
    }
    expect(surfaces).toHaveLength(1);
  });

  it("bakes a dagger pair as two frames sets, one per hand, neither a mirror", () => {
    const { atlas, drain } = held();
    const look = { item: "daggers", accent: 1 };
    atlas.bake([look]);
    drain();
    expect(atlas.frame(look, "carry", "r", 3)).toBeDefined();
    expect(atlas.frame(look, "carry", "l", 3)).toBeDefined();
  });

  it("shows nothing for a frame not baked, and queues its item once", () => {
    const { atlas, queued, drain } = held();
    expect(atlas.frame(SWORD, "carry", "r", 0)).toBeUndefined();
    const scheduled = queued.length;
    expect(scheduled).toBe(1);
    expect(atlas.frame(SWORD, "carry", "r", 1)).toBeUndefined();
    expect(queued.length).toBe(scheduled);
    drain();
    expect(atlas.frame(SWORD, "carry", "r", 0)).toBeDefined();
  });

  it("keeps each team's accent apart", () => {
    const { atlas, drain } = held();
    atlas.bake([SWORD, { item: "sword", accent: 0x0000ff }]);
    drain();
    expect(atlas.bakedFrames).toBe(2 * HELD_ITEMS.keysOf("sword").length * STACK_HEADINGS);
  });

  it("splits a roster's bake into tasks, each short", () => {
    const { atlas, drain } = held(1);
    atlas.bake([SWORD, { item: "longbow", accent: 1 }]);
    expect(drain()).toBeGreaterThan(2);
  });

  it("bakes a roster now in one task and one upload, the same frames as in steps (#4400)", () => {
    const looks = [SWORD, { item: "longbow", accent: 1 }];
    const stepped = held(1);
    stepped.atlas.bake(looks);
    stepped.drain();
    const now = held(1);
    now.atlas.bakeNow(looks);
    expect(now.queued).toHaveLength(0);
    expect(now.surfaces[0]?.uploads).toBe(1);
    expect(now.atlas.bakedFrames).toBe(stepped.atlas.bakedFrames);
    expect([...(now.surfaces[0]?.frames.entries() ?? [])]).toEqual([
      ...(stepped.surfaces[0]?.frames.entries() ?? []),
    ]);
    now.atlas.bakeNow(looks);
    expect(now.surfaces[0]?.uploads).toBe(1);
  });

  it("bakes what a bake in steps had left at once, and its steps then draw nothing (#4400)", () => {
    const { atlas, queued, drain } = held(1);
    atlas.bake([SWORD]);
    queued.shift()?.();
    atlas.bakeNow([SWORD]);
    const frames = HELD_ITEMS.keysOf("sword").length * STACK_HEADINGS;
    expect(atlas.bakedFrames).toBe(frames);
    drain();
    expect(atlas.bakedFrames).toBe(frames);
  });

  it("draws nothing more once dropped mid-bake", () => {
    const { atlas, surfaces, queued, drain } = held(1);
    atlas.bake([SWORD]);
    queued.shift()?.();
    const drawn = atlas.bakedFrames;
    atlas.destroy();
    drain();
    expect(atlas.bakedFrames).toBe(drawn);
    expect(surfaces[0]?.destroyed).toBe(true);
    expect(atlas.frame(SWORD, "carry", "r", 0)).toBeUndefined();
  });

  it("bakes every look again on a rebuild", () => {
    const { atlas, surfaces, drain } = held();
    atlas.bake([SWORD]);
    drain();
    const first = atlas.bakedFrames;
    atlas.rebuild();
    expect(drain()).toBe(0);
    expect(surfaces).toHaveLength(2);
    expect(surfaces[0]?.destroyed).toBe(true);
    expect(atlas.bakedFrames).toBe(2 * first);
  });

  it("bakes every item in two team accents with every frame ready (8v8)", () => {
    const { atlas, drain, surfaces } = held();
    const items = Object.keys(HELD_ITEMS.items).filter((id) => HELD_ITEMS.keysOf(id).length > 0);
    const looks = [0xcc2222, 0x2255cc].flatMap((accent) => items.map((item) => ({ item, accent })));
    atlas.bake(looks);
    drain();
    let expected = 0;
    for (const look of looks) {
      for (const key of HELD_ITEMS.keysOf(look.item)) {
        for (const part of HELD_ITEMS.partsOf(look.item, key)) {
          for (let bucket = 0; bucket < STACK_HEADINGS; bucket++) {
            expected += 1;
            expect(atlas.frame(look, key, part.hand, bucket), `${look.item} ${key}`).toBeDefined();
          }
        }
      }
    }
    expect(atlas.bakedFrames).toBe(expected);
    expect(items.length).toBeGreaterThanOrEqual(16);
    const used = Math.max(...[...(surfaces[0]?.frames.values() ?? [])].map(([, y, , h]) => y + h));
    expect(used).toBeLessThanOrEqual(HELD_ATLAS_HEIGHT);
    expect(HELD_ATLAS_SIZE * HELD_ATLAS_HEIGHT * 4).toBeLessThan(22 * 1024 * 1024);
  });
});

describe("arms in the held atlas (#4349)", () => {
  const ARM: HeldLook = {
    item: armItemOf("average", "average"),
    accent: 0xff0000,
    sleeve: 0x3366cc,
    hand: 0xb89a84,
  };

  it("bakes the idle class first, the other reaches behind it", () => {
    const { atlas, surfaces, drain } = held();
    atlas.bake([ARM]);
    drain();
    expect(surfaces[0]?.frames.size).toBe(2 * STACK_HEADINGS);
    expect(atlas.frame(ARM, "carry", "r", 0)).toBeDefined();
    expect(atlas.frame(ARM, "forward", "r", 0)).toBeUndefined();
    atlas.bakeReaches([ARM]);
    drain();
    expect(atlas.frame(ARM, "forward", "r", 0)).toBeDefined();
  });

  it("bakes only the class asked for, a hand and heading each, none mirrored", () => {
    const { atlas, surfaces, drain } = held();
    expect(atlas.frame(ARM, "forward", "r", 0)).toBeUndefined();
    drain();
    const names = [...(surfaces[0]?.frames.keys() ?? [])];
    expect(names).toHaveLength(2 * STACK_HEADINGS);
    for (const hand of ["r", "l"] as const) {
      for (let bucket = 0; bucket < STACK_HEADINGS; bucket++) {
        expect(
          atlas.frame(ARM, "forward", hand, bucket),
          `${hand} ${String(bucket)}`,
        ).toBeDefined();
      }
    }
  });

  it("holds every class of sixteen arm looks in a fraction of the canvas", () => {
    const { atlas, surfaces, drain } = held();
    const looks = Array.from({ length: 16 }, (_, i) => ({ ...ARM, sleeve: 0x100000 + i }));
    atlas.bake(looks);
    atlas.bakeReaches(looks);
    drain();
    const frames = [...(surfaces[0]?.frames.values() ?? [])];
    const perLook = HELD_ITEMS.keysOf(ARM.item)
      .filter((cls) => !cls.startsWith("s:"))
      .flatMap((cls) => HELD_ITEMS.partsOf(ARM.item, cls)).length;
    expect(frames).toHaveLength(16 * perLook * STACK_HEADINGS);
    const bytes = frames.reduce((sum, [, , w, h]) => sum + w * h * 4, 0);
    expect(bytes).toBeLessThan(10 * 1024 * 1024);
  });

  it("fits every item in three accents and 24 arm looks in one atlas, every frame ready (8v8)", () => {
    const { atlas, surfaces, drain } = held();
    const items = Object.keys(HELD_ITEMS.items).filter((id) => HELD_ITEMS.keysOf(id).length > 0);
    const itemLooks = [0xcc2222, 0x2255cc, 0x22aa44].flatMap((accent) =>
      items.map((item) => ({ item, accent })),
    );
    const builds = Object.keys(BUILD_SHAPES) as Build[];
    const heights = Object.keys(HEIGHT_SCALE) as Height[];
    const armLooks: HeldLook[] = Array.from({ length: 24 }, (_, i) => ({
      item: armItemOf(
        builds[i % builds.length] ?? "average",
        heights[i % heights.length] ?? "average",
      ),
      accent: 0,
      sleeve: 0x100000 + i,
      hand: 0xb89a84 + (i % 4),
    }));
    atlas.bake([...itemLooks, ...armLooks]);
    atlas.bakeReaches(armLooks);
    // Sixteen wielders spread over the two-handers, each baking its own weapon's shafts.
    const twoHanders = Object.keys(HELD_ITEMS.items)
      .map((id) => shaftKeysOf(HELD_ITEMS, id))
      .filter((keys) => keys.length > 0);
    expect(twoHanders.length).toBeGreaterThanOrEqual(4);
    const shafts = armLooks.map((_, i) => twoHanders[i % twoHanders.length] ?? []);
    armLooks.forEach((look, i) => {
      atlas.bakeKeys(look, shafts[i] ?? []);
    });
    drain();
    for (const [i, look] of armLooks.entries()) {
      for (const cls of [
        ...HELD_ITEMS.keysOf(look.item).filter((c) => !c.startsWith("s:")),
        ...(shafts[i] ?? []),
      ]) {
        for (const part of HELD_ITEMS.partsOf(look.item, cls)) {
          for (let bucket = 0; bucket < STACK_HEADINGS; bucket++) {
            expect(atlas.frame(look, cls, part.hand, bucket), `${look.item} ${cls}`).toBeDefined();
          }
        }
      }
    }
    const used = Math.max(...[...(surfaces[0]?.frames.values() ?? [])].map(([, y, , h]) => y + h));
    expect(used).toBeLessThanOrEqual(HELD_ATLAS_HEIGHT);
  });

  it("puts the right hand on the right of the body and the left on the left", () => {
    const right = HELD_ITEMS.partsOf(ARM.item, "carry").find((p) => p.hand === "r");
    const left = HELD_ITEMS.partsOf(ARM.item, "carry").find((p) => p.hand === "l");
    const reach = (part: typeof right): number => (part?.slices.at(-1)?.poly[0]?.[1] ?? 0) * 1;
    expect(reach(right)).toBeGreaterThan(reach(left));
  });

  it("names the class a hand's anchor is in", () => {
    expect(armClassOf([0.45, 0.72, 13.4])).toBe("carry");
    expect(armClassOf([-0.15, 0.55, 21.5])).toBe("overhead");
    expect(armClassOf([0.85, 0.35, 14.5])).toBe("forward");
    expect(armClassOf([0.9, -0.4, 17], "l")).toBe("forward");
    expect(armClassOf([0.35, -0.45, 14.5])).toBe("cross");
    expect(armClassOf([0.3, 0.5, 17])).toBe("raised");
    expect(freeArmClass(1, 0)).toBe("free-a");
    expect(freeArmClass(0, 1)).toBe("free-lean");
  });
});
