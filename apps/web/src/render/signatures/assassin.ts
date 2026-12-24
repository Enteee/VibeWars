/** The Assassin's signature looks (#5330): one table per profession, see skill-signatures.ts. */

import type { SignatureTable } from "../skill-signatures.js";
import { STEEL_CRITS_SIGNATURES } from "../steel-crits.js";
import { STEEL_DAGGERS_SIGNATURES } from "../steel-daggers.js";

export const ASSASSIN_SIGNATURES: SignatureTable = {
  ...STEEL_DAGGERS_SIGNATURES,
  ...STEEL_CRITS_SIGNATURES,
};
