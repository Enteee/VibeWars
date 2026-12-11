/**
 * Authored vector geometry for characters (#4912, epic #4910 Stage 1).
 *
 * A character is a list of shape groups, each a list of closed vector
 * shapes, in **character units**: the feet stand at the origin, `x` runs
 * to the figure's screen right, `y` runs **up**, and 1 unit is the body
 * radius. Nothing here is a pixel: a renderer multiplies by its own
 * scale, so the same definition bakes at 1× and 2× with exactly scaled
 * bounds. The camera is the game's (`../camera.ts`): heights are drawn
 * 1:1, a round cross-section is an ellipse `VIEW_SQUASH` as tall as it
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
import { VIEW_SQUASH } from "../camera.js";

/**
 * A named colour of the character. `team` is the side's colour, or a
 * worn cape's main colour on the cape, and `trim` that cape's trim
 * (#5121); the rest are the figure's own, resolved by the renderer's
 * palette.
 */
export type ToneId =
  | "team"
  | "trim"
  | "cloth"
  | "lining"
  | "accent"
  | "skin"
  | "steel"
  | "wood"
  | "leather"
  | "bone"
  | "magic"
  | "ink"
  | "light";

/**
 * How a surface takes the light (`materials/library.ts`): cloth is soft,
 * metal is hard and bright, gold warm and bright, magic glows. `flat` is
 * a plain fill, for folds, shadows and highlights that are authored as
 * their own paths.
 */
export type MaterialKind =
  "cloth" | "leather" | "metal" | "skin" | "wood" | "gold" | "bone" | "magic" | "flat";

/**
 * The surface a shape stands for, so the light can bend over it: a flat
 * panel, a cylinder standing up (a sleeve, the robe), a dome (a head, a
 * hand). `lighting.ts` shades by it.
 */
export type NormalHint = "flat" | "cylinder" | "dome";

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
  readonly normal: NormalHint;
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
