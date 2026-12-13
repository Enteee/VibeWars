import { describe, expect, it } from "vitest";

import type { PathCommand } from "../../vector/path.js";
import type { CharacterDefinition, GeometryShape } from "../definition.js";
import { ELEMENTALIST } from "../definitions/elementalist.js";
import { GUARD } from "../definitions/guard.js";
import { MESMER } from "../definitions/mesmer.js";
import { MONK } from "../definitions/monk.js";
import { NECROMANCER } from "../definitions/necromancer.js";
import { PARAGON } from "../definitions/paragon.js";
import { RITUALIST } from "../definitions/ritualist.js";
import { WARRIOR } from "../definitions/warrior.js";
import { daggerComponent } from "./held.js";
import { rig } from "./rig.js";
import { materialTable, rear } from "./shapes.js";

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

describe("the casters' held items (#5083, #5088, #5156, #5176)", () => {
  it("draws the Monk's, the Necromancer's, the Mesmer's, the Elementalist's and the Ritualist's wand and focus from the one library drawing", () => {
    for (const id of ["wand", "focus"]) {
      expect(drawing(NECROMANCER, id), id).toEqual(drawing(MONK, id));
      expect(drawing(MESMER, id), id).toEqual(drawing(MONK, id));
      expect(drawing(ELEMENTALIST, id), id).toEqual(drawing(MONK, id));
      expect(drawing(RITUALIST, id), id).toEqual(drawing(MONK, id));
    }
  });
});

describe("the heater shield (#5035, #5178)", () => {
  it("draws the Warrior's and the Paragon's shield from the one library drawing", () => {
    expect(drawing(PARAGON, "shield")).toEqual(drawing(WARRIOR, "shield"));
    const shield = (definition: CharacterDefinition): unknown => {
      const { geometry: _geometry, ...rest } =
        definition.components.find((c) => c.id === "shield") ?? {};
      return rest;
    };
    expect(shield(PARAGON)).toEqual(shield(WARRIOR));
  });
});

describe("the upright spear (#5178, #5191)", () => {
  const spear = (definition: CharacterDefinition) =>
    definition.components.find((c) => c.id === "spear");

  it("draws the Paragon's and the Guard's spear from the one library drawing, the Guard's taller and steel-capped", () => {
    const ids = (definition: CharacterDefinition) =>
      spear(definition)?.geometry.h000?.map((s) => s.id);
    expect(ids(GUARD)).toEqual(ids(PARAGON));
    const butt = (definition: CharacterDefinition) =>
      spear(definition)?.geometry.h000?.find((s) => s.id === "butt")?.material;
    expect(butt(PARAGON)).toBe("gold-accent");
    expect(butt(GUARD)).toBe("metal-steel");
    const tip = (definition: CharacterDefinition) =>
      Math.max(
        ...(spear(definition)?.geometry.h000 ?? []).flatMap((s) =>
          s.path.flatMap((c) => ("y" in c ? [c.y] : [])),
        ),
      );
    expect(tip(GUARD)).toBeGreaterThan(tip(PARAGON));
  });
});

describe("the pair of daggers (#5171)", () => {
  const table = materialTable();
  const hands = { handX: 0.4, gripZ: 0.8 };
  const main = daggerComponent(table, rig("Pair", [], 0), hands, "main");
  const off = daggerComponent(table, rig("Pair", [], 0), hands, "off");

  it("holds the main hand's in the main-weapon slot and its pair in the off-hand slot", () => {
    expect(main).toMatchObject({ slot: "main-weapon", weapon: "daggers", anchor: "weapon-grip" });
    expect(off).toMatchObject({ slot: "off-hand", weapon: "daggers", anchor: "offhand-grip" });
    expect(off.offhand).toBeUndefined();
  });

  it("draws the off hand's as the main hand's mirrored across the body, front and rear", () => {
    expect(off.geometry.h000).toEqual(rear(main.geometry.h000 ?? []));
    expect(off.geometry.h180).toEqual(rear(main.geometry.h180 ?? []));
    expect(off.geometry.h000?.map((s) => s.id)).toEqual(["blade", "grip", "guard", "pommel"]);
  });

  it("holds the blades point-down below the fists, reversed", () => {
    const blade = main.geometry.h000?.find((s) => s.id === "blade");
    const ys = (blade?.path ?? []).flatMap((c) => ("y" in c ? [c.y] : []));
    expect(Math.min(...ys)).toBeLessThan(hands.gripZ - 0.4);
    expect(Math.max(...ys)).toBeLessThan(hands.gripZ);
  });
});
