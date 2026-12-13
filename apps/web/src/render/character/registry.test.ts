import { describe, expect, it } from "vitest";

import { CREATURE_LOOKS, type ProfessionId } from "@vibewars/game-core";

import { characterGrip } from "./atlas.js";
import { defineCharacter } from "./definition.js";
import { ASSASSIN } from "./definitions/assassin.js";
import {
  CHARACTER_DEFINITIONS,
  CREATURE_DEFINITIONS,
  weaponDrawing,
  type WeaponHolder,
} from "./registry.js";

describe("CREATURE_DEFINITIONS (#5191)", () => {
  it("keys creature looks only, the guard among them", () => {
    for (const look of CREATURE_DEFINITIONS.keys()) {
      expect(CREATURE_LOOKS, look).toContain(look);
    }
    expect(CREATURE_DEFINITIONS.get("guard")?.id).toBe("guard");
  });

  it("draws the guard with a spear and a kite shield, no cape: never a player's sword and heater", () => {
    const guard = CREATURE_DEFINITIONS.get("guard");
    const slots = guard?.components.map((c) => c.slot) ?? [];
    expect(slots).not.toContain("cape");
    expect(guard?.components.find((c) => c.slot === "main-weapon")?.weapon).toBe("spear");
    expect(guard?.components.find((c) => c.slot === "off-hand")?.offhand).toBe("shield");
  });

  it("draws the guild lord with a cape, a crest and a sword, no shield (#5192)", () => {
    const lord = CREATURE_DEFINITIONS.get("guild-lord");
    expect(lord?.id).toBe("guild-lord");
    const slots = lord?.components.map((c) => c.slot) ?? [];
    expect(slots).toContain("cape");
    expect(slots).not.toContain("off-hand");
    expect(lord?.components.some((c) => c.id === "crest")).toBe(true);
    expect(lord?.components.find((c) => c.slot === "main-weapon")?.weapon).toBe("sword");
  });

  it("draws the priest hooded with a staff, no cape and no team colour: never a player Monk (#5193)", () => {
    const priest = CREATURE_DEFINITIONS.get("priest");
    expect(priest?.id).toBe("priest");
    const slots = priest?.components.map((c) => c.slot) ?? [];
    expect(slots).toContain("hood");
    expect(slots).not.toContain("cape");
    expect(slots).not.toContain("off-hand");
    expect(priest?.components.find((c) => c.slot === "main-weapon")?.weapon).toBe("staff");
    expect(JSON.stringify(priest?.components)).not.toContain('"tone":"team"');
  });

  it("draws the ghostly hero in plate with an axe, no cape and no shield, see-through (#5194)", () => {
    const ghost = CREATURE_DEFINITIONS.get("ghostly-hero");
    expect(ghost?.id).toBe("ghostly-hero");
    const slots = ghost?.components.map((c) => c.slot) ?? [];
    expect(slots).not.toContain("cape");
    expect(slots).not.toContain("off-hand");
    expect(ghost?.components.find((c) => c.slot === "main-weapon")?.weapon).toBe("axe");
    expect(ghost?.palette.cloth).toBe("#8fa3b8");
    expect(ghost?.alpha).toBe(0.75);
  });
});

describe("a definition's alpha (#5194)", () => {
  it("is 1 for every body and creature but the ghostly hero's 0.75", () => {
    const all = [...Object.values(CHARACTER_DEFINITIONS), ...CREATURE_DEFINITIONS.values()];
    for (const definition of all) {
      expect(definition.alpha, definition.id).toBeGreaterThan(0);
      expect(definition.alpha, definition.id).toBeLessThanOrEqual(1);
      expect(definition.alpha, definition.id).toBe(definition.id === "ghostly-hero" ? 0.75 : 1);
    }
  });

  it("is refused outside (0, 1] when the definition loads, never clamped", () => {
    for (const alpha of [0, -0.5, 1.5, Number.NaN]) {
      expect(() => defineCharacter({ ...ASSASSIN, alpha }), String(alpha)).toThrow(
        /character "assassin": its alpha is .*, not in \(0, 1\]/,
      );
    }
    expect(defineCharacter({ ...ASSASSIN, alpha: 0.5 }).alpha).toBe(0.5);
  });
});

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

  it("bakes the Paragon's signature spear and shield into its figure (#5178)", () => {
    expect(weaponDrawing(holding("paragon", "spear", "shield"), CHARACTER_DEFINITIONS)).toBe(
      "figure",
    );
  });

  it("draws any Paragon loadout but spear and shield as a mark, never half baked (#5178)", () => {
    for (const [weaponId, offhandId] of [
      ["spear", undefined],
      ["sword", "shield"],
      ["sword", undefined],
      ["recurve-bow", undefined],
      ["wand", "focus"],
      [undefined, "shield"],
    ] as const) {
      expect(
        weaponDrawing(holding("paragon", weaponId, offhandId), CHARACTER_DEFINITIONS),
        `${String(weaponId)}+${String(offhandId)}`,
      ).toBe("mark");
    }
  });

  it("bakes the Ranger's signature recurve bow into its figure (#5050)", () => {
    expect(weaponDrawing(holding("ranger", "recurve-bow"), CHARACTER_DEFINITIONS)).toBe("figure");
  });

  it("draws any Ranger loadout but the bow alone as a mark, never half baked (#5050)", () => {
    for (const [weaponId, offhandId] of [
      ["recurve-bow", "focus"],
      ["longbow", undefined],
      ["sword", undefined],
      ["spear", "shield"],
      [undefined, undefined],
    ] as const) {
      expect(
        weaponDrawing(holding("ranger", weaponId, offhandId), CHARACTER_DEFINITIONS),
        `${String(weaponId)}+${String(offhandId)}`,
      ).toBe("mark");
    }
  });

  it("bakes the casters' signature wand and focus into their figures (#5066, #5083, #5088, #5156, #5176)", () => {
    for (const profession of [
      "monk",
      "necromancer",
      "mesmer",
      "elementalist",
      "ritualist",
    ] as const) {
      expect(
        weaponDrawing(holding(profession, "wand", "focus"), CHARACTER_DEFINITIONS),
        profession,
      ).toBe("figure");
    }
  });

  it("draws any caster loadout but wand and focus as a mark, never half baked (#5066, #5083, #5088, #5156, #5176)", () => {
    for (const profession of [
      "monk",
      "necromancer",
      "mesmer",
      "elementalist",
      "ritualist",
    ] as const) {
      for (const [weaponId, offhandId] of [
        ["wand", undefined],
        ["wand", "shield"],
        ["staff", undefined],
        ["sword", "focus"],
        [undefined, "focus"],
      ] as const) {
        expect(
          weaponDrawing(holding(profession, weaponId, offhandId), CHARACTER_DEFINITIONS),
          `${profession} ${String(weaponId)}+${String(offhandId)}`,
        ).toBe("mark");
      }
    }
  });

  it("bakes the Assassin's pair of daggers into its figure, one in each hand (#5171)", () => {
    expect(weaponDrawing(holding("assassin", "daggers"), CHARACTER_DEFINITIONS)).toBe("figure");
    const daggers = ASSASSIN.components.filter((c) => c.weapon === "daggers");
    expect(daggers.map((c) => [c.slot, c.anchor])).toEqual([
      ["main-weapon", "weapon-grip"],
      ["off-hand", "offhand-grip"],
    ]);
  });

  it("draws any Assassin loadout but the daggers alone as a mark, never half baked (#5171)", () => {
    for (const [weaponId, offhandId] of [
      ["daggers", "shield"],
      ["sword", undefined],
      ["spear", "shield"],
      ["recurve-bow", undefined],
      [undefined, undefined],
    ] as const) {
      expect(
        weaponDrawing(holding("assassin", weaponId, offhandId), CHARACTER_DEFINITIONS),
        `${String(weaponId)}+${String(offhandId)}`,
      ).toBe("mark");
    }
  });

  it("draws the weapon of a body with no profession as a mark", () => {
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
  it("draws the Dervish, the Warrior, the Ranger, the Monk, the Necromancer, the Mesmer, the Elementalist, the Assassin, the Ritualist and the Paragon live, by their definitions (#5171, #5176, #5178)", () => {
    expect(CHARACTER_DEFINITIONS.dervish.id).toBe("dervish");
    expect(CHARACTER_DEFINITIONS.warrior.id).toBe("warrior");
    expect(CHARACTER_DEFINITIONS.ranger.id).toBe("ranger");
    expect(CHARACTER_DEFINITIONS.monk.id).toBe("monk");
    expect(CHARACTER_DEFINITIONS.necromancer.id).toBe("necromancer");
    expect(CHARACTER_DEFINITIONS.mesmer.id).toBe("mesmer");
    expect(CHARACTER_DEFINITIONS.elementalist.id).toBe("elementalist");
    expect(CHARACTER_DEFINITIONS.assassin.id).toBe("assassin");
    expect(CHARACTER_DEFINITIONS.ritualist.id).toBe("ritualist");
    expect(CHARACTER_DEFINITIONS.paragon.id).toBe("paragon");
  });
});

describe("characterGrip for every definition (#4922)", () => {
  it("finds both hands' grips in every heading and pose of every registered definition", () => {
    // Any loadout but the signature one holds its items at the grips, in either hand.
    for (const [profession, definition] of Object.entries(CHARACTER_DEFINITIONS)) {
      for (const { id: pose } of definition.poses) {
        for (let bucket = 0; bucket < 16; bucket += 1) {
          for (const hand of ["r", "l"] as const) {
            expect(
              () => characterGrip(definition, bucket, pose, hand),
              `${profession} ${pose} ${String(bucket)} ${hand}`,
            ).not.toThrow();
          }
        }
      }
    }
  });
});
