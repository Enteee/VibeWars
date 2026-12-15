import { describe, expect, it } from "vitest";

import { shakeIfSeen, type ShakeCamera } from "./camera-shake.js";

/** A camera seeing x and y in 0..100, recording its shakes. */
function camera(): ShakeCamera & { shakes: [number, number][] } {
  const shakes: [number, number][] = [];
  return {
    shakes,
    worldView: { contains: (x, y) => x >= 0 && x <= 100 && y >= 0 && y <= 100 },
    shake: (ms, intensity) => shakes.push([ms, intensity]),
  };
}

describe("shakeIfSeen (#5272)", () => {
  it("shakes for a landing in view", () => {
    const seen = camera();
    expect(shakeIfSeen(seen, [{ x: 50, y: 50 }], 140, 0.003, false)).toBe(true);
    expect(seen.shakes).toEqual([[140, 0.003]]);
  });

  it("does not shake for a landing off view", () => {
    const seen = camera();
    expect(shakeIfSeen(seen, [{ x: 500, y: 50 }], 140, 0.003, false)).toBe(false);
    expect(seen.shakes).toEqual([]);
  });

  it("does not shake under reduced motion", () => {
    const seen = camera();
    expect(shakeIfSeen(seen, [{ x: 50, y: 50 }], 140, 0.003, true)).toBe(false);
    expect(seen.shakes).toEqual([]);
  });

  it("shakes once for several landings on one frame", () => {
    const seen = camera();
    const landings = [
      { x: 500, y: 50 },
      { x: 20, y: 20 },
      { x: 80, y: 80 },
    ];
    expect(shakeIfSeen(seen, landings, 140, 0.003, false)).toBe(true);
    expect(seen.shakes).toHaveLength(1);
  });
});
