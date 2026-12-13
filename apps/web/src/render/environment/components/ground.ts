/**
 * Map 2.0's floor components (#4925): the ground's bed, slab floors,
 * packed dirt, and where one material meets another. Each is #4924's
 * study (docs/art/map-2/research.md, elements 1 and 2) given gameplay
 * geometry: large forms first, edges authored, light telling height,
 * materials lapping rather than abutting.
 */

import { clip, fill, placed, put, stroke, type Placed } from "../../vector/display-list.js";
import {
  between,
  blobPath,
  boxOfPoints,
  distanceToOutline,
  ellipsePath,
  insidePolygon,
  polygonPath,
  path,
  polylinePath,
  signedArea,
  slabPoints,
  translatePath,
  type Box,
  type Path,
  type Point,
  type Random,
} from "../../vector/path.js";
import { crack, pebble } from "./details.js";
import { SHARED } from "../materials/library.js";
import type { Material } from "../materials/material.js";
import { darker, lighter, mixTone } from "../materials/tones.js";
import { awayFromLight, contactShadowOffset, facing, type EnvLight } from "../lighting/light.js";

/**
 * A raised plane's edge light (research.md rule 3): the shape, then inside
 * it a copy of its outline pushed away from `light` drawn lit, so its
 * edge facing the light lights up, and one pushed towards it drawn dark.
 */
export function shaded(
  out: Placed[],
  path: Path,
  tone: number,
  lit: number,
  dark: number,
  width: number,
  light: EnvLight,
  inner: readonly Placed[] = [],
): void {
  const { dx, dy } = awayFromLight(light, width * Math.SQRT2);
  put(out, fill(path, tone));
  put(
    out,
    clip(path, [
      ...inner,
      placed(stroke(translatePath(path, dx, dy), lit, width * 2, 1, false)),
      placed(stroke(translatePath(path, -dx, -dy), dark, width * 2, 1, false)),
    ]),
  );
}

/**
 * The darkening along a foot from `a` to `b` on the floor in front of it,
 * whose outward normal is `normal` (§8.3 contact shadows): a soft band
 * `reach` deep, deeper and darker the further the face turns from `light`,
 * leaning the way every contact shadow falls.
 */
export function footShade(
  out: Placed[],
  a: Point,
  b: Point,
  normal: Point,
  light: EnvLight,
  reach: number,
): void {
  const away = Math.max(0, -facing(light, normal.x, normal.y));
  const lean = contactShadowOffset(light, reach);
  const depth = reach * (1 + away);
  const band = (k: number): Path => {
    const [dx, dy] = [(normal.x * depth + lean.dx) * k, (normal.y * depth + lean.dy) * k];
    return polygonPath([a, b, { x: b.x + dx, y: b.y + dy }, { x: a.x + dx, y: a.y + dy }]);
  };
  put(out, fill(band(1), SHARED.shadow, 0.18 + 0.16 * away));
  put(out, fill(band(0.45), SHARED.shadow, 0.12 + 0.1 * away));
}

/**
 * The darkening on the ground just outside a pit's `hole` (§8.3): a soft band
 * `reach` deep all round the rim, and the same band again pushed away from
 * `light`, so the south-east rim's band is the wider. Clipped to outside the
 * hole: what is inside it is the level below, and its tone stays with that.
 */
export function pitRim(
  out: Placed[],
  hole: readonly Point[],
  light: EnvLight,
  reach: number,
): void {
  const { left, top, right, bottom } = boxOfPoints(hole);
  const margin = reach * 4;
  const frame = [
    { x: left - margin, y: top - margin },
    { x: right + margin, y: top - margin },
    { x: right + margin, y: bottom + margin },
    { x: left - margin, y: bottom + margin },
  ];
  // Wound against the frame, so the nonzero clip keeps only the ring between them.
  const rim = signedArea(hole) * signedArea(frame) > 0 ? [...hole].reverse() : hole;
  const { dx, dy } = awayFromLight(light, reach);
  const edge = polygonPath(hole);
  put(
    out,
    clip(
      [...polygonPath(frame), ...polygonPath(rim)],
      [
        placed(stroke(edge, SHARED.shadow, reach * 2, 0.16)),
        placed(stroke(translatePath(edge, dx, dy), SHARED.shadow, reach * 2, 0.16)),
        placed(stroke(edge, SHARED.shadow, reach, 0.12)),
      ],
    ),
  );
}

/** A grass tuft: four to six tapered blades from one root, those within 45° of the light lit. */
export function tuft(out: Placed[], at: Point, r: number, random: Random, light: EnvLight): void {
  const n = 4 + Math.floor(random() * 3);
  for (let i = 0; i < n; i += 1) {
    const a = -Math.PI / 2 + (i / (n - 1) - 0.5) * 1.9 + (random() - 0.5) * 0.3;
    const length = r * between(random, 0.7, 1.3);
    const tip = { x: at.x + Math.cos(a) * length, y: at.y + Math.sin(a) * length };
    const bend = {
      x: at.x + Math.cos(a) * length * 0.5 + (random() - 0.5) * 2,
      y: at.y + Math.sin(a) * length * 0.5,
    };
    put(
      out,
      stroke(
        path().move(at.x, at.y).quad(bend.x, bend.y, tip.x, tip.y).done(),
        facing(light, Math.cos(a), Math.sin(a)) > Math.SQRT1_2 ? SHARED.plantLit : SHARED.plant,
        1.1,
      ),
      "fine",
    );
  }
}

/**
 * `outline` walked every `step` units with each point pushed up to
 * `jitter` off it, smoothed: a boundary that wanders rather than ruled.
 */
export function wanderingOutline(
  outline: readonly Point[],
  step: number,
  jitter: number,
  random: Random,
): readonly Point[] {
  const points: Point[] = [];
  outline.forEach((from, i) => {
    const to = outline[(i + 1) % outline.length] ?? from;
    const length = Math.hypot(to.x - from.x, to.y - from.y);
    const count = Math.max(1, Math.round(length / step));
    for (let k = 0; k < count; k += 1) {
      const t = k / count;
      points.push({
        x: from.x + (to.x - from.x) * t + (random() - 0.5) * 2 * jitter,
        y: from.y + (to.y - from.y) * t + (random() - 0.5) * 2 * jitter,
      });
    }
  });
  return points;
}

/**
 * The ground's low-contrast patches over `box` (research.md "Jungle
 * floor"): one blob every 1 800 square units at its material's detail
 * scale, a shade lighter or darker.
 */
export function groundPatches(out: Placed[], box: Box, material: Material, random: Random): void {
  const [w, h] = [box.right - box.left, box.bottom - box.top];
  const s = material.detailScale;
  const count = Math.round((w * h) / (1800 * s * s));
  for (let i = 0; i < count; i += 1) {
    const at = { x: box.left + random() * w, y: box.top + random() * h };
    const tone = random() < 0.5 ? material.highlight : material.shadow;
    const [rx, ry] = [between(random, 18, 44) * s, between(random, 10, 26) * s];
    if (material.family === "snow") {
      // Snow's patches have no edge (#5037): a faint wide hollow or rise
      // with a smaller core, two steps of the same low amplitude, so no
      // shape with a hard rim lies under a fight on a drift.
      put(out, fill(blobPath(at, rx, ry, random, 8, 0.35), tone, 0.25));
      put(out, fill(blobPath(at, rx * 0.6, ry * 0.6, random, 8, 0.35), tone, 0.3));
      continue;
    }
    put(out, fill(blobPath(at, rx, ry, random, 8, 0.35), tone, 0.7));
  }
}

/** Small highlights over `box`, as often and as bright as `material` says. */
function specks(out: Placed[], box: Box, material: Material, random: Random): void {
  const [w, h] = [box.right - box.left, box.bottom - box.top];
  const s = material.detailScale;
  for (let i = 0; i < (material.wear.specks * w * h) / (500 * s * s); i += 1) {
    put(
      out,
      fill(
        ellipsePath(box.left + random() * w, box.top + random() * h, 1.3 * s, 0.8 * s),
        lighter(material.base, material.lighting.sheen),
        0.5,
      ),
      "fine",
    );
  }
}

/**
 * A soft floor inside `outline` (§8.1 dirt, grass, snow): its body,
 * low-contrast patches with soft edges, and specks; no pieces to cut it.
 */
export function patchFloor(
  out: Placed[],
  outline: readonly Point[],
  material: Material,
  random: Random,
): void {
  const outlinePath = polygonPath(outline);
  const box = boxOfPoints(outline);
  const inner: Placed[] = [];
  groundPatches(inner, box, material, random);
  specks(inner, box, material, random);
  put(out, fill(outlinePath, material.base));
  put(out, clip(outlinePath, inner));
}

/**
 * Water inside `outline` (§8.1 water): a distinct edge, its depth tones
 * banded in from the edge, short lit ripples and highlights. Its motion
 * is #4931's.
 */
export function rippleFloor(
  out: Placed[],
  outline: readonly Point[],
  material: Material,
  random: Random,
  light: EnvLight,
): void {
  const outlinePath = polygonPath(outline);
  const box = boxOfPoints(outline);
  const [w, h] = [box.right - box.left, box.bottom - box.top];
  const centre = { x: box.left + w / 2, y: box.top + h / 2 };
  const s = material.detailScale;
  const inner: Placed[] = [];
  const edgeLit = awayFromLight(light, material.edge.width * Math.SQRT2);
  material.secondary.forEach((tone, i) => {
    const k = 1 - i / material.secondary.length;
    put(inner, fill(blobPath(centre, (w / 2) * k, (h / 2) * k, random, 10, 0.2), tone));
  });
  for (let i = 0; i < (w * h) / (2400 * s * s); i += 1) {
    const at = { x: box.left + random() * w, y: box.top + random() * h };
    const half = between(random, 4, 10) * s;
    put(
      inner,
      stroke(
        polylinePath([
          { x: at.x - half, y: at.y },
          { x: at.x, y: at.y - 1.2 * s },
          { x: at.x + half, y: at.y },
        ]),
        material.highlight,
        1.1,
        0.45,
      ),
    );
  }
  specks(inner, box, material, random);
  put(out, fill(outlinePath, material.base));
  put(out, clip(outlinePath, inner));
  put(out, stroke(outlinePath, material.seam, material.edge.width * 2, 0.9));
  put(
    out,
    stroke(
      translatePath(outlinePath, edgeLit.dx, edgeLit.dy),
      lighter(material.base, material.edge.lit),
      material.edge.width,
      0.6,
    ),
  );
}

/** One slab of a floor laid in running bond. */
interface Slab {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
  readonly points: readonly Point[];
}

/**
 * Slabs in running bond over `box`: rows 26 to 42 deep, slabs 34 to 60
 * wide, one in six a double. A row a step: a town's streets are rows of
 * hundreds (#5146).
 */
function* slabsOver(box: Box, random: Random, scale: number): Generator<void, readonly Slab[]> {
  const slabs: Slab[] = [];
  let [y, row] = [box.top - 6, 0];
  while (y < box.bottom) {
    const h = between(random, 26, 42) * scale;
    let x = box.left - 8 - (row % 2) * between(random, 16, 30) * scale;
    while (x < box.right) {
      const w = (random() < 0.15 ? between(random, 70, 90) : between(random, 34, 60)) * scale;
      slabs.push({ x, y, w, h, points: slabPoints(x + 1.3, y + 1.3, w - 2.6, h - 2.6, random) });
      x += w;
    }
    y += h;
    row += 1;
    yield;
  }
  return slabs;
}

/** The slabs a step of `slabFloor` lays. */
const SLABS_PER_STEP = 40;

/**
 * A slab floor inside `outline` (research.md element 1): slabs in four
 * shades and one warm in eight, each mottled, lit towards the light and dark
 * away from it so it reads as a plate; cracks, chipped corners, specks,
 * moss in the shaded seams, and, when `missing`, one slab gone to the
 * bed, each as often and as large as its material says. A slab the
 * outline cuts is clipped to it; the rest are not. `SLABS_PER_STEP`
 * slabs a step: a town's streets are thousands of slabs, so a map's
 * load spreads them over frames (#4932).
 */
export function* slabFloor(
  out: Placed[],
  outline: readonly Point[],
  material: Material,
  random: Random,
  missing: boolean,
  light: EnvLight,
): Generator<void, void> {
  const { edge, wear, lighting, roughness, detailScale: scale } = material;
  const outlinePath = polygonPath(outline);
  put(out, fill(outlinePath, material.seam));
  const slabs = yield* slabsOver(boxOfPoints(outline), random, material.detailScale);
  const gone = missing ? Math.floor(slabs.length * 0.55) : -1;
  const warm = mixTone(material.base, SHARED.earthLit, 0.35);
  // Its sheen catches only the slab edges facing the light.
  const [litTop, litLeft] = [facing(light, 0, -1) > 0, facing(light, -1, 0) > 0];
  let laid = 0;
  for (const [index, slab] of slabs.entries()) {
    const corners = [
      { x: slab.x, y: slab.y },
      { x: slab.x + slab.w, y: slab.y },
      { x: slab.x + slab.w, y: slab.y + slab.h },
      { x: slab.x, y: slab.y + slab.h },
    ];
    const inside = corners.filter((corner) => insidePolygon(corner, outline)).length;
    const centre = { x: slab.x + slab.w / 2, y: slab.y + slab.h / 2 };
    if (inside === 0 && !insidePolygon(centre, outline)) {
      continue;
    }
    laid += 1;
    if (laid % SLABS_PER_STEP === 0) {
      yield;
    }
    const drawn: Placed[] = [];
    const path = polygonPath(slab.points);
    if (index === gone) {
      // The bed shows: packed earth, pebbles and a tuft.
      put(drawn, fill(path, mixTone(material.seam, SHARED.earth, 0.45)));
      for (let k = 0; k < 5; k += 1) {
        pebble(
          drawn,
          { x: slab.x + 6 + random() * (slab.w - 12), y: slab.y + 5 + random() * (slab.h - 10) },
          between(random, 1.6, 3.2),
          random,
          SHARED.rockTop,
          light,
        );
      }
      tuft(drawn, { x: slab.x + slab.w * 0.6, y: slab.y + slab.h * 0.5 }, 5, random, light);
    } else {
      const tone =
        random() < wear.warm
          ? warm
          : (material.secondary[Math.floor(random() * material.secondary.length)] ?? material.base);
      const mottle = [0, 1].map(() =>
        placed(
          fill(
            blobPath(
              { x: slab.x + random() * slab.w, y: slab.y + random() * slab.h },
              between(random, 8, 18),
              between(random, 5, 11),
              random,
              7,
              0.4,
            ),
            random() < 0.5 ? lighter(tone, roughness) : darker(tone, roughness),
          ),
        ),
      );
      // Soft edges: §9 keeps high-contrast patterns from under the characters.
      shaded(
        drawn,
        path,
        tone,
        lighter(tone, edge.lit),
        darker(tone, edge.shade),
        edge.width,
        light,
        mottle,
      );
      if (random() < wear.cracks) {
        crack(
          drawn,
          { x: slab.x + 4 + random() * (slab.w - 8), y: slab.y + 3 + random() * (slab.h - 6) },
          between(random, 10, 24),
          random() * Math.PI * 2,
          random,
          darker(tone, 0.48),
          lighter(tone, 0.3),
          light,
        );
      }
      if (random() < wear.chips) {
        // A chip off a corner: the bed shows.
        const at = {
          x: random() < 0.5 ? slab.x + 1.5 : slab.x + slab.w - 1.5,
          y: random() < 0.5 ? slab.y + 1.5 : slab.y + slab.h - 1.5,
        };
        const [r, turn] = [between(random, 3, 6), random() * Math.PI * 2];
        const turned = (x: number, y: number): Point => ({
          x: at.x + x * Math.cos(turn) - y * Math.sin(turn),
          y: at.y + x * Math.sin(turn) + y * Math.cos(turn),
        });
        put(
          drawn,
          fill(polygonPath([at, turned(r, 0), turned(-r * 0.3 + r, r * 0.8)]), material.seam),
        );
      }
      // As many as its material has on a band 3 units in from those edges.
      for (let k = 0; k < (wear.specks * 3 * (slab.w + slab.h)) / (500 * scale * scale); k += 1) {
        const along = random() < 0.5;
        put(
          drawn,
          fill(
            ellipsePath(
              along
                ? slab.x + 3 + random() * (slab.w - 6)
                : litLeft
                  ? slab.x + 2.5
                  : slab.x + slab.w - 2.5,
              along
                ? litTop
                  ? slab.y + 2.5
                  : slab.y + slab.h - 2.5
                : slab.y + 3 + random() * (slab.h - 6),
              1.3 * scale,
              0.8 * scale,
            ),
            lighter(tone, lighting.sheen),
            0.7,
          ),
          "fine",
        );
      }
      if (random() < wear.moss) {
        // Moss in the shaded seam, in the lee of its north or west neighbour.
        const along = random() < 0.5;
        const at = along
          ? { x: slab.x + 4 + random() * (slab.w - 14), y: slab.y + 0.6 }
          : { x: slab.x + 0.5, y: slab.y + 4 + random() * (slab.h - 12) };
        put(
          drawn,
          fill(
            blobPath(
              at,
              along ? between(random, 6, 12) : 1.6,
              along ? 1.7 : between(random, 4, 9),
              random,
              7,
              0.35,
            ),
            SHARED.moss,
            0.85,
          ),
        );
      }
    }
    if (inside === 4) {
      out.push(...drawn);
    } else {
      put(out, clip(outlinePath, drawn));
    }
  }
}

/** One plate of an ice floor: its outline, and the site it grew from, inside it. */
export interface Plate {
  readonly site: Point;
  readonly points: readonly Point[];
}

/** A plate's cell size at scale 1, world units: plates come out 25 to 70 across. */
const PLATE_CELL = 46;
/**
 * The joint between two plates, world units: thin and dull, so no joint
 * reads as a line at the scale of an AoE ring.
 */
const PLATE_JOINT = 1.0;
/**
 * How far a plate may reach from its site, world units. A ground cell lays
 * the plates whose sites it holds, whole, and a tile bakes the cells within
 * `CELL_REACH` (48, `compose.ts`) of it: this, plus the corners' wander,
 * stays under that, so no tile misses a plate that reaches onto it.
 */
const PLATE_REACH = 48;
/** How far a plate's corner wanders off its Voronoi vertex, world units at scale 1. */
const PLATE_SWAY = 1.1;
/**
 * The largest scale a plate is laid at. Its reach is bounded by
 * `PLATE_REACH`, which does not grow with the scale: past this, a cell of
 * the diagram overruns its bound and the sheet shows holes (#5052 review).
 * A coarser material keeps its plates and coarsens the rest.
 */
const PLATE_SCALE_MAX = 1;
/** How much of its grid cell a site is jittered over. */
const PLATE_JITTER = 0.55;
/**
 * How far a plate's heft pushes its joints towards a lighter neighbour a
 * cell away, world units: a power diagram, so the plates come out of
 * uneven size yet still tile the sheet with no gap.
 */
const PLATE_HEFT = 8;

/** A hash of the integers `i`, `j` and `salt`, 0..1. */
function gridHash(i: number, j: number, salt: number): number {
  let h = (i * 73856093) ^ (j * 19349663) ^ (salt * 83492791);
  h = Math.imul(h ^ (h >>> 13), 0x5bd1e995);
  h ^= h >>> 15;
  return (h >>> 0) / 4294967296;
}

/**
 * A hash of a point rounded to half a unit, 0..1: the two plates sharing
 * a corner or a side wander it the same way, so the joint stays thin.
 */
function cornerHash(at: Point, salt: number): number {
  return gridHash(Math.round(at.x * 2), Math.round(at.y * 2), salt);
}

/** The site of the plate grid's cell `i`, `j`: its centre, jittered by most of a cell. */
function siteOf(i: number, j: number, salt: number, cell: number): Point {
  return {
    x: (i + (1 - PLATE_JITTER) / 2 + gridHash(i, j, salt) * PLATE_JITTER) * cell,
    y: (j + (1 - PLATE_JITTER) / 2 + gridHash(i, j, salt + 1) * PLATE_JITTER) * cell,
  };
}

/** The heft of the plate grid's cell `i`, `j`: its power-diagram weight, squared world units. */
function heftOf(i: number, j: number, salt: number, cell: number): number {
  return (gridHash(i, j, salt + 5) * 2 - 1) * PLATE_HEFT * cell;
}

/**
 * `points` cut to the side of the bisector of `site` and `other` nearer
 * `site`, the bisector moved towards the lighter of the two by their
 * difference in heft (a power diagram's edge).
 */
function nearerSide(
  points: readonly Point[],
  site: Point,
  other: Point,
  heft: number,
): readonly Point[] {
  const [mx, my] = [(site.x + other.x) / 2, (site.y + other.y) / 2];
  const [nx, ny] = [other.x - site.x, other.y - site.y];
  const beyond = (p: Point): number => (p.x - mx) * nx + (p.y - my) * ny - heft / 2;
  const kept: Point[] = [];
  points.forEach((a, i) => {
    const b = points[(i + 1) % points.length] ?? a;
    const [da, db] = [beyond(a), beyond(b)];
    if (da <= 0) {
      kept.push(a);
    }
    if (da <= 0 !== db <= 0 && da !== db) {
      const t = da / (da - db);
      kept.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
    }
  });
  return kept;
}

/**
 * A plate's edge made a joint: each corner nudged and each long side bowed
 * by the hash of the Voronoi point under it, the same from both plates on
 * it, so the joints wander but still meet; then the whole drawn in by half
 * a joint, so the bed shows between neighbours.
 */
function jointed(polygon: readonly Point[], salt: number, scale: number): Point[] {
  const sway = PLATE_SWAY * scale;
  const nudged = polygon.map((p) => {
    const turn = cornerHash(p, salt + 2) * Math.PI * 2;
    const r = cornerHash(p, salt + 3) * sway;
    return { x: p.x + Math.cos(turn) * r, y: p.y + Math.sin(turn) * r };
  });
  const bowed: Point[] = [];
  nudged.forEach((a, i) => {
    const b = nudged[(i + 1) % nudged.length] ?? a;
    const [va, vb] = [polygon[i] ?? a, polygon[(i + 1) % polygon.length] ?? b];
    bowed.push(a);
    const length = Math.hypot(b.x - a.x, b.y - a.y);
    if (length < sway * 4) {
      return;
    }
    // The bow's side is the world's, not this plate's winding, so the
    // neighbour across the joint bows the same way.
    const ahead = va.x < vb.x || (va.x === vb.x && va.y < vb.y) ? 1 : -1;
    const mid = { x: (va.x + vb.x) / 2, y: (va.y + vb.y) / 2 };
    const bow = (cornerHash(mid, salt + 4) - 0.5) * Math.min(length * 0.16, sway * 2.4) * ahead;
    bowed.push({
      x: (a.x + b.x) / 2 + (-(b.y - a.y) / length) * bow,
      y: (a.y + b.y) / 2 + ((b.x - a.x) / length) * bow,
    });
  });
  const centre = bowed.reduce(
    (sum, p) => ({ x: sum.x + p.x / bowed.length, y: sum.y + p.y / bowed.length }),
    { x: 0, y: 0 },
  );
  return bowed.map((p) => {
    const d = Math.hypot(p.x - centre.x, p.y - centre.y);
    const k = d < PLATE_JOINT ? 0.5 : 1 - PLATE_JOINT / 2 / d;
    return { x: centre.x + (p.x - centre.x) * k, y: centre.y + (p.y - centre.y) * k };
  });
}

/**
 * The plates whose sites lie in `box` (#5052): the cells of a Voronoi
 * diagram over a grid of sites each jittered by most of a cell, so the
 * plates are of uneven size and share no rows or courses, one sheet
 * broken into floes. The sites hang on the world grid and `salt`, not on
 * `box`: two boxes side by side lay plates that meet on shared joints,
 * each plate laid once, and none reaches past `PLATE_REACH` of its site.
 */
export function platesOver(box: Box, salt: number, detailScale: number): readonly Plate[] {
  const scale = Math.min(detailScale, PLATE_SCALE_MAX);
  const cell = PLATE_CELL * scale;
  const [i0, i1] = [Math.floor(box.left / cell) - 1, Math.ceil(box.right / cell)];
  const [j0, j1] = [Math.floor(box.top / cell) - 1, Math.ceil(box.bottom / cell)];
  const plates: Plate[] = [];
  for (let j = j0; j <= j1; j += 1) {
    for (let i = i0; i <= i1; i += 1) {
      const site = siteOf(i, j, salt, cell);
      const heft = heftOf(i, j, salt, cell);
      if (site.x < box.left || site.x >= box.right || site.y < box.top || site.y >= box.bottom) {
        continue;
      }
      // An octagon, not a square, bounds the reach: a cut it makes reads
      // as one more facet, never as a row's edge.
      let points: readonly Point[] = Array.from({ length: 8 }, (_, k) => ({
        x: site.x + Math.cos((k / 8) * Math.PI * 2) * (PLATE_REACH - PLATE_SWAY * 2.4),
        y: site.y + Math.sin((k / 8) * Math.PI * 2) * (PLATE_REACH - PLATE_SWAY * 2.4),
      }));
      // A jittered grid's cell borders only on sites at most two away.
      for (let dj = -2; dj <= 2 && points.length >= 3; dj += 1) {
        for (let di = -2; di <= 2 && points.length >= 3; di += 1) {
          if (di !== 0 || dj !== 0) {
            points = nearerSide(
              points,
              site,
              siteOf(i + di, j + dj, salt, cell),
              heft - heftOf(i + di, j + dj, salt, cell),
            );
          }
        }
      }
      if (points.length >= 3) {
        plates.push({ site, points: jointed(points, salt, scale) });
      }
    }
  }
  return plates;
}

/** A floor's outline and the holes cut out of it. */
export interface FloorShape {
  readonly outline: readonly Point[];
  readonly holes: readonly (readonly Point[])[];
}

/**
 * `plates` laid in `material` on a bed of its `seam`, which shows between
 * them as the cracks (#5052): each dealt a tone from `secondary`, with a
 * translucent heart, a soft darker blot towards `shadow` where the water
 * shows through, and a frost rim the same on every side (`edge.lit`,
 * `edge.width`): a sheet is flat, so no side is lit or shaded, and an ice
 * crack is a pale line, not a dark one. A hairline crack, pale with a faint
 * dark twin, in as many as `wear.cracks` says, at `detail`, so a wide
 * camera drops them before the joints; a frost bloom, a pale soft blotch
 * barely off the plate's tone, in as many as `wear.specks` says, `fine`.
 * A plate the floor's edge cuts is clipped to its outline; the rest are
 * not. A plate wholly in a hole is not laid; one a hole cuts is laid
 * whole, under whatever the hole holds.
 */
function layPlates(
  out: Placed[],
  plates: readonly Plate[],
  floor: FloorShape,
  material: Material,
  random: Random,
  light: EnvLight,
): void {
  const { edge, wear, lighting, detailScale: scale } = material;
  const outlinePath = polygonPath(floor.outline);
  const inHole = (p: Point): boolean => floor.holes.some((hole) => insidePolygon(p, hole));
  for (const plate of plates) {
    const inside = plate.points.filter((corner) => insidePolygon(corner, floor.outline)).length;
    if (inside === 0 && !insidePolygon(plate.site, floor.outline)) {
      continue;
    }
    if (inHole(plate.site) && plate.points.every(inHole)) {
      continue;
    }
    const box = boxOfPoints(plate.points);
    const within = (margin: number): Point => ({
      x: box.left + margin + random() * Math.max(1, box.right - box.left - margin * 2),
      y: box.top + margin + random() * Math.max(1, box.bottom - box.top - margin * 2),
    });
    const drawn: Placed[] = [];
    const path = polygonPath(plate.points);
    const tone =
      material.secondary[Math.floor(random() * material.secondary.length)] ?? material.base;
    const span = Math.min(box.right - box.left, box.bottom - box.top);
    const heart = placed(
      fill(
        blobPath(
          {
            x: plate.site.x + (random() - 0.5) * span * 0.2,
            y: plate.site.y + (random() - 0.5) * span * 0.2,
          },
          between(random, 0.28, 0.4) * span,
          between(random, 0.2, 0.3) * span,
          random,
          7,
          0.4,
        ),
        mixTone(tone, material.shadow, 0.5),
        0.5,
      ),
    );
    put(drawn, fill(path, tone));
    put(
      drawn,
      clip(path, [heart, placed(stroke(path, lighter(tone, edge.lit), edge.width * 2, 1, false))]),
    );
    if (random() < wear.cracks) {
      const hairline: Placed[] = [];
      crack(
        hairline,
        within(6),
        between(random, 16, 40) * scale,
        random() * Math.PI * 2,
        random,
        lighter(tone, 0.3),
        darker(tone, 0.3),
        light,
      );
      put(drawn, clip(path, hairline), "detail");
    }
    if (random() < wear.specks) {
      put(
        drawn,
        fill(
          blobPath(
            within(4),
            between(random, 5, 11) * scale,
            between(random, 3, 7) * scale,
            random,
            8,
            0.4,
          ),
          lighter(tone, lighting.sheen * 0.5),
          0.45,
        ),
        "fine",
      );
    }
    if (inside === plate.points.length) {
      out.push(...drawn);
    } else {
      put(out, clip(outlinePath, drawn));
    }
  }
}

/**
 * A ground cell's share of an ice floor (#5052): the plates whose sites
 * lie in `box`, whole, on the bed compose lays in the material's `seam`.
 * `salt` is the floor's, the same for every cell, so the plates of two
 * cells meet on shared joints and no seam shows at a cell's edge.
 */
export function plateCell(
  out: Placed[],
  box: Box,
  floor: FloorShape,
  material: Material,
  random: Random,
  salt: number,
  light: EnvLight,
): void {
  layPlates(out, platesOver(box, salt, material.detailScale), floor, material, random, light);
}

/**
 * An ice floor inside `outline` (#5052), for a deck top or a paving: its
 * bed in `seam`, then every plate that reaches into it, clipped to it
 * where it cuts them.
 */
export function plateFloor(
  out: Placed[],
  outline: readonly Point[],
  material: Material,
  random: Random,
  light: EnvLight,
): void {
  put(out, fill(polygonPath(outline), material.seam));
  const salt = Math.floor(random() * 0x7fffffff);
  const box = boxOfPoints(outline);
  const reach = {
    left: box.left - PLATE_REACH,
    top: box.top - PLATE_REACH,
    right: box.right + PLATE_REACH,
    bottom: box.bottom + PLATE_REACH,
  };
  layPlates(
    out,
    platesOver(reach, salt, material.detailScale),
    { outline, holes: [] },
    material,
    random,
    light,
  );
}

/** The patches, marks, tufts and pebbles a step of `dirtFloor` lays. */
const DIRT_PER_STEP = 250;

/**
 * Packed dirt inside `outline` (research.md element 2): clay with
 * low-contrast patches and trodden dark marks, pebbles, and a grass patch
 * thinning out with tufts. Its edge is the outline: where it meets the
 * floor round it, that floor's transition band (#4928) breaks it.
 * `DIRT_PER_STEP` pieces a step: a long track is thousands of them, so a
 * map's load spreads them over frames (#5204).
 */
export function* dirtFloor(
  out: Placed[],
  outline: readonly Point[],
  material: Material,
  random: Random,
  light: EnvLight,
): Generator<void, void> {
  const edge = polygonPath(outline);
  const box = boxOfPoints(outline);
  const [w, h] = [box.right - box.left, box.bottom - box.top];
  const inner: Placed[] = [];
  const add: Placed[] = [];
  put(add, fill(edge, material.base));
  // Its patches fade out toward the edge, each over its own depth, so the
  // plain rim runs on into the transition band round it with no line where
  // the texture stops.
  let laid = 0;
  const fade = (at: Point, rx: number): number =>
    Math.max(0, Math.min(1, (distanceToOutline(at, outline) - rx) / between(random, 24, 60))) ** 2;
  for (let i = 0; i < (w * h) / 900; i += 1) {
    laid += 1;
    if (laid % DIRT_PER_STEP === 0) {
      yield;
    }
    const at = { x: box.left + random() * w, y: box.top + random() * h };
    const rx = between(random, 14, 36);
    put(
      inner,
      fill(
        blobPath(at, rx, between(random, 8, 20), random, 8, 0.4),
        random() < 0.5 ? material.highlight : material.shadow,
        0.65 * fade(at, rx),
      ),
    );
  }
  for (let i = 0; i < (w * h) / 4000; i += 1) {
    laid += 1;
    if (laid % DIRT_PER_STEP === 0) {
      yield;
    }
    const at = { x: box.left + random() * w, y: box.top + random() * h };
    const rx = between(random, 6, 14);
    put(
      inner,
      fill(
        blobPath(at, rx, between(random, 2.5, 5.5), random, 7, 0.4),
        material.shadow,
        0.5 * fade(at, rx),
      ),
    );
  }
  // Grass on its north-west side, thinning toward the middle.
  const grass = { x: box.left + w * 0.22, y: box.top + h * 0.25 };
  put(inner, fill(blobPath(grass, w * 0.26, h * 0.3, random, 11, 0.3), SHARED.plant, 0.3));
  put(add, clip(edge, inner));
  for (let i = 0; i < (w * h) / 1600; i += 1) {
    laid += 1;
    if (laid % DIRT_PER_STEP === 0) {
      yield;
    }
    const at = { x: box.left + 4 + random() * (w - 8), y: box.top + 4 + random() * (h - 8) };
    const near = Math.hypot((at.x - grass.x) / w, (at.y - grass.y) / h);
    if (random() > 0.9 - near * 1.4) {
      continue;
    }
    tuft(add, at, between(random, 3.5, 6.5), random, light);
  }
  for (let i = 0; i < (w * h) / 2200; i += 1) {
    laid += 1;
    if (laid % DIRT_PER_STEP === 0) {
      yield;
    }
    const at = { x: box.left + 4 + random() * (w - 8), y: box.top + 4 + random() * (h - 8) };
    pebble(
      add,
      at,
      between(random, 1.4, 3.2),
      random,
      random() < 0.5 ? SHARED.rockTop : material.highlight,
      light,
    );
  }
  out.push(...add);
}
