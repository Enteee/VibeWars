import { ASCENT_ACTS, BIOMES, type AscentAct, type Biome } from "@vibewars/game-maps/schema";
import { describe, expect, it } from "vitest";

import { grade } from "../arena-palette.js";
import { bakeTile, type TilePixels } from "./bake-tile.js";
import { bakeGround } from "./ground-bake.js";
import { mapVariant } from "./map-variant.js";
import { material, rgb, stoneDeckBody } from "./materials.js";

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

  // Heavenly's floor is lighter than any baked stone top, so its decks tell
  // apart by being darker on most biomes, lighter on snow and coast: the
  // written rule (Q292, visual-style.md §1b), the lip carrying the height.
  const pale = cases.filter(({ ascentAct }) => ascentAct === "heavenly");
  it.each(pale)("tells apart from the pale floor under it: $biome, $ascentAct", (look) => {
    const ground = baked(look);
    expect(
      Math.abs(meanLuminance(ground.decks.stone.pixels) - meanLuminance(ground.floor.pixels)),
    ).toBeGreaterThanOrEqual(0.07);
  });

  // The same pattern in a new tone: its joints and shading darken the deck's
  // mean off its cells' colour as much as they darken the wall top's. Its
  // joints and moss keep their colour rather than scale with the cells, so
  // the deck strays by up to an eighth of the range.
  it.each(cases)("is the wall top's pattern in the deck's stone: $biome, $ascentAct", (look) => {
    const ground = baked(look);
    const top = material(look.biome, "top", mapVariant(`${look.biome}-test`), look.ascentAct);
    const shaded = meanColour(ground.top.pixels);
    const tone = rgb(grade(stoneDeckBody(look.biome, look.ascentAct)));
    const mean = meanColour(ground.decks.stone.pixels);
    for (let c = 0; c < 3; c++) {
      const expected = ((tone[c] ?? 0) * (shaded[c] ?? 0)) / (top.palette.base[c] ?? 1);
      expect(Math.abs((mean[c] ?? 0) - expected), `channel ${String(c)}`).toBeLessThanOrEqual(32);
    }
  });
});

/** A packed-earth deck top's mean luminance and its spread before #4809 dressed it. */
const FLAT_EARTH: Record<Biome, { readonly mean: number; readonly spread: number }> = {
  hall: { mean: 0.1726, spread: 0.0259 },
  heights: { mean: 0.1684, spread: 0.0249 },
  wilds: { mean: 0.1573, spread: 0.0247 },
  desert: { mean: 0.1965, spread: 0.0288 },
  volcanic: { mean: 0.1096, spread: 0.019 },
  snow: { mean: 0.1941, spread: 0.0275 },
  marsh: { mean: 0.1503, spread: 0.0247 },
  jungle: { mean: 0.1737, spread: 0.0263 },
  coast: { mean: 0.1674, spread: 0.0254 },
  cavern: { mean: 0.1131, spread: 0.0197 },
};

const spreadLuminance = (t: TilePixels): number => {
  const mean = meanLuminance(t);
  let sum = 0;
  for (let i = 0; i < t.length; i += 4) sum += (luminance(t, i) - mean) ** 2;
  return Math.sqrt(sum / (t.length / 4));
};

describe("a packed-earth deck top (#4809)", () => {
  const cases = BIOMES.flatMap((biome) => ACTS.map((ascentAct) => ({ biome, ascentAct })));

  // Grain, pebbles and a slow drift, so a terrace reads dressed at walk
  // level; its mean stays where it was, so it stays the lightest plane.
  it.each(cases)("varies at least half again as much, same mean: $biome, $ascentAct", (look) => {
    const ground = bakeGround({
      mapId: `${look.biome}-test`,
      ...look,
      width: 256,
      height: 256,
      zones: [],
    });
    const flat = FLAT_EARTH[look.biome];
    expect(spreadLuminance(ground.decks.earth.pixels)).toBeGreaterThanOrEqual(1.5 * flat.spread);
    expect(Math.abs(meanLuminance(ground.decks.earth.pixels) - flat.mean)).toBeLessThanOrEqual(
      0.02,
    );
  });
});

describe("a wilds or desert map's bare floor (#4806)", () => {
  // Where the cover thins, the floor shows: wilds earth at no less than 60 %
  // of its covers' luminance, desert hardpan a step darker than its sand
  // (40 %), so a gap reads as earth or hardpan, not a hole.
  const share = { wilds: 0.6, desert: 0.4 } as const;
  it.each(["wilds", "desert"] as const)("is a step below its covers' luminance: %s", (biome) => {
    const ground = bakeGround({
      mapId: `${biome}-test`,
      biome,
      ascentAct: null,
      width: 256,
      height: 256,
      zones: [],
    });
    const cover = (meanLuminance(ground.coverA.pixels) + meanLuminance(ground.coverB.pixels)) / 2;
    expect(meanLuminance(ground.floor.pixels)).toBeGreaterThanOrEqual(share[biome] * cover);
  });

  // A wall's top is never darker than the ground it stands on (visual-style
  // §6), however far the bare floor was lifted.
  it.each(["wilds", "desert"] as const)("is no brighter than a wall's top: %s", (biome) => {
    const variant = mapVariant(`${biome}-test`);
    const floor = bakeTile(material(biome, "floor", variant, null));
    const top = bakeTile(material(biome, "top", variant, null));
    expect(meanLuminance(top)).toBeGreaterThanOrEqual(meanLuminance(floor));
  });
});

describe("a snow map's cover (#4859)", () => {
  // Its second cover patched the snow with umber dirt, blobs a few hundred
  // units across that read as smudges; now it is paler, cooler snow.
  it("patches the snow with something no darker and cool, never earth", () => {
    const ground = bakeGround({
      mapId: "snow-test",
      biome: "snow",
      ascentAct: null,
      width: 256,
      height: 256,
      zones: [],
    });
    expect(meanLuminance(ground.coverB.pixels)).toBeGreaterThanOrEqual(
      meanLuminance(ground.coverA.pixels),
    );
    const [r, , b] = meanColour(ground.coverB.pixels);
    expect(b).toBeGreaterThan(r);
  });
});
