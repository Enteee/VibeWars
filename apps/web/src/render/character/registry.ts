import type { ProfessionId } from "@vibewars/game-core";

import type { CharacterDefinition } from "./definition.js";
import { DERVISH } from "./definitions/dervish.js";

/**
 * Which professions the atlas bakes through the new pipeline (#4918,
 * epic #4910 Phase 4), by their character definition; every other one
 * bakes through the stacker's slices. Professions move over one card
 * at a time, and the last one deletes the slices' body path (#4922).
 */
export type CharacterDefinitions = ReadonlyMap<ProfessionId, CharacterDefinition>;

/** What a match, the sheet and the bench bake: the Dervish since #4919. */
export const CHARACTER_DEFINITIONS: CharacterDefinitions = new Map([["dervish", DERVISH]]);

/** What a body holds, and the profession its look follows. */
export interface WeaponHolder {
  readonly profession: ProfessionId | undefined;
  readonly weaponId: string | undefined;
  readonly offhandId: string | undefined;
}

/**
 * How a standing body draws its weapon (#4920): `figure` when its look
 * is drawn by its character definition and it holds the weapon that
 * definition's `main-weapon` component is, and no off-hand (#4919): the
 * weapon baked into its figure and swung in its own frames. `mark`
 * otherwise: a held item and a weapon mark apart from the figure, as a
 * Dervish with a sword, or with a staff and a focus, draws.
 */
export function weaponDrawing(
  holder: WeaponHolder,
  definitions: CharacterDefinitions,
): "figure" | "mark" {
  const definition =
    holder.profession === undefined ? undefined : definitions.get(holder.profession);
  const baked = definition?.components.some(
    (c) => c.slot === "main-weapon" && c.weapon === holder.weaponId,
  );
  return baked === true && holder.offhandId === undefined ? "figure" : "mark";
}
