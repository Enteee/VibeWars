/**
 * Map 2.0's lava streams (#5211): a paving that looks like `lava` keeps
 * its `lava-crust` banks on the floor, and this draws the molten sheet
 * inside them in its layer's glow plane, so it reads in the dark the
 * way a glow pool does. Static: nothing moves.
 */

import { clip, fill, put, stroke, type Placed } from "../../vector/display-list.js";
import {
  between,
  blobPath,
  insidePolygon,
  joinPaths,
  pathBox,
  smoothPath,
  type Point,
  type Random,
} from "../../vector/path.js";
import { LAVA_STREAM, MATERIALS } from "../materials/library.js";
import { mixTone } from "../materials/tones.js";
import { defineComponent, LIFE_SIZE, UPRIGHT } from "./component.js";
import type { PavingSpec } from "./surface.js";
import { insetOutline } from "./water.js";

/** How far in from the bank the sheet starts: the band of cooled crust between stays on the floor. */
const BANK = 6;
/** How the sheet steps from the crust's seam to its heart, from the bank in, each 4 units further. */
const SHEET_STEPS = [0.45, 0.75, 1] as const;
/** A crust cell's usual reach from its centre: each is half to twice it. */
const CELL = 6;
/** How far a drawn-out cell is stretched along the run, and thinned across it. */
const DRAWN_OUT = 1.5;
/** The furthest any crust cell reaches from its centre. */
const CELL_REACH = 2 * CELL * DRAWN_OUT;

/** `outline` with `holes` cut out, each moved `by`: the outline in, the holes out. */
function sheetPath(outline: readonly Point[], holes: readonly (readonly Point[])[], by: number) {
  return joinPaths([
    smoothPath(insetOutline(outline, by), true),
    ...holes.map((hole) => smoothPath(insetOutline(hole, -by), true)),
  ]);
}

/** Draws the molten sheet inside a lava paving's banks, then a net of crust cells on it. */
function moltenSheet(out: Placed[], { outline, holes }: PavingSpec, random: Random): void {
  const sheet: Placed[] = [];
  SHEET_STEPS.forEach((step, k) => {
    put(
      sheet,
      fill(
        sheetPath(outline, holes, BANK + k * 4),
        mixTone(MATERIALS["lava-crust"].seam, LAVA_STREAM.heart, step),
        1,
        "evenodd",
      ),
    );
  });
  // A hole grown past the bank would fill outside it, evenodd: the bank bounds the sheet.
  put(out, clip(smoothPath(insetOutline(outline, BANK), true), sheet));
  const inside = insetOutline(outline, BANK);
  // A cell keeps its whole width off a hole: the clip is the outline alone.
  const kept = holes.map((hole) => insetOutline(hole, -(BANK + CELL_REACH)));
  const surface = smoothPath(inside, true);
  const box = pathBox(surface);
  const cells: Placed[] = [];
  // Bank to bank, about half to two thirds covered: the heart is the net of cracks between, a bright edge on some.
  for (let y = box.top; y < box.bottom; y += 10) {
    for (let x = box.left; x < box.right; x += 16) {
      const centre = { x: x + between(random, 0, 6), y: y + between(random, 0, 4) };
      if (!insidePolygon(centre, inside) || kept.some((hole) => insidePolygon(centre, hole))) {
        continue;
      }
      // Mostly small, a few twice the usual, one in five drawn out along the run.
      const reach = CELL * (0.5 + 1.5 * random() ** 2);
      const drawn = random() < 0.2 ? DRAWN_OUT : 1;
      const cell = blobPath(
        centre,
        reach * drawn,
        (reach * between(random, 0.6, 0.85)) / drawn,
        random,
        6,
        0.35,
      );
      put(cells, fill(cell, LAVA_STREAM.cell, between(random, 0.8, 0.92)));
      if (random() < 0.5) {
        put(cells, stroke(cell, LAVA_STREAM.crack, between(random, 0.8, 1.2), 0.7));
      }
    }
  }
  put(out, clip(surface, cells));
}

/** A lava paving's molten sheet (#5211), drawn in its layer's glow plane over the banks `paving` draws. */
export const lavaStream = defineComponent<PavingSpec>({
  id: "lava-stream",
  category: "water",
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
