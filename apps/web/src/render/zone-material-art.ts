import type { Vec2 } from "@vibewars/game-core";
import type { Biome } from "@vibewars/game-maps/schema";

import type { MapWater, MapZone, RenderableShape } from "./arena-snapshot.js";
import { shapeOutline } from "./layer-surfaces.js";
import {
  VENT_CORE,
  VENT_HOT,
  ZONE_MATERIAL_REACH,
  type Rgb,
  type ZoneMaterial,
  type ZoneMaterialArt,
} from "./zone-material.js";
import { zoneCentroid } from "./zone-look.js";
import { drawnOutline } from "./zone-painter.js";

/**
 * What a zone's material (#4311) is worked out from, on the page: the
 * ground worker is handed it and bakes it with `zone-material.ts` alone,
 * so none of the renderer comes into the worker.
 */

/** The material each zone kind is painted in: the three without one of their own take the nearest. */
const MATERIAL: Record<MapZone["kind"], ZoneMaterial> = {
  scorched: "scorched",
  molten: "molten",
  "toxic-fog": "toxic-fog",
  mire: "mire",
  "foul-water": "foul-water",
  spring: "spring",
  grove: "grove",
  "tainted-water": "foul-water",
  "draining-spire": "spire",
  vent: "vent",
  "gas-spout": "vent",
  rockfall: "rockfall",
};

/** A gas spout's mouth: its own sickly green. */
const SPOUT_HOT: Rgb = [154, 214, 42];
const SPOUT_CORE: Rgb = [230, 255, 106];

/** `zone`'s material, the `index`th on its map, drawn in `biome`. */
export function zoneMaterialOf(zone: MapZone, index: number, biome: Biome): ZoneMaterialArt {
  const spout = zone.kind === "gas-spout";
  return materialArt(
    MATERIAL[zone.kind],
    shapeOutline(drawnOutline(zone.area)),
    zone.area,
    index,
    biome,
    spout ? SPOUT_HOT : VENT_HOT,
    spout ? SPOUT_CORE : VENT_CORE,
  );
}

/**
 * The bank of `water`, the `index`th on its map, if it has one: a
 * shallow water's edge is foam over wet ground (#4311). Deep water keeps
 * its stone lip, which is the wall it is sunk behind, not a line.
 */
export function shoreMaterialOf(
  water: MapWater,
  index: number,
  biome: Biome,
): ZoneMaterialArt | undefined {
  return water.depth === "shallow"
    ? materialArt("shore", shapeOutline(water.area), water.area, index, biome, VENT_HOT, VENT_CORE)
    : undefined;
}

/** `material` over `outline` in `biome`, drawn from `area`, seeded by its `index` and where it is. */
function materialArt(
  material: ZoneMaterial,
  outline: readonly Vec2[],
  area: RenderableShape,
  index: number,
  biome: Biome,
  hot: Rgb,
  core: Rgb,
): ZoneMaterialArt {
  const xs = outline.map((corner) => corner.x);
  const ys = outline.map((corner) => corner.y);
  const left = Math.min(...xs) - ZONE_MATERIAL_REACH;
  const top = Math.min(...ys) - ZONE_MATERIAL_REACH;
  const centroid = zoneCentroid(area);
  const radius =
    outline.reduce((sum, p) => sum + Math.hypot(p.x - centroid.x, p.y - centroid.y), 0) /
    Math.max(1, outline.length);
  return {
    material,
    biome,
    outline,
    bounds: {
      left,
      top,
      width: Math.max(...xs) + ZONE_MATERIAL_REACH - left,
      height: Math.max(...ys) + ZONE_MATERIAL_REACH - top,
    },
    centroid,
    radius,
    hot,
    core,
    seed: (index + 1) * 7919 + Math.round(centroid.x) * 31 + Math.round(centroid.y),
  };
}
