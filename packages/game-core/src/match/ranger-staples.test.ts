import { describe, expect, it } from "vitest";

import { AREA_ADJACENT, AREA_IN_THE_AREA, AREA_NEARBY, RANGE_MELEE } from "../distances.js";
import { unarmedResolvedEquipment } from "../equipment/resolve.js";
import { type Weapon, WEAPONS } from "../equipment/weapons.js";
import { createRng, seedFromString } from "../rng.js";
import { MINIMAL_GW_INSPIRED_PVP_V1, type Ruleset } from "../ruleset.js";
import { EN_NAMES, EN_WORDS } from "../skills/describe-words.js";
import { describeSkill, describeStatus } from "../skills/describe.js";
import { type CombatEvent, stateHolds } from "../skills/effects.js";
import { aggregateModifiers, NO_RANKS, type StatusId } from "../skills/status.js";
import {
  damageTo,
  DT,
  makeCombatant,
  NO_CRIT,
  participantOf as get,
  skill,
  specWith,
  stepFor,
  wielding,
} from "../skills/testing.js";
import { attackDamageTypeOf, blockChanceOf, statusMoveSpeed } from "../skills/tick.js";
import {
  type Combatant,
  isEasilyInterrupted,
  KNOCKDOWN_SECONDS,
  type StateCondition,
} from "../skills/types.js";
import {
  attackDurationSeconds,
  lowRankMisses,
  resolveAttackSkill,
  resolveSwing,
  swingIntervalSeconds,
} from "../skills/weapon-attack.js";
import { vec2, type Vec2 } from "../vec2.js";
import type { CombatLogEntry } from "./combat-log.js";
import { MatchSimulation, type ParticipantSpec } from "./simulation.js";

/** The Ranger staples: each slice's skills in its own block. */

const RULES = MINIMAL_GW_INSPIRED_PVP_V1;
const HUNTERS_SHOT = "ranger.hunters-shot";
/** A signet: another stance would end Serpent's Quickness before its recharge is read. */
const SIGNET = "warrior.healing-signet";
const spec = specWith({ maxHealth: 1e6, maxEnergy: 1000 });
function events(log: readonly CombatLogEntry[]): CombatEvent[] {
  return log.flatMap((entry) => entry.events);
}

/**
 * The Ranger staples (#976): Lightning Reflexes and Escape, two stances
 * that block, and Pin Down and Hunter's Shot, two arrows that cripple and
 * bleed. Escape ends on a melee attack only: a shot keeps it.
 */
describe("Ranger staples (#976)", () => {
  const NOWHERE = (): boolean => false;
  const PIN_DOWN = "ranger.pin-down";
  const SAVAGE_SHOT = "ranger.savage-shot";

  const ended = (statusId: StatusId, targetId = "r"): CombatEvent => ({
    kind: "status-expired",
    targetId,
    statusId,
  });

  const victim = (): Combatant => makeCombatant({ id: "t", team: 1, health: 1e6, maxHealth: 1e6 });

  /** A ranger holding `weapon`, in Escape. */
  function escaping(weapon: Weapon, attributeId: string): Combatant {
    const ranger = makeCombatant({
      id: "r",
      team: 0,
      equipment: wielding(weapon, attributeId),
      attributeRanks: new Map([[attributeId, 12]]),
    });
    ranger.statuses.apply("escape", 7, "r", NO_RANKS);
    return ranger;
  }

  function swing(attacker: Combatant, seed = 1): CombatEvent[] {
    return resolveSwing({
      attacker,
      target: {
        combatant: victim(),
        position: vec2(40, 0),
        floors: 1,
        layer: 0,
        creature: undefined,
      },
      surroundings: new Map(),
      rng: createRng(seed),
      rules: RULES.combat,
      exposed: NOWHERE,
    }).events;
  }

  describe("the four skills (#976)", () => {
    it("last as long as the PvP corpus says", () => {
      expect(skill("ranger.lightning-reflexes")).toMatchObject({
        target: "self",
        effects: [
          {
            kind: "apply-status",
            statusId: "lightning-reflexes",
            durationSeconds: {
              scaling: { attributeId: "ranger.expertise", atZero: 5, atTwelve: 9.8 },
            },
          },
        ],
      });
      expect(skill("ranger.escape")).toMatchObject({
        target: "self",
        effects: [
          {
            kind: "apply-status",
            statusId: "escape",
            durationSeconds: {
              scaling: { attributeId: "ranger.expertise", atZero: 1, atTwelve: 6.6 },
            },
          },
        ],
      });
      expect(skill(PIN_DOWN)).toMatchObject({
        attack: { weapon: "bow", unblockable: false },
        effects: [
          {
            kind: "apply-status",
            statusId: "crippled",
            durationSeconds: {
              scaling: { attributeId: "ranger.marksmanship", atZero: 3, atTwelve: 12.6 },
            },
          },
        ],
      });
      expect(skill(HUNTERS_SHOT)).toMatchObject({
        attack: { weapon: "bow", unblockable: false },
        effects: [
          {
            kind: "apply-status",
            statusId: "bleeding",
            durationSeconds: {
              scaling: { attributeId: "ranger.marksmanship", atZero: 3, atTwelve: 20.6 },
            },
          },
        ],
      });
    });

    it("are stances that end each other, and Natural Stride", () => {
      const ranger = makeCombatant({ id: "r" });
      ranger.statuses.apply("natural-stride", 7, "r", NO_RANKS);
      ranger.statuses.apply("lightning-reflexes", 10, "r", NO_RANKS);
      expect(ranger.statuses.active.map(({ id }) => id)).toEqual(["lightning-reflexes"]);
      ranger.statuses.apply("escape", 7, "r", NO_RANKS);
      expect(ranger.statuses.active.map(({ id }) => id)).toEqual(["escape"]);
    });
  });

  describe("Lightning Reflexes (#976)", () => {
    it("blocks 75% of melee and of projectile attacks, and attacks 33% faster", () => {
      const ranger = makeCombatant({
        id: "r",
        equipment: wielding(WEAPONS.longbow, "ranger.marksmanship"),
      });
      const plain = swingIntervalSeconds(ranger);
      ranger.statuses.apply("lightning-reflexes", 10, "r", NO_RANKS);
      expect(blockChanceOf(ranger, "melee", false, [])).toBe(0.75);
      expect(blockChanceOf(ranger, "projectile", false, [])).toBe(0.75);
      expect(swingIntervalSeconds(ranger)).toBeCloseTo(plain * 0.67, 10);
      // Hunter's Shot's 1 s.
      expect(attackDurationSeconds(ranger, 1)).toBeCloseTo(0.67, 10);
    });

    it("says so", () => {
      expect(describeStatus("lightning-reflexes", undefined, EN_WORDS, EN_NAMES)).toBe(
        "attacks 33% faster, 75% chance to block attacks",
      );
    });
  });

  describe("Escape (#976)", () => {
    it("moves 33% faster and blocks 75% of attacks", () => {
      const modifiers = aggregateModifiers([{ id: "escape", ranks: NO_RANKS }]);
      expect(statusMoveSpeed(modifiers)).toBe(1.33);
      expect(
        blockChanceOf(escaping(WEAPONS.longbow, "ranger.marksmanship"), "melee", false, []),
      ).toBe(0.75);
    });

    it("survives a longbow swing", () => {
      const ranger = escaping(WEAPONS.longbow, "ranger.marksmanship");
      expect(swing(ranger)).not.toContainEqual(ended("escape"));
      expect(ranger.statuses.has("escape")).toBe(true);
    });

    it("ends on a sword swing, a miss too", () => {
      const hitting = escaping(WEAPONS.sword, "warrior.swordsmanship");
      const events = swing(hitting);
      expect(events.some((event) => event.kind === "damage")).toBe(true);
      expect(events).toContainEqual(ended("escape"));
      expect(hitting.statuses.has("escape")).toBe(false);

      const blinded = escaping(WEAPONS.sword, "warrior.swordsmanship");
      blinded.statuses.apply("blind", 10, "foe", NO_RANKS);
      let missed = 0;
      for (let seed = 0; seed < 20 && missed === 0; seed += 1) {
        blinded.statuses.apply("escape", 7, "r", NO_RANKS);
        const missing = swing(blinded, seed);
        if (
          missing.every(
            (event) => event.kind === "attack-missed" || event.kind === "status-expired",
          )
        ) {
          missed += 1;
          expect(missing).toContainEqual(ended("escape"));
        }
      }
      expect(missed).toBe(1);
    });

    it("ends on a melee attack skill", () => {
      const ranger = escaping(WEAPONS.daggers, "assassin.dagger-mastery");
      const events = resolveAttackSkill(
        {
          surroundings: new Map(),
          skill: skill("assassin.jagged-strike"),
          caster: ranger,
          targets: [victim()],
          rng: createRng(1),
          rules: RULES.combat,
        },
        NOWHERE,
        [],
      );
      expect(events).toContainEqual(ended("escape"));
      expect(ranger.statuses.has("escape")).toBe(false);
    });

    it("says so", () => {
      expect(describeStatus("escape", undefined, EN_WORDS, EN_NAMES)).toBe(
        "moves at 133% speed, 75% chance to block attacks, ends if you make a melee attack",
      );
    });
  });

  describe("the Ranger's arrows in a match (#976)", () => {
    const archer: ParticipantSpec = {
      id: "r",
      team: 0,
      skillBar: [PIN_DOWN, HUNTERS_SHOT, SAVAGE_SHOT],
      attributeRanks: new Map([["ranger.marksmanship", 12]]),
      equipment: wielding(WEAPONS.longbow, "ranger.marksmanship"),
      maxEnergy: 1000,
      spawn: vec2(0, 0),
      facing: 0,
    };
    const target: ParticipantSpec = {
      id: "t",
      team: 1,
      skillBar: [],
      attributeRanks: new Map(),
      equipment: unarmedResolvedEquipment(60),
      maxHealth: 1e6,
      spawn: vec2(300, 0),
      facing: 0,
    };

    function sim(seed = "ranger"): MatchSimulation {
      return new MatchSimulation({ seed, participants: [archer, target] });
    }

    function combatant(match: MatchSimulation, id: string): Combatant {
      const found = match.get(id)?.combatant;
      if (found === undefined) {
        throw new Error(`no participant ${id}`);
      }
      return found;
    }

    /** Use the skill in `slot` at the target, and step until its arrow lands. */
    function shoot(match: MatchSimulation, slot: number): CombatLogEntry {
      match.setTarget("r", "t");
      expect(match.requestSkill("r", slot)?.check).toEqual({ ok: true });
      let released = false;
      for (let i = 0; i < 400; i += 1) {
        const entry = match
          .step(DT)
          .log.find((logged) => logged.cause === "skill" && logged.sourceId === "r");
        released ||= match.projectiles.length > 0;
        if (entry !== undefined && released && match.projectiles.length === 0) {
          return entry;
        }
      }
      throw new Error("nothing landed");
    }

    const kinds = (entry: CombatLogEntry) => entry.events.map((event) => event.kind);

    it("Pin Down cripples for 13 s when its arrow hits", () => {
      const match = sim();
      const landed = shoot(match, 0);
      expect(kinds(landed)).toEqual(["damage", "status-applied"]);
      expect(combatant(match, "t").statuses.get("crippled")?.durationSeconds).toBe(13);
    });

    it("Hunter's Shot bleeds for 21 s when its arrow hits", () => {
      const match = sim();
      const landed = shoot(match, 1);
      expect(kinds(landed)).toEqual(["damage", "status-applied"]);
      expect(combatant(match, "t").statuses.get("bleeding")?.durationSeconds).toBe(21);
    });

    it("Pin Down cripples nobody when its arrow is blocked", () => {
      for (let seed = 0; seed < 20; seed += 1) {
        const match = sim(`block-${String(seed)}`);
        combatant(match, "t").statuses.apply("guardian", 1000, "t", NO_RANKS);
        const landed = shoot(match, 0);
        if (!kinds(landed).includes("attack-blocked")) {
          continue;
        }
        expect(kinds(landed)).toEqual(["attack-blocked"]);
        expect(combatant(match, "t").statuses.has("crippled")).toBe(false);
        return;
      }
      throw new Error("no seed blocked the arrow");
    });

    it("Pin Down cripples nobody when a blinded ranger misses", () => {
      for (let seed = 0; seed < 20; seed += 1) {
        const match = sim(`blind-${String(seed)}`);
        combatant(match, "r").statuses.apply("blind", 1000, "t", NO_RANKS);
        match.setTarget("r", "t");
        match.requestSkill("r", 0);
        const log: CombatEvent[] = [];
        for (let i = 0; i < 200; i += 1) {
          log.push(...match.step(DT).log.flatMap((entry) => entry.events));
        }
        if (!log.some((event) => event.kind === "attack-missed")) {
          continue;
        }
        expect(combatant(match, "t").statuses.has("crippled")).toBe(false);
        return;
      }
      throw new Error("no seed missed");
    });

    it("an arrow from a ranger in Escape, Savage Shot's too, keeps Escape up", () => {
      const match = sim();
      const ranger = combatant(match, "r");
      ranger.statuses.apply("escape", 1000, "r", NO_RANKS);
      expect(kinds(shoot(match, 0))).toContain("damage");
      expect(kinds(shoot(match, 2))).toContain("damage");
      expect(ranger.statuses.has("escape")).toBe(true);
    });
  });

  describe("the four shots (#1008)", () => {
    const CONCUSSION_SHOT = "ranger.concussion-shot";
    const CRIPPLING_SHOT = "ranger.crippling-shot";
    const DEBILITATING_SHOT = "ranger.debilitating-shot";
    const BURNING_ARROW = "ranger.burning-arrow";
    const archer: ParticipantSpec = {
      id: "r",
      team: 0,
      skillBar: [CONCUSSION_SHOT, CRIPPLING_SHOT, DEBILITATING_SHOT, BURNING_ARROW],
      attributeRanks: new Map([["ranger.marksmanship", 12]]),
      equipment: wielding(WEAPONS.longbow, "ranger.marksmanship"),
      maxEnergy: 1000,
      spawn: vec2(0, 0),
      facing: 0,
    };
    const target: ParticipantSpec = {
      id: "t",
      team: 1,
      skillBar: [],
      attributeRanks: new Map(),
      equipment: unarmedResolvedEquipment(60),
      maxHealth: 1e6,
      spawn: vec2(300, 0),
      facing: 0,
    };

    function sim(seed = "shots"): MatchSimulation {
      return new MatchSimulation({ seed, participants: [archer, target] });
    }

    function combatant(match: MatchSimulation, id: string): Combatant {
      const found = match.get(id)?.combatant;
      if (found === undefined) {
        throw new Error(`no participant ${id}`);
      }
      return found;
    }

    /** Use the skill in `slot` at the target, and step until its arrow lands. */
    function shoot(match: MatchSimulation, slot: number): CombatLogEntry {
      match.setTarget("r", "t");
      expect(match.requestSkill("r", slot)?.check).toEqual({ ok: true });
      let released = false;
      for (let i = 0; i < 400; i += 1) {
        const entry = match
          .step(DT)
          .log.find((logged) => logged.cause === "skill" && logged.sourceId === "r");
        released ||= match.projectiles.length > 0;
        if (entry !== undefined && released && match.projectiles.length === 0) {
          return entry;
        }
      }
      throw new Error("nothing landed");
    }

    /** The target, 10 s into nothing: a long `skillId` it is activating. */
    function casting(match: MatchSimulation, skillId: string): Combatant {
      const foe = combatant(match, "t");
      foe.cast.beginCast(skillId, "r", 10, undefined);
      return foe;
    }

    const kinds = (entry: CombatLogEntry) => entry.events.map((event) => event.kind);
    const damageOf = (entry: CombatLogEntry): number =>
      entry.events.reduce((sum, event) => sum + (event.kind === "damage" ? event.amount : 0), 0);

    it("Concussion Shot interrupts a spell, dazes for 17 s and deals only 13", () => {
      const match = sim();
      const foe = casting(match, "elementalist.fireball");
      const landed = shoot(match, 0);
      expect(kinds(landed)).toEqual(["damage", "interrupted", "status-applied"]);
      expect(damageOf(landed)).toBe(13);
      expect(foe.cast.activeCast).toBeUndefined();
      expect(foe.cast.rechargeRemaining.get("elementalist.fireball")).toBeGreaterThan(0);
      expect(foe.statuses.get("dazed")?.durationSeconds).toBe(17);
    });

    it("Concussion Shot lets a chant through: no daze, and the miss names it", () => {
      const match = sim();
      const foe = casting(match, "paragon.anthem-of-flame");
      const landed = shoot(match, 0);
      expect(landed.events).toContainEqual({
        kind: "interrupt-missed",
        targetId: "t",
        refusedSkillId: "paragon.anthem-of-flame",
      });
      expect(foe.cast.activeCast?.skillId).toBe("paragon.anthem-of-flame");
      expect(foe.statuses.has("dazed")).toBe(false);
    });

    it("Concussion Shot at a foe already Dazed: the hit interrupts, and the daze refreshes", () => {
      const match = sim();
      const foe = casting(match, "elementalist.fireball");
      foe.statuses.apply("dazed", 2, "r", NO_RANKS);
      const landed = shoot(match, 0);
      expect(kinds(landed).filter((kind) => kind === "interrupted")).toHaveLength(1);
      expect(kinds(landed)).not.toContain("interrupt-missed");
      expect(foe.statuses.get("dazed")?.durationSeconds).toBe(17);
      expect(foe.statuses.get("dazed")?.remainingSeconds).toBeGreaterThan(16);
    });

    it("Crippling Shot cripples for 12 s through Lightning Reflexes, never blocked", () => {
      for (let seed = 0; seed < 10; seed += 1) {
        const match = sim(`unblockable-${String(seed)}`);
        combatant(match, "t").statuses.apply("lightning-reflexes", 1000, "t", NO_RANKS);
        const landed = shoot(match, 1);
        expect(kinds(landed)).toEqual(["damage", "status-applied"]);
        expect(combatant(match, "t").statuses.get("crippled")?.durationSeconds).toBe(12);
      }
    });

    it("Crippling Shot still misses when the ranger is Blind", () => {
      for (let seed = 0; seed < 20; seed += 1) {
        const match = sim(`blind-${String(seed)}`);
        combatant(match, "r").statuses.apply("blind", 1000, "t", NO_RANKS);
        match.setTarget("r", "t");
        match.requestSkill("r", 1);
        const log: CombatEvent[] = [];
        for (let i = 0; i < 200; i += 1) {
          log.push(...match.step(DT).log.flatMap((entry) => entry.events));
        }
        if (!log.some((event) => event.kind === "attack-missed")) {
          continue;
        }
        expect(combatant(match, "t").statuses.has("crippled")).toBe(false);
        return;
      }
      throw new Error("no seed missed");
    });

    it("Debilitating Shot takes 8 energy from a full foe, and 3 from a foe with 3", () => {
      const full = sim();
      expect(shoot(full, 2).events).toContainEqual({
        kind: "energy-loss",
        targetId: "t",
        amount: 8,
      });

      const drained = sim();
      combatant(drained, "t").energy = 3;
      expect(shoot(drained, 2).events).toContainEqual({
        kind: "energy-loss",
        targetId: "t",
        amount: 3,
      });
      expect(combatant(drained, "t").energy).toBe(0);
    });

    it("Burning Arrow hits 26 harder than a plain arrow on the same roll, and burns for 7 s", () => {
      const burning = sim("same-roll");
      const burnt = shoot(burning, 3);
      expect(kinds(burnt)).toEqual(["damage", "status-applied"]);
      expect(combatant(burning, "t").statuses.get("burning")?.durationSeconds).toBe(7);

      const plain = sim("same-roll");
      const crippled = shoot(plain, 1);
      expect(damageOf(burnt) - damageOf(crippled)).toBe(26);
    });

    it("a blocked arrow lands no rider", () => {
      for (const slot of [0, 2, 3]) {
        let blocked = false;
        for (let seed = 0; seed < 20; seed += 1) {
          const match = sim(`block-${String(slot)}-${String(seed)}`);
          const foe = casting(match, "elementalist.fireball");
          foe.energy = 20;
          foe.statuses.apply("guardian", 1000, "t", NO_RANKS);
          const landed = shoot(match, slot);
          if (!kinds(landed).includes("attack-blocked")) {
            continue;
          }
          expect(kinds(landed), String(slot)).toEqual(["attack-blocked"]);
          expect(foe.cast.activeCast?.skillId).toBe("elementalist.fireball");
          expect(foe.energy).toBe(20);
          expect(foe.statuses.has("dazed") || foe.statuses.has("burning")).toBe(false);
          blocked = true;
          break;
        }
        expect(blocked, `no seed blocked slot ${String(slot)}`).toBe(true);
      }
    });
  });
});

/**
 * The Ranger staples (#1539): an `any-of` condition, a status that
 * shortens every skill's recharge, and the seven Ranger skills on them.
 */
describe("Ranger staples (#1539)", () => {
  const DUAL_SHOT = "ranger.dual-shot";
  const MELANDRUS_SHOT = "ranger.melandrus-shot";
  const ZOJUNS_SHOT = "ranger.zojuns-shot";
  const POINT_BLANK_SHOT = "ranger.point-blank-shot";
  const WHIRLING_DEFENSE = "ranger.whirling-defense";
  const SERPENTS_QUICKNESS = "ranger.serpents-quickness";
  const DODGE = "ranger.dodge";
  /** A spell, to read the spells' share beside Serpent's Quickness's. */
  const CRY = "mesmer.cry-of-frustration";
  const BAR = [
    DUAL_SHOT,
    MELANDRUS_SHOT,
    ZOJUNS_SHOT,
    POINT_BLANK_SHOT,
    WHIRLING_DEFENSE,
    SERPENTS_QUICKNESS,
    DODGE,
    CRY,
    SIGNET,
  ];

  /** `r`, a rank-12 Ranger with a longbow and `BAR`, at the origin. */
  function ranger(extra: Partial<ParticipantSpec> = {}): ParticipantSpec {
    return spec("r", 0, vec2(0, 0), {
      skillBar: BAR,
      attributeRanks: new Map([
        ["ranger.marksmanship", 12],
        ["ranger.expertise", 12],
        ["ranger.wilderness-survival", 12],
      ]),
      equipment: wielding(WEAPONS.longbow, "ranger.marksmanship"),
      ...extra,
    });
  }

  /** `r` and `more`; `f`, its foe, 200 east unless `more` places it. */
  function match(more: readonly ParticipantSpec[] = [], seed = "ranger-staples-2") {
    const participants = [ranger(), ...more];
    if (!more.some((participant) => participant.id === "f")) {
      participants.push(spec("f", 1, vec2(200, 0)));
    }
    return new MatchSimulation({ seed, ruleset: NO_CRIT, participants });
  }

  /** `r` uses `skillId` on `targetId`: what its skill logged until it landed. */
  function used(sim: MatchSimulation, skillId: string, targetId = "f"): CombatEvent[] {
    sim.setTarget("r", targetId);
    expect(sim.requestSkill("r", BAR.indexOf(skillId))?.check).toEqual({ ok: true });
    const events: CombatEvent[] = [];
    for (let i = 0; i < 5 * RULES.tickRateHz; i += 1) {
      const logged = sim
        .step(DT)
        .log.filter((entry) => entry.sourceId === "r" && entry.skillId === skillId)
        .flatMap((entry) => entry.events);
      events.push(...logged);
      if (logged.length > 0 && sim.projectiles.length === 0) {
        return events;
      }
    }
    throw new Error(`${skillId} never landed`);
  }

  describe("the any-of condition (#1539)", () => {
    const MOVING_OR_DOWN: StateCondition = {
      kind: "any-of",
      conditions: [{ kind: "target-moving" }, { kind: "target-knocked-down" }],
    };
    const holds = (condition: StateCondition, moving: boolean, knockedDown: boolean) => {
      const target = makeCombatant({ id: "t", team: 1 });
      target.moving = moving;
      target.knockdownRemaining = knockedDown ? 2 : 0;
      return stateHolds(condition, makeCombatant({ id: "c" }), target, new Map());
    };

    it("holds when one of its conditions does, and not when none does", () => {
      expect(holds(MOVING_OR_DOWN, true, false)).toBe(true);
      expect(holds(MOVING_OR_DOWN, false, true)).toBe(true);
      expect(holds(MOVING_OR_DOWN, true, true)).toBe(true);
      expect(holds(MOVING_OR_DOWN, false, false)).toBe(false);
    });

    it("never holds with no conditions", () => {
      expect(holds({ kind: "any-of", conditions: [] }, true, true)).toBe(false);
    });
  });

  describe("Serpent's Quickness and skillRechargeFaster (#1539)", () => {
    /** `skillId`'s recharge, used by `r` at `f` under `statuses`. */
    function recharge(skillId: string, statuses: readonly StatusId[]): number | undefined {
      const sim = match();
      // Below full, so Healing Signet heals and logs.
      get(sim, "r").combatant.health -= 500;
      for (const statusId of statuses) {
        get(sim, "r").combatant.statuses.apply(statusId, 1000, "r", NO_RANKS);
      }
      used(sim, skillId, skill(skillId).target === "self" ? "r" : "f");
      return get(sim, "r").combatant.cast.rechargeTotal.get(skillId);
    }

    it("takes 33% off an attack's and a signet's recharge", () => {
      expect(recharge(ZOJUNS_SHOT, [])).toBe(3);
      expect(recharge(ZOJUNS_SHOT, ["serpents-quickness"])).toBeCloseTo(3 * 0.67, 9);
      expect(recharge(SIGNET, [])).toBe(4);
      expect(recharge(SIGNET, ["serpents-quickness"])).toBeCloseTo(4 * 0.67, 9);
    });

    it("shortens its own: a 45 s recharge starts at 30.15 s", () => {
      expect(recharge(SERPENTS_QUICKNESS, [])).toBeCloseTo(45 * 0.67, 9);
    });

    it("with Mantra of Recovery, a spell takes the larger share, not both", () => {
      expect(recharge(CRY, ["mantra-of-recovery"])).toBeCloseTo(20 * 0.67, 9);
      expect(recharge(CRY, ["serpents-quickness"])).toBeCloseTo(20 * 0.67, 9);
      const sim = match();
      const statuses = get(sim, "r").combatant.statuses;
      statuses.apply("serpents-quickness", 1000, "r", NO_RANKS);
      statuses.apply("mantra-of-recovery", 1000, "r", NO_RANKS);
      used(sim, CRY);
      expect(get(sim, "r").combatant.cast.rechargeTotal.get(CRY)).toBeCloseTo(20 * 0.67, 9);
    });

    it("ends when a foe's damage leaves its bearer below half health, not before", () => {
      const sim = match([
        spec("f", 1, vec2(RANGE_MELEE / 2, 0), {
          equipment: wielding(WEAPONS.sword, "warrior.swordsmanship"),
        }),
      ]);
      const bearer = get(sim, "r").combatant;
      bearer.statuses.apply("serpents-quickness", 27, "r", NO_RANKS);
      bearer.health = bearer.maxHealth * 0.5 + 1;
      expect(sim.requestAttack("f", "r")).toEqual({ ok: true });
      for (let i = 0; i < 10 / DT && bearer.health >= bearer.maxHealth * 0.5; i += 1) {
        sim.step(DT);
        if (bearer.health >= bearer.maxHealth * 0.5) {
          expect(bearer.statuses.has("serpents-quickness")).toBe(true);
        }
      }
      expect(bearer.health).toBeLessThan(bearer.maxHealth * 0.5);
      expect(bearer.statuses.has("serpents-quickness")).toBe(false);
    });

    it("does not end on Bleeding below half, until a foe damages its bearer", () => {
      const sim = match();
      const bearer = get(sim, "r").combatant;
      bearer.statuses.apply("serpents-quickness", 27, "r", NO_RANKS);
      bearer.statuses.apply("bleeding", 100, "f", NO_RANKS);
      bearer.health = bearer.maxHealth * 0.5 + 1;
      stepFor(sim, 2);
      expect(bearer.health).toBeLessThan(bearer.maxHealth * 0.5);
      expect(bearer.statuses.has("serpents-quickness")).toBe(true);
    });
  });

  describe("Dual Shot (#1539)", () => {
    it("is two blows from one arrow, each 25% weaker", () => {
      expect(skill(DUAL_SHOT)).toMatchObject({
        attack: { weapon: "bow", weaponDamage: 0.75, strikes: 2 },
      });
      expect(damageTo(used(match(), DUAL_SHOT), "f")).toHaveLength(2);
    });

    it("rolls each blow's block on its own: against 75% block, sometimes just one lands", () => {
      const landed = new Set<number>();
      for (let n = 0; n < 40; n += 1) {
        const sim = match([], `dual-${String(n)}`);
        get(sim, "f").combatant.statuses.apply("guardian", 1000, "f", NO_RANKS);
        landed.add(damageTo(used(sim, DUAL_SHOT), "f").length);
      }
      expect([...landed].sort()).toEqual([0, 1, 2]);
    });
  });

  describe("Melandru's Shot (#1539)", () => {
    /** What one shot does to `f`, knocked down or walking when `state` says. */
    function shot(state: "still" | "knocked-down" | "moving") {
      const sim = match([], "melandru");
      const foe = get(sim, "f").combatant;
      if (state === "knocked-down") {
        foe.knockdownRemaining = 1000;
      }
      if (state === "moving") {
        // Walking at the archer: it never sidesteps the arrow.
        sim.setInputDirection("f", vec2(-1, 0));
      }
      const events = used(sim, MELANDRUS_SHOT);
      return {
        damage: damageTo(events, "f"),
        bleeding: foe.statuses.get("bleeding")?.durationSeconds,
        crippled: foe.statuses.get("crippled")?.durationSeconds,
      };
    }

    it("on a foe standing still, Bleeding for 21 s only", () => {
      const still = shot("still");
      expect(still.damage).toHaveLength(1);
      expect(still.bleeding).toBe(21);
      expect(still.crippled).toBeUndefined();
    });

    it("on a foe knocked down or walking, +22 damage and Crippled for 13 s too", () => {
      const [still] = shot("still").damage;
      for (const state of ["knocked-down", "moving"] as const) {
        const hit = shot(state);
        expect(hit.damage, state).toEqual([(still ?? 0) + 22]);
        expect(hit.bleeding, state).toBe(21);
        expect(hit.crippled, state).toBe(13);
      }
    });
  });

  describe("Zojun's Shot and Point Blank Shot (#1539)", () => {
    it("reach half a bow's range and strike for +34", () => {
      for (const id of [ZOJUNS_SHOT, POINT_BLANK_SHOT]) {
        expect(skill(id), id).toMatchObject({
          range: 260,
          attack: { weapon: "bow", bonusDamage: { scaling: { atTwelve: 34 } } },
        });
      }
    });

    it("at a foe 300 away, the archer walks in to 260 first", () => {
      const sim = match([spec("f", 1, vec2(300, 0))]);
      const events = used(sim, ZOJUNS_SHOT);
      expect(damageTo(events, "f")).toHaveLength(1);
      expect(get(sim, "r").position.x).toBeGreaterThanOrEqual(40 - 1e-6);
    });
  });

  describe("Whirling Defense (#1539)", () => {
    it("blocks 75% of attacks, melee and projectile", () => {
      const bearer = makeCombatant({ id: "r" });
      bearer.statuses.apply("whirling-defense", 18, "r", NO_RANKS);
      expect(blockChanceOf(bearer, "melee", false, [])).toBe(0.75);
      expect(blockChanceOf(bearer, "projectile", false, [])).toBe(0.75);
    });

    it("a blocked arrow deals 10 to the foes adjacent to its bearer, not the archer", () => {
      const sim = match([
        spec("f", 1, vec2(500, 0), { equipment: wielding(WEAPONS.longbow, "ranger.marksmanship") }),
        spec("east", 1, vec2(AREA_ADJACENT / 2, 0)),
      ]);
      get(sim, "r").combatant.statuses.apply("whirling-defense", 1000, "r", NO_RANKS);
      expect(sim.requestAttack("f", "r")).toEqual({ ok: true });
      let splash: CombatEvent[] = [];
      for (let i = 0; i < 20 / DT && splash.length === 0; i += 1) {
        splash = sim
          .step(DT)
          .log.filter((entry) => entry.skillId === WHIRLING_DEFENSE)
          .flatMap((entry) => entry.events);
      }
      expect(damageTo(splash, "east")).toEqual([10]);
      expect(damageTo(splash, "f")).toEqual([]);
    });
  });

  describe("Dodge (#1539)", () => {
    it("moves 33% faster and blocks 65% of projectiles, no melee blow", () => {
      const bearer = makeCombatant({ id: "r" });
      bearer.statuses.apply("dodge", 10, "r", NO_RANKS);
      expect(statusMoveSpeed(aggregateModifiers(bearer.statuses.active))).toBe(1.33);
      expect(blockChanceOf(bearer, "projectile", false, [])).toBe(0.65);
      expect(blockChanceOf(bearer, "melee", false, [])).toBe(0);
    });

    it("ends as its bearer releases a shot", () => {
      const sim = match();
      get(sim, "r").combatant.statuses.apply("dodge", 10, "r", NO_RANKS);
      used(sim, ZOJUNS_SHOT);
      expect(get(sim, "r").combatant.statuses.has("dodge")).toBe(false);
    });
  });

  describe("the texts (#1539)", () => {
    const ranks = ranger().attributeRanks;
    const text = (id: string): string[] =>
      describeSkill(skill(id), ranks, EN_WORDS, EN_NAMES).effects.map((effect) => effect.text);

    it("say what each does", () => {
      expect(text(DUAL_SHOT)).toEqual(["Shoots 2 arrows at once, each dealing 25% less damage"]);
      expect(text(MELANDRUS_SHOT)).toEqual([
        "If target is moving or target is knocked down: +22 damage",
        "Applies Bleeding for 21s (−3 Health degeneration)",
        "If target is moving or target is knocked down: applies Crippled for 13s (moves at 50% speed)",
      ]);
      expect(text(ZOJUNS_SHOT)).toEqual(["+34 damage"]);
      expect(describeStatus("whirling-defense", ranks, EN_WORDS, EN_NAMES)).toBe(
        "75% chance to block attacks. If you block a projectile attack, adjacent foes: deals 10 damage",
      );
      expect(describeStatus("serpents-quickness", ranks, EN_WORDS, EN_NAMES)).toBe(
        "skills recharge 33% faster. Whenever you take damage or life steal from a foe, if you are below 50% Health: ends the target's stance",
      );
      expect(describeStatus("dodge", ranks, EN_WORDS, EN_NAMES)).toBe(
        "moves at 133% speed, 65% chance to block projectiles, ends if you attack",
      );
    });
  });
});

/**
 * The Ranger staples (#1629): a hit rider for one weapon class, an
 * attack skill that is easily interrupted, one that removes its user's
 * preparations, and the twelve Ranger skills on them.
 */
describe("Ranger staples (#1629)", () => {
  /** Every roll crits. */
  const ALL_CRIT: Ruleset = { ...RULES, combat: { ...RULES.combat, criticalBaseChance: 2 } };

  const POWER_SHOT = "ranger.power-shot";
  const PRECISION_SHOT = "ranger.precision-shot";
  const DETERMINED_SHOT = "ranger.determined-shot";
  const KEEN_ARROW = "ranger.keen-arrow";
  const PREPARED_SHOT = "ranger.prepared-shot";
  const POISON_ARROW = "ranger.poison-arrow";
  const VOLLEY = "ranger.volley";
  const KINDLE_ARROWS = "ranger.kindle-arrows";
  const IGNITE_ARROWS = "ranger.ignite-arrows";
  const DUST_TRAP = "ranger.dust-trap";
  const SPIKE_TRAP = "ranger.spike-trap";
  const ANTIDOTE_SIGNET = "ranger.antidote-signet";
  const BAR = [
    POWER_SHOT,
    PRECISION_SHOT,
    DETERMINED_SHOT,
    KEEN_ARROW,
    PREPARED_SHOT,
    POISON_ARROW,
    VOLLEY,
    KINDLE_ARROWS,
    IGNITE_ARROWS,
    DUST_TRAP,
    SPIKE_TRAP,
    ANTIDOTE_SIGNET,
    HUNTERS_SHOT,
  ];

  /** `r`, a rank-12 Ranger with a longbow and `BAR`, at the origin. */
  function ranger(extra: Partial<ParticipantSpec> = {}): ParticipantSpec {
    return spec("r", 0, vec2(0, 0), {
      skillBar: BAR,
      attributeRanks: new Map([
        ["ranger.marksmanship", 12],
        ["ranger.wilderness-survival", 12],
      ]),
      equipment: wielding(WEAPONS.longbow, "ranger.marksmanship"),
      ...extra,
    });
  }

  /** A swordsman, for a blow that is not a bow's or one that lands on `r`. */
  function swordsman(id: string, team: number, spawn: Vec2): ParticipantSpec {
    return spec(id, team, spawn, {
      attributeRanks: new Map([["warrior.swordsmanship", 12]]),
      equipment: wielding(WEAPONS.sword, "warrior.swordsmanship"),
    });
  }

  /** `r` and `more`; `f`, its foe, 200 east unless `more` places it. */
  function match(
    more: readonly ParticipantSpec[] = [],
    { seed = "ranger-staples-3", ruleset = NO_CRIT, archer = ranger() } = {},
  ) {
    const participants = [archer, ...more];
    if (!more.some((participant) => participant.id === "f")) {
      participants.push(spec("f", 1, vec2(200, 0)));
    }
    return new MatchSimulation({ seed, ruleset, participants });
  }

  /** `r` uses `skillId` on `targetId`: everything logged until it landed. */
  function used(sim: MatchSimulation, skillId: string, targetId = "f"): CombatLogEntry[] {
    sim.setTarget("r", targetId);
    expect(sim.requestSkill("r", BAR.indexOf(skillId))?.check).toEqual({ ok: true });
    const log: CombatLogEntry[] = [];
    for (let i = 0; i < 5 * RULES.tickRateHz; i += 1) {
      const logged = sim.step(DT).log;
      log.push(...logged);
      const own = logged.some((entry) => entry.sourceId === "r" && entry.skillId === skillId);
      if (own && sim.projectiles.length === 0) {
        return log;
      }
    }
    throw new Error(`${skillId} never landed`);
  }

  /** `r` uses the self-targeted skill `skillId`, and steps until it is done. */
  function useOnSelf(sim: MatchSimulation, skillId: string): CombatLogEntry[] {
    expect(sim.requestSkill("r", BAR.indexOf(skillId))?.check).toEqual({ ok: true });
    return stepFor(sim, skill(skillId).activationSeconds + 1);
  }

  /** The events of `log` that `skillId`, or a blow (no skill), put out. */
  function eventsOf(log: readonly CombatLogEntry[], skillId: string | undefined): CombatEvent[] {
    return log.filter((entry) => entry.skillId === skillId).flatMap((entry) => entry.events);
  }

  /** `attacker` swings at `f` until a blow lands: everything logged until then. */
  function swingUntilHit(sim: MatchSimulation, attacker: string, target = "f"): CombatLogEntry[] {
    expect(sim.requestAttack(attacker, target)).toEqual({ ok: true });
    const log: CombatLogEntry[] = [];
    for (let i = 0; i < 5 * RULES.tickRateHz; i += 1) {
      const logged = sim.step(DT).log;
      log.push(...logged);
      const landed = logged.some(
        (entry) =>
          entry.sourceId === attacker &&
          entry.events.some((event) => event.kind === "damage" && event.targetId === target),
      );
      if (landed && sim.projectiles.length === 0) {
        return log;
      }
    }
    throw new Error(`${attacker} never hit ${target}`);
  }

  describe("a hit rider for one weapon class (#1629)", () => {
    it("Kindle Arrows rides a bow's blow, and its fire is the bow's type", () => {
      const sim = match();
      useOnSelf(sim, KINDLE_ARROWS);
      const archer = get(sim, "r").combatant;
      expect(archer.statuses.get("kindle-arrows")?.durationSeconds).toBe(24);
      expect(attackDamageTypeOf(archer)).toBe("fire");
      const log = swingUntilHit(sim, "r");
      expect(damageTo(eventsOf(log, KINDLE_ARROWS), "f")).toEqual([20]);
    });

    it("does not ride a sword's blow, nor turn it to fire", () => {
      const sim = match([swordsman("w", 0, vec2(AREA_ADJACENT - 10, 0))], {
        archer: ranger({ spawn: vec2(-500, 0) }),
      });
      const sword = get(sim, "w").combatant;
      sword.statuses.apply("kindle-arrows", 24, "w", NO_RANKS);
      expect(attackDamageTypeOf(sword)).toBeUndefined();
      const log = swingUntilHit(sim, "w");
      expect(damageTo(eventsOf(log, KINDLE_ARROWS), "f")).toEqual([]);
    });

    it("a rider for any weapon rides both: Apply Poison's", () => {
      const sim = match([swordsman("w", 0, vec2(AREA_ADJACENT - 10, 0))]);
      get(sim, "w").combatant.statuses.apply("apply-poison", 24, "w", NO_RANKS);
      swingUntilHit(sim, "w");
      expect(get(sim, "f").combatant.statuses.get("poison")).toBeDefined();
    });
  });

  describe("Ignite Arrows (#1629)", () => {
    it("each arrow deals 15 fire to the struck foe and every foe adjacent to it", () => {
      const sim = match([
        spec("f", 1, vec2(200, 0)),
        spec("g", 1, vec2(200, AREA_ADJACENT - 10)),
        spec("far", 1, vec2(200, -(AREA_ADJACENT + 40))),
      ]);
      useOnSelf(sim, IGNITE_ARROWS);
      const log = swingUntilHit(sim, "r");
      const ignite = eventsOf(log, IGNITE_ARROWS);
      expect(damageTo(ignite, "f")).toEqual([15]);
      expect(damageTo(ignite, "g")).toEqual([15]);
      expect(damageTo(ignite, "far")).toEqual([]);
    });

    it("replaces Kindle Arrows: one preparation at a time", () => {
      const sim = match();
      useOnSelf(sim, KINDLE_ARROWS);
      useOnSelf(sim, IGNITE_ARROWS);
      const { statuses } = get(sim, "r").combatant;
      expect(statuses.get("kindle-arrows")).toBeUndefined();
      expect(statuses.get("ignite-arrows")).toBeDefined();
    });
  });

  describe("Power Shot and Poison Arrow (#1629)", () => {
    it("Power Shot strikes for +45", () => {
      expect(skill(POWER_SHOT).attack?.bonusDamage).toEqual({
        scaling: { attributeId: "ranger.marksmanship", atZero: 25, atTwelve: 45 },
      });
      expect(damageTo(eventsOf(used(match(), POWER_SHOT), POWER_SHOT), "f")).toHaveLength(1);
    });

    it("Poison Arrow poisons for 17 s", () => {
      const sim = match();
      used(sim, POISON_ARROW);
      expect(get(sim, "f").combatant.statuses.get("poison")?.durationSeconds).toBe(17);
    });
  });

  describe("Precision Shot (#1629)", () => {
    it("is never blocked: a foe's 75% block does nothing", () => {
      for (let n = 0; n < 10; n += 1) {
        const sim = match([], { seed: `precision-${String(n)}` });
        get(sim, "f").combatant.statuses.apply("guardian", 1000, "f", NO_RANKS);
        const events = eventsOf(used(sim, PRECISION_SHOT), PRECISION_SHOT);
        expect(damageTo(events, "f")).toHaveLength(1);
      }
    });

    it("is easily interrupted: a blow landing in its activation cuts it", () => {
      expect(isEasilyInterrupted(skill(PRECISION_SHOT))).toBe(true);
      const sim = match([swordsman("w", 1, vec2(AREA_ADJACENT - 10, 0))]);
      expect(sim.requestAttack("w", "r")).toEqual({ ok: true });
      // The sword's first blow lands 1.35 s in, inside the 0.5 s the bow takes.
      sim.setTarget("r", "f");
      stepFor(sim, 1);
      expect(sim.requestSkill("r", BAR.indexOf(PRECISION_SHOT))?.check).toEqual({ ok: true });
      const events = stepFor(sim, 1.5).flatMap((entry) => entry.events);
      expect(events).toContainEqual({
        kind: "interrupted",
        targetId: "r",
        skillId: PRECISION_SHOT,
      });
    });

    it("a normal attack skill is not: Hunter's Shot goes off under the same blows", () => {
      expect(isEasilyInterrupted(skill(HUNTERS_SHOT))).toBe(false);
      const sim = match([swordsman("w", 1, vec2(AREA_ADJACENT - 10, 0))]);
      expect(sim.requestAttack("w", "r")).toEqual({ ok: true });
      sim.setTarget("r", "f");
      stepFor(sim, 1);
      expect(sim.requestSkill("r", BAR.indexOf(HUNTERS_SHOT))?.check).toEqual({ ok: true });
      const events = stepFor(sim, 2).flatMap((entry) => entry.events);
      expect(events.map(({ kind }) => kind)).not.toContain("interrupted");
      expect(get(sim, "f").combatant.statuses.get("bleeding")).toBeDefined();
    });
  });

  describe("Determined Shot (#1629)", () => {
    /** `r` has used Power Shot; then Determined Shot, blocked when `blocked`. */
    function after(blocked: boolean) {
      const sim = match();
      used(sim, POWER_SHOT);
      if (blocked) {
        get(sim, "f").combatant.statuses.apply("guardian", 1000, "f", NO_RANKS);
        // Guardian blocks 50%: keep the foe blocking until it has.
        get(sim, "f").combatant.statuses.apply("lightning-reflexes", 1000, "f", NO_RANKS);
      }
      const events = eventsOf(used(sim, DETERMINED_SHOT), DETERMINED_SHOT);
      return { sim, events };
    }

    it("on a hit, +17, and the other attack skills keep recharging", () => {
      const { sim, events } = after(false);
      expect(damageTo(events, "f")).toHaveLength(1);
      expect(get(sim, "r").combatant.cast.rechargeRemaining.has(POWER_SHOT)).toBe(true);
    });

    it("failing to hit recharges every other attack skill at once", () => {
      const misses = [];
      for (let n = 0; n < 10 && misses.length === 0; n += 1) {
        const { sim, events } = after(true);
        if (damageTo(events, "f").length === 0) {
          misses.push(n);
          expect(get(sim, "r").combatant.cast.rechargeRemaining.has(POWER_SHOT)).toBe(false);
        }
      }
      expect(misses).not.toEqual([]);
    });
  });

  describe("Keen Arrow (#1629)", () => {
    it("adds 25 piercing on a critical hit, nothing without", () => {
      const keen = (ruleset: Ruleset) => {
        const events = eventsOf(used(match([], { ruleset }), KEEN_ARROW), KEEN_ARROW);
        return damageTo(events, "f");
      };
      expect(keen(NO_CRIT)).toHaveLength(1);
      const crit = keen(ALL_CRIT);
      expect(crit).toHaveLength(2);
      expect(crit[1]).toBe(25);
    });
  });

  describe("Prepared Shot (#1629)", () => {
    function energyGained(prepare: string | undefined): number[] {
      const sim = match();
      if (prepare !== undefined) {
        useOnSelf(sim, prepare);
      }
      return eventsOf(used(sim, PREPARED_SHOT), PREPARED_SHOT).flatMap((event) =>
        event.kind === "energy-gain" && event.targetId === "r" ? [event.amount] : [],
      );
    }

    it("gains 7 energy under a preparation, none without", () => {
      expect(energyGained(KINDLE_ARROWS)).toEqual([7]);
      expect(energyGained(undefined)).toEqual([]);
    });
  });

  describe("Volley and Barrage (#1629)", () => {
    it("Volley shoots the target and 3 of the 5 foes adjacent to it", () => {
      // Five foes on a ring round `f`, apart enough that none is pushed off it.
      const ring = [0, 1, 2, 3, 4].map((n) => {
        const angle = (2 * Math.PI * n) / 5;
        return spec(`a${String(n)}`, 1, vec2(200 + 30 * Math.cos(angle), 30 * Math.sin(angle)));
      });
      const sim = match([spec("f", 1, vec2(200, 0)), ...ring]);
      const hit = new Set(
        eventsOf(used(sim, VOLLEY), VOLLEY).flatMap((event) =>
          event.kind === "damage" ? [event.targetId] : [],
        ),
      );
      expect(hit.size).toBe(4);
      expect(hit.has("f")).toBe(true);
    });

    it("removes the preparation before its arrows fly: none carries it", () => {
      const sim = match();
      useOnSelf(sim, KINDLE_ARROWS);
      const log = used(sim, VOLLEY);
      expect(get(sim, "r").combatant.statuses.get("kindle-arrows")).toBeUndefined();
      expect(eventsOf(log, VOLLEY)).toContainEqual({
        kind: "status-removed",
        targetId: "r",
        statusId: "kindle-arrows",
      });
      expect(damageTo(eventsOf(log, KINDLE_ARROWS), "f")).toEqual([]);
    });

    it("so a Prepared Shot after Volley gains nothing", () => {
      const sim = match();
      useOnSelf(sim, KINDLE_ARROWS);
      used(sim, VOLLEY);
      const gains = eventsOf(used(sim, PREPARED_SHOT), PREPARED_SHOT).filter(
        (event) => event.kind === "energy-gain",
      );
      expect(gains).toEqual([]);
    });

    it("Barrage removes it too", () => {
      expect(skill("ranger.barrage").attack?.removesPreparations).toBe(true);
      expect(skill(VOLLEY).attack?.removesPreparations).toBe(true);
      expect(skill(POWER_SHOT).attack?.removesPreparations).toBeUndefined();
    });
  });

  describe("Dust Trap and Spike Trap (#1629)", () => {
    /** `r` sets the trap; `f`, adjacent, springs it; what the spring did over `seconds`. */
    function sprung(trapId: string, seconds: number) {
      const sim = match([spec("f", 1, vec2(AREA_ADJACENT - 10, 0))]);
      expect(sim.requestSkill("r", BAR.indexOf(trapId))?.check).toEqual({ ok: true });
      const log = stepFor(sim, 2 + seconds);
      return { sim, events: eventsOf(log, trapId) };
    }

    it("Dust Trap blinds for 7 s and deals 22, every second for 5 s", () => {
      const { sim, events } = sprung(DUST_TRAP, 6);
      expect(damageTo(events, "f")).toEqual([22, 22, 22, 22, 22]);
      expect(get(sim, "f").combatant.statuses.get("blind")?.durationSeconds).toBe(7);
    });

    it("Spike Trap strikes for 34 and cripples 21 s twice; still down, the second knocks down no more", () => {
      const { sim, events } = sprung(SPIKE_TRAP, 3);
      expect(damageTo(events, "f")).toEqual([34, 34]);
      const knockdowns = events.filter(
        (event) => event.kind === "knocked-down" && event.targetId === "f",
      );
      // A knocked-down foe cannot be knocked down again (`canBeKnockedDown`),
      // and a knockdown outlasts the spring's 1 s.
      expect(KNOCKDOWN_SECONDS).toBeGreaterThan(1);
      expect(knockdowns).toEqual([
        { kind: "knocked-down", targetId: "f", durationSeconds: KNOCKDOWN_SECONDS },
      ]);
      expect(get(sim, "f").combatant.statuses.get("crippled")?.durationSeconds).toBe(21);
    });
  });

  describe("Antidote Signet (#1629)", () => {
    function cleansed(conditions: readonly ("poison" | "bleeding" | "weakness")[]): string[] {
      const sim = match();
      const { statuses } = get(sim, "r").combatant;
      for (const [at, id] of conditions.entries()) {
        statuses.apply(id, 20 + at, "f", NO_RANKS);
        stepFor(sim, DT);
      }
      useOnSelf(sim, ANTIDOTE_SIGNET);
      return (["poison", "bleeding", "weakness"] as const).filter(
        (id) => statuses.get(id) === undefined,
      );
    }

    it("removes Poison, then one other condition, the newest", () => {
      expect(cleansed(["poison", "bleeding", "weakness"])).toEqual(["poison", "weakness"]);
    });

    it("with nothing to remove, does nothing and still recharges", () => {
      const sim = match();
      useOnSelf(sim, ANTIDOTE_SIGNET);
      expect(get(sim, "r").combatant.cast.rechargeRemaining.has(ANTIDOTE_SIGNET)).toBe(true);
    });
  });

  describe("the texts (#1629)", () => {
    const ranks = ranger().attributeRanks;
    const text = (id: string): string[] =>
      describeSkill(skill(id), ranks, EN_WORDS, EN_NAMES).effects.map((effect) => effect.text);

    it("say what each does", () => {
      expect(text(PRECISION_SHOT)).toContain("Easily interrupted");
      expect(text(VOLLEY)[0]).toBe("All your preparations are removed");
      expect(describeStatus("kindle-arrows", ranks, EN_WORDS, EN_NAMES)).toBe(
        "bow attacks deal fire damage, foes your bow attacks hit take 20 fire damage",
      );
      expect(describeStatus("ignite-arrows", ranks, EN_WORDS, EN_NAMES)).toBe(
        "foes your bow attacks hit take 15 fire damage, and so do foes adjacent to them",
      );
    });
  });
});

/**
 * The Ranger staples (#1676): four bow attacks, four pet attacks, three
 * traps and a stance, all on primitives that were already there.
 */
describe("Ranger staples (#1676)", () => {
  const CALLED_SHOT = "ranger.called-shot";
  const ARCING_SHOT = "ranger.arcing-shot";
  const SPLINTER_SHOT = "ranger.splinter-shot";
  const MAGEBANE_SHOT = "ranger.magebane-shot";
  const POUNCE = "ranger.pounce";
  const BESTIAL_POUNCE = "ranger.bestial-pounce";
  const FERAL_LUNGE = "ranger.feral-lunge";
  const POISONOUS_BITE = "ranger.poisonous-bite";
  const VIPERS_NEST = "ranger.vipers-nest";
  const TRIPWIRE = "ranger.tripwire";
  const SMOKE_TRAP = "ranger.smoke-trap";
  const ZOJUNS_HASTE = "ranger.zojuns-haste";
  /** Gives `r` its wolf. */
  const CHARM = "ranger.charm-animal";
  const BAR = [
    CALLED_SHOT,
    ARCING_SHOT,
    SPLINTER_SHOT,
    MAGEBANE_SHOT,
    VIPERS_NEST,
    TRIPWIRE,
    SMOKE_TRAP,
    ZOJUNS_HASTE,
  ];
  const PET_BAR = [CHARM, POUNCE, BESTIAL_POUNCE, FERAL_LUNGE, POISONOUS_BITE];
  /** A spell, for a foe to be casting. */
  const SPELL = "necromancer.rotting-flesh";
  /** An attack skill, for a foe to be attacking. */
  const ATTACK_SKILL = "ranger.hunters-shot";

  /** `r`, a rank-12 Ranger with a longbow and `bar`, at the origin. */
  function ranger(bar: readonly string[] = BAR): ParticipantSpec {
    return spec("r", 0, vec2(0, 0), {
      skillBar: bar,
      attributeRanks: new Map([
        ["ranger.marksmanship", 12],
        ["ranger.expertise", 12],
        ["ranger.beast-mastery", 12],
        ["ranger.wilderness-survival", 12],
      ]),
      equipment: wielding(WEAPONS.longbow, "ranger.marksmanship"),
    });
  }

  /** `r` and `more`; `f`, its foe, 200 east unless `more` places it. */
  function match(
    more: readonly ParticipantSpec[] = [],
    { seed = "ranger-staples-4", bar = BAR }: { seed?: string; bar?: readonly string[] } = {},
  ) {
    const participants = [ranger(bar), ...more];
    if (!more.some((participant) => participant.id === "f")) {
      participants.push(spec("f", 1, vec2(200, 0)));
    }
    return new MatchSimulation({ seed, ruleset: NO_CRIT, participants });
  }

  /** `r` uses `skillId` on `f`: its events until it landed, and how fast it flew. */
  function shot(sim: MatchSimulation, skillId: string) {
    sim.setTarget("r", "f");
    expect(sim.requestSkill("r", BAR.indexOf(skillId))?.check).toEqual({ ok: true });
    const events: CombatEvent[] = [];
    let speed: number | undefined;
    for (let tick = 1; tick <= 10 * RULES.tickRateHz; tick += 1) {
      const logged = sim
        .step(DT)
        .log.filter((entry) => entry.sourceId === "r" && entry.skillId === skillId)
        .flatMap((entry) => entry.events);
      events.push(...logged);
      speed ??= sim.projectiles[0]?.speed;
      if (logged.length > 0 && sim.projectiles.length === 0) {
        return { events, speed };
      }
    }
    throw new Error(`${skillId} never landed`);
  }

  function knockedDown(events: readonly CombatEvent[], targetId: string): boolean {
    return events.some((event) => event.kind === "knocked-down" && event.targetId === targetId);
  }

  describe("the corpus's numbers (#1676)", () => {
    it("bonus damage at rank 12", () => {
      expect(skill(ARCING_SHOT).attack?.bonusDamage).toMatchObject({ scaling: { atTwelve: 30 } });
      expect(skill(SPLINTER_SHOT).attack?.bonusDamage).toMatchObject({
        scaling: { atTwelve: 12.6 },
      });
      expect(skill(POUNCE).petAttack?.bonusDamage).toMatchObject({ scaling: { atTwelve: 17 } });
      expect(skill(BESTIAL_POUNCE).petAttack?.bonusDamage).toMatchObject({
        scaling: { atTwelve: 17 },
      });
      expect(skill(FERAL_LUNGE).petAttack?.bonusDamage).toMatchObject({
        scaling: { atTwelve: 29 },
      });
      expect(skill(POISONOUS_BITE).petAttack?.bonusDamage).toBeUndefined();
    });
  });

  describe("Called Shot and Arcing Shot (#1676)", () => {
    it("land through a 75% block every time", () => {
      for (const id of [CALLED_SHOT, ARCING_SHOT]) {
        for (let n = 0; n < 10; n += 1) {
          const sim = match([], { seed: `unblockable-${String(n)}` });
          get(sim, "f").combatant.statuses.apply("guardian", 1000, "f", NO_RANKS);
          const { events } = shot(sim, id);
          expect(damageTo(events, "f"), `${id} ${String(n)}`).toHaveLength(1);
        }
      }
    });

    it("Called Shot flies 3 times as fast as its bow, Arcing Shot half as fast", () => {
      const sim = match();
      expect(sim.requestAttack("r", "f")).toEqual({ ok: true });
      let bow: number | undefined;
      for (let i = 0; i < 5 * RULES.tickRateHz && bow === undefined; i += 1) {
        sim.step(DT);
        bow = sim.projectiles[0]?.speed;
      }
      expect(bow).toBeGreaterThan(0);
      expect(shot(match(), CALLED_SHOT).speed).toBeCloseTo(3 * (bow ?? 0), 9);
      expect(shot(match(), ARCING_SHOT).speed).toBeCloseTo(0.5 * (bow ?? 0), 9);
    });
  });

  describe("Splinter Shot (#1676)", () => {
    /** `f` 300 east, `near` in its area, `far` outside; `f` blocks 75%. */
    function splinter(seed: string) {
      const sim = match(
        [
          spec("f", 1, vec2(300, 0)),
          spec("near", 1, vec2(300 + AREA_IN_THE_AREA - 10, 0)),
          spec("far", 1, vec2(300 + AREA_IN_THE_AREA + 40, 0)),
        ],
        { seed },
      );
      get(sim, "f").combatant.statuses.apply("guardian", 1000, "f", NO_RANKS);
      const { events } = shot(sim, SPLINTER_SHOT);
      return events;
    }

    it("blocked: the target and each foe in its area take 53; hit: only the target, no splash", () => {
      const outcomes = new Set<string>();
      for (let n = 0; n < 20; n += 1) {
        const events = splinter(`splinter-${String(n)}`);
        const blocked = events.some((event) => event.kind === "attack-blocked");
        if (blocked) {
          outcomes.add("blocked");
          expect(damageTo(events, "f")).toEqual([53]);
          expect(damageTo(events, "near")).toEqual([53]);
        } else {
          outcomes.add("hit");
          expect(damageTo(events, "f")).toHaveLength(1);
          expect(damageTo(events, "near")).toEqual([]);
        }
        expect(damageTo(events, "far")).toEqual([]);
      }
      expect([...outcomes].sort()).toEqual(["blocked", "hit"]);
    });
  });

  describe("Magebane Shot (#1676)", () => {
    /** `f` in a long use of `skillId`, or doing nothing; what the shot did. */
    function magebane(skillId: string | undefined) {
      const sim = match();
      const foe = get(sim, "f").combatant;
      foe.statuses.apply("guardian", 1000, "f", NO_RANKS);
      if (skillId !== undefined) {
        foe.cast.beginCast(skillId, "r", 60, undefined);
      }
      const { events } = shot(sim, MAGEBANE_SHOT);
      return { foe, events };
    }

    it("interrupts a spell and disables it 10 s longer, through any block", () => {
      const { foe, events } = magebane(SPELL);
      expect(damageTo(events, "f")).toHaveLength(1);
      expect(foe.cast.isCasting).toBe(false);
      expect(events).toContainEqual({
        kind: "skill-disabled",
        targetId: "f",
        skillId: SPELL,
        seconds: 10,
      });
    });

    it("interrupts a signet, with no extra disable", () => {
      const { foe, events } = magebane(SIGNET);
      expect(foe.cast.isCasting).toBe(false);
      expect(events.some((event) => event.kind === "skill-disabled")).toBe(false);
    });

    it("on a foe doing nothing, is a plain arrow", () => {
      const { events } = magebane(undefined);
      expect(damageTo(events, "f")).toHaveLength(1);
      expect(events.some((event) => event.kind === "skill-disabled")).toBe(false);
    });
  });

  describe("the pet attacks (#1676)", () => {
    /** Ranger `r` with its wolf and `PET_BAR`, foe `f` 60 off, set up by `prepare`. */
    function petBlow(skillId: string, prepare: (sim: MatchSimulation) => void = () => undefined) {
      const sim = match([spec("f", 1, vec2(60, 0))], { bar: PET_BAR });
      prepare(sim);
      sim.setTarget("r", "f");
      expect(sim.requestSkill("r", PET_BAR.indexOf(skillId))?.check).toEqual({ ok: true });
      const log = stepFor(sim, 4);
      const blow = log.find((entry) => entry.skillId === skillId && entry.sourceId !== "r");
      expect(blow, skillId).toBeDefined();
      return { sim, events: blow?.events ?? [] };
    }
    const casting = (id: string) => (sim: MatchSimulation) => {
      get(sim, "f").combatant.cast.beginCast(id, "r", 60, undefined);
    };

    it("Pounce knocks down a moving foe, not a standing one", () => {
      // Crippled and walking in past the wolf, so the wolf meets it on the move.
      const moving = petBlow(POUNCE, (sim) => {
        get(sim, "f").combatant.statuses.apply("crippled", 1000, "r", NO_RANKS);
        sim.setInputDirection("f", vec2(-1, 0));
      });
      expect(knockedDown(moving.events, "f")).toBe(true);
      expect(knockedDown(petBlow(POUNCE).events, "f")).toBe(false);
    });

    it("Bestial Pounce knocks down a foe casting a spell, not one attacking", () => {
      expect(knockedDown(petBlow(BESTIAL_POUNCE, casting(SPELL)).events, "f")).toBe(true);
      expect(knockedDown(petBlow(BESTIAL_POUNCE, casting(ATTACK_SKILL)).events, "f")).toBe(false);
    });

    it("Feral Lunge bleeds an attacking foe 21 s, not a casting one", () => {
      const attacking = petBlow(FERAL_LUNGE, casting(ATTACK_SKILL));
      expect(get(attacking.sim, "f").combatant.statuses.get("bleeding")?.durationSeconds).toBe(21);
      const spell = petBlow(FERAL_LUNGE, casting(SPELL));
      expect(get(spell.sim, "f").combatant.statuses.has("bleeding")).toBe(false);
    });

    it("Poisonous Bite poisons for 17 s", () => {
      const { sim } = petBlow(POISONOUS_BITE);
      expect(get(sim, "f").combatant.statuses.get("poison")?.durationSeconds).toBe(17);
    });
  });

  describe("the traps (#1676)", () => {
    /** `r` sets `trapId`; `f`, adjacent, springs it; what the spring did. */
    function sprung(trapId: string, more: readonly ParticipantSpec[] = []) {
      const sim = match([spec("f", 1, vec2(AREA_ADJACENT - 10, 0)), ...more]);
      expect(sim.requestSkill("r", BAR.indexOf(trapId))?.check).toEqual({ ok: true });
      const events = stepFor(sim, 3)
        .filter((entry) => entry.skillId === trapId)
        .flatMap((entry) => entry.events);
      return { sim, events };
    }

    it("Viper's Nest strikes nearby foes for 29 and poisons them 17 s", () => {
      const { sim, events } = sprung(VIPERS_NEST);
      expect(damageTo(events, "f")).toEqual([29]);
      expect(get(sim, "f").combatant.statuses.get("poison")?.durationSeconds).toBe(17);
    });

    it("Tripwire strikes for 17 and knocks down only the Crippled", () => {
      const sim = match([
        spec("f", 1, vec2(AREA_ADJACENT - 10, 0)),
        spec("lame", 1, vec2(0, AREA_NEARBY - 10)),
      ]);
      get(sim, "lame").combatant.statuses.apply("crippled", 1000, "r", NO_RANKS);
      expect(sim.requestSkill("r", BAR.indexOf(TRIPWIRE))?.check).toEqual({ ok: true });
      const events = stepFor(sim, 3)
        .filter((entry) => entry.skillId === TRIPWIRE)
        .flatMap((entry) => entry.events);
      expect(damageTo(events, "f")).toEqual([17]);
      expect(damageTo(events, "lame")).toEqual([17]);
      expect(knockedDown(events, "lame")).toBe(true);
      expect(knockedDown(events, "f")).toBe(false);
    });

    it("Smoke Trap blinds and dazes foes in the area 9 s, past nearby", () => {
      const { sim } = sprung(SMOKE_TRAP, [
        spec("area", 1, vec2(0, AREA_IN_THE_AREA - 10)),
        spec("out", 1, vec2(0, -(AREA_IN_THE_AREA + 20))),
      ]);
      expect(AREA_IN_THE_AREA - 10).toBeGreaterThan(AREA_NEARBY);
      for (const id of ["f", "area"]) {
        const statuses = get(sim, id).combatant.statuses;
        expect(statuses.get("blind")?.durationSeconds, id).toBe(9);
        expect(statuses.get("dazed")?.durationSeconds, id).toBe(9);
      }
      expect(get(sim, "out").combatant.statuses.has("blind")).toBe(false);
    });
  });

  describe("Zojun's Haste (#1676)", () => {
    it("moves 33% faster and blocks 65% of projectiles, no melee blow", () => {
      const bearer = makeCombatant({ id: "r" });
      bearer.statuses.apply("zojuns-haste", 10, "r", NO_RANKS);
      expect(statusMoveSpeed(aggregateModifiers(bearer.statuses.active))).toBe(1.33);
      expect(blockChanceOf(bearer, "projectile", false, [])).toBe(0.65);
      expect(blockChanceOf(bearer, "melee", false, [])).toBe(0);
    });

    it("lasts 10 s, and ends as its bearer releases a shot", () => {
      const sim = match();
      expect(sim.requestSkill("r", BAR.indexOf(ZOJUNS_HASTE))?.check).toEqual({ ok: true });
      sim.step(DT);
      const bearer = get(sim, "r").combatant;
      expect(bearer.statuses.get("zojuns-haste")?.durationSeconds).toBe(10);
      shot(sim, CALLED_SHOT);
      expect(bearer.statuses.has("zojuns-haste")).toBe(false);
    });

    it("says what it does", () => {
      expect(describeStatus("zojuns-haste", new Map(), EN_WORDS, EN_NAMES)).toBe(
        "moves at 133% speed, 65% chance to block projectiles, ends if you attack",
      );
    });
  });
});

/**
 * The Ranger staples (#1742): four preparations and two bow attacks, on
 * three new primitives: a status that ends when its bearer fails to hit,
 * one that speeds its bearer's arrows, and a condition that an ally of
 * the caster's stands near the target.
 */
describe("Ranger staples (#1742)", () => {
  const SEEKING_ARROWS = "ranger.seeking-arrows";
  const BARBED_ARROWS = "ranger.barbed-arrows";
  const MELANDRUS_ARROWS = "ranger.melandrus-arrows";
  const READ_THE_WIND = "ranger.read-the-wind";
  const CROSSFIRE = "ranger.crossfire";
  const PENETRATING_ATTACK = "ranger.penetrating-attack";
  const BAR = [
    SEEKING_ARROWS,
    BARBED_ARROWS,
    MELANDRUS_ARROWS,
    READ_THE_WIND,
    CROSSFIRE,
    PENETRATING_ATTACK,
  ];

  /** `r`, a rank-12 Ranger with a longbow and `BAR`, at the origin. */
  function ranger(): ParticipantSpec {
    return spec("r", 0, vec2(0, 0), {
      skillBar: BAR,
      attributeRanks: new Map([
        ["ranger.marksmanship", 12],
        ["ranger.wilderness-survival", 12],
      ]),
      equipment: wielding(WEAPONS.longbow, "ranger.marksmanship"),
    });
  }

  /** `r` and `more`; `f`, its foe, 200 east unless `more` places it. */
  function match(more: readonly ParticipantSpec[] = [], seed = "ranger-staples-5") {
    const participants = [ranger(), ...more];
    if (!more.some((participant) => participant.id === "f")) {
      participants.push(spec("f", 1, vec2(200, 0)));
    }
    return new MatchSimulation({ seed, ruleset: NO_CRIT, participants });
  }

  /** `r` uses the self-targeted skill `skillId`, and steps until it is done. */
  function useOnSelf(sim: MatchSimulation, skillId: string): CombatLogEntry[] {
    expect(sim.requestSkill("r", BAR.indexOf(skillId))?.check).toEqual({ ok: true });
    return stepFor(sim, skill(skillId).activationSeconds + 1);
  }

  /** `r` uses `skillId` on `f`: its events until it landed. */
  function shot(sim: MatchSimulation, skillId: string): CombatEvent[] {
    sim.setTarget("r", "f");
    expect(sim.requestSkill("r", BAR.indexOf(skillId))?.check).toEqual({ ok: true });
    const events: CombatEvent[] = [];
    for (let tick = 1; tick <= 10 * RULES.tickRateHz; tick += 1) {
      const logged = sim
        .step(DT)
        .log.filter((entry) => entry.sourceId === "r" && entry.skillId === skillId)
        .flatMap((entry) => entry.events);
      events.push(...logged);
      if (logged.length > 0 && sim.projectiles.length === 0) {
        return events;
      }
    }
    throw new Error(`${skillId} never landed`);
  }

  /** `r` shoots plain arrows at `f` until one reaches it: everything logged until then. */
  function arrow(sim: MatchSimulation): CombatLogEntry[] {
    expect(sim.requestAttack("r", "f")).toEqual({ ok: true });
    const log: CombatLogEntry[] = [];
    for (let i = 0; i < 5 * RULES.tickRateHz; i += 1) {
      const logged = sim.step(DT).log;
      log.push(...logged);
      const reached = logged.some(
        (entry) => entry.sourceId === "r" && entry.skillId === undefined && entry.events.length > 0,
      );
      if (reached && sim.projectiles.length === 0) {
        return log;
      }
    }
    throw new Error("r never shot f");
  }

  /** The speed of `r`'s next plain arrow, read as it leaves the bow. */
  function releasedSpeed(sim: MatchSimulation): number {
    expect(sim.requestAttack("r", "f")).toEqual({ ok: true });
    for (let i = 0; i < 5 * RULES.tickRateHz; i += 1) {
      sim.step(DT);
      const speed = sim.projectiles[0]?.speed;
      if (speed !== undefined) {
        return speed;
      }
    }
    throw new Error("r never released");
  }

  function damageTo(all: readonly CombatEvent[], targetId: string): number[] {
    return all.flatMap((event) =>
      event.kind === "damage" && event.targetId === targetId ? [event.amount] : [],
    );
  }

  function blocked(all: readonly CombatEvent[]): boolean {
    return all.some((event) => event.kind === "attack-blocked");
  }

  describe("the corpus's numbers (#1742)", () => {
    it("each preparation lasts as long as GW1's at rank 12", () => {
      const preparations: [string, StatusId][] = [
        [SEEKING_ARROWS, "seeking-arrows"],
        [BARBED_ARROWS, "barbed-arrows"],
        [MELANDRUS_ARROWS, "melandrus-arrows"],
        [READ_THE_WIND, "read-the-wind"],
      ];
      const durations = preparations.map(([skillId, statusId]) => {
        const sim = match();
        useOnSelf(sim, skillId);
        return get(sim, "r").combatant.statuses.get(statusId)?.durationSeconds;
      });
      expect(durations).toEqual([12, 24, 18, 24]);
    });
  });

  describe("Seeking Arrows and endsWhenBearerMisses (#1742)", () => {
    it("its arrows land through a 75% block every time", () => {
      for (let n = 0; n < 10; n += 1) {
        const sim = match([], `seeking-${String(n)}`);
        get(sim, "r").combatant.statuses.apply("seeking-arrows", 1000, "r", NO_RANKS);
        get(sim, "f").combatant.statuses.apply("guardian", 1000, "f", NO_RANKS);
        const log = arrow(sim);
        expect(blocked(events(log)), String(n)).toBe(false);
        expect(damageTo(events(log), "f"), String(n)).toHaveLength(1);
      }
    });

    it("the first arrow that fails to hit ends it: a blinded one", () => {
      const sim = match();
      const archer = get(sim, "r").combatant;
      archer.statuses.apply("seeking-arrows", 1000, "r", NO_RANKS);
      archer.statuses.apply("blind", 1000, "f", NO_RANKS);
      expect(sim.requestAttack("r", "f")).toEqual({ ok: true });
      const shots = stepFor(sim, 10).filter(
        (entry) => entry.sourceId === "r" && entry.skillId === undefined && entry.events.length > 0,
      );
      const missed = shots.findIndex((entry) =>
        entry.events.some((event) => event.kind === "attack-missed"),
      );
      expect(missed).toBeGreaterThanOrEqual(0);
      expect(shots[missed]?.events).toContainEqual({
        kind: "status-expired",
        targetId: "r",
        statusId: "seeking-arrows",
      });
      expect(archer.statuses.get("seeking-arrows")).toBeUndefined();
    });

    it("a dodged arrow ends it too", () => {
      const sim = match([spec("f", 1, vec2(600, 0))]);
      const archer = get(sim, "r").combatant;
      archer.statuses.apply("seeking-arrows", 1000, "r", NO_RANKS);
      releasedSpeed(sim);
      sim.setInputDirection("f", vec2(0, 1));
      const log = stepFor(sim, 3);
      expect(events(log)).toContainEqual({ kind: "attack-dodged", targetId: "f" });
      expect(events(log)).toContainEqual({
        kind: "status-expired",
        targetId: "r",
        statusId: "seeking-arrows",
      });
    });

    it("a hit keeps it", () => {
      const sim = match();
      const archer = get(sim, "r").combatant;
      archer.statuses.apply("seeking-arrows", 1000, "r", NO_RANKS);
      arrow(sim);
      expect(archer.statuses.get("seeking-arrows")).toBeDefined();
    });

    it("says so", () => {
      expect(describeStatus("seeking-arrows", undefined, EN_WORDS, EN_NAMES)).toContain(
        "attacks cannot be blocked",
      );
      expect(describeStatus("seeking-arrows", undefined, EN_WORDS, EN_NAMES)).toContain(
        "ends if you fail to hit",
      );
    });
  });

  describe("Barbed Arrows (#1742)", () => {
    it("its arrows cause Bleeding for 13 s", () => {
      const sim = match();
      useOnSelf(sim, BARBED_ARROWS);
      arrow(sim);
      expect(get(sim, "f").combatant.statuses.get("bleeding")?.durationSeconds).toBe(13);
    });

    it("-40 armor while it is activated, and none after", () => {
      const sim = match();
      const archer = get(sim, "r").combatant;
      expect(sim.requestSkill("r", BAR.indexOf(BARBED_ARROWS))?.check).toEqual({ ok: true });
      stepFor(sim, 1);
      expect(aggregateModifiers(archer.statuses.active).armorModifier).toBe(-40);
      stepFor(sim, 2);
      expect(archer.statuses.get("barbed-arrows")).toBeDefined();
      expect(aggregateModifiers(archer.statuses.active).armorModifier).toBe(0);
    });
  });

  describe("Melandru's Arrows (#1742)", () => {
    it("its arrows cause Bleeding for 21 s, and no more damage on a foe with no enchantment", () => {
      const sim = match();
      get(sim, "r").combatant.statuses.apply("melandrus-arrows", 1000, "r", NO_RANKS);
      const log = arrow(sim);
      expect(get(sim, "f").combatant.statuses.get("bleeding")?.durationSeconds).toBe(21);
      const melandru = log.filter((entry) => entry.skillId === MELANDRUS_ARROWS);
      expect(damageTo(events(melandru), "f")).toEqual([]);
    });

    it("+24 damage on an enchanted foe", () => {
      const sim = match();
      get(sim, "r").combatant.statuses.apply("melandrus-arrows", 1000, "r", NO_RANKS);
      get(sim, "f").combatant.statuses.apply("regeneration", 1000, "f", NO_RANKS);
      const melandru = arrow(sim).filter((entry) => entry.skillId === MELANDRUS_ARROWS);
      expect(damageTo(events(melandru), "f")).toEqual([24]);
    });
  });

  describe("Read the Wind and projectileSpeedMultiplier (#1742)", () => {
    it("its arrows fly twice as fast as the bow's", () => {
      const bow = releasedSpeed(match());
      const sim = match();
      get(sim, "r").combatant.statuses.apply("read-the-wind", 1000, "r", NO_RANKS);
      expect(releasedSpeed(sim)).toBeCloseTo(2 * bow, 9);
    });

    it("an arrow in flight keeps the speed it left with when it ends", () => {
      const sim = match([spec("f", 1, vec2(600, 0))]);
      const archer = get(sim, "r").combatant;
      archer.statuses.apply("read-the-wind", 1000, "r", NO_RANKS);
      const fast = releasedSpeed(sim);
      archer.statuses.remove("read-the-wind");
      sim.step(DT);
      expect(sim.projectiles[0]?.speed).toBe(fast);
    });

    it("says so", () => {
      expect(describeStatus("read-the-wind", undefined, EN_WORDS, EN_NAMES)).toContain(
        "arrows move 2× as fast",
      );
    });
  });

  describe("Crossfire and target-near-caster-ally (#1742)", () => {
    /** How many of 20 Crossfires `f`, blocking 75%, blocked; `ally` stands where it is told. */
    function blocks(ally: Vec2 | undefined): number {
      let count = 0;
      for (let n = 0; n < 20; n += 1) {
        // `f` within `AREA_NEARBY` of `r`: the caster is no ally of its own.
        const more = [spec("f", 1, vec2(70, 0))];
        if (ally !== undefined) {
          more.push(spec("a", 0, ally));
        }
        const sim = match(more, `crossfire-${String(n)}`);
        get(sim, "f").combatant.statuses.apply("guardian", 1000, "f", NO_RANKS);
        if (blocked(shot(sim, CROSSFIRE))) {
          count += 1;
        }
      }
      return count;
    }

    it("is blocked as ever with no ally of yours near the foe", () => {
      expect(blocks(undefined)).toBeGreaterThan(0);
      expect(blocks(vec2(70, AREA_NEARBY + 40))).toBeGreaterThan(0);
    });

    it("cannot be blocked with an ally of yours near the foe", () => {
      expect(blocks(vec2(70, AREA_NEARBY - 20))).toBe(0);
    });

    it("deals +17 at rank 12", () => {
      expect(skill(CROSSFIRE).attack?.bonusDamage).toMatchObject({ scaling: { atTwelve: 17 } });
    });

    it("says so", () => {
      const texts = describeSkill(skill(CROSSFIRE), undefined, EN_WORDS, EN_NAMES).effects.map(
        (effect) => effect.text,
      );
      expect(texts).toContain("If target is near any of your allies: cannot be blocked");
    });
  });

  describe("Penetrating Attack (#1742)", () => {
    it("+13 damage and 10% armor penetration at rank 12", () => {
      const { attack } = skill(PENETRATING_ATTACK);
      expect(attack?.bonusDamage).toMatchObject({ scaling: { atTwelve: 13 } });
      expect(attack?.armorPenetration).toBe(0.1);
    });

    it("hits harder than a plain arrow", () => {
      const plain = damageTo(events(arrow(match())), "f");
      const penetrating = damageTo(shot(match(), PENETRATING_ATTACK), "f");
      expect(plain).toHaveLength(1);
      expect(penetrating).toHaveLength(1);
      expect(penetrating[0] ?? 0).toBeGreaterThan((plain[0] ?? 0) + 13);
    });
  });
});

/**
 * The Ranger staples (#2133): two preparations, a stance and two bow
 * attacks, on a critical rider bound to the bow, a failed hit bound to
 * it, elemental damage as one type, a miss chance at a low rank and a
 * target within a distance of its caster.
 */
describe("Ranger staples (#2133)", () => {
  /** Every blow crits. */
  const ALL_CRIT: Ruleset = { ...RULES, combat: { ...RULES.combat, criticalBaseChance: 1 } };

  const DISRUPTING_ACCURACY = "ranger.disrupting-accuracy";
  const OATH_SHOT = "ranger.oath-shot";
  const MARKSMANS_WAGER = "ranger.marksmans-wager";
  const STORM_CHASER = "ranger.storm-chaser";
  const SCREAMING_SHOT = "ranger.screaming-shot";
  const BAR = [DISRUPTING_ACCURACY, OATH_SHOT, MARKSMANS_WAGER, STORM_CHASER, SCREAMING_SHOT];

  interface Setup {
    readonly foe?: ParticipantSpec;
    readonly expertise?: number;
    readonly weapon?: Weapon;
    readonly ruleset?: Ruleset;
    readonly seed?: string;
  }

  /**
   * `r`, a rank-12 Ranger with `BAR` and a longbow, at the origin, and `f`,
   * its foe, 200 east unless `foe` places it.
   */
  function match({
    foe,
    expertise = 12,
    weapon = WEAPONS.longbow,
    ruleset = NO_CRIT,
    seed = "mechanics-ranger-staples-5",
  }: Setup = {}): MatchSimulation {
    const ranger = spec("r", 0, vec2(0, 0), {
      skillBar: BAR,
      attributeRanks: new Map([
        ["ranger.marksmanship", 12],
        ["ranger.expertise", expertise],
        ["ranger.wilderness-survival", 12],
      ]),
      equipment: wielding(weapon, "ranger.marksmanship"),
    });
    return new MatchSimulation({
      seed,
      ruleset,
      participants: [ranger, foe ?? spec("f", 1, vec2(200, 0))],
    });
  }

  /** `r` uses the self-targeted skill `skillId`, and steps until it is done. */
  function useOnSelf(sim: MatchSimulation, skillId: string): CombatLogEntry[] {
    expect(sim.requestSkill("r", BAR.indexOf(skillId))?.check).toEqual({ ok: true });
    return stepFor(sim, skill(skillId).activationSeconds + 1);
  }

  /** `r` uses `skillId` on `f`: its events until it landed. */
  function shot(sim: MatchSimulation, skillId: string): CombatEvent[] {
    sim.setTarget("r", "f");
    expect(sim.requestSkill("r", BAR.indexOf(skillId))?.check).toEqual({ ok: true });
    const all: CombatEvent[] = [];
    for (let tick = 1; tick <= 10 * RULES.tickRateHz; tick += 1) {
      const logged = sim
        .step(DT)
        .log.filter((entry) => entry.sourceId === "r" && entry.skillId === skillId)
        .flatMap((entry) => entry.events);
      all.push(...logged);
      if (logged.length > 0 && sim.projectiles.length === 0) {
        return all;
      }
    }
    throw new Error(`${skillId} never landed`);
  }

  /** `r` attacks `f` until its first blow or arrow reaches it: everything logged until then. */
  function blow(sim: MatchSimulation): CombatLogEntry[] {
    expect(sim.requestAttack("r", "f")).toEqual({ ok: true });
    const log: CombatLogEntry[] = [];
    for (let i = 0; i < 5 * RULES.tickRateHz; i += 1) {
      const logged = sim.step(DT).log;
      log.push(...logged);
      const reached = logged.some(
        (entry) => entry.sourceId === "r" && entry.skillId === undefined && entry.events.length > 0,
      );
      if (reached && sim.projectiles.length === 0) {
        return log;
      }
    }
    throw new Error("r never reached f");
  }

  /** The events of `skillId`'s log entries. */
  function from(log: readonly CombatLogEntry[], skillId: string): CombatEvent[] {
    return events(log.filter((entry) => entry.skillId === skillId));
  }

  describe("the corpus's numbers (#2133)", () => {
    it("each status lasts as long as GW1's at rank 12", () => {
      const statuses: [string, StatusId][] = [
        [DISRUPTING_ACCURACY, "disrupting-accuracy"],
        [MARKSMANS_WAGER, "marksmans-wager"],
        [STORM_CHASER, "storm-chaser"],
      ];
      const durations = statuses.map(([skillId, statusId]) => {
        const sim = match();
        useOnSelf(sim, skillId);
        return get(sim, "r").combatant.statuses.get(statusId)?.durationSeconds;
      });
      expect(durations).toEqual([36, 18, 18]);
    });
  });

  describe("Disrupting Accuracy and a critical rider bound to the bow (#2133)", () => {
    /** `f` begins Shelter's 5 s cast, then `r` lands a critical on it with `weapon`. */
    function interrupted(weapon: Weapon, at: Vec2): boolean {
      const sim = match({
        weapon,
        ruleset: ALL_CRIT,
        foe: spec("f", 1, at, {
          skillBar: ["ritualist.shelter"],
          attributeRanks: new Map([["ritualist.communing", 12]]),
        }),
      });
      get(sim, "r").combatant.statuses.apply("disrupting-accuracy", 1000, "r", NO_RANKS);
      expect(sim.requestSkill("f", 0)?.check).toEqual({ ok: true });
      stepFor(sim, 0.5);
      expect(get(sim, "f").combatant.cast.activeCast?.skillId).toBe("ritualist.shelter");
      const log = blow(sim);
      expect(
        events(log).some(
          (event) => event.kind === "damage" && event.targetId === "f" && event.critical,
        ),
      ).toBe(true);
      return from(log, DISRUPTING_ACCURACY).some(
        (event) => event.kind === "interrupted" && event.targetId === "f",
      );
    }

    it("an arrow's critical interrupts a 5 s cast", () => {
      expect(interrupted(WEAPONS.longbow, vec2(200, 0))).toBe(true);
    });

    it("a sword's critical does not", () => {
      expect(interrupted(WEAPONS.sword, vec2(40, 0))).toBe(false);
    });

    it("says so", () => {
      expect(describeStatus("disrupting-accuracy", undefined, EN_WORDS, EN_NAMES)).toContain(
        "every time you land a critical hit with a bow: interrupts",
      );
    });
  });

  describe("Oath Shot and missChanceAtOrBelowRank (#2133)", () => {
    it("a hit recharges Storm Chaser's 20 s, not itself", () => {
      const sim = match();
      useOnSelf(sim, STORM_CHASER);
      const caster = get(sim, "r").combatant;
      expect(caster.cast.rechargeRemaining.get(STORM_CHASER) ?? 0).toBeGreaterThan(15);
      const landed = shot(sim, OATH_SHOT);
      expect(landed.some((event) => event.kind === "damage" && event.targetId === "f")).toBe(true);
      expect(caster.cast.rechargeRemaining.get(STORM_CHASER) ?? 0).toBe(0);
      expect(caster.cast.rechargeRemaining.get(OATH_SHOT) ?? 0).toBeGreaterThan(20);
    });

    it("a block disables every skill for 5 s, Oath Shot's own under its recharge", () => {
      const sim = match();
      get(sim, "f").combatant.statuses.apply("magnetic-surge", 1000, "f", NO_RANKS);
      const landed = shot(sim, OATH_SHOT);
      expect(landed.some((event) => event.kind === "attack-blocked")).toBe(true);
      const waits = get(sim, "r").combatant.cast.rechargeRemaining;
      for (const id of BAR.filter((id) => id !== OATH_SHOT)) {
        expect(waits.get(id), id).toBeGreaterThan(4.5);
        expect(waits.get(id), id).toBeLessThanOrEqual(5);
      }
      expect(waits.get(OATH_SHOT) ?? 0).toBeGreaterThan(20);
    });

    it("a miss as it lands disables every skill too: Shadow Form gained in flight (#5812)", () => {
      const sim = match({ foe: spec("f", 1, vec2(900, 0)) });
      sim.setTarget("r", "f");
      expect(sim.requestSkill("r", BAR.indexOf(OATH_SHOT))?.check).toEqual({ ok: true });
      for (let tick = 0; tick < 5 * RULES.tickRateHz && sim.projectiles.length === 0; tick += 1) {
        sim.step(DT);
      }
      expect(sim.projectiles).toHaveLength(1);
      get(sim, "f").combatant.statuses.apply("shadow-form", 1000, "f", NO_RANKS);
      const landed: CombatEvent[] = [];
      while (sim.projectiles.length > 0) {
        landed.push(...events(sim.step(DT).log));
      }
      expect(landed.some((event) => event.kind === "attack-missed")).toBe(true);
      const waits = get(sim, "r").combatant.cast.rechargeRemaining;
      for (const id of BAR.filter((id) => id !== OATH_SHOT)) {
        expect(waits.get(id), id).toBeGreaterThan(4.5);
      }
    });

    it("misses about half its blows at Expertise 7, none at 8", () => {
      const misses = (expertise: number): number => {
        const caster = get(match({ expertise }), "r").combatant;
        const rng = createRng(seedFromString(`oath-${String(expertise)}`));
        let count = 0;
        for (let n = 0; n < 200; n += 1) {
          if (lowRankMisses(skill(OATH_SHOT).attack, caster, rng)) {
            count += 1;
          }
        }
        return count;
      };
      expect(misses(7)).toBeGreaterThan(70);
      expect(misses(7)).toBeLessThan(130);
      expect(misses(8)).toBe(0);
    });

    it("its miss in a match is a miss: every skill disabled", () => {
      const missed = Array.from({ length: 20 }, (_, n) => {
        const sim = match({ expertise: 0, seed: `oath-miss-${String(n)}` });
        const landed = shot(sim, OATH_SHOT);
        return { sim, missed: landed.some((event) => event.kind === "attack-missed") };
      }).find((run) => run.missed);
      expect(missed).toBeDefined();
      const waits =
        missed === undefined ? new Map() : get(missed.sim, "r").combatant.cast.rechargeRemaining;
      expect(waits.get(SCREAMING_SHOT)).toBeGreaterThan(4.5);
    });

    it("says so", () => {
      const texts = describeSkill(skill(OATH_SHOT), undefined, EN_WORDS, EN_NAMES).effects.map(
        (effect) => effect.text,
      );
      expect(texts).toContain("50% chance to miss with Expertise 7 or less");
    });
  });

  describe("Marksman's Wager and a failed hit bound to the bow (#2133)", () => {
    /** `r`, at `energy`, under Marksman's Wager, attacks `f` once, `f` blocking the next if `blocking`. */
    function wager(blocking: boolean, energy: number, setup: Setup = {}) {
      const sim = match(setup);
      if (blocking) {
        get(sim, "f").combatant.statuses.apply("magnetic-surge", 1000, "f", NO_RANKS);
      }
      const caster = get(sim, "r").combatant;
      caster.statuses.apply("marksmans-wager", 1000, "r", NO_RANKS);
      caster.energy = energy;
      const log = blow(sim);
      expect(events(log).some((event) => event.kind === "attack-blocked")).toBe(blocking);
      return { wagered: from(log, MARKSMANS_WAGER), energy: caster.energy };
    }

    it("an arrow that hits gains 9 Energy", () => {
      expect(wager(false, 500).wagered).toEqual([
        { kind: "energy-gain", targetId: "r", amount: 9 },
      ]);
    });

    it("a blocked arrow loses 10, and at 4 Energy leaves 0", () => {
      expect(wager(true, 500).wagered).toEqual([
        { kind: "energy-loss", targetId: "r", amount: 10 },
      ]);
      const poor = wager(true, 4).energy;
      expect(poor).toBeGreaterThanOrEqual(0);
      expect(poor).toBeLessThan(1);
    });

    it("a blocked sword blow loses nothing", () => {
      const sword = { weapon: WEAPONS.sword, foe: spec("f", 1, vec2(40, 0)) };
      expect(wager(true, 500, sword).wagered).toEqual([]);
    });
  });
  describe("Storm Chaser and elemental damage as one type (#2133)", () => {
    it("moves its bearer 25% faster", () => {
      const sim = match();
      useOnSelf(sim, STORM_CHASER);
      expect(statusMoveSpeed(aggregateModifiers(get(sim, "r").combatant.statuses.active))).toBe(
        1.25,
      );
    });

    it("a foe's fire gives 4 Energy", () => {
      const sim = match({
        foe: spec("f", 1, vec2(200, 0), {
          skillBar: ["elementalist.flare"],
          attributeRanks: new Map([["elementalist.fire-magic", 12]]),
        }),
      });
      get(sim, "r").combatant.energy = 0;
      get(sim, "r").combatant.statuses.apply("storm-chaser", 1000, "r", NO_RANKS);
      sim.setTarget("f", "r");
      expect(sim.requestSkill("f", 0)?.check).toEqual({ ok: true });
      const log = stepFor(sim, 3);
      expect(events(log).some((event) => event.kind === "damage" && event.targetId === "r")).toBe(
        true,
      );
      expect(from(log, STORM_CHASER)).toEqual([{ kind: "energy-gain", targetId: "r", amount: 4 }]);
    });

    it("a foe's sword gives none", () => {
      const sim = match({
        foe: spec("f", 1, vec2(40, 0), {
          equipment: wielding(WEAPONS.sword, "warrior.swordsmanship"),
        }),
      });
      get(sim, "r").combatant.energy = 0;
      get(sim, "r").combatant.statuses.apply("storm-chaser", 1000, "r", NO_RANKS);
      expect(sim.requestAttack("f", "r")).toEqual({ ok: true });
      const log = stepFor(sim, 3);
      expect(events(log).some((event) => event.kind === "damage" && event.targetId === "r")).toBe(
        true,
      );
      expect(from(log, STORM_CHASER)).toEqual([]);
    });

    it("says so", () => {
      expect(describeStatus("storm-chaser", undefined, EN_WORDS, EN_NAMES)).toContain(
        "Whenever you take elemental damage from a foe",
      );
    });
  });

  describe("Screaming Shot and target-within (#2133)", () => {
    it("+22 damage at rank 12", () => {
      expect(skill(SCREAMING_SHOT).attack?.bonusDamage).toMatchObject({
        scaling: { atTwelve: 22 },
      });
    });

    it("bleeds a foe at 300 for 17 s, and not one at 500", () => {
      const bleeding = (at: number) => {
        const sim = match({ foe: spec("f", 1, vec2(at, 0)) });
        const landed = shot(sim, SCREAMING_SHOT);
        expect(landed.some((event) => event.kind === "damage" && event.targetId === "f")).toBe(
          true,
        );
        return get(sim, "f").combatant.statuses.get("bleeding")?.durationSeconds;
      };
      expect(bleeding(300)).toBe(17);
      expect(bleeding(500)).toBeUndefined();
    });

    it("says so", () => {
      const texts = describeSkill(skill(SCREAMING_SHOT), undefined, EN_WORDS, EN_NAMES).effects.map(
        (effect) => effect.text,
      );
      expect(texts.some((text) => text.startsWith("If target is within earshot"))).toBe(true);
    });
  });
});
