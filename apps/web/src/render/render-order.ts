/**
 * The explicit draw order of a layered arena (ADR-0051, #2810): floor,
 * ground water, ground effects, terrain, ground characters, walls, supports, side faces, decks, elevated
 * characters, effects, UI, as plain numbers. One stack per layer: a deck
 * of layer `n` closes the stack below it, so whoever stands under it
 * draws beneath it and whoever stands on it draws above. Only a body's
 * disc or ring keeps to that stack; its figure, badge, glyph, marks and
 * bar draw over every layer's structures (ADR-0061, #4323), the figure
 * a team-colour silhouette where its feet are under one.
 *
 * Layers here are indices from the bottom, not from the ground (#2973):
 * on a map with pits, layer 0 is the pits' floor, and the ground over a
 * tunnel or a pit's near lip draws as a deck of the ground's layer.
 */

import { ELEVATION_STEP } from "@vibewars/game-maps/schema";

/** A body's parts on one character band, in the order they draw. */
export type CharacterPart = "body" | "figure" | "badge" | "glyph" | "marks" | "bar";

/**
 * A body of water's parts (#2984): its fill, its drifting cells (#4058),
 * the ripples on it, then a shallow one's bank of foam and wet ground (#4311).
 */
export type WaterPart = "surface" | "cells" | "ripples" | "shore" | "glow";

/** An effect zone's parts (#3052): its painted ground, then its moving marks and edge. */
export type ZonePart = "ground" | "cells" | "marks";
/** A decor prop's parts (#4013): its shadow, its low strokes, then what stands tall. */
export type DecorPart = "shadow" | "low" | "tall" | "wall" | "column" | "side";
/**
 * The ground grain's steps (#3484): the outline into the stencil, the
 * grain through it, the outline out, then the floor's edge over the
 * grain.
 */
export type GrainPart = "stencil" | "floor" | "grain" | "release" | "lines";
/** The grain on a pit's near lip (#3484), then the pit's edge. */
export type LipGrainPart = "grain" | "lines";

export type RenderItem =
  | { readonly kind: "outside" }
  | { readonly kind: "ground-grain"; readonly part: GrainPart }
  | { readonly kind: "pit" }
  | { readonly kind: "pit-mouth" }
  | { readonly kind: "paving"; readonly layer: number }
  | { readonly kind: "water"; readonly layer: number; readonly part: WaterPart }
  | { readonly kind: "zone"; readonly layer: number; readonly part: ZonePart }
  | { readonly kind: "cosmetic-ground"; readonly layer: number }
  | { readonly kind: "ground-effect"; readonly layer: number }
  | { readonly kind: "fog"; readonly layer: number }
  | { readonly kind: "plume"; readonly band: number }
  | { readonly kind: "weather" }
  | { readonly kind: "elite-glow" }
  | { readonly kind: "vignette" }
  | { readonly kind: "deck-vignette"; readonly deckLayer: number }
  | { readonly kind: "terrain" }
  | { readonly kind: "lighting"; readonly layer: number }
  | { readonly kind: "lit-ground-effect" }
  | { readonly kind: "light-mark"; readonly layer: number }
  | { readonly kind: "goal-mark"; readonly layer: number }
  | {
      readonly kind: "decor";
      readonly layer: number;
      readonly band: number;
      readonly part: DecorPart;
    }
  | { readonly kind: "character"; readonly band: number; readonly part: CharacterPart }
  | { readonly kind: "wall"; readonly layer: number }
  | { readonly kind: "wall-texture"; readonly layer: number }
  | { readonly kind: "wall-top"; readonly layer: number }
  | { readonly kind: "door"; readonly layer: number }
  | { readonly kind: "breakable"; readonly layer: number }
  | { readonly kind: "support"; readonly deckLayer: number }
  | { readonly kind: "side-face"; readonly deckLayer: number }
  | { readonly kind: "tunnel-cover"; readonly deckLayer: number }
  | { readonly kind: "tunnel-grain"; readonly deckLayer: number }
  | { readonly kind: "tunnel-vignette"; readonly deckLayer: number }
  | { readonly kind: "lip-grain"; readonly deckLayer: number; readonly part: LipGrainPart }
  | { readonly kind: "pit-rim"; readonly deckLayer: number }
  | { readonly kind: "tunnel-seam"; readonly deckLayer: number }
  | { readonly kind: "deck-texture"; readonly deckLayer: number }
  | { readonly kind: "deck"; readonly deckLayer: number }
  | { readonly kind: "overhang"; readonly layer: number }
  | { readonly kind: "lift-pad"; readonly upperLayer: number }
  | { readonly kind: "ramp"; readonly upperLayer: number }
  | { readonly kind: "lift"; readonly upperLayer: number }
  | { readonly kind: "hidden-outline" }
  | { readonly kind: "effect" }
  | { readonly kind: "cast-badge" }
  | { readonly kind: "shot-glow" }
  | { readonly kind: "ui" }
  | { readonly kind: "edge-marker" };

const LAYER_STACK = 10;
/** The land outside a ground outline (#3066): under the floor, which is the ground inside it. */
const OUTSIDE = -3;
/**
 * A pit's sunk floor, far wall and ramp (#2973): over the floor, under the
 * water, wards and bodies in it, and under the ground's lip in front of it.
 */
const PIT = -1.8;
/**
 * A tunnel's mouth in a pit, its jambs and the shadow it casts (#4814):
 * over the pit's floor and the ramp down it, under the pit's water.
 */
const PIT_MOUTH = -1.75;
/**
 * The ground's floor in its material (#4309), its dressing over that
 * (#3484), both kept inside the ground's outline by a stencil, its edge
 * over them, all under the pits, the paving and everything on the ground.
 */
const GROUND_GRAIN: Record<GrainPart, number> = {
  stencil: -1.97,
  floor: -1.96,
  grain: -1.95,
  release: -1.93,
  lines: -1.91,
};
/** Over the floor's edge and deck shadows, under the first body; the wards draw just over it. */
const GROUND_LIGHTING = 0.5;
const LIT_GROUND_EFFECT = 0.6;
/**
 * A ward or trap on a deck (#2979): over its layer's deck, ramp, water and
 * lighting, which never darkens it, under whoever stands there.
 */
const DECK_GROUND_EFFECT = 0.5;
/** A deck layer's lighting: over its side faces, deck and ramp, under whoever stands there. */
const DECK_LIGHTING = 5.8;
/**
 * A torch or hearth (#2989): over its layer's lighting and wards, under
 * whoever stands on it, so a body crossing a hearth stays in sight.
 */
const LIGHT_MARK = 0.8;
/**
 * A goal on the ground (#3221): over its layer's floor, lighting and
 * torches, which never dim it, under whoever walks onto it.
 */
const GOAL_MARK = 0.9;
/**
 * Decor (#4013): its shadow and a short prop (a crate, a fern, a brazier)
 * on its layer's floor, lit as a wall is, under its torches, goals and
 * whoever walks through it; a tall one (a tree) over its
 * band's bodies, as a wall top is, and faded off them as an overhang is;
 * a wall piece (#4297) on its wall's face, right over the face and its
 * texture, under the wall's top and whatever lies on it; on a column
 * holding up a deck, right over the column, under the deck's side and top
 * (its `layer` the one under that deck, as the column's is); on a deck's
 * side that covers its wall's face (#4878), right over that side.
 */
const DECOR: Record<DecorPart, number> = {
  shadow: 0.62,
  low: 0.7,
  tall: 2.07,
  wall: 2.03,
  column: 3.03,
  side: 4.03,
};
/**
 * A body's health bar over its band's marks, hit marks and swing arcs
 * included, so a hit never hides it (#3292). The body, its disc or ring,
 * stays on its layer's floor; every other part draws from
 * `CHARACTER_TOP`, so no structure ever cuts a character (#4323).
 */
const CHARACTER_PART: Record<CharacterPart, number> = {
  body: 1,
  figure: 1.05,
  badge: 1.15,
  glyph: 1.2,
  marks: 1.4,
  bar: 1.5,
};

/**
 * Where the characters' standing parts start (ADR-0061, #4323): over every
 * structure of a four-layer map, the highest a layer-4 breakable at 42.1,
 * under the weather. Each band takes two of it, higher layers in front.
 */
const CHARACTER_TOP = 60;
/**
 * Your elite's edge glow (#5274): over every structure, under every
 * character's standing parts, so it never covers a figure, bar or name.
 */
const ELITE_GLOW = CHARACTER_TOP - 0.5;
const CHARACTER_TOP_STACK = 2;
/**
 * How far up its band's `figure` depth a stacked figure stands, by how far
 * down the arena its feet are (ADR-0057): the nearer one covers the one
 * behind it, and none reaches its band's badges.
 */
export const FIGURE_DEPTH_SPAN = 0.05;
/**
 * Ground water sits on the floor and under the ward and trap circles
 * (#2984), so they stay readable on it; water on a deck sits on that deck
 * and its ramp, under whoever stands there. Both are under their layer's
 * lighting, which lights them as it lights the floor.
 */
/**
 * A road or square (#3210): on its layer's floor, over a pit's sunk floor,
 * under its water and everything else on it, and lit as the floor is.
 */
const GROUND_PAVING = -1.7;
const DECK_PAVING = 5.55;
/** A covered tunnel's seam (#3236): over the paving on the ground above it, under its water. */
const TUNNEL_SEAM = 5.57;
/*
 * A glow pool's surface (#5149) sits over its layer's lighting, as a
 * zone does, so the light map never darkens it, and under the layer's
 * wards and zones, so it never covers a cue.
 */
const GROUND_WATER: Record<WaterPart, number> = {
  surface: -1.6,
  cells: -1.55,
  ripples: -1.5,
  shore: -1.45,
  glow: 0.52,
};
const DECK_WATER: Record<WaterPart, number> = {
  surface: 5.6,
  cells: 5.65,
  ripples: 5.7,
  shore: 5.72,
  glow: 5.82,
};
/**
 * A ground aura or footstep trail (ADR-0056 §4, #3578): on its layer's
 * floor and water, lit as they are, under every ward, trap, zone, torch
 * and body there, so it never covers a cue.
 */
const GROUND_COSMETIC = -1.05;
const DECK_COSMETIC = 5.75;
/**
 * The gothic vignette (#4057): over the ground and what is laid on it,
 * under the first gameplay layer, so a body or a cue at the edge of the
 * view keeps its colours while the floor round it darkens.
 */
const VIGNETTE = -1.02;
/**
 * The vignette on a layer's deck tops (#4070): over the deck and what is
 * laid on it, as the ground's is over the ground, under its lighting and
 * every gameplay layer standing on it.
 */
const DECK_VIGNETTE = 5.77;
/**
 * An effect zone (ADR-0053): over its layer's water and lighting, which
 * never darkens it (ADR-0052: what matters to the fight is drawn unlit),
 * and under its torches and whoever stands in it.
 */
const GROUND_ZONE: Record<ZonePart, number> = { ground: 0.53, cells: 0.54, marks: 0.55 };
const DECK_ZONE: Record<ZonePart, number> = { ground: 5.83, cells: 5.84, marks: 5.85 };
/**
 * A fog bank (#3032): over its layer's ground, water, light and zones,
 * under its wards, torches and whoever stands in it, so the haze never
 * hides a body, its ring or a telegraph.
 */
const GROUND_FOG = 0.57;
const DECK_FOG = 5.9;
/** Smoke or steam (#3032): over the bodies on its band, under its walls and any deck above. */
const PLUME = 1.6;
/** Rain or snow (#3032): over the whole world, under hidden outlines, effects and the HUD. */
const WEATHER = 89;
const WALL = 2;
/**
 * The baked stone on a layer's wall faces and tops (#3808, #4310): their
 * stencils, tiled sprites, shade, light and edges, in that order at one
 * depth, just over the walls and under what lies on them.
 */
const WALL_TEXTURE = 2.02;
/**
 * Scenery the scene lays on a layer (#3326), such as the tutorial's chamber:
 * just over its wall, under the next layer's supports and decks.
 */
const WALL_TOP = 2.05;
/**
 * A shut gate's door where Map 2.0 bakes its layer's walls (#5204): over
 * the wall it shuts between, whose face would hide its top at one depth.
 */
const DOOR = 2.08;
/** A breakable wall (#3370), drawn on its own as it cracks and falls: just over its layer's walls. */
const BREAKABLE = 2.1;
const SUPPORT = 3;
const SIDE_FACE = 4;
/**
 * The ground over one tunnel (#3234): a deck of the ground's layer of its
 * own, so it can be cut away for whoever is in it, under the deck.
 */
const TUNNEL_COVER = 4.9;
/** The grain on the ground over a tunnel (#3484): over its cover, faded with it, under the deck. */
const TUNNEL_GRAIN = 4.92;
/**
 * The vignette over the ground over a tunnel (#4814): the ground's own is
 * under its cover, so it darkens it again, over its grain, faded with it.
 */
const TUNNEL_VIGNETTE = 4.94;
/**
 * The baked stone of a stone deck's top (#4310): its stencil and tiled
 * sprite, over the ground and tunnel under it, under the deck's outline
 * and art, which draw on it.
 */
const DECK_TEXTURE = 4.96;
const DECK = 5;
/** The grain on a pit's near lip (#3484), then the pit's edge: over the lip, drawn with the deck. */
const LIP_GRAIN: Record<LipGrainPart, number> = { grain: 5.01, lines: 5.02 };
/** A pit's rim under env2 (#5137): its lit lip and dark edge, over env2's ground and its lip cover. */
const PIT_RIM = 5.03;
/** A lift's landing pad (#4380): its baked stone, under its rim and frame, drawn at the ramps' place. */
const LIFT_PAD = 5.45;
const RAMP = 5.5;
/**
 * An awning, lean-to or canopy (#3293): at its layer's height, over the
 * bodies under it and over that layer's deck, lighting and zones, under
 * its fog. It is lit by its palette, as a deck's art is.
 */
const OVERHANG = 5.87;
/** A lift's platform (#3079): over its shaft, under whoever rides it. */
const LIFT = 5.6;
const HIDDEN_OUTLINE = 90;
const EFFECT = 100;
const CAST_BADGE = 100.5;
/** Every flying spell's glow (#4055), together under the shots, so they draw in one additive batch. */
const SHOT_GLOW = 109.5;
const UI = 110;
const EDGE_MARKER = 120;

/** Where `item` draws: higher is in front. */
export function renderOrder(item: RenderItem): number {
  switch (item.kind) {
    case "outside":
      return OUTSIDE;
    case "ground-grain":
      return GROUND_GRAIN[item.part];
    case "pit":
      return PIT;
    case "pit-mouth":
      return PIT_MOUTH;
    case "paving":
      return item.layer === 0 ? GROUND_PAVING : (item.layer - 1) * LAYER_STACK + DECK_PAVING;
    case "water":
      return item.layer === 0
        ? GROUND_WATER[item.part]
        : (item.layer - 1) * LAYER_STACK + DECK_WATER[item.part];
    case "zone":
      return item.layer === 0
        ? GROUND_ZONE[item.part]
        : (item.layer - 1) * LAYER_STACK + DECK_ZONE[item.part];
    case "fog":
      return item.layer === 0 ? GROUND_FOG : (item.layer - 1) * LAYER_STACK + DECK_FOG;
    case "plume":
      return item.band * LAYER_STACK + PLUME;
    case "weather":
      return WEATHER;
    case "elite-glow":
      return ELITE_GLOW;
    case "vignette":
      return VIGNETTE;
    case "deck-vignette":
      return (item.deckLayer - 1) * LAYER_STACK + DECK_VIGNETTE;
    case "cosmetic-ground":
      return item.layer === 0 ? GROUND_COSMETIC : (item.layer - 1) * LAYER_STACK + DECK_COSMETIC;
    case "ground-effect":
      return item.layer === 0 ? -1 : item.layer * LAYER_STACK + DECK_GROUND_EFFECT;
    case "lighting":
      return item.layer === 0 ? GROUND_LIGHTING : (item.layer - 1) * LAYER_STACK + DECK_LIGHTING;
    case "lit-ground-effect":
      return LIT_GROUND_EFFECT;
    case "light-mark":
      return item.layer * LAYER_STACK + LIGHT_MARK;
    case "goal-mark":
      return item.layer * LAYER_STACK + GOAL_MARK;
    case "decor":
      return (item.part === "tall" ? item.band : item.layer) * LAYER_STACK + DECOR[item.part];
    case "terrain":
      return 0;
    case "character":
      return item.part === "body"
        ? item.band * LAYER_STACK + CHARACTER_PART.body
        : CHARACTER_TOP + item.band * CHARACTER_TOP_STACK + CHARACTER_PART[item.part];
    case "wall":
      return item.layer * LAYER_STACK + WALL;
    case "wall-texture":
      return item.layer * LAYER_STACK + WALL_TEXTURE;
    case "wall-top":
      return item.layer * LAYER_STACK + WALL_TOP;
    case "door":
      return item.layer * LAYER_STACK + DOOR;
    case "breakable":
      return item.layer * LAYER_STACK + BREAKABLE;
    case "support":
      return (item.deckLayer - 1) * LAYER_STACK + SUPPORT;
    case "side-face":
      return (item.deckLayer - 1) * LAYER_STACK + SIDE_FACE;
    case "tunnel-cover":
      return (item.deckLayer - 1) * LAYER_STACK + TUNNEL_COVER;
    case "tunnel-grain":
      return (item.deckLayer - 1) * LAYER_STACK + TUNNEL_GRAIN;
    case "tunnel-vignette":
      return (item.deckLayer - 1) * LAYER_STACK + TUNNEL_VIGNETTE;
    case "lip-grain":
      return (item.deckLayer - 1) * LAYER_STACK + LIP_GRAIN[item.part];
    case "pit-rim":
      return (item.deckLayer - 1) * LAYER_STACK + PIT_RIM;
    case "tunnel-seam":
      return (item.deckLayer - 1) * LAYER_STACK + TUNNEL_SEAM;
    case "deck-texture":
      return (item.deckLayer - 1) * LAYER_STACK + DECK_TEXTURE;
    case "deck":
      return (item.deckLayer - 1) * LAYER_STACK + DECK;
    case "overhang":
      return (item.layer - 1) * LAYER_STACK + OVERHANG;
    case "lift-pad":
      return (item.upperLayer - 1) * LAYER_STACK + LIFT_PAD;
    case "ramp":
      return (item.upperLayer - 1) * LAYER_STACK + RAMP;
    case "lift":
      return (item.upperLayer - 1) * LAYER_STACK + LIFT;
    case "hidden-outline":
      return HIDDEN_OUTLINE;
    case "effect":
      return EFFECT;
    case "cast-badge":
      return CAST_BADGE;
    case "shot-glow":
      return SHOT_GLOW;
    case "ui":
      return UI;
    case "edge-marker":
      return EDGE_MARKER;
  }
}

/** How many character bands a scene keeps: one per layer a map can have. */
export const CHARACTER_BANDS = 4;

/** The character band a body on `layer` draws in, on a map of one layer or many (#4824). */
export function characterBand(layer: number): number {
  return layer;
}

/** How long a body takes to settle at a new layer's height, in seconds. */
export const ELEVATION_EASE_SECONDS = 0.15;

/** The drawn lift of `layer` on a map whose ground is `ground`: below it, negative (#2973). */
export function elevationOf(layer: number, ground: number): number {
  return (layer - ground) * ELEVATION_STEP;
}

/**
 * The lift `dt` seconds on from `current`, on its way to `target`: one
 * layer's height every `ELEVATION_EASE_SECONDS`, and never past it.
 */
export function easeElevation(current: number, target: number, dt: number): number {
  const reach = (ELEVATION_STEP / ELEVATION_EASE_SECONDS) * dt;
  return current < target ? Math.min(current + reach, target) : Math.max(current - reach, target);
}

/** How long a body that stepped off a drop-off takes to fall to the layer below, in seconds (#3069). */
export const DROP_FALL_SECONDS = 0.25;

/**
 * The lift `elapsed` seconds into a fall from `from` to `to`: slow off
 * the lip and fastest at the landing, as a fall is, and there at
 * `DROP_FALL_SECONDS`.
 */
export function fallLift(from: number, to: number, elapsed: number): number {
  const t = Math.min(Math.max(elapsed / DROP_FALL_SECONDS, 0), 1);
  return from + (to - from) * t * t;
}
