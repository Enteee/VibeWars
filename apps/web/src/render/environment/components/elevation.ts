/** Which way a north climb's risers and a stair's south cheek look. */
const SOUTH = { x: 0, y: 1 };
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
import { MATERIALS, SHARED } from "../materials/library.js";
import type { Material } from "../materials/material.js";
import { face } from "./structures.js";
import { darker, lighter } from "../materials/tones.js";
import { awayFromLight, facedTone, facing, type EnvLight } from "../lighting/light.js";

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

/** The lowest two treads carry moss, where the damp collects, on a stone that takes moss. */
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

/**
 * Climbing north, the only climb whose risers the camera sees: a dark
 * riser under each tread's downhill edge, drawn before the treads. A
 * south climb's risers face away and are not drawn at all.
 */
function risers(out: Placed[], flight: Stair, material: Material, light: EnvLight): void {
  const rise = (flight.high - flight.low) / flight.treads.length;
  const tone = facedTone(material.face, material, facing(light, SOUTH.x, SOUTH.y));
  flight.treads.forEach((tread, k) => {
    if (k === 0) {
      return;
    }
    const [a, , , d] = quad(tread);
    put(out, fill(polygonPath([a, d, { x: d.x, y: d.y + rise }, { x: a.x, y: a.y + rise }]), tone));
  });
}

/**
 * Climbing east or west: each tread flat, lit along its north edge as far
 * as that faces the light; at the step up to the next tread a bed seam and
 * a contact shadow on this tread, lighter the more the riser faces the
 * light, and a lit downhill edge on the next when it does.
 */
function treadsAcross(
  out: Placed[],
  flight: Stair,
  material: Material,
  random: Random,
  light: EnvLight,
): void {
  const count = flight.treads.length;
  // A riser looks downhill.
  const riser = facing(light, flight.uphill === "e" ? -1 : 1, 0);
  const north = Math.max(0, facing(light, 0, -1)) / Math.SQRT1_2;
  flight.treads.forEach((tread, k) => {
    const tone = treadTone(material, k, count);
    const [a, b, c, d] = quad(tread);
    const path = polygonPath(tread);
    const inner: Placed[] = [];
    if (k < 2 && material.wear.moss > 0) {
      moss(inner, tread, random);
    }
    // The north edge, lit: a stroke on the edge, half of it inside the clip.
    put(inner, stroke(polylinePath([a, b]), lighter(tone, 0.35), 1.8, north, false));
    if (k + 1 < count) {
      // The step up: a little shade at the foot of the next riser, then the bed seam.
      put(inner, stroke(polylinePath([b, c]), SHARED.shadow, 5, 0.21 - 0.07 * riser, false));
      put(inner, stroke(polylinePath([b, c]), material.seam, 1.3, 0.65, false));
    }
    if (k > 0 && riser > 0) {
      put(inner, stroke(polylinePath([a, d]), lighter(tone, 0.4), 1.1, 0.64 * riser, false));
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

/** Climbing north or south: each tread a slab lit towards the light and dark away from it, over its riser. */
function treadsAlong(
  out: Placed[],
  flight: Stair,
  material: Material,
  random: Random,
  light: EnvLight,
): void {
  const count = flight.treads.length;
  flight.treads.forEach((tread, k) => {
    const tone = treadTone(material, k, count);
    const inner: Placed[] = [];
    if (k < 2 && material.wear.moss > 0) {
      moss(inner, tread, random);
    }
    shaded(
      out,
      polygonPath(tread),
      tone,
      lighter(tone, 0.35),
      darker(tone, 0.45),
      1.1,
      light,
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

/** The stair, in draw order: cheek, risers, treads, lip, ink. */
function stair(out: Placed[], flight: Stair, random: Random, light: EnvLight): void {
  const material = MATERIALS[flight.material];
  const showsCheek = flight.side.length > 0;
  if (showsCheek) {
    const cheek = across(flight)
      ? steppedCheek(flight.treads, flight.area.bottom - flight.low)
      : flight.side;
    face(out, cheek, SOUTH, material, random, 8, light);
  }
  if (across(flight)) {
    treadsAcross(out, flight, material, random, light);
    if (showsCheek) {
      cheekLip(out, flight, material);
    }
  } else {
    if (flight.uphill === "n") {
      risers(out, flight, material, light);
    }
    treadsAlong(out, flight, material, random, light);
  }
  put(out, stroke(polygonPath(flightOutline(flight.treads)), SHARED.ink, 0.8, 0.5));
}

/** Where a ladder's rails run, as shares of the climb's width from its near edge (legacy's LADDER_RAIL). */
const RAILS = [0.1, 0.9] as const;
const RAIL_WIDTH = 3.2;
const RUNG_WIDTH = 2.6;

/** The point `u` of the way from `a` to `b`. */
const between2 = (a: Point, b: Point, u: number): Point => ({
  x: a.x + (b.x - a.x) * u,
  y: a.y + (b.y - a.y) * u,
});

/** `points` shifted by `dx`, `dy`. */
const shifted = (points: readonly Point[], dx: number, dy: number): Point[] =>
  points.map((p) => ({ x: p.x + dx, y: p.y + dy }));

/**
 * A ladder (#5051): two timber rails from the foot of the climb to its
 * head, lifted with it, and a rung at each tread's downhill edge between
 * them, every piece with its shadow on the ground under it and its lit
 * upper edge. The ground shows between the rungs, which is what makes it
 * a ladder and not a narrow stair: it has no treads, risers or cheek.
 */
function ladder(out: Placed[], flight: Stair, light: EnvLight): void {
  const material = MATERIALS[flight.material];
  const count = flight.treads.length;
  const [first, last] = [flight.treads[0], flight.treads[count - 1]];
  if (first === undefined || last === undefined) {
    return;
  }
  // A tread is flat at its upper edge's height: tread 0's downhill edge sits one step above the foot.
  const step = (flight.high - flight.low) / count;
  const [a0, , , d0] = quad(first);
  const [, b1, c1] = quad(last);
  const shadow = awayFromLight(light, 2.5 * light.shadowPerHeight + 1.5);
  const rails = RAILS.map((u) => {
    const foot = between2(a0, d0, u);
    return [{ x: foot.x, y: foot.y + step }, between2(b1, c1, u)];
  });
  const rungs = flight.treads.map((tread) => {
    const [a, , , d] = quad(tread);
    return [between2(a, d, RAILS[0]), between2(a, d, RAILS[1])];
  });
  for (const piece of [...rungs, ...rails]) {
    put(out, stroke(polylinePath(shifted(piece, shadow.dx, shadow.dy)), SHARED.shadow, 4, 0.3));
  }
  rungs.forEach((rung, k) => {
    const tone = material.secondary[k % material.secondary.length] ?? material.base;
    put(out, stroke(polylinePath(rung), SHARED.ink, RUNG_WIDTH + 1.2, 0.7));
    put(out, stroke(polylinePath(rung), tone, RUNG_WIDTH));
    put(out, stroke(polylinePath(shifted(rung, 0, -0.8)), lighter(tone, 0.35), 0.8, 0.8), "detail");
  });
  for (const rail of rails) {
    put(out, stroke(polylinePath(rail), SHARED.ink, RAIL_WIDTH + 1.4, 0.75));
    put(out, stroke(polylinePath(rail), darker(material.base, 0.1), RAIL_WIDTH));
    put(
      out,
      stroke(polylinePath(shifted(rail, 0, -1)), lighter(material.base, 0.35), 0.9, 0.85),
      "detail",
    );
  }
}

export const stairs = defineComponent<Stair>({
  id: "stairs",
  category: "elevation",
  material: null,
  origin: { x: 0, y: 0 },
  dimensions: { width: 0, height: 0 },
  variants: ["stairs", "ladder"],
  rotation: UPRIGHT,
  scale: LIFE_SIZE,
  layers: ["side"],
  build: (built, flight, variant, random, light) => {
    if (variant === "ladder") {
      ladder(built.side, flight, light);
    } else {
      stair(built.side, flight, random, light);
    }
  },
});
