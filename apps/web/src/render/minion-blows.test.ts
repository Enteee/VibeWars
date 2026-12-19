import type { CombatMessage } from "@vibewars/game-session";
import { describe, expect, it } from "vitest";
import { DARK_PULSE, MAROON } from "./dark-strikes.js";
import { STILL_FLASH } from "./fire-signatures.js";
import {
  MINION_BLOW_SECONDS,
  minionBlowBounds,
  minionBlowOf,
  paintMinionBlow,
  type BlowBodies,
  type BlowCreature,
  type MinionBlow,
} from "./minion-blows.js";
import { marks } from "./signatures/test-support.js";

/** The creatures in view: three of the necromancer's minions, a turned one, and a player. */
const CREATURES: Readonly<Record<string, BlowCreature>> = {
  vampire: { look: "vampiric-horror", ownerId: "necro" },
  jagged: { look: "jagged-horror", ownerId: "necro" },
  minion: { look: "bone-minion", ownerId: "necro" },
  fiend: { look: "bone-fiend", ownerId: "necro" },
  turned: { look: "bone-horror", ownerId: null },
};

const creatureOf = (id: string): BlowCreature | undefined => CREATURES[id];

/** A weapon entry from `casterId`, as the sim logs a swing or a shot: `unarmed` for every creature. */
function swing(casterId: string, events: CombatMessage["events"]): CombatMessage {
  return {
    casterSessionId: casterId,
    cause: "weapon",
    skillId: "",
    weaponId: "unarmed",
    attributeId: "",
    doubleStrike: false,
    events,
  };
}

const HIT = {
  kind: "damage",
  targetId: "foe",
  amount: 18,
  unreduced: 18,
  critical: false,
} as const;
/** Order of Undeath's price on the master, per hit. */
const PRICE = { kind: "health-loss", targetId: "necro", amount: 11 } as const;

/** The minion, its foe to the east and its master to the west: feet, height and radius. */
const BODIES: BlowBodies = {
  minion: { at: { x: 200, y: 300 }, tall: 22, radius: 10 },
  target: { at: { x: 240, y: 300 }, tall: 28, radius: 14 },
  owner: { at: { x: 110, y: 310 }, tall: 28, radius: 14 },
};

function blow(over: Partial<MinionBlow>): MinionBlow {
  return {
    minionId: "minion",
    look: "bone-minion",
    ownerId: "necro",
    targetId: "foe",
    bled: false,
    fed: false,
    ownerPaid: false,
    ...over,
  };
}

const AGES = [0, 0.05, 0.1, 0.2, 0.3, 0.39];

describe("minionBlowOf (#5416)", () => {
  it("is fed when the vampiric horror's share heals its master", () => {
    const message = swing("vampire", [HIT, { kind: "heal", targetId: "necro", amount: 18 }]);
    expect(minionBlowOf(message, creatureOf)).toEqual({
      minionId: "vampire",
      look: "vampiric-horror",
      ownerId: "necro",
      targetId: "foe",
      bled: false,
      fed: true,
      ownerPaid: false,
    });
  });

  it("is bled when the jagged horror's hit leaves Bleeding on its target", () => {
    const message = swing("jagged", [
      HIT,
      { kind: "status-applied", targetId: "foe", statusId: "bleeding", durationSeconds: 15 },
    ]);
    expect(minionBlowOf(message, creatureOf)).toMatchObject({ bled: true, fed: false });
  });

  it("has its master pay under Order of Undeath, on a shot too", () => {
    expect(minionBlowOf(swing("minion", [HIT, PRICE]), creatureOf)).toMatchObject({
      ownerPaid: true,
      bled: false,
    });
    expect(minionBlowOf(swing("fiend", [HIT, PRICE]), creatureOf)).toMatchObject({
      look: "bone-fiend",
      ownerPaid: true,
    });
  });

  it("brings nothing for a plain swing, a player's, a turned minion's or a skill", () => {
    expect(minionBlowOf(swing("minion", [HIT]), creatureOf)).toBeUndefined();
    expect(minionBlowOf(swing("warrior", [HIT, PRICE]), creatureOf)).toBeUndefined();
    expect(minionBlowOf(swing("turned", [HIT, PRICE]), creatureOf)).toBeUndefined();
    expect(
      minionBlowOf({ ...swing("vampire", [HIT, PRICE]), cause: "skill" }, creatureOf),
    ).toBeUndefined();
  });

  it("counts Bleeding only on the body it hit, and a heal only on its own master", () => {
    const message = swing("jagged", [
      HIT,
      { kind: "status-applied", targetId: "other", statusId: "bleeding", durationSeconds: 15 },
      { kind: "heal", targetId: "someone", amount: 10 },
    ]);
    expect(minionBlowOf(message, creatureOf)).toBeUndefined();
  });
});

describe("paintMinionBlow (#5416)", () => {
  const all = blow({ bled: true, fed: true, ownerPaid: true });
  const box = minionBlowBounds(BODIES);

  it("bounds a blow by its bodies, each its radius and 10 px past", () => {
    expect(box).toEqual({ left: 86, top: 248, right: 264, bottom: 334 });
    expect(minionBlowBounds({ minion: undefined, target: undefined, owner: undefined })).toBe(
      undefined,
    );
  });

  it("paints every look inside its bounds, all through its life and as stills", () => {
    for (const reducedMotion of [false, true]) {
      for (const age of AGES.filter((at) => !reducedMotion || at < STILL_FLASH)) {
        const seen = marks((painter) =>
          paintMinionBlow(painter, all, BODIES, age, reducedMotion, 3),
        );
        expect(seen.length).toBeGreaterThan(0);
        for (const point of seen.flatMap((mark) => mark.points)) {
          expect(point.x).toBeGreaterThanOrEqual(box?.left ?? 0);
          expect(point.x).toBeLessThanOrEqual(box?.right ?? 0);
          expect(point.y).toBeGreaterThanOrEqual(box?.top ?? 0);
          expect(point.y).toBeLessThanOrEqual(box?.bottom ?? 0);
        }
      }
    }
  });

  it("paints nothing past its life", () => {
    expect(marks((p) => paintMinionBlow(p, all, BODIES, MINION_BLOW_SECONDS, false, 3))).toEqual(
      [],
    );
  });

  it("runs the feed's thread from the minion to the master, and none without the master", () => {
    const fed = blow({ fed: true });
    const towardMaster = (bodies: BlowBodies) =>
      marks((p) => paintMinionBlow(p, fed, bodies, 0.3, false, 3)).filter((mark) =>
        mark.points.some((point) => point.x < 180),
      );
    expect(towardMaster(BODIES).length).toBeGreaterThan(0);
    expect(towardMaster({ ...BODIES, owner: undefined })).toEqual([]);
    // The bead at the wound stays with the target.
    const beads = marks((p) =>
      paintMinionBlow(p, fed, { ...BODIES, owner: undefined }, 0.1, false, 3),
    );
    expect(beads.some((mark) => mark.colour === MAROON)).toBe(true);
  });

  it("drops the Order's droplet off the master's chest, and opens a dark edge on the hit", () => {
    const paid = blow({ ownerPaid: true });
    const seen = marks((p) => paintMinionBlow(p, paid, BODIES, 0.1, false, 3));
    expect(
      seen.some((mark) => mark.colour === MAROON && mark.points.every((point) => point.x < 130)),
    ).toBe(true);
    expect(
      seen.some(
        (mark) => mark.colour === DARK_PULSE && mark.points.every((point) => point.x > 215),
      ),
    ).toBe(true);
    const noTarget = marks((p) =>
      paintMinionBlow(p, paid, { ...BODIES, target: undefined }, 0.1, false, 3),
    );
    expect(noTarget.some((mark) => mark.colour === DARK_PULSE)).toBe(false);
  });

  it("holds one still under reduced motion, gone after a flash", () => {
    const at = (age: number) => marks((p) => paintMinionBlow(p, all, BODIES, age, true, 3));
    expect(at(0).length).toBeGreaterThan(0);
    expect(at(0)).toEqual(at(STILL_FLASH - 0.01));
    expect(at(STILL_FLASH + 0.01)).toEqual([]);
  });
});
