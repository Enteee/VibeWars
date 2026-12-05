import { ASCENT_ACTS, BIOMES, type AscentAct } from "@vibewars/game-maps/schema";
import { describe, expect, it } from "vitest";

import { grade, tonesOf } from "../arena-palette.js";
import type { TilePixels } from "./bake-tile.js";
import { bakeGround } from "./ground-bake.js";
import { mapVariant } from "./map-variant.js";
import { deckBody, material, rgb } from "./materials.js";

/** WCAG relative luminance of texel `i`. */
function luminance(t: TilePixels, i: number): number {
  const f = (v: number): number => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * f(t[i] ?? 0) + 0.7152 * f(t[i + 1] ?? 0) + 0.0722 * f(t[i + 2] ?? 0);
}

const meanLuminance = (t: TilePixels): number => {
  let sum = 0;
  for (let i = 0; i < t.length; i += 4) sum += luminance(t, i);
  return sum / (t.length / 4);
};

const meanColour = (t: TilePixels): readonly [number, number, number] => {
  const sum = [0, 0, 0];
  for (let i = 0; i < t.length; i += 4) {
    for (let c = 0; c < 3; c++) sum[c] = (sum[c] ?? 0) + (t[i + c] ?? 0);
  }
  const n = t.length / 4;
  return [(sum[0] ?? 0) / n, (sum[1] ?? 0) / n, (sum[2] ?? 0) / n];
};

const ACTS: readonly (AscentAct | null)[] = [null, ...ASCENT_ACTS];

describe("a stone deck's top (#4799)", () => {
  const cases = BIOMES.flatMap((biome) => ACTS.map((ascentAct) => ({ biome, ascentAct })));
  const baked = ({ biome, ascentAct }: (typeof cases)[number]) =>
    bakeGround({ mapId: `${biome}-test`, biome, ascentAct, width: 256, height: 256, zones: [] });

  const lit = cases.filter(({ ascentAct }) => ascentAct !== "heavenly");
  it.each(lit)("is lighter than the floor under it: $biome, $ascentAct", (look) => {
    const ground = baked(look);
    expect(meanLuminance(ground.decks.stone.pixels)).toBeGreaterThan(
      meanLuminance(ground.floor.pixels),
    );
  });

  // Heavenly's floor is lighter than any baked stone top, and its decks are
  // the biome's stone until #4801 gives them the act's: on most biomes they
  // don't yet tell apart from the floor.
  const pale = cases.filter(({ ascentAct }) => ascentAct === "heavenly");
  const apart = new Set<string>(["wilds", "desert", "volcanic", "snow", "cavern"]);
  const tellsApart = (look: (typeof cases)[number]): void => {
    const ground = baked(look);
    expect(
      Math.abs(meanLuminance(ground.decks.stone.pixels) - meanLuminance(ground.floor.pixels)),
    ).toBeGreaterThanOrEqual(0.1);
  };
  it.each(pale.filter(({ biome }) => apart.has(biome)))(
    "tells apart from the pale floor under it: $biome, $ascentAct",
    tellsApart,
  );
  it.fails.each(pale.filter(({ biome }) => !apart.has(biome)))(
    "tells apart from the pale floor under it (#4801): $biome, $ascentAct",
    tellsApart,
  );

  // The same pattern in a new tone: its joints and shading darken the deck's
  // mean off its cells' colour as much as they darken the wall top's. Its
  // joints and moss keep their colour rather than scale with the cells, so
  // the deck strays by up to an eighth of the range.
  it.each(cases)("is the wall top's pattern in the deck's stone: $biome, $ascentAct", (look) => {
    const ground = baked(look);
    const top = material(look.biome, "top", mapVariant(`${look.biome}-test`), look.ascentAct);
    const shaded = meanColour(ground.top.pixels);
    const tone = rgb(grade(deckBody("stone", tonesOf(look.biome, look.ascentAct))));
    const mean = meanColour(ground.decks.stone.pixels);
    for (let c = 0; c < 3; c++) {
      const expected = ((tone[c] ?? 0) * (shaded[c] ?? 0)) / (top.palette.base[c] ?? 1);
      expect(Math.abs((mean[c] ?? 0) - expected), `channel ${String(c)}`).toBeLessThanOrEqual(32);
    }
  });
});
