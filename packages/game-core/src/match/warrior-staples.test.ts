import { describe, expect, it } from "vitest";

import { RANGE_MELEE } from "../distances.js";
import { type ResolvedEquipment, unarmedResolvedEquipment } from "../equipment/resolve.js";
import { type Weapon, WEAPONS } from "../equipment/weapons.js";
import { createRng } from "../rng.js";
import { ADRENALINE_PER_STRIKE, MINIMAL_GW_INSPIRED_PVP_V1 } from "../ruleset.js";
import { gainStrikes } from "../skills/adrenaline.js";
import { mitigate, rankedDamageReduction } from "../skills/damage.js";
import { EN_NAMES, EN_WORDS } from "../skills/describe-words.js";
import { describeSkill, describeStatus } from "../skills/describe.js";
import type { CombatEvent } from "../skills/effects.js";
import { resolveMagnitude } from "../skills/scaling.js";
import {
  aggregateModifiers,
  getStatusDefinition,
  NO_RANKS,
  type StatusId,
  StatusSet,
} from "../skills/status.js";
import {
  damageTo,
  DT,
  makeCombatant,
  NO_CRIT,
  participantOf as get,
  skill,
  specWith,
  wielding,
} from "../skills/testing.js";
import { outsideMatch } from "../skills/rank.js";
import { blockChanceOf, statusMoveSpeed } from "../skills/tick.js";
import { vec2 } from "../vec2.js";
import type { CombatLogEntry } from "./combat-log.js";
import { MatchSimulation, type ParticipantSpec } from "./simulation.js";

/** The Warrior staples: each slice's skills in its own block. */

const RULES = MINIMAL_GW_INSPIRED_PVP_V1;
const spec = specWith({ maxHealth: 1e6, maxEnergy: 1000 });
/** An axe in `f`'s hand: a melee attacker. */
const AXE = wielding(WEAPONS.axe, "warrior.axe-mastery");
/** A longbow in `f`'s hand: a projectile attacker. */
const LONGBOW = wielding(WEAPONS.longbow, "ranger.marksmanship");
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

const HAMMER = wielding(WEAPONS.hammer, "warrior.hammer-mastery");

/**
 * The Warrior staples (#1549): a `remove-status` that takes one named
 * status, a block trigger bound to the kind of attack blocked, and the
 * eight Warrior skills on them.
 */
describe("Warrior staples (#1549)", () => {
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

  /** `w` and `more`; `f`, its foe, in melee reach east unless `more` places it. */
  function match(more: readonly ParticipantSpec[] = [], self = warrior()) {
    const participants = [self, ...more];
    if (!more.some((participant) => participant.id === "f")) {
      participants.push(spec("f", 1, vec2(RANGE_MELEE / 2, 0), { equipment: AXE }));
    }
    return new MatchSimulation({ seed: "warrior-staples", ruleset: NO_CRIT, participants });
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
    it("attacks 33% faster and moves 33% slower for 12 s", () => {
      expect(skill(FLAIL)).toMatchObject({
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
    it("is a stance of +258 Health and +20 armor for 20 s", () => {
      expect(skill(DEFY_PAIN)).toMatchObject({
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
            event.kind === "status-expired" &&
            event.targetId === "w" &&
            event.statusId === statusId,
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
});

/**
 * Warrior staples (#1592): a holds-a-shield condition, a
 * `bearer-uses-skill` trigger bound to adrenal skills, a damage cut by
 * the bearer's rank, and the six Warrior skills on them.
 */
describe("Warrior staples (#1592)", () => {
  const SHIELD_BASH = "warrior.shield-bash";
  const SHIELD_STANCE = "warrior.shield-stance";
  const RAGE_OF_THE_NTOUKA = "warrior.rage-of-the-ntouka";
  const CLEAVE = "warrior.cleave";
  const PENETRATING_BLOW = "warrior.penetrating-blow";
  const SUN_AND_MOON_SLASH = "warrior.sun-and-moon-slash";
  const BAR = [
    SHIELD_BASH,
    SHIELD_STANCE,
    RAGE_OF_THE_NTOUKA,
    CLEAVE,
    PENETRATING_BLOW,
    SUN_AND_MOON_SLASH,
  ];

  function wielding(
    weapon: Weapon,
    attributeId: string,
    offhandId?: ResolvedEquipment["offhandId"],
  ): ResolvedEquipment {
    return {
      ...unarmedResolvedEquipment(RULES.combat.armorReferenceLevel),
      mainHand: {
        weapon,
        attributeId,
        damageType: weapon.damageType,
        requirementMet: true,
        creatureDamageScale: undefined,
      },
      offhandId,
    };
  }

  /** A sword and a shield. */
  const SWORD_AND_SHIELD = wielding(WEAPONS.sword, "warrior.swordsmanship", "shield");
  /** A sword and a focus: no shield. */
  const SWORD_AND_FOCUS = wielding(WEAPONS.sword, "warrior.swordsmanship", "focus");

  /** `w`, a rank-12 Warrior with a sword, a shield and `BAR`, at the origin. */
  function warrior(extra: Partial<ParticipantSpec> = {}): ParticipantSpec {
    return spec("w", 0, vec2(0, 0), {
      skillBar: BAR,
      attributeRanks: new Map([
        ["warrior.strength", 12],
        ["warrior.axe-mastery", 12],
        ["warrior.swordsmanship", 12],
        ["warrior.tactics", 12],
      ]),
      equipment: SWORD_AND_SHIELD,
      ...extra,
    });
  }

  /** `w` and `more`; `f`, its foe, in melee reach east unless `more` places it. */
  function match(more: readonly ParticipantSpec[] = [], self = warrior()) {
    const participants = [self, ...more];
    if (!more.some((participant) => participant.id === "f")) {
      participants.push(spec("f", 1, vec2(RANGE_MELEE / 2, 0), { equipment: AXE }));
    }
    return new MatchSimulation({ seed: "warrior-staples-2", ruleset: NO_CRIT, participants });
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

  /** `w` uses `skillId`, which logs nothing, and a second passes. */
  function usedQuietly(sim: MatchSimulation, skillId: string): void {
    sim.setTarget("w", "f");
    expect(sim.requestSkill("w", BAR.indexOf(skillId))?.check).toEqual({ ok: true });
    for (let i = 0; i < RULES.tickRateHz; i += 1) {
      sim.step(DT);
    }
  }

  describe("caster-holds-shield (#1592)", () => {
    /** Whether Shield Bash put its status on `w`, holding `equipment`. */
    function bashes(equipment: ResolvedEquipment): boolean {
      const sim = match([], warrior({ equipment }));
      usedQuietly(sim, SHIELD_BASH);
      return get(sim, "w").combatant.statuses.has("shield-bash");
    }

    it("holds with a shield, not with a focus or a two-handed weapon", () => {
      expect(bashes(SWORD_AND_SHIELD)).toBe(true);
      expect(bashes(SWORD_AND_FOCUS)).toBe(false);
      expect(bashes(HAMMER)).toBe(false);
    });

    it("with no shield, the energy and the recharge are spent for nothing", () => {
      const sim = match([], warrior({ equipment: SWORD_AND_FOCUS }));
      const w = get(sim, "w").combatant;
      usedQuietly(sim, SHIELD_BASH);
      expect(w.energy).toBeLessThan(1000);
      expect(w.cast.rechargeRemaining.get(SHIELD_BASH) ?? 0).toBeGreaterThan(0);
    });
  });

  describe("Shield Bash (#1592)", () => {
    it("blocks the next melee blow, knocks its attacker down and ends", () => {
      const sim = match();
      usedQuietly(sim, SHIELD_BASH);
      expect(get(sim, "w").combatant.statuses.get("shield-bash")?.durationSeconds).toBe(10);
      const events = attacked(sim);
      expect(damageTo(events, "w")).toEqual([]);
      expect(get(sim, "f").combatant.knockdownRemaining).toBeGreaterThan(0);
      expect(get(sim, "w").combatant.statuses.has("shield-bash")).toBe(false);
    });

    it("a plain swing blocked lengthens no skill of the attacker's", () => {
      const sim = match([
        spec("f", 1, vec2(RANGE_MELEE / 2, 0), { equipment: AXE, skillBar: [CLEAVE] }),
      ]);
      usedQuietly(sim, SHIELD_BASH);
      attacked(sim);
      expect(get(sim, "f").combatant.cast.rechargeRemaining.size).toBe(0);
    });

    it("an arrow is neither blocked nor answered, and Shield Bash stays", () => {
      const sim = match([spec("f", 1, vec2(500, 0), { equipment: LONGBOW })]);
      usedQuietly(sim, SHIELD_BASH);
      const events = attacked(sim);
      expect(damageTo(events, "w")).toHaveLength(1);
      expect(get(sim, "w").combatant.statuses.has("shield-bash")).toBe(true);
    });
  });

  describe("Shield Stance (#1592)", () => {
    it("is a 5 s stance of a 75% block on any attack", () => {
      const sim = match();
      usedQuietly(sim, SHIELD_STANCE);
      expect(get(sim, "w").combatant.statuses.get("shield-stance")?.durationSeconds).toBe(5);
      expect(getStatusDefinition("shield-stance").block).toEqual({ chance: 0.75, against: "all" });
    });

    it("cuts 2 a Strength rank off each packet, at most 15: Tactics gives none", () => {
      const cut = (ranks: [string, number][]): number => {
        const bearer = makeCombatant({ id: "w", attributeRanks: new Map(ranks) });
        bearer.statuses.apply("shield-stance", 5, "w", NO_RANKS);
        return rankedDamageReduction(bearer);
      };
      expect(cut([["warrior.strength", 4]])).toBe(8);
      expect(cut([["warrior.strength", 7]])).toBe(14);
      expect(cut([["warrior.strength", 8]])).toBe(15);
      expect(cut([["warrior.strength", 12]])).toBe(15);
      expect(cut([["warrior.tactics", 12]])).toBe(0);
      expect(rankedDamageReduction(makeCombatant({ id: "x" }))).toBe(0);
    });

    it("a 50 slashing packet lands 35", () => {
      const bearer = makeCombatant({
        id: "w",
        attributeRanks: new Map([["warrior.strength", 12]]),
      });
      const packet = {
        armored: 50,
        armorIgnoring: 0,
        type: "slashing",
        source: "weapon",
        armorPenetration: 0,
      } as const;
      expect(mitigate(packet, bearer, RULES.combat, null, createRng(1), new Map())).toBe(50);
      bearer.statuses.apply("shield-stance", 5, "w", NO_RANKS);
      expect(mitigate(packet, bearer, RULES.combat, null, createRng(1), new Map())).toBe(35);
    });
  });

  describe("Rage of the Ntouka (#1592)", () => {
    it("is 6 strikes at Strength 12 (1...7), each adrenal skill capped at its cost", () => {
      expect(skill(RAGE_OF_THE_NTOUKA)).toMatchObject({
        effects: [
          {
            kind: "adrenaline-gain",
            strikes: { scaling: { attributeId: "warrior.strength", atZero: 1, atTwelve: 5.8 } },
          },
          { kind: "apply-status", statusId: "rage-of-the-ntouka", durationSeconds: { flat: 8 } },
        ],
      });
      const sim = match();
      const w = get(sim, "w").combatant;
      usedQuietly(sim, RAGE_OF_THE_NTOUKA);
      expect((w.adrenaline.get(CLEAVE) ?? 0) / ADRENALINE_PER_STRIKE).toBe(4);
      expect((w.adrenaline.get(SUN_AND_MOON_SLASH) ?? 0) / ADRENALINE_PER_STRIKE).toBe(6);
    });

    it("an adrenal skill used under it, paid for by its strikes, recharges for 3 s", () => {
      const sim = match([], warrior({ equipment: AXE }));
      const w = get(sim, "w").combatant;
      usedQuietly(sim, RAGE_OF_THE_NTOUKA);
      used(sim, CLEAVE);
      const left = w.cast.rechargeRemaining.get(CLEAVE) ?? 0;
      expect(left).toBeGreaterThan(2);
      expect(left).toBeLessThanOrEqual(3);
    });

    it("an energy skill under it gets no more recharge", () => {
      const sim = match();
      const w = get(sim, "w").combatant;
      usedQuietly(sim, RAGE_OF_THE_NTOUKA);
      usedQuietly(sim, SHIELD_STANCE);
      expect(w.cast.rechargeRemaining.get(SHIELD_STANCE) ?? 0).toBeLessThanOrEqual(15);
    });

    it("without it, an adrenal skill recharges at once", () => {
      const sim = match([], warrior({ equipment: AXE }));
      const w = get(sim, "w").combatant;
      gainStrikes(w, 4, 0);
      used(sim, CLEAVE);
      expect(w.cast.rechargeRemaining.get(CLEAVE) ?? 0).toBe(0);
    });
  });

  describe("Cleave (#1592)", () => {
    /** `f` and three more foes, all adjacent to `f`. */
    const FOES = [
      spec("f", 1, vec2(RANGE_MELEE / 2, 0)),
      spec("g1", 1, vec2(RANGE_MELEE / 2, 30)),
      spec("g2", 1, vec2(RANGE_MELEE / 2, -30)),
      spec("g3", 1, vec2(RANGE_MELEE / 2 + 30, 0)),
    ];

    it("an axe blow of +34 that hits 2 adjacent foes for 34 slashing", () => {
      expect(skill(CLEAVE)).toMatchObject({
        attack: {
          weapon: "axe",
          bonusDamage: { scaling: { attributeId: "warrior.axe-mastery", atTwelve: 34 } },
        },
      });
      const sim = match(FOES, warrior({ equipment: AXE }));
      gainStrikes(get(sim, "w").combatant, 4, 0);
      const events = used(sim, CLEAVE);
      expect(damageTo(events, "f")).toHaveLength(1);
      const splashed = ["g1", "g2", "g3"].map((id) => damageTo(events, id));
      expect(splashed.filter((hits) => hits.length > 0)).toEqual([[34], [34]]);
    });

    it("a blocked blow splashes no one", () => {
      const sim = match(FOES, warrior({ equipment: AXE }));
      get(sim, "f").combatant.statuses.apply("shield-bash", 10, "f", NO_RANKS);
      gainStrikes(get(sim, "w").combatant, 4, 0);
      const events = used(sim, CLEAVE);
      expect(events.some((event) => event.kind === "attack-blocked")).toBe(true);
      for (const id of ["f", "g1", "g2", "g3"]) {
        expect(damageTo(events, id)).toEqual([]);
      }
    });
  });

  describe("Penetrating Blow (#1592)", () => {
    it("an axe blow of +22 with 20% armor penetration", () => {
      expect(skill(PENETRATING_BLOW)).toMatchObject({
        attack: {
          weapon: "axe",
          bonusDamage: { scaling: { attributeId: "warrior.axe-mastery", atTwelve: 22 } },
          armorPenetration: 0.2,
        },
        effects: [],
      });
    });
  });

  describe("Sun and Moon Slash (#1592)", () => {
    it("two sword blows nothing blocks", () => {
      expect(skill(SUN_AND_MOON_SLASH)).toMatchObject({
        attack: { weapon: "sword", bonusDamage: undefined, strikes: 2, unblockable: true },
      });
      const sim = match();
      get(sim, "f").combatant.statuses.apply("shield-bash", 10, "f", NO_RANKS);
      gainStrikes(get(sim, "w").combatant, 8, 0);
      const events = used(sim, SUN_AND_MOON_SLASH);
      expect(events.some((event) => event.kind === "attack-blocked")).toBe(false);
      expect(damageTo(events, "f")).toHaveLength(2);
    });

    it("logs both strikes' damage in one skill message (#5593)", () => {
      const sim = match();
      gainStrikes(get(sim, "w").combatant, 8, 0);
      sim.setTarget("w", "f");
      expect(sim.requestSkill("w", BAR.indexOf(SUN_AND_MOON_SLASH))?.check).toEqual({ ok: true });
      for (let i = 0; i < 5 * RULES.tickRateHz; i += 1) {
        const logged = sim.step(DT).log.filter((entry) => entry.skillId === SUN_AND_MOON_SLASH);
        if (logged.length > 0) {
          expect(logged).toHaveLength(1);
          expect(damageTo(logged[0]?.events ?? [], "f")).toHaveLength(2);
          return;
        }
      }
      throw new Error("Sun and Moon Slash never landed");
    });
  });

  describe("the texts (#1592)", () => {
    const ranks = warrior().attributeRanks;
    const text = (id: string): string[] =>
      describeSkill(skill(id), ranks, EN_WORDS, EN_NAMES).effects.map((effect) => effect.text);

    it("say what each does", () => {
      expect(text(SHIELD_BASH)).toEqual([
        "If you hold a shield: applies Shield Bash for 10s (blocks the next melee attack. The next time you block a melee attack: knocks down for 2s)",
      ]);
      expect(describeStatus("shield-stance", ranks, EN_WORDS, EN_NAMES)).toBe(
        "75% chance to block attacks, −15 damage taken (2 per rank of Strength, at most 15)",
      );
      expect(
        describeStatus("shield-stance", new Map([["warrior.strength", 3]]), EN_WORDS, EN_NAMES),
      ).toBe("75% chance to block attacks, −6 damage taken (2 per rank of Strength, at most 15)");
      expect(describeStatus("rage-of-the-ntouka", ranks, EN_WORDS, EN_NAMES)).toBe(
        "whenever you use an adrenal skill: that skill takes 3 seconds longer to recharge",
      );
    });
  });

  describe("the ends and the trigger the signatures read (#5502)", () => {
    const SIGNETS_BAR = ["warrior.power-attack", SHIELD_STANCE];
    const POWER_ATTACK = "warrior.power-attack";

    /** `w` swings at `f` once: every log entry until the swing landed or was blocked. */
    function swung(sim: MatchSimulation) {
      expect(sim.requestAttack("w", "f")).toEqual({ ok: true });
      for (let i = 0; i < 4 * RULES.tickRateHz; i += 1) {
        const entries = sim.step(DT).log.filter((entry) => entry.sourceId === "w");
        const swing = entries.find(
          (entry) =>
            entry.cause === "weapon" &&
            entry.events.some(
              (event) =>
                (event.kind === "damage" && event.targetId === "f") ||
                event.kind === "attack-blocked",
            ),
        );
        if (swing !== undefined) {
          return swing;
        }
      }
      throw new Error("w's swing never landed");
    }

    /** `w` uses the bar's `skillId` on `f`: every log entry until the skill's own was logged. */
    function usedLogging(sim: MatchSimulation, bar: readonly string[], skillId: string) {
      sim.setTarget("w", "f");
      expect(sim.requestSkill("w", bar.indexOf(skillId))?.check).toEqual({ ok: true });
      const entries = [];
      for (let i = 0; i < 5 * RULES.tickRateHz; i += 1) {
        entries.push(...sim.step(DT).log.filter((entry) => entry.sourceId === "w"));
        if (entries.some((entry) => entry.skillId === skillId)) {
          // A trigger it fired is logged in the same tick, or the next.
          entries.push(...sim.step(DT).log.filter((entry) => entry.sourceId === "w"));
          return entries;
        }
      }
      throw new Error(`${skillId} never landed`);
    }

    const expired = (events: readonly CombatEvent[], statusId: string): boolean =>
      events.some(
        (event) =>
          event.kind === "status-expired" && event.targetId === "w" && event.statusId === statusId,
      );

    it("Signet of Strength's last attack, blocked, ends it in the swing's own entry", () => {
      const sim = match([], warrior({ skillBar: SIGNETS_BAR }));
      const w = get(sim, "w").combatant;
      w.statuses.apply("signet-of-strength", Number.POSITIVE_INFINITY, "w", NO_RANKS);
      const held = w.statuses.get("signet-of-strength");
      if (held === undefined) {
        throw new Error("no signet");
      }
      held.attacksMadeLeft = 1;
      get(sim, "f").combatant.statuses.apply("shield-bash", 10, "f", NO_RANKS);
      const swing = swung(sim);
      expect(swing.events.some((event) => event.kind === "attack-blocked")).toBe(true);
      expect(expired(swing.events, "signet-of-strength")).toBe(true);
      expect(w.statuses.has("signet-of-strength")).toBe(false);
    });

    it("Signet of Strength's last attack, an attack skill, ends it under that skill", () => {
      const sim = match([], warrior({ skillBar: SIGNETS_BAR }));
      const w = get(sim, "w").combatant;
      gainStrikes(w, 10, 0);
      w.statuses.apply("signet-of-strength", Number.POSITIVE_INFINITY, "w", NO_RANKS);
      const held = w.statuses.get("signet-of-strength");
      if (held === undefined) {
        throw new Error("no signet");
      }
      held.attacksMadeLeft = 1;
      const entries = usedLogging(sim, SIGNETS_BAR, POWER_ATTACK);
      const own = entries.filter((entry) => entry.skillId === POWER_ATTACK);
      expect(own.some((entry) => expired(entry.events, "signet-of-strength"))).toBe(true);
      expect(w.statuses.has("signet-of-strength")).toBe(false);
    });

    it("Signet of Stamina ends in a plain hit's entry, and a blocked swing keeps it", () => {
      const sim = match([], warrior({ skillBar: SIGNETS_BAR }));
      const w = get(sim, "w").combatant;
      w.statuses.apply("signet-of-stamina", Number.POSITIVE_INFINITY, "w", NO_RANKS);
      get(sim, "f").combatant.statuses.apply("shield-bash", 10, "f", NO_RANKS);
      const blocked = swung(sim);
      expect(blocked.events.some((event) => event.kind === "attack-blocked")).toBe(true);
      expect(w.statuses.has("signet-of-stamina")).toBe(true);
      // Shield Bash knocked `w` down: it stands again first.
      while (w.knockdownRemaining > 0) {
        sim.step(DT);
      }
      const hit = swung(sim);
      expect(damageTo(hit.events, "f").length).toBeGreaterThan(0);
      expect(expired(hit.events, "signet-of-stamina")).toBe(true);
    });

    it("Rage of the Ntouka logs its own entry, only the lengthened recharge, on an adrenal use", () => {
      const sim = match([], warrior({ equipment: AXE }));
      usedQuietly(sim, RAGE_OF_THE_NTOUKA);
      const entries = usedLogging(sim, BAR, CLEAVE);
      const rage = entries.filter((entry) => entry.skillId === RAGE_OF_THE_NTOUKA);
      expect(rage).toHaveLength(1);
      expect(rage[0]?.cause).toBe("skill");
      expect(rage[0]?.events).toEqual([
        { kind: "recharge-lengthened", targetId: "w", skillId: CLEAVE, seconds: 3 },
      ]);
    });

    it("Rage of the Ntouka logs nothing of its own on a non-adrenal use", () => {
      const sim = match();
      usedQuietly(sim, RAGE_OF_THE_NTOUKA);
      const entries = usedLogging(sim, BAR, SHIELD_STANCE);
      expect(entries.filter((entry) => entry.skillId === RAGE_OF_THE_NTOUKA)).toEqual([]);
    });
  });

  describe("the shouts and the breath the signatures read (#5503)", () => {
    const YOU_WILL_DIE = "warrior.you-will-die";
    const I_MEANT_TO_DO_THAT = "warrior.i-meant-to-do-that";
    const I_WILL_AVENGE_YOU = "warrior.i-will-avenge-you";
    const LIONS_COMFORT = "warrior.lions-comfort";
    const FLOURISH = "warrior.flourish";
    const POWER_ATTACK = "warrior.power-attack";
    const SHOUTS_BAR = [
      YOU_WILL_DIE,
      I_MEANT_TO_DO_THAT,
      I_WILL_AVENGE_YOU,
      LIONS_COMFORT,
      FLOURISH,
      POWER_ATTACK,
      "warrior.signet-of-strength",
    ];
    /** What the wire drops, so the client never sees it (`wire.ts`). */
    const WIRE_DROPPED = new Set<CombatEvent["kind"]>(["adrenaline-gained", "effect-skipped"]);

    /** `w` uses `skillId` on `f`: that skill's own log entries, once it is logged. */
    function entriesOf(sim: MatchSimulation, skillId: string) {
      sim.setTarget("w", "f");
      expect(sim.requestSkill("w", SHOUTS_BAR.indexOf(skillId))?.check).toEqual({ ok: true });
      for (let i = 0; i < 5 * RULES.tickRateHz; i += 1) {
        const own = sim
          .step(DT)
          .log.filter((entry) => entry.sourceId === "w" && entry.skillId === skillId);
        if (own.length > 0) {
          return own;
        }
      }
      throw new Error(`${skillId} never landed`);
    }
    const shouter = (more: readonly ParticipantSpec[] = []) =>
      match(more, warrior({ skillBar: SHOUTS_BAR }));
    const kinds = (events: readonly CombatEvent[]) =>
      events.filter((event) => !WIRE_DROPPED.has(event.kind)).map((event) => event.kind);

    it("You Will Die logs skill-used on the foe and nothing else kept, above and below 90%", () => {
      for (const share of [1, 0.5]) {
        const sim = shouter();
        const f = get(sim, "f").combatant;
        f.health = f.maxHealth * share;
        const [entry, ...rest] = entriesOf(sim, YOU_WILL_DIE);
        expect(rest).toEqual([]);
        expect(entry?.events[0]).toMatchObject({ kind: "skill-used", targetId: "f" });
        expect(kinds(entry?.events ?? [])).toEqual(["skill-used"]);
      }
    });

    it("I Meant to Do That goes off while knocked down, skill-used on the caster", () => {
      const sim = shouter();
      get(sim, "w").combatant.knockdownRemaining = 3;
      const [entry] = entriesOf(sim, I_MEANT_TO_DO_THAT);
      expect(entry?.events[0]).toMatchObject({ kind: "skill-used", targetId: "w" });
      expect(get(sim, "w").combatant.knockdownRemaining).toBeGreaterThan(0);
    });

    it("I Will Avenge You applies nothing with no dead ally, and 20 s for two in compass range", () => {
      const alone = entriesOf(shouter(), I_WILL_AVENGE_YOU).flatMap((entry) => entry.events);
      expect(alone.some((event) => event.kind === "status-applied")).toBe(false);
      const sim = shouter([
        spec("a", 0, vec2(300, 0)),
        spec("b", 0, vec2(0, 1600)),
        spec("c", 0, vec2(1800, 0)),
      ]);
      for (const id of ["a", "b", "c"]) {
        get(sim, id).combatant.dead = true;
      }
      const events = entriesOf(sim, I_WILL_AVENGE_YOU).flatMap((entry) => entry.events);
      expect(events).toContainEqual({
        kind: "status-applied",
        targetId: "w",
        statusId: "i-will-avenge-you",
        durationSeconds: 20,
      });
    });

    it("Lion's Comfort at full health logs no heal and does disable the signets", () => {
      const sim = shouter();
      gainStrikes(get(sim, "w").combatant, 10, 0);
      const events = entriesOf(sim, LIONS_COMFORT).flatMap((entry) => entry.events);
      expect(events.some((event) => event.kind === "heal")).toBe(false);
      expect(events.some((event) => event.kind === "skill-disabled")).toBe(true);
    });

    it("Flourish logs no energy-gain with nothing recharging, and one on the caster with Power Attack recharging", () => {
      const idle = entriesOf(shouter(), FLOURISH).flatMap((entry) => entry.events);
      expect(idle.some((event) => event.kind === "energy-gain")).toBe(false);
      const sim = shouter();
      entriesOf(sim, POWER_ATTACK);
      const events = entriesOf(sim, FLOURISH).flatMap((entry) => entry.events);
      const gains = events.filter((event) => event.kind === "energy-gain");
      expect(gains).toHaveLength(1);
      expect(gains[0]).toMatchObject({ targetId: "w" });
    });
  });
});

/**
 * Warrior staples (#1658): sixteen Warrior attacks and a shout on
 * primitives that already exist, at rank 12.
 */
describe("Warrior staples (#1658)", () => {
  const AXE_TWIST = "warrior.axe-twist";
  const AXE_RAKE = "warrior.axe-rake";
  const AGONIZING_CHOP = "warrior.agonizing-chop";
  const TRIPLE_CHOP = "warrior.triple-chop";
  const FIERCE_BLOW = "warrior.fierce-blow";
  const OVERBEARING_SMASH = "warrior.overbearing-smash";
  const BELLY_SMASH = "warrior.belly-smash";
  const MAGEHUNTERS_SMASH = "warrior.magehunters-smash";
  const ENRAGED_SMASH = "warrior.enraged-smash";
  const SEEKING_BLADE = "warrior.seeking-blade";
  const SILVERWING_SLASH = "warrior.silverwing-slash";
  const QUIVERING_BLADE = "warrior.quivering-blade";
  const STEELFANG_SLASH = "warrior.steelfang-slash";
  const MAGEHUNTER_STRIKE = "warrior.magehunter-strike";
  const BODY_BLOW = "warrior.body-blow";
  const COWARD = "warrior.coward";
  const HEALING_SIGNET = "warrior.healing-signet";
  const EXECUTIONERS_STRIKE = "warrior.executioners-strike";
  const SEVER_ARTERY = "warrior.sever-artery";
  const DISRUPTING_CHOP = "warrior.disrupting-chop";
  const LACERATING_CHOP = "warrior.lacerating-chop";
  const BAR = [
    AXE_TWIST,
    AXE_RAKE,
    AGONIZING_CHOP,
    TRIPLE_CHOP,
    FIERCE_BLOW,
    OVERBEARING_SMASH,
    BELLY_SMASH,
    MAGEHUNTERS_SMASH,
    ENRAGED_SMASH,
    SEEKING_BLADE,
    SILVERWING_SLASH,
    QUIVERING_BLADE,
    STEELFANG_SLASH,
    MAGEHUNTER_STRIKE,
    BODY_BLOW,
    COWARD,
    EXECUTIONERS_STRIKE,
    SEVER_ARTERY,
    DISRUPTING_CHOP,
    LACERATING_CHOP,
  ];
  const SWORD = wielding(WEAPONS.sword, "warrior.swordsmanship");

  /** The weapon each skill swings, for `w` to hold. */
  function weaponFor(skillId: string): ResolvedEquipment {
    const weapon = skill(skillId).attack?.weapon;
    return weapon === "axe" ? AXE : weapon === "hammer" ? HAMMER : SWORD;
  }

  /** `w`, a Warrior at `rank` holding `skillId`'s weapon, with `BAR`, at the origin. */
  function warrior(skillId: string, rank = 12): ParticipantSpec {
    return spec("w", 0, vec2(0, 0), {
      skillBar: BAR,
      attributeRanks: new Map([
        ["warrior.strength", rank],
        ["warrior.axe-mastery", rank],
        ["warrior.hammer-mastery", rank],
        ["warrior.swordsmanship", rank],
      ]),
      equipment: weaponFor(skillId),
    });
  }

  /** `w` with `skillId` in hand and its adrenaline full; `f`, its foe, in reach east unless `more` places it. */
  function match(skillId: string, more: readonly ParticipantSpec[] = [], rank = 12) {
    const participants = [warrior(skillId, rank), ...more];
    if (!more.some((participant) => participant.id === "f")) {
      participants.push(spec("f", 1, vec2(RANGE_MELEE / 2, 0)));
    }
    const sim = new MatchSimulation({ seed: "warrior-staples-3", ruleset: NO_CRIT, participants });
    gainStrikes(get(sim, "w").combatant, 8, 0);
    return sim;
  }

  /** `w` uses `skillId` on `f`, `meanwhile` run before each step: what its skill logged until it landed. */
  function used(sim: MatchSimulation, skillId: string, meanwhile?: () => void): CombatEvent[] {
    sim.setTarget("w", "f");
    expect(sim.requestSkill("w", BAR.indexOf(skillId))?.check).toEqual({ ok: true });
    for (let i = 0; i < 5 * RULES.tickRateHz; i += 1) {
      meanwhile?.();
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

  type FoeState = "still" | "deep-wound" | "weakness" | "cracked-armor" | "knocked-down" | "moving";

  /** What `skillId`, at `rank`, does to `f`, in `state` when it lands. */
  function hit(skillId: string, state: FoeState, rank = 12) {
    const sim = match(skillId, [], rank);
    const foe = get(sim, "f").combatant;
    if (state === "deep-wound" || state === "weakness" || state === "cracked-armor") {
      foe.statuses.apply(state, 1000, "w", NO_RANKS);
    }
    if (state === "knocked-down") {
      foe.knockdownRemaining = 1000;
    }
    if (state === "moving") {
      // Limping away: the warrior catches it up and hits it walking.
      foe.statuses.apply("crippled", 1000, "w", NO_RANKS);
      sim.setInputDirection("f", vec2(1, 0));
    }
    if (skillId !== MAGEHUNTERS_SMASH) {
      // Count the strikes it gains on Magehunter's Smash, from 0.
      get(sim, "w").combatant.adrenaline.set(MAGEHUNTERS_SMASH, 0);
    }
    const events = used(sim, skillId);
    const strikes =
      (get(sim, "w").combatant.adrenaline.get(MAGEHUNTERS_SMASH) ?? 0) / ADRENALINE_PER_STRIKE;
    return { sim, events, damage: damageTo(events, "f"), foe, strikes };
  }

  describe("the Axe riders on a Deep Wound (#1658)", () => {
    it("Axe Twist: +21 and Weakness for 20 s, only on a Deep Wound", () => {
      const [plain] = hit(AXE_TWIST, "still").damage;
      const wounded = hit(AXE_TWIST, "deep-wound");
      expect(wounded.damage).toEqual([(plain ?? 0) + 21]);
      expect(wounded.foe.statuses.get("weakness")?.durationSeconds).toBe(20);
      expect(hit(AXE_TWIST, "still").foe.statuses.has("weakness")).toBe(false);
    });

    it("Axe Rake: +14 and Crippled for 15 s, only on a Deep Wound", () => {
      const [plain] = hit(AXE_RAKE, "still").damage;
      const wounded = hit(AXE_RAKE, "deep-wound");
      expect(wounded.damage).toEqual([(plain ?? 0) + 14]);
      expect(wounded.foe.statuses.get("crippled")?.durationSeconds).toBe(15);
      expect(hit(AXE_RAKE, "still").foe.statuses.has("crippled")).toBe(false);
    });

    it("Agonizing Chop: +17 always, and interrupts a foe with a Deep Wound", () => {
      expect(skill(AGONIZING_CHOP)).toMatchObject({
        attack: { bonusDamage: { scaling: { attributeId: "warrior.axe-mastery", atTwelve: 17 } } },
      });
      /** Whether the chop interrupted `f`'s Healing Signet, cast over and over. */
      const interrupts = (wounded: boolean): boolean => {
        const sim = match(AGONIZING_CHOP, [
          spec("f", 1, vec2(RANGE_MELEE / 2, 0), { skillBar: [HEALING_SIGNET] }),
        ]);
        const foe = get(sim, "f").combatant;
        if (wounded) {
          foe.statuses.apply("deep-wound", 1000, "w", NO_RANKS);
        }
        const events = used(sim, AGONIZING_CHOP, () => {
          if (!foe.cast.isCasting) {
            sim.requestSkill("f", 0);
          }
        });
        return events.some((event) => event.kind === "interrupted");
      };
      expect(interrupts(true)).toBe(true);
      expect(interrupts(false)).toBe(false);
    });
  });

  describe("the Axe cash-ins' events, what their signatures key on (#5525)", () => {
    const applied = (events: readonly CombatEvent[], statusId: string): boolean =>
      events.some(
        (event) =>
          event.kind === "status-applied" && event.targetId === "f" && event.statusId === statusId,
      );
    const kinds = (events: readonly CombatEvent[]): string[] => events.map((event) => event.kind);

    it("Axe Twist and Axe Rake log their condition on a Deep Wound only", () => {
      expect(applied(hit(AXE_TWIST, "deep-wound").events, "weakness")).toBe(true);
      expect(applied(hit(AXE_TWIST, "still").events, "weakness")).toBe(false);
      expect(applied(hit(AXE_RAKE, "deep-wound").events, "crippled")).toBe(true);
      expect(applied(hit(AXE_RAKE, "still").events, "crippled")).toBe(false);
    });

    it("Agonizing Chop logs attack-interrupted on a wounded swinging foe, interrupt-missed on a wounded idle one", () => {
      /** What the chop logged on `f`, wounded or not, swinging at `w` the while or idle. */
      const chop = (wounded: boolean, swinging: boolean): string[] => {
        const sim = match(AGONIZING_CHOP, [
          spec("f", 1, vec2(RANGE_MELEE / 2, 0), { equipment: weaponFor(AGONIZING_CHOP) }),
        ]);
        if (wounded) {
          get(sim, "f").combatant.statuses.apply("deep-wound", 1000, "w", NO_RANKS);
        }
        if (swinging) {
          expect(sim.requestAttack("f", "w")).toEqual({ ok: true });
        }
        return kinds(used(sim, AGONIZING_CHOP));
      };
      expect(chop(true, true)).toContain("attack-interrupted");
      const idle = chop(true, false);
      expect(idle).toContain("interrupt-missed");
      expect(idle).not.toContain("interrupted");
      expect(idle).not.toContain("attack-interrupted");
      const unwounded = chop(false, true);
      expect(unwounded).not.toContain("attack-interrupted");
      expect(unwounded).not.toContain("interrupt-missed");
    });

    it("Disrupting Chop logs interrupted and skill-disabled on a casting foe, interrupt-missed on an idle one (#5538)", () => {
      /** What the chop logged on `f`, casting Healing Signet over and over or idle. */
      const chop = (casting: boolean): string[] => {
        const sim = match(DISRUPTING_CHOP, [
          spec("f", 1, vec2(RANGE_MELEE / 2, 0), { skillBar: [HEALING_SIGNET] }),
        ]);
        const foe = get(sim, "f").combatant;
        return kinds(
          used(sim, DISRUPTING_CHOP, () => {
            if (casting && !foe.cast.isCasting) {
              sim.requestSkill("f", 0);
            }
          }),
        );
      };
      const cast = chop(true);
      expect(cast).toContain("interrupted");
      expect(cast).toContain("skill-disabled");
      const idle = chop(false);
      expect(idle).toContain("interrupt-missed");
      expect(idle).not.toContain("interrupted");
      expect(idle).not.toContain("attack-interrupted");
    });

    it("Lacerating Chop logs Bleeding on a knocked-down foe only", () => {
      expect(applied(hit(LACERATING_CHOP, "knocked-down").events, "bleeding")).toBe(true);
      expect(applied(hit(LACERATING_CHOP, "still").events, "bleeding")).toBe(false);
    });
  });

  describe("Enraged Smash's events, what its signature keys on (#5553)", () => {
    it("logs knocked-down on a moving foe only", () => {
      const knocked = (events: readonly CombatEvent[]): boolean =>
        events.some((event) => event.kind === "knocked-down" && event.targetId === "f");
      expect(knocked(hit(ENRAGED_SMASH, "moving").events)).toBe(true);
      expect(knocked(hit(ENRAGED_SMASH, "still").events)).toBe(false);
    });
  });

  describe('"Coward!": its events, what its signature keys on (#5650)', () => {
    const knocked = (events: readonly CombatEvent[]): boolean =>
      events.some((event) => event.kind === "knocked-down" && event.targetId === "f");

    /** "Coward!" on `f` once it has walked a step east, in `stance` if given. */
    const onRunner = (stance?: StatusId): CombatEvent[] => {
      const sim = match(COWARD);
      const foe = get(sim, "f").combatant;
      foe.statuses.apply("crippled", 1000, "w", NO_RANKS);
      if (stance !== undefined) {
        foe.statuses.apply(stance, 1000, "f", NO_RANKS);
      }
      sim.setInputDirection("f", vec2(1, 0));
      // The shout is instant: let the foe be seen moving first.
      sim.step(DT);
      sim.step(DT);
      return used(sim, COWARD);
    };

    it("logs knocked-down on a moving foe only", () => {
      expect(knocked(onRunner())).toBe(true);
      expect(knocked(hit(COWARD, "still").events)).toBe(false);
      expect(knocked(hit(COWARD, "knocked-down").events)).toBe(false);
    });

    it("logs no knocked-down on a moving foe in Balanced Stance", () => {
      expect(knocked(onRunner("balanced-stance"))).toBe(false);
    });
  });

  describe("Triple Chop (#1658)", () => {
    it("a +34 blow on the target and each foe adjacent to it, not to you", () => {
      expect(skill(TRIPLE_CHOP)).toMatchObject({
        area: { origin: "target", affects: "enemies" },
      });
      // g1 is adjacent to f and 50 from w; g2 is adjacent to neither.
      const sim = match(TRIPLE_CHOP, [
        spec("f", 1, vec2(RANGE_MELEE / 2, 0)),
        spec("g1", 1, vec2(RANGE_MELEE / 2 + 30, 0)),
        spec("g2", 1, vec2(RANGE_MELEE / 2, 70)),
      ]);
      const events = used(sim, TRIPLE_CHOP);
      expect(damageTo(events, "f")).toHaveLength(1);
      expect(damageTo(events, "g1")).toHaveLength(1);
      expect(damageTo(events, "g2")).toEqual([]);
    });

    it("with no foe adjacent to the target, one blow", () => {
      const events = hit(TRIPLE_CHOP, "still").events;
      expect(events.filter((event) => event.kind === "damage")).toHaveLength(1);
    });
  });

  describe("the Hammer attacks (#1658)", () => {
    it("Fierce Blow: Deep Wound for 7 s on a Weakened foe only", () => {
      expect(hit(FIERCE_BLOW, "weakness").foe.statuses.get("deep-wound")?.durationSeconds).toBe(7);
      expect(hit(FIERCE_BLOW, "still").foe.statuses.has("deep-wound")).toBe(false);
    });

    it("Fierce Blow then Axe Twist: the Deep Wound it left lets the Twist weaken", () => {
      // x, an axe Warrior beside w, twists.
      const sim = match(FIERCE_BLOW, [
        spec("f", 1, vec2(RANGE_MELEE / 2, 0)),
        { ...warrior(AXE_TWIST), id: "x", spawn: vec2(RANGE_MELEE, 0) },
      ]);
      const foe = get(sim, "f").combatant;
      foe.statuses.apply("weakness", 3, "w", NO_RANKS);
      used(sim, FIERCE_BLOW);
      expect(foe.statuses.get("deep-wound")?.durationSeconds).toBe(7);
      gainStrikes(get(sim, "x").combatant, 5, 0);
      sim.setTarget("x", "f");
      expect(sim.requestSkill("x", BAR.indexOf(AXE_TWIST))?.check).toEqual({ ok: true });
      for (let i = 0; i < 3 * RULES.tickRateHz; i += 1) {
        sim.step(DT);
      }
      expect(foe.statuses.get("weakness")?.durationSeconds).toBe(20);
    });

    it("Overbearing Smash: Dazed for 7 s on a knocked-down foe only", () => {
      expect(
        hit(OVERBEARING_SMASH, "knocked-down").foe.statuses.get("dazed")?.durationSeconds,
      ).toBe(7);
      expect(hit(OVERBEARING_SMASH, "still").foe.statuses.has("dazed")).toBe(false);
    });

    it("Belly Smash on a knocked-down foe blinds the foes adjacent to it, not it", () => {
      const foes = [
        spec("f", 1, vec2(RANGE_MELEE / 2, 0)),
        spec("g1", 1, vec2(RANGE_MELEE / 2, 30)),
        spec("g2", 1, vec2(RANGE_MELEE / 2, -30)),
      ];
      const blinded = (knockedDown: boolean): string[] => {
        const sim = match(BELLY_SMASH, foes);
        if (knockedDown) {
          get(sim, "f").combatant.knockdownRemaining = 1000;
        }
        used(sim, BELLY_SMASH);
        return ["f", "g1", "g2"].filter((id) => get(sim, id).combatant.statuses.has("blind"));
      };
      expect(blinded(true)).toEqual(["g1", "g2"]);
      expect(blinded(false)).toEqual([]);
      const sim = match(BELLY_SMASH, foes);
      get(sim, "f").combatant.knockdownRemaining = 1000;
      used(sim, BELLY_SMASH);
      expect(get(sim, "g1").combatant.statuses.get("blind")?.durationSeconds).toBe(6);
    });

    it("Magehunter's Smash knocks down; a block stops it unless the foe is enchanted", () => {
      expect(hit(MAGEHUNTERS_SMASH, "still").foe.knockdownRemaining).toBeGreaterThan(0);
      const blocked = (enchanted: boolean): boolean => {
        const sim = match(MAGEHUNTERS_SMASH);
        const foe = get(sim, "f").combatant;
        foe.statuses.apply("shield-bash", 10, "f", NO_RANKS);
        if (enchanted) {
          foe.statuses.apply("armor-boost", 10, "f", NO_RANKS);
        }
        return used(sim, MAGEHUNTERS_SMASH).some((event) => event.kind === "attack-blocked");
      };
      expect(blocked(false)).toBe(true);
      expect(blocked(true)).toBe(false);
    });

    it("Enraged Smash: 3 strikes on a hit; on a moving foe +34 and a knockdown too", () => {
      const still = hit(ENRAGED_SMASH, "still");
      // Seeking Blade, an energy blow too, gains only what any hit does.
      expect(still.strikes).toBe(hit(SEEKING_BLADE, "still").strikes + 3);
      expect(still.foe.knockdownRemaining).toBe(0);
      // A chase lands it later, on another roll: the +34 is read off the rule.
      expect(skill(ENRAGED_SMASH).attack?.conditionalBonus).toEqual({
        condition: { kind: "target-moving" },
        amount: { scaling: { attributeId: "warrior.hammer-mastery", atZero: 10, atTwelve: 34 } },
      });
      const moving = hit(ENRAGED_SMASH, "moving");
      expect(moving.damage).toHaveLength(1);
      expect(moving.foe.knockdownRemaining).toBeGreaterThan(0);
    });
  });

  describe("Fierce Blow's events, what its signature keys on (#5573)", () => {
    const applied = (events: readonly CombatEvent[]): string[] =>
      events.flatMap((event) =>
        event.kind === "status-applied" && event.targetId === "f" ? [event.statusId] : [],
      );

    it("logs Deep Wound on a Weak foe only, and no Weakness", () => {
      expect(applied(hit(FIERCE_BLOW, "weakness").events)).toEqual(["deep-wound"]);
      expect(applied(hit(FIERCE_BLOW, "still").events)).toEqual([]);
    });
  });

  describe("the knocked-down smashes' events, what their signatures key on (#5574)", () => {
    /** Each status-applied event's `[targetId, statusId]`. */
    const applied = (events: readonly CombatEvent[]): [string, string][] =>
      events.flatMap((event) =>
        event.kind === "status-applied"
          ? [[event.targetId, event.statusId] as [string, string]]
          : [],
      );

    it("Overbearing Smash logs Dazed on a knocked-down foe only", () => {
      expect(applied(hit(OVERBEARING_SMASH, "knocked-down").events)).toEqual([["f", "dazed"]]);
      expect(applied(hit(OVERBEARING_SMASH, "still").events)).toEqual([]);
    });

    it("Belly Smash on a knocked-down foe logs Blind on each foe adjacent to it, not on it", () => {
      const foes = [
        spec("f", 1, vec2(RANGE_MELEE / 2, 0)),
        spec("g1", 1, vec2(RANGE_MELEE / 2, 30)),
        spec("g2", 1, vec2(RANGE_MELEE / 2, -30)),
      ];
      const logged = (knockedDown: boolean): [string, string][] => {
        const sim = match(BELLY_SMASH, foes);
        if (knockedDown) {
          get(sim, "f").combatant.knockdownRemaining = 1000;
        }
        return applied(used(sim, BELLY_SMASH));
      };
      expect(logged(true).sort()).toEqual([
        ["g1", "blind"],
        ["g2", "blind"],
      ]);
      expect(logged(false)).toEqual([]);
    });
  });

  describe("the Sword attacks (#1658)", () => {
    it("Seeking Blade blocked: 16 damage and Bleeding for 25 s, and it recharges as ever", () => {
      const sim = match(SEEKING_BLADE);
      const foe = get(sim, "f").combatant;
      foe.statuses.apply("shield-bash", 10, "f", NO_RANKS);
      const events = used(sim, SEEKING_BLADE);
      expect(events.some((event) => event.kind === "attack-blocked")).toBe(true);
      expect(damageTo(events, "f")).toEqual([16]);
      expect(foe.statuses.get("bleeding")?.durationSeconds).toBe(25);
      const left = get(sim, "w").combatant.cast.rechargeRemaining.get(SEEKING_BLADE) ?? 0;
      expect(left).toBeGreaterThan(3);
      expect(left).toBeLessThanOrEqual(4);
    });

    it("Seeking Blade landing: no Bleeding", () => {
      expect(hit(SEEKING_BLADE, "still").foe.statuses.has("bleeding")).toBe(false);
    });

    it("Seeking Blade logs what the renderer reads (#5588): blocked, the block, the damage and the Bleeding; landing, no Bleeding", () => {
      const sim = match(SEEKING_BLADE);
      get(sim, "f").combatant.statuses.apply("shield-bash", 10, "f", NO_RANKS);
      const blocked = used(sim, SEEKING_BLADE);
      const kinds = blocked.map((event) => event.kind);
      expect(kinds).toContain("attack-blocked");
      expect(kinds.indexOf("attack-blocked")).toBeLessThan(kinds.indexOf("damage"));
      expect(damageTo(blocked, "f")).toHaveLength(1);
      expect(
        blocked.filter(
          (event) =>
            event.kind === "status-applied" &&
            event.targetId === "f" &&
            event.statusId === "bleeding",
        ),
      ).toHaveLength(1);
      const landed = hit(SEEKING_BLADE, "still").events;
      expect(landed.some((event) => event.kind === "attack-blocked")).toBe(false);
      expect(landed.some((event) => event.kind === "status-applied")).toBe(false);
    });

    it("Silverwing Slash: a +32 sword blow", () => {
      expect(skill(SILVERWING_SLASH)).toMatchObject({
        attack: {
          weapon: "sword",
          bonusDamage: { scaling: { attributeId: "warrior.swordsmanship", atTwelve: 32.2 } },
        },
        effects: [],
      });
    });

    it("Silverwing Slash logs one damage on a hit and no status, what its signature keys on (#5592)", () => {
      const { events, damage } = hit(SILVERWING_SLASH, "still");
      expect(damage).toHaveLength(1);
      expect(events.filter((event) => event.kind === "damage")).toHaveLength(1);
      expect(events.some((event) => event.kind === "status-applied")).toBe(false);
    });

    it("Quivering Blade: Dazed for 10 s on a moving foe only", () => {
      expect(hit(QUIVERING_BLADE, "moving").foe.statuses.get("dazed")?.durationSeconds).toBe(10);
      expect(hit(QUIVERING_BLADE, "still").foe.statuses.has("dazed")).toBe(false);
    });

    it("Quivering Blade logs Dazed on a moving foe only, what its signature keys on (#5589)", () => {
      const dazed = (events: readonly CombatEvent[]): boolean =>
        events.some(
          (event) =>
            event.kind === "status-applied" && event.targetId === "f" && event.statusId === "dazed",
        );
      expect(dazed(hit(QUIVERING_BLADE, "moving").events)).toBe(true);
      expect(dazed(hit(QUIVERING_BLADE, "still").events)).toBe(false);
    });

    it("Steelfang Slash: 1...5 strikes back by Swordsmanship, on a knocked-down foe only (#4209)", () => {
      const back = (rank: number) =>
        hit(STEELFANG_SLASH, "knocked-down", rank).strikes -
        hit(STEELFANG_SLASH, "still", rank).strikes;
      // Whole strikes, rounded (#2143): 1, 2.6 and 4.2 at ranks 0, 6 and 12.
      expect(back(0)).toBe(1);
      expect(back(6)).toBe(3);
      expect(back(12)).toBe(4);
    });
  });

  describe("the Strength attacks (#1658)", () => {
    it("Magehunter Strike: a melee blow a block stops unless the foe is enchanted", () => {
      expect(skill(MAGEHUNTER_STRIKE)).toMatchObject({
        attack: { weapon: "melee", unblockable: { kind: "target-has", category: "enchantment" } },
      });
    });

    it("Body Blow: Deep Wound for 12 s on Cracked Armor only", () => {
      expect(hit(BODY_BLOW, "cracked-armor").foe.statuses.get("deep-wound")?.durationSeconds).toBe(
        12,
      );
      expect(hit(BODY_BLOW, "still").foe.statuses.has("deep-wound")).toBe(false);
    });
  });

  describe('"Coward!" (#1658)', () => {
    /** `f`, walking or standing, after `w` shouts at it. */
    function shouted(moving: boolean) {
      const sim = match(COWARD, [spec("f", 1, vec2(300, 0))]);
      if (moving) {
        sim.setInputDirection("f", vec2(0, 1));
        sim.step(DT);
      }
      const w = get(sim, "w").combatant;
      sim.setTarget("w", "f");
      expect(sim.requestSkill("w", BAR.indexOf(COWARD))?.check).toEqual({ ok: true });
      sim.step(DT);
      return { foe: get(sim, "f").combatant, w };
    }

    it("knocks a moving foe down", () => {
      expect(shouted(true).foe.knockdownRemaining).toBeGreaterThan(0);
    });

    it("on a foe standing still, the adrenaline is spent and nothing happens", () => {
      const { foe, w } = shouted(false);
      expect(foe.knockdownRemaining).toBe(0);
      expect(w.adrenaline.get(COWARD) ?? 0).toBe(0);
    });
  });

  describe("the texts (#1658)", () => {
    const ranks = warrior(AXE_TWIST).attributeRanks;
    const text = (id: string): string[] =>
      describeSkill(skill(id), ranks, EN_WORDS, EN_NAMES).effects.map((effect) => effect.text);

    it("say what the riders do", () => {
      expect(text(AXE_TWIST)).toEqual([
        "If target has Deep Wound: +21 damage",
        "If target has Deep Wound: applies Weakness for 20s (−66% weapon damage, −1 to all attributes)",
      ]);
      expect(text(BELLY_SMASH)).toEqual([
        "If target is knocked down: adjacent foes suffer Blind for 6s (90% of attacks miss)",
      ]);
      expect(text(ENRAGED_SMASH)).toEqual([
        "If target is moving: +34 damage",
        "Gain 3 strikes of adrenaline",
        "If target is moving: knocks down for 2s",
      ]);
      expect(text(SEEKING_BLADE)).toEqual([
        "+16 damage",
        "If blocked: deals 16 damage",
        "If blocked: applies Bleeding for 25s (−3 Health degeneration)",
      ]);
      expect(text(COWARD)).toEqual(["If target is moving: knocks down for 2s"]);
    });
  });

  describe("the GW1 audit numbers (#4209)", () => {
    it("Executioner's Strike: +15...45, so +39 at Axe Mastery 12", () => {
      const strike = skill(EXECUTIONERS_STRIKE);
      const bonus = strike.attack?.bonusDamage;
      expect(bonus).toBeDefined();
      if (bonus !== undefined) {
        const at = (rank: number) =>
          resolveMagnitude(bonus, outsideMatch(new Map([["warrior.axe-mastery", rank]])));
        expect([at(0), at(12)]).toEqual([15, 39]);
      }
    });

    it("Disrupting Chop has no recharge: it is ready as soon as they are back", () => {
      const sim = match(DISRUPTING_CHOP);
      used(sim, DISRUPTING_CHOP);
      const w = get(sim, "w").combatant;
      expect(w.cast.rechargeRemaining.get(DISRUPTING_CHOP) ?? 0).toBe(0);
      gainStrikes(w, 5, 0);
      expect(sim.requestSkill("w", BAR.indexOf(DISRUPTING_CHOP))?.check).toEqual({ ok: true });
    });
  });
});
