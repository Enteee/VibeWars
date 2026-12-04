import { describe, expect, it } from "vitest";

import { RANGE_SPELL } from "../../../distances.js";
import { NO_RANKS, type StatusId } from "../../../skills/status.js";
import { BOT_REACTION, INSTANT_REACTION, createCursor, decide } from "../../behaviour.js";
import { vec2, type Vec2 } from "../../../vec2.js";
import { ghostId } from "../../ghost.js";
import type { MatchSimulation } from "../../simulation.js";
import {
  BOT,
  DT,
  ELEMENTALIST,
  MONK,
  RANGER,
  WARRIOR,
  askBot,
  body,
  contextFor,
  fighter,
  match,
  ruleFor,
} from "./test-support.js";
import fight from "./fight.js";
import { SPIKE_HOLD_MAX_SECONDS } from "./shared.js";

describe("play-build fights (#1189, #1193, #1965)", () => {
  it("stands and fights a melee foe at its elbow with the bow, by a wall or in the open, however fast it thinks", () => {
    // By the field's left edge, and in the middle of it.
    for (const x of [10, 800]) {
      for (const reaction of [INSTANT_REACTION, BOT_REACTION]) {
        const sim = match([
          // No skills: only the bow can do the damage.
          fighter("ranger", 0, RANGER, vec2(x, 400), {
            behaviour: { kind: "play-build", reaction },
            skillBar: [],
          }),
          fighter("foe", 1, WARRIOR, vec2(x + 40, 400), { behaviour: undefined, maxHealth: 1e6 }),
        ]);
        let hits = 0;
        let stood: Vec2 | undefined;
        for (let t = 0; t < 10; t += DT) {
          for (const entry of sim.step(DT).log) {
            if (entry.sourceId === "ranger" && entry.weaponId !== undefined) {
              hits += entry.events.filter(
                (event) => event.kind === "damage" && event.targetId === "foe",
              ).length;
            }
          }
          // Where it stands once the field's edge has placed it: it never leaves.
          stood ??= { ...(sim.get("ranger")?.position ?? vec2(Number.NaN, Number.NaN)) };
        }
        expect(hits, `x ${String(x)}, reaction ${String(reaction.maxSeconds)}`).toBeGreaterThan(3);
        expect(sim.get("ranger")?.position).toEqual(stood);
      }
    }
  });

  it("picks one foe for the team: the lowest health fraction", () => {
    const sim = match([
      fighter("a", 0, ELEMENTALIST, vec2(400, 400)),
      fighter("b", 0, ELEMENTALIST, vec2(400, 460)),
      fighter("whole", 1, WARRIOR, vec2(700, 400), { behaviour: undefined }),
      fighter("hurt", 1, WARRIOR, vec2(700, 600), {
        behaviour: undefined,
        startHealthFraction: 0.7,
      }),
    ]);
    sim.step(DT);
    expect(sim.get("a")?.targetId).toBe("hurt");
    expect(sim.get("b")?.targetId).toBe("hurt");
  });

  it("leaves the team's target for a foe in reach below 60% of its health, to finish it, unless the target is below it too (#2545)", () => {
    const at = (fraction: number, heldFraction = 1) => {
      const sim = match([
        fighter("a", 0, ELEMENTALIST, vec2(400, 400)),
        fighter("b", 0, ELEMENTALIST, vec2(400, 460)),
        fighter("held", 1, WARRIOR, vec2(700, 400), {
          behaviour: undefined,
          startHealthFraction: heldFraction,
        }),
        fighter("hurt", 1, WARRIOR, vec2(700, 600), {
          behaviour: undefined,
          startHealthFraction: fraction,
        }),
      ]);
      const a = sim.get("a");
      if (a !== undefined) {
        a.targetId = "held";
      }
      sim.step(DT);
      return [sim.get("a")?.targetId, sim.get("b")?.targetId];
    };
    expect(at(0.55)).toEqual(["hurt", "hurt"]);
    expect(at(0.65)).toEqual(["held", "held"]);
    expect(at(0.4, 0.5)).toEqual(["held", "held"]);
  });

  it("focuses a foe healer over a slightly more hurt warrior, not a much more hurt one (#2573)", () => {
    const at = (fraction: number) => {
      const sim = match([
        fighter("a", 0, ELEMENTALIST, vec2(400, 400)),
        fighter("healer", 1, MONK, vec2(700, 400), { behaviour: undefined }),
        fighter("warrior", 1, WARRIOR, vec2(700, 500), {
          behaviour: undefined,
          startHealthFraction: fraction,
        }),
      ]);
      sim.step(DT);
      return sim.get("a")?.targetId;
    };
    expect(at(0.8)).toBe("healer");
    expect(at(0.7)).toBe("warrior");
  });

  it("follows the team's target a little past its range, and no further while a foe is in reach (#2573)", () => {
    const at = (past: number) => {
      const held = vec2(400 + RANGE_SPELL + past, 400);
      const sim = match([
        fighter("a", 0, ELEMENTALIST, vec2(held.x - 300, 400)),
        fighter("b", 0, ELEMENTALIST, vec2(400, 400)),
        fighter("held", 1, WARRIOR, held, { behaviour: undefined }),
        fighter("own", 1, WARRIOR, vec2(400, 700), { behaviour: undefined }),
      ]);
      const a = sim.get("a");
      if (a !== undefined) {
        a.targetId = "held";
      }
      sim.step(DT);
      return sim.get("b")?.targetId;
    };
    expect(at(100)).toBe("held");
    expect(at(200)).toBe("own");
  });

  it("fights the foe its team called over the most hurt one, and drops the call when it dies (#1193)", () => {
    const sim = match([
      fighter("a", 0, ELEMENTALIST, vec2(400, 400)),
      fighter("b", 0, ELEMENTALIST, vec2(400, 460)),
      fighter("called", 1, WARRIOR, vec2(700, 400), { behaviour: undefined, maxHealth: 1 }),
      fighter("hurt", 1, WARRIOR, vec2(700, 600), {
        behaviour: undefined,
        startHealthFraction: 0.7,
      }),
    ]);
    sim.setCalledTarget(0, "called");
    sim.step(DT);
    expect(sim.get("a")?.targetId).toBe("called");
    expect(sim.get("b")?.targetId).toBe("called");
    for (let t = 0; t < 10 && sim.get("called")?.combatant.dead === false; t += DT) sim.step(DT);
    expect(sim.get("called")?.combatant.dead).toBe(true);
    for (let t = 0; t < 5; t += DT) sim.step(DT);
    expect(sim.get("a")?.targetId).toBe("hurt");
    expect(sim.get("b")?.targetId).toBe("hurt");
  });

  it("tells the host the target a bot decided on, and none for a body no bot drives (#4188)", () => {
    const sim = match([
      fighter("a", 0, ELEMENTALIST, vec2(400, 400)),
      fighter("foe", 1, WARRIOR, vec2(700, 400), { behaviour: undefined }),
    ]);
    expect(sim.botTargetOf("a")).toBeUndefined();
    sim.step(DT);
    expect(sim.botTargetOf("a")).toBe("foe");
    const foe = sim.get("foe");
    if (foe !== undefined) {
      foe.targetId = "a";
    }
    expect(sim.botTargetOf("foe")).toBeUndefined();
    expect(sim.botTargetOf("nobody")).toBeUndefined();
  });

  it("casts Mirrored Stance only on a foe with a stance on its bar", () => {
    const at = (foeBar: readonly string[]) =>
      match([
        body("a", 0, vec2(0, 0), { behaviour: BOT, skillBar: ["assassin.mirrored-stance"] }),
        body("foe", 1, vec2(300, 0), { skillBar: foeBar }),
      ]);
    expect(askBot(at(["assassin.dash"]), "a")).toMatchObject({
      targetId: "foe",
      useSkillId: "assassin.mirrored-stance",
    });
    expect(askBot(at(["monk.word-of-healing"]), "a").useSkillId).toBeUndefined();
  });

  it("Signet of Midnight only at a melee foe attacking at its elbow, never with attacks of its own (#2132)", () => {
    const MIDNIGHT = "mesmer.signet-of-midnight";
    const at = (skillBar: string[], foeX: number, attacking: boolean) => {
      const sim = match([
        fighter("m", 0, ELEMENTALIST, vec2(400, 400), { skillBar }),
        fighter("foe", 1, WARRIOR, vec2(foeX, 400), { behaviour: undefined }),
      ]);
      const foe = sim.get("foe");
      if (foe !== undefined && attacking) {
        foe.combatant.attack = { targetId: "m", swingElapsed: 0.1, unreachableSeconds: 0 };
      }
      return askBot(sim, "m");
    };
    expect(at([MIDNIGHT], 430, true)).toMatchObject({ useSkillId: MIDNIGHT, targetId: "foe" });
    expect(at([MIDNIGHT], 430, false).useSkillId).toBeUndefined();
    expect(at([MIDNIGHT], 700, true).useSkillId).toBeUndefined();
    expect(at([MIDNIGHT, "warrior.sever-artery"], 430, true).useSkillId).not.toBe(MIDNIGHT);
  });

  it("shouts one that only acts on a state only while it holds (#2096)", () => {
    const at = (bar: readonly string[], foeFraction: number, corpse: boolean) => {
      const sim = match([
        body("a", 0, vec2(0, 0), { behaviour: BOT, skillBar: [...bar] }),
        body("dead", 0, vec2(0, 200)),
        body("foe", 1, vec2(300, 0)),
      ]);
      const foe = sim.get("foe")?.combatant;
      const dead = sim.get("dead")?.combatant;
      if (foe === undefined || dead === undefined) throw new Error("no bodies");
      foe.health = foe.maxHealth * foeFraction;
      dead.dead = corpse;
      return sim;
    };
    const youWillDie = ["warrior.you-will-die"];
    expect(askBot(at(youWillDie, 0.89, false), "a").useSkillId).toBe("warrior.you-will-die");
    expect(askBot(at(youWillDie, 1, false), "a").useSkillId).toBeUndefined();
    expect(askBot(at(["warrior.retreat"], 1, true), "a")).toMatchObject({
      targetId: "a",
      useSkillId: "warrior.retreat",
    });
    expect(askBot(at(["warrior.retreat"], 1, false), "a").useSkillId).toBeUndefined();
  });

  it("holding Protector's Defense, stands rather than walk to a foe out of reach (#2096)", () => {
    const sim = match([
      body("a", 0, vec2(0, 0), { behaviour: BOT, skillBar: [] }),
      body("foe", 1, vec2(300, 0)),
    ]);
    sim.get("a")?.combatant.statuses.apply("protectors-defense", 7, "a", NO_RANKS);
    expect(askBot(sim, "a")).toMatchObject({
      targetId: "foe",
      moveTo: undefined,
      attackTargetId: undefined,
    });
  });
});

describe("play-build's Ranger attacks (#2159)", () => {
  const OATH = "ranger.oath-shot";
  const SCREAM = "ranger.screaming-shot";
  const oath = (expertise: number, recharging: readonly string[]): MatchSimulation => {
    const bar = [OATH, "ranger.power-shot", "ranger.savage-shot", "ranger.distracting-shot"];
    const sim = match([
      fighter("r", 0, RANGER, vec2(400, 400), {
        behaviour: undefined,
        skillBar: bar,
        attributeRanks: new Map([["ranger.expertise", expertise]]),
      }),
      fighter("foe", 1, WARRIOR, vec2(700, 400), { behaviour: undefined, skillBar: [] }),
    ]);
    for (const id of recharging) {
      sim.get("r")?.combatant.cast.startRecharge(id, 10);
    }
    return sim;
  };

  it("holds Oath Shot at Expertise 7, or with fewer than two others recharging", () => {
    const two = ["ranger.power-shot", "ranger.savage-shot"];
    expect(askBot(oath(7, two), "r").useSkillId).not.toBe(OATH);
    expect(askBot(oath(8, ["ranger.power-shot"]), "r").useSkillId).not.toBe(OATH);
    expect(askBot(oath(8, []), "r").useSkillId).not.toBe(OATH);
  });

  it("uses Oath Shot at Expertise 8 with two others recharging", () => {
    expect(
      askBot(oath(8, ["ranger.power-shot", "ranger.savage-shot", "ranger.distracting-shot"]), "r"),
    ).toMatchObject({ useSkillId: OATH, targetId: "foe" });
  });

  it("shoots Screaming Shot at a foe within earshot not yet Bleeding", () => {
    const sim = match([
      fighter("r", 0, RANGER, vec2(400, 400), { behaviour: undefined, skillBar: [SCREAM] }),
      fighter("foe", 1, WARRIOR, vec2(600, 400), { behaviour: undefined, skillBar: [] }),
      fighter("near", 1, WARRIOR, vec2(600, 440), { behaviour: undefined, skillBar: [] }),
    ]);
    sim.setTarget("r", "foe");
    expect(askBot(sim, "r")).toMatchObject({ useSkillId: SCREAM, targetId: "foe" });
    sim.get("foe")?.combatant.statuses.apply("bleeding", 10, "x", NO_RANKS);
    expect(askBot(sim, "r")).toMatchObject({ useSkillId: SCREAM, targetId: "near" });
    sim.get("near")?.combatant.statuses.apply("bleeding", 10, "x", NO_RANKS);
    expect(askBot(sim, "r")).toMatchObject({ useSkillId: SCREAM, targetId: "foe" });
  });
});

describe("a healer fights from its post (#2615)", () => {
  /** A monk with a foe out of its reach, `mate` beside it or not; nothing in range. */
  const decide = (mate: boolean) => {
    const sim = match([
      fighter("m", 0, MONK, vec2(200, 400)),
      ...(mate ? [fighter("mate", 0, WARRIOR, vec2(300, 400))] : []),
      fighter("foe", 1, WARRIOR, vec2(200 + RANGE_SPELL + 200, 400)),
    ]);
    return fight.decide(
      ruleFor(
        sim,
        "m",
        { targetId: "foe" },
        { check: () => ({ ok: false, reason: "out-of-range" }) },
      ),
    );
  };

  it("neither walks in to cast nor to swing with an ally to cover", () => {
    const intent = decide(true);
    expect(intent?.useSkillId).toBeUndefined();
    expect(intent?.attackTargetId).toBeUndefined();
    expect(intent?.targetId).toBe("foe");
  });

  it("walks in to fight with nobody to cover", () => {
    const intent = decide(false);
    expect(intent?.useSkillId ?? intent?.attackTargetId).toBeDefined();
  });
});

describe("damage dealers spike the team's target together (#2631)", () => {
  const FLARE = "elementalist.flare";
  const EMPATHY = "mesmer.empathy";
  const IMMOLATE = "elementalist.immolate";
  const RODGORTS = "elementalist.rodgorts-invocation";
  const INSTANT = { kind: "play-build", reaction: INSTANT_REACTION } as const;
  /**
   * Bot `a` with `bar`, beside caster `b` with `mate` unless `lone`,
   * both thinking as `behaviour`, and a foe at `foeFraction` of its
   * health in range of both; Fire Magic at `fire` for both.
   */
  const spike = ({
    bar = [FLARE],
    mate = [FLARE],
    lone = false,
    foeFraction = 1,
    fire = 12,
    behaviour = BOT,
  }: {
    bar?: readonly string[];
    mate?: readonly string[];
    lone?: boolean;
    foeFraction?: number;
    fire?: number;
    behaviour?: typeof BOT;
  } = {}) => {
    const ranks = new Map([["elementalist.fire-magic", fire]]);
    return match([
      body("a", 0, vec2(400, 400), { behaviour, skillBar: [...bar], attributeRanks: ranks }),
      ...(lone
        ? []
        : [
            body("b", 0, vec2(400, 460), {
              behaviour,
              skillBar: [...mate],
              attributeRanks: ranks,
            }),
          ]),
      body("foe", 1, vec2(700, 400), { startHealthFraction: foeFraction }),
    ]);
  };
  const decideFor = (sim: MatchSimulation, cursor = createCursor()) =>
    fight.decide(ruleFor(sim, "a", { targetId: "foe", cursor }));
  const recharge = (sim: MatchSimulation, id: string) => {
    sim.get(id)?.combatant.cast.startRecharge(FLARE, 10);
  };

  it("fires with a teammate's spike skill ready too", () => {
    expect(decideFor(spike())).toMatchObject({ useSkillId: FLARE, targetId: "foe" });
  });

  it("holds and swings while the teammate's is recharging, then fires after 4 s", () => {
    const sim = spike();
    recharge(sim, "b");
    const cursor = createCursor();
    expect(decideFor(sim, cursor)).toMatchObject({ useSkillId: undefined, attackTargetId: "foe" });
    expect(cursor.spikeTargetId).toBe("foe");
    cursor.spikeHeldSeconds = SPIKE_HOLD_MAX_SECONDS;
    expect(decideFor(sim, cursor)).toMatchObject({ useSkillId: FLARE, targetId: "foe" });
    expect(cursor.spikeTargetId).toBeUndefined();
  });

  it("holding out of its spike's range, walks into it rather than swing at a nearer foe (#4656)", () => {
    const sim = match([
      body("a", 0, vec2(100, 400), { behaviour: BOT, skillBar: [FLARE] }),
      body("b", 0, vec2(600, 460), { behaviour: BOT, skillBar: [FLARE] }),
      body("near", 1, vec2(100, 300)),
      body("foe", 1, vec2(700, 400)),
    ]);
    const cursor = createCursor();
    expect(decideFor(sim, cursor)).toMatchObject({
      useSkillId: undefined,
      attackTargetId: undefined,
      targetId: "foe",
      moveTo: vec2(700, 400),
    });
    expect(cursor.spikeTargetId).toBe("foe");
  });

  it("fires at once, with nobody ready, when it doesn't hold its spike skills", () => {
    const sim = spike();
    recharge(sim, "b");
    expect(fight.decide(ruleFor(sim, "a", { targetId: "foe", spikeHold: false }))).toMatchObject({
      useSkillId: FLARE,
      targetId: "foe",
    });
  });

  it("starts the clock again for a new target", () => {
    const sim = spike();
    recharge(sim, "b");
    const cursor = createCursor();
    cursor.spikeTargetId = "other";
    cursor.spikeHeldSeconds = SPIKE_HOLD_MAX_SECONDS;
    expect(decideFor(sim, cursor)?.useSkillId).toBeUndefined();
    expect(cursor.spikeHeldSeconds).toBe(0);
  });

  it("doesn't count a dazed teammate, slow to cast, as ready", () => {
    const sim = spike();
    sim.get("b")?.combatant.statuses.apply("dazed", 10, "x", NO_RANKS);
    expect(decideFor(sim)?.useSkillId).toBeUndefined();
  });

  it("still holds at half the target's health, and finishes it below 30% at once", () => {
    const half = spike({ foeFraction: 0.5 });
    recharge(half, "b");
    expect(decideFor(half)?.useSkillId).toBeUndefined();
    const low = spike({ foeFraction: 0.25 });
    recharge(low, "b");
    expect(decideFor(low)?.useSkillId).toBe(FLARE);
  });

  it("fires a faster spike skill as much later as the slower one takes longer", () => {
    const sim = spike({ bar: [IMMOLATE], mate: [RODGORTS] });
    const cursor = createCursor();
    expect(decideFor(sim, cursor)?.useSkillId).toBeUndefined();
    expect(cursor.spikeReadySeconds).toBe(0);
    cursor.spikeReadySeconds = 1;
    expect(decideFor(sim, cursor)?.useSkillId).toBe(IMMOLATE);
    expect(cursor.spikeReadySeconds).toBeUndefined();
  });

  it("lands a 2 s and a 1 s spike skill together", () => {
    const sim = spike({ bar: [IMMOLATE], mate: [RODGORTS], behaviour: INSTANT });
    const landed = new Map<string, number>();
    for (let t = 0; t < 4 && landed.size < 2; t += DT) {
      for (const entry of sim.step(DT).log) {
        const hit = entry.events.some(
          (event) => event.kind === "damage" && event.targetId === "foe",
        );
        if (hit && entry.skillId !== undefined && !landed.has(entry.skillId)) {
          landed.set(entry.skillId, entry.atSeconds);
        }
      }
    }
    const rodgorts = landed.get(RODGORTS) ?? Number.NaN;
    expect(Math.abs((landed.get(IMMOLATE) ?? Number.NaN) - rodgorts)).toBeLessThanOrEqual(0.05);
  });

  it("fires at once as the team's only damage dealer", () => {
    expect(decideFor(spike({ lone: true }))?.useSkillId).toBe(FLARE);
  });

  it("casts a hex while it holds its spike skill", () => {
    const sim = spike({ bar: [FLARE, EMPATHY] });
    recharge(sim, "b");
    expect(decideFor(sim)).toMatchObject({ useSkillId: EMPATHY, targetId: "foe" });
  });

  it("holds and fires the same with no rank in the spike skill's attribute", () => {
    const held = spike({ fire: 0 });
    recharge(held, "b");
    expect(decideFor(held)?.useSkillId).toBeUndefined();
    expect(decideFor(spike({ fire: 0 }))?.useSkillId).toBe(FLARE);
  });
});

describe("damage dealers strip the protection off the team's target first (#2634)", () => {
  const FLARE = "elementalist.flare";
  const STRIP = "necromancer.strip-enchantment";
  /**
   * Bot `a` with `bar`, beside caster `b` with Flare unless `lone`, and a
   * foe in range of both under `status`, if any. No Death Magic: Strip Enchantment
   * is at rank 0.
   */
  const strip = ({
    bar = [FLARE, STRIP],
    lone = false,
    status = "protective-spirit",
  }: { bar?: readonly string[]; lone?: boolean; status?: StatusId | null } = {}) => {
    const ranks = new Map([["elementalist.fire-magic", 12]]);
    const sim = match([
      body("a", 0, vec2(400, 400), { behaviour: BOT, skillBar: [...bar], attributeRanks: ranks }),
      ...(lone
        ? []
        : [
            body("b", 0, vec2(400, 460), {
              behaviour: BOT,
              skillBar: [FLARE],
              attributeRanks: ranks,
            }),
          ]),
      body("foe", 1, vec2(700, 400)),
    ]);
    if (status !== null) {
      sim.get("foe")?.combatant.statuses.apply(status, 10, "x", NO_RANKS);
    }
    return sim;
  };
  const decideFor = (sim: MatchSimulation, id = "a", spikeHold = true) =>
    fight.decide(ruleFor(sim, id, { targetId: "foe", spikeHold }));

  it("casts Strip Enchantment at a target under Protective Spirit before its spike skill", () => {
    expect(decideFor(strip())).toMatchObject({ useSkillId: STRIP, targetId: "foe" });
  });

  it("spikes as #2631 with no enchantment on the target", () => {
    expect(decideFor(strip({ status: null }))?.useSkillId).toBe(FLARE);
  });

  it("leaves an enchantment no defence skill applies: spikes as today", () => {
    expect(decideFor(strip({ status: "illusionary-weaponry" }))?.useSkillId).toBe(FLARE);
  });

  it("keeps a teammate's spike held until the strip is cast, and not for a recharging one", () => {
    const sim = strip();
    expect(decideFor(sim, "b")?.useSkillId).toBeUndefined();
    sim.get("a")?.combatant.cast.startRecharge(STRIP, 10);
    expect(decideFor(sim, "b")?.useSkillId).toBe(FLARE);
  });

  it("strips, alone, then casts its damage with nobody to wait for", () => {
    const sim = strip({ bar: [FLARE, "necromancer.rip-enchantment"], lone: true });
    expect(decideFor(sim)?.useSkillId).toBe("necromancer.rip-enchantment");
    sim.get("a")?.combatant.cast.startRecharge("necromancer.rip-enchantment", 10);
    expect(decideFor(sim)?.useSkillId).toBe(FLARE);
  });

  it("casts in bar order when it doesn't hold its spike skills", () => {
    expect(decideFor(strip(), "a", false)?.useSkillId).toBe(FLARE);
  });
});

describe("casters aim area skills at clumped foes (#4147)", () => {
  const FIREBALL = "elementalist.fireball";
  const IMMOLATE = "elementalist.immolate";

  /** An elementalist with `skillBar` at (400, 400); `t` alone at (700, 400), three foes together further. */
  function clumped(skillBar: string[]): MatchSimulation {
    return match([
      fighter("m", 0, ELEMENTALIST, vec2(400, 400), { skillBar }),
      fighter("t", 1, WARRIOR, vec2(700, 400), { behaviour: undefined }),
      fighter("c0", 1, WARRIOR, vec2(700, 600), { behaviour: undefined }),
      fighter("c1", 1, WARRIOR, vec2(740, 600), { behaviour: undefined }),
      fighter("c2", 1, WARRIOR, vec2(700, 640), { behaviour: undefined }),
    ]);
  }

  it("casts Fireball at the clump, not the lone team target", () => {
    expect(fight.decide(ruleFor(clumped([FIREBALL]), "m", { targetId: "t" }))).toMatchObject({
      useSkillId: FIREBALL,
      targetId: "c0",
    });
  });

  it("casts it at a fixed target: called, a ghost on the altar or being finished", () => {
    expect(
      fight.decide(ruleFor(clumped([FIREBALL]), "m", { targetId: "t", targetFixed: true })),
    ).toMatchObject({ useSkillId: FIREBALL, targetId: "t" });
  });

  it("casts a single-target spell at the team target", () => {
    expect(fight.decide(ruleFor(clumped([IMMOLATE]), "m", { targetId: "t" }))).toMatchObject({
      useSkillId: IMMOLATE,
      targetId: "t",
    });
  });

  it("keeps the target its team called, as play-build tells it", () => {
    const sim = clumped([FIREBALL]);
    expect(askBot(sim, "m")).toMatchObject({ useSkillId: FIREBALL, targetId: "c0" });
    expect(
      decide(BOT, createCursor(), contextFor(sim, "m", { calledTargetId: "t" })),
    ).toMatchObject({ useSkillId: FIREBALL, targetId: "t" });
  });
});

describe("snares on the diver (#4156)", () => {
  const CRIPPLING_SHOT = "ranger.crippling-shot";
  const HUNTERS_SHOT = "ranger.hunters-shot";

  /** A ranger with `skillBar` at (400, 400), its monk at (300, 600) with `d` on it, the team's target `target` at (800, 400). */
  function dived(skillBar: string[], target = "t"): MatchSimulation {
    const sim = match([
      fighter("r", 0, RANGER, vec2(400, 400), { skillBar }),
      fighter("monk", 0, MONK, vec2(300, 600), { behaviour: undefined }),
      fighter(target, 1, WARRIOR, vec2(800, 400), { behaviour: undefined }),
      fighter("d", 1, WARRIOR, vec2(340, 600), { behaviour: undefined }),
    ]);
    sim.setTarget("d", "monk");
    return sim;
  }

  it("casts Crippling Shot at the warrior on its healer, its other attacks at the team target", () => {
    expect(fight.decide(ruleFor(dived([CRIPPLING_SHOT]), "r", { targetId: "t" }))).toMatchObject({
      useSkillId: CRIPPLING_SHOT,
      targetId: "d",
    });
    expect(
      fight.decide(ruleFor(dived([HUNTERS_SHOT]), "r", { targetId: "t", spikeHold: false })),
    ).toMatchObject({
      useSkillId: HUNTERS_SHOT,
      targetId: "t",
    });
  });

  it("casts it at a ghost team target", () => {
    const ghost = ghostId(1);
    expect(
      fight.decide(ruleFor(dived([CRIPPLING_SHOT], ghost), "r", { targetId: ghost })),
    ).toMatchObject({ useSkillId: CRIPPLING_SHOT, targetId: ghost });
  });

  it("holds it for the spike at the team target, not on its way to the diver (#4290)", () => {
    /** `r` with Crippling Shot and a mate `b` whose Hunter's Shot recharges; `d` diving only if `diving`. */
    const spiking = (diving: boolean): MatchSimulation => {
      const sim = match([
        fighter("r", 0, RANGER, vec2(400, 400), { skillBar: [CRIPPLING_SHOT] }),
        fighter("b", 0, RANGER, vec2(400, 460), { skillBar: [HUNTERS_SHOT] }),
        fighter("monk", 0, MONK, vec2(300, 600), { behaviour: undefined }),
        fighter("t", 1, WARRIOR, vec2(800, 400), { behaviour: undefined }),
        ...(diving ? [fighter("d", 1, WARRIOR, vec2(340, 600), { behaviour: undefined })] : []),
      ]);
      if (diving) sim.setTarget("d", "monk");
      sim.get("b")?.combatant.cast.startRecharge(HUNTERS_SHOT, 10);
      return sim;
    };
    const calm = ruleFor(spiking(false), "r", { targetId: "t" });
    expect(fight.decide(calm)).toMatchObject({ useSkillId: undefined, attackTargetId: "t" });
    expect(calm.cursor.spikeTargetId).toBe("t");
    expect(fight.decide(ruleFor(spiking(true), "r", { targetId: "t" }))).toMatchObject({
      useSkillId: CRIPPLING_SHOT,
      targetId: "d",
    });
  });
});

describe("knocks down a foe blocking an ally's blows (#4228)", () => {
  const SHOCK = "elementalist.shock";

  /**
   * An elementalist with Shock at (400, 400), the team's target `t` at
   * (420, 430), and `b` at (420, 370) in Gladiator's Defense, its warrior
   * swinging at `b`.
   */
  function stancing(): MatchSimulation {
    const sim = match([
      fighter("e", 0, ELEMENTALIST, vec2(400, 400), { skillBar: [SHOCK] }),
      fighter("w", 0, WARRIOR, vec2(450, 370), { behaviour: undefined }),
      fighter("t", 1, WARRIOR, vec2(420, 430), { behaviour: undefined }),
      fighter("b", 1, WARRIOR, vec2(420, 370), { behaviour: undefined }),
    ]);
    sim.get("b")?.combatant.statuses.apply("gladiators-defense", 10, "b", NO_RANKS);
    sim.setTarget("w", "b");
    return sim;
  }

  it("casts Shock at the blocker, not the team target", () => {
    expect(fight.decide(ruleFor(stancing(), "e", { targetId: "t" }))).toMatchObject({
      useSkillId: SHOCK,
      targetId: "b",
    });
  });

  it("casts it at a fixed target, the spike aside", () => {
    expect(
      fight.decide(
        ruleFor(stancing(), "e", { targetId: "t", targetFixed: true, spikeHold: false }),
      ),
    ).toMatchObject({ useSkillId: SHOCK, targetId: "t" });
  });
});

describe("blinds on an attacker (#4239)", () => {
  const BLINDING_FLASH = "elementalist.blinding-flash";

  /** An elementalist with Blinding Flash at (400, 400), its monk at (300, 600), the team's target `t` a caster at (700, 400), and `d` at (340, 600). */
  function dived(attacking: boolean): MatchSimulation {
    const sim = match([
      fighter("m", 0, ELEMENTALIST, vec2(400, 400), { skillBar: [BLINDING_FLASH] }),
      fighter("monk", 0, MONK, vec2(300, 600), { behaviour: undefined }),
      fighter("t", 1, ELEMENTALIST, vec2(700, 400), { behaviour: undefined }),
      fighter("d", 1, WARRIOR, vec2(340, 600), { behaviour: undefined }),
    ]);
    if (attacking) {
      sim.setTarget("d", "monk");
      const foe = sim.get("d");
      if (foe === undefined) throw new Error("no d");
      foe.combatant.attack = { targetId: "monk", swingElapsed: 0.1, unreachableSeconds: 0 };
    }
    return sim;
  }

  it("casts Blinding Flash at the warrior on its monk, not the caster it targets", () => {
    expect(fight.decide(ruleFor(dived(true), "m", { targetId: "t" }))).toMatchObject({
      useSkillId: BLINDING_FLASH,
      targetId: "d",
    });
  });

  it("casts it at the team's target with no foe attacking", () => {
    expect(fight.decide(ruleFor(dived(false), "m", { targetId: "t" }))).toMatchObject({
      useSkillId: BLINDING_FLASH,
      targetId: "t",
    });
  });

  it("casts it at a called target", () => {
    expect(
      fight.decide(ruleFor(dived(true), "m", { targetId: "t", targetFixed: true })),
    ).toMatchObject({ useSkillId: BLINDING_FLASH, targetId: "t" });
  });
});
