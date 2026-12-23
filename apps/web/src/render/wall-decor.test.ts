import { describe, expect, it } from "vitest";

import { ARENA_MAPS } from "../net/loaded-maps.test-support.js";
import { structureOf } from "../net/maps.js";
import { TRAINING_MAPS } from "../training/maps.js";
import { BIOME } from "./arena-palette.js";
import type { MapDeck, RenderableWall } from "./arena-snapshot.js";
import { decorCommands, wallDecor, type DecorCommand, type MapDecor } from "./decor-art.js";
import { deckSideLow, WALL_HEIGHT } from "./layer-surfaces.js";
import { elevationOf, renderOrder } from "./render-order.js";
import { WALL_DECOR_TOP_INSET, clipDecor, wallDecorFace } from "./wall-decor.js";

const WALL: RenderableWall = { kind: "rect", x: 100, y: 100, width: 200, height: 40, layer: 2 };
const ROOM = { decks: [], ground: 1 };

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
    const face = wallDecorFace(hung(180, 141), [WALL], ROOM);
    expect(face?.wall).toBe(WALL);
    expect(face?.lift).toBe(elevationOf(2, 1) + WALL_HEIGHT - WALL_DECOR_TOP_INSET);
    expect(face?.clip).toEqual({
      left: 100,
      right: 300,
      top: 140 - WALL_DECOR_TOP_INSET,
      bottom: 140 + WALL_HEIGHT - WALL_DECOR_TOP_INSET,
    });
  });

  it("hangs on a deck's column right under the deck's side, drawn over the column", () => {
    const walk: MapDeck = { layer: 3, footprint: WALL, look: "wall-walk", switched: null };
    const face = wallDecorFace(hung(180, 141), [WALL], { ...ROOM, decks: [walk] });
    const top = deckSideLow(walk, [WALL], 1);
    expect(face?.held).toBe(walk);
    expect(face?.lift).toBe(top - WALL_DECOR_TOP_INSET);
    expect(face?.clip.bottom).toBe(140 + top - elevationOf(2, 1) - WALL_DECOR_TOP_INSET);
    expect(renderOrder({ kind: "decor", layer: 2, band: 0, part: "column" })).toBeGreaterThan(
      renderOrder({ kind: "support", deckLayer: 3 }),
    );
    expect(renderOrder({ kind: "decor", layer: 2, band: 0, part: "column" })).toBeLessThan(
      renderOrder({ kind: "side-face", deckLayer: 3 }),
    );
  });

  it("hangs over env2's deck face, which runs the column's whole height, under the deck (#5165)", () => {
    // env2 paints a deck's face in the side-face plane, down to the floor.
    expect(renderOrder({ kind: "decor", layer: 2, band: 0, part: "side" })).toBeGreaterThan(
      renderOrder({ kind: "side-face", deckLayer: 3 }),
    );
    expect(renderOrder({ kind: "decor", layer: 2, band: 0, part: "side" })).toBeLessThan(
      renderOrder({ kind: "deck", deckLayer: 3 }),
    );
  });

  it("hangs on the side of the deck over a concave wall, which still draws as a wall (#4878)", () => {
    // A chevron rampart, as Threefold Keep's: its corners' mean lies in the courtyard it rings.
    const chevron: RenderableWall = {
      kind: "polygon",
      points: [
        { x: 0, y: 200 },
        { x: 200, y: 0 },
        { x: 400, y: 200 },
        { x: 360, y: 230 },
        { x: 200, y: 70 },
        { x: 40, y: 230 },
      ],
      layer: 2,
    };
    const walk: MapDeck = { layer: 3, footprint: chevron, look: "wall-walk", switched: null };
    const face = wallDecorFace(hung(120, 151), [chevron], { ...ROOM, decks: [walk] });
    expect(face?.held).toBeUndefined();
    expect(face?.side).toBe(walk);
    expect(face?.lift).toBe(elevationOf(3, 1) - WALL_DECOR_TOP_INSET);
  });

  it("finds no face on an edge facing away, or on another layer", () => {
    expect(wallDecorFace(hung(180, 100), [WALL], ROOM)).toBeUndefined();
    expect(wallDecorFace(hung(100, 120), [WALL], ROOM)).toBeUndefined();
    expect(wallDecorFace(hung(180, 140, 1), [WALL], ROOM)).toBeUndefined();
  });

  it("finds a face on a map of one layer (#4824)", () => {
    const flat = { decks: [], ground: 0 };
    expect(wallDecorFace(hung(180, 141, 0), [{ ...WALL, layer: 0 }], flat)).toBeDefined();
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

describe("every shipped wall piece shows (#4299)", () => {
  it("hangs on a face with room for some of its art, never on a column a deck's side covers", () => {
    const hidden = [...ARENA_MAPS, ...TRAINING_MAPS.values()].flatMap((map) => {
      const { structure } = structureOf(map);
      // A rock wall (#4379) is a wall all the same: only `rock: true` survives `exactOptionalPropertyTypes`.
      const walls: RenderableWall[] = map.walls.map(({ rock, ...wall }) =>
        rock === true ? { ...wall, rock } : wall,
      );
      return structure.decor.flatMap((prop, index) => {
        const face = wallDecor(prop.kind) ? wallDecorFace(prop, walls, structure) : undefined;
        if (face === undefined) {
          return [];
        }
        const commands = decorCommands(prop, BIOME[structure.biome].decor, 0, true);
        return clipDecor(commands, face.clip).length === 0
          ? [`${map.id}: ${map.decor[index]?.id ?? String(index)}`]
          : [];
      });
    });
    expect(hidden).toEqual([]);
  });
});
