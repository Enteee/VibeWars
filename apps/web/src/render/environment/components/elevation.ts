/**
 * Map 2.0's elevation components (#4926): what carries a walker from one
 * level to another. A stair is the first; cliff faces, pit rims and
 * bridge sides join it as a map needs them.
 */

import { put, stroke, fill, type Placed } from "../../vector/display-list.js";
import { between, blobPath, boxOfPoints, polygonPath, type Random } from "../../vector/path.js";
import type { Stair } from "../composition/map-interpretation.js";
import { shaded } from "./ground.js";
import { MATERIALS, SHARED } from "./materials.js";
import { defineComponent, LIFE_SIZE, UPRIGHT } from "./component.js";
import { face } from "./structures.js";
import { darker, lighter } from "./tones.js";

/**
 * A stair (research.md element 6): its south side when it shows, a dark
 * riser under each tread's downhill edge, then the treads, each a slab
 * lit along its north-west edges, a shade darker toward the foot, moss on
 * the lowest.
 */
function stair(out: Placed[], flight: Stair, random: Random): void {
  const material = MATERIALS[flight.material];
  if (flight.side.length > 0) {
    face(out, flight.side, material, random, 8);
  }
  const rise = (flight.high - flight.low) / flight.treads.length;
  flight.treads.forEach((tread, k) => {
    if (k === 0) {
      return;
    }
    const [a, b] = [tread[0], tread[3]];
    if (a !== undefined && b !== undefined) {
      put(
        out,
        fill(
          polygonPath([a, b, { x: b.x, y: b.y + rise }, { x: a.x, y: a.y + rise }]),
          darker(material.face, 0.35),
        ),
      );
    }
  });
  flight.treads.forEach((tread, k) => {
    const t = k / Math.max(1, flight.treads.length - 1);
    const tone = darker(
      material.shades[k % material.shades.length] ?? material.base,
      0.2 * (1 - t),
    );
    const path = polygonPath(tread);
    const inner: Placed[] = [];
    if (k < 2) {
      const box = boxOfPoints(tread);
      put(
        inner,
        fill(
          blobPath(
            { x: box.left + random() * (box.right - box.left), y: (box.top + box.bottom) / 2 },
            between(random, 6, 12),
            3,
            random,
            7,
            0.4,
          ),
          SHARED.moss,
          0.6,
        ),
      );
    }
    shaded(out, path, tone, lighter(tone, 0.35), darker(tone, 0.45), 1.1, inner);
  });
  if (flight.uphill === "e" || flight.uphill === "w") {
    // Across the view, the treads' box is wider than the slope: no ink round it.
    return;
  }
  const box = boxOfPoints(flight.treads.flat());
  put(
    out,
    stroke(
      polygonPath([
        { x: box.left, y: box.top },
        { x: box.right, y: box.top },
        { x: box.right, y: box.bottom },
        { x: box.left, y: box.bottom },
      ]),
      SHARED.ink,
      0.8,
      0.5,
    ),
  );
}

export const stairs = defineComponent<Stair>({
  id: "stairs",
  category: "elevation",
  material: null,
  origin: { x: 0, y: 0 },
  dimensions: { width: 0, height: 0 },
  variants: ["stairs"],
  rotation: UPRIGHT,
  scale: LIFE_SIZE,
  layers: ["side"],
  build: (built, flight, _variant, random) => {
    stair(built.side, flight, random);
  },
});
