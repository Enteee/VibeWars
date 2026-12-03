import type { StatusId } from "@vibewars/game-core";
import { describe, expect, it } from "vitest";

import { effectMarks } from "./effect-marks.js";

/** GW1's effect marks on another unit's bar (#4629): one per kind, in a fixed order. */

function statuses(...ids: StatusId[]): { readonly id: StatusId }[] {
  return ids.map((id) => ({ id }));
}

describe("effectMarks", () => {
  it("gives none for no statuses", () => {
    expect(effectMarks([])).toEqual([]);
  });

  it("maps each category to its mark", () => {
    expect(effectMarks(statuses("shadow-refuge"))).toEqual(["enchantment"]);
    expect(effectMarks(statuses("shroud-of-silence"))).toEqual(["hex"]);
    expect(effectMarks(statuses("bleeding"))).toEqual(["condition"]);
    expect(effectMarks(statuses("weapon-of-warding"))).toEqual(["weapon-spell"]);
  });

  it("keeps the bar's order, whatever order they were applied in", () => {
    expect(
      effectMarks(statuses("weapon-of-warding", "bleeding", "shroud-of-silence", "shadow-refuge")),
    ).toEqual(["enchantment", "hex", "condition", "weapon-spell"]);
  });

  it("shows a kind once, never a count", () => {
    expect(effectMarks(statuses("bleeding", "poison", "bleeding"))).toEqual(["condition"]);
  });

  it("gives no mark for a stance, a shout or an echo", () => {
    expect(effectMarks(statuses("dash", "fall-back", "aggressive-refrain"))).toEqual([]);
  });
});
