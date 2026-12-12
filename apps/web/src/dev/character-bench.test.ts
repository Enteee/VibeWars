import { describe, expect, it } from "vitest";
import { PROFESSIONS } from "@vibewars/game-core";

import { stackLookKey } from "../render/stack-atlas.js";
import { CHARACTER_DEFINITIONS } from "../render/character/registry.js";
import { rosterLooks, slicesOf } from "./character-bench.js";

describe("rosterLooks (#5067)", () => {
  it("seats every profession with a character definition, armed, in 16 distinct looks (#5176)", () => {
    const looks = rosterLooks();
    expect(looks).toHaveLength(16);
    expect(new Set(looks.map(stackLookKey)).size).toBe(16);
    for (const profession of CHARACTER_DEFINITIONS.keys()) {
      expect(looks.some((look) => look.primary === profession)).toBe(true);
    }
    for (const look of looks) {
      const defined = look.primary !== undefined && CHARACTER_DEFINITIONS.has(look.primary);
      expect(look.armed, look.primary).toBe(defined);
    }
  });

  it("goes round the professions, the enemy side carrying on where the ally side stopped (#5176)", () => {
    const primaries = rosterLooks().map((look) => look.primary);
    const professions = Object.keys(PROFESSIONS);
    expect(new Set(primaries.slice(0, 8)).size).toBe(8);
    expect(new Set(primaries.slice(8)).size).toBe(8);
    expect(new Set(primaries)).toEqual(new Set(professions));
  });

  it("gives the legacy pipeline the same seats, only without the primaries slices cannot draw", () => {
    const looks = rosterLooks();
    const slices = slicesOf(looks);
    expect(new Set(slices.map(stackLookKey)).size).toBe(16);
    slices.forEach((look, seat) => {
      const drawn = looks[seat];
      const defined = drawn?.primary !== undefined && CHARACTER_DEFINITIONS.has(drawn.primary);
      expect(look).toEqual(defined ? { ...drawn, primary: undefined } : drawn);
    });
  });
});
