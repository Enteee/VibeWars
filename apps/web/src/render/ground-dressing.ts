import type { Vec2 } from "@vibewars/game-core";
import { BIOMES, type Biome } from "@vibewars/game-maps/schema";

import { type GroundDressingTones, type MapLook, materialsOf } from "./arena-palette.js";
import { hash } from "./hazard-marks.js";
import { OUTSIDE_TILE, wrapped } from "./outside-land.js";

/**
 * The ground's dressing (#3484, docs/art/visual-style.md §4): one tile
 * per biome, painted once and repeated over the floor inside its
 * outline. A sparse scatter of the biome's own small marks, each one
 * shape, one colour and one outline; the floor's material carries the
 * grain (#4309). Decoration only: nothing in it collides, costs a walk or
 * means anything to the fight.
 */

/** A tile's side, world units and pixels: the outside's, so `wrapped` seams it too. */
export const GROUND_TILE = OUTSIDE_TILE;
/** A mark's largest side, world units: a mark, not a drawing, at zoom 1. */
export const MARK_MAX = 16;

/** What a tile's marks are painted with: a 2D canvas, or a test's recorder. */
export type DressingCanvas = Pick<
  CanvasRenderingContext2D,
  | "fillStyle"
  | "strokeStyle"
  | "lineWidth"
  | "lineCap"
  | "beginPath"
  | "moveTo"
  | "lineTo"
  | "ellipse"
  | "closePath"
  | "fill"
  | "stroke"
>;

/** One kind of mark: how it draws, at a point, `size` across (at most `MARK_MAX`), turned `angle`. */
type MarkKind = "crack" | "grit" | "pebble" | "tuft" | "ripple" | "cinder" | "drift";

/** A scatter of one kind: how many a tile holds, in which of the biome's tones, and how big. */
interface Scatter {
  readonly kind: MarkKind;
  readonly tone: "mark" | "accent";
  readonly count: number;
  readonly size: readonly [min: number, max: number];
}

/** Each biome's marks, sparse: a few per body's width of ground at most. */
export const DRESSING: Record<Biome, readonly Scatter[]> = {
  hall: [
    { kind: "crack", tone: "mark", count: 6, size: [10, 16] },
    { kind: "grit", tone: "accent", count: 22, size: [2, 3] },
  ],
  heights: [
    { kind: "pebble", tone: "mark", count: 12, size: [4, 8] },
    { kind: "grit", tone: "accent", count: 16, size: [2, 3] },
  ],
  wilds: [
    { kind: "tuft", tone: "mark", count: 14, size: [8, 14] },
    { kind: "pebble", tone: "accent", count: 6, size: [5, 9] },
  ],
  desert: [
    { kind: "ripple", tone: "accent", count: 10, size: [12, 16] },
    { kind: "pebble", tone: "mark", count: 8, size: [4, 7] },
  ],
  volcanic: [
    { kind: "cinder", tone: "mark", count: 14, size: [3, 6] },
    { kind: "crack", tone: "accent", count: 7, size: [10, 16] },
  ],
  snow: [
    { kind: "drift", tone: "mark", count: 9, size: [12, 16] },
    { kind: "grit", tone: "accent", count: 10, size: [2, 3] },
  ],
  marsh: [
    { kind: "tuft", tone: "mark", count: 12, size: [8, 14] },
    { kind: "pebble", tone: "accent", count: 8, size: [5, 10] },
  ],
  jungle: [
    { kind: "tuft", tone: "mark", count: 14, size: [8, 14] },
    { kind: "pebble", tone: "accent", count: 7, size: [5, 10] },
  ],
  coast: [
    { kind: "pebble", tone: "mark", count: 10, size: [4, 8] },
    { kind: "ripple", tone: "accent", count: 8, size: [12, 16] },
  ],
  cavern: [
    { kind: "pebble", tone: "mark", count: 10, size: [4, 9] },
    { kind: "grit", tone: "accent", count: 14, size: [2, 3] },
  ],
};

/** The texture a map's tile is kept under: one per biome, and per Ascent act on it. */
export function groundTileKey({ biome, ascentAct }: MapLook): string {
  return `ground-dressing-${biome}-${ascentAct ?? "none"}`;
}

/** The seed a biome's tile is painted from: the same on every peer and every frame. */
function seedOf(biome: Biome): number {
  return 31 + BIOMES.indexOf(biome) * 7919;
}

/** `colour` as a CSS colour, for a canvas. */
function css(colour: number): string {
  return `#${colour.toString(16).padStart(6, "0")}`;
}

/** One mark of `kind`, `size` across, at `at`, turned `angle`. */
function paintMark(
  canvas: DressingCanvas,
  kind: MarkKind,
  at: Vec2,
  size: number,
  angle: number,
): void {
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  /** A point `u` along the mark and `v` across it, from its middle. */
  const p = (u: number, v: number): Vec2 => ({
    x: at.x + u * cos - v * sin,
    y: at.y + u * sin + v * cos,
  });
  const polyline = (points: readonly Vec2[]): void => {
    canvas.beginPath();
    points.forEach(({ x, y }, k) => {
      if (k === 0) {
        canvas.moveTo(x, y);
      } else {
        canvas.lineTo(x, y);
      }
    });
    canvas.stroke();
  };
  const half = size / 2;
  switch (kind) {
    case "grit":
    case "pebble":
    case "cinder":
      canvas.beginPath();
      canvas.ellipse(
        at.x,
        at.y,
        half,
        half * (kind === "pebble" ? 0.7 : 0.85),
        angle,
        0,
        Math.PI * 2,
      );
      canvas.closePath();
      canvas.fill();
      if (kind !== "grit") {
        canvas.stroke();
      }
      return;
    case "crack":
      polyline([p(-half, 0), p(-half / 3, half / 4), p(half / 4, -half / 5), p(half, half / 6)]);
      return;
    case "tuft":
      // Three blades from one root, leaning apart.
      for (const lean of [-0.45, 0, 0.45]) {
        polyline([at, { x: at.x + Math.sin(lean) * size * 0.6, y: at.y - Math.cos(lean) * size }]);
      }
      return;
    case "ripple":
    case "drift":
      polyline([
        p(-half, 0),
        p(-half / 2, -size / 8),
        p(0, -size / 6),
        p(half / 2, -size / 8),
        p(half, 0),
      ]);
      return;
  }
}

/**
 * Paints a biome's marks over its grain, at the tile's origin: each
 * scatter a jittered sprinkle in its tone, outlined, a copy over each
 * edge it crosses, so the tile repeats without a seam.
 */
export function paintDressing(canvas: DressingCanvas, look: MapLook): void {
  const { biome } = look;
  const tones: GroundDressingTones = materialsOf(look).dressing;
  const seed = seedOf(biome);
  canvas.lineCap = "round";
  DRESSING[biome].forEach(({ kind, tone, count, size: [min, max] }, scatter) => {
    const colour = css(tones[tone]);
    const filled = kind === "grit" || kind === "pebble" || kind === "cinder";
    canvas.fillStyle = colour;
    canvas.strokeStyle = filled ? css(tones.outline) : colour;
    canvas.lineWidth = filled ? 1 : kind === "tuft" ? 1.5 : 1;
    for (let k = 0; k < count; k += 1) {
      const n = seed + scatter * 10007 + k * 7;
      const at = { x: hash(n) * GROUND_TILE, y: hash(n + 1) * GROUND_TILE };
      const size = Math.min(MARK_MAX, min + hash(n + 2) * (max - min));
      const angle = hash(n + 3) * Math.PI * 2;
      wrapped(at, size, (copy) => {
        paintMark(canvas, kind, copy, size, angle);
      });
    }
  });
}
