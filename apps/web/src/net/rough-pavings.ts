import { roughenPolygon } from "@vibewars/game-maps/roughen";
import type { MapData, MapPaving } from "@vibewars/game-maps/schema";

import { shapeOutline } from "../render/layer-surfaces.js";

/**
 * `map`'s pavings, each laid in stones roughened with the study's paving
 * numbers (#4304, `ROUGHEN.paving`): a ragged bed, not a ruled one. Paving
 * is render-only, so this runs when the map loads and is never stored. A
 * paving keeps meeting the pavings it met, and one the roughening cannot
 * fit stays as authored. Lava is a molten zone's ground and keeps its
 * zone's shape.
 */
export function roughPavings(
  map: Pick<MapData, "id" | "width" | "height">,
  pavings: readonly MapPaving[],
): readonly MapPaving[] {
  const outlines = pavings.map((paving) => shapeOutline(paving.area));
  return pavings.map((paving, at) => {
    const outline = outlines[at];
    if (paving.look === "lava" || outline === undefined) {
      return paving;
    }
    const others = outlines.filter((_, k) => k !== at);
    const sameLayer = outlines.filter((_, k) => k !== at && pavings[k]?.layer === paving.layer);
    const rough = roughenPolygon(outline, {
      mapId: map.id,
      elementId: paving.id,
      kind: "paving",
      keepOut: [],
      pinned: others,
      siblings: sameLayer,
      within: { width: map.width, height: map.height },
    });
    return rough === undefined
      ? paving
      : { ...paving, area: { kind: "polygon", points: rough.points } };
  });
}
