import { describe, expect, it } from "vitest";

import { type ResolvedEquipment, unarmedResolvedEquipment } from "../equipment/resolve.js";
import type { DamageType } from "../equipment/types.js";
import { WEAPONS } from "../equipment/weapons.js";
import type { MatchRules } from "../match-rules.js";
import { createRng, type SimulationRng } from "../rng.js";
import { MINIMAL_GW_INSPIRED_PVP_V1 } from "../ruleset.js";
import { energyCostOf } from "../skills/activation.js";
import { getSkill } from "../skills/catalog.js";
import { EN_NAMES, EN_WORDS } from "../skills/describe-words.js";
import { describeSkill } from "../skills/describe.js";
import { applyEffect, type CombatEvent } from "../skills/effects.js";
import {
  aggregateModifiers,
  damageTypeTaken,
  NO_RANKS,
  ownSkillBoost,
  type StatusId,
} from "../skills/status.js";
import {
  DT,
  makeCombatant,
  participantOf as get,
  specWith,
  stepEvents as stepFor,
} from "../skills/testing.js";
import { effectiveMaxHealth, moveSpeedMultiplier } from "../skills/tick.js";
import type { Combatant, Skill } from "../skills/types.js";
import { landBlow, PLAIN_BLOW, weaponSnapshotOf } from "../skills/weapon-attack.js";
import { vec2, type Vec2 } from "../vec2.js";
import {
  type CreatureKind,
  MatchSimulation,
  type Participant,
  type ParticipantSpec,
} from "./simulation.js";

/** Nature rituals: each slice's spirits in its own block. */

const RULES = MINIMAL_GW_INSPIRED_PVP_V1;
/** The dead stay down long enough for every test here. */
const MATCH: MatchRules = {
  victory: "kill-count",
  scoreToWin: 15,
  timeLimitSeconds: 600,
  deathRule: "respawn",
  respawnSeconds: 60,
  respawnOnWave: false,
  deathPenalty: false,
};
const BOW: ResolvedEquipment = {
  ...unarmedResolvedEquipment(RULES.combat.armorReferenceLevel),
  mainHand: {
    weapon: WEAPONS.flatbow,
    attributeId: "ranger.marksmanship",
    damageType: WEAPONS.flatbow.damageType,
    requirementMet: true,
    creatureDamageScale: undefined,
  },
};
function skillOf(id: string): Skill {
  const skill = getSkill(id);
  if (skill === undefined) {
    throw new Error(`no skill ${id}`);
  }
  return skill;
}
function spirits(sim: MatchSimulation): Participant[] {
  return [...sim.participants()].filter((p) => p.creature?.kind === "spirit");
}
/** A stream that always rolls `roll` and never crits. */
const steady = (roll = 10): SimulationRng =>
  Object.assign(createRng(1), { nextInt: () => roll, nextFloat: () => 0.95 });
/** What a plain blow of `attacker` takes off `victim`. */
function struck(attacker: Combatant, victim: Combatant): number {
  const before = victim.health;
  landBlow(
    weaponSnapshotOf(attacker),
    attacker,
    victim,
    PLAIN_BLOW,
    false,
    steady(),
    RULES.combat,
    [],
    new Map(),
  );
  return before - victim.health;
}

/**
 * Nature rituals (#1745): seven spirits, as Winnowing's, whose auras
 * reach non-spirits of both teams, and the four status primitives they
 * need: a dearer base cost, a barred resurrection, cancelled speed
 * boosts and elemental damage taken as cold.
 */
describe("Nature rituals (#1745)", () => {
  const RES_SIGNET = "common.resurrection-signet";

  /** Each ritual, its aura, and how long its spirit lives at rank 12. */
  const RITUALS: readonly (readonly [string, StatusId, number])[] = [
    ["ranger.fertile-season", "fertile-season", 75],
    ["ranger.quickening-zephyr", "quickening-zephyr", 75],
    ["ranger.frozen-soil", "frozen-soil", 150],
    ["ranger.muddy-terrain", "muddy-terrain", 150],
    ["ranger.conflagration", "conflagration", 198],
    ["ranger.predatory-season", "predatory-season", 198],
    ["ranger.winter", "winter", 198],
  ];

  const AXE: ResolvedEquipment = {
    ...unarmedResolvedEquipment(RULES.combat.armorReferenceLevel),
    mainHand: {
      weapon: WEAPONS.axe,
      attributeId: "warrior.axe-mastery",
      damageType: WEAPONS.axe.damageType,
      requirementMet: true,
      creatureDamageScale: undefined,
    },
  };

  const spec = specWith({
    skillBar: [...RITUALS.map(([skillId]) => skillId), RES_SIGNET],
    attributeRanks: new Map([
      ["ranger.beast-mastery", 12],
      ["ranger.wilderness-survival", 12],
    ]),
    maxHealth: 480,
    maxEnergy: 100,
  });

  /** `r` on team 0 at the origin with `a` beside it, `f` on team 1 in range. */
  function match(...more: ParticipantSpec[]): MatchSimulation {
    return new MatchSimulation({
      seed: "nature-rituals",
      matchRules: MATCH,
      participants: [
        spec("r", 0, vec2(0, 0)),
        spec("a", 0, vec2(0, 200)),
        spec("f", 1, vec2(300, 0)),
        ...more,
      ],
    });
  }

  /** `by` casts `skillId` from its bar, then steps until it has gone off. */
  function ritual(sim: MatchSimulation, skillId: string, by = "r"): CombatEvent[] {
    const slot = get(sim, by).skillBar.indexOf(skillId);
    expect(sim.requestSkill(by, slot)?.check).toEqual({ ok: true });
    return stepFor(sim, skillOf(skillId).activationSeconds + 0.5);
  }

  /** Kill `id` as burning would, so it lies there to be resurrected. */
  function kill(sim: MatchSimulation, id: string): void {
    const victim = get(sim, id);
    victim.combatant.statuses.apply("burning", 10, "f", NO_RANKS);
    victim.combatant.health = 0.2;
    stepFor(sim, DT);
    expect(victim.combatant.dead).toBe(true);
  }

  /** A victim whose armor against `type` is 160 higher than against anything else. */
  function armoredAgainst(type: "cold" | "fire", id = "victim"): Combatant {
    return makeCombatant({
      id,
      team: 1,
      maxHealth: 1000,
      health: 1000,
      equipment: {
        ...unarmedResolvedEquipment(RULES.combat.armorReferenceLevel),
        conditionalArmor: [{ amount: 160, conditions: [{ kind: "vs-type", type }] }],
      },
    });
  }

  describe("energyCostMultiplier (#1745)", () => {
    it("raises the base cost by 30%, rounded half up: 5 is 7, 10 is 13, 25 is 33", () => {
      const zephyred = makeCombatant({ id: "z" });
      zephyred.statuses.project("quickening-zephyr", "r/c1", NO_RANKS);
      const plain = makeCombatant({ id: "p" });
      const cost = (id: string, who: Combatant) => energyCostOf(skillOf(id), who);
      expect(cost("ranger.winnowing", plain)).toBe(5);
      expect(cost("ranger.winnowing", zephyred)).toBe(7);
      expect(cost("ranger.frozen-soil", zephyred)).toBe(13);
      expect(cost("ranger.quickening-zephyr", zephyred)).toBe(33);
    });

    it("leaves a skill with no Energy cost at 0, an adrenal one included", () => {
      const zephyred = makeCombatant({ id: "z" });
      zephyred.statuses.project("quickening-zephyr", "r/c1", NO_RANKS);
      expect(energyCostOf(skillOf(RES_SIGNET), zephyred)).toBe(0);
      const adrenal = skillOf("warrior.sever-artery");
      expect(adrenal.cost?.kind).toBe("adrenaline");
      expect(energyCostOf(adrenal, zephyred)).toBe(0);
    });
  });

  describe("preventsResurrection (#1745)", () => {
    it("refuses a resurrection under Frozen Soil before anything is paid", () => {
      const sim = match();
      ritual(sim, "ranger.frozen-soil");
      kill(sim, "a");
      sim.setTarget("r", "a");
      const caster = get(sim, "r").combatant;
      const energy = caster.energy;
      expect(sim.requestSkill("r", 7)?.check).toEqual({ ok: false, reason: "cannot-resurrect" });
      expect(caster.energy).toBe(energy);
      expect(caster.cast.activeCast).toBeUndefined();
    });

    it("lets a resurrection already being cast go off when Frozen Soil comes", () => {
      const sim = match();
      kill(sim, "a");
      sim.setTarget("r", "a");
      expect(sim.requestSkill("r", 7)?.check).toEqual({ ok: true });
      stepFor(sim, 1);
      get(sim, "r").combatant.statuses.project("frozen-soil", "f/c1", NO_RANKS);
      const events = stepFor(sim, 2 + DT);
      expect(events).toContainEqual(
        expect.objectContaining({ kind: "resurrected", targetId: "a" }),
      );
    });
  });

  describe("preventsSpeedBoosts (#1745)", () => {
    it("cancels a running stance's boost but keeps a slow", () => {
      const muddy = makeCombatant({ id: "m" });
      muddy.statuses.project("muddy-terrain", "r/c1", NO_RANKS);
      expect(moveSpeedMultiplier(muddy)).toBeCloseTo(0.9, 10);
      muddy.statuses.apply("natural-stride", 8, "m", NO_RANKS);
      expect(moveSpeedMultiplier(muddy)).toBeCloseTo(0.9, 10);
      muddy.statuses.apply("crippled", 8, "f", NO_RANKS);
      // Muddy Terrain × Crippled would be 0.45; stacked snares floor at −50% (#4095).
      expect(moveSpeedMultiplier(muddy)).toBe(0.5);
    });
  });

  describe("elementalDamageTakenAs (#1745)", () => {
    it("turns elemental types into cold and leaves physical and the rest", () => {
      const winter = [{ id: "winter" as const }];
      expect(damageTypeTaken("fire", winter)).toBe("cold");
      expect(damageTypeTaken("lightning", winter)).toBe("cold");
      expect(damageTypeTaken("earth", winter)).toBe("cold");
      expect(damageTypeTaken("piercing", winter)).toBe("piercing");
      expect(damageTypeTaken("holy", winter)).toBe("holy");
      expect(damageTypeTaken("fire", [])).toBe("fire");
    });

    it("makes Conflagration's fire arrows cold on a bearer of Winter", () => {
      const ranger = makeCombatant({ id: "ranger", equipment: BOW });
      const plain = struck(ranger, armoredAgainst("cold"));
      ranger.statuses.project("conflagration", "r/c1", NO_RANKS);
      // Fire now, so armor against cold does nothing.
      expect(struck(ranger, armoredAgainst("cold"))).toBe(plain);
      expect(struck(ranger, armoredAgainst("fire"))).toBeLessThan(plain);
      // Under Winter the fire is cold: armor against cold counts again.
      const wintered = armoredAgainst("cold");
      wintered.statuses.project("winter", "r/c2", NO_RANKS);
      expect(struck(ranger, wintered)).toBeLessThan(plain);
      const fireArmored = armoredAgainst("fire");
      fireArmored.statuses.project("winter", "r/c2", NO_RANKS);
      expect(struck(ranger, fireArmored)).toBe(plain);
    });

    it("turns a spell's fire cold too", () => {
      /** What 50 fire damage takes off `victim`. */
      const burnt = (victim: Combatant): number => {
        applyEffect(
          { kind: "damage", type: "fire", armorPenetration: 0, amount: { flat: 50 } },
          {
            caster: makeCombatant({ id: "caster" }),
            target: victim,
            rng: createRng(1),
            rules: RULES.combat,
            surroundings: new Map(),
          },
        );
        return 1000 - victim.health;
      };
      expect(burnt(armoredAgainst("cold"))).toBe(50);
      const wintered = armoredAgainst("cold");
      wintered.statuses.project("winter", "r/c1", NO_RANKS);
      expect(burnt(wintered)).toBeLessThan(50);
      const fireArmored = armoredAgainst("fire");
      fireArmored.statuses.project("winter", "r/c1", NO_RANKS);
      expect(burnt(fireArmored)).toBe(50);
    });
  });

  describe("nature rituals 1 (#1745)", () => {
    it.each(RITUALS)(
      "%s plants a 160 Health, armor 50 spirit whose aura both teams wear and spirits do not",
      (skillId, statusId, lives) => {
        const sim = match();
        ritual(sim, skillId);
        const [spirit, ...others] = spirits(sim);
        expect(others).toEqual([]);
        expect(spirit?.combatant.maxHealth).toBe(160);
        expect(spirit?.combatant.equipment.baseArmor).toBe(50);
        expect(spirit?.creature?.expiresInSeconds).toBeCloseTo(lives - 0.5 - DT, 5);
        expect(["r", "a", "f"].map((id) => get(sim, id).combatant.statuses.has(statusId))).toEqual([
          true,
          true,
          true,
        ]);
        expect(spirit?.combatant.statuses.has(statusId)).toBe(false);
      },
    );

    it("Fertile Season: +130 maximum Health and +8 armor", () => {
      const sim = match();
      const f = get(sim, "f").combatant;
      const before = effectiveMaxHealth(f);
      ritual(sim, "ranger.fertile-season");
      expect(effectiveMaxHealth(f)).toBe(before + 130);
      expect(aggregateModifiers(f.statuses.active).armorModifier).toBe(8);
    });

    it("Quickening Zephyr: a 5 Energy ritual costs 7 and recharges in half the time", () => {
      const sim = match();
      ritual(sim, "ranger.quickening-zephyr");
      const r = get(sim, "r").combatant;
      expect(energyCostOf(skillOf("ranger.muddy-terrain"), r)).toBe(7);
      const energy = r.energy;
      expect(sim.requestSkill("r", 3)?.check).toEqual({ ok: true });
      // Paid as the cast starts, after the aftercast of the one before.
      stepFor(sim, 1);
      expect(r.energy).toBeCloseTo(energy - 7, 0);
      stepFor(sim, 2);
      // 30 s halved, started as the cast ended, under a second ago.
      const recharge = r.cast.rechargeRemaining.get("ranger.muddy-terrain") ?? 0;
      expect(recharge).toBeGreaterThan(14);
      expect(recharge).toBeLessThanOrEqual(15);
    });

    it("Muddy Terrain: 10% slower", () => {
      const sim = match();
      ritual(sim, "ranger.muddy-terrain");
      expect(moveSpeedMultiplier(get(sim, "f").combatant)).toBeCloseTo(0.9, 10);
    });

    it("Conflagration: a bow's blows deal fire, an axe's stay slashing", () => {
      const ranger = makeCombatant({ id: "ranger", equipment: BOW });
      const warrior = makeCombatant({ id: "warrior", equipment: AXE });
      ranger.statuses.project("conflagration", "r/c1", NO_RANKS);
      warrior.statuses.project("conflagration", "r/c1", NO_RANKS);
      expect(weaponSnapshotOf(ranger).damageType).toBe("fire");
      expect(weaponSnapshotOf(warrior).damageType).toBe("slashing");
    });

    it("Predatory Season: heals 20% weaker, and each hit gains its attacker a whole 5 (#3999)", () => {
      const sim = match(spec("w", 0, vec2(260, 0), { equipment: AXE, startHealthFraction: 0.5 }));
      ritual(sim, "ranger.predatory-season");
      const w = get(sim, "w").combatant;
      expect(aggregateModifiers(w.statuses.active).healingMultiplier).toBeCloseTo(0.8, 10);
      expect(sim.requestAttack("w", "f")).toEqual({ ok: true });
      const events = stepFor(sim, 4);
      const hits = events.filter((event) => event.kind === "damage" && event.targetId === "f");
      const heals = events.filter((event) => event.kind === "heal" && event.targetId === "w");
      expect(hits.length).toBeGreaterThan(0);
      expect(heals).toEqual(hits.map(() => ({ kind: "heal", targetId: "w", amount: 5 })));
    });

    it("describes each aura", () => {
      const line = (skillId: string) =>
        describeSkill(
          skillOf(skillId),
          new Map([
            ["ranger.beast-mastery", 12],
            ["ranger.wilderness-survival", 12],
          ]),
          EN_WORDS,
          EN_NAMES,
        ).effects.map(({ text }) => text)[1];
      expect(RITUALS.map(([skillId]) => line(skillId))).toEqual([
        "Non-spirit creatures in its range: +8 armor, +130 maximum health",
        "Non-spirit creatures in its range: skills recharge 50% faster, skills cost 30% more Energy",
        "Non-spirit creatures in its range: cannot use resurrection skills",
        "Non-spirit creatures in its range: moves at 90% speed, speed boosts have no effect",
        "Non-spirit creatures in its range: bow attacks deal fire damage",
        "Non-spirit creatures in its range: −20% healing, your physical attacks: You gain 5 health",
        "Non-spirit creatures in its range: elemental damage taken is cold damage",
      ]);
    });
  });
});

/**
 * Nature rituals (#1873): six more spirits whose auras reach non-spirits
 * of both teams, as rituals 1's (#1745), and the five rules they need:
 * maximum Health per enchantment, a damage bonus for one weapon, a
 * knockdown trigger, a while-under list of status ids, and physical
 * damage dealt as another type.
 */
describe("Nature rituals (#1873)", () => {
  /** Each ritual, its aura, and how long its spirit lives at rank 12. */
  const RITUALS: readonly (readonly [string, StatusId, number])[] = [
    ["ranger.symbiosis", "symbiosis", 198],
    ["ranger.favorable-winds", "favorable-winds", 198],
    ["ranger.brambles", "brambles", 198],
    ["ranger.tranquility", "tranquility", 99],
    ["ranger.toxicity", "toxicity", 150],
    ["ranger.greater-conflagration", "greater-conflagration", 198],
  ];

  const RANKS = new Map([
    ["ranger.beast-mastery", 12],
    ["ranger.marksmanship", 12],
    ["ranger.wilderness-survival", 12],
  ]);

  const SWORD: ResolvedEquipment = {
    ...unarmedResolvedEquipment(RULES.combat.armorReferenceLevel),
    mainHand: {
      weapon: WEAPONS.sword,
      attributeId: "warrior.swordsmanship",
      damageType: WEAPONS.sword.damageType,
      requirementMet: true,
      creatureDamageScale: undefined,
    },
  };

  const spec = specWith({
    skillBar: RITUALS.map(([skillId]) => skillId),
    attributeRanks: RANKS,
    maxHealth: 480,
    maxEnergy: 100,
  });

  /** `r` on team 0 at the origin with `a` beside it, `f` on team 1 in range, `far` out of it. */
  function match(): MatchSimulation {
    return new MatchSimulation({
      seed: "nature-rituals-2",
      matchRules: MATCH,
      participants: [
        spec("r", 0, vec2(0, 0)),
        spec("a", 0, vec2(0, 200)),
        spec("f", 1, vec2(300, 0)),
        spec("far", 1, vec2(4000, 0)),
      ],
    });
  }

  /** `r` casts `skillId` from its bar, then steps until it has gone off. */
  function ritual(sim: MatchSimulation, skillId: string): void {
    const slot = get(sim, "r").skillBar.indexOf(skillId);
    expect(sim.requestSkill("r", slot)?.check).toEqual({ ok: true });
    stepFor(sim, skillOf(skillId).activationSeconds + 0.5);
  }

  /** `target` knocked down by `caster`, as a knockdown skill would. */
  function knockDown(caster: Combatant, target: Combatant): CombatEvent[] {
    return applyEffect(
      { kind: "knockdown", durationSeconds: 2 },
      { caster, target, rng: createRng(1), rules: RULES.combat, surroundings: new Map() },
    );
  }

  /** A victim whose armor against `type` is 160 higher than against anything else. */
  function armoredAgainst(type: DamageType): Combatant {
    return makeCombatant({
      id: "victim",
      team: 1,
      maxHealth: 1000,
      health: 1000,
      equipment: {
        ...unarmedResolvedEquipment(RULES.combat.armorReferenceLevel),
        conditionalArmor: [{ amount: 160, conditions: [{ kind: "vs-type", type }] }],
      },
    });
  }

  describe("nature rituals 2 (#1873)", () => {
    it.each(RITUALS)(
      "%s plants a spirit whose aura both teams in range wear and spirits do not",
      (skillId, statusId, lives) => {
        const sim = match();
        ritual(sim, skillId);
        const [spirit, ...others] = spirits(sim);
        expect(others).toEqual([]);
        expect(spirit?.creature?.expiresInSeconds).toBeCloseTo(lives - 0.5 - DT, 5);
        expect(
          ["r", "a", "f", "far"].map((id) => get(sim, id).combatant.statuses.has(statusId)),
        ).toEqual([true, true, true, false]);
        expect(spirit?.combatant.statuses.has(statusId)).toBe(false);
      },
    );

    it("Symbiosis: +125 maximum Health per enchantment, clamped when one ends", () => {
      const sim = match();
      const f = get(sim, "f").combatant;
      const before = effectiveMaxHealth(f);
      ritual(sim, "ranger.symbiosis");
      expect(effectiveMaxHealth(f)).toBe(before);
      f.statuses.apply("mending", 30, "f", NO_RANKS);
      f.statuses.apply("guardian", 30, "f", NO_RANKS);
      expect(effectiveMaxHealth(f)).toBe(before + 250);
      f.health = before + 250;
      f.statuses.remove("guardian");
      stepFor(sim, DT);
      expect(effectiveMaxHealth(f)).toBe(before + 125);
      expect(f.health).toBeLessThanOrEqual(before + 125);
    });

    it("Favorable Winds: arrows fly twice as fast and strike for +6, a sword's blows do not", () => {
      const archer = makeCombatant({ id: "archer", equipment: BOW });
      const swordsman = makeCombatant({ id: "swordsman", equipment: SWORD });
      const plainArrow = struck(archer, armoredAgainst("cold"));
      const plainSword = struck(swordsman, armoredAgainst("cold"));
      archer.statuses.project("favorable-winds", "r/c1", NO_RANKS);
      swordsman.statuses.project("favorable-winds", "r/c1", NO_RANKS);
      expect(aggregateModifiers(archer.statuses.active).projectileSpeedMultiplier).toBe(2);
      expect(weaponSnapshotOf(archer).damageDelta).toBe(6);
      expect(weaponSnapshotOf(swordsman).damageDelta).toBe(0);
      expect(struck(archer, armoredAgainst("cold"))).toBeGreaterThan(plainArrow);
      expect(struck(swordsman, armoredAgainst("cold"))).toBe(plainSword);
    });

    it("Brambles: a body knocked down in range, foe or ally, takes 5 and bleeds; one outside does not", () => {
      const sim = match();
      ritual(sim, "ranger.brambles");
      const r = get(sim, "r").combatant;
      const bodies = ["f", "a", "far"].map((id) => get(sim, id).combatant);
      const before = bodies.map(({ health }) => health);
      for (const body of bodies) {
        knockDown(r, body);
      }
      const events = stepFor(sim, DT);
      expect(bodies.map((body) => body.statuses.has("bleeding"))).toEqual([true, true, false]);
      for (const id of ["f", "a"]) {
        expect(events).toContainEqual({
          kind: "damage",
          targetId: id,
          amount: 5,
          unreduced: 5,
          critical: false,
        });
      }
      expect(bodies[2]?.health).toBeCloseTo(before[2] ?? 0, 5);
    });

    it("Brambles: a knockdown on a body already down does not fire again", () => {
      const sim = match();
      ritual(sim, "ranger.brambles");
      const r = get(sim, "r").combatant;
      const f = get(sim, "f").combatant;
      knockDown(r, f);
      stepFor(sim, DT);
      f.statuses.remove("bleeding");
      expect(knockDown(r, f)).toEqual([]);
      stepFor(sim, DT);
      expect(f.statuses.has("bleeding")).toBe(false);
    });

    it("Tranquility: enchantments cast in range last 26% shorter, other skills are untouched", () => {
      const sim = match();
      ritual(sim, "ranger.tranquility");
      const { active } = get(sim, "f").combatant.statuses;
      expect(ownSkillBoost(active, skillOf("monk.mending")).durationMultiplier).toBeCloseTo(
        0.74,
        10,
      );
      expect(ownSkillBoost(active, skillOf("ranger.brambles")).durationMultiplier).toBe(1);
    });

    it("Toxicity: -2 Health degeneration while Poisoned or Diseased, once for both", () => {
      const bearer = makeCombatant({ id: "bearer" });
      bearer.statuses.project("toxicity", "r/c1", NO_RANKS);
      expect(aggregateModifiers(bearer.statuses.active).healthPips).toBe(0);
      bearer.statuses.apply("poison", 10, "f", NO_RANKS);
      expect(aggregateModifiers(bearer.statuses.active).healthPips).toBe(-4 - 2);
      bearer.statuses.apply("disease", 10, "f", NO_RANKS);
      expect(aggregateModifiers(bearer.statuses.active).healthPips).toBe(-4 - 4 - 2);
    });

    it("Greater Conflagration: a sword's blow is fire damage, and fire armor applies", () => {
      const swordsman = makeCombatant({ id: "swordsman", equipment: SWORD });
      const plain = struck(swordsman, armoredAgainst("fire"));
      expect(struck(swordsman, armoredAgainst("slashing"))).toBeLessThan(plain);
      swordsman.statuses.project("greater-conflagration", "r/c1", NO_RANKS);
      expect(struck(swordsman, armoredAgainst("fire"))).toBeLessThan(plain);
      // Armor against slashing no longer counts: the blow is fire by then.
      expect(struck(swordsman, armoredAgainst("slashing"))).toBe(plain);
    });

    it("Greater Conflagration: a skill's physical damage is fire, its other types stay", () => {
      /** What 50 damage of `type` from a bearer of Greater Conflagration takes off `victim`. */
      const dealt = (type: DamageType, victim: Combatant): number => {
        const caster = makeCombatant({ id: "caster" });
        caster.statuses.project("greater-conflagration", "r/c1", NO_RANKS);
        applyEffect(
          { kind: "damage", type, armorPenetration: 0, amount: { flat: 50 } },
          {
            caster,
            target: victim,
            rng: createRng(1),
            rules: RULES.combat,
            surroundings: new Map(),
          },
        );
        return 1000 - victim.health;
      };
      expect(dealt("piercing", armoredAgainst("fire"))).toBeLessThan(50);
      expect(dealt("piercing", armoredAgainst("piercing"))).toBe(50);
      expect(dealt("cold", armoredAgainst("fire"))).toBe(50);
    });

    it("describes each aura", () => {
      const line = (skillId: string) =>
        describeSkill(skillOf(skillId), RANKS, EN_WORDS, EN_NAMES).effects.map(
          ({ text }) => text,
        )[1];
      expect(RITUALS.map(([skillId]) => line(skillId))).toEqual([
        "Non-spirit creatures in its range: +125 maximum health per enchantment",
        "Non-spirit creatures in its range: bow attacks deal 6 more damage, arrows move 2× as fast",
        "Non-spirit creatures in its range: takes 5 damage whenever it is knocked down. Whenever it is knocked down: applies Bleeding for 17s (−3 Health degeneration)",
        "Non-spirit creatures in its range: your enchantments last 26% shorter",
        "Non-spirit creatures in its range: while under Poison or Disease: −2 Health degeneration",
        "Non-spirit creatures in its range: physical damage dealt is fire damage",
      ]);
    });

    it("names each spirit after its skill", () => {
      const spiritName = (skillId: string) =>
        skillOf(skillId).effects.flatMap((effect) =>
          effect.kind === "summon" ? [effect.creature.name] : [],
        );
      for (const [skillId] of RITUALS) {
        expect(spiritName(skillId)).toEqual([skillOf(skillId).name]);
      }
    });
  });
});

/**
 * Nature rituals (#1886): Edge of Extinction and Pestilence answer a
 * death in their range; Energizing Wind, Primal Echoes and Roaring Winds
 * change what skills cost and how long they recharge, for both teams.
 */
describe("Nature rituals (#1886)", () => {
  const BAR = [
    "ranger.edge-of-extinction",
    "ranger.pestilence",
    "ranger.energizing-wind",
    "ranger.primal-echoes",
    "ranger.roaring-winds",
    "ranger.muddy-terrain",
    "ranger.antidote-signet",
  ];

  const spec = specWith({
    skillBar: BAR,
    attributeRanks: new Map([
      ["ranger.beast-mastery", 12],
      ["ranger.wilderness-survival", 12],
    ]),
    maxHealth: 500,
    maxEnergy: 100,
  });

  /** A body of `kind` on `team`, owned by `owner`, as a summon would leave it. */
  function creatureSpec(id: string, team: number, spawn: Vec2, kind: CreatureKind, owner: string) {
    return spec(id, team, spawn, {
      skillBar: [],
      creature: {
        ownerId: owner,
        kind,
        look: "bone-minion",
        name: id,
        expiresInSeconds: Number.POSITIVE_INFINITY,
        ageSeconds: 0,
        summonedAtTick: 0,
        skillId: "necromancer.animate-bone-minions",
        aura: undefined,
        onDeath: "vanish",
        ownerDisableSeconds: 0,
        deathBurst: undefined,
        onDeathInRange: undefined,
        pulse: undefined,
        replacedBy: undefined,
        corpsesLeft: 0,
        companionSkillId: undefined,
        leaderId: undefined,
        bondStatusId: undefined,
        mode: "guard",
      },
    });
  }

  function match(...participants: ParticipantSpec[]): MatchSimulation {
    return new MatchSimulation({
      seed: "nature-rituals-3",
      matchRules: MATCH,
      participants: [spec("r", 0, vec2(0, 0)), ...participants],
    });
  }

  /** What `seconds` of steps logged, of `skillId`'s only when given. */
  function stepFor(sim: MatchSimulation, seconds: number, skillId?: string): CombatEvent[] {
    const events: CombatEvent[] = [];
    for (let i = 0; i < Math.round(seconds / DT); i += 1) {
      for (const entry of sim.step(DT).log) {
        if (skillId === undefined || entry.skillId === skillId) {
          events.push(...entry.events);
        }
      }
    }
    return events;
  }

  /** `r` casts `skillId` from its bar, then steps until it has gone off. */
  function ritual(sim: MatchSimulation, skillId: string): void {
    expect(sim.requestSkill("r", BAR.indexOf(skillId))?.check).toEqual({ ok: true });
    stepFor(sim, skillOf(skillId).activationSeconds + 0.5);
  }

  /** `id` at `fraction` of its maximum Health. */
  function hurt(sim: MatchSimulation, id: string, fraction: number): Combatant {
    const { combatant } = get(sim, id);
    combatant.health = Math.round(effectiveMaxHealth(combatant) * fraction);
    return combatant;
  }

  /** Kill `id` as burning would, and return what Edge of Extinction did. */
  function kill(sim: MatchSimulation, id: string): CombatEvent[] {
    const victim = get(sim, id).combatant;
    victim.statuses.apply("burning", 10, "x", NO_RANKS);
    victim.health = 0.2;
    const events = stepFor(sim, DT, "ranger.edge-of-extinction");
    expect(victim.dead).toBe(true);
    return events;
  }

  function damageTo(events: readonly CombatEvent[], id: string): number {
    return events
      .filter((event) => event.kind === "damage" && event.targetId === id)
      .reduce((sum, event) => sum + (event.kind === "damage" ? event.amount : 0), 0);
  }

  /** A combatant inside the aura of `statusId`. */
  function under(
    statusId: StatusId,
    energy = 100,
    ranks: ReadonlyMap<string, number> = NO_RANKS,
  ): Combatant {
    const combatant = makeCombatant({ id: "c", maxEnergy: 100 });
    combatant.energy = energy;
    combatant.statuses.project(statusId, "r/c1", ranks);
    return combatant;
  }

  describe("Edge of Extinction (#1886)", () => {
    it("hits each body of the dead one's type in range below 90%, allies too, for 43", () => {
      const sim = match(
        spec("dies", 1, vec2(300, 0)),
        spec("low", 1, vec2(400, 0)),
        spec("ally", 0, vec2(0, 300)),
        spec("full", 1, vec2(500, 0)),
        spec("far", 1, vec2(1400, 0)),
        creatureSpec("minion", 1, vec2(300, 100), "minion", "low"),
      );
      ritual(sim, "ranger.edge-of-extinction");
      hurt(sim, "low", 0.8);
      hurt(sim, "ally", 0.8);
      hurt(sim, "full", 0.95);
      hurt(sim, "far", 0.5);
      hurt(sim, "minion", 0.5);
      const events = kill(sim, "dies");
      expect(damageTo(events, "low")).toBe(43);
      expect(damageTo(events, "ally")).toBe(43);
      expect(damageTo(events, "full")).toBe(0);
      expect(damageTo(events, "far")).toBe(0);
      expect(damageTo(events, "minion")).toBe(0);
    });

    it("a minion's death hits only minions", () => {
      const sim = match(
        spec("low", 1, vec2(400, 0)),
        creatureSpec("dies", 1, vec2(300, 0), "minion", "low"),
        creatureSpec("other", 1, vec2(300, 100), "minion", "low"),
      );
      ritual(sim, "ranger.edge-of-extinction");
      hurt(sim, "low", 0.5);
      hurt(sim, "other", 0.5);
      const events = kill(sim, "dies");
      expect(damageTo(events, "other")).toBe(43);
      expect(damageTo(events, "low")).toBe(0);
    });

    it("a dying guard hits a player, and a dying player a priest: both are Human (#4000)", () => {
      const sim = match(
        spec("low", 1, vec2(400, 0)),
        creatureSpec("guard", 1, vec2(300, 0), "guard", "low"),
        creatureSpec("priest", 1, vec2(300, 100), "priest", "low"),
        creatureSpec("pet", 1, vec2(500, 0), "pet", "low"),
      );
      ritual(sim, "ranger.edge-of-extinction");
      hurt(sim, "low", 0.5);
      hurt(sim, "priest", 0.5);
      hurt(sim, "pet", 0.5);
      const events = kill(sim, "guard");
      expect(damageTo(events, "low")).toBe(43);
      expect(damageTo(events, "priest")).toBe(43);
      expect(damageTo(events, "pet")).toBe(0);
    });

    it("a death it causes fires it again", () => {
      const sim = match(
        spec("dies", 1, vec2(300, 0)),
        spec("next", 1, vec2(400, 0)),
        spec("last", 1, vec2(500, 0)),
      );
      ritual(sim, "ranger.edge-of-extinction");
      get(sim, "next").combatant.health = 30;
      hurt(sim, "last", 0.5);
      const before = get(sim, "last").combatant.health;
      const events = kill(sim, "dies");
      expect(get(sim, "next").combatant.dead).toBe(true);
      expect(damageTo(events, "last")).toBe(86);
      expect(get(sim, "last").combatant.health).toBe(before - 86);
    });
  });

  describe("Pestilence (#1886)", () => {
    it("spreads the corpse's conditions, with their time left, to nearby bodies with one", () => {
      const sim = match(
        spec("dies", 1, vec2(300, 0)),
        spec("sick", 1, vec2(350, 0)),
        spec("clean", 1, vec2(300, 50)),
      );
      ritual(sim, "ranger.pestilence");
      get(sim, "dies").combatant.statuses.apply("bleeding", 12, "x", NO_RANKS);
      get(sim, "sick").combatant.statuses.apply("poison", 5, "x", NO_RANKS);
      kill(sim, "dies");
      const caught = get(sim, "sick").combatant.statuses.get("bleeding");
      expect(caught?.remainingSeconds).toBeGreaterThan(11);
      expect(caught?.remainingSeconds).toBeLessThanOrEqual(12);
      expect(caught?.sourceId).toBe("x");
      expect(get(sim, "sick").combatant.statuses.has("burning")).toBe(true);
      expect(get(sim, "clean").combatant.statuses.active).toEqual([]);
    });
  });

  describe("Energizing Wind (#1886)", () => {
    it("takes 15 off, never below 10, and leaves a cost under 10 alone", () => {
      const wind = under("energizing-wind");
      const cost = (id: string) => energyCostOf(skillOf(id), wind);
      expect(cost("ranger.quickening-zephyr")).toBe(10);
      expect(cost("ranger.energizing-wind")).toBe(10);
      expect(cost("ranger.roaring-winds")).toBe(10);
      expect(cost("ranger.winnowing")).toBe(5);
    });

    it("under Quickening Zephyr too, the cost is raised before the discount: 25 is 33, then 18", () => {
      const both = under("energizing-wind");
      both.statuses.project("quickening-zephyr", "r/c2", NO_RANKS);
      expect(energyCostOf(skillOf("ranger.quickening-zephyr"), both)).toBe(18);
    });

    it("recharges a skill 25% slower", () => {
      const sim = match();
      ritual(sim, "ranger.energizing-wind");
      ritual(sim, "ranger.muddy-terrain");
      const recharge = get(sim, "r").combatant.cast.rechargeRemaining.get("ranger.muddy-terrain");
      // 30 s × 1.25, started as the cast ended, under a second ago.
      expect(recharge).toBeGreaterThan(36.5);
      expect(recharge).toBeLessThanOrEqual(37.5);
    });
  });

  describe("Primal Echoes (#1886)", () => {
    it("a signet costs 10, and a spell what it did", () => {
      const echoed = under("primal-echoes");
      expect(energyCostOf(skillOf("ranger.antidote-signet"), echoed)).toBe(10);
      expect(energyCostOf(skillOf("ranger.winnowing"), echoed)).toBe(5);
    });

    it("refuses a signet at 9 Energy, and takes 10 at 10", () => {
      const sim = match();
      ritual(sim, "ranger.primal-echoes");
      const r = get(sim, "r").combatant;
      const slot = BAR.indexOf("ranger.antidote-signet");
      r.energy = 9;
      expect(sim.requestSkill("r", slot)?.check).toEqual({
        ok: false,
        reason: "insufficient-energy",
      });
      r.energy = 10;
      expect(sim.requestSkill("r", slot)?.check).toEqual({ ok: true });
      // Paid as the cast starts, after the ritual's aftercast.
      stepFor(sim, 1);
      expect(r.energy).toBeLessThan(1);
    });
  });

  describe("Roaring Winds (#1886)", () => {
    it("a shout or chant costs 1 more at its summoner's Wilderness Survival 0", () => {
      expect(energyCostOf(skillOf("paragon.fall-back"), under("roaring-winds"))).toBe(11);
    });

    it("a shout or chant costs 4 more at 12, a spell and an adrenal shout no more", () => {
      const roaring = under("roaring-winds", 100, new Map([["ranger.wilderness-survival", 12]]));
      expect(energyCostOf(skillOf("paragon.fall-back"), roaring)).toBe(14);
      expect(energyCostOf(skillOf("paragon.anthem-of-flame"), roaring)).toBe(9);
      expect(energyCostOf(skillOf("ranger.winnowing"), roaring)).toBe(5);
      expect(energyCostOf(skillOf("paragon.go-for-the-eyes"), roaring)).toBe(0);
    });
  });

  describe("tooltips (#1886)", () => {
    it("say what each spirit does", () => {
      const ranks = new Map([
        ["ranger.beast-mastery", 12],
        ["ranger.wilderness-survival", 12],
      ]);
      const lines = (id: string) =>
        describeSkill(skillOf(id), ranks, EN_WORDS, EN_NAMES).effects.map(({ text }) => text);
      expect(lines("ranger.edge-of-extinction")).toContain(
        "When a non-spirit dies in its range, each of its type in its range below 90% Health takes 43 damage",
      );
      expect(lines("ranger.pestilence")).toContain(
        "When a non-spirit dies in its range, its conditions spread to each non-spirit in the area that has a condition",
      );
      expect(lines("ranger.energizing-wind").join("\n")).toContain(
        "cost 15 less Energy (minimum 10) and recharge 25% slower",
      );
      expect(lines("ranger.primal-echoes").join("\n")).toContain("your signets cost 10 Energy");
      expect(lines("ranger.roaring-winds").join("\n")).toContain("your shouts cost 4 more Energy");
    });
  });
});

/**
 * Nature rituals (#1956): three elite spirits whose auras answer what
 * the bodies in range do. Quicksand drains each attack and skill, Famine
 * strikes a drop to 0 Energy, Lacerate worsens Bleeding and makes its
 * own when it dies.
 */
describe("Nature rituals (#1956)", () => {
  const RITUALS = ["ranger.quicksand", "ranger.famine", "ranger.lacerate"];

  const RANKS = new Map([
    ["ranger.beast-mastery", 12],
    ["ranger.marksmanship", 12],
    ["ranger.wilderness-survival", 12],
    ["elementalist.fire-magic", 12],
  ]);

  /** `f`'s bar: a 5e spell and a 10e attack skill. */
  const FLARE = 0;
  const POWER_SHOT = 1;

  function spec(id: string, team: number, spawn: Vec2, skillBar: string[]): ParticipantSpec {
    return {
      id,
      team,
      skillBar,
      attributeRanks: RANKS,
      equipment: BOW,
      maxHealth: 480,
      maxEnergy: 100,
      spawn,
      facing: 0,
    };
  }

  /** `r` on team 0 at the origin with `a` beside it, `f` on team 1 in range, `far` out of it. */
  function match(): MatchSimulation {
    const foeBar = ["elementalist.flare", "ranger.power-shot"];
    return new MatchSimulation({
      seed: "nature-rituals-4",
      matchRules: MATCH,
      participants: [
        spec("r", 0, vec2(0, 0), RITUALS),
        spec("a", 0, vec2(0, 200), []),
        spec("f", 1, vec2(300, 0), foeBar),
        spec("far", 1, vec2(4000, 0), foeBar),
      ],
    });
  }

  /** `r` casts each of `skillIds` from its bar in turn, stepping until each has gone off. */
  function ritual(sim: MatchSimulation, ...skillIds: string[]): void {
    for (const skillId of skillIds) {
      const slot = get(sim, "r").skillBar.indexOf(skillId);
      expect(sim.requestSkill("r", slot)?.check).toEqual({ ok: true });
      stepFor(sim, skillOf(skillId).activationSeconds + 1);
    }
  }

  /** The Famine damage `id` takes over `seconds`. */
  function famineHits(sim: MatchSimulation, id: string, seconds: number): number[] {
    const hits: number[] = [];
    for (let i = 0; i < Math.round(seconds / DT); i += 1) {
      for (const entry of sim.step(DT).log) {
        if (entry.skillId === "ranger.famine") {
          for (const event of entry.events) {
            if (event.kind === "damage" && event.targetId === id) {
              hits.push(event.amount);
            }
          }
        }
      }
    }
    return hits;
  }

  /**
   * How much more Energy `id` spends doing `act` with Quicksand up than
   * without it: the two matches differ only in the ritual.
   */
  function quicksandCost(id: string, act: (sim: MatchSimulation) => void): number {
    const energyAfter = (withRitual: boolean): number => {
      const sim = match();
      if (withRitual) {
        ritual(sim, "ranger.quicksand");
      } else {
        stepFor(sim, skillOf("ranger.quicksand").activationSeconds + 1);
      }
      get(sim, id).combatant.energy = 20;
      act(sim);
      return get(sim, id).combatant.energy;
    };
    return energyAfter(false) - energyAfter(true);
  }

  describe("nature rituals 4 (#1956)", () => {
    it("summons each as a spirit wearing its aura over both teams", () => {
      for (const [skillId, statusId] of [
        ["ranger.quicksand", "quicksand"],
        ["ranger.famine", "famine"],
        ["ranger.lacerate", "lacerate"],
      ] as const) {
        const sim = match();
        ritual(sim, skillId);
        expect(get(sim, "f").combatant.statuses.has(statusId)).toBe(true);
        expect(get(sim, "a").combatant.statuses.has(statusId)).toBe(true);
        expect(get(sim, "far").combatant.statuses.has(statusId)).toBe(false);
      }
    });

    it("Quicksand: a spell costs 1 more, a plain shot 1, an attack skill 2", () => {
      const use = (slot: number) => (sim: MatchSimulation) => {
        sim.setTarget("f", "r");
        expect(sim.requestSkill("f", slot)?.check).toEqual({ ok: true });
        stepFor(sim, 2);
      };
      expect(quicksandCost("f", use(FLARE))).toBeCloseTo(1, 6);
      expect(quicksandCost("f", use(POWER_SHOT))).toBeCloseTo(2, 6);
      // Plain shots: 1 each, whatever the bow's pace.
      const shots = quicksandCost("f", (sim) => {
        sim.requestAttack("f", "r");
        stepFor(sim, 3);
      });
      expect(shots).toBeGreaterThanOrEqual(1);
      expect(shots).toBeCloseTo(Math.round(shots), 6);
    });

    it("Famine: a drop to 0 Energy takes 60 once; staying there takes no more", () => {
      const sim = match();
      ritual(sim, "ranger.famine");
      const f = get(sim, "f").combatant;
      f.energy = 5.5;
      sim.setTarget("f", "r");
      expect(sim.requestSkill("f", FLARE)?.check).toEqual({ ok: true });
      const hits: number[] = [];
      for (let i = 0; i < Math.round(5 / DT); i += 1) {
        hits.push(...famineHits(sim, "f", DT));
        if (f.energy > 0.5) {
          f.energy = 0.5;
        }
      }
      expect(hits).toEqual([60]);
    });

    it("Famine: a body that walks in already at 0 takes nothing", () => {
      const sim = match();
      ritual(sim, "ranger.famine");
      const far = get(sim, "far");
      far.combatant.energy = 0;
      stepFor(sim, DT);
      far.position = vec2(300, 100);
      far.combatant.energy = 0;
      expect(famineHits(sim, "far", 0.5)).toEqual([]);
      expect(far.combatant.statuses.has("famine")).toBe(true);
    });

    it("Famine with Quicksand: a 1-Energy foe that shoots loses its last and takes 60", () => {
      const sim = match();
      ritual(sim, "ranger.quicksand", "ranger.famine");
      const f = get(sim, "f").combatant;
      sim.requestAttack("f", "r");
      const hits: number[] = [];
      for (let i = 0; i < Math.round(3 / DT) && hits.length === 0; i += 1) {
        f.energy = 1;
        hits.push(...famineHits(sim, "f", DT));
      }
      expect(hits).toEqual([60]);
    });

    it("Lacerate: -2 more degeneration on a Bleeding body only", () => {
      const bearer = makeCombatant({ id: "bearer" });
      bearer.statuses.project("lacerate", "r/c1", NO_RANKS);
      expect(aggregateModifiers(bearer.statuses.active).healthPips).toBe(0);
      bearer.statuses.apply("bleeding", 10, "f", NO_RANKS);
      expect(aggregateModifiers(bearer.statuses.active).healthPips).toBe(-3 - 2);
    });

    it("Lacerate: at its end every non-spirit in range under 90% Health bleeds 21 s", () => {
      const sim = match();
      ritual(sim, "ranger.lacerate");
      const spirit = [...sim.participants()].find((p) => p.creature?.kind === "spirit");
      if (spirit?.creature === undefined) {
        throw new Error("no spirit");
      }
      const [f, a, r, far] = ["f", "a", "r", "far"].map((id) => get(sim, id).combatant);
      if (f === undefined || a === undefined || r === undefined || far === undefined) {
        throw new Error("missing");
      }
      for (const body of [f, a, far]) {
        body.health = 0.8 * effectiveMaxHealth(body);
      }
      r.health = 0.9 * effectiveMaxHealth(r);
      spirit.creature.expiresInSeconds = DT / 2;
      stepFor(sim, DT);
      expect(sim.get(spirit.id)).toBeUndefined();
      expect(f.statuses.get("bleeding")?.remainingSeconds).toBeCloseTo(21, 0);
      expect(a.statuses.get("bleeding")?.remainingSeconds).toBeCloseTo(21, 0);
      expect(r.statuses.has("bleeding")).toBe(false);
      expect(far.statuses.has("bleeding")).toBe(false);
    });

    it("says what each does", () => {
      const lines = (id: string) =>
        describeSkill(skillOf(id), RANKS, EN_WORDS, EN_NAMES).effects.map(({ text }) => text);
      expect(lines("ranger.lacerate")).toContain(
        "When it dies, non-spirit creatures in its range under 90% Health begin Bleeding for 21 seconds",
      );
      expect(lines("ranger.quicksand").join(" ")).toContain("uses a skill");
      expect(lines("ranger.famine").join(" ")).toContain("drops to 0 Energy");
    });
  });
});
