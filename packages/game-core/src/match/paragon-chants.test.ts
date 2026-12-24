import { describe, expect, it } from "vitest";

import { WEAPONS } from "../equipment/weapons.js";
import { createRng } from "../rng.js";
import { ADRENALINE_PER_STRIKE, MINIMAL_GW_INSPIRED_PVP_V1 } from "../ruleset.js";
import { gainStrikes } from "../skills/adrenaline.js";
import { EN_NAMES, EN_WORDS } from "../skills/describe-words.js";
import { describeStatus } from "../skills/describe.js";
import { applyEffects } from "../skills/effects.js";
import { NO_RANKS, type StatusId, StatusSet } from "../skills/status.js";
import { DT, participantOf as get, skill, specWith, stepFor, wielding } from "../skills/testing.js";
import { vec2 } from "../vec2.js";
import type { CombatLogEntry } from "./combat-log.js";
import { MatchSimulation } from "./simulation.js";

/** Paragon chants: each slice's chants in its own block. */

const RULES = MINIMAL_GW_INSPIRED_PVP_V1;
/** An enchantment, so a spell: 0.75 s to cast, long enough to interrupt. */
const SPELL = "elementalist.armor-of-earth";
const SIGNET = "warrior.dolyak-signet";
const SHOUT = "warrior.for-great-justice";
/** An axe attack skill, instant, 5 Energy. */
const ATTACK = "warrior.swift-chop";
const spec = specWith({ maxHealth: 500 });
/** `id` on "p", from "p", for `seconds`. */
function put(sim: MatchSimulation, id: StatusId, seconds = 10): void {
  get(sim, "p").combatant.statuses.apply(id, seconds, "p", NO_RANKS);
}

function has(sim: MatchSimulation, id: StatusId, on = "p"): boolean {
  return get(sim, on).combatant.statuses.has(id);
}

/** The parts of a chant every one of these shares (#1483). */
const CHANT = {
  type: "chant",
  profession: "paragon",
  target: "self",
  area: { origin: "caster", affects: "allies", includesCaster: true },
};

/**
 * Paragon chants (#1483): a chant that holds the bearer's next skill of
 * a kind (`nextSkill`) resolves on the bearer once such a use completes,
 * and ends after its count; three more ride the next attack skill.
 */
describe("Paragon chants (#1483)", () => {
  /** An adrenaline skill on the bar, whose pool shows the strikes gained. */
  const ADRENAL = "warrior.backbreaker";

  /**
   * "p", a rank-12 paragon with an axe and `bar`, and a foe "f" beside it
   * with `foeBar`, far more Health and no armour to speak of.
   */
  function match(bar: readonly string[], foeBar: readonly string[] = []): MatchSimulation {
    return new MatchSimulation({
      seed: "paragon-chants-2",
      participants: [
        spec("p", 0, vec2(0, 0), {
          skillBar: [...bar],
          equipment: wielding(WEAPONS.axe, "warrior.axe-mastery"),
          attributeRanks: new Map([
            ["warrior.axe-mastery", 12],
            ["paragon.command", 12],
            ["paragon.leadership", 12],
            ["paragon.motivation", 12],
          ]),
          maxEnergy: 100,
        }),
        spec("f", 1, vec2(30, 0), { skillBar: [...foeBar], maxHealth: 1e6, maxEnergy: 100 }),
      ],
    });
  }

  /** "p" with `energy` of its 100, room for a gain to show. */
  function spent(sim: MatchSimulation, energy = 20): void {
    get(sim, "p").combatant.energy = energy;
  }

  /** "p" uses its skill in `slot` on the foe, and finishes it: the log meanwhile. */
  function use(sim: MatchSimulation, slot: number): CombatLogEntry[] {
    sim.setTarget("p", "f");
    expect(sim.requestSkill("p", slot)?.check).toEqual({ ok: true });
    return stepFor(sim, 1.5);
  }

  /** The events `skillId`'s chant logged on its bearer. */
  function answered(log: readonly CombatLogEntry[], skillId: string) {
    return log
      .filter((entry) => entry.skillId === skillId && entry.sourceId === "p")
      .flatMap(({ events }) => events);
  }

  describe("StatusSet.useNextSkill (#1483)", () => {
    it("answers each kind, counts down and ends at 0", () => {
      const kinds: [StatusId, string, string][] = [
        ["zealous-anthem", ATTACK, SPELL],
        ["aria-of-zeal", SPELL, SIGNET],
        ["lyric-of-zeal", SIGNET, SHOUT],
        ["chorus-of-restoration", "paragon.incoming", ATTACK],
        ["chorus-of-restoration", "paragon.anthem-of-flame", SIGNET],
      ];
      for (const [id, yes, no] of kinds) {
        const set = new StatusSet("fleshy");
        set.apply(id, 10, "p", NO_RANKS);
        expect(set.useNextSkill(skill(no), new Set()).answered, `${id} ${no}`).toEqual([]);
        expect(set.useNextSkill(skill(yes), new Set()).ended, `${id} ${yes}`).toEqual([id]);
        expect(set.has(id)).toBe(false);
      }
    });

    it("with a count of 5 answers any five skills, then ends", () => {
      const set = new StatusSet("fleshy");
      set.apply("song-of-purification", 20, "p", NO_RANKS);
      for (const id of [SPELL, SIGNET, SHOUT, ATTACK]) {
        expect(set.useNextSkill(skill(id), new Set()).ended).toEqual([]);
      }
      expect(set.get("song-of-purification")?.skillsLeft).toBe(1);
      expect(set.useNextSkill(skill(SPELL), new Set()).ended).toEqual(["song-of-purification"]);
    });

    it("leaves one the skill put on its own user", () => {
      const set = new StatusSet("fleshy");
      set.apply("chorus-of-restoration", 10, "p", NO_RANKS);
      const spared = new Set<StatusId>(["chorus-of-restoration"]);
      expect(set.useNextSkill(skill("paragon.chorus-of-restoration"), spared).answered).toEqual([]);
      expect(set.get("chorus-of-restoration")?.skillsLeft).toBe(1);
    });
  });

  describe("a next-skill chant in a match (#1483)", () => {
    it("resolves on its bearer once a matching use completes, and ends", () => {
      const sim = match([SIGNET, SPELL]);
      put(sim, "aria-of-zeal");
      spent(sim);
      expect(answered(use(sim, 0), "paragon.aria-of-zeal")).toEqual([]);
      expect(has(sim, "aria-of-zeal")).toBe(true);
      expect(answered(use(sim, 1), "paragon.aria-of-zeal")).toEqual([
        { kind: "energy-gain", targetId: "p", amount: 5 },
        { kind: "status-expired", targetId: "p", statusId: "aria-of-zeal" },
      ]);
      expect(has(sim, "aria-of-zeal")).toBe(false);
    });

    it("answers no interrupted spell, and stays for the next one", () => {
      const sim = match([SPELL]);
      put(sim, "aria-of-zeal");
      sim.setTarget("p", "f");
      sim.requestSkill("p", 0);
      const log = [...sim.step(DT).log];
      const paragon = get(sim, "p").combatant;
      expect(paragon.cast.isCasting).toBe(true);
      applyEffects([{ kind: "interrupt" }], {
        surroundings: new Map(),
        caster: get(sim, "f").combatant,
        target: paragon,
        rng: createRng(1483),
        rules: RULES.combat,
      });
      log.push(...stepFor(sim, 1.5));
      expect(answered(log, "paragon.aria-of-zeal")).toEqual([]);
      expect(has(sim, "aria-of-zeal")).toBe(true);
    });

    it("answers no weapon swing", () => {
      const sim = match([]);
      put(sim, "zealous-anthem");
      expect(sim.requestAttack("p", "f")?.ok).toBe(true);
      const log = stepFor(sim, 3);
      expect(log.some((entry) => entry.cause === "weapon" && entry.sourceId === "p")).toBe(true);
      expect(has(sim, "zealous-anthem")).toBe(true);
    });

    it("two that answer the same spell both fire", () => {
      const sim = match([SPELL]);
      put(sim, "aria-of-zeal");
      spent(sim);
      put(sim, "aria-of-restoration");
      get(sim, "p").combatant.health = 100;
      const log = use(sim, 0);
      expect(answered(log, "paragon.aria-of-zeal")[0]).toMatchObject({ kind: "energy-gain" });
      expect(answered(log, "paragon.aria-of-restoration")[0]).toMatchObject({ kind: "heal" });
    });

    it("Chorus of Restoration does not answer its own cast: the next shout heals", () => {
      const sim = match(["paragon.chorus-of-restoration", SHOUT]);
      const paragon = get(sim, "p").combatant;
      gainStrikes(paragon, 4, 0);
      paragon.health = 100;
      const cast = use(sim, 0);
      const heals = answered(cast, "paragon.chorus-of-restoration").filter(
        ({ kind }) => kind === "heal",
      );
      expect(heals).toEqual([]);
      expect(has(sim, "chorus-of-restoration")).toBe(true);
      expect(answered(use(sim, 1), "paragon.chorus-of-restoration")[0]).toEqual({
        kind: "heal",
        targetId: "p",
        amount: 78,
      });
    });

    it("Song of Purification uses a count on a skill even with no condition to remove", () => {
      const sim = match([SIGNET, SHOUT]);
      put(sim, "song-of-purification", 20);
      get(sim, "p").combatant.statuses.apply("bleeding", 20, "f", NO_RANKS);
      use(sim, 0);
      expect(has(sim, "bleeding")).toBe(false);
      use(sim, 1);
      expect(get(sim, "p").combatant.statuses.get("song-of-purification")?.skillsLeft).toBe(3);
    });

    it("each says what it does", () => {
      expect(describeStatus("aria-of-zeal", new Map(), EN_WORDS, EN_NAMES)).toBe(
        "with your next spell: gain 5 energy",
      );
      expect(describeStatus("song-of-purification", new Map(), EN_WORDS, EN_NAMES)).toBe(
        "with your next 5 skills: removes 1 condition",
      );
    });
  });

  describe("the twelve chants (#1483)", () => {
    it("Zealous Anthem: 7 Energy with the next attack skill", () => {
      expect(skill("paragon.zealous-anthem")).toMatchObject({
        ...CHANT,
        effects: [
          { kind: "apply-status", statusId: "zealous-anthem", durationSeconds: { flat: 10 } },
        ],
      });
      const sim = match([ATTACK]);
      put(sim, "zealous-anthem");
      spent(sim);
      expect(answered(use(sim, 0), "paragon.zealous-anthem")[0]).toEqual({
        kind: "energy-gain",
        targetId: "p",
        amount: 7,
      });
    });

    it("Aria of Zeal: 5 Energy with the next spell", () => {
      expect(skill("paragon.aria-of-zeal")).toMatchObject({
        ...CHANT,
        effects: [
          { kind: "apply-status", statusId: "aria-of-zeal", durationSeconds: { flat: 10 } },
        ],
      });
    });

    it("Lyric of Zeal: 7 Energy with the next signet", () => {
      expect(skill("paragon.lyric-of-zeal")).toMatchObject({
        ...CHANT,
        effects: [
          { kind: "apply-status", statusId: "lyric-of-zeal", durationSeconds: { flat: 10 } },
        ],
      });
      const sim = match([SIGNET]);
      put(sim, "lyric-of-zeal");
      spent(sim);
      expect(answered(use(sim, 0), "paragon.lyric-of-zeal")[0]).toEqual({
        kind: "energy-gain",
        targetId: "p",
        amount: 7,
      });
    });

    it("Aria of Restoration: a 78 heal with the next spell", () => {
      expect(skill("paragon.aria-of-restoration")).toMatchObject({
        ...CHANT,
        effects: [
          { kind: "apply-status", statusId: "aria-of-restoration", durationSeconds: { flat: 10 } },
        ],
      });
      const sim = match([SPELL]);
      put(sim, "aria-of-restoration");
      get(sim, "p").combatant.health = 100;
      expect(answered(use(sim, 0), "paragon.aria-of-restoration")[0]).toEqual({
        kind: "heal",
        targetId: "p",
        amount: 78,
      });
    });

    it("Chorus of Restoration: a 78 heal with the next shout or chant", () => {
      expect(skill("paragon.chorus-of-restoration")).toMatchObject({
        ...CHANT,
        effects: [
          {
            kind: "apply-status",
            statusId: "chorus-of-restoration",
            durationSeconds: { flat: 10 },
          },
        ],
      });
    });

    it("Lyric of Purification: a condition lost with the next signet, for 17 s", () => {
      expect(skill("paragon.lyric-of-purification")).toMatchObject({
        ...CHANT,
        effects: [
          {
            kind: "apply-status",
            statusId: "lyric-of-purification",
            durationSeconds: {
              scaling: { attributeId: "paragon.motivation", atZero: 5, atTwelve: 17 },
            },
          },
        ],
      });
      const sim = match([SIGNET]);
      put(sim, "lyric-of-purification");
      get(sim, "p").combatant.statuses.apply("poison", 20, "f", NO_RANKS);
      use(sim, 0);
      expect(has(sim, "poison")).toBe(false);
    });

    it("Song of Purification, elite: a condition lost with each of the next 5 skills", () => {
      expect(skill("paragon.song-of-purification")).toMatchObject({
        ...CHANT,
        effects: [
          { kind: "apply-status", statusId: "song-of-purification", durationSeconds: { flat: 20 } },
        ],
      });
    });

    it("Hexbreaker Aria: a hex lost with the next spell", () => {
      expect(skill("paragon.hexbreaker-aria")).toMatchObject({
        ...CHANT,
        effects: [
          { kind: "apply-status", statusId: "hexbreaker-aria", durationSeconds: { flat: 10 } },
        ],
      });
      const sim = match([SPELL]);
      put(sim, "hexbreaker-aria");
      get(sim, "p").combatant.statuses.apply("empathy", 20, "f", NO_RANKS);
      use(sim, 0);
      expect(has(sim, "empathy")).toBe(false);
    });

    it("Anthem of Fury, elite: 4 strikes of adrenaline with the next attack skill", () => {
      expect(skill("paragon.anthem-of-fury")).toMatchObject({
        ...CHANT,
        effects: [
          { kind: "apply-status", statusId: "anthem-of-fury", durationSeconds: { flat: 10 } },
        ],
      });
      // Chanted on "p" by `from`: "f" has no Leadership, "p" 12.
      const pool = (from: "p" | "f" | undefined): number => {
        const sim = match([ATTACK, ADRENAL]);
        if (from !== undefined) {
          applyEffects(skill("paragon.anthem-of-fury").effects, {
            surroundings: new Map(),
            caster: get(sim, from).combatant,
            target: get(sim, "p").combatant,
            rng: createRng(1483),
            rules: RULES.combat,
          });
        }
        use(sim, 0);
        return get(sim, "p").combatant.adrenaline.get(ADRENAL) ?? 0;
      };
      expect(pool("p") - pool(undefined)).toBe(4 * ADRENALINE_PER_STRIKE);
      // The chanter's Leadership, not the bearer's (#2143): 2 at rank 0.
      expect(pool("f") - pool(undefined)).toBe(2 * ADRENALINE_PER_STRIKE);
    });

    it("Anthem of Weariness: the next attack skill weakens for 13 s", () => {
      expect(skill("paragon.anthem-of-weariness")).toMatchObject({
        ...CHANT,
        effects: [
          { kind: "apply-status", statusId: "anthem-of-weariness", durationSeconds: { flat: 8 } },
        ],
      });
      const sim = match([ATTACK]);
      put(sim, "anthem-of-weariness");
      use(sim, 0);
      expect(get(sim, "f").combatant.statuses.get("weakness")?.durationSeconds).toBe(13);
      expect(has(sim, "anthem-of-weariness")).toBe(false);
    });

    it("Crippling Anthem, elite: the next attack skill cripples for 13 s", () => {
      expect(skill("paragon.crippling-anthem")).toMatchObject({
        ...CHANT,
        effects: [
          { kind: "apply-status", statusId: "crippling-anthem", durationSeconds: { flat: 10 } },
        ],
      });
      const sim = match([ATTACK]);
      put(sim, "crippling-anthem");
      use(sim, 0);
      expect(get(sim, "f").combatant.statuses.get("crippled")?.durationSeconds).toBe(13);
    });

    it("Anthem of Disruption (PvP): the next attack skill interrupts, for 8 s", () => {
      expect(skill("paragon.anthem-of-disruption")).toMatchObject({
        ...CHANT,
        effects: [
          {
            kind: "apply-status",
            statusId: "anthem-of-disruption",
            durationSeconds: {
              scaling: { attributeId: "paragon.command", atZero: 1, atTwelve: 8.2 },
            },
          },
        ],
      });
      const sim = match([ATTACK], ["warrior.healing-signet"]);
      put(sim, "anthem-of-disruption");
      sim.setTarget("f", "f");
      expect(sim.requestSkill("f", 0)?.check).toEqual({ ok: true });
      sim.step(DT);
      expect(get(sim, "f").combatant.cast.isCasting).toBe(true);
      const log = use(sim, 0);
      expect(log.some(({ events }) => events.some(({ kind }) => kind === "interrupted"))).toBe(
        true,
      );
    });
  });
});

/**
 * Paragon chants (#1505): a chant that holds how the bearer's next skill
 * of a kind goes (`nextSkillRule`) is spent as that skill starts: it
 * cannot be interrupted, cannot be blocked, or costs less. Anthem of
 * Envy's bonus is in the next attack skill's blow (`nextAttackSkillBonus`).
 */
describe("Paragon chants (#1505)", () => {
  /** A chant with a 1 s activation, 10 Energy. */
  const CHANT_10 = "paragon.zealous-anthem";

  /** "p", a rank-12 paragon with an axe and `bar`, and a foe "f" beside it with far more Health. */
  function match(bar: readonly string[]): MatchSimulation {
    return new MatchSimulation({
      seed: "paragon-chants-3",
      participants: [
        spec("p", 0, vec2(0, 0), {
          skillBar: [...bar],
          equipment: wielding(WEAPONS.axe, "warrior.axe-mastery"),
          attributeRanks: new Map([
            ["warrior.axe-mastery", 12],
            ["paragon.command", 12],
            ["paragon.motivation", 12],
          ]),
          maxEnergy: 100,
        }),
        spec("f", 1, vec2(30, 0), { maxHealth: 1e6, maxEnergy: 100 }),
      ],
    });
  }

  /** "p" starts its skill in `slot` on the foe, one tick in. */
  function start(sim: MatchSimulation, slot: number): CombatLogEntry[] {
    sim.setTarget("p", "f");
    expect(sim.requestSkill("p", slot)?.check).toEqual({ ok: true });
    return [...sim.step(DT).log];
  }

  /** "p" uses its skill in `slot` on the foe, and finishes it: the log meanwhile. */
  function use(sim: MatchSimulation, slot: number): CombatLogEntry[] {
    return [...start(sim, slot), ...stepFor(sim, 1.5)];
  }

  /** The foe interrupts "p" and deals it 30 damage, in one skill. */
  function interruptAndHit(sim: MatchSimulation) {
    return applyEffects(
      [
        { kind: "interrupt" },
        { kind: "damage", amount: { flat: 30 }, type: "typeless", armorPenetration: 0 },
      ],
      {
        surroundings: new Map(),
        caster: get(sim, "f").combatant,
        target: get(sim, "p").combatant,
        rng: createRng(1505),
        rules: RULES.combat,
      },
    );
  }

  describe("nextSkillRule (#1505)", () => {
    it("is spent as the skill starts, and the cast cannot be interrupted; the rest lands", () => {
      const sim = match([SPELL]);
      put(sim, "song-of-concentration");
      const log = start(sim, 0);
      const paragon = get(sim, "p").combatant;
      expect(paragon.cast.isCasting).toBe(true);
      expect(has(sim, "song-of-concentration")).toBe(false);
      expect(
        log.some(
          (entry) =>
            entry.skillId === "paragon.song-of-concentration" &&
            entry.events.some(({ kind }) => kind === "status-expired"),
        ),
      ).toBe(true);
      const health = paragon.health;
      const events = interruptAndHit(sim);
      expect(events.some(({ kind }) => kind === "interrupted")).toBe(false);
      expect(paragon.health).toBe(health - 30);
      expect(paragon.cast.activeCast?.skillId).toBe(SPELL);
      stepFor(sim, 1.5);
      expect(has(sim, "armor-boost")).toBe(true);
    });

    it("a 0-cost signet spends Song of Concentration: the next spell is interruptible again", () => {
      const sim = match([SIGNET, SPELL]);
      put(sim, "song-of-concentration");
      use(sim, 0);
      expect(has(sim, "song-of-concentration")).toBe(false);
      start(sim, 1);
      expect(interruptAndHit(sim).some(({ kind }) => kind === "interrupted")).toBe(true);
    });

    it("an interrupted skill still spent it, and paid the lower cost", () => {
      const sim = match([CHANT_10]);
      put(sim, "energizing-chorus");
      const paragon = get(sim, "p").combatant;
      const energy = paragon.energy;
      start(sim, 0);
      expect(paragon.energy).toBe(energy - 4);
      expect(interruptAndHit(sim).some(({ kind }) => kind === "interrupted")).toBe(true);
      expect(has(sim, "energizing-chorus")).toBe(false);
    });

    it("the discount floors at 0", () => {
      const sim = match([SHOUT]);
      put(sim, "energizing-chorus");
      const paragon = get(sim, "p").combatant;
      paragon.energy = 20;
      use(sim, 0);
      expect(paragon.energy).toBe(20);
      expect(has(sim, "energizing-chorus")).toBe(false);
    });

    it("an adrenaline chant pays its strikes in full, and still spends it", () => {
      const sim = match(["paragon.anthem-of-guidance"]);
      put(sim, "energizing-chorus");
      const paragon = get(sim, "p").combatant;
      gainStrikes(paragon, 2, 0);
      const energy = paragon.energy;
      use(sim, 0);
      expect(paragon.adrenaline.get("paragon.anthem-of-guidance") ?? 0).toBe(0);
      expect(paragon.energy).toBe(energy);
      expect(has(sim, "energizing-chorus")).toBe(false);
    });

    it("Energizing Chorus is not spent by the chant that put it on its chanter", () => {
      const sim = match(["paragon.energizing-chorus"]);
      gainStrikes(get(sim, "p").combatant, 3, 0);
      use(sim, 0);
      expect(has(sim, "energizing-chorus")).toBe(true);
    });

    it("a kind that does not answer leaves it: a spell keeps Anthem of Guidance", () => {
      const sim = match([SPELL]);
      put(sim, "anthem-of-guidance");
      use(sim, 0);
      expect(has(sim, "anthem-of-guidance")).toBe(true);
    });

    it("Anthem of Guidance: the attack skill's blows land through Bonetti's Defense", () => {
      /** Ten Swift Chops at a foe in a 75% block stance: how many were blocked. */
      function blocked(guided: boolean): number {
        const sim = match([ATTACK]);
        let count = 0;
        for (let chop = 0; chop < 10; chop += 1) {
          get(sim, "f").combatant.statuses.apply("bonettis-defense", 60, "f", NO_RANKS);
          if (guided) {
            put(sim, "anthem-of-guidance");
          }
          const log = use(sim, 0);
          count += log
            .filter((entry) => entry.skillId === ATTACK)
            .flatMap(({ events }) => events)
            .filter(({ kind }) => kind === "attack-blocked").length;
          expect(has(sim, "anthem-of-guidance")).toBe(false);
          stepFor(sim, 4);
        }
        return count;
      }
      expect(blocked(false)).toBeGreaterThan(0);
      expect(blocked(true)).toBe(0);
    });

    it("describes each rule", () => {
      expect(describeStatus("song-of-concentration", new Map(), EN_WORDS, EN_NAMES)).toBe(
        "your next skill cannot be interrupted",
      );
      expect(describeStatus("anthem-of-guidance", new Map(), EN_WORDS, EN_NAMES)).toBe(
        "your next attack skill cannot be blocked",
      );
      expect(describeStatus("energizing-chorus", new Map(), EN_WORDS, EN_NAMES)).toBe(
        "your next shout or chant costs 6 less energy",
      );
      expect(describeStatus("anthem-of-envy", new Map(), EN_WORDS, EN_NAMES)).toContain(
        "+18 damage",
      );
    });
  });

  describe("Anthem of Envy (#1505): +18 in the blow, against a foe above half Health", () => {
    /** The damage "p"'s Swift Chop deals the foe at `fraction` of its Health. */
    function chop(envied: boolean, fraction: number): number {
      const sim = match([ATTACK]);
      const foe = get(sim, "f").combatant;
      foe.health = foe.maxHealth * fraction;
      if (envied) {
        put(sim, "anthem-of-envy");
      }
      const before = foe.health;
      use(sim, 0);
      expect(has(sim, "anthem-of-envy")).toBe(false);
      return before - foe.health;
    }

    it("adds 18, read before the blow lands", () => {
      expect(chop(true, 1) - chop(false, 1)).toBe(18);
      // Just above half: the blow takes it under, and the bonus still counts.
      expect(chop(true, 0.5 + 1e-6) - chop(false, 0.5 + 1e-6)).toBe(18);
    });

    it("adds nothing against a foe at 40%, and is spent all the same", () => {
      expect(chop(true, 0.4)).toBe(chop(false, 0.4));
    });
  });

  describe("the four chants (#1505), numbers from the corpus at rank 12", () => {
    it("Song of Concentration lasts 10 s", () => {
      expect(skill("paragon.song-of-concentration")).toMatchObject({
        ...CHANT,
        effects: [
          {
            kind: "apply-status",
            statusId: "song-of-concentration",
            durationSeconds: { flat: 10 },
          },
        ],
      });
    });

    it("Anthem of Guidance lasts 10 s", () => {
      expect(skill("paragon.anthem-of-guidance")).toMatchObject({
        ...CHANT,
        effects: [
          { kind: "apply-status", statusId: "anthem-of-guidance", durationSeconds: { flat: 10 } },
        ],
      });
    });

    it("Energizing Chorus lasts 10 s", () => {
      expect(skill("paragon.energizing-chorus")).toMatchObject({
        ...CHANT,
        effects: [
          { kind: "apply-status", statusId: "energizing-chorus", durationSeconds: { flat: 10 } },
        ],
      });
    });

    it("Anthem of Envy lasts 10 s", () => {
      expect(skill("paragon.anthem-of-envy")).toMatchObject({
        ...CHANT,
        effects: [
          { kind: "apply-status", statusId: "anthem-of-envy", durationSeconds: { flat: 10 } },
        ],
      });
    });
  });
});
