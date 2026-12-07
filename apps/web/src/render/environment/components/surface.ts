/**
 * A surface laid in its material (#4927): the drawer its pattern names,
 * so a new material is a row of data and every floor that names it draws.
 * Pavings, and where they meet the floor round them (#4925), are laid
 * this way.
 */

import { clip, fill, put, type Placed } from "../../vector/display-list.js";
import {
  between,
  blobPath,
  boxOfPoints,
  polygonPath,
  slabPoints,
  type Point,
  type Random,
} from "../../vector/path.js";
import { defineComponent, LIFE_SIZE, UPRIGHT, type Component } from "./component.js";
import {
  dirtFloor,
  patchFloor,
  rippleFloor,
  shaded,
  slabFloor,
  wanderingOutline,
} from "./ground.js";
import { fieldstone, timberTop } from "./structures.js";
import { MATERIALS, type MaterialId } from "../materials/library.js";
import type { Material } from "../materials/material.js";
import { darker, lighter, mixTone } from "../materials/tones.js";

/** `material` laid inside `outline`; `missing` takes a slab or two out of a slab floor. */
export function surface(
  out: Placed[],
  outline: readonly Point[],
  material: Material,
  random: Random,
  missing: boolean,
): void {
  switch (material.pattern) {
    case "slabs":
      slabFloor(out, outline, material, random, missing);
      return;
    case "fieldstone": {
      const path = polygonPath(outline);
      put(out, fill(path, material.seam));
      put(out, clip(path, fieldstone(outline, material.base, material.seam, 10, random)));
      return;
    }
    case "logs":
      timberTop(out, outline, material, random);
      return;
    case "trodden":
      dirtFloor(out, outline, material, random);
      return;
    case "patches":
      patchFloor(out, outline, material, random);
      return;
    case "ripples":
      rippleFloor(out, outline, material, random);
      return;
  }
}

/**
 * Where a paving meets the floor round it (research.md rule 4): tongues of
 * the outer material lap over the paving's edge, and loose bits of the
 * paving lie half buried in the outer one, up to 30 units out.
 */
function pavingEdge(
  out: Placed[],
  outline: readonly Point[],
  paving: Material,
  outer: Material,
  random: Random,
): void {
  const edge = wanderingOutline(outline, 22, 4, random);
  edge.forEach((at, i) => {
    if (i % 2 === 1) {
      return;
    }
    put(
      out,
      fill(
        blobPath(at, between(random, 9, 18), between(random, 5, 10), random, 8, 0.45),
        outer.base,
        0.55,
      ),
    );
    if (random() < 0.45) {
      put(
        out,
        fill(
          blobPath(at, between(random, 4, 8), between(random, 3, 5), random, 7, 0.45),
          outer.shadow,
          0.5,
        ),
      );
    }
  });
  const box = boxOfPoints(outline);
  const perimeter = 2 * (box.right - box.left + (box.bottom - box.top));
  for (let i = 0; i < perimeter / 40; i += 1) {
    const from = edge[Math.floor(random() * edge.length)];
    if (from === undefined) {
      continue;
    }
    const centre = { x: (box.left + box.right) / 2, y: (box.top + box.bottom) / 2 };
    const away = Math.hypot(from.x - centre.x, from.y - centre.y) || 1;
    const out_ = between(random, 8, 32);
    const at = {
      x: from.x + ((from.x - centre.x) / away) * out_,
      y: from.y + ((from.y - centre.y) / away) * out_,
    };
    const tone = paving.secondary[2] ?? paving.base;
    const bit = polygonPath(
      slabPoints(at.x, at.y, between(random, 7, 16), between(random, 5, 10), random, 1.2),
    );
    shaded(out, bit, mixTone(tone, outer.base, 0.3), lighter(tone, 0.3), darker(tone, 0.4), 0.9);
    put(out, fill(blobPath({ x: at.x + 6, y: at.y + 5 }, 7, 3.5, random, 7, 0.4), outer.base, 0.4));
  }
}

/** A paved floor: its outline on the floor, and the material it is laid in. */
export interface PavingSpec {
  readonly outline: readonly Point[];
  readonly material: MaterialId;
}

const floorComponent = <Spec>(
  id: string,
  build: (out: Placed[], spec: Spec, random: Random) => void,
): Component<Spec> =>
  defineComponent<Spec>({
    id,
    category: "ground",
    material: null,
    origin: { x: 0, y: 0 },
    dimensions: { width: 0, height: 0 },
    variants: ["laid"],
    rotation: UPRIGHT,
    scale: LIFE_SIZE,
    layers: ["floor"],
    build: (built, spec, _variant, random) => {
      build(built.floor, spec, random);
    },
  });

/** Paving: laid as its material is, a slab or two missing. */
export const paving = floorComponent<PavingSpec>("paving", (out, { outline, material }, random) => {
  surface(out, outline, MATERIALS[material], random, true);
});

/** Where paving meets the floor round it. */
export interface EdgeSpec {
  readonly outline: readonly Point[];
  readonly inner: MaterialId;
  readonly outer: MaterialId;
}

export const pavingBorder = floorComponent<EdgeSpec>(
  "paving-edge",
  (out, { outline, inner, outer }, random) => {
    pavingEdge(out, outline, MATERIALS[inner], MATERIALS[outer], random);
  },
);
