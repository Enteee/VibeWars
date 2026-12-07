import type { BakeContext } from "../stack-atlas.js";
import { ring } from "../camera.js";
import { pathBounds, type PathCommand } from "../vector/path.js";
import {
  LIGHT_AZIMUTH_DEG,
  MATERIAL_SHADING,
  assertClosed,
  type MaterialRef,
  type ShapeGroup,
  type ToneId,
} from "./geometry.js";

/**
 * Draws authored vector characters (#4912, epic #4910 Stage 1) onto a
 * canvas: the one file of `character/` that touches the DOM's types. It
 * draws what `scripts/assets/4912-dervish-design.mjs` draws as SVG, in
 * the same order, so its PNGs are the reference: an ink outline under
 * the fills, every filled shape lit along the light with its material's
 * gradient, a faint seam round every solid part.
 */

/** The bake's canvas calls, widened by the curves and the gradient a vector figure needs. */
export type VectorContext = BakeContext &
  Pick<CanvasRenderingContext2D, "bezierCurveTo" | "quadraticCurveTo" | "createLinearGradient">;

/** Every tone a figure names, as `#rrggbb`: its own colours and its side's. */
export type VectorTones = Readonly<Record<ToneId, string>>;

/** Where a figure stands on the canvas: its feet, px, and px per character unit. */
export interface VectorPlacement {
  readonly feetX: number;
  readonly feetY: number;
  readonly scale: number;
}

/** The outline round the silhouette, device px: every outlined shape stroked once, under the fills. */
export const OUTLINE_PX = 2;
/** The seam round every solid part, device px, and its opacity. */
export const SEAM_PX = 0.6;
export const SEAM_ALPHA = 0.3;
/**
 * The contact shadow under the feet: a ring on the ground as the camera
 * sees it, the hem's radius, so the hem stands on it. Character units.
 */
const SHADOW = { r: 1, alpha: 0.28 } as const;

/** Towards the light, character units (y up): 315° on screen is the upper left. */
const LIGHT = (() => {
  const angle = ((LIGHT_AZIMUTH_DEG - 90) * Math.PI) / 180;
  return { x: Math.cos(angle), y: -Math.sin(angle) };
})();

/**
 * `colour` with its lightness multiplied by `k`: below 1 towards black,
 * above 1 towards white, 2 white.
 */
export function tint(colour: string, k: number): string {
  const channels = [1, 3, 5].map((i) => {
    const n = parseInt(colour.slice(i, i + 2), 16);
    const v = k <= 1 ? n * k : n + (255 - n) * Math.min(1, k - 1);
    return Math.max(0, Math.min(255, Math.round(v)))
      .toString(16)
      .padStart(2, "0");
  });
  return `#${channels.join("")}`;
}

/**
 * Draws `groups`, in their order, each group's shapes by depth, standing
 * at `at`. With `shadow`, an ink ellipse under the feet first; a match
 * lays its own on the ground (`paintFigureGround`). Throws on a filled
 * path that is not closed: an authoring error.
 */
export function drawCharacter(
  context: VectorContext,
  groups: readonly ShapeGroup[],
  tones: VectorTones,
  at: VectorPlacement,
  shadow: boolean,
): void {
  assertClosed(groups);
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
  context.save();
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
  context.lineWidth = OUTLINE_PX;
  context.beginPath();
  for (const group of groups) {
    if (group.outlined === false) {
      continue;
    }
    for (const shape of group.shapes) {
      if (shape.fill !== undefined && shape.fill.material !== "flat") {
        trace(shape.path);
      }
    }
  }
  context.fill();
  context.stroke();
  for (const group of groups) {
    for (const shape of [...group.shapes].sort((a, b) => a.depth - b.depth)) {
      if (shape.fill === undefined) {
        continue;
      }
      context.fillStyle = fillOf(context, shape.fill, shape.path, tones, x, y);
      context.globalAlpha = shape.fill.alpha ?? 1;
      context.beginPath();
      trace(shape.path);
      context.fill();
      // A faint seam separates hood from torso, arm from robe; folds and highlights have none.
      if (shape.fill.material !== "flat") {
        context.globalAlpha = SEAM_ALPHA;
        context.strokeStyle = tones.ink;
        context.lineWidth = SEAM_PX;
        context.stroke();
      }
    }
  }
  context.restore();
}

/**
 * A shape's fill: its material's gradient along the light over the
 * shape's own bounds, lit end to shaded, or its plain tone for `flat`.
 */
function fillOf(
  context: VectorContext,
  fill: MaterialRef,
  commands: readonly PathCommand[],
  tones: VectorTones,
  x: (v: number) => number,
  y: (v: number) => number,
): string | CanvasGradient {
  const base = tint(tones[fill.tone], fill.shade ?? 1);
  const rule = MATERIAL_SHADING[fill.material];
  if (rule.lit === 1 && rule.dark === 1) {
    return base;
  }
  const b = pathBounds(commands);
  const cx = (b.minX + b.maxX) / 2;
  const cy = (b.minY + b.maxY) / 2;
  const r = Math.hypot(b.maxX - b.minX, b.maxY - b.minY) / 2;
  const gradient = context.createLinearGradient(
    x(cx + LIGHT.x * r),
    y(cy + LIGHT.y * r),
    x(cx - LIGHT.x * r),
    y(cy - LIGHT.y * r),
  );
  const lit = tint(base, rule.lit);
  gradient.addColorStop(0, lit);
  // Metal is hard: its bright band holds for 30 % of the run, then falls.
  if (rule.hard) {
    gradient.addColorStop(0.3, lit);
  }
  gradient.addColorStop(0.5, base);
  gradient.addColorStop(1, tint(base, rule.dark));
  return gradient;
}
