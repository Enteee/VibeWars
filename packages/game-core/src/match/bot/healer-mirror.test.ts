import { describe, expect, it } from "vitest";

import { vec2 } from "../../vec2.js";
import type { MatchSimulation } from "../simulation.js";
import { DT, fighter, match, starter } from "./rules/test-support.js";
import { roleOf } from "./role.js";

/** Four healers a side (#4700), the builds of the Ashen Courtyard match that drew on the clock. */
const HEALERS = [
  "Zealous Benediction (Mo/P)",
  "Restore Condition (Mo/W)",
  "Healing Burst (Mo/W)",
  "Word of Healing (Mo/W)",
].map(starter);

/** The two sides 500 u apart, beyond the 420 of spell range. */
function mirror(): MatchSimulation {
  return match(
    [0, 1].flatMap((team) =>
      HEALERS.map((build, k) =>
        fighter(
          `t${String(team)}-${String(k)}`,
          team,
          build,
          vec2(team === 0 ? 500 : 1000, 250 + k * 100),
        ),
      ),
    ),
    "healer-mirror",
  );
}

/** `t0` or `t1`, from a fighter's id. */
const teamOf = (id: string): string => id.slice(0, 2);

/** When the first blow lands on a foe, over `seconds`; `undefined` if none does. */
function firstBlow(sim: MatchSimulation, seconds: number): number | undefined {
  for (let t = 0; t < seconds; t += DT) {
    for (const entry of sim.step(DT).log) {
      const from = entry.sourceId === undefined ? undefined : teamOf(entry.sourceId);
      const hit = entry.events.some(
        (event) =>
          event.kind === "damage" &&
          event.amount > 0 &&
          from !== undefined &&
          teamOf(event.targetId) !== from,
      );
      if (hit) return entry.atSeconds;
    }
  }
  return undefined;
}

describe("a side of healers alone (#4700)", () => {
  it("is all healers", () => {
    expect([...mirror().participants()].map(roleOf)).toEqual(Array(8).fill("healer"));
  });

  it("walks into its foes and lands a blow within 15 s", () => {
    expect(firstBlow(mirror(), 15)).toBeDefined();
  });

  it("lands it at the same moment from the same seed", () => {
    expect(firstBlow(mirror(), 15)).toBe(firstBlow(mirror(), 15));
  });
});
