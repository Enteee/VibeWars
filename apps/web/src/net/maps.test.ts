import type { MapData } from "@vibewars/game-maps/schema";
import { mapMatchRules } from "@vibewars/game-maps/match-fields";
import {
  ASCENT_ACTS,
  MAX_BREAKABLES,
  MAX_CAPTURE_POINTS,
  MAX_TOGGLES,
  validateMapData,
} from "@vibewars/game-maps/schema";
import {
  ASCENT_ROUNDS,
  MAX_WIRE_BREAKABLES,
  MAX_WIRE_CAPTURE_POINTS,
  MAX_WIRE_TOGGLES,
  teamSizeOf,
} from "@vibewars/game-protocol";
import { ELITE_ZAISHEN_MAP } from "@vibewars/game-core";
import { describe, expect, it, vi } from "vitest";

import { mapName } from "../i18n/game-names.js";
import { roughPavings } from "./rough-pavings.js";
import { TRAINING_MAPS } from "../training/maps.js";
import { TUTORIAL_CANYON } from "../tutorial/canyon-map.js";
import { ARENA_MAPS } from "./loaded-maps.test-support.js";
import {
  ARENA_CARDS,
  arenaIds,
  ascentMapId,
  type MapCard,
  HALL_OF_HEROES_MAPS,
  ascentRoundOf,
  ASCENT_PROGRESSION,
  LOBBY_MODE_MATCH_MODES,
  cardOf,
  fileMap,
  hostMap,
  lobbyMapsAhead,
  mapFlagField,
  mapMode,
  mapAltarLayer,
  mapRelicField,
  mapShrines,
  mapsForSize,
  modeMapIds,
  queueMapPool,
  queueSkipping,
  structureOf,
  randomArenaMapPool,
  teamArenaMapIds,
} from "./maps.js";

/** The team sizes the arena `id` declares. */
function sizesOf(id: string): readonly number[] {
  const map = ARENA_MAPS.find((candidate) => candidate.id === id);
  if (map === undefined) {
    throw new Error(`no arena ${id}`);
  }
  return map.teamSizes;
}

/** Every map JSON the client can bundle: arenas, training, tutorial and the bench's. */
const BUNDLED: Readonly<Record<string, unknown>> = import.meta.glob<unknown>(
  [
    "../../../../packages/game-maps/maps/*/map.json",
    "../../../../packages/game-maps/training/*/map.json",
    "../../../../packages/game-maps/tutorial/*/map.json",
    "../../../../packages/game-maps/bench/*.json",
  ],
  { eager: true, import: "default" },
);

describe("the bundled maps, which the page does not validate (#3679)", () => {
  const named = Object.entries(BUNDLED).map(([path, raw]) => [
    path.replace(/^.*game-maps\//, ""),
    raw,
  ]);
  it.each(named)("%s validates, unchanged by the schema", (_, raw) => {
    expect(validateMapData(raw)).toEqual(raw);
  });

  it("covers every map the client ships with", () => {
    const covered = new Set(Object.values(BUNDLED));
    for (const map of [...ARENA_MAPS, ...TRAINING_MAPS.values(), TUTORIAL_CANYON]) {
      expect(covered.has(map), map.id).toBe(true);
    }
  });
});

describe("the render bench's maps (#3255, #3444)", () => {
  it.each(["bench-reference", "bench-flat"])(
    "%s is in no list of a build without VIBEWARS_BENCH_REFERENCE",
    (bench) => {
      expect(ARENA_MAPS.map((map) => map.id)).not.toContain(bench);
      expect(arenaIds()).not.toContain(bench);
      for (const size of [1, 2, 4, 8]) {
        expect(teamArenaMapIds(size)).not.toContain(bench);
      }
      expect(Object.values(modeMapIds()).flat()).not.toContain(bench);
    },
  );
});

describe("the wire and the map schema (#2698)", () => {
  it("carries every capture point a map may have", () => {
    expect(MAX_WIRE_CAPTURE_POINTS).toBe(MAX_CAPTURE_POINTS);
  });

  it("carries every gate, deck and lift a map may have (#3453)", () => {
    expect(MAX_WIRE_TOGGLES).toBe(MAX_TOGGLES);
  });

  it("carries every breakable wall a map may have (#3453)", () => {
    expect(MAX_WIRE_BREAKABLES).toBe(MAX_BREAKABLES);
  });
});

describe("randomArenaMapPool", () => {
  it("plays each size only on the arenas that declare it (#2108)", () => {
    expect(randomArenaMapPool("random-arena-1v1")).toEqual([
      "ember-pits",
      "arena-crossroads",
      "arena-canyon",
      "arena-long-hall",
      "sandstone-steps",
      "canthan-terraces",
    ]);
    expect(randomArenaMapPool("random-arena-2v2")).toEqual([
      "ember-pits",
      "jungle-ruins",
      "arena-crossroads",
      "arena-canyon",
      "arena-long-hall",
      "frozen-crossing",
      "sunken-bastion",
    ]);
    expect(randomArenaMapPool("random-arena-4v4")).toEqual([
      "ember-pits",
      "jungle-ruins",
      "arena-crossroads",
      "arena-canyon",
      "arena-long-hall",
      "ashen-courtyard",
      "shiverpeak-pass",
    ]);
  });

  it("never draws a 1v1 on an arena for 4 or 8", () => {
    for (const id of randomArenaMapPool("random-arena-1v1")) {
      expect(sizesOf(id), id).toContain(1);
    }
    expect(randomArenaMapPool("random-arena-1v1")).not.toContain("jungle-ruins");
  });

  it("leaves no arena out of every pool but the Guild Battle's (#1222), the Relic Run's (#1374), King of the Hill's (#1377) and Moss Vale (#2605) and Elonian Plateau (#2609), for 8v8, which Random Arena does not play", () => {
    const pooled = new Set(
      (["random-arena-1v1", "random-arena-2v2", "random-arena-4v4"] as const).flatMap((mode) =>
        randomArenaMapPool(mode),
      ),
    );
    expect([...pooled].sort()).toEqual(
      ARENA_MAPS.map((map) => map.id)
        .filter(
          (id) =>
            ![
              "guild-hall-isle",
              "broken-tower",
              "cinder-sanctum",
              "threefold-keep",
              "hall-of-heroes-king",
              "hall-of-heroes-relic",
              "hall-of-heroes-capture",
              "barrow-field",
              "elite-zaishen-battle",
              "hollow-deep",
              "blackwater-ford",
              "mosslit-cairns",
              "wardens-gallery",
              "brazen-causeway",
              "scarred-earth",
              "moss-vale",
              "elonian-plateau",
            ].includes(id),
        )
        .sort(),
    );
  });
});

describe("team sizes (#2108)", () => {
  it("has a map for every mode at every size it plays", () => {
    const pools: Record<string, readonly string[]> = {
      "Random Arena 1v1": randomArenaMapPool("random-arena-1v1"),
      "Random Arena 2v2": randomArenaMapPool("random-arena-2v2"),
      "Random Arena 4v4": randomArenaMapPool("random-arena-4v4"),
      "Team Arena 2v2": queueMapPool("team-arena-2v2", null),
      "Team Arena 4v4": queueMapPool("team-arena-4v4", null),
      "Team Arena 8v8": queueMapPool("team-arena-8v8", null),
      "Heroes' Ascent 8v8": queueMapPool("heroes-ascent", 0),
      "GvG 8v8": queueMapPool("gvg", null),
      ...Object.fromEntries(
        [1, 2, 4, 8].map((size) => [
          `Hosted Game ${String(size)}v${String(size)}`,
          mapsForSize(ARENA_CARDS, size).filter((map) =>
            modeMapIds()["hosted-game"].includes(map.id),
          ),
        ]),
      ),
    };
    for (const [name, pool] of Object.entries(pools)) {
      expect(pool, name).not.toHaveLength(0);
    }
  });

  it("gives each team mode only the maps that suit its size", () => {
    for (const [mode, size] of [
      ["heroes-ascent", 8],
      ["gvg", 8],
    ] as const) {
      for (const id of modeMapIds()[mode]) {
        expect(sizesOf(id), `${mode} ${id}`).toContain(size);
      }
    }
    expect(modeMapIds()["heroes-ascent"]).toEqual([
      "hollow-deep",
      "blackwater-ford",
      "barrow-field",
      "cinder-sanctum",
      "mosslit-cairns",
      "brazen-causeway",
      "threefold-keep",
      "wardens-gallery",
    ]);
  });

  it("has a Relic Run and a Capture Points map for 4 and for 8 a side (#2551)", () => {
    for (const mode of ["relic-run", "capture-points"] as const) {
      for (const size of [4, 8]) {
        expect(
          mapsForSize(ARENA_CARDS, size).some((map) => map.mode === mode),
          `${mode} ${String(size)}`,
        ).toBe(true);
      }
    }
  });

  it("lists every map for a Hosted Game until its host picks a size (#2104)", () => {
    // But the Elite Zaishen Battle, which only a run starts (#2692).
    expect(modeMapIds()["hosted-game"]).toHaveLength(ARENA_MAPS.length - 1);
  });

  it("lists a Team Arena's maps of every size, which its lobby narrows to its own (#2107)", () => {
    const all = modeMapIds()["team-arena"];
    for (const mode of ["team-arena-2v2", "team-arena-4v4", "team-arena-8v8"] as const) {
      expect(all).toEqual(expect.arrayContaining(queueMapPool(mode, null)));
    }
    for (const id of queueMapPool("team-arena-8v8", null)) {
      expect(sizesOf(id), id).toContain(8);
    }
  });

  it("plays Team Arena and a Hosted Game at 1, 2, 4 and 8 a side on the large arenas (#2547)", () => {
    for (const size of [1, 2, 4, 8]) {
      expect(teamArenaMapIds(size), `Team Arena ${String(size)}`).toEqual(
        expect.arrayContaining(["arena-crossroads", "arena-canyon", "arena-long-hall"]),
      );
      expect(
        mapsForSize(ARENA_CARDS, size).filter((map) =>
          modeMapIds()["hosted-game"].includes(map.id),
        ),
        `Hosted Game ${String(size)}`,
      ).not.toHaveLength(0);
    }
  });

  it("draws each medium and large arena at its own size and no other: Sandstone Steps 1v1, Frozen Crossing 2v2 (#2604), Ashen Courtyard 4v4, Moss Vale 8v8 (#2605), Canthan Terraces 1v1, Sunken Bastion 2v2 (#2607), Shiverpeak Pass 4v4, Elonian Plateau 8v8 (#2609)", () => {
    for (const [id, size] of [
      ["sandstone-steps", 1],
      ["frozen-crossing", 2],
      ["ashen-courtyard", 4],
      ["moss-vale", 8],
      ["canthan-terraces", 1],
      ["sunken-bastion", 2],
      ["shiverpeak-pass", 4],
      ["elonian-plateau", 8],
    ] as const) {
      expect(sizesOf(id)).toEqual([size]);
      for (const other of [1, 2, 4, 8]) {
        expect(teamArenaMapIds(other).includes(id), `Team Arena ${String(other)} ${id}`).toBe(
          other === size,
        );
      }
      for (const [mode, other] of [
        ["random-arena-1v1", 1],
        ["random-arena-2v2", 2],
        ["random-arena-4v4", 4],
      ] as const) {
        expect(randomArenaMapPool(mode).includes(id), `${mode} ${id}`).toBe(other === size);
      }
    }
    expect(queueMapPool("team-arena-2v2", null)).toContain("frozen-crossing");
    expect(queueMapPool("team-arena-4v4", null)).toContain("ashen-courtyard");
    expect(queueMapPool("team-arena-8v8", null)).toContain("moss-vale");
    expect(queueMapPool("team-arena-4v4", null)).toContain("shiverpeak-pass");
    expect(queueMapPool("team-arena-8v8", null)).toContain("elonian-plateau");
    expect(modeMapIds()["hosted-game"]).toEqual(
      expect.arrayContaining([
        "sandstone-steps",
        "frozen-crossing",
        "ashen-courtyard",
        "moss-vale",
        "canthan-terraces",
        "sunken-bastion",
        "shiverpeak-pass",
        "elonian-plateau",
      ]),
    );
  });

  it("has no Arena Alpha, Open Field or The Ring, and starts a lobby on Crossroads (#2547)", () => {
    for (const id of ["arena-alpha", "arena-open", "arena-ring"]) {
      expect(arenaIds(), id).not.toContain(id);
    }
    expect(arenaIds()[0]).toBe("arena-crossroads");
  });

  it("picks the maps of a size in their order", () => {
    expect(mapsForSize(ARENA_CARDS, 8).map((map) => map.id)).toEqual([
      "ember-pits",
      "jungle-ruins",
      "arena-crossroads",
      "arena-canyon",
      "arena-long-hall",
      "moss-vale",
      "elonian-plateau",
      "guild-hall-isle",
      "cinder-sanctum",
      "broken-tower",
      "threefold-keep",
      "hall-of-heroes-king",
      "hall-of-heroes-relic",
      "hall-of-heroes-capture",
      "barrow-field",
      "elite-zaishen-battle",
      "hollow-deep",
      "blackwater-ford",
      "mosslit-cairns",
      "wardens-gallery",
      "brazen-causeway",
      "scarred-earth",
    ]);
  });
});

describe("the Hall of Heroes (#1995)", () => {
  it("skips ahead only between The Underworld and the Hall (#2687)", () => {
    const hall = ASCENT_PROGRESSION.length - 1;
    expect(queueSkipping("heroes-ascent", 0)).toBe(false);
    expect(queueSkipping("heroes-ascent", 1)).toBe(true);
    expect(queueSkipping("heroes-ascent", hall - 1)).toBe(true);
    expect(queueSkipping("heroes-ascent", hall)).toBe(false);
    expect(queueSkipping("gvg", null)).toBe(false);
  });

  it("finds the round a map is played at, and refuses one that is none (#2687)", () => {
    expect(ascentRoundOf(ascentMapId(3))).toBe(3);
    expect(() => ascentRoundOf("nowhere")).toThrow(RangeError);
  });

  it("finds the Hall's round for every map the Hall draws (#2700)", () => {
    for (const id of HALL_OF_HEROES_MAPS) {
      expect(ascentRoundOf(id)).toBe(ASCENT_PROGRESSION.length - 1);
    }
  });

  it("is a Hosted Game's pick, and a queued Ascent's last round alone (#1996)", () => {
    expect(modeMapIds()["hosted-game"]).toContain("hall-of-heroes-king");
    for (const id of HALL_OF_HEROES_MAPS) {
      expect(modeMapIds()["heroes-ascent"]).not.toContain(id);
    }
    expect(queueMapPool("heroes-ascent", ASCENT_PROGRESSION.length - 1)).toEqual([
      "hall-of-heroes-king",
      "hall-of-heroes-relic",
      "hall-of-heroes-capture",
    ]);
    expect(modeMapIds()["team-arena"]).not.toContain("hall-of-heroes-king");
    expect(modeMapIds()["team-arena"]).not.toContain("barrow-field");
    expect(modeMapIds()["hosted-game"]).toContain("barrow-field");
    expect(modeMapIds()["hosted-game"]).not.toContain("elite-zaishen-battle");
    expect(modeMapIds()["team-arena"]).not.toContain("hollow-deep");
    expect(modeMapIds()["hosted-game"]).toContain("blackwater-ford");
    expect(modeMapIds()["random-arena"]).toContain("hall-of-heroes-king");
  });
});

describe("queueMapPool (#1766)", () => {
  it("draws a Team Arena's match from its modes' maps that suit its size (#2107)", () => {
    for (const mode of ["team-arena-2v2", "team-arena-4v4", "team-arena-8v8"] as const) {
      for (const id of queueMapPool(mode, null)) {
        expect(sizesOf(id), `${mode} ${id}`).toContain(teamSizeOf(mode));
        expect(LOBBY_MODE_MATCH_MODES["team-arena"], id).toContain(mapMode(id));
      }
    }
  });

  it("draws a team mode's match from its own maps, and a Random Arena's from its pool", () => {
    expect(queueMapPool("gvg", null)).toEqual(modeMapIds().gvg);
    expect(queueMapPool("random-arena-2v2", null)).toEqual(randomArenaMapPool("random-arena-2v2"));
  });

  it("draws a Heroes' Ascent's match from its round's one map, the Hall's from its three (#1996, #2700)", () => {
    expect(ASCENT_PROGRESSION.map((_, round) => queueMapPool("heroes-ascent", round))).toEqual(
      ASCENT_PROGRESSION.map((id) =>
        HALL_OF_HEROES_MAPS.includes(id) ? HALL_OF_HEROES_MAPS : [id],
      ),
    );
    expect(() => queueMapPool("heroes-ascent", null)).toThrow();
    expect(() => queueMapPool("heroes-ascent", ASCENT_PROGRESSION.length)).toThrow();
  });
});

describe("the Heroes' Ascent progression (#1996)", () => {
  it("is the maps built so far in GW1's order, the stand-ins in their slots (#2686)", () => {
    expect(ASCENT_PROGRESSION.length).toBeLessThanOrEqual(ASCENT_ROUNDS);
    expect(ASCENT_PROGRESSION.map((id) => [id, hostMap(id)?.mode])).toEqual([
      ["hollow-deep", "annihilation"],
      ["blackwater-ford", "priest-annihilation"],
      ["barrow-field", "priest-annihilation"],
      ["cinder-sanctum", "relic-run"],
      ["mosslit-cairns", "capture-points"],
      ["brazen-causeway", "priest-annihilation"],
      ["threefold-keep", "king-of-the-hill"],
      ["wardens-gallery", "capture-points"],
      ["hall-of-heroes-king", "king-of-the-hill"],
    ]);
    expect(ASCENT_PROGRESSION.map((_, round) => mapName(ascentMapId(round)))).toEqual([
      "The Hollow Deep",
      "Blackwater Ford",
      "Barrow Field",
      "Cinder Sanctum",
      "Mosslit Cairns",
      "The Brazen Causeway",
      "Threefold Keep",
      "The Warden's Gallery",
      "Hall of Heroes",
    ]);
  });

  it("plays every round on a map made for its team size (#2108)", () => {
    for (const id of ASCENT_PROGRESSION) {
      expect(sizesOf(id), id).toContain(teamSizeOf("heroes-ascent"));
    }
  });

  it("starts a coded Ascent lobby on its first round's map (#1994)", () => {
    expect(modeMapIds()["heroes-ascent"][0]).toBe(ASCENT_PROGRESSION[0]);
  });
});

describe("hostMap (#476)", () => {
  it("leaves Kill Count maps in the Random Arena pool: the map decides the mode", () => {
    expect(randomArenaMapPool("random-arena-1v1").map((id) => hostMap(id)?.mode)).toContain(
      "kill-count",
    );
  });

  it("carries the mode its map names: Kill Count on Ember Pits, Priest Annihilation on Jungle Ruins, Guild Battle on Guild Hall Isle, Relic Run on Broken Tower, King of the Hill on The Courtyard, Capture Points on Scarred Earth, Annihilation elsewhere", () => {
    expect(hostMap("ember-pits")?.mode).toBe("kill-count");
    expect(hostMap("jungle-ruins")?.mode).toBe("priest-annihilation");
    expect(hostMap("guild-hall-isle")?.mode).toBe("guild-battle");
    expect(hostMap("broken-tower")?.mode).toBe("relic-run");
    expect(hostMap("threefold-keep")?.mode).toBe("king-of-the-hill");
    expect(hostMap("scarred-earth")?.mode).toBe("capture-points");
    expect(hostMap("scarred-earth")?.capturePoints).toHaveLength(5);
    for (const map of ARENA_MAPS.filter(
      (candidate) =>
        ![
          "ember-pits",
          "jungle-ruins",
          "barrow-field",
          "blackwater-ford",
          "mosslit-cairns",
          "wardens-gallery",
          "brazen-causeway",
          "guild-hall-isle",
          "broken-tower",
          "cinder-sanctum",
          "threefold-keep",
          "hall-of-heroes-king",
          "hall-of-heroes-relic",
          "hall-of-heroes-capture",
          "scarred-earth",
        ].includes(candidate.id),
    )) {
      expect(hostMap(map.id)?.capturePoints).toEqual([]);
      expect(hostMap(map.id)?.mode).toBe("annihilation");
    }
  });

  it("carries a flat arena's one layer, its walls all on the ground (#3017)", () => {
    for (const map of ARENA_MAPS.filter((candidate) => candidate.layers === 1)) {
      const host = hostMap(map.id);
      expect(host?.layers.count).toBe(1);
      expect(host?.layers.walls[0]).toEqual(host?.walls);
    }
  });

  it("carries a Guild Battle map's Guild Lords and shrines apart, and none elsewhere (#1222)", () => {
    expect(hostMap("guild-hall-isle")?.guildLords).toEqual([
      { team: 0, position: { x: 1400, y: 1300 }, layer: 2 },
      { team: 1, position: { x: 4600, y: 1300 }, layer: 2 },
    ]);
    expect(hostMap("guild-hall-isle")?.shrines).toEqual([
      { team: 0, position: { x: 650, y: 800 }, layer: 1 },
      { team: 1, position: { x: 5350, y: 1800 }, layer: 1 },
    ]);
    expect(hostMap("jungle-ruins")?.guildLords).toEqual([]);
  });

  it("carries a Guild Battle map's flag stand and flag spawns, and none elsewhere (#1225)", () => {
    expect(hostMap("guild-hall-isle")?.flagField).toEqual({
      stand: { x: 3000, y: 1300 },
      standLayer: 2,
      beacon: false,
      spawns: [
        { team: 0, position: { x: 780, y: 900 }, layer: 1 },
        { team: 1, position: { x: 5220, y: 1700 }, layer: 1 },
      ],
    });
    expect(mapFlagField("guild-hall-isle")).toEqual(hostMap("guild-hall-isle")?.flagField);
    expect(hostMap("barrow-field")?.flagField?.beacon).toBe(true);
    expect(hostMap("jungle-ruins")?.flagField?.beacon).toBe(true);
    expect(hostMap("hollow-deep")?.flagField).toBeUndefined();
    expect(mapFlagField("training-hall")).toBeUndefined();
  });

  it("carries a Relic Run map's altar and relic spawns, and none elsewhere (#1374)", () => {
    expect(hostMap("broken-tower")?.relicField).toEqual({
      altar: { x: 2712, y: 1392 },
      altarLayer: 3,
      relicTarget: "altar",
      relicCarry: "own",
      onScore: "home",
      spawns: [
        { team: 0, position: { x: 1000, y: 1850 }, layer: 1 },
        { team: 1, position: { x: 4424, y: 934 }, layer: 1 },
      ],
    });
    expect(mapRelicField("broken-tower", 2)).toEqual(hostMap("broken-tower")?.relicField);
    expect(hostMap("guild-hall-isle")?.relicField).toBeUndefined();
    expect(hostMap("threefold-keep")?.relicField).toBeUndefined();
    expect(mapRelicField("training-hall", 2)).toBeUndefined();
  });

  it("gives every altar its own layer, King of the Hill's too (#4387)", () => {
    // Both King of the Hill altars stand on the hill, two layers over the ground.
    expect(mapAltarLayer("hall-of-heroes-king")).toBe(3);
    expect(mapAltarLayer("threefold-keep")).toBe(3);
    expect(mapAltarLayer("hall-of-heroes-relic")).toBe(3);
    expect(mapAltarLayer("guild-hall-isle")).toBeUndefined();
  });

  it("carries a ghost map's level and ghost spawns, King of the Hill's altar, and none elsewhere (#1377, #2689)", () => {
    expect(hostMap("hall-of-heroes-king")?.ghostField?.level).toBe(28);
    expect(hostMap("threefold-keep")?.ghostField).toEqual({
      level: 24,
      altar: { x: 2500, y: 2200 },
      altarLayer: 3,
      spawns: [
        { team: 0, position: { x: 2500, y: 631.25 }, layer: 1 },
        { team: 1, position: { x: 3828.27, y: 2966.87 }, layer: 1 },
        { team: 2, position: { x: 1171.73, y: 2966.88 }, layer: 1 },
      ],
    });
    expect(hostMap("broken-tower")?.ghostField).toBeUndefined();
    expect(hostMap("arena-crossroads")?.ghostField).toBeUndefined();
  });

  it("carries a Guild Battle map's guards in its order, and none elsewhere (#1223)", () => {
    const guards = hostMap("guild-hall-isle")?.guards ?? [];
    expect(guards).toHaveLength(16);
    expect(guards[0]).toEqual({
      team: 0,
      role: "bodyguard",
      position: { x: 1480, y: 1300 },
      layer: 2,
    });
    expect(hostMap("jungle-ruins")?.guards).toEqual([]);
  });
});

describe("mapMode (#1200)", () => {
  it("reads an arena's mode and a training ground's", () => {
    expect(mapMode("ember-pits")).toBe("kill-count");
    expect(mapMode("arena-crossroads")).toBe("annihilation");
    expect(mapMode("training-hall")).toBe("annihilation");
  });

  it("gives a map this build does not have Annihilation's", () => {
    expect(mapMode("arena-nowhere")).toBe("annihilation");
  });
});

describe("a Hall match of two teams (#2700)", () => {
  it("goes without the third base: its spawns, ghost, relic, shrine and its two galleries' points (#3442)", () => {
    expect(hostMap("hall-of-heroes-king", 2)?.ghostField?.spawns.map((s) => s.team)).toEqual([
      0, 1,
    ]);
    expect(hostMap("hall-of-heroes-relic", 2)?.relicField?.spawns).toHaveLength(2);
    expect(hostMap("hall-of-heroes-capture", 2)?.capturePoints).toHaveLength(2);
    expect(hostMap("hall-of-heroes-capture", 2)?.shrines).toHaveLength(2);
    expect(hostMap("hall-of-heroes-capture", 2)?.spawns.every((s) => s.team < 2)).toBe(true);
    expect(mapRelicField("hall-of-heroes-relic", 2)?.spawns).toHaveLength(2);
    expect(mapShrines("hall-of-heroes-capture", 2)).toHaveLength(2);
  });

  it("keeps it with three", () => {
    expect(hostMap("hall-of-heroes-capture", 3)?.capturePoints).toHaveLength(4);
    expect(hostMap("hall-of-heroes-capture")?.descriptor.teamCount).toBe(3);
  });

  it("plays the Halls' rules on the Halls' maps only", () => {
    expect(mapMatchRules(fileMap("hall-of-heroes-relic"), "relic-run").respawnOnWave).toBe(true);
    expect(mapMatchRules(fileMap("broken-tower"), "relic-run").respawnOnWave).toBe(false);
    expect(mapMatchRules(fileMap("cinder-sanctum"), "relic-run").wipeSurvived).toBe(true);
  });
});

describe("mapShrines (#1199)", () => {
  it("reads each team's shrine from a priest map's file", () => {
    expect(mapShrines("jungle-ruins", 2)).toEqual([
      { team: 0, position: { x: 900, y: 1000 }, layer: 1 },
      { team: 1, position: { x: 4500, y: 1800 }, layer: 1 },
    ]);
  });

  it("gives none on a map without them or one this build does not have", () => {
    expect(mapShrines("arena-crossroads", 2)).toEqual([]);
    expect(mapShrines("arena-nowhere", 2)).toEqual([]);
  });
});

describe("structureOf's paving (#3210)", () => {
  it("hands the renderer a map's paving, so a map of one layer with a road is not flat", () => {
    const flat = TRAINING_MAPS.get("training-field");
    if (flat === undefined) throw new Error("no training-field");
    const paving = [
      {
        id: "road",
        layer: 0,
        look: "cobbles",
        area: { kind: "rect", x: 10, y: 10, width: 80, height: 20 },
      },
    ] as const;
    expect(structureOf(flat).structure.paving).toBeUndefined();
    const { structure } = structureOf({ ...flat, paving: [...paving] });
    expect(structure.layerCount).toBe(1);
    // The road is roughened at load (#4304): the same road, a ragged bed.
    const map = { ...flat, paving: [...paving] };
    expect(structure.paving).toEqual(roughPavings(map, map.paving));
    expect(structure.paving?.map(({ id, layer, look }) => ({ id, layer, look }))).toEqual([
      { id: "road", layer: 0, look: "cobbles" },
    ]);
  });
});

describe("structureOf's water (#2984)", () => {
  const area = { kind: "rect", x: 10, y: 10, width: 20, height: 20 } as const;
  const water = [
    { id: "pond", layer: 0, depth: "deep", area },
    { id: "ford", layer: 0, depth: "shallow", area: { ...area, x: 50 } },
  ] as const;

  it("hands the renderer every body of water, deep and shallow, on a map of one layer", () => {
    const flat = TRAINING_MAPS.get("training-field");
    if (flat === undefined) throw new Error("no training-field");
    expect(structureOf(flat).structure.water).toEqual([]);
    expect(structureOf({ ...flat, water: [...water] }).structure).toMatchObject({
      layerCount: 1,
      water: [
        { layer: 0, depth: "deep", area },
        { layer: 0, depth: "shallow", area: { ...area, x: 50 } },
      ],
    });
  });

  it("and on a layered one, next to its decks", () => {
    const layered = TRAINING_MAPS.get("training-heights");
    if (layered === undefined) throw new Error("no training-heights");
    const { structure } = structureOf({ ...layered, water: [...water] });
    expect(structure.decks.map(({ footprint }) => footprint)).toEqual(
      layered.decks.map(({ footprint }) => footprint),
    );
    expect(structure.water).toHaveLength(2);
  });

  it("hands it the ground's layer and the pits and tunnels under it (#2973)", () => {
    const layered = TRAINING_MAPS.get("training-heights");
    if (layered === undefined) throw new Error("no training-heights");
    const { structure } = structureOf(layered);
    expect(structure.ground).toBe(1);
    expect(structure.pits).toBe(layered.pits);
    expect(structure.tunnels).toBe(layered.tunnels);
    expect(structure.transitions.map(({ uphill }) => uphill)).toEqual(
      layered.transitions.map(({ uphill }) => uphill),
    );
  });
  it("hands it a flat map's effect zones, so a map of one layer with a zone is not flat (#3024)", () => {
    const layered = TRAINING_MAPS.get("training-wilds");
    if (layered === undefined) throw new Error("no training-wilds");
    // Wilds flattened (#3049): one layer, its zones and nothing else.
    const wilds = {
      ...layered,
      layers: 1 as const,
      groundLayer: 0 as const,
      pits: [],
      tunnels: [],
      downDecks: [],
      overhangs: [],
      decks: [],
      lifts: [],
      transitions: [],
      walls: [],
      gates: [],
      switches: [],
      teleports: [],
      breakables: [],
      spawnPoints: layered.spawnPoints.map((spawn) => ({ ...spawn, layer: 0 })),
      water: undefined,
      lighting: undefined,
      zones: (layered.zones ?? []).map((zone) => ({ ...zone, layer: 0 })),
    };
    const { structure } = structureOf(wilds);
    expect(structure.layerCount).toBe(1);
    expect(structure.zones).toEqual(
      wilds.zones.map(({ kind, layer, area, schedule, path }) => ({
        kind,
        layer,
        area,
        ...(schedule === undefined ? {} : { schedule }),
        ...(path === undefined ? {} : { path }),
      })),
    );
    expect(structure.zones).toHaveLength(13);
    expect(structure.zones.filter((zone) => "path" in zone)).toHaveLength(1);
  });
});

describe("perf plan", () => {
  it("UNHOSTED_MAPS is exactly the arena maps the Hosted lobby never offers", async () => {
    // @ts-expect-error a plain script, it has no declarations
    const { UNHOSTED_MAPS } = (await import("../../../../scripts/ci/perf-plan.mjs")) as {
      UNHOSTED_MAPS: string[];
    };
    const hosted = modeMapIds()["hosted-game"];
    expect([...UNHOSTED_MAPS].sort()).toEqual(
      arenaIds()
        .filter((id) => !hosted.includes(id))
        .sort(),
    );
  });
});

describe("the Ascent's three-act look (#3589)", () => {
  const actOf = (id: string) => ARENA_MAPS.find((map) => map.id === id)?.ascentAct;
  const climb = [ELITE_ZAISHEN_MAP, ...ASCENT_PROGRESSION, ...HALL_OF_HEROES_MAPS];

  it("gives every map of the climb an act, Elite Zaishen's to the Hall of Heroes", () => {
    for (const id of climb) {
      expect(actOf(id), id).toEqual(expect.any(String));
    }
  });

  it("never goes back an act along the climb", () => {
    const order = climb.map((id) => ASCENT_ACTS.indexOf(actOf(id) ?? "volcanic"));
    expect(order).toEqual([...order].sort((a, b) => a - b));
    expect(actOf(ELITE_ZAISHEN_MAP)).toBe("volcanic");
    for (const id of HALL_OF_HEROES_MAPS) {
      expect(actOf(id), id).toBe("heavenly");
    }
  });

  it("gives every other map none", () => {
    for (const map of ARENA_MAPS.filter(({ id }) => !climb.includes(id))) {
      expect(map.ascentAct, map.id).toBeNull();
    }
  });
});

describe("the arenas' cards and files (#5798)", () => {
  it("has the card of every map in packages/game-maps/maps: `pnpm run regen` writes them", () => {
    const files = import.meta.glob<MapData>("../../../../packages/game-maps/maps/*/map.json", {
      import: "default",
      eager: true,
    });
    const byId = (a: MapCard, b: MapCard): number => a.id.localeCompare(b.id);
    expect([...ARENA_CARDS].sort(byId)).toEqual(Object.values(files).map(cardOf).sort(byId));
  });

  it("reads an arena's file only once it is loaded, its card at any time", async () => {
    vi.resetModules();
    const maps = await import("./maps.js");
    expect(maps.mapMode("jungle-ruins")).toBe("priest-annihilation");
    expect(() => maps.fileMap("jungle-ruins")).toThrow(maps.MapNotLoaded);
    expect(() => maps.hostMap("jungle-ruins")).toThrow(maps.MapNotLoaded);
    expect(maps.fileMap("no-such-map")).toBeUndefined();
    expect(maps.hostMap("no-such-map")).toBeUndefined();
    expect(await maps.loadFileMap("no-such-map")).toBeUndefined();

    const map = await maps.loadFileMap("jungle-ruins");
    expect(map?.id).toBe("jungle-ruins");
    expect(maps.fileMap("jungle-ruins")).toBe(map);
    expect(maps.hostMap("jungle-ruins")?.mode).toBe("priest-annihilation");
  });
});

describe("lobbyMapsAhead (#5798)", () => {
  const lobby = { mode: "hosted-game", mapId: "moss-vale", teamSize: 4, phase: "waiting" } as const;

  it("is a Hosted Game's pick, and nothing for a team mode's party on the menu", () => {
    expect(lobbyMapsAhead(lobby)).toEqual(["moss-vale"]);
    expect(lobbyMapsAhead({ ...lobby, mode: "team-arena" })).toEqual([]);
    expect(lobbyMapsAhead({ ...lobby, mapId: "no-such-map" })).toEqual([]);
  });

  it("is every map a queueing party's warmup may draw", () => {
    const queueing = { ...lobby, phase: "queued" } as const;
    expect(new Set(lobbyMapsAhead({ ...queueing, mode: "team-arena" }))).toEqual(
      new Set(["moss-vale", ...teamArenaMapIds(4)]),
    );
    expect(lobbyMapsAhead({ ...queueing, mode: "gvg" })).toEqual(
      expect.arrayContaining([...modeMapIds().gvg]),
    );
    expect(lobbyMapsAhead({ ...queueing, mode: "heroes-ascent" })).toContain(ELITE_ZAISHEN_MAP);
  });
});
