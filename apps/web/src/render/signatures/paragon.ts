/** The Paragon's signature looks (#5330): one table per profession, see skill-signatures.ts. */

import type { SignatureTable } from "../skill-signatures.js";
import {
  BARBED_SPEAR,
  CHEST_THUMPER,
  CRUEL_SPEAR,
  MAIMING_SPEAR,
  MERCILESS_SPEAR,
  SLAYERS_SPEAR,
  VICIOUS_ATTACK,
} from "../steel-spears.js";

export const PARAGON_SIGNATURES: SignatureTable = {
  // Spear Mastery board A, the wounds (#5734).
  "paragon.barbed-spear": BARBED_SPEAR,
  "paragon.maiming-spear": MAIMING_SPEAR,
  "paragon.cruel-spear": CRUEL_SPEAR,
  "paragon.merciless-spear": MERCILESS_SPEAR,
  "paragon.slayers-spear": SLAYERS_SPEAR,
  "paragon.chest-thumper": CHEST_THUMPER,
  "paragon.vicious-attack": VICIOUS_ATTACK,
};
