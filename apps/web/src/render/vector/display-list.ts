/**
 * What authored vector art draws (#4925): a list of fills, strokes,
 * gradients and clipped groups in world units, built as plain data and
 * painted onto a 2D canvas. A component returns one; nothing in it knows
 * of Phaser, so a test reads what a component draws.
 */

import { boxesMeet, grownBox, pathBox, type Box, type Path, type Point } from "./path.js";

/** One thing drawn. */
export type Paint =
  | {
      readonly kind: "fill";
      readonly path: Path;
      readonly colour: number;
      readonly alpha: number;
      /** `evenodd` for a shape with holes. */
      readonly rule: "nonzero" | "evenodd";
    }
  | {
      readonly kind: "stroke";
      readonly path: Path;
      readonly colour: number;
      readonly alpha: number;
      readonly width: number;
      readonly round: boolean;
    }
  | {
      /** A fill graded from `from` to `to`, `stops` along it. */
      readonly kind: "gradient";
      readonly path: Path;
      readonly from: Point;
      readonly to: Point;
      readonly stops: readonly {
        readonly at: number;
        readonly colour: number;
        readonly alpha: number;
      }[];
    }
  | {
      /** `paints`, drawn only inside `path`; a fine one only at a fine scale. */
      readonly kind: "clip";
      readonly path: Path;
      readonly paints: readonly Placed[];
    };

export const fill = (
  path: Path,
  colour: number,
  alpha = 1,
  rule: "nonzero" | "evenodd" = "nonzero",
): Paint => ({
  kind: "fill",
  path,
  colour,
  alpha,
  rule,
});

export const stroke = (
  path: Path,
  colour: number,
  width: number,
  alpha = 1,
  round = true,
): Paint => ({
  kind: "stroke",
  path,
  colour,
  alpha,
  width,
  round,
});

export const clip = (path: Path, paints: readonly Placed[]): Paint => ({
  kind: "clip",
  path,
  paints,
});

/** The box a paint stays inside. */
export function paintBox(paint: Paint): Box {
  const box = pathBox(paint.path);
  return paint.kind === "stroke" ? grownBox(box, paint.width / 2 + 1) : box;
}

/**
 * A paint and the box it stays in, for a tile to find what reaches it.
 * A fine one is a detail (a hairline, a fleck, a blade): it is left out
 * of a bake coarser than `FINE_SCALE`, so a distant zoom draws simpler
 * rather than smaller (§9).
 */
export interface Placed {
  readonly paint: Paint;
  readonly box: Box;
  readonly fine: boolean;
}

/** The coarsest bake, px per world unit, that still draws fine details. */
export const FINE_SCALE = 1.2;

export function placed(paint: Paint, fine = false): Placed {
  return { paint, box: paintBox(paint), fine };
}

/** Adds `paint` to `list`. */
export function put(list: Placed[], paint: Paint, fine = false): void {
  list.push(placed(paint, fine));
}

/** `0xRRGGBB` and `alpha` as a canvas colour. */
export function cssColour(colour: number, alpha = 1): string {
  const [r, g, b] = [(colour >> 16) & 0xff, (colour >> 8) & 0xff, colour & 0xff];
  return alpha >= 1
    ? `rgb(${String(r)},${String(g)},${String(b)})`
    : `rgba(${String(r)},${String(g)},${String(b)},${String(alpha)})`;
}

/** Traces `path` on `context`. */
function trace(context: CanvasRenderingContext2D, path: Path): void {
  context.beginPath();
  for (const command of path) {
    switch (command.op) {
      case "move":
        context.moveTo(command.x, command.y);
        break;
      case "line":
        context.lineTo(command.x, command.y);
        break;
      case "quad":
        context.quadraticCurveTo(command.cx, command.cy, command.x, command.y);
        break;
      case "cubic":
        context.bezierCurveTo(
          command.c1x,
          command.c1y,
          command.c2x,
          command.c2y,
          command.x,
          command.y,
        );
        break;
      case "close":
        context.closePath();
        break;
    }
  }
}

/**
 * Paints `paint` on `context`, which is already set to world units;
 * inside a clip, a fine detail only when `fine`.
 */
export function paintOn(context: CanvasRenderingContext2D, paint: Paint, fine: boolean): void {
  switch (paint.kind) {
    case "fill":
      trace(context, paint.path);
      context.fillStyle = cssColour(paint.colour, paint.alpha);
      context.fill(paint.rule);
      return;
    case "stroke":
      trace(context, paint.path);
      context.strokeStyle = cssColour(paint.colour, paint.alpha);
      context.lineWidth = paint.width;
      context.lineCap = paint.round ? "round" : "butt";
      context.lineJoin = paint.round ? "round" : "miter";
      context.stroke();
      return;
    case "gradient": {
      const gradient = context.createLinearGradient(
        paint.from.x,
        paint.from.y,
        paint.to.x,
        paint.to.y,
      );
      for (const stop of paint.stops) {
        gradient.addColorStop(stop.at, cssColour(stop.colour, stop.alpha));
      }
      trace(context, paint.path);
      context.fillStyle = gradient;
      context.fill();
      return;
    }
    case "clip":
      context.save();
      trace(context, paint.path);
      context.clip();
      for (const inner of paint.paints) {
        if (fine || !inner.fine) {
          paintOn(context, inner.paint, fine);
        }
      }
      context.restore();
      return;
  }
}

/**
 * Paints, in order, every paint of `list` that reaches `box`, onto a
 * canvas showing `box` at `scale` px per world unit.
 */
export function paintBoxOf(
  context: CanvasRenderingContext2D,
  list: readonly Placed[],
  box: Box,
  scale: number,
): void {
  context.save();
  context.setTransform(scale, 0, 0, scale, -box.left * scale, -box.top * scale);
  const fine = scale >= FINE_SCALE;
  for (const { paint, box: reach, fine: detail } of list) {
    if ((fine || !detail) && boxesMeet(reach, box)) {
      paintOn(context, paint, fine);
    }
  }
  context.restore();
}
