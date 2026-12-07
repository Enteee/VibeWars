/**
 * A component's transform (#4913, epic #4910 §6): where its geometry
 * moves from where it was authored. A definition gives a component one,
 * and a pose gives it another; `assemble` applies both, in screen units,
 * about the component's anchor.
 */
import {
  mirrorX,
  rotatePath,
  scalePath,
  translatePath,
  type PathCommand,
  type Point,
} from "../vector/path.js";
import type { LayerId } from "./layers.js";

/**
 * Per-point offsets that bend a part instead of moving it whole: every
 * point moves across by `shear` times how far it is below `top`, as a
 * fraction of `top`, at most once. The hem of a robe swings, the waist
 * stays.
 */
export interface Deformation {
  readonly shear: number;
  readonly top: number;
}

export interface Transform {
  readonly translate?: Point;
  /** Degrees counter-clockwise on screen, about the anchor. */
  readonly rotate?: number;
  /** About the anchor, per axis. */
  readonly scale?: Point;
  /**
   * Across the body's axis: the geometry flips and a left anchor becomes the
   * right one. Only in a direction facing front or rear (heading 0 or 180):
   * turned, the body's left-right axis is screen depth, and a screen flip is
   * not its mirror. `defineCharacter` rejects it anywhere else.
   */
  readonly mirror?: boolean;
  /** Draws the component in another layer. */
  readonly layer?: LayerId;
  readonly deform?: Deformation;
  /** What changes in one direction: its fields replace this transform's there. */
  readonly directional?: Readonly<Record<string, Omit<Transform, "directional">>>;
}

/**
 * What a pose does to a component: a transform without `mirror`, which is
 * the component's own and a pose cannot change.
 */
export type PoseTransform = Omit<Transform, "mirror" | "directional"> & {
  readonly directional?: Readonly<Record<string, Omit<Transform, "mirror" | "directional">>>;
};

/** The transform as it applies in `direction`. */
export function inDirection(transform: Transform | undefined, direction: string): Transform {
  if (transform === undefined) return {};
  const { directional, ...base } = transform;
  return { ...base, ...directional?.[direction] };
}

/** Scale, then rotate, about `pivot`; then translate. */
export function placePath(
  p: readonly PathCommand[],
  transform: Transform,
  pivot: Point,
): PathCommand[] {
  let out = p.slice();
  if (transform.scale !== undefined) {
    out = scalePath(out, transform.scale.x, transform.scale.y, pivot.x, pivot.y);
  }
  if (transform.rotate !== undefined) {
    out = rotatePath(out, transform.rotate, pivot.x, pivot.y);
  }
  if (transform.translate !== undefined) {
    out = translatePath(out, transform.translate.x, transform.translate.y);
  }
  return out;
}

/** `mirrorX` when the transform mirrors. */
export function mirrorPath(p: readonly PathCommand[], transform: Transform): PathCommand[] {
  return transform.mirror === true ? mirrorX(p) : p.slice();
}

/** The path under a deformation (see `Deformation`). */
export function deformPath(
  p: readonly PathCommand[],
  deformation: Deformation | undefined,
): PathCommand[] {
  if (deformation === undefined || deformation.shear === 0) return p.slice();
  const { shear, top } = deformation;
  const k = (y: number): number => shear * Math.min(1, Math.max(0, 1 - y / top));
  return p.map((c) => {
    switch (c.op) {
      case "move":
      case "line":
        return { op: c.op, x: c.x + k(c.y), y: c.y };
      case "quad":
        return { op: "quad", cx: c.cx + k(c.cy), cy: c.cy, x: c.x + k(c.y), y: c.y };
      case "cubic":
        return {
          op: "cubic",
          c1x: c.c1x + k(c.c1y),
          c1y: c.c1y,
          c2x: c.c2x + k(c.c2y),
          c2y: c.c2y,
          x: c.x + k(c.y),
          y: c.y,
        };
      case "close":
        return c;
    }
  });
}
