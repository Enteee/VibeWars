import {
  INSIGNIAS,
  OFFHANDS,
  PROFESSIONS,
  SKILLS_BY_ID,
  STATUS_DEFINITIONS,
  UNIVERSAL_RUNES,
  WEAPONS,
  WEAPON_MODS,
  getAttribute,
} from "@vibewars/game-core";
import { afterEach, describe, expect, it } from "vitest";

import { ARENA_CARDS } from "../net/maps.js";
import { TRAINING_MAPS } from "../training/maps.js";
import ar from "./locales/ar/ui.js";
import fa from "./locales/fa/ui.js";
import he from "./locales/he/ui.js";
import {
  ENGLISH_NAMES,
  attributeName,
  itemName,
  mapName,
  professionName,
  runeName,
  setGameNames,
  skillName,
  statusName,
  type GameNames,
} from "./game-names.js";

afterEach(() => {
  setGameNames(ENGLISH_NAMES);
});

describe("game-data names (#2663)", () => {
  it("are the game data's own names in English", () => {
    for (const skill of SKILLS_BY_ID.values()) {
      expect(skillName(skill.id)).toBe(skill.name);
    }
    for (const status of Object.values(STATUS_DEFINITIONS)) {
      expect(statusName(status.id)).toBe(status.name);
    }
    for (const profession of Object.values(PROFESSIONS)) {
      expect(professionName(profession.id)).toBe(profession.name);
      for (const attribute of profession.attributes) {
        expect(attributeName(attribute.id)).toBe(attribute.name);
      }
    }
    expect(professionName("common")).toBe("Common");
    for (const item of [
      ...Object.values(WEAPONS),
      ...Object.values(OFFHANDS),
      ...Object.values(INSIGNIAS),
      ...Object.values(UNIVERSAL_RUNES),
      ...WEAPON_MODS,
    ]) {
      expect(itemName(item.id)).toBe(item.name);
    }
    for (const map of [...ARENA_CARDS, ...TRAINING_MAPS.values()]) {
      expect(mapName(map.id)).toBe(map.name);
    }
  });

  it("give every item its own id: one table holds them all", () => {
    const ids = [
      ...Object.keys(WEAPONS),
      ...Object.keys(OFFHANDS),
      ...Object.keys(INSIGNIAS),
      ...Object.keys(UNIVERSAL_RUNES),
      ...WEAPON_MODS.map((mod) => mod.id),
    ];
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("show an id the data lacks as itself", () => {
    expect(skillName("no-such-skill")).toBe("no-such-skill");
    expect(mapName("no-such-map")).toBe("no-such-map");
  });

  it("show an id that is an Object key as itself, never the prototype's (#2786)", () => {
    for (const id of ["constructor", "__proto__", "toString", "hasOwnProperty"]) {
      expect(skillName(id)).toBe(id);
      expect(statusName(id)).toBe(id);
      expect(itemName(id)).toBe(id);
      expect(mapName(id)).toBe(id);
    }
  });

  it("come from the picked language's table", () => {
    const de: GameNames = {
      ...ENGLISH_NAMES,
      skills: { ...ENGLISH_NAMES.skills, "monk.healing-breeze": "Heilende Brise" },
      maps: { ...ENGLISH_NAMES.maps, "arena-long-hall": "Lange Halle" },
    };
    setGameNames(de);
    expect(skillName("monk.healing-breeze")).toBe("Heilende Brise");
    expect(mapName("arena-long-hall")).toBe("Lange Halle");
  });

  it("name a rune with its tier", () => {
    expect(runeName({ kind: "universal", runeId: "vigor", tier: "superior" })).toBe(
      "Superior Rune of Vigor",
    );
    expect(runeName({ kind: "universal", runeId: "vitae", tier: "minor" })).toBe("Rune of Vitae");
    const attribute = Object.values(PROFESSIONS)[0]?.attributes[0];
    expect(attribute).toBeDefined();
    if (attribute !== undefined) {
      expect(runeName({ kind: "attribute", attributeId: attribute.id, tier: "major" })).toBe(
        `Major Rune of ${getAttribute(attribute.id)?.name ?? ""}`,
      );
    }
  });
});

describe("ar, fa and he UI lines (#4767)", () => {
  it("name professions, skills and insignias as their game data does, never in English", () => {
    const names = [
      ...Object.values(PROFESSIONS).map((profession) => profession.name),
      ...[...SKILLS_BY_ID.values()].map((skill) => skill.name),
      ...Object.values(INSIGNIAS).map((insignia) => insignia.name),
    ].map((name) => name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
    const english = new RegExp(`\\b(?:${names.join("|")})\\b`);
    const found: string[] = [];
    for (const [code, catalog] of Object.entries({ ar, fa, he })) {
      for (const [key, value] of Object.entries(catalog)) {
        // `keys.*` name keyboard keys, and Escape is a key as well as a skill.
        const text = typeof value === "string" ? value : Object.values(value).join("\n");
        const match = key.startsWith("keys.") ? null : english.exec(text);
        if (match !== null) found.push(`${code} ${key}: ${match[0]}`);
      }
    }
    expect(found).toEqual([]);
  });
});
