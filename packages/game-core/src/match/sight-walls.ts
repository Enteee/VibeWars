import type { Segment } from "../geometry.js";
import { indexSegments } from "../segment-grid.js";
import { standing, type Breakable } from "./breakables.js";
import type { Gate } from "./gates.js";

/**
 * What stands on each layer of a match (#3031, #4974): the host's walls
 * and the skill bar's sight hint both build from this, so they agree.
 */
export interface LayerWallSources {
  /** Each layer's walls, as `MatchLayers.walls`, without any gate's. */
  readonly layerWalls: readonly (readonly Segment[])[];
  readonly ground: number;
  /** The ground's outline as segments (#3066); `[]` for the whole rectangle. */
  readonly outlineEdge: readonly Segment[];
  readonly outlineBlocksSight: boolean;
  readonly gates: readonly Pick<Gate, "open" | "layer" | "blocks" | "segments">[];
  readonly breakables: readonly Pick<Breakable, "health" | "layer" | "segments">[];
}

/**
 * Each layer's walls with the gates and breakables as they stand now, for
 * `sight` without the closed energy barriers, which the eye passes; with
 * the outline edge on the ground where it blocks sight. `[]` on a map of
 * one layer.
 */
export function wallsByLayer(
  sources: LayerWallSources,
  sight: boolean,
): readonly (readonly Segment[])[] {
  const { layerWalls, ground, outlineEdge, outlineBlocksSight, gates, breakables } = sources;
  return layerWalls.map((walls, layer) =>
    indexSegments([
      ...walls,
      ...(layer === ground && outlineBlocksSight ? outlineEdge : []),
      ...gates
        .filter(
          (gate) =>
            !gate.open &&
            (gate.layer ?? ground) === layer &&
            !(sight && gate.blocks === "bodies-and-shots"),
        )
        .flatMap((gate) => gate.segments),
      ...breakables
        .filter((breakable) => standing(breakable) && breakable.layer === layer)
        .flatMap((breakable) => breakable.segments),
    ]),
  );
}

/** `layer`'s set of `byLayer`, or `flat` on a map of one layer. */
export function sightOn(
  byLayer: readonly (readonly Segment[])[],
  layer: number,
  flat: readonly Segment[],
): readonly Segment[] {
  return byLayer[layer] ?? flat;
}
