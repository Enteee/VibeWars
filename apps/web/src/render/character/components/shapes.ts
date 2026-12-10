/**
 * Shape helpers any character definition builds its components from
 * (#4919, the start of #4922's component library): materials by
 * reference, closed shapes in character units, and the paths a body's
 * cloth, folds, cuffs and flat-lying blades are made of.
 */
import { project, ringArc } from "../../camera.js";
import { mirrorX, path, translatePath, type PathCommand } from "../../vector/path.js";
import type { GeometryShape, MaterialDefinition } from "../definition.js";
import type { MaterialRef, NormalHint, ToneId } from "../geometry.js";

/**
 * A definition's materials, registered as its shapes use them: `shape`
 * makes a shape in a material, `materials` lists every one used.
 */
export interface MaterialTable {
  /** The material's id, registering it the first time it is used. */
  readonly material: (ref: MaterialRef) => string;
  readonly shape: (
    id: string,
    p: readonly PathCommand[],
    fill: MaterialRef,
    depth: number,
    normal: NormalHint,
  ) => GeometryShape;
  readonly materials: () => MaterialDefinition[];
}

/** An empty table of materials, for one definition. */
export function materialTable(): MaterialTable {
  const byId = new Map<string, MaterialDefinition>();
  const material = (ref: MaterialRef): string => {
    const id = [
      ref.material,
      ref.tone,
      ...(ref.shade === undefined ? [] : [`shade-${String(ref.shade)}`]),
      ...(ref.alpha === undefined ? [] : [`alpha-${String(ref.alpha)}`]),
    ].join("-");
    byId.set(id, { id, ...ref });
    return id;
  };
  return {
    material,
    shape: (id, p, fill, depth, normal) => ({
      id,
      path: p,
      material: material(fill),
      depth,
      normal,
    }),
    materials: () => [...byId.values()],
  };
}

export const cloth = (tone: ToneId, shade?: number): MaterialRef =>
  shade === undefined ? { material: "cloth", tone } : { material: "cloth", tone, shade };
export const fold = (alpha: number): MaterialRef => ({ material: "flat", tone: "ink", alpha });
export const ridge = (alpha: number): MaterialRef => ({ material: "flat", tone: "light", alpha });
export const flat = (tone: ToneId, alpha?: number): MaterialRef =>
  alpha === undefined ? { material: "flat", tone } : { material: "flat", tone, alpha };
/** The cast's light: it glows, so shadow and occlusion leave it alone. */
export const magic = (alpha: number): MaterialRef => ({ material: "magic", tone: "magic", alpha });

/** The shapes moved by (`dx`, `dy`). */
export function moved(shapes: readonly GeometryShape[], dx: number, dy: number): GeometryShape[] {
  return shapes.map((s) => ({ ...s, path: translatePath(s.path, dx, dy) }));
}

/** The rear view of front-authored shapes: the same camera, the figure turned round. */
export function rear(shapes: readonly GeometryShape[]): GeometryShape[] {
  return shapes.map((s) => ({ ...s, path: mirrorX(s.path) }));
}

/**
 * A closed shape lying in the world, from world points `[x, y, z]`: a
 * start, then two cubics out and back as control, control, end. The
 * camera draws it: a blade lying flat is squashed like a ring.
 */
export type World = readonly [number, number, number];
export function flatPath(
  points: readonly [World, World, World, World, World, World, World],
): PathCommand[] {
  const at = ([x, y, z]: World): { readonly x: number; readonly y: number } => project({ x, y, z });
  const [p0, p1, p2, p3, p4, p5, p6] = points;
  const [a, b, c, d, e, f, g] = [at(p0), at(p1), at(p2), at(p3), at(p4), at(p5), at(p6)];
  return path()
    .move(a.x, a.y)
    .cubic(b.x, b.y, c.x, c.y, d.x, d.y)
    .cubic(e.x, e.y, f.x, f.y, g.x, g.y)
    .close()
    .done();
}

/** A tapered fold: a sliver from a point to a short base, bowed by `bow`. */
export function sliver(
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  width: number,
  bow: number,
): PathCommand[] {
  const mx = (x0 + x1) / 2 + bow;
  const my = (y0 + y1) / 2;
  return path()
    .move(x0, y0)
    .quad(mx - width / 4, my, x1 - width / 2, y1)
    .line(x1 + width / 2, y1)
    .quad(mx + width / 4, my, x0, y0)
    .close()
    .done();
}

/** Paths, and the cubics of a `ringArc`, as one path. */
export function join(...parts: (readonly PathCommand[])[]): PathCommand[] {
  return parts.flat();
}

export const CLOSE: readonly PathCommand[] = [{ op: "close" }];

/**
 * The angle (see `ringPoint`) of the near half of a ring of radius `r`
 * at screen `x` from its centre.
 */
export const nearAngle = (x: number, r: number): number =>
  Math.acos(Math.max(-1, Math.min(1, x / r)));

/**
 * Where the camera sees the front of a round body of radius `r` at
 * height `z`, at screen `x`: the point nearest the camera at that `x`.
 * Folds, ridges and the sash lie on the surface, so they bend with it.
 */
export function onFront(
  x: number,
  z: number,
  r: number,
): { readonly x: number; readonly y: number } {
  return project({ x, y: Math.sqrt(Math.max(0, r * r - x * x)), z });
}

/** A band round a limb hanging straight down: a cuff or a bracer, `top` to `bottom`. */
export function cuff(cx: number, top: number, bottom: number, r: number): PathCommand[] {
  return join(
    path()
      .move(cx - r, top)
      .done(),
    ringArc(cx, top, r, Math.PI, 0),
    path()
      .line(cx + r, bottom)
      .done(),
    ringArc(cx, bottom, r, 0, Math.PI),
    CLOSE,
  );
}

/**
 * A rectangle lying on the front of a round body of radius `r`, `x0`..`x1`
 * across, `z0`..`z1` up: its top and bottom edges bend with the surface,
 * so a wide one dips at the front as the camera sees it.
 */
export function onPlate(x0: number, x1: number, z0: number, z1: number, r: number): PathCommand[] {
  const steps = 6;
  const p = path();
  for (let i = 0; i <= steps; i += 1) {
    const at = onFront(x0 + ((x1 - x0) * i) / steps, z1, r);
    if (i === 0) p.move(at.x, at.y);
    else p.line(at.x, at.y);
  }
  for (let i = steps; i >= 0; i -= 1) {
    const at = onFront(x0 + ((x1 - x0) * i) / steps, z0, r);
    p.line(at.x, at.y);
  }
  return p.close().done();
}
