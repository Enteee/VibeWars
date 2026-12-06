import { BIOMES } from "@vibewars/game-maps/schema";
import { describe, expect, it } from "vitest";

import { fogTintOf } from "./ascent-act.js";
import { FOG_COLOUR, FOG_CROWN } from "./atmosphere.js";
import { DECK_TOP } from "./structure-art.js";
import { deckTopBody } from "./texture-pack/materials.js";

/** A colour's brightness, the three channels summed. */
const light = (colour: number) => ((colour >> 16) & 255) + ((colour >> 8) & 255) + (colour & 255);

describe("an Ascent act's fog (#3589)", () => {
  it("keeps the plain cool grey off the Ascent, and tints the underworld's banks cold", () => {
    expect(fogTintOf(null, "hall").body).toBe(FOG_COLOUR);
    expect(fogTintOf("underworld", "hall").body).toBe(0x3d5560);
  });

  it("gives every act a crown paler than its bank", () => {
    for (const act of ["volcanic", "underworld", "heavenly"] as const) {
      const { body, crown } = fogTintOf(act, "hall");
      expect(light(crown), act).toBeGreaterThan(light(body));
    }
  });
});

describe("a biome's fog (#4859)", () => {
  it("lays pale mist on the snow, never darker than a snow drift's top", () => {
    const snow = fogTintOf(null, "snow");
    expect(snow).toEqual({ body: 0xeef3f8, crown: 0xffffff });
    expect(light(snow.body)).toBeGreaterThanOrEqual(
      light(deckTopBody(DECK_TOP.drift, "snow", null)),
    );
    expect(light(snow.crown)).toBeGreaterThan(light(snow.body));
  });

  it("keeps the plain cool grey in every other biome", () => {
    for (const biome of BIOMES.filter((biome) => biome !== "snow")) {
      expect(fogTintOf(null, biome), biome).toEqual({ body: FOG_COLOUR, crown: FOG_CROWN });
    }
  });

  it("lets an act's tint win over the snow's", () => {
    expect(fogTintOf("underworld", "snow")).toEqual(fogTintOf("underworld", "hall"));
  });
});
