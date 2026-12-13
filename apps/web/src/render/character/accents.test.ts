import { describe, expect, it } from "vitest";

import { PROFESSIONS, type ProfessionId } from "@vibewars/game-core";

import { SECONDARY_ACCENTS, accentOf } from "./accents.js";

describe("secondary accents (#4175, #5183)", () => {
  it("gives every secondary its own accent tone, and none without a secondary", () => {
    const professions = Object.keys(PROFESSIONS) as ProfessionId[];
    const tones = professions.map((profession) => accentOf(profession)?.tone);
    expect(tones.every((tone) => tone !== undefined)).toBe(true);
    expect(new Set(tones).size).toBe(professions.length);
    expect(accentOf(undefined)).toBeUndefined();
  });

  it("keeps each secondary's accent as the stacker's outfits had it", () => {
    expect(SECONDARY_ACCENTS).toEqual({
      warrior: { kind: "belt", tone: 0xc8ccd4 },
      ranger: { kind: "trim", tone: 0x6a9a48 },
      monk: { kind: "sash", tone: 0xf2ecdc },
      necromancer: { kind: "belt", tone: 0xd8d0b8 },
      mesmer: { kind: "sash", tone: 0xb06ae0 },
      elementalist: { kind: "trim", tone: 0xff9040 },
      assassin: { kind: "belt", tone: 0xc03040 },
      ritualist: { kind: "sash", tone: 0x40d0b8 },
      paragon: { kind: "trim", tone: 0xf0c850 },
      dervish: { kind: "sash", tone: 0xe0a040 },
    });
  });
});
