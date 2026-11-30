import { describe, expect, it } from "vitest";

import { WEAPON_MARK_GEOMETRY } from "./weapon-mark-geometry.js";
import { armItemOf } from "./arm-geometry.js";
import { anchorOn, heldItems } from "./held-item-geometry.js";
import { HELD_ITEMS } from "./held-pose.js";

const ITEMS = heldItems(WEAPON_MARK_GEOMETRY);
const IDS = [...Object.keys(WEAPON_MARK_GEOMETRY), "shield", "focus"];

describe("held item geometry (#4348)", () => {
  it("has geometry and a carry key frame for every weapon, the shield and the focus", () => {
    expect(IDS).toHaveLength(16);
    for (const id of IDS) {
      expect(ITEMS.keysOf(id)).toContain("carry");
      for (const key of ITEMS.keysOf(id)) {
        const parts = ITEMS.partsOf(id, key);
        expect(parts.length, `${id} ${key}`).toBeGreaterThan(0);
        for (const part of parts) {
          expect(part.slices.length, `${id} ${key}`).toBeGreaterThan(0);
        }
      }
    }
  });

  it("gives a dropped weapon a lying frame, and the off-hands none", () => {
    for (const id of Object.keys(WEAPON_MARK_GEOMETRY)) {
      expect(ITEMS.keysOf(id)).toContain("drop");
    }
    expect(ITEMS.keysOf("shield")).not.toContain("drop");
    expect(ITEMS.keysOf("focus")).not.toContain("drop");
  });

  it("holds daggers and fists in both hands, a bow in the left, a sword in the right", () => {
    const hands = (id: string): string[] => ITEMS.partsOf(id, "carry").map((p) => p.hand);
    expect(hands("daggers")).toEqual(["r", "l"]);
    expect(hands("unarmed")).toEqual(["r", "l"]);
    expect(hands("longbow")).toEqual(["l"]);
    expect(hands("sword")).toEqual(["r"]);
    expect(hands("shield")).toEqual(["l"]);
  });

  it("stands a spear taller than a sword and slices a bow in many lifts", () => {
    const lifts = (id: string): number => ITEMS.partsOf(id, "carry")[0]?.slices.length ?? 0;
    expect(lifts("spear")).toBeGreaterThan(lifts("sword"));
    expect(lifts("longbow")).toBeGreaterThan(10);
  });

  it("draws the string and the arrow on a drawn bow, not on a resting one", () => {
    const tones = (key: string): Set<string> =>
      new Set(ITEMS.partsOf("shortbow", key)[0]?.slices.map((s) => s.tone));
    expect(tones("carry").has("string")).toBe(true);
    expect(tones("full").has("metal")).toBe(true);
    expect(tones("carry").has("metal")).toBe(false);
  });

  it("gives the recurve pale limb tips and the hornbow a bone grip", () => {
    const tones = (id: string): Set<string> =>
      new Set(ITEMS.partsOf(id, "carry")[0]?.slices.map((s) => s.tone));
    expect(tones("recurve-bow").has("bone")).toBe(true);
    expect(tones("hornbow").has("bone")).toBe(true);
    expect(tones("longbow").has("bone")).toBe(false);
  });

  it("carries the team accent on every item that is held in a grip", () => {
    for (const id of IDS) {
      const tones = new Set(ITEMS.partsOf(id, "carry")[0]?.slices.map((s) => s.tone));
      if (id !== "wand" && id !== "unarmed" && id !== "focus") {
        expect(tones.has("accent"), id).toBe(true);
      }
    }
  });

  it("moves the hand anchor with height and build, never the item", () => {
    const base = { sh: 1, lean: 0.04, hs: 1 };
    const [x, y, z] = anchorOn([0.5, 0.7, 13], base);
    const tall = anchorOn([0.5, 0.7, 13], { ...base, hs: 1.08 });
    const heavy = anchorOn([0.5, 0.7, 13], { sh: 1.24, lean: 0.12, hs: 1 });
    expect(tall[2]).toBeGreaterThan(z);
    expect(heavy[1]).toBeGreaterThan(y);
    expect(heavy[0]).toBeGreaterThan(x);
  });
});

describe("held parts, built once (#4432)", () => {
  it("hands back the same parts for an item and key, the arms' too: a frame asks for them again", () => {
    const arm = armItemOf("average", "average");
    for (const [id, key] of [
      ["sword", "carry"],
      [arm, HELD_ITEMS.keysOf(arm)[0] ?? ""],
    ] as const) {
      const parts = HELD_ITEMS.partsOf(id, key);
      expect(parts.length, `${id} ${key}`).toBeGreaterThan(0);
      expect(HELD_ITEMS.partsOf(id, key), `${id} ${key}`).toBe(parts);
    }
  });
});
