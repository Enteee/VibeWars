import { describe, expect, it } from "vitest";

import {
  BLESSING_GOLD,
  BLESSING_PULSE_SECONDS,
  BLESSING_RING_WIDTH,
  blessingRingCommands,
  chamberCommands,
  type ChamberProp,
} from "./chamber-art.js";

const STONE = { rock: 0x6a5a44, rockLit: 0x8a7a64, rockShade: 0x4a3a24 };
const FOOT = { x: 100, y: 200 };
const CHAMBER: ChamberProp = {
  id: "chamber",
  kind: "chamber",
  position: { x: 300, y: 300 },
  layer: 1,
  relicAt: { x: 100, y: 100 },
  shrineAt: { x: 200, y: 300 },
  relic: "floor",
};

/** How wide the ring's gold line is drawn across. */
const ringWidth = (clock: number, still: boolean): number => {
  const [gold] = blessingRingCommands(FOOT, clock, still);
  if (gold?.kind !== "outline" || gold.colour !== BLESSING_GOLD) {
    throw new Error("the ring starts with its gold line");
  }
  const xs = gold.points.map(({ x }) => x);
  return Math.max(...xs) - Math.min(...xs);
};

describe("the holy chamber's art (#4553)", () => {
  it("rings a blessed body in gold, 30 u across, pulsing by a tenth", () => {
    expect(ringWidth(0, false)).toBeCloseTo(BLESSING_RING_WIDTH);
    expect(ringWidth(BLESSING_PULSE_SECONDS / 4, false)).toBeCloseTo(BLESSING_RING_WIDTH * 1.1);
    expect(ringWidth((BLESSING_PULSE_SECONDS * 3) / 4, false)).toBeCloseTo(
      BLESSING_RING_WIDTH * 0.9,
    );
  });

  it("holds the ring steady under reduced motion", () => {
    expect(ringWidth(BLESSING_PULSE_SECONDS / 4, true)).toBeCloseTo(BLESSING_RING_WIDTH);
  });

  it("draws the relic on the floor, gone once carried, and on the shrine once there", () => {
    const strokes = (relic: ChamberProp["relic"]): number =>
      chamberCommands({ ...CHAMBER, relic }, STONE, 0, true).length;
    expect(strokes("floor")).toBeGreaterThan(strokes("carried"));
    expect(strokes("shrine")).toBeGreaterThan(strokes("carried"));
  });

  it("keeps the blessed shrine's glow still under reduced motion, breathing otherwise", () => {
    const home = { ...CHAMBER, relic: "shrine" } as const;
    const at = (clock: number, still: boolean) => chamberCommands(home, STONE, clock, still);
    const half = BLESSING_PULSE_SECONDS / 2;
    expect(at(half, true)).toEqual(at(0, true));
    expect(at(half, false)).not.toEqual(at(0, false));
  });
});
