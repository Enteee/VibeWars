// Low-poly mesh builders for the study (#4921). A mesh is a flat list of
// triangles `{ a, b, c, material, part }` in character units: x right, y
// towards the camera, z up (camera.ts). Faces wind counter-clockwise seen
// from outside; the rasteriser takes the normal from the winding.

/** @typedef {{ readonly x: number, readonly y: number, readonly z: number }} Vec3 */
/** @typedef {{ readonly x: number, readonly y: number }} Pt */
/** @typedef {{ a: Vec3, b: Vec3, c: Vec3, material: string, part: string }} Tri */
/** A lathe profile row: a horizontal circle of radius `r` at height `z`, centred on `cx`. */
/** @typedef {{ z: number, r: number, cx: number }} ProfileSample */

const TAU = Math.PI * 2;

/**
 * @param {Vec3} a
 * @param {Vec3} b
 * @param {Vec3} c
 * @param {string} material
 * @param {string} part
 * @returns {Tri}
 */
export function triangle(a, b, c, material, part) {
  return { a, b, c, material, part };
}

/**
 * A surface of revolution about the vertical axis through `(cx, cy)`.
 *
 * @param {readonly ProfileSample[]} profile top row first
 * @param {number} segments
 * @param {string} material
 * @param {string} part
 * @param {{ cy?: number, closeTop?: boolean, closeBottom?: boolean, arc?: readonly [number, number], radiusScale?: number }} [options]
 *   `arc` in degrees, 0 being +x and 90 +y (towards the camera): less than a
 *   full turn leaves the shell open there.
 * @returns {Tri[]}
 */
export function lathe(
  profile,
  segments,
  material,
  part,
  { cy = 0, closeTop = true, closeBottom = false, arc = [0, 360], radiusScale = 1 } = {},
) {
  /** @type {Tri[]} */
  const tris = [];
  const full = arc[1] - arc[0] >= 360;
  const span = ((arc[1] - arc[0]) * Math.PI) / 180;
  const start = (arc[0] * Math.PI) / 180;
  const count = full ? segments : segments + 1;
  /** @param {ProfileSample} s @returns {Vec3[]} */
  const ring = (s) =>
    Array.from({ length: count }, (_, k) => {
      const t = start + (k / segments) * span;
      return {
        x: s.cx + Math.cos(t) * s.r * radiusScale,
        y: cy + Math.sin(t) * s.r * radiusScale,
        z: s.z,
      };
    });
  /** @param {number} k */
  const after = (k) => (full ? (k + 1) % segments : k + 1);
  const first = profile[0];
  const last = profile[profile.length - 1];
  if (first === undefined || last === undefined) return tris;
  let prev = ring(first);
  if (closeTop && first.r > 1e-4) {
    const top = { x: first.cx, y: cy, z: first.z };
    for (let k = 0; k < segments; k++)
      tris.push(triangle(top, at(prev, k), at(prev, after(k)), material, part));
  }
  for (let i = 1; i < profile.length; i++) {
    const row = profile[i];
    if (row === undefined) continue;
    const next = ring(row);
    for (let k = 0; k < segments; k++) {
      const k1 = after(k);
      // Upper ring is `prev` (higher z); outside normal points away from the axis.
      tris.push(triangle(at(prev, k), at(next, k), at(next, k1), material, part));
      tris.push(triangle(at(prev, k), at(next, k1), at(prev, k1), material, part));
    }
    prev = next;
  }
  if (closeBottom) {
    const bottom = { x: last.cx, y: cy, z: last.z };
    for (let k = 0; k < segments; k++)
      tris.push(triangle(bottom, at(prev, after(k)), at(prev, k), material, part));
  }
  return tris;
}

/**
 * @template T
 * @param {readonly T[]} list
 * @param {number} i
 * @returns {T}
 */
function at(list, i) {
  const v = list[i];
  if (v === undefined) throw new Error(`no element ${String(i)}`);
  return v;
}

/**
 * A tapered tube from `p0` (radius `r0`) to `p1` (radius `r1`), capped.
 *
 * @param {Vec3} p0
 * @param {Vec3} p1
 * @param {number} r0
 * @param {number} r1
 * @param {number} segments
 * @param {string} material
 * @param {string} part
 * @returns {Tri[]}
 */
export function tube(p0, p1, r0, r1, segments, material, part) {
  const axis = { x: p1.x - p0.x, y: p1.y - p0.y, z: p1.z - p0.z };
  const len = Math.hypot(axis.x, axis.y, axis.z) || 1;
  const d = { x: axis.x / len, y: axis.y / len, z: axis.z / len };
  const helper = Math.abs(d.z) < 0.9 ? { x: 0, y: 0, z: 1 } : { x: 1, y: 0, z: 0 };
  const u = normalize(cross(d, helper));
  const v = cross(d, u);
  /** @param {Vec3} p @param {number} r @returns {Vec3[]} */
  const ring = (p, r) =>
    Array.from({ length: segments }, (_, k) => {
      const t = (k / segments) * TAU;
      const c = Math.cos(t) * r;
      const s = Math.sin(t) * r;
      return { x: p.x + u.x * c + v.x * s, y: p.y + u.y * c + v.y * s, z: p.z + u.z * c + v.z * s };
    });
  const a = ring(p0, r0);
  const b = ring(p1, r1);
  /** @type {Tri[]} */
  const tris = [];
  for (let k = 0; k < segments; k++) {
    const k1 = (k + 1) % segments;
    tris.push(triangle(at(a, k), at(a, k1), at(b, k1), material, part));
    tris.push(triangle(at(a, k), at(b, k1), at(b, k), material, part));
    tris.push(triangle(p0, at(a, k1), at(a, k), material, part));
    tris.push(triangle(p1, at(b, k), at(b, k1), material, part));
  }
  return tris;
}

/**
 * A flat shape extruded `thickness` along y, its outline in the x–z plane
 * (a front-view path: x right, path y as height), centred at `cy`.
 *
 * @param {readonly (readonly Pt[])[]} polygons
 * @param {number} thickness
 * @param {number} cy
 * @param {string} material
 * @param {string} part
 * @returns {Tri[]}
 */
export function extrude(polygons, thickness, cy, material, part) {
  /** @type {Tri[]} */
  const tris = [];
  const half = thickness / 2;
  for (const poly of polygons) {
    const pts = signedArea(poly) < 0 ? [...poly].reverse() : [...poly];
    const front = pts.map((p) => ({ x: p.x, y: cy + half, z: p.y }));
    const back = pts.map((p) => ({ x: p.x, y: cy - half, z: p.y }));
    for (const [i, j, k] of earClip(pts)) {
      tris.push(triangle(at(front, i), at(front, k), at(front, j), material, part));
      tris.push(triangle(at(back, i), at(back, j), at(back, k), material, part));
    }
    for (let i = 0; i < pts.length; i++) {
      const i1 = (i + 1) % pts.length;
      tris.push(triangle(at(front, i), at(back, i), at(back, i1), material, part));
      tris.push(triangle(at(front, i), at(back, i1), at(front, i1), material, part));
    }
  }
  return tris;
}

/** @param {readonly Pt[]} poly */
function signedArea(poly) {
  let s = 0;
  for (let i = 0; i < poly.length; i++) {
    const a = at(poly, i);
    const b = at(poly, (i + 1) % poly.length);
    s += a.x * b.y - b.x * a.y;
  }
  return s / 2;
}

/**
 * Ear clipping of a simple counter-clockwise polygon, as index triples.
 *
 * @param {readonly Pt[]} poly
 * @returns {[number, number, number][]}
 */
function earClip(poly) {
  const idx = poly.map((_, i) => i);
  /** @type {[number, number, number][]} */
  const out = [];
  let guard = 0;
  while (idx.length > 3 && guard++ < 10000) {
    let clipped = false;
    for (let n = 0; n < idx.length; n++) {
      const i = at(idx, (n + idx.length - 1) % idx.length);
      const j = at(idx, n);
      const k = at(idx, (n + 1) % idx.length);
      const a = at(poly, i);
      const b = at(poly, j);
      const c = at(poly, k);
      if ((b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x) <= 1e-9) continue;
      let inside = false;
      for (const m of idx) {
        if (m === i || m === j || m === k) continue;
        if (pointInTriangle(at(poly, m), a, b, c)) {
          inside = true;
          break;
        }
      }
      if (inside) continue;
      out.push([i, j, k]);
      idx.splice(n, 1);
      clipped = true;
      break;
    }
    if (!clipped) break;
  }
  if (idx.length === 3) out.push([at(idx, 0), at(idx, 1), at(idx, 2)]);
  return out;
}

/** @param {Pt} p @param {Pt} a @param {Pt} b @param {Pt} c */
function pointInTriangle(p, a, b, c) {
  const s1 = (b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x);
  const s2 = (c.x - b.x) * (p.y - b.y) - (c.y - b.y) * (p.x - b.x);
  const s3 = (a.x - c.x) * (p.y - c.y) - (a.y - c.y) * (p.x - c.x);
  return s1 > 0 && s2 > 0 && s3 > 0;
}

/** @param {Vec3} a @param {Vec3} b @returns {Vec3} */
export function cross(a, b) {
  return { x: a.y * b.z - a.z * b.y, y: a.z * b.x - a.x * b.z, z: a.x * b.y - a.y * b.x };
}

/** @param {Vec3} v @returns {Vec3} */
export function normalize(v) {
  const l = Math.hypot(v.x, v.y, v.z) || 1;
  return { x: v.x / l, y: v.y / l, z: v.z / l };
}

/**
 * Rotate `p` about the x axis through `o` by `deg`: a swing forward (+y) and up.
 *
 * @param {Vec3} p @param {Vec3} o @param {number} deg @returns {Vec3}
 */
export function rotateX(p, o, deg) {
  const a = (deg * Math.PI) / 180;
  const c = Math.cos(a);
  const s = Math.sin(a);
  const y = p.y - o.y;
  const z = p.z - o.z;
  return { x: p.x, y: o.y + y * c - z * s, z: o.z + y * s + z * c };
}

/**
 * Rotate `p` about the y axis through `o` by `deg`: a tilt sideways in the x–z plane.
 *
 * @param {Vec3} p @param {Vec3} o @param {number} deg @returns {Vec3}
 */
export function rotateY(p, o, deg) {
  const a = (deg * Math.PI) / 180;
  const c = Math.cos(a);
  const s = Math.sin(a);
  const x = p.x - o.x;
  const z = p.z - o.z;
  return { x: o.x + x * c + z * s, y: p.y, z: o.z - x * s + z * c };
}

/** @param {Vec3} p @param {Vec3} d @returns {Vec3} */
export function translate(p, d) {
  return { x: p.x + d.x, y: p.y + d.y, z: p.z + d.z };
}

/** @param {readonly Tri[]} tris @param {(p: Vec3) => Vec3} f @returns {Tri[]} */
export function mapMesh(tris, f) {
  return tris.map((t) => ({ ...t, a: f(t.a), b: f(t.b), c: f(t.c) }));
}
