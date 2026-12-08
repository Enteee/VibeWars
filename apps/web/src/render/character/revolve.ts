/**
 * A round component in any heading, from its front alone (#4916, epic
 * #4910 §7.6). Pure: no canvas. The front path is read as a lathe
 * profile turned about a vertical axis, as the #4921 study's
 * `path-sample.mjs` reads it, and the component is turned to the
 * heading on paper: no mesh, no 3D backend (ADR-0068).
 *
 * A shape that spans the body side to side (the hull, a hem band, a
 * belt) is the solid's outline: it keeps its height and narrows to the
 * width the body shows at that heading, mirrored past a quarter turn.
 * Every other shape lies on the front surface (a face, a fold, a seam):
 * its points turn round the axis with the surface, slide towards the
 * edge as it turns away, and a shape wholly round the back is dropped.
 * The camera's tilt bends them as they go: a point nearer the camera is
 * lower on screen (`../camera.ts`).
 */
import { VIEW_SQUASH } from "../camera.js";
import { mapPath, type PathCommand, type Point } from "../vector/path.js";
import type { GeometryShape } from "./definition.js";

/** A round component: its front path is a lathe profile turned about a vertical axis. */
export interface Revolve {
  /** Component-local x of the axis. */
  readonly axisX: number;
  /** A hood is open at the face, a sleeve at the hand; a dome is closed. */
  readonly top: "open" | "closed";
  readonly bottom: "open" | "closed";
  /**
   * Front-to-back radius over side-to-side: 1 is round, below 1 a body
   * wider than deep, so it shows narrower turned.
   */
  readonly depth: number;
}

/** How many rows the profile is sampled at. */
const ROWS = 32;
/** Points per curve when a path is flattened to find its profile. */
const STEPS = 10;
/** A shape spanning this share of the body's width at its middle is outline, not surface. */
const SPAN = 0.85;

interface Row {
  readonly y: number;
  /** Half the body's width there. */
  readonly r: number;
  /** The middle of the body there. */
  readonly cx: number;
}

/** `path` as closed polygons, `STEPS` points per curve. */
export function flatten(path: readonly PathCommand[]): Point[][] {
  const polygons: Point[][] = [];
  let current: Point[] = [];
  let pen: Point = { x: 0, y: 0 };
  const push = (p: Point): void => {
    current.push(p);
    pen = p;
  };
  const end = (): void => {
    if (current.length > 2) polygons.push(current);
    current = [];
  };
  for (const c of path) {
    switch (c.op) {
      case "move":
        end();
        push({ x: c.x, y: c.y });
        break;
      case "line":
        push({ x: c.x, y: c.y });
        break;
      case "quad": {
        const p0 = pen;
        for (let i = 1; i <= STEPS; i++) {
          const t = i / STEPS;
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
        for (let i = 1; i <= STEPS; i++) {
          const t = i / STEPS;
          const u = 1 - t;
          push({
            x: u * u * u * p0.x + 3 * u * u * t * c.c1x + 3 * u * t * t * c.c2x + t * t * t * c.x,
            y: u * u * u * p0.y + 3 * u * u * t * c.c1y + 3 * u * t * t * c.c2y + t * t * t * c.y,
          });
        }
        break;
      }
      case "close":
        end();
        break;
    }
  }
  end();
  return polygons;
}

/** The x extent of `polygons` on the horizontal line at `y`, or none. */
function extentAt(
  polygons: readonly (readonly Point[])[],
  y: number,
): { min: number; max: number } | undefined {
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

function boundsOf(polygons: readonly (readonly Point[])[]): {
  minY: number;
  maxY: number;
} {
  let minY = Infinity;
  let maxY = -Infinity;
  for (const p of polygons.flat()) {
    minY = Math.min(minY, p.y);
    maxY = Math.max(maxY, p.y);
  }
  return { minY, maxY };
}

/**
 * The body's profile, top row first. An open end is a ring the camera
 * sees as an ellipse, its near rim hanging below its side points: the
 * rows over that rim are trimmed off, so the rim does not read as the
 * body narrowing. A closed end (a dome's peak) is kept whole.
 */
function profileOf(polygons: readonly (readonly Point[])[], revolve: Revolve): Row[] {
  const { minY, maxY } = boundsOf(polygons);
  const rows: Row[] = [];
  for (let i = 0; i <= ROWS; i++) {
    const y = maxY - ((maxY - minY) * i) / ROWS - 1e-6;
    const e = extentAt(polygons, y);
    if (e !== undefined) rows.push({ y, r: (e.max - e.min) / 2, cx: (e.max + e.min) / 2 });
  }
  const rim = (row: Row): number => VIEW_SQUASH * revolve.depth * row.r * 0.9;
  let end = rows.length - 1;
  if (revolve.bottom === "open") {
    const i = rows.findLastIndex((row) => row.y - minY >= rim(row));
    if (i >= 0) end = i;
  }
  let start = 0;
  if (revolve.top === "open") {
    const i = rows.findIndex((row, k) => k <= end && maxY - row.y >= rim(row));
    if (i >= 0) start = i;
  }
  return rows.slice(start, Math.max(end, start) + 1);
}

/** The profile at `y`, between the rows either side; past an end, the end row. */
function rowAt(rows: readonly Row[], y: number): Row {
  const first = rows[0];
  const last = rows[rows.length - 1];
  if (first === undefined || last === undefined) return { y, r: 0, cx: 0 };
  if (y >= first.y) return first;
  if (y <= last.y) return last;
  for (let i = 1; i < rows.length; i++) {
    const a = rows[i - 1];
    const b = rows[i];
    if (a === undefined || b === undefined || y < b.y) continue;
    const t = (a.y - y) / (a.y - b.y);
    return { y, r: a.r + (b.r - a.r) * t, cx: a.cx + (b.cx - a.cx) * t };
  }
  return last;
}

/** Whether `polygons` span the body side to side at their middle row. */
function spans(polygons: readonly (readonly Point[])[], rows: readonly Row[]): boolean {
  const { minY, maxY } = boundsOf(polygons);
  const y = (minY + maxY) / 2;
  const e = extentAt(polygons, y);
  const row = rowAt(rows, y);
  return (
    e !== undefined && row.r > 0 && e.min <= row.cx - SPAN * row.r && e.max >= row.cx + SPAN * row.r
  );
}

/** How wide the body shows at `heading`, as a share of its front width. */
export function widthAt(revolve: Revolve, heading: number): number {
  const a = (heading * Math.PI) / 180;
  return Math.hypot(Math.cos(a), revolve.depth * Math.sin(a));
}

/**
 * The front shapes `shapes` of a round component, turned to `heading`
 * degrees (0 faces the camera, 90 screen right, 180 away; `turned` in
 * `anchors.ts`). Heading 0 gives them back.
 */
export function revolve(
  shapes: readonly GeometryShape[],
  spec: Revolve,
  heading: number,
): GeometryShape[] {
  const polygons = shapes.flatMap((s) => flatten(s.path));
  const rows = profileOf(polygons, spec);
  const a = (heading * Math.PI) / 180;
  const cos = Math.cos(a);
  const sin = Math.sin(a);
  const d = spec.depth;
  const width = widthAt(spec, heading);
  // Past a quarter turn the outline is seen from behind: mirrored.
  const across = cos < 0 ? -width : width;

  // Where the row's middle goes: off the axis, it turns round it, and nears or leaves the camera.
  const middle = (row: Row): { x: number; dy: number } => {
    const off = row.cx - spec.axisX;
    return { x: spec.axisX + off * cos, dy: VIEW_SQUASH * off * sin };
  };

  // A surface point's outward normal, turned: across the screen, and towards the camera.
  const normalX = (phi: number): number => Math.sin(phi) * cos + (Math.cos(phi) / d) * sin;
  const facingAt = (phi: number): boolean =>
    -Math.sin(phi) * sin + (Math.cos(phi) / d) * cos > -1e-9;
  // The edge a point facing away went round: of the two, the one on its side.
  const rim = Math.atan2(cos, d * sin);
  const edge = (side: number): number => (normalX(rim) * side >= 0 ? rim : rim + Math.PI);

  const outline = (x: number, y: number): readonly [number, number] => {
    const row = rowAt(rows, y);
    const m = middle(row);
    return [m.x + (x - row.cx) * across, y + m.dy];
  };

  const surface = (x: number, y: number): readonly [number, number] => {
    const row = rowAt(rows, y);
    const m = middle(row);
    if (row.r <= 0) return [m.x, y + m.dy];
    const u = (x - row.cx) / row.r;
    const phi = Math.asin(Math.max(-1, Math.min(1, u)));
    // Past the edge (a control point), the overshoot rides along with the edge.
    const over = (x - row.cx - row.r * Math.sin(phi)) * across;
    const at = facingAt(phi) ? phi : edge(normalX(phi));
    const bx = row.r * Math.sin(at);
    const by = d * row.r * Math.cos(at);
    const tx = bx * cos + by * sin;
    const ty = -bx * sin + by * cos;
    const before = d * row.r * Math.cos(phi);
    return [m.x + tx + over, y + m.dy + VIEW_SQUASH * (before - ty)];
  };

  const facing = (x: number, y: number): boolean => {
    const row = rowAt(rows, y);
    if (row.r <= 0) return true;
    return facingAt(Math.asin(Math.max(-1, Math.min(1, (x - row.cx) / row.r))));
  };

  return shapes.flatMap((shape): GeometryShape[] => {
    const own = flatten(shape.path);
    if (spans(own, rows)) {
      return [{ ...shape, path: mapPath(shape.path, outline) }];
    }
    if (!own.flat().some((p) => facing(p.x, p.y))) return [];
    return [{ ...shape, path: mapPath(shape.path, surface) }];
  });
}
