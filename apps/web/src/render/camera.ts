/**
 * The game's camera, written down once (#4971, Q303). Every map, the
 * stacker and the vector characters are drawn from this one view, and a
 * future card that needs the camera (anchors, direction geometry, a 3D
 * study) reads it here.
 *
 * The camera looks down on the world from high up and never turns. The
 * floor is drawn in plan: a point's ground `x` and `y` keep their
 * places, except that the ground's depth, towards and away from the
 * camera, is squashed by `VIEW_SQUASH`, so a round horizontal
 * cross-section (a hem, a belt, a pillar's top) is an ellipse
 * `VIEW_SQUASH` as tall as it is wide. Heights go straight up the screen
 * 1:1, `HEIGHT_SCALE`, exactly as the map lifts a deck by
 * `ELEVATION_STEP` and the stacker lifts a slice: a wall 40 units high
 * is 40 px tall. The near half of every ring therefore dips below its
 * side points by `r × VIEW_SQUASH`, and its far half rises as much; that
 * far half is the top surface a high camera sees.
 *
 * Coordinates here are a character's units (`character/geometry.ts`):
 * screen `x` to the right and screen `y` **up**. A point's ground `y`
 * runs towards the camera (down the screen, as the world's `y` does), so
 * its screen height is `z × HEIGHT_SCALE − y × VIEW_SQUASH`: the y-down
 * screen's `y × VIEW_SQUASH − z × HEIGHT_SCALE`, turned up.
 *
 * Pure TS: no DOM, no Phaser.
 */

import type { PathCommand, Point } from "./vector/path.js";

/** How tall a round horizontal cross-section is on screen, as a fraction of its width. */
export const VIEW_SQUASH = 0.82;

/** Screen units per unit of height: the map's 1:1 lift. */
export const HEIGHT_SCALE = 1;

/** A point of the world: ground `x` right, ground `y` towards the camera, `z` up. */
export interface WorldPoint {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

/** Where the camera draws a world point, screen `y` up. */
export function project(p: WorldPoint): Point {
  return { x: p.x, y: p.z * HEIGHT_SCALE - p.y * VIEW_SQUASH };
}

/**
 * The point of a horizontal circle centred over `(cx, 0)` at height `z`,
 * radius `r`, at `angle` radians: 0 is the screen's right, a quarter
 * turn the point nearest the camera, half a turn the left.
 */
export function ringPoint(cx: number, z: number, r: number, angle: number): Point {
  return project({ x: cx + r * Math.cos(angle), y: r * Math.sin(angle), z });
}

/**
 * The arc of a horizontal circle from `from` to `to` radians (see
 * `ringPoint`), as cubics with no opening `move`: append it to a path
 * that stands at `ringPoint(cx, z, r, from)`. At most a quarter turn a
 * cubic, which keeps it on the ellipse. `sag` pulls every piece down
 * the screen in its middle, by about `0.75 × sag`: a scalloped hem.
 */
export function ringArc(
  cx: number,
  z: number,
  r: number,
  from: number,
  to: number,
  sag = 0,
  pieces = Math.max(1, Math.ceil(Math.abs(to - from) / (Math.PI / 2) - 1e-9)),
): PathCommand[] {
  const step = (to - from) / pieces;
  const k = (4 / 3) * Math.tan(step / 4);
  // The tangent of the ring at `a`: d/da of `ringPoint`.
  const tangent = (a: number): Point => ({
    x: -r * Math.sin(a),
    y: -r * Math.cos(a) * VIEW_SQUASH * HEIGHT_SCALE,
  });
  const out: PathCommand[] = [];
  for (let i = 0; i < pieces; i += 1) {
    const a0 = from + step * i;
    const a1 = a0 + step;
    const p0 = ringPoint(cx, z, r, a0);
    const p1 = ringPoint(cx, z, r, a1);
    const t0 = tangent(a0);
    const t1 = tangent(a1);
    out.push({
      op: "cubic",
      c1x: p0.x + k * t0.x,
      c1y: p0.y + k * t0.y - sag,
      c2x: p1.x - k * t1.x,
      c2y: p1.y - k * t1.y - sag,
      x: p1.x,
      y: p1.y,
    });
  }
  return out;
}

/** A whole horizontal circle at height `z`, radius `r`: the ellipse the camera sees. */
export function ring(cx: number, z: number, r: number): PathCommand[] {
  const start = ringPoint(cx, z, r, 0);
  return [
    { op: "move", x: start.x, y: start.y },
    ...ringArc(cx, z, r, 0, Math.PI * 2),
    { op: "close" },
  ];
}
