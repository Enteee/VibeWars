import { describe, expect, it } from "vitest";

import emberPits from "../maps/ember-pits/map.json" with { type: "json" };
import { matchLayers } from "./layers.js";
import { validateMapData } from "./schema.js";

describe("matchLayers (#4403)", () => {
  it("hands out one object a map, so every match on it shares one nav graph", () => {
    const map = validateMapData(emberPits);
    expect(matchLayers(map)).toBe(matchLayers(map));
    expect(matchLayers({ ...map })).not.toBe(matchLayers(map));
  });
});
