/** The Monk's signature looks (#5330): one table per profession, see skill-signatures.ts. */

import { KIRINS_WRATH, RAY_OF_JUDGMENT, SYMBOL_OF_WRATH } from "../holy-areas.js";
import {
  BALTHAZARS_AURA,
  BALTHAZARS_SPIRIT,
  RETRIBUTION,
  REVERSAL_OF_DAMAGE,
  SCOURGE_ENCHANTMENT,
  SCOURGE_HEALING,
  SCOURGE_SACRIFICE,
  SHIELD_OF_JUDGMENT,
  SMITE_CONDITION,
  SMITE_HEX,
  STRENGTH_OF_HONOR,
  ZEALOTS_FIRE,
} from "../holy-statuses.js";
import {
  BANE_SIGNET,
  BANISH,
  CASTIGATION_SIGNET,
  HOLY_STRIKE,
  SIGNET_OF_JUDGMENT,
  SMITE,
  SPEAR_OF_LIGHT,
  STONESOUL_STRIKE,
  WORD_OF_CENSURE,
} from "../holy-strikes.js";
import type { SignatureTable } from "../skill-signatures.js";

export const MONK_SIGNATURES: SignatureTable = {
  // Smiting Prayers: strikes, shot and areas (#5331).
  "monk.smite": SMITE,
  "monk.banish": BANISH,
  "monk.spear-of-light": SPEAR_OF_LIGHT,
  "monk.word-of-censure": WORD_OF_CENSURE,
  "monk.bane-signet": BANE_SIGNET,
  "monk.castigation-signet": CASTIGATION_SIGNET,
  "monk.signet-of-judgment": SIGNET_OF_JUDGMENT,
  "monk.holy-strike": HOLY_STRIKE,
  "monk.stonesoul-strike": STONESOUL_STRIKE,
  "monk.symbol-of-wrath": { groundPulse: SYMBOL_OF_WRATH },
  "monk.ray-of-judgment": { groundPulse: RAY_OF_JUDGMENT },
  "monk.kirins-wrath": { groundPulse: KIRINS_WRATH },
  // Smiting Prayers: hexes, removals and enchantments (#5352).
  "monk.smite-hex": SMITE_HEX,
  "monk.smite-condition": SMITE_CONDITION,
  "monk.scourge-healing": SCOURGE_HEALING,
  "monk.scourge-sacrifice": SCOURGE_SACRIFICE,
  "monk.scourge-enchantment": SCOURGE_ENCHANTMENT,
  "monk.balthazars-aura": BALTHAZARS_AURA,
  "monk.balthazars-spirit": BALTHAZARS_SPIRIT,
  "monk.shield-of-judgment": SHIELD_OF_JUDGMENT,
  "monk.reversal-of-damage": REVERSAL_OF_DAMAGE,
  "monk.zealots-fire": ZEALOTS_FIRE,
  "monk.retribution": RETRIBUTION,
  "monk.strength-of-honor": STRENGTH_OF_HONOR,
};
