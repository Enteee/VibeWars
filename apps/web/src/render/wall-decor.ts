import { distancePointToSegment, type Vec2 } from "@vibewars/game-core";
import { cameraFacingEdges } from "@vibewars/game-maps/geometry";
import { WALL_DECOR_SNAP } from "@vibewars/game-maps/schema";

import type { MapStructure, RenderableWall } from "./arena-snapshot.js";
import { clipToBox } from "./cover-pieces.js";
import type { DecorCommand, MapDecor } from "./decor-art.js";
import type { Box } from "./layer-surfaces.js";
import { deckHeldBy, deckOverWall, deckSideLow, WALL_HEIGHT } from "./layer-surfaces.js";
import { elevationOf } from "./render-order.js";

/**
 * Wall-mounted decor (#4297): a piece hung on the face a 2.5D wall shows
 * the camera. Phaser-free, as `decor-art.ts`: the scene paints what this
 * places and clips.
 */

/** How far under its face's top edge a wall piece's top hangs, in world units. */
export const WALL_DECOR_TOP_INSET = 4;

/**
 * Where a wall piece hangs: its wall, the deck that wall holds up or whose
 * side covers it, if any,
 * how far its art is lifted, and the face it is clipped to.
 */
export interface WallDecorFace {
  readonly wall: RenderableWall;
  /** The deck `wall` is a column of: its face is the column's, up to the deck's side. */
  readonly held: MapStructure["decks"][number] | undefined;
  /** The deck whose side draws over `wall`'s face: the piece hangs on that side. */
  readonly side: MapStructure["decks"][number] | undefined;
  /** What its commands are lifted by: its top `WALL_DECOR_TOP_INSET` under the face's top. */
  readonly lift: number;
  /** Its wall's face, in the commands' own coordinates, before the lift. */
  readonly clip: Box;
}

/**
 * The face `prop` hangs on: the camera-facing edge of a wall of its layer
 * nearest its `at`, within `WALL_DECOR_SNAP`. A wall holding up a deck
 * shows a column, as tall as the foot of the deck's side, and the piece
 * hangs under that side. `undefined` with no such edge.
 */
export function wallDecorFace(
  prop: MapDecor,
  walls: readonly RenderableWall[],
  structure: Pick<MapStructure, "decks" | "ground">,
): WallDecorFace | undefined {
  const { ground } = structure;
  let best: { wall: RenderableWall; a: Vec2; b: Vec2; apart: number } | undefined;
  for (const wall of walls) {
    if (wall.layer !== prop.layer) {
      continue;
    }
    for (const edge of cameraFacingEdges(wall)) {
      const apart = distancePointToSegment(prop.at, edge);
      if (apart <= WALL_DECOR_SNAP && (best === undefined || apart < best.apart)) {
        best = { wall, a: edge.a, b: edge.b, apart };
      }
    }
  }
  if (best === undefined) {
    return undefined;
  }
  const { wall, a, b } = best;
  const base = elevationOf(wall.layer, ground);
  const held = deckHeldBy(wall, structure);
  const side = held === undefined ? deckOverWall(wall, structure) : undefined;
  const top =
    held !== undefined
      ? deckSideLow(held, walls, ground)
      : side !== undefined
        ? elevationOf(side.layer, ground)
        : base + WALL_HEIGHT;
  const lift = top - WALL_DECOR_TOP_INSET;
  // The edge's own y under the piece: the face runs from there up to the wall's top.
  const t = b.x === a.x ? 0 : Math.min(1, Math.max(0, (prop.at.x - a.x) / (b.x - a.x)));
  const foot = a.y + (b.y - a.y) * t;
  return {
    wall,
    held,
    side,
    lift,
    clip: {
      left: Math.min(a.x, b.x),
      right: Math.max(a.x, b.x),
      top: foot - WALL_DECOR_TOP_INSET,
      bottom: foot + top - base - WALL_DECOR_TOP_INSET,
    },
  };
}

/** `[from, to]` clipped to `box` (Liang–Barsky), or `undefined` when none of it is inside. */
function clipLine(from: Vec2, to: Vec2, box: Box): readonly [Vec2, Vec2] | undefined {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  let low = 0;
  let high = 1;
  const sides: readonly (readonly [number, number])[] = [
    [-dx, from.x - box.left],
    [dx, box.right - from.x],
    [-dy, from.y - box.top],
    [dy, box.bottom - from.y],
  ];
  for (const [p, q] of sides) {
    if (p === 0) {
      if (q < 0) {
        return undefined;
      }
    } else {
      const r = q / p;
      if (p < 0) {
        low = Math.max(low, r);
      } else {
        high = Math.min(high, r);
      }
    }
  }
  if (low > high) {
    return undefined;
  }
  const at = (k: number): Vec2 => ({ x: from.x + dx * k, y: from.y + dy * k });
  return [at(low), at(high)];
}

/**
 * `commands` clipped to `box`: what of a wall piece shows on its face, so
 * nothing draws past the wall's top or below its foot. An ellipse is kept
 * whole when its middle is inside, dropped otherwise.
 */
export function clipDecor(commands: readonly DecorCommand[], box: Box): DecorCommand[] {
  return commands.flatMap((command): DecorCommand[] => {
    switch (command.kind) {
      case "poly":
      case "outline": {
        const points = clipToBox(command.points, box);
        return points.length < 3 ? [] : [{ ...command, points }];
      }
      case "line": {
        const cut = clipLine(command.from, command.to, box);
        return cut === undefined ? [] : [{ ...command, from: cut[0], to: cut[1] }];
      }
      case "ellipse": {
        const { x, y } = command.at;
        const inside = x >= box.left && x <= box.right && y >= box.top && y <= box.bottom;
        return inside ? [command] : [];
      }
    }
  });
}
