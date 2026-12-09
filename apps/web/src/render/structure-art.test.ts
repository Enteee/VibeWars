import { describe, expect, it } from "vitest";

import { pointInShape } from "@vibewars/game-maps/geometry";
import { ASCENT_ACTS, BIOMES, DECK_LOOKS, TRANSITION_LOOKS } from "@vibewars/game-maps/schema";

import { arenaMap, mapStructure } from "../net/maps.js";

import {
  arenaPalette,
  BIOME,
  grade,
  materialsOf,
  pavingPalette,
  SWITCHED_DECK_LOOK,
} from "./arena-palette.js";
import { FLAT_STRUCTURE, type MapStructure } from "./arena-snapshot.js";
import {
  DECK_SLAB,
  deckSideLow,
  descendsFromGround,
  openEdges,
  rampDrawing,
  rampFrame,
  shapeOutline,
  type Segment,
} from "./layer-surfaces.js";
import { bodyUnder } from "./overhang-art.js";
import { relativeLuminance } from "./luminance.test-support.js";
import { DECK_MATERIALS, deckTopBody } from "./texture-pack/materials.js";
import { elevationOf } from "./render-order.js";
import {
  DECK_ART,
  DECK_TOP,
  FADING_TOP_LOOKS,
  SWITCHED_DECK_ART,
  archPassage,
  TRANSITION_ART,
  deckLookColours,
  deckPalette,
  deckTile,
  pavingColoursOf,
  stairLook,
  transitionPalette,
  type DeckFrame,
  type StructurePainter,
} from "./structure-art.js";

const rect = (x: number, y: number, width: number, height: number) =>
  ({ kind: "rect", x, y, width, height }) as const;

/** A painter that keeps every call, by name, with the colour it was made in. */
function recorder(): StructurePainter & {
  readonly calls: { readonly name: string; readonly colour: number }[];
} {
  const calls: { name: string; colour: number }[] = [];
  let fill = -1;
  let stroke = -1;
  return {
    calls,
    fillStyle: (colour) => {
      fill = colour;
    },
    lineStyle: (_width, colour) => {
      stroke = colour;
    },
    fillRect: () => calls.push({ name: "fillRect", colour: fill }),
    fillTriangle: () => calls.push({ name: "fillTriangle", colour: fill }),
    lineBetween: () => calls.push({ name: "lineBetween", colour: stroke }),
  };
}

/** A tower on a platform, its ladder up the tower's south edge, the platform's ramp up its west. */
const TOWER = rect(380, 120, 110, 110);
const PLATFORM = rect(200, 100, 320, 340);
const STRUCTURE: MapStructure = {
  ...FLAT_STRUCTURE,
  layerCount: 4,
  ground: 1,
  decks: [
    { layer: 2, footprint: PLATFORM, look: "platform", switched: null },
    { layer: 3, footprint: TOWER, look: "tower", switched: null },
  ],
  transitions: [
    { from: 1, to: 2, area: rect(64, 200, 146, 100), uphill: "e", look: "ramp", lift: null },
    { from: 2, to: 3, area: rect(415, 225, 40, 150), uphill: "n", look: "ladder", lift: null },
  ],
};
const [platformDeck, towerDeck] = STRUCTURE.decks;
const [rampUp, ladderUp] = STRUCTURE.transitions;

function frameOf(deck: MapStructure["decks"][number], open: readonly Segment[]): DeckFrame {
  return {
    footprint: deck.footprint,
    open,
    top: elevationOf(deck.layer, STRUCTURE.ground),
    low: elevationOf(deck.layer - 1, STRUCTURE.ground),
    base: elevationOf(deck.layer - 1, STRUCTURE.ground),
    line: 1,
    palette: deckPalette(
      arenaPalette({ biome: "hall", ascentAct: null }),
      BIOME.hall.deck[deck.look],
    ),
  };
}

describe("openEdges (#3067)", () => {
  it("opens a deck's edge only where a transition of its layer meets it", () => {
    if (towerDeck === undefined) throw new Error("no tower");
    const open = openEdges(STRUCTURE, towerDeck);
    const south = open.filter(({ from, to }) => from.y === 230 && to.y === 230);
    // The ladder, 415 to 455, cuts the south edge in two, 2 units either side.
    expect(south.map(({ from, to }) => [from.x, to.x].sort((a, b) => a - b))).toEqual([
      [457, 490],
      [380, 413],
    ]);
    const others = open.filter(({ from, to }) => !(from.y === 230 && to.y === 230));
    expect(others).toHaveLength(3);
  });

  it("leaves every edge whole on a deck no transition meets", () => {
    if (platformDeck === undefined) throw new Error("no platform");
    const alone = { ...STRUCTURE, transitions: [] };
    expect(openEdges(alone, platformDeck)).toHaveLength(4);
    // The ramp's head opens part of the platform's west edge.
    expect(openEdges(STRUCTURE, platformDeck)).toHaveLength(5);
  });
});

describe("a bridge's side face (#3067)", () => {
  it("is a slab whatever stands under it; a platform is solid down a layer", () => {
    if (platformDeck === undefined) throw new Error("no platform");
    const top = elevationOf(platformDeck.layer, STRUCTURE.ground);
    expect(
      deckSideLow({ ...platformDeck, look: "bridge-log", switched: null }, [], STRUCTURE.ground),
    ).toBe(top - DECK_SLAB);
    expect(deckSideLow(platformDeck, [], STRUCTURE.ground)).toBe(
      elevationOf(platformDeck.layer - 1, STRUCTURE.ground),
    );
  });
});

describe("DECK_ART (#3067)", () => {
  it.each(DECK_LOOKS.map((look) => [look] as const))("draws a %s deck", (look) => {
    if (towerDeck === undefined) throw new Error("no tower");
    const deck = { ...towerDeck, look };
    const painter = recorder();
    DECK_ART[look].top(painter, frameOf(deck, openEdges(STRUCTURE, deck)));
    DECK_ART[look].side(painter, frameOf(deck, openEdges(STRUCTURE, deck)));
    expect(painter.calls.length).toBeGreaterThan(0);
  });

  it.each(["tower", "wall-walk", "bridge-stone", "bridge-plank"] as const)(
    "stands a %s's parapet or railing on its open edges only",
    (look) => {
      if (towerDeck === undefined) throw new Error("no tower");
      const deck = { ...towerDeck, look };
      const edge = BIOME.hall.deck[look].edgeFace;
      const parapet = (open: readonly Segment[]): number => {
        const painter = recorder();
        DECK_ART[look].top(painter, frameOf(deck, open));
        return painter.calls.filter(({ colour }) => colour === edge).length;
      };
      expect(parapet([])).toBe(0);
      expect(parapet(openEdges(STRUCTURE, deck))).toBeGreaterThan(0);
    },
  );

  it.each(["bridge-stone", "gatehouse-roof"] as const)(
    "draws no joints over a %s's baked stone top, only its parapet (#4680)",
    (look) => {
      if (towerDeck === undefined) throw new Error("no tower");
      const painter = recorder();
      DECK_ART[look].top(painter, frameOf({ ...towerDeck, look, switched: null }, []));
      expect(painter.calls).toEqual([]);
    },
  );

  it.each(["platform", "terrace", "bridge-log"] as const)("stands no parapet on a %s", (look) => {
    if (towerDeck === undefined) throw new Error("no tower");
    const deck = { ...towerDeck, look };
    const painter = recorder();
    DECK_ART[look].top(painter, frameOf(deck, openEdges(STRUCTURE, deck)));
    expect(painter.calls.some(({ colour }) => colour === BIOME.hall.deck[look].edgeFace)).toBe(
      false,
    );
  });

  it("draws a platform deck as a raised block: a coursed side face, and a lit trim on its open edges (#3484)", () => {
    if (platformDeck === undefined) throw new Error("no platform");
    const side = recorder();
    DECK_ART.platform.side(side, frameOf(platformDeck, []));
    expect(side.calls.filter(({ name }) => name === "lineBetween").length).toBeGreaterThan(4);
    const trim = (open: readonly Segment[]): number => {
      const painter = recorder();
      DECK_ART.platform.top(painter, frameOf(platformDeck, open));
      const { wallLit } = frameOf(platformDeck, open).palette;
      return painter.calls.filter(({ colour }) => colour === wallLit).length;
    };
    expect(trim([])).toBe(0);
    expect(trim(openEdges(STRUCTURE, platformDeck))).toBeGreaterThan(0);
  });

  it("courses a tower's masonry down to the layer under it, piers a stone bridge's", () => {
    if (towerDeck === undefined) throw new Error("no tower");
    const tower = recorder();
    DECK_ART.tower.side(tower, frameOf(towerDeck, []));
    expect(tower.calls.filter(({ name }) => name === "lineBetween").length).toBeGreaterThan(4);
    const bridge = recorder();
    DECK_ART["bridge-stone"].side(
      bridge,
      frameOf({ ...towerDeck, look: "bridge-stone", switched: null }, []),
    );
    // Two triangles a pier, its foot along the edge (#3435).
    expect(
      bridge.calls.filter(({ name }) => name === "fillTriangle").length,
    ).toBeGreaterThanOrEqual(4);
  });

  it("breaks a ruin: stones gone from its top, its brink and face fallen in, where a tower has none (#3078)", () => {
    if (platformDeck === undefined) throw new Error("no platform");
    const dark = (look: "ruin" | "tower", part: "top" | "side"): number => {
      const painter = recorder();
      DECK_ART[look][part](painter, frameOf({ ...platformDeck, look }, []));
      return painter.calls.filter(
        ({ name, colour }) => name !== "lineBetween" && colour === BIOME.hall.deck[look].support,
      ).length;
    };
    expect(dark("tower", "top")).toBe(0);
    expect(dark("tower", "side")).toBe(0);
    // 16 by 17 flagstones, one in six gone, and four bites in the brink.
    expect(dark("ruin", "top")).toBeGreaterThan(30);
    expect(dark("ruin", "side")).toBeGreaterThanOrEqual(16);
  });
});

describe("TRANSITION_ART (#3067)", () => {
  // A lift draws as its shaft and platform instead (#3079, lift-art.test.ts).
  it.each(TRANSITION_LOOKS.filter((look) => look !== "lift").map((look) => [look] as const))(
    "draws a %s",
    (look) => {
      if (rampUp === undefined) throw new Error("no ramp");
      const ramp = { ...rampUp, look };
      const painter = recorder();
      TRANSITION_ART[look](painter, {
        drawing: rampDrawing(STRUCTURE, ramp),
        frame: rampFrame(STRUCTURE, ramp),
        line: 1,
        palette: transitionPalette(
          arenaPalette({ biome: "hall", ascentAct: null }),
          BIOME.hall.transition[look],
        ),
        stair: stairLook(STRUCTURE, ramp),
      });
      expect(painter.calls.length).toBeGreaterThan(0);
    },
  );

  it("rungs a ladder across its climb, by the uphill game-core gives it", () => {
    if (ladderUp === undefined) throw new Error("no ladder");
    const painter = recorder();
    const frame = rampFrame(STRUCTURE, ladderUp);
    TRANSITION_ART.ladder(painter, {
      drawing: rampDrawing(STRUCTURE, ladderUp),
      frame,
      line: 1,
      palette: transitionPalette(
        arenaPalette({ biome: "hall", ascentAct: null }),
        BIOME.hall.transition.ladder,
      ),
      stair: stairLook(STRUCTURE, ladderUp),
    });
    const rungs = painter.calls.filter(
      ({ colour }) => colour === BIOME.hall.transition.ladder.step,
    );
    // 150 long, a rung every 8: 19 shares, both ends left out.
    expect(rungs).toHaveLength(18);
    // Uphill north: a rung runs east to west, at one height.
    const first = frame.onRamp(0.5, -0.4);
    const second = frame.onRamp(0.5, 0.4);
    expect(first.y).toBeCloseTo(second.y);
    expect(first.x).not.toBeCloseTo(second.x);
  });
});

describe("switched decks gone down or giving way (#3068)", () => {
  const span = frameOf(
    { layer: 2, footprint: rect(0, 0, 300, 60), look: "bridge-plank", switched: null },
    [],
  );
  const drawn = (paint: (painter: StructurePainter) => void) => {
    const painter = recorder();
    paint(painter);
    return painter.calls;
  };

  it("stands a raised drawbridge up at its hinge, its chains taut", () => {
    const calls = drawn((painter) => {
      SWITCHED_DECK_ART.raised(painter, span, "w");
    });
    expect(calls.filter(({ name }) => name === "fillRect")).toHaveLength(2);
    expect(calls.filter(({ colour }) => colour === SWITCHED_DECK_LOOK.chain)).toHaveLength(2);
  });

  it("hangs a cut bridge in two frayed halves, and leaves a fallen floor's corners", () => {
    const cut = drawn((painter) => {
      SWITCHED_DECK_ART.cut(painter, span);
    });
    expect(cut.filter(({ colour }) => colour === SWITCHED_DECK_LOOK.fray)).toHaveLength(2);
    const fallen = drawn((painter) => {
      SWITCHED_DECK_ART.fallen(painter, span);
    });
    expect(fallen.filter(({ name }) => name === "fillTriangle")).toHaveLength(4);
  });

  it("cracks a floor once per body, and chips holes in it near its end", () => {
    const cracks = (count: number) =>
      drawn((painter) => {
        SWITCHED_DECK_ART.cracks(painter, span, count, 3);
      });
    const lines = (count: number) =>
      cracks(count).filter(({ colour }) => colour === SWITCHED_DECK_LOOK.crack).length;
    expect(lines(2)).toBe(2 * lines(1));
    expect(cracks(1).filter(({ colour }) => colour === SWITCHED_DECK_LOOK.hole)).toEqual([]);
    expect(cracks(2).filter(({ colour }) => colour === SWITCHED_DECK_LOOK.hole)).toHaveLength(2);
  });
});

describe("the way under an arch (#3312)", () => {
  it("walks a long north–south arch east–west, its south face open its whole width", () => {
    const { walk, openings } = archPassage(rect(960, 690, 80, 520));
    expect(walk).toBe("x");
    expect(openings).toEqual([{ from: { x: 1040, y: 1210 }, to: { x: 960, y: 1210 } }]);
  });

  it("walks a gate arch north–south, through the middle of its south face, as a square one", () => {
    expect(archPassage(rect(1200, 1180, 260, 70))).toEqual({
      walk: "y",
      openings: [{ from: { x: 1395, y: 1250 }, to: { x: 1265, y: 1250 } }],
    });
    expect(archPassage(rect(0, 0, 100, 100)).walk).toBe("y");
  });

  it("lintels a face walked along, where a gate arch's opening is round", () => {
    const shaded = (footprint: ReturnType<typeof rect>): number => {
      if (towerDeck === undefined) throw new Error("no tower");
      const painter = recorder();
      DECK_ART.arch.side(painter, frameOf({ ...towerDeck, look: "arch", footprint }, []));
      return painter.calls.filter(({ name }) => name === "fillTriangle").length;
    };
    // A quad is two triangles; a round top adds one per segment.
    expect(shaded(rect(960, 690, 80, 520))).toBe(2);
    expect(shaded(rect(1200, 1180, 260, 70))).toBeGreaterThan(2);
  });

  it("hides no one under Canyon's arch: all its walkable ground fades the top, inside its footprint", () => {
    const canyon = arenaMap("arena-canyon");
    const arch = canyon?.decks.find(({ id }) => id === "stone-arch");
    if (canyon === undefined || arch === undefined) throw new Error("no Canyon arch");
    expect(FADING_TOP_LOOKS.has(arch.look)).toBe(true);
    const cover = {
      layer: arch.layer,
      outline: shapeOutline(arch.footprint),
      top: elevationOf(arch.layer, canyon.groundLayer),
    };
    const { x, y, width, height } = { x: 960, y: 730, width: 80, height: 450 };
    expect(arch.footprint).toEqual({ kind: "rect", x, y, width, height });
    let samples = 0;
    let walkable = 0;
    for (let px = x + 1; px < x + width; px += 6) {
      for (let py = y + 1; py < y + height; py += 6) {
        samples += 1;
        const position = { x: px, y: py };
        const floor = canyon.groundLayer;
        if (canyon.walls.some((wall) => wall.layer === floor && pointInShape(position, wall))) {
          continue;
        }
        walkable += 1;
        expect(bodyUnder(cover, [{ id: "b", position, layer: floor, radius: 0 }], () => 0)).toBe(
          true,
        );
      }
    }
    // The bed runs under the whole arch: no wall cuts into its walk.
    expect(samples).toBeGreaterThan(1000);
    expect(walkable).toBe(samples);
    // Its south face, where the walk is seen to pass, opens all of x 960–1040.
    const [face] = archPassage(arch.footprint).openings;
    expect(face).toEqual({ from: { x: 1040, y: 1180 }, to: { x: 960, y: 1180 } });
  });
});

describe("deck tops and stairs (#4713)", () => {
  it.each(DECK_LOOKS.map((look) => [look] as const))(
    "bakes a %s deck's top of a material",
    (look) => {
      expect(DECK_MATERIALS).toContain(DECK_TOP[look]);
    },
  );

  it("lays planks across a deck's long side and logs along it", () => {
    expect(deckTile("pier", rect(0, 0, 200, 40))).toBe("plank-turned");
    expect(deckTile("pier", rect(0, 0, 40, 200))).toBe("plank");
    expect(deckTile("bridge-log", rect(0, 0, 200, 40))).toBe("log");
    expect(deckTile("bridge-log", rect(0, 0, 40, 200))).toBe("log-turned");
    expect(deckTile("rooftop", rect(0, 0, 40, 200))).toBe("roof-tile");
  });

  it.each(["platform", "tower", "wall-walk", "arch", "plinth"] as const)(
    "strokes no seams over the baked stone top of a %s deck (#4886)",
    (look) => {
      if (towerDeck === undefined) throw new Error("no tower");
      const deck = { ...towerDeck, look };
      const frame = frameOf(deck, openEdges(STRUCTURE, deck));
      const painter = recorder();
      DECK_ART[look].top(painter, frame);
      expect(painter.calls.filter(({ colour }) => colour === frame.palette.plank)).toEqual([]);
    },
  );

  it("draws a plinth no ring round it: every stroke of its side within its footprint (#4804)", () => {
    if (towerDeck === undefined) throw new Error("no tower");
    const deck = { ...towerDeck, look: "plinth" as const };
    const frame = frameOf(deck, openEdges(STRUCTURE, deck));
    const xs: number[] = [];
    const painter: StructurePainter = {
      ...recorder(),
      lineBetween: (ax, _ay, bx) => xs.push(ax, bx),
      fillRect: (x, _y, width) => xs.push(x, x + width),
      fillTriangle: (ax, _ay, bx, _by, cx) => xs.push(ax, bx, cx),
    };
    DECK_ART.plinth.side(painter, frame);
    // Its courses are drawn; nothing stands out past its base, as the ring did.
    expect(xs.length).toBeGreaterThan(0);
    expect(Math.min(...xs)).toBeGreaterThanOrEqual(TOWER.x - 1);
    expect(Math.max(...xs)).toBeLessThanOrEqual(TOWER.x + TOWER.width + 1);
  });

  const cellar = {
    from: 0,
    to: 1,
    area: rect(100, 100, 40, 60),
    uphill: "n",
    look: "stairs",
    lift: null,
  } as const;

  it("finds a stair from the ground down to the layer under it descending, and no other", () => {
    expect(descendsFromGround(STRUCTURE, cellar)).toBe(true);
    expect(descendsFromGround(STRUCTURE, { ...cellar, from: 1, to: 0 })).toBe(true);
    expect(descendsFromGround(STRUCTURE, { ...cellar, from: 1, to: 2 })).toBe(false);
    expect(descendsFromGround(STRUCTURE, { ...cellar, from: 2, to: 3 })).toBe(false);
  });

  it("draws a stair down as a dark opening, and one up with none", () => {
    const drawn = (ramp: MapStructure["transitions"][number]): number[] => {
      const painter = recorder();
      TRANSITION_ART.stairs(painter, {
        drawing: rampDrawing(STRUCTURE, ramp),
        frame: rampFrame(STRUCTURE, ramp),
        line: 1,
        palette: transitionPalette(
          arenaPalette({ biome: "hall", ascentAct: null }),
          BIOME.hall.transition.stairs,
        ),
        stair: stairLook(STRUCTURE, ramp),
      });
      return painter.calls.map(({ colour }) => colour);
    };
    expect(stairLook(STRUCTURE, cellar).mouth).toEqual({
      left: 100,
      top: 100,
      right: 140,
      bottom: 160,
    });
    expect(drawn(cellar)).toContain(0x07080b);
    if (rampUp === undefined) throw new Error("no ramp");
    const up = { ...rampUp, look: "stairs" } as const;
    expect(stairLook(STRUCTURE, up).mouth).toBeNull();
    expect(drawn(up)).not.toContain(0x07080b);
  });

  it("makes a stair onto a deck of planks wooden, and one onto stone stone", () => {
    if (rampUp === undefined || platformDeck === undefined) throw new Error("no ramp");
    const onto = (look: "pier" | "platform") =>
      stairLook({ ...STRUCTURE, decks: [{ ...platformDeck, look }] }, rampUp).wood;
    expect(onto("pier")).toBe(true);
    expect(onto("platform")).toBe(false);
  });
});

describe("a terrace's lip on the Heroes' Ascent (#4963)", () => {
  const acts = ASCENT_ACTS.flatMap((ascentAct) => BIOMES.map((biome) => ({ biome, ascentAct })));
  it.each(acts)("is lighter than its baked top, over its face: $biome, $ascentAct", (map) => {
    const { edgeTop, side } = deckLookColours(map, "terrace");
    const top = grade(deckTopBody(DECK_TOP.terrace, map.biome, map.ascentAct));
    expect(relativeLuminance(edgeTop)).toBeGreaterThan(relativeLuminance(top));
    expect(relativeLuminance(top)).toBeGreaterThan(relativeLuminance(side));
  });

  it("leaves every look off the Ascent, and every other look on it, as its biome's", () => {
    for (const biome of BIOMES) {
      for (const look of DECK_LOOKS) {
        expect(deckLookColours({ biome, ascentAct: null }, look)).toBe(BIOME[biome].deck[look]);
        if (look !== "terrace") {
          const map = { biome, ascentAct: "heavenly" } as const;
          expect(deckLookColours(map, look)).toBe(materialsOf(map).deck[look]);
        }
      }
    }
  });
});

describe("pavingColoursOf (#4827)", () => {
  const pavingOf = (mapId: string, id: string) => {
    const { structure } = mapStructure(mapId);
    const paving = (structure.paving ?? []).find((each) => each.id === id);
    if (paving === undefined || paving.look === "lava") throw new Error(`no ${id}`);
    return { structure, paving, look: paving.look };
  };

  it("lays paving on the ground in the map's paving colours, as before", () => {
    const { structure, paving } = pavingOf("sandstone-steps", "street");
    expect(paving.layer).toBe(structure.ground);
    expect(pavingColoursOf(structure, paving)).toBe(pavingPalette(structure));
  });

  // Each read as a black pit cut into its deck: its bed was the ground's, shaded.
  it.each([
    ["sandstone-steps", "plaza"],
    ["hollow-deep", "dais-flags"],
    ["cinder-sanctum", "forecourt-flags"],
    ["moss-vale", "furrow-field-west-0"],
  ] as const)("mixes %s's %s from the top of its deck, not the ground", (mapId, id) => {
    const { structure, paving, look } = pavingOf(mapId, id);
    const outline = shapeOutline(paving.area);
    const middle = {
      x: outline.reduce((sum, { x }) => sum + x, 0) / outline.length,
      y: outline.reduce((sum, { y }) => sum + y, 0) / outline.length,
    };
    const deck = structure.decks.find(
      ({ layer, footprint }) => layer === paving.layer && pointInShape(middle, footprint),
    );
    if (deck === undefined) throw new Error(`${id} is on no deck`);
    const top = relativeLuminance(
      grade(deckTopBody(DECK_TOP[deck.look], structure.biome, structure.ascentAct)),
    );
    const { bed, rim, stone } = pavingColoursOf(structure, paving)[look];
    const ground = pavingPalette(structure)[look];
    // Its stones of the deck, its mortar clearly darker, so it reads as paved, not as a film.
    // A dirt track is no mortar: it only feathers into the deck, a shade under it.
    const mortar = look === "dirt" ? top : top * 0.5;
    for (const colour of [bed, rim]) {
      expect(relativeLuminance(colour)).toBeLessThan(mortar);
    }
    expect(relativeLuminance(stone)).toBeGreaterThan(top * 0.4);
    // But never a hole: lighter than the ground's bed, and its stones than the ground's.
    expect(relativeLuminance(bed)).toBeGreaterThan(relativeLuminance(ground.bed));
    expect(relativeLuminance(stone)).toBeGreaterThan(relativeLuminance(ground.stone));
  });
});
