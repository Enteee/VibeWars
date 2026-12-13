import { describe, expect, it } from "vitest";

import type { CharacterDefinition } from "../definition.js";
import { GUARD } from "../definitions/guard.js";
import { WARRIOR } from "../definitions/warrior.js";

/** A component of `definition`, by id. */
function component(definition: CharacterDefinition, id: string) {
  const found = definition.components.find((c) => c.id === id);
  if (found === undefined) throw new Error(`${definition.id} has no ${id}`);
  return found;
}

describe("the plate (#5035, #5191)", () => {
  it("dresses the Warrior and the Guard in the one library plate", () => {
    for (const id of ["leg-r", "leg-l", "tassets", "torso", "belt", "helm"]) {
      expect(component(GUARD, id), id).toEqual(component(WARRIOR, id));
    }
  });

  it("pads the Warrior's upper arms in its cloth and the Guard's in its lining", () => {
    for (const id of ["arm-r", "arm-l"]) {
      const upper = (definition: CharacterDefinition) =>
        component(definition, id).geometry.h000?.find((s) => s.id === "upper-arm")?.material;
      expect(upper(WARRIOR), id).toBe("cloth-cloth");
      expect(upper(GUARD), id).toBe("cloth-lining");
    }
  });

  it("poses the weapon each wears and the Warrior's cape, the Guard wearing none", () => {
    const stand = (definition: CharacterDefinition) =>
      Object.keys(definition.poses.find((p) => p.id === "stand")?.transforms ?? {});
    expect(stand(WARRIOR)).toContain("sword");
    expect(stand(WARRIOR)).toContain("cape");
    expect(stand(GUARD)).toContain("spear");
    expect(stand(GUARD)).not.toContain("cape");
  });
});
