import type { CreatureLook, ProfessionId } from "@vibewars/game-core";

import type { CharacterDefinition } from "./definition.js";
import { ASSASSIN } from "./definitions/assassin.js";
import { DERVISH } from "./definitions/dervish.js";
import { ELEMENTALIST } from "./definitions/elementalist.js";
import { GHOSTLY_HERO } from "./definitions/ghostly-hero.js";
import { GUARD } from "./definitions/guard.js";
import { GUILD_LORD } from "./definitions/guild-lord.js";
import { PRIEST } from "./definitions/priest.js";
import { MESMER } from "./definitions/mesmer.js";
import { MONK } from "./definitions/monk.js";
import { NECROMANCER } from "./definitions/necromancer.js";
import { RANGER } from "./definitions/ranger.js";
import { PARAGON } from "./definitions/paragon.js";
import { RITUALIST } from "./definitions/ritualist.js";
import { WARRIOR } from "./definitions/warrior.js";

/**
 * Every profession's character definition (#4918, epic #4910): what the
 * atlas bakes a body through. Since #5183 no body is drawn by the
 * stacker's slices.
 */
export type CharacterDefinitions = Readonly<Record<ProfessionId, CharacterDefinition>>;

/** What a match, the sheet and the bench bake. */
export const CHARACTER_DEFINITIONS: CharacterDefinitions = {
  dervish: DERVISH,
  warrior: WARRIOR,
  ranger: RANGER,
  monk: MONK,
  necromancer: NECROMANCER,
  mesmer: MESMER,
  elementalist: ELEMENTALIST,
  assassin: ASSASSIN,
  ritualist: RITUALIST,
  paragon: PARAGON,
};

/**
 * The definition a body with `primary` is drawn by: a body with no
 * primary, as the training dummy, is drawn by the Warrior's (#5183).
 */
export function bodyDefinition(
  definitions: CharacterDefinitions,
  primary: ProfessionId | undefined,
): CharacterDefinition {
  return definitions[primary ?? "warrior"];
}

/**
 * Which creature looks the atlas bakes through the new pipeline (#5191,
 * epic #4910 Phase 7), by their character definition; every other one
 * bakes through the stacker's slices. Apart from the professions': a
 * creature look and a profession are different keys. The humanoid
 * creatures move over one card at a time.
 */
export type CreatureDefinitions = ReadonlyMap<CreatureLook, CharacterDefinition>;

/**
 * What a match, the sheet and the bench bake: the Guard since #5191, the
 * Guild Lord since #5192, the Priest since #5193, the Ghostly Hero since
 * #5194: every humanoid creature.
 */
export const CREATURE_DEFINITIONS: CreatureDefinitions = new Map([
  ["guard", GUARD],
  ["guild-lord", GUILD_LORD],
  ["priest", PRIEST],
  ["ghostly-hero", GHOSTLY_HERO],
]);

/** What a body holds, and the profession its look follows. */
export interface WeaponHolder {
  readonly profession: ProfessionId | undefined;
  readonly weaponId: string | undefined;
  readonly offhandId: string | undefined;
}

/**
 * How a standing body draws its weapon (#4920): `figure` when its look
 * is drawn by its character definition and it holds that definition's
 * signature loadout (#5035): exactly the weapon its `main-weapon`
 * component is, and the off-hand its `off-hand` component is, or none
 * when it has none or that component is the main weapon's pair (#5171):
 * a pair of daggers is one weapon in both hands, the off hand holding
 * nothing else. Both are baked into its figure and swung in its own
 * frames. `mark` otherwise: held items and a weapon mark apart from the
 * figure, as a Dervish with a sword, or a Warrior with an axe, draws.
 */
export function weaponDrawing(
  holder: WeaponHolder,
  definitions: CharacterDefinitions,
): "figure" | "mark" {
  if (holder.profession === undefined) return "mark";
  const definition = definitions[holder.profession];
  const weapon = definition.components.find((c) => c.slot === "main-weapon")?.weapon;
  const offhand = definition.components.find((c) => c.slot === "off-hand")?.offhand;
  return weapon !== undefined && holder.weaponId === weapon && holder.offhandId === offhand
    ? "figure"
    : "mark";
}
