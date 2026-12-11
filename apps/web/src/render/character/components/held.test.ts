import { describe, expect, it } from "vitest";

import type { PathCommand } from "../../vector/path.js";
import type { CharacterDefinition, GeometryShape } from "../definition.js";
import { MONK } from "../definitions/monk.js";
import { NECROMANCER } from "../definitions/necromancer.js";

/** A point's coordinates of a path command, in order. */
const points = (command: PathCommand): number[] =>
  Object.entries(command)
    .filter(([key]) => key !== "op")
    .map(([, value]) => Number(value));

/**
 * A component's drawing with its first point at the origin: two wearers
 * holding the one drawing in different hands give the same shapes.
 */
function drawing(definition: CharacterDefinition, id: string): unknown {
  const geometry = definition.components.find((c) => c.id === id)?.geometry;
  if (geometry === undefined) throw new Error(`${definition.id} has no ${id}`);
  return Object.entries(geometry).map(([view, shapes]: [string, readonly GeometryShape[]]) => {
    const first = shapes[0]?.path[0];
    const [ox = 0, oy = 0] = first === undefined ? [] : points(first);
    return [
      view,
      shapes.map(({ path, ...shape }) => ({
        ...shape,
        path: path.map((command) => [
          command.op,
          ...points(command).map((v, i) => Number((v - (i % 2 === 0 ? ox : oy)).toFixed(9))),
        ]),
      })),
    ];
  });
}

describe("the casters' held items (#5083)", () => {
  it("draws the Monk's and the Necromancer's wand and focus from the one library drawing", () => {
    for (const id of ["wand", "focus"]) {
      expect(drawing(NECROMANCER, id), id).toEqual(drawing(MONK, id));
    }
  });
});
