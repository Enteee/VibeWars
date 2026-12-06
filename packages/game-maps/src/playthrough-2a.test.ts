import { describe, expect, it } from "vitest";

import { pointInShape } from "./geometry.js";
import { mapsIn } from "./maps-in.test-support.js";

describe("tutorial-canyon playthrough 2 (#4876)", () => {
  const canyon = mapsIn("tutorial").find(({ id }) => id === "tutorial-canyon");
  if (canyon === undefined) throw new Error("tutorial-canyon is missing");

  it("walls the hall's north, west and south rims, so its floor does not end in the void", () => {
    const hall = canyon.paving?.find(({ id }) => id === "hall-floor")?.area;
    if (hall?.kind !== "rect") throw new Error("hall-floor is not a rect");
    const walled = (x: number, y: number) =>
      canyon.walls.some((wall) => wall.layer === 1 && pointInShape({ x, y }, wall));
    const inset = 10;
    const unwalled: string[] = [];
    for (let x = hall.x + inset; x <= hall.x + hall.width - inset; x += 50) {
      if (!walled(x, hall.y + inset)) unwalled.push(`north ${String(x)}`);
      if (!walled(x, hall.y + hall.height - inset)) unwalled.push(`south ${String(x)}`);
    }
    for (let y = hall.y + inset; y <= hall.y + hall.height - inset; y += 50) {
      if (!walled(hall.x + inset, y)) unwalled.push(`west ${String(y)}`);
    }
    expect(unwalled).toEqual([]);
  });
});
