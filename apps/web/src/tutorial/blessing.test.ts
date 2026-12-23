import { createRng, getStatusDefinition, MAINTAINED_STATUSES } from "@vibewars/game-core";
import { describe, expect, it } from "vitest";

import "../net/loaded-maps.test-support.js";
import {
  BLESSING_HELD,
  BLESSING_POOL,
  blessTeam,
  blessedBodies,
  blessingStep,
  heldBlessings,
} from "./blessing.js";
import { BAND, bandSurvivors } from "./minion-band.js";
import { SELF_ID, TUTOR_ID, frontWorld, tutorialPlayerBuild } from "./tutorial-world.js";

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

  it("blesses every living body of the front's team 0, the band (#4554) too, and none of its foes", () => {
    const { simulation } = frontWorld(
      "blessed",
      "arena-canyon",
      4,
      tutorialPlayerBuild(),
      tutorialPlayerBuild(),
      BAND,
    );
    expect(bandSurvivors(simulation, TUTOR_ID)).toHaveLength(BAND.length);
    const rng = createRng(11);
    blessTeam(simulation, 0, rng);
    simulation.step(0.05);
    blessTeam(simulation, 0, rng);
    for (const { id, combatant } of simulation.participants()) {
      const held = heldBlessings(simulation, id);
      expect(held, id).toHaveLength(combatant.team === 0 ? BLESSING_HELD : 0);
    }
    expect(blessedBodies(simulation)).toHaveLength(
      [...simulation.participants()].filter(({ combatant }) => combatant.team === 0).length,
    );
  });

  it("gives the dead nothing", () => {
    const { simulation } = frontWorld(
      "dead",
      "arena-canyon",
      4,
      tutorialPlayerBuild(),
      tutorialPlayerBuild(),
      [],
    );
    const tutor = simulation.get(TUTOR_ID);
    if (tutor === undefined) {
      throw new Error("no tutor");
    }
    tutor.combatant.health = 0;
    blessTeam(simulation, 0, createRng(2));
    expect(heldBlessings(simulation, TUTOR_ID)).toEqual([]);
    expect(heldBlessings(simulation, SELF_ID)).toHaveLength(BLESSING_HELD);
  });
});
