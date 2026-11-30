import { pointInPolygon, type Vec2 } from "@vibewars/game-core";

import { mix, shade } from "./arena-palette.js";

/**
 * A wall marked `rock` as one rock (#4379): not the biome's tiled stone,
 * which on a standing stone shows many small stones and their mortar, but
 * the boulder's faceted rock (`paintRock`) fitted to the wall's outline.
 * Its top is a fan of facets from a point inside it, each lit by how
 * squarely it faces the north-west sun, under a lighter top plane; its
 * faces are rough rock, split into a few upright facets, darker to their
 * foot. Its art depends only on its outline and its seed, so every client
 * draws the same rock, and it is baked once with the map.
 */

/** The rock's stone: the boulder's and the cairn's (`DecorColours`). */
export interface RockTones {
  readonly rock: number;
  readonly rockLit: number;
  readonly rockShade: number;
}

/** A convex polygon, each corner in its own colour, blended across. */
export interface RockFill {
  readonly points: readonly Vec2[];
  readonly colours: readonly number[];
}

/** A line of the rock: its rim highlight, its crack, its outline. */
export interface RockLine {
  readonly points: readonly Vec2[];
  readonly colour: number;
  /** As a share of the arena's line width. */
  readonly width: number;
  readonly closed: boolean;
}

export interface RockArt {
  /** In draw order: the top's ground, its facets, the top plane, then the faces. */
  readonly fills: readonly RockFill[];
  readonly lines: readonly RockLine[];
}

/** A face of the wall: the quad an edge sweeps up, and how bright each corner is (`faceShades`). */
export interface RockFace {
  readonly polygon: readonly Vec2[];
  readonly shades: readonly number[];
}

/** Where the sun comes from: the arena's north-west (`hazard-marks.ts`). */
const LIGHT_FROM = { x: -Math.SQRT1_2, y: -Math.SQRT1_2 };

/** How far toward its apex a facet's corner the top plane reaches: shrunk about 55 %. */
const TOP_PLANE = 0.45;

/** How far the fan's apex strays from the outline's centre, as a share of its size. */
const APEX_JITTER = 0.18;

/** A number in [0, 1) from `n`, the same every time. */
function hash(n: number): number {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
}

/**
 * The art of a rock wall whose top, in drawn coordinates, is `outline`,
 * cut into `triangles`, with `faces` in front; `seed` is the wall's index.
 */
export function rockWallArt(
  top: { readonly outline: readonly Vec2[]; readonly triangles: readonly (readonly Vec2[])[] },
  faces: readonly RockFace[],
  seed: number,
  tones: RockTones,
): RockArt {
  const { outline, triangles } = top;
  const fills: RockFill[] = [];
  const lines: RockLine[] = [];
  const flat = (points: readonly Vec2[], colour: number): RockFill => ({
    points,
    colours: points.map(() => colour),
  });
  // The top's ground, under the facets: what a facet pulled to its edge leaves shows rock.
  for (const triangle of triangles) {
    fills.push(flat(triangle, tones.rock));
  }
  const apex = fanApex(outline, triangles, seed);
  const winding = Math.sign(signedArea(outline)) || 1;
  const facets = outline.map((from, k) => {
    const to = outline[(k + 1) % outline.length] ?? from;
    return { from, to, tip: facetTip(outline, from, to, apex, winding) };
  });
  for (const { from, to, tip } of facets) {
    const mid = { x: (from.x + to.x) / 2 - tip.x, y: (from.y + to.y) / 2 - tip.y };
    const facing = (mid.x * LIGHT_FROM.x + mid.y * LIGHT_FROM.y) / (Math.hypot(mid.x, mid.y) || 1);
    fills.push(flat([from, to, tip], facetTone(facing, tones)));
  }
  const plane = mix(tones.rock, tones.rockLit, 0.55);
  for (const { from, to, tip } of facets) {
    const toward = (corner: Vec2): Vec2 => ({
      x: tip.x + (corner.x - tip.x) * TOP_PLANE,
      y: tip.y + (corner.y - tip.y) * TOP_PLANE,
    });
    fills.push(flat([tip, toward(from), toward(to)], plane));
  }
  faces.forEach((face, at) => {
    fills.push(...faceFacets(face, seed * 31 + at, tones));
  });
  // The rim: the top's edges that face the sun catch it.
  for (const { from, to, tip } of facets) {
    const mid = { x: (from.x + to.x) / 2 - tip.x, y: (from.y + to.y) / 2 - tip.y };
    if ((mid.x * LIGHT_FROM.x + mid.y * LIGHT_FROM.y) / (Math.hypot(mid.x, mid.y) || 1) > 0.4) {
      lines.push({ points: [from, to], colour: tones.rockLit, width: 1.5, closed: false });
    }
  }
  const crack = crackLine(facets, seed);
  if (crack !== undefined) {
    lines.push({ points: crack, colour: shade(tones.rockShade, 0.4), width: 1, closed: false });
  }
  const dark = shade(tones.rockShade, 0.55);
  lines.push({ points: outline, colour: dark, width: 1, closed: true });
  for (const { polygon } of faces) {
    const [low, lowTo] = polygon;
    if (low !== undefined && lowTo !== undefined) {
      lines.push({ points: [low, lowTo], colour: dark, width: 1, closed: false });
    }
  }
  return { fills, lines };
}

/** A top facet's tone by how squarely it faces the sun: `facing` is -1 to 1. */
function facetTone(facing: number, tones: RockTones): number {
  const share = (facing + 1) / 2;
  return share < 0.5
    ? mix(tones.rockShade, tones.rock, share * 2)
    : mix(tones.rock, tones.rockLit, (share - 0.5) * 2);
}

/**
 * The point the top's facets fan from: the outline's centre, strayed by
 * the seed so a rectangle is no pyramid; if that is outside a concave
 * outline, the centre of its triangle closest to it.
 */
function fanApex(
  outline: readonly Vec2[],
  triangles: readonly (readonly Vec2[])[],
  seed: number,
): Vec2 {
  const centre = meanOf(outline);
  const xs = outline.map(({ x }) => x);
  const ys = outline.map(({ y }) => y);
  const size = { x: Math.max(...xs) - Math.min(...xs), y: Math.max(...ys) - Math.min(...ys) };
  const strayed = {
    x: centre.x + (hash(seed * 2 + 1) - 0.5) * 2 * APEX_JITTER * size.x,
    y: centre.y + (hash(seed * 2 + 2) - 0.5) * 2 * APEX_JITTER * size.y,
  };
  if (pointInPolygon(strayed, outline)) {
    return strayed;
  }
  if (pointInPolygon(centre, outline)) {
    return centre;
  }
  let best = centre;
  let nearest = Infinity;
  for (const triangle of triangles) {
    const at = meanOf(triangle);
    const away = Math.hypot(at.x - centre.x, at.y - centre.y);
    if (away < nearest) {
      [best, nearest] = [at, away];
    }
  }
  return best;
}

/**
 * The tip of the facet on edge `from`-`to`: the apex, or, where the
 * triangle to it would leave a concave outline, a point pulled from it
 * toward the edge until the facet fits inside.
 */
function facetTip(
  outline: readonly Vec2[],
  from: Vec2,
  to: Vec2,
  apex: Vec2,
  winding: number,
): Vec2 {
  const mid = { x: (from.x + to.x) / 2, y: (from.y + to.y) / 2 };
  const length = Math.hypot(to.x - from.x, to.y - from.y) || 1;
  // The edge's inward normal: on the outline's inside, whichever way it winds.
  const inward = {
    x: (-(to.y - from.y) / length) * winding,
    y: ((to.x - from.x) / length) * winding,
  };
  let reach = { x: apex.x - mid.x, y: apex.y - mid.y };
  if (reach.x * inward.x + reach.y * inward.y <= 0) {
    reach = { x: inward.x * length * 0.3, y: inward.y * length * 0.3 };
  }
  for (let share = 1; share > 0.01; share *= 0.6) {
    const tip = { x: mid.x + reach.x * share, y: mid.y + reach.y * share };
    if (triangleInside(outline, from, to, tip)) {
      return tip;
    }
  }
  return { x: mid.x + inward.x * 0.01, y: mid.y + inward.y * 0.01 };
}

/** Whether the triangle on the outline's edge `from`-`to` with corner `tip` stays inside it. */
function triangleInside(outline: readonly Vec2[], from: Vec2, to: Vec2, tip: Vec2): boolean {
  if (!pointInPolygon(tip, outline)) {
    return false;
  }
  for (let k = 0; k < outline.length; k += 1) {
    const a = outline[k];
    const b = outline[(k + 1) % outline.length];
    if (a === undefined || b === undefined) {
      continue;
    }
    if (crossesStrictly(from, tip, a, b) || crossesStrictly(to, tip, a, b)) {
      return false;
    }
    if (a !== from && a !== to && strictlyInside(a, [from, to, tip])) {
      return false;
    }
  }
  return true;
}

function cross(o: Vec2, a: Vec2, b: Vec2): number {
  return (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);
}

/** Whether `p`-`q` and `a`-`b` cross at a point inside both: touching ends do not count. */
function crossesStrictly(p: Vec2, q: Vec2, a: Vec2, b: Vec2): boolean {
  const d1 = cross(a, b, p);
  const d2 = cross(a, b, q);
  const d3 = cross(p, q, a);
  const d4 = cross(p, q, b);
  return d1 * d2 < 0 && d3 * d4 < 0;
}

function strictlyInside(point: Vec2, [a, b, c]: readonly [Vec2, Vec2, Vec2]): boolean {
  const d1 = cross(a, b, point);
  const d2 = cross(b, c, point);
  const d3 = cross(c, a, point);
  return (d1 > 0 && d2 > 0 && d3 > 0) || (d1 < 0 && d2 < 0 && d3 < 0);
}

function signedArea(outline: readonly Vec2[]): number {
  return outline.reduce((sum, from, k) => {
    const to = outline[(k + 1) % outline.length] ?? from;
    return sum + from.x * to.y - to.x * from.y;
  }, 0);
}

function meanOf(points: readonly Vec2[]): Vec2 {
  const sum = points.reduce((total, { x, y }) => ({ x: total.x + x, y: total.y + y }), {
    x: 0,
    y: 0,
  });
  return { x: sum.x / (points.length || 1), y: sum.y / (points.length || 1) };
}

/**
 * A face as two or three upright facets of rough rock, no courses: each
 * strip its own shade of the stone, darker to its foot as `shades` say.
 * A face cut by a tunnel's cover is not a quad, and draws as one facet.
 */
function faceFacets(face: RockFace, seed: number, tones: RockTones): readonly RockFill[] {
  const { polygon, shades } = face;
  const tone = (k: number): number =>
    mix(tones.rockShade, tones.rock, 0.45 + 0.55 * hash(seed + k));
  const lit = (colour: number, share: number): number => mix(0x000000, colour, share);
  const [fromLow, toLow, toHigh, fromHigh] = polygon;
  const [sFromLow = 1, sToLow = 1, sToHigh = 1, sFromHigh = 1] = shades;
  if (
    polygon.length !== 4 ||
    fromLow === undefined ||
    toLow === undefined ||
    toHigh === undefined ||
    fromHigh === undefined
  ) {
    const colour = tone(0);
    return [{ points: polygon, colours: shades.map((share) => lit(colour, share)) }];
  }
  const count = hash(seed * 3) < 0.5 ? 2 : 3;
  const cuts = [0];
  for (let k = 1; k < count; k += 1) {
    cuts.push((k + (hash(seed * 5 + k) - 0.5) * 0.5) / count);
  }
  cuts.push(1);
  const along = (a: Vec2, b: Vec2, t: number): Vec2 => ({
    x: a.x + (b.x - a.x) * t,
    y: a.y + (b.y - a.y) * t,
  });
  const facets: RockFill[] = [];
  for (let k = 0; k + 1 < cuts.length; k += 1) {
    const [t0 = 0, t1 = 1] = [cuts[k], cuts[k + 1]];
    const colour = tone(k + 1);
    const low = (t: number): number => sFromLow + (sToLow - sFromLow) * t;
    const high = (t: number): number => sFromHigh + (sToHigh - sFromHigh) * t;
    facets.push({
      points: [
        along(fromLow, toLow, t0),
        along(fromLow, toLow, t1),
        along(fromHigh, toHigh, t1),
        along(fromHigh, toHigh, t0),
      ],
      colours: [low(t0), low(t1), high(t1), high(t0)].map((share) => lit(colour, share)),
    });
  }
  return facets;
}

/** One crack across the top: from a seeded point on its longest edge, a zigzag toward its facet's tip. */
function crackLine(
  facets: readonly { readonly from: Vec2; readonly to: Vec2; readonly tip: Vec2 }[],
  seed: number,
): readonly Vec2[] | undefined {
  let longest = facets[0];
  for (const facet of facets) {
    const span = (f: typeof facet): number => Math.hypot(f.to.x - f.from.x, f.to.y - f.from.y);
    if (longest === undefined || span(facet) > span(longest)) {
      longest = facet;
    }
  }
  if (longest === undefined) {
    return undefined;
  }
  const { from, to, tip } = longest;
  const t = 0.3 + 0.4 * hash(seed * 11);
  const start = { x: from.x + (to.x - from.x) * t, y: from.y + (to.y - from.y) * t };
  // Each point stays inside the facet: a blend of its tip and a point on its edge.
  const inFacet = (w: number, lean: number): Vec2 => {
    const along = Math.max(0, Math.min(1, t + lean));
    return {
      x: tip.x * w + (from.x + (to.x - from.x) * along) * (1 - w),
      y: tip.y * w + (from.y + (to.y - from.y) * along) * (1 - w),
    };
  };
  return [
    start,
    inFacet(0.3, (hash(seed * 13) - 0.5) * 0.2),
    inFacet(0.55, (hash(seed * 17) - 0.5) * 0.2),
  ];
}
