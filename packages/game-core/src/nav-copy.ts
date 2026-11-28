import { distancePointToSegment, segment, type Polygon } from "./geometry.js";
import { add, dot, length, normalize, scale, sub, vec2, type Vec2 } from "./vec2.js";

/** How far a `navCopy` may stray from its polygon, in units (#4303). */
export const NAV_COPY_TOLERANCE = 12;

/**
 * The most corners the nav copies of all of a map's harmful zones and
 * teleport entries have together, a rectangle's four included (#3026,
 * #3030, #4303): each is a node of the bots' walk graph, whose build
 * grows with the square of its nodes.
 */
export const MAX_HARMFUL_ZONE_POINTS = 64;

/** The tolerances `harmfulNavCopies` tries, finest first, in units (#4303). */
export const HARMFUL_NAV_TOLERANCES = [NAV_COPY_TOLERANCE, 16, 24, 32] as const;

/**
 * The bots' copies of the ground a route goes round, harmful zones and
 * teleport entries (#4303): `navCopy` grown out at the finest of
 * `HARMFUL_NAV_TOLERANCES` whose copies have `MAX_HARMFUL_ZONE_POINTS`
 * corners or fewer together, else the coarsest. A coarser copy only
 * covers more, so a bot keeps more margin, never less. The map schema
 * refuses a map whose coarsest copies are still over.
 */
export function harmfulNavCopies(polygons: readonly Polygon[]): Polygon[] {
  let copies: Polygon[] = [];
  for (const tolerance of HARMFUL_NAV_TOLERANCES) {
    copies = polygons.map((polygon) => navCopy(polygon, { tolerance, grow: "out" }));
    if (copies.reduce((sum, copy) => sum + copy.length, 0) <= MAX_HARMFUL_ZONE_POINTS) {
      break;
    }
  }
  return copies;
}

/**
 * The bots' copy of a polygon (#4303, ADR-0061): a roughened shore or
 * zone edge has hundreds of corners, and every corner is a node of the
 * walk graph, whose build grows with the square of its nodes. The copy
 * is the polygon simplified (Douglas-Peucker at `tolerance`), then moved
 * out (`grow: "out"`, for what a route keeps clear of) or in (`"in"`,
 * for a walkable outline), each side by as far as the corners it dropped
 * strayed from it, so a side the simplification left alone stays where
 * it is (a shore pinned at a stair's foot keeps its gap), and the copy
 * only ever covers more of what a route avoids: a bot stays out of the
 * real shape, and may keep up to `tolerance` more margin than it needs.
 * A polygon drawn by hand, with few corners or long sides (not
 * `roughened`), and one the simplification leaves as it is, come back
 * as they are: an authored deck, stair or zone paths exactly as drawn.
 * Collision, slowdown and zone damage keep the full polygon.
 */
export function navCopy(
  polygon: Polygon,
  { tolerance, grow }: { readonly tolerance: number; readonly grow: "out" | "in" },
): Polygon {
  if (!roughened(polygon)) {
    return polygon;
  }
  const { kept, strayed } = simplify(polygon, tolerance);
  if (kept.length === polygon.length) {
    return polygon;
  }
  if (kept.length < 3) {
    // Too small to keep a shape: what to avoid becomes its hull, a walkable outline stays whole.
    return grow === "out" ? convexHull(polygon) : polygon;
  }
  const sign = Math.sign(signedArea(polygon)) || 1;
  return withoutLoops(offset(kept, strayed, grow === "out" ? 1 : -1, sign), sign);
}

/** The fewest corners of a roughened polygon, as `looksRoughened` in game-maps. */
const ROUGHENED_CORNERS = 16;

/** The longest mean side of a roughened polygon, in units: twice the longest subdivision. */
const ROUGHENED_MEAN_SIDE = 80;

/** Whether `polygon` is dense enough to be a roughened shape rather than one drawn by hand. */
function roughened(polygon: Polygon): boolean {
  if (polygon.length <= ROUGHENED_CORNERS) {
    return false;
  }
  let perimeter = 0;
  polygon.forEach((a, index) => {
    const b = corner(polygon, index + 1);
    perimeter += Math.hypot(b.x - a.x, b.y - a.y);
  });
  return perimeter / polygon.length <= ROUGHENED_MEAN_SIDE;
}

/** Twice the signed area of a closed polygon. */
function signedArea(polygon: Polygon): number {
  let sum = 0;
  polygon.forEach((a, index) => {
    const b = polygon[(index + 1) % polygon.length] ?? a;
    sum += a.x * b.y - b.x * a.y;
  });
  return sum;
}

const corner = (polygon: Polygon, index: number): Vec2 => {
  const point = polygon[((index % polygon.length) + polygon.length) % polygon.length];
  if (point === undefined) {
    throw new Error("an empty polygon");
  }
  return point;
};

/**
 * Douglas-Peucker on a closed polygon, split at its first corner and the
 * corner farthest from it: the corners kept, in order, and for each side
 * from a kept corner to the next, how far the farthest corner it dropped
 * lies from it.
 */
function simplify(polygon: Polygon, tolerance: number): { kept: Vec2[]; strayed: number[] } {
  const first = corner(polygon, 0);
  let far = 0;
  polygon.forEach((point, index) => {
    if (
      dot(sub(point, first), sub(point, first)) >
      dot(sub(corner(polygon, far), first), sub(corner(polygon, far), first))
    ) {
      far = index;
    }
  });
  const keep = new Set<number>([0, far]);
  const strayedFrom = new Map<number, number>();
  const chain = (from: number, to: number): void => {
    // `to` may run past the end: corners are taken round the ring.
    if (to - from < 2) {
      strayedFrom.set(from, 0);
      return;
    }
    const side = segment(corner(polygon, from), corner(polygon, to));
    let worst = -1;
    let worstAt = from;
    for (let at = from + 1; at < to; at++) {
      const off = distancePointToSegment(corner(polygon, at), side);
      if (off > worst) {
        worst = off;
        worstAt = at;
      }
    }
    if (worst > tolerance) {
      keep.add(worstAt % polygon.length);
      chain(from, worstAt);
      chain(worstAt, to);
    } else {
      strayedFrom.set(from, worst);
    }
  };
  chain(0, far);
  chain(far, polygon.length);
  const order = [...keep].sort((a, b) => a - b);
  return {
    kept: order.map((at) => corner(polygon, at)),
    strayed: order.map((at) => strayedFrom.get(at) ?? 0),
  };
}

/** The convex hull of `polygon`'s corners (monotone chain). */
function convexHull(polygon: Polygon): Polygon {
  const points = [...polygon].sort((a, b) => a.x - b.x || a.y - b.y);
  const cross = (o: Vec2, a: Vec2, b: Vec2): number =>
    (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);
  const half = (from: readonly Vec2[]): Vec2[] => {
    const out: Vec2[] = [];
    for (const point of from) {
      while (out.length >= 2 && cross(corner(out, -2), corner(out, -1), point) <= 0) out.pop();
      out.push(point);
    }
    out.pop();
    return out;
  };
  return [...half(points), ...half([...points].reverse())];
}

/** How far past its side's offset a sharp corner's mitre may reach before it is squared off. */
const MITRE_LIMIT = 2;

/**
 * Every side of `polygon` moved out of it (`towards` 1; in, -1) by its
 * own `by`, the sides meeting where their moved lines cross, a sharp
 * spreading corner squared off the farther of its two sides' `by` past
 * it. `sign` is the polygon's winding.
 */
function offset(polygon: Polygon, by: readonly number[], towards: number, sign: number): Vec2[] {
  const out: Vec2[] = [];
  const along = (index: number): Vec2 =>
    normalize(sub(corner(polygon, index + 1), corner(polygon, index)));
  const outward = (t: Vec2): Vec2 => vec2(t.y * sign, -t.x * sign);
  const sideBy = (index: number): number => by[((index % by.length) + by.length) % by.length] ?? 0;
  polygon.forEach((point, index) => {
    const t0 = along(index - 1);
    const t1 = along(index);
    const d0 = sideBy(index - 1);
    const d1 = sideBy(index);
    const farther = Math.max(d0, d1);
    // Each side's normal, towards where the copy moves.
    const n0 = scale(outward(t0), towards);
    const n1 = scale(outward(t1), towards);
    const cosine = dot(n0, n1);
    // The sides part at this corner, rather than overlap: a mitre fills the gap.
    const spreads = dot(t1, n0) < 0;
    // Where the moved sides cross: `x n0 + y n1` from the corner, `d0` along n0 and `d1` along n1.
    const parallel = 1 - cosine * cosine < 1e-9;
    const x = parallel ? 0 : (d0 - cosine * d1) / (1 - cosine * cosine);
    const y = parallel ? 0 : (d1 - cosine * d0) / (1 - cosine * cosine);
    const mitre = add(scale(n0, x), scale(n1, y));
    if (spreads && (parallel || length(mitre) > MITRE_LIMIT * farther)) {
      // Squared off across the bisector, `farther` past the corner; a corner that
      // doubles back has none, and is squared off ahead of its first side.
      const sum = add(n0, n1);
      const bisector = sum.x === 0 && sum.y === 0 ? t0 : normalize(sum);
      const before = (farther * (1 - dot(n0, bisector))) / dot(t0, bisector);
      const after = (farther * (1 - dot(n1, bisector))) / dot(t1, bisector);
      out.push(add(add(point, scale(n0, farther)), scale(t0, before)));
      out.push(add(add(point, scale(n1, farther)), scale(t1, after)));
    } else if (parallel) {
      // Straight on: each side keeps its own offset, joined by a step.
      out.push(add(point, scale(n0, d0)));
      if (d1 !== d0) out.push(add(point, scale(n1, d1)));
    } else {
      out.push(add(point, mitre));
    }
  });
  return out;
}

/** Where sides `ab` and `cd` cross, touching not counted; none if they do not. */
function crossing(a: Vec2, b: Vec2, c: Vec2, d: Vec2): Vec2 | undefined {
  const r = sub(b, a);
  const s = sub(d, c);
  const denominator = r.x * s.y - r.y * s.x;
  if (denominator === 0) return undefined;
  const t = ((c.x - a.x) * s.y - (c.y - a.y) * s.x) / denominator;
  const u = ((c.x - a.x) * r.y - (c.y - a.y) * r.x) / denominator;
  return t > 0 && t < 1 && u > 0 && u < 1 ? add(a, scale(r, t)) : undefined;
}

/**
 * `polygon` with the loops an offset ties cut off: where two sides cross,
 * the ring splits in two, and the part wound as the original (`sign`),
 * the larger if both are, is kept.
 */
function withoutLoops(polygon: Vec2[], sign: number): Polygon {
  let ring = polygon;
  const passes = polygon.length;
  for (let pass = 0; pass < passes; pass++) {
    const n = ring.length;
    let cut: { i: number; j: number; at: Vec2 } | undefined;
    for (let i = 0; i < n && cut === undefined; i++) {
      for (let j = i + 2; j < n; j++) {
        if (i === 0 && j === n - 1) continue;
        const at = crossing(
          corner(ring, i),
          corner(ring, i + 1),
          corner(ring, j),
          corner(ring, j + 1),
        );
        if (at !== undefined) {
          cut = { i, j, at };
          break;
        }
      }
    }
    if (cut === undefined) {
      return ring;
    }
    const inner = [cut.at, ...ring.slice(cut.i + 1, cut.j + 1)];
    const outer = [...ring.slice(cut.j + 1), ...ring.slice(0, cut.i + 1), cut.at];
    const wound = [inner, outer].filter((part) => Math.sign(signedArea(part)) === sign);
    ring = wound.sort((a, b) => Math.abs(signedArea(b)) - Math.abs(signedArea(a)))[0] ?? outer;
  }
  return ring;
}
