import benchFlat from "@vibewars/game-maps/bench/flat-map.json" with { type: "json" };
import benchReference from "@vibewars/game-maps/bench/reference-map.json" with { type: "json" };

/**
 * The maps Map Rendering 2.0 draws in play (#4933): the rollout list, read
 * by the renderer alone. The simulation, the server and the map files
 * never see it. Emptied and removed when the last map moves (#4934).
 */
export const ENV2_MAPS: ReadonlySet<string> = new Set([
  "jungle-ruins",
  "frozen-crossing",
  "arena-long-hall",
  "ember-pits",
  "moss-vale",
  "elonian-plateau",
  "canthan-terraces",
  "sunken-bastion",
  "scarred-earth",
  "barrow-field",
  "shiverpeak-pass",
  "blackwater-ford",
  "mosslit-cairns",
  "sandstone-steps",
  "hollow-deep",
  "arena-crossroads",
  "arena-canyon",
  "cinder-sanctum",
  "broken-tower",
  "elite-zaishen-battle",
  "guild-hall-isle",
  "wardens-gallery",
  "threefold-keep",
  "ashen-courtyard",
  "brazen-causeway",
  "hall-of-heroes-capture",
  "hall-of-heroes-king",
  "hall-of-heroes-relic",
  "training-field",
  "training-hall",
  "training-pillars",
  "training-heights",
  "training-wilds",
  "tutorial-canyon",
  // The render bench's two maps are in its build only (#5205): a player build folds this to
  // nothing and holds no bench id, as the CI step "No bench reference in the player build" checks.
  ...(typeof __VIBEWARS_BENCH_REFERENCE__ !== "undefined" && __VIBEWARS_BENCH_REFERENCE__
    ? [benchReference.id, benchFlat.id]
    : []),
]);

export type MapRenderer = "legacy" | "env2";

/**
 * The renderer a dev or bench page's `?renderer=` forces on every map
 * (#4932, #4933), so `--compare` draws any map both ways.
 */
let forcedRenderer: MapRenderer | undefined;

/** Draws every map loaded from now on with `renderer`, whatever ENV2_MAPS says; `undefined` lets it say. */
export function forceRenderer(renderer: MapRenderer | undefined): void {
  forcedRenderer = renderer;
}

/** Which renderer draws map `mapId` (#4933): the one place it is decided. */
export function rendererOf(mapId: string): MapRenderer {
  return forcedRenderer ?? (ENV2_MAPS.has(mapId) ? "env2" : "legacy");
}
