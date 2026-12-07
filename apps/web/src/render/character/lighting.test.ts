import { describe, expect, it } from "vitest";

import { assemble } from "./assemble.js";
import type { ShapeGroup } from "./geometry.js";
import {
  OCCLUSION_FLOOR,
  RIM,
  rimPx,
  shade,
  type ColourStop,
  type ShadedShape,
} from "./lighting.js";
import { MATERIALS, glowing } from "./materials/library.js";
import { DERVISH_POC } from "./poc-dervish.js";
import { CAST_STEPS, shadowsOf } from "./shadows.js";
import { discPath } from "./geometry.js";

const SLEEVE: ShadedShape = { normal: "cylinder", occlusion: 0 };

/** The lightness at `t` along the light, between the stops either side. */
function at(stops: readonly ColourStop[], t: number): number {
  const after = stops.findIndex((s) => s.offset >= t);
  const b = stops[after];
  const a = stops[Math.max(0, after - 1)];
  if (a === undefined || b === undefined) throw new Error(`no stop at ${String(t)}`);
  if (b.offset === a.offset) return b.lightness;
  return a.lightness + ((b.lightness - a.lightness) * (t - a.offset)) / (b.offset - a.offset);
}

const peak = (stops: readonly ColourStop[]): number => Math.max(...stops.map((s) => s.lightness));

describe("shade (#4914)", () => {
  it("lights the side towards the light brighter than the side away, for every surface", () => {
    for (const normal of ["cylinder", "dome"] as const) {
      for (const kind of ["cloth", "leather", "metal", "skin", "wood", "gold", "bone"] as const) {
        const stops = shade({ ...SLEEVE, normal }, MATERIALS[kind]);
        expect(at(stops, 0.3), `${kind} ${normal}`).toBeGreaterThan(at(stops, 0.9));
      }
    }
  });

  it("gives a flat panel the run's middle, one stop", () => {
    expect(shade({ ...SLEEVE, normal: "flat" }, MATERIALS.cloth)).toEqual([
      { offset: 0, lightness: 1 },
    ]);
  });

  it("draws a rim 0.12 of the radius wide, never under 0.6 px", () => {
    const bounds = { minX: 0, minY: 0, maxX: 1, maxY: 2 };
    expect(rimPx(bounds, 21)).toBeCloseTo(RIM.share * 0.5 * 21);
    expect(rimPx({ minX: 0, minY: 0, maxX: 0.01, maxY: 2 }, 21)).toBe(RIM.minPx);
  });

  it("peaks metal's highlight above cloth's for the same surface, and gold's too", () => {
    const cloth = peak(shade(SLEEVE, MATERIALS.cloth));
    expect(peak(shade(SLEEVE, MATERIALS.metal))).toBeGreaterThan(cloth);
    expect(peak(shade(SLEEVE, MATERIALS.gold))).toBeGreaterThan(cloth);
  });

  it("keeps leather darker than cloth, and metal's shaded side darker still", () => {
    expect(at(shade(SLEEVE, MATERIALS.leather), 0.5)).toBeLessThan(
      at(shade(SLEEVE, MATERIALS.cloth), 0.5),
    );
    expect(at(shade(SLEEVE, MATERIALS.metal), 1)).toBeLessThan(
      at(shade(SLEEVE, MATERIALS.cloth), 1),
    );
  });

  it("darkens an occluded surface below an exposed one, everywhere along it", () => {
    const exposed = shade(SLEEVE, MATERIALS.cloth);
    const occluded = shade({ ...SLEEVE, occlusion: 1 }, MATERIALS.cloth);
    exposed.forEach((stop, i) => {
      expect(occluded[i]?.lightness).toBeLessThan(stop.lightness);
      // Never past the floor: a crease is darker, never another hue.
      expect(occluded[i]?.lightness).toBeCloseTo(stop.lightness * OCCLUSION_FLOOR, 3);
    });
  });

  it("leaves what glows unoccluded: it is its own light", () => {
    expect(shade({ ...SLEEVE, occlusion: 1 }, MATERIALS.magic)).toEqual(
      shade(SLEEVE, MATERIALS.magic),
    );
  });

  it("glows more on the high breath, and only what glows", () => {
    expect(glowing(MATERIALS.cloth, 0.9)).toBe(MATERIALS.cloth);
    expect(glowing(MATERIALS.magic, null)).toBe(MATERIALS.magic);
    const low = shade(SLEEVE, glowing(MATERIALS.magic, 0.45));
    const high = shade(SLEEVE, glowing(MATERIALS.magic, 0.9));
    // The more it glows, the nearer its plain tone it stays along the whole run.
    expect(Math.abs(at(high, 1) - 1)).toBeLessThan(Math.abs(at(low, 1) - 1));
  });

  it("keeps every team surface cloth, its shadow no darker than 0.7", () => {
    for (const m of DERVISH_POC.materials.filter((each) => each.tone === "team")) {
      expect(m.material).toBe("cloth");
      expect(MATERIALS[m.material].dark).toBeGreaterThanOrEqual(0.7);
      expect(MATERIALS[m.material].highlight).toBeNull();
    }
  });

  it("gives a flat fill one plain stop", () => {
    expect(shade(SLEEVE, MATERIALS.flat)).toEqual([{ offset: 0, lightness: 1 }]);
  });

  it("gives the same bytes for the same inputs", () => {
    const one = JSON.stringify(shade({ ...SLEEVE, normal: "dome" }, MATERIALS.gold));
    const two = JSON.stringify(shade({ ...SLEEVE, normal: "dome" }, MATERIALS.gold));
    expect(one).toBe(two);
  });
});

describe("shadowsOf (#4914)", () => {
  const group = (id: string, x: number): ShapeGroup => ({
    id,
    depth: 0,
    shapes: [
      {
        id,
        path: discPath(x, 1, 0.3),
        fill: { material: "cloth", tone: "team" },
        depth: 0,
        normal: "dome",
      },
    ],
  });

  it("lays what is drawn over a shape on it, away from the light; never the other way", () => {
    const [under, over] = shadowsOf([group("under", 0), group("over", 0.2)]);
    expect(under?.[0]?.casts).toHaveLength(CAST_STEPS.length);
    expect(under?.[0]?.occlusion).toBeGreaterThan(0);
    expect(over?.[0]).toEqual({ occlusion: 0, casts: [] });
    for (const step of CAST_STEPS) {
      expect(step.alpha).toBeLessThanOrEqual(0.35);
    }
  });

  it("casts nothing from or onto what does not overlap", () => {
    const [under] = shadowsOf([group("under", 0), group("far", 5)]);
    expect(under?.[0]).toEqual({ occlusion: 0, casts: [] });
  });

  it("shades the PoC's torso under its hood and arms", () => {
    const groups = assemble(DERVISH_POC, "front", "stand");
    const shadows = shadowsOf(groups);
    const torso = groups.findIndex((g) => g.id === "torso");
    expect(torso).toBeGreaterThan(-1);
    expect(shadows[torso]?.[0]?.casts.length).toBeGreaterThan(0);
    expect(shadows[torso]?.[0]?.occlusion).toBeGreaterThan(0);
  });
});
