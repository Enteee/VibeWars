import { getSkill } from "@vibewars/game-core";
import { describe, expect, it } from "vitest";
import { pulseTimes, signatureOf, SKILL_SIGNATURES, type ImpactHit } from "./skill-signatures.js";
import {
  meteorArt,
  alphaRecorder,
  type Shapes,
  seen,
  hit,
  strike,
  FIRE_AREAS,
  areaArt,
  area,
  areaShapes,
} from "./signatures/test-support.js";

describe("Fire Magic's ground areas (#5280)", () => {
  it("draws every pulse area from a skill whose ground effect pulses", () => {
    for (const [id, signature] of Object.entries(SKILL_SIGNATURES)) {
      if (signature?.groundPulse === undefined) {
        continue;
      }
      const skill = getSkill(id);
      expect(skill === undefined ? [] : pulseTimes(skill, 0), id).not.toEqual([]);
    }
  });

  it("gives each of the six a look of its own", () => {
    const arts = FIRE_AREAS.map(areaArt);
    expect(new Set([...arts, meteorArt()]).size).toBe(arts.length + 1);
  });

  it.each(FIRE_AREAS)("%s: draws while it lasts, then only its aftermath, then nothing", (id) => {
    const art = areaArt(id);
    for (const clock of [10, 10.4, 11.6]) {
      expect(areaShapes(art, area(id, clock)).length, `${id} at ${String(clock)}`).toBeGreaterThan(
        0,
      );
    }
    const over = area(id, area(id, 0).endsAt + 0.01);
    expect(areaShapes(art, over)).toEqual([]);
    expect(seen((painter) => art.paintAftermath(painter, over, 1)).length).toBeGreaterThan(0);
    expect(seen((painter) => art.paintAftermath(painter, over, 0))).toEqual([]);
  });

  it.each(FIRE_AREAS)("%s: holds one still frame under reduced motion", (id) => {
    const art = areaArt(id);
    const still = (clock: number): Shapes =>
      areaShapes(art, area(id, clock, { reducedMotion: true }));
    expect(still(10.2).length).toBeGreaterThan(0);
    expect(still(10.2)).toEqual(still(12.7));
    const over = area(id, 30, { reducedMotion: true });
    expect(seen((painter) => art.paintAftermath(painter, { ...over, clock: 30 }, 0.5))).toEqual(
      seen((painter) => art.paintAftermath(painter, { ...over, clock: 30.3 }, 0.5)),
    );
  });

  it("grows Savannah Heat's fire taller with each pulse", () => {
    const art = areaArt("elementalist.savannah-heat");
    const tallest = (clock: number): number => {
      // A tongue's height: from its base's corners down at y0 to its tip at y2.
      const heights = areaShapes(art, area("elementalist.savannah-heat", clock, { radius: 81 }))
        .filter((shape) => shape.name === "fillTriangle")
        .map((shape) => (shape.args[1] ?? 0) - (shape.args[5] ?? 0));
      return Math.max(...heights);
    };
    expect(tallest(14.5)).toBeGreaterThan(tallest(10.5) * 2);
  });

  it("jolts the camera for Lava Font's geyser alone, and lightly", () => {
    for (const id of FIRE_AREAS) {
      const { shake } = areaArt(id);
      expect(shake.intensity > 0, id).toBe(id === "elementalist.lava-font");
      expect(shake.intensity).toBeLessThan(meteorArt().shake.intensity);
    }
  });

  it("leaves every fire area's aftermath for the study's 2 s", () => {
    for (const id of FIRE_AREAS) {
      expect(areaArt(id).aftermathSeconds, id).toBe(2);
    }
  });

  it("draws its own fire in place of a fire area's tongues", () => {
    expect(FIRE_AREAS.every((id) => areaArt(id).ownFire)).toBe(true);
    expect(meteorArt().ownFire).toBe(false);
  });

  it("flies Liquid Flame's burning droplets out only to the foes it splashed", () => {
    const art = signatureOf("elementalist.liquid-flame")?.impact;
    const splashed = [hit(), hit({ at: { x: 360, y: 320 } }), hit({ at: { x: 250, y: 340 } })];
    const count = (hits: ImpactHit[]): number =>
      seen((painter) => art?.paintAir(painter, strike(0.15, { hits }))).length;
    expect(count(splashed)).toBeGreaterThan(count([hit()]));
  });

  it("rings Inferno flat round the caster, and blooms Flame Burst round and wider", () => {
    const widest = (id: string, radius: number): number => {
      const painter = alphaRecorder();
      signatureOf(id)?.impact?.paintGround(painter, strike(0.4, { radius }));
      return Math.max(
        ...painter.shapes
          .filter((shape) => shape.alpha > 0 && shape.name.includes("Circle"))
          .map((shape) => shape.args[2] ?? 0),
      );
    };
    expect(widest("elementalist.inferno", 40)).toBeCloseTo(40, 0);
    expect(widest("elementalist.flame-burst", 81)).toBeGreaterThan(
      widest("elementalist.inferno", 40),
    );
  });
});
