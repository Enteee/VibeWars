/** Every arena's file, loaded before the test file that imports this runs (#5798). */
import type { MapData } from "@vibewars/game-maps/schema";

import { ARENA_CARDS, loadArenaMap } from "./maps.js";

/** The arenas' maps, in `ARENA_CARDS`' order. */
export const ARENA_MAPS: readonly MapData[] = await Promise.all(
  ARENA_CARDS.map((card) => loadArenaMap(card.id)),
);
