/**
 * Map 2.0's surface transitions as data (#4928, epic #4915 §16.4): where
 * one material meets another, what the border on the softer side looks
 * like. A pair is a row here, never a code path; a pair with no row keeps
 * its hard boundary.
 *
 * Every row is a pair Jungle Ruins has, or the same pair in a biome that
 * shares it. Snow gathering on a structure's edge (`drift`) and lava
 * cracks in volcanic ground (`crack`) have drawers but no row yet: no
 * env2 map stands on them, and the map that first does (#4934) adds them.
 */

import type { MaterialId } from "./library.js";

/** How a transition's edge is shaped where it meets its boundary. */
export type EdgeFamily = "ragged" | "broken-slab" | "rocky" | "drift" | "crack";

/** A detail a band scatters: grass tufts, small stones, moss, rubble heaps, a fern, reeds. */
export type DetailKind = "tuft" | "pebble" | "moss" | "rubble" | "fern" | "reeds";

/** A detail and how many there are per 100 units of edge. */
export interface DetailRef {
  readonly kind: DetailKind;
  readonly density: number;
}

/**
 * One pair: `soft` spreads in a band up to `width` units over its own
 * floor, along where it meets `hard`: a material, a wall's foot, or water.
 */
export interface TransitionRule {
  readonly soft: MaterialId;
  readonly hard: MaterialId | "wall-foot" | "shore";
  readonly width: number;
  readonly edge: EdgeFamily;
  /** Part 3: what lies in the band. */
  readonly details: readonly DetailRef[];
  /** Part 4: what now and then stands in it. */
  readonly decor?: readonly DetailRef[];
}

/** Grass breaking into dirt: the dirt's patches reach into the grass, tufts at the break. */
const grassIntoDirt = (soft: MaterialId, hard: MaterialId): TransitionRule => ({
  soft,
  hard,
  width: 34,
  edge: "ragged",
  details: [
    { kind: "tuft", density: 5 },
    { kind: "pebble", density: 1.5 },
  ],
});

/** A floor meeting stone paving (today's paving edge, #4925): broken slabs half buried in it. */
const brokenPaving = (soft: MaterialId, hard: MaterialId): TransitionRule => ({
  soft,
  hard,
  width: 32,
  edge: "broken-slab",
  details: [{ kind: "tuft", density: 1.5 }],
});

/** Moss along a stone wall's foot, rubble heaped where it broke. */
const wallFoot = (soft: MaterialId): TransitionRule => ({
  soft,
  hard: "wall-foot",
  width: 26,
  edge: "ragged",
  details: [
    { kind: "moss", density: 1.6 },
    { kind: "pebble", density: 2 },
  ],
  decor: [{ kind: "rubble", density: 0.5 }],
});

/**
 * Every pair, in the order its bands are laid: a band is clipped by the
 * bands of the rows above it, so where three materials meet the earlier
 * row wins the corner. Water first, then walls, then pavings.
 */
export const TRANSITION_RULES: readonly TransitionRule[] = [
  {
    soft: "jungle-floor",
    hard: "shore",
    width: 30,
    edge: "rocky",
    details: [
      { kind: "pebble", density: 4 },
      { kind: "tuft", density: 1.5 },
    ],
    decor: [{ kind: "reeds", density: 0.35 }],
  },
  wallFoot("jungle-floor"),
  wallFoot("ruin-stone"),
  wallFoot("terrace-stone"),
  grassIntoDirt("jungle-floor", "camp-dirt"),
  grassIntoDirt("meadow", "hall-earth"),
  brokenPaving("jungle-floor", "limestone-slabs"),
  brokenPaving("meadow", "hall-flagstone"),
  brokenPaving("desert-sand", "sandstone-ashlar"),
];

/** The row for `soft` meeting `hard`, or none: the boundary stays hard. */
export function transitionRule(
  soft: MaterialId,
  hard: TransitionRule["hard"],
): TransitionRule | undefined {
  return TRANSITION_RULES.find((rule) => rule.soft === soft && rule.hard === hard);
}
