import { describe, expect, it } from "vitest";

import { assemble } from "./assemble.js";
import type { ShapeGroup } from "./geometry.js";
import {
  OCCLUSION_FLOOR,
  RIM,
  TEAM_DARK,
  floorOf,
  rimPx,
  shade,
  type ColourStop,
  type ShadedShape,
} from "./lighting.js";
import { MATERIALS } from "./materials/library.js";
import { RIG_POSES, RIG_VIEWS } from "./components/rig.js";
import { DERVISH } from "./definitions/dervish.js";
import { MONK } from "./definitions/monk.js";
import { CAST_STEPS, shadowsOf } from "./shadows.js";
import { discPath } from "./geometry.js";

const SLEEVE: ShadedShape = { normal: "cylinder", occlusion: 0, floor: 0 };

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

  for (const definition of [DERVISH, MONK]) {
    it(`keeps every ${definition.id} team surface cloth, without a band`, () => {
      for (const m of definition.materials.filter((each) => each.tone === "team")) {
        expect(m.material).toBe("cloth");
        expect(MATERIALS[m.material].highlight).toBeNull();
      }
    });
  }

  it("draws no team surface under TEAM_DARK, occluded or not", () => {
    const team = { material: "cloth", tone: "team", shade: 0.88 } as const;
    for (const normal of ["flat", "cylinder", "dome"] as const) {
      const stops = shade({ normal, occlusion: 1, floor: floorOf(team) }, MATERIALS.cloth);
      expect(Math.min(...stops.map((s) => s.lightness)) * team.shade).toBeGreaterThanOrEqual(
        TEAM_DARK - 1e-4,
      );
    }
    expect(floorOf({ material: "cloth", tone: "cloth" })).toBe(0);
  });

  for (const definition of [DERVISH, MONK]) {
    it(`draws every ${definition.id} team surface at TEAM_DARK or lighter, in every view and pose`, () => {
      for (const view of RIG_VIEWS) {
        for (const pose of RIG_POSES) {
          const groups = assemble(definition, view, pose);
          const shadows = shadowsOf(groups);
          groups.forEach((group, g) => {
            group.shapes.forEach((shape, s) => {
              if (shape.fill?.tone !== "team") {
                return;
              }
              const shadowed = shadows[g]?.[s];
              // No ink cast lies over a team surface: nothing would floor it.
              expect(shadowed?.casts).toEqual([]);
              const stops = shade(
                {
                  normal: shape.normal,
                  occlusion: shadowed?.occlusion ?? 0,
                  floor: floorOf(shape.fill),
                },
                MATERIALS[shape.fill.material],
              );
              const darkest = Math.min(...stops.map((each) => each.lightness));
              expect(darkest * (shape.fill.shade ?? 1)).toBeGreaterThanOrEqual(TEAM_DARK - 1e-4);
            });
          });
        }
      }
    });
  }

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
        fill: { material: "cloth", tone: "cloth" },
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

  it("shades the PoC's sleeve under what is drawn over it, never its team robe", () => {
    const groups = assemble(DERVISH, "h000", "stand");
    const shadows = shadowsOf(groups);
    const arm = groups.findIndex((g) => g.id === "arm-l");
    expect(arm).toBeGreaterThan(-1);
    expect(shadows[arm]?.[0]?.casts.length).toBeGreaterThan(0);
    expect(shadows[arm]?.[0]?.occlusion).toBeGreaterThan(0);
    const torso = groups.findIndex((g) => g.id === "torso");
    expect(shadows[torso]?.[0]).toEqual({ occlusion: 0, casts: [] });
  });
});
