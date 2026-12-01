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
  relic: "plinth",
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

  it("draws the relic on its plinth, gone once carried, and on the shrine once there", () => {
    const strokes = (relic: ChamberProp["relic"]): number =>
      chamberCommands({ ...CHAMBER, relic }, STONE, 0, true).length;
    expect(strokes("plinth")).toBeGreaterThan(strokes("carried"));
    expect(strokes("shrine")).toBeGreaterThan(strokes("carried"));
  });

  it("keeps the ghost still under reduced motion, floating otherwise", () => {
    const ghostTop = (clock: number, still: boolean): number => {
      const commands = chamberCommands(CHAMBER, STONE, clock, still);
      return Math.min(
        ...commands.flatMap((command) =>
          command.kind === "poly" && command.points.some(({ x }) => x === CHAMBER.position.x + 6)
            ? command.points.map(({ y }) => y)
            : [],
        ),
      );
    };
    expect(ghostTop(1, true)).toBe(ghostTop(0, true));
    expect(ghostTop(1, false)).not.toBe(ghostTop(0, false));
  });
});
