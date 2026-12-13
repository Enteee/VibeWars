/**
 * Map 2.0's surface transitions as data (#4928, epic #4915 §16.4): where
 * one material meets another, what the border on the softer side looks
 * like. A pair is a row here, never a code path; a pair with no row keeps
 * its hard boundary.
 *
 * Every row is a pair an env2 map has, or the same pair in a biome that
 * shares it: Jungle Ruins' and Long Hall's grass into dirt and paving,
 * Frozen Crossing's snow drifting off a foot onto ice (`drift`, #5052),
 * and Ember Pits' crust cracking where the ash tracks cross it (`crack`,
 * #5064). A wall's foot (`wall-foot`) has no row: its face and cast
 * shadow cover any band there, and the wall draws the moss at its own
 * foot. A deck's foot (`deck-foot`) has a row only where snow drifts off
 * it onto ice.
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

/** A hard side that is not a paving: water's edge, a wall's foot, or the foot of a deck's side. */
export type HardEdge = "shore" | "wall-foot" | "deck-foot";

/** Whether `hard` is an edge rather than a paving's material. */
export const isHardEdge = (hard: MaterialId | HardEdge): hard is HardEdge =>
  hard === "shore" || hard === "wall-foot" || hard === "deck-foot";

/**
 * One pair: `soft` spreads in a band up to `width` units over its own
 * floor, along where it meets `hard`: a material, a wall's or a deck's
 * foot, or water.
 */
export interface TransitionRule {
  readonly soft: MaterialId;
  readonly hard: MaterialId | HardEdge;
  readonly width: number;
  readonly edge: EdgeFamily;
  /**
   * What the band is made of when that is not its hard side: snow drifted
   * off a deck onto the ice is snow, not the earth at its foot.
   */
  readonly of?: MaterialId;
  /** Part 3: what lies in the band. */
  readonly details: readonly DetailRef[];
  /** Part 4: what now and then stands in it. */
  readonly decor?: readonly DetailRef[];
}

/** Grass breaking into dirt: the dirt's patches reach into the grass, tufts at the break. */
const grassIntoDirt = (soft: MaterialId, hard: MaterialId): TransitionRule => ({
  soft,
  hard,
  width: 48,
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

/**
 * Every pair, in the order its bands are laid: a band is clipped by the
 * bands of the rows above it, so where three materials meet the earlier
 * row wins the corner. Water first, then pavings.
 */
export const TRANSITION_RULES: readonly TransitionRule[] = [
  {
    soft: "jungle-floor",
    hard: "shore",
    width: 30,
    edge: "rocky",
    details: [
      { kind: "pebble", density: 2 },
      { kind: "tuft", density: 1.5 },
    ],
    decor: [{ kind: "reeds", density: 0.35 }],
  },
  // A fort's moats and pools (#5095): the courtyard's flags stop at a
  // narrow rocky lip, wet grit and a little moss, no reeds.
  {
    soft: "hall-flagstone",
    hard: "shore",
    width: 20,
    edge: "rocky",
    details: [
      { kind: "pebble", density: 2 },
      { kind: "tuft", density: 0.5 },
    ],
  },
  // The seep, the one water in a dry land (#5093): dry stones at the
  // waterhole and a few reeds, the only green the sand allows.
  {
    soft: "desert-sand",
    hard: "shore",
    width: 28,
    edge: "rocky",
    details: [{ kind: "pebble", density: 2.5 }],
    decor: [{ kind: "reeds", density: 0.25 }],
  },
  // The underworld's bog pools (#5104): the slate ends at a lip of wet
  // broken stone, nothing grows at a dead moor's water.
  {
    soft: "underworld-slate",
    hard: "shore",
    width: 26,
    edge: "rocky",
    details: [{ kind: "pebble", density: 2.5 }],
  },
  // The Warden's Gallery's pools (#5174): the marble ends at a worn
  // lip and a little grit; nothing grows on a heavenly floor.
  {
    soft: "heavenly-marble",
    hard: "shore",
    width: 22,
    edge: "rocky",
    details: [{ kind: "pebble", density: 1.2 }],
  },
  // Broken Tower's meltwater pools (#5158): the slab ends at a lip of
  // frost-split stone and wet grit, a rare tuft in it; no reeds this high.
  {
    soft: "weathered-slab",
    hard: "shore",
    width: 22,
    edge: "rocky",
    details: [
      { kind: "pebble", density: 2 },
      { kind: "tuft", density: 0.4 },
    ],
  },
  // Guild Hall Isle's inlets (#5165): the wet sand runs down to the sea
  // in a narrow wash of sea-worn stones; nothing grows below the tide line.
  {
    soft: "wet-sand",
    hard: "shore",
    width: 24,
    edge: "rocky",
    details: [{ kind: "pebble", density: 2 }],
  },
  grassIntoDirt("jungle-floor", "camp-dirt"),
  grassIntoDirt("meadow", "hall-earth"),
  brokenPaving("jungle-floor", "limestone-slabs"),
  brokenPaving("meadow", "hall-flagstone"),
  // Cobbles are small stones, so the band they break into the meadow is narrow (#5074).
  { ...brokenPaving("meadow", "cobblestone"), width: 20 },
  // Tracks laid on a stone deck, Canthan Terraces' paddy bunds first (#5091):
  // the deck takes no erosion, so the earth reaches over it in a narrow
  // band of its own tone with the grit it shed, a weed in a joint now and
  // then; flags set into it break out in a few loose bits, no grass.
  {
    ...grassIntoDirt("hall-deck-stone", "hall-earth"),
    width: 24,
    details: [
      { kind: "pebble", density: 2 },
      { kind: "tuft", density: 0.75 },
    ],
  },
  {
    ...brokenPaving("hall-deck-stone", "hall-flagstone"),
    width: 20,
    details: [{ kind: "pebble", density: 1.5 }],
  },
  // Cobbles laid into a courtyard's flags (#5095): stone into stone, so a
  // narrow band of loose setts, no grass.
  {
    ...brokenPaving("hall-flagstone", "cobblestone"),
    width: 16,
    details: [{ kind: "pebble", density: 1.5 }],
  },
  brokenPaving("desert-sand", "sandstone-ashlar"),
  // The banks' and the ridge's feet shed snow onto the river:
  // a soft drift of the calm fight snow, never brighter (#5052).
  {
    soft: "river-ice",
    hard: "deck-foot",
    width: 56,
    edge: "drift",
    of: "packed-snow",
    details: [],
  },
  // Sand drifted against the mesas' feet (#5093): heaps of the floor's
  // own sand, their lee a shade darker, so the rock stands on the sand
  // and not in it. No stones: the sand would bury them.
  {
    soft: "desert-sand",
    hard: "deck-foot",
    width: 44,
    edge: "drift",
    of: "desert-sand",
    details: [],
  },
  // The ash tracks over the caldera's crust: where the trodden earth
  // meets the plates they break into cracks, the earth's warm tone deep
  // in them, nothing brighter than a molten zone (#5064).
  {
    soft: "lava-crust",
    hard: "cinder-earth",
    width: 40,
    edge: "crack",
    details: [],
  },
  // The underworld's moor roads (#5104): the slate breaks up into the
  // trodden earth, split slabs half buried in it, loose stone, no grass.
  {
    ...brokenPaving("underworld-slate", "underworld-earth"),
    width: 36,
    details: [
      { kind: "pebble", density: 2 },
      { kind: "rubble", density: 0.4 },
    ],
  },
  // The barrows' feet (#5104): the mounds stand in a ragged skirt of dark
  // earth and fallen stone, so a terrace is a heap on the moor and not a
  // slab set on it.
  {
    soft: "underworld-slate",
    hard: "deck-foot",
    width: 36,
    edge: "ragged",
    details: [
      { kind: "rubble", density: 1.2 },
      { kind: "pebble", density: 2 },
    ],
  },
  // The underworld's camps (#5120): the act's deck stone, laid as a
  // paving, breaks into the slate as split slabs and loose stone; nothing
  // grows in its seams.
  ...(["underworld-flags", "underworld-cobbles"] as const).map((paving): TransitionRule => ({
    ...brokenPaving("underworld-slate", paving),
    width: 32,
    details: [
      { kind: "pebble", density: 2 },
      { kind: "rubble", density: 0.5 },
    ],
  })),
  // The Warden's Gallery's naves and vestibules (#5174): the hall's
  // flagstones, laid in the heavenly act's deck stone, break into the
  // marble as clean split slabs, with hardly any loose stone.
  {
    ...brokenPaving("heavenly-marble", "heavenly-deck"),
    width: 26,
    details: [{ kind: "pebble", density: 0.8 }],
  },
  // Brazen Causeway's tracks and banks (#5200): the marble frays into the
  // act's earth in a ragged band of grit; nothing grows on a heavenly floor.
  // The band is narrow: at 40 the pool banks, 50 px lips of earth, were
  // all fray and no earth.
  {
    ...grassIntoDirt("heavenly-marble", "heavenly-earth"),
    width: 24,
    details: [{ kind: "pebble", density: 3 }],
  },
  // Sandstone Steps (#5140): a dirt track through a town built on sand.
  // The sand drifts over the trodden earth in low heaps of its own, no
  // broken edge, since dirt and sand are one ground at two wearings, and
  // nothing lies in a drift that the wind would not bury.
  {
    soft: "desert-sand",
    hard: "desert-earth",
    width: 36,
    edge: "drift",
    of: "desert-sand",
    details: [],
  },
  // Its cobbled street (#5140): the setts come loose at the edge and lie
  // half buried in the sand, grit between them; no tufts in a dry town.
  {
    ...brokenPaving("desert-sand", "cobblestone"),
    width: 24,
    details: [{ kind: "pebble", density: 1.5 }],
  },
  // Broken Tower's camps (#5158): the slab frays into the gravel in a
  // wide ragged band of grit, few tufts in it on the heights.
  {
    ...grassIntoDirt("weathered-slab", "gravel"),
    width: 40,
    details: [
      { kind: "pebble", density: 3 },
      { kind: "tuft", density: 1 },
    ],
  },
  // The Elite Zaishen Battle's processional way (#5164): the volcanic
  // act's crust, laid as flags, breaks into the basalt floor as split
  // plates and grit; nothing grows on a volcanic floor.
  {
    ...brokenPaving("act-basalt-floor", "basalt-crust"),
    width: 28,
    details: [
      { kind: "pebble", density: 1.5 },
      { kind: "rubble", density: 0.3 },
    ],
  },
  // Guild Hall Isle's courtyards (#5165): the shell-lime flags come loose
  // at the edge and sink into the sand, lime chips round them, no grass.
  {
    ...brokenPaving("wet-sand", "shell-lime"),
    width: 24,
    details: [{ kind: "pebble", density: 1.5 }],
  },
  // Its camps (#5165): the wet sand drifts over the trodden coast earth
  // in low heaps of its own, so the camp is worn into the island rather
  // than laid on it; nothing lies in a drift the tide would not bury.
  {
    soft: "wet-sand",
    hard: "coast-earth",
    width: 36,
    edge: "drift",
    of: "wet-sand",
    details: [],
  },
];

/** The row for `soft` meeting `hard`, or none: the boundary stays hard. */
export function transitionRule(
  soft: MaterialId,
  hard: TransitionRule["hard"],
): TransitionRule | undefined {
  return TRANSITION_RULES.find((rule) => rule.soft === soft && rule.hard === hard);
}
