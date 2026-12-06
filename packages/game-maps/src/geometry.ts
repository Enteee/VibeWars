import {
  distancePointToSegment,
  distancePointToSegmentXY,
  segment,
  segmentsIntersect,
  type Segment,
  type Vec2,
} from "@vibewars/game-core";

import type { Shape } from "./schema.js";

/**
 * A wall as either side of the wire holds it: a map file's `Wall`, or the
 * read-only descriptor a client receives, which needs the same segments
 * for its line-of-sight hints (#485).
 */
export type WallShape =
  | Readonly<Extract<Shape, { kind: "rect" }>>
  | { readonly kind: "polygon"; readonly points: readonly Vec2[] };

/**
 * Reduce any wall shape to the segment list the collision/LOS engine in
 * `@vibewars/game-core` actually consumes (see that package's
 * `geometry.ts` for why segments are the one shared primitive).
 */
export function wallToSegments(wall: WallShape): Segment[] {
  if (wall.kind === "rect") {
    const { x, y, width, height } = wall;
    const topLeft: Vec2 = { x, y };
    const topRight: Vec2 = { x: x + width, y };
    const bottomRight: Vec2 = { x: x + width, y: y + height };
    const bottomLeft: Vec2 = { x, y: y + height };
    return [
      segment(topLeft, topRight),
      segment(topRight, bottomRight),
      segment(bottomRight, bottomLeft),
      segment(bottomLeft, topLeft),
    ];
  }

  // Polygon: segments connecting each point to the next, closed back to
  // the first point.
  const segments: Segment[] = [];
  for (let i = 0; i < wall.points.length; i += 1) {
    const a = wall.points[i];
    const b = wall.points[(i + 1) % wall.points.length];
    if (a === undefined || b === undefined) {
      // Unreachable given the schema's `.min(3)`, but keeps this function
      // total under `noUncheckedIndexedAccess` without a non-null assertion.
      continue;
    }
    segments.push(segment(a, b));
  }
  return segments;
}

export function allWallSegments(walls: readonly WallShape[]): Segment[] {
  return walls.flatMap(wallToSegments);
}

/** The corners of a shape. */
export function shapeVertices(shape: WallShape): Vec2[] {
  return wallToSegments(shape).map((side) => side.a);
}

/** From how many points a polygon's sides are banded by height for `pointInShape`. */
const BANDED_FROM = 64;

/** A polygon's sides by horizontal band: each band lists the sides that reach into it. */
interface Bands {
  readonly top: number;
  readonly height: number;
  readonly sides: readonly (readonly number[])[];
}

/** Each banded polygon's bands, by its points: an outline is asked of thousands of times. */
const bandsOf = new WeakMap<readonly Vec2[], Bands>();

/**
 * The sides of the polygon `points` that may hold or cross height `y`,
 * the side from point `i` to the next as `i`: `undefined`, every side,
 * for a small polygon; for a roughened outline of hundreds of
 * points (#4369), only those of `y`'s band, each side listed in every
 * band its heights reach, a unit either way.
 */
function sidesNear(points: readonly Vec2[], y: number): readonly number[] | undefined {
  if (points.length < BANDED_FROM) {
    return undefined;
  }
  let bands = bandsOf.get(points);
  if (bands === undefined) {
    const ys = points.map((point) => point.y);
    const top = Math.min(...ys) - 1;
    const count = Math.ceil(points.length / 4);
    const height = (Math.max(...ys) + 1 - top) / count;
    const sides: number[][] = Array.from({ length: count }, () => []);
    points.forEach((a, i) => {
      const b = points[(i + 1) % points.length] ?? a;
      const first = Math.floor((Math.min(a.y, b.y) - 1 - top) / height);
      const last = Math.floor((Math.max(a.y, b.y) + 1 - top) / height);
      for (let band = Math.max(0, first); band <= Math.min(count - 1, last); band += 1) {
        sides[band]?.push(i);
      }
    });
    bands = { top, height, sides };
    bandsOf.set(points, bands);
  }
  return bands.sides[Math.floor((y - bands.top) / bands.height)] ?? [];
}

/** Each polygon's bounding box, by its points: most points asked of a wall are nowhere near it. */
const boxOf = new WeakMap<
  readonly Vec2[],
  { left: number; top: number; right: number; bottom: number }
>();

/** Whether `point` is outside the bounding box of the polygon `points` (#4815). */
function outsideBox(points: readonly Vec2[], point: Vec2): boolean {
  let box = boxOf.get(points);
  if (box === undefined) {
    const xs = points.map(({ x }) => x);
    const ys = points.map(({ y }) => y);
    box = {
      left: Math.min(...xs),
      top: Math.min(...ys),
      right: Math.max(...xs),
      bottom: Math.max(...ys),
    };
    boxOf.set(points, box);
  }
  return point.x < box.left || point.x > box.right || point.y < box.top || point.y > box.bottom;
}

/** Whether `point` is inside `shape`, its outline included. */
export function pointInShape(point: Vec2, shape: WallShape): boolean {
  if (shape.kind === "rect") {
    return (
      point.x >= shape.x &&
      point.y >= shape.y &&
      point.x <= shape.x + shape.width &&
      point.y <= shape.y + shape.height
    );
  }
  const { points } = shape;
  if (outsideBox(points, point)) {
    return false;
  }
  let inside = false;
  const near = sidesNear(points, point.y);
  const count = near?.length ?? points.length;
  for (let k = 0; k < count; k += 1) {
    const i = near === undefined ? k : (near[k] ?? 0);
    const a = points[i];
    const b = points[(i + 1) % points.length];
    if (a === undefined || b === undefined) {
      continue;
    }
    if (distancePointToSegmentXY(point.x, point.y, a.x, a.y, b.x, b.y) === 0) {
      return true;
    }
    if (
      a.y > point.y !== b.y > point.y &&
      point.x < a.x + ((point.y - a.y) / (b.y - a.y)) * (b.x - a.x)
    ) {
      inside = !inside;
    }
  }
  return inside;
}

/** Whether two shapes share any point, a shared edge included. */
export function shapesOverlap(first: WallShape, second: WallShape): boolean {
  const sides = wallToSegments(second);
  return (
    wallToSegments(first).some((side) => sides.some((other) => segmentsIntersect(side, other))) ||
    shapeVertices(first).some((point) => pointInShape(point, second)) ||
    shapeVertices(second).some((point) => pointInShape(point, first))
  );
}

/** Whether two segments cross, touching at an end not counted: a ramp may run along the edge. */
export function segmentsCross(first: Segment, second: Segment): boolean {
  const side = (point: Vec2, { a, b }: Segment): number =>
    Math.sign((b.x - a.x) * (point.y - a.y) - (b.y - a.y) * (point.x - a.x));
  return (
    side(first.a, second) * side(first.b, second) < 0 &&
    side(second.a, first) * side(second.b, first) < 0
  );
}

/** How far off an outline a point may be and still count as on it: a distance's rounding, not a reach. */
const ON_OUTLINE = 1e-6;

/** Whether `point` is inside `shape` and not on its outline. */
function pointInsideShape(point: Vec2, shape: WallShape): boolean {
  return (
    pointInShape(point, shape) &&
    wallToSegments(shape).every((side) => distancePointToSegment(point, side) > ON_OUTLINE)
  );
}

/** The points of a shape that tell whether it reaches into another: corners, mid-sides, centre. */
function probePoints(shape: WallShape): Vec2[] {
  const sides = wallToSegments(shape);
  const corners = sides.map((side) => side.a);
  const centre: Vec2 = {
    x: corners.reduce((sum, { x }) => sum + x, 0) / corners.length,
    y: corners.reduce((sum, { y }) => sum + y, 0) / corners.length,
  };
  return [
    ...corners,
    ...sides.map(({ a, b }) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 })),
    centre,
  ];
}

/**
 * Whether two shapes share more than an outline (#3665): a side crosses the
 * other's, or a corner, mid-side or centre of one lies strictly inside the
 * other. Shapes that only touch along an edge or at a corner do not.
 */
export function shapesOverlapInterior(first: WallShape, second: WallShape): boolean {
  const sides = wallToSegments(second);
  return (
    wallToSegments(first).some((side) => sides.some((other) => segmentsCross(side, other))) ||
    probePoints(first).some((point) => pointInsideShape(point, second)) ||
    probePoints(second).some((point) => pointInsideShape(point, first))
  );
}

/** Whether all of `shape` is inside a map of this size. */
export function shapeInBounds(shape: WallShape, width: number, height: number): boolean {
  return shapeVertices(shape).every(({ x, y }) => x >= 0 && y >= 0 && x <= width && y <= height);
}

/**
 * How far down the screen a side's outward unit normal must point for it to
 * face the camera (#4685): turned at most about 75 degrees from it. A side
 * turned further shows as a sliver, and a piece hung on it reads as floating.
 */
export const CAMERA_FACING_MIN = 0.25;

/**
 * The sides of `shape` that face the camera (#4297): those whose outward
 * normal points down the screen by at least `CAMERA_FACING_MIN`, the faces
 * a 2.5D wall shows. Either winding: the outward side follows from the
 * signed area.
 */
export function cameraFacingEdges(shape: WallShape): Segment[] {
  const sides = wallToSegments(shape);
  const area = sides.reduce((sum, { a, b }) => sum + a.x * b.y - b.x * a.y, 0);
  // With y down, a positive area winds clockwise on screen: outward is (dy, -dx).
  return sides.filter(({ a, b }) => {
    const down = area > 0 ? a.x - b.x : b.x - a.x;
    return down > 0 && down >= CAMERA_FACING_MIN * Math.hypot(b.x - a.x, b.y - a.y);
  });
}
