import { describe, expect, it } from "vitest";

import { AREA_ADJACENT } from "../distances.js";
import { BASE_ENERGY_PIPS_BY_PROFESSION } from "../equipment/armor.js";
import { unarmedResolvedEquipment, type ResolvedEquipment } from "../equipment/resolve.js";
import { WEAPONS } from "../equipment/weapons.js";
import { ADRENALINE_PER_STRIKE, MINIMAL_GW_INSPIRED_PVP_V1 } from "../ruleset.js";
import { KNOCKDOWN_SECONDS } from "../skills/types.js";
import { vec2, type Vec2 } from "../vec2.js";
import type { CombatLogEntry } from "./combat-log.js";
import { MatchSimulation, type ParticipantSpec } from "./simulation.js";
import { NO_RANKS } from "../skills/status.js";

/**
 * Hammer Bash in a match (#1097): "Lose all adrenaline. If Hammer Bash
 * hits, your target is knocked down." Backbreaker and "Watch Yourself!"
 * sit on the bar, charged, so their pools show the loss.
 */

const RULES = MINIMAL_GW_INSPIRED_PVP_V1;
const DT = 1 / RULES.tickRateHz;
const HAMMER_BASH = "warrior.hammer-bash";
const BACKBREAKER = "warrior.backbreaker";
const WATCH_YOURSELF = "warrior.watch-yourself";

const HAMMER: ResolvedEquipment = {
  ...unarmedResolvedEquipment(RULES.combat.armorReferenceLevel),
  mainHand: {
    weapon: WEAPONS.hammer,
    attributeId: "warrior.hammer-mastery",
    damageType: WEAPONS.hammer.damageType,
    requirementMet: true,
    creatureDamageScale: undefined,
  },
};

function spec(id: string, team: number, spawn: Vec2): ParticipantSpec {
  return {
    id,
    team,
    skillBar: [HAMMER_BASH, BACKBREAKER, WATCH_YOURSELF],
    attributeRanks: new Map([["warrior.hammer-mastery", 12]]),
    equipment: HAMMER,
    spawn,
    facing: 0,
    baseEnergyPips: BASE_ENERGY_PIPS_BY_PROFESSION.warrior,
  };
}

/** Warrior `w`, every pool full, beside its target `t`. */
function arena(seed = "hammer-bash"): MatchSimulation {
  const sim = new MatchSimulation({
    seed,
    participants: [spec("w", 0, vec2(0, 0)), spec("t", 1, vec2(AREA_ADJACENT - 10, 0))],
  });
  for (const participant of sim.participants()) {
    participant.combatant.maxHealth = 1e6;
    participant.combatant.health = 1e6;
  }
  const warrior = combatant(sim, "w");
  warrior.adrenaline.set(HAMMER_BASH, 6 * ADRENALINE_PER_STRIKE);
  warrior.adrenaline.set(BACKBREAKER, 9 * ADRENALINE_PER_STRIKE);
  warrior.adrenaline.set(WATCH_YOURSELF, 4 * ADRENALINE_PER_STRIKE);
  sim.setTarget("w", "t");
  return sim;
}

function combatant(sim: MatchSimulation, id: string) {
  const found = sim.get(id)?.combatant;
  if (found === undefined) {
    throw new Error(`no participant ${id}`);
  }
  return found;
}

/** Use `w`'s `used`, Hammer Bash unless said, and step until it resolves: its log entry. */
function bash(sim: MatchSimulation, used = HAMMER_BASH): CombatLogEntry {
  const slot = [HAMMER_BASH, BACKBREAKER, WATCH_YOURSELF].indexOf(used);
  expect(sim.requestSkill("w", slot)?.check).toEqual({ ok: true });
  for (let tick = 0; tick < 3 / DT; tick += 1) {
    const entry = sim.step(DT).log.find(({ skillId }) => skillId === used);
    if (entry !== undefined) {
      return entry;
    }
  }
  throw new Error(`${used} never resolved`);
}

const pools = (sim: MatchSimulation): number[] => [...combatant(sim, "w").adrenaline.values()];

describe("Hammer Bash (#1097)", () => {
  it("empties every pool, earns none back, and knocks its target down for 2 s", () => {
    const sim = arena();
    const entry = bash(sim);
    expect(entry.events.some(({ kind }) => kind === "damage")).toBe(true);
    expect(pools(sim)).toEqual([0, 0, 0]);
    const knockdown = combatant(sim, "t").knockdownRemaining;
    expect(knockdown).toBeLessThanOrEqual(KNOCKDOWN_SECONDS);
    expect(knockdown).toBeGreaterThan(KNOCKDOWN_SECONDS - 2 * DT);
  });

  it("still in combat after it: the loss is no 25 s out of combat (#828)", () => {
    const sim = arena();
    // A second in, so the stamp is not the 0 it starts at.
    for (let tick = 0; tick < 1 / DT; tick += 1) {
      sim.step(DT);
    }
    bash(sim);
    expect(combatant(sim, "w").lastCombatAt).toBeGreaterThanOrEqual(1 - DT);
    expect(combatant(sim, "t").lastCombatAt).toBeGreaterThanOrEqual(1 - DT);
  });

  it("blocked, it still empties every pool and knocks nobody down", () => {
    // The first seed under which Guardian blocks the blow.
    for (let seed = 0; seed < 50; seed += 1) {
      const sim = arena(`block-${String(seed)}`);
      combatant(sim, "t").statuses.apply("guardian", 6, "t", NO_RANKS);
      const entry = bash(sim);
      if (entry.events.some(({ kind }) => kind === "attack-blocked")) {
        expect(pools(sim)).toEqual([0, 0, 0]);
        expect(combatant(sim, "t").knockdownRemaining).toBe(0);
        return;
      }
    }
    throw new Error("Guardian never blocked");
  });

  it('under "For Great Justice!" its blow still earns nothing', () => {
    const sim = arena();
    combatant(sim, "w").statuses.apply("for-great-justice", 8, "w", NO_RANKS);
    bash(sim);
    expect(pools(sim)).toEqual([0, 0, 0]);
  });
});

describe("the knockdowns' events, what their signatures key on (#5553)", () => {
  const kinds = (entry: CombatLogEntry): string[] => entry.events.map(({ kind }) => kind);

  it("Hammer Bash logs knocked-down on its target, and none on a foe already down", () => {
    expect(bash(arena()).events).toContainEqual({
      kind: "knocked-down",
      targetId: "t",
      durationSeconds: KNOCKDOWN_SECONDS,
    });
    const sim = arena();
    combatant(sim, "t").knockdownRemaining = 1000;
    expect(kinds(bash(sim))).not.toContain("knocked-down");
  });

  it("Backbreaker on a spent Steady Stance logs its removal and no knocked-down; on Balanced Stance, neither", () => {
    const steady = arena();
    combatant(steady, "t").statuses.apply("steady-stance", 1000, "t", NO_RANKS);
    const spent = bash(steady, BACKBREAKER);
    expect(spent.events).toContainEqual({
      kind: "status-removed",
      targetId: "t",
      statusId: "steady-stance",
    });
    expect(kinds(spent)).not.toContain("knocked-down");
    const balanced = arena();
    combatant(balanced, "t").statuses.apply("balanced-stance", 1000, "t", NO_RANKS);
    const standing = kinds(bash(balanced, BACKBREAKER));
    expect(standing).not.toContain("knocked-down");
    expect(standing).not.toContain("status-removed");
  });
});

describe("Steady Stance's stop, what its signature keys on (#5616)", () => {
  /** Backbreaker into `t` on Steady Stance with `t`'s Energy at `energy`: every entry of the tick it lands. */
  function stopped(energy: "full" | "short"): CombatLogEntry[] {
    const sim = arena();
    const target = combatant(sim, "t");
    target.statuses.apply("steady-stance", 1000, "t", NO_RANKS);
    target.energy = energy === "full" ? target.maxEnergy : 0;
    const slot = [HAMMER_BASH, BACKBREAKER, WATCH_YOURSELF].indexOf(BACKBREAKER);
    expect(sim.requestSkill("w", slot)?.check).toEqual({ ok: true });
    for (let tick = 0; tick < 3 / DT; tick += 1) {
      const log = sim.step(DT).log;
      if (log.some(({ skillId }) => skillId === BACKBREAKER)) {
        return [...log];
      }
    }
    throw new Error("Backbreaker never resolved");
  }
  const trigger = (log: readonly CombatLogEntry[]) =>
    log.find((entry) => entry.cause === "skill" && entry.skillId === "warrior.steady-stance");

  it("below max Energy logs the Warrior's own message: an energy-gain on it, under warrior.steady-stance", () => {
    const entry = trigger(stopped("short"));
    expect(entry?.sourceId).toBe("t");
    expect(entry?.events).toContainEqual(
      expect.objectContaining({ kind: "energy-gain", targetId: "t" }),
    );
  });

  it("at full Energy gains none: nothing but the adrenaline the wire drops is left in it", () => {
    const log = stopped("full");
    expect(log.flatMap(({ events }) => events)).toContainEqual({
      kind: "status-removed",
      targetId: "t",
      statusId: "steady-stance",
    });
    const entry = trigger(log);
    const kinds = entry?.events.map(({ kind }) => kind) ?? [];
    expect(kinds).not.toContain("energy-gain");
    expect(kinds.every((kind) => kind === "adrenaline-gained")).toBe(true);
  });
});
