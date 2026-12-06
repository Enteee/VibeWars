import { distancePointToSegment, type Vec2 } from "@vibewars/game-core";
import { describe, expect, it } from "vitest";

import { pointInShape, shapeVertices, wallToSegments, type WallShape } from "./geometry.js";
import { loadMap } from "./loader.js";
import { WALL_DECOR_KINDS, type MapData } from "./schema.js";

/**
 * Playthrough 2c (#4878): the maps from Scarred Earth to Hall of Heroes,
 * walked again after the 2.5D wall changes (#4824, #4815, #4685). One
 * assertion per finding. Threefold Keep's rampart pieces, which hung
 * behind the wall-walk's side, are a render fix: wall-decor.test.ts.
 */

const LANE = [
  "scarred-earth",
  "threefold-keep",
  "ember-pits",
  "jungle-ruins",
  "broken-tower",
  "hollow-deep",
  "brazen-causeway",
  "elite-zaishen-battle",
  "wardens-gallery",
  "hall-of-heroes-capture",
  "hall-of-heroes-king",
  "hall-of-heroes-relic",
].map((id) => loadMap(id));

/** How far in front of a wall piece's face a deck or stair that is up draws over it. */
const FACE_FRONT = 8;

/** The map's outline as a shape; every map of this lane has one. */
function outlineOf(map: MapData): WallShape {
  if (map.bounds.kind !== "outline") {
    throw new Error(`${map.id}: no outline`);
  }
  return { kind: "polygon", points: map.bounds.outline };
}

/** How far `point` lies outside `shape`: 0 inside it. */
function outside(point: Vec2, shape: WallShape): number {
  return pointInShape(point, shape)
    ? 0
    : Math.min(...wallToSegments(shape).map((side) => distancePointToSegment(point, side)));
}

describe("every lane map playthrough 2 (#4878)", () => {
  it("hangs no wall piece on a face a deck or stair that is up draws over", () => {
    const covered = LANE.flatMap((map) =>
      map.decor.flatMap((prop) => {
        if (!WALL_DECOR_KINDS.includes(prop.kind)) {
          return [];
        }
        const front = { x: prop.at.x, y: prop.at.y + FACE_FRONT };
        const over =
          map.decks.find((deck) => deck.layer > prop.layer && pointInShape(front, deck.footprint))
            ?.id ??
          map.transitions.find(
            (stair) =>
              Math.max(stair.from, stair.to) > prop.layer && pointInShape(front, stair.area),
          )?.id;
        return over === undefined ? [] : [`${map.id}: ${prop.id} under ${over}`];
      }),
    );
    expect(covered).toEqual([]);
  });
});

describe("Brazen Causeway playthrough 2 (#4878)", () => {
  it("keeps its reed pools inside the outline, not over the rock past it", () => {
    const map = loadMap("brazen-causeway");
    const rim = outlineOf(map);
    for (const water of map.water ?? []) {
      for (const corner of shapeVertices(water.area)) {
        expect(
          outside(corner, rim),
          `${water.id} at ${String(corner.x)},${String(corner.y)}`,
        ).toBeLessThan(1);
      }
    }
  });
});

describe("Jungle Ruins playthrough 2 (#4878)", () => {
  it("ends both rivers at the outline, not over the boulders past it", () => {
    const map = loadMap("jungle-ruins");
    const rim = outlineOf(map);
    for (const water of map.water ?? []) {
      for (const corner of shapeVertices(water.area)) {
        expect(
          outside(corner, rim),
          `${water.id} at ${String(corner.x)},${String(corner.y)}`,
        ).toBeLessThan(1);
      }
    }
  });
});

describe("The Elite Zaishen Battle playthrough 2 (#4878)", () => {
  it("ends each terrace where its rim wall does, inside the outline, so its face draws whole", () => {
    const map = loadMap("elite-zaishen-battle");
    const rim = outlineOf(map);
    for (const id of ["north-tier-1", "north-tier-2", "south-tier-1", "south-tier-2"]) {
      const deck = map.decks.find((each) => each.id === id);
      if (deck?.footprint.kind !== "rect") {
        throw new Error(`${id}: not a rect deck`);
      }
      const { footprint } = deck;
      const held = map.walls.find(
        (wall) =>
          wall.layer === deck.layer - 1 &&
          wall.kind === "rect" &&
          wall.x === footprint.x &&
          wall.y === footprint.y,
      );
      expect(held, id).toMatchObject({ width: footprint.width, height: footprint.height });
      for (const corner of shapeVertices(footprint)) {
        expect(outside(corner, rim), `${id} at ${String(corner.x)},${String(corner.y)}`).toBe(0);
      }
    }
  });
});

describe("Hollow Deep playthrough 2 (#4878)", () => {
  it("hangs the east ledge's banner on its face, not on the corner", () => {
    const map = loadMap("hollow-deep");
    const banner = map.decor.find((prop) => prop.id === "banner-torn-1");
    expect(banner?.at).toEqual({ x: 4240, y: 1500 });
  });
});
