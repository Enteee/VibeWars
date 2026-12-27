/**
 * Authored vector geometry, the one home of the path shape both
 * Character 2.0 (#4912, in character units) and Map 2.0 (#4925, in world
 * units) draw from: paths of straight and curved pieces, their bounds and
 * transforms. Plain data, no DOM and no Phaser, and deterministic: the
 * same inputs, and the same seed, always give the same path.
 */

export interface Point {
  readonly x: number;
  readonly y: number;
}

/** One piece of a path, as a canvas or an SVG `d` has them. */
/** One drawing command. A filled path must end in `close`. */
export type PathCommand =
  | { readonly op: "move"; readonly x: number; readonly y: number }
  | { readonly op: "line"; readonly x: number; readonly y: number }
  | {
      readonly op: "quad";
      readonly cx: number;
      readonly cy: number;
      readonly x: number;
      readonly y: number;
    }
  | {
      readonly op: "cubic";
      readonly c1x: number;
      readonly c1y: number;
      readonly c2x: number;
      readonly c2y: number;
      readonly x: number;
      readonly y: number;
    }
  | { readonly op: "close" };

/** A path: one or more sub-paths, each opened by a `move`. */
export type Path = readonly PathCommand[];

/** An axis-aligned box. */
export interface Box {
  readonly left: number;
  readonly top: number;
  readonly right: number;
  readonly bottom: number;
}

export interface Bounds {
  readonly minX: number;
  readonly minY: number;
  readonly maxX: number;
  readonly maxY: number;
}

/** Points along a cubic, enough that the bounds are within 1/1000 unit. */
const CURVE_STEPS = 24;

/**
 * The bounds of a path, the curves included: sampled, so a cubic's bulge
 * past its end points counts.
 */
export function pathBounds(path: readonly PathCommand[]): Bounds {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  const take = (x: number, y: number): void => {
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  };
  let px = 0;
  let py = 0;
  for (const c of path) {
    switch (c.op) {
      case "move":
      case "line":
        take(c.x, c.y);
        px = c.x;
        py = c.y;
        break;
      case "quad":
        for (let i = 1; i <= CURVE_STEPS; i++) {
          const t = i / CURVE_STEPS;
          const u = 1 - t;
          take(
            u * u * px + 2 * u * t * c.cx + t * t * c.x,
            u * u * py + 2 * u * t * c.cy + t * t * c.y,
          );
        }
        px = c.x;
        py = c.y;
        break;
      case "cubic":
        for (let i = 1; i <= CURVE_STEPS; i++) {
          const t = i / CURVE_STEPS;
          const u = 1 - t;
          take(
            u * u * u * px + 3 * u * u * t * c.c1x + 3 * u * t * t * c.c2x + t * t * t * c.x,
            u * u * u * py + 3 * u * u * t * c.c1y + 3 * u * t * t * c.c2y + t * t * t * c.y,
          );
        }
        px = c.x;
        py = c.y;
        break;
      case "close":
        break;
    }
  }
  return { minX, minY, maxX, maxY };
}

/** True when a filled path is closed: an open filled path is an authoring error. */
export function isClosed(path: readonly PathCommand[]): boolean {
  return path.length > 1 && path[path.length - 1]?.op === "close";
}

/** Apply an affine map to every point of a path. */
export function mapPath(
  path: readonly PathCommand[],
  f: (x: number, y: number) => readonly [number, number],
): PathCommand[] {
  return path.map((c): PathCommand => {
    switch (c.op) {
      case "move":
      case "line": {
        const [x, y] = f(c.x, c.y);
        return { op: c.op, x, y };
      }
      case "quad": {
        const [cx, cy] = f(c.cx, c.cy);
        const [x, y] = f(c.x, c.y);
        return { op: "quad", cx, cy, x, y };
      }
      case "cubic": {
        const [c1x, c1y] = f(c.c1x, c.c1y);
        const [c2x, c2y] = f(c.c2x, c.c2y);
        const [x, y] = f(c.x, c.y);
        return { op: "cubic", c1x, c1y, c2x, c2y, x, y };
      }
      case "close":
        return c;
    }
  });
}

/** The path mirrored about the vertical axis. */
export function mirrorX(path: readonly PathCommand[]): PathCommand[] {
  return mapPath(path, (x, y) => [-x, y]);
}

export function translatePath(path: readonly PathCommand[], dx: number, dy: number): PathCommand[] {
  return mapPath(path, (x, y) => [x + dx, y + dy]);
}

/** The path turned `deg` degrees counter-clockwise about (ox, oy). */
export function rotatePath(
  path: readonly PathCommand[],
  deg: number,
  ox: number,
  oy: number,
): PathCommand[] {
  const a = (deg * Math.PI) / 180;
  const cos = Math.cos(a);
  const sin = Math.sin(a);
  return mapPath(path, (x, y) => {
    const dx = x - ox;
    const dy = y - oy;
    return [ox + dx * cos - dy * sin, oy + dx * sin + dy * cos];
  });
}

/** Scale about (ox, oy), separately per axis. */
export function scalePath(
  path: readonly PathCommand[],
  sx: number,
  sy: number,
  ox = 0,
  oy = 0,
): PathCommand[] {
  return mapPath(path, (x, y) => [ox + (x - ox) * sx, oy + (y - oy) * sy]);
}

/**
 * A small path builder, so a definition reads as drawing instructions.
 * Every method returns the builder; `done()` returns the commands.
 */
export class PathBuilder {
  private readonly commands: PathCommand[] = [];

  move(x: number, y: number): this {
    this.commands.push({ op: "move", x, y });
    return this;
  }

  line(x: number, y: number): this {
    this.commands.push({ op: "line", x, y });
    return this;
  }

  quad(cx: number, cy: number, x: number, y: number): this {
    this.commands.push({ op: "quad", cx, cy, x, y });
    return this;
  }

  cubic(c1x: number, c1y: number, c2x: number, c2y: number, x: number, y: number): this {
    this.commands.push({ op: "cubic", c1x, c1y, c2x, c2y, x, y });
    return this;
  }

  close(): this {
    this.commands.push({ op: "close" });
    return this;
  }

  done(): PathCommand[] {
    return this.commands.slice();
  }
}

export function path(): PathBuilder {
  return new PathBuilder();
}

/** Four cubics round an ellipse: the magic 0.5523 puts a Bézier on a circle. */
const KAPPA = 0.5523;

/**
 * A closed ellipse centred on (cx, cy), radii `rx` and `ry`, turned by
 * `angle` radians, as four cubics.
 */
export function ellipsePath(
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  angle = 0,
): PathCommand[] {
  const kx = rx * KAPPA;
  const ky = ry * KAPPA;
  const upright = path()
    .move(cx + rx, cy)
    .cubic(cx + rx, cy + ky, cx + kx, cy + ry, cx, cy + ry)
    .cubic(cx - kx, cy + ry, cx - rx, cy + ky, cx - rx, cy)
    .cubic(cx - rx, cy - ky, cx - kx, cy - ry, cx, cy - ry)
    .cubic(cx + kx, cy - ry, cx + rx, cy - ky, cx + rx, cy)
    .close()
    .done();
  return angle === 0 ? upright : rotatePath(upright, (angle * 180) / Math.PI, cx, cy);
}

/** A closed polygon through `points`. */
export function polygonPath(points: readonly Point[]): Path {
  const [first, ...rest] = points;
  if (first === undefined) {
    return [];
  }
  return [
    { op: "move", x: first.x, y: first.y },
    ...rest.map(({ x, y }): PathCommand => ({ op: "line", x, y })),
    { op: "close" },
  ];
}

/** An open polyline through `points`. */
export function polylinePath(points: readonly Point[]): Path {
  const [first, ...rest] = points;
  if (first === undefined) {
    return [];
  }
  return [
    { op: "move", x: first.x, y: first.y },
    ...rest.map(({ x, y }): PathCommand => ({ op: "line", x, y })),
  ];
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
    return n === 1 ? [{ op: "move", x: at(0).x, y: at(0).y }] : [];
  }
  const out: PathCommand[] = [{ op: "move", x: at(0).x, y: at(0).y }];
  for (let i = 0; i < (closed ? n : n - 1); i += 1) {
    const [p0, p1, p2, p3] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    out.push({
      op: "cubic",
      c1x: p1.x + (p2.x - p0.x) / 6,
      c1y: p1.y + (p2.y - p0.y) / 6,
      c2x: p2.x - (p3.x - p1.x) / 6,
      c2y: p2.y - (p3.y - p1.y) / 6,
      x: p2.x,
      y: p2.y,
    });
  }
  if (closed) {
    out.push({ op: "close" });
  }
  return out;
}

/** Every point `path` names, its control points too: its hull is inside their box. */
export function pathPoints(path: Path): readonly Point[] {
  return path.flatMap((command): Point[] => {
    switch (command.op) {
      case "move":
      case "line":
        return [{ x: command.x, y: command.y }];
      case "quad":
        return [
          { x: command.cx, y: command.cy },
          { x: command.x, y: command.y },
        ];
      case "cubic":
        return [
          { x: command.c1x, y: command.c1y },
          { x: command.c2x, y: command.c2y },
          { x: command.x, y: command.y },
        ];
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
  let [left, top, right, bottom] = [Infinity, Infinity, -Infinity, -Infinity];
  // Point by point, not through `pathPoints`: every paint asks for its box, and the lists cost more than the box (#5955).
  const reach = (x: number, y: number): void => {
    left = Math.min(left, x);
    top = Math.min(top, y);
    right = Math.max(right, x);
    bottom = Math.max(bottom, y);
  };
  for (const command of path) {
    switch (command.op) {
      case "move":
      case "line":
        reach(command.x, command.y);
        break;
      case "quad":
        reach(command.cx, command.cy);
        reach(command.x, command.y);
        break;
      case "cubic":
        reach(command.c1x, command.c1y);
        reach(command.c2x, command.c2y);
        reach(command.x, command.y);
        break;
      case "close":
        break;
    }
  }
  return left === Infinity
    ? { left: 0, top: 0, right: 0, bottom: 0 }
    : { left, top, right, bottom };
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

/**
 * What of `points` lies inside the convex polygon `convex` (Sutherland-Hodgman):
 * empty if they do not meet. Where `points` is concave the parts may be joined
 * by edges of no width, which no fill paints.
 */
export function cutToConvex(points: readonly Point[], convex: readonly Point[]): Point[] {
  const turn = Math.sign(signedArea(convex));
  let kept: Point[] = [...points];
  convex.forEach((from, i) => {
    const to = convex[(i + 1) % convex.length] ?? from;
    const side = ({ x, y }: Point): number =>
      turn * ((to.x - from.x) * (y - from.y) - (to.y - from.y) * (x - from.x));
    const before = kept;
    kept = [];
    before.forEach((point, j) => {
      const previous = before[(j + before.length - 1) % before.length] ?? point;
      const [here, back] = [side(point), side(previous)];
      if (here >= 0 !== back >= 0) {
        const t = back / (back - here);
        kept.push({
          x: previous.x + (point.x - previous.x) * t,
          y: previous.y + (point.y - previous.y) * t,
        });
      }
      if (here >= 0) {
        kept.push(point);
      }
    });
  });
  return kept;
}

/** How far `point` is from the polygon's outline. */
export function distanceToOutline(point: Point, points: readonly Point[]): number {
  let best = Infinity;
  points.forEach((a, i) => {
    best = Math.min(best, segmentDistance(point, a, points[(i + 1) % points.length] ?? a));
  });
  return best;
}

/** How far `point` is from the segment `a`-`b`. */
function segmentDistance(point: Point, a: Point, b: Point): number {
  const [dx, dy] = [b.x - a.x, b.y - a.y];
  const length = dx * dx + dy * dy;
  const t =
    length === 0
      ? 0
      : Math.max(0, Math.min(1, ((point.x - a.x) * dx + (point.y - a.y) * dy) / length));
  return Math.hypot(point.x - (a.x + t * dx), point.y - (a.y + t * dy));
}

/** World units on a side of an `outlineNear` bucket. */
const NEAR_BUCKET = 64;

/**
 * `distanceToOutline` for a point asked of the same polygon many times,
 * when only a distance under `reach` matters: exactly it, if under
 * `reach`, or at least `reach` otherwise. Each segment is looked at
 * only from the points that could be within `reach` of it (#4932).
 */
export function outlineNear(points: readonly Point[], reach: number): (point: Point) => number {
  const box = grownBox(boxOfPoints(points), reach);
  const columns = Math.max(1, Math.ceil((box.right - box.left) / NEAR_BUCKET));
  const rows = Math.max(1, Math.ceil((box.bottom - box.top) / NEAR_BUCKET));
  const buckets: [Point, Point][][] = Array.from({ length: columns * rows }, () => []);
  const column = (x: number): number =>
    Math.min(columns - 1, Math.floor((x - box.left) / NEAR_BUCKET));
  const row = (y: number): number => Math.min(rows - 1, Math.floor((y - box.top) / NEAR_BUCKET));
  points.forEach((a, i) => {
    const b = points[(i + 1) % points.length] ?? a;
    const reached = grownBox(boxOfPoints([a, b]), reach);
    for (let r = row(reached.top); r <= row(reached.bottom); r += 1) {
      for (let c = column(reached.left); c <= column(reached.right); c += 1) {
        buckets[r * columns + c]?.push([a, b]);
      }
    }
  });
  return (point) => {
    if (point.x < box.left || point.x > box.right || point.y < box.top || point.y > box.bottom) {
      return Infinity;
    }
    let best = Infinity;
    for (const [a, b] of buckets[row(point.y) * columns + column(point.x)] ?? []) {
      best = Math.min(best, segmentDistance(point, a, b));
    }
    return best;
  };
}

/** Several paths as one, for a fill with holes. */
export function joinPaths(paths: readonly Path[]): Path {
  return paths.flat();
}

/** Each sub-path of `path` as its corners; a curve as the chord to its end. */
export function pathRings(path: Path): readonly (readonly Point[])[] {
  const rings: Point[][] = [];
  let ring: Point[] = [];
  for (const command of path) {
    if (command.op === "close") {
      continue;
    }
    if (command.op === "move") {
      ring = [];
      rings.push(ring);
    }
    ring.push({ x: command.x, y: command.y });
  }
  return rings.filter(({ length }) => length >= 3);
}

/** A band's piece of a fill: its top edge left to right, then its bottom right to left. */
export type Strip = readonly [Point, Point, Point, Point];

/**
 * What `rings` enclose by the even-odd rule, as convex pieces: cut in
 * bands at every corner's y, each band holds the pieces between
 * alternate edges across it. The rings must not cross one another, as an
 * outline and its holes do not.
 */
export function evenOddStrips(rings: readonly (readonly Point[])[]): Strip[] {
  const edges: { readonly top: Point; readonly bottom: Point }[] = [];
  for (const ring of rings) {
    ring.forEach((a, i) => {
      const b = ring[(i + 1) % ring.length];
      if (b !== undefined && a.y !== b.y) {
        edges.push(a.y < b.y ? { top: a, bottom: b } : { top: b, bottom: a });
      }
    });
  }
  const ys = [...new Set(edges.flatMap(({ top, bottom }) => [top.y, bottom.y]))].sort(
    (a, b) => a - b,
  );
  const xAt = ({ top, bottom }: (typeof edges)[number], y: number): number =>
    top.x + ((bottom.x - top.x) * (y - top.y)) / (bottom.y - top.y);
  const strips: Strip[] = [];
  for (let k = 0; k + 1 < ys.length; k += 1) {
    const [high, low] = [ys[k] ?? 0, ys[k + 1] ?? 0];
    const across = edges
      .filter(({ top, bottom }) => top.y <= high && bottom.y >= low)
      .map((edge) => ({
        high: xAt(edge, high),
        low: xAt(edge, low),
        middle: xAt(edge, (high + low) / 2),
      }))
      .sort((a, b) => a.middle - b.middle);
    for (let i = 0; i + 1 < across.length; i += 2) {
      const [l, r] = [across[i], across[i + 1]];
      if (l !== undefined && r !== undefined) {
        strips.push([
          { x: l.high, y: high },
          { x: r.high, y: high },
          { x: r.low, y: low },
          { x: l.low, y: low },
        ]);
      }
    }
  }
  return strips;
}

/**
 * `insidePolygon(point, outline)` for an `outline` asked of many points, reading only
 * the sides in the point's row: a side out of it never crosses the ray the test casts.
 */
export function insideOf(outline: readonly Point[]): (point: Point) => boolean {
  const rows = new Map<number, [Point, Point][]>();
  outline.forEach((a, i) => {
    const b = outline[(i + outline.length - 1) % outline.length] ?? a;
    for (let row = rowOf(Math.min(a.y, b.y)); row <= rowOf(Math.max(a.y, b.y)); row += 1) {
      const sides = rows.get(row);
      if (sides === undefined) {
        rows.set(row, [[a, b]]);
      } else {
        sides.push([a, b]);
      }
    }
  });
  return (point) => {
    let inside = false;
    for (const [a, b] of rows.get(rowOf(point.y)) ?? []) {
      if (
        a.y > point.y !== b.y > point.y &&
        point.x < ((b.x - a.x) * (point.y - a.y)) / (b.y - a.y) + a.x
      ) {
        inside = !inside;
      }
    }
    return inside;
  };
}

const rowOf = (y: number): number => Math.floor(y / NEAR_BUCKET);
