import { describe, expect, it } from "vitest";

import type { Segment } from "../geometry.js";
import { vec2 } from "../vec2.js";
import { sightOn, wallsByLayer, type LayerWallSources } from "./sight-walls.js";

function wall(x: number): Segment {
  return { a: vec2(x, 0), b: vec2(x, 100) };
}

const GROUND_WALL = wall(10);
const DECK_WALL = wall(20);
const GATE = wall(30);
const BARRIER = wall(40);
const BREAKABLE = wall(50);
const OUTLINE = wall(60);

/** Two layers, the ground being 1 as on Blackwater Ford, each with a wall of its own. */
function sources(overrides: Partial<LayerWallSources> = {}): LayerWallSources {
  return {
    layerWalls: [[DECK_WALL], [GROUND_WALL]],
    ground: 1,
    outlineEdge: [],
    outlineBlocksSight: false,
    gates: [],
    breakables: [],
    ...overrides,
  };
}

describe("wallsByLayer (#4974)", () => {
  it("gives each layer only its own walls", () => {
    expect(wallsByLayer(sources(), true)).toEqual([[DECK_WALL], [GROUND_WALL]]);
  });

  it("puts a closed gate on its layer alone, and drops it once open", () => {
    const closed = { open: false, layer: 0, blocks: "all" as const, segments: [GATE] };
    expect(wallsByLayer(sources({ gates: [closed] }), true)).toEqual([
      [DECK_WALL, GATE],
      [GROUND_WALL],
    ]);
    expect(wallsByLayer(sources({ gates: [{ ...closed, open: true }] }), true)).toEqual([
      [DECK_WALL],
      [GROUND_WALL],
    ]);
  });

  it("stands a gate with no layer on the ground", () => {
    const gate = { open: false, blocks: "all" as const, segments: [GATE] };
    expect(wallsByLayer(sources({ gates: [gate] }), true)[1]).toEqual([GROUND_WALL, GATE]);
  });

  it("lets sight through an energy barrier, never bodies", () => {
    const barrier = {
      open: false,
      layer: 1,
      blocks: "bodies-and-shots" as const,
      segments: [BARRIER],
    };
    expect(wallsByLayer(sources({ gates: [barrier] }), true)[1]).toEqual([GROUND_WALL]);
    expect(wallsByLayer(sources({ gates: [barrier] }), false)[1]).toEqual([GROUND_WALL, BARRIER]);
  });

  it("drops a broken breakable wall", () => {
    const breakable = { health: 10, layer: 1, segments: [BREAKABLE] };
    expect(wallsByLayer(sources({ breakables: [breakable] }), true)[1]).toEqual([
      GROUND_WALL,
      BREAKABLE,
    ]);
    expect(wallsByLayer(sources({ breakables: [{ ...breakable, health: 0 }] }), true)[1]).toEqual([
      GROUND_WALL,
    ]);
  });

  it("puts the outline edge on the ground alone, where it blocks sight", () => {
    const outlined = sources({ outlineEdge: [OUTLINE], outlineBlocksSight: true });
    expect(wallsByLayer(outlined, true)).toEqual([[DECK_WALL], [GROUND_WALL, OUTLINE]]);
    expect(wallsByLayer({ ...outlined, outlineBlocksSight: false }, true)[1]).toEqual([
      GROUND_WALL,
    ]);
  });
});

describe("sightOn (#4974)", () => {
  it("picks the layer's set, or the flat one on a map without it", () => {
    const byLayer = wallsByLayer(sources(), true);
    expect(sightOn(byLayer, 0, [GATE])).toEqual([DECK_WALL]);
    expect(sightOn([], 0, [GATE])).toEqual([GATE]);
  });
});
