import type { RenderableShape } from "./arena-snapshot.js";
import type { StonePainter } from "./breakable-mark.js";
import { shapeOutline } from "./layer-surfaces.js";

/**
 * A statue (#4581): a pale stone figure on a darker plinth, the
 * breakable's footprint. Struck, it shows nothing but the hit: it
 * never cracks and never falls.
 */

export const STATUE_LOOK = {
  plinth: 0x6f6a60,
  plinthTop: 0x8d877b,
  stone: 0xb9b2a2,
  shade: 0x8a8475,
  edge: 0x3d3a33,
} as const;

/** How tall the plinth stands, against a wall's height. */
const PLINTH_RISE = 0.35;
/** How tall the figure stands on it, against a wall's height: about a body and a half. */
const FIGURE_RISE = 1.4;
/** The figure's width, and its head's, against the footprint's. */
const FIGURE_WIDTH = 0.45;
const HEAD_WIDTH = 0.32;

/** Where and how big a statue draws. */
export interface StatueFrame {
  /** A wall's height, or 0 on a flat map. */
  readonly height: number;
  /** One CSS pixel, in world units. */
  readonly line: number;
}

/** The statue on `wall`, its footprint, standing. */
export function paintStatue(
  painter: StonePainter,
  wall: RenderableShape,
  { height, line }: StatueFrame,
): void {
  const corners = shapeOutline(wall);
  const xs = corners.map(({ x }) => x);
  const ys = corners.map(({ y }) => y);
  const size = Math.max(...xs) - Math.min(...xs);
  const foot = {
    x: (Math.min(...xs) + Math.max(...xs)) / 2,
    y: (Math.min(...ys) + Math.max(...ys)) / 2,
  };
  const tall = Math.max(height, size);
  const plinth = tall * PLINTH_RISE;
  painter.fillColumn(wall, plinth, STATUE_LOOK.plinth);
  // Everything from here stands on the plinth's top.
  painter.save();
  painter.translateCanvas(0, -plinth);
  painter.fillStyle(STATUE_LOOK.plinthTop, 1);
  painter.fillShape(wall);
  painter.lineStyle(line, STATUE_LOOK.edge, 1);
  painter.strokeShape(wall);
  const width = size * FIGURE_WIDTH;
  const rise = tall * FIGURE_RISE;
  painter.fillColumn(
    { kind: "rect", x: foot.x - width / 2, y: foot.y - width / 4, width, height: width / 2 },
    rise,
    STATUE_LOOK.stone,
  );
  const head = size * HEAD_WIDTH;
  const top = foot.y - rise;
  painter.fillStyle(STATUE_LOOK.shade, 1);
  painter.fillEllipse(foot.x, top - head * 0.35, head, head * 1.1);
  painter.fillStyle(STATUE_LOOK.stone, 1);
  painter.fillEllipse(foot.x - head * 0.08, top - head * 0.42, head * 0.8, head * 0.9);
  painter.restore();
}
