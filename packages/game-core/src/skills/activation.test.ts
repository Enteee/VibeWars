import { describe, expect, it } from "vitest";

import { unarmedResolvedEquipment } from "../equipment/resolve.js";
import { WEAPONS, type WeaponId } from "../equipment/weapons.js";
import { segment } from "../geometry.js";
import { ADRENALINE_PER_STRIKE } from "../ruleset.js";
import { vec2 } from "../vec2.js";
import {
  canActivate,
  hasAftercast,
  payCost,
  targetRuleAllows,
  type ActivationRequest,
} from "./activation.js";
import { getSkill, SKILLS_BY_ID } from "./catalog.js";
import { makeCombatant } from "./testing.js";
import type { Skill } from "./types.js";

const SPELL: Skill = {
  id: "test.spell",
  name: "Test Spell",
  type: "spell",
  gwId: undefined,
  elite: false,
  profession: "elementalist",
  attributeId: "elementalist.fire-magic",
  cost: { kind: "energy", amount: 10 },
  activationSeconds: 1,
  rechargeSeconds: 5,
  range: 400,
  target: "single-enemy",
  attack: undefined,
  effects: [{ kind: "damage", amount: { flat: 50 }, type: "typeless", armorPenetration: 0 }],
};

function request(overrides: Partial<ActivationRequest> = {}): ActivationRequest {
  return {
    skill: SPELL,
    caster: makeCombatant({ id: "caster", team: 0 }),
    casterPosition: vec2(0, 0),
    target: makeCombatant({ id: "target", team: 1 }),
    targetPosition: vec2(100, 0),
    targetCreatureKind: undefined,
    targetCreatureOwnerId: undefined,
    rechargeRemaining: new Map(),
    spent: new Set(),
    isCasting: false,
    skillBar: [SPELL.id],
    losBlockers: [],
    ...overrides,
  };
}

describe("canActivate", () => {
  it("accepts a valid activation", () => {
    expect(canActivate(request())).toEqual({ ok: true });
  });

  it("rejects a dead caster", () => {
    const caster = makeCombatant({ id: "caster", dead: true });
    expect(canActivate(request({ caster }))).toEqual({ ok: false, reason: "caster-dead" });
  });

  it("rejects a knocked-down caster (#544)", () => {
    const caster = makeCombatant({ id: "caster", knockdownRemaining: 2 });
    expect(canActivate(request({ caster }))).toEqual({
      ok: false,
      reason: "caster-knocked-down",
    });
  });

  it("rejects a skill the caster does not have equipped", () => {
    expect(canActivate(request({ skillBar: ["some.other.skill"] }))).toEqual({
      ok: false,
      reason: "skill-not-on-bar",
    });
  });

  it("rejects while the skill is still recharging", () => {
    expect(canActivate(request({ rechargeRemaining: new Map([[SPELL.id, 2.5]]) }))).toEqual({
      ok: false,
      reason: "still-recharging",
    });
  });

  it("rejects a skill spent until a morale boost, and a disabled one as recharging (#474)", () => {
    expect(canActivate(request({ spent: new Set([SPELL.id]) }))).toEqual({
      ok: false,
      reason: "spent-until-morale-boost",
    });
    expect(
      canActivate(
        request({ spent: new Set([SPELL.id]), rechargeRemaining: new Map([[SPELL.id, 4]]) }),
      ),
    ).toEqual({ ok: false, reason: "still-recharging" });
  });

  it("accepts once recharge has elapsed to exactly zero", () => {
    expect(canActivate(request({ rechargeRemaining: new Map([[SPELL.id, 0]]) }))).toEqual({
      ok: true,
    });
  });

  it("rejects while already casting something else", () => {
    expect(canActivate(request({ isCasting: true }))).toEqual({
      ok: false,
      reason: "already-casting",
    });
  });

  it("accepts a shout or a stance mid-cast or knocked down, never dead (#1725)", () => {
    const down = makeCombatant({ id: "caster", knockdownRemaining: 2 });
    const dead = makeCombatant({ id: "caster", dead: true });
    for (const type of ["shout", "stance"] as const) {
      const skill: Skill = { ...SPELL, type, activationSeconds: 0 };
      expect(canActivate(request({ skill, isCasting: true }))).toEqual({ ok: true });
      expect(canActivate(request({ skill, caster: down }))).toEqual({ ok: true });
      expect(canActivate(request({ skill, caster: dead }))).toEqual({
        ok: false,
        reason: "caster-dead",
      });
    }
    const signet: Skill = { ...SPELL, type: "signet", activationSeconds: 0 };
    expect(canActivate(request({ skill: signet, isCasting: true }))).toEqual({
      ok: false,
      reason: "already-casting",
    });
  });

  it("accepts any instant without an aftercast knocked down, but no attack skill (#5828)", () => {
    const caster = makeCombatant({ id: "caster", knockdownRemaining: 2 });
    const instant: Skill = { ...SPELL, type: "signet", activationSeconds: 0 };
    expect(canActivate(request({ skill: instant, caster }))).toEqual({ ok: true });
    expect(canActivate(request({ skill: { ...instant, type: "skill" }, caster }))).toEqual({
      ok: true,
    });
    for (const skill of [
      { ...instant, aftercast: true },
      { ...instant, type: "attack" as const },
    ]) {
      expect(canActivate(request({ skill, caster }))).toEqual({
        ok: false,
        reason: "caster-knocked-down",
      });
    }
  });

  it("rejects insufficient energy", () => {
    const caster = makeCombatant({ id: "caster", energy: 9 });
    expect(canActivate(request({ caster }))).toEqual({
      ok: false,
      reason: "insufficient-energy",
    });
  });

  it("accepts energy exactly equal to the cost", () => {
    const caster = makeCombatant({ id: "caster", energy: 10 });
    expect(canActivate(request({ caster }))).toEqual({ ok: true });
  });

  it("rejects an adrenaline skill one unit short of its strikes, from its own pool (#463)", () => {
    const adrenalineSkill: Skill = { ...SPELL, cost: { kind: "adrenaline", amount: 9 } };
    const short = makeCombatant({
      id: "caster",
      adrenaline: new Map([
        [SPELL.id, 9 * ADRENALINE_PER_STRIKE - 1],
        ["other", 1000],
      ]),
    });
    expect(
      canActivate(request({ skill: adrenalineSkill, caster: short, skillBar: [SPELL.id] })),
    ).toEqual({ ok: false, reason: "insufficient-adrenaline" });
    const charged = makeCombatant({
      id: "caster",
      adrenaline: new Map([[SPELL.id, 9 * ADRENALINE_PER_STRIKE]]),
    });
    expect(
      canActivate(request({ skill: adrenalineSkill, caster: charged, skillBar: [SPELL.id] })),
    ).toEqual({ ok: true });
  });

  it("accepts a free skill with no cost at all", () => {
    const freeSkill: Skill = { ...SPELL, cost: undefined };
    const caster = makeCombatant({ id: "caster", energy: 0 });
    expect(canActivate(request({ skill: freeSkill, caster }))).toEqual({ ok: true });
  });

  it("rejects when no target is selected for a targeted skill", () => {
    expect(canActivate(request({ target: undefined, targetPosition: undefined }))).toEqual({
      ok: false,
      reason: "no-target",
    });
  });

  it("rejects a dead target", () => {
    const target = makeCombatant({ id: "target", team: 1, dead: true });
    expect(canActivate(request({ target }))).toEqual({
      ok: false,
      reason: "invalid-target-dead",
    });
  });

  it("rejects targeting an ally with an enemy-only skill", () => {
    const target = makeCombatant({ id: "ally", team: 0 });
    expect(canActivate(request({ target }))).toEqual({
      ok: false,
      reason: "invalid-target-ally",
    });
  });

  it("rejects targeting yourself with an enemy-only skill", () => {
    const caster = makeCombatant({ id: "same", team: 0 });
    const target = makeCombatant({ id: "same", team: 0 });
    expect(canActivate(request({ caster, target }))).toEqual({
      ok: false,
      reason: "invalid-target-self",
    });
  });

  it("rejects targeting an enemy with an ally-only skill", () => {
    const healSkill: Skill = { ...SPELL, target: "single-ally" };
    expect(canActivate(request({ skill: healSkill }))).toEqual({
      ok: false,
      reason: "invalid-target-enemy",
    });
  });

  it("allows self-targeting an ally-only skill (self-healing is intended play)", () => {
    const healSkill: Skill = { ...SPELL, target: "single-ally" };
    const caster = makeCombatant({ id: "same", team: 0 });
    const target = makeCombatant({ id: "same", team: 0 });
    expect(canActivate(request({ skill: healSkill, caster, target }))).toEqual({ ok: true });
  });

  it("allows an ally-only skill on a different ally", () => {
    const healSkill: Skill = { ...SPELL, target: "single-ally" };
    const target = makeCombatant({ id: "ally", team: 0 });
    expect(canActivate(request({ skill: healSkill, target }))).toEqual({ ok: true });
  });

  it("allows an other-ally skill on an ally, never on yourself or a foe (#503)", () => {
    const otherAlly: Skill = { ...SPELL, target: "single-other-ally" };
    const caster = makeCombatant({ id: "same", team: 0 });
    expect(
      canActivate(request({ skill: otherAlly, target: makeCombatant({ id: "ally", team: 0 }) })),
    ).toEqual({ ok: true });
    expect(
      canActivate(
        request({ skill: otherAlly, caster, target: makeCombatant({ id: "same", team: 0 }) }),
      ),
    ).toEqual({ ok: false, reason: "invalid-target-self" });
    expect(canActivate(request({ skill: otherAlly }))).toEqual({
      ok: false,
      reason: "invalid-target-enemy",
    });
  });

  it("ignores target rules entirely for a self-targeted skill", () => {
    const selfSkill: Skill = { ...SPELL, target: "self" };
    expect(
      canActivate(request({ skill: selfSkill, target: undefined, targetPosition: undefined })),
    ).toEqual({ ok: true });
  });

  it("rejects a target beyond the skill's range", () => {
    expect(canActivate(request({ targetPosition: vec2(401, 0) }))).toEqual({
      ok: false,
      reason: "out-of-range",
    });
  });

  it("accepts a target at exactly maximum range", () => {
    expect(canActivate(request({ targetPosition: vec2(400, 0) }))).toEqual({ ok: true });
  });

  it("rejects when a wall blocks line of sight", () => {
    const wall = segment(vec2(50, -50), vec2(50, 50));
    expect(canActivate(request({ losBlockers: [wall] }))).toEqual({
      ok: false,
      reason: "no-line-of-sight",
    });
  });

  it("accepts when a wall is beside, not between, caster and target", () => {
    const wall = segment(vec2(50, 50), vec2(50, 150));
    expect(canActivate(request({ losBlockers: [wall] }))).toEqual({ ok: true });
  });

  it("checks cost before range, so a player out of energy AND out of range hears about energy", () => {
    // Ordering matters for UX: the most-actionable failure should win.
    const caster = makeCombatant({ id: "caster", energy: 0 });
    expect(canActivate(request({ caster, targetPosition: vec2(9999, 0) }))).toEqual({
      ok: false,
      reason: "insufficient-energy",
    });
  });
});

describe("targetRuleAllows (#599)", () => {
  const caster = { id: "me", team: 0 };
  const targets = [
    { id: "me", team: 0, creatureKind: undefined, creatureOwnerId: undefined },
    { id: "ally", team: 0, creatureKind: undefined, creatureOwnerId: undefined },
    { id: "foe", team: 1, creatureKind: undefined, creatureOwnerId: undefined },
  ];
  const verdicts = (rule: Parameters<typeof targetRuleAllows>[0]) =>
    targets.map((target) => targetRuleAllows(rule, caster, target));

  it("says, for self, an ally and a foe, why each rule refuses them", () => {
    expect(verdicts("self")).toEqual([undefined, undefined, undefined]);
    expect(verdicts("single-any")).toEqual([undefined, undefined, undefined]);
    expect(verdicts("single-enemy")).toEqual([
      "invalid-target-self",
      "invalid-target-ally",
      undefined,
    ]);
    expect(verdicts("single-ally")).toEqual([undefined, undefined, "invalid-target-enemy"]);
    expect(verdicts("single-other-ally")).toEqual([
      "invalid-target-self",
      undefined,
      "invalid-target-enemy",
    ]);
    expect(verdicts("single-dead-ally")).toEqual([
      "invalid-target-self",
      undefined,
      "invalid-target-enemy",
    ]);
  });

  it("allows an allied spirit only, whoever summoned it (#1309)", () => {
    const refused = "invalid-target-not-allied-spirit";
    expect(verdicts("allied-spirit")).toEqual([refused, refused, refused]);
    const spirit = (team: number) => ({
      id: "spirit",
      team,
      creatureKind: "spirit" as const,
      creatureOwnerId: undefined,
    });
    expect(targetRuleAllows("allied-spirit", caster, spirit(0))).toBeUndefined();
    expect(targetRuleAllows("allied-spirit", caster, spirit(1))).toBe(refused);
    expect(
      targetRuleAllows("allied-spirit", caster, {
        id: "pet",
        team: 0,
        creatureKind: "pet",
        creatureOwnerId: undefined,
      }),
    ).toBe(refused);
  });

  it("allows a minion the caster made, or any allied minion (#1836)", () => {
    const minion = (team: number, ownerId: string) => ({
      id: "minion",
      team,
      creatureKind: "minion" as const,
      creatureOwnerId: ownerId,
    });
    const own = "invalid-target-not-own-minion";
    const allied = "invalid-target-not-allied-minion";
    expect(verdicts("own-minion")).toEqual([own, own, own]);
    expect(verdicts("allied-minion")).toEqual([allied, allied, allied]);
    expect(targetRuleAllows("own-minion", caster, minion(0, "me"))).toBeUndefined();
    expect(targetRuleAllows("own-minion", caster, minion(0, "ally"))).toBe(own);
    expect(targetRuleAllows("allied-minion", caster, minion(0, "ally"))).toBeUndefined();
    expect(targetRuleAllows("allied-minion", caster, minion(1, "foe"))).toBe(allied);
    const spirit = { id: "s", team: 0, creatureKind: "spirit" as const, creatureOwnerId: "me" };
    expect(targetRuleAllows("own-minion", caster, spirit)).toBe(own);
  });

  it("allows a foe's minion or a masterless one, never your side's (#2092)", () => {
    const refused = "invalid-target-not-enemy-minion";
    expect(verdicts("enemy-minion")).toEqual([refused, refused, refused]);
    const minion = (team: number, ownerId: string | undefined) => ({
      id: "minion",
      team,
      creatureKind: "minion" as const,
      creatureOwnerId: ownerId,
    });
    expect(targetRuleAllows("enemy-minion", caster, minion(1, "foe"))).toBeUndefined();
    expect(targetRuleAllows("enemy-minion", caster, minion(-1, undefined))).toBeUndefined();
    expect(targetRuleAllows("enemy-minion", caster, minion(0, "me"))).toBe(refused);
    const spirit = { id: "s", team: 1, creatureKind: "spirit" as const, creatureOwnerId: "foe" };
    expect(targetRuleAllows("enemy-minion", caster, spirit)).toBe(refused);
  });
});

describe("canActivate, a pet's skills (#1046)", () => {
  const skill = (id: string): Skill => {
    const found = getSkill(id);
    if (found === undefined) {
      throw new Error(`${id} is not in the catalog`);
    }
    return found;
  };
  const comfort = skill("ranger.comfort-animal");
  const charm = skill("ranger.charm-animal");
  const caster = makeCombatant({ id: "caster", team: 0, energy: 50 });
  const ask = (target: Parameters<typeof makeCombatant>[0] | undefined) =>
    canActivate(
      request({
        skill: comfort,
        caster,
        target: target === undefined ? undefined : makeCombatant(target),
        targetPosition: target === undefined ? undefined : vec2(20, 0),
        skillBar: [comfort.id],
      }),
    );

  it('Comfort Animal with no pet is "no-companion"', () => {
    expect(ask(undefined)).toEqual({ ok: false, reason: "no-companion" });
  });

  it("Comfort Animal takes the pet alive or dead", () => {
    expect(ask({ id: "pet", team: 0 })).toEqual({ ok: true });
    expect(ask({ id: "pet", team: 0, dead: true })).toEqual({ ok: true });
  });

  it('a call takes a living pet only: none is "no-companion", a dead one "invalid-target-dead" (#1108)', () => {
    const haste = skill("ranger.call-of-haste");
    const call = (target: Parameters<typeof makeCombatant>[0] | undefined) =>
      canActivate(
        request({
          skill: haste,
          caster,
          target: target === undefined ? undefined : makeCombatant(target),
          targetPosition: target === undefined ? undefined : vec2(20, 0),
          skillBar: [haste.id],
        }),
      );
    expect(call(undefined)).toEqual({ ok: false, reason: "no-companion" });
    expect(call({ id: "pet", team: 0 })).toEqual({ ok: true });
    expect(call({ id: "pet", team: 0, dead: true })).toEqual({
      ok: false,
      reason: "invalid-target-dead",
    });
  });

  it("Charm Animal is refused before its cost: there is no animal to charm", () => {
    expect(
      canActivate(
        request({
          skill: charm,
          caster: makeCombatant({ id: "caster", team: 0, energy: 0 }),
          skillBar: [charm.id],
        }),
      ),
    ).toEqual({ ok: false, reason: "no-animal-to-charm" });
  });

  describe("a pet attack", () => {
    const brutal = skill("ranger.brutal-strike");
    const strike = (
      target: Parameters<typeof makeCombatant>[0] | undefined,
      at = vec2(350, 0),
      overrides: Partial<ActivationRequest> = {},
    ) =>
      canActivate(
        request({
          skill: brutal,
          caster,
          target: target === undefined ? undefined : makeCombatant(target),
          targetPosition: target === undefined ? undefined : at,
          skillBar: [brutal.id],
          ...overrides,
        }),
      );

    it('with no pet is "no-companion", with a dead one "companion-dead"', () => {
      expect(strike(undefined)).toEqual({ ok: false, reason: "no-companion" });
      expect(strike({ id: "pet", team: 0, dead: true })).toEqual({
        ok: false,
        reason: "companion-dead",
      });
    });

    it('reaches a pet within earshot, 350, seen or not; past it is "companion-too-far"', () => {
      const wall = { losBlockers: [segment(vec2(100, -50), vec2(100, 50))] };
      expect(strike({ id: "pet", team: 0 }, vec2(350, 0), wall)).toEqual({ ok: true });
      expect(strike({ id: "pet", team: 0 }, vec2(351, 0))).toEqual({
        ok: false,
        reason: "companion-too-far",
      });
    });

    it("is used mid-cast, where any other skill is refused", () => {
      expect(strike({ id: "pet", team: 0 }, vec2(20, 0), { isCasting: true })).toEqual({
        ok: true,
      });
      expect(
        canActivate(
          request({
            skill: comfort,
            caster,
            target: makeCombatant({ id: "pet", team: 0 }),
            targetPosition: vec2(20, 0),
            skillBar: [comfort.id],
            isCasting: true,
          }),
        ),
      ).toEqual({ ok: false, reason: "already-casting" });
    });
  });
});

describe("canActivate, a resurrection (#812)", () => {
  const restoreLife = getSkill("monk.restore-life");
  if (restoreLife === undefined) {
    throw new Error("Restore Life is not in the catalog");
  }
  const caster = makeCombatant({ id: "caster", team: 0, energy: 50 });
  const res = (target: Parameters<typeof makeCombatant>[0]) =>
    canActivate(
      request({
        skill: restoreLife,
        caster,
        target: makeCombatant(target),
        targetPosition: vec2(20, 0),
        skillBar: [restoreLife.id],
      }),
    );

  it("accepts a dead ally", () => {
    expect(res({ id: "ally", team: 0, dead: true })).toEqual({ ok: true });
  });

  it("refuses a living ally, a foe, dead or alive, and the caster", () => {
    expect(res({ id: "ally", team: 0 })).toEqual({ ok: false, reason: "invalid-target-alive" });
    expect(res({ id: "foe", team: 1, dead: true })).toEqual({
      ok: false,
      reason: "invalid-target-enemy",
    });
    expect(res({ id: "foe", team: 1 })).toEqual({ ok: false, reason: "invalid-target-enemy" });
    expect(
      canActivate(
        request({ skill: restoreLife, caster, target: caster, skillBar: [restoreLife.id] }),
      ),
    ).toEqual({
      ok: false,
      reason: "invalid-target-self",
    });
  });

  it("is out of range unless at the body's side: a touch", () => {
    expect(
      canActivate(
        request({
          skill: restoreLife,
          caster,
          target: makeCombatant({ id: "ally", team: 0, dead: true }),
          targetPosition: vec2(400, 0),
          skillBar: [restoreLife.id],
        }),
      ),
    ).toEqual({ ok: false, reason: "out-of-range" });
  });

  it("leaves every other rule refusing the dead", () => {
    const corpse = makeCombatant({ id: "ally", team: 0, dead: true });
    for (const target of ["single-ally", "single-other-ally", "single-any"] as const) {
      expect(canActivate(request({ skill: { ...SPELL, target }, target: corpse }))).toEqual({
        ok: false,
        reason: "invalid-target-dead",
      });
    }
  });
});

describe("payCost", () => {
  it("deducts energy", () => {
    const caster = makeCombatant({ id: "caster", energy: 50 });
    payCost(SPELL, caster);
    expect(caster.energy).toBe(40);
  });

  it("empties the skill's own adrenaline and drains a strike from every other, floored (#463)", () => {
    const skill: Skill = { ...SPELL, cost: { kind: "adrenaline", amount: 9 } };
    const caster = makeCombatant({
      id: "caster",
      adrenaline: new Map([
        [SPELL.id, 9 * ADRENALINE_PER_STRIKE],
        ["full", 4 * ADRENALINE_PER_STRIKE],
        ["low", 10],
      ]),
    });
    payCost(skill, caster);
    expect([...caster.adrenaline]).toEqual([
      [SPELL.id, 0],
      ["full", 3 * ADRENALINE_PER_STRIKE],
      ["low", 0],
    ]);
  });

  it("is a no-op for a free skill", () => {
    const skill: Skill = { ...SPELL, cost: undefined };
    const caster = makeCombatant({ id: "caster", energy: 50, adrenaline: new Map([["x", 5]]) });
    payCost(skill, caster);
    expect(caster.energy).toBe(50);
    expect(caster.adrenaline.get("x")).toBe(5);
  });
});

describe("hasAftercast (#317)", () => {
  it("follows a skill with an activation time", () => {
    expect(hasAftercast(SPELL)).toBe(true);
    expect(hasAftercast({ ...SPELL, type: "skill" })).toBe(true);
  });

  it("never follows an attack skill, or an instant one like a shout", () => {
    expect(hasAftercast({ ...SPELL, type: "attack" })).toBe(false);
    expect(hasAftercast({ ...SPELL, type: "skill", activationSeconds: 0 })).toBe(false);
  });
});

describe("hasAftercast, GW1's exceptions (#3998)", () => {
  function skill(id: string): Skill {
    const found = getSkill(id);
    if (found === undefined) {
      throw new Error(`no skill ${id}`);
    }
    return found;
  }

  /** Whether a shadow-step effect is anywhere in `value`, nested ones too. */
  function shadowSteps(value: unknown): boolean {
    if (Array.isArray(value)) {
      return value.some(shadowSteps);
    }
    if (typeof value !== "object" || value === null) {
      return false;
    }
    return "kind" in value && value.kind === "shadow-step"
      ? true
      : Object.values(value).some(shadowSteps);
  }

  it("a Core preparation and Verata's Gaze have none; a Factions preparation and Inspirational Speech do", () => {
    expect(hasAftercast(skill("ranger.apply-poison"))).toBe(false);
    expect(hasAftercast(skill("necromancer.veratas-gaze"))).toBe(false);
    expect(hasAftercast(skill("ranger.seeking-arrows"))).toBe(true);
    expect(hasAftercast(skill("paragon.inspirational-speech"))).toBe(true);
  });

  it("a shadow step that does not exclusively target a foe has none, but Ride the Lightning", () => {
    const steps = [...SKILLS_BY_ID.values()].filter((s) => shadowSteps(s.effects));
    expect(steps.length).toBeGreaterThan(0);
    for (const step of steps) {
      const expected =
        step.id === "elementalist.ride-the-lightning" ||
        (step.target === "single-enemy" && step.activationSeconds > 0);
      expect(hasAftercast(step), step.id).toBe(expected);
    }
  });

  it("every preparation decides its own, as GW1's campaign does", () => {
    for (const prep of [...SKILLS_BY_ID.values()].filter((s) => s.type === "preparation")) {
      expect(prep.aftercast, prep.id).toBeTypeOf("boolean");
    }
  });
});

describe("canActivate, an attack skill's weapon (ADR-0029)", () => {
  function holding(weaponId: WeaponId) {
    return makeCombatant({
      id: "caster",
      team: 0,
      energy: 50,
      equipment: {
        ...unarmedResolvedEquipment(60),
        mainHand: {
          weapon: WEAPONS[weaponId],
          attributeId: undefined,
          damageType: WEAPONS[weaponId].damageType,
          requirementMet: true,
          creatureDamageScale: undefined,
        },
      },
    });
  }

  function check(skill: Skill | undefined, weaponId: WeaponId) {
    if (skill === undefined) {
      throw new Error("missing skill");
    }
    return canActivate(
      request({
        skill,
        skillBar: [skill.id],
        caster: holding(weaponId),
        targetPosition: vec2(40, 0),
      }),
    );
  }

  const MELEE: Skill = {
    ...SPELL,
    id: "test.melee-attack",
    type: "attack",
    cost: undefined,
    activationSeconds: 0,
    range: 100,
    attack: {
      weapon: "melee",
      weaponDamage: 1,
      bonusDamage: undefined,
      conditionalBonus: undefined,
      strikes: 1,
      unblockable: false,
      chain: undefined,
      criticalWhen: undefined,
      damageType: undefined,
      armorPenetration: 0,
      flightSpeed: undefined,
      onCritical: [],
      onFailedToHit: [],
      onBlocked: [],
    },
    effects: [],
  };

  it("refuses Swift Chop with a sword, before anything else is wrong with it", () => {
    expect(check(getSkill("warrior.swift-chop"), "sword")).toEqual({
      ok: false,
      reason: "wrong-weapon",
    });
    expect(check(getSkill("warrior.swift-chop"), "axe")).toEqual({ ok: true });
  });

  it("refuses Barrage with a staff, and takes any bow", () => {
    expect(check(getSkill("ranger.barrage"), "staff")).toEqual({
      ok: false,
      reason: "wrong-weapon",
    });
    expect(check(getSkill("ranger.barrage"), "hornbow")).toEqual({ ok: true });
  });

  it("refuses a melee attack skill bare-handed, and takes any melee weapon", () => {
    expect(check(MELEE, "unarmed")).toEqual({ ok: false, reason: "wrong-weapon" });
    expect(check(MELEE, "spear")).toEqual({ ok: true });
    expect(check(MELEE, "longbow")).toEqual({ ok: false, reason: "wrong-weapon" });
  });

  it("takes Distracting Blow with any melee weapon, not bare-handed or with a bow (#445)", () => {
    const blow = getSkill("warrior.distracting-blow");
    expect(check(blow, "sword")).toEqual({ ok: true });
    expect(check(blow, "hammer")).toEqual({ ok: true });
    expect(check(blow, "unarmed")).toEqual({ ok: false, reason: "wrong-weapon" });
    expect(check(blow, "longbow")).toEqual({ ok: false, reason: "wrong-weapon" });
  });

  it("checks the weapon before the cost", () => {
    const caster = holding("sword");
    caster.energy = 0;
    const skill = getSkill("warrior.swift-chop");
    expect(skill && canActivate(request({ skill, skillBar: [skill.id], caster }))).toEqual({
      ok: false,
      reason: "wrong-weapon",
    });
  });
});
