import { BIOMES, type Biome } from "@vibewars/game-maps/schema";
import { describe, expect, it } from "vitest";

import {
  crackCover,
  bakeNatural,
  bakeTile,
  noiseP,
  voronoiPattern,
  type TilePixels,
} from "./bake-tile.js";
import { mapVariant } from "./map-variant.js";
import { NATURAL, TILE, material, type Material, type Slot } from "./materials.js";

/** The slots a biome bakes. */
const SLOTS: readonly Slot[] = ["top", "face"];

/** Biome `biome`'s wall top or face tile. */
const tileOf = (biome: Biome, slot: Slot): TilePixels =>
  bakeTile(material(biome, slot, mapVariant(`${biome}-test`), null));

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

describe("the periodic helpers (#4309)", () => {
  const at = Array.from({ length: 16 }, (_, i) => (i * 0.37) % 1);

  it("give the same noise one period over", () => {
    for (const freq of [2, 4, 7]) {
      for (const u of at) {
        const v = 1 - u;
        expect(noiseP(11, u + 1, v, freq)).toBeCloseTo(noiseP(11, u, v, freq), 9);
        expect(noiseP(11, u, v + 1, freq)).toBeCloseTo(noiseP(11, u, v, freq), 9);
      }
    }
  });

  it("give the same Voronoi cell one period over", () => {
    for (const [n, hexRows] of [
      [4, false],
      [6, true],
    ] as const) {
      const cellAt = voronoiPattern(5, n, 0.5, hexRows);
      for (const u of at) {
        const px = Math.floor(u * TILE);
        const py = TILE - 1 - px;
        const cell = cellAt(px, py);
        for (const other of [cellAt(px + TILE, py), cellAt(px, py + TILE)]) {
          expect(other.id).toBe(cell.id);
          expect(other.edge).toBeCloseTo(cell.edge, 6);
        }
      }
    }
  });
});

describe("bakeTile (#4309)", () => {
  it("bakes the same bytes from the same material", () => {
    expect(same(tileOf("hall", "top"), tileOf("hall", "top"))).toBe(true);
  });

  it("bakes an opaque wall top that wraps, in every biome", () => {
    for (const biome of BIOMES) {
      const tile = tileOf(biome, "top");
      expect(tile).toHaveLength(TILE * TILE * 4);
      expect(tile.every((v, i) => i % 4 !== 3 || v === 255)).toBe(true);
      wraps(tile);
    }
  });
});

describe("material (#4309)", () => {
  it("takes the Ascent act's tones, so Hall of Heroes stays pale stone", () => {
    const variant = mapVariant("hall-of-heroes-king");
    const heavenly = material("hall", "top", variant, "heavenly").palette;
    const plain = material("hall", "top", variant, null).palette;
    expect(heavenly).not.toEqual(plain);
    const mean = (tile: TilePixels): number =>
      Array.from({ length: TILE * TILE }, (_, i) => luminance(tile, i * 4)).reduce(
        (a, b) => a + b,
      ) /
      (TILE * TILE);
    const volcanic = bakeTile(material("hall", "top", variant, "volcanic"));
    expect(mean(bakeTile(material("hall", "top", variant, "heavenly")))).toBeGreaterThan(
      mean(volcanic) + 0.2,
    );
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

describe("crackCover (#4903)", () => {
  /** The texels at least half covered by a crack, over one tile of `m`. */
  function crackMask(m: Material): boolean[] {
    return Array.from({ length: TILE * TILE }, (_, i) => {
      const u = ((i % TILE) + 0.5) / TILE;
      const v = (Math.floor(i / TILE) + 0.5) / TILE;
      return crackCover(m.seed, m.cracks ?? 0, u, v) >= 0.5;
    });
  }

  /** The sizes of `mask`'s 8-connected runs, joined across the seam as the tile repeats. */
  function runs(mask: readonly boolean[]): number[] {
    const seen = new Set<number>();
    const sizes: number[] = [];
    mask.forEach((cracked, start) => {
      if (!cracked || seen.has(start)) {
        return;
      }
      seen.add(start);
      const stack = [start];
      let size = 0;
      for (let at = stack.pop(); at !== undefined; at = stack.pop()) {
        size++;
        for (const dy of [-1, 0, 1]) {
          for (const dx of [-1, 0, 1]) {
            const x = ((((at % TILE) + dx) % TILE) + TILE) % TILE;
            const y = (((Math.floor(at / TILE) + dy) % TILE) + TILE) % TILE;
            const next = y * TILE + x;
            if (mask[next] === true && !seen.has(next)) {
              seen.add(next);
              stack.push(next);
            }
          }
        }
      }
      sizes.push(size);
    });
    return sizes;
  }

  it("draws cracks as lines, not dashes: few crack texels lie in specks of 3 or fewer", () => {
    // The hard cut it replaced left up to 37% of a tile's crack in specks.
    let checked = 0;
    for (const biome of BIOMES) {
      for (const slot of SLOTS) {
        const m = material(biome, slot, mapVariant(`${biome}-test`), null);
        const sizes = runs(crackMask(m));
        const total = sizes.reduce((sum, size) => sum + size, 0);
        if (total === 0) {
          continue;
        }
        checked++;
        const specks = sizes.filter((size) => size <= 3).reduce((sum, size) => sum + size, 0);
        expect(specks / total, `${biome} ${slot}`).toBeLessThan(0.1);
      }
    }
    expect(checked).toBeGreaterThan(10);
  });

  it("covers nothing on a material without cracks", () => {
    expect(crackCover(7, 0, 0.3, 0.6)).toBe(0);
  });
});
