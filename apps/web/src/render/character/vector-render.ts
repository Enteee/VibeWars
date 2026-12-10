import type { BakeContext } from "../stack-atlas.js";
import { ring } from "../camera.js";
import { pathBounds, type Bounds, type PathCommand } from "../vector/path.js";
import { assertClosed, type NormalHint, type ShapeGroup, type ToneId } from "./geometry.js";
import { LIGHT, floorOf, rimPx, shade, type ColourStop } from "./lighting.js";
import { MATERIALS, isSurface } from "./materials/library.js";
import { shadowsOf, type ShapeShadows } from "./shadows.js";

/**
 * Draws authored vector characters (#4912, epic #4910 Stage 1) onto a
 * canvas: the one file of `character/` that touches the DOM's types. It
 * draws what `scripts/assets/4912-dervish-design.mjs` draws as SVG, in
 * the same order, so its PNGs are the reference: an ink outline under
 * the fills, every filled shape lit along the light with the gradient
 * `lighting.ts` shades it with, then the shadows `shadows.ts` lays on
 * it, a rim of light inside its lit contour and a faint seam round it,
 * and a halo under what is magic. The numbers are
 * `docs/art/character-2/materials.md`'s. Everything stays inside the
 * figure's frame.
 */

/** The bake's canvas calls, widened by the curves and the gradients a vector figure needs. */
export type VectorContext = BakeContext &
  Pick<
    CanvasRenderingContext2D,
    | "bezierCurveTo"
    | "quadraticCurveTo"
    | "createLinearGradient"
    | "createRadialGradient"
    | "globalCompositeOperation"
    | "translate"
    | "scale"
  >;

/** Every tone a figure names, as `#rrggbb`: its own colours and its side's. */
export type VectorTones = Readonly<Record<ToneId, string>>;

/**
 * Where a figure stands on the canvas: its feet, px, px per character
 * unit, and its frame's box, px, which nothing it draws leaves.
 */
export interface VectorPlacement {
  readonly feetX: number;
  readonly feetY: number;
  readonly scale: number;
  readonly frame: {
    readonly x: number;
    readonly y: number;
    readonly width: number;
    readonly height: number;
  };
}

/** The outline round the silhouette, device px: every outlined shape stroked once, under the fills. */
export const OUTLINE_PX = 2;
/**
 * The halo under a magic shape: how far past its contour it reaches,
 * character units, its opacity at the contour per unit of `emissive`,
 * fading to nothing at its reach over `GLOW.rings` strokes.
 */
export const GLOW: { readonly reach: number; readonly alpha: number; readonly rings: number } = {
  reach: 0.3,
  alpha: 0.5,
  rings: 4,
};
/** The seam round every solid part, device px, and its opacity. */
export const SEAM_PX = 0.6;
export const SEAM_ALPHA = 0.3;
/**
 * The contact shadow under the feet: a ring on the ground as the camera
 * sees it, the hem's radius, so the hem stands on it. Character units.
 */
const SHADOW = { r: 1, alpha: 0.28 } as const;

/** Every `tint` worked out so far, by colour and `k` (#5067): a bake asks for few, thousands of times. */
const TINTS = new Map<string, Map<number, string>>();

/**
 * `colour` with its lightness multiplied by `k`: below 1 towards black,
 * above 1 towards white, 2 white.
 */
export function tint(colour: string, k: number): string {
  let byK = TINTS.get(colour);
  if (byK === undefined) {
    byK = new Map();
    TINTS.set(colour, byK);
  }
  const known = byK.get(k);
  if (known !== undefined) {
    return known;
  }
  const channels = [1, 3, 5].map((i) => {
    const n = parseInt(colour.slice(i, i + 2), 16);
    const v = k <= 1 ? n * k : n + (255 - n) * Math.min(1, k - 1);
    return Math.max(0, Math.min(255, Math.round(v)))
      .toString(16)
      .padStart(2, "0");
  });
  const tinted = `#${channels.join("")}`;
  byK.set(k, tinted);
  return tinted;
}

const BOUNDS = new WeakMap<readonly PathCommand[], Bounds>();

/** `pathBounds` of `path`, kept while the path is (#5067): a cached draw list's paths are drawn in every look. */
function boundsOf(path: readonly PathCommand[]): Bounds {
  let bounds = BOUNDS.get(path);
  if (bounds === undefined) {
    bounds = pathBounds(path);
    BOUNDS.set(path, bounds);
  }
  return bounds;
}

/** Where character units land on the canvas at `at`, and a path traced there. */
function tracer(
  context: VectorContext,
  at: VectorPlacement,
): {
  readonly x: (v: number) => number;
  readonly y: (v: number) => number;
  readonly trace: (commands: readonly PathCommand[]) => void;
} {
  const x = (v: number): number => at.feetX + v * at.scale;
  const y = (v: number): number => at.feetY - v * at.scale;
  const trace = (commands: readonly PathCommand[]): void => {
    for (const c of commands) {
      switch (c.op) {
        case "move":
          context.moveTo(x(c.x), y(c.y));
          break;
        case "line":
          context.lineTo(x(c.x), y(c.y));
          break;
        case "quad":
          context.quadraticCurveTo(x(c.cx), y(c.cy), x(c.x), y(c.y));
          break;
        case "cubic":
          context.bezierCurveTo(x(c.c1x), y(c.c1y), x(c.c2x), y(c.c2y), x(c.x), y(c.y));
          break;
        case "close":
          context.closePath();
          break;
      }
    }
  };
  return { x, y, trace };
}

/** The union of `groups`' outlined surfaces, filled and stroked `OUTLINE_PX` wide. */
function silhouette(
  context: VectorContext,
  groups: readonly ShapeGroup[],
  trace: (commands: readonly PathCommand[]) => void,
): void {
  context.lineWidth = OUTLINE_PX;
  context.beginPath();
  for (const group of groups) {
    if (group.outlined === false) {
      continue;
    }
    for (const shape of group.shapes) {
      if (shape.fill !== undefined && isSurface(shape.fill.material)) {
        trace(shape.path);
      }
    }
  }
  context.fill();
  context.stroke();
}

/**
 * Draws `groups`, in their order, each group's shapes by depth, standing
 * at `at`, clipped to its frame. With `shadow`, an ink ellipse
 * under the feet first; a match lays its own on the ground
 * (`paintFigureGround`). `shadows`, each group's shapes', are the ones
 * `groups` cast on each other, unless they are part of a figure drawn in
 * layers, which casts its shadows across them (#4918). `under` is the
 * figure's layer laid under this one: its outline is cut where that layer
 * paints, as the figure in one piece has no outline between the two.
 * Throws on a filled path that is not closed: an authoring error.
 */
export function drawCharacter(
  context: VectorContext,
  groups: readonly ShapeGroup[],
  tones: VectorTones,
  at: VectorPlacement,
  shadow: boolean,
  shadows: readonly (readonly ShapeShadows[])[] = shadowsOf(groups),
  under: readonly ShapeGroup[] = [],
): void {
  assertClosed(groups);
  const { x, y, trace } = tracer(context, at);
  context.save();
  context.beginPath();
  context.rect(at.frame.x, at.frame.y, at.frame.width, at.frame.height);
  context.clip();
  context.lineJoin = "round";
  if (shadow) {
    context.globalAlpha = SHADOW.alpha;
    context.fillStyle = tones.ink;
    context.beginPath();
    trace(ring(0, 0, SHADOW.r));
    context.fill();
  }
  // One outline round the whole silhouette: the union filled and stroked in ink.
  context.globalAlpha = 1;
  context.fillStyle = tones.ink;
  context.strokeStyle = tones.ink;
  silhouette(context, groups, trace);
  if (under.length > 0) {
    context.globalCompositeOperation = "destination-out";
    for (const group of under) {
      for (const shape of group.shapes) {
        if (shape.fill !== undefined) {
          context.beginPath();
          trace(shape.path);
          context.fill();
        }
      }
    }
    context.globalCompositeOperation = "source-over";
  }
  groups.forEach((group, g) => {
    const order = group.shapes.map((shape, s) => ({ shape, s }));
    order.sort((a, b) => a.shape.depth - b.shape.depth);
    for (const { shape, s } of order) {
      const { fill } = shape;
      if (fill === undefined) {
        continue;
      }
      const shadowed = shadows[g]?.[s] ?? { occlusion: 0, casts: [] };
      const material = MATERIALS[fill.material];
      const bounds = boundsOf(shape.path);
      const alpha = fill.alpha ?? 1;
      // A halo under what glows: rings from its reach in to its contour, each a little more.
      if (material.emissive > 0) {
        context.strokeStyle = tones[fill.tone];
        context.globalAlpha = (GLOW.alpha * material.emissive * alpha) / GLOW.rings;
        for (let ring = GLOW.rings; ring > 0; ring -= 1) {
          context.lineWidth = (2 * GLOW.reach * at.scale * ring) / GLOW.rings;
          context.beginPath();
          trace(shape.path);
          context.stroke();
        }
      }
      const stops = shade(
        { normal: shape.normal, occlusion: shadowed.occlusion, floor: floorOf(fill) },
        material,
      );
      context.fillStyle = fillOf(context, tint(tones[fill.tone], fill.shade ?? 1), stops, {
        bounds,
        normal: shape.normal,
        x,
        y,
      });
      context.globalAlpha = alpha;
      context.beginPath();
      trace(shape.path);
      context.fill();
      if (!isSurface(fill.material)) {
        continue;
      }
      // Inside its own contour only: what is drawn over it shades it, and its lit edge catches the light.
      context.save();
      context.clip();
      context.fillStyle = tones.ink;
      // The shape stays the canvas's path until a shadow cast on it replaces it (#5067).
      let traced = shadowed.casts.length === 0;
      for (const cast of shadowed.casts) {
        context.globalAlpha = cast.alpha;
        context.beginPath();
        for (const p of cast.paths) {
          trace(p);
        }
        context.fill();
      }
      if (material.rim > 0) {
        context.globalAlpha = 1;
        context.strokeStyle = rimOf(context, tones.light, material.rim, bounds, x, y);
        context.lineWidth = 2 * rimPx(bounds, at.scale);
        if (!traced) {
          context.beginPath();
          trace(shape.path);
          traced = true;
        }
        context.stroke();
      }
      context.restore();
      // A faint seam separates hood from torso, arm from robe; folds and highlights have none.
      context.globalAlpha = SEAM_ALPHA;
      context.strokeStyle = tones.ink;
      context.lineWidth = SEAM_PX;
      if (!traced) {
        context.beginPath();
        trace(shape.path);
      }
      context.stroke();
    }
  });
  context.restore();
}

/** A shape's run along the light: from its lit contour to its shadow contour, px. */
function run(
  bounds: Bounds,
  x: (v: number) => number,
  y: (v: number) => number,
): {
  readonly x0: number;
  readonly y0: number;
  readonly x1: number;
  readonly y1: number;
  readonly r: number;
} {
  const cx = (bounds.minX + bounds.maxX) / 2;
  const cy = (bounds.minY + bounds.maxY) / 2;
  const r = Math.hypot(bounds.maxX - bounds.minX, bounds.maxY - bounds.minY) / 2;
  return {
    x0: x(cx + LIGHT.x * r),
    y0: y(cy + LIGHT.y * r),
    x1: x(cx - LIGHT.x * r),
    y1: y(cy - LIGHT.y * r),
    r: Math.abs(x(r) - x(0)),
  };
}

/**
 * A shape's fill: `stops` laid along the light over the shape's own
 * bounds, a line across a cylinder, rings out from a dome's point
 * nearest the light; or one colour when they are all the same.
 */
function fillOf(
  context: VectorContext,
  base: string,
  stops: readonly ColourStop[],
  shape: {
    readonly bounds: Bounds;
    readonly normal: NormalHint;
    readonly x: (v: number) => number;
    readonly y: (v: number) => number;
  },
): string | CanvasGradient {
  const [first] = stops;
  if (first === undefined || stops.every((stop) => stop.lightness === first.lightness)) {
    return tint(base, first?.lightness ?? 1);
  }
  const { x0, y0, x1, y1, r } = run(shape.bounds, shape.x, shape.y);
  const gradient =
    shape.normal === "dome"
      ? context.createRadialGradient(x0, y0, 0, x0, y0, 2 * r)
      : context.createLinearGradient(x0, y0, x1, y1);
  for (const stop of stops) {
    gradient.addColorStop(stop.offset, tint(base, stop.lightness));
  }
  return gradient;
}

/** The rim's stroke: `light` at `rim` on the lit contour, gone by the middle. */
function rimOf(
  context: VectorContext,
  light: string,
  rim: number,
  bounds: Bounds,
  x: (v: number) => number,
  y: (v: number) => number,
): CanvasGradient {
  const { x0, y0, x1, y1 } = run(bounds, x, y);
  const gradient = context.createLinearGradient(x0, y0, x1, y1);
  const opacity = (a: number): string =>
    Math.round(a * 255)
      .toString(16)
      .padStart(2, "0");
  gradient.addColorStop(0, `${light}${opacity(rim)}`);
  gradient.addColorStop(0.5, `${light}00`);
  return gradient;
}

/**
 * Cuts all `groups` paint out of what the canvas already holds inside
 * `at`'s frame (#4918): every shape, a flat fill past the outline too,
 * with its glow. Not their outline: drawn in one piece, the figure lays
 * its outline under every shape, so the layer shows there.
 * They are the parts of a figure that draw over a layer baked on its own,
 * so the layer laid over the figure leaves them showing.
 */
export function eraseCharacter(
  context: VectorContext,
  groups: readonly ShapeGroup[],
  at: VectorPlacement,
): void {
  const { trace } = tracer(context, at);
  context.save();
  context.beginPath();
  context.rect(at.frame.x, at.frame.y, at.frame.width, at.frame.height);
  context.clip();
  context.lineJoin = "round";
  context.globalCompositeOperation = "destination-out";
  context.globalAlpha = 1;
  context.fillStyle = "#000000";
  context.strokeStyle = "#000000";
  for (const group of groups) {
    for (const shape of group.shapes) {
      const { fill } = shape;
      if (fill === undefined) {
        continue;
      }
      context.beginPath();
      trace(shape.path);
      context.fill();
      if (MATERIALS[fill.material].emissive > 0) {
        context.lineWidth = 2 * GLOW.reach * at.scale;
        context.stroke();
      }
    }
  }
  context.restore();
}
