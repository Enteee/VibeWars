/**
 * Map 2.0's elevation components (#4926): what carries a walker from one
 * level to another. A stair is the first; cliff faces, pit rims and
 * bridge sides join it as a map needs them.
 *
 * The stair (research.md element 6) is a flight of treads, each a slab a
 * shade darker toward the foot and lit along its north edge, moss on the
 * lowest two. How a step is told depends on which way the flight climbs.
 * Climbing north, each tread's downhill edge ends in a dark riser the
 * camera sees. Climbing east or west, the risers stand edge-on to the
 * camera, so the step is in the treads' heights instead: the south cheek
 * is a stepped face under a lit lip, and at every step a bed seam, a
 * contact shadow on the lower tread and, where the riser faces the light,
 * a lit edge on the upper one. The PoC lit every edge of every tread,
 * which drew an across flight as a ribbed ramp (#4925's review); this is
 * what replaced it.
 */

import { clip, fill, put, stroke, type Placed } from "../../vector/display-list.js";
import {
  between,
  blobPath,
  boxOfPoints,
  polygonPath,
  polylinePath,
  type Point,
  type Random,
} from "../../vector/path.js";
import type { Stair } from "../composition/map-interpretation.js";
import { defineComponent, LIFE_SIZE, UPRIGHT } from "./component.js";
import { shaded } from "./ground.js";
import { MATERIALS, SHARED, type MaterialId } from "../materials/library.js";
import type { Material } from "../materials/material.js";
import { contactBand, face } from "./structures.js";
import { darker, lighter, SHADE, toned } from "../materials/tones.js";
import { faceTone, facing, levelTone, type EnvLight } from "../lighting/light.js";

/** A tread's four corners as its interpretation lays them: downhill-near, uphill-near, uphill-far, downhill-far. */
type Quad = readonly [Point, Point, Point, Point];

function quad(tread: readonly Point[]): Quad {
  const [a, b, c, d] = tread;
  if (a === undefined || b === undefined || c === undefined || d === undefined) {
    throw new Error("a stair's tread is a quad");
  }
  return [a, b, c, d];
}

/** Whether the flight climbs across the view, east or west. */
const across = (flight: Stair): boolean => flight.uphill === "e" || flight.uphill === "w";

/**
 * The outline of the whole flight: the near edges of its treads foot to
 * head, then the far edges back. Each tread sits at its own height, so
 * across the view the outline steps.
 */
export function flightOutline(treads: readonly (readonly Point[])[]): readonly Point[] {
  const near = treads.flatMap((tread) => {
    const [a, b] = quad(tread);
    return [a, b];
  });
  const far = [...treads].reverse().flatMap((tread) => {
    const [, , c, d] = quad(tread);
    return [c, d];
  });
  return [...near, ...far];
}

/**
 * An across flight's south cheek: a face from each tread's south edge,
 * at that tread's height, down to the lower floor at `floorY`.
 */
export function steppedCheek(
  treads: readonly (readonly Point[])[],
  floorY: number,
): readonly Point[] {
  const crest = treads.flatMap((tread) => {
    const [, , c, d] = quad(tread);
    return [d, c];
  });
  const [first, last] = [crest[0], crest[crest.length - 1]];
  if (first === undefined || last === undefined) {
    return [];
  }
  return [...crest, { x: last.x, y: floorY }, { x: first.x, y: floorY }];
}

/** The lowest two treads carry moss, where the damp collects. */
function moss(inner: Placed[], tread: readonly Point[], random: Random): void {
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

/** A tread's tone: its material's shades dealt in turn, a shade darker toward the foot. */
function treadTone(material: Material, k: number, count: number): number {
  const t = k / Math.max(1, count - 1);
  return darker(material.secondary[k % material.secondary.length] ?? material.base, 0.2 * (1 - t));
}

/** Out of a flight's risers, unit length: they face downhill. */
const RISER_NORMAL: Readonly<Record<Stair["uphill"], Point>> = {
  n: { x: 0, y: 1 },
  e: { x: -1, y: 0 },
  s: { x: 0, y: -1 },
  w: { x: 1, y: 0 },
};

/** How far a flight's risers face the light, −1 to 1. */
const riserFacing = (light: EnvLight, flight: Stair): number => {
  const { x, y } = RISER_NORMAL[flight.uphill];
  return facing(light, x, y);
};

/**
 * Climbing north, the only climb whose risers the camera sees: a riser
 * under each tread's downhill edge, toned by how far it faces the light,
 * drawn before the treads. A south climb's risers face away and are not
 * drawn at all.
 */
function risers(out: Placed[], light: EnvLight, flight: Stair, material: Material): void {
  const tone = toned(material.face, faceTone(material, riserFacing(light, flight)));
  const rise = (flight.high - flight.low) / flight.treads.length;
  flight.treads.forEach((tread, k) => {
    if (k === 0) {
      return;
    }
    const [a, , , d] = quad(tread);
    put(out, fill(polygonPath([a, d, { x: d.x, y: d.y + rise }, { x: a.x, y: a.y + rise }]), tone));
  });
}

/**
 * Climbing east or west: each tread flat, lit along its north edge only;
 * at the step up to the next tread a bed seam and a contact shadow on this
 * tread, deeper the further the riser turns from the light, and a lit
 * downhill edge on the next as far as its riser faces the light.
 */
function treadsAcross(
  out: Placed[],
  light: EnvLight,
  flight: Stair,
  material: Material,
  random: Random,
): void {
  const count = flight.treads.length;
  // Scaled so a riser facing due east or west, half towards the light, gives ±1.
  const lit = riserFacing(light, flight) * Math.SQRT2;
  flight.treads.forEach((tread, k) => {
    const tone = treadTone(material, k, count);
    const [a, b, c, d] = quad(tread);
    const path = polygonPath(tread);
    const inner: Placed[] = [];
    if (k < 2) {
      moss(inner, tread, random);
    }
    // The north edge, lit: a stroke on the edge, half of it inside the clip.
    put(inner, stroke(polylinePath([a, b]), lighter(tone, 0.35), 1.8, 1, false));
    if (k + 1 < count) {
      // The step up: a little shade at the foot of the next riser, then the bed seam.
      put(inner, stroke(polylinePath([b, c]), SHARED.shadow, 5, 0.21 - 0.05 * lit, false));
      put(inner, stroke(polylinePath([b, c]), material.seam, 1.3, 0.65, false));
    }
    if (k > 0 && lit > 0) {
      put(inner, stroke(polylinePath([a, d]), lighter(tone, 0.4), 1.1, 0.45 * lit, false));
    }
    // A tread is laid in stones, their joints staggered tread to tread, so the
    // flight reads as masonry and not as one rib per tread.
    const length = Math.hypot(d.x - a.x, d.y - a.y);
    const stones = Math.max(1, Math.round(length / 42));
    for (let j = 0; j < stones; j += 1) {
      const u = (j + 0.5 + (k % 2) * 0.5 + between(random, -0.12, 0.12)) / stones;
      if (u > 0.08 && u < 0.92) {
        const joint = [
          { x: a.x + (d.x - a.x) * u, y: a.y + (d.y - a.y) * u },
          { x: b.x + (c.x - b.x) * u, y: b.y + (c.y - b.y) * u },
        ];
        put(inner, stroke(polylinePath(joint), material.seam, 1.2, 0.7, false));
      }
    }
    put(out, fill(path, tone));
    put(out, clip(path, inner));
  });
}

/** Climbing north or south: each tread a slab lit north-west and dark south-east, over its riser. */
function treadsAlong(
  out: Placed[],
  light: EnvLight,
  flight: Stair,
  material: Material,
  random: Random,
): void {
  const count = flight.treads.length;
  flight.treads.forEach((tread, k) => {
    const tone = treadTone(material, k, count);
    const inner: Placed[] = [];
    if (k < 2) {
      moss(inner, tread, random);
    }
    shaded(
      out,
      light,
      polygonPath(tread),
      tone,
      lighter(tone, 0.35),
      darker(tone, 0.45),
      1.1,
      inner,
    );
  });
}

/** The lip along an across flight's south cheek: the lightest line on that edge, as on a deck. */
function cheekLip(out: Placed[], flight: Stair, material: Material): void {
  const crest = flight.treads.flatMap((tread) => {
    const [, , c, d] = quad(tread);
    return [
      { x: d.x, y: d.y - 1.2 },
      { x: c.x, y: c.y - 1.2 },
    ];
  });
  put(out, stroke(polylinePath(crest), lighter(material.highlight, 0.15), 2.4, 0.95, false));
}

/** Out of a flight's south cheek. */
const SOUTH: Point = { x: 0, y: 1 };

/** The stair, in draw order: cheek, risers, treads, lip, ink. */
function stair(out: Placed[], light: EnvLight, flight: Stair, random: Random): void {
  const material = MATERIALS[flight.material];
  const showsCheek = flight.side.length > 0;
  if (showsCheek) {
    const cheek = across(flight)
      ? steppedCheek(flight.treads, flight.area.bottom - flight.low)
      : flight.side;
    face(out, light, cheek, SOUTH, material, random, 8);
  }
  if (across(flight)) {
    treadsAcross(out, light, flight, material, random);
    if (showsCheek) {
      cheekLip(out, flight, material);
    }
  } else {
    if (flight.uphill === "n") {
      risers(out, light, flight, material);
    }
    treadsAlong(out, light, flight, material, random);
  }
  put(out, stroke(polygonPath(flightOutline(flight.treads)), SHARED.ink, 0.8, 0.5));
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
  build: (built, flight, _variant, random, light) => {
    stair(built.side, light, flight, random);
  },
});

/** A pit in a floor of `material`: its outline, clockwise. */
export interface PitSpec {
  readonly outline: readonly Point[];
  readonly material: MaterialId;
}

/**
 * A pit's mouth (§8.3): what shows of its floor a level darker than the
 * floor round it, and a contact band inside its rim, deepest under the
 * rim that faces away from the light.
 */
export const pitRim = defineComponent<PitSpec>({
  id: "pit-rim",
  category: "elevation",
  material: null,
  origin: { x: 0, y: 0 },
  dimensions: { width: 0, height: 0 },
  variants: ["pit"],
  rotation: UPRIGHT,
  scale: LIFE_SIZE,
  layers: ["floor"],
  build: (built, { outline, material }, _variant, _random, light) => {
    const hole = polygonPath(outline);
    const inner: Placed[] = [];
    put(inner, fill(hole, SHADE, -levelTone(MATERIALS[material], -1)));
    outline.forEach((from, i) => {
      const to = outline[(i + 1) % outline.length] ?? from;
      const length = Math.hypot(to.x - from.x, to.y - from.y) || 1;
      // Clockwise on screen (y down): inside is on the right of travel.
      contactBand(inner, light, from, to, {
        x: -(to.y - from.y) / length,
        y: (to.x - from.x) / length,
      });
    });
    put(built.floor, clip(hole, inner));
  },
});
