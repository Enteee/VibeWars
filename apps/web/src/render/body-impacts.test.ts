import type { StatusId } from "@vibewars/game-core";
import type { CombatMessage } from "@vibewars/game-session";
import { describe, expect, it } from "vitest";

import {
  ATTACK_STAR_COLOUR,
  FLYING_SPELL_BURST_COLOUR,
  IMPACT_REACH,
  IMPACT_SECONDS,
  IMPACT_SPARKS,
  MAX_IMPACTS,
  SPIKE_LOOK,
  ENCHANTMENT_SPARKLES,
  HEAL_MOTES_FEWEST,
  HEAL_MOTES_MOST,
  HEX_SHARDS,
  emitImpactSparks,
  healMotes,
  impactMarks,
  impactsFor,
  mergeImpacts,
  particlesFor,
  type Impact,
} from "./body-impacts.js";
import { ACTOR_RADIUS, FLOATING_TEXT_OFFSET_X, FLOATING_TEXT_OFFSET_Y } from "./arena-snapshot.js";
import { CombatParticles } from "./combat-particles.js";

const DAMAGE = 0xff7b72;
const CONDITION = 0xffa657;
const HEAL = 0x7ee787;
const HEX = 0xa77bff;
const ENCHANTMENT = 0xe8c27a;

function message(
  skillId: string,
  events: CombatMessage["events"],
  cause: CombatMessage["cause"] = "skill",
): CombatMessage {
  return {
    casterSessionId: "me",
    cause,
    skillId: cause === "skill" ? skillId : "",
    weaponId: cause === "weapon" ? "sword" : "",
    attributeId: "",
    events,
    doubleStrike: false,
  };
}

/** Each impact as body, shape and colour. */
function shapes(m: CombatMessage): readonly (readonly [string, string, number])[] {
  return impactsFor(m).map((impact) => [impact.anchorId, impact.shape, impact.colour]);
}

describe("impactsFor (#1139)", () => {
  it("bursts a damage spell in damage and glows a heal in heal", () => {
    expect(
      shapes(
        message("elementalist.immolate", [
          { kind: "damage", targetId: "foe", amount: 50, unreduced: 50, critical: false },
        ]),
      ),
    ).toEqual([["foe", "burst", DAMAGE]]);
    expect(
      shapes(message("monk.orison-of-healing", [{ kind: "heal", targetId: "ally", amount: 60 }])),
    ).toEqual([["ally", "glow", HEAL]]);
  });

  it("colours by the skill type where the palette has one", () => {
    expect(
      shapes(
        message("necromancer.faintheartedness", [
          {
            kind: "status-applied",
            targetId: "foe",
            statusId: "faintheartedness",
            durationSeconds: 8,
          },
        ]),
      ),
    ).toEqual([["foe", "burst", HEX]]);
    expect(
      shapes(
        message("monk.guardian", [
          { kind: "status-applied", targetId: "ally", statusId: "guardian", durationSeconds: 5 },
        ]),
      ),
    ).toEqual([["ally", "glow", ENCHANTMENT]]);
  });

  it("bursts in condition when it only applied conditions, in damage when it also hurt", () => {
    expect(
      shapes(
        message("necromancer.enfeeble", [
          { kind: "status-applied", targetId: "foe", statusId: "weakness", durationSeconds: 10 },
        ]),
      ),
    ).toEqual([["foe", "burst", CONDITION]]);
    expect(
      shapes(
        message("elementalist.immolate", [
          { kind: "damage", targetId: "foe", amount: 30, unreduced: 30, critical: false },
          { kind: "status-applied", targetId: "foe", statusId: "bleeding", durationSeconds: 15 },
        ]),
      ),
    ).toEqual([["foe", "burst", DAMAGE]]);
  });

  it("bursts the drained body and glows the caster on life steal", () => {
    expect(
      shapes(
        message("necromancer.vampiric-gaze", [
          { kind: "life-stolen", targetId: "foe", amount: 20 },
          { kind: "heal", targetId: "me", amount: 20 },
        ]),
      ),
    ).toEqual([
      ["foe", "burst", DAMAGE],
      ["me", "glow", HEAL],
    ]);
  });

  it("bursts a body a skill made lose health, not its caster (#1678)", () => {
    expect(
      shapes(
        message("necromancer.enfeebling-touch", [
          { kind: "health-loss", targetId: "foe", amount: 53 },
        ]),
      ),
    ).toEqual([["foe", "burst", DAMAGE]]);
  });

  it("lets harm beat help on one body, and flashes every body an area touched", () => {
    expect(
      shapes(
        message("elementalist.immolate", [
          { kind: "heal", targetId: "foe", amount: 5 },
          { kind: "damage", targetId: "foe", amount: 50, unreduced: 50, critical: false },
        ]),
      ),
    ).toEqual([["foe", "burst", DAMAGE]]);
    const area = message(
      "elementalist.immolate",
      ["a", "b", "c"].map((targetId) => ({
        kind: "damage" as const,
        targetId,
        amount: 40,
        unreduced: 40,
        critical: false,
      })),
    );
    expect(impactsFor(area).map((impact) => impact.anchorId)).toEqual(["a", "b", "c"]);
  });

  it("flashes nothing for a swing, a tick, a lone miss or block, or a skill it does not know", () => {
    const hit = {
      kind: "damage",
      targetId: "foe",
      amount: 10,
      unreduced: 10,
      critical: false,
    } as const;
    expect(impactsFor(message("", [hit], "weapon"))).toEqual([]);
    expect(impactsFor(message("", [hit], "degeneration"))).toEqual([]);
    expect(
      impactsFor(message("warrior.swift-chop", [{ kind: "attack-blocked", targetId: "foe" }])),
    ).toEqual([]);
    expect(
      impactsFor(message("warrior.swift-chop", [{ kind: "attack-missed", targetId: "foe" }])),
    ).toEqual([]);
    expect(impactsFor(message("nobody.no-such-skill", [hit]))).toEqual([]);
  });
});

describe("impactsFor, flight and hit (#3292)", () => {
  const hit = {
    kind: "damage",
    targetId: "foe",
    amount: 50,
    unreduced: 50,
    critical: false,
  } as const;

  it("lands a flying spell that hit in a warm landing burst, and shows nothing for one that missed", () => {
    expect(shapes(message("elementalist.glowstone", [hit]))).toEqual([
      ["foe", "landing", FLYING_SPELL_BURST_COLOUR],
    ]);
    expect(
      shapes(
        message("elementalist.lightning-orb", [
          { kind: "status-applied", targetId: "foe", statusId: "blind", durationSeconds: 3 },
        ]),
      ),
    ).toEqual([["foe", "landing", FLYING_SPELL_BURST_COLOUR]]);
    expect(
      shapes(message("elementalist.glowstone", [{ kind: "attack-dodged", targetId: "foe" }])),
    ).toEqual([]);
  });

  it("strikes a gold star on every body an attack skill harmed", () => {
    expect(shapes(message("warrior.mighty-blow", [hit]))).toEqual([
      ["foe", "star", ATTACK_STAR_COLOUR],
    ]);
    expect(
      shapes(
        message("warrior.sever-artery", [
          hit,
          { kind: "status-applied", targetId: "foe", statusId: "bleeding", durationSeconds: 15 },
        ]),
      ),
    ).toEqual([["foe", "star", ATTACK_STAR_COLOUR]]);
  });

  it("leaves a skill that neither flies nor attacks as it was", () => {
    expect(shapes(message("elementalist.immolate", [hit]))).toEqual([["foe", "burst", DAMAGE]]);
  });
});

function impact(anchorId: string, remainingSeconds = IMPACT_SECONDS): Impact {
  return { anchorId, shape: "burst", colour: DAMAGE, remainingSeconds, sparks: "hit" };
}

describe("impact sparks (#4659)", () => {
  const sparksOf = (m: CombatMessage): readonly string[] =>
    impactsFor(m).map((each) => each.sparks);

  it("throws sparks only off a body the skill hurt, twice as many on a critical hit", () => {
    const hit = {
      kind: "damage",
      targetId: "foe",
      amount: 40,
      unreduced: 40,
      critical: false,
    } as const;
    const crit = { ...hit, critical: true };
    expect(sparksOf(message("elementalist.immolate", [hit]))).toEqual(["hit"]);
    expect(sparksOf(message("warrior.mighty-blow", [crit]))).toEqual(["critical"]);
    expect(
      sparksOf(
        message("necromancer.enfeeble", [
          { kind: "status-applied", targetId: "foe", statusId: "weakness", durationSeconds: 10 },
        ]),
      ),
    ).toEqual(["none"]);
    expect(
      sparksOf(message("monk.orison-of-healing", [{ kind: "heal", targetId: "ally", amount: 60 }])),
    ).toEqual(["none"]);
  });

  it("throws 6 to 10 sparks in the impact's colour, doubled on a critical hit, none for none", () => {
    const body = { at: { x: 0, y: 0 }, radius: ACTOR_RADIUS, layer: 0 };
    const [fewest, most] = IMPACT_SPARKS;
    for (let seed = 0; seed < 12; seed += 1) {
      const pool = new CombatParticles();
      emitImpactSparks(pool, impact("a"), body, seed);
      expect(pool.count).toBeGreaterThanOrEqual(fewest);
      expect(pool.count).toBeLessThanOrEqual(most);
      const thrown = pool.count;
      pool.forEachLive((particle) => {
        expect(particle.colour).toBe(DAMAGE);
      });
      const doubled = new CombatParticles();
      emitImpactSparks(doubled, { ...impact("a"), sparks: "critical" }, body, seed);
      expect(doubled.count).toBe(thrown * 2);
    }
    const none = new CombatParticles();
    emitImpactSparks(none, { ...impact("a"), sparks: "none" }, body, 3);
    expect(none.count).toBe(0);
  });
});

describe("mergeImpacts (#1139)", () => {
  it("replaces an older impact on the same body with the newer", () => {
    const merged = mergeImpacts([impact("a", 0.1)], [{ ...impact("a"), shape: "glow" }], 0.05);
    expect(merged).toEqual([{ ...impact("a"), shape: "glow" }]);
  });

  it("ages the live ones and drops the spent", () => {
    const merged = mergeImpacts([impact("a", 0.25), impact("b", 0.05)], [], 0.1);
    expect(merged).toHaveLength(1);
    expect(merged[0]?.anchorId).toBe("a");
    expect(merged[0]?.remainingSeconds).toBeCloseTo(0.15, 9);
  });

  it("keeps at most 64, dropping the oldest", () => {
    const live = Array.from({ length: MAX_IMPACTS }, (_, k) => impact(`old-${String(k)}`));
    const merged = mergeImpacts(live, [impact("new")], 0);
    expect(merged).toHaveLength(MAX_IMPACTS);
    expect(merged[0]?.anchorId).toBe("old-1");
    expect(merged.at(-1)?.anchorId).toBe("new");
  });
});

describe("impactMarks (#1139)", () => {
  /** Every mark's furthest reach from the centre. */
  function reach(marks: ReturnType<typeof impactMarks>): number {
    return Math.max(
      ...marks.map((mark) =>
        mark.kind === "spike" ? Math.hypot(mark.to.x, mark.to.y) : mark.radius,
      ),
    );
  }

  it("stays inside r + 6 for both shapes, every moment, both motion settings", () => {
    for (const radius of [14, 10]) {
      for (const shape of ["burst", "glow"] as const) {
        for (let step = 0; step <= 10; step += 1) {
          const remainingSeconds = (IMPACT_SECONDS * step) / 10;
          for (const reducedMotion of [false, true]) {
            const marks = impactMarks(
              { ...impact("a", remainingSeconds), shape },
              radius,
              reducedMotion,
            );
            expect(reach(marks)).toBeLessThanOrEqual(radius + IMPACT_REACH + 1e-9);
          }
        }
      }
    }
  });

  it("reaches a landing and a star past the target ring, thick and outlined, clear of the health bar and the damage number (#3292)", () => {
    for (const shape of ["landing", "star"] as const) {
      for (const reducedMotion of [false, true]) {
        for (let step = 0; step <= 10; step += 1) {
          const remainingSeconds = (IMPACT_SECONDS * step) / 10;
          const marks = impactMarks(
            { ...impact("a", remainingSeconds), shape },
            ACTOR_RADIUS,
            reducedMotion,
          );
          // 12 round, less the ones that would point up into the bar or right into the number.
          expect(marks).toHaveLength(6);
          for (const mark of marks) {
            if (mark.kind !== "spike") {
              throw new Error("a spiked shape draws only spikes");
            }
            const out = Math.hypot(mark.to.x, mark.to.y);
            // Past the target ring at r + 8, and the dashed edge a ward draws.
            expect(out).toBeGreaterThan(ACTOR_RADIUS + 8);
            expect(out).toBeLessThanOrEqual(ACTOR_RADIUS + 15);
            expect(mark.to.y / out).toBeGreaterThanOrEqual(-0.7);
            // The number starts right of the body with its bottom below the centre, and rises.
            for (let t = 0; t <= 1; t += 0.25) {
              const x = mark.from.x + t * (mark.to.x - mark.from.x);
              const y = mark.from.y + t * (mark.to.y - mark.from.y);
              expect(x < FLOATING_TEXT_OFFSET_X || y > FLOATING_TEXT_OFFSET_Y).toBe(true);
            }
            expect(mark.width).toBeGreaterThanOrEqual(3);
            expect(mark.outlined).toBe(true);
          }
        }
      }
    }
    expect(SPIKE_LOOK.burst.outlined).toBe(false);
  });

  it("crosses the body's edge with an attack skill's star, like a crosshair (#3292)", () => {
    for (let step = 0; step <= 10; step += 1) {
      const remainingSeconds = (IMPACT_SECONDS * step) / 10;
      for (const mark of impactMarks(
        { ...impact("a", remainingSeconds), shape: "star" },
        14,
        false,
      )) {
        if (mark.kind === "spike") {
          expect(Math.hypot(mark.from.x, mark.from.y)).toBeLessThan(14);
        }
      }
    }
    const fresh = impactMarks({ ...impact("a"), shape: "star" }, 14, true);
    expect(impactMarks({ ...impact("a", 0.01), shape: "star" }, 14, true)).toEqual(fresh);
  });

  it("bursts 8 spikes that grow out and fade, and glows a ring that contracts", () => {
    const start = impactMarks(impact("a"), 14, false);
    expect(start).toHaveLength(8);
    expect(reach(start)).toBeCloseTo(17, 9);
    expect(start[0]?.alpha).toBe(1);
    const late = impactMarks(impact("a", IMPACT_SECONDS / 2), 14, false);
    expect(reach(late)).toBeCloseTo(18.5, 9);
    expect(late[0]?.alpha).toBeCloseTo(0.5, 9);

    const glow = impactMarks({ ...impact("a"), shape: "glow" }, 14, false);
    expect(glow).toEqual([
      { kind: "tint", radius: 14, alpha: 0.35 },
      { kind: "ring", radius: 20, alpha: 1 },
    ]);
  });

  it("holds a frozen form at full alpha under reduced motion, whatever the time left", () => {
    for (const shape of ["burst", "glow"] as const) {
      const fresh = impactMarks({ ...impact("a"), shape }, 14, true);
      const late = impactMarks({ ...impact("a", 0.01), shape }, 14, true);
      expect(late).toEqual(fresh);
    }
    expect(impactMarks({ ...impact("a"), shape: "glow" }, 14, true)).toEqual([
      { kind: "tint", radius: 14, alpha: 0.35 },
      { kind: "ring", radius: 18, alpha: 1 },
    ]);
    const burst = impactMarks(impact("a"), 14, true);
    expect(burst.every((mark) => mark.alpha === 1)).toBe(true);
    expect(reach(burst)).toBeCloseTo(18.5, 9);
  });
});

describe("a skill's particles (#4662)", () => {
  const healOf = (amount: number) =>
    particlesFor(message("monk.orison-of-healing", [{ kind: "heal", targetId: "ally", amount }]));
  const status = (skillId: string, statusId: StatusId) =>
    particlesFor(
      message(skillId, [{ kind: "status-applied", targetId: "x", statusId, durationSeconds: 5 }]),
    );

  it("throws heal motes by the amount healed", () => {
    expect([29, 30, 65, 100, 250].map((amount) => healOf(amount)[0]?.count)).toEqual([
      3, 3, 7, 10, 10,
    ]);
    expect(healOf(65)).toEqual([{ kind: "heal-rise", anchorId: "ally", count: 7, colour: HEAL }]);
    expect([0, 29, 30, 200].map(healMotes)).toEqual([HEAL_MOTES_FEWEST, 3, 3, HEAL_MOTES_MOST]);
  });

  it("sums one body's heals in one message first", () => {
    expect(
      particlesFor(
        message("monk.heal-party", [
          { kind: "heal", targetId: "ally", amount: 40 },
          { kind: "heal", targetId: "ally", amount: 40 },
          { kind: "heal", targetId: "me", amount: 40 },
        ]),
      ).map((burst) => [burst.anchorId, burst.count]),
    ).toEqual([
      ["ally", 8],
      ["me", 4],
    ]);
  });

  it("throws nothing for regen, a zone's heal or an unknown skill", () => {
    const heal = { kind: "heal", targetId: "ally", amount: 60 } as const;
    expect(particlesFor(message("", [heal], "degeneration"))).toEqual([]);
    expect(particlesFor(message("", [heal], "zone"))).toEqual([]);
    expect(particlesFor(message("nobody.no-such-skill", [heal]))).toEqual([]);
  });

  it("sparkles once for an enchantment, shards once for a hex, nothing for a condition", () => {
    expect(status("monk.guardian", "guardian")).toEqual([
      { kind: "sparkle", anchorId: "x", count: ENCHANTMENT_SPARKLES, colour: ENCHANTMENT },
    ]);
    expect(status("necromancer.faintheartedness", "faintheartedness")).toEqual([
      { kind: "shard", anchorId: "x", count: HEX_SHARDS, colour: HEX },
    ]);
    expect(status("necromancer.enfeeble", "weakness")).toEqual([]);
  });
});
