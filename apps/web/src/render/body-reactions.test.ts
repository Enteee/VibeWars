import { describe, expect, it } from "vitest";

import {
  DEATH_SECONDS,
  DUST_SECONDS,
  FLASH_SECONDS,
  MAX_REACTIONS,
  RESPAWN_SECONDS,
  decayReactions,
  deathProgress,
  dustSpeck,
  flashAmount,
  mixColour,
  RESPAWN_COLUMN_SECONDS,
  RESPAWN_MOTES,
  respawnColumnAlpha,
  respawnMotesBy,
  respawnRing,
  respawnScale,
  risingIds,
  slideAway,
  slideOffset,
  startReaction,
  startRespawns,
  type BodyRespawn,
} from "./body-reactions.js";

describe("hit flash", () => {
  const flash = { tint: 0.55, slide: { x: 3, y: 0 } };

  it("is full at the blow and gone at 0.12 s", () => {
    expect(flashAmount({ ...flash, ageSeconds: 0 })).toBeCloseTo(0.55);
    expect(flashAmount({ ...flash, ageSeconds: FLASH_SECONDS })).toBe(0);
  });

  it("slides out and returns to nothing", () => {
    expect(slideOffset({ ...flash, ageSeconds: 0 }).x).toBeCloseTo(0);
    expect(slideOffset({ ...flash, ageSeconds: FLASH_SECONDS / 2 }).x).toBeCloseTo(3);
    expect(Math.abs(slideOffset({ ...flash, ageSeconds: FLASH_SECONDS }).x)).toBeLessThan(1e-9);
  });

  it("slides away from the source by the given pixels, and not at all without one", () => {
    expect(slideAway({ x: 10, y: 0 }, { x: 0, y: 0 }, 3)).toEqual({ x: 3, y: 0 });
    expect(slideAway({ x: 0, y: 0 }, { x: 0, y: 0 }, 3)).toEqual({ x: 0, y: 0 });
    expect(slideAway({ x: 10, y: 0 }, undefined, 3)).toEqual({ x: 0, y: 0 });
  });

  it("restarts on a repeat hit instead of stacking", () => {
    const list = [{ id: "a", ageSeconds: 0.1 }];
    startReaction(list, { id: "a", ageSeconds: 0 });
    startReaction(list, { id: "b", ageSeconds: 0 });
    expect(list).toEqual([
      { id: "a", ageSeconds: 0 },
      { id: "b", ageSeconds: 0 },
    ]);
  });
});

describe("death", () => {
  it("drains fully at 0.45 s", () => {
    expect(deathProgress(0, DEATH_SECONDS)).toBe(0);
    expect(deathProgress(DEATH_SECONDS, DEATH_SECONDS)).toBe(1);
    expect(deathProgress(10, DEATH_SECONDS)).toBe(1);
  });

  it("mixes a colour toward another", () => {
    expect(mixColour(0xff0000, 0x0000ff, 0)).toBe(0xff0000);
    expect(mixColour(0xff0000, 0x0000ff, 1)).toBe(0x0000ff);
  });

  it("lays six specks that fade by 0.4 s", () => {
    const at = { x: 0, y: 0 };
    expect(dustSpeck(0, at, 10, 0).alpha).toBeGreaterThan(0.5);
    expect(dustSpeck(0, at, 10, DUST_SECONDS).alpha).toBe(0);
    expect(dustSpeck(3, at, 10, 0).x).toBeLessThan(0);
  });
});

describe("respawn", () => {
  /** The motes a respawn throws in all over `frames` even frames of a second. */
  const thrownOver = (frames: number, seconds: number): number => {
    let thrown = 0;
    for (let k = 1; k <= frames; k += 1) {
      thrown += respawnMotesBy(k / frames, seconds) - respawnMotesBy((k - 1) / frames, seconds);
    }
    return thrown;
  };

  it("throws its column's motes the same over 10 frames or 100, and stops at its end (#4662)", () => {
    expect(
      Math.abs(thrownOver(10, RESPAWN_SECONDS) - thrownOver(100, RESPAWN_SECONDS)),
    ).toBeLessThanOrEqual(1);
    expect(thrownOver(100, RESPAWN_SECONDS)).toBe(RESPAWN_MOTES);
    expect(respawnMotesBy(0, RESPAWN_SECONDS)).toBe(0);
    expect(respawnMotesBy(RESPAWN_COLUMN_SECONDS, RESPAWN_SECONDS)).toBe(RESPAWN_MOTES);
    expect(respawnMotesBy(RESPAWN_COLUMN_SECONDS * 3, RESPAWN_SECONDS)).toBe(RESPAWN_MOTES);
    // A cosmetic return shorter than the column throws them all by its end.
    expect(respawnMotesBy(0.2, 0.2)).toBe(RESPAWN_MOTES);
  });

  it("rises from a small body to its own size", () => {
    expect(respawnScale(0, RESPAWN_SECONDS)).toBeLessThan(1);
    expect(respawnScale(RESPAWN_SECONDS, RESPAWN_SECONDS)).toBe(1);
  });

  it("widens the ring from 18 to 34 and fades it", () => {
    expect(respawnRing(0, RESPAWN_SECONDS)).toEqual({ radius: 18, alpha: 0.7 });
    expect(respawnRing(RESPAWN_SECONDS, RESPAWN_SECONDS)).toEqual({ radius: 34, alpha: 0 });
  });

  it("fades the light column out by 0.4 s", () => {
    expect(respawnColumnAlpha(0)).toBe(0.5);
    expect(respawnColumnAlpha(0.4)).toBe(0);
  });
});

describe("the list", () => {
  it("drops what has run its time", () => {
    const list = [
      { id: "a", ageSeconds: 0.1 },
      { id: "b", ageSeconds: 0 },
    ];
    decayReactions(list, 0.05, 0.12);
    expect(list.map((item) => item.id)).toEqual(["b"]);
  });

  it("holds its cap, losing the oldest", () => {
    const list = Array.from({ length: MAX_REACTIONS + 5 }, (_, i) => ({
      id: String(i),
      ageSeconds: 0,
    }));
    decayReactions(list, 0, 1);
    expect(list).toHaveLength(MAX_REACTIONS);
    expect(list[0]?.id).toBe("5");
  });
});

describe("a rise in place of the respawn column (#5383)", () => {
  const raise = (skillId: string, id: string, raised = true) => ({
    strike: { skillId, hits: [{ id, raised }] },
  });

  it("knows the bodies a live resurrection is raising, and no other strike's", () => {
    const rising = risingIds([
      raise("monk.restore-life", "ann"),
      raise("monk.resurrection-chant", "bob"),
      raise("monk.renew-life", "cid", false),
      raise("monk.heal-area", "dan"),
    ]);
    expect([...rising].sort()).toEqual(["ann", "bob"]);
  });

  it("starts no column for a body the raise landed on before its flip", () => {
    const list: BodyRespawn[] = [];
    startRespawns(list, ["ann"], risingIds([raise("monk.restore-life", "ann")]));
    expect(list).toEqual([]);
  });

  it("cancels the column a flip started before the raise landed, and keeps the others", () => {
    const list: BodyRespawn[] = [];
    startRespawns(list, ["ann", "bob"], new Set());
    expect(list.map((item) => item.id)).toEqual(["ann", "bob"]);
    startRespawns(list, [], risingIds([raise("monk.renew-life", "ann")]));
    expect(list.map((item) => item.id)).toEqual(["bob"]);
  });

  it.each(["monk.vengeance", "monk.resurrect", "monk.light-of-dwayna"])(
    "lets %s's rise stand in for the column in either arrival order (Monk B) (#6122)",
    (id) => {
      const before: BodyRespawn[] = [];
      startRespawns(before, ["ann"], risingIds([raise(id, "ann")]));
      expect(before).toEqual([]);
      const after: BodyRespawn[] = [];
      startRespawns(after, ["ann"], new Set());
      startRespawns(after, [], risingIds([raise(id, "ann")]));
      expect(after).toEqual([]);
    },
  );

  it("lets Rebirth's raise stand in for the column in either arrival order (#5395)", () => {
    const before: BodyRespawn[] = [];
    startRespawns(before, ["ann"], risingIds([raise("monk.rebirth", "ann")]));
    expect(before).toEqual([]);
    const after: BodyRespawn[] = [];
    startRespawns(after, ["ann"], new Set());
    startRespawns(after, [], risingIds([raise("monk.rebirth", "ann")]));
    expect(after).toEqual([]);
  });

  it("lets each pet raise's rouse stand in for the column in either arrival order (#5682)", () => {
    for (const skillId of ["ranger.comfort-animal", "ranger.revive-animal", "ranger.heal-as-one"]) {
      const before: BodyRespawn[] = [];
      startRespawns(before, ["wolf"], risingIds([raise(skillId, "wolf")]));
      expect(before).toEqual([]);
      const after: BodyRespawn[] = [];
      startRespawns(after, ["wolf"], new Set());
      startRespawns(after, [], risingIds([raise(skillId, "wolf")]));
      expect(after).toEqual([]);
    }
  });

  it("lets the white seam stand in for the column in either arrival order (Res Signet) (#6117)", () => {
    const seam = risingIds([raise("common.resurrection-signet", "ann")]);
    const before: BodyRespawn[] = [];
    startRespawns(before, ["ann"], seam);
    expect(before).toEqual([]);
    const after: BodyRespawn[] = [];
    startRespawns(after, ["ann"], new Set());
    startRespawns(after, [], seam);
    expect(after).toEqual([]);
  });

  it("leaves Companionship's heal and Heal as One's healed Ranger out of the rise (#5682)", () => {
    const rising = risingIds([
      raise("ranger.companionship", "ann", false),
      raise("ranger.heal-as-one", "ann", false),
    ]);
    expect(rising.size).toBe(0);
  });

  it("keeps the column for a shrine or match respawn", () => {
    const list: BodyRespawn[] = [];
    startRespawns(list, ["ann"], risingIds([raise("monk.heal-area", "ann")]));
    expect(list).toEqual([{ id: "ann", ageSeconds: 0, motes: 0 }]);
  });
});
