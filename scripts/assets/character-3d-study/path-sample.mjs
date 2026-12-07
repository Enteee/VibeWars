// Vector paths of a CharacterDefinition, read as geometry (#4921): a path
// flattened to polygons, its bounds, and the half-width profile a lathe
// needs. Paths are in character units, x right and y up, as the front
// view draws them: for a part that is round in life, the silhouette's
// half-width at each height is its radius there.

/** @typedef {import("../../../apps/web/src/render/vector/path.ts").PathCommand} PathCommand */
/** @typedef {import("./mesh.mjs").Pt} Pt */
/** @typedef {import("./mesh.mjs").ProfileSample} ProfileSample */
/** @typedef {{ minX: number, minY: number, maxX: number, maxY: number }} Box */

/**
 * Flatten `move/line/quad/cubic/close` to closed polygons, `steps` points per curve.
 *
 * @param {readonly PathCommand[]} path
 * @param {number} [steps]
 * @returns {Pt[][]}
 */
export function flatten(path, steps = 10) {
  /** @type {Pt[][]} */
  const polygons = [];
  /** @type {Pt[]} */
  let current = [];
  /** @type {Pt} */
  let pen = { x: 0, y: 0 };
  /** @param {Pt} p */
  const push = (p) => {
    current.push(p);
    pen = p;
  };
  for (const c of path) {
    switch (c.op) {
      case "move":
        if (current.length > 2) polygons.push(current);
        current = [];
        push({ x: c.x, y: c.y });
        break;
      case "line":
        push({ x: c.x, y: c.y });
        break;
      case "quad": {
        const p0 = pen;
        for (let i = 1; i <= steps; i++) {
          const t = i / steps;
          const u = 1 - t;
          push({
            x: u * u * p0.x + 2 * u * t * c.cx + t * t * c.x,
            y: u * u * p0.y + 2 * u * t * c.cy + t * t * c.y,
          });
        }
        break;
      }
      case "cubic": {
        const p0 = pen;
        for (let i = 1; i <= steps; i++) {
          const t = i / steps;
          const u = 1 - t;
          push({
            x: u * u * u * p0.x + 3 * u * u * t * c.c1x + 3 * u * t * t * c.c2x + t * t * t * c.x,
            y: u * u * u * p0.y + 3 * u * u * t * c.c1y + 3 * u * t * t * c.c2y + t * t * t * c.y,
          });
        }
        break;
      }
      case "close":
        if (current.length > 2) polygons.push(current);
        current = [];
        break;
    }
  }
  if (current.length > 2) polygons.push(current);
  return polygons;
}

/** @param {readonly (readonly Pt[])[]} polygons @returns {Box} */
export function bounds(polygons) {
  const b = { minX: Infinity, minY: Infinity, maxX: -Infinity, maxY: -Infinity };
  for (const poly of polygons) {
    for (const p of poly) {
      b.minX = Math.min(b.minX, p.x);
      b.maxX = Math.max(b.maxX, p.x);
      b.minY = Math.min(b.minY, p.y);
      b.maxY = Math.max(b.maxY, p.y);
    }
  }
  return b;
}

/**
 * The x extent of the polygons on the horizontal line at `y`, or none.
 *
 * @param {readonly (readonly Pt[])[]} polygons
 * @param {number} y
 * @returns {{ min: number, max: number } | undefined}
 */
function extentAt(polygons, y) {
  let min = Infinity;
  let max = -Infinity;
  for (const poly of polygons) {
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i];
      const b = poly[(i + 1) % poly.length];
      if (a === undefined || b === undefined || a.y === b.y) continue;
      if (y < Math.min(a.y, b.y) || y >= Math.max(a.y, b.y)) continue;
      const x = a.x + ((y - a.y) * (b.x - a.x)) / (b.y - a.y);
      min = Math.min(min, x);
      max = Math.max(max, x);
    }
  }
  return min <= max ? { min, max } : undefined;
}

/**
 * A lathe profile from a front-view shape: `rows` samples from the shape's
 * top to its bottom, each `{ z, r, cx }`. An end that is an OPEN ring (a
 * hem, a waist, a neck) is drawn as the ellipse the camera sees, so its
 * near rim hangs `0.82 × r` below the ring's side points and its far rim
 * rises as much above them: that rim is trimmed off. A CLOSED end (a dome's
 * peak) is kept whole. The definition does not say which is which, a round
 * cap and a far rim being the same curve on paper, so the caller says.
 *
 * @param {readonly PathCommand[]} path
 * @param {{ top?: "open" | "closed", bottom?: "open" | "closed", rows?: number }} [ends]
 * @returns {ProfileSample[]}
 */
export function profile(path, { top = "open", bottom = "open", rows = 24 } = {}) {
  const polygons = flatten(path);
  const b = bounds(polygons);
  /** @type {ProfileSample[]} */
  const samples = [];
  const n = Math.max(2, rows);
  for (let i = 0; i <= n; i++) {
    const y = b.maxY - ((b.maxY - b.minY) * i) / n - 1e-6;
    const e = extentAt(polygons, y);
    if (e) samples.push({ z: y, r: (e.max - e.min) / 2, cx: (e.max + e.min) / 2 });
  }
  let end = samples.length - 1;
  if (bottom === "open") {
    for (let i = samples.length - 1; i >= 0; i--) {
      const s = samples[i];
      if (s !== undefined && s.z - b.minY >= 0.82 * s.r * 0.9) {
        end = i;
        break;
      }
    }
  }
  let start = 0;
  if (top === "open") {
    for (let i = 0; i <= end; i++) {
      const s = samples[i];
      if (s !== undefined && b.maxY - s.z >= 0.82 * s.r * 0.9) {
        start = i;
        break;
      }
    }
  }
  return samples.slice(start, Math.max(end, start + 1) + 1);
}
