import { describe, expect, it } from "vitest";

import { AREA_ADJACENT, AREA_IN_THE_AREA, AREA_NEARBY, RANGE_SPELL } from "../distances.js";

import { IMPLEMENTED_SKILLS, getSkill } from "./catalog.js";
import {
  chainRequirementText,
  describeSkill,
  describeStatus,
  type DescriptionPart,
  secondPerson,
} from "./describe.js";
import { creatureDamageMultiplier } from "./damage.js";
import { makeCombatant, withAttackDuration } from "./testing.js";
import { resolveMagnitude, resolveMagnitudeAtRanks } from "./scaling.js";
import { STATUS_DEFINITIONS, getStatusDefinition } from "./status.js";
import { blowRuleOf, isEasilyInterrupted, type SkillEffect } from "./types.js";
import { EN_NAMES, EN_WORDS } from "./describe-words.js";

/**
 * Descriptions are generated from the effect data, never authored, so
 * the thing most worth testing is that they agree with what the
 * simulation will actually do. A tooltip promising 91 damage while
 * combat deals 70 is the exact failure these tests exist to prevent.
 */

function skill(id: string) {
  const found = getSkill(id);
  if (found === undefined) {
    throw new Error(`${id} is not in the catalog`);
  }
  return found;
}

describe("describeSkill", () => {
  it("reports the number the simulation would actually produce", () => {
    // The anti-drift assertion: compare the description against
    // `resolveMagnitude`, which is what `applyEffects` calls.
    const ranks = new Map([["elementalist.fire-magic", 9]]);
    const fireball = skill("elementalist.fireball");
    const described = describeSkill(fireball, ranks, EN_WORDS, EN_NAMES);

    const damage = fireball.effects.find((effect) => effect.kind === "damage");
    expect(damage).toBeDefined();
    if (damage?.kind !== "damage") {
      return;
    }
    const simulated = resolveMagnitude(
      damage.amount,
      makeCombatant({ id: "c", team: 0, attributeRanks: ranks }),
    );

    expect(described.effects[0]?.magnitude?.current).toBe(simulated);
    expect(described.effects[0]?.text).toContain(String(simulated));
  });

  it("changes with the attribute rank", () => {
    const fireball = skill("elementalist.fireball");
    const weak = describeSkill(
      fireball,
      new Map([["elementalist.fire-magic", 0]]),
      EN_WORDS,
      EN_NAMES,
    );
    const strong = describeSkill(
      fireball,
      new Map([["elementalist.fire-magic", 12]]),
      EN_WORDS,
      EN_NAMES,
    );

    expect(strong.effects[0]?.magnitude?.current).toBeGreaterThan(
      weak.effects[0]?.magnitude?.current ?? Infinity,
    );
  });

  it("describes an unallocated character at rank 0, not at some typical rank", () => {
    const atZero = describeSkill(skill("elementalist.fireball"), new Map(), EN_WORDS, EN_NAMES);
    const explicitZero = describeSkill(
      skill("elementalist.fireball"),
      new Map([["elementalist.fire-magic", 0]]),
      EN_WORDS,
      EN_NAMES,
    );

    expect(atZero.effects[0]?.text).toBe(explicitZero.effects[0]?.text);
  });

  it("says how much armor a damage effect ignores, when it ignores any (#761)", () => {
    const orb = describeSkill(
      skill("elementalist.lightning-orb"),
      new Map([["elementalist.air-magic", 12]]),
      EN_WORDS,
      EN_NAMES,
    );
    expect(orb.effects[0]?.text).toBe("Deals 82 lightning damage (25% armor penetration)");
    expect(
      describeSkill(skill("elementalist.fireball"), undefined, EN_WORDS, EN_NAMES).effects[0]?.text,
    ).not.toContain("armor");
  });

  it("names a damage type in the line and the headline, and leaves typeless unnamed (#1724)", () => {
    const fireball = describeSkill(
      skill("elementalist.fireball"),
      new Map([["elementalist.fire-magic", 12]]),
      EN_WORDS,
      EN_NAMES,
    );
    expect(fireball.effects[0]?.text).toBe("Deals 91 fire damage");
    expect(fireball.headline).toBe("91 fire damage");
    const shadow = describeSkill(skill("necromancer.shadow-strike"), undefined, EN_WORDS, EN_NAMES);
    expect(shadow.effects.map(({ text }) => text)).toContain("Deals 12 shadow damage");
    const vile = describeSkill(skill("necromancer.vile-touch"), undefined, EN_WORDS, EN_NAMES);
    expect(vile.effects[0]?.text).toMatch(/^Deals \d+ damage$/);
    expect(vile.headline).toMatch(/^\d+ damage$/);
  });

  it("names the attribute in readable form", () => {
    expect(
      describeSkill(skill("elementalist.fireball"), undefined, EN_WORDS, EN_NAMES).attributeName,
    ).toBe("Fire Magic");
  });

  it("formats cost, cast, recharge and target for display", () => {
    const described = describeSkill(skill("elementalist.fireball"), undefined, EN_WORDS, EN_NAMES);

    expect(described.cost).toBe("10 energy");
    expect(described.castTime).toBe("1.5s");
    expect(described.targetText).toBe("One foe, and foes nearby it");
    expect(described.rangeText).toBe(`${String(RANGE_SPELL)} range, ${String(AREA_NEARBY)} radius`);
  });

  it("words Monk staples 2 (#1013)", () => {
    const ranks = new Map([
      ["monk.healing-prayers", 12],
      ["monk.protection-prayers", 12],
    ]);
    const party = describeSkill(skill("monk.heal-party"), ranks, EN_WORDS, EN_NAMES);
    expect(party.targetText).toBe("Your whole party");
    expect(party.rangeText).toBeUndefined();
    expect(party.effects.map((line) => line.text)).toEqual(["Heals for 66"]);
    expect(
      describeSkill(skill("monk.dismiss-condition"), ranks, EN_WORDS, EN_NAMES).effects.map(
        (line) => line.text,
      ),
    ).toEqual(["Removes 1 condition", "If target has an enchantment: heals for 63"]);
    expect(
      describeSkill(skill("monk.healing-breeze"), ranks, EN_WORDS, EN_NAMES).effects[0]?.text,
    ).toBe("Applies Healing Breeze for 15s (+8 Health regeneration)");
    expect(
      describeSkill(skill("monk.remove-hex"), undefined, EN_WORDS, EN_NAMES).effects[0]?.text,
    ).toBe("Removes 1 hex");
  });

  it("names the foes round its target a target-centred area also hits (#998)", () => {
    const lines = (id: string): readonly [string, string | undefined] => {
      const described = describeSkill(skill(id), undefined, EN_WORDS, EN_NAMES);
      return [described.targetText, described.rangeText];
    };
    const range = (radius: number): string =>
      `${String(RANGE_SPELL)} range, ${String(radius)} radius`;
    expect(lines("elementalist.chain-lightning")).toEqual([
      "One foe, and up to 2 foes nearby it",
      range(AREA_NEARBY),
    ]);
    expect(lines("elementalist.ice-spikes")).toEqual([
      "One foe, and foes adjacent to it",
      range(AREA_ADJACENT),
    ]);
    expect(lines("elementalist.meteor")).toEqual([
      "One foe, and foes adjacent to it",
      range(AREA_ADJACENT),
    ]);
    expect(lines("elementalist.deep-freeze")).toEqual([
      "One foe, and foes in the area around it",
      range(AREA_IN_THE_AREA),
    ]);
    // No area, and a shout round its caster: as before.
    const orison = describeSkill(skill("monk.orison-of-healing"), undefined, EN_WORDS, EN_NAMES);
    expect(orison.targetText).toBe("One ally");
    expect(orison.rangeText).toBe(`${String(skill("monk.orison-of-healing").range)} range`);
    expect(lines("warrior.watch-yourself")).toEqual(["Allies in earshot", "350 radius"]);
  });

  it("says a flying spell can be dodged (#535)", () => {
    expect(
      describeSkill(skill("elementalist.fireball"), undefined, EN_WORDS, EN_NAMES).effects.map(
        (e) => e.text,
      ),
    ).toContain("Projectile: can be dodged");
    expect(
      describeSkill(skill("monk.orison-of-healing"), undefined, EN_WORDS, EN_NAMES).effects.map(
        (e) => e.text,
      ),
    ).not.toContain("Projectile: can be dodged");
  });

  it("says Comfort Animal acts on your pet, and Charm Animal brings one (#1046)", () => {
    const comfort = describeSkill(
      skill("ranger.comfort-animal"),
      new Map([["ranger.beast-mastery", 12]]),
      EN_WORDS,
      EN_NAMES,
    );
    expect(comfort.targetText).toBe("Your pet");
    expect(comfort.effects.map((e) => e.text)).toEqual([
      "Heals for 104",
      "Returns the target to life with 48% health and 0% energy",
    ]);
    expect(
      describeSkill(skill("ranger.charm-animal"), undefined, EN_WORDS, EN_NAMES).effects.map(
        (e) => e.text,
      ),
    ).toEqual(["While on your bar, a Wolf (480 Health) fights beside you"]);
  });

  it("says a call acts on your living pet, and Revive Animal on every dead pet nearby (#1108)", () => {
    const ranks = new Map([["ranger.beast-mastery", 12]]);
    const described = (id: string) => describeSkill(skill(id), ranks, EN_WORDS, EN_NAMES);
    expect(described("ranger.call-of-haste").targetText).toBe("Your living pet");
    expect(described("ranger.revive-animal").effects.map((e) => e.text)).toEqual([
      "Returns every dead allied pet nearby to life with 77% health",
    ]);
  });

  it("says what a summon makes, how tough and for how long (#1052)", () => {
    const summon = (durationSeconds?: number): SkillEffect => ({
      kind: "summon",
      count: 2,
      creature: {
        kind: "minion",
        look: "bone-minion",
        name: "Bone Minion",
        maxHealth: {
          scaling: { attributeId: "necromancer.death-magic", atZero: 50, atTwelve: 290 },
        },
        armor: { flat: 20 },
        attack: undefined,
        ...(durationSeconds === undefined ? {} : { durationSeconds: { flat: durationSeconds } }),
        behaviour: { kind: "idle" },
        aura: undefined,
        replacedBy: undefined,
        leavesCorpses: undefined,
        onePerOwner: false,
        onDeath: "vanish",
        ownerDisableOnDeath: undefined,
        deathBurst: undefined,
        onDeathInRange: undefined,
      },
    });
    const lines = (effect: SkillEffect) =>
      describeSkill(
        { ...skill("monk.orison-of-healing"), effects: [effect] },
        new Map([["necromancer.death-magic", 12]]),
        EN_WORDS,
        EN_NAMES,
      ).effects.map((e) => e.text);
    expect(lines(summon(30))).toContain("Summons 2 Bone Minion (290 Health, lasts 30 seconds)");
    expect(lines(summon())).toContain("Summons 2 Bone Minion (290 Health)");
  });

  it("says Instant rather than 0s", () => {
    const instant = IMPLEMENTED_SKILLS.find((s) => s.activationSeconds === 0);
    expect(instant).toBeDefined();
    if (instant === undefined) {
      return;
    }
    expect(describeSkill(instant, undefined, EN_WORDS, EN_NAMES).castTime).toBe("Instant");
  });

  it("reports an adrenaline cost as adrenaline", () => {
    expect(
      describeSkill(skill("warrior.sever-artery"), undefined, EN_WORDS, EN_NAMES).cost,
    ).toContain("adrenaline");
  });

  it("says Self once for a self-cast, with no range of its own", () => {
    const described = describeSkill(
      skill("elementalist.armor-of-earth"),
      undefined,
      EN_WORDS,
      EN_NAMES,
    );

    expect(described.targetText).toBe("Self");
    expect(described.rangeText).toBeUndefined();
  });

  it("says Another ally for a skill that cannot target its caster (#503)", () => {
    expect(
      describeSkill(skill("necromancer.blood-ritual"), undefined, EN_WORDS, EN_NAMES).targetText,
    ).toBe("Another ally");
  });

  it("explains what an applied status does, not just its name", () => {
    const described = describeSkill(skill("warrior.sever-artery"), undefined, EN_WORDS, EN_NAMES);
    const line = described.effects.map((effect) => effect.text).join(" ");

    expect(line).toContain("Bleeding");
    expect(line).toContain("−3 Health degeneration");
  });

  it("says what Swift Chop does when blocked, after what it does on a hit (#534)", () => {
    const ranks = new Map([["warrior.axe-mastery", 12]]);
    const lines = describeSkill(skill("warrior.swift-chop"), ranks, EN_WORDS, EN_NAMES).effects.map(
      (e) => e.text,
    );
    expect(lines).toEqual([
      "+16 damage",
      "If blocked: deals 16 damage",
      expect.stringContaining("If blocked: applies Deep Wound for 20s"),
    ]);
  });

  it("leads what depends on an earlier effect with its condition (#521)", () => {
    const ranks = new Map([
      ["mesmer.domination-magic", 12],
      ["mesmer.inspiration-magic", 12],
    ]);
    const lines = (id: string) =>
      describeSkill(skill(id), ranks, EN_WORDS, EN_NAMES).effects.map((e) => e.text);
    expect(lines("mesmer.power-spike")).toEqual([
      "Interrupts the target's spell or chant, if they are casting one",
      "If it interrupts a skill: deals 102 damage",
    ]);
    expect(lines("mesmer.drain-enchantment")).toEqual([
      "Removes 1 enchantment",
      "If it removes an enchantment: gain 15 energy",
      "If it removes an enchantment: you gain 104 health",
    ]);
    expect(describeSkill(skill("mesmer.power-spike"), ranks, EN_WORDS, EN_NAMES).headline).toBe(
      "102 damage",
    );
  });

  it("headlines a zero base by its per-count amount, never +0 (#2222)", () => {
    const headline = (id: string, attributeId: string) =>
      describeSkill(skill(id), new Map([[attributeId, 12]]), EN_WORDS, EN_NAMES).headline;
    expect(headline("paragon.leaders-zeal", "paragon.motivation")).toBe("+4 energy per ally");
    expect(headline("dervish.eremites-zeal", "dervish.mysticism")).toBe("+3 energy per foe");
    expect(headline("monk.mend-ailment", "monk.protection-prayers")).toBe("heals 57 per condition");
    expect(headline("assassin.sadists-signet", "assassin.deadly-arts")).toBe(
      "heals 34 per condition",
    );
  });

  it("words Concussion Shot's spell-only interrupt and its daze (#1008)", () => {
    const ranks = new Map([["ranger.marksmanship", 12]]);
    expect(
      describeSkill(skill("ranger.concussion-shot"), ranks, EN_WORDS, EN_NAMES).effects.map(
        (e) => e.text,
      ),
    ).toEqual([
      "Deals only 13 damage",
      "Interrupts the target's spell, if they are casting one",
      "If that action was a spell: applies Dazed for 17s (spells take 2× as long to cast, spells are interrupted by attacks)",
    ]);
  });

  it("says what a disable locks out, and for how long (#914)", () => {
    const ranks = new Map([
      ["mesmer.domination-magic", 12],
      ["ranger.expertise", 12],
    ]);
    const lines = (id: string) =>
      describeSkill(skill(id), ranks, EN_WORDS, EN_NAMES).effects.map((e) => e.text);
    expect(lines("mesmer.power-block")).toEqual([
      "Interrupts the target's spell or chant, if they are casting one",
      "That skill and all skills of the same attribute are disabled for 10 seconds",
    ]);
    expect(lines("ranger.distracting-shot")).toEqual([
      "Deals only 13 damage",
      "Interrupts the target's action: a skill or an attack",
      "The interrupted skill is disabled for 20 seconds",
    ]);
  });

  it("leads what depends on how things stand with its condition (#794)", () => {
    const ranks = new Map([
      ["monk.healing-prayers", 12],
      ["dervish.mysticism", 12],
      ["ranger.marksmanship", 12],
      ["ritualist.restoration-magic", 12],
    ]);
    const lines = (id: string) =>
      describeSkill(skill(id), ranks, EN_WORDS, EN_NAMES).effects.map((e) => e.text);
    expect(lines("monk.word-of-healing")).toEqual([
      "Heals for 81",
      "If target is below 50% Health: heals for 98",
    ]);
    expect(lines("dervish.mystic-sweep")).toEqual([
      "+10 damage",
      "If you have an enchantment: +10 damage",
    ]);
    expect(lines("ranger.savage-shot")).toEqual([
      "If target is casting a spell: +25 damage",
      "Interrupts the target's action: a skill or an attack",
    ]);
    expect(lines("ritualist.wielders-boon")).toEqual([
      "Heals for 51",
      "If target has a weapon spell: heals for 63",
    ]);
  });

  it("says how much a resurrection brings back, and whom it is for (#812)", () => {
    const ranks = new Map([["monk.healing-prayers", 12]]);
    const card = describeSkill(skill("monk.restore-life"), ranks, EN_WORDS, EN_NAMES);
    expect(card.effects.map((e) => e.text)).toEqual([
      "Returns the target to life with 56% health and 80% energy",
    ]);
    expect(card.headline).toBe("resurrects, 56% health");
    expect(card.targetText).toBe("A dead ally");
  });

  it("words the four resurrection skills at rank 0 and 12 (#474)", () => {
    const at = (rank: number) =>
      new Map([
        ["monk.protection-prayers", rank],
        ["paragon.leadership", rank],
        ["ritualist.restoration-magic", rank],
      ]);
    const lines = (id: string, rank: number) =>
      describeSkill(skill(id), at(rank), EN_WORDS, EN_NAMES).effects.map((e) => e.text);
    expect(lines("common.resurrection-signet", 0)).toEqual([
      "Returns the target to life with 100% health and 25% energy",
    ]);
    expect(lines("monk.rebirth", 12)).toEqual([
      "Returns the target to life with 25% health and 0% energy, and teleports the target to you",
      "If it resurrects: all of the target's skills are disabled for 4 seconds",
      "You lose all your remaining energy",
    ]);
    expect(lines("monk.rebirth", 0)[1]).toBe(
      "If it resurrects: all of the target's skills are disabled for 10 seconds",
    );
    expect(lines("paragon.signet-of-return", 12)).toEqual([
      "Returns the target to life with 13% health and 3% energy per party member in earshot",
    ]);
    expect(lines("paragon.signet-of-return", 0)).toEqual([
      "Returns the target to life with 5% health and 1% energy per party member in earshot",
    ]);
    expect(lines("ritualist.flesh-of-my-flesh", 12)).toEqual([
      "Returns the target to life with your health after losing half and 17% energy",
    ]);
    expect(lines("ritualist.flesh-of-my-flesh", 0)).toEqual([
      "Returns the target to life with your health after losing half and 5% energy",
    ]);
    expect(
      describeSkill(skill("ritualist.flesh-of-my-flesh"), at(12), EN_WORDS, EN_NAMES).headline,
    ).toBe("resurrects, 17% energy");
  });

  it("says a skill spent until a morale boost recharges on one (#474)", () => {
    expect(
      describeSkill(skill("common.resurrection-signet"), new Map(), EN_WORDS, EN_NAMES).recharge,
    ).toBe("Morale boost");
    expect(describeSkill(skill("monk.restore-life"), new Map(), EN_WORDS, EN_NAMES).recharge).toBe(
      "8s",
    );
  });

  it("says what is taken, and what comes per point of it (#793)", () => {
    const ranks = new Map([
      ["mesmer.domination-magic", 12],
      ["mesmer.inspiration-magic", 12],
    ]);
    const lines = (id: string) =>
      describeSkill(skill(id), ranks, EN_WORDS, EN_NAMES).effects.map((e) => e.text);
    expect(lines("mesmer.energy-burn")).toEqual([
      "Target loses 8 energy",
      "Deals 9 damage per point lost",
    ]);
    expect(lines("mesmer.energy-tap")).toEqual([
      "Target loses 6 energy",
      "Gain 2 energy per point lost",
    ]);
    expect(describeSkill(skill("mesmer.energy-burn"), ranks, EN_WORDS, EN_NAMES).headline).toBe(
      "drains 8 energy",
    );
  });

  it("words Energy Surge's splash, Leech Signet's spell and Dwayna's Kiss's count (#920)", () => {
    const ranks = new Map([
      ["mesmer.domination-magic", 12],
      ["mesmer.inspiration-magic", 12],
      ["monk.healing-prayers", 12],
    ]);
    const lines = (id: string) =>
      describeSkill(skill(id), ranks, EN_WORDS, EN_NAMES).effects.map((e) => e.text);
    expect(lines("mesmer.energy-surge")).toEqual([
      "Target loses 8 energy",
      "Deals 7 damage per point lost",
      "Nearby foes take 5.25 damage for each point of energy lost",
    ]);
    expect(lines("mesmer.leech-signet")).toEqual([
      "Interrupts the target's action: a skill or an attack",
      "If that action was a spell: gain 13 energy",
    ]);
    expect(lines("monk.dwaynas-kiss")).toEqual([
      "Heals for 56, +35 Health for each enchantment or hex on them",
    ]);
  });

  it("says a negative Health change while under a status is degeneration (#2166)", () => {
    expect(describeStatus("teinais-prison", undefined, EN_WORDS, EN_NAMES)).toContain(
      "while under Cracked Armor: −5...8 Health degeneration",
    );
    // At its caster's ranks, scaled (#2191).
    expect(
      describeStatus(
        "teinais-prison",
        new Map([["elementalist.water-magic", 15]]),
        EN_WORDS,
        EN_NAMES,
      ),
    ).toContain("while under Cracked Armor: −9 Health degeneration");
  });

  it("says Guardian blocks half of all attacks (#534)", () => {
    expect(describeStatus("guardian", undefined, EN_WORDS, EN_NAMES)).toBe(
      "50% chance to block attacks",
    );
  });

  it("says a bow-only rider's damage once, with its type and its splash (#1629)", () => {
    expect(describeStatus("kindle-arrows", undefined, EN_WORDS, EN_NAMES)).toBe(
      "bow attacks deal fire damage, foes your bow attacks hit take 20 fire damage",
    );
    expect(describeStatus("ignite-arrows", undefined, EN_WORDS, EN_NAMES)).toBe(
      "foes your bow attacks hit take 15 fire damage, and so do foes adjacent to them",
    );
  });

  it("says what the calls and the bond do to a pet (#1108)", () => {
    expect(describeStatus("call-of-protection", undefined, EN_WORDS, EN_NAMES)).toBe(
      "−17 damage taken",
    );
    expect(describeStatus("symbiotic-bond", undefined, EN_WORDS, EN_NAMES)).toContain(
      "half its physical damage goes to its caster",
    );
  });

  it("says when an echo renews or fires, and how often (#1423)", () => {
    expect(describeStatus("purifying-finale", undefined, EN_WORDS, EN_NAMES)).toBe(
      "whenever a chant or shout ends on it: removes 1 condition",
    );
    expect(describeStatus("hasty-refrain", undefined, EN_WORDS, EN_NAMES)).toBe(
      "moves at 125% speed, renewed whenever a chant or shout ends on it",
    );
    expect(describeStatus("enduring-harmony", undefined, EN_WORDS, EN_NAMES)).toBe(
      "chants and shouts last 50% longer on it",
    );
    expect(describeStatus("finale-of-restoration", undefined, EN_WORDS, EN_NAMES)).toContain(
      "ends after it takes effect 5 times",
    );
  });

  it("says what Paragon echoes 2 do (#1485)", () => {
    expect(describeStatus("bladeturn-refrain", undefined, EN_WORDS, EN_NAMES)).toBe(
      "+34 slashing armor, renewed whenever a chant or shout ends on it",
    );
    expect(describeStatus("energizing-finale", undefined, EN_WORDS, EN_NAMES)).toBe(
      "whenever a chant or shout ends on it: it gains 2 energy",
    );
    expect(describeStatus("soldiers-fury", undefined, EN_WORDS, EN_NAMES)).toBe(
      "-20 armor, while under a shout or chant: attacks 33% faster, gain adrenaline 33% faster",
    );
  });

  it("says weakness cuts the weapon and every attribute (#762)", () => {
    expect(describeStatus("weakness", undefined, EN_WORDS, EN_NAMES)).toBe(
      "−66% weapon damage, −1 to all attributes",
    );
  });

  it("says which attributes a boost raises, and for what (#1941)", () => {
    expect(describeStatus("glyph-of-elemental-power", undefined, EN_WORDS, EN_NAMES)).toBe(
      "+2 to elemental attributes, for your next 10 spells",
    );
    expect(describeStatus("glyph-of-energy", undefined, EN_WORDS, EN_NAMES)).toBe(
      "+2 to elemental attributes, your next 3 spells cost 22 less energy, no Overcast",
    );
    expect(describeStatus("ritual-lord", undefined, EN_WORDS, EN_NAMES)).toBe(
      "+4 to Ritualist attributes, for your next skill, if it is a binding ritual, " +
        "it recharges 50% faster and Ritual Lord recharges instantly",
    );
    expect(describeStatus("experts-dexterity", undefined, EN_WORDS, EN_NAMES)).toBe(
      "+1 to Marksmanship, attacks 15% faster",
    );
  });

  it("gives a glyph with no end of its own no duration (#1941)", () => {
    expect(
      describeSkill(skill("elementalist.glyph-of-energy"), undefined, EN_WORDS, EN_NAMES).effects[0]
        ?.text,
    ).toBe("+2 to elemental attributes, your next 3 spells cost 22 less energy, no Overcast");
    expect(
      describeSkill(skill("elementalist.glyph-of-elemental-power"), undefined, EN_WORDS, EN_NAMES)
        .effects[0]?.text,
    ).toMatch(/^For 25s, /);
  });

  it("words what a pet attack gives its owner (#1957)", () => {
    const ranks = new Map([["ranger.beast-mastery", 12]]);
    const lines = (id: string): string[] =>
      describeSkill(skill(id), ranks, EN_WORDS, EN_NAMES).effects.map((line) => line.text);
    expect(lines("ranger.predators-pounce")).toEqual(["+29 damage", "Your pet gains 41 health"]);
    expect(lines("ranger.ferocious-strike")).toEqual([
      "+25 damage",
      "You gain 9 energy",
      "You gain 1 strike of adrenaline",
    ]);
    expect(lines("ranger.enraged-lunge")).toEqual([
      "+19 damage for each of your recharging Beast Mastery skills (maximum 60)",
    ]);
  });

  it("words the mantras (#1964)", () => {
    expect(describeStatus("mantra-of-concentration", undefined, EN_WORDS, EN_NAMES)).toBe(
      "the next time you would be interrupted, you are not",
    );
    expect(describeStatus("mantra-of-resolve", undefined, EN_WORDS, EN_NAMES)).toBe(
      "you cannot be interrupted; each time you would be, lose 5 Energy or this ends",
    );
    expect(describeStatus("mantra-of-flame", undefined, EN_WORDS, EN_NAMES)).toBe(
      "45% less fire damage. Whenever you take fire damage from a foe: gain 2 energy",
    );
  });

  it("words the PvP forms (#1951)", () => {
    expect(describeStatus("shadow-form", undefined, EN_WORDS, EN_NAMES)).toBe(
      "hostile spells targeting you fail, attacks against you miss. " +
        "When it ends: lose all but 41 Health",
    );
    expect(describeStatus("elemental-flame", undefined, EN_WORDS, EN_NAMES)).toBe(
      "whenever you apply an elemental hex to a foe: applies Burning for 2s (−7 Health degeneration)",
    );
    expect(describeStatus("mist-form", undefined, EN_WORDS, EN_NAMES)).toBe(
      "33% less damage from foes with a Water Magic hex. Whenever you cast an elemental spell: " +
        "you and non-spirit allies in earshot: heals for 210% of the spell's energy cost, under 80% Health",
    );
  });

  it("words a status's pips as GW1 does", () => {
    expect(describeStatus("bleeding", undefined, EN_WORDS, EN_NAMES)).toContain(
      "−3 Health degeneration",
    );
    expect(describeStatus("regeneration", undefined, EN_WORDS, EN_NAMES)).toContain(
      "+9 Health regeneration",
    );
    expect(describeStatus("malaise", undefined, EN_WORDS, EN_NAMES)).toContain(
      "−1 Energy degeneration",
    );
    expect(describeStatus("blood-ritual", undefined, EN_WORDS, EN_NAMES)).toContain(
      "+3 Energy regeneration",
    );
  });

  it("flags whether a skill scales at all", () => {
    expect(
      describeSkill(skill("elementalist.fireball"), undefined, EN_WORDS, EN_NAMES)
        .scalesWithAttribute,
    ).toBe(true);
    // A pure interrupt has nothing to scale, and must not claim it does.
    expect(
      describeSkill(skill("ranger.broad-head-arrow"), undefined, EN_WORDS, EN_NAMES)
        .scalesWithAttribute,
    ).toBe(false);
  });

  it("leads with the number that matters at these ranks (#567)", () => {
    const healing = skill("monk.orison-of-healing");
    expect(describeSkill(healing, undefined, EN_WORDS, EN_NAMES).headline).toBe("heals 30");
    expect(
      describeSkill(healing, new Map([["monk.healing-prayers", 12]]), EN_WORDS, EN_NAMES).headline,
    ).toBe("heals 70");
    expect(
      describeSkill(skill("elementalist.fireball"), undefined, EN_WORDS, EN_NAMES).headline,
    ).toMatch(/^\d+ fire damage$/);
    // Nothing to count: no headline rather than a made-up one.
    expect(
      describeSkill(skill("ranger.broad-head-arrow"), undefined, EN_WORDS, EN_NAMES).headline,
    ).toBeUndefined();
  });

  it("produces a line for every effect of every catalog skill", () => {
    // Guards the switch in `describeEffect`: a new effect kind that
    // nobody described would silently vanish from tooltips. An `if` is
    // a line per effect inside it (#521), a spirit's summon one more for
    // what it projects (#1064), and so does a ward (#1087); a trap is one
    // line, then one per effect of its spring (#1105), and one more if it
    // springs by itself; a pulse one, then one per effect (#1113); a
    // faster flight one, and one per on-crit or failed-to-hit rider
    // (#1486); a volley of arrows one (#1539). A spirit's on-hit effects
    // are a line each, and its death burst one more (#1550); a blow that
    // deals damage one more (#1631), and a minion's blows one (#1900). A
    // hex with a caster half one more for it (#4167).
    const linesOf = (effect: SkillEffect): number => {
      if (
        effect.kind === "apply-status" &&
        getStatusDefinition(effect.statusId).casterStatus !== undefined
      ) {
        return 2;
      }
      if (effect.kind === "if") {
        return effect.effects.length;
      }
      if (effect.kind === "create-ground-effect") {
        const { act } = effect;
        switch (act.kind) {
          case "aura":
            return 2;
          case "trap":
            return 1 + (act.trap.springsAtEnd ? 1 : 0) + act.trap.spring.effects.length;
          case "pulse":
            return 1 + act.pulse.effects.length + (act.atEnd?.effects.length ?? 0);
        }
      }
      if (effect.kind === "summon") {
        const {
          kind,
          aura,
          attack,
          deathBurst,
          onDeathInRange,
          pulse,
          onePerOwner,
          leavesCorpses,
          replacedBy,
        } = effect.creature;
        return (
          1 +
          (aura === undefined ? 0 : 1) +
          (kind === "spirit" && (attack?.damageMax ?? 0) > 0 ? 1 : 0) +
          (kind !== "spirit" && attack?.scaling.kind === "level" ? 1 : 0) +
          (attack?.onHit ?? []).length +
          (pulse === undefined ? 0 : 1) +
          (deathBurst === undefined ? 0 : 1) +
          (onDeathInRange === undefined ? 0 : 1) +
          (onePerOwner ? 1 : 0) +
          (leavesCorpses === undefined ? 0 : 1) +
          (replacedBy === undefined ? 0 : 1)
        );
      }
      return 1;
    };
    const lines = (effects: readonly SkillEffect[]): number =>
      effects.reduce((sum, effect) => sum + linesOf(effect), 0);
    for (const entry of IMPLEMENTED_SKILLS) {
      const described = describeSkill(entry, undefined, EN_WORDS, EN_NAMES);
      const rule = blowRuleOf(entry);
      expect(described.effects, `${entry.id} lost an effect line`).toHaveLength(
        lines(entry.effects) +
          (entry.losesAllAdrenaline === true ? 1 : 0) +
          (rule?.chain === undefined ? 0 : 1) +
          (rule?.bonusDamage === undefined && rule?.weaponDamage !== 0 ? 0 : 1) +
          (rule === undefined || rule.unblockable === false ? 0 : 1) +
          (entry.attack?.weapon === "scythe" && entry.area === undefined ? 1 : 0) +
          (entry.attack?.cleavesAllWhen === undefined ? 0 : 1) +
          (entry.failChanceUnless === undefined ? 0 : 1) +
          (rule?.conditionalBonus === undefined ? 0 : 1) +
          (rule?.bonusPer === undefined ? 0 : 1) +
          (rule?.criticalWhen === undefined ? 0 : 1) +
          (rule?.missChanceAtOrBelowRank === undefined ? 0 : 1) +
          ((rule?.armorPenetration ?? 0) > 0 ? 1 : 0) +
          lines(rule?.onBlocked ?? []) +
          lines(rule?.onCritical ?? []) +
          // One also on a hit is said once, "hit or miss" (#2500).
          lines(
            (rule?.onFailedToHit ?? []).filter((effect) =>
              entry.effects.every((each) => JSON.stringify(each) !== JSON.stringify(effect)),
            ),
          ) +
          (rule?.flightSpeed === undefined ? 0 : 1) +
          (rule?.removesPreparations === true ? 1 : 0) +
          lines(rule?.onRelease ?? []) +
          (rule !== undefined && rule.strikes !== 1 ? 1 : 0) +
          (entry.whileActivating === undefined ? 0 : 1) +
          (entry.activationWhile === undefined ? 0 : 1) +
          (entry.divineFavorDoubled === true ? 1 : 0) +
          (entry.projectile === undefined ? 0 : 1) +
          (isEasilyInterrupted(entry) ? 1 : 0) +
          (entry.corpse === undefined ? 0 : 1) +
          (entry.target !== "self" && entry.range === RANGE_SPELL / 2 ? 1 : 0) +
          (entry.companion === undefined ? 0 : 1) +
          (entry.disabledAfterUseSeconds === undefined ? 0 : 1),
      );
      for (const line of described.effects) {
        expect(line.text.length, `${entry.id} has an empty description line`).toBeGreaterThan(0);
      }
    }
  });
});

describe("a spirit's summon line (#4712)", () => {
  const names = { ...EN_NAMES, skill: (id: string) => `«${id}»` };

  it("names every spirit named after its skill by that skill's name, in the player's language", () => {
    const spirits = IMPLEMENTED_SKILLS.flatMap((summoner) =>
      summoner.effects.flatMap((effect) =>
        effect.kind === "summon" &&
        effect.creature.kind === "spirit" &&
        effect.creature.name === summoner.name
          ? [{ summoner, creature: effect.creature }]
          : [],
      ),
    );
    expect(spirits.length).toBeGreaterThan(0);
    for (const { summoner, creature } of spirits) {
      const texts = describeSkill(summoner, undefined, EN_WORDS, names).effects.map(
        (line) => line.text,
      );
      const summonLine = texts.find((text) => text.includes(`«${summoner.id}»`));
      expect(summonLine, summoner.id).toBeDefined();
      expect(summonLine, summoner.id).not.toContain(creature.name);
    }
  });

  it("keeps the name of a spirit named otherwise, as Gaze of Fury's Fury", () => {
    const texts = describeSkill(
      skill("ritualist.gaze-of-fury"),
      undefined,
      EN_WORDS,
      names,
    ).effects;
    expect(texts.some((line) => line.text.includes(" Fury"))).toBe(true);
    expect(texts.some((line) => line.text.includes("«ritualist.gaze-of-fury»"))).toBe(false);
  });
});

describe("attack skills (#417)", () => {
  it("names the weapon each attack skill needs", () => {
    const lines = Object.fromEntries(
      IMPLEMENTED_SKILLS.filter((entry) => entry.attack !== undefined).map((entry) => [
        entry.attack?.weapon,
        describeSkill(entry, undefined, EN_WORDS, EN_NAMES).weaponText,
      ]),
    );
    expect(lines).toEqual({
      axe: "Axe attack",
      bow: "Bow attack",
      daggers: "Dagger attack",
      hammer: "Hammer attack",
      melee: "Melee attack",
      sword: "Sword attack",
      spear: "Spear attack",
      scythe: "Scythe attack",
    });
    expect(
      describeSkill(skill("elementalist.fireball"), undefined, EN_WORDS, EN_NAMES).weaponText,
    ).toBeUndefined();
  });

  it("leads with a chain attack's place in its chain, as GW1 prints it (#831)", () => {
    const first = (id: string) =>
      describeSkill(skill(id), undefined, EN_WORDS, EN_NAMES).effects[0]?.text;
    expect(first("assassin.jagged-strike")).toBe("Lead attack.");
    expect(first("assassin.fox-fangs")).toBe("Off-hand attack. Must follow a lead attack.");
    expect(first("warrior.swift-chop")).not.toMatch(/attack\./);
  });

  it("says an unblockable attack cannot be blocked, right after its damage (#1038)", () => {
    const texts = (id: string) =>
      describeSkill(skill(id), undefined, EN_WORDS, EN_NAMES).effects.map(({ text }) => text);
    for (const id of ["assassin.fox-fangs", "assassin.wild-strike", "paragon.wild-throw"]) {
      const lines = texts(id);
      const damage = lines.findIndex((text) => /^\+\d+ damage$/.test(text));
      expect(damage, id).toBeGreaterThanOrEqual(0);
      expect(lines[damage + 1], id).toBe("Cannot be blocked");
    }
    // Crippling Shot has no bonus damage: the line leads.
    expect(texts("ranger.crippling-shot")[0]).toBe("Cannot be blocked");
    expect(texts("assassin.jagged-strike")).not.toContain("Cannot be blocked");
  });

  it("words an attack whose weapon deals nothing as 'deals only' or 'no damage' (#1038)", () => {
    const ranks = new Map([
      ["ranger.expertise", 12],
      ["ranger.marksmanship", 12],
      ["warrior.tactics", 12],
      ["warrior.axe-mastery", 12],
    ]);
    const shot = describeSkill(skill("ranger.distracting-shot"), ranks, EN_WORDS, EN_NAMES);
    expect(shot.effects[0]?.text).toBe("Deals only 13 damage");
    expect(shot.headline).toBe("Deals only 13 damage");
    expect(shot.effects.map(({ text }) => text)).not.toContain("+13 damage");
    expect(describeSkill(skill("ranger.concussion-shot"), ranks, EN_WORDS, EN_NAMES).headline).toBe(
      "Deals only 13 damage",
    );
    const blow = describeSkill(skill("warrior.distracting-blow"), ranks, EN_WORDS, EN_NAMES);
    expect(blow.effects[0]?.text).toBe("Deals no damage");
    expect(blow.headline).not.toBe("Deals no damage");
    expect(
      describeSkill(skill("warrior.swift-chop"), ranks, EN_WORDS, EN_NAMES).effects[0]?.text,
    ).toBe("+16 damage");
  });

  it("starts a skill that loses all adrenaline with it; its cost stays its strikes (#1097)", () => {
    const bash = describeSkill(skill("warrior.hammer-bash"), undefined, EN_WORDS, EN_NAMES);
    expect(bash.effects.map(({ text }) => text)).toEqual([
      "Lose all adrenaline",
      "Knocks down for 2s",
    ]);
    expect(bash.cost).toBe("6 adrenaline");
    expect(
      describeSkill(skill("warrior.backbreaker"), undefined, EN_WORDS, EN_NAMES).effects[0]?.text,
    ).not.toBe("Lose all adrenaline");
  });

  it("words a splash, a lone target and a recharge of the others as GW1 does (#885)", () => {
    const texts = (id: string) =>
      describeSkill(skill(id), undefined, EN_WORDS, EN_NAMES).effects.map(({ text }) => text);
    expect(texts("assassin.death-blossom")).toContain("Adjacent foes take 20 piercing damage");
    expect(texts("assassin.horns-of-the-ox")).toContain(
      "If target is not adjacent to any allies: knocks down for 2s",
    );
    expect(texts("assassin.moebius-strike")).toContain(
      "If target is below 50% Health: recharges all your other attack skills",
    );
    expect(texts("assassin.moebius-strike")[0]).toBe("Off-hand attack. Must follow a dual attack.");
  });

  it("says how often a melee attack strikes and how many a capped splash hits (#1618)", () => {
    const texts = (id: string) =>
      describeSkill(skill(id), undefined, EN_WORDS, EN_NAMES).effects.map(({ text }) => text);
    expect(texts("warrior.sun-and-moon-slash")).toContain("Strikes twice");
    expect(texts("ranger.dual-shot").join("\n")).toContain("Shoots 2 arrows at once");
    expect(texts("ranger.dual-shot").join("\n")).not.toContain("Strikes");
    expect(texts("warrior.cleave").some((text) => text.startsWith("Up to 2 adjacent foes"))).toBe(
      true,
    );
    expect(texts("assassin.death-blossom")).toContain("Adjacent foes take 20 piercing damage");
  });

  it("words the crippling knockdown chain, and a state its attack requires (#1041)", () => {
    const texts = (id: string) =>
      describeSkill(skill(id), undefined, EN_WORDS, EN_NAMES).effects.map(({ text }) => text);
    expect(texts("assassin.falling-spider")[0]).toBe(
      "Off-hand attack. Only if target is knocked down.",
    );
    expect(texts("assassin.leaping-mantis-sting")).toContain(
      "If target is moving: applies Crippled for 3s (moves at 50% speed)",
    );
    expect(texts("assassin.trampling-ox")).toContain("If target has Crippled: knocks down for 2s");
    expect(texts("assassin.jungle-strike")[0]).toBe("Off-hand attack. Must follow a lead attack.");
    expect(chainRequirementText(skill("assassin.falling-spider"), EN_WORDS, EN_NAMES)).toBe(
      "only if target is knocked down",
    );
    expect(chainRequirementText(skill("assassin.fox-fangs"), EN_WORDS, EN_NAMES)).toBe(
      "must follow a lead attack",
    );
    expect(
      chainRequirementText(skill("assassin.jagged-strike"), EN_WORDS, EN_NAMES),
    ).toBeUndefined();
    const spider = skill("assassin.falling-spider");
    const both = {
      ...spider,
      attack: spider.attack && {
        ...spider.attack,
        chain: { ...spider.attack.chain, role: "off-hand", follows: "lead" } as const,
      },
    };
    expect(chainRequirementText(both, EN_WORDS, EN_NAMES)).toBe(
      "must follow a lead attack; only if target is knocked down",
    );
  });

  it("words Mind Shock's energy comparison as GW1 does (#918)", () => {
    expect(
      describeSkill(skill("elementalist.mind-shock"), undefined, EN_WORDS, EN_NAMES).effects.map(
        ({ text }) => text,
      ),
    ).toContain("If you have more Energy than target: knocks down for 2s");
  });

  it("words the #997 conditions: moving, has a status, lacks it", () => {
    const ranks = new Map([
      ["elementalist.water-magic", 12],
      ["elementalist.earth-magic", 12],
      ["elementalist.fire-magic", 12],
    ]);
    const texts = (id: string): string[] =>
      describeSkill(skill(id), ranks, EN_WORDS, EN_NAMES).effects.map(({ text }) => text);
    expect(texts("elementalist.water-trident")).toContain(
      "If target is moving: knocks down for 2s",
    );
    expect(texts("elementalist.stoning")).toContain("If target has Weakness: knocks down for 2s");
    expect(texts("elementalist.searing-flames")).toEqual([
      "If target has Burning: deals 82 fire damage",
      "If target does not have Burning: applies Burning for 6s (−7 Health degeneration)",
    ]);
  });

  it("words Aftershock's bonus on a foe that is down (#985), in the same strike (#2330)", () => {
    const ranks = new Map([["elementalist.earth-magic", 12]]);
    const texts = describeSkill(
      skill("elementalist.aftershock"),
      ranks,
      EN_WORDS,
      EN_NAMES,
    ).effects.map(({ text }) => text);
    expect(texts.at(-1)).toBe("Deals 71 earth damage; if target is knocked down: +71");
  });

  it("words Cry of Frustration's splash and Mantra of Recovery's faster spells (#938)", () => {
    expect(
      describeSkill(skill("mesmer.cry-of-frustration"), undefined, EN_WORDS, EN_NAMES).effects.map(
        ({ text }) => text,
      ),
    ).toContain("If it interrupts a skill: foes in the area are interrupted and take 11 damage");
    expect(describeStatus("mantra-of-recovery", undefined, EN_WORDS, EN_NAMES)).toBe(
      "spells recharge 33% faster",
    );
  });

  it("words the Ritualist's weapon spells (#975, #1064)", () => {
    expect(describeStatus("spirit-light-weapon", undefined, EN_WORDS, EN_NAMES)).toBe(
      "+21 Health per second, +21 Health per second more in earshot of a spirit",
    );
    expect(describeStatus("weapon-of-quickening", undefined, EN_WORDS, EN_NAMES)).toBe(
      "spells and binding rituals recharge 33% faster",
    );
    expect(describeStatus("weapon-of-aggression", undefined, EN_WORDS, EN_NAMES)).toBe(
      "attacks 25% faster",
    );
  });

  it("words the Ritualist's Channeling staples (#1270)", () => {
    const lines = (id: string) =>
      describeSkill(
        skill(id),
        new Map([["ritualist.channeling-magic", 12]]),
        EN_WORDS,
        EN_NAMES,
      ).effects.map(({ text }) => text);
    expect(lines("ritualist.spirit-burn")).toContain(
      "If a spirit is in earshot of you: applies Burning for 4s (−7 Health degeneration)",
    );
    expect(lines("ritualist.lamentation")).toContain(
      "If a spirit or a corpse is in earshot of you: deals 42 damage",
    );
    expect(lines("ritualist.spirit-rift")).toContain(
      "After 3s, foes adjacent: deals 105 lightning damage",
    );
    expect(describeStatus("painful-bond", undefined, EN_WORDS, EN_NAMES)).toBe(
      "take +18 from spirits' attacks",
    );
  });

  it("words the Warrior conditions (#2096)", () => {
    const lines = (id: string) =>
      describeSkill(
        skill(id),
        new Map([
          ["warrior.tactics", 12],
          ["warrior.strength", 12],
        ]),
        EN_WORDS,
        EN_NAMES,
      ).effects.map(({ text }) => text);
    expect(lines("warrior.thrill-of-victory")).toEqual([
      "+36 damage",
      "If target has less Health than you: gain 2 strikes of adrenaline",
    ]);
    expect(lines("warrior.you-will-die")).toEqual([
      "If target is below 90% Health: gain 3 strikes of adrenaline",
    ]);
    expect(lines("warrior.youre-all-alone")[0]).toMatch(
      /^If target is not near any allies: applies Crippled for 8s/,
    );
    expect(lines("warrior.retreat")).toEqual([
      "If an ally is dead in earshot: applies Retreat! for 10s (moves at 133% speed)",
    ]);
    expect(describeStatus("protectors-defense", undefined, EN_WORDS, EN_NAMES)).toBe(
      "allies adjacent to you: 75% chance to block attacks, ends if you move",
    );
  });

  it("words the Assassin's staples (#988)", () => {
    const lines = (id: string) =>
      describeSkill(
        skill(id),
        new Map([["assassin.shadow-arts", 12]]),
        EN_WORDS,
        EN_NAMES,
      ).effects.map(({ text }) => text);
    expect(lines("assassin.deaths-charge")).toEqual([
      "Shadow steps to the target",
      "If target has more Health than you: you gain 173 health",
    ]);
    expect(lines("assassin.shadow-refuge")).toEqual([
      "Applies Shadow Refuge for 6s (+9 Health regeneration. When it ends, if you are attacking: heals for 88)",
    ]);
    expect(describeStatus("shroud-of-distress", undefined, EN_WORDS, EN_NAMES)).toBe(
      "75% chance to block attacks while below 50% Health",
    );
    expect(describeStatus("critical-eye", undefined, EN_WORDS, EN_NAMES)).toBe(
      "+13% critical chance, gain 1 Energy per critical hit",
    );
  });

  it("words Endure Pain's maximum, Warrior's Endurance's cap and a weapon-bound trigger (#1359)", () => {
    // At the warrior's Strength (#1976); its range where that is not known.
    expect(
      describeStatus("endure-pain", new Map([["warrior.strength", 12]]), EN_WORDS, EN_NAMES),
    ).toBe("+258 maximum health");
    expect(
      describeStatus("endure-pain", new Map([["warrior.strength", 0]]), EN_WORDS, EN_NAMES),
    ).toBe("+90 maximum health");
    expect(describeStatus("endure-pain", undefined, EN_WORDS, EN_NAMES)).toBe(
      "+90...258 maximum health",
    );
    // The cap is Strength's, 10...25 (#3986).
    expect(describeStatus("warriors-endurance", undefined, EN_WORDS, EN_NAMES)).toBe(
      "whenever you hit with a melee attack: gain 3 energy, never above 10",
    );
    expect(
      describeStatus("warriors-endurance", new Map([["warrior.strength", 12]]), EN_WORDS, EN_NAMES),
    ).toBe("whenever you hit with a melee attack: gain 3 energy, never above 22");
    expect(describeStatus("hundred-blades", undefined, EN_WORDS, EN_NAMES)).toBe(
      "adjacent foes take 26 slashing damage whenever you attack with a sword",
    );
  });

  it("words Spear of Lightning's type and penetration, and Leader's Comfort's per ally (#923)", () => {
    const at12 = (id: string, attributeId: string) =>
      describeSkill(skill(id), new Map([[attributeId, 12]]), EN_WORDS, EN_NAMES).effects.map(
        ({ text }) => text,
      );
    expect(at12("paragon.spear-of-lightning", "paragon.spear-mastery")).toEqual([
      "+18 lightning damage",
      "25% armor penetration",
    ]);
    // +10...18...20 at rank 0 (#4257).
    expect(
      describeSkill(
        skill("paragon.spear-of-lightning"),
        new Map([["paragon.spear-mastery", 0]]),
        EN_WORDS,
        EN_NAMES,
      ).effects[0]?.text,
    ).toBe("+10 lightning damage");
    expect(at12("paragon.leaders-comfort", "paragon.leadership")).toEqual([
      "Heals for 66, +18 Health for each ally in earshot (max 140)",
    ]);
  });

  it("words Patient Spirit's expiry, Holy Veil's hexes, Rend's price and Plague Touch (#944)", () => {
    const lines = (id: string) =>
      describeSkill(
        skill(id),
        new Map([["necromancer.curses", 12]]),
        EN_WORDS,
        EN_NAMES,
      ).effects.map(({ text }) => text);
    expect(lines("monk.patient-spirit")).toEqual([
      "Applies Patient Spirit for 2s (when it expires: heals for 30)",
    ]);
    expect(
      describeSkill(
        skill("monk.patient-spirit"),
        new Map([["monk.healing-prayers", 12]]),
        EN_WORDS,
        EN_NAMES,
      ).effects,
    ).toEqual([
      {
        text: "Applies Patient Spirit for 2s (when it expires: heals for 102)",
        parts: [
          "Applies Patient Spirit for 2s (when it expires: heals for ",
          { scaled: "102", attributeId: "monk.healing-prayers" },
          ")",
        ],
        magnitude: undefined,
      },
    ]);
    expect(lines("monk.holy-veil")).toEqual([
      "Maintained: −1 Energy regeneration while it lasts. " +
        "Hexes cast on the bearer take 2× as long to cast. When it ends: removes 1 hex.",
    ]);
    expect(lines("necromancer.rend-enchantments")).toEqual([
      "Removes up to 8 enchantments",
      "You lose 31 health for each Monk enchantment removed",
    ]);
    expect(lines("necromancer.plague-touch")).toEqual([
      "Moves up to 3 of your conditions to the target",
    ]);
  });

  it("chains only dagger attacks, so a chain blow never flies (#831)", () => {
    const chained = IMPLEMENTED_SKILLS.filter((entry) => entry.attack?.chain !== undefined);
    expect(chained.map((entry) => entry.attack?.weapon)).toEqual(chained.map(() => "daggers"));
  });

  it("words the bonus as +N damage at these ranks, and leads with it", () => {
    const chop = skill("warrior.swift-chop");
    const atTwelve = describeSkill(
      chop,
      new Map([["warrior.axe-mastery", 12]]),
      EN_WORDS,
      EN_NAMES,
    );
    expect(atTwelve.effects[0]).toEqual({
      text: "+16 damage",
      parts: ["+", { scaled: "16", attributeId: "warrior.axe-mastery" }, " damage"],
      magnitude: { current: 16, atZero: 1, atTwelve: 16.2, attributeId: "warrior.axe-mastery" },
    });
    expect(atTwelve.headline).toBe("+16 damage");
    expect(describeSkill(chop, undefined, EN_WORDS, EN_NAMES).headline).toBe("+1 damage");
  });

  it("gives Broad Head Arrow no damage line", () => {
    const lines = describeSkill(
      skill("ranger.broad-head-arrow"),
      undefined,
      EN_WORDS,
      EN_NAMES,
    ).effects.map((e) => e.text);
    expect(lines.some((line) => line.includes("damage"))).toBe(false);
  });
});

describe("describeStatus", () => {
  it("describes every defined status in terms of what it does", () => {
    for (const definition of Object.values(STATUS_DEFINITIONS)) {
      const text = describeStatus(definition.id, undefined, EN_WORDS, EN_NAMES);
      expect(text.length).toBeGreaterThan(0);
      // Falling back to the bare name means the definition has an effect
      // this function does not know how to explain.
      expect(text, `${definition.id} is only described by its own name`).not.toBe(definition.name);
    }
  });

  it("says an item spell's drop once, all it does after it (#1434)", () => {
    expect(describeStatus("protective-was-kaolai", undefined, EN_WORDS, EN_NAMES)).toBe(
      "+20 armor. Drop effect: you and all party members are healed for 80",
    );
    expect(describeStatus("grasping-was-kuurong", undefined, EN_WORDS, EN_NAMES)).toBe(
      "drop effect: foes in the area: deals 63 damage, knocks down for 2s",
    );
    expect(describeStatus("blind-was-mingson", undefined, EN_WORDS, EN_NAMES)).toContain(
      "drop effect: nearby foes suffer Blind for 7s",
    );
    const kaolai = getSkill("ritualist.protective-was-kaolai");
    expect(
      kaolai === undefined
        ? undefined
        : describeSkill(kaolai, undefined, EN_WORDS, EN_NAMES).typeText,
    ).toBe("Item Spell.");
  });

  it("explains dazed: slower spells, interrupted by attacks (#546)", () => {
    expect(describeStatus("dazed", undefined, EN_WORDS, EN_NAMES)).toContain(
      "spells take 2× as long to cast",
    );
    expect(describeStatus("dazed", undefined, EN_WORDS, EN_NAMES)).toContain(
      "spells are interrupted by attacks",
    );
  });

  it("words attack speed as GW1 does: 50% slower, 33% faster (#493)", () => {
    expect(describeStatus("faintheartedness", undefined, EN_WORDS, EN_NAMES)).toContain(
      "attacks 50% slower",
    );
    withAttackDuration({ bleeding: 0.67 }, () => {
      expect(describeStatus("bleeding", undefined, EN_WORDS, EN_NAMES)).toContain(
        "attacks 33% faster",
      );
    });
  });

  it("says the curses' triggers from the bearer's side, two alike once (#935)", () => {
    expect(describeStatus("spiteful-spirit", undefined, EN_WORDS, EN_NAMES)).toBe(
      "takes 39 shadow damage whenever it uses a skill or attacks, " +
        "its adjacent allies take 39 shadow damage whenever it uses a skill or attacks",
    );
    expect(describeStatus("mark-of-pain", undefined, EN_WORDS, EN_NAMES)).toBe(
      "its adjacent allies take 34 shadow damage whenever it takes physical damage",
    );
    expect(describeStatus("insidious-parasite", undefined, EN_WORDS, EN_NAMES)).toBe(
      "its caster steals 39 Health whenever it hits with an attack",
    );
    expect(
      describeSkill(
        skill("necromancer.vampiric-gaze"),
        new Map([["necromancer.blood-magic", 12]]),
        EN_WORDS,
        EN_NAMES,
      ).effects.map(({ text }) => text),
    ).toEqual(["Steals up to 52 Health"]);
  });

  it("says Soul Feast exploits the nearest corpse, then what it steals (#466)", () => {
    const feast = describeSkill(
      skill("necromancer.soul-feast"),
      new Map([["necromancer.death-magic", 12]]),
      EN_WORDS,
      EN_NAMES,
    );
    expect(feast.effects.map(({ text }) => text)).toEqual([
      "Exploits the nearest corpse",
      "You steal 234 Health",
    ]);
    expect(feast.headline).toBe("steals 234 health");
  });

  it("says the animate skills exploit a corpse, then what rises (#467)", () => {
    const ranks = new Map([["necromancer.death-magic", 12]]);
    const texts = (id: string) =>
      describeSkill(skill(id), ranks, EN_WORDS, EN_NAMES).effects.map(({ text }) => text);
    expect(texts("necromancer.animate-bone-minions")).toEqual([
      "Exploits the nearest corpse",
      "Summons 2 Bone Minion (level 10, 280 Health)",
      "Its attacks deal 6–11 damage",
    ]);
    expect(texts("necromancer.animate-bone-horror")).toEqual([
      "Exploits the nearest corpse",
      "Summons 1 Bone Horror (level 14, 360 Health)",
      "Its attacks deal 12–24 damage",
    ]);
  });

  it("says what a minion's death leaves and that a golem stands alone (#1836)", () => {
    const ranks = new Map([["necromancer.death-magic", 12]]);
    const texts = (id: string) =>
      describeSkill(skill(id), ranks, EN_WORDS, EN_NAMES).effects.map(({ text }) => text);
    expect(texts("necromancer.animate-flesh-golem")).toEqual([
      "Exploits the nearest corpse",
      "Summons 1 Flesh Golem (level 21, 500 Health)",
      "Its attacks deal 50–74 damage",
      "Only one at a time: a new one kills the old",
      "Leaves 3 corpses when it dies",
    ]);
    expect(texts("necromancer.animate-shambling-horror")).toEqual([
      "Exploits the nearest corpse",
      "Summons 1 Shambling Horror (level 14, 360 Health)",
      "Its attacks deal 11–21 damage",
      "When it dies, 1 Jagged Horror (level 12, 320 Health) stands up in its place; its attacks: applies Bleeding for 25s (−3 Health degeneration)",
    ]);
    // The corpse count scales with Death Magic, 1 at 0.
    expect(
      describeSkill(
        skill("necromancer.animate-flesh-golem"),
        new Map(),
        EN_WORDS,
        EN_NAMES,
      ).effects.at(-1)?.text,
    ).toBe("Leaves 1 corpse when it dies");
  });

  it("says a minion's level, health and damage at the live rank (#1900)", () => {
    const golem = skill("necromancer.animate-flesh-golem");
    const summon = golem.effects.find((effect) => effect.kind === "summon");
    const attack = summon?.creature.attack;
    if (summon === undefined || attack?.scaling.kind !== "level") {
      throw new Error("Flesh Golem summons a minion whose blows scale by level");
    }
    const { level } = attack.scaling;
    const expected = (rank: number): string[] => {
      const levelAt = level.atZero + ((level.atTwelve - level.atZero) * rank) / 12;
      const health = resolveMagnitudeAtRanks(
        summon.creature.maxHealth,
        new Map([["necromancer.death-magic", rank]]),
      );
      const scale = creatureDamageMultiplier(rank, level);
      return [
        `Summons 1 Flesh Golem (level ${String(Math.round(levelAt))}, ${String(health)} Health)`,
        `Its attacks deal ${String(Math.round(attack.damageMin * scale))}–${String(Math.round(attack.damageMax * scale))} damage`,
      ];
    };
    const texts = (rank: number) =>
      describeSkill(golem, new Map([["necromancer.death-magic", rank]]), EN_WORDS, EN_NAMES)
        .effects.map(({ text }) => text)
        .slice(1, 3);
    expect(texts(12)).toEqual(expected(12));
    expect(texts(16)).toEqual(expected(16));
    expect(texts(16)).not.toEqual(texts(12));
    expect(
      resolveMagnitudeAtRanks(
        summon.creature.maxHealth,
        new Map([["necromancer.death-magic", 16]]),
      ),
    ).toBeGreaterThan(
      resolveMagnitudeAtRanks(
        summon.creature.maxHealth,
        new Map([["necromancer.death-magic", 12]]),
      ),
    );
  });

  it("returns the id for an unknown status rather than throwing", () => {
    expect(describeStatus("not-a-status", undefined, EN_WORDS, EN_NAMES)).toBe("not-a-status");
  });
});

describe("scaled numbers in the prose (#1932)", () => {
  const at = (rank: number, attributeId = "elementalist.fire-magic") =>
    new Map([[attributeId, rank]]);
  const scaledParts = (parts: readonly DescriptionPart[]) =>
    parts.filter((part) => typeof part !== "string");
  const joined = (parts: readonly DescriptionPart[]) =>
    parts.map((part) => (typeof part === "string" ? part : part.scaled)).join("");

  it.each([0, 9, 12])("splits out Healing Signet's heal at rank %i", (rank) => {
    const ranks = new Map([["warrior.tactics", rank]]);
    const [heal] = describeSkill(
      skill("warrior.healing-signet"),
      ranks,
      EN_WORDS,
      EN_NAMES,
    ).effects;
    expect(heal?.magnitude?.current).toBeDefined();
    expect(scaledParts(heal?.parts ?? [])).toEqual([
      { scaled: String(heal?.magnitude?.current), attributeId: "warrior.tactics" },
    ]);
    expect(joined(heal?.parts ?? [])).toBe(heal?.text);
  });

  it("draws a status stat at the live rank: Endure Pain's Health (#1976)", () => {
    const ranks = at(12, "warrior.strength");
    const parts = describeSkill(
      skill("warrior.endure-pain"),
      ranks,
      EN_WORDS,
      EN_NAMES,
    ).effects.flatMap((effect) => effect.parts);
    expect(scaledParts(parts)).toContainEqual({ scaled: "258", attributeId: "warrior.strength" });
  });

  it.each([
    [0, "7s"],
    [12, "16s"],
    [15, "18s"],
  ])("says how long Endure Pain lasts at Strength %i: %s (#2041)", (rank, seconds) => {
    const [stance] = describeSkill(
      skill("warrior.endure-pain"),
      at(rank, "warrior.strength"),
      EN_WORDS,
      EN_NAMES,
    ).effects;
    expect(stance?.text).toMatch(new RegExp(`^Applies Endure Pain for ${seconds} `));
    expect(scaledParts(stance?.parts ?? [])).toContainEqual({
      scaled: seconds,
      attributeId: "warrior.strength",
    });
  });

  it("draws a status's attack rider at the live rank: Avatar of Grenth's life steal", () => {
    const stolen = (rank: number) =>
      describeSkill(
        skill("dervish.avatar-of-grenth"),
        at(rank, "dervish.mysticism"),
        EN_WORDS,
        EN_NAMES,
      )
        .effects.flatMap(({ parts }) => parts)
        .map((part, index, parts) => ({ part, next: parts[index + 1] }))
        .filter(
          ({ part, next }) =>
            typeof part !== "string" && typeof next === "string" && next.startsWith(" Health"),
        )
        .map(({ part }) => (typeof part === "string" ? part : part.scaled));
    expect(stolen(0)).toEqual(["0"]);
    expect(stolen(12)).toEqual(["10"]);
  });

  it("splits out a summon's level and health, and both ends of a minion's damage", () => {
    const ranks = new Map([["necromancer.death-magic", 10]]);
    const lines = describeSkill(
      skill("necromancer.animate-bone-horror"),
      ranks,
      EN_WORDS,
      EN_NAMES,
    ).effects;
    const summon = lines.find((line) => line.text.includes("Bone Horror ("));
    expect(scaledParts(summon?.parts ?? []).map((part) => part.attributeId)).toEqual([
      "necromancer.death-magic",
      "necromancer.death-magic",
    ]);
    const damage = lines.find((line) => line.text.startsWith("Its attacks deal"));
    expect(damage?.text).toMatch(/\d+–\d+ damage/);
    expect(scaledParts(damage?.parts ?? [])).toHaveLength(2);
  });

  it("leaves a No Attribute skill's numbers plain", () => {
    for (const line of describeSkill(
      skill("common.resurrection-signet"),
      undefined,
      EN_WORDS,
      EN_NAMES,
    ).effects) {
      expect(line.parts).toEqual([line.text]);
    }
  });

  it("splits the headline too", () => {
    const fireball = describeSkill(skill("elementalist.fireball"), at(12), EN_WORDS, EN_NAMES);
    expect(fireball.headlineParts).toEqual([
      { scaled: "91", attributeId: "elementalist.fire-magic" },
      " fire damage",
    ]);
  });

  it("joins back to the text, never leaks a mark, and splits every scaled line", () => {
    const leaks = (text: string) => text.includes("\u0001") || text.includes("\u0002");
    for (const each of IMPLEMENTED_SKILLS) {
      for (const rank of [0, 12]) {
        const described = describeSkill(
          each,
          at(rank, each.attributeId ?? "none"),
          EN_WORDS,
          EN_NAMES,
        );
        expect(leaks(described.headline ?? ""), each.id).toBe(false);
        expect(joined(described.headlineParts ?? []), each.id).toBe(described.headline ?? "");
        for (const line of described.effects) {
          expect(leaks(line.text), each.id).toBe(false);
          expect(joined(line.parts), each.id).toBe(line.text);
          if (line.magnitude?.atZero !== undefined) {
            expect(scaledParts(line.parts).length, `${each.id}: ${line.text}`).toBeGreaterThan(0);
          }
        }
      }
    }
    for (const id of Object.keys(STATUS_DEFINITIONS)) {
      expect(leaks(describeStatus(id, undefined, EN_WORDS, EN_NAMES)), id).toBe(false);
    }
  });
});

describe("elite skills (#459)", () => {
  it("says Elite before the type, as GW1 does, and only for an elite", () => {
    const barrage = describeSkill(skill("ranger.barrage"), undefined, EN_WORDS, EN_NAMES);
    expect(barrage.typeText).toBe("Elite Attack.");
    expect(barrage.elite).toBe(true);
    const fireball = describeSkill(skill("elementalist.fireball"), undefined, EN_WORDS, EN_NAMES);
    expect(fireball.typeText).toBe("Spell.");
    expect(fireball.elite).toBe(false);
  });
});

describe("signets and shouts (#524)", () => {
  it("names the type first, as GW1 does", () => {
    expect(
      describeSkill(skill("warrior.healing-signet"), undefined, EN_WORDS, EN_NAMES).typeText,
    ).toBe("Signet.");
    expect(
      describeSkill(skill("warrior.watch-yourself"), undefined, EN_WORDS, EN_NAMES).typeText,
    ).toBe("Shout.");
    expect(
      describeSkill(skill("necromancer.malaise"), undefined, EN_WORDS, EN_NAMES).typeText,
    ).toBe("Hex Spell.");
  });

  it("names a pet attack, and its bonus as an attack skill's (#1046)", () => {
    const brutal = describeSkill(
      skill("ranger.brutal-strike"),
      new Map([["ranger.beast-mastery", 12]]),
      EN_WORDS,
      EN_NAMES,
    );
    expect(brutal.typeText).toBe("Pet Attack.");
    expect(brutal.effects.map((effect) => effect.text)).toEqual([
      "+29 damage",
      "If target is below 50% Health: +29 damage",
    ]);
  });

  it("says Healing Signet is free and what it costs in armor while activating", () => {
    const description = describeSkill(
      skill("warrior.healing-signet"),
      undefined,
      EN_WORDS,
      EN_NAMES,
    );
    expect(description.cost).toBe("Free");
    expect(description.effects.map((effect) => effect.text)).toEqual([
      "Heals for 82",
      "While activating: -40 armor",
    ]);
  });

  it("says a shout reaches allies in earshot, and when its effect ends", () => {
    const description = describeSkill(
      skill("warrior.watch-yourself"),
      new Map([["warrior.tactics", 12]]),
      EN_WORDS,
      EN_NAMES,
    );
    expect(description.targetText).toBe("Allies in earshot");
    expect(description.rangeText).toBe("350 radius");
    expect(description.castTime).toBe("Instant");
    expect(description.effects[0]?.text).toBe(
      "Applies Watch Yourself! for 10s (+21 armor, ends after 3 incoming attacks)",
    );
  });
});

describe("describeSkill at a primary attribute's rank (#531)", () => {
  it("shows Expertise's cost with the base in brackets", () => {
    const broadHead = skill("ranger.broad-head-arrow");
    expect(
      describeSkill(broadHead, new Map([["ranger.expertise", 12]]), EN_WORDS, EN_NAMES).cost,
    ).toBe("5 energy (10)");
  });

  it("shows Fast Casting's activation with the base in brackets", () => {
    const malaise = skill("necromancer.malaise");
    expect(
      describeSkill(malaise, new Map([["mesmer.fast-casting", 12]]), EN_WORDS, EN_NAMES).castTime,
    ).toBe("1.1s (2s)");
  });

  it("shows Fast Casting's signet activation too (#1100)", () => {
    const signet = skill("common.resurrection-signet");
    expect(
      describeSkill(signet, new Map([["mesmer.fast-casting", 12]]), EN_WORDS, EN_NAMES).castTime,
    ).toBe("1.7s (3s)");
  });

  it("shows the base alone when the rank changes nothing", () => {
    const broadHead = skill("ranger.broad-head-arrow");
    const fireball = skill("elementalist.fireball");
    expect(describeSkill(broadHead, new Map(), EN_WORDS, EN_NAMES).cost).toBe("10 energy");
    expect(
      describeSkill(fireball, new Map([["ranger.expertise", 12]]), EN_WORDS, EN_NAMES).cost,
    ).toBe("10 energy");
    expect(
      describeSkill(fireball, new Map([["mesmer.fast-casting", 12]]), EN_WORDS, EN_NAMES).castTime,
    ).toBe("1.5s");
  });
});

describe("Spawning Power in the tooltip (#1098)", () => {
  it("lengthens a weapon spell's duration, the base in brackets", () => {
    const quickening = skill("ritualist.weapon-of-quickening");
    const line = (rank: number) =>
      describeSkill(
        quickening,
        new Map([
          ["ritualist.spawning-power", rank],
          ["ritualist.communing", 12],
        ]),
        EN_WORDS,
        EN_NAMES,
      ).effects[0]?.text;
    expect(line(12)).toMatch(/^Applies Weapon of Quickening for 31s \(21s\) \(/);
    expect(line(0)).toMatch(/^Applies Weapon of Quickening for 21s \(/);
  });

  it("leaves a status that is no weapon spell alone", () => {
    const unguent = skill("ranger.troll-unguent");
    expect(
      describeSkill(unguent, new Map([["ritualist.spawning-power", 12]]), EN_WORDS, EN_NAMES)
        .effects[0]?.text,
    ).toMatch(/^Applies Regeneration for 13s \(/);
  });
});

describe("an ender said to its holder (#1841)", () => {
  it("has a second person for every trigger phrase", () => {
    for (const phrase of Object.values(EN_WORDS.triggerWhen)) {
      expect(() => secondPerson(phrase, EN_WORDS), phrase).not.toThrow();
    }
    expect(secondPerson("has its Health dropped below 25% by damage", EN_WORDS)).toBe(
      "have your Health dropped below 25% by damage",
    );
    expect(secondPerson("has a chant or shout end on it", EN_WORDS)).toBe(
      "have a chant or shout end on you",
    );
    expect(() => secondPerson("prevents a knockdown", EN_WORDS)).toThrow();
  });

  it("reads 'ends if you' on a self-buff and 'ends if it' on a hex", () => {
    expect(describeStatus("illusion-of-weakness", undefined, EN_WORDS, EN_NAMES)).toContain(
      "ends if you have your Health dropped below 25% by damage",
    );
    expect(describeStatus("pacifism", undefined, EN_WORDS, EN_NAMES)).toContain(
      "ends if it takes damage or life steal from a foe",
    );
  });
});

describe("Predatory Bond, said to the Ranger who casts it (#1865)", () => {
  it("heals you when your pet hits, not when you do", () => {
    const skill = getSkill("ranger.predatory-bond");
    expect(skill).toBeDefined();
    const text =
      skill === undefined
        ? ""
        : describeSkill(skill, undefined, EN_WORDS, EN_NAMES)
            .effects.map((effect) => effect.text)
            .join(" ");
    expect(text).toContain("your pet's attacks heal you for 25");
    expect(text).not.toContain("your physical attacks");
    expect(text).not.toContain("Heals its owner");
  });
});

describe("party-wide condition and hex moves (#1954)", () => {
  const texts = (id: string, attributeId: string): string[] =>
    describeSkill(skill(id), new Map([[attributeId, 12]]), EN_WORDS, EN_NAMES).effects.map(
      ({ text }) => text,
    );

  it("says what each moves, strips or gives, at rank 12", () => {
    expect(texts("monk.martyr", "")).toEqual([
      "Take all conditions from your allies, with the time each has left",
    ]);
    expect(texts("monk.divert-hexes", "monk.protection-prayers")).toEqual([
      "Removes up to 3 hexes",
      "Removes one condition for each hex removed (max 3)",
      "Heals 63 for each hex removed",
    ]);
    expect(texts("mesmer.mirror-of-disenchantment", "")).toEqual([
      "Removes 1 enchantment",
      "All its party members lose that same enchantment",
    ]);
    expect(texts("mesmer.extend-conditions", "mesmer.inspiration-magic")).toEqual([
      "Nearby foes get the target's conditions, with 81% more time (max 30s)",
    ]);
    expect(texts("mesmer.hex-eater-signet", "mesmer.inspiration-magic")).toEqual([
      "Removes 1 hex",
      "Up to 4 adjacent allies with a hex lose 1 hex",
      "Gain 3 energy for each hex removed",
    ]);
  });
});

describe("blocks that pay or pay off (#1974)", () => {
  const texts = (id: string, attributeId: string): string[] =>
    describeSkill(skill(id), new Map([[attributeId, 12]]), EN_WORDS, EN_NAMES).effects.map(
      ({ text }) => text,
    );

  it("says what each block costs or gives, at rank 12", () => {
    expect(texts("mesmer.distortion", "mesmer.illusion-magic")).toEqual([
      "For 4s, 75% chance to block attacks. Each block costs you 2 Energy or this ends",
    ]);
    expect(texts("monk.shield-guardian", "monk.protection-prayers")).toEqual([
      "Applies Shield Guardian for 3s (75% chance to block attacks, ends after it takes effect once. When you block, you and allies in earshot are healed for 30)",
    ]);
    expect(texts("ranger.glass-arrows", "ranger.expertise")).toEqual([
      "For 30s, bow attacks deal 16 more damage, foes that block your bow attacks get Bleeding for 18s",
    ]);
    expect(texts("warrior.furious-axe", "warrior.axe-mastery")).toEqual([
      "+29 damage",
      "If blocked: gain 3 strikes of adrenaline",
    ]);
    expect(texts("warrior.leviathans-sweep", "warrior.strength")).toEqual([
      "+17 damage",
      "If blocked: knocks down for 2s",
      "If blocked: deals 29 damage",
    ]);
  });
});

describe("enchantment party moves (#1975)", () => {
  /** `id`'s lines at rank 12 of its attribute. */
  const texts = (id: string): string[] => {
    const { attributeId } = skill(id);
    const ranks = new Map(attributeId === undefined ? [] : [[attributeId, 12]]);
    return describeSkill(skill(id), ranks, EN_WORDS, EN_NAMES).effects.map(({ text }) => text);
  };

  it("says what each strips, cheapens or costs, at rank 12 (#2158: 0.8s, unrounded)", () => {
    expect(texts("monk.air-of-enchantment")).toEqual([
      "Applies Air of Enchantment for 9s " +
        "(enchantments cast on the bearer cost 10 less Energy, minimum 1)",
    ]);
    expect(texts("necromancer.order-of-apostasy")).toEqual([
      "Applies Order of Apostasy for 5s (foes your physical attacks hit lose 1 enchantment, " +
        "for each Monk enchantment removed, Order of Apostasy's caster loses 4% maximum Health)",
    ]);
    expect(texts("assassin.dark-apostasy")).toEqual([
      "Applies Dark Apostasy for 14s (every time you land a critical hit: removes 1 enchantment " +
        "from your target, if one is removed, you lose 4 Energy or it ends)",
    ]);
    expect(texts("necromancer.jaundiced-gaze")).toEqual([
      "Removes 1 enchantment",
      "If it removes an enchantment: applies Jaundiced Gaze to you for 16s " +
        "(your next enchantment costs 8 less Energy (minimum 0) and casts 0.8s faster)",
    ]);
  });
});

describe("Tactics stances that pay on a block (#1978)", () => {
  const texts = (id: string): string[] =>
    describeSkill(skill(id), new Map([["warrior.tactics", 12]]), EN_WORDS, EN_NAMES).effects.map(
      ({ text }) => text,
    );

  it("says which attacks each blocks and what it pays, at rank 12", () => {
    expect(texts("warrior.wary-stance")).toEqual([
      "For 5s, 100% chance to block attack skills, ends if you use a skill. Whenever you block: gain 1 strike of adrenaline. Whenever you block: gain 5 energy",
    ]);
    expect(texts("warrior.soldiers-defense")).toEqual([
      "For 5s, 75% chance to block attacks while under a shout or a chant. Whenever you block: gain 1 strike of adrenaline",
    ]);
    expect(texts("warrior.defensive-stance")).toEqual([
      "For 4s, 75% chance to block attacks. When it ends: gain 1 strike of adrenaline for each melee attack skill on your bar (at most 3)",
    ]);
    expect(texts("warrior.auspicious-parry")).toEqual([
      "For 8s, 100% chance to block attacks, ends after 1 incoming attack. When it ends: gain 3 strikes of adrenaline",
    ]);
  });
});

describe("Elementalist self-buffs (#1984)", () => {
  const texts = (id: string): string[] =>
    describeSkill(
      skill(id),
      new Map([["elementalist.energy-storage", 12]]),
      EN_WORDS,
      EN_NAMES,
    ).effects.map(({ text }) => text);

  it("says the conjure's weapon, Ether Prodigy's end and Ether Renewal's count", () => {
    expect(texts("elementalist.conjure-flame")).toEqual([
      "Applies Conjure Flame for 60s (while you wield a fire weapon, foes your attacks hit take 17 fire damage)",
    ]);
    expect(texts("elementalist.ether-prodigy")).toEqual([
      "Removes all enchantments",
      "Applies Ether Prodigy for 18s (+6 Energy regeneration. When it ends: lose 2 Health for each point of Energy you have)",
    ]);
    expect(texts("elementalist.ether-renewal")).toEqual([
      "Applies Ether Renewal for 10s (whenever you cast a spell: gain 3 energy for each enchantment on you. Whenever you cast a spell: heals 17 Health for each enchantment on you)",
    ]);
  });
});

describe("minion care (#1986)", () => {
  const texts = (id: string): string[] =>
    describeSkill(
      skill(id),
      new Map([
        ["necromancer.death-magic", 12],
        ["necromancer.blood-magic", 12],
      ]),
      EN_WORDS,
      EN_NAMES,
    ).effects.map(({ text }) => text);

  it("says who it reaches and what each costs, at rank 12", () => {
    expect(texts("necromancer.blood-of-the-master")).toEqual([
      "You sacrifice 5% of your maximum health",
      "All allied minions gain 99 Health; you sacrifice 2% of your maximum health per minion",
    ]);
    expect(texts("necromancer.veratas-sacrifice")).toEqual([
      "You sacrifice 15% of your maximum health",
      "Your minions gain Verata's Sacrifice for 9s (+10 Health regeneration) " +
        "and transfer all their conditions to you",
      "If you control 3 or fewer minions: this skill recharges instantly",
    ]);
    expect(texts("necromancer.dark-bond")).toEqual([
      "Applies Dark Bond for 54s (75% of the damage you take goes to your closest minion)",
    ]);
    expect(texts("necromancer.jagged-bones")).toEqual([
      "Applies Jagged Bones for 60s " +
        "(when it dies, 1 Jagged Horror (level 12, 320 Health) stands up in its place)",
    ]);
    // Feast for the Dead's target is one of them, and left out.
    expect(texts("necromancer.feast-for-the-dead")[0]).toMatch(/^Your other minions/);
  });

  it("says whose a taken minion is, and what rises from Malign Intervention (#2092)", () => {
    expect(texts("necromancer.veratas-gaze")).toEqual([
      "Target minion with a master becomes masterless; a masterless one becomes yours and is healed for 76 Health",
      "50% failure chance with Death Magic 4 or less",
    ]);
    expect(texts("necromancer.veratas-aura")).toEqual([
      "You sacrifice 33% of your maximum health",
      "Applies Verata's Aura for 264s (the minions you took become masterless when it ends)",
      "Foe minions in the area become your minions while you bear Verata's Aura",
      "50% failure chance with Death Magic 4 or less",
    ]);
    expect(texts("necromancer.malign-intervention")).toEqual([
      "Applies Malign Intervention for 17s (−20% healing, when the bearer dies, " +
        "1 Bone Horror (level 14, 360 Health) rises where it fell, masterless)",
    ]);
  });
});

describe("Mesmer energy and utility (#2132)", () => {
  const texts = (id: string, attributeId: string): string[] =>
    describeSkill(skill(id), new Map([[attributeId, 12]]), EN_WORDS, EN_NAMES).effects.map(
      ({ text }) => text,
    );

  it("says the Energy threshold, the renewal at a foe and the recharge, at rank 12", () => {
    expect(texts("mesmer.ether-signet", "mesmer.inspiration-magic")).toEqual([
      "If you have less than 9 Energy: gain 18 energy",
    ]);
    expect(texts("mesmer.lyssas-aura", "mesmer.inspiration-magic")).toEqual([
      "Applies Lyssa's Aura for 10s " +
        "(+4 Energy regeneration, reapplied whenever you cast a spell on a foe)",
    ]);
    // At its caster's rank (#2328): none at Inspiration 0, a range unread.
    expect(
      describeStatus("lyssas-aura", new Map([["mesmer.inspiration-magic", 0]]), EN_WORDS, EN_NAMES),
    ).toBe("reapplied whenever you cast a spell on a foe");
    expect(describeStatus("blood-is-power", undefined, EN_WORDS, EN_NAMES)).toBe(
      "+3...5 Energy regeneration",
    );
    expect(texts("mesmer.persistence-of-memory", "mesmer.fast-casting")).toEqual([
      "Applies Persistence of Memory for 17s " +
        "(whenever you have a spell interrupted: that skill recharges instantly)",
    ]);
    expect(texts("mesmer.power-return", "mesmer.fast-casting")).toEqual([
      "Interrupts the target's spell or chant, if they are casting one",
      "If it interrupts a skill: target gains 6 energy",
    ]);
    expect(texts("mesmer.signet-of-midnight", "")).toEqual([
      "Applies Blind for 15s (90% of attacks miss)",
      "You gain Blind for 15s (90% of attacks miss)",
    ]);
  });

  it("says the Energy threshold at the caster's rank", () => {
    expect(texts("mesmer.ether-signet", "mesmer.domination-magic")).toEqual([
      "If you have less than 5 Energy: gain 10 energy",
    ]);
  });
});

describe("Elementalist auras (#2095)", () => {
  const texts = (id: string): string[] =>
    describeSkill(
      skill(id),
      new Map([
        ["elementalist.earth-magic", 12],
        ["elementalist.water-magic", 12],
      ]),
      EN_WORDS,
      EN_NAMES,
    ).effects.map(({ text }) => text);

  it("says what each blocks, who the Overcast reaches and what strikes back, at rank 12", () => {
    expect(texts("elementalist.magnetic-aura")).toEqual([
      "Applies Magnetic Aura for 7s (blocks the next attack, the next time it blocks, the foe who dealt it takes 42 damage)",
      "If you are Overcast: party members in earshot gain Magnetic Aura for 7s (blocks the next attack, the next time it blocks, the foe who dealt it takes 42 damage)",
    ]);
    expect(texts("elementalist.swirling-aura")).toEqual([
      "Applies Swirling Aura for 6s (+5 Health regeneration, 50% chance to block projectiles)",
      "If you are Overcast: party members in earshot gain Swirling Aura for 6s (+5 Health regeneration, 50% chance to block projectiles)",
    ]);
    expect(texts("elementalist.magnetic-surge")).toEqual([
      "Deals 63 damage",
      "If you are Overcast: allies in earshot around you gain Magnetic Surge for 4s (100% chance to block attacks, ends after 1 incoming attack)",
    ]);
    expect(texts("elementalist.sliver-armor")).toEqual([
      "Applies Sliver Armor for 10s (45% chance to block attacks, the nearest of nearby foes takes 29 earth damage whenever you are targeted by a foe's spell or attack)",
    ]);
  });

  it("says Marksman's Wager costs your energy, Oath Shot recharges the others (#2133)", () => {
    const texts = (id: string) =>
      describeSkill(skill(id), undefined, EN_WORDS, EN_NAMES).effects.map(({ text }) => text);
    expect(texts("ranger.marksmans-wager")).toEqual([
      "For 18s, whenever your arrows hit: gain 9 energy. Whenever your arrows fail to hit: you lose 10 energy",
    ]);
    expect(texts("ranger.oath-shot")).toContain("Recharges all your other skills");
  });
});

describe("Assassin chain and Paradox tools (#2134)", () => {
  const texts = (id: string): string[] =>
    describeSkill(
      skill(id),
      new Map([
        ["assassin.deadly-arts", 12],
        ["assassin.shadow-arts", 12],
      ]),
      EN_WORDS,
      EN_NAMES,
    ).effects.map(({ text }) => text);

  it("says what each frees, topples, hastens, disables and leaves unblockable, at rank 12", () => {
    expect(texts("assassin.way-of-the-empty-palm")).toEqual([
      "Applies Way of the Empty Palm for 13s (your off-hand and dual attacks cost 0 Energy and recharge 45% faster)",
    ]);
    expect(texts("assassin.mark-of-instability")).toEqual([
      "Applies Mark of Instability for 20s (the next time it is hit by a dual attack of its caster's: knocks down for 2s)",
    ]);
    expect(texts("assassin.deadly-paradox")).toEqual([
      "All of your other attack skills are disabled for 10 seconds",
      "For 13s, your Assassin skills cast 33% faster and recharge 33% faster",
    ]);
    expect(texts("assassin.wastrels-collapse")).toEqual([
      "Shadow steps to the target",
      "If target is not using a skill: knocks down for 2s",
      "Your non-dagger attack skills are disabled for 10 seconds",
    ]);
    expect(texts("assassin.unseen-fury")).toEqual(["For 51s, cannot be blocked by Blinded foes"]);
  });
});

describe("Mesmer interrupts (#2165)", () => {
  const texts = (id: string): string[] =>
    describeSkill(
      skill(id),
      new Map([["mesmer.domination-magic", 12]]),
      EN_WORDS,
      EN_NAMES,
    ).effects.map(({ text }) => text);

  it("says the disable per signet, the one on foes in the area and the hex's second interrupt", () => {
    expect(texts("mesmer.power-lock")).toEqual([
      "Interrupts the target's spell or chant, if they are casting one",
      "The interrupted skill is disabled for 11 seconds",
    ]);
    expect(texts("mesmer.signet-of-distraction")).toEqual([
      "Interrupts the target's spell, if they are casting one",
      "The interrupted skill is disabled for 4 seconds for each signet you have equipped",
    ]);
    expect(texts("mesmer.complicate")).toEqual([
      "Interrupts the target's skill, if they are using one",
      "The interrupted skill is disabled for 11 seconds",
      "If it interrupts a skill: foes in the area holding that skill have it disabled for 11 seconds",
    ]);
    expect(texts("mesmer.web-of-disruption")).toEqual([
      "Interrupts the target's action: a skill or an attack",
      "Applies Web of Disruption for 10s " +
        "(when it ends: interrupts the target's action: a skill or an attack)",
    ]);
  });
});

describe("Necromancer steals and Demonic Flesh (#2313)", () => {
  const texts = (id: string): string[] =>
    describeSkill(
      skill(id),
      new Map([
        ["necromancer.blood-magic", 12],
        ["necromancer.curses", 12],
      ]),
      EN_WORDS,
      EN_NAMES,
    ).effects.map(({ text }) => text);

  it("says a steal in a splash as the caster's, from those reached", () => {
    expect(texts("necromancer.unholy-feast")).toEqual([
      "Steals up to 54 Health from up to 3 foes in the area",
    ]);
    expect(texts("necromancer.feast-of-corruption")).toEqual([
      "Target and adjacent foes take 67 shadow damage",
      "Steals up to 34 Health from each of target and adjacent foes that has a hex",
    ]);
  });

  it("says Demonic Flesh's user as you, and the foes it strikes as the others", () => {
    expect(texts("necromancer.demonic-flesh")).toEqual([
      "Applies Demonic Flesh for 54s " +
        "(whenever you use a skill on a foe, other foes adjacent to you take 17 shadow damage)",
    ]);
  });

  it("says a one-second pulse as every second", () => {
    expect(texts("necromancer.weaken-knees")).toEqual([
      "Applies Weaken Knees for 13s " +
        "(−3 Health degeneration, every second: if target is moving: deals 17 damage)",
    ]);
  });
});

describe("a hex's own-skill modifiers name the hexed foe (#2337)", () => {
  it("says the target's skills on a hex", () => {
    expect(describeStatus("rust", undefined, EN_WORDS, EN_NAMES)).toBe(
      "the target's signets take 2× as long to cast",
    );
    expect(describeStatus("enchanters-conundrum", undefined, EN_WORDS, EN_NAMES)).toBe(
      "the target's enchantments take 2...2.8× as long to cast",
    );
  });

  it("keeps your skills on anything else", () => {
    expect(describeStatus("glyph-of-energy", undefined, EN_WORDS, EN_NAMES)).toBe(
      "+2 to elemental attributes, your next 3 spells cost 22 less energy, no Overcast",
    );
  });
});

describe("Empowerment's item clause (#2493)", () => {
  it("its status says the bonus holds only while holding an item", () => {
    expect(describeStatus("empowerment", undefined, EN_WORDS, EN_NAMES)).toMatch(
      /maximum energy while holding an item$/,
    );
  });

  it("its skill tooltip says 'holding an item' once", () => {
    const text = describeSkill(skill("ritualist.empowerment"), undefined, EN_WORDS, EN_NAMES)
      .effects.map((line) => line.text)
      .join(" ");
    expect(text.split("holding an item")).toHaveLength(2);
  });
});
