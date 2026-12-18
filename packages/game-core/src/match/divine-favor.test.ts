import { describe, expect, it } from "vitest";

import { unarmedResolvedEquipment } from "../equipment/resolve.js";
import { createRng } from "../rng.js";
import { MINIMAL_GW_INSPIRED_PVP_V1 } from "../ruleset.js";
import { applyEffects } from "../skills/effects.js";
import { vec2, type Vec2 } from "../vec2.js";
import type { CombatLogEntry } from "./combat-log.js";
import { MatchSimulation, type ParticipantSpec } from "./simulation.js";

const RULES = MINIMAL_GW_INSPIRED_PVP_V1;
const DT = 1 / RULES.tickRateHz;
const ORISON = "monk.orison-of-healing";

/** A monk with Orison of Healing in slot 0 and this much Divine Favor. */
function monk(id: string, divineFavor: number, spawn: Vec2 = vec2(0, 0)): ParticipantSpec {
  return {
    id,
    team: 0,
    skillBar: [ORISON],
    attributeRanks: new Map([["monk.divine-favor", divineFavor]]),
    equipment: unarmedResolvedEquipment(RULES.combat.armorReferenceLevel),
    maxHealth: 1000,
    spawn,
    facing: 0,
  };
}

/** A hurt bystander on `team`. */
function bystander(id: string, team: number, spawn: Vec2): ParticipantSpec {
  return {
    id,
    team,
    skillBar: [],
    attributeRanks: new Map(),
    equipment: unarmedResolvedEquipment(RULES.combat.armorReferenceLevel),
    maxHealth: 1000,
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

function stepFor(match: MatchSimulation, seconds: number): CombatLogEntry[] {
  const log: CombatLogEntry[] = [];
  for (let i = 0; i < Math.round(seconds / DT); i += 1) {
    log.push(...match.step(DT).log);
  }
  return log;
}

/** Every heal Orison's cast logged on `targetId`, in order. */
function orisonHeals(log: readonly CombatLogEntry[], targetId: string): number[] {
  return log
    .filter((entry) => entry.skillId === ORISON)
    .flatMap((entry) => entry.events)
    .flatMap((event) =>
      event.kind === "heal" && event.targetId === targetId ? [event.amount] : [],
    );
}

/** Monk `m` with `divineFavor` casts Orison on `targetId`, both hurt to 100. */
function castOrison(divineFavor: number, targetId: "m" | "ally"): CombatLogEntry[] {
  const match = new MatchSimulation({
    seed: "divine-favor",
    participants: [monk("m", divineFavor), bystander("ally", 0, vec2(100, 0))],
  });
  get(match, "m").combatant.health = 100;
  get(match, "ally").combatant.health = 100;
  match.setTarget("m", targetId);
  expect(match.requestSkill("m", 0)?.check).toEqual({ ok: true });
  return stepFor(match, 1.5);
}

describe("Divine Favor (#529)", () => {
  it("adds 3.2 × rank, rounded, to an Orison on an ally: +38 at rank 12, after the spell's own heal", () => {
    const plain = orisonHeals(castOrison(0, "ally"), "ally");
    const favored = orisonHeals(castOrison(12, "ally"), "ally");
    expect(plain).toHaveLength(1);
    expect(favored).toEqual([...plain, 38]);
  });

  it("adds to Heal Party's caster only, an untargeted Monk spell's primary (#1013)", () => {
    const HEAL_PARTY = "monk.heal-party";
    const match = new MatchSimulation({
      seed: "divine-favor",
      participants: [
        { ...monk("m", 12), skillBar: [HEAL_PARTY] },
        bystander("ally", 0, vec2(100, 0)),
      ],
    });
    get(match, "m").combatant.health = 100;
    get(match, "ally").combatant.health = 100;
    expect(match.requestSkill("m", 0)?.check).toEqual({ ok: true });
    const log = stepFor(match, 1.5).filter((entry) => entry.skillId === HEAL_PARTY);
    const heals = (targetId: string): number[] =>
      log
        .flatMap((entry) => entry.events)
        .flatMap((event) =>
          event.kind === "heal" && event.targetId === targetId ? [event.amount] : [],
        );
    // Heal Party at Healing Prayers 0: 30 each, and the caster's +38.
    expect(heals("m")).toEqual([30, 38]);
    expect(heals("ally")).toEqual([30]);
  });

  it("counts the caster as an ally", () => {
    expect(orisonHeals(castOrison(12, "m"), "m").slice(1)).toEqual([38]);
  });

  it("an interrupted Orison heals nothing, the bonus included", () => {
    const match = new MatchSimulation({
      seed: "divine-favor",
      participants: [monk("m", 12), bystander("ally", 0, vec2(100, 0))],
    });
    get(match, "ally").combatant.health = 100;
    match.setTarget("m", "ally");
    match.requestSkill("m", 0);
    const log = [...match.step(DT).log];
    const caster = get(match, "m").combatant;
    applyEffects([{ kind: "interrupt" }], {
      surroundings: new Map(),
      caster: get(match, "ally").combatant,
      target: caster,
      rng: createRng(529),
      rules: RULES.combat,
    });
    log.push(...stepFor(match, 1.5));
    expect(orisonHeals(log, "ally")).toEqual([]);
  });
});

describe("the Divine Favor heal is flagged (#5433)", () => {
  /** Every heal event logged on `targetId`, flag and all. */
  function heals(log: readonly CombatLogEntry[], targetId: string) {
    return log
      .flatMap((entry) => entry.events)
      .filter((event) => event.kind === "heal" && event.targetId === targetId);
  }

  it("flags the cast's favor on its primary, and not the spell's own heal", () => {
    const [own, favor, ...rest] = heals(castOrison(12, "ally"), "ally");
    expect(rest).toEqual([]);
    expect(own).not.toHaveProperty("divineFavor");
    expect(favor).toEqual({ kind: "heal", targetId: "ally", amount: 38, divineFavor: true });
  });

  it("flags no heal at Divine Favor 0", () => {
    expect(heals(castOrison(0, "ally"), "ally").map((event) => "divineFavor" in event)).toEqual([
      false,
    ]);
  });

  it("splits a `divineFavorBonus` heal into the effect's own heal, then the flagged favor", () => {
    const match = new MatchSimulation({
      seed: "divine-favor",
      participants: [monk("m", 12), bystander("ally", 0, vec2(100, 0))],
    });
    const ally = get(match, "ally").combatant;
    ally.health = 100;
    const events = applyEffects(
      [{ kind: "heal", received: "heal", amount: { flat: 50 }, divineFavorBonus: true }],
      {
        surroundings: new Map(),
        caster: get(match, "m").combatant,
        target: ally,
        skillId: ORISON,
        rng: createRng(5433),
        rules: RULES.combat,
      },
    );
    expect(events).toEqual([
      { kind: "heal", targetId: "ally", amount: 50 },
      { kind: "heal", targetId: "ally", amount: 38, divineFavor: true },
    ]);
  });
});
