import type { Vec2 } from "@vibewars/game-core";

import type { Box } from "./layer-surfaces.js";

/**
 * A wall's top and its faces in the biome's baked stone (#3808, #4310,
 * docs/art/texture-pack-study.md): Graphics cannot fill with a pattern,
 * so each layer's tops are one tiled sprite of the top tile drawn through
 * a stencil of the tops as they show, and its faces one of the face tile
 * through a stencil of the faces, shaded darker towards their foot.
 */

/** How bright a wall face is at its foot, against its top edge (the study's 50 %). */
export const FACE_FOOT_SHADE = 0.5;

/**
 * How bright each corner of `polygon` is, a piece of the face that the
 * edge `from`-`to` sweeps from lift `low` up to `high`: `FACE_FOOT_SHADE`
 * at its foot to 1 at its top, by how far up the face the corner is.
 */
export function faceShades(
  polygon: readonly Vec2[],
  edge: { readonly from: Vec2; readonly to: Vec2 },
  low: number,
  high: number,
): readonly number[] {
  const { from, to } = edge;
  const run = to.x - from.x;
  return polygon.map(({ x, y }) => {
    const along = run === 0 ? 0 : (x - from.x) / run;
    const foot = from.y + (to.y - from.y) * along - low;
    const up = high <= low ? 1 : Math.max(0, Math.min(1, (foot - y) / (high - low)));
    return FACE_FOOT_SHADE + (1 - FACE_FOOT_SHADE) * up;
  });
}

/**
 * What of one wall draws in its layer's graphics, in draw order: its
 * front faces and its top, each as convex polygons in drawn coordinates.
 * `group` is the sprites it textures with: the layer's, or a tunnel's
 * when it is a piece faded with that tunnel's cover. One not `textured`,
 * a shut door in its own art, only shuts what it covers.
 */
export interface DrawnWall {
  readonly group: number | undefined;
  readonly textured: boolean;
  readonly faces: readonly (readonly Vec2[])[];
  readonly top: readonly (readonly Vec2[])[];
}

/** One step of a group's stencil: `open` lets the sprite through `polygons`, else it shuts them. */
export interface StencilStep {
  readonly open: boolean;
  readonly polygons: readonly (readonly Vec2[])[];
}

/**
 * The stencil steps that let `group`'s sprite of `part` show exactly
 * where that part of its walls shows: each opens, and what draws later
 * over an open one (a face in front, a top over a face, or another
 * group's piece) shuts again. Steps of one kind in a row are one step,
 * so a layer with no wall in front of another's top is a single step.
 */
export function stencilSteps(
  walls: readonly DrawnWall[],
  group: number | undefined,
  part: "faces" | "top",
): readonly StencilStep[] {
  const steps: { open: boolean; polygons: (readonly Vec2[])[] }[] = [];
  const opened: Box[] = [];
  const push = (open: boolean, polygons: readonly (readonly Vec2[])[]): void => {
    if (polygons.length === 0) {
      return;
    }
    const last = steps.at(-1);
    if (last?.open === open) {
      last.polygons.push(...polygons);
    } else {
      steps.push({ open, polygons: [...polygons] });
    }
  };
  const over = (polygons: readonly (readonly Vec2[])[]): readonly (readonly Vec2[])[] =>
    polygons.filter((polygon) => {
      const box = boxOfPoints(polygon);
      return box !== undefined && opened.some((top) => overlaps(top, box));
    });
  for (const wall of walls) {
    for (const drawn of ["faces", "top"] as const) {
      if (wall.textured && wall.group === group && drawn === part) {
        push(true, wall[drawn]);
        opened.push(...wall[drawn].flatMap((polygon) => boxOfPoints(polygon) ?? []));
      } else {
        push(false, over(wall[drawn]));
      }
    }
  }
  return steps;
}

/** The box round every point of `polygons`, or `undefined` for none. */
export function boxOfPoints(...polygons: readonly (readonly Vec2[])[]): Box | undefined {
  const points = polygons.flat();
  if (points.length === 0) {
    return undefined;
  }
  const xs = points.map(({ x }) => x);
  const ys = points.map(({ y }) => y);
  return {
    left: Math.min(...xs),
    top: Math.min(...ys),
    right: Math.max(...xs),
    bottom: Math.max(...ys),
  };
}

function overlaps(a: Box, b: Box): boolean {
  return a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
}
