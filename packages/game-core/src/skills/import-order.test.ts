// First, before any other game-core module: this order is the test (#5878).
import { NO_OWN_SKILL_BOOST } from "./status.js";
import { describe, expect, it } from "vitest";

import { createRng } from "../rng.js";
import { MINIMAL_GW_INSPIRED_PVP_V1 } from "../ruleset.js";
import { NO_CAST_RULE } from "./cast-state.js";
import { applyEffects } from "./effects.js";
import { makeCombatant } from "./testing.js";

const TROLL_UNGUENT = "ranger.troll-unguent";

describe("game-core with status.ts loaded first (#5878)", () => {
  it("leaves the plain cast rule whole", () => {
    expect(NO_CAST_RULE.own).toBe(NO_OWN_SKILL_BOOST);
  });

  it("interrupts the cast of a foe it knocks down", () => {
    const victim = makeCombatant({ id: "victim", team: 1 });
    victim.cast.beginCast(TROLL_UNGUENT, "victim", 3, undefined);

    const events = applyEffects([{ kind: "knockdown", durationSeconds: 2 }], {
      surroundings: new Map(),
      caster: makeCombatant({ id: "warrior", team: 0 }),
      target: victim,
      rng: createRng(1),
      rules: MINIMAL_GW_INSPIRED_PVP_V1.combat,
    });

    expect(events).toEqual([{ kind: "knocked-down", targetId: "victim", durationSeconds: 2 }]);
    expect(victim.cast.isCasting).toBe(false);
    expect(victim.cast.rechargeRemaining.has(TROLL_UNGUENT)).toBe(true);
  });
});
