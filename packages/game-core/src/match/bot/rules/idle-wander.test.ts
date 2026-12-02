import { describe, expect, it } from "vitest";

import { RANGE_MELEE } from "../../../distances.js";
import { distance, vec2, type Vec2 } from "../../../vec2.js";
import { createCursor, decide, type Behaviour } from "../../behaviour.js";
import type { MatchSimulation, ParticipantSpec } from "../../simulation.js";
import {
  FOLLOWER_CALM_SECONDS,
  FOLLOWER_WANDER_MAX_SECONDS,
  FOLLOWER_WANDER_MAX_UNITS,
  FOLLOWER_WANDER_MIN_UNITS,
  followerWander,
} from "./idle-wander.js";
import { body, contextFor, DT, match, RULESET } from "./test-support.js";

/**
 * An idle follower mills about its leader (#4589), and gets out of its
 * way: a leader ringed by its band walks out of the ring.
 */

/** A band member's: assists its leader, else fights what comes within 200. */
const FOLLOW: Behaviour = {
  kind: "follow-and-attack",
  drawnTo: undefined,
  engage: "owner-target-then-nearest",
  skillIds: [],
  aggroUnits: 200,
  leashUnits: 300,
  heelUnits: 109,
};

const LEADER = vec2(800, 400);
const GAP = RULESET.collision.playerRadius + RULESET.collision.creatureRadius;
/** How far a push-out may leave a body past where it walked, a tick. */
const TOLERANCE = 2;

/** Guards its leader: fights only what the leader attacks. */
const GUARD: Behaviour = { ...FOLLOW, engage: "owner-target" };

/** Team 0's minion `id`, led by "lead", at `spawn`. */
function follower(id: string, spawn: Vec2, behaviour = FOLLOW): ParticipantSpec {
  return body(id, 0, spawn, {
    behaviour,
    creature: {
      ownerId: undefined,
      kind: "minion",
      look: "bone-minion",
      name: id,
      expiresInSeconds: Number.POSITIVE_INFINITY,
      ageSeconds: 0,
      summonedAtTick: 0,
      skillId: undefined,
      aura: undefined,
      onDeath: "lie",
      ownerDisableSeconds: 0,
      deathBurst: undefined,
      onDeathInRange: undefined,
      pulse: undefined,
      replacedBy: undefined,
      corpsesLeft: 0,
      companionSkillId: undefined,
      leaderId: "lead",
      bondStatusId: undefined,
      mode: "guard",
    },
  });
}

/** The leader and a follower to its east and west, plus `extra`. */
function band(
  seed: string,
  extra: readonly ParticipantSpec[] = [],
  behaviour = FOLLOW,
): MatchSimulation {
  return match(
    [
      body("lead", 0, LEADER),
      follower("m1", vec2(LEADER.x + 30, LEADER.y), behaviour),
      follower("m2", vec2(LEADER.x - 30, LEADER.y), behaviour),
      ...extra,
    ],
    seed,
  );
}

/** Where `id` stands each tick over `seconds`. */
function trace(sim: MatchSimulation, id: string, seconds: number): Vec2[] {
  const at: Vec2[] = [];
  for (let tick = 0; tick < Math.round(seconds / DT); tick += 1) {
    sim.step(DT);
    const self = sim.get(id);
    if (self === undefined) throw new Error(`no ${id}`);
    at.push(self.position);
  }
  return at;
}

const SECONDS = FOLLOWER_CALM_SECONDS + 4 * FOLLOWER_WANDER_MAX_SECONDS;

describe("an idle follower (#4589)", () => {
  it("strolls about within reach of its leader, the same for a seed", () => {
    const path = trace(band("wander"), "m1", SECONDS);
    for (const at of path) {
      expect(distance(at, LEADER)).toBeLessThanOrEqual(FOLLOWER_WANDER_MAX_UNITS + GAP + TOLERANCE);
    }
    const start = path[0] ?? LEADER;
    expect(Math.max(...path.map((at) => distance(at, start)))).toBeGreaterThan(10);
    expect(trace(band("wander"), "m1", SECONDS)).toEqual(path);
    expect(trace(band("other"), "m1", SECONDS)).not.toEqual(path);
  });

  it("picks only points it can walk to, out of touch of its leader but within reach", () => {
    const sim = band("walkable");
    const leader = sim.get("lead");
    if (leader === undefined) throw new Error("no lead");
    // Calm, so it rolls a point every time its wait is reset.
    sim.step(FOLLOWER_CALM_SECONDS + DT);
    const cursor = createCursor();
    const context = contextFor(sim, "m1", { walkable: (point) => point.y < LEADER.y });
    let picked = 0;
    for (let roll = 0; roll < 40; roll += 1) {
      cursor.wanderSeconds = 0;
      followerWander(context, cursor, leader);
      const to = cursor.wanderTo;
      if (to !== undefined) {
        picked += 1;
        expect(to.y).toBeLessThan(LEADER.y);
        expect(distance(to, LEADER)).toBeLessThanOrEqual(FOLLOWER_WANDER_MAX_UNITS);
        expect(distance(to, LEADER)).toBeGreaterThanOrEqual(FOLLOWER_WANDER_MIN_UNITS);
      }
    }
    expect(picked).toBeGreaterThan(0);
  });

  it("stands while a foe is within its aggro", () => {
    // A guard: it leaves a foe its leader does not attack alone.
    const sim = band("foe", [body("foe", 1, vec2(LEADER.x, LEADER.y + 180))], GUARD);
    const spawn = sim.get("m2")?.position ?? LEADER;
    for (const at of trace(sim, "m2", SECONDS)) {
      expect(distance(at, spawn)).toBeLessThanOrEqual(TOLERANCE);
    }
  });

  it("steps aside for a leader ringed by its band, which walks out", () => {
    const ring = [vec2(1, 0), vec2(-1, 0), vec2(0, 1), vec2(0, -1)].map((side, k) =>
      follower(`r${String(k)}`, vec2(LEADER.x + GAP * side.x, LEADER.y + GAP * side.y)),
    );
    const sim = match([body("lead", 0, LEADER), ...ring], "ring");
    const goal = vec2(LEADER.x, LEADER.y + 200);
    sim.walkTo("lead", goal);
    trace(sim, "lead", 4);
    expect(distance(sim.get("lead")?.position ?? LEADER, goal)).toBeLessThan(GAP);
  });

  it("steps aside the free way when a wall is on the side it leans to, else on ahead", () => {
    const sim = match(
      [body("lead", 0, LEADER), follower("m1", vec2(LEADER.x + GAP, LEADER.y + 2))],
      "boxed",
    );
    sim.walkTo("lead", vec2(LEADER.x + 200, LEADER.y));
    sim.step(DT);
    const self = sim.get("m1");
    if (self === undefined) throw new Error("no m1");
    // It leans south of the leader's walk east.
    const stepTo = (walkable: (point: Vec2) => boolean): Vec2 | undefined =>
      decide(FOLLOW, createCursor(), contextFor(sim, "m1", { walkable })).moveDirection;
    expect(stepTo(() => true)?.y).toBeGreaterThan(0);
    expect(stepTo((point) => point.y <= self.position.y)?.y).toBeLessThan(0);
    expect(stepTo((point) => point.y === self.position.y)).toEqual(sim.headingOf("lead"));
  });

  it("strolls out of touch of its leader, so an ally can walk up to it", () => {
    const band = Array.from({ length: 8 }, (_, k) => {
      const angle = (2 * Math.PI * k) / 8;
      return follower(
        `r${String(k)}`,
        vec2(LEADER.x + GAP * Math.cos(angle), LEADER.y + GAP * Math.sin(angle)),
      );
    });
    const ally = body("ally", 0, vec2(LEADER.x + 150, LEADER.y));
    const sim = match([body("lead", 0, LEADER), ...band, ally], "touch");
    trace(sim, "ally", SECONDS);
    sim.walkTo("ally", LEADER);
    trace(sim, "ally", 4);
    expect(distance(sim.get("ally")?.position ?? LEADER, LEADER)).toBeLessThanOrEqual(RANGE_MELEE);
  });
});
