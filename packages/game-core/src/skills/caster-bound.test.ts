import { describe, expect, it } from "vitest";

import type { MatchRules } from "../match-rules.js";
import { MatchSimulation } from "../match/simulation.js";
import { vec2 } from "../vec2.js";
import { EN_NAMES, EN_WORDS } from "./describe-words.js";
import { describeStatus } from "./describe.js";
import { isSelfOnlyStatus } from "./self-only.js";
import { getStatusDefinition, NO_RANKS, type StatusId, wholeSeconds } from "./status.js";
import { combatantOf as get, DT, specWith } from "./testing.js";

describe("a status only its caster bears (#2341)", () => {
  it.each([
    ["mist-form", true],
    ["dodge", true],
    ["vigorous-spirit", false],
    ["angelic-bond", false],
    ["backfire", false],
  ])("%s: %s", (id, selfOnly) => {
    expect(isSelfOnlyStatus(id)).toBe(selfOnly);
  });

  it.each([
    [
      "divine-boon",
      "whenever you cast a Protection Prayers or Divine Favor spell on an ally, that ally is healed for 15 and you lose 1 energy",
    ],
    [
      "mist-form",
      "33% less damage from foes with a Water Magic hex. Whenever you cast an elemental spell: you and non-spirit allies in earshot: heals for 210% of the spell's energy cost, under 80% Health",
    ],
    ["echo", "the next time you use a skill: that skill takes this skill's slot for 30 seconds"],
    [
      "feigned-neutrality",
      "+7 Health regeneration, +80 armor, ends if you hit with an attack, ends if you use a skill",
    ],
  ])("%s says you", (id, text) => {
    expect(describeStatus(id, undefined, EN_WORDS, EN_NAMES)).toBe(text);
  });

  it("leaves one an ally can bear to the bearer, and a hex to it", () => {
    expect(describeStatus("restful-breeze", undefined, EN_WORDS, EN_NAMES)).toBe(
      "+10 Health regeneration, ends if the bearer attacks, ends if the bearer uses a skill",
    );
    expect(describeStatus("vigorous-spirit", undefined, EN_WORDS, EN_NAMES)).toBe(
      "whenever it attacks or casts a spell: heals for 5",
    );
    expect(describeStatus("backfire", undefined, EN_WORDS, EN_NAMES)).toContain(
      "whenever it casts a spell",
    );
  });
});

/**
 * GW1 audit (#4165): the hexes the `Death` page lists end on every bearer
 * when their caster dies, and a modified duration rounds to a whole second.
 */
const SLOW: MatchRules = {
  victory: "kill-count",
  scoreToWin: 99,
  timeLimitSeconds: 600,
  deathRule: "resurrection-only",
  respawnSeconds: 1,
  respawnOnWave: false,
  deathPenalty: true,
};

/** The GW1 `Death` page's "Hexes that are automatically removed when the caster dies". */
const CASTER_BOUND: readonly StatusId[] = [
  "insidious-parasite",
  "life-siphon",
  "life-transfer",
  "parasitic-bond",
  "spinal-shivers",
  "mind-wrack",
  "expose-defenses",
  "siphon-speed",
  "siphon-strength",
];

const spec = specWith({ maxHealth: 500, maxEnergy: 100 });

/**
 * `id` burns, bleeds and sickens to death this tick: its siphons on two
 * foes regenerate it more than a burn alone takes (#4167).
 */
function kill(sim: MatchSimulation, id: string): void {
  const combatant = get(sim, id);
  for (const condition of ["burning", "bleeding", "poison", "disease"] as const) {
    combatant.statuses.apply(condition, 10, "x", NO_RANKS);
  }
  combatant.health = 0.2;
  sim.step(DT);
  expect(combatant.dead).toBe(true);
}

describe("caster-bound hexes (#4165)", () => {
  it.each(CASTER_BOUND)("%s ends when its caster dies", (id) => {
    expect(getStatusDefinition(id).endsOnSourceDeath).toBe(true);
  });

  it("flags no other status", () => {
    expect(getStatusDefinition("barbs").endsOnSourceDeath).toBe(false);
    expect(getStatusDefinition("life-siphon-regen").endsOnSourceDeath).toBe(false);
  });

  /** `n` hexes both warriors with every caster-bound hex and Barbs. */
  function hexed(): MatchSimulation {
    const sim = new MatchSimulation({
      seed: "caster-death-4165",
      matchRules: SLOW,
      participants: [
        spec("n", 0, vec2(0, 0)),
        spec("w", 1, vec2(300, 0)),
        spec("v", 1, vec2(300, 100)),
      ],
    });
    for (const target of ["w", "v"]) {
      for (const id of [...CASTER_BOUND, "barbs" as const]) {
        get(sim, target).statuses.apply(id, 30, "n", NO_RANKS);
      }
    }
    return sim;
  }

  it("comes off every bearer the tick its caster dies; Barbs stays", () => {
    const sim = hexed();
    kill(sim, "n");
    for (const target of ["w", "v"]) {
      const left = get(sim, target).statuses.active.map(({ id }) => id);
      expect(left).toEqual(["barbs"]);
    }
  });

  it("stays while its caster lives, and a hex by someone else stays at its death", () => {
    const sim = hexed();
    get(sim, "w").statuses.remove("life-siphon");
    get(sim, "w").statuses.apply("life-siphon", 30, "v", NO_RANKS);
    sim.step(DT);
    expect(get(sim, "v").statuses.has("life-siphon")).toBe(true);
    kill(sim, "n");
    expect(get(sim, "w").statuses.has("life-siphon")).toBe(true);
    expect(get(sim, "v").statuses.has("life-siphon")).toBe(false);
  });
});

describe("wholeSeconds (#4165)", () => {
  it("rounds a modified duration to a whole second, either way", () => {
    expect(wholeSeconds(11, 11 * 1.2)).toBe(13);
    // Barbed's 33% on a 7 s Bleeding: 9.31 s.
    expect(wholeSeconds(7, 7 * 1.33)).toBe(9);
    expect(wholeSeconds(8, 8 * 0.8)).toBe(6);
    expect(wholeSeconds(5, 5 * 1.5)).toBe(8);
  });

  it("leaves an unmodified duration as it is, fraction and all", () => {
    expect(wholeSeconds(6.37, 6.37)).toBe(6.37);
  });

  it("lands for 1 s rather than rounding to nothing, but keeps a full reduction at 0", () => {
    expect(wholeSeconds(1, 0.4)).toBe(1);
    expect(wholeSeconds(8, 0)).toBe(0);
  });
});
