import { describe, expect, it } from "vitest";

import { WEAPONS, type Weapon } from "../equipment/weapons.js";
import { unarmedResolvedEquipment, type ResolvedEquipment } from "../equipment/resolve.js";
import type { Polygon, Segment } from "../geometry.js";
import { createRng } from "../rng.js";
import { NO_RANKS } from "../skills/status.js";
import { PLAIN_BLOW, landBlow, weaponSnapshotOf } from "../skills/weapon-attack.js";
import { vec2, type Vec2 } from "../vec2.js";
import {
  BOUNDS,
  DT,
  ELEMENTALIST,
  fighter,
  RANGER,
  RULESET,
  WARRIOR,
} from "./bot/rules/test-support.js";
import { UPHILL } from "./layer-rules.js";
import {
  MatchSimulation,
  type Creature,
  type MatchLayers,
  type MatchSimulationOptions,
  type Participant,
  type ParticipantSpec,
} from "./simulation.js";

const FIREBALL = "elementalist.fireball";
const WARD = "elementalist.ward-against-melee";

const rect = (x: number, y: number, width: number, height: number): Polygon => [
  vec2(x, y),
  vec2(x + width, y),
  vec2(x + width, y + height),
  vec2(x, y + height),
];
const wall = (x: number, y: number, width: number, height: number): Segment[] => {
  const corners = rect(x, y, width, height);
  return corners.flatMap((a, at) => {
    const b = corners[(at + 1) % corners.length];
    return b === undefined ? [] : [{ a, b }];
  });
};
const WALL_ON_DECK = wall(698, 300, 4, 200);
const WALL_ON_GROUND = wall(238, 300, 4, 200);
const LAYERS: MatchLayers = {
  count: 2,
  ground: 0,
  pits: [],
  walls: [WALL_ON_GROUND, WALL_ON_DECK],
  decks: [{ layer: 1, footprint: rect(500, 300, 600, 200) }],
  transitions: [{ from: 0, to: 1, area: rect(350, 300, 170, 200), uphill: UPHILL.e, pace: 1 }],
  outline: undefined,
  deepWater: [[], []],
  shallowWater: [[], []],
  dropOffs: [],
};

function wielding(weapon: Weapon, attributeId: string): ResolvedEquipment {
  return {
    ...unarmedResolvedEquipment(RULESET.combat.armorReferenceLevel),
    mainHand: {
      weapon,
      attributeId,
      damageType: weapon.damageType,
      requirementMet: true,
      creatureDamageScale: undefined,
    },
  };
}

const swordOf = (): Partial<ParticipantSpec> => ({
  equipment: wielding(WEAPONS.sword, "warrior.swordsmanship"),
  attributeRanks: new Map([["warrior.swordsmanship", 12]]),
});
/** A bow reaching 200, dealing `damage` however it rolls. */
const bow = (damage = 80): Partial<ParticipantSpec> => ({
  equipment: wielding(
    { ...WEAPONS.flatbow, range: 200, damageMin: damage, damageMax: damage },
    "ranger.marksmanship",
  ),
  attributeRanks: new Map([["ranger.marksmanship", 12]]),
});

function spec(
  id: string,
  team: number,
  spawn: Vec2,
  layer: number,
  extra: Partial<ParticipantSpec> = {},
): ParticipantSpec {
  return fighter(id, team, RANGER, spawn, {
    layer,
    behaviour: undefined,
    skillBar: [null, null, null, null, null, null, null, null],
    ...extra,
  });
}

/** An Elementalist with `skillId` on its bar, on `layer`. */
function caster(
  id: string,
  team: number,
  spawn: Vec2,
  layer: number,
  skillId: string,
): ParticipantSpec {
  return fighter(id, team, ELEMENTALIST, spawn, {
    layer,
    behaviour: undefined,
    skillBar: [skillId, null, null, null, null, null, null, null],
  });
}

function arena(
  participants: readonly ParticipantSpec[],
  options: Partial<MatchSimulationOptions> = {},
): MatchSimulation {
  return new MatchSimulation({
    seed: "layer-combat",
    ruleset: RULESET,
    bounds: BOUNDS,
    walls: [],
    layers: LAYERS,
    participants,
    ...options,
  });
}

function get(sim: MatchSimulation, id: string): Participant {
  const found = sim.get(id);
  if (found === undefined) {
    throw new Error(`no participant ${id}`);
  }
  return found;
}

function run(sim: MatchSimulation, seconds: number): void {
  for (let i = 0; i < seconds / DT; i += 1) {
    sim.step(DT);
  }
}

const health = (sim: MatchSimulation, id: string): number => get(sim, id).combatant.health;

/** Whether `id` lost Health over `seconds`. */
function hurt(sim: MatchSimulation, id: string, seconds: number): boolean {
  const before = health(sim, id);
  run(sim, seconds);
  return health(sim, id) < before;
}

describe("melee across layers (ADR-0051)", () => {
  it("strikes on the same layer", () => {
    const sim = arena([
      spec("a", 0, vec2(600, 400), 1, swordOf()),
      spec("foe", 1, vec2(620, 400), 1),
    ]);
    sim.requestAttack("a", "foe");
    expect(hurt(sim, "foe", 2.5)).toBe(true);
  });

  it("does not strike a body at the same point on another layer", () => {
    const sim = arena(
      [spec("a", 0, vec2(600, 400), 0, swordOf()), spec("foe", 1, vec2(600, 400), 1)],
      { layers: { ...LAYERS, transitions: [] } },
    );
    sim.requestAttack("a", "foe");
    expect(hurt(sim, "foe", 2.5)).toBe(false);
  });

  it("walks the ramp to a foe on the deck, and strikes it there", () => {
    const sim = arena([
      spec("a", 0, vec2(300, 400), 0, swordOf()),
      spec("foe", 1, vec2(560, 400), 1),
    ]);
    sim.requestAttack("a", "foe");
    run(sim, 10);
    expect(get(sim, "a").layer).toBe(1);
    expect(health(sim, "foe")).toBeLessThan(get(sim, "foe").combatant.maxHealth);
  });

  it("reaches a body on a ramp from either layer it connects", () => {
    const sim = arena([
      spec("a", 0, vec2(430, 400), 0, swordOf()),
      spec("foe", 1, vec2(450, 400), 1),
    ]);
    sim.requestAttack("a", "foe");
    expect(hurt(sim, "foe", 2.5)).toBe(true);
  });

  it("strikes from a ramp a foe under the deck's footprint: the deck rule is for shots", () => {
    const sim = arena([
      spec("a", 0, vec2(510, 400), 1, swordOf()),
      spec("foe", 1, vec2(530, 400), 0),
    ]);
    sim.requestAttack("a", "foe");
    expect(hurt(sim, "foe", 2.5)).toBe(true);
    expect(get(sim, "a").position).toEqual(vec2(510, 400));
  });

  it("lets a melee skill land from there too, where a spell is refused", () => {
    const sim = arena([
      spec("a", 0, vec2(510, 400), 1, {
        ...swordOf(),
        skillBar: ["warrior.power-attack", null, null, null, null, null, null, null],
      }),
      spec("foe", 1, vec2(530, 400), 0),
    ]);
    sim.setTarget("a", "foe");
    sim.requestSkill("a", 0);
    expect(hurt(sim, "foe", 1.5)).toBe(true);
    expect(get(sim, "a").position).toEqual(vec2(510, 400));
    const spell = arena([
      caster("a", 0, vec2(510, 400), 1, FIREBALL),
      spec("foe", 1, vec2(530, 400), 0),
    ]);
    spell.setTarget("a", "foe");
    spell.requestSkill("a", 0);
    expect(get(spell, "a").combatant.cast.activeCast).toBeUndefined();
  });

  it("fails a melee skill whose foe leaves its floor in the wind-up, ready again at once (#5828)", () => {
    const POWER_ATTACK = "warrior.power-attack";
    // Under the deck, its foe at the top of the ramp: on both floors
    // until it takes a step.
    const sim = arena([
      spec("a", 0, vec2(535, 400), 0, {
        ...swordOf(),
        skillBar: [POWER_ATTACK, null, null, null, null, null, null, null],
      }),
      spec("foe", 1, vec2(512, 400), 1),
    ]);
    sim.setTarget("a", "foe");
    sim.requestSkill("a", 0);
    run(sim, DT);
    const cast = get(sim, "a").combatant.cast;
    expect(cast.activeCast?.skillId).toBe(POWER_ATTACK);
    sim.walkTo("foe", vec2(560, 400), 1);
    const kinds: string[] = [];
    for (let i = 0; cast.isCasting && i < 3 / DT; i += 1) {
      kinds.push(...sim.step(DT).log.flatMap((entry) => entry.events.map(({ kind }) => kind)));
    }
    expect(kinds).toEqual(["attack-obstructed"]);
    expect(cast.rechargeRemaining.has(POWER_ATTACK)).toBe(false);
  });

  it("stops striking when its foe climbs off its floor", () => {
    const sim = arena([
      spec("a", 0, vec2(300, 400), 0, {
        ...swordOf(),
        behaviour: { kind: "auto-attack", targeting: { kind: "nearest-enemy" }, reach: 60 },
      }),
      spec("foe", 1, vec2(320, 400), 0),
    ]);
    run(sim, 0.5);
    sim.walkTo("foe", vec2(600, 400), 1);
    run(sim, 2);
    const after = health(sim, "foe");
    expect(get(sim, "foe").layer).toBe(1);
    run(sim, 0.5);
    expect(health(sim, "foe")).toBe(after);
  });
});

describe("shadow steps across layers (#4736)", () => {
  const RADIUS = RULESET.collision.playerRadius;
  /** An assassin with Dark Prison, a shadow step to the target foe, and a sword. */
  const stepper = (spawn: Vec2, layer: number): ParticipantSpec =>
    spec("sin", 0, spawn, layer, {
      ...swordOf(),
      skillBar: ["assassin.dark-prison", null, null, null, null, null, null, null],
      attributeRanks: new Map([
        ["assassin.shadow-arts", 12],
        ["warrior.swordsmanship", 12],
      ]),
    });

  /** `sin` Dark Prisons `foe`, and the step lands. */
  function step(sim: MatchSimulation): void {
    sim.setTarget("sin", "foe");
    expect(sim.requestSkill("sin", 0)?.check).toEqual({ ok: true });
    for (let i = 0; i < 100; i += 1) {
      if (
        sim.step(DT).log.some(({ events }) => events.some(({ kind }) => kind === "shadow-stepped"))
      ) {
        return;
      }
    }
    throw new Error("the step never landed");
  }

  it("lands a step from the ground on the deck, beside the foe, and its next blow lands", () => {
    const sim = arena([stepper(vec2(600, 650), 0), spec("foe", 1, vec2(600, 400), 1)]);
    step(sim);
    expect(get(sim, "sin").layer).toBe(1);
    expect(get(sim, "sin").position.x).toBeCloseTo(600, 0);
    expect(get(sim, "sin").position.y).toBeCloseTo(400 + 2 * RADIUS, 0);
    sim.requestAttack("sin", "foe");
    expect(hurt(sim, "foe", 2.5)).toBe(true);
  });

  it("lands a step from the deck on the ground, beside the foe", () => {
    const sim = arena([stepper(vec2(600, 400), 1), spec("foe", 1, vec2(600, 650), 0)]);
    step(sim);
    expect(get(sim, "sin").layer).toBe(0);
    expect(get(sim, "sin").position.x).toBeCloseTo(600, 0);
    expect(get(sim, "sin").position.y).toBeCloseTo(650 - 2 * RADIUS, 0);
  });

  it("lands on the foe's spot, on the deck, when the spot beside it is off the deck", () => {
    const sim = arena([stepper(vec2(600, 700), 0), spec("foe", 1, vec2(600, 490), 1)]);
    step(sim);
    const sin = get(sim, "sin");
    expect(sin.layer).toBe(1);
    expect(sin.position.y).toBeLessThanOrEqual(500);
    expect(Math.hypot(sin.position.x - 600, sin.position.y - 490)).toBeLessThanOrEqual(
      2 * RADIUS + 1,
    );
  });
});

describe("sight across layers (ADR-0051)", () => {
  /** Whether a Fireball goes off at once, in range and in sight. */
  const casts = (from: Vec2, fromLayer: number, to: Vec2, toLayer: number): boolean => {
    const sim = arena([caster("a", 0, from, fromLayer, FIREBALL), spec("foe", 1, to, toLayer)]);
    sim.setTarget("a", "foe");
    sim.requestSkill("a", 0);
    return get(sim, "a").combatant.cast.activeCast !== undefined;
  };

  it("stops a ground shot at a bridge's support, but not a shot from the deck over it", () => {
    expect(casts(vec2(200, 400), 0, vec2(300, 400), 0)).toBe(false);
    expect(casts(vec2(530, 400), 1, vec2(200, 400), 0)).toBe(true);
  });

  it("uses that layer's walls on one layer", () => {
    expect(casts(vec2(650, 400), 1, vec2(750, 400), 1)).toBe(false);
    expect(casts(vec2(650, 400), 0, vec2(750, 400), 0)).toBe(true);
  });

  it("reads the upper layer's walls alone, from above", () => {
    expect(casts(vec2(530, 400), 1, vec2(200, 400), 0)).toBe(true);
  });

  it("reads the lower layer's walls alone, from below", () => {
    expect(casts(vec2(200, 400), 0, vec2(530, 400), 1)).toBe(false);
  });

  it("sees across a ground ramp's rim, which stops walking only (#2975)", () => {
    expect(casts(vec2(430, 250), 0, vec2(430, 550), 0)).toBe(true);
    expect(casts(vec2(430, 250), 0, vec2(430, 400), 1)).toBe(true);
    const sim = arena([spec("a", 0, vec2(430, 250), 0, bow()), spec("foe", 1, vec2(430, 400), 1)]);
    sim.requestAttack("a", "foe");
    expect(hurt(sim, "foe", 4)).toBe(true);
    expect(get(sim, "a").position.y).toBeLessThan(300);
  });

  it("does not let a deck shoot a target under its footprint", () => {
    expect(casts(vec2(600, 400), 1, vec2(640, 400), 0)).toBe(false);
  });

  it("does not let a target on a deck be shot from under it", () => {
    expect(casts(vec2(600, 400), 0, vec2(640, 400), 1)).toBe(false);
  });

  it("lets a shot past the footprint cross layers", () => {
    expect(casts(vec2(1200, 400), 0, vec2(1000, 400), 1)).toBe(true);
  });

  it("names the layers a shot is drawn between (#2972)", () => {
    const sim = arena([spec("a", 0, vec2(530, 400), 1, bow()), spec("foe", 1, vec2(430, 400), 0)]);
    sim.requestAttack("a", "foe");
    for (let t = 0; t < 4 && sim.projectiles.length === 0; t += DT) {
      sim.step(DT);
    }
    expect(sim.projectiles[0]).toMatchObject({ fromLayer: 1, toLayer: 0 });
  });

  it("hits a target that climbs in flight, still within reach of the aim point", () => {
    const sim = arena([spec("a", 0, vec2(530, 400), 1, bow()), spec("foe", 1, vec2(490, 400), 0)]);
    sim.requestAttack("a", "foe");
    for (let t = 0; t < 4 && sim.projectiles.length === 0; t += DT) {
      sim.step(DT);
    }
    expect(sim.projectiles.length).toBeGreaterThan(0);
    const before = health(sim, "foe");
    sim.walkTo("foe", vec2(500, 400), 1);
    run(sim, 1);
    expect(get(sim, "foe").layer).toBe(1);
    expect(health(sim, "foe")).toBeLessThan(before);
  });
});

describe("area effects across layers (ADR-0051)", () => {
  it("bursts on the target's floor, sparing those under it", () => {
    const sim = arena([
      caster("a", 0, vec2(1200, 400), 0, FIREBALL),
      spec("foe", 1, vec2(1000, 400), 1),
      spec("beside", 1, vec2(1020, 400), 1),
      spec("under", 1, vec2(1000, 410), 0),
    ]);
    sim.setTarget("a", "foe");
    sim.requestSkill("a", 0);
    run(sim, 3);
    expect(health(sim, "foe")).toBeLessThan(get(sim, "foe").combatant.maxHealth);
    expect(health(sim, "beside")).toBeLessThan(get(sim, "beside").combatant.maxHealth);
    expect(health(sim, "under")).toBe(get(sim, "under").combatant.maxHealth);
  });

  it("reaches a body on a ramp from either layer", () => {
    const sim = arena([
      caster("a", 0, vec2(200, 300), 0, FIREBALL),
      spec("foe", 1, vec2(300, 400), 0),
      spec("ramp", 1, vec2(355, 400), 1),
    ]);
    sim.setTarget("a", "foe");
    sim.requestSkill("a", 0);
    run(sim, 3);
    expect(health(sim, "ramp")).toBeLessThan(get(sim, "ramp").combatant.maxHealth);
  });

  it("bursts only on its target's own layer when the target is on a ramp", () => {
    const sim = arena([
      caster("a", 0, vec2(530, 400), 1, FIREBALL),
      spec("foe", 1, vec2(400, 400), 1),
      spec("ground", 1, vec2(345, 400), 0),
    ]);
    sim.setTarget("a", "foe");
    sim.requestSkill("a", 0);
    run(sim, 3);
    expect(health(sim, "foe")).toBeLessThan(get(sim, "foe").combatant.maxHealth);
    expect(health(sim, "ground")).toBe(get(sim, "ground").combatant.maxHealth);
  });

  it("fixes a ward to its caster's layer, and covers only that floor", () => {
    const sim = arena([
      caster("a", 0, vec2(800, 400), 1, WARD),
      fighter("ally", 0, RANGER, vec2(820, 400), { layer: 1, behaviour: undefined }),
      fighter("under", 0, RANGER, vec2(800, 420), { layer: 0, behaviour: undefined }),
    ]);
    expect(sim.requestSkill("a", 0)?.check.ok).toBe(true);
    run(sim, 2);
    expect(sim.groundEffects[0]?.layer).toBe(1);
    expect(get(sim, "ally").combatant.statuses.active.map(({ id }) => id)).toContain(
      "ward-against-melee",
    );
    expect(get(sim, "under").combatant.statuses.active).toHaveLength(0);
  });
});

describe("spirits and spreading conditions across layers (ADR-0051)", () => {
  /** A standing spirit of team 0 on `layer`, its act given by `creature`. */
  const spirit = (
    id: string,
    at: Vec2,
    layer: number,
    creature: Partial<Creature>,
  ): ParticipantSpec =>
    spec(id, 0, at, layer, {
      creature: {
        ownerId: "owner",
        kind: "spirit",
        look: "binding-spirit",
        name: id,
        expiresInSeconds: Number.POSITIVE_INFINITY,
        ageSeconds: 0,
        summonedAtTick: 0,
        skillId: undefined,
        aura: undefined,
        onDeath: "vanish",
        ownerDisableSeconds: 0,
        deathBurst: undefined,
        onDeathInRange: undefined,
        pulse: undefined,
        replacedBy: undefined,
        corpsesLeft: 0,
        companionSkillId: undefined,
        leaderId: undefined,
        bondStatusId: undefined,
        mode: "guard",
        ...creature,
      },
    });

  it("a spirit's pulse heals on its own layer, not the ally under the deck", () => {
    const sim = arena([
      spec("owner", 0, vec2(900, 400), 1),
      spirit("s", vec2(600, 400), 1, {
        skillId: "ritualist.preservation",
        pulse: { everySeconds: 1, heal: 40, radius: 300, pulsed: 0 },
      }),
      spec("under", 0, vec2(640, 400), 0, { startHealthFraction: 0.2 }),
    ]);
    const before = health(sim, "under");
    run(sim, 2.5);
    expect(health(sim, "under")).toBeLessThanOrEqual(before);
  });

  it("a spirit's pulse still reaches the same layer", () => {
    const sim = arena([
      spec("owner", 0, vec2(900, 400), 1),
      spirit("s", vec2(600, 400), 1, {
        skillId: "ritualist.preservation",
        pulse: { everySeconds: 1, heal: 40, radius: 300, pulsed: 0 },
      }),
      spec("level", 0, vec2(640, 400), 1, { startHealthFraction: 0.2 }),
    ]);
    const before = health(sim, "level");
    run(sim, 2.5);
    expect(health(sim, "level")).toBeGreaterThan(before);
  });

  it("Pestilence spreads to the bodies on the corpse's layer, not those under it", () => {
    const sim = arena([
      spec("r", 0, vec2(600, 400), 1, {
        skillBar: ["ranger.pestilence", null, null, null, null, null, null, null],
        attributeRanks: new Map([["ranger.wilderness-survival", 12]]),
        maxEnergy: 100,
      }),
      spec("dies", 1, vec2(640, 400), 1),
      spec("level", 1, vec2(680, 400), 1),
      spec("under", 1, vec2(680, 430), 0),
    ]);
    expect(sim.requestSkill("r", 0)?.check).toEqual({ ok: true });
    run(sim, 6);
    get(sim, "dies").combatant.statuses.apply("bleeding", 12, "x", NO_RANKS);
    get(sim, "level").combatant.statuses.apply("poison", 5, "x", NO_RANKS);
    get(sim, "under").combatant.statuses.apply("poison", 5, "x", NO_RANKS);
    get(sim, "dies").combatant.statuses.apply("burning", 10, "x", NO_RANKS);
    get(sim, "dies").combatant.health = 0.2;
    run(sim, 0.2);
    expect(get(sim, "dies").combatant.dead).toBe(true);
    expect(get(sim, "level").combatant.statuses.has("bleeding")).toBe(true);
    expect(get(sim, "under").combatant.statuses.has("bleeding")).toBe(false);
  });
});

describe("the height modifier in play (ADR-0051)", () => {
  it("reaches past flat range from above", () => {
    const sim = arena([spec("a", 0, vec2(530, 400), 1, bow()), spec("foe", 1, vec2(320, 400), 0)]);
    sim.requestAttack("a", "foe");
    run(sim, 4);
    expect(get(sim, "a").position).toEqual(vec2(530, 400));
    expect(health(sim, "foe")).toBeLessThan(get(sim, "foe").combatant.maxHealth);
  });

  it("does not attack from below at flat range, and closes instead", () => {
    const sim = arena([spec("a", 0, vec2(345, 400), 0, bow()), spec("foe", 1, vec2(530, 400), 1)]);
    sim.requestAttack("a", "foe");
    run(sim, 0.5);
    expect(get(sim, "a").position.x).toBeGreaterThan(345);
  });

  /** Damage dealt by one 80-a-shot arrow from `above` or the ground, at 90 units. */
  function shot(fromLayer: number, foeLayer: number): number {
    const sim = arena([
      spec("a", 0, fromLayer === 1 ? vec2(1090, 400) : vec2(1180, 400), fromLayer, bow()),
      spec("foe", 1, foeLayer === 1 ? vec2(1090, 400) : vec2(1180, 400), foeLayer),
    ]);
    sim.requestAttack("a", "foe");
    const before = health(sim, "foe");
    run(sim, 3);
    return before - health(sim, "foe");
  }

  it("shoots harder from above and softer from below", () => {
    const level = shot(0, 0);
    expect(shot(1, 0) / level).toBeCloseTo(1.1, 1);
    expect(shot(0, 1) / level).toBeCloseTo(0.9, 1);
  });

  it("gives a spell no range", () => {
    const sim = arena([
      caster("a", 0, vec2(1090, 400), 1, FIREBALL),
      spec("foe", 1, vec2(1540, 400), 0),
    ]);
    sim.setTarget("a", "foe");
    sim.requestSkill("a", 0);
    expect(get(sim, "a").combatant.cast.activeCast).toBeUndefined();
  });

  it("adds nothing between a ramp and a layer it connects", () => {
    // Inside flat range but outside the reduced one; a level shot need not walk.
    const sim = arena([spec("a", 0, vec2(330, 400), 0, bow()), spec("foe", 1, vec2(515, 400), 1)]);
    sim.requestAttack("a", "foe");
    run(sim, 3);
    expect(get(sim, "a").position).toEqual(vec2(330, 400));
    expect(health(sim, "foe")).toBeLessThan(get(sim, "foe").combatant.maxHealth);
  });
});

describe("a critical hit and the height modifier (ADR-0051)", () => {
  const attacker = (): Participant => get(arena([spec("a", 0, vec2(200, 100), 0, bow(50))]), "a");
  const victim = (): Participant => get(arena([spec("v", 1, vec2(0, 0), 0)]), "v");

  function dealt(multiplier: number, forceCritical: boolean): number {
    const by = attacker();
    const on = victim();
    const before = on.combatant.health;
    const snapshot = { ...weaponSnapshotOf(by.combatant), preventsCriticals: !forceCritical };
    landBlow(
      snapshot,
      by.combatant,
      on.combatant,
      forceCritical ? { ...PLAIN_BLOW, criticalWhen: "always" } : PLAIN_BLOW,
      false,
      createRng(5),
      RULESET.combat,
      [],
      new Map(),
      multiplier,
    );
    return before - on.combatant.health;
  }

  it("scales a non-critical blow", () => {
    expect(dealt(1.1, false) / dealt(1, false)).toBeCloseTo(1.1, 1);
    expect(dealt(0.9, false) / dealt(1, false)).toBeCloseTo(0.9, 1);
  });

  it("leaves a critical blow alone, either way", () => {
    expect(dealt(1.1, true)).toBe(dealt(1, true));
    expect(dealt(0.9, true)).toBe(dealt(1, true));
  });
});

describe("bots and decks (ADR-0051)", () => {
  it("does not pick a foe it cannot see through a deck", () => {
    const sim = arena([
      fighter("a", 0, WARRIOR, vec2(600, 400), {
        layer: 1,
        behaviour: { kind: "auto-attack", targeting: { kind: "nearest-enemy" }, reach: 300 },
        skillBar: [null, null, null, null, null, null, null, null],
        ...bow(),
      }),
      spec("foe", 1, vec2(640, 400), 0),
    ]);
    run(sim, 1);
    expect(get(sim, "a").targetId).toBeUndefined();
    expect(get(sim, "a").combatant.attack).toBeUndefined();
  });

  it("picks a foe clear of the footprint", () => {
    const sim = arena([
      fighter("a", 0, WARRIOR, vec2(1090, 400), {
        layer: 1,
        behaviour: { kind: "auto-attack", targeting: { kind: "nearest-enemy" }, reach: 300 },
        skillBar: [null, null, null, null, null, null, null, null],
        ...bow(),
      }),
      spec("foe", 1, vec2(1180, 400), 0),
    ]);
    run(sim, 1);
    expect(get(sim, "a").targetId).toBe("foe");
  });
});

describe("a pit and a tunnel below the ground (#2973)", () => {
  // The ground is layer 1; the pit and the tunnel east of it are layer 0.
  const PIT: MatchLayers = {
    count: 2,
    ground: 1,
    pits: [rect(800, 300, 200, 200)],
    walls: [[], []],
    decks: [{ layer: 1, footprint: rect(1000, 350, 200, 100) }],
    transitions: [{ from: 0, to: 1, area: rect(800, 350, 60, 100), uphill: UPHILL.w, pace: 1 }],
    outline: undefined,
    deepWater: [[], []],
    shallowWater: [[], []],
    dropOffs: [],
  };
  const below = (participants: readonly ParticipantSpec[]): MatchSimulation =>
    arena(participants, { layers: PIT });

  /** Damage dealt by one 80-a-shot arrow over 90 units, from `from` to `to`. */
  function shot(from: Spot, to: Spot): number {
    const sim = below([spec("a", 0, from.at, from.layer, bow()), spec("foe", 1, to.at, to.layer)]);
    sim.requestAttack("a", "foe");
    const before = health(sim, "foe");
    run(sim, 3);
    return before - health(sim, "foe");
  }
  interface Spot {
    readonly at: Vec2;
    readonly layer: number;
  }
  const rim = { at: vec2(900, 290), layer: 1 };
  const floor = { at: vec2(900, 380), layer: 0 };

  it("lets the ground shoot into the pit harder, and the pit shoot back softer", () => {
    const level = shot({ at: vec2(300, 400), layer: 1 }, { at: vec2(390, 400), layer: 1 });
    expect(level).toBeGreaterThan(0);
    expect(shot(rim, floor) / level).toBeCloseTo(1.1, 1);
    expect(shot(floor, rim) / level).toBeCloseTo(0.9, 1);
  });

  /** Whether a Fireball goes off at once, in range and in sight. */
  const casts = (from: Spot, to: Spot): boolean => {
    const sim = below([
      caster("a", 0, from.at, from.layer, FIREBALL),
      spec("foe", 1, to.at, to.layer),
    ]);
    sim.setTarget("a", "foe");
    sim.requestSkill("a", 0);
    return get(sim, "a").combatant.cast.activeCast !== undefined;
  };

  it("hides the tunnel from the ground, both ways, as a deck hides what is under it", () => {
    const over = { at: vec2(1100, 250), layer: 1 };
    const inside = { at: vec2(1100, 400), layer: 0 };
    expect(casts(over, inside)).toBe(false);
    expect(casts(inside, over)).toBe(false);
    expect(casts(rim, floor)).toBe(true);
  });

  it("bursts on the pit floor, sparing the ground at its edge", () => {
    const sim = below([
      caster("a", 0, vec2(900, 650), 1, FIREBALL),
      spec("foe", 1, vec2(900, 310), 0),
      spec("beside", 1, vec2(924, 310), 0),
      spec("above", 1, vec2(900, 286), 1),
    ]);
    sim.setTarget("a", "foe");
    sim.requestSkill("a", 0);
    run(sim, 3);
    expect(health(sim, "foe")).toBeLessThan(get(sim, "foe").combatant.maxHealth);
    expect(health(sim, "beside")).toBeLessThan(get(sim, "beside").combatant.maxHealth);
    expect(health(sim, "above")).toBe(get(sim, "above").combatant.maxHealth);
  });
});

describe("a step away at a deck's edge (#4738)", () => {
  const HEART_OF_SHADOW = "assassin.heart-of-shadow";
  /** A second deck on layer 1, `top` down, across a gap narrower than the step. */
  const twoDecks = (top: number): MatchLayers => ({
    ...LAYERS,
    decks: [...LAYERS.decks, { layer: 1, footprint: rect(500, top, 600, 200) }],
  });

  /** `a`, on the deck at `from`, Hearts of Shadow away from `foe` at `selection`. */
  function stepAway(from: Vec2, selection: Vec2, layers: MatchLayers): Participant {
    const sim = arena(
      [
        spec("a", 0, from, 1, {
          skillBar: [HEART_OF_SHADOW, null, null, null, null, null, null, null],
        }),
        spec("foe", 1, selection, 1),
      ],
      { layers },
    );
    sim.setTarget("a", "foe");
    expect(sim.requestSkill("a", 0)?.check.ok).toBe(true);
    run(sim, 1);
    return get(sim, "a");
  }

  it.each([
    ["ends on the other deck", 560],
    ["ends in the gap, nearer the other deck", 670],
  ])("stops at its own deck's edge when the step %s", (_, top) => {
    const a = stepAway(vec2(600, 490), vec2(600, 400), twoDecks(top));
    expect(a.layer).toBe(1);
    expect(a.position.x).toBeCloseTo(600, 5);
    expect(a.position.y).toBeGreaterThan(490);
    expect(a.position.y).toBeLessThanOrEqual(500);
  });

  it("stops at the edge of a lone deck", () => {
    const a = stepAway(vec2(1000, 470), vec2(1000, 400), LAYERS);
    expect(a.layer).toBe(1);
    expect(a.position.x).toBeCloseTo(1000, 5);
    expect(a.position.y).toBeCloseTo(500, 5);
  });
});

describe("a bridge over a tunnel, two layers apart (#4834)", () => {
  // The ground is layer 1. The pit and the tunnel east of it are layer 0,
  // under the tunnel's roof on layer 1; a bridge on layer 2 stands north of the roof.
  const STACKED: MatchLayers = {
    count: 3,
    ground: 1,
    pits: [rect(800, 300, 200, 200)],
    walls: [[], [], []],
    decks: [
      { layer: 1, footprint: rect(1000, 350, 200, 100) },
      { layer: 2, footprint: rect(1050, 150, 100, 150) },
    ],
    transitions: [{ from: 0, to: 1, area: rect(800, 350, 60, 100), uphill: UPHILL.w, pace: 1 }],
    outline: undefined,
    deepWater: [[], [], []],
    shallowWater: [[], [], []],
    dropOffs: [],
  };
  interface Spot {
    readonly at: Vec2;
    readonly layer: number;
  }
  const bridge = { at: vec2(1100, 250), layer: 2 };
  const tunnel = { at: vec2(1100, 400), layer: 0 };
  const mouth = { at: vec2(830, 400), layer: 0 };
  /** A bow reaching 400, dealing 80 a shot. */
  const longbow = (): Partial<ParticipantSpec> => ({
    equipment: wielding(
      { ...WEAPONS.flatbow, range: 400, damageMin: 80, damageMax: 80 },
      "ranger.marksmanship",
    ),
    attributeRanks: new Map([["ranger.marksmanship", 12]]),
  });
  const stacked = (participants: readonly ParticipantSpec[]): MatchSimulation =>
    arena(participants, { layers: STACKED });

  /** Whether an archer at `from` shooting at `to` hurts it within 3 s. */
  function shoots(from: Spot, to: Spot): boolean {
    const sim = stacked([
      spec("a", 0, from.at, from.layer, longbow()),
      spec("foe", 1, to.at, to.layer),
    ]);
    sim.requestAttack("a", "foe");
    return hurt(sim, "foe", 3);
  }

  /** Whether a Fireball from `from` at `to` goes off at once. */
  const casts = (from: Spot, to: Spot): boolean => {
    const sim = stacked([
      caster("a", 0, from.at, from.layer, FIREBALL),
      spec("foe", 1, to.at, to.layer),
    ]);
    sim.setTarget("a", "foe");
    sim.requestSkill("a", 0);
    return get(sim, "a").combatant.cast.activeCast !== undefined;
  };

  it("hides the tunnel from the bridge: no shot and no spell goes down", () => {
    expect(shoots(bridge, tunnel)).toBe(false);
    expect(casts(bridge, tunnel)).toBe(false);
  });

  it("hides the bridge from the tunnel: none goes up", () => {
    expect(shoots(tunnel, bridge)).toBe(false);
    expect(casts(tunnel, bridge)).toBe(false);
  });

  it("lets the bridge and the tunnel's mouth shoot each other", () => {
    expect(shoots(bridge, mouth)).toBe(true);
    expect(shoots(mouth, bridge)).toBe(true);
  });

  it("strays an arrow whose target walks under the roof while it flies", () => {
    const sim = stacked([
      spec("a", 0, vec2(600, 400), 1, longbow()),
      spec("foe", 1, vec2(995, 400), 0),
    ]);
    sim.requestAttack("a", "foe");
    for (let t = 0; t < 4 && sim.projectiles.length === 0; t += DT) {
      sim.step(DT);
    }
    expect(sim.projectiles.length).toBeGreaterThan(0);
    sim.walkTo("foe", vec2(1060, 400), 0);
    const before = health(sim, "foe");
    const events: string[] = [];
    for (let t = 0; t < 2 && sim.projectiles.length > 0; t += DT) {
      for (const entry of sim.step(DT).log) {
        events.push(...entry.events.map(({ kind }) => kind));
      }
    }
    expect(get(sim, "foe").position.x).toBeGreaterThan(1000);
    expect(events).toContain("attack-obstructed");
    expect(health(sim, "foe")).toBe(before);
  });

  it("bursts a Fireball on the roof, sparing the tunnel under it", () => {
    const sim = stacked([
      caster("a", 0, vec2(1100, 650), 1, FIREBALL),
      spec("foe", 1, vec2(1100, 400), 1),
      spec("under", 1, vec2(1105, 400), 0),
    ]);
    sim.setTarget("a", "foe");
    sim.requestSkill("a", 0);
    run(sim, 3);
    expect(health(sim, "foe")).toBeLessThan(get(sim, "foe").combatant.maxHealth);
    expect(health(sim, "under")).toBe(get(sim, "under").combatant.maxHealth);
  });

  const BOT: Partial<ParticipantSpec> = {
    behaviour: { kind: "play-build", reaction: { minSeconds: 0.25, maxSeconds: 0.25 } },
    skillBar: [null, null, null, null, null, null, null, null],
  };

  /** A bot on the bridge, the nearer foe in the tunnel, the other on the ground in sight. */
  const overTunnel = (): MatchSimulation =>
    stacked([
      fighter("a", 0, RANGER, bridge.at, { layer: 2, ...BOT, ...longbow() }),
      spec("foe", 1, tunnel.at, tunnel.layer),
      spec("seen", 1, vec2(1300, 250), 1),
    ]);

  it("passes over the nearer foe in the tunnel for the one in sight", () => {
    const sim = overTunnel();
    run(sim, 1);
    expect(get(sim, "a").targetId).toBe("seen");
  });

  it("still takes the foe in the tunnel when the team calls it", () => {
    const sim = overTunnel();
    sim.setCalledTarget(0, "foe");
    run(sim, 1);
    expect(get(sim, "a").targetId).toBe("foe");
  });

  it("walks down off the bridge to its only foe, hidden in the tunnel (#3353)", () => {
    // A stair down from the bridge's north end to the ground, and the pit's
    // ramp, each as long as a body needs to route over it (#2995).
    const stair = { from: 1, to: 2, area: rect(1050, 50, 100, 120), uphill: UPHILL.s, pace: 1 };
    const ramp = { from: 0, to: 1, area: rect(800, 350, 120, 100), uphill: UPHILL.w, pace: 1 };
    const sim = arena(
      [
        fighter("a", 0, RANGER, bridge.at, { layer: 2, ...BOT, ...longbow() }),
        spec("foe", 1, tunnel.at, tunnel.layer),
      ],
      { layers: { ...STACKED, transitions: [ramp, stair] } },
    );
    run(sim, 1);
    expect(get(sim, "a").targetId).toBe("foe");
    run(sim, 5);
    expect(get(sim, "a").layer).not.toBe(2);
    expect(hurt(sim, "foe", 10)).toBe(true);
  });
});
