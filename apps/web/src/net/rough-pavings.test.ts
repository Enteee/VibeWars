import { ROUGHEN } from "@vibewars/game-maps/roughen";
import type { MapPaving } from "@vibewars/game-maps/schema";
import { describe, expect, it } from "vitest";

import { shapeOutline } from "../render/layer-surfaces.js";
import { roughPavings } from "./rough-pavings.js";

const street = (): MapPaving => ({
  id: "main-street",
  layer: 0,
  look: "cobbles",
  area: {
    kind: "polygon",
    points: [
      { x: 100, y: 100 },
      { x: 420, y: 120 },
      { x: 400, y: 260 },
      { x: 240, y: 200 },
      { x: 110, y: 240 },
    ],
  },
});

describe("roughPavings (#4304)", () => {
  const map = { id: "moss-vale", width: 1000, height: 1000 };
  const lava: MapPaving = { ...street(), id: "flow", look: "lava" };

  it("roughens a stone paving the same on every load, a point every L at most", () => {
    const [rough] = roughPavings(map, [street()]);
    expect(roughPavings(map, [street()])).toEqual([rough]);
    const outline = rough === undefined ? [] : shapeOutline(rough.area);
    const authored = shapeOutline(street().area);
    const cuts = authored.reduce((sum, p, k) => {
      const q = authored[(k + 1) % authored.length] ?? p;
      return sum + Math.ceil(Math.hypot(q.x - p.x, q.y - p.y) / ROUGHEN.paving.L);
    }, 0);
    expect(outline).toHaveLength(cuts);
    expect(outline).not.toEqual(authored);
    const [other] = roughPavings({ ...map, id: "ember-pits" }, [street()]);
    expect(other).not.toEqual(rough);
  });

  it("leaves lava as its zone's shape", () => {
    expect(roughPavings(map, [lava])).toEqual([lava]);
  });
});
