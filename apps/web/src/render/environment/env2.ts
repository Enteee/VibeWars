/**
 * Map Rendering 2.0 as the arena scene asks for it (#4925): its layer and
 * which legacy art it replaces. The arena scene names env2 by type alone
 * and imports this module on demand, for a map in ENV2_MAPS (#4933), so
 * env2's code is a chunk of its own that a legacy map never loads.
 */
import type Phaser from "phaser";

import type { Box } from "../vector/path.js";
import { composing } from "./composition/compose.js";
import { BAKE_BUDGET_MS, EnvironmentLayer, type GroundCover } from "./environment-layer.js";
import { fileMap } from "../../net/maps.js";
import { NoMaterialYet } from "./materials/biomes.js";
import {
  drawsStair,
  drawsWall,
  ENV2_DECOR,
  interpretMap,
  type EnvironmentScene,
} from "./composition/map-interpretation.js";

export interface Environment2 {
  /** The layer that draws the scene over `world`, and its ground again over each of `covers`, made on the first frame. */
  readonly layer: (
    scene: Phaser.Scene,
    world: Box,
    covers: readonly GroundCover[],
  ) => EnvironmentLayer;
  readonly drawsStair: typeof drawsStair;
  readonly drawsWall: typeof drawsWall;
  /** The decor kinds env2 draws itself. */
  readonly decor: ReadonlySet<string>;
}

/** env2 for `scene`, each frame composing or baking its tiles for at most `budget` ms. */
export function environment2(scene: EnvironmentScene, budget = BAKE_BUDGET_MS): Environment2 {
  return {
    layer: (phaser, world, covers) =>
      new EnvironmentLayer(phaser, composing(scene), world, covers, budget),
    drawsStair,
    drawsWall,
    decor: ENV2_DECOR,
  };
}

/**
 * Map `mapId`'s env2, for a page that draws every map with it (#4932);
 * none for an unknown map, or one env2 has no material for yet, which the
 * legacy renderer draws.
 */
export function mapEnvironment2(mapId: string): Environment2 | undefined {
  const file = fileMap(mapId);
  if (file === undefined) {
    return undefined;
  }
  try {
    return environment2(interpretMap(file));
  } catch (error) {
    if (error instanceof NoMaterialYet) {
      return undefined;
    }
    throw error;
  }
}
