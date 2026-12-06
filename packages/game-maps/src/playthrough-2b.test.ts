import { describe, expect, it } from "vitest";

import { pointInShape } from "./geometry.js";
import { loadMap } from "./loader.js";

describe("moss-vale playthrough 2 (#4877)", () => {
  const vale = loadMap("moss-vale");

  it("lays every furrow on a terrace of its own layer, so none paints over a terrace face", () => {
    const furrows = (vale.paving ?? []).filter(({ id }) => id.startsWith("furrow-"));
    expect(furrows.length).toBeGreaterThan(0);
    const offTerrace: string[] = [];
    for (const { id, layer, area } of furrows) {
      if (area.kind !== "rect") throw new Error(`${id} is not a rect`);
      const corners = [
        { x: area.x, y: area.y },
        { x: area.x + area.width, y: area.y },
        { x: area.x, y: area.y + area.height },
        { x: area.x + area.width, y: area.y + area.height },
      ];
      for (const corner of corners) {
        const onDeck = vale.decks.some(
          (deck) => deck.layer === layer && pointInShape(corner, deck.footprint),
        );
        if (!onDeck) offTerrace.push(`${id} ${String(corner.x)},${String(corner.y)}`);
      }
    }
    expect(offTerrace).toEqual([]);
  });
});
