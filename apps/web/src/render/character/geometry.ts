/**
 * Authored vector geometry for characters (#4912, epic #4910 Stage 1).
 *
 * A character is a list of shape groups, each a list of closed vector
 * shapes, in **character units**: the feet stand at the origin, `x` runs
 * to the figure's screen right, `y` runs **up**, and 1 unit is the body
 * radius. Nothing here is a pixel: a renderer multiplies by its own
 * scale, so the same definition bakes at 1× and 2× with exactly scaled
 * bounds. The camera is the game's high-angle view: heights are drawn
 * 1:1, a round cross-section is an ellipse `STACK_SQUASH` as tall as it
 * is wide.
 *
 * Pure TS: no DOM, no Phaser, so tests, Node scripts and a future 3D
 * backend can read the same definitions.
 */

import {
  ellipsePath,
  isClosed,
  pathBounds,
  type Bounds,
  type PathCommand,
} from "../vector/path.js";

/**
 * A named colour of the character. `team` is the side's colour; the rest
 * are the figure's own, resolved by the renderer's palette.
 */
export type ToneId =
  "team" | "cloth" | "lining" | "accent" | "skin" | "steel" | "wood" | "leather" | "ink" | "light";

/**
 * How a surface takes the light. The renderer turns a material into a
 * gradient along the light direction: cloth is soft, metal is hard and
 * bright, `flat` is a plain fill (for folds, shadows and highlights that
 * are authored as their own paths).
 */
export type MaterialKind = "cloth" | "leather" | "metal" | "skin" | "wood" | "flat";

export interface MaterialRef {
  readonly material: MaterialKind;
  readonly tone: ToneId;
  /** Multiplies the tone's lightness: a fold is below 1, a ridge above. */
  readonly shade?: number;
  /** Opacity, 1 when absent. Folds and highlights are translucent. */
  readonly alpha?: number;
}

export interface StrokeDefinition {
  readonly tone: ToneId;
  /** Line width in character units. */
  readonly width: number;
  readonly alpha?: number;
}

export interface VectorShape {
  readonly id: string;
  readonly path: readonly PathCommand[];
  readonly fill?: MaterialRef;
  readonly stroke?: StrokeDefinition;
  /** Draw order inside the group: lower is drawn first. */
  readonly depth: number;
  /** A named point another component attaches to. */
  readonly anchor?: string;
}

export interface ShapeGroup {
  readonly id: string;
  readonly shapes: readonly VectorShape[];
  /** Draw order of the group: lower is drawn first (further from the camera). */
  readonly depth: number;
  /** Part of the character's silhouette; a group that is not (a cast glow) draws no outline. */
  readonly outlined?: boolean;
}

/** Where the light comes from, as a screen angle: 315° is the upper left (visual-style.md §2). */
export const LIGHT_AZIMUTH_DEG = 315;

/**
 * How much a round cross-section is squashed on screen, the stacker's
 * `STACK_SQUASH`: the same camera, so a vector figure stands beside a
 * stacked one.
 */
export const VIEW_SQUASH = 0.82;

/** The bounds of every shape of every group together. */
export function groupsBounds(groups: readonly ShapeGroup[]): Bounds {
  let b: Bounds = { minX: Infinity, minY: Infinity, maxX: -Infinity, maxY: -Infinity };
  for (const g of groups) {
    for (const s of g.shapes) {
      const sb = pathBounds(s.path);
      b = {
        minX: Math.min(b.minX, sb.minX),
        minY: Math.min(b.minY, sb.minY),
        maxX: Math.max(b.maxX, sb.maxX),
        maxY: Math.max(b.maxY, sb.maxY),
      };
    }
  }
  return b;
}

/** Throws on the first filled shape whose path is not closed. */
export function assertClosed(groups: readonly ShapeGroup[]): void {
  for (const g of groups) {
    for (const s of g.shapes) {
      if (s.fill !== undefined && !isClosed(s.path)) {
        throw new Error(`character shape ${g.id}/${s.id} is filled but its path is not closed`);
      }
    }
  }
}

/** The same transform on every shape of a group. */
export function mapGroup(
  group: ShapeGroup,
  f: (path: readonly PathCommand[]) => PathCommand[],
): ShapeGroup {
  return { ...group, shapes: group.shapes.map((s) => ({ ...s, path: f(s.path) })) };
}
/**
 * A round cross-section as the camera sees it: an ellipse `r` wide and
 * `r * VIEW_SQUASH` tall.
 */
export function discPath(cx: number, cy: number, r: number): PathCommand[] {
  return ellipsePath(cx, cy, r, r * VIEW_SQUASH);
}

/**
 * How each material turns into a gradient along the light: `lit` and
 * `dark` multiply the tone's lightness at the lit and the shaded end.
 * Metal is hard: a bright band near the lit end, then a quick fall to
 * dark. `flat` is a plain fill. The PoC's stylised model; the material
 * system proper is #4914.
 */
export const MATERIAL_SHADING: Readonly<
  Record<MaterialKind, { readonly lit: number; readonly dark: number; readonly hard: boolean }>
> = {
  cloth: { lit: 1.14, dark: 0.78, hard: false },
  leather: { lit: 1.08, dark: 0.74, hard: false },
  metal: { lit: 1.5, dark: 0.6, hard: true },
  skin: { lit: 1.1, dark: 0.84, hard: false },
  wood: { lit: 1.1, dark: 0.72, hard: false },
  flat: { lit: 1, dark: 1, hard: false },
};
