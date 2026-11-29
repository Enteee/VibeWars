import { describe, expect, it } from "vitest";

import type { Segment } from "../geometry.js";
import { HARMFUL_ZONE_COST, type NavGate, type NavLayer, type NavZone } from "../pathing.js";
import { vec2 } from "../vec2.js";
import { body, BOUNDS, DT, RULESET } from "./bot/rules/test-support.js";
import type { GateField } from "./gates.js";
import { sharedLayeredNavGraph } from "./nav-cache.js";
import { MatchSimulation, type MatchLayers, type ParticipantSpec } from "./simulation.js";

const LAYERS: MatchLayers = {
  count: 1,
  ground: 0,
  pits: [],
  walls: [[]],
  decks: [],
  transitions: [],
  outline: undefined,
  deepWater: [[]],
  shallowWater: [[]],
  dropOffs: [],
};
const NAV_LAYERS: readonly NavLayer[] = [{ walls: [], water: [], walkable: [], open: [] }];

/** A wall right across the map, x = 396 to 404. */
const CORNERS = [vec2(396, -10), vec2(404, -10), vec2(404, 810), vec2(396, 810)];
const SEGMENTS: readonly Segment[] = CORNERS.map((a, at) => ({
  a,
  b: CORNERS[(at + 1) % CORNERS.length] ?? a,
}));
const GATES: readonly NavGate[] = [{ layer: 0, segments: SEGMENTS }];
const ZONE: NavZone = {
  layer: 0,
  polygon: [vec2(100, 100), vec2(200, 100), vec2(200, 200), vec2(100, 200)],
  cost: HARMFUL_ZONE_COST,
};
const RADIUS = RULESET.collision.playerRadius;

function shared(
  layers: MatchLayers | undefined,
  gates = GATES,
  clearance = RADIUS,
  zones: readonly NavZone[] = [ZONE],
): ReturnType<typeof sharedLayeredNavGraph> {
  return sharedLayeredNavGraph(layers, NAV_LAYERS, gates, BOUNDS, clearance, zones);
}

describe("sharedLayeredNavGraph (#4403)", () => {
  it("builds once for the same layers and inputs", () => {
    const layers = { ...LAYERS };
    expect(shared(layers)).toBe(shared(layers));
    expect(shared(layers, [...GATES], RADIUS, [ZONE])).toBe(shared(layers));
  });

  it("builds again for a changed gate, clearance or zone cost", () => {
    const layers = { ...LAYERS };
    const first = shared(layers);
    const moved = SEGMENTS.map(({ a, b }) => ({ a: vec2(a.x + 1, a.y), b: vec2(b.x + 1, b.y) }));
    expect(shared(layers, [{ layer: 0, segments: moved }])).not.toBe(first);
    expect(shared(layers, GATES, RADIUS + 1)).not.toBe(first);
    expect(shared(layers, GATES, RADIUS, [{ ...ZONE, cost: 2 }])).not.toBe(first);
    expect(shared({ ...LAYERS })).not.toBe(first);
  });

  it("never keeps the graphs of a match without layers", () => {
    expect(shared(undefined)).not.toBe(shared(undefined));
  });
});

describe("two matches on one map's layers (#4403)", () => {
  const field: GateField = {
    segments: SEGMENTS,
    opener: { kind: "plate", plate: vec2(100, 400), team: null },
    blocks: "all",
  };
  const left = vec2(300, 400);
  const right = vec2(500, 400);
  const foe = body("foe", 1, vec2(1500, 700));
  const arena = (participants: readonly ParticipantSpec[]): MatchSimulation =>
    new MatchSimulation({
      seed: "nav-cache",
      ruleset: RULESET,
      bounds: BOUNDS,
      walls: [],
      layers: LAYERS,
      participants,
      gates: [field],
    });

  it("keeps each match's gate its own: open in one, shut in the other", () => {
    const shut = arena([body("walker", 0, left), foe]);
    const held = arena([body("holder", 0, vec2(100, 400)), body("walker", 0, left), foe]);
    held.step(DT);
    shut.step(DT);
    expect(held.gates[0]?.open).toBe(true);
    expect(shut.gates[0]?.open).toBe(false);
    held.walkTo("walker", right);
    shut.walkTo("walker", right);
    for (let t = 0; t < 3; t += DT) {
      held.step(DT);
      shut.step(DT);
    }
    expect(held.get("walker")?.position.x).toBeGreaterThan(450);
    expect(shut.get("walker")?.position.x).toBeLessThan(396);
  });
});
