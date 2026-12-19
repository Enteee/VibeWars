/** The Ranger's signature looks (#5330): one table per profession, see skill-signatures.ts. */

import {
  BURNING_ARROW,
  CRIPPLING_SHOT,
  DEBILITATING_SHOT,
  FOCUSED_SHOT,
  HUNTERS_SHOT,
  MELANDRUS_SHOT,
  NEEDLING_SHOT,
  PENETRATING_ATTACK,
  PIN_DOWN,
  POWER_SHOT,
  SCREAMING_SHOT,
  SUNDERING_ATTACK,
} from "../steel-arrows.js";
import type { SignatureTable } from "../skill-signatures.js";

export const RANGER_SIGNATURES: SignatureTable = {
  // Marksmanship, the arrows (#5472).
  "ranger.power-shot": POWER_SHOT,
  "ranger.pin-down": PIN_DOWN,
  "ranger.crippling-shot": CRIPPLING_SHOT,
  "ranger.hunters-shot": HUNTERS_SHOT,
  "ranger.screaming-shot": SCREAMING_SHOT,
  "ranger.melandrus-shot": MELANDRUS_SHOT,
  "ranger.burning-arrow": BURNING_ARROW,
  "ranger.debilitating-shot": DEBILITATING_SHOT,
  "ranger.penetrating-attack": PENETRATING_ATTACK,
  "ranger.sundering-attack": SUNDERING_ATTACK,
  "ranger.focused-shot": FOCUSED_SHOT,
  "ranger.needling-shot": NEEDLING_SHOT,
};
