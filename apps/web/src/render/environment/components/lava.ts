/**
 * A lava stream's molten sheet (#5211): what a paving whose look is
 * `lava` glows with, drawn in its layer's glow plane over the
 * `lava-crust` banks the paving lays.
 */

import { clip, fill, put, stroke, type Placed } from "../../vector/display-list.js";
import {
  between,
  blobPath,
  insidePolygon,
  pathBox,
  smoothPath,
  type Random,
} from "../../vector/path.js";
import { LAVA_STREAM } from "../materials/library.js";
import { defineComponent, LIFE_SIZE, UPRIGHT } from "./component.js";
import { cutOut, type PavingSpec } from "./surface.js";
import { insetOutline } from "./water.js";

/** How far in from the paving's edge the sheet starts: the band outside it stays crust, the bank. */
const SHEET_INSET = 7;
/** How far in each of the sheet's steps starts past the one before, from the rim to the heart. */
const SHEET_STEP = 3;

/**
 * Draws a stream's sheet: opaque steps from a dull rim to the heart, so
 * tiles meet without a seam, under a net of cooling crust cells whose
 * seams glow. Static: nothing moves.
 */
function moltenSheet(out: Placed[], { outline, holes }: PavingSpec, random: Random): void {
  const laid: Placed[] = [];
  LAVA_STREAM.sheet.forEach((tone, k) => {
    put(laid, fill(smoothPath(insetOutline(outline, SHEET_INSET + k * SHEET_STEP), true), tone));
  });
  const inside = insetOutline(outline, SHEET_INSET + SHEET_STEP);
  const surface = smoothPath(inside, true);
  const box = pathBox(surface);
  const cells: Placed[] = [];
  // Packed so the cells nearly touch: what shows between them is the heart, a crack.
  for (let y = box.top; y < box.bottom; y += 14) {
    for (let x = box.left; x < box.right; x += 22) {
      const centre = { x: x + between(random, 0, 6), y: y + between(random, 0, 4) };
      if (!insidePolygon(centre, inside)) {
        continue;
      }
      const cell = blobPath(centre, between(random, 10, 13), between(random, 6, 8), random, 7, 0.3);
      put(cells, fill(cell, LAVA_STREAM.crust, between(random, 0.7, 0.9)));
      put(cells, stroke(cell, LAVA_STREAM.crack, between(random, 0.8, 1.2), 0.55));
    }
  }
  put(laid, clip(surface, cells));
  if (holes.length === 0) {
    out.push(...laid);
    return;
  }
  cutOut(out, laid, holes);
}

/** A lava stream's self-lit sheet, drawn in its layer's glow plane inside the crust the paving lays. */
export const lavaStream = defineComponent<PavingSpec>({
  id: "lava-stream",
  category: "ground",
  material: null,
  origin: { x: 0, y: 0 },
  dimensions: { width: 0, height: 0 },
  variants: ["still"],
  rotation: UPRIGHT,
  scale: LIFE_SIZE,
  layers: ["floor"],
  build: (built, spec, _variant, random) => {
    moltenSheet(built.floor, spec, random);
  },
});
