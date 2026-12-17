import { getSkill } from "@vibewars/game-core";
import { describe, expect, it } from "vitest";
import { pulseTimes } from "./skill-signatures.js";
import { SATURATED_BLUE } from "./water-strikes.js";
import {
  type Shapes,
  seen,
  areaArt,
  area,
  areaShapes,
  hueOf,
  fillRecorder,
} from "./signatures/test-support.js";

const HOLY_AREAS = ["monk.symbol-of-wrath", "monk.ray-of-judgment", "monk.kirins-wrath"] as const;

describe("Smiting Prayers' areas (#5331)", () => {
  it("gives each of the three a look of its own, each from a pulsing skill", () => {
    expect(new Set(HOLY_AREAS.map(areaArt)).size).toBe(HOLY_AREAS.length);
    for (const id of HOLY_AREAS) {
      const skill = getSkill(id);
      expect(skill === undefined ? [] : pulseTimes(skill, 0), id).not.toEqual([]);
    }
  });

  it.each(HOLY_AREAS)("%s: draws while it lasts, then only its aftermath, then nothing", (id) => {
    const art = areaArt(id);
    for (const clock of [10, 10.4, 11.6, area(id, 0).endsAt - 0.5]) {
      expect(areaShapes(art, area(id, clock)).length, `${id} at ${String(clock)}`).toBeGreaterThan(
        0,
      );
    }
    const over = area(id, area(id, 0).endsAt + 0.01);
    expect(areaShapes(art, over)).toEqual([]);
    expect(seen((painter) => art.paintAftermath(painter, over, 1)).length).toBeGreaterThan(0);
    expect(seen((painter) => art.paintAftermath(painter, over, 0))).toEqual([]);
  });

  it.each(HOLY_AREAS)("%s: holds one still frame under reduced motion", (id) => {
    const art = areaArt(id);
    const still = (clock: number): Shapes =>
      areaShapes(art, area(id, clock, { reducedMotion: true }));
    expect(still(10.05).length).toBeGreaterThan(0);
    expect(still(10.05)).toEqual(still(12.7));
  });

  it.each(HOLY_AREAS)("%s: flares as a pulse lands, and never shakes the camera", (id) => {
    const art = areaArt(id);
    const pulse = area(id, 0).pulses[1] ?? 0;
    expect(areaShapes(art, area(id, pulse + 0.05))).not.toEqual(
      areaShapes(art, area(id, pulse + 0.6)),
    );
    expect(art.shake.intensity).toBe(0);
  });

  it.each(HOLY_AREAS)("%s: fades in its last second", (id) => {
    const art = areaArt(id);
    const end = area(id, 0).endsAt;
    const strongest = (clock: number): number =>
      Math.max(...areaShapes(art, area(id, clock, { reducedMotion: true })).map((s) => s.alpha));
    expect(strongest(end - 0.1)).toBeLessThan(strongest(end - 1.5));
  });

  it("drops a thin ray on Symbol of Wrath's centre as a pulse lands, and none between", () => {
    const id = "monk.symbol-of-wrath";
    const art = areaArt(id);
    const pulse = area(id, 0).pulses[1] ?? 0;
    const air = (clock: number): Shapes =>
      seen((painter) => art.paintAir(painter, area(id, clock)));
    expect(air(pulse + 0.05).length).toBeGreaterThan(0);
    expect(air(pulse + 0.6)).toEqual([]);
  });

  it("lights all of Kirin's spikes under reduced motion, only the sweep's in motion", () => {
    const id = "monk.kirins-wrath";
    const art = areaArt(id);
    const pulse = area(id, 0).pulses[1] ?? 0;
    // A spike lit past 0.6 shows its white core: a third triangle.
    const triangles = (clock: number, reducedMotion: boolean): number =>
      areaShapes(art, area(id, clock, { reducedMotion })).filter(
        ({ name }) => name === "fillTriangle",
      ).length;
    expect(triangles(pulse + 0.6, false)).toBe(16 * 2);
    expect(triangles(pulse + 0.15, false)).toBeGreaterThan(16 * 2);
    expect(triangles(pulse + 0.15, false)).toBeLessThan(16 * 3);
    expect(triangles(pulse + 0.6, true)).toBe(16 * 3);
  });

  it.each(HOLY_AREAS)("%s: never fills a large saturated red or blue", (id) => {
    const art = areaArt(id);
    const painter = fillRecorder();
    for (const reducedMotion of [false, true]) {
      for (const clock of [10, 10.1, 11.05, 13.2, 14.9, 15.5]) {
        const at = area(id, clock, { reducedMotion });
        art.paintGround(painter, at);
        art.paintBurst(painter, at);
        art.paintAir(painter, at);
        art.paintAftermath(painter, at, 1);
      }
    }
    expect(painter.fills.length).toBeGreaterThan(0);
    for (const fill of painter.fills) {
      if (fill.alpha <= 0.3 || fill.size <= 6) {
        continue;
      }
      const { hue, saturation } = hueOf(fill.colour);
      const blue =
        hue >= SATURATED_BLUE.fromHue &&
        hue <= SATURATED_BLUE.toHue &&
        saturation > SATURATED_BLUE.saturation;
      const red = (hue >= 340 || hue <= 15) && saturation > 0.6;
      expect(
        blue || red,
        `${id} fills ${fill.colour.toString(16)} at ${String(fill.size)} px`,
      ).toBe(false);
    }
  });
});
