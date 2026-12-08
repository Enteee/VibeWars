import { BIOMES, type Biome } from "@vibewars/game-maps/schema";
import { describe, expect, it } from "vitest";

import {
  bakeCoverMask,
  COVER_CELL,
  crackCover,
  bakeNatural,
  bakeTile,
  noiseP,
  voronoiPattern,
  type TilePixels,
} from "./bake-tile.js";
import { mapVariant } from "./map-variant.js";
import { NATURAL, TILE, material, type Material } from "./materials.js";

/** The study's lit floor p95 luminance per biome (docs/art/texture-pack-study.md, Readability). */
const STUDY_P95: Record<Biome, number> = {
  hall: 0.048,
  heights: 0.032,
  wilds: 0.04,
  desert: 0.097,
  volcanic: 0.027,
  snow: 0.068,
  marsh: 0.023,
  jungle: 0.049,
  coast: 0.074,
  cavern: 0.026,
};

const floorOf = (biome: Biome): TilePixels =>
  bakeTile(material(biome, "floor", mapVariant(`${biome}-test`), null));

/** Every arena and training map's floor, as the cover mask reads it. */
const MAPS = import.meta.glob<{
  readonly id: string;
  readonly biome: Biome;
  readonly width: number;
  readonly height: number;
}>(
  [
    "../../../../../packages/game-maps/maps/*/map.json",
    "../../../../../packages/game-maps/training/*/map.json",
  ],
  {
    eager: true,
    import: "default",
  },
);

/** The widest square of the mask, in world units, that its first cover leaves wholly bare. */
function widestBare({ data, w, h }: ReturnType<typeof bakeCoverMask>): number {
  const side = new Uint16Array(w * h);
  let widest = 0;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const at = y * w + x;
      if ((data[at * 4] ?? 0) >= 128) continue;
      const left = x === 0 ? 0 : (side[at - 1] ?? 0);
      const up = y === 0 ? 0 : (side[at - w] ?? 0);
      const corner = x === 0 || y === 0 ? 0 : (side[at - w - 1] ?? 0);
      side[at] = 1 + Math.min(left, up, corner);
      widest = Math.max(widest, side[at] ?? 0);
    }
  }
  return widest * COVER_CELL;
}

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

/** The mean, over the tile's 4x4 texel windows, of each one's luminance std-dev over its mean. */
function fineGrain(t: TilePixels): number {
  let sum = 0;
  for (let y = 0; y < TILE; y += 4) {
    for (let x = 0; x < TILE; x += 4) {
      const lums: number[] = [];
      for (let j = 0; j < 4; j++) {
        for (let i = 0; i < 4; i++) {
          lums.push(luminance(t, ((y + j) * TILE + x + i) * 4));
        }
      }
      const mean = lums.reduce((a, b) => a + b, 0) / lums.length;
      const variance = lums.reduce((a, l) => a + (l - mean) ** 2, 0) / lums.length;
      sum += Math.sqrt(variance) / mean;
    }
  }
  return sum / (TILE / 4) ** 2;
}

/** The tile's bytes hashed (FNV-1a), to pin a bake. */
function fnv(t: TilePixels): number {
  let h = 2166136261;
  for (const v of t) {
    h = Math.imul(h ^ v, 16777619);
  }
  return h >>> 0;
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

  // A gap in the cover shows the bare floor: without fine detail, Moss Vale's
  // read as a smudge (#4849). Before, the wilds maps' floors measured 0.15-0.19.
  it("gives every wilds map's bare floor fine grain, so a gap reads as earth", () => {
    for (const map of Object.values(MAPS).filter((m) => m.biome === "wilds")) {
      const tile = bakeTile(material("wilds", "floor", mapVariant(map.id), null));
      expect(fineGrain(tile), map.id).toBeGreaterThan(0.2);
    }
  });

  it("bakes every other biome's floor as before the wilds grain (#4849)", () => {
    const before: Record<Exclude<Biome, "wilds">, number> = {
      hall: 2234323824,
      heights: 674032752,
      desert: 1413931873,
      volcanic: 3365558230,
      snow: 443543262,
      marsh: 2978207761,
      jungle: 841784257,
      coast: 3643276385,
      cavern: 1202982911,
    };
    for (const [biome, hash] of Object.entries(before)) {
      expect(fnv(floorOf(biome as Biome)), biome).toBe(hash);
    }
  });
});

describe("material (#4309)", () => {
  it("takes the Ascent act's tones, so Hall of Heroes stays pale stone", () => {
    const variant = mapVariant("hall-of-heroes-king");
    const heavenly = material("hall", "floor", variant, "heavenly").palette;
    const plain = material("hall", "floor", variant, null).palette;
    expect(heavenly).not.toEqual(plain);
    const mean = (tile: TilePixels): number =>
      Array.from({ length: TILE * TILE }, (_, i) => luminance(tile, i * 4)).reduce(
        (a, b) => a + b,
      ) /
      (TILE * TILE);
    const volcanic = bakeTile(material("hall", "floor", variant, "volcanic"));
    expect(mean(bakeTile(material("hall", "floor", variant, "heavenly")))).toBeGreaterThan(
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

  it("leaves a wilds or desert map's floor bare only in gaps, never a wide dark blob (#4806)", () => {
    const floors = Object.values(MAPS).filter(
      (map) => map.biome === "wilds" || map.biome === "desert",
    );
    expect(floors.length).toBeGreaterThan(0);
    const blobs = floors
      .map((map) => ({
        id: map.id,
        widest: widestBare(
          bakeCoverMask(map.biome, mapVariant(map.id).seed, map.width, map.height),
        ),
      }))
      .filter(({ widest }) => widest > 160);
    expect(blobs).toEqual([]);
  });

  it("covers a snow map's floor whole: its river ice read as a smudge in any gap (#4859)", () => {
    const snow = Object.values(MAPS).filter((map) => map.biome === "snow");
    expect(snow.length).toBeGreaterThan(0);
    for (const map of snow) {
      const mask = bakeCoverMask(map.biome, mapVariant(map.id).seed, map.width, map.height);
      expect(
        mask.data.filter((_, i) => i % 4 === 0).every((v) => v === 255),
        map.id,
      ).toBe(true);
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
      for (const slot of ["floor", "top", "face"] as const) {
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
