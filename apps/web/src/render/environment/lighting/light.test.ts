import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import type { MapLighting } from "@vibewars/game-maps/schema";
import { describe, expect, it } from "vitest";

import { sunShadowOffset } from "../../shadow-geometry.js";
import { MATERIALS } from "../materials/library.js";
import { contactShadowOffset, envLight, faceTone, facing } from "./light.js";

const AMBIENT = { colour: 0xb0bcd4, intensity: 0.45 };
const SUN = { directionDeg: 315, elevationDeg: 50, colour: 0xfff1d6, intensity: 0.55 };
const DAY: MapLighting = {
  ambient: AMBIENT,
  indoorAmbient: AMBIENT,
  indoor: [],
  sun: SUN,
  lights: [],
};
const INDOOR: MapLighting = { ambient: AMBIENT, indoorAmbient: AMBIENT, indoor: [], lights: [] };

describe("env2 light", () => {
  const light = envLight(DAY);

  it("lights a north-west face, shades a south-east one, a west face over an east one", () => {
    expect(facing(light, -1, -1)).toBeGreaterThan(0);
    expect(facing(light, 1, 1)).toBeLessThan(0);
    expect(facing(light, -1, 0)).toBeGreaterThan(facing(light, 1, 0));
    expect(facing(light, 1, -1)).toBe(0);
  });

  it("throws every contact shadow straight away from the light, longer for a taller object", () => {
    const lengths = [1, 5, 20].map((height) => {
      const { dx, dy } = contactShadowOffset(light, height);
      expect(dx * -light.toLight.y - dy * -light.toLight.x).toBeCloseTo(0, 9);
      expect(dx * -light.toLight.x + dy * -light.toLight.y).toBeGreaterThan(0);
      return Math.hypot(dx, dy);
    });
    expect(lengths[1]).toBeGreaterThan(lengths[0] ?? Infinity);
    expect(lengths[2]).toBeGreaterThan(lengths[1] ?? Infinity);
  });

  it("throws no sun shadow indoors, and the sun's own one outdoors", () => {
    expect(envLight(INDOOR).shadowPerHeight).toBe(0);
    expect(envLight(undefined).shadowPerHeight).toBe(0);
    const { x, y } = sunShadowOffset(SUN, 1);
    expect(light.shadowPerHeight).toBeCloseTo(Math.hypot(x, y), 9);
  });

  it("tones a face from −shade away from the light to +lit towards it", () => {
    const stone = MATERIALS["limestone-slabs"];
    expect(faceTone(stone, -1)).toBe(-stone.edge.shade);
    expect(faceTone(stone, 0)).toBe(0);
    expect(faceTone(stone, 1)).toBe(stone.edge.lit);
  });

  it("leaves no component deriving its own light direction", () => {
    const components = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../components");
    const offenders = fs
      .readdirSync(components)
      .filter((file) => file.endsWith(".ts") && !file.endsWith(".test.ts"))
      .filter((file) =>
        /sunward|litRisers|1\.25 \* Math\.PI|Math\.PI \* 1\.25/.test(
          fs.readFileSync(path.join(components, file), "utf8"),
        ),
      );
    expect(offenders).toEqual([]);
  });
});
