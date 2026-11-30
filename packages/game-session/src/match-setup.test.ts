import { ANNIHILATION_MATCH_RULES, type LiftField } from "@vibewars/game-core";
import { TEST_BUILDS } from "@vibewars/game-core/testing";
import { describe, expect, it } from "vitest";

import { ARENA, startMatch } from "./match-harness.test-support.js";
import type { HostMap } from "./match-host.js";
import {
  createMatchSimulation,
  matchSimulationOptions,
  participantSpec,
  type SeatSetup,
} from "./match-setup.js";

const build = TEST_BUILDS[0];
if (build === undefined) {
  throw new Error("no test build");
}

const seat = (bot: boolean, holds: boolean): SeatSetup => ({
  id: "player-1",
  team: 0,
  build,
  teammates: 0,
  bot,
  holds,
  startMorale: 0,
});

describe("participantSpec", () => {
  it("plays a bot's build, and leaves a human's seat to its player", () => {
    expect(participantSpec(ARENA, seat(true, false)).behaviour?.kind).toBe("play-build");
    expect(participantSpec(ARENA, seat(false, false)).behaviour).toBeUndefined();
  });

  it("stands a held bot still (#4146)", () => {
    expect(participantSpec(ARENA, seat(true, true)).behaviour).toEqual({ kind: "idle" });
  });
});

/** A lift that rests 1 s at each end and takes 1 s between them, out of everyone's way. */
const LIFT: LiftField = {
  id: "lift",
  transition: 0,
  from: 0,
  to: 1,
  area: [
    { x: 1800, y: 100 },
    { x: 1900, y: 100 },
    { x: 1900, y: 200 },
    { x: 1800, y: 200 },
  ],
  run: { kind: "timer", restSeconds: 1, travelSeconds: 1 },
};

const LIFT_ARENA: HostMap = { ...ARENA, lifts: [LIFT] };

describe("createMatchSimulation", () => {
  it("builds the map's lifts into the match (#4482)", () => {
    const sim = createMatchSimulation(LIFT_ARENA, "seed", ANNIHILATION_MATCH_RULES);
    expect(sim.lifts.map(({ id }) => id)).toEqual(["lift"]);
  });

  it("hands the simulation every field of its map, each the very one (#4482)", () => {
    const options = new Map(
      Object.entries(matchSimulationOptions(LIFT_ARENA, "seed", ANNIHILATION_MATCH_RULES)),
    );
    const { descriptor: _descriptor, mode: _mode, spawns: _spawns, ...fields } = LIFT_ARENA;
    for (const [key, value] of Object.entries(fields)) {
      expect(options.get(key), key).toBe(value);
    }
    expect(Object.keys(fields)).toContain("lifts");
  });

  it("runs a lift through the host: its snapshot rises, then rests high (#4482)", async () => {
    const match = startMatch({ map: LIFT_ARENA });
    const { connection } = await match.join();
    const phases: string[] = [];
    for (let elapsed = 0; elapsed < 6; elapsed += 0.25) {
      await match.step(0.25);
      const phase = connection.getSnapshot().lifts[0]?.phase;
      if (phase !== undefined && phases.at(-1) !== phase) {
        phases.push(phase);
      }
    }
    expect(phases.join(" ")).toContain("rising high");
  });
});
