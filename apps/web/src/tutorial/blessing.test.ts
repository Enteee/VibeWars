import { createRng, getStatusDefinition, MAINTAINED_STATUSES } from "@vibewars/game-core";
import { describe, expect, it } from "vitest";

import { BLESSING_HELD, BLESSING_POOL, blessingStep } from "./blessing.js";

const pool = BLESSING_POOL.map(({ statusId }) => statusId);

describe("the Blessing of the shrine (#4553)", () => {
  it("is 12 enchantments, none of them maintained, each lasting a while", () => {
    expect(new Set(pool).size).toBe(12);
    for (const statusId of pool) {
      expect(getStatusDefinition(statusId).category, statusId).toBe("enchantment");
      expect(MAINTAINED_STATUSES.has(statusId), statusId).toBe(false);
    }
    const seconds = blessingStep([], createRng(1)).map((drawn) => drawn.seconds);
    for (const each of seconds) {
      expect(each).toBeGreaterThan(0);
    }
  });

  it("puts on 4 different ones on a body that holds none", () => {
    for (let seed = 0; seed < 50; seed += 1) {
      const drawn = blessingStep([], createRng(seed)).map(({ statusId }) => statusId);
      expect(drawn).toHaveLength(BLESSING_HELD);
      expect(new Set(drawn).size).toBe(BLESSING_HELD);
    }
  });

  it("replaces one that ended with one the body does not hold", () => {
    const held = pool.slice(0, 3);
    for (let seed = 0; seed < 50; seed += 1) {
      const drawn = blessingStep(held, createRng(seed));
      expect(drawn).toHaveLength(1);
      expect(held).not.toContain(drawn[0]?.statusId);
    }
  });

  it("puts nothing on a body that holds 4", () => {
    expect(blessingStep(pool.slice(4, 8), createRng(3))).toEqual([]);
  });

  it("draws the same from the same seed", () => {
    expect(blessingStep([], createRng(7))).toEqual(blessingStep([], createRng(7)));
  });

  it("lasts as long as its skill does at rank 12", () => {
    const drawn = new Map(
      Array.from({ length: 40 }, (_, seed) => blessingStep([], createRng(seed))).flatMap((each) =>
        each.map(({ statusId, seconds }) => [statusId, seconds] as const),
      ),
    );
    // Protective Spirit: 5...19.4 s, rounded.
    expect(drawn.get("protective-spirit")).toBe(19);
    expect(drawn.get("healing-breeze")).toBe(15);
  });
});
