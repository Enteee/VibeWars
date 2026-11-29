import { describe, expect, it } from "vitest";

import { mapVariant } from "./map-variant.js";

describe("mapVariant (#4309)", () => {
  it("gives ashen-courtyard the study's seed, scale and wear", () => {
    const variant = mapVariant("ashen-courtyard");
    expect(variant.seed).toBe(2825759366);
    expect(variant.scaleK).toBeCloseTo(1.06, 2);
    expect(variant.wearK).toBeCloseTo(0.86, 2);
  });

  it("keeps scale within 0.90 to 1.15 and wear within 0.75 to 1.25", () => {
    for (const id of ["moss-vale", "hollow-deep", "guild-hall-isle", "tutorial-canyon"]) {
      const { scaleK, wearK } = mapVariant(id);
      expect(scaleK).toBeGreaterThanOrEqual(0.9);
      expect(scaleK).toBeLessThan(1.15);
      expect(wearK).toBeGreaterThanOrEqual(0.75);
      expect(wearK).toBeLessThan(1.25);
    }
  });
});
