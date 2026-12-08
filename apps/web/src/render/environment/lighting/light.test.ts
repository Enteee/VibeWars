import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import jungleRuins from "@vibewars/game-maps/maps/jungle-ruins/map.json" with { type: "json" };
import { validateMapData, type MapLighting } from "@vibewars/game-maps/schema";
import { describe, expect, it } from "vitest";

import { sunShadowOffset } from "../../shadow-geometry.js";
import { MATERIALS } from "../materials/library.js";
import { contactShadowOffset, envLight, faceTone, facing } from "./light.js";

const day = validateMapData(jungleRuins).lighting;
const sun = day?.sun;
if (day === undefined || sun === undefined) {
  throw new Error("jungle-ruins lost its sun");
}
const indoor: MapLighting = { ...day, sun: undefined };
const light = envLight(day);

describe("envLight", () => {
  it("lights from the north-west on every map", () => {
    expect(light.toLight.x).toBeCloseTo(-Math.SQRT1_2);
    expect(light.toLight.y).toBeCloseTo(-Math.SQRT1_2);
    expect(envLight(indoor).toLight).toEqual(light.toLight);
  });

  it("casts no sun shadow indoors, and the sun's own length by day", () => {
    expect(envLight(indoor).shadowPerHeight).toBe(0);
    const { x, y } = sunShadowOffset(sun, 1);
    expect(light.shadowPerHeight).toBeCloseTo(Math.hypot(x, y));
  });
});

describe("facing", () => {
  it("is positive towards the north-west, negative towards the south-east, zero across", () => {
    expect(facing(light, -1, -1)).toBeGreaterThan(0);
    expect(facing(light, 1, 1)).toBeLessThan(0);
    expect(facing(light, -1, 0)).toBeGreaterThan(facing(light, 1, 0));
    expect(facing(light, 1, -1)).toBeCloseTo(0);
  });
});

describe("contactShadowOffset", () => {
  it("falls away from the light at every height, longer for a taller object", () => {
    const lengths = [1, 5, 20].map((height) => {
      const { dx, dy } = contactShadowOffset(light, height);
      expect(dx * -light.toLight.y - dy * -light.toLight.x).toBeCloseTo(0);
      expect(dx * -light.toLight.x + dy * -light.toLight.y).toBeGreaterThan(0);
      return Math.hypot(dx, dy);
    });
    expect(lengths).toEqual([...lengths].sort((a, b) => a - b));
    expect(new Set(lengths).size).toBe(3);
  });

  it("draws indoors too", () => {
    const { dx, dy } = contactShadowOffset(envLight(indoor), 5);
    expect(Math.hypot(dx, dy)).toBeGreaterThan(0);
  });
});

describe("faceTone", () => {
  it("is the material's shade facing away, nothing across, its lit share facing the light", () => {
    const stone = MATERIALS["limestone-slabs"];
    expect(faceTone(stone, -1)).toBeCloseTo(-stone.edge.shade);
    expect(faceTone(stone, 0)).toBe(0);
    expect(faceTone(stone, 1)).toBeCloseTo(stone.edge.lit);
  });
});

describe("components", () => {
  it("take their light from here, never from a direction of their own", () => {
    const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), "../components");
    for (const file of readdirSync(dir).filter((name) => name.endsWith(".ts"))) {
      const text = readFileSync(path.join(dir, file), "utf8");
      for (const banned of ["sunward", "litRisers", "1.25 * Math.PI", "Math.PI * 1.25"]) {
        expect(text.includes(banned), `${file} has ${banned}`).toBe(false);
      }
    }
  });
});
