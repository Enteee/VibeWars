import { describe, expect, it } from "vitest";

import { ELEVATION_STEP } from "@vibewars/game-maps/schema";

import {
  characterBand,
  DROP_FALL_SECONDS,
  easeElevation,
  fallLift,
  FIGURE_DEPTH_SPAN,
  ELEVATION_EASE_SECONDS,
  elevationOf,
  renderOrder,
  type RenderItem,
} from "./render-order.js";

const character = (band: number): RenderItem => ({ kind: "character", band, part: "body" });

describe("renderOrder (#2810, section 8: 12)", () => {
  it("runs terrain, ground characters, walls, supports, side faces, decks, elevated characters, effects, UI", () => {
    const items: readonly RenderItem[] = [
      { kind: "terrain" },
      character(0),
      { kind: "wall", layer: 0 },
      { kind: "support", deckLayer: 1 },
      { kind: "side-face", deckLayer: 1 },
      { kind: "deck", deckLayer: 1 },
      character(1),
      { kind: "effect" },
      { kind: "shot-glow" },
      { kind: "ui" },
    ];
    const orders = items.map(renderOrder);
    expect(orders).toEqual([...orders].sort((a, b) => a - b));
    expect(new Set(orders).size).toBe(items.length);
  });

  it("draws someone under a deck beneath it, and someone on it above", () => {
    const deck = renderOrder({ kind: "deck", deckLayer: 1 });
    expect(renderOrder(character(0))).toBeLessThan(deck);
    expect(renderOrder(character(1))).toBeGreaterThan(deck);
  });

  it("draws a body's health bar over its band's marks, and over a deck over it (#3292, #4323)", () => {
    const part = (band: number, p: "marks" | "bar"): number =>
      renderOrder({ kind: "character", band, part: p });
    expect(part(0, "marks")).toBeLessThan(part(0, "bar"));
    expect(part(0, "bar")).toBeGreaterThan(renderOrder({ kind: "tunnel-cover", deckLayer: 1 }));
    expect(part(0, "bar")).toBeGreaterThan(renderOrder({ kind: "deck", deckLayer: 1 }));
    expect(part(0, "bar")).toBeGreaterThan(renderOrder({ kind: "wall", layer: 0 }));
    expect(part(0, "bar")).toBeLessThan(part(1, "marks"));
  });

  it("draws the ground over a tunnel over whoever is in it, under the ground's deck (#3234)", () => {
    const cover = renderOrder({ kind: "tunnel-cover", deckLayer: 1 });
    expect(renderOrder(character(0))).toBeLessThan(cover);
    expect(renderOrder({ kind: "wall", layer: 0 })).toBeLessThan(cover);
    expect(cover).toBeLessThan(renderOrder({ kind: "deck", deckLayer: 1 }));
    expect(cover).toBeLessThan(renderOrder(character(1)));
  });

  it("draws a tunnel's seam over the ground's paving, under whoever stands on it (#3236)", () => {
    const seam = renderOrder({ kind: "tunnel-seam", deckLayer: 1 });
    expect(renderOrder({ kind: "paving", layer: 1 })).toBeLessThan(seam);
    expect(seam).toBeLessThan(renderOrder(character(1)));
  });

  it("stacks a third layer the same way", () => {
    const deck = renderOrder({ kind: "deck", deckLayer: 2 });
    expect(renderOrder(character(1))).toBeLessThan(deck);
    expect(renderOrder(character(2))).toBeGreaterThan(deck);
  });

  it("keeps a body's disc under its layer's walls, and its standing parts in order (#4323)", () => {
    const glyph = renderOrder({ kind: "character", band: 0, part: "glyph" });
    const marks = renderOrder({ kind: "character", band: 0, part: "marks" });
    expect(renderOrder(character(0))).toBeLessThan(renderOrder({ kind: "wall", layer: 0 }));
    expect(renderOrder(character(0))).toBeLessThan(glyph);
    expect(glyph).toBeLessThan(marks);
  });

  it("draws every standing part of a body over every structure on every layer, under the weather (#4323)", () => {
    const structures = [0, 1, 2, 3, 4].flatMap((layer): RenderItem[] => [
      { kind: "wall", layer },
      { kind: "wall-texture", layer },
      { kind: "wall-top", layer },
      { kind: "breakable", layer },
      { kind: "support", deckLayer: layer },
      { kind: "side-face", deckLayer: layer },
      { kind: "tunnel-cover", deckLayer: layer },
      { kind: "tunnel-grain", deckLayer: layer },
      { kind: "lip-grain", deckLayer: layer, part: "lines" },
      { kind: "tunnel-seam", deckLayer: layer },
      { kind: "deck-texture", deckLayer: layer },
      { kind: "deck", deckLayer: layer },
      { kind: "overhang", layer },
      { kind: "lift-pad", upperLayer: layer },
      { kind: "ramp", upperLayer: layer },
      { kind: "lift", upperLayer: layer },
      { kind: "decor", layer, band: layer, part: "tall" },
    ]);
    const top = Math.max(...structures.map(renderOrder));
    const parts = ["figure", "badge", "glyph", "marks", "bar"] as const;
    const orders = [0, 1, 2, 3].flatMap((band) =>
      parts.map((part) => renderOrder({ kind: "character", band, part })),
    );
    expect(orders).toEqual([...orders].sort((a, b) => a - b));
    expect(Math.min(...orders)).toBeGreaterThan(top);
    expect(Math.max(...orders) + FIGURE_DEPTH_SPAN).toBeLessThan(renderOrder({ kind: "weather" }));
  });

  it("draws a stacked figure over its ground marks, then its badge, then its glyph (ADR-0057)", () => {
    const part = (p: "figure" | "badge" | "glyph"): number =>
      renderOrder({ kind: "character", band: 0, part: p });
    expect(renderOrder(character(0))).toBeLessThan(part("figure"));
    expect(part("figure") + FIGURE_DEPTH_SPAN).toBeLessThan(part("badge"));
    expect(part("badge")).toBeLessThan(part("glyph"));
  });

  it("lights a layer over its surfaces and under whoever stands on it (#2987)", () => {
    const ground = renderOrder({ kind: "lighting", layer: 0 });
    const groundEffect = renderOrder({ kind: "lit-ground-effect" });
    expect(renderOrder({ kind: "terrain" })).toBeLessThan(ground);
    expect(ground).toBeLessThan(groundEffect);
    expect(groundEffect).toBeLessThan(renderOrder(character(0)));
    const deck = renderOrder({ kind: "lighting", layer: 1 });
    expect(renderOrder({ kind: "ramp", upperLayer: 1 })).toBeLessThan(deck);
    expect(renderOrder({ kind: "deck", deckLayer: 1 })).toBeLessThan(deck);
    expect(deck).toBeLessThan(renderOrder(character(1)));
  });

  it("draws a ward on a deck over that deck, under whoever stands there and the deck above (#2979)", () => {
    const ward = renderOrder({ kind: "ground-effect", layer: 1 });
    expect(renderOrder({ kind: "deck", deckLayer: 1 })).toBeLessThan(ward);
    expect(renderOrder({ kind: "ramp", upperLayer: 1 })).toBeLessThan(ward);
    expect(renderOrder({ kind: "lighting", layer: 1 })).toBeLessThan(ward);
    expect(ward + 0.1).toBeLessThan(renderOrder(character(1)));
    expect(ward).toBeLessThan(renderOrder({ kind: "deck", deckLayer: 2 }));
  });

  it("draws a torch or hearth over its layer's light and wards, under whoever stands there (#2989)", () => {
    for (const layer of [0, 1, 2]) {
      const mark = renderOrder({ kind: "light-mark", layer });
      expect(renderOrder({ kind: "lighting", layer })).toBeLessThan(mark);
      expect(renderOrder({ kind: "ground-effect", layer })).toBeLessThan(mark);
      expect(mark).toBeLessThan(renderOrder(character(layer)));
      expect(mark).toBeLessThan(renderOrder({ kind: "wall", layer }));
    }
    expect(renderOrder({ kind: "lit-ground-effect" })).toBeLessThan(
      renderOrder({ kind: "light-mark", layer: 0 }),
    );
  });

  it("draws a goal mark over its layer's floor, light and torches, under whoever walks onto it (#3221)", () => {
    for (const layer of [0, 1, 2]) {
      const goal = renderOrder({ kind: "goal-mark", layer });
      expect(renderOrder({ kind: "lighting", layer })).toBeLessThan(goal);
      expect(renderOrder({ kind: "paving", layer })).toBeLessThan(goal);
      expect(renderOrder({ kind: "light-mark", layer })).toBeLessThan(goal);
      expect(goal).toBeLessThan(renderOrder(character(layer)));
      expect(goal).toBeLessThan(renderOrder({ kind: "wall", layer }));
    }
    expect(renderOrder({ kind: "ground-grain", part: "floor" })).toBeLessThan(
      renderOrder({ kind: "goal-mark", layer: 0 }),
    );
    expect(renderOrder({ kind: "deck", deckLayer: 1 })).toBeLessThan(
      renderOrder({ kind: "goal-mark", layer: 1 }),
    );
    expect(renderOrder({ kind: "goal-mark", layer: 0 })).toBeLessThan(
      renderOrder(character(characterBand(0))),
    );
  });

  it("lays scenery on a wall just over it, under the deck above and over the bodies under it (#3326)", () => {
    for (const layer of [0, 1, 2]) {
      const top = renderOrder({ kind: "wall-top", layer });
      expect(renderOrder({ kind: "wall", layer })).toBeLessThan(top);
      expect(renderOrder({ kind: "character", band: layer, part: "body" })).toBeLessThan(top);
      expect(top).toBeLessThan(renderOrder({ kind: "support", deckLayer: layer + 1 }));
      expect(top).toBeLessThan(renderOrder({ kind: "deck", deckLayer: layer + 1 }));
    }
  });

  it("puts a body in its layer's band, on a map of one layer or many (#4824)", () => {
    expect(characterBand(1)).toBe(1);
    expect(characterBand(0)).toBe(0);
  });

  it("draws a lever, gate or portal end in its own layer's band, over its deck (#3409)", () => {
    const body = (layer: number): number =>
      renderOrder({ kind: "character", band: characterBand(layer), part: "body" });
    for (const under of [
      { kind: "deck", deckLayer: 1 },
      { kind: "paving", layer: 1 },
    ] as const) {
      expect(body(1)).toBeGreaterThan(renderOrder(under));
      expect(body(0)).toBeLessThan(renderOrder(under));
    }
  });
});

describe("the elevation offset (ADR-0051)", () => {
  it("is a step per layer, and none on the ground", () => {
    expect([0, 1, 2].map((layer) => elevationOf(layer, 0))).toEqual([
      0,
      ELEVATION_STEP,
      2 * ELEVATION_STEP,
    ]);
  });

  it("is negative below the ground (#2973)", () => {
    expect([0, 1, 2].map((layer) => elevationOf(layer, 1))).toEqual([
      -ELEVATION_STEP,
      0,
      ELEVATION_STEP,
    ]);
  });

  it("draws a pit's floor over the floor and under whoever is in it (#2973)", () => {
    expect(renderOrder({ kind: "pit" })).toBeGreaterThan(
      renderOrder({ kind: "ground-grain", part: "floor" }),
    );
    expect(renderOrder({ kind: "pit" })).toBeLessThan(
      renderOrder({ kind: "character", band: 0, part: "body" }),
    );
    // The ground over a tunnel or a pit's lip covers the pit's bodies' discs.
    expect(renderOrder({ kind: "deck", deckLayer: 1 })).toBeGreaterThan(
      renderOrder({ kind: "character", band: 0, part: "body" }),
    );
  });

  it("draws a pit's rim under env2 over the ground and its lip's edge, under whoever stands there (#5137)", () => {
    const rim = renderOrder({ kind: "pit-rim", deckLayer: 1 });
    expect(rim).toBeGreaterThan(renderOrder({ kind: "deck", deckLayer: 1 }));
    expect(rim).toBeGreaterThan(renderOrder({ kind: "lip-grain", deckLayer: 1, part: "lines" }));
    expect(rim).toBeLessThan(renderOrder({ kind: "character", band: 1, part: "body" }));
    // The pit and the stair down into it stay under the tunnel's mouth.
    expect(renderOrder({ kind: "pit" })).toBeLessThan(renderOrder({ kind: "pit-mouth" }));
  });

  it("draws the ground's grain over the floor, its edge over the grain, both under the pits and the paving (#3484)", () => {
    const order: readonly RenderItem[] = [
      { kind: "ground-grain", part: "stencil" },
      { kind: "ground-grain", part: "floor" },
      { kind: "ground-grain", part: "grain" },
      { kind: "ground-grain", part: "release" },
      { kind: "ground-grain", part: "lines" },
      { kind: "pit" },
      { kind: "paving", layer: 0 },
    ];
    const depths = order.map(renderOrder);
    expect(depths).toEqual([...depths].sort((a, b) => a - b));
    expect(new Set(depths).size).toBe(depths.length);
  });

  it("draws a patch's grain over its ground, and a lip's edge over its grain, under the deck (#3484)", () => {
    for (const deckLayer of [1, 2]) {
      const order: readonly RenderItem[] = [
        { kind: "tunnel-cover", deckLayer },
        { kind: "tunnel-grain", deckLayer },
        { kind: "deck", deckLayer },
        { kind: "lip-grain", deckLayer, part: "grain" },
        { kind: "lip-grain", deckLayer, part: "lines" },
        { kind: "paving", layer: deckLayer },
      ];
      const depths = order.map(renderOrder);
      expect(depths).toEqual([...depths].sort((a, b) => a - b));
      expect(new Set(depths).size).toBe(depths.length);
    }
  });

  it("eases a change of layer over about 150 ms, either way", () => {
    expect(ELEVATION_EASE_SECONDS).toBe(0.15);
    expect(easeElevation(0, ELEVATION_STEP, ELEVATION_EASE_SECONDS / 2)).toBeCloseTo(
      ELEVATION_STEP / 2,
    );
    expect(easeElevation(ELEVATION_STEP, 0, ELEVATION_EASE_SECONDS / 2)).toBeCloseTo(
      ELEVATION_STEP / 2,
    );
  });

  it("never overshoots", () => {
    expect(easeElevation(0, ELEVATION_STEP, 1)).toBe(ELEVATION_STEP);
    expect(easeElevation(ELEVATION_STEP, 0, 1)).toBe(0);
  });
});

describe("a fall off a drop-off (#3069)", () => {
  it("lands a layer down in 0.25 s, slow off the lip and fastest at the landing", () => {
    expect(DROP_FALL_SECONDS).toBe(0.25);
    expect(fallLift(ELEVATION_STEP, 0, 0)).toBe(ELEVATION_STEP);
    expect(fallLift(ELEVATION_STEP, 0, DROP_FALL_SECONDS / 2)).toBeCloseTo(ELEVATION_STEP * 0.75);
    expect(fallLift(ELEVATION_STEP, 0, DROP_FALL_SECONDS)).toBe(0);
    expect(fallLift(ELEVATION_STEP, 0, 1)).toBe(0);
  });
});

describe("the outside's place in the order (#3066)", () => {
  it("draws the land outside a ground outline under the floor, which is the ground inside it", () => {
    expect(renderOrder({ kind: "outside" })).toBeLessThan(
      renderOrder({ kind: "ground-grain", part: "floor" }),
    );
    expect(renderOrder({ kind: "outside" })).toBeLessThan(renderOrder({ kind: "pit" }));
  });
});

describe("water's place in the order (#2984)", () => {
  const water = (layer: number, part: "surface" | "cells" | "ripples"): RenderItem => ({
    kind: "water",
    layer,
    part,
  });

  it("draws ground water over the floor, its ripples over it, both under the ward circles, the terrain and the light", () => {
    const items: readonly RenderItem[] = [
      { kind: "ground-grain", part: "floor" },
      water(0, "surface"),
      water(0, "cells"),
      water(0, "ripples"),
      { kind: "ground-effect", layer: 0 },
      { kind: "terrain" },
      { kind: "lighting", layer: 0 },
      character(0),
    ];
    const orders = items.map(renderOrder);
    expect(orders).toEqual([...orders].sort((a, b) => a - b));
    expect(new Set(orders).size).toBe(items.length);
  });

  it("draws a deck's water on the deck and its ramp, under its light, whoever stands there and the next deck up", () => {
    const items: readonly RenderItem[] = [
      { kind: "deck", deckLayer: 1 },
      { kind: "ramp", upperLayer: 1 },
      water(1, "surface"),
      water(1, "cells"),
      water(1, "ripples"),
      { kind: "lighting", layer: 1 },
      character(1),
      { kind: "wall", layer: 1 },
      { kind: "deck", deckLayer: 2 },
    ];
    const orders = items.map(renderOrder);
    expect(orders).toEqual([...orders].sort((a, b) => a - b));
  });
});

describe("a ground over pits (#2973)", () => {
  it("draws the pit, then the ground's cover, water, light and wards, then whoever stands on it", () => {
    const items: readonly RenderItem[] = [
      { kind: "ground-grain", part: "floor" },
      { kind: "pit" },
      { kind: "character", band: characterBand(0), part: "body" },
      { kind: "deck", deckLayer: 1 },
      { kind: "ramp", upperLayer: 1 },
      { kind: "water", layer: 1, part: "surface" },
      { kind: "water", layer: 1, part: "ripples" },
      { kind: "lighting", layer: 1 },
      { kind: "ground-effect", layer: 1 },
      { kind: "character", band: characterBand(1), part: "body" },
      { kind: "wall", layer: 1 },
      { kind: "deck", deckLayer: 2 },
    ];
    const orders = items.map(renderOrder);
    expect(orders).toEqual([...orders].sort((a, b) => a - b));
    expect(new Set(orders).size).toBe(items.length);
  });
});

describe("an effect zone's place in the order (ADR-0053, #3024)", () => {
  it("draws a ground zone, its painted ground then its marks, over the ground's water and light, under its torches and bodies", () => {
    const items: readonly RenderItem[] = [
      { kind: "ground-grain", part: "floor" },
      { kind: "water", layer: 0, part: "ripples" },
      { kind: "lighting", layer: 0 },
      { kind: "zone", layer: 0, part: "ground" },
      { kind: "zone", layer: 0, part: "marks" },
      { kind: "lit-ground-effect" },
      { kind: "light-mark", layer: 0 },
      { kind: "character", band: characterBand(0), part: "body" },
    ];
    const orders = items.map(renderOrder);
    expect(orders).toEqual([...orders].sort((a, b) => a - b));
    expect(new Set(orders).size).toBe(items.length);
  });

  it("draws a deck's zone over its water and light, under its wards, torches and whoever stands there", () => {
    const items: readonly RenderItem[] = [
      { kind: "deck", deckLayer: 1 },
      { kind: "water", layer: 1, part: "ripples" },
      { kind: "lighting", layer: 1 },
      { kind: "zone", layer: 1, part: "marks" },
      { kind: "ground-effect", layer: 1 },
      { kind: "light-mark", layer: 1 },
      { kind: "character", band: 1, part: "body" },
    ];
    const orders = items.map(renderOrder);
    expect(orders).toEqual([...orders].sort((a, b) => a - b));
    expect(new Set(orders).size).toBe(items.length);
  });
});

describe("a glow pool's place in the order (#5149)", () => {
  it("draws a ground glow pool over the ground's water and light, under its zones and wards", () => {
    const items: readonly RenderItem[] = [
      { kind: "water", layer: 0, part: "shore" },
      { kind: "lighting", layer: 0 },
      { kind: "water", layer: 0, part: "glow" },
      { kind: "zone", layer: 0, part: "ground" },
      { kind: "lit-ground-effect" },
      { kind: "character", band: characterBand(0), part: "body" },
    ];
    const orders = items.map(renderOrder);
    expect(orders).toEqual([...orders].sort((a, b) => a - b));
    expect(new Set(orders).size).toBe(items.length);
  });

  it("draws a deck's glow pool over its water and light, under its zones, wards and the next deck up", () => {
    const items: readonly RenderItem[] = [
      { kind: "water", layer: 1, part: "shore" },
      { kind: "lighting", layer: 1 },
      { kind: "water", layer: 1, part: "glow" },
      { kind: "zone", layer: 1, part: "ground" },
      { kind: "ground-effect", layer: 1 },
      { kind: "character", band: 1, part: "body" },
      { kind: "deck", deckLayer: 2 },
    ];
    const orders = items.map(renderOrder);
    expect(orders).toEqual([...orders].sort((a, b) => a - b));
    expect(new Set(orders).size).toBe(items.length);
  });
});

describe("a ground cosmetic's place in the order (ADR-0056 §4, #3578)", () => {
  it("draws a ground aura on the ground's water, under its wards, light, zones and bodies", () => {
    const items: readonly RenderItem[] = [
      { kind: "water", layer: 0, part: "ripples" },
      { kind: "cosmetic-ground", layer: 0 },
      { kind: "ground-effect", layer: 0 },
      { kind: "lighting", layer: 0 },
      { kind: "zone", layer: 0, part: "ground" },
      { kind: "light-mark", layer: 0 },
      { kind: "character", band: characterBand(0), part: "body" },
    ];
    const orders = items.map(renderOrder);
    expect(orders).toEqual([...orders].sort((a, b) => a - b));
    expect(new Set(orders).size).toBe(items.length);
  });

  it("draws a deck's aura on its water, under its light, zones, wards and bodies, and over the stack below", () => {
    const items: readonly RenderItem[] = [
      { kind: "character", band: characterBand(0), part: "body" },
      { kind: "deck", deckLayer: 1 },
      { kind: "water", layer: 1, part: "ripples" },
      { kind: "cosmetic-ground", layer: 1 },
      { kind: "lighting", layer: 1 },
      { kind: "zone", layer: 1, part: "ground" },
      { kind: "ground-effect", layer: 1 },
      { kind: "character", band: characterBand(1), part: "body" },
    ];
    const orders = items.map(renderOrder);
    expect(orders).toEqual([...orders].sort((a, b) => a - b));
    expect(new Set(orders).size).toBe(items.length);
  });
});

describe("atmosphere's place in the order (#3032)", () => {
  it("draws a ground fog bank over its zones, under its wards, torches and bodies", () => {
    const items: readonly RenderItem[] = [
      { kind: "water", layer: 0, part: "ripples" },
      { kind: "lighting", layer: 0 },
      { kind: "zone", layer: 0, part: "marks" },
      { kind: "fog", layer: 0 },
      { kind: "lit-ground-effect" },
      { kind: "light-mark", layer: 0 },
      { kind: "character", band: characterBand(0), part: "body" },
    ];
    const orders = items.map(renderOrder);
    expect(orders).toEqual([...orders].sort((a, b) => a - b));
  });

  it("draws a deck's fog over its zones, under its wards and whoever stands there", () => {
    const items: readonly RenderItem[] = [
      { kind: "deck", deckLayer: 1 },
      { kind: "zone", layer: 1, part: "marks" },
      { kind: "fog", layer: 1 },
      { kind: "ground-effect", layer: 1 },
      { kind: "character", band: 1, part: "body" },
    ];
    const orders = items.map(renderOrder);
    expect(orders).toEqual([...orders].sort((a, b) => a - b));
  });

  it("draws a plume over the bodies' discs on its band, under its walls and the deck above", () => {
    const items: readonly RenderItem[] = [
      { kind: "character", band: 0, part: "body" },
      { kind: "plume", band: 0 },
      { kind: "wall", layer: 0 },
      { kind: "deck", deckLayer: 1 },
    ];
    const orders = items.map(renderOrder);
    expect(orders).toEqual([...orders].sort((a, b) => a - b));
  });

  it("draws the weather once, over the world and under effects and the HUD", () => {
    const top = Math.max(
      renderOrder({ kind: "plume", band: 3 }),
      renderOrder({ kind: "deck", deckLayer: 3 }),
      renderOrder({ kind: "character", band: 3, part: "marks" }),
    );
    expect(renderOrder({ kind: "weather" })).toBeGreaterThan(top);
    expect(renderOrder({ kind: "weather" })).toBeLessThan(renderOrder({ kind: "hidden-outline" }));
    expect(renderOrder({ kind: "weather" })).toBeLessThan(renderOrder({ kind: "ui" }));
  });

  it("draws the vignette over the ground and under every gameplay layer (#4057)", () => {
    const vignette = renderOrder({ kind: "vignette" });
    expect(vignette).toBeGreaterThan(renderOrder({ kind: "cosmetic-ground", layer: 0 }));
    expect(vignette).toBeGreaterThan(renderOrder({ kind: "paving", layer: 0 }));
    expect(vignette).toBeLessThan(renderOrder({ kind: "ground-effect", layer: 0 }));
    expect(vignette).toBeLessThan(renderOrder({ kind: "zone", layer: 0, part: "ground" }));
    expect(vignette).toBeLessThan(renderOrder({ kind: "character", band: 0, part: "body" }));
  });

  it("draws a deck layer's vignette over its deck and under every gameplay layer on it (#4070)", () => {
    for (const layer of [1, 2, 3]) {
      const vignette = renderOrder({ kind: "deck-vignette", deckLayer: layer });
      expect(vignette).toBeGreaterThan(renderOrder({ kind: "deck", deckLayer: layer }));
      expect(vignette).toBeGreaterThan(renderOrder({ kind: "ramp", upperLayer: layer }));
      expect(vignette).toBeGreaterThan(renderOrder({ kind: "paving", layer }));
      expect(vignette).toBeGreaterThan(renderOrder({ kind: "water", layer, part: "ripples" }));
      expect(vignette).toBeGreaterThan(renderOrder({ kind: "cosmetic-ground", layer }));
      expect(vignette).toBeLessThan(renderOrder({ kind: "lighting", layer }));
      expect(vignette).toBeLessThan(renderOrder({ kind: "zone", layer, part: "ground" }));
      expect(vignette).toBeLessThan(renderOrder({ kind: "ground-effect", layer }));
      expect(vignette).toBeLessThan(renderOrder({ kind: "character", band: layer, part: "body" }));
      expect(vignette).toBeLessThan(renderOrder({ kind: "deck", deckLayer: layer + 1 }));
    }
  });
});

describe("paving's place in the order (#3210)", () => {
  it("draws ground paving over the floor, the outside and a pit's floor, under the water, wards, terrain, light and bodies", () => {
    const items: readonly RenderItem[] = [
      { kind: "outside" },
      { kind: "ground-grain", part: "floor" },
      { kind: "pit" },
      { kind: "paving", layer: 0 },
      { kind: "water", layer: 0, part: "surface" },
      { kind: "ground-effect", layer: 0 },
      { kind: "terrain" },
      { kind: "lighting", layer: 0 },
      character(0),
    ];
    const orders = items.map(renderOrder);
    expect(orders).toEqual([...orders].sort((a, b) => a - b));
    expect(new Set(orders).size).toBe(items.length);
  });

  it("draws paving on a raised ground over its deck and ramps, under its water, light and bodies", () => {
    const items: readonly RenderItem[] = [
      { kind: "deck", deckLayer: 1 },
      { kind: "ramp", upperLayer: 1 },
      { kind: "paving", layer: 1 },
      { kind: "water", layer: 1, part: "surface" },
      { kind: "lighting", layer: 1 },
      character(1),
      { kind: "wall", layer: 1 },
    ];
    const orders = items.map(renderOrder);
    expect(orders).toEqual([...orders].sort((a, b) => a - b));
  });
});
