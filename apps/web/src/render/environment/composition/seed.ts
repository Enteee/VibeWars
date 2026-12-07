/**
 * Every random stream Map 2.0 composes a map with (#4929, §12 Phase 4):
 * keyed by the map and its variant's seed, so a map always draws the
 * same, and two maps of one biome draw differently.
 */

import { mapVariant } from "../../texture-pack/map-variant.js";
import { seededRandom, type Random } from "../../vector/path.js";
import type { EnvironmentScene } from "./map-interpretation.js";

/** The stream for `what` on `scene`'s map. */
export function composeRandom(scene: Pick<EnvironmentScene, "mapId">, what: string): Random {
  return seededRandom(`${scene.mapId}:${String(mapVariant(scene.mapId).seed)}:${what}`);
}
