/**
 * World-point arithmetic a definition's poses are built from (#4919):
 * anchors moved, and limbs swung about a joint forward or out.
 */
import type { WorldPoint } from "../../camera.js";

export const plus = (a: WorldPoint, b: WorldPoint): WorldPoint => ({
  x: a.x + b.x,
  y: a.y + b.y,
  z: a.z + b.z,
});
export const minus = (a: WorldPoint, b: WorldPoint): WorldPoint => ({
  x: a.x - b.x,
  y: a.y - b.y,
  z: a.z - b.z,
});

/** `p` turned about `pivot` so that what hung below it swings `deg` forward. */
export function pitch(p: WorldPoint, pivot: WorldPoint, deg: number): WorldPoint {
  const a = (deg * Math.PI) / 180;
  const d = minus(p, pivot);
  return plus(pivot, {
    x: d.x,
    y: d.y * Math.cos(a) - d.z * Math.sin(a),
    z: d.y * Math.sin(a) + d.z * Math.cos(a),
  });
}

/** `p` turned about `pivot` so that what hung below it swings `deg` out to `side` (1 the left, -1 the right). */
export function roll(p: WorldPoint, pivot: WorldPoint, deg: number, side: number): WorldPoint {
  const a = (deg * Math.PI) / 180;
  const d = minus(p, pivot);
  return plus(pivot, {
    x: d.x * Math.cos(a) - side * d.z * Math.sin(a),
    y: d.y,
    z: side * d.x * Math.sin(a) + d.z * Math.cos(a),
  });
}
