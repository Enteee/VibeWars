import { describe, expect, it } from "vitest";

import type { ProfessionId } from "@vibewars/game-core";

import { CHARACTER_DEFINITIONS, weaponDrawing, type WeaponHolder } from "./registry.js";

describe("weaponDrawing (#4920)", () => {
  const holding = (
    profession: ProfessionId | undefined,
    weaponId: string | undefined,
    offhandId?: string,
  ): WeaponHolder => ({ profession, weaponId, offhandId });

  it("bakes a registered look's weapon into its figure, with no mark apart", () => {
    expect(weaponDrawing(holding("dervish", "scythe"), CHARACTER_DEFINITIONS)).toBe("figure");
  });

  it("bakes the Warrior's signature sword and shield into its figure (#5035)", () => {
    expect(weaponDrawing(holding("warrior", "sword", "shield"), CHARACTER_DEFINITIONS)).toBe(
      "figure",
    );
  });

  it("draws any Warrior loadout but sword and shield as a mark, never half baked (#5035)", () => {
    for (const [weaponId, offhandId] of [
      ["sword", undefined],
      ["axe", "shield"],
      ["hammer", undefined],
      ["sword", "focus"],
      [undefined, "shield"],
    ] as const) {
      expect(
        weaponDrawing(holding("warrior", weaponId, offhandId), CHARACTER_DEFINITIONS),
        `${String(weaponId)}+${String(offhandId)}`,
      ).toBe("mark");
    }
  });

  it("draws a legacy look's weapon as a mark: unregistered, or no profession", () => {
    expect(weaponDrawing(holding("monk", "scythe"), CHARACTER_DEFINITIONS)).toBe("mark");
    expect(weaponDrawing(holding("dervish", "scythe"), new Map())).toBe("mark");
    expect(weaponDrawing(holding(undefined, "scythe"), CHARACTER_DEFINITIONS)).toBe("mark");
  });

  it("draws any weapon but the figure's own, or any off-hand, as a mark (#4919)", () => {
    expect(weaponDrawing(holding("dervish", "sword"), CHARACTER_DEFINITIONS)).toBe("mark");
    expect(weaponDrawing(holding("dervish", "sword", "shield"), CHARACTER_DEFINITIONS)).toBe(
      "mark",
    );
    expect(weaponDrawing(holding("dervish", "staff", "focus"), CHARACTER_DEFINITIONS)).toBe("mark");
    expect(weaponDrawing(holding("dervish", "scythe", "shield"), CHARACTER_DEFINITIONS)).toBe(
      "mark",
    );
    expect(weaponDrawing(holding("dervish", undefined), CHARACTER_DEFINITIONS)).toBe("mark");
  });
});

describe("CHARACTER_DEFINITIONS (#4919)", () => {
  it("draws the Dervish and the Warrior live, by their definitions (#5035)", () => {
    expect(CHARACTER_DEFINITIONS.get("dervish")?.id).toBe("dervish");
    expect(CHARACTER_DEFINITIONS.get("warrior")?.id).toBe("warrior");
  });
});
