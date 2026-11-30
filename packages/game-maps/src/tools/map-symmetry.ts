import type { Vec2 } from "@vibewars/game-core";

import type { Symmetry } from "../roughen.js";

/**
 * A map's symmetry, for the roughening's mirror mode (#4369): a map
 * every team of which has the same ground gets the same organic edges,
 * one team's roughened and the rest its images, so roughening cannot
 * tip its balance.
 */

/** One shape the symmetry must take onto a shape: its kind, and its outline. */
export interface SymmetricShape {
  readonly kind: string;
  readonly points: readonly Vec2[];
}

/** How near an image's centre and area must come to a shape's to be it. */
const SAME_CENTRE = 2;
const SAME_AREA = 0.02;

/** The area and the centre of a closed polygon. */
function massOf(points: readonly Vec2[]): { readonly area: number; readonly centre: Vec2 } {
  let twice = 0;
  let x = 0;
  let y = 0;
  points.forEach((a, index) => {
    const b = points[(index + 1) % points.length] ?? a;
    const cross = a.x * b.y - b.x * a.y;
    twice += cross;
    x += (a.x + b.x) * cross;
    y += (a.y + b.y) * cross;
  });
  if (twice === 0) {
    const n = points.length || 1;
    return {
      area: 0,
      centre: {
        x: points.reduce((sum, p) => sum + p.x, 0) / n,
        y: points.reduce((sum, p) => sum + p.y, 0) / n,
      },
    };
  }
  return { area: Math.abs(twice / 2), centre: { x: x / (3 * twice), y: y / (3 * twice) } };
}

/** The turn by `angle` about `centre`. */
const turn =
  (centre: Vec2, angle: number): Symmetry =>
  ({ x, y }) => {
    const dx = x - centre.x;
    const dy = y - centre.y;
    return {
      x: centre.x + dx * Math.cos(angle) - dy * Math.sin(angle),
      y: centre.y + dx * Math.sin(angle) + dy * Math.cos(angle),
    };
  };

/**
 * The groups a map of `teams` teams may have about its middle, each its
 * own symmetries, the identity first: three teams turn by a third; two
 * mirror across the middle either way, or turn by a half. A map with
 * more than one is mirrored east to west, as the Warden's Gallery is.
 */
function candidates(
  width: number,
  height: number,
  teams: number,
): readonly (readonly Symmetry[])[] {
  const centre = { x: width / 2, y: height / 2 };
  const identity: Symmetry = (point) => point;
  if (teams !== 2) {
    return [
      Array.from({ length: teams }, (_, k) =>
        k === 0 ? identity : turn(centre, (2 * Math.PI * k) / teams),
      ),
    ];
  }
  return [
    [identity, ({ x, y }) => ({ x: width - x, y })],
    [identity, ({ x, y }) => ({ x, y: height - y })],
    [identity, turn(centre, Math.PI)],
  ];
}

/** Which of `shapes` the image of `shape` under `image` is, or -1. */
function imageIndex(
  shapes: readonly SymmetricShape[],
  shape: SymmetricShape,
  image: Symmetry,
): number {
  const { area, centre } = massOf(shape.points);
  const moved = image(centre);
  return shapes.findIndex((other) => {
    const mass = massOf(other.points);
    return (
      other.kind === shape.kind &&
      Math.hypot(mass.centre.x - moved.x, mass.centre.y - moved.y) <= SAME_CENTRE &&
      Math.abs(mass.area - area) <= SAME_AREA * Math.max(area, 1)
    );
  });
}

/**
 * The symmetries of a map `width` by `height` for `teams` teams under
 * which every one of `shapes` lands on a shape of its kind, identity
 * first; `undefined` if no group fits.
 */
export function findSymmetry(
  width: number,
  height: number,
  teams: number,
  shapes: readonly SymmetricShape[],
): readonly Symmetry[] | undefined {
  return candidates(width, height, teams).find((group) =>
    shapes.every((shape) => group.every((image) => imageIndex(shapes, shape, image) >= 0)),
  );
}

/**
 * For each of `shapes`, the first shape it is an image of under
 * `symmetry`, and that image: itself and the identity for a shape that
 * is no earlier one's image.
 */
export function orbits(
  shapes: readonly SymmetricShape[],
  symmetry: readonly Symmetry[],
): readonly { readonly of: number; readonly image: Symmetry }[] {
  return shapes.map((_, index) => {
    for (let earlier = 0; earlier < index; earlier++) {
      const from = shapes[earlier];
      const image = symmetry.find(
        (candidate) => from !== undefined && imageIndex(shapes, from, candidate) === index,
      );
      if (image !== undefined) {
        return { of: earlier, image };
      }
    }
    return { of: index, image: (point: Vec2) => point };
  });
}
