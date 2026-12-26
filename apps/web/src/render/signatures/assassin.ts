/** The Assassin's signature looks (#5330): one table per profession, see skill-signatures.ts. */

import { SHADOW_ARTS_SIGNATURES } from "../shadow-arts.js";
import type { SignatureTable } from "../skill-signatures.js";
import { STEEL_CRITS_SIGNATURES } from "../steel-crits.js";
import { STEEL_DAGGERS_SIGNATURES } from "../steel-daggers.js";
import { STEEL_HEXES_SIGNATURES } from "../steel-hexes.js";
import { STEEL_STEPS_SIGNATURES } from "../steel-steps.js";
import { STEEL_TETHERS_SIGNATURES } from "../steel-tethers.js";
import { STEEL_THROWN_SIGNATURES } from "../steel-thrown.js";
import { STEEL_WARDS_SIGNATURES } from "../steel-wards.js";
import { STEEL_WAYS_SIGNATURES } from "../steel-ways.js";

export const ASSASSIN_SIGNATURES: SignatureTable = {
  ...STEEL_DAGGERS_SIGNATURES,
  ...STEEL_WARDS_SIGNATURES,
  ...STEEL_CRITS_SIGNATURES,
  ...STEEL_THROWN_SIGNATURES,
  ...STEEL_HEXES_SIGNATURES,
  ...STEEL_STEPS_SIGNATURES,
  ...SHADOW_ARTS_SIGNATURES,
  ...STEEL_WAYS_SIGNATURES,
  ...STEEL_TETHERS_SIGNATURES,
};
