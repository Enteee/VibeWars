import { describe, expect, it } from "vitest";

import { unarmedResolvedEquipment, type ResolvedEquipment } from "../equipment/resolve.js";
import { WEAPONS, type Weapon } from "../equipment/weapons.js";
import { createRng } from "../rng.js";
import { MINIMAL_GW_INSPIRED_PVP_V1, type Ruleset } from "../ruleset.js";
import { getSkill } from "../skills/catalog.js";
import type { CombatEvent } from "../skills/effects.js";
import { NO_RANKS } from "../skills/status.js";
import { makeCombatant } from "../skills/testing.js";
import { resolveAttackSkill } from "../skills/weapon-attack.js";
import { MatchSimulation, type Participant, type ParticipantSpec } from "./simulation.js";
import { vec2 } from "../vec2.js";

/**
 * An attack skill's own effects see the target as it was struck; the
 * attacker's critical-hit riders fire only after them (#5480). With
 * Disrupting Accuracy up, a critical Savage or Distracting Shot
 * interrupts by its own effect, not through the rider; under Find Their
 * Weakness!, a critical Axe Twist does not see the Deep Wound its own
 * critical brings.
 */

const RULES = MINIMAL_GW_INSPIRED_PVP_V1;
const DT = 1 / RULES.tickRateHz;
/** Every blow a critical. */
const ALWAYS_CRIT: Ruleset = {
  ...RULES,
  combat: { ...RULES.combat, criticalBaseChance: 1, criticalChancePerRank: 0 },
};
const SAVAGE = "ranger.savage-shot";
const DISTRACTING = "ranger.distracting-shot";
const FIREBALL = "elementalist.fireball";

function wielding(weapon: Weapon, attributeId: string): ResolvedEquipment {
  return {
    ...unarmedResolvedEquipment(RULES.combat.armorReferenceLevel),
    mainHand: {
      weapon,
      attributeId,
      damageType: weapon.damageType,
      requirementMet: true,
      creatureDamageScale: undefined,
    },
  };
}

const archer: ParticipantSpec = {
  id: "archer",
  team: 0,
  skillBar: [SAVAGE, DISTRACTING],
  attributeRanks: new Map([
    ["ranger.marksmanship", 12],
    ["ranger.expertise", 12],
  ]),
  equipment: wielding(WEAPONS.longbow, "ranger.marksmanship"),
  maxEnergy: 1000,
  spawn: vec2(0, 0),
  facing: 0,
};

const foe: ParticipantSpec = {
  id: "foe",
  team: 1,
  skillBar: [FIREBALL],
  attributeRanks: new Map(),
  equipment: unarmedResolvedEquipment(60),
  maxHealth: 1e6,
  spawn: vec2(300, 0),
  facing: 0,
};

function get(match: MatchSimulation, id: string): Participant {
  const found = match.get(id);
  if (found === undefined) {
    throw new Error(`no participant ${id}`);
  }
  return found;
}

/**
 * The archer, in Disrupting Accuracy, shoots `slot` (or a plain arrow) at
 * the foe, which starts Fireball while it flies; what the arrow and the
 * rider each logged, by skill, once it is in the air. The Fireball must
 * have been cut.
 */
function shoot(slot: number | undefined): Map<string | undefined, CombatEvent[]> {
  const match = new MatchSimulation({
    seed: "crit-riders",
    ruleset: ALWAYS_CRIT,
    participants: [archer, foe],
  });
  get(match, "archer").combatant.statuses.apply("disrupting-accuracy", 60, "archer", NO_RANKS);
  match.setTarget("archer", "foe");
  if (slot === undefined) {
    match.requestAttack("archer", "foe");
  } else {
    expect(match.requestSkill("archer", slot)?.check).toEqual({ ok: true });
  }
  for (let i = 0; i < 400 && match.projectiles.length === 0; i += 1) {
    match.step(DT);
  }
  expect(match.projectiles.length).toBeGreaterThan(0);
  const casting = get(match, "foe").combatant.cast;
  casting.beginCast(FIREBALL, "archer", 30, undefined);
  const logged = new Map<string | undefined, CombatEvent[]>();
  for (let i = 0; i < 400 && casting.activeCast !== undefined; i += 1) {
    for (const entry of match.step(DT).log) {
      logged.set(entry.skillId, [...(logged.get(entry.skillId) ?? []), ...entry.events]);
    }
  }
  expect(casting.activeCast).toBeUndefined();
  return logged;
}

const CUT: CombatEvent = { kind: "interrupted", targetId: "foe", skillId: FIREBALL };

describe("critical-hit riders after the attack skill (#5480)", () => {
  it("a critical Savage Shot interrupts the spell itself, with no miss", () => {
    const own = shoot(0).get(SAVAGE) ?? [];
    expect(own.map((event) => event.kind)).toEqual(["damage", "interrupted"]);
    expect(own).toContainEqual(CUT);
  });

  it("a critical Distracting Shot disables the spell it interrupted", () => {
    expect(shoot(1).get(DISTRACTING)).toEqual([
      expect.objectContaining({ kind: "damage", targetId: "foe" }),
      CUT,
      { kind: "skill-disabled", targetId: "foe", skillId: FIREBALL, seconds: 20 },
    ]);
  });

  it("a plain critical arrow still interrupts through Disrupting Accuracy", () => {
    expect(shoot(undefined).get("ranger.disrupting-accuracy")).toContainEqual(CUT);
  });
});

describe("a melee attack skill's critical under Find Their Weakness! (#5480)", () => {
  it("Axe Twist on a foe with no Deep Wound: no Weakness, the Deep Wound after", () => {
    const axeTwist = getSkill("warrior.axe-twist");
    if (axeTwist === undefined) {
      throw new Error("missing warrior.axe-twist");
    }
    const warrior = makeCombatant({
      id: "w",
      equipment: wielding(WEAPONS.axe, "warrior.axe-mastery"),
      attributeRanks: new Map([["warrior.axe-mastery", 12]]),
    });
    warrior.statuses.apply("find-their-weakness", 30, "p", NO_RANKS);
    const victim = makeCombatant({ id: "f", team: 1, health: 1e6, maxHealth: 1e6 });
    resolveAttackSkill(
      {
        surroundings: new Map(),
        skill: axeTwist,
        caster: warrior,
        targets: [victim],
        rng: createRng(1),
        rules: ALWAYS_CRIT.combat,
      },
      () => false,
      [],
    );
    expect(victim.statuses.has("deep-wound")).toBe(true);
    expect(victim.statuses.has("weakness")).toBe(false);
    // The rider fired, and ended with it.
    expect(warrior.statuses.has("find-their-weakness")).toBe(false);
  });
});
