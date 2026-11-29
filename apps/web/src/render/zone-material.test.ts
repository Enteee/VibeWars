import { pointInPolygon, ZONE_KINDS } from "@vibewars/game-core";
import { describe, expect, it } from "vitest";

import type { MapWater, MapZone } from "./arena-snapshot.js";
import { shoreDistance } from "./water-shape.js";
import {
  materialAlpha,
  paintZoneMaterial,
  ZONE_MATERIAL_REACH,
  zoneMaterialField,
} from "./zone-material.js";
import { shoreMaterialOf, zoneMaterialOf } from "./zone-material-art.js";

const zone = (kind: MapZone["kind"]): MapZone => ({
  kind,
  layer: 1,
  area: {
    kind: "polygon",
    points: [
      { x: 100, y: 100 },
      { x: 230, y: 110 },
      { x: 250, y: 200 },
      { x: 120, y: 190 },
    ],
  },
});

const SCALE = 1;

describe("zone materials (#4311)", () => {
  it("covers its polygon and a reach past it, no more", () => {
    const art = zoneMaterialOf(zone("scorched"), 0);
    expect(art.bounds.left).toBe(100 - ZONE_MATERIAL_REACH);
    expect(art.bounds.width).toBe(150 + 2 * ZONE_MATERIAL_REACH);
  });

  it.each(ZONE_KINDS)(
    "%s ends in a soft edge: nothing past 12 u, whole at its centroid",
    (kind) => {
      const art = zoneMaterialOf(zone(kind), 3);
      const { width, height, field } = zoneMaterialField(art, SCALE);
      const { data } = paintZoneMaterial(art, SCALE);
      const at = (wx: number, wy: number): number =>
        Math.floor(wy - art.bounds.top) * width + Math.floor(wx - art.bounds.left);
      expect(materialAlpha(field[at(art.centroid.x, art.centroid.y)] ?? 0)).toBeGreaterThan(0.9);
      for (let y = 0; y < height; y += 1) {
        for (let x = 0; x < width; x += 1) {
          const p = { x: art.bounds.left + x + 0.5, y: art.bounds.top + y + 0.5 };
          if (!pointInPolygon(p, art.outline) && shoreDistance(p, art.outline) > 12) {
            expect(data[(y * width + x) * 4 + 3]).toBe(0);
          }
        }
      }
    },
  );

  it("is deterministic per zone, and differs between zones", () => {
    const one = paintZoneMaterial(zoneMaterialOf(zone("mire"), 2), SCALE).data;
    const again = paintZoneMaterial(zoneMaterialOf(zone("mire"), 2), SCALE).data;
    const other = paintZoneMaterial(zoneMaterialOf(zone("mire"), 5), SCALE).data;
    expect(again).toEqual(one);
    expect(other).not.toEqual(one);
  });

  it("draws no ring in its edge colour: its rim is no brighter than its middle", () => {
    const art = zoneMaterialOf(zone("grove"), 1);
    const { width, field } = zoneMaterialField(art, SCALE);
    const { data } = paintZoneMaterial(art, SCALE);
    let rim = 0;
    let rimCount = 0;
    let middle = 0;
    let middleCount = 0;
    field.forEach((v, i) => {
      const lum = (data[i * 4] ?? 0) + (data[i * 4 + 1] ?? 0) + (data[i * 4 + 2] ?? 0);
      if (v > 0.38 && v < 0.56) {
        rim += lum;
        rimCount += 1;
      } else if (v > 0.9) {
        middle += lum;
        middleCount += 1;
      }
    });
    expect(width).toBeGreaterThan(0);
    expect(rim / rimCount).toBeLessThan((middle / middleCount) * 1.15);
  });
});

describe("a shallow water's bank (#4311)", () => {
  const water = (depth: MapWater["depth"]): MapWater => ({
    layer: 0,
    depth,
    area: { kind: "rect", x: 100, y: 100, width: 300, height: 200 },
  });
  const bank = (index: number): ReturnType<typeof paintZoneMaterial> => {
    const art = shoreMaterialOf(water("shallow"), index);
    if (art === undefined) {
      throw new Error("shallow water has a bank");
    }
    return paintZoneMaterial(art, SCALE);
  };

  it("is deep water's lip, not a bank: deep water has none", () => {
    expect(shoreMaterialOf(water("deep"), 0)).toBeUndefined();
  });

  it("is deterministic per water, and differs between waters", () => {
    expect(bank(1).data).toEqual(bank(1).data);
    expect(bank(2).data).not.toEqual(bank(1).data);
  });

  it("is foam at the edge and clear in the middle, so the water's own fill shows", () => {
    const { width, data } = bank(0);
    const alphaAt = (wx: number, wy: number): number =>
      data[((wy - 100 + ZONE_MATERIAL_REACH) * width + (wx - 100 + ZONE_MATERIAL_REACH)) * 4 + 3] ??
      0;
    expect(alphaAt(250, 200)).toBe(0);
    let foam = 0;
    for (let x = 100; x < 400; x += 1) {
      foam = Math.max(foam, alphaAt(x, 102), alphaAt(x, 298));
    }
    expect(foam).toBeGreaterThan(100);
  });
});
