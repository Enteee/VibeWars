import { describe, expect, it } from "vitest";

import { unarmedResolvedEquipment } from "../equipment/resolve.js";
import { segment, type Segment } from "../geometry.js";
import { FOE_RELIC_RUN_MATCH_RULES, RELIC_RUN_MATCH_RULES } from "../match-rules.js";
import { MINIMAL_GW_INSPIRED_PVP_V1 } from "../ruleset.js";
import { vec2, type Vec2 } from "../vec2.js";
import { applyIntent } from "./apply-intent.js";
import { BUNDLE_CARRIER_SPEED } from "./carried.js";
import { ghostId } from "./ghost.js";
import { relicId, type RelicField } from "./relics.js";
import { MatchSimulation, type ParticipantSpec } from "./simulation.js";
import { NO_RANKS } from "../skills/status.js";

/**
 * A Relic Run in the simulation (#1374), on Broken Tower (#2551): runners
 * take up their relic, carry it through a doorway of the ruined tower onto
 * the altar and score; at 8 minutes the most points win, and a wipe ends it before.
 */

const RULES = MINIMAL_GW_INSPIRED_PVP_V1;
const DT = 1 / RULES.tickRateHz;
const SPEED = RULES.movement.maxSpeedUnitsPerSecond;

/** A rectangle's four sides, as a map's rect wall becomes. */
function rect(x: number, y: number, width: number, height: number): Segment[] {
  const a = vec2(x, y);
  const b = vec2(x + width, y);
  const c = vec2(x + width, y + height);
  const d = vec2(x, y + height);
  return [segment(a, b), segment(b, c), segment(c, d), segment(d, a)];
}

/** A polygon's sides, closed back to its first point, as a map's polygon wall becomes. */
function polygon(points: readonly Vec2[]): Segment[] {
  return points.map((point, index) => segment(point, points[(index + 1) % points.length] ?? point));
}

/** A walled altar and its relic bases: Broken Tower as it was before its 2.5D rebuild (#3437). */
const WALLS = [
  ...polygon([
    vec2(1320, 620),
    vec2(1510, 620),
    vec2(1510, 660),
    vec2(1360, 660),
    vec2(1360, 810),
    vec2(1320, 810),
  ]),
  ...polygon([
    vec2(1880, 1180),
    vec2(1690, 1180),
    vec2(1690, 1140),
    vec2(1840, 1140),
    vec2(1840, 990),
    vec2(1880, 990),
  ]),
  ...polygon([
    vec2(1690, 620),
    vec2(1880, 620),
    vec2(1880, 810),
    vec2(1840, 810),
    vec2(1840, 660),
    vec2(1690, 660),
  ]),
  ...polygon([
    vec2(1510, 1180),
    vec2(1320, 1180),
    vec2(1320, 990),
    vec2(1360, 990),
    vec2(1360, 1140),
    vec2(1510, 1140),
  ]),
  ...rect(640, 780, 60, 240),
  ...rect(2500, 780, 60, 240),
  ...rect(440, 540, 60, 160),
  ...rect(2700, 1100, 60, 160),
  ...rect(440, 1100, 60, 160),
  ...rect(2700, 540, 60, 160),
  ...rect(40, 700, 120, 40),
  ...rect(3040, 1060, 120, 40),
  ...rect(40, 1060, 120, 40),
  ...rect(3040, 700, 120, 40),
  ...rect(900, 260, 300, 60),
  ...rect(2000, 1480, 300, 60),
  ...rect(900, 1480, 300, 60),
  ...rect(2000, 260, 300, 60),
  ...rect(1080, 520, 120, 60),
  ...rect(2000, 1220, 120, 60),
  ...rect(1120, 1100, 60, 180),
  ...rect(2020, 520, 60, 180),
  ...rect(1540, 0, 120, 180),
  ...rect(1540, 1620, 120, 180),
];
const BOUNDS = { width: 3200, height: 1800 };
const FIELD: RelicField & { altar: Vec2 } = {
  altar: vec2(1600, 900),
  altarLayer: 0,
  relicTarget: "altar",
  relicCarry: "own",
  onScore: "home",
  spawns: [
    { team: 0, position: vec2(120, 900), layer: 0 },
    { team: 1, position: vec2(3080, 900), layer: 0 },
  ],
};

function runner(id: string, team: number, spawn: Vec2): ParticipantSpec {
  return {
    id,
    team,
    skillBar: [],
    attributeRanks: new Map(),
    equipment: unarmedResolvedEquipment(RULES.combat.armorReferenceLevel),
    spawn,
    facing: 0,
    maxHealth: 480,
  };
}

/** Two runners a team at the map's spawns. */
function relicRun(): MatchSimulation {
  return new MatchSimulation({
    seed: "relic-run",
    matchRules: RELIC_RUN_MATCH_RULES,
    walls: WALLS,
    bounds: BOUNDS,
    relicField: FIELD,
    participants: [
      runner("a", 0, vec2(240, 780)),
      runner("b", 0, vec2(240, 1020)),
      runner("x", 1, vec2(2960, 1020)),
      runner("y", 1, vec2(2960, 780)),
    ],
  });
}

function get(sim: MatchSimulation, id: string) {
  const found = sim.get(id);
  if (found === undefined) {
    throw new Error(`no participant ${id}`);
  }
  return found;
}

function points(sim: MatchSimulation): [number, number] {
  return [sim.score.byTeam.get(0) ?? 0, sim.score.byTeam.get(1) ?? 0];
}

/** Step until `done`, or fail after `seconds`. */
function stepUntil(sim: MatchSimulation, done: () => boolean, seconds: number): void {
  for (let tick = 0; tick < seconds / DT && !done(); tick += 1) {
    sim.step(DT);
  }
  expect(done()).toBe(true);
}

/** Space on `id`'s own relic, the walk to it, then the walk onto the altar until it scores. */
function run(sim: MatchSimulation, id: string): void {
  const team = get(sim, id).combatant.team;
  expect(applyIntent(sim, id, { kind: "target", targetSessionId: relicId(team) })).toBeNull();
  expect(applyIntent(sim, id, { kind: "attack", targetId: relicId(team) })).toBeNull();
  stepUntil(sim, () => sim.carriesBundle(id), 20);
  const before = sim.score.byTeam.get(team) ?? 0;
  applyIntent(sim, id, { kind: "walk-to", layer: 0, x: FIELD.altar.x, y: FIELD.altar.y });
  stepUntil(sim, () => (sim.score.byTeam.get(team) ?? 0) > before, 30);
  expect(sim.carriesBundle(id)).toBe(false);
  expect(sim.relics[team]).toEqual({ team, place: { kind: "spawn" } });
}

/** `id` dies this tick, where they stand. */
function kill(sim: MatchSimulation, id: string): void {
  const { combatant } = get(sim, id);
  combatant.statuses.apply("burning", 10, "nobody", NO_RANKS);
  combatant.health = 0.2;
}

describe("a Relic Run on Broken Tower", () => {
  it("is won at time by the team with more relic points, 2 to 1", () => {
    const sim = relicRun();
    run(sim, "a");
    run(sim, "x");
    run(sim, "b");
    expect(points(sim)).toEqual([2, 1]);
    expect(sim.phase).toBe("active");
    stepUntil(sim, () => sim.phase === "finished", RELIC_RUN_MATCH_RULES.timeLimitSeconds);
    expect(sim.elapsedSeconds).toBeCloseTo(RELIC_RUN_MATCH_RULES.timeLimitSeconds, 3);
    expect(sim.outcome).toEqual({ phase: "finished", winningTeam: 0, reason: "time" });
  });

  it("is ended at once by a wipe, whatever the points", () => {
    const sim = relicRun();
    run(sim, "x");
    kill(sim, "x");
    kill(sim, "y");
    sim.step(DT);
    expect(sim.outcome).toEqual({ phase: "finished", winningTeam: 0, reason: "annihilation" });
    expect(points(sim)).toEqual([0, 1]);
  });

  it("scores no kills: the score is relic points", () => {
    const sim = relicRun();
    kill(sim, "y");
    sim.step(DT);
    expect(get(sim, "y").combatant.dead).toBe(true);
    expect(points(sim)).toEqual([0, 0]);
  });
});

describe("a relic carrier", () => {
  /** `a` carrying its relic, just short of the altar. */
  function carrying(): MatchSimulation {
    const sim = relicRun();
    applyIntent(sim, "a", { kind: "attack", targetId: relicId(0) });
    stepUntil(sim, () => sim.carriesBundle("a"), 20);
    get(sim, "a").position = vec2(900, 560);
    return sim;
  }

  it("walks slower, and its hands are full", () => {
    const sim = carrying();
    const before = get(sim, "a").position;
    applyIntent(sim, "a", { kind: "move", dirX: 0, dirY: -1 });
    for (let tick = 0; tick < RULES.tickRateHz; tick += 1) {
      sim.step(DT);
    }
    expect(before.y - get(sim, "a").position.y).toBeCloseTo(SPEED * BUNDLE_CARRIER_SPEED, 3);
    get(sim, "x").position = vec2(800, 300);
    expect(applyIntent(sim, "a", { kind: "attack", targetId: "x" })).toEqual({
      kind: "attack",
      reason: "hands-full",
    });
  });

  it("walks through its own team, never through a foe (#2581)", () => {
    for (const [blocker, through] of [
      ["b", true],
      ["x", false],
    ] as const) {
      const sim = carrying();
      get(sim, blocker).position = vec2(900, 520);
      applyIntent(sim, "a", { kind: "move", dirX: 0, dirY: -1 });
      for (let tick = 0; tick < RULES.tickRateHz; tick += 1) {
        sim.step(DT);
      }
      expect(get(sim, "a").position.y < 500).toBe(through);
    }
  });

  it("keeps it knocked down", () => {
    const sim = carrying();
    get(sim, "a").combatant.knockdownRemaining = 2;
    sim.step(DT);
    expect(sim.carriesBundle("a")).toBe(true);
  });

  it("drops it where they die, and a foe who reaches it sends it home", () => {
    const sim = carrying();
    const where = get(sim, "a").position;
    kill(sim, "a");
    sim.step(DT);
    expect(sim.relics[0]).toEqual({
      team: 0,
      place: { kind: "ground", position: where, layer: 0 },
    });
    get(sim, "x").position = vec2(1000, 400);
    expect(applyIntent(sim, "x", { kind: "attack", targetId: relicId(0) })).toBeNull();
    stepUntil(sim, () => sim.relics[0]?.place.kind === "spawn", 10);
    expect(sim.carriesBundle("x")).toBe(false);
  });

  it("refuses a foe's relic at its spawn", () => {
    const sim = relicRun();
    expect(applyIntent(sim, "x", { kind: "attack", targetId: relicId(0) })).toEqual({
      kind: "attack",
      reason: "not-your-relic",
    });
  });

  it("scores on the altar in the tick they die there: scores come before death drops", () => {
    const sim = carrying();
    get(sim, "a").position = vec2(FIELD.altar.x - 40, FIELD.altar.y);
    kill(sim, "a");
    sim.step(DT);
    expect(get(sim, "a").combatant.dead).toBe(true);
    expect(points(sim)).toEqual([1, 0]);
    expect(sim.relics[0]).toEqual({ team: 0, place: { kind: "spawn" } });
  });
});

describe("the foe's relic to your Ghostly Hero (#2695)", () => {
  const GHOST_POST = vec2(400, 900);
  const FOE_FIELD: RelicField = {
    altar: undefined,
    altarLayer: 0,
    relicTarget: "own-ghost",
    relicCarry: "foe",
    onScore: "home",
    spawns: [
      { team: 0, position: vec2(900, 900), layer: 0 },
      { team: 1, position: vec2(1000, 900), layer: 0 },
    ],
  };

  function foeRelicRun(): MatchSimulation {
    return new MatchSimulation({
      seed: "foe-relic-run",
      matchRules: FOE_RELIC_RUN_MATCH_RULES,
      walls: [],
      bounds: BOUNDS,
      relicField: FOE_FIELD,
      ghostField: {
        level: 20,
        altar: undefined,
        altarLayer: 0,
        spawns: [
          { team: 0, position: GHOST_POST, layer: 0 },
          { team: 1, position: vec2(2800, 900), layer: 0 },
        ],
      },
      shrines: [
        { team: 0, position: vec2(200, 900), layer: 0 },
        { team: 1, position: vec2(3000, 900), layer: 0 },
      ],
      participants: [runner("a", 0, vec2(950, 900)), runner("x", 1, vec2(2900, 900))],
    });
  }

  function grab(sim: MatchSimulation): void {
    expect(applyIntent(sim, "a", { kind: "target", targetSessionId: relicId(1) })).toBeNull();
    expect(applyIntent(sim, "a", { kind: "attack", targetId: relicId(1) })).toBeNull();
    stepUntil(sim, () => sim.carriesBundle("a"), 10);
  }

  it("goes on when a whole team dies, and the base raises it on the wave", () => {
    const sim = foeRelicRun();
    kill(sim, "x");
    stepUntil(sim, () => get(sim, "x").combatant.dead, 15);
    sim.step(DT);
    expect(sim.phase).toBe("active");
    stepUntil(sim, () => !get(sim, "x").combatant.dead, 125);
    expect(sim.phase).toBe("active");
  }, 30_000);

  it("scores when the foe's relic is touched to your own ghost", () => {
    const sim = foeRelicRun();
    grab(sim);
    applyIntent(sim, "a", { kind: "walk-to", layer: 0, x: GHOST_POST.x, y: GHOST_POST.y });
    stepUntil(sim, () => points(sim)[0] === 1, 20);
    expect(sim.carriesBundle("a")).toBe(false);
    expect(sim.relics[1]).toEqual({ team: 1, place: { kind: "spawn" } });
  });

  it("does not score on a dead ghost", () => {
    const sim = foeRelicRun();
    grab(sim);
    kill(sim, ghostId(0));
    stepUntil(sim, () => get(sim, ghostId(0)).combatant.dead, 5);
    applyIntent(sim, "a", { kind: "walk-to", layer: 0, x: GHOST_POST.x, y: GHOST_POST.y });
    for (let tick = 0; tick < 12 / DT; tick += 1) {
      sim.step(DT);
    }
    expect(points(sim)).toEqual([0, 0]);
    expect(sim.carriesBundle("a")).toBe(true);
  });

  it("will not lead the ghost away from its post", () => {
    const sim = foeRelicRun();
    get(sim, "a").position = vec2(GHOST_POST.x + 40, GHOST_POST.y);
    applyIntent(sim, "a", { kind: "attack", targetId: ghostId(0) });
    sim.step(DT);
    sim.step(DT);
    expect(get(sim, ghostId(0)).creature?.leaderId).toBeUndefined();
  });
});
