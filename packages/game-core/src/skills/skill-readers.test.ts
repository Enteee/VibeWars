import { describe, expect, it } from "vitest";

import { AREA_ADJACENT } from "../distances.js";
import { areaRadius } from "./area-radius.js";
import { IMPLEMENTED_SKILLS, SKILLS_BY_ID } from "./catalog.js";
import { groundReach } from "./ground-reach.js";
import { skill } from "./testing.js";

describe("areaRadius (#4142)", () => {
  it("reads a skill's own area on foes: Barrage's adjacent", () => {
    expect(areaRadius(skill("ranger.barrage"))).toBe(AREA_ADJACENT);
  });

  it("reads a splash on foes: Death Blossom's adjacent", () => {
    expect(areaRadius(skill("assassin.death-blossom"))).toBe(AREA_ADJACENT);
  });

  it("reads a ground effect's pulse: Fire Storm's", () => {
    expect(areaRadius(skill("elementalist.fire-storm"))).toBe(AREA_ADJACENT);
  });

  it("leaves out an area only on allies: Aegis", () => {
    expect(areaRadius(skill("monk.aegis"))).toBeUndefined();
  });

  it("has none for a single-target skill: Power Attack", () => {
    expect(areaRadius(skill("warrior.power-attack"))).toBeUndefined();
  });
});

describe("groundReach (#3283)", () => {
  it("reads a reach off every skill in the catalog that leaves ground", () => {
    const ground = [...SKILLS_BY_ID.values()].filter((skill) =>
      skill.effects.some((effect) => effect.kind === "create-ground-effect"),
    );
    expect(ground.length).toBeGreaterThan(20);
    for (const skill of ground) {
      expect(["allies", "foes", "all"]).toContain(groundReach(skill.id));
    }
  });

  it("reads a ward's allies, a well's foes, a trap's and a storm's foes", () => {
    expect(groundReach("elementalist.ward-against-melee")).toBe("allies");
    expect(groundReach("necromancer.well-of-darkness")).toBe("foes");
    expect(groundReach("ranger.barbed-trap")).toBe("foes");
    expect(groundReach("mesmer.chaos-storm")).toBe("foes");
    expect(groundReach("ranger.healing-spring")).toBe("allies");
  });

  it("reads all for a skill that leaves no ground", () => {
    const plain = IMPLEMENTED_SKILLS.find(
      (skill) => !skill.effects.some((effect) => effect.kind === "create-ground-effect"),
    );
    expect(groundReach(plain?.id ?? "no-such-skill")).toBe("all");
    expect(groundReach("no-such-skill")).toBe("all");
  });
});
