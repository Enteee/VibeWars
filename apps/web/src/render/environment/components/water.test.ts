import { describe, expect, it } from "vitest";

import { FRIEND_COLOUR, HAND, wheelDistance } from "../../colour-wheel.js";
import { relativeLuminance } from "../../luminance.test-support.js";
import { ZONE_LOOK } from "../../zone-look.js";
import { SHARED } from "../materials/library.js";
import { mixTone } from "../materials/tones.js";
import { GLOW_ALPHA } from "./water.js";

/** `colour`'s CIE lightness L*, 0 black to 100 white. */
function lightness(colour: number): number {
  const y = relativeLuminance(colour);
  return y > 216 / 24389 ? 116 * Math.cbrt(y) - 16 : (24389 / 27) * y;
}

/** `colour`'s chroma: its brightest channel less its dimmest, 0 to 1. */
function chroma(colour: number): number {
  const channels = [16, 8, 0].map((at) => ((colour >> at) & 0xff) / 255);
  return Math.max(...channels) - Math.min(...channels);
}

describe("a glow pool's tones (#5149)", () => {
  it("reads at least 30 L* over plain shallow water", () => {
    const sheet = mixTone(SHARED.shallow, SHARED.glow, GLOW_ALPHA);
    expect(lightness(sheet) - lightness(SHARED.shallow)).toBeGreaterThanOrEqual(30);
  });

  it("stays quieter than a spring zone: its brightest tone lower and greyer than the spring's", () => {
    const spring = ZONE_LOOK.spring;
    const springBrightest =
      lightness(spring.edge) > lightness(spring.fill) ? spring.edge : spring.fill;
    for (const tone of [SHARED.glow, SHARED.glowCell]) {
      expect(lightness(tone)).toBeLessThan(lightness(springBrightest));
      expect(chroma(tone)).toBeLessThan(chroma(springBrightest));
    }
  });

  it("keeps a hand's width from the friend blue", () => {
    for (const tone of [SHARED.glow, SHARED.glowCell]) {
      expect(wheelDistance(tone, FRIEND_COLOUR), `#${tone.toString(16)}`).toBeGreaterThan(HAND);
    }
  });
});
