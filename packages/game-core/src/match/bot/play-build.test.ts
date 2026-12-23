import { describe, expect, it, vi } from "vitest";

import { ANNIHILATION_MATCH_RULES, KING_OF_THE_HILL_MATCH_RULES } from "../../match-rules.js";
import { distance, vec2, type Vec2 } from "../../vec2.js";
import {
  BOT_REACTION,
  createCursor,
  decide,
  decideNow,
  INSTANT_REACTION,
  NO_OBJECTIVES,
  type Behaviour,
  type BehaviourContext,
  type BehaviourIntent,
  type Reaction,
} from "../behaviour.js";
import type { CombatLogEntry } from "../combat-log.js";
import { ghostId, type GhostField } from "../ghost.js";
import { MatchSimulation } from "../simulation.js";
import { NO_RANKS } from "../../skills/status.js";
import {
  BOT,
  BOUNDS,
  CONTEXT_SEED,
  DT,
  ELEMENTALIST,
  MONK,
  RANGER,
  RULESET,
  WARRIOR,
  askBot,
  contextFor,
  fighter,
  match,
  starter,
} from "./rules/test-support.js";
import { REGROUP_SPREAD, reactionSeconds } from "./rules/shared.js";
import { pace } from "./play-build.js";
import {
  PLAN_SECONDS,
  escortSpot,
  flankParty,
  flankWaypoint,
  planPhase,
  teamPlan,
  type TeamPlan,
} from "./plan.js";

describe("play-build's target in King of the Hill (#2600)", () => {
  const ALTAR = vec2(800, 400);
  const FOE_GHOST = ghostId(1);

  /** Team 1's ghost rising at `foeGhostAt`, a bot of team 0 and a badly hurt foe player in its range. */
  function hill(foeGhostAt: Vec2) {
    const field: GhostField = {
      level: 24,
      altar: ALTAR,
      altarLayer: 0,
      spawns: [
        { team: 0, position: vec2(100, 400), layer: 0 },
        { team: 1, position: foeGhostAt, layer: 0 },
      ],
    };
    return new MatchSimulation({
      seed: "hill",
      ruleset: RULESET,
      bounds: BOUNDS,
      matchRules: KING_OF_THE_HILL_MATCH_RULES,
      ghostField: field,
      participants: [
        fighter("bot", 0, ELEMENTALIST, vec2(600, 400)),
        fighter("foe", 1, WARRIOR, vec2(650, 500), {
          behaviour: undefined,
          startHealthFraction: 0.3,
        }),
      ],
    });
  }

  const targetOf = (sim: MatchSimulation, extra: Partial<BehaviourContext> = {}) =>
    decide(
      BOT,
      createCursor(),
      contextFor(sim, "bot", { objectives: { ...NO_OBJECTIVES, altar: ALTAR }, ...extra }),
    ).targetId;

  it("kills the foe's ghost on an altar nobody holds before a foe player about to fall", () => {
    expect(targetOf(hill(vec2(820, 400)))).toBe(FOE_GHOST);
  });

  it("kills the foe's ghost holding the altar", () => {
    expect(
      targetOf(hill(vec2(820, 400)), {
        objectives: { ...NO_OBJECTIVES, altar: ALTAR, altarHolder: 1 },
      }),
    ).toBe(FOE_GHOST);
  });

  it("fights as ever while its team holds the altar", () => {
    expect(
      targetOf(hill(vec2(820, 400)), {
        objectives: { ...NO_OBJECTIVES, altar: ALTAR, altarHolder: 0 },
      }),
    ).toBe("foe");
  });

  it("fights as ever while the foe's ghost is off the altar, though in range", () => {
    expect(targetOf(hill(vec2(700, 300)))).toBe("foe");
  });

  it("leaves a ghost on the altar beyond spell range alone", () => {
    const sim = new MatchSimulation({
      seed: "hill",
      ruleset: RULESET,
      bounds: BOUNDS,
      matchRules: KING_OF_THE_HILL_MATCH_RULES,
      ghostField: {
        level: 24,
        altar: vec2(1300, 400),
        altarLayer: 0,
        spawns: [
          { team: 0, position: vec2(100, 400), layer: 0 },
          { team: 1, position: vec2(1300, 400), layer: 0 },
        ],
      },
      participants: [
        fighter("bot", 0, ELEMENTALIST, vec2(600, 400)),
        fighter("foe", 1, WARRIOR, vec2(650, 500), {
          behaviour: undefined,
          startHealthFraction: 0.3,
        }),
      ],
    });
    expect(
      decide(
        BOT,
        createCursor(),
        contextFor(sim, "bot", { objectives: { ...NO_OBJECTIVES, altar: vec2(1300, 400) } }),
      ).targetId,
    ).toBe("foe");
  });

  it("keeps a target its team called", () => {
    expect(targetOf(hill(vec2(820, 400)), { calledTargetId: "foe" })).toBe("foe");
  });
});

describe("play-build (#1189)", () => {
  it("asks for at most one skill per think", () => {
    const sim = match([
      fighter("ranger", 0, RANGER, vec2(400, 400)),
      fighter("foe", 1, ELEMENTALIST, vec2(700, 400)),
    ]);
    const requestSkill = vi.spyOn(sim, "requestSkill");
    const seconds = 10;
    for (let t = 0; t < seconds; t += DT) sim.step(DT);
    const thinks = Math.ceil(seconds / 0.25) + 1;
    const asked = requestSkill.mock.calls.filter(([id]) => id === "ranger").length;
    expect(asked).toBeGreaterThan(0);
    expect(asked).toBeLessThanOrEqual(thinks);
  });

  it("asks for nothing while dead", () => {
    const sim = new MatchSimulation({
      seed: "respawn",
      ruleset: RULESET,
      bounds: BOUNDS,
      matchRules: { ...ANNIHILATION_MATCH_RULES, deathRule: "respawn", respawnSeconds: 1 },
      participants: [
        fighter("monk", 0, MONK, vec2(400, 400), { maxHealth: 1 }),
        fighter("foe", 1, WARRIOR, vec2(430, 400), { behaviour: undefined }),
        fighter("spare", 0, WARRIOR, vec2(1550, 750), { behaviour: undefined }),
      ],
    });
    sim.requestAttack("foe", "monk");
    let died = false;
    for (let t = 0; t < 10 && !died; t += DT) {
      died = sim
        .step(DT)
        .log.some((entry) =>
          entry.events.some((event) => event.kind === "death" && event.targetId === "monk"),
        );
    }
    expect(died).toBe(true);
    const requestSkill = vi.spyOn(sim, "requestSkill");
    sim.step(DT);
    expect(sim.get("monk")?.combatant.dead).toBe(true);
    expect(requestSkill).not.toHaveBeenCalled();
  });
});

describe("play-build's reaction time (#2606)", () => {
  /** The ticks at which a lone ranger, asked every tick, makes a new decision; and its moves. */
  function decisions(reaction: Reaction, ticks: number) {
    const sim = match([
      fighter("ranger", 0, RANGER, vec2(400, 400)),
      fighter("foe", 1, WARRIOR, vec2(1200, 400), { behaviour: undefined }),
    ]);
    const behaviour: Behaviour = { kind: "play-build", reaction };
    const cursor = createCursor();
    const at: number[] = [];
    const moves: Pick<BehaviourIntent, "moveDirection" | "moveTo">[] = [];
    for (let tick = 0; tick < ticks; tick += 1) {
      const thinks = cursor.thinks;
      const { moveDirection, moveTo } = decide(behaviour, cursor, contextFor(sim, "ranger"));
      moves.push({ moveDirection, moveTo });
      if (cursor.thinks > thinks) at.push(tick);
    }
    return { at, moves };
  }

  it("decides at once, then holds each decision 0.15-0.4 s, its move with it", () => {
    const { at, moves } = decisions(BOT_REACTION, 200);
    expect(at[0]).toBe(0);
    expect(moves.some((move) => move.moveTo !== undefined || move.moveDirection.x !== 0)).toBe(
      true,
    );
    expect(at.length).toBeGreaterThan(20);
    for (let index = 1; index < at.length; index += 1) {
      const [from, to] = [at[index - 1] ?? 0, at[index] ?? 0];
      expect((to - from) * DT).toBeGreaterThanOrEqual(0.15 - 1e-9);
      expect((to - from) * DT).toBeLessThanOrEqual(0.4 + 1e-9);
      for (let tick = from + 1; tick < to; tick += 1) expect(moves[tick]).toEqual(moves[from]);
    }
  });

  it.each([
    ["in a fight", undefined],
    ["before the start", { secondsLeft: 60 }],
  ])("paced before its context is built, decides the same %s (#5794)", (_, preMatch) => {
    const fight = () =>
      match([
        fighter("ranger", 0, RANGER, vec2(400, 400)),
        fighter("foe", 1, WARRIOR, vec2(900, 400)),
      ]);
    const [whole, split] = [fight(), fight()];
    const [wholeCursor, splitCursor] = [createCursor(), createCursor()];
    let held = 0;
    for (let tick = 0; tick < 200; tick += 1) {
      const context = contextFor(split, "ranger", { preMatch });
      const paced = pace(BOT, splitCursor, context.self, DT, preMatch !== undefined);
      if (paced !== undefined) held += 1;
      expect(paced ?? decideNow(BOT, splitCursor, context)).toEqual(
        decide(BOT, wholeCursor, contextFor(whole, "ranger", { preMatch })),
      );
      whole.step(DT);
      split.step(DT);
    }
    expect(splitCursor).toEqual(wholeCursor);
    expect(held).toBeGreaterThan(100);
  });

  it("leaves a guard's pace to its own decision (#5794)", () => {
    const sim = match([fighter("ranger", 0, RANGER, vec2(400, 400))]);
    const { self } = contextFor(sim, "ranger");
    const post: Behaviour = {
      kind: "guard",
      post: vec2(400, 400),
      aggroUnits: 300,
      leashUnits: 300,
      thinkSeconds: 1,
      rooted: false,
    };
    const cursor = createCursor();
    cursor.waitSeconds = 1;
    const before = { ...cursor };
    expect(pace(post, cursor, self, DT, true)).toBeUndefined();
    expect(cursor).toEqual(before);
  });

  it("decides every tick with no reaction time", () => {
    const { at } = decisions(INSTANT_REACTION, 20);
    expect(at).toEqual([...Array(20).keys()]);
  });

  it("draws the same time from the same bot and decision, 0.15-0.4 s and about 0.275 on average", () => {
    expect(reactionSeconds(BOT_REACTION, 1, "bot-a", 3)).toBe(
      reactionSeconds(BOT_REACTION, 1, "bot-a", 3),
    );
    expect(reactionSeconds(BOT_REACTION, 1, "bot-a", 3)).not.toBe(
      reactionSeconds(BOT_REACTION, 1, "bot-b", 3),
    );
    // Another match, another draw (#2624): no id is the quicker in every match.
    expect(reactionSeconds(BOT_REACTION, 1, "bot-a", 3)).not.toBe(
      reactionSeconds(BOT_REACTION, 2, "bot-a", 3),
    );
    let sum = 0;
    for (let thinks = 0; thinks < 1000; thinks += 1) {
      const seconds = reactionSeconds(BOT_REACTION, 1, "bot-a", thinks);
      expect(seconds).toBeGreaterThanOrEqual(0.15);
      expect(seconds).toBeLessThan(0.4);
      sum += seconds;
    }
    expect(sum / 1000).toBeGreaterThan(0.25);
    expect(sum / 1000).toBeLessThan(0.3);
  });
});

describe("play-build and a well's sacrifice (#1730)", () => {
  const WELL_OF_BLOOD = "necromancer.well-of-blood";

  /** A bot whose only skill is Well of Blood, at `fraction` of its Health, a foe far off. */
  function wellBot(fraction: number, corpse: boolean): MatchSimulation {
    const sim = match([
      fighter("n", 0, MONK, vec2(400, 400), {
        skillBar: [WELL_OF_BLOOD],
        startHealthFraction: fraction,
      }),
      fighter("foe", 1, WARRIOR, vec2(1400, 400), { behaviour: undefined }),
      fighter("fallen", 1, WARRIOR, vec2(450, 400), { behaviour: undefined }),
    ]);
    if (corpse) {
      const fallen = sim.get("fallen")?.combatant;
      if (fallen === undefined) throw new Error("no fallen");
      fallen.statuses.apply("burning", 10, "foe", NO_RANKS);
      fallen.health = 0.2;
      sim.step(DT);
      expect(fallen.dead).toBe(true);
    } else {
      sim.remove("fallen");
    }
    return sim;
  }

  it.each([
    [0.55, false, true],
    [0.4, false, false],
    [0.4, true, true],
  ])("at %d of its Health, a corpse near: %s, uses the well: %s", (fraction, corpse, used) => {
    const sim = wellBot(fraction, corpse);
    expect(askBot(sim, "n").useSkillId === WELL_OF_BLOOD).toBe(used);
  });
});

describe("play-build in a whole match (#1189)", () => {
  /** Every log entry of a 1v1 of two bots, to its end or `seconds`. */
  function duel(seed: string, seconds: number): { log: CombatLogEntry[]; sim: MatchSimulation } {
    const sim = new MatchSimulation({
      seed,
      ruleset: RULESET,
      bounds: BOUNDS,
      matchRules: ANNIHILATION_MATCH_RULES,
      participants: [
        fighter("warrior", 0, WARRIOR, vec2(400, 400)),
        fighter("necro", 1, starter("Necromancer/Elementalist"), vec2(1000, 400)),
      ],
    });
    const log: CombatLogEntry[] = [];
    for (let t = 0; t < seconds && sim.phase === "active"; t += DT) {
      log.push(...sim.step(DT).log);
    }
    return { log, sim };
  }

  it("plays a 1v1 of two starter builds to its end within 5 minutes", () => {
    const { sim } = duel("duel", 300);
    expect(sim.phase).toBe("finished");
  });

  it("plays the same match from the same seed", () => {
    expect(duel("same", 60).log).toEqual(duel("same", 60).log);
  });

  it("keeps a warrior alive longer with a bot monk beside it", () => {
    function survival(withMonk: boolean): number {
      const participants = [
        // A warrior that does not fight back or heal itself, against a ranger
        // that will not fall: only the monk can keep it up.
        fighter("warrior", 0, WARRIOR, vec2(400, 400), { behaviour: undefined, maxHealth: 150 }),
        fighter("foe", 1, RANGER, vec2(800, 400), { maxHealth: 1e5 }),
      ];
      if (withMonk) participants.push(fighter("monk", 0, MONK, vec2(250, 400)));
      const sim = new MatchSimulation({
        seed: "outlive",
        ruleset: RULESET,
        bounds: BOUNDS,
        matchRules: ANNIHILATION_MATCH_RULES,
        participants,
      });
      let t = 0;
      while (t < 300 && sim.get("warrior")?.combatant.dead === false) {
        sim.step(DT);
        t += DT;
      }
      return t;
    }
    expect(survival(true)).toBeGreaterThan(survival(false));
  });
});

describe("play-build with three teams (#2685)", () => {
  /** A bot of team 0 between a team-1 foe and a team-2 foe, neither a bot. */
  function threeWay(x: Vec2, xHealth: number, p: Vec2, pHealth: number): MatchSimulation {
    return new MatchSimulation({
      seed: "three-way",
      ruleset: RULESET,
      bounds: BOUNDS,
      matchRules: ANNIHILATION_MATCH_RULES,
      teamCount: 3,
      participants: [
        fighter("bot", 0, ELEMENTALIST, vec2(600, 400)),
        fighter("x", 1, WARRIOR, x, { behaviour: undefined, startHealthFraction: xHealth }),
        fighter("p", 2, WARRIOR, p, { behaviour: undefined, startHealthFraction: pHealth }),
      ],
    });
  }

  const targetOf = (sim: MatchSimulation, extra: Partial<BehaviourContext> = {}) =>
    decide(BOT, createCursor(), contextFor(sim, "bot", extra)).targetId;

  it("fights the team attacking it, not a weaker one that is not", () => {
    const sim = threeWay(vec2(700, 400), 0.4, vec2(700, 300), 1);
    sim.setTarget("p", "bot");
    expect(targetOf(sim)).toBe("p");
  });

  it("with no team attacking, fights the weaker team in reach", () => {
    expect(targetOf(threeWay(vec2(700, 400), 1, vec2(700, 300), 0.5))).toBe("p");
    expect(targetOf(threeWay(vec2(700, 400), 1, vec2(1550, 400), 0.3))).toBe("x");
  });

  it("fights a team's players in reach, not another team's ghost beside it", () => {
    const sim = new MatchSimulation({
      seed: "three-way",
      ruleset: RULESET,
      bounds: BOUNDS,
      matchRules: KING_OF_THE_HILL_MATCH_RULES,
      teamCount: 3,
      ghostField: {
        level: 24,
        altar: vec2(1300, 700),
        altarLayer: 0,
        spawns: [
          { team: 0, position: vec2(100, 400), layer: 0 },
          { team: 1, position: vec2(650, 450), layer: 0 },
          { team: 2, position: vec2(1500, 100), layer: 0 },
        ],
      },
      participants: [
        fighter("bot", 0, ELEMENTALIST, vec2(600, 400)),
        fighter("x", 1, WARRIOR, vec2(1550, 750), { behaviour: undefined }),
        fighter("p", 2, WARRIOR, vec2(700, 300), { behaviour: undefined }),
      ],
    });
    expect(targetOf(sim)).toBe("p");
  });

  it("keeps fighting its front while both teams engage it one each", () => {
    const sim = threeWay(vec2(700, 400), 1, vec2(700, 300), 0.5);
    sim.setTarget("x", "bot");
    sim.setTarget("p", "bot");
    const kept = { ...createCursor(), front: 1 };
    decide(BOT, kept, contextFor(sim, "bot"));
    expect(kept.front).toBe(1);
    const fresh = createCursor();
    decide(BOT, fresh, contextFor(sim, "bot"));
    expect(fresh.front).toBe(2);
  });

  it("turns on a lone attacker while its front is near but idle", () => {
    const sim = threeWay(vec2(700, 400), 1, vec2(700, 300), 1);
    sim.setTarget("p", "bot");
    const cursor = { ...createCursor(), front: 1 };
    decide(BOT, cursor, contextFor(sim, "bot"));
    expect(cursor.front).toBe(2);
  });

  it("turns on a team that sets two more on it than its front", () => {
    const sim = new MatchSimulation({
      seed: "three-way",
      ruleset: RULESET,
      bounds: BOUNDS,
      matchRules: ANNIHILATION_MATCH_RULES,
      teamCount: 3,
      participants: [
        fighter("bot", 0, ELEMENTALIST, vec2(600, 400)),
        fighter("x", 1, WARRIOR, vec2(700, 400), {
          behaviour: undefined,
          startHealthFraction: 0.3,
        }),
        fighter("p", 2, WARRIOR, vec2(700, 300), { behaviour: undefined }),
        fighter("q", 2, WARRIOR, vec2(650, 300), { behaviour: undefined }),
      ],
    });
    sim.setTarget("p", "bot");
    sim.setTarget("q", "bot");
    const cursor = { ...createCursor(), front: 1 };
    decide(BOT, cursor, contextFor(sim, "bot"));
    expect(cursor.front).toBe(2);
  });

  it("ties fresh teams to the nearer, then to the next in turn order, not the lower (#3749)", () => {
    /** A fresh bot of team `own`, a full-health foe of each other team `at` its distance. */
    const frontOf = (own: number, away: Readonly<Record<number, number>>): number | undefined => {
      const sim = new MatchSimulation({
        seed: "three-way",
        ruleset: RULESET,
        bounds: BOUNDS,
        matchRules: ANNIHILATION_MATCH_RULES,
        teamCount: 3,
        participants: [
          fighter("bot", own, ELEMENTALIST, vec2(600, 400)),
          ...Object.entries(away).map(([team, x], n) =>
            fighter(`foe${team}`, Number(team), WARRIOR, vec2(600 + x * (n === 0 ? 1 : -1), 400), {
              behaviour: undefined,
            }),
          ),
        ],
      });
      const cursor = createCursor();
      decide(BOT, cursor, contextFor(sim, "bot"));
      return cursor.front;
    };
    expect(frontOf(0, { 1: 100, 2: 100 })).toBe(1);
    expect(frontOf(1, { 0: 100, 2: 100 })).toBe(2);
    expect(frontOf(2, { 0: 100, 1: 100 })).toBe(0);
    expect(frontOf(0, { 1: 150, 2: 100 })).toBe(2);
    expect(frontOf(2, { 0: 100, 1: 150 })).toBe(0);
    expect(frontOf(2, { 0: 150, 1: 100 })).toBe(1);
  });

  it("keeps a target its team called, of either team", () => {
    const sim = threeWay(vec2(700, 400), 1, vec2(700, 300), 1);
    sim.setTarget("p", "bot");
    expect(targetOf(sim, { calledTargetId: "x" })).toBe("x");
  });

  it("plays a three-team match of bots to its time limit, every team fighting", () => {
    const sim = new MatchSimulation({
      seed: "three-way-match",
      ruleset: RULESET,
      bounds: BOUNDS,
      matchRules: { ...ANNIHILATION_MATCH_RULES, timeLimitSeconds: 60 },
      teamCount: 3,
      participants: [
        fighter("a1", 0, WARRIOR, vec2(200, 200)),
        fighter("a2", 0, MONK, vec2(150, 250)),
        fighter("b1", 1, WARRIOR, vec2(1400, 200)),
        fighter("b2", 1, MONK, vec2(1450, 250)),
        fighter("c1", 2, WARRIOR, vec2(800, 700)),
        fighter("c2", 2, MONK, vec2(800, 750)),
      ],
    });
    const dealt = new Set<number>();
    for (let t = 0; t < 600 && sim.phase === "active"; t += DT) {
      for (const entry of sim.step(DT).log) {
        const source = entry.sourceId === undefined ? undefined : sim.get(entry.sourceId);
        if (source !== undefined && entry.events.some((event) => event.kind === "damage")) {
          dealt.add(source.combatant.team);
        }
      }
    }
    expect(sim.phase).toBe("finished");
    expect([...dealt].sort()).toEqual([0, 1, 2]);
  });
});

describe("play-build's pull-in gate (#3832)", () => {
  // Team 0 spawns round (100,400), team 1 round (1500,400). A mate has
  // walked to (1300,400) and fights foe-a; the bot is still at its spawn.
  const sim = match([
    fighter("bot", 0, WARRIOR, vec2(100, 300)),
    fighter("mate", 0, WARRIOR, vec2(100, 500)),
    fighter("foe-a", 1, WARRIOR, vec2(1500, 300), { behaviour: undefined }),
    fighter("foe-b", 1, WARRIOR, vec2(1500, 500), { behaviour: undefined }),
  ]);

  /** The first second of a phase in which team 0's plan is `plan`. */
  const when = (plan: TeamPlan): number => {
    for (let phase = 0; ; phase += 1) {
      if (teamPlan(CONTEXT_SEED, 0, phase * PLAN_SECONDS, undefined) === plan)
        return phase * PLAN_SECONDS + 1;
    }
  };

  /**
   * `id`'s view at `now`, at `selfAt` (its spawn by default), its
   * teammate at the front fighting foe-a, foe-a at `foeAt`.
   */
  const viewOf = (
    id: string,
    now: number,
    foeAt = vec2(1400, 300),
    selfAt?: Vec2,
  ): BehaviourContext => {
    const other = id === "bot" ? "mate" : "bot";
    const participants = [...sim.participants()].map((each) =>
      each.id === other
        ? { ...each, position: vec2(1300, 400), targetId: "foe-a" }
        : each.id === "foe-a"
          ? { ...each, position: foeAt }
          : each.id === id && selfAt !== undefined
            ? { ...each, position: selfAt }
            : each,
    );
    const self = participants.find((each) => each.id === id);
    if (self === undefined) throw new Error(`no ${id}`);
    return contextFor(sim, id, { participants, self, now });
  };

  it("leaves a far teammate's target to walk to its hold spot", () => {
    const intent = decide(BOT, createCursor(), viewOf("bot", when("hold")));
    expect(intent.targetId).toBeUndefined();
    // The hold point is 35% of the way across, at (590,400).
    expect(distance(intent.moveTo ?? vec2(0, 0), vec2(590, 400))).toBeLessThan(REGROUP_SPREAD);
  });

  it("fights a teammate's target that comes near while it holds", () => {
    // Within its hold leash, so plan-move leaves it to the fight.
    const intent = decide(
      BOT,
      createCursor(),
      viewOf("bot", when("hold"), vec2(820, 400), vec2(520, 400)),
    );
    expect(intent.targetId).toBe("foe-a");
  });

  it("leaves a far teammate's target to swing to its flank waypoint", () => {
    const now = when("flank");
    const flanker = ["bot", "mate"].find((id) =>
      flankParty(viewOf(id, now), viewOf(id, now).self, planPhase(now)),
    );
    if (flanker === undefined) throw new Error("no flanker");
    const view = viewOf(flanker, now);
    const intent = decide(BOT, createCursor(), view);
    expect(intent.targetId).toBeUndefined();
    expect(intent.moveTo).toEqual(flankWaypoint(view, view.self, 1, planPhase(now))?.point);
  });

  it("keeps to its give-up once rested: no walk back to the waypoint, no refused far target", () => {
    const now = when("flank");
    const flanker = ["bot", "mate"].find((id) =>
      flankParty(viewOf(id, now), viewOf(id, now).self, planPhase(now)),
    );
    if (flanker === undefined) throw new Error("no flanker");
    const view = viewOf(flanker, now);
    // It gave the swing up hurt with a foe in reach, then rested out of
    // reach past REST_FRACTION: plan-move has latched, and close-in and
    // the pull-in gate must keep to it too.
    const self = {
      ...view.self,
      combatant: { ...view.self.combatant, health: 0.8 * view.self.combatant.health },
    };
    const rested: BehaviourContext = {
      ...view,
      self,
      participants: view.participants.map((each) => (each.id === flanker ? self : each)),
    };
    const cursor = createCursor();
    cursor.planGaveUp = planPhase(now);
    const intent = decide(BOT, cursor, rested);
    expect(intent.moveTo).not.toEqual(flankWaypoint(view, view.self, 1, planPhase(now))?.point);
    expect(intent.targetId).toBe("foe-a");
  });

  it("takes a far teammate's target under push, as ever", () => {
    expect(decide(BOT, createCursor(), viewOf("bot", when("push"))).targetId).toBe("foe-a");
  });

  /** The bot's view at `when("push")` with an active human, `you`, beside it (#3833). */
  const escortView = (): BehaviourContext => {
    const escorted = match([
      fighter("bot", 0, WARRIOR, vec2(100, 300)),
      fighter("mate", 0, WARRIOR, vec2(100, 500)),
      fighter("you", 0, WARRIOR, vec2(300, 400)),
      fighter("foe-a", 1, WARRIOR, vec2(1500, 300), { behaviour: undefined }),
      fighter("foe-b", 1, WARRIOR, vec2(1500, 500), { behaviour: undefined }),
    ]);
    const participants = [...escorted.participants()].map((each) =>
      each.id === "mate"
        ? { ...each, position: vec2(1300, 400), targetId: "foe-a" }
        : each.id === "foe-a"
          ? { ...each, position: vec2(1400, 300) }
          : each,
    );
    const isBot = (id: string): boolean => id !== "you";
    return contextFor(escorted, "bot", { participants, now: when("push"), isBot });
  };

  it("leaves a far teammate's target to escort its active human (#3833)", () => {
    const view = escortView();
    const intent = decide(BOT, createCursor(), view);
    expect(intent.targetId).toBeUndefined();
    expect(intent.moveTo).toEqual(escortSpot(view, view.self, "frontline", createCursor())?.point);
  });

  it("takes a far teammate's target when told not to escort (#3833)", () => {
    const loner = {
      kind: "play-build",
      reaction: { minSeconds: 0.25, maxSeconds: 0.25 },
      escort: false,
    } as const;
    expect(decide(loner, createCursor(), escortView()).targetId).toBe("foe-a");
  });
});

describe("play-build's frontline peels for its backline (#4141)", () => {
  /**
   * Team 0: `peeler` (a bot playing `build`) at `at`, a monk at (300, 400);
   * team 1: `x` hurt to 0.7 beside the peeler, `d` diving the monk.
   */
  function dive(at: Vec2, build = WARRIOR, xHealth = 0.7): MatchSimulation {
    const sim = match([
      fighter("peeler", 0, build, at),
      fighter("monk", 0, MONK, vec2(300, 400)),
      fighter("x", 1, WARRIOR, vec2(at.x + 40, at.y), {
        behaviour: undefined,
        startHealthFraction: xHealth,
      }),
      fighter("d", 1, WARRIOR, vec2(340, 400), { behaviour: undefined }),
    ]);
    sim.setTarget("d", "monk");
    return sim;
  }

  const targetOf = (
    sim: MatchSimulation,
    extra: Partial<BehaviourContext> = {},
    cursor = createCursor(),
  ) => decide(BOT, cursor, contextFor(sim, "peeler", extra)).targetId;

  it("turns from the foe beside it on the one diving its healer", () => {
    const sim = dive(vec2(600, 400));
    expect(targetOf(sim)).toBe("d");
    sim.setTarget("d", "peeler");
    expect(targetOf(sim)).toBe("x");
  });

  it("keeps the diver as its focus, the one its team's bot caller calls (#4188)", () => {
    const cursor = createCursor();
    expect(targetOf(dive(vec2(600, 400)), {}, cursor)).toBe("d");
    expect(cursor.focusId).toBe("d");
  });

  it("keeps a target its team called", () => {
    expect(targetOf(dive(vec2(600, 400)), { calledTargetId: "x" })).toBe("x");
  });

  it("finishes its own target below FINISH_FRACTION first", () => {
    const sim = dive(vec2(600, 400), WARRIOR, 0.5);
    sim.setTarget("peeler", "x");
    expect(targetOf(sim)).toBe("x");
  });

  it("finishes a spike first", () => {
    const cursor = { ...createCursor(), spikeTargetId: "x" };
    expect(targetOf(dive(vec2(600, 400)), {}, cursor)).not.toBe("d");
  });

  it("is not pulled back from beyond FOCUS_REACH past spell range", () => {
    expect(targetOf(dive(vec2(340 + 420 + 150 + 20, 400)))).toBe("x");
  });

  it("is a frontline's job: a ranged bot keeps its target", () => {
    expect(targetOf(dive(vec2(600, 400), ELEMENTALIST))).not.toBe("d");
  });
});

describe("play-build under a punishing hex (#4199)", () => {
  /** Puts `status` on `id`, as a foe's hex lands. */
  function hex(sim: MatchSimulation, id: string, status: "empathy" | "backfire"): void {
    sim.get(id)?.combatant.statuses.apply(status, 10, "foe", NO_RANKS);
  }

  it("an Empathied warrior ends its swing and starts no new one", () => {
    const sim = match([
      fighter("w", 0, WARRIOR, vec2(400, 400), { skillBar: [] }),
      fighter("f", 1, WARRIOR, vec2(440, 400), { behaviour: undefined, skillBar: [] }),
    ]);
    for (let t = 0; t < 2 && sim.get("w")?.combatant.attack === undefined; t += DT) sim.step(DT);
    expect(sim.get("w")?.combatant.attack).toBeDefined();
    expect(askBot(sim, "w")).toMatchObject({ attackTargetId: "f", stopAttack: false });
    hex(sim, "w", "empathy");
    expect(askBot(sim, "w")).toMatchObject({ attackTargetId: undefined, stopAttack: true });
  });

  it("a Backfired elementalist casts no Fireball, and attacks instead", () => {
    const sim = match([
      fighter("e", 0, ELEMENTALIST, vec2(400, 400), { skillBar: ["elementalist.fireball"] }),
      fighter("f", 1, WARRIOR, vec2(600, 400), { behaviour: undefined, skillBar: [] }),
    ]);
    expect(askBot(sim, "e").useSkillId).toBe("elementalist.fireball");
    hex(sim, "e", "backfire");
    expect(askBot(sim, "e")).toMatchObject({ useSkillId: undefined, attackTargetId: "f" });
  });

  /** A Backfired monk at `ownHealth`, a warrior ally at a quarter of its health. */
  function backfiredHealer(ownHealth: number): BehaviourIntent {
    const sim = match([
      fighter("m", 0, MONK, vec2(400, 400), {
        skillBar: ["monk.orison-of-healing"],
        startHealthFraction: ownHealth,
      }),
      fighter("a", 0, WARRIOR, vec2(480, 400), {
        behaviour: undefined,
        startHealthFraction: 0.25,
      }),
    ]);
    hex(sim, "m", "backfire");
    return askBot(sim, "m");
  }

  it("a Backfired monk still heals an ally about to fall while it can pay", () => {
    expect(backfiredHealer(0.9)).toMatchObject({
      useSkillId: "monk.orison-of-healing",
      targetId: "a",
    });
  });

  it("a Backfired monk does not heal when the price would leave it at half or less", () => {
    expect(backfiredHealer(0.4).useSkillId).toBeUndefined();
  });

  it("a Backfired monk takes the hex off itself", () => {
    const sim = match([fighter("m", 0, MONK, vec2(400, 400), { skillBar: ["monk.remove-hex"] })]);
    hex(sim, "m", "backfire");
    expect(askBot(sim, "m")).toMatchObject({ useSkillId: "monk.remove-hex", targetId: "m" });
  });
});
