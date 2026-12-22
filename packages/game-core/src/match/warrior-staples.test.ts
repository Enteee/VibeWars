import { describe, expect, it } from "vitest";

import { RANGE_MELEE } from "../distances.js";
import { unarmedResolvedEquipment, type ResolvedEquipment } from "../equipment/resolve.js";
import { WEAPONS, type Weapon } from "../equipment/weapons.js";
import { ADRENALINE_PER_STRIKE, MINIMAL_GW_INSPIRED_PVP_V1, type Ruleset } from "../ruleset.js";
import { gainStrikes } from "../skills/adrenaline.js";
import { getSkill } from "../skills/catalog.js";
import { describeSkill, describeStatus } from "../skills/describe.js";
import type { CombatEvent } from "../skills/effects.js";
import { NO_RANKS, aggregateModifiers, getStatusDefinition, StatusSet } from "../skills/status.js";
import { makeCombatant } from "../skills/testing.js";
import { blockChanceOf, statusMoveSpeed } from "../skills/tick.js";
import type { Skill } from "../skills/types.js";
import { vec2, type Vec2 } from "../vec2.js";
import type { CombatLogEntry } from "./combat-log.js";
import { MatchSimulation, type Participant, type ParticipantSpec } from "./simulation.js";
import { EN_NAMES, EN_WORDS } from "../skills/describe-words.js";

/**
 * The Warrior staples (#1549): a `remove-status` that takes one named
 * status, a block trigger bound to the kind of attack blocked, and the
 * eight Warrior skills on them.
 */

const RULES = MINIMAL_GW_INSPIRED_PVP_V1;
const DT = 1 / RULES.tickRateHz;
/** No roll ever crits. */
const NO_CRIT: Ruleset = { ...RULES, combat: { ...RULES.combat, criticalBaseChance: -1 } };

const FLAIL = "warrior.flail";
const DEFY_PAIN = "warrior.defy-pain";
const DISMEMBER = "warrior.dismember";
const JAIZHENJU_STRIKE = "warrior.jaizhenju-strike";
const RIPOSTE = "warrior.riposte";
const DEADLY_RIPOSTE = "warrior.deadly-riposte";
const CHARGE = "warrior.charge";
const ENRAGING_CHARGE = "warrior.enraging-charge";
const BAR = [
  FLAIL,
  DEFY_PAIN,
  DISMEMBER,
  JAIZHENJU_STRIKE,
  RIPOSTE,
  DEADLY_RIPOSTE,
  CHARGE,
  ENRAGING_CHARGE,
];

function skill(id: string): Skill {
  const found = getSkill(id);
  if (found === undefined) {
    throw new Error(`missing ${id}`);
  }
  return found;
}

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

function spec(id: string, team: number, spawn: Vec2, extra: Partial<ParticipantSpec> = {}) {
  return {
    id,
    team,
    skillBar: [],
    attributeRanks: new Map(),
    equipment: unarmedResolvedEquipment(RULES.combat.armorReferenceLevel),
    maxHealth: 1e6,
    maxEnergy: 1000,
    spawn,
    facing: 0,
    ...extra,
  } satisfies ParticipantSpec;
}

/** `w`, a rank-12 Warrior with a sword and `BAR`, at the origin. */
function warrior(extra: Partial<ParticipantSpec> = {}): ParticipantSpec {
  return spec("w", 0, vec2(0, 0), {
    skillBar: BAR,
    attributeRanks: new Map([
      ["warrior.strength", 12],
      ["warrior.axe-mastery", 12],
      ["warrior.swordsmanship", 12],
      ["warrior.tactics", 12],
    ]),
    equipment: wielding(WEAPONS.sword, "warrior.swordsmanship"),
    ...extra,
  });
}

/** An axe in `f`'s hand: a melee attacker. */
const AXE = wielding(WEAPONS.axe, "warrior.axe-mastery");
/** A longbow in `f`'s hand: a projectile attacker. */
const LONGBOW = wielding(WEAPONS.longbow, "ranger.marksmanship");

/** `w` and `more`; `f`, its foe, in melee reach east unless `more` places it. */
function match(more: readonly ParticipantSpec[] = [], self = warrior()) {
  const participants = [self, ...more];
  if (!more.some((participant) => participant.id === "f")) {
    participants.push(spec("f", 1, vec2(RANGE_MELEE / 2, 0), { equipment: AXE }));
  }
  return new MatchSimulation({ seed: "warrior-staples", ruleset: NO_CRIT, participants });
}

function get(sim: MatchSimulation, id: string): Participant {
  const found = sim.get(id);
  if (found === undefined) {
    throw new Error(`no participant ${id}`);
  }
  return found;
}

/** `w` uses `skillId` on `f`: what its skill logged until it landed. */
function used(sim: MatchSimulation, skillId: string): CombatEvent[] {
  sim.setTarget("w", "f");
  expect(sim.requestSkill("w", BAR.indexOf(skillId))?.check).toEqual({ ok: true });
  for (let i = 0; i < 5 * RULES.tickRateHz; i += 1) {
    const logged = sim
      .step(DT)
      .log.filter((entry) => entry.sourceId === "w" && entry.skillId === skillId)
      .flatMap((entry) => entry.events);
    if (logged.length > 0) {
      return logged;
    }
  }
  throw new Error(`${skillId} never landed`);
}

/**
 * `f` swings or shoots at `w` once: what the log said until it ended,
 * every source's but degeneration.
 */
function attacked(sim: MatchSimulation): CombatEvent[] {
  expect(sim.requestAttack("f", "w")).toEqual({ ok: true });
  const events: CombatEvent[] = [];
  const logged = (): CombatEvent[] =>
    sim
      .step(DT)
      .log.filter((entry) => entry.cause !== "degeneration")
      .flatMap((entry) => entry.events);
  for (let i = 0; i < 4 * RULES.tickRateHz; i += 1) {
    events.push(...logged());
    if (events.some((event) => event.kind === "attack-blocked" || event.kind === "damage")) {
      // The block's trigger fires at the tick's drain, a tick on at most.
      events.push(...logged());
      return events;
    }
  }
  throw new Error("f's attack never landed");
}

function damageTo(events: readonly CombatEvent[], targetId: string): number[] {
  return events.flatMap((event) =>
    event.kind === "damage" && event.targetId === targetId ? [event.amount] : [],
  );
}

describe("remove-status with a statusId (#1549)", () => {
  it("takes only that status, and only if its category matches", () => {
    const set = new StatusSet("fleshy");
    set.apply("crippled", 10, "f", NO_RANKS);
    set.apply("bleeding", 10, "f", NO_RANKS);
    expect(set.removeByCategory("hex", 1, undefined, "crippled")).toEqual([]);
    expect(set.removeByCategory("condition", 1, undefined, "crippled")).toEqual([
      { id: "crippled", sourceSkillId: undefined },
    ]);
    expect(set.has("bleeding")).toBe(true);
  });
});

describe("a bearer-blocks trigger bound to melee (#1549)", () => {
  /** The statuses whose triggers a block by `blocker` of `kind` fired, Riposte also on. */
  function fired(blocker: "bonettis-defense" | "riposte", kind: "melee" | "projectile") {
    const set = new StatusSet("fleshy");
    set.apply("bonettis-defense", 10, "w", NO_RANKS);
    set.apply("riposte", 8, "w", NO_RANKS);
    set.recordBlock(blocker, "f", kind);
    return set
      .drainChanges()
      .flatMap((change) => (change.kind === "blocked" ? change.fired : []))
      .map(({ statusId }) => statusId);
  }

  it("fires on a melee block made by another status", () => {
    expect(fired("bonettis-defense", "melee")).toEqual(["bonettis-defense", "riposte"]);
    expect(fired("riposte", "melee")).toEqual(["riposte"]);
  });

  it("never on a projectile block", () => {
    expect(fired("bonettis-defense", "projectile")).toEqual([]);
  });
});

describe("Flail (#1549)", () => {
  it("attacks 33% faster and moves 33% slower for 12 s, for 4 adrenaline", () => {
    expect(skill(FLAIL)).toMatchObject({
      type: "stance",
      attributeId: "warrior.strength",
      cost: { kind: "adrenaline", amount: 4 },
      effects: [
        {
          kind: "apply-status",
          statusId: "flail",
          durationSeconds: {
            scaling: { attributeId: "warrior.strength", atZero: 1, atTwelve: 12.2 },
          },
        },
      ],
    });
    const set = new StatusSet("fleshy");
    set.apply("flail", 12, "w", NO_RANKS);
    const modifiers = aggregateModifiers(set.active);
    expect(modifiers.attackDurationMultiplier).toBe(0.67);
    expect(statusMoveSpeed(modifiers)).toBe(0.67);
  });
});

describe("Defy Pain (#1549)", () => {
  it("is an elite stance of +258 Health and +20 armor for 20 s", () => {
    expect(skill(DEFY_PAIN)).toMatchObject({
      type: "stance",
      elite: true,
      cost: { kind: "adrenaline", amount: 5 },
      effects: [{ kind: "apply-status", statusId: "defy-pain", durationSeconds: { flat: 20 } }],
    });
    expect(getStatusDefinition("defy-pain")).toMatchObject({
      category: "stance",
      maxHealthBonus: 258,
      armorModifier: 20,
    });
  });
});

describe("Dismember (#1549)", () => {
  it("an axe blow with no bonus that inflicts a Deep Wound for 17 s", () => {
    expect(skill(DISMEMBER)).toMatchObject({
      cost: { kind: "adrenaline", amount: 5 },
      attack: { weapon: "axe", weaponDamage: 1, bonusDamage: undefined },
    });
    const sim = match([], warrior({ equipment: AXE }));
    gainStrikes(get(sim, "w").combatant, 5, 0);
    used(sim, DISMEMBER);
    expect(get(sim, "f").combatant.statuses.get("deep-wound")?.durationSeconds).toBe(17);
  });
});

describe("Jaizhenju Strike (#1549)", () => {
  it("is Pure Strike's: +24, unblockable out of a stance", () => {
    expect(skill(JAIZHENJU_STRIKE)).toMatchObject({
      cost: { kind: "energy", amount: 5 },
      rechargeSeconds: 8,
      attack: {
        weapon: "sword",
        bonusDamage: { scaling: { attributeId: "warrior.swordsmanship", atTwelve: 24.2 } },
        unblockable: { kind: "caster-lacks", category: "stance" },
      },
    });
  });

  it("logs what its signature keys on (#5592): one damage and no status; blocked in a stance, no damage", () => {
    // Out of a stance, through Riposte: a plain hit.
    const through = match();
    get(through, "f").combatant.statuses.apply("riposte", 10, "f", NO_RANKS);
    const landing = used(through, JAIZHENJU_STRIKE);
    expect(landing.some((event) => event.kind === "attack-blocked")).toBe(false);
    expect(damageTo(landing, "f")).toHaveLength(1);
    expect(landing.filter((event) => event.kind === "damage")).toHaveLength(1);
    expect(landing.some((event) => event.kind === "status-applied")).toBe(false);
    // In a stance, Riposte blocks it: the block and no damage.
    const stanced = match();
    get(stanced, "w").combatant.statuses.apply("tiger-stance", 10, "w", NO_RANKS);
    get(stanced, "f").combatant.statuses.apply("riposte", 10, "f", NO_RANKS);
    const blocked = used(stanced, JAIZHENJU_STRIKE);
    expect(blocked.some((event) => event.kind === "attack-blocked")).toBe(true);
    expect(damageTo(blocked, "f")).toEqual([]);
  });
});

describe("Riposte and Deadly Riposte (#1549)", () => {
  /** `w` uses `ids` in turn, with a full adrenaline bar. */
  function riposting(sim: MatchSimulation, ...ids: string[]): void {
    for (const id of ids) {
      gainStrikes(get(sim, "w").combatant, 4, 0);
      used(sim, id);
    }
  }

  it("Riposte blocks the next melee blow, strikes its attacker for 68 and ends", () => {
    const sim = match();
    riposting(sim, RIPOSTE);
    expect(get(sim, "w").combatant.statuses.get("riposte")?.durationSeconds).toBe(8);
    const events = attacked(sim);
    expect(damageTo(events, "w")).toEqual([]);
    expect(damageTo(events, "f")).toEqual([68]);
    expect(get(sim, "w").combatant.statuses.has("riposte")).toBe(false);
  });

  it("Deadly Riposte strikes for 75 and Bleeding for 21 s", () => {
    const sim = match();
    riposting(sim, DEADLY_RIPOSTE);
    const events = attacked(sim);
    expect(damageTo(events, "f")).toEqual([75]);
    expect(get(sim, "f").combatant.statuses.get("bleeding")?.durationSeconds).toBe(21);
    expect(get(sim, "w").combatant.statuses.has("deadly-riposte")).toBe(false);
  });

  it("both up, one blow is blocked once and fires both, and both end", () => {
    const sim = match();
    riposting(sim, RIPOSTE, DEADLY_RIPOSTE);
    const events = attacked(sim);
    expect(damageTo(events, "w")).toEqual([]);
    expect(damageTo(events, "f").sort()).toEqual([68, 75]);
    const statuses = get(sim, "w").combatant.statuses;
    expect(statuses.has("riposte") || statuses.has("deadly-riposte")).toBe(false);
  });

  it("an arrow is neither blocked nor answered, and Riposte stays", () => {
    const sim = match([spec("f", 1, vec2(500, 0), { equipment: LONGBOW })]);
    riposting(sim, RIPOSTE);
    expect(blockChanceOf(get(sim, "w").combatant, "projectile", false, [])).toBe(0);
    const events = attacked(sim);
    expect(damageTo(events, "w")).toHaveLength(1);
    expect(get(sim, "w").combatant.statuses.has("riposte")).toBe(true);
  });

  it("with an axe in hand, the adrenaline is spent and nothing happens", () => {
    const sim = match([], warrior({ equipment: AXE }));
    const w = get(sim, "w").combatant;
    gainStrikes(w, 4, 0);
    expect(sim.requestSkill("w", BAR.indexOf(RIPOSTE))?.check).toEqual({ ok: true });
    for (let i = 0; i < RULES.tickRateHz; i += 1) {
      sim.step(DT);
    }
    expect(w.statuses.has("riposte")).toBe(false);
    expect(w.adrenaline.get(RIPOSTE) ?? 0).toBe(0);
  });
});

describe('"Charge!" (#1549)', () => {
  it("allies in earshot lose Crippled, not Bleeding, and move 33% faster for 11 s", () => {
    const sim = match([spec("a", 0, vec2(-200, 0))]);
    const ally = get(sim, "a").combatant;
    ally.statuses.apply("crippled", 30, "f", NO_RANKS);
    ally.statuses.apply("bleeding", 30, "f", NO_RANKS);
    used(sim, CHARGE);
    expect(ally.statuses.has("crippled")).toBe(false);
    expect(ally.statuses.has("bleeding")).toBe(true);
    expect(ally.statuses.get("charge")?.durationSeconds).toBe(11);
    expect(get(sim, "w").combatant.statuses.has("charge")).toBe(true);
    expect(statusMoveSpeed(aggregateModifiers(ally.statuses.active))).toBe(1.33);
  });

  it("removes a hearer's Crippled in its own message, beside the status it applies (#5629)", () => {
    const sim = match([spec("a", 0, vec2(-200, 0))]);
    get(sim, "a").combatant.statuses.apply("crippled", 30, "f", NO_RANKS);
    const events = used(sim, CHARGE);
    expect(events).toContainEqual(
      expect.objectContaining({ kind: "status-removed", targetId: "a", statusId: "crippled" }),
    );
    expect(events).toContainEqual(
      expect.objectContaining({ kind: "status-applied", targetId: "a", statusId: "charge" }),
    );
  });
});

describe("Enraging Charge (#1549)", () => {
  /** Strikes `w` has toward Dismember after one hit of its own on `f`, Enraging Charge on. */
  function strikesAfterHit(equipment: ResolvedEquipment, charging: boolean, strength = 12) {
    const attributeRanks = new Map([["warrior.strength", strength]]);
    const sim = match([], warrior({ equipment, attributeRanks }));
    const w = get(sim, "w").combatant;
    if (charging) {
      w.statuses.apply("enraging-charge", 13, "w", NO_RANKS);
    }
    expect(sim.requestAttack("w", "f")).toEqual({ ok: true });
    for (let i = 0; i < 4 * RULES.tickRateHz; i += 1) {
      const log = sim.step(DT).log;
      if (log.some((entry) => entry.events.some((event) => event.kind === "damage"))) {
        sim.step(DT);
        break;
      }
    }
    return {
      strikes: (w.adrenaline.get(DISMEMBER) ?? 0) / ADRENALINE_PER_STRIKE,
      charging: w.statuses.has("enraging-charge"),
    };
  }

  it("a melee hit gives 2 more strikes, and the stance ends", () => {
    const plain = strikesAfterHit(AXE, false);
    const charged = strikesAfterHit(AXE, true);
    expect(charged.strikes).toBe(plain.strikes + 2);
    expect(charged.charging).toBe(false);
  });

  // "0...3 strikes" (#2143): none at Strength 0.
  it("a melee hit at Strength 0 gives none, and the stance still ends", () => {
    const plain = strikesAfterHit(AXE, false);
    const charged = strikesAfterHit(AXE, true, 0);
    expect(charged.strikes).toBe(plain.strikes);
    expect(charged.charging).toBe(false);
  });

  it("a bow hit ends it with no more", () => {
    const plain = strikesAfterHit(LONGBOW, false);
    const charged = strikesAfterHit(LONGBOW, true);
    expect(charged.strikes).toBe(plain.strikes);
    expect(charged.charging).toBe(false);
  });

  it("moves 25% faster for 13 s", () => {
    expect(skill(ENRAGING_CHARGE)).toMatchObject({
      cost: { kind: "energy", amount: 5 },
      rechargeSeconds: 20,
      effects: [
        {
          kind: "apply-status",
          statusId: "enraging-charge",
          durationSeconds: {
            scaling: { attributeId: "warrior.strength", atZero: 5, atTwelve: 13 },
          },
        },
      ],
    });
    const bearer = makeCombatant({ id: "w" });
    bearer.statuses.apply("enraging-charge", 13, "w", NO_RANKS);
    expect(statusMoveSpeed(aggregateModifiers(bearer.statuses.active))).toBe(1.25);
  });
});

/** The causes of the entries whose events end `statusId` on `w`, with their skill ids. */
function endedBy(entries: readonly CombatLogEntry[], statusId: string) {
  return entries
    .filter((entry) =>
      entry.events.some(
        (event) =>
          event.kind === "status-expired" && event.targetId === "w" && event.statusId === statusId,
      ),
    )
    .map((entry) => ({ cause: entry.cause, skillId: entry.skillId }));
}

describe("a stance a use ends, in the log (#5485)", () => {
  /** `w`'s log entries until its own swing at `f` lands, `statusId` worn. */
  function swungWearing(statusId: "enraging-charge" | "charging-strike"): CombatLogEntry[] {
    const sim = match();
    get(sim, "w").combatant.statuses.apply(statusId, 13, "w", NO_RANKS);
    expect(sim.requestAttack("w", "f")).toEqual({ ok: true });
    const entries: CombatLogEntry[] = [];
    for (let i = 0; i < 4 * RULES.tickRateHz; i += 1) {
      entries.push(...sim.step(DT).log.filter((entry) => entry.sourceId === "w"));
      if (entries.some((entry) => entry.events.some((event) => event.kind === "damage"))) {
        return entries;
      }
    }
    throw new Error("w's swing never landed");
  }

  it("a plain melee hit ends Enraging Charge in the swing's own entry, cause weapon", () => {
    expect(endedBy(swungWearing("enraging-charge"), "enraging-charge")).toEqual([
      { cause: "weapon", skillId: undefined },
    ]);
  });

  it("a plain melee hit ends Charging Strike in the swing's own entry, cause weapon", () => {
    expect(endedBy(swungWearing("charging-strike"), "charging-strike")).toEqual([
      { cause: "weapon", skillId: undefined },
    ]);
  });

  it("a skill used ends Charging Strike in that skill's entry, cause skill", () => {
    const sim = match();
    get(sim, "w").combatant.statuses.apply("charging-strike", 13, "w", NO_RANKS);
    expect(sim.requestSkill("w", BAR.indexOf(CHARGE))?.check).toEqual({ ok: true });
    const entries: CombatLogEntry[] = [];
    for (let i = 0; i < 2 * RULES.tickRateHz; i += 1) {
      entries.push(...sim.step(DT).log);
    }
    expect(endedBy(entries, "charging-strike")).toEqual([{ cause: "skill", skillId: CHARGE }]);
  });
});

describe("the teeth and the plate, in the log (#5490)", () => {
  const HAMMER = wielding(WEAPONS.hammer, "warrior.hammer-mastery");
  const CRUSHING_BLOW = "warrior.crushing-blow";
  const KINETIC_ARMOR = "elementalist.kinetic-armor";

  /** Every entry `sim` logs until one holds an event `done` accepts, a tick on for the drain. */
  function loggedUntil(
    sim: MatchSimulation,
    done: (event: CombatEvent) => boolean,
  ): CombatLogEntry[] {
    const entries: CombatLogEntry[] = [];
    for (let i = 0; i < 4 * RULES.tickRateHz; i += 1) {
      entries.push(...sim.step(DT).log);
      if (entries.some((entry) => entry.events.some(done))) {
        entries.push(...sim.step(DT).log);
        return entries;
      }
    }
    throw new Error("never logged");
  }

  const landed = (event: CombatEvent): boolean =>
    event.kind === "damage" || event.kind === "attack-blocked";

  /** `w` in Tiger Stance, `f` Riposting (every melee blow blocked) or not. */
  function tiger(riposte: boolean, self = warrior()): MatchSimulation {
    const sim = match([], self);
    get(sim, "w").combatant.statuses.apply("tiger-stance", 10, "w", NO_RANKS);
    if (riposte) {
      get(sim, "f").combatant.statuses.apply("riposte", 10, "f", NO_RANKS);
    }
    return sim;
  }

  it("a plain swing blocked ends Tiger Stance in the swing's own entry, cause weapon", () => {
    const sim = tiger(true);
    expect(sim.requestAttack("w", "f")).toEqual({ ok: true });
    expect(endedBy(loggedUntil(sim, landed), "tiger-stance")).toEqual([
      { cause: "weapon", skillId: undefined },
    ]);
  });

  it("an attack skill blocked ends Tiger Stance in that skill's entry, cause skill", () => {
    const sim = tiger(true, warrior({ equipment: AXE }));
    gainStrikes(get(sim, "w").combatant, 5, 0);
    sim.setTarget("w", "f");
    expect(sim.requestSkill("w", BAR.indexOf(DISMEMBER))?.check).toEqual({ ok: true });
    expect(endedBy(loggedUntil(sim, landed), "tiger-stance")).toEqual([
      { cause: "skill", skillId: DISMEMBER },
    ]);
  });

  it("a hit leaves Tiger Stance worn", () => {
    const sim = tiger(false);
    expect(sim.requestAttack("w", "f")).toEqual({ ok: true });
    expect(endedBy(loggedUntil(sim, landed), "tiger-stance")).toEqual([]);
    expect(get(sim, "w").combatant.statuses.has("tiger-stance")).toBe(true);
  });

  /** The events of `w`'s Warrior's Endurance entries until its swing from `energy` hits. */
  function enduranceFrom(energy: number): CombatEvent[] {
    const sim = match();
    const w = get(sim, "w").combatant;
    w.statuses.apply("warriors-endurance", 30, "w", warrior().attributeRanks);
    w.energy = energy;
    expect(sim.requestAttack("w", "f")).toEqual({ ok: true });
    return loggedUntil(sim, (event) => event.kind === "damage" && event.targetId === "f")
      .filter((entry) => entry.skillId === "warrior.warriors-endurance")
      .flatMap((entry) => entry.events);
  }

  it("Warrior's Endurance logs its Energy on the bearer under its cap, and nothing at it", () => {
    expect(enduranceFrom(15)).toContainEqual(
      expect.objectContaining({ kind: "energy-gain", targetId: "w" }),
    );
    expect(enduranceFrom(22)).toEqual([]);
  });

  /** `w`'s Dwarven Battle Stance entries' events, its Crushing Blow landing on `f` casting or not. */
  function dwarven(casting: boolean): CombatEvent[] {
    const sim = match(
      [spec("f", 1, vec2(RANGE_MELEE / 2, 0), { skillBar: [KINETIC_ARMOR] })],
      warrior({ equipment: HAMMER, skillBar: [CRUSHING_BLOW] }),
    );
    get(sim, "w").combatant.statuses.apply("dwarven-battle-stance", 30, "w", NO_RANKS);
    if (casting) {
      expect(sim.requestSkill("f", 0)?.check).toEqual({ ok: true });
      sim.step(DT);
    }
    sim.setTarget("w", "f");
    expect(sim.requestSkill("w", 0)?.check).toEqual({ ok: true });
    return loggedUntil(sim, (event) => event.kind === "damage" && event.targetId === "f")
      .filter((entry) => entry.skillId === "warrior.dwarven-battle-stance")
      .flatMap((entry) => entry.events);
  }

  it("Dwarven Battle Stance's hammer blow logs the interrupt on a casting foe under its own id", () => {
    expect(dwarven(true)).toContainEqual(
      expect.objectContaining({ kind: "interrupted", targetId: "f" }),
    );
  });

  it("on an idle foe it logs a missed interrupt and no interrupt", () => {
    const events = dwarven(false);
    expect(events).toContainEqual(expect.objectContaining({ kind: "interrupt-missed" }));
    expect(events.some((event) => event.kind === "interrupted")).toBe(false);
  });
});

describe("the texts (#1549)", () => {
  const ranks = warrior().attributeRanks;
  const text = (id: string): string[] =>
    describeSkill(skill(id), ranks, EN_WORDS, EN_NAMES).effects.map((effect) => effect.text);

  it("say what each does", () => {
    expect(text(CHARGE)).toEqual([
      "Removes Crippled",
      'Applies "Charge!" for 11s (moves at 133% speed)',
    ]);
    expect(describeStatus("riposte", ranks, EN_WORDS, EN_NAMES)).toBe(
      "blocks the next melee attack. The next time you block a melee attack: deals 68 damage",
    );
    expect(describeStatus("deadly-riposte", ranks, EN_WORDS, EN_NAMES)).toBe(
      "blocks the next melee attack. The next time you block a melee attack: deals 75 damage, applies Bleeding for 21s (−3 Health degeneration)",
    );
    expect(describeStatus("enraging-charge", ranks, EN_WORDS, EN_NAMES)).toBe(
      "moves at 125% speed, ends if you hit with an attack. Whenever you hit with a melee attack: gain 2 strikes of adrenaline",
    );
  });
});

describe("Riposte's answer, in the log (#5601)", () => {
  it("beside a stance, a blocked swing ends Riposte in its own message, cause skill, with its damage on the attacker", () => {
    const sim = match();
    const w = get(sim, "w").combatant;
    w.statuses.apply("disciplined-stance", 13, "w", NO_RANKS);
    w.statuses.apply("riposte", 8, "w", NO_RANKS);
    expect(sim.requestAttack("f", "w")).toEqual({ ok: true });
    const entries: CombatLogEntry[] = [];
    for (let i = 0; i < 2 * RULES.tickRateHz; i += 1) {
      entries.push(...sim.step(DT).log);
    }
    expect(endedBy(entries, "riposte")).toEqual([{ cause: "skill", skillId: "warrior.riposte" }]);
    const own = entries.filter((entry) => entry.skillId === "warrior.riposte");
    expect(own).toHaveLength(1);
    expect(own[0]?.sourceId).toBe("w");
    expect(damageTo(own[0]?.events ?? [], "f")).toHaveLength(1);
  });
});
