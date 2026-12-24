import type { Weapon } from "../equipment/weapons.js";
import { unarmedResolvedEquipment, type ResolvedEquipment } from "../equipment/resolve.js";
import type { CombatLogEntry } from "../match/combat-log.js";
import type { MatchSimulation, Participant, ParticipantSpec } from "../match/simulation.js";
import { ADRENALINE_PER_STRIKE, MINIMAL_GW_INSPIRED_PVP_V1, type Ruleset } from "../ruleset.js";
import { createRng } from "../rng.js";
import type { Vec2 } from "../vec2.js";
import { payCost } from "./activation.js";
import { CastState } from "./cast-state.js";
import { getSkill } from "./catalog.js";
import { applySkillEffects, type CombatEvent } from "./effects.js";
import {
  STATUS_DEFINITIONS,
  StatusSet,
  forgetFolds,
  isStatusId,
  type StatusDefinition,
  type StatusId,
} from "./status.js";
import type { Combatant, Skill, Surroundings } from "./types.js";

/**
 * Test/benchmark helper for building combatants. Lives in `src/` rather
 * than a test file because headless simulation tooling (brief §15, §28)
 * will want it too.
 */
export function makeCombatant(overrides: Partial<Combatant> & { id: string }): Combatant {
  const statuses = overrides.statuses ?? new StatusSet("fleshy");
  return {
    health: 500,
    maxHealth: 500,
    energy: 50,
    maxEnergy: 50,
    overcast: 0,
    morale: 0,
    baseEnergyPips: 0,
    adrenaline: new Map(),
    skillBar: [],
    lastCombatAt: 0,
    attributeRanks: new Map(),
    borrowedAttribute: null,
    heldAttributeDeltas: [],
    team: 0,
    dead: false,
    statuses,
    cast: new CastState(overrides.id, statuses),
    attack: undefined,
    knockdownRemaining: 0,
    invulnerableRemaining: 0,
    lastFoeTeam: undefined,
    soulReapingTriggers: [],
    nextMaintainSeq: 0,
    chainMarks: new Map(),
    moving: false,
    controlled: { minion: 0, spirit: 0, pet: 0 },
    // Armor at the reference level, so an unconfigured test combatant
    // takes damage for exactly its stated amount. A test that wants to
    // exercise mitigation says so explicitly.
    equipment: unarmedResolvedEquipment(MINIMAL_GW_INSPIRED_PVP_V1.combat.armorReferenceLevel),
    lossGuard: undefined,
    ...overrides,
  };
}

/**
 * Run `fn` with these statuses speeding up or slowing down attacks: a
 * test of the hook lends the multiplier to an existing status for the
 * length of `fn`.
 */
export function withAttackDuration<T>(
  multipliers: Partial<Record<StatusId, number>>,
  fn: () => T,
): T {
  const overrides: Partial<Record<StatusId, Partial<StatusDefinition>>> = {};
  for (const [id, multiplier] of Object.entries(multipliers)) {
    if (isStatusId(id)) {
      overrides[id] = { attackDurationMultiplier: multiplier };
    }
  }
  return withStatusDefinitions(overrides, fn);
}

/**
 * Run `fn` with these statuses' definitions changed: how a test reaches
 * a hook no catalog status uses yet, or makes
 * a chance certain.
 */
export function withStatusDefinitions<T>(
  overrides: Partial<Record<StatusId, Partial<StatusDefinition>>>,
  fn: () => T,
): T {
  const table: Record<StatusId, StatusDefinition> = STATUS_DEFINITIONS;
  const saved = { ...table };
  try {
    for (const [id, override] of Object.entries(overrides)) {
      if (isStatusId(id)) {
        table[id] = { ...table[id], ...override, id };
      }
    }
    forgetFolds();
    return fn();
  } finally {
    Object.assign(table, saved);
    forgetFolds();
  }
}

/**
 * Fill `combatant`'s adrenaline (#463) for each of `skillIds`, or for every
 * adrenaline skill on its bar with none named, to that skill's whole cost.
 */
export function chargeAdrenaline(combatant: Combatant, ...skillIds: string[]): void {
  for (const skillId of skillIds.length > 0 ? skillIds : [...combatant.adrenaline.keys()]) {
    const cost = getSkill(skillId)?.cost;
    if (cost?.kind === "adrenaline") {
      combatant.adrenaline.set(skillId, cost.amount * ADRENALINE_PER_STRIKE);
    }
  }
}

/** The strikes `combatant` holds for `skillId`, 0 for none (#463). */
export function strikesOf(combatant: Combatant, skillId: string): number {
  return (combatant.adrenaline.get(skillId) ?? 0) / ADRENALINE_PER_STRIKE;
}

/** Seconds one tick of the default ruleset takes. */
export const DT = 1 / MINIMAL_GW_INSPIRED_PVP_V1.tickRateHz;

/** The default rules with no critical hits, so a hit deals its stated damage. */
export const NO_CRIT: Ruleset = {
  ...MINIMAL_GW_INSPIRED_PVP_V1,
  combat: { ...MINIMAL_GW_INSPIRED_PVP_V1.combat, criticalBaseChance: -1 },
};

/** The catalogue's skill `id`; throws when there is none. */
export function skill(id: string): Skill {
  const found = getSkill(id);
  if (found === undefined) {
    throw new Error(`unknown skill ${id}`);
  }
  return found;
}

/** `user` pays for `skillId` and its effects land on `target`; returns the events. */
export function useSkill(
  user: Combatant,
  skillId: string,
  target: Combatant,
  surroundings: Surroundings = new Map(),
): CombatEvent[] {
  payCost(skill(skillId), user);
  return applySkillEffects({
    surroundings,
    skill: skill(skillId),
    caster: user,
    targets: [target],
    rng: createRng(1),
    rules: MINIMAL_GW_INSPIRED_PVP_V1.combat,
  });
}

/** The participant `id` of `sim`; throws when it is not in the match. */
export function participantOf(sim: MatchSimulation, id: string): Participant {
  const found = sim.get(id);
  if (found === undefined) {
    throw new Error(`no participant ${id}`);
  }
  return found;
}

/** The combatant of participant `id` of `sim`; throws when it is not in the match. */
export function combatantOf(sim: MatchSimulation, id: string): Combatant {
  return participantOf(sim, id).combatant;
}

/** Step `sim` for `seconds` and return everything it logged. */
export function stepFor(sim: MatchSimulation, seconds: number): CombatLogEntry[] {
  const log: CombatLogEntry[] = [];
  for (let i = 0; i < Math.round(seconds / DT); i += 1) {
    log.push(...sim.step(DT).log);
  }
  return log;
}

/** Step `sim` for `seconds` and return the events of everything it logged. */
export function stepEvents(sim: MatchSimulation, seconds: number): CombatEvent[] {
  return stepFor(sim, seconds).flatMap((entry) => entry.events);
}

/** The amounts of the damage `targetId` took in `events`, in order. */
export function damageTo(events: readonly CombatEvent[], targetId: string): number[] {
  return events.flatMap((event) =>
    event.kind === "damage" && event.targetId === targetId ? [event.amount] : [],
  );
}

/** Reference-level armor and `weapon` in hand, its requirement met. */
export function wielding(weapon: Weapon, attributeId: string): ResolvedEquipment {
  return {
    ...unarmedResolvedEquipment(MINIMAL_GW_INSPIRED_PVP_V1.combat.armorReferenceLevel),
    mainHand: {
      weapon,
      attributeId,
      damageType: weapon.damageType,
      requirementMet: true,
      creatureDamageScale: undefined,
    },
  };
}

/** Builds a participant from its id, team and spawn, and whatever else this one needs. */
export type SpecBuilder = (
  id: string,
  team: number,
  spawn: Vec2,
  extra?: Partial<ParticipantSpec>,
) => ParticipantSpec;

/**
 * A `SpecBuilder` for one test file: an unarmed participant with an empty
 * bar and reference-level armor, changed by `defaults` for every one it builds.
 */
export function specWith(defaults: Partial<ParticipantSpec> = {}): SpecBuilder {
  return (id, team, spawn, extra = {}) => ({
    id,
    team,
    skillBar: [],
    attributeRanks: new Map(),
    equipment: unarmedResolvedEquipment(MINIMAL_GW_INSPIRED_PVP_V1.combat.armorReferenceLevel),
    spawn,
    facing: 0,
    ...defaults,
    ...extra,
  });
}
