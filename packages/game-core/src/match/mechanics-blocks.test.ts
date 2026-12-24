import { describe, expect, it } from "vitest";

import { AREA_ADJACENT, RANGE_MELEE } from "../distances.js";
import { type ResolvedEquipment, unarmedResolvedEquipment } from "../equipment/resolve.js";
import { type Weapon, WEAPONS } from "../equipment/weapons.js";
import { MINIMAL_GW_INSPIRED_PVP_V1, type Ruleset } from "../ruleset.js";
import { NO_RANKS, type StatusId } from "../skills/status.js";
import { combatantOf as get, DT, makeCombatant, strikesOf } from "../skills/testing.js";
import { blockChanceOf } from "../skills/tick.js";
import { KNOCKDOWN_SECONDS } from "../skills/types.js";
import { weaponSnapshotOf } from "../skills/weapon-attack.js";
import { vec2, type Vec2 } from "../vec2.js";
import type { CombatLogEntry } from "./combat-log.js";
import { MatchSimulation, type ParticipantSpec } from "./simulation.js";

/** Blocks: each slice's skills in its own block. */

const RULES: Ruleset = {
  ...MINIMAL_GW_INSPIRED_PVP_V1,
  combat: {
    ...MINIMAL_GW_INSPIRED_PVP_V1.combat,
    criticalBaseChance: 0,
    criticalChancePerRank: 0,
  },
};

function wielding(weapon: Weapon, attributeId: string): ResolvedEquipment {
  return {
    ...unarmedResolvedEquipment(RULES.combat.armorReferenceLevel),
    mainHand: {
      weapon: { ...weapon, damageMin: weapon.damageMax },
      attributeId,
      damageType: weapon.damageType,
      requirementMet: true,
      creatureDamageScale: undefined,
    },
  };
}

const SWORD = wielding(WEAPONS.sword, "warrior.swordsmanship");

/**
 * Blocks that pay or pay off (#1974): Distortion's Energy per block,
 * Shield Guardian's heal on a block, Furious Axe's and Leviathan's
 * Sweep's `onBlocked`, and Glass Arrows' Bleeding on a blocked arrow. A
 * block is a 75% roll, so each test steps, or tries seeds, until one
 * lands; nothing crits.
 */
describe("Blocks (#1974)", () => {
  const AXE = wielding(WEAPONS.axe, "warrior.axe-mastery");
  const BOW = wielding(WEAPONS.longbow, "ranger.marksmanship");

  /** A body that neither regenerates nor dies, with `equipment`. */
  function body(
    id: string,
    team: number,
    spawn: Vec2,
    equipment: ResolvedEquipment = unarmedResolvedEquipment(RULES.combat.armorReferenceLevel),
    skillBar: readonly string[] = [],
    attributeRanks = new Map<string, number>(),
  ): ParticipantSpec {
    return {
      id,
      team,
      skillBar: [...skillBar],
      attributeRanks,
      equipment,
      maxHealth: 1e6,
      maxEnergy: 100,
      baseEnergyPips: 0,
      spawn,
      facing: team === 0 ? 0 : Math.PI,
    };
  }

  function match(participants: ParticipantSpec[], seed = "blocks-2"): MatchSimulation {
    return new MatchSimulation({ seed, ruleset: RULES, participants });
  }

  /** The blocks on `targetId` among `entries`. */
  function blocksOn(entries: readonly CombatLogEntry[], targetId: string): number {
    return entries
      .flatMap((entry) => entry.events)
      .filter((event) => event.kind === "attack-blocked" && event.targetId === targetId).length;
  }

  /** `attackerId` attacks `targetId`, stepped until `done` holds; the ticks' log. */
  function attackUntil(
    sim: MatchSimulation,
    attackerId: string,
    targetId: string,
    done: (log: readonly CombatLogEntry[]) => boolean,
    seconds = 60,
  ): CombatLogEntry[] {
    expect(sim.requestAttack(attackerId, targetId)).toEqual({ ok: true });
    const log: CombatLogEntry[] = [];
    for (let tick = 0; tick < seconds / DT; tick += 1) {
      log.push(...sim.step(DT).log);
      if (done(log)) {
        return log;
      }
    }
    throw new Error(`never done in ${String(seconds)} s`);
  }

  describe("Distortion (#1974)", () => {
    function distorted(energy: number): MatchSimulation {
      const sim = match([body("m", 0, vec2(0, 0)), body("f", 1, vec2(RANGE_MELEE / 2, 0), SWORD)]);
      const mesmer = get(sim, "m");
      mesmer.energy = energy;
      mesmer.statuses.apply("distortion", 1000, "m", NO_RANKS);
      return sim;
    }

    it("at 10 Energy, three blocks leave 4 and the stance up", () => {
      const sim = distorted(10);
      attackUntil(sim, "f", "m", (log) => blocksOn(log, "m") === 3);
      expect(get(sim, "m").energy).toBe(4);
      expect(get(sim, "m").statuses.has("distortion")).toBe(true);
    });

    it("at 3 Energy, the second block still blocks, then ends it and takes nothing", () => {
      const sim = distorted(3);
      const log = attackUntil(sim, "f", "m", () => !get(sim, "m").statuses.has("distortion"));
      expect(blocksOn(log, "m")).toBe(2);
      expect(get(sim, "m").energy).toBe(1);
    });
  });

  describe("Shield Guardian (#1974)", () => {
    it("a block heals the blocker and an ally in earshot 30 each, and ends the blocker's copy only", () => {
      const sim = match([
        body("w", 0, vec2(0, 0)),
        body("a", 0, vec2(0, 200)),
        // The monk stands far off, so only the two bearers are in earshot.
        body("mo", 0, vec2(-5000, 0), undefined, [], new Map([["monk.protection-prayers", 12]])),
        body("f", 1, vec2(RANGE_MELEE / 2, 0), SWORD),
      ]);
      for (const id of ["w", "a"]) {
        get(sim, id).health = 5e5;
        get(sim, id).statuses.apply("shield-guardian", 1000, "mo", NO_RANKS);
      }
      const log = attackUntil(sim, "f", "w", (entries) => blocksOn(entries, "w") === 1);
      const heals = log
        .flatMap((entry) => entry.events)
        .filter((event) => event.kind === "heal")
        .map((event) => [event.targetId, event.amount]);
      expect(heals).toEqual([
        ["w", 30],
        ["a", 30],
      ]);
      expect(get(sim, "w").statuses.has("shield-guardian")).toBe(false);
      expect(get(sim, "a").statuses.has("shield-guardian")).toBe(true);
    });

    it("two attacks in one tick: the first block ends it, so the second lands and one heal is told (#5812)", () => {
      let together = 0;
      for (let seed = 0; seed < 10; seed += 1) {
        const sim = match(
          [
            body("w", 0, vec2(0, 0)),
            body(
              "mo",
              0,
              vec2(-5000, 0),
              undefined,
              [],
              new Map([["monk.protection-prayers", 12]]),
            ),
            body("f", 1, vec2(RANGE_MELEE / 2, 0), SWORD),
            body("g", 1, vec2(0, RANGE_MELEE / 2), SWORD),
          ],
          `guardian-${String(seed)}`,
        );
        get(sim, "w").health = 5e5;
        get(sim, "w").statuses.apply("shield-guardian", 1000, "mo", NO_RANKS);
        expect(sim.requestAttack("g", "w")).toEqual({ ok: true });
        const log = attackUntil(sim, "f", "w", (entries) => blocksOn(entries, "w") > 0);
        const last = log.filter(({ tick }) => tick === log.at(-1)?.tick);
        const told = last.flatMap((entry) => entry.events);
        expect(blocksOn(last, "w")).toBe(1);
        expect(told.filter((event) => event.kind === "heal")).toHaveLength(1);
        expect(told.filter((event) => event.kind === "status-expired")).toHaveLength(1);
        // The first of the two blocked, so the other came after it.
        const blows = last.filter((entry) => entry.sourceId === "f" || entry.sourceId === "g");
        if (blows.length === 2 && blows[0]?.events.some(({ kind }) => kind === "attack-blocked")) {
          together += 1;
          expect(blows[1]?.events.some(({ kind }) => kind === "damage")).toBe(true);
        }
      }
      expect(together).toBeGreaterThan(0);
    });
  });

  describe("blocked attack skills (#1974)", () => {
    /** `w`'s `skillId` at a foe under Shield of Deflection, under the first seed it is blocked. */
    function blocked(
      skillId: string,
      attributeId: string,
    ): { sim: MatchSimulation; entry: CombatLogEntry } {
      for (let seed = 0; seed < 50; seed += 1) {
        const sim = match(
          [
            body(
              "w",
              0,
              vec2(0, 0),
              AXE,
              [skillId, "warrior.backbreaker"],
              new Map([[attributeId, 12]]),
            ),
            body("t", 1, vec2(AREA_ADJACENT - 10, 0)),
          ],
          `blocked-${String(seed)}`,
        );
        get(sim, "w").energy = 100;
        get(sim, "t").statuses.apply("shield-of-deflection", 1000, "t", NO_RANKS);
        sim.setTarget("w", "t");
        expect(sim.requestSkill("w", 0)?.check).toEqual({ ok: true });
        for (let tick = 0; tick < 3 / DT; tick += 1) {
          const entry = sim.step(DT).log.find((logged) => logged.skillId === skillId);
          if (entry !== undefined) {
            if (entry.events.some(({ kind }) => kind === "attack-blocked")) {
              return { sim, entry };
            }
            break;
          }
        }
      }
      throw new Error(`${skillId} was never blocked`);
    }

    it("Furious Axe, blocked, gives an adrenal skill 3 strikes", () => {
      const { sim, entry } = blocked("warrior.furious-axe", "warrior.axe-mastery");
      expect(strikesOf(get(sim, "w"), "warrior.backbreaker")).toBe(3);
      // A blocked swing lands no damage, so its signature has no hit to draw on (#5538).
      expect(entry.events.some((event) => event.kind === "damage" && event.targetId === "t")).toBe(
        false,
      );
    });

    it("Leviathan's Sweep, blocked, knocks its target down and deals it 29", () => {
      const { sim, entry } = blocked("warrior.leviathans-sweep", "warrior.strength");
      expect(get(sim, "t").knockdownRemaining).toBeGreaterThan(KNOCKDOWN_SECONDS - 0.5);
      const dealt = entry.events.reduce(
        (sum, event) =>
          event.kind === "damage" && event.targetId === "t" ? sum + event.amount : sum,
        0,
      );
      expect(dealt).toBe(29);
    });
  });

  describe("Glass Arrows (#1974)", () => {
    it("arrows strike for +16; a sword's blows do not", () => {
      const archer = makeCombatant({ id: "archer", equipment: BOW });
      const swordsman = makeCombatant({ id: "swordsman", equipment: SWORD });
      archer.statuses.apply("glass-arrows", 30, "archer", NO_RANKS);
      swordsman.statuses.apply("glass-arrows", 30, "swordsman", NO_RANKS);
      expect(weaponSnapshotOf(archer).damageDelta).toBe(16);
      expect(weaponSnapshotOf(swordsman).damageDelta).toBe(0);
    });

    function prepared(equipment: ResolvedEquipment, spawn: Vec2): MatchSimulation {
      const sim = match([body("r", 0, vec2(0, 0), equipment), body("t", 1, spawn)]);
      get(sim, "r").statuses.apply("glass-arrows", 1000, "r", NO_RANKS);
      return sim;
    }

    it("a blocked arrow Bleeds its blocker for 18 s", () => {
      const sim = prepared(BOW, vec2(600, 0));
      get(sim, "t").statuses.apply("shield-of-deflection", 1000, "t", NO_RANKS);
      attackUntil(sim, "r", "t", (log) => blocksOn(log, "t") === 1);
      expect(get(sim, "t").statuses.get("bleeding")?.remainingSeconds).toBeCloseTo(18, 0);
    });

    it("a blind archer's misses Bleed nobody", () => {
      const sim = prepared(BOW, vec2(600, 0));
      get(sim, "r").statuses.apply("blind", 1000, "t", NO_RANKS);
      const log = attackUntil(sim, "r", "t", (entries) =>
        entries.some((entry) => entry.events.some(({ kind }) => kind === "attack-missed")),
      );
      expect(blocksOn(log, "t")).toBe(0);
      expect(get(sim, "t").statuses.has("bleeding")).toBe(false);
    });

    it("a sword's blocked blow Bleeds nobody", () => {
      const sim = prepared(SWORD, vec2(RANGE_MELEE / 2, 0));
      get(sim, "t").statuses.apply("shield-of-deflection", 1000, "t", NO_RANKS);
      attackUntil(sim, "r", "t", (log) => blocksOn(log, "t") === 3);
      expect(get(sim, "t").statuses.has("bleeding")).toBe(false);
    });
  });
});

/**
 * Tactics stances that pay on a block (#1978): Wary Stance blocks attack
 * skills only, Soldier's Defense blocks only under a shout or chant,
 * Defensive Stance pays per melee attack skill on the bar when it ends,
 * and Auspicious Parry blocks one attack and pays when it ends; Flashing
 * Blades blocks only while its bearer attacks (#2374). Nothing
 * crits.
 */
describe("Blocks (#1978)", () => {
  /** A body that neither regenerates nor dies, with `equipment`. */
  function body(
    id: string,
    team: number,
    spawn: Vec2,
    equipment: ResolvedEquipment = unarmedResolvedEquipment(RULES.combat.armorReferenceLevel),
    skillBar: readonly string[] = [],
  ): ParticipantSpec {
    return {
      id,
      team,
      skillBar: [...skillBar],
      attributeRanks: new Map([["warrior.tactics", 12]]),
      equipment,
      maxHealth: 1e6,
      maxEnergy: 100,
      baseEnergyPips: 0,
      spawn,
      facing: team === 0 ? 0 : Math.PI,
    };
  }

  /** `w`, holding `bar`, beside a sword-wielding foe `f` that can Power Attack. */
  function duel(bar: readonly string[] = ["warrior.backbreaker"]): MatchSimulation {
    return new MatchSimulation({
      seed: "blocks-3",
      ruleset: RULES,
      participants: [
        body("w", 0, vec2(0, 0), SWORD, bar),
        body("f", 1, vec2(RANGE_MELEE / 2, 0), SWORD, ["warrior.power-attack"]),
      ],
    });
  }

  /** The `kind` events on `targetId` among `entries`. */
  function eventsOn(
    entries: readonly CombatLogEntry[],
    targetId: string,
    kind: "attack-blocked" | "damage",
  ): number {
    return entries
      .flatMap((entry) => entry.events)
      .filter((event) => event.kind === kind && event.targetId === targetId).length;
  }

  /** `f` swings at `w` for `seconds`; the ticks' log. */
  function swings(sim: MatchSimulation, seconds: number): CombatLogEntry[] {
    expect(sim.requestAttack("f", "w")).toEqual({ ok: true });
    const log: CombatLogEntry[] = [];
    for (let tick = 0; tick < seconds / DT; tick += 1) {
      log.push(...sim.step(DT).log);
    }
    return log;
  }

  /** `f` Power Attacks `w`; the log entry of the skill. */
  function powerAttack(sim: MatchSimulation): CombatLogEntry {
    get(sim, "f").energy = 100;
    sim.setTarget("f", "w");
    expect(sim.requestSkill("f", 0)?.check).toEqual({ ok: true });
    for (let tick = 0; tick < 5 / DT; tick += 1) {
      const entry = sim.step(DT).log.find(({ skillId }) => skillId === "warrior.power-attack");
      if (entry !== undefined) {
        return entry;
      }
    }
    throw new Error("Power Attack never landed");
  }

  /** Steps `sim` until `w` no longer holds `statusId`. */
  function untilEnded(sim: MatchSimulation, statusId: StatusId): void {
    for (let tick = 0; tick < 30 / DT; tick += 1) {
      if (!get(sim, "w").statuses.has(statusId)) {
        return;
      }
      sim.step(DT);
    }
    throw new Error(`${statusId} never ended`);
  }

  describe("Wary Stance (#1978)", () => {
    it("does not block a plain swing, and gives nothing", () => {
      const sim = duel();
      get(sim, "w").energy = 50;
      get(sim, "w").statuses.apply("wary-stance", 1000, "w", NO_RANKS);
      const log = swings(sim, 5);
      expect(eventsOn(log, "w", "attack-blocked")).toBe(0);
      expect(eventsOn(log, "w", "damage")).toBeGreaterThan(0);
      expect(get(sim, "w").energy).toBe(50);
      expect(strikesOf(get(sim, "w"), "warrior.backbreaker")).toBe(0);
    });

    it("blocks an attack skill, for 5 Energy and 1 strike of adrenaline", () => {
      const sim = duel();
      get(sim, "w").energy = 50;
      get(sim, "w").statuses.apply("wary-stance", 1000, "w", NO_RANKS);
      const entry = powerAttack(sim);
      expect(entry.events.some(({ kind }) => kind === "attack-blocked")).toBe(true);
      expect(get(sim, "w").energy).toBe(55);
      expect(strikesOf(get(sim, "w"), "warrior.backbreaker")).toBe(1);
    });

    it("logs its Energy as its own skill message, the glint's (#5600)", () => {
      const sim = duel();
      get(sim, "w").energy = 50;
      get(sim, "w").statuses.apply("wary-stance", 1000, "w", NO_RANKS);
      get(sim, "f").energy = 100;
      sim.setTarget("f", "w");
      expect(sim.requestSkill("f", 0)?.check).toEqual({ ok: true });
      const log: CombatLogEntry[] = [];
      for (let tick = 0; tick < 5 / DT && get(sim, "w").energy === 50; tick += 1) {
        log.push(...sim.step(DT).log);
      }
      const wary = log.filter(({ skillId }) => skillId === "warrior.wary-stance");
      expect(wary.map(({ cause }) => cause)).toEqual(["skill"]);
      expect(wary[0]?.events).toContainEqual({ kind: "energy-gain", targetId: "w", amount: 5 });
    });

    it("ends when the bearer uses a skill", () => {
      const sim = duel(["warrior.frenzy"]);
      get(sim, "w").energy = 50;
      get(sim, "w").statuses.apply("wary-stance", 1000, "w", NO_RANKS);
      expect(sim.requestSkill("w", 0)?.check).toEqual({ ok: true });
      sim.step(DT);
      expect(get(sim, "w").statuses.has("wary-stance")).toBe(false);
    });

    it("blocks every attack skill, blow or shot, and no plain attack", () => {
      const sim = duel();
      get(sim, "w").statuses.apply("wary-stance", 1000, "w", NO_RANKS);
      expect(blockChanceOf(get(sim, "w"), "melee", false, [])).toBe(0);
      expect(blockChanceOf(get(sim, "w"), "projectile", false, [])).toBe(0);
      expect(blockChanceOf(get(sim, "w"), "melee", true, [])).toBe(1);
      expect(blockChanceOf(get(sim, "w"), "projectile", true, [])).toBe(1);
    });
  });

  describe("Soldier's Defense (#1978)", () => {
    it("does not block without a shout or chant", () => {
      const sim = duel();
      get(sim, "w").statuses.apply("soldiers-defense", 1000, "w", NO_RANKS);
      expect(eventsOn(swings(sim, 5), "w", "attack-blocked")).toBe(0);
    });

    it("under a shout, blocks and gives 1 strike of adrenaline a block; the shout ending stops it", () => {
      const sim = duel();
      const w = get(sim, "w");
      w.statuses.apply("soldiers-defense", 1000, "w", NO_RANKS);
      w.statuses.apply("for-great-justice", 1000, "w", NO_RANKS);
      expect(blockChanceOf(w, "melee", false, [])).toBe(0.75);
      const log = swings(sim, 3);
      const blocked = eventsOn(log, "w", "attack-blocked");
      expect(blocked).toBeGreaterThan(0);
      expect(strikesOf(w, "warrior.backbreaker")).toBe(blocked);
      w.statuses.remove("for-great-justice");
      expect(blockChanceOf(w, "melee", false, [])).toBe(0);
      expect(w.statuses.has("soldiers-defense")).toBe(true);
    });
  });

  describe("Defensive Stance (#1978)", () => {
    /** Strikes `w` holds in Backbreaker once a short Defensive Stance ends, with `bar`. */
    function strikesAtEnd(bar: readonly string[]): number {
      const sim = duel(bar);
      get(sim, "w").statuses.apply("defensive-stance", 0.5, "w", NO_RANKS);
      untilEnded(sim, "defensive-stance");
      return strikesOf(get(sim, "w"), "warrior.backbreaker");
    }

    it("gives 1 strike per melee attack skill on the bar when it ends, at most 3", () => {
      expect(strikesAtEnd(["warrior.backbreaker", "warrior.gash"])).toBe(2);
      expect(
        strikesAtEnd([
          "warrior.backbreaker",
          "warrior.gash",
          "warrior.sever-artery",
          "warrior.eviscerate",
          "warrior.power-attack",
        ]),
      ).toBe(3);
    });

    it("does not count a bow attack skill", () => {
      expect(strikesAtEnd(["warrior.backbreaker", "ranger.power-shot"])).toBe(1);
    });
  });

  describe("Auspicious Parry (#1978)", () => {
    it("blocks the first attack, ends, and gives 3 strikes; the second attack hits", () => {
      const sim = duel();
      get(sim, "w").statuses.apply("auspicious-parry", 8, "w", NO_RANKS);
      expect(sim.requestAttack("f", "w")).toEqual({ ok: true });
      const log: CombatLogEntry[] = [];
      for (let tick = 0; tick < 10 / DT; tick += 1) {
        log.push(...sim.step(DT).log);
        if (eventsOn(log, "w", "damage") > 0) {
          break;
        }
      }
      expect(eventsOn(log, "w", "attack-blocked")).toBe(1);
      expect(eventsOn(log, "w", "damage")).toBe(1);
      expect(get(sim, "w").statuses.has("auspicious-parry")).toBe(false);
      expect(strikesOf(get(sim, "w"), "warrior.backbreaker")).toBe(3);
    });

    it("ends in the blocked attack's own message, beside its attack-blocked (#5601)", () => {
      const sim = duel();
      get(sim, "w").statuses.apply("auspicious-parry", 8, "w", NO_RANKS);
      expect(sim.requestAttack("f", "w")).toEqual({ ok: true });
      const log: CombatLogEntry[] = [];
      for (let tick = 0; tick < 10 / DT && eventsOn(log, "w", "attack-blocked") === 0; tick += 1) {
        log.push(...sim.step(DT).log);
      }
      const ended = log.filter((entry) =>
        entry.events.some(
          (event) => event.kind === "status-expired" && event.statusId === "auspicious-parry",
        ),
      );
      expect(ended).toHaveLength(1);
      expect(ended[0]?.sourceId).toBe("f");
      expect(ended[0]?.events.some((event) => event.kind === "attack-blocked")).toBe(true);
    });
  });

  describe("block while attacking (#2374)", () => {
    it("Flashing Blades blocks while swinging, and not idle", () => {
      const sim = duel();
      const w = get(sim, "w");
      w.statuses.apply("flashing-blades", 1000, "w", NO_RANKS);
      expect(blockChanceOf(w, "melee", false, [])).toBe(0);
      expect(sim.requestAttack("w", "f")).toEqual({ ok: true });
      for (let tick = 0; tick < 0.5 / DT; tick += 1) {
        sim.step(DT);
      }
      expect(blockChanceOf(w, "melee", false, [])).toBe(0.75);
      expect(blockChanceOf(w, "projectile", true, [])).toBe(0.75);
    });

    it("blocks while activating an attack skill, and not while casting a spell", () => {
      const sim = duel();
      const w = get(sim, "w");
      w.statuses.apply("flashing-blades", 1000, "w", NO_RANKS);
      w.cast.beginCast("ranger.savage-shot", "f", 0.5, undefined);
      expect(blockChanceOf(w, "melee", false, [])).toBe(0.75);
      w.cast.cancelCast();
      w.cast.beginCast("monk.orison-of-healing", "w", 1, undefined);
      expect(blockChanceOf(w, "melee", false, [])).toBe(0);
    });

    it("beside an ungated block stance, that stance still blocks while idle", () => {
      const sim = duel();
      const w = get(sim, "w");
      w.statuses.apply("flashing-blades", 1000, "w", NO_RANKS);
      w.statuses.apply("gladiators-defense", 1000, "w", NO_RANKS);
      expect(blockChanceOf(w, "melee", false, [])).toBe(0.75);
    });

    it("blocks swings while trading them, and an idle bearer's never", () => {
      const idle = duel();
      get(idle, "w").statuses.apply("flashing-blades", 1000, "w", NO_RANKS);
      expect(eventsOn(swings(idle, 5), "w", "attack-blocked")).toBe(0);
      const trading = duel();
      get(trading, "w").statuses.apply("flashing-blades", 1000, "w", NO_RANKS);
      expect(trading.requestAttack("w", "f")).toEqual({ ok: true });
      expect(eventsOn(swings(trading, 5), "w", "attack-blocked")).toBeGreaterThan(0);
    });
  });
});
