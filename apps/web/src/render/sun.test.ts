import { describe, expect, it } from "vitest";

import { SUN_AZIMUTH_DEG, TO_SUN } from "./sun.js";

describe("sun", () => {
  it("points TO_SUN along SUN_AZIMUTH_DEG, clockwise from the top of the map", () => {
    const towards = (SUN_AZIMUTH_DEG * Math.PI) / 180;
    expect(TO_SUN.x).toBeCloseTo(Math.sin(towards), 12);
    expect(TO_SUN.y).toBeCloseTo(-Math.cos(towards), 12);
  });
});
