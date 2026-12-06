import { describe, expect, it } from "vitest";

import { unarmedResolvedEquipment } from "../equipment/resolve.js";
import { WEAPONS } from "../equipment/weapons.js";
import { MINIMAL_GW_INSPIRED_PVP_V1 } from "../ruleset.js";
import { vec2, type Vec2 } from "../vec2.js";
import { MatchSimulation, type ParticipantSpec } from "./simulation.js";

const RULES = MINIMAL_GW_INSPIRED_PVP_V1;
const DT = 1 / RULES.tickRateHz;

/** A swordsman, so a test can land a killing blow. */
function body(id: string, team: number, spawn: Vec2): ParticipantSpec {
  return {
    id,
    team,
    skillBar: [],
    attributeRanks: new Map([["warrior.swordsmanship", 12]]),
    equipment: {
      ...unarmedResolvedEquipment(RULES.combat.armorReferenceLevel),
      mainHand: {
        weapon: WEAPONS.sword,
        attributeId: "warrior.swordsmanship",
        damageType: WEAPONS.sword.damageType,
        requirementMet: true,
        creatureDamageScale: undefined,
      },
    },
    spawn,
    facing: 0,
  };
}

function get(match: MatchSimulation, id: string) {
  const found = match.get(id);
  if (found === undefined) {
    throw new Error(`no participant ${id}`);
  }
  return found;
}

/** `killer` strikes `victim`, left at 1 health, dead. */
function slay(match: MatchSimulation, killer: string, victim: string): void {
  get(match, victim).combatant.health = 1;
  expect(match.requestAttack(killer, victim)?.ok).toBe(true);
  for (let i = 0; i < Math.round(3 / DT) && !get(match, victim).combatant.dead; i += 1) {
    match.step(DT);
  }
  expect(get(match, victim).combatant.dead).toBe(true);
}

describe("a target's death (#4833)", () => {
  it("clears it for everyone who had it, stops their attack, and picks no other", () => {
    const match = new MatchSimulation({
      seed: "target-death",
      participants: [
        body("a", 0, vec2(0, 0)),
        body("ally", 0, vec2(0, 40)),
        body("b", 1, vec2(40, 0)),
        body("c", 1, vec2(80, 0)),
      ],
    });
    expect(match.setTarget("a", "b")).toBe(true);
    expect(match.setTarget("ally", "b")).toBe(true);
    slay(match, "a", "b");
    expect(get(match, "a").targetId).toBeUndefined();
    expect(get(match, "ally").targetId).toBeUndefined();
    match.step(DT);
    expect(get(match, "a").combatant.attack).toBeUndefined();
    expect(get(match, "a").targetId).toBeUndefined();
  });

  it("refuses a dead foe, and takes a dead ally, for a resurrection", () => {
    const match = new MatchSimulation({
      seed: "target-death",
      participants: [
        body("a", 0, vec2(0, 0)),
        body("ally", 0, vec2(0, 40)),
        body("b", 1, vec2(40, 0)),
        body("b2", 1, vec2(40, 40)),
      ],
    });
    slay(match, "a", "b");
    slay(match, "b2", "ally");
    expect(match.setTarget("a", "b")).toBe(false);
    expect(get(match, "a").targetId).toBeUndefined();
    expect(match.setTarget("a", "ally")).toBe(true);
    expect(get(match, "a").targetId).toBe("ally");
  });

  it("does not select a body again when it comes back", () => {
    const match = new MatchSimulation({
      seed: "target-death",
      participants: [
        body("a", 0, vec2(0, 0)),
        { ...body("b", 1, vec2(40, 0)), reset: { kind: "on-death", afterSeconds: 1 } },
      ],
    });
    match.setTarget("a", "b");
    slay(match, "a", "b");
    for (let i = 0; i < Math.round(1.5 / DT); i += 1) {
      match.step(DT);
    }
    expect(get(match, "b").combatant.dead).toBe(false);
    expect(get(match, "a").targetId).toBeUndefined();
  });
});
