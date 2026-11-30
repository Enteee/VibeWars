import { ASCENT_ACTS, BIOMES, DECK_LOOKS, TRANSITION_LOOKS } from "@vibewars/game-maps/schema";
import { describe, expect, it } from "vitest";

import { materialsOf, pitFloor, pitWall, tunnelMouth, type MapLook } from "./arena-palette.js";
import { LUMINANCE_FLOOR, relativeLuminance } from "./luminance.test-support.js";

/** Every biome, plain and in each of the Ascent's acts. */
const LOOKS: readonly MapLook[] = BIOMES.flatMap((biome) => [
  { biome, ascentAct: null },
  ...ASCENT_ACTS.map((ascentAct) => ({ biome, ascentAct })),
]);

/**
 * Each solid colour a static structure is filled in, by name, in `look`:
 * walls, decks, ramps and lifts, pits and their tunnels' mouths. Shadows
 * drawn at alpha 0.5 or under are not here: the lift's platform shadow
 * (`LIFT_SHADOW`, 0.12-0.35) and its pad's rim (`PAD_RIM_ALPHA`, 0.45).
 */
function structureFills(look: MapLook): readonly (readonly [string, number])[] {
  const { palette, deck, transition } = materialsOf(look);
  return [
    ["wallTop", palette.wallTop],
    ["wallFace", palette.wallFace],
    ["support", palette.support],
    ["deckTop", palette.deckTop],
    ["slab", palette.slab],
    ["rampTop", palette.rampTop],
    ["rampPanel", palette.rampPanel],
    ["rampChevron", palette.rampChevron],
    ["pitFloor", pitFloor(palette)],
    ["pitWall", pitWall(palette)],
    ["tunnelMouth", tunnelMouth(palette)],
    ...DECK_LOOKS.flatMap((name) => [
      [`deck.${name}.top`, deck[name].top] as const,
      [`deck.${name}.side`, deck[name].side] as const,
    ]),
    ...TRANSITION_LOOKS.flatMap((name) => [
      [`transition.${name}.top`, transition[name].top] as const,
      [`transition.${name}.side`, transition[name].side] as const,
    ]),
  ];
}

describe("structure colours (#4380)", () => {
  it("fills no static structure darker than the luminance floor, on any map: nothing is ever black", () => {
    const dark = LOOKS.flatMap((look) =>
      structureFills(look)
        .filter(([, colour]) => relativeLuminance(colour) < LUMINANCE_FLOOR)
        .map(
          ([name, colour]) =>
            `${look.biome}/${String(look.ascentAct)} ${name} #${colour.toString(16).padStart(6, "0")}`,
        ),
    );
    expect(dark).toEqual([]);
  });

  it("finds the old lift shaft and tunnel mouth too dark", () => {
    expect(relativeLuminance(0x0d1016)).toBeLessThan(LUMINANCE_FLOOR);
    expect(relativeLuminance(0x05070a)).toBeLessThan(LUMINANCE_FLOOR);
  });
});
