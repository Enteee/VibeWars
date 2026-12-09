import { describe, expect, it } from "vitest";

import type { Placed } from "../../vector/display-list.js";
import { seededRandom } from "../../vector/path.js";
import { type Stair, stairShape } from "../composition/map-interpretation.js";
import { envLight, facedTone, facing } from "../lighting/light.js";
import { nothingBuilt } from "./component.js";
import { flightOutline, stairs, steppedCheek } from "./elevation.js";
import { MATERIALS, SHARED } from "../materials/library.js";

/**
 * A flight the way `interpretMap` lays one, through the same `stairShape`:
 * `count` treads from the foot at `low` to the head at `high`, with the
 * south side showing unless `withSide` is false (a deck hides it).
 */
function flight(uphill: Stair["uphill"], count: number, withSide = true): Stair {
  const [low, high] = [0, 28];
  const along = count * 11;
  const area =
    uphill === "n" || uphill === "s"
      ? { left: 100, top: 200, right: 160, bottom: 200 + along }
      : { left: 100, top: 200, right: 100 + along, bottom: 260 };
  const shape = stairShape(area, uphill, low, high, [], 1);
  return {
    id: "test",
    from: 0,
    to: 1,
    area,
    uphill,
    look: "stairs",
    material: "stair-stone",
    low,
    high,
    treads: shape.treads,
    side: withSide ? shape.side : [],
  };
}

/** The box every paint in `list` stays inside. */
const reach = (list: readonly Placed[]) => ({
  left: Math.min(...list.map((p) => p.box.left)),
  top: Math.min(...list.map((p) => p.box.top)),
  right: Math.max(...list.map((p) => p.box.right)),
  bottom: Math.max(...list.map((p) => p.box.bottom)),
});

/** The flight as the component builds it: everything on its side plane. */
const draw = (f: Stair, seed = "stair:test"): Placed[] => {
  const built = nothingBuilt();
  stairs.build(built, f, "stairs", seededRandom(seed), envLight(undefined));
  expect(built.floor).toHaveLength(0);
  expect(built.top).toHaveLength(0);
  return built.side;
};

/** Every paint in `list`, with those inside clips, in draw order. */
const flatten = (list: readonly Placed[]): Placed[] =>
  list.flatMap((p) => (p.paint.kind === "clip" ? [p, ...flatten(p.paint.paints)] : [p]));

const fillsOf = (list: readonly Placed[], colour: number): Placed[] =>
  flatten(list).filter((p) => p.paint.kind === "fill" && p.paint.colour === colour);

const RISER = facedTone(
  MATERIALS["stair-stone"].face,
  MATERIALS["stair-stone"],
  facing(envLight(undefined), 0, 1),
);

describe("the stairs component", () => {
  it("is deterministic for a seed", () => {
    expect(draw(flight("e", 6))).toEqual(draw(flight("e", 6)));
  });

  it("lays its fixture the way the interpretation does", () => {
    const f = flight("e", 4);
    expect(f.treads).toHaveLength(4);
    expect(f.side).toHaveLength(4);
    expect(flight("e", 4, false).side).toHaveLength(0);
  });

  it("outlines the flight tread by tread, so an across flight steps", () => {
    const f = flight("e", 4);
    const outline = flightOutline(f.treads);
    expect(outline).toHaveLength(f.treads.length * 4);
    // The near (north) edge climbs: each tread's corners sit higher than the last's.
    const northCorners = outline.slice(0, f.treads.length * 2);
    for (let i = 2; i < northCorners.length; i += 2) {
      expect(northCorners[i]?.y).toBeLessThan(northCorners[i - 2]?.y ?? Infinity);
    }
  });

  it("gives an across flight a stepped south cheek down to the lower floor", () => {
    const f = flight("w", 5);
    const floorY = f.area.bottom - f.low;
    const cheek = steppedCheek(f.treads, floorY);
    expect(cheek).toHaveLength(f.treads.length * 2 + 2);
    expect(cheek.slice(-2).every((p) => p.y === floorY)).toBe(true);
    const crest = cheek.slice(0, -2);
    expect(new Set(crest.map((p) => p.y)).size).toBe(f.treads.length);
  });

  it("stays inside the flight's area, lifted by its climb", () => {
    // The widest stroke, the lip at 2.4, grows a paint's box by half of it and 1.
    const INK = 3;
    for (const uphill of ["n", "s", "e", "w"] as const) {
      const f = flight(uphill, 6);
      const box = reach(draw(f));
      expect(box.left).toBeGreaterThanOrEqual(f.area.left - INK);
      expect(box.right).toBeLessThanOrEqual(f.area.right + INK);
      expect(box.top).toBeGreaterThanOrEqual(f.area.top - f.high - INK);
      expect(box.bottom).toBeLessThanOrEqual(f.area.bottom + INK);
    }
  });

  it("draws a cheek face only when the side shows", () => {
    const withSide = draw(flight("e", 6)).length;
    const without = draw(flight("e", 6, false)).length;
    expect(withSide).toBeGreaterThan(without);
  });

  it("draws a riser under every tread but the foot's, climbing north only", () => {
    // Without the side: its cheek faces south too, so it shares the risers' tone.
    const north = flight("n", 6, false);
    expect(fillsOf(draw(north), RISER)).toHaveLength(north.treads.length - 1);
    for (const uphill of ["s", "e", "w"] as const) {
      expect(fillsOf(draw(flight(uphill, 6, false)), RISER)).toHaveLength(0);
    }
  });

  it("puts moss on the lowest two treads and nowhere else", () => {
    for (const uphill of ["n", "e"] as const) {
      // Without the side: the cheek face grows its own moss at its foot.
      const f = flight(uphill, 6, false);
      const moss = fillsOf(draw(f), SHARED.moss);
      expect(moss).toHaveLength(2);
      // A blob is centred on its tread's middle; its box may bulge past the tread's.
      const lowest = f.treads.slice(0, 2).flat();
      const xs = lowest.map((p) => p.x);
      const ys = lowest.map((p) => p.y);
      const bed = {
        left: Math.min(...xs) - 6,
        top: Math.min(...ys) - 6,
        right: Math.max(...xs) + 6,
        bottom: Math.max(...ys) + 6,
      };
      for (const blob of moss) {
        const cx = (blob.box.left + blob.box.right) / 2;
        const cy = (blob.box.top + blob.box.bottom) / 2;
        expect(cx).toBeGreaterThanOrEqual(bed.left);
        expect(cx).toBeLessThanOrEqual(bed.right);
        expect(cy).toBeGreaterThanOrEqual(bed.top);
        expect(cy).toBeLessThanOrEqual(bed.bottom);
      }
    }
  });
});
