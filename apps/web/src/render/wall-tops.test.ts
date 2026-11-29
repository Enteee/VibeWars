import type { Vec2 } from "@vibewars/game-core";
import { describe, expect, it } from "vitest";

import {
  FACE_FOOT_SHADE,
  boxOfPoints,
  faceShades,
  stencilSteps,
  type DrawnWall,
} from "./wall-tops.js";

const square = (x: number, y: number, side: number): readonly Vec2[] => [
  { x, y },
  { x: x + side, y },
  { x: x + side, y: y + side },
  { x, y: y + side },
];

/** A wall whose top is a 100 square at `x, y`, its front face the 56 high strip under it. */
const wall = (x: number, y: number, group?: number, textured = true): DrawnWall => ({
  group,
  textured,
  top: [square(x, y, 100)],
  faces: [
    [
      { x, y: y + 100 },
      { x: x + 100, y: y + 100 },
      { x: x + 100, y: y + 156 },
      { x, y: y + 156 },
    ],
  ],
});

describe("stencilSteps", () => {
  it("opens every top in one step when no wall stands in front of another", () => {
    const walls = [wall(0, 0), wall(300, 0), wall(0, 400)];
    expect(stencilSteps(walls, undefined, "top")).toEqual([
      { open: true, polygons: walls.flatMap(({ top }) => top) },
    ]);
  });

  it("shuts a later wall's face where it stands over an earlier top, then opens that wall's top", () => {
    const back = wall(0, 150);
    const front = wall(0, 0);
    expect(stencilSteps([back, front], undefined, "top")).toEqual([
      { open: true, polygons: back.top },
      { open: false, polygons: front.faces },
      { open: true, polygons: front.top },
    ]);
  });

  it("shuts another group's piece drawn over its tops, and opens only its own", () => {
    const rest = wall(0, 0);
    const overTunnel = wall(50, -80, 3);
    const far = wall(900, 900, 3);
    expect(stencilSteps([rest, overTunnel, far], undefined, "top")).toEqual([
      { open: true, polygons: rest.top },
      { open: false, polygons: [...overTunnel.faces, ...overTunnel.top] },
    ]);
    expect(stencilSteps([rest, overTunnel, far], 3, "top")).toEqual([
      { open: true, polygons: [...overTunnel.top, ...far.top] },
    ]);
  });

  it("opens a wall's faces for the face sprite, and shuts a later top drawn over them (#4310)", () => {
    const back = wall(0, 0);
    const front = wall(0, 120);
    expect(stencilSteps([back, front], undefined, "faces")).toEqual([
      { open: true, polygons: [...back.faces, ...front.faces] },
      { open: false, polygons: front.top },
    ]);
  });

  it("shuts a door drawn in front of a wall, and never opens it (#4310)", () => {
    const back = wall(0, 0);
    const door = wall(0, 120, undefined, false);
    expect(stencilSteps([back, door], undefined, "faces")).toEqual([
      { open: true, polygons: back.faces },
      { open: false, polygons: door.top },
    ]);
    expect(stencilSteps([door], undefined, "top")).toEqual([]);
  });

  it("has no step for a group with no wall", () => {
    expect(stencilSteps([wall(0, 0)], 7, "top")).toEqual([]);
  });
});

describe("faceShades (#4310)", () => {
  const edge = { from: { x: 0, y: 100 }, to: { x: 100, y: 140 } };

  it("is darkest at the foot and full at the top, along a slanted edge", () => {
    const face = [
      { x: 0, y: 100 - 10 },
      { x: 100, y: 140 - 10 },
      { x: 100, y: 140 - 66 },
      { x: 0, y: 100 - 66 },
    ];
    expect(faceShades(face, edge, 10, 66)).toEqual([FACE_FOOT_SHADE, FACE_FOOT_SHADE, 1, 1]);
  });

  it("shades a corner cut half way up the face half way between", () => {
    const [shade] = faceShades([{ x: 50, y: 120 - 38 }], edge, 10, 66);
    expect(shade).toBeCloseTo((FACE_FOOT_SHADE + 1) / 2);
  });
});

describe("boxOfPoints", () => {
  it("is the box round every polygon, or nothing for none", () => {
    expect(boxOfPoints(square(0, 0, 10), square(20, -5, 10))).toEqual({
      left: 0,
      top: -5,
      right: 30,
      bottom: 10,
    });
    expect(boxOfPoints()).toBeUndefined();
  });
});
