import { describe, expect, it } from "vitest";

import type { RenderableActor } from "../render/arena-snapshot.js";
import { wearing, wornIdsOf } from "./scene.js";

const BODY: RenderableActor = {
  id: "foe",
  name: "foe",
  nameLead: undefined,
  guildTag: undefined,
  heroRank: 0,
  signet: undefined,
  cosmetics: {},
  cape: undefined,
  bot: false,
  position: { x: 100, y: 100 },
  facing: 0,
  layer: 0,
  weaponId: undefined,
  swingElapsed: 0,
  swingTotal: 0,
  attackCast: undefined,
  spellCast: undefined,
  offhandId: undefined,
  profession: undefined,
  secondaryProfession: undefined,
  creatureLook: undefined,
  auraRadius: undefined,
  creatureSkillId: undefined,
  radius: 14,
  team: "enemy",
  health: 500,
  maxHealth: 500,
  healthPips: 0,
  ownerId: undefined,
  dead: false,
  exploited: false,
  knockedDown: false,
  knockdownRemaining: 0,
  knockdownTotal: 0,
  castProgress: undefined,
  castType: undefined,
  castSkillId: undefined,
  statuses: [],
  enchanted: false,
  stanced: false,
  hexed: false,
  formed: false,
  cursed: false,
  invulnerable: false,
  teleportReadyAt: 0,
  conditionCues: [],
};

const CLOCKS = [0, 2.5, 6, 13, 40];
const INDEXES = [0, 1, 2, 7];

function idsWorn(wornIds: readonly string[], index: number, clock: number): string[] {
  return wearing(BODY, wornIds, index, clock, false, 3).statuses.map((status) => status.id);
}

describe("?statuses' bodies (#5716)", () => {
  it("wear one id once", () => {
    for (const clock of CLOCKS) {
      for (const index of INDEXES) {
        expect(idsWorn(["a"], index, clock)).toEqual(["a"]);
      }
    }
  });

  it("wear two ids once each", () => {
    for (const clock of CLOCKS) {
      for (const index of INDEXES) {
        expect([...idsWorn(["a", "b"], index, clock)].sort()).toEqual(["a", "b"]);
      }
    }
  });

  it("wear three of five in turn, each once", () => {
    const ids = ["a", "b", "c", "d", "e"];
    for (const clock of CLOCKS) {
      for (const index of INDEXES) {
        const round = Math.floor((clock + index) / 6);
        const worn = wearing(BODY, ids, index, clock, false, 3).statuses;
        expect(worn.map((status) => status.id)).toEqual(
          [0, 1, 2].map((turn) => ids[(round * 3 + index + turn) % ids.length]),
        );
        expect(worn.every((status) => status.endsAt === (round + 1) * 6 - index)).toBe(true);
      }
    }
  });

  it("wear up to `stack` at once, such as a pet under all five calls", () => {
    const ids = ["a", "b", "c", "d", "e"];
    const worn = wearing(BODY, ids, 0, 0, false, 5).statuses.map((status) => status.id);
    expect([...worn].sort()).toEqual(ids);
    expect(wearing(BODY, ids, 0, 0, false, 9).statuses).toHaveLength(5);
  });

  it("wear an id named twice once", () => {
    const wornIds = wornIdsOf(["a", "b", "a"], ["s"]);
    expect(wornIds).toEqual(["a", "b"]);
    expect(idsWorn(wornIds, 0, 0)).toHaveLength(2);
    expect(wornIdsOf([], ["s", "t"])).toEqual(["s", "t"]);
  });
});
