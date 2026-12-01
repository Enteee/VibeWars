import { describe, expect, it } from "vitest";

import { arenaPalette, BIOME } from "./arena-palette.js";
import { FLAT_STRUCTURE, type MapStructure } from "./arena-snapshot.js";
import { LIFT_SHADOW, liftFrame, liftPlatform, liftShaft } from "./lift-art.js";
import { sunShadowOffset } from "./shadow-geometry.js";
import { LUMINANCE_FLOOR, relativeLuminance } from "./luminance.test-support.js";
import { elevationOf } from "./render-order.js";
import { transitionPalette, type StructurePainter } from "./structure-art.js";

/** A painter that keeps every call, by name, with the colour it was made in and its heights. */
function recorder(): StructurePainter & {
  readonly calls: {
    readonly name: string;
    readonly colour: number;
    readonly alpha: number;
    readonly xs: number[];
    readonly ys: number[];
  }[];
} {
  const calls: { name: string; colour: number; alpha: number; xs: number[]; ys: number[] }[] = [];
  let fill = { colour: -1, alpha: 1 };
  let stroke = { colour: -1, alpha: 1 };
  return {
    calls,
    fillStyle: (colour, alpha) => {
      fill = { colour, alpha };
    },
    lineStyle: (_width, colour, alpha) => {
      stroke = { colour, alpha };
    },
    fillRect: (x, y, width, height) =>
      calls.push({ name: "fillRect", ...fill, xs: [x, x + width], ys: [y, y + height] }),
    fillTriangle: (ax, ay, bx, by, cx, cy) =>
      calls.push({ name: "fillTriangle", ...fill, xs: [ax, bx, cx], ys: [ay, by, cy] }),
    lineBetween: (ax, ay, bx, by) =>
      calls.push({ name: "lineBetween", ...stroke, xs: [ax, bx], ys: [ay, by] }),
  };
}

const LIFT = {
  from: 0,
  to: 1,
  area: { kind: "rect", x: 680, y: 300, width: 120, height: 100 },
  uphill: "e",
  look: "lift",
  lift: { kind: "timer", restSeconds: 4, travelSeconds: 2 },
} as const;
const STRUCTURE: MapStructure = { ...FLAT_STRUCTURE, layerCount: 2, transitions: [LIFT] };
const COLOURS = BIOME.hall.transition.lift;
const FRAME = liftFrame(
  STRUCTURE,
  LIFT,
  1,
  transitionPalette(
    arenaPalette({ layerCount: 2, biome: "hall", ascentAct: null }),
    BIOME.hall.transition.lift,
  ),
);
const TOP = elevationOf(1, 0);
/** Where a sun from the north-west, as every lift map has today, throws the platform's shadow from its top. */
const SOUTH_EAST = sunShadowOffset(
  { directionDeg: 315, elevationDeg: 60, colour: 0, intensity: 1 },
  TOP,
);
const NONE = { x: 0, y: 0 };

describe("a lift's art (#3079)", () => {
  it("frames its pad in iron, from its foot to over its top", () => {
    const painter = recorder();
    liftShaft(painter, FRAME);
    const iron = painter.calls.filter(({ colour }) => colour === COLOURS.riser);
    expect(iron.length).toBeGreaterThanOrEqual(6);
    expect(Math.min(...iron.flatMap(({ ys }) => ys))).toBeLessThan(300 - TOP);
  });

  it("draws its platform at its height: at the bottom resting, halfway on its way", () => {
    const planksAt = (progress: number): number | undefined => {
      const painter = recorder();
      liftPlatform(painter, FRAME, { phase: progress === 0 ? "low" : "rising", progress }, NONE);
      return painter.calls.find(({ colour, name }) => name === "fillRect" && colour === COLOURS.top)
        ?.ys[0];
    };
    expect(planksAt(0)).toBe(300);
    expect(planksAt(0.5)).toBeCloseTo(300 - TOP / 2);
  });

  it("fills nothing under its frame darker than the luminance floor, in any biome (#4380)", () => {
    for (const biome of Object.keys(BIOME) as (keyof typeof BIOME)[]) {
      const painter = recorder();
      liftShaft(
        painter,
        liftFrame(
          STRUCTURE,
          LIFT,
          1,
          transitionPalette(
            arenaPalette({ layerCount: 2, biome, ascentAct: null }),
            BIOME[biome].transition.lift,
          ),
        ),
      );
      for (const { name, colour } of painter.calls) {
        if (name !== "lineBetween") {
          expect(relativeLuminance(colour), biome).toBeGreaterThanOrEqual(LUMINANCE_FLOOR);
        }
      }
    }
  });

  it("lays its platform's shadow on the pad, darker low and fainter as it rises (#4380)", () => {
    const shadowAt = (progress: number): number => {
      const painter = recorder();
      liftPlatform(painter, FRAME, { phase: "high", progress }, SOUTH_EAST);
      const shadows = painter.calls.filter(({ colour }) => colour === LIFT_SHADOW);
      // Drawn before the planks, so the platform covers it where it rests.
      expect(painter.calls[0]?.colour).toBe(LIFT_SHADOW);
      for (const { ys } of shadows) {
        expect(Math.min(...ys)).toBeGreaterThanOrEqual(300);
        expect(Math.max(...ys)).toBeLessThanOrEqual(400);
      }
      return Math.max(...shadows.map(({ alpha }) => alpha));
    };
    expect(shadowAt(0.25)).toBeCloseTo(0.35 + (0.12 - 0.35) / 4);
    expect(shadowAt(0.5)).toBeCloseTo((0.35 + 0.12) / 2);
    expect(shadowAt(1)).toBeCloseTo(0.12);
  });

  it("throws its shadow away from the sun, by the offset it is given at the top (#4479)", () => {
    /** The shadow's hard box at the top, in pad coordinates: its x span and its y span. */
    const shadowBox = (shadow: { readonly x: number; readonly y: number }): number[][] => {
      const painter = recorder();
      liftPlatform(painter, FRAME, { phase: "high", progress: 1 }, shadow);
      const hard = painter.calls.find(({ colour }) => colour === LIFT_SHADOW);
      return hard === undefined ? [] : [hard.xs, hard.ys.map((y) => y + FRAME.foot)];
    };
    const { left, top, right, bottom } = FRAME;
    expect(SOUTH_EAST.x).toBeGreaterThan(0);
    expect(SOUTH_EAST.y).toBeGreaterThan(0);
    // Kept on the pad: cut at its far edges, the shadow's near edges at the offset.
    expect(shadowBox(SOUTH_EAST)).toEqual([
      [left + SOUTH_EAST.x, right],
      [top + SOUTH_EAST.y, bottom],
    ]);
    const northWest = sunShadowOffset(
      { directionDeg: 135, elevationDeg: 60, colour: 0, intensity: 1 },
      TOP,
    );
    expect(northWest.x).toBeCloseTo(-SOUTH_EAST.x);
    expect(northWest.y).toBeCloseTo(-SOUTH_EAST.y);
    const [xs = [], ys = []] = shadowBox(northWest);
    expect(xs[0]).toBe(left);
    expect(xs[1]).toBeCloseTo(right + northWest.x);
    expect(ys[0]).toBe(top);
    expect(ys[1]).toBeCloseTo(bottom + northWest.y);
  });

  it("throws no shadow for a zero offset, the map without a sun, nor resting at its foot (#4479)", () => {
    const shadows = (progress: number, shadow: { readonly x: number; readonly y: number }) => {
      const painter = recorder();
      liftPlatform(painter, FRAME, { phase: progress === 0 ? "low" : "high", progress }, shadow);
      return painter.calls.filter(({ colour }) => colour === LIFT_SHADOW).length;
    };
    expect(shadows(1, NONE)).toBe(0);
    expect(shadows(0, SOUTH_EAST)).toBe(0);
    expect(shadows(1, SOUTH_EAST)).toBe(2);
  });

  it("bars both its ends and points the way only while it travels", () => {
    const iron = (phase: "high" | "sinking"): number => {
      const painter = recorder();
      liftPlatform(painter, FRAME, { phase, progress: phase === "high" ? 1 : 0.5 }, NONE);
      return painter.calls.filter(({ colour }) => colour === COLOURS.riser).length;
    };
    expect(iron("high")).toBe(0);
    expect(iron("sinking")).toBeGreaterThan(10);
  });
});
