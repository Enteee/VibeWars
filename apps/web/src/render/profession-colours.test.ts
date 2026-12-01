import { PROFESSIONS, type ProfessionId } from "@vibewars/game-core";
import { describe, expect, it } from "vitest";

import { PROFESSION_COLOUR, STACK_GLYPH_TINT, professionGlyphTint } from "./profession-colours.js";

describe("professionGlyphTint (#4520)", () => {
  it("fills a glyph in each secondary's own colour", () => {
    for (const secondary of Object.keys(PROFESSIONS) as ProfessionId[]) {
      expect(professionGlyphTint(secondary), secondary).toBe(PROFESSION_COLOUR[secondary]);
    }
  });

  it("fills it pale with no secondary", () => {
    expect(professionGlyphTint(undefined)).toBe(STACK_GLYPH_TINT);
  });
});
