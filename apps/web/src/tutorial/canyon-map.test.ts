import { describe, expect, it } from "vitest";

import { ARENA_MAPS } from "../net/maps.js";
import { TRAINING_MAPS } from "../training/maps.js";
import {
  CANYON_ARRIVAL,
  CANYON_SITES,
  HALL_GHOST,
  HALL_RELIC,
  HALL_SHRINE,
  TUTORIAL_CANYON,
} from "./canyon-map.js";

describe("the tutorial canyon (#3245)", () => {
  it("is one volcanic map (#3792), in no arena or training list", () => {
    expect(TUTORIAL_CANYON.id).toBe("tutorial-canyon");
    expect(TUTORIAL_CANYON.biome).toBe("volcanic");
    expect(ARENA_MAPS.map(({ id }) => id)).not.toContain(TUTORIAL_CANYON.id);
    expect(TRAINING_MAPS.has(TUTORIAL_CANYON.id)).toBe(false);
  });

  it("reads the arrival, sites 4 to 9 and the holy hall's marks from the map (#4586)", () => {
    expect([...CANYON_SITES.keys()]).toEqual([4, 5, 6, 7, 8, 9]);
    expect(CANYON_ARRIVAL).toEqual({ position: { x: 1000, y: 3500 }, layer: 1 });
    expect(CANYON_SITES.get(5)?.position.x).toBeGreaterThan(CANYON_SITES.get(4)?.position.x ?? 0);
    // The second row walks west, into the hall.
    expect(CANYON_SITES.get(9)?.position.x).toBeLessThan(CANYON_SITES.get(8)?.position.x ?? 0);
    expect(HALL_RELIC.position.x).toBeLessThan(CANYON_SITES.get(9)?.position.x ?? 0);
    // The relic and the ghost by the door, the shrine 1200 away at the far end.
    expect(
      Math.hypot(
        HALL_GHOST.position.x - HALL_RELIC.position.x,
        HALL_GHOST.position.y - HALL_RELIC.position.y,
      ),
    ).toBeLessThan(80);
    expect(HALL_RELIC.position.x - HALL_SHRINE.position.x).toBeGreaterThanOrEqual(1100);
    expect(HALL_SHRINE.layer).toBe(1);
  });
});
