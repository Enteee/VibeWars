import {
  buildLayeredNavGraph,
  type GatedNavGraph,
  type NavGate,
  type NavGraph,
  type NavLayer,
  type NavZone,
} from "../pathing.js";
import type { MatchLayers } from "./simulation.js";

/**
 * The static gated nav graphs, built once per map and inputs (#4403), so a
 * match start does not stall every other room in the process. A graph
 * holds every gate, breakable, deck and lift as a possible blocker and
 * nothing of one match's state: each sim reads it through its own
 * open/closed mask (`navGraphFor`), and nobody writes to it.
 *
 * Keyed on `layers` itself, which `matchLayers` hands out once per map,
 * then on a fingerprint of every other input, so two sims on the same
 * layers with different gates, clearance or zones never share one.
 */
const GRAPHS = new WeakMap<MatchLayers, Map<string, readonly GatedNavGraph[]>>();

/**
 * `buildLayeredNavGraph(navLayers, gates, bounds, clearance, zones)`, or
 * the graphs an earlier call with the same inputs built. `navLayers` is
 * read from `layers` alone, so it is not part of the key. Without
 * `layers` (a wall-only test arena) it builds every time.
 */
export function sharedLayeredNavGraph(
  layers: MatchLayers | undefined,
  navLayers: readonly NavLayer[],
  gates: readonly NavGate[],
  bounds: NavGraph["bounds"],
  clearance: number,
  zones: readonly NavZone[],
): readonly GatedNavGraph[] {
  if (layers === undefined) {
    return buildLayeredNavGraph(navLayers, gates, bounds, clearance, zones);
  }
  let built = GRAPHS.get(layers);
  if (built === undefined) {
    built = new Map();
    GRAPHS.set(layers, built);
  }
  const key = JSON.stringify([gates, bounds, clearance, zones]);
  let graphs = built.get(key);
  if (graphs === undefined) {
    graphs = buildLayeredNavGraph(navLayers, gates, bounds, clearance, zones);
    built.set(key, graphs);
  }
  return graphs;
}
