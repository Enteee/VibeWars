/** The Warrior's signature looks (#5330): one table per profession, see skill-signatures.ts. */

import type { SignatureTable } from "../skill-signatures.js";
import { STEEL_AXE_SIGNATURES } from "../steel-axe.js";
import { STEEL_BLOCKS_SIGNATURES } from "../steel-blocks.js";
import { STEEL_BLOWS_SIGNATURES } from "../steel-blows.js";
import { STEEL_BRAWL_SIGNATURES } from "../steel-brawl.js";
import { STEEL_FOOTING_SIGNATURES } from "../steel-footing.js";
import { STEEL_HAMMERS_SIGNATURES } from "../steel-hammers.js";
import { STEEL_SHOUTS_SIGNATURES } from "../steel-shouts.js";
import { STEEL_SIGNETS_SIGNATURES } from "../steel-signets.js";
import { STEEL_SMASHES_SIGNATURES } from "../steel-smashes.js";
import { STEEL_STANCES_SIGNATURES } from "../steel-stances.js";
import { STEEL_SWEEPS_SIGNATURES } from "../steel-sweeps.js";
import { STEEL_SWORDS_SIGNATURES } from "../steel-swords.js";

export const WARRIOR_SIGNATURES: SignatureTable = {
  ...STEEL_BLOWS_SIGNATURES,
  ...STEEL_STANCES_SIGNATURES,
  ...STEEL_SIGNETS_SIGNATURES,
  ...STEEL_AXE_SIGNATURES,
  ...STEEL_SWEEPS_SIGNATURES,
  ...STEEL_HAMMERS_SIGNATURES,
  ...STEEL_SMASHES_SIGNATURES,
  ...STEEL_SWORDS_SIGNATURES,
  ...STEEL_BLOCKS_SIGNATURES,
  ...STEEL_FOOTING_SIGNATURES,
  ...STEEL_SHOUTS_SIGNATURES,
  ...STEEL_BRAWL_SIGNATURES,
};
