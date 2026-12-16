import { MINIMAL_GW_INSPIRED_PVP_V1 } from "@vibewars/game-core";
import { describe, expect, it } from "vitest";

import { loadMap } from "./loader.js";
import { mirrorMatch } from "./tools/map-balance.js";

const DT = 1 / MINIMAL_GW_INSPIRED_PVP_V1.tickRateHz;

/** Within this, bots plant a flag (#5316). */
const PLANT_BY_SECONDS = 10 * 60;

/** The Guild Battle's time limit: a Lord is hurt before it decides. */
const LORD_BY_SECONDS = 28 * 60;

describe("bots play Guild Battle (#5316)", () => {
  it("plant a flag and hurt a Guild Lord, 8v8 on Guild Hall Isle", () => {
    const { sim } = mirrorMatch(loadMap("guild-hall-isle"), 8, 0, 0, false);
    let plantedAt: number | undefined;
    let lordHurtAt: number | undefined;
    while (sim.phase === "active" && sim.elapsedSeconds < LORD_BY_SECONDS) {
      sim.step(DT);
      if (plantedAt === undefined && sim.flags.some((flag) => flag.place.kind === "stand")) {
        plantedAt = sim.elapsedSeconds;
      }
      if (lordHurtAt === undefined && sim.aggressionByTeam.some((damage) => damage > 0)) {
        lordHurtAt = sim.elapsedSeconds;
      }
      if (plantedAt !== undefined && lordHurtAt !== undefined) break;
    }
    expect(plantedAt).toBeLessThanOrEqual(PLANT_BY_SECONDS);
    expect(lordHurtAt).toBeLessThan(LORD_BY_SECONDS);
  }, 600_000);
});
