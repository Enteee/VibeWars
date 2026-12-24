import { describe, expect, it } from "vitest";

import { createRng } from "../rng.js";
import { vec2, type Vec2 } from "../vec2.js";
import { BodyGrid } from "./body-grid.js";

interface Body {
  readonly name: number;
  at: Vec2;
}

describe("the body grid (#5245)", () => {
  // Bodies on whole units, every fifth on a cell's border, some off the map's corner.
  const rng = createRng(5);
  const point = (at: number): Vec2 =>
    at % 5 === 0
      ? vec2(128, Math.round(rng.nextFloat() * 800))
      : vec2(Math.round(rng.nextFloat() * 1100) - 50, Math.round(rng.nextFloat() * 900) - 50);
  const bodies: Body[] = Array.from({ length: 120 }, (_, name) => ({ name, at: point(name) }));

  /** Every body inside the box, in the order given: what a full scan would test. */
  function scan(list: readonly Body[], min: Vec2, max: Vec2): Body[] {
    return list.filter(
      (body) =>
        body.at.x >= min.x && body.at.x <= max.x && body.at.y >= min.y && body.at.y <= max.y,
    );
  }

  /** `near` holds every body the scan finds, and lists everything in filing order. */
  function expectSuperset(
    grid: BodyGrid<Body>,
    order: readonly Body[],
    min: Vec2,
    max: Vec2,
  ): void {
    const near = grid.near(min, max);
    expect(near).toEqual(order.filter((body) => near.includes(body)));
    for (const body of scan(order, min, max)) {
      expect(near).toContain(body);
    }
  }

  it("hands back a superset of the bodies in a box, in the order they were filed", () => {
    const grid = new BodyGrid<Body>();
    for (const body of bodies) {
      grid.insert(body, body.at);
    }
    for (let query = 0; query < 500; query += 1) {
      const centre = point(query);
      const reach = Math.round(rng.nextFloat() * 90);
      expectSuperset(
        grid,
        bodies,
        vec2(centre.x - reach, centre.y - reach),
        vec2(centre.x + reach, centre.y + reach),
      );
    }
  });

  it("follows a body that moves, keeping its place in the order, and drops one removed", () => {
    const grid = new BodyGrid<Body>();
    for (const body of bodies) {
      grid.insert(body, body.at);
    }
    const order = [...bodies];
    for (let step = 0; step < 300; step += 1) {
      const body = order[Math.floor(rng.nextFloat() * order.length)];
      if (body === undefined) {
        continue;
      }
      body.at = point(step);
      grid.move(body, body.at);
      if (step % 50 === 49) {
        grid.remove(body);
        order.splice(order.indexOf(body), 1);
      }
      const centre = point(step + 1);
      expectSuperset(
        grid,
        order,
        vec2(centre.x - 60, centre.y - 60),
        vec2(centre.x + 60, centre.y + 60),
      );
    }
    const late: Body = { name: 999, at: vec2(10, 10) };
    grid.insert(late, late.at);
    expect(grid.near(vec2(0, 0), vec2(20, 20)).at(-1)).toBe(late);
  });

  it("finds a body standing exactly on a cell's border from either side", () => {
    const grid = new BodyGrid<Body>();
    const border: Body = { name: 0, at: vec2(64, 128) };
    grid.insert(border, border.at);
    expect(grid.near(vec2(40, 100), vec2(64, 128))).toEqual([border]);
    expect(grid.near(vec2(64, 128), vec2(90, 150))).toEqual([border]);
  });
  it("fills and hands back the array it is given, holding only this call's finds (#5795)", () => {
    const grid = new BodyGrid<Body>();
    for (const body of bodies) {
      grid.insert(body, body.at);
    }
    const into: Body[] = [];
    for (let query = 0; query < 50; query += 1) {
      const centre = point(query);
      const min = vec2(centre.x - 60, centre.y - 60);
      const max = vec2(centre.x + 60, centre.y + 60);
      expect(grid.near(min, max, into)).toBe(into);
      expect(into).toEqual(grid.near(min, max));
    }
    expect(grid.near(vec2(1e6, 1e6), vec2(1e6 + 1, 1e6 + 1), into)).toEqual([]);
  });
});
