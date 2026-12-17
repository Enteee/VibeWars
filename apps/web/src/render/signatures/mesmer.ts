/** The Mesmer's signature looks (#5330): one table per profession, see skill-signatures.ts. */

import {
  ANEURYSM,
  CRY_OF_FRUSTRATION,
  ENERGY_BURN,
  ENERGY_SURGE,
  HEX_EATER_VORTEX,
  POWER_SPIKE,
  SHATTER_DELUSIONS,
  SHATTER_ENCHANTMENT,
  SHATTER_HEX,
  SIGNET_OF_DISRUPTION,
  SIGNET_OF_WEARINESS,
  SPIRITUAL_PAIN,
  UNNATURAL_SIGNET,
} from "../arcane-strikes.js";
import type { SignatureTable } from "../skill-signatures.js";

export const MESMER_SIGNATURES: SignatureTable = {
  // Domination Magic: strikes (#5350).
  "mesmer.power-spike": POWER_SPIKE,
  "mesmer.shatter-enchantment": SHATTER_ENCHANTMENT,
  "mesmer.energy-burn": ENERGY_BURN,
  "mesmer.energy-surge": ENERGY_SURGE,
  "mesmer.cry-of-frustration": CRY_OF_FRUSTRATION,
  "mesmer.spiritual-pain": SPIRITUAL_PAIN,
  "mesmer.unnatural-signet": UNNATURAL_SIGNET,
  "mesmer.signet-of-disruption": SIGNET_OF_DISRUPTION,
  "mesmer.signet-of-weariness": SIGNET_OF_WEARINESS,
  "mesmer.shatter-hex": SHATTER_HEX,
  "mesmer.hex-eater-vortex": HEX_EATER_VORTEX,
  "mesmer.shatter-delusions": SHATTER_DELUSIONS,
  "mesmer.aneurysm": ANEURYSM,
};
