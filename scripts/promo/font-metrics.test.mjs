import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

import { advances } from "./font-metrics.mjs";

/** @param {string} name */
const font = (name) => fileURLToPath(new URL(`fonts/${name}`, import.meta.url));

describe("advances (#4830)", () => {
  it("reads each character's width in ems from the font", () => {
    const [w, i] = advances(font("Cinzel.ttf"), "Wi");
    // A W is a wide capital, an i a narrow one.
    expect(w).toBeGreaterThan(0.8);
    expect(i).toBeLessThan(0.4);
    expect(advances(font("Cinzel.ttf"), "WiW")).toEqual([w, i, w]);
  });

  it("has every glyph the captions, the address and the wordmark use", () => {
    expect(advances(font("Cinzel.ttf"), "… .").every((w) => w > 0)).toBe(true);
    expect(advances(font("AlegreyaSans-Regular.ttf"), "enteee.github.io/VibeWars")).toHaveLength(
      25,
    );
    expect(advances(font("CinzelDecorative-Bold.ttf"), "VibeWars")).toHaveLength(8);
  });

  it("refuses a character the font has no glyph for", () => {
    expect(() => advances(font("Cinzel.ttf"), "日")).toThrow(/no glyph for "日"/);
  });
});
