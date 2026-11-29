import type { MapLook } from "../arena-palette.js";
import type { MapZone } from "../arena-snapshot.js";
import { zoneMaterialOf } from "../zone-material-art.js";
import type { GroundRequest } from "./ground-bake.js";

/*
 * Apart from `ground-bake.ts`, which the worker runs: working out a
 * zone's material takes the renderer's shapes, and they stay on the page.
 */

/** The ground of map `mapId`, drawn in `look` with its zones over an arena of `size`. */
export function groundRequest(
  mapId: string,
  look: MapLook & { readonly zones: readonly MapZone[] },
  size: { readonly width: number; readonly height: number },
): GroundRequest {
  return {
    mapId,
    biome: look.biome,
    ascentAct: look.ascentAct,
    width: size.width,
    height: size.height,
    zones: look.zones.map(zoneMaterialOf),
  };
}
