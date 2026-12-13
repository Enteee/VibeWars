import { createHash } from "node:crypto";

import brazenCauseway from "@vibewars/game-maps/maps/brazen-causeway/map.json" with { type: "json" };
import brokenTower from "@vibewars/game-maps/maps/broken-tower/map.json" with { type: "json" };
import eliteZaishenBattle from "@vibewars/game-maps/maps/elite-zaishen-battle/map.json" with { type: "json" };
import elonianPlateau from "@vibewars/game-maps/maps/elonian-plateau/map.json" with { type: "json" };
import frozenCrossing from "@vibewars/game-maps/maps/frozen-crossing/map.json" with { type: "json" };
import guildHallIsle from "@vibewars/game-maps/maps/guild-hall-isle/map.json" with { type: "json" };
import hallOfHeroesKing from "@vibewars/game-maps/maps/hall-of-heroes-king/map.json" with { type: "json" };
import jungleRuins from "@vibewars/game-maps/maps/jungle-ruins/map.json" with { type: "json" };
import sandstoneSteps from "@vibewars/game-maps/maps/sandstone-steps/map.json" with { type: "json" };
import wardensGallery from "@vibewars/game-maps/maps/wardens-gallery/map.json" with { type: "json" };
import { validateMapData } from "@vibewars/game-maps/schema";
import { describe, expect, it } from "vitest";

import { boxesMeet, boxOfPoints, insidePolygon, type Point } from "../../vector/path.js";
import { NoMaterialYet } from "../materials/biomes.js";
import type { MaterialId } from "../materials/library.js";
import { envLight } from "../lighting/light.js";
import { TRANSITION_RULES } from "../materials/transitions.js";
import {
  interpretMap,
  type EnvironmentScene,
  type FloorRegion,
  type WallPiece,
  type WaterRegion,
} from "./map-interpretation.js";
import { layTransitions, transitions, type TransitionBand } from "./transitions.js";

const rect = (x: number, y: number, width: number, height: number): Point[] => [
  { x, y },
  { x: x + width, y },
  { x: x + width, y: y + height },
  { x, y: y + height },
];

const paving = (id: string, outline: Point[], material: MaterialId): FloorRegion => ({
  id,
  layer: 1,
  outline,
  holes: [],
  material,
  lift: 0,
  source: "paving",
  molten: false,
});

const water = (id: string, outline: Point[]): WaterRegion => ({
  id,
  layer: 1,
  depth: "deep",
  glow: false,
  outline,
  lift: 0,
});

const wall = (id: string, footprint: Point[]): WallPiece => ({
  id,
  layer: 1,
  footprint,
  material: "fieldstone",
  lift: 0,
  height: 28,
  top: footprint,
  segments: [],
  corners: footprint,
  shadow: [footprint],
});

/** A jungle-floor ground over `outline`, with `holes` cut out and these shapes on it. */
function scene(
  outline: Point[],
  on: {
    readonly holes?: Point[][];
    readonly pavings?: FloorRegion[];
    readonly water?: WaterRegion[];
    readonly walls?: WallPiece[];
  },
): EnvironmentScene {
  const holes = on.holes ?? [];
  return {
    mapId: "fixture",
    biome: "jungle",
    ascentAct: null,
    width: 1000,
    height: 1000,
    ground: 1,
    outline,
    light: envLight(undefined),
    floors: [
      {
        id: "ground",
        layer: 1,
        outline,
        holes,
        material: "jungle-floor",
        lift: 0,
        source: "ground",
        molten: false,
      },
      ...(on.pavings ?? []),
    ],
    walls: on.walls ?? [],
    decks: [],
    stairs: [],
    openings: holes.map((hole, i) => ({ id: `pit-${String(i)}`, outline: hole })),
    water: on.water ?? [],
    decor: [],
    lights: [],
    combat: [],
    fixtures: [],
  };
}

/** A band that is not there: no points, so a test that expected one fails on its count. */
const none: TransitionBand = {
  id: "none",
  layer: 1,
  lift: 0,
  boundary: [],
  band: [],
  rule: { soft: "jungle-floor", hard: "shore", width: 0, edge: "rocky", details: [] },
};

/** The band's far edge: each boundary point's partner, where the band reached past it. */
function farPoints(band: TransitionBand): Point[] {
  return band.boundary.flatMap((at, k) => {
    const far = band.band[band.band.length - 1 - k];
    return far === undefined || Math.hypot(far.x - at.x, far.y - at.y) < 1e-6 ? [] : [far];
  });
}

const distanceToLine = (point: Point, line: readonly Point[]): number =>
  Math.min(
    ...line.slice(1).map((b, i) => {
      const a = line[i] ?? b;
      const [dx, dy] = [b.x - a.x, b.y - a.y];
      const t = Math.max(
        0,
        Math.min(1, ((point.x - a.x) * dx + (point.y - a.y) * dy) / (dx * dx + dy * dy || 1)),
      );
      return Math.hypot(point.x - (a.x + t * dx), point.y - (a.y + t * dy));
    }),
  );

const width = (band: TransitionBand): number =>
  Math.max(
    0,
    ...band.boundary.map((at, k) => {
      const far = band.band[band.band.length - 1 - k] ?? at;
      return Math.hypot(far.x - at.x, far.y - at.y);
    }),
  );

describe("transitions", () => {
  const dirt = paving("camp", rect(400, 400, 200, 200), "camp-dirt");
  const pit = rect(620, 420, 60, 60);
  const fixture = scene(rect(0, 0, 1000, 1000), {
    holes: [pit],
    pavings: [dirt],
    water: [water("pond", rect(100, 100, 150, 150))],
    walls: [wall("wall", rect(380, 300, 240, 20))],
  });

  it("lays every band within its rule's width of its boundary, on its soft side", () => {
    const bands = transitions(fixture);
    const hard = new Map([
      ["camp", dirt.outline],
      ["pond", rect(100, 100, 150, 150)],
    ]);
    // A wall has no row: it borders nothing, but no band runs into it.
    expect(new Set(bands.map(({ id }) => id.split(":")[0]))).toEqual(new Set(hard.keys()));
    for (const band of bands) {
      const outline = hard.get(band.id.split(":")[0] ?? "") ?? [];
      for (const point of farPoints(band)) {
        expect(distanceToLine(point, band.boundary)).toBeLessThanOrEqual(band.rule.width + 1e-6);
        expect(insidePolygon(point, outline)).toBe(false);
        expect(insidePolygon(point, rect(380, 300, 240, 20))).toBe(false);
      }
    }
  });

  it("stops short of a hole: no band point inside a pit", () => {
    const bands = transitions(fixture);
    // The pit is 20 units east of the paving: the band there is less than half of that.
    const east = farPoints(bands.find(({ id }) => id === "camp:ground:1") ?? bands[0] ?? none);
    const facing = east.filter(({ y }) => y > 425 && y < 475);
    expect(facing.length).toBeGreaterThan(0);
    for (const { x } of facing) {
      expect(x - 600).toBeLessThan(10);
    }
    expect(Math.max(...east.map(({ x }) => x - 600))).toBeGreaterThan(20);
    for (const band of bands) {
      for (const point of band.band) {
        expect(insidePolygon(point, pit)).toBe(false);
      }
    }
  });

  it("shrinks a band in a strip narrower than twice its width to under half the strip", () => {
    // A 40-unit causeway between two ponds: the shore's rule is 30 wide.
    const strip = scene(rect(0, 0, 400, 1000), {
      water: [water("north", rect(0, 0, 400, 480)), water("south", rect(0, 520, 400, 480))],
    });
    const bands = transitions(strip);
    expect(bands.length).toBeGreaterThan(0);
    for (const band of bands) {
      expect(width(band)).toBeLessThan(20);
    }
    // The later band stops at the earlier one: their far edges never cross.
    const [north, south] = ["north:ground:2", "south:ground:0"].map(
      (id) => bands.find((band) => band.id === id) ?? none,
    );
    expect(farPoints(north ?? none).length).toBeGreaterThan(0);
    expect(farPoints(south ?? none).length).toBeGreaterThan(0);
    for (const point of farPoints(south ?? none)) {
      expect(insidePolygon(point, (north ?? none).band)).toBe(false);
    }
  });

  it("is deterministic, and moving one region moves only its own bands", () => {
    expect(transitions(fixture)).toEqual(transitions(fixture));
    const moved = scene(rect(0, 0, 1000, 1000), {
      holes: [pit],
      pavings: [dirt],
      water: [water("pond", rect(110, 120, 150, 150))],
      walls: [wall("wall", rect(380, 300, 240, 20))],
    });
    const others = (bands: TransitionBand[]) => bands.filter(({ id }) => !id.startsWith("pond:"));
    expect(others(transitions(moved))).toEqual(others(transitions(fixture)));
    expect(transitions(moved)).not.toEqual(transitions(fixture));
  });

  it("keeps a pair with no rule hard: no band", () => {
    const bare = scene(rect(0, 0, 1000, 1000), {
      pavings: [paving("deck-ish", rect(400, 400, 200, 200), "terrace-stone")],
    });
    expect(transitions(bare)).toEqual([]);
  });
});

describe("transitions on Jungle Ruins", () => {
  const scene = interpretMap(validateMapData(structuredClone(jungleRuins)));
  const bands = transitions(scene);

  it("borders the shore, the camps and the forecourts", () => {
    const hards = new Set(bands.map(({ rule }) => rule.hard));
    expect(hards).toEqual(new Set(["shore", "camp-dirt", "limestone-slabs"]));
  });

  it("never crosses a hard gameplay edge: no band point in a pit, a wall, a deck or its face", () => {
    for (const band of bands) {
      const hard = [
        ...scene.openings.map(({ outline }) => outline),
        ...scene.walls
          .filter(({ layer, id }) => layer === band.layer && !band.id.startsWith(`${id}:`))
          .map(({ footprint }) => footprint),
        ...scene.decks
          .filter(({ layer }) => layer === band.layer + 1)
          .flatMap(({ footprint, edges }) => [footprint, ...edges.map(({ face }) => face)]),
      ];
      for (const point of farPoints(band)) {
        for (const outline of hard) {
          expect(insidePolygon(point, outline)).toBe(false);
        }
      }
    }
  });

  it("clips a later rule's band by an earlier one's", () => {
    const order = (band: TransitionBand) => TRANSITION_RULES.indexOf(band.rule);
    for (const later of bands) {
      for (const earlier of bands) {
        if (
          earlier.layer !== later.layer ||
          order(earlier) >= order(later) ||
          !boxesMeet(boxOfPoints(earlier.band), boxOfPoints(later.band))
        ) {
          continue;
        }
        for (const point of farPoints(later)) {
          expect(insidePolygon(point, earlier.band)).toBe(false);
        }
      }
    }
  });
});

/** Every arena map's JSON, by id. */
const MAPS: Readonly<Record<string, unknown>> = import.meta.glob<unknown>(
  "../../../../../../packages/game-maps/maps/*/map.json",
  { eager: true, import: "default" },
);

/** Its scene, or null for a map env2 has no material for yet (#4934). */
function sceneOf(raw: unknown): EnvironmentScene | null {
  try {
    return interpretMap(validateMapData(structuredClone(raw)));
  } catch (error) {
    if (error instanceof NoMaterialYet) {
      return null;
    }
    throw error;
  }
}

/** `count` camps on one jungle floor, ten to a row, with a wall and a pool beside them. */
const camps = (count: number): EnvironmentScene =>
  scene(rect(0, 0, 1000, 1000), {
    pavings: Array.from({ length: count }, (_, i) =>
      paving(
        `camp-${String(i)}`,
        rect(40 + (i % 10) * 90, 40 + Math.floor(i / 10) * 90, 50, 50),
        "camp-dirt",
      ),
    ),
    walls: [wall("wall", rect(40, 900, 400, 20))],
    water: [water("pool", rect(600, 880, 300, 80))],
  });

describe("transitions on every map (#4993)", () => {
  it("lays the same bands as before they were indexed, byte for byte", () => {
    const digests = Object.fromEntries(
      Object.entries(MAPS).map(([path, raw]) => {
        const id = path.replace(/^.*maps\/([^/]+)\/map\.json$/, "$1");
        const scene = sceneOf(raw);
        if (scene === null) {
          return [id, "not on env2"];
        }
        const bands = transitions(scene);
        const digest = createHash("sha256").update(JSON.stringify(bands)).digest("hex");
        return [id, `${String(bands.length)} ${digest}`];
      }),
    );
    const bands = transitions(camps(80));
    digests["eighty camps"] =
      `${String(bands.length)} ${createHash("sha256").update(JSON.stringify(bands)).digest("hex")}`;
    expect(Object.keys(digests)).toContain("jungle-ruins");
    expect(digests).toMatchSnapshot();
    // Every roofed map lays its bands since roofs are slate (#5095): about 5 s on a dev box.
  }, 30_000);
});

describe("transitions' cost (#4993)", () => {
  it("builds blockers in proportion to the camps, not to their square", () => {
    const [twenty, eighty] = [20, 80].map((count) => layTransitions(camps(count)));
    expect(twenty?.bands.length).toBeGreaterThan(20);
    // Four times the camps: about four times the builds. Rebuilt per camp, it was about sixteen.
    expect(eighty?.blockers).toBeLessThan(4.5 * (twenty?.blockers ?? 0));
    expect(eighty?.blockers).toBeLessThan(8 * 80);
  });
});

describe("Frozen Crossing's drift onto the ice (#5052)", () => {
  const scene = interpretMap(validateMapData(structuredClone(frozenCrossing)));
  const drifts = transitions(scene).filter(({ rule }) => rule.edge === "drift");
  const banks = scene.decks.filter(({ id }) => id === "west-bank" || id === "east-bank");

  it("sheds snow off both banks onto the river, and off nothing else", () => {
    for (const { id } of banks) {
      expect(drifts.filter((band) => band.id.startsWith(`${id}:`)).length, id).toBeGreaterThan(5);
    }
    for (const band of drifts) {
      expect(
        banks.some(({ id }) => band.id.startsWith(`${id}:`)),
        band.id,
      ).toBe(true);
      expect(band.layer, band.id).toBe(0);
      expect(band.rule.soft).toBe("river-ice");
    }
  });

  it("lies on the ice in front of a bank, never up on it", () => {
    for (const band of drifts) {
      for (const point of farPoints(band)) {
        expect(
          banks.some(({ footprint }) => insidePolygon(point, footprint)),
          band.id,
        ).toBe(false);
      }
    }
  });
});

describe("Elonian Plateau's seep and mesa feet (#5093)", () => {
  const scene = interpretMap(validateMapData(structuredClone(elonianPlateau)));
  const bands = transitions(scene);
  const mesas = scene.decks.filter(({ layer }) => layer === scene.ground + 1);

  it("borders the seep and the mesas' feet, and nothing else: the map has no pavings", () => {
    const hards = new Set(bands.map(({ rule }) => rule.hard));
    expect(hards).toEqual(new Set(["shore", "deck-foot"]));
    expect(bands.filter(({ rule }) => rule.hard === "shore").length).toBeGreaterThan(0);
  });

  it("drifts sand off every mesa onto the floor, and off nothing on top of a mesa", () => {
    const drifts = bands.filter(({ rule }) => rule.edge === "drift");
    for (const { id } of mesas) {
      expect(drifts.filter((band) => band.id.startsWith(`${id}:`)).length, id).toBeGreaterThan(0);
    }
    for (const band of drifts) {
      expect(
        mesas.some(({ id }) => band.id.startsWith(`${id}:`)),
        band.id,
      ).toBe(true);
      expect(band.layer, band.id).toBe(scene.ground);
      expect(band.rule.of).toBe("desert-sand");
      for (const point of farPoints(band)) {
        expect(
          mesas.some(({ footprint }) => insidePolygon(point, footprint)),
          band.id,
        ).toBe(false);
      }
    }
  });
});

describe("Broken Tower's meltwater and camps (#5158)", () => {
  const scene = interpretMap(validateMapData(structuredClone(brokenTower)));
  const bands = transitions(scene);

  it("edges its meltwater pools and its gravel camps on the slab plateau", () => {
    for (const hard of ["shore", "gravel"] as const) {
      const edges = bands.filter(({ rule }) => rule.hard === hard);
      expect(edges.length, hard).toBeGreaterThan(0);
      for (const band of edges) {
        expect(band.rule.soft, band.id).toBe("weathered-slab");
        expect(band.layer, band.id).toBe(scene.ground);
      }
    }
  });

  it("lays the slab's shore before its pavings: water first", () => {
    const at = (hard: MaterialId | "shore") =>
      TRANSITION_RULES.findIndex((rule) => rule.soft === "weathered-slab" && rule.hard === hard);
    expect(at("shore")).toBeGreaterThanOrEqual(0);
    expect(at("shore")).toBeLessThan(at("gravel"));
    const firstPaving = TRANSITION_RULES.findIndex((rule) => rule.hard !== "shore");
    expect(at("shore")).toBeLessThan(firstPaving);
  });
});

describe("The Warden's Gallery's pools and naves (#5174)", () => {
  const scene = interpretMap(validateMapData(structuredClone(wardensGallery)));
  const bands = transitions(scene);

  it("edges its pools and its flagstone naves on the heavenly marble, on the gallery floor", () => {
    for (const hard of ["shore", "heavenly-deck"] as const) {
      const edges = bands.filter(({ rule }) => rule.hard === hard);
      expect(edges.length, hard).toBeGreaterThan(0);
      for (const band of edges) {
        expect(band.rule.soft, band.id).toBe("heavenly-marble");
        expect(band.layer, band.id).toBe(scene.ground);
      }
    }
  });
});

describe("Brazen Causeway's tracks, camps and pools (#5200)", () => {
  const scene = interpretMap(validateMapData(structuredClone(brazenCauseway)));
  const bands = transitions(scene);

  it("frays its tracks, breaks its camps and edges its pools on the heavenly marble, on the ford's floor", () => {
    for (const hard of ["heavenly-earth", "heavenly-deck", "shore"] as const) {
      const edges = bands.filter(({ rule }) => rule.hard === hard);
      expect(edges.length, hard).toBeGreaterThan(0);
      for (const band of edges) {
        expect(band.rule.soft, band.id).toBe("heavenly-marble");
        expect(band.layer, band.id).toBe(scene.ground);
      }
    }
  });
});

describe("The Hall of Heroes' courts and pools (#5202)", () => {
  // The three modes share one floor byte for byte: king stands for all three.
  const scene = interpretMap(validateMapData(structuredClone(hallOfHeroesKing)));
  const bands = transitions(scene);

  it("edges its pools and its flagstone courts on the heavenly marble, on the summit floor", () => {
    for (const hard of ["shore", "heavenly-deck"] as const) {
      const edges = bands.filter(({ rule }) => rule.hard === hard);
      expect(edges.length, hard).toBeGreaterThan(0);
      for (const band of edges) {
        expect(band.rule.soft, band.id).toBe("heavenly-marble");
        expect(band.layer, band.id).toBe(scene.ground);
      }
    }
  });
});

describe("Sandstone Steps' streets (#5140)", () => {
  const scene = interpretMap(validateMapData(structuredClone(sandstoneSteps)));
  const bands = transitions(scene);

  it("breaks its dirt alley and its cobbled street into the sand on the town floor", () => {
    for (const hard of ["desert-earth", "cobblestone"] as const) {
      const streets = bands.filter(({ rule }) => rule.hard === hard);
      expect(streets.length, hard).toBeGreaterThan(0);
      for (const band of streets) {
        expect(band.rule.soft, band.id).toBe("desert-sand");
        expect(band.layer, band.id).toBe(scene.ground);
      }
    }
  });
});

describe("Guild Hall Isle's inlets, courtyards and camps (#5165)", () => {
  const scene = interpretMap(validateMapData(structuredClone(guildHallIsle)));
  const bands = transitions(scene);

  it("washes the wet sand down to its inlets, its courtyards and its camps", () => {
    for (const hard of ["shore", "shell-lime", "coast-earth"] as const) {
      const edges = bands.filter(({ rule }) => rule.hard === hard);
      expect(edges.length, hard).toBeGreaterThan(0);
      for (const band of edges) {
        expect(band.rule.soft, band.id).toBe("wet-sand");
        expect(band.layer, band.id).toBe(scene.ground);
      }
    }
  });
});

describe("The Elite Zaishen Battle's processional way (#5164)", () => {
  const scene = interpretMap(validateMapData(structuredClone(eliteZaishenBattle)));
  const bands = transitions(scene);

  it("breaks the volcanic crust of its way into the basalt floor, on the hall floor", () => {
    const way = bands.filter(({ rule }) => rule.hard === "basalt-crust");
    expect(way.length).toBeGreaterThan(0);
    for (const band of way) {
      expect(band.rule.soft, band.id).toBe("act-basalt-floor");
      expect(band.layer, band.id).toBe(scene.ground);
    }
  });
});
