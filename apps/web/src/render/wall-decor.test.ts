import { describe, expect, it } from "vitest";

import type { RenderableWall } from "./arena-snapshot.js";
import type { DecorCommand, MapDecor } from "./decor-art.js";
import { WALL_HEIGHT } from "./layer-surfaces.js";
import { elevationOf } from "./render-order.js";
import { WALL_DECOR_TOP_INSET, clipDecor, wallDecorFace } from "./wall-decor.js";

const WALL: RenderableWall = { kind: "rect", x: 100, y: 100, width: 200, height: 40, layer: 2 };

const hung = (x: number, y: number, layer = 2): MapDecor => ({
  kind: "banner-torn",
  at: { x, y },
  layer,
  rotation: 0,
  scale: 1,
  variant: 0,
  wading: false,
});

describe("wall-mounted decor (#4297)", () => {
  it("hangs on the camera-facing face, its top the inset under the wall's top, clipped to it", () => {
    const face = wallDecorFace(hung(180, 141), [WALL], 1, 3);
    expect(face?.wall).toBe(WALL);
    expect(face?.lift).toBe(elevationOf(2, 1) + WALL_HEIGHT - WALL_DECOR_TOP_INSET);
    expect(face?.clip).toEqual({
      left: 100,
      right: 300,
      top: 140 - WALL_DECOR_TOP_INSET,
      bottom: 140 + WALL_HEIGHT - WALL_DECOR_TOP_INSET,
    });
  });

  it("finds no face on an edge facing away, on another layer, or on a map of one layer", () => {
    expect(wallDecorFace(hung(180, 100), [WALL], 1, 3)).toBeUndefined();
    expect(wallDecorFace(hung(100, 120), [WALL], 1, 3)).toBeUndefined();
    expect(wallDecorFace(hung(180, 140, 1), [WALL], 1, 3)).toBeUndefined();
    expect(wallDecorFace(hung(180, 140), [WALL], 1, 1)).toBeUndefined();
  });

  it("clips a piece to its face, so nothing draws past the wall's top or foot", () => {
    const box = { left: 0, right: 10, top: 0, bottom: 10 };
    const commands: DecorCommand[] = [
      {
        kind: "poly",
        points: [
          { x: 2, y: -5 },
          { x: 8, y: -5 },
          { x: 8, y: 20 },
          { x: 2, y: 20 },
        ],
        colour: 1,
        alpha: 1,
        glow: false,
      },
      { kind: "line", from: { x: 5, y: -10 }, to: { x: 5, y: 5 }, width: 1, colour: 1, alpha: 1 },
      { kind: "line", from: { x: 20, y: 0 }, to: { x: 30, y: 5 }, width: 1, colour: 1, alpha: 1 },
      { kind: "ellipse", at: { x: 5, y: 15 }, rx: 1, ry: 1, colour: 1, alpha: 1, glow: false },
    ];
    const [poly, line, ...rest] = clipDecor(commands, box);
    expect(rest).toEqual([]);
    const ys = poly?.kind === "poly" ? poly.points.map(({ y }) => y) : [];
    expect(Math.min(...ys)).toBe(0);
    expect(Math.max(...ys)).toBe(10);
    expect(line).toMatchObject({ kind: "line", from: { x: 5, y: 0 }, to: { x: 5, y: 5 } });
  });
});
