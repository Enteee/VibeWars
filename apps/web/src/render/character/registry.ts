import type { ProfessionId } from "@vibewars/game-core";

import type { CharacterDefinition } from "./definition.js";
import { DERVISH_POC } from "./poc-dervish.js";

/**
 * Which professions the atlas bakes through the new pipeline (#4918,
 * epic #4910 Phase 4), by their character definition; every other one
 * bakes through the stacker's slices. Professions move over one card
 * at a time, and the last one deletes the slices' body path (#4922).
 */
export type CharacterDefinitions = ReadonlyMap<ProfessionId, CharacterDefinition>;

/** What a match bakes: none yet. The Dervish goes live in #4919. */
export const CHARACTER_DEFINITIONS: CharacterDefinitions = new Map();

/** What the character-sheet and character-bench hooks bake: the PoC Dervish (#4912). */
export const HOOK_DEFINITIONS: CharacterDefinitions = new Map([["dervish", DERVISH_POC]]);

/**
 * How a standing body of `profession` draws its weapon (#4920): `figure`
 * when its look is drawn by its character definition, the weapon baked
 * into it and swung in its own frames; `mark` otherwise, a held item and
 * a weapon mark apart from the figure.
 */
export function weaponDrawing(
  profession: ProfessionId | undefined,
  definitions: CharacterDefinitions,
): "figure" | "mark" {
  return profession !== undefined && definitions.has(profession) ? "figure" : "mark";
}
