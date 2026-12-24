import { describe, expect, it } from "vitest";

import { RANGE_SPELL } from "../distances.js";
import { unarmedResolvedEquipment } from "../equipment/resolve.js";
import { MatchSimulation, type ParticipantSpec } from "../match/simulation.js";
import { createRng } from "../rng.js";
import { MINIMAL_GW_INSPIRED_PVP_V1 } from "../ruleset.js";
import { vec2, type Vec2 } from "../vec2.js";
import { payCost } from "./activation.js";
import { EN_NAMES, EN_WORDS } from "./describe-words.js";
import { describeSkill, describeStatus } from "./describe.js";
import { type CombatEvent, resolveSkillEffects } from "./effects.js";
import { effectiveMaxEnergy } from "./overcast.js";
import { NO_RANKS } from "./status.js";
import { combatantOf as get, damageTo, makeCombatant, skill, stepFor } from "./testing.js";
import { fireChangeTriggers, type SpreadGainedCondition } from "./triggers.js";
import type { Combatant } from "./types.js";

/**
 * Balthazar's Spirit (#2302): while maintained, the ally gains 2...5
 * adrenaline points, not strikes, in each adrenaline skill and 1 Energy
 * whenever a foe damages it.
 */
describe("Balthazar's Spirit (#2302)", () => {
  const RULES = MINIMAL_GW_INSPIRED_PVP_V1;
  const SMITING = "monk.smiting-prayers";
  /** A Paragon's adrenaline skill: 7 strikes, 175 points. */
  const ADRENAL = "paragon.wild-throw";
  const noSpread: SpreadGainedCondition = () => [];

  /** A Monk at Smiting `rank` maintains Balthazar's Spirit on ally `a`, whose pools are `pools`. */
  function scene(rank: number, pools: ReadonlyMap<string, number>) {
    const monk = makeCombatant({ id: "m", attributeRanks: new Map([[SMITING, rank]]) });
    const ally = makeCombatant({ id: "a", energy: 10, adrenaline: new Map(pools) });
    const foe = makeCombatant({ id: "f", team: 1 });
    payCost(skill("monk.balthazars-spirit"), monk);
    resolveSkillEffects({
      surroundings: new Map(),
      skill: skill("monk.balthazars-spirit"),
      caster: monk,
      targets: [ally],
      rng: createRng(1),
      rules: RULES.combat,
    });
    ally.statuses.drainChanges();
    return { monk, ally, foe, everyone: [monk, ally, foe] };
  }

  /** `foe` hits `bearer` once, and the triggers fire as the simulation's drain does. */
  function hit(bearer: Combatant, foe: Combatant, everyone: readonly Combatant[]): CombatEvent[] {
    bearer.statuses.recordDamageFromFoe(foe.id, "slashing", 20, false);
    return bearer.statuses.drainChanges().flatMap((change) =>
      fireChangeTriggers(bearer, change, noSpread, {
        sourceOf: (id) => everyone.find((combatant) => combatant.id === id),
        rng: createRng(1),
        rules: RULES.combat,
        surroundings: new Map(),
        usedSkill: undefined,
      }).flatMap(({ events }) => events),
    );
  }

  it("is maintained on an ally", () => {
    expect(skill("monk.balthazars-spirit")).toMatchObject({
      range: RANGE_SPELL,
      target: "single-ally",
      effects: [{ kind: "maintain-status", on: "target", statusId: "balthazars-spirit" }],
    });
  });

  it.each([
    [0, 2],
    [12, 4],
    [15, 5],
  ] as const)("at Smiting %i each hit gives %i points and 1 Energy", (rank, points) => {
    const { ally, foe, everyone } = scene(rank, new Map([[ADRENAL, 0]]));

    const events = hit(ally, foe, everyone);

    expect(ally.adrenaline.get(ADRENAL)).toBe(points);
    expect(ally.energy).toBe(11);
    expect(events).toContainEqual(
      expect.objectContaining({ kind: "adrenaline-gained", targetId: "a", strikes: points / 25 }),
    );
  });

  it("adds up hit by hit, a pool capped at its skill's cost", () => {
    const { ally, foe, everyone } = scene(12, new Map([[ADRENAL, 172]]));

    hit(ally, foe, everyone);
    expect(ally.adrenaline.get(ADRENAL)).toBe(175);
    hit(ally, foe, everyone);
    expect(ally.adrenaline.get(ADRENAL)).toBe(175);
    expect(ally.energy).toBe(12);
  });

  it("gives a bar with no adrenaline skill only the Energy", () => {
    const { ally, foe, everyone } = scene(12, new Map());

    const events = hit(ally, foe, everyone);

    expect(ally.energy).toBe(11);
    expect(events.some(({ kind }) => kind === "adrenaline-gained")).toBe(false);
  });

  it("says points, not strikes", () => {
    expect(
      describeStatus("balthazars-spirit", new Map([[SMITING, 12]]), EN_WORDS, EN_NAMES),
    ).toContain("4 adrenaline");
  });
});

/**
 * Signet of Suffering (#2333): "You suffer from Bleeding for 6 seconds.
 * The next Necromancer skill that targets a foe causes Bleeding for
 * 2...16 seconds."
 */
describe("Signet of Suffering (#2333)", () => {
  const RULES = MINIMAL_GW_INSPIRED_PVP_V1;
  const R12: ReadonlyMap<string, number> = new Map([["necromancer.blood-magic", 12]]);
  const R0: ReadonlyMap<string, number> = new Map();

  const SUFFERING = "necromancer.signet-of-suffering";
  const BARBS = "necromancer.barbs";
  const RITUAL = "necromancer.blood-ritual";
  const SHOVE = "warrior.shove";

  function spec(
    id: string,
    team: number,
    spawn: Vec2,
    skillBar: readonly string[],
    attributeRanks: ReadonlyMap<string, number>,
  ): ParticipantSpec {
    return {
      id,
      team,
      skillBar: [...skillBar],
      attributeRanks,
      equipment: unarmedResolvedEquipment(RULES.combat.armorReferenceLevel),
      maxHealth: 1e5,
      maxEnergy: 100,
      spawn,
      facing: 0,
    };
  }

  /**
   * Necromancer `n`, of team 0, with Signet of Suffering, Barbs, Blood
   * Ritual and Shove at `ranks`; `ally` beside it, `foe`, of team 1, at hand.
   */
  function arena(ranks: ReadonlyMap<string, number> = R12) {
    return new MatchSimulation({
      seed: "signet-of-suffering",
      participants: [
        spec("n", 0, vec2(0, 0), [SUFFERING, BARBS, RITUAL, SHOVE], ranks),
        spec("ally", 0, vec2(0, 30), [], R0),
        spec("foe", 1, vec2(30, 0), [], R0),
      ],
    });
  }

  /** `n` uses the skill in `slot` on `targetId`, and what follows for `seconds`. */
  function cast(match: MatchSimulation, slot: number, targetId: string, seconds = 1.5): void {
    match.setTarget("n", targetId);
    expect(match.requestSkill("n", slot)?.check).toEqual({ ok: true });
    stepFor(match, seconds);
  }

  it("bleeds its user for 6 s and waits for the next Necromancer skill on a foe", () => {
    const match = arena();
    cast(match, 0, "n", 0.1);
    const n = get(match, "n");
    expect(n.statuses.get("bleeding")?.durationSeconds).toBe(6);
    expect(n.statuses.has("signet-of-suffering")).toBe(true);
  });

  it.each([
    [R12, 13],
    [R0, 2],
  ])("a Necromancer hex on a foe bleeds it, by Blood Magic, and spends it", (ranks, seconds) => {
    const match = arena(ranks);
    cast(match, 0, "n", 0.1);
    cast(match, 1, "foe");
    expect(get(match, "foe").statuses.get("bleeding")?.durationSeconds).toBe(seconds);
    expect(get(match, "n").statuses.has("signet-of-suffering")).toBe(false);
  });

  it("a Necromancer skill on an ally, or another profession's on a foe, leaves it", () => {
    const match = arena();
    cast(match, 0, "n", 0.1);
    cast(match, 2, "ally");
    expect(get(match, "ally").statuses.has("bleeding")).toBe(false);
    cast(match, 3, "foe");
    expect(get(match, "foe").statuses.has("bleeding")).toBe(false);
    expect(get(match, "n").statuses.has("signet-of-suffering")).toBe(true);
  });

  it("fires once", () => {
    const match = arena();
    cast(match, 0, "n", 0.1);
    cast(match, 1, "foe");
    get(match, "foe").statuses.remove("bleeding");
    stepFor(match, 5);
    cast(match, 1, "foe");
    expect(get(match, "foe").statuses.has("bleeding")).toBe(false);
  });

  it("used again while up, it bleeds its user again", () => {
    const match = arena();
    cast(match, 0, "n", 0.1);
    get(match, "n").statuses.remove("bleeding");
    stepFor(match, 4);
    cast(match, 0, "n", 0.1);
    const n = get(match, "n");
    expect(n.statuses.get("bleeding")?.durationSeconds).toBe(6);
    expect(n.statuses.has("signet-of-suffering")).toBe(true);
  });

  it("says what it waits for", () => {
    expect(describeStatus("signet-of-suffering", R12, EN_WORDS, EN_NAMES)).toContain(
      "the next time you use a Necromancer skill on a foe",
    );
  });
});

/**
 * A spell's "deals X damage, Y more if ..." is one hit in GW1 (#2330):
 * the bonus joins the base packet, so it is mitigated, capped and
 * triggers once. Holy and typeless damage ignore armor; earth, fire and
 * cold meet the reference armor at ×1; lightning pierces a quarter of it.
 */
describe("a spell's conditional bonus lands in the same hit (#2330)", () => {
  const RULES = MINIMAL_GW_INSPIRED_PVP_V1;
  const ATTRIBUTES = [
    "monk.smiting-prayers",
    "elementalist.air-magic",
    "elementalist.earth-magic",
    "elementalist.fire-magic",
    "elementalist.water-magic",
  ];

  function caster(rank: number): Combatant {
    return makeCombatant({
      id: "c",
      attributeRanks: new Map(ATTRIBUTES.map((id) => [id, rank])),
      energy: 50,
    });
  }

  /** A foe for whom each skill's condition holds, or does not. */
  function foe(condition: string, holds: boolean): Combatant {
    const target = makeCombatant({ id: "f", team: 1, maxHealth: 1e4, health: 1e4, energy: 0 });
    if (!holds) {
      target.energy = 100;
      return target;
    }
    switch (condition) {
      case "attacking":
        target.attack = { targetId: "c", swingElapsed: 0, unreachableSeconds: 0 };
        break;
      case "down":
        target.knockdownRemaining = 2;
        break;
      case "moving":
        target.moving = true;
        break;
      case "water-hex":
        target.statuses.apply("ice-spikes", 10, "c", NO_RANKS);
        break;
      case "less-energy":
        break;
    }
    return target;
  }

  it.each([
    ["monk.smite", "attacking", 12, 76, 46],
    ["monk.smite", "attacking", 0, 20, 10],
    ["monk.spear-of-light", "attacking", 12, 101, 50],
    ["monk.spear-of-light", "attacking", 0, 41, 26],
    ["monk.holy-strike", "down", 12, 92, 46],
    ["monk.holy-strike", "down", 0, 20, 10],
    ["elementalist.mind-shock", "less-energy", 12, 109, 54],
    ["elementalist.mind-shock", "less-energy", 0, 26, 13],
    ["elementalist.mind-burn", "less-energy", 12, 102, 51],
    ["elementalist.mind-burn", "less-energy", 0, 30, 15],
    ["elementalist.mind-freeze", "less-energy", 12, 100, 50],
    ["elementalist.mind-freeze", "less-energy", 0, 20, 10],
    ["elementalist.aftershock", "down", 12, 142, 71],
    ["elementalist.aftershock", "down", 0, 30, 15],
    ["elementalist.teinais-crystals", "water-hex", 12, 72, 36],
    ["elementalist.teinais-crystals", "water-hex", 0, 40, 20],
    ["elementalist.lightning-bolt", "moving", 12, 106, 53],
    ["elementalist.lightning-bolt", "moving", 0, 13, 6],
  ] as const)(
    "%s on a foe %s, at rank %i: one hit of %i, else %i",
    (id, condition, rank, met, unmet) => {
      const strike = (holds: boolean) =>
        damageTo(
          resolveSkillEffects({
            skill: skill(id),
            caster: caster(rank),
            targets: [foe(condition, holds)],
            rng: createRng(1),
            rules: RULES.combat,
            surroundings: new Map(),
          }).events,
          "f",
        );
      expect(strike(true)).toEqual([met]);
      expect(strike(false)).toEqual([unmet]);
    },
  );

  it("words Smite's bonus as Mystic Twister's, on its hit's line", () => {
    const ranks = new Map([["monk.smiting-prayers", 12]]);
    expect(
      describeSkill(skill("monk.smite"), ranks, EN_WORDS, EN_NAMES).effects.map(({ text }) => text),
    ).toEqual(["Deals 46 holy damage; if target is attacking: +30"]);
  });
});

/**
 * The Elementalist skills the GW1 audit found diverging from the corpus
 * (#4212, epic #3973): costs, casts and exhaustion. Lightning Strike's
 * damage is `elementalist-necromancer-staples.test.ts`'s, Aftershock's
 * `elementalist-knockdown-staples.test.ts`'s.
 */
describe("Elementalist audit (#4212)", () => {
  function caster(): Combatant {
    return makeCombatant({
      id: "caster",
      attributeRanks: new Map([["elementalist.air-magic", 12]]),
      energy: 50,
    });
  }

  it.each([
    ["elementalist.gale", 10],
    ["elementalist.earthquake", 10],
    ["elementalist.breath-of-fire", 10],
    ["elementalist.ether-prodigy", 10],
    ["elementalist.second-wind", 5],
    ["elementalist.vapor-blade", 5],
  ])("%s adds %d exhaustion a use", (id, overcast) => {
    const elementalist = caster();
    payCost(skill(id), elementalist);
    expect(effectiveMaxEnergy(elementalist)).toBe(elementalist.maxEnergy - overcast);
  });
});
