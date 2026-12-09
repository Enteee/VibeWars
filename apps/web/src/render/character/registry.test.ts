import { describe, expect, it } from "vitest";

import { CHARACTER_DEFINITIONS, HOOK_DEFINITIONS, weaponDrawing } from "./registry.js";

describe("weaponDrawing (#4920)", () => {
  it("bakes a registered look's weapon into its figure, with no mark apart", () => {
    expect(weaponDrawing("dervish", HOOK_DEFINITIONS)).toBe("figure");
  });

  it("draws a legacy look's weapon as a mark: unregistered, or no profession", () => {
    expect(weaponDrawing("warrior", HOOK_DEFINITIONS)).toBe("mark");
    expect(weaponDrawing("dervish", CHARACTER_DEFINITIONS)).toBe("mark");
    expect(weaponDrawing(undefined, HOOK_DEFINITIONS)).toBe("mark");
  });
});
