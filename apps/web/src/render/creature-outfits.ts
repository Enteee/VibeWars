/**
 * What a humanoid creature drawn by the stacker's slices wears (#4175,
 * #5183): a guild lord, a priest, a ghostly hero (`stack-beasts.ts`,
 * `sprite-stack.ts`). Players are drawn by their character definitions
 * (`character/registry.ts`); `stackSlices` builds each kind here.
 */

/** The torso: plate, or a robe. */
export type TorsoKind = "plate" | "robe";
/** The legs: trousers, or a long robe skirt that hides them. */
export type LegKind = "trousers" | "robe";
/** Over the shoulders: pauldrons, or nothing. */
export type ShoulderKind = "pauldrons" | "none";
/** The head: a visored helm, or a hood. */
export type HeadKind = "helm" | "hood";

/**
 * An outfit: a kind per slot, and its `cloth`, the second fabric, a dark
 * or muted tone so that the team colour stays the loudest.
 */
export interface Outfit {
  readonly torso: TorsoKind;
  readonly legs: LegKind;
  readonly shoulders: ShoulderKind;
  readonly head: HeadKind;
  readonly cloth: number;
}

/** Plate, helm and pauldrons: what a guild lord and a ghostly hero wear. */
export const WARRIOR_OUTFIT: Outfit = {
  torso: "plate",
  legs: "trousers",
  shoulders: "pauldrons",
  head: "helm",
  cloth: 0x4a4e58,
};
