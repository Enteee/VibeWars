import { describe, expect, it, vi } from "vitest";

// The catalog as the render bench's build has it: its yardstick and flat
// baseline load through `mapEnvironment2` too, and are in no other build.
vi.stubGlobal("__VIBEWARS_BENCH_REFERENCE__", true);
const { ARENA_MAPS } = await import("../../net/loaded-maps.test-support.js");
const { TRAINING_MAPS } = await import("../../training/maps.js");
const { TUTORIAL_CANYON } = await import("../../tutorial/canyon-map.js");
const { mapEnvironment2 } = await import("./env2.js");
vi.unstubAllGlobals();

/** Every map `fileMap` knows: the arenas, the bench's, the training grounds, the tutorial. */
const MAP_IDS = [
  ...new Set([...ARENA_MAPS.map((map) => map.id), ...TRAINING_MAPS.keys(), TUTORIAL_CANYON.id]),
];

describe("mapEnvironment2 (#5233)", () => {
  it("knows the bench's maps, so the catalog it walks is the bench build's", () => {
    expect(MAP_IDS).toContain("bench-reference");
  });

  it.each(MAP_IDS)("has env2 for %s", (mapId) => {
    expect(() => mapEnvironment2(mapId)).not.toThrow();
  });

  it("throws for a map it does not know, never drawing it blank", () => {
    expect(() => mapEnvironment2("no-such-map")).toThrow("env2: no map no-such-map");
  });
});
