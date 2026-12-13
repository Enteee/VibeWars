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
      /** `paints`, drawn only inside `path`; each only in a bake that draws its level. */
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
 * How small a paint is (§9, §14.3): a form (a body, a patch, a worn
 * area), a detail on it (a clump, a crack, a heap of rubble) or a fine
 * touch (a hairline, a fleck, a blade). A bake too coarse for a level
 * leaves it out, so a distant zoom draws simpler rather than smaller.
 */
export type DetailLevel = "form" | "detail" | "fine";

/** A paint and the box it stays in, for a tile to find what reaches it, and its level. */
export interface Placed {
  readonly paint: Paint;
  readonly box: Box;
  readonly level: DetailLevel;
}

/**
 * The widest camera, CSS px per world unit, that still draws each level.
 * Readability follows the CSS zoom, not the display's pixel density, so
 * a 2x screen draws the same marks as a 1x one (#4996). In a 720 px tall
 * window the wide camera draws forms only, the near one details too and
 * the close one fine marks as well.
 */
export const DETAIL_ZOOMS: Readonly<Record<DetailLevel, number>> = {
  form: 0,
  detail: 1,
  fine: 1.3,
};

const LEVEL_RANK: Readonly<Record<DetailLevel, number>> = { form: 0, detail: 1, fine: 2 };

/** The finest level a camera at `zoom` CSS px per world unit draws. */
export function detailAt(zoom: number): DetailLevel {
  if (zoom >= DETAIL_ZOOMS.fine) {
    return "fine";
  }
  return zoom >= DETAIL_ZOOMS.detail ? "detail" : "form";
}

/** Whether a bake that draws up to `finest` draws `level`. */
export const draws = (level: DetailLevel, finest: DetailLevel): boolean =>
  LEVEL_RANK[level] <= LEVEL_RANK[finest];

export function placed(paint: Paint, level: DetailLevel = "form"): Placed {
  return { paint, box: paintBox(paint), level };
}

/** Adds `paint` to `list`. */
export function put(list: Placed[], paint: Paint, level: DetailLevel = "form"): void {
  list.push(placed(paint, level));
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
 * inside a clip, only the levels up to `finest` and the paints that reach
 * `box`, the part of the world the canvas shows: one clip can hold a
 * whole floor's fieldstones, thousands of them, so a tile paints only
 * its share (#5197).
 */
export function paintOn(
  context: CanvasRenderingContext2D,
  paint: Paint,
  box: Box,
  finest: DetailLevel,
): void {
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
        if (draws(inner.level, finest) && boxesMeet(inner.box, box)) {
          paintOn(context, inner.paint, box, finest);
        }
      }
      context.restore();
      return;
  }
}

/**
 * Paints, in order, every paint of `list` that reaches `box`, onto a
 * canvas showing `box` at `scale` px per world unit, levels up to `finest`.
 */
export function paintBoxOf(
  context: CanvasRenderingContext2D,
  list: readonly Placed[],
  box: Box,
  scale: number,
  finest: DetailLevel,
): void {
  paintBoxFrom(context, list, box, scale, finest, 0, Infinity);
}

/**
 * `paintBoxOf` from paint `from` of `list` on, stopping before the first
 * paint past `deadline`, a `performance.now()`, but for the first it
 * paints, so a call always gets on; where it stopped, `list.length` once
 * all is painted. A tile too dear for a frame bakes over frames (#5161).
 */
export function paintBoxFrom(
  context: CanvasRenderingContext2D,
  list: readonly Placed[],
  box: Box,
  scale: number,
  finest: DetailLevel,
  from: number,
  deadline: number,
): number {
  context.save();
  context.setTransform(scale, 0, 0, scale, -box.left * scale, -box.top * scale);
  let at = from;
  let painted = false;
  for (; at < list.length; at += 1) {
    const one = list[at];
    if (one !== undefined && draws(one.level, finest) && boxesMeet(one.box, box)) {
      if (painted && performance.now() > deadline) {
        break;
      }
      paintOn(context, one.paint, box, finest);
      painted = true;
    }
  }
  context.restore();
  return at;
}
