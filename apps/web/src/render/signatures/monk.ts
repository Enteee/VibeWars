/** The Monk's signature looks (#5330): one table per profession, see skill-signatures.ts. */

import { HOLY_AREAS_SIGNATURES } from "../holy-areas.js";
import { HOLY_BOND_SIGNATURES } from "../holy-bond.js";
import { HOLY_CLEANSE_SIGNATURES } from "../holy-cleanse.js";
import { HOLY_FAVOR_SIGNATURES } from "../holy-favor.js";
import { HOLY_GUARD_SIGNATURES } from "../holy-guard.js";
import { HOLY_MEND_SIGNATURES } from "../holy-mend.js";
import { HOLY_PARTY_SIGNATURES } from "../holy-party.js";
import { HOLY_REMNANT_SIGNATURES } from "../holy-remnant.js";
import { HOLY_STATUSES_SIGNATURES } from "../holy-statuses.js";
import { HOLY_STRIKES_SIGNATURES } from "../holy-strikes.js";
import { HOLY_VOW_SIGNATURES } from "../holy-vow.js";
import { HOLY_WORN_SIGNATURES } from "../holy-worn.js";
import type { SignatureTable } from "../skill-signatures.js";

export const MONK_SIGNATURES: SignatureTable = {
  ...HOLY_STRIKES_SIGNATURES,
  ...HOLY_AREAS_SIGNATURES,
  ...HOLY_STATUSES_SIGNATURES,
  ...HOLY_MEND_SIGNATURES,
  ...HOLY_WORN_SIGNATURES,
  ...HOLY_PARTY_SIGNATURES,
  ...HOLY_GUARD_SIGNATURES,
  ...HOLY_BOND_SIGNATURES,
  ...HOLY_CLEANSE_SIGNATURES,
  ...HOLY_REMNANT_SIGNATURES,
  ...HOLY_FAVOR_SIGNATURES,
  ...HOLY_VOW_SIGNATURES,
};
