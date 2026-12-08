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

/** From this heading on, the arm further from the camera is drawn behind the torso. */
export const FAR_ARM_HEADING = 67.5;
/** Where the far arm goes: under the torso and the robe, over a cape. */
export const FAR_ARM_LAYER: LayerId = "rear-clothing";

/**
 * The layer an arm is drawn in at `heading` (0 to 180), its shoulder
 * `depth` towards the camera: turned far enough, an arm whose shoulder
 * is no nearer than the body's axis goes behind the torso. Straight
 * from behind that is both, so neither hand shows on the back. Decided
 * by the heading's sector, never per pose.
 */
export function armLayer(layer: LayerId, heading: number, depth: number): LayerId {
  return layer === "arms" && heading >= FAR_ARM_HEADING && depth < 1e-9 ? FAR_ARM_LAYER : layer;
}
