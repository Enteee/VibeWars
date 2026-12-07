/**
 * The order a character's components are drawn in (#4913, epic #4910
 * Stage 2), back to front. A definition may give its own order, because
 * outfits overlap differently; a component may move to another layer in
 * one direction (a cape is behind the body from the front and over it
 * from behind).
 */
export type LayerId =
  | "rear-equipment"
  | "rear-cape"
  | "rear-clothing"
  | "legs"
  | "torso"
  | "front-clothing"
  | "arms"
  | "hands"
  | "head"
  | "front-head-covering"
  | "weapon"
  | "foreground";

export const DEFAULT_LAYER_ORDER: readonly LayerId[] = [
  "rear-equipment",
  "rear-cape",
  "rear-clothing",
  "legs",
  "torso",
  "front-clothing",
  "arms",
  "hands",
  "head",
  "front-head-covering",
  "weapon",
  "foreground",
];
