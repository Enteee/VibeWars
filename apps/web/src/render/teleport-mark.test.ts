import { describe, expect, it } from "vitest";

import { TELEPORT_MARK_LOOK } from "./arena-palette.js";
import { teamColour } from "./arena-snapshot.js";
import {
  COOLING_ALPHA,
  pairHue,
  paintArrival,
  paintTeleportEntry,
  paintTeleportExit,
  paintTeleportReady,
  TELEPORT_PAIR_HUES,
  TELEPORT_RADIUS,
  type TeleportMarkPainter,
} from "./teleport-mark.js";

interface Drawn {
  points: { x: number; y: number }[];
  fills: number[];
  strokes: { colour: number; alpha: number }[];
}

/** What `paint` draws: the points it touches, the colours it fills and the lines it strokes. */
function drawn(paint: (painter: TeleportMarkPainter) => void): Drawn {
  const result: Drawn = { points: [], fills: [], strokes: [] };
  const painter: TeleportMarkPainter = {
    fillStyle: (colour) => result.fills.push(colour),
    lineStyle: (_width, colour, alpha) => result.strokes.push({ colour, alpha }),
    fillCircle: (x, y) => result.points.push({ x, y }),
    fillEllipse: (x, y) => result.points.push({ x, y }),
    fillRect: (x, y) => result.points.push({ x, y }),
    strokeEllipse: (x, y) => result.points.push({ x, y }),
    lineBetween: (x1, y1, x2, y2) => result.points.push({ x: x1, y: y1 }, { x: x2, y: y2 }),
  };
  paint(painter);
  return result;
}

const AT = { x: 300, y: 200 };

describe("portal marks (#3030)", () => {
  it("draws an entry round its anchor, on or off", () => {
    for (const on of [true, false]) {
      const { points } = drawn((painter) => {
        paintTeleportEntry(painter, AT, on, 1.3, 0, undefined);
      });
      expect(points.length).toBeGreaterThan(10);
      for (const point of points) {
        expect(Math.abs(point.x - AT.x)).toBeLessThanOrEqual(TELEPORT_RADIUS * 1.5);
        expect(Math.abs(point.y - AT.y)).toBeLessThanOrEqual(TELEPORT_RADIUS * 1.5);
      }
    }
  });

  it("swirls its pair's hue round a white core only while on, and differs in shape off", () => {
    const on = drawn((painter) => {
      paintTeleportEntry(painter, AT, true, 0, 0, undefined);
    });
    const off = drawn((painter) => {
      paintTeleportEntry(painter, AT, false, 0, 0, undefined);
    });
    expect(on.fills).toContain(pairHue(0));
    expect(on.fills).toContain(TELEPORT_MARK_LOOK.core);
    expect(off.fills).not.toContain(pairHue(0));
    expect(off.fills).not.toContain(TELEPORT_MARK_LOOK.core);
    expect(off.strokes.map(({ colour }) => colour)).toContain(TELEPORT_MARK_LOOK.offRing);
    expect(on.strokes.map(({ colour }) => colour)).not.toContain(TELEPORT_MARK_LOOK.offRing);
  });

  it("turns its swirl with time, and holds still at one time", () => {
    const at = (time: number): Drawn["points"] =>
      drawn((painter) => {
        paintTeleportEntry(painter, AT, true, time, 0, undefined);
      }).points;
    expect(at(0.7)).toEqual(at(0.7));
    expect(at(0.7)).not.toEqual(at(0));
  });

  it("marks an exit faint in its pair's hue on and dashed grey off", () => {
    const on = drawn((painter) => {
      paintTeleportExit(painter, AT, true, 0);
    });
    const off = drawn((painter) => {
      paintTeleportExit(painter, AT, false, 0);
    });
    expect(on.strokes.map(({ colour }) => colour)).toContain(pairHue(0));
    expect(off.strokes.map(({ colour }) => colour)).toContain(TELEPORT_MARK_LOOK.offRing);
  });

  it("bursts on arrival, then fades its ring over the cooldown and is gone after it", () => {
    const ring = (age: number): number =>
      drawn((painter) => {
        paintArrival(painter, AT, age, 5);
      }).strokes[0]?.alpha ?? 0;
    expect(
      drawn((painter) => {
        paintArrival(painter, AT, 0, 5);
      }).fills,
    ).toContain(TELEPORT_MARK_LOOK.core);
    expect(ring(1)).toBeGreaterThan(ring(4));
    expect(ring(4)).toBeGreaterThan(0);
    expect(
      drawn((painter) => {
        paintArrival(painter, AT, 5, 5);
      }).points,
    ).toEqual([]);
  });
});

describe("portal readiness and pairs (#4393)", () => {
  /** The alphas the swirl's ring strokes at, and how many arc strokes it draws in its hue. */
  function entry(ready: number | undefined): { swirl: number; arc: number } {
    let swirl = 0;
    let arc = 0;
    let colour = 0;
    const painter: TeleportMarkPainter = {
      fillStyle: () => undefined,
      lineStyle: (width, stroke, alpha) => {
        colour = stroke;
        if (stroke === pairHue(0) && width === 2) {
          swirl = alpha;
        }
      },
      fillCircle: () => undefined,
      fillEllipse: () => undefined,
      fillRect: () => undefined,
      strokeEllipse: () => undefined,
      lineBetween: () => {
        if (colour === pairHue(0)) {
          arc += 1;
        }
      },
    };
    paintTeleportEntry(painter, AT, true, 0, 0, ready);
    return { swirl, arc };
  }

  it("dims your entry while your cooldown runs, its arc refilling as it ends", () => {
    const ready = entry(undefined);
    expect(ready.arc).toBe(0);
    for (const left of [1, 0.5, 0]) {
      expect(entry(left).swirl).toBeCloseTo(ready.swirl * COOLING_ALPHA);
    }
    expect(entry(1).arc).toBe(0);
    expect(entry(0.5).arc).toBeGreaterThan(0);
    expect(entry(0).arc).toBeGreaterThan(entry(0.5).arc);
  });

  it("gives each pair its own hue, far from every team's colour", () => {
    expect(new Set(TELEPORT_PAIR_HUES).size).toBe(4);
    expect([0, 1, 2, 3].map(pairHue)).toEqual([...TELEPORT_PAIR_HUES]);
    expect(pairHue(5)).toBe(pairHue(1));
    for (const pair of [0, 1, 2, 3]) {
      const fills = drawn((painter) => {
        paintTeleportEntry(painter, AT, true, 0, pair, undefined);
      }).fills;
      expect(fills).toContain(pairHue(pair));
      const exit = drawn((painter) => {
        paintTeleportExit(painter, AT, true, pair);
      }).strokes;
      expect(exit.map(({ colour }) => colour)).toContain(pairHue(pair));
    }
    for (const hue of TELEPORT_PAIR_HUES) {
      for (const team of ["ally", "enemy", "third"] as const) {
        expect(hueDistance(hue, teamColour(team))).toBeGreaterThan(25);
      }
    }
  });

  it("bursts once in its pair's hue as you may go again, then is gone", () => {
    expect(
      drawn((painter) => {
        paintTeleportReady(painter, AT, 2, 0.1);
      }).strokes.map(({ colour }) => colour),
    ).toEqual([pairHue(2)]);
    expect(
      drawn((painter) => {
        paintTeleportReady(painter, AT, 2, 0.6);
      }).points,
    ).toEqual([]);
  });
});

/** How far apart `a`'s and `b`'s hues are round the wheel, in degrees. */
function hueDistance(a: number, b: number): number {
  const d = Math.abs(hue(a) - hue(b)) % 360;
  return Math.min(d, 360 - d);
}

function hue(colour: number): number {
  const r = ((colour >> 16) & 0xff) / 255;
  const g = ((colour >> 8) & 0xff) / 255;
  const b = (colour & 0xff) / 255;
  const max = Math.max(r, g, b);
  const span = max - Math.min(r, g, b);
  const sector =
    max === r ? ((g - b) / span + 6) % 6 : max === g ? (b - r) / span + 2 : (r - g) / span + 4;
  return sector * 60;
}
