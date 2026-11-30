import { describe, expect, it } from "vitest";

import { REST_FRAME } from "./attack-clock.js";
import { armClassOf, armHandOf, shaftClassOf } from "./arm-geometry.js";
import { turn } from "./held-item-geometry.js";
import {
  HELD_ITEMS,
  armSprites,
  heldSprites,
  heldTip,
  keyBlend,
  type HeldBody,
} from "./held-pose.js";
import { REST_CLIP } from "./weapon-pose.js";
import { STACK_SQUASH } from "./sprite-stack.js";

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

describe("the hand holds the grip (#4349)", () => {
  const clips = (["wind-up", "strike", "hold", "recover", "settle"] as const).flatMap((phase) =>
    [0, 0.25, 0.5, 0.75, 1].map((progress) => ({
      phase,
      progress,
      sinceHit: 0,
      from: { phase: "hold", progress: 0, sinceHit: 0 },
    })),
  );
  const items = ["sword", "axe", "hammer", "spear", "daggers", "shortbow", "wand", "scythe"];

  it("ends the arm within 0.1 r of the item's grip at every frame of every swing, every heading", () => {
    let checked = 0;
    for (const weaponId of items) {
      for (const clip of clips) {
        for (let h = 0; h < 16; h++) {
          const facing = (h / 16) * Math.PI * 2;
          const body: HeldBody = { ...BODY, weaponId, facing };
          const frame = { ...REST_FRAME, clip: clip as never };
          const arms = armSprites(HELD_ITEMS, body, frame, "average", "average", {
            stride: 0,
            lean: 0,
          });
          for (const sprite of heldSprites(HELD_ITEMS, body, frame)) {
            if (sprite.item !== weaponId) {
              continue;
            }
            const arm = arms.find((a) => a.hand === sprite.hand);
            const part = HELD_ITEMS.partsOf(arm?.item ?? "", arm?.key ?? "").find(
              (p) => p.hand === sprite.hand,
            );
            const tip = part?.slices.at(-1)?.poly;
            expect(tip).toBeDefined();
            const n = tip?.length ?? 1;
            const u = (tip ?? []).reduce((s, q) => s + q[0], 0) / n;
            const v = (tip ?? []).reduce((s, q) => s + q[1], 0) / n;
            const w = part?.slices.at(-1)?.z ?? 0;
            const hx = (arm?.dx ?? 0) + u * Math.cos(facing) - v * Math.sin(facing);
            const hy =
              (arm?.dy ?? 0) + (u * Math.sin(facing) + v * Math.cos(facing)) * STACK_SQUASH - w;
            expect(Math.hypot(hx - sprite.dx, hy - sprite.dy)).toBeLessThan(0.1);
            checked++;
          }
        }
      }
    }
    expect(checked).toBeGreaterThan(500);
  });
});

describe("the off hand holds the shaft (#4349)", () => {
  it("is within 0.1 r of the second grip at every key frame of every two-hander", () => {
    let checked = 0;
    for (const [id, poses] of Object.entries(HELD_ITEMS.poses)) {
      for (const [key, frame] of Object.entries(poses)) {
        const cls = shaftClassOf(frame);
        if (cls === undefined || frame.r === undefined || frame.g === undefined) {
          continue;
        }
        const [hx, hy, hz] = armHandOf(armClassOf(frame.r), "r");
        const [dx, dy, dz] = turn([frame.g, 0, 0], frame.o);
        const [tx, ty, tz] = armHandOf(cls, "l");
        expect(Math.hypot(tx - hx - dx, ty - hy - dy, tz - hz - dz), `${id} ${key}`).toBeLessThan(
          0.1,
        );
        checked++;
      }
    }
    expect(checked).toBeGreaterThanOrEqual(12);
  });

  it("gives a staff wielder's left arm the shaft class, not a free swing", () => {
    const body: HeldBody = { ...BODY, weaponId: "staff", offhandId: undefined };
    const arms = armSprites(HELD_ITEMS, body, REST_FRAME, "average", "average", {
      stride: 1,
      lean: 0,
    });
    expect(arms.find((a) => a.hand === "l")?.key.startsWith("s:")).toBe(true);
  });
});
