import type { Vec2 } from "@vibewars/game-core";
import { describe, expect, it } from "vitest";

import { WATER_LOOK } from "./arena-palette.js";
import {
  WATER_ART,
  basinCentre,
  RING_PULSE_SECONDS,
  WATER_SUNK,
  holdsRing,
  paintRingPulse,
  insetShore,
  waterArtKey,
  waterSurface,
  type WaterPainter,
} from "./water-painter.js";
import { RIPPLE_DRIFT, RIPPLE_HALF_LENGTH, shoreDistance, waterShapeOf } from "./water-shape.js";

/** A painter that writes down every call, rounded so the record is stable. */
function recorder(): { readonly painter: WaterPainter; readonly calls: string[] } {
  const calls: string[] = [];
  const n = (value: number): string => String(Math.round(value * 100) / 100);
  const log =
    (name: string) =>
    (...args: number[]): void => {
      calls.push(`${name}(${args.map(n).join(", ")})`);
    };
  return {
    calls,
    painter: {
      fillStyle: log("fillStyle"),
      lineStyle: log("lineStyle"),
      lineBetween: log("lineBetween"),
      strokeEllipse: log("strokeEllipse"),
      fillOutline: (points: readonly Vec2[]) => {
        calls.push(`fillOutline(${points.map((p) => `${n(p.x)} ${n(p.y)}`).join(", ")})`);
      },
      shore: (outline) =>
        outline.map((a, k) => [a, outline[(k + 1) % outline.length] ?? a] as const),
    },
  };
}

const area = { kind: "rect", x: 0, y: 0, width: 120, height: 80 } as const;
const deep = waterShapeOf({ layer: 0, depth: "deep", area });
const shallow = waterShapeOf({ layer: 0, depth: "shallow", area });
const edge = { wall: 0x111111, lip: 0x222222, outline: 0x333333 } as const;

function surface(shape: typeof deep, line = 0.5): string[] {
  const { painter, calls } = recorder();
  WATER_ART[waterArtKey(shape.depth)].surface(painter, shape, line, edge);
  return calls;
}

/** CIE L* of an sRGB colour, 0 to 100. */
function lightness(colour: number): number {
  const linear = (channel: number): number => {
    const c = channel / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  const y =
    0.2126 * linear((colour >> 16) & 0xff) +
    0.7152 * linear((colour >> 8) & 0xff) +
    0.0722 * linear(colour & 0xff);
  return y > 216 / 24389 ? 116 * Math.cbrt(y) - 16 : (24389 / 27) * y;
}

describe("water art (#2984, #4058)", () => {
  it("keys the art by depth", () => {
    expect(waterArtKey("deep")).toBe("water-deep");
    expect(waterArtKey("shallow")).toBe("water-shallow");
  });

  it("sinks deep water under the far shore's wall, the pit wall showing above it", () => {
    const calls = surface(deep);
    expect(calls.slice(0, 4)).toEqual([
      `fillStyle(${String(edge.wall)}, 1)`,
      "fillOutline(0 0, 120 0, 120 80, 0 80)",
      `fillStyle(${String(WATER_LOOK.deep.fill)}, 1)`,
      `fillOutline(3 ${String(WATER_SUNK)}, 117 ${String(WATER_SUNK)}, 117 80, 3 80)`,
    ]);
  });

  it("darkens deep water toward the middle in rings", () => {
    const rings = surface(deep).filter(
      (call) =>
        call === `fillStyle(${String(WATER_LOOK.deep.ring)}, ${String(WATER_LOOK.deep.ringAlpha)})`,
    );
    expect(rings).toHaveLength(4);
  });

  it("stands a lip on deep water's shore, in the biome's wall top, and none on shallow", () => {
    const lip = (calls: string[]): string[] =>
      calls.filter((call) => call.startsWith("lineStyle") && call.includes(String(edge.lip)));
    expect(lip(surface(deep))).toHaveLength(4);
    expect(lip(surface(shallow))).toHaveLength(0);
    expect(surface(shallow).some((call) => call.includes(String(edge.wall)))).toBe(false);
  });

  it("leaves the floor showing through shallow water, with no shore line: its bank is foam (#4311)", () => {
    expect(surface(shallow)).toEqual([
      `fillStyle(${String(WATER_LOOK.shallow.fill)}, ${String(WATER_LOOK.shallow.fillAlpha)})`,
      "fillOutline(0 0, 120 0, 120 80, 0 80)",
    ]);
    expect(WATER_LOOK.shallow.fillAlpha).toBeLessThan(WATER_LOOK.deep.fillAlpha);
  });

  it("tells deep from shallow by value, at least 15 L* apart", () => {
    expect(lightness(WATER_LOOK.shallow.fill) - lightness(WATER_LOOK.deep.fill)).toBeGreaterThan(
      15,
    );
  });

  it("moves only the shore in, never a piece's cut edge", () => {
    const outline = [
      { x: 0, y: 0 },
      { x: 100, y: 0 },
      { x: 100, y: 50 },
      { x: 0, y: 50 },
    ];
    const [a, b, c, d] = outline as [Vec2, Vec2, Vec2, Vec2];
    // The bottom edge is cut: the next piece goes on below it.
    const shore = [
      [a, b],
      [b, c],
      [d, a],
    ] as const;
    expect(insetShore(outline, shore, 10)).toEqual([
      { x: 10, y: 10 },
      { x: 90, y: 10 },
      { x: 90, y: 50 },
      { x: 10, y: 50 },
    ]);
    expect(waterSurface(WATER_ART["water-shallow"], outline, shore)).toBe(outline);
  });

  it("draws one pale ring per ripple, the same twice under reduced motion", () => {
    const ripples = (seconds: number, still: boolean): string[] => {
      const { painter, calls } = recorder();
      WATER_ART["water-deep"].ripples(painter, deep, 1, seconds, still);
      return calls;
    };
    const rings = ripples(0, false).filter((call) => call.startsWith("strokeEllipse"));
    expect(rings).toHaveLength(deep.ripples.length);
    expect(ripples(2, false)).not.toEqual(ripples(0, false));
    expect(ripples(2, true)).toEqual(ripples(0, true));
  });

  it("swells deep water's rings out and back over RING_PULSE_SECONDS, none when still (#4061)", () => {
    const pulse = (seconds: number, still: boolean): string[] => {
      const { painter, calls } = recorder();
      WATER_ART["water-deep"].ripples(painter, deep, 1, seconds, still);
      return calls.filter((call) => call.startsWith("lineBetween"));
    };
    // Four edges a ring, every ring stroked.
    expect(pulse(0, false)).toHaveLength(4 * WATER_LOOK.deep.rings);
    expect(pulse(0, true)).toHaveLength(0);
    expect(pulse(RING_PULSE_SECONDS / 4, false)).not.toEqual(pulse(0, false));
    expect(pulse(RING_PULSE_SECONDS, false)).toEqual(pulse(0, false));
    const { painter, calls } = recorder();
    WATER_ART["water-shallow"].ripples(painter, shallow, 1, 0, false);
    expect(calls.filter((call) => call.startsWith("lineBetween"))).toHaveLength(0);
  });
});

describe("a basin (#4381)", () => {
  const octagon = {
    kind: "polygon",
    points: [
      { x: 40, y: 0 },
      { x: 90, y: 0 },
      { x: 130, y: 40 },
      { x: 130, y: 90 },
      { x: 90, y: 130 },
      { x: 40, y: 130 },
      { x: 0, y: 90 },
      { x: 0, y: 40 },
    ],
  } as const;
  const basin = waterShapeOf({ layer: 0, depth: "deep", basin: true, area: octagon });
  const natural = waterShapeOf({ layer: 0, depth: "deep", area: octagon });

  /** Every point `calls` fill, in world units. */
  const filled = (calls: readonly string[]): Vec2[] =>
    calls
      .filter((call) => call.startsWith("fillOutline"))
      .flatMap((call) =>
        call
          .slice("fillOutline(".length, -1)
          .split(", ")
          .map((pair) => {
            const [x = 0, y = 0] = pair.split(" ").map(Number);
            return { x, y };
          }),
      );

  it("draws its rim inside the outline and its centre piece at the centroid, over a natural water's surface", () => {
    const plain = surface(natural);
    const built = surface(basin);
    expect(built.slice(0, plain.length)).toEqual(plain);
    const extra = built.slice(plain.length);
    // The rim in the wall-top stone, and a dark joint every ~40 u along it.
    expect(extra).toContain(`fillStyle(${String(edge.lip)}, 1)`);
    // Rim and centre piece both stand on the water, never past its shore.
    const points = filled(extra);
    for (const p of points) {
      expect(inside(basin.outline, p)).toBe(true);
    }
    const centre = basinCentre(basin.outline);
    expect(centre.at.x).toBeCloseTo(65);
    expect(centre.at.y).toBeCloseTo(65);
    // The diagonal sides are nearest the middle.
    expect(centre.radius).toBeCloseTo((0.2 * 90) / Math.SQRT2);
    // The bowl stands over the centroid.
    expect(points.some((p) => Math.abs(p.x - 65) < 1 && p.y < 65 - centre.height + 1)).toBe(true);
    expect(extra.filter((call) => call.startsWith("lineBetween")).length).toBeGreaterThanOrEqual(
      Math.round((4 * 50 + 4 * Math.hypot(40, 40)) / 40),
    );
  });

  it("drops water from the bowl into rings, held at phase 0 when still", () => {
    const ripples = (seconds: number, still: boolean): string[] => {
      const { painter, calls } = recorder();
      WATER_ART["water-deep"].ripples(painter, basin, 1, seconds, still);
      return calls;
    };
    const centre = basinCentre(basin.outline);
    const rings = ripples(0, false).filter((call) => call.startsWith("strokeEllipse"));
    // No ripple under the centre piece; ten splashes round it.
    const clear = natural.ripples.filter(
      (ripple) => Math.hypot(ripple.at.x - 65, ripple.at.y - 65) > 2 * centre.radius + 8,
    );
    expect(rings).toHaveLength(clear.length + 10);
    expect(ripples(0.5, false)).not.toEqual(ripples(0, false));
    expect(ripples(0.5, true)).toEqual(ripples(0, true));
  });
});

/** Whether `p` is inside the convex `outline`, or on it. */
function inside(outline: readonly Vec2[], p: Vec2): boolean {
  const sides = outline.map((a, k) => {
    const b = outline[(k + 1) % outline.length] ?? a;
    return (b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x);
  });
  return sides.every((side) => side >= -0.5) || sides.every((side) => side <= 0.5);
}

describe("water too narrow for its rings (#5105)", () => {
  // Moss Vale's waterfall: deep water some 23 units wide halfway down.
  const waterfall = waterShapeOf({
    layer: 1,
    depth: "deep",
    area: {
      kind: "polygon",
      points: [
        [2411, 0],
        [2470, 0],
        [2500, 9],
        [2530, 16],
        [2551, 9],
        [2550, 33],
        [2551, 66],
        [2536, 99],
        [2523, 132],
        [2519, 165],
        [2532, 198],
        [2541, 231],
        [2567, 264],
        [2581, 297],
        [2560, 330],
        [2530, 330],
        [2500, 330],
        [2470, 330],
        [2440, 330],
        [2420, 297],
        [2455, 264],
        [2496, 231],
        [2496, 198],
        [2496, 165],
        [2479, 132],
        [2470, 99],
        [2446, 66],
        [2417, 33],
      ].map(([x = 0, y = 0]) => ({ x, y })),
    },
  });
  const wide = waterShapeOf({
    layer: 0,
    depth: "deep",
    area: { kind: "rect", x: 0, y: 0, width: 400, height: 300 },
  });

  const cross = (a: Vec2, b: Vec2, c: Vec2, d: Vec2): boolean => {
    const side = (p: Vec2, q: Vec2, r: Vec2): number =>
      Math.sign((q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x));
    return side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0;
  };
  /** Whether any two edges of a closed run of `edges`, not next to each other, cross. */
  const crossesItself = (edges: readonly (readonly [Vec2, Vec2])[]): boolean =>
    edges.some(([a, b], i) =>
      edges.some(
        ([c, d], j) => j > i + 1 && !(i === 0 && j === edges.length - 1) && cross(a, b, c, d),
      ),
    );
  /** The pulse's strokes at `seconds`, one run of edges a ring. */
  const pulseRings = (shape: typeof waterfall, seconds: number): [Vec2, Vec2][][] => {
    const { painter, calls } = recorder();
    paintRingPulse(painter, shape, 1, seconds, WATER_LOOK.deep);
    const rings: [Vec2, Vec2][][] = [];
    for (const call of calls) {
      if (call.startsWith("lineStyle")) {
        rings.push([]);
      } else {
        const [x1 = 0, y1 = 0, x2 = 0, y2 = 0] = (call.match(/-?[\d.]+/g) ?? []).map(Number);
        rings.at(-1)?.push([
          { x: x1, y: y1 },
          { x: x2, y: y2 },
        ]);
      }
    }
    return rings;
  };

  it("strokes no ring of the pulse that crosses itself, at any point of the swell", () => {
    for (let k = 0; k < 12; k += 1) {
      for (const ring of pulseRings(waterfall, (k * RING_PULSE_SECONDS) / 12)) {
        expect(crossesItself(ring)).toBe(false);
      }
    }
  });

  it("fills no darker ring that crosses itself or winds the wrong way", () => {
    const fills = surface(waterfall)
      .filter((call) => call.startsWith("fillOutline"))
      .slice(2)
      .map((call) =>
        call
          .slice("fillOutline(".length, -1)
          .split(", ")
          .map((pair) => {
            const [x = 0, y = 0] = pair.split(" ").map(Number);
            return { x, y };
          }),
      );
    for (const ring of fills) {
      expect(holdsRing(waterfall.outline, ring)).toBe(true);
    }
  });

  it("keeps every ring on wide water, as before", () => {
    expect(pulseRings(wide, 0)).toHaveLength(WATER_LOOK.deep.rings);
    expect(surface(wide)).toMatchSnapshot();
    expect(pulseRings(wide, 1)).toMatchSnapshot();
  });

  it("keeps every ripple's ellipse inside narrow water, however it drifts", () => {
    for (const ripple of waterfall.ripples) {
      expect(shoreDistance(ripple.at, waterfall.outline)).toBeGreaterThanOrEqual(
        RIPPLE_HALF_LENGTH + RIPPLE_DRIFT,
      );
    }
  });
});
