import { ASCENT_ACTS, type Biome, BIOMES } from "@vibewars/game-maps/schema";
import { describe, expect, it } from "vitest";

import { BIOME, type MapLook, materialsOf } from "./arena-palette.js";
import {
  DRESSING,
  groundTileKey,
  MARK_MAX,
  paintDressing,
  type DressingCanvas,
} from "./ground-dressing.js";
import { HAND, SIGNALS, wheelDistance } from "./signal-hues.test-support.js";

/** A canvas that keeps every call, with the fill and stroke it was made in. */
function recorder(): DressingCanvas & { readonly calls: string[] } {
  const calls: string[] = [];
  const canvas = {
    calls,
    fillStyle: "",
    strokeStyle: "",
    lineWidth: 1,
    lineCap: "butt",
    beginPath: () => calls.push("begin"),
    moveTo: (x: number, y: number) => calls.push(`move ${x.toFixed(3)} ${y.toFixed(3)}`),
    lineTo: (x: number, y: number) => calls.push(`line ${x.toFixed(3)} ${y.toFixed(3)}`),
    ellipse: (x: number, y: number, rx: number, ry: number) =>
      calls.push(`ellipse ${x.toFixed(3)} ${y.toFixed(3)} ${rx.toFixed(3)} ${ry.toFixed(3)}`),
    closePath: () => calls.push("close"),
    fill: () => calls.push(`fill ${canvas.fillStyle}`),
    stroke: () => calls.push(`stroke ${canvas.strokeStyle}`),
  };
  return canvas as DressingCanvas & { readonly calls: string[] };
}

describe("ground dressing (#3484)", () => {
  /** A map of `biome` off the Heroes' Ascent. */
  const bare = (biome: Biome): MapLook => ({ biome, ascentAct: null });

  it.each(BIOMES.map((biome) => [biome] as const))(
    "paints the same %s tile every time",
    (biome) => {
      const first = recorder();
      const second = recorder();
      paintDressing(first, bare(biome));
      paintDressing(second, bare(biome));
      expect(first.calls.length).toBeGreaterThan(0);
      expect(first.calls).toEqual(second.calls);
    },
  );

  it("dresses every biome, each its own way", () => {
    for (const biome of BIOMES) {
      expect(DRESSING[biome].length, biome).toBeGreaterThan(0);
      expect(BIOME[biome].dressing, biome).toBeDefined();
    }
  });

  it("keeps every mark a mark: no side over 16 u", () => {
    for (const biome of BIOMES) {
      for (const { size } of DRESSING[biome]) {
        expect(size[1], biome).toBeLessThanOrEqual(MARK_MAX);
      }
    }
  });

  it("dresses an Ascent act's ground in a tile of its own (#3618)", () => {
    const heavenly: MapLook = { biome: "hall", ascentAct: "heavenly" };
    expect(groundTileKey(heavenly)).not.toBe(groundTileKey(bare("hall")));
  });

  it.each(
    BIOMES.flatMap((biome) =>
      [null, ...ASCENT_ACTS].map((ascentAct) => [biome, ascentAct] as const),
    ),
  )(
    "keeps every %s dressing tone, act %s, a hand's width from every signal",
    (biome, ascentAct) => {
      const { mark, accent, outline } = materialsOf({ biome, ascentAct }).dressing;
      for (const tone of [mark, accent, outline]) {
        for (const signal of SIGNALS) {
          expect(
            wheelDistance(tone, signal),
            `#${tone.toString(16)} near #${signal.toString(16)}`,
          ).toBeGreaterThan(HAND);
        }
      }
    },
  );
});
