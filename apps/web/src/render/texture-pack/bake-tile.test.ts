import { BIOMES, type Biome } from "@vibewars/game-maps/schema";
import { describe, expect, it } from "vitest";

import { bakeCoverMask, bakeNatural, bakeTile, type TilePixels } from "./bake-tile.js";
import { mapVariant } from "./map-variant.js";
import { NATURAL, TILE, material } from "./materials.js";

/** The study's lit floor p95 luminance per biome (docs/art/texture-pack-study.md, Readability). */
const STUDY_P95: Record<Biome, number> = {
  hall: 0.048,
  heights: 0.032,
  wilds: 0.031,
  desert: 0.065,
  volcanic: 0.027,
  snow: 0.068,
  marsh: 0.023,
  jungle: 0.049,
  coast: 0.074,
  cavern: 0.026,
};

const floorOf = (biome: Biome): TilePixels =>
  bakeTile(material(biome, "floor", mapVariant(`${biome}-test`)));

/** Mean channel difference between texels (x0, y0) and (x1, y1). */
function diff(t: TilePixels, x0: number, y0: number, x1: number, y1: number): number {
  const a = (y0 * TILE + x0) * 4;
  const b = (y1 * TILE + x1) * 4;
  let sum = 0;
  for (let c = 0; c < 3; c++) {
    sum += Math.abs((t[a + c] ?? 0) - (t[b + c] ?? 0));
  }
  return sum / 3;
}

/** The mean difference across each line between texel columns x and x + 1 (wrapping), and the same down rows. */
function lineSteps(t: TilePixels): { readonly columns: number[]; readonly rows: number[] } {
  const columns: number[] = [];
  const rows: number[] = [];
  for (let i = 0; i < TILE; i++) {
    let across = 0;
    let down = 0;
    for (let j = 0; j < TILE; j++) {
      across += diff(t, i, j, (i + 1) % TILE, j);
      down += diff(t, j, i, j, (i + 1) % TILE);
    }
    columns.push(across / TILE);
    rows.push(down / TILE);
  }
  return { columns, rows };
}

/**
 * Whether `t` wraps: the step over each seam (127 to 0) is within 10 % of
 * the largest step between two of its inner lines. Not their mean: a
 * jittered grid of stones puts a joint on every 1/n of the tile, the seam
 * among them, so a seamless seam steps as hard as a joint does, and on
 * one texel line where an inner joint may straddle two.
 */
function wraps(t: TilePixels): void {
  for (const steps of Object.values(lineSteps(t))) {
    expect(steps[TILE - 1]).toBeLessThanOrEqual(Math.max(...steps.slice(0, TILE - 1)) * 1.1);
  }
}

/** Whether two tiles are the same bytes. */
const same = (a: TilePixels, b: TilePixels): boolean => Buffer.from(a).equals(Buffer.from(b));

/** WCAG relative luminance of texel `i`. */
function luminance(t: TilePixels, i: number): number {
  const f = (v: number): number => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * f(t[i] ?? 0) + 0.7152 * f(t[i + 1] ?? 0) + 0.0722 * f(t[i + 2] ?? 0);
}

describe("bakeTile (#4309)", () => {
  it("bakes the same bytes from the same material", () => {
    expect(same(floorOf("hall"), floorOf("hall"))).toBe(true);
  });

  it("bakes an opaque tile that wraps, in every biome", () => {
    for (const biome of BIOMES) {
      const tile = floorOf(biome);
      expect(tile).toHaveLength(TILE * TILE * 4);
      expect(tile.every((v, i) => i % 4 !== 3 || v === 255)).toBe(true);
      wraps(tile);
    }
  });

  it("keeps every biome's floor no brighter than the study's lit p95", () => {
    for (const biome of BIOMES) {
      const tile = floorOf(biome);
      const lums = Array.from({ length: TILE * TILE }, (_, i) => luminance(tile, i * 4)).sort(
        (a, b) => a - b,
      );
      expect(lums[Math.floor(lums.length * 0.95)]).toBeLessThanOrEqual(STUDY_P95[biome] + 0.01);
    }
  });
});

describe("bakeNatural (#4309)", () => {
  it("bakes every natural ground the same each time, and wraps", () => {
    for (const shape of Object.values(NATURAL)) {
      const tile = bakeNatural(shape, 7);
      expect(same(tile, bakeNatural(shape, 7))).toBe(true);
      wraps(tile);
    }
  });
});

describe("bakeCoverMask (#4309)", () => {
  it("covers a map at one texel per 8 units, with stone and both covers somewhere", () => {
    const mask = bakeCoverMask("wilds", mapVariant("moss-vale").seed, 5000, 2600);
    expect([mask.w, mask.h]).toEqual([625, 325]);
    const take = mask.data.filter((_, i) => i % 4 === 0);
    const pick = mask.data.filter((_, i) => i % 4 === 1);
    expect(take.some((v) => v === 0)).toBe(true);
    expect(take.some((v) => v === 255)).toBe(true);
    expect(pick.some((v) => v === 255)).toBe(true);
  });
});
