import { describe, expect, it } from "vitest";

import { FrameShake, type ShakeCamera } from "./camera-shake.js";

/** A camera seeing x and y from 0 to 100, counting its shakes. */
function camera(): ShakeCamera & { shakes: number } {
  return {
    shakes: 0,
    worldView: { contains: (x, y) => x >= 0 && x <= 100 && y >= 0 && y <= 100 },
    shake(): void {
      this.shakes += 1;
    },
  };
}

describe("FrameShake (#5272)", () => {
  it("shakes for something landing on screen", () => {
    const seen = camera();
    expect(new FrameShake().shakeIfSeen(seen, { x: 50, y: 50 }, 140, 0.003, false)).toBe(true);
    expect(seen.shakes).toBe(1);
  });

  it("does not shake for something off screen, or under reduced motion", () => {
    const seen = camera();
    const shake = new FrameShake();
    expect(shake.shakeIfSeen(seen, { x: 500, y: 50 }, 140, 0.003, false)).toBe(false);
    expect(shake.shakeIfSeen(seen, { x: 50, y: 50 }, 140, 0.003, true)).toBe(false);
    expect(seen.shakes).toBe(0);
  });

  it("shakes once a frame however many land in it", () => {
    const seen = camera();
    const shake = new FrameShake();
    shake.shakeIfSeen(seen, { x: 10, y: 10 }, 140, 0.003, false);
    shake.shakeIfSeen(seen, { x: 90, y: 90 }, 140, 0.003, false);
    expect(seen.shakes).toBe(1);
    shake.reset();
    shake.shakeIfSeen(seen, { x: 90, y: 90 }, 140, 0.003, false);
    expect(seen.shakes).toBe(2);
  });
});
