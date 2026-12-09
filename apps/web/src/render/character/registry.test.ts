import { describe, expect, it } from "vitest";

import { CHARACTER_DEFINITIONS, weaponDrawing } from "./registry.js";

describe("weaponDrawing (#4920)", () => {
  it("bakes a registered look's weapon into its figure, with no mark apart", () => {
    expect(weaponDrawing("dervish", CHARACTER_DEFINITIONS)).toBe("figure");
  });

  it("draws a legacy look's weapon as a mark: unregistered, or no profession", () => {
    expect(weaponDrawing("warrior", CHARACTER_DEFINITIONS)).toBe("mark");
    expect(weaponDrawing("dervish", new Map())).toBe("mark");
    expect(weaponDrawing(undefined, CHARACTER_DEFINITIONS)).toBe("mark");
  });
});

describe("CHARACTER_DEFINITIONS (#4919)", () => {
  it("draws the Dervish live, by its definition", () => {
    expect(CHARACTER_DEFINITIONS.get("dervish")?.id).toBe("dervish");
  });
});
