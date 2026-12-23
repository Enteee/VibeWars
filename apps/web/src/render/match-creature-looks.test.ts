import { describe, expect, it } from "vitest";

import { IMPLEMENTED_SKILLS } from "@vibewars/game-core";

import "../net/loaded-maps.test-support.js";
import { fileMap } from "../net/maps.js";
import { matchCreatureLooks } from "./match-creature-looks.js";

const looks = (...args: Parameters<typeof matchCreatureLooks>): string[] =>
  [...matchCreatureLooks(...args)].sort();

describe("matchCreatureLooks (#4172)", () => {
  it("gives a necromancer every minion and horror its skills can raise", () => {
    expect(looks(["necromancer"], undefined)).toEqual([
      "bone-fiend",
      "bone-horror",
      "bone-minion",
      "flesh-golem",
      "jagged-horror",
      "shambling-horror",
      "vampiric-horror",
    ]);
  });

  it("gives a ritualist its spirits and a ranger its spirits and pets, a secondary too", () => {
    expect(looks(["ritualist"], undefined)).toEqual(["binding-spirit"]);
    expect(looks(["ranger"], undefined)).toEqual(["beast", "nature-spirit"]);
    expect(looks(["warrior", "ritualist"], undefined)).toEqual(["binding-spirit"]);
  });

  it("dresses every spirit by its attribute's profession: a ritualist's a ghost, a ranger's a wisp (#4428)", () => {
    /** Each spirit template's look and the attribute its health scales with. */
    const spirits: { readonly look: unknown; readonly attribute: string }[] = [];
    const walk = (value: unknown): void => {
      if (Array.isArray(value)) {
        value.forEach(walk);
        return;
      }
      if (typeof value !== "object" || value === null) {
        return;
      }
      const record = value as Record<string, unknown>;
      if (record.kind === "spirit" && "look" in record) {
        spirits.push({ look: record.look, attribute: JSON.stringify(record.maxHealth) });
      }
      Object.values(record).forEach(walk);
    };
    walk(IMPLEMENTED_SKILLS);
    expect(spirits.length).toBeGreaterThan(20);
    for (const { look, attribute } of spirits) {
      const profession = /"attributeId":"(\w+)\./.exec(attribute)?.[1];
      expect(profession === "ritualist" || profession === "ranger", attribute).toBe(true);
      expect(look, attribute).toBe(profession === "ritualist" ? "binding-spirit" : "nature-spirit");
    }
  });

  it("gives nothing for professions with no summons, nor for none", () => {
    expect(looks(["warrior", "monk", "mesmer", "elementalist", undefined], undefined)).toEqual([]);
    expect(looks([], undefined)).toEqual([]);
  });

  it("adds what the map places: guards, a guild lord, priests, a Ghostly Hero", () => {
    expect(looks([], fileMap("guild-hall-isle"))).toEqual(["guard", "guild-lord", "priest"]);
    expect(looks([], fileMap("barrow-field"))).toEqual(["ghostly-hero", "priest"]);
    expect(looks([], fileMap("arena-crossroads"))).toEqual([]);
  });
});
