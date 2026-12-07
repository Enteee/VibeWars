/**
 * Authored vector geometry (#4925, epic #4915): paths of straight and
 * curved pieces in world units, the shapes Map 2.0's components are drawn
 * from. Plain data, no DOM and no Phaser, and deterministic: the same
 * inputs, and the same seed, always give the same path.
 */

export interface Point {
  readonly x: number;
  readonly y: number;
}

/** One piece of a path, as a canvas or an SVG `d` has them. */
export type PathCommand =
  | { readonly kind: "move"; readonly to: Point }
  | { readonly kind: "line"; readonly to: Point }
  | { readonly kind: "quad"; readonly control: Point; readonly to: Point }
  | { readonly kind: "cubic"; readonly c1: Point; readonly c2: Point; readonly to: Point }
  | { readonly kind: "close" };

/** A path: one or more sub-paths, each opened by a `move`. */
export type Path = readonly PathCommand[];

/** An axis-aligned box. */
export interface Box {
  readonly left: number;
  readonly top: number;
  readonly right: number;
  readonly bottom: number;
}

/** A closed polygon through `points`. */
export function polygonPath(points: readonly Point[]): Path {
  const [first, ...rest] = points;
  if (first === undefined) {
    return [];
  }
  return [
    { kind: "move", to: first },
    ...rest.map((to): PathCommand => ({ kind: "line", to })),
    { kind: "close" },
  ];
}

/** An open polyline through `points`. */
export function polylinePath(points: readonly Point[]): Path {
  const [first, ...rest] = points;
  if (first === undefined) {
    return [];
  }
  return [{ kind: "move", to: first }, ...rest.map((to): PathCommand => ({ kind: "line", to }))];
}

/**
 * A Catmull-Rom curve through `points` as cubic Béziers, closed or open:
 * a shore, a blob, a root's spine. An open one ends at its last point.
 */
export function smoothPath(points: readonly Point[], closed: boolean): Path {
  const n = points.length;
  const at = (i: number): Point => {
    const k = closed ? ((i % n) + n) % n : Math.max(0, Math.min(n - 1, i));
    const point = points[k];
    if (point === undefined) {
      throw new Error("smoothPath needs points");
    }
    return point;
  };
  if (n < 2) {
    return n === 1 ? [{ kind: "move", to: at(0) }] : [];
  }
  const path: PathCommand[] = [{ kind: "move", to: at(0) }];
  for (let i = 0; i < (closed ? n : n - 1); i += 1) {
    const [p0, p1, p2, p3] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    path.push({
      kind: "cubic",
      c1: { x: p1.x + (p2.x - p0.x) / 6, y: p1.y + (p2.y - p0.y) / 6 },
      c2: { x: p2.x - (p3.x - p1.x) / 6, y: p2.y - (p3.y - p1.y) / 6 },
      to: p2,
    });
  }
  if (closed) {
    path.push({ kind: "close" });
  }
  return path;
}

/** `path` moved by `dx`, `dy`. */
export function translatePath(path: Path, dx: number, dy: number): Path {
  const moved = (p: Point): Point => ({ x: p.x + dx, y: p.y + dy });
  return path.map((command): PathCommand => {
    switch (command.kind) {
      case "move":
      case "line":
        return { kind: command.kind, to: moved(command.to) };
      case "quad":
        return { kind: "quad", control: moved(command.control), to: moved(command.to) };
      case "cubic":
        return {
          kind: "cubic",
          c1: moved(command.c1),
          c2: moved(command.c2),
          to: moved(command.to),
        };
      case "close":
        return command;
    }
  });
}

/** Every point `path` names, its control points too: its hull is inside their box. */
export function pathPoints(path: Path): readonly Point[] {
  return path.flatMap((command): Point[] => {
    switch (command.kind) {
      case "move":
      case "line":
        return [command.to];
      case "quad":
        return [command.control, command.to];
      case "cubic":
        return [command.c1, command.c2, command.to];
      case "close":
        return [];
    }
  });
}

/** The box round `points`; an empty box at the origin for none. */
export function boxOfPoints(points: readonly Point[]): Box {
  if (points.length === 0) {
    return { left: 0, top: 0, right: 0, bottom: 0 };
  }
  let [left, top, right, bottom] = [Infinity, Infinity, -Infinity, -Infinity];
  for (const { x, y } of points) {
    left = Math.min(left, x);
    top = Math.min(top, y);
    right = Math.max(right, x);
    bottom = Math.max(bottom, y);
  }
  return { left, top, right, bottom };
}

/** The box `path` stays inside. */
export function pathBox(path: Path): Box {
  return boxOfPoints(pathPoints(path));
}

/** `box` grown by `by` on every side. */
export function grownBox(box: Box, by: number): Box {
  return {
    left: box.left - by,
    top: box.top - by,
    right: box.right + by,
    bottom: box.bottom + by,
  };
}

/** Whether two boxes share any area. */
export function boxesMeet(a: Box, b: Box): boolean {
  return a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
}

/** A seeded random source, uniform on [0, 1). */
export type Random = () => number;

/**
 * A random source seeded by `seed`: a string hashed (FNV-1a), then a
 * mulberry32 stream. The same seed always deals the same numbers.
 */
export function seededRandom(seed: string): Random {
  let hash = 0x811c9dc5;
  for (let i = 0; i < seed.length; i += 1) {
    hash = Math.imul(hash ^ seed.charCodeAt(i), 0x01000193) >>> 0;
  }
  let state = hash;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A number on [`low`, `high`) from `random`. */
export function between(random: Random, low: number, high: number): number {
  return low + random() * (high - low);
}

/**
 * An irregular closed blob round `centre`: an ellipse of radii `rx`, `ry`
 * through `n` points whose radius wanders by `jitter`, smoothed.
 */
export function blobPath(
  centre: Point,
  rx: number,
  ry: number,
  random: Random,
  n = 9,
  jitter = 0.3,
): Path {
  return smoothPath(blobPoints(centre, rx, ry, random, n, jitter), true);
}

/** The points `blobPath` smooths. */
export function blobPoints(
  centre: Point,
  rx: number,
  ry: number,
  random: Random,
  n = 9,
  jitter = 0.3,
): readonly Point[] {
  const turn = random() * Math.PI * 2;
  return Array.from({ length: n }, (_, i) => {
    const a = turn + (i / n) * Math.PI * 2 + (random() - 0.5) * (Math.PI / n);
    const k = 1 + (random() - 0.5) * 2 * jitter;
    return { x: centre.x + Math.cos(a) * rx * k, y: centre.y + Math.sin(a) * ry * k };
  });
}

/**
 * A cut stone: the quad `x`, `y`, `w`, `h` with its corners moved by up
 * to `jitter` and one or two nicks along each side, straight pieces.
 */
export function slabPoints(
  x: number,
  y: number,
  w: number,
  h: number,
  random: Random,
  jitter = 1.6,
): readonly Point[] {
  const corners = [
    { x, y },
    { x: x + w, y },
    { x: x + w, y: y + h },
    { x, y: y + h },
  ].map((p) => ({
    x: p.x + (random() - 0.5) * 2 * jitter,
    y: p.y + (random() - 0.5) * 2 * jitter,
  }));
  const points: Point[] = [];
  corners.forEach((a, i) => {
    const b = corners[(i + 1) % 4] ?? a;
    points.push(a);
    const nicks = 1 + Math.floor(random() * 2);
    const length = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    const [nx, ny] = [-(b.y - a.y) / length, (b.x - a.x) / length];
    for (let j = 1; j <= nicks; j += 1) {
      const t = j / (nicks + 1);
      const off = (random() - 0.5) * 2 * jitter * 0.7;
      points.push({ x: a.x + (b.x - a.x) * t + nx * off, y: a.y + (b.y - a.y) * t + ny * off });
    }
  });
  return points;
}

/** The signed area of a polygon: positive when its points turn clockwise on screen (y down). */
export function signedArea(points: readonly Point[]): number {
  let area = 0;
  points.forEach((a, i) => {
    const b = points[(i + 1) % points.length] ?? a;
    area += a.x * b.y - b.x * a.y;
  });
  return area / 2;
}

/** Whether `point` is inside the polygon `points` (even-odd). */
export function insidePolygon(point: Point, points: readonly Point[]): boolean {
  let inside = false;
  for (let i = 0, j = points.length - 1; i < points.length; j = i, i += 1) {
    const a = points[i];
    const b = points[j];
    if (a === undefined || b === undefined) {
      continue;
    }
    if (
      a.y > point.y !== b.y > point.y &&
      point.x < ((b.x - a.x) * (point.y - a.y)) / (b.y - a.y) + a.x
    ) {
      inside = !inside;
    }
  }
  return inside;
}

/** How far `point` is from the polygon's outline. */
export function distanceToOutline(point: Point, points: readonly Point[]): number {
  let best = Infinity;
  points.forEach((a, i) => {
    const b = points[(i + 1) % points.length] ?? a;
    const [dx, dy] = [b.x - a.x, b.y - a.y];
    const length = dx * dx + dy * dy;
    const t =
      length === 0
        ? 0
        : Math.max(0, Math.min(1, ((point.x - a.x) * dx + (point.y - a.y) * dy) / length));
    best = Math.min(best, Math.hypot(point.x - (a.x + t * dx), point.y - (a.y + t * dy)));
  });
  return best;
}

/** The cubic Bézier handle of a quarter circle, per unit radius. */
const KAPPA = 0.5523;

/** An ellipse round `centre`, radii `rx`, `ry`, turned by `angle` radians: four cubic arcs. */
export function ellipsePath(centre: Point, rx: number, ry: number, angle = 0): Path {
  const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
  const at = (x: number, y: number): Point => ({
    x: centre.x + x * cos - y * sin,
    y: centre.y + x * sin + y * cos,
  });
  const [kx, ky] = [rx * KAPPA, ry * KAPPA];
  return [
    { kind: "move", to: at(rx, 0) },
    { kind: "cubic", c1: at(rx, ky), c2: at(kx, ry), to: at(0, ry) },
    { kind: "cubic", c1: at(-kx, ry), c2: at(-rx, ky), to: at(-rx, 0) },
    { kind: "cubic", c1: at(-rx, -ky), c2: at(-kx, -ry), to: at(0, -ry) },
    { kind: "cubic", c1: at(kx, -ry), c2: at(rx, -ky), to: at(rx, 0) },
    { kind: "close" },
  ];
}

/** Several paths as one, for a fill with holes. */
export function joinPaths(paths: readonly Path[]): Path {
  return paths.flat();
}
