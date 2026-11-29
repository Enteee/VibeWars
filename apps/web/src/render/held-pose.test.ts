import { describe, expect, it } from "vitest";

import { REST_FRAME } from "./attack-clock.js";
import {
  HELD_ITEMS,
  armSprites,
  heldSprites,
  heldTip,
  keyBlend,
  type HeldBody,
} from "./held-pose.js";
import { REST_CLIP } from "./weapon-pose.js";

const BODY: HeldBody = {
  weaponId: "sword",
  offhandId: undefined,
  physique: { sh: 1, lean: 0.04, hs: 1 },
  facing: 0,
  casting: false,
};

describe("keyBlend (#4348)", () => {
  it("is the carry at rest, for every class", () => {
    for (const id of ["sword", "longbow", "staff", "daggers"]) {
      expect(keyBlend(id, REST_CLIP)).toEqual({ from: "carry", to: "carry", t: 0 });
    }
  });

  it("walks a melee swing carry, wind-up, strike, hold, follow-through, carry", () => {
    expect(keyBlend("sword", { phase: "wind-up", progress: 0.5 })).toEqual({
      from: "carry",
      to: "windup",
      t: 0.5,
    });
    expect(keyBlend("sword", { phase: "strike", progress: 0.25 })).toEqual({
      from: "windup",
      to: "strike",
      t: 0.25,
    });
    expect(keyBlend("sword", { phase: "hold", progress: 0, sinceHit: 0 }).from).toBe("strike");
    expect(keyBlend("sword", { phase: "recover", progress: 0.2, sinceHit: 0 }).from).toBe("follow");
  });

  it("draws a bow through draw and full to the release", () => {
    expect(keyBlend("longbow", { phase: "wind-up", progress: 0.25 })).toEqual({
      from: "carry",
      to: "draw",
      t: 0.5,
    });
    expect(keyBlend("longbow", { phase: "wind-up", progress: 0.75 }).to).toBe("full");
    expect(keyBlend("longbow", { phase: "strike", progress: 1 }).to).toBe("release");
  });

  it("raises a caster's weapon and releases it", () => {
    expect(keyBlend("staff", { phase: "raise", progress: 1 })).toEqual({
      from: "carry",
      to: "raise",
      t: 1,
    });
    expect(keyBlend("wand", { phase: "hold", progress: 0, sinceHit: 0 }).from).toBe("release");
  });
});

describe("heldSprites (#4348)", () => {
  it("holds a sword in the right hand and a shield in the left", () => {
    const sprites = heldSprites(HELD_ITEMS, { ...BODY, offhandId: "shield" }, REST_FRAME);
    expect(sprites.map((s) => [s.item, s.hand])).toEqual([
      ["sword", "r"],
      ["shield", "l"],
    ]);
  });

  it("draws no off-hand with a two-handed weapon", () => {
    const sprites = heldSprites(
      HELD_ITEMS,
      { ...BODY, weaponId: "hammer", offhandId: "shield" },
      REST_FRAME,
    );
    expect(sprites.map((s) => s.item)).toEqual(["hammer"]);
  });

  it("holds both daggers, and fists for no weapon", () => {
    expect(
      heldSprites(HELD_ITEMS, { ...BODY, weaponId: "daggers" }, REST_FRAME).map((s) => s.hand),
    ).toEqual(["r", "l"]);
    expect(
      heldSprites(HELD_ITEMS, { ...BODY, weaponId: undefined }, REST_FRAME).map((s) => s.item),
    ).toEqual(["unarmed", "unarmed"]);
  });

  it("raises the focus while casting", () => {
    const body = { ...BODY, weaponId: "wand", offhandId: "focus" };
    expect(heldSprites(HELD_ITEMS, body, REST_FRAME)[1]?.key).toBe("carry");
    expect(heldSprites(HELD_ITEMS, { ...body, casting: true }, REST_FRAME)[1]?.key).toBe("held");
  });

  it("draws the right hand nearer the camera facing away from it and under the body facing it", () => {
    const front = heldSprites(HELD_ITEMS, { ...BODY, facing: Math.PI / 2 }, REST_FRAME)[0];
    const back = heldSprites(HELD_ITEMS, { ...BODY, facing: -Math.PI / 2 }, REST_FRAME)[0];
    expect(front?.front).not.toBe(back?.front);
  });

  it("follows the physique: a taller body holds higher", () => {
    const at = (hs: number) =>
      heldSprites(HELD_ITEMS, { ...BODY, physique: { ...BODY.physique, hs } }, REST_FRAME)[0]?.dy ??
      0;
    expect(at(1.08)).toBeLessThan(at(0.92));
  });

  it("hides a thrown spear until it is back", () => {
    const thrown = { clip: { phase: "hold", progress: 0, sinceHit: 0 }, hit: 1 } as const;
    expect(heldSprites(HELD_ITEMS, { ...BODY, weaponId: "spear" }, thrown)).toEqual([]);
  });
});

describe("heldTip (#4348)", () => {
  it("is the far end of the held weapon, out past the body", () => {
    const tip = heldTip(HELD_ITEMS, BODY, REST_FRAME, 100, 100, 14);
    expect(tip).toBeDefined();
    expect(Math.hypot((tip?.x ?? 0) - 100, (tip?.y ?? 0) - 100)).toBeGreaterThan(14);
  });

  it("follows the held frame: the strike reaches farther forward than the carry", () => {
    const strike = {
      clip: { phase: "hold", progress: 0, sinceHit: 0 },
      hit: 1,
    } as const;
    const carry = heldTip(HELD_ITEMS, BODY, REST_FRAME, 0, 0, 14);
    const hit = heldTip(HELD_ITEMS, BODY, strike, 0, 0, 14);
    expect(hit?.x ?? 0).toBeGreaterThan(carry?.x ?? 0);
  });

  it("is none with no weapon", () => {
    expect(
      heldTip(HELD_ITEMS, { ...BODY, weaponId: undefined }, REST_FRAME, 0, 0, 14),
    ).toBeUndefined();
  });
});

describe("armSprites (#4349)", () => {
  const still = { stride: 0, lean: 0 };
  it("reaches a held item with its hand and leaves the free hand to swing", () => {
    const body: HeldBody = { ...BODY, weaponId: "sword", offhandId: undefined };
    const arms = armSprites(HELD_ITEMS, body, REST_FRAME, "average", "average", {
      stride: 1,
      lean: 0,
    });
    expect(arms.find((a) => a.hand === "r")?.key).toBe("carry");
    expect(arms.find((a) => a.hand === "l")?.key).toBe("free-a");
  });

  it("draws the nearer shoulder over the figure and the farther under it", () => {
    const body: HeldBody = { ...BODY, weaponId: "sword", offhandId: undefined };
    const arms = armSprites(HELD_ITEMS, body, REST_FRAME, "average", "average", still);
    expect(arms.filter((a) => a.front)).toHaveLength(1);
  });
});
