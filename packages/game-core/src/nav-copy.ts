import { distancePointToSegment, segment, type Polygon } from "./geometry.js";
import { add, dot, normalize, scale, sub, vec2, type Vec2 } from "./vec2.js";

/** How far a `navCopy` may stray from its polygon, in units (#4303). */
export const NAV_COPY_TOLERANCE = 12;

/**
 * The bots' copy of a polygon (#4303, ADR-0061): a roughened shore or
 * zone edge has hundreds of corners, and every corner is a node of the
 * walk graph, whose build grows with the square of its nodes. The copy
 * is the polygon simplified (Douglas-Peucker at `tolerance`), then moved
 * out (`grow: "out"`, for what a route keeps clear of) or in (`"in"`,
 * for a walkable outline) by as far as the simplification strayed, so it
 * only ever covers more of what a route avoids: a bot stays out of the
 * real shape, and may keep up to `tolerance` more margin than it needs.
 * A polygon the simplification leaves as it is comes back as it is.
 * Collision, slowdown and zone damage keep the full polygon.
 */
export function navCopy(
  polygon: Polygon,
  { tolerance, grow }: { readonly tolerance: number; readonly grow: "out" | "in" },
): Polygon {
  if (polygon.length <= 3) {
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
  return withoutLoops(offset(kept, grow === "out" ? strayed : -strayed, sign), sign);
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
 * corner farthest from it: the corners kept, in order, and how far the
 * farthest dropped corner lies from the simplified outline.
 */
function simplify(polygon: Polygon, tolerance: number): { kept: Vec2[]; strayed: number } {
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
  let strayed = 0;
  const chain = (from: number, to: number): void => {
    // `to` may run past the end: corners are taken round the ring.
    if (to - from < 2) return;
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
      strayed = Math.max(strayed, worst);
    }
  };
  chain(0, far);
  chain(far, polygon.length);
  const kept = [...keep].sort((a, b) => a - b).map((at) => corner(polygon, at));
  return { kept, strayed };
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

/** How far past `by` a sharp corner's mitre may reach before it is squared off. */
const MITRE_LIMIT = 2;

/**
 * Every side of `polygon` moved out of it by `by` (in, if negative), the
 * sides meeting at their mitre, a sharp spreading corner squared off at
 * `by` past it. `sign` is the polygon's winding.
 */
function offset(polygon: Polygon, by: number, sign: number): Vec2[] {
  const out: Vec2[] = [];
  const along = (index: number): Vec2 =>
    normalize(sub(corner(polygon, index + 1), corner(polygon, index)));
  const outward = (t: Vec2): Vec2 => vec2(t.y * sign, -t.x * sign);
  const distance = Math.abs(by);
  polygon.forEach((point, index) => {
    const t0 = along(index - 1);
    const t1 = along(index);
    // Each side's normal, towards where the copy moves.
    const n0 = scale(outward(t0), Math.sign(by));
    const n1 = scale(outward(t1), Math.sign(by));
    const cosine = dot(n0, n1);
    // The sides part at this corner, rather than overlap: a mitre fills the gap.
    const spreads = dot(t1, n0) < 0;
    if (spreads && Math.sqrt(2 / (1 + cosine)) > MITRE_LIMIT) {
      // Squared off across the bisector, `distance` past the corner; a corner that
      // doubles back has none, and is squared off ahead of its first side.
      const sum = add(n0, n1);
      const bisector = sum.x === 0 && sum.y === 0 ? t0 : normalize(sum);
      const before = (distance * (1 - dot(n0, bisector))) / dot(t0, bisector);
      const after = (distance * (1 - dot(n1, bisector))) / dot(t1, bisector);
      out.push(add(add(point, scale(n0, distance)), scale(t0, before)));
      out.push(add(add(point, scale(n1, distance)), scale(t1, after)));
    } else {
      out.push(add(point, scale(add(n0, n1), distance / (1 + cosine))));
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
