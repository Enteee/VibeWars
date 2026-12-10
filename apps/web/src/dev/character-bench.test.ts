import { describe, expect, it } from "vitest";

import { stackLookKey } from "../render/stack-atlas.js";
import { CHARACTER_DEFINITIONS } from "../render/character/registry.js";
import { rosterLooks, slicesOf } from "./character-bench.js";

describe("rosterLooks (#5067)", () => {
  it("seats every profession with a character definition, armed, in 16 distinct looks", () => {
    const looks = rosterLooks();
    expect(looks).toHaveLength(16);
    expect(new Set(looks.map(stackLookKey)).size).toBe(16);
    for (const profession of CHARACTER_DEFINITIONS.keys()) {
      const seated = looks.filter((look) => look.primary === profession);
      expect(seated).toHaveLength(2);
      expect(seated.every((look) => look.armed)).toBe(true);
    }
    expect(
      looks.filter(
        (look) => look.primary !== undefined && !CHARACTER_DEFINITIONS.has(look.primary),
      ),
    ).toHaveLength(16 - 2 * CHARACTER_DEFINITIONS.size);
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
