/** The Mesmer's signature looks (#5330): one table per profession, see skill-signatures.ts. */

import { ARCANE_BURDEN_SIGNATURES } from "../arcane-burden.js";
import { ARCANE_DRAINS_SIGNATURES } from "../arcane-drains.js";
import { ARCANE_ECONOMY_SIGNATURES } from "../arcane-economy.js";
import { ARCANE_ILLUSION_SIGNATURES } from "../arcane-illusion.js";
import { ARCANE_INTERRUPTS_SIGNATURES } from "../arcane-interrupts.js";
import { ARCANE_MANTRAS_SIGNATURES } from "../arcane-mantras.js";
import { ARCANE_MISCHIEF_SIGNATURES } from "../arcane-mischief.js";
import { ARCANE_MISSTEP_SIGNATURES } from "../arcane-misstep.js";
import { ARCANE_STATUSES_SIGNATURES } from "../arcane-statuses.js";
import { ARCANE_STEALS_SIGNATURES } from "../arcane-steals.js";
import { ARCANE_STRIKES_SIGNATURES } from "../arcane-strikes.js";
import { ARCANE_TEMPO_SIGNATURES } from "../arcane-tempo.js";
import type { SignatureTable } from "../skill-signatures.js";

export const MESMER_SIGNATURES: SignatureTable = {
  ...ARCANE_STRIKES_SIGNATURES,
  ...ARCANE_STATUSES_SIGNATURES,
  ...ARCANE_INTERRUPTS_SIGNATURES,
  ...ARCANE_ILLUSION_SIGNATURES,
  ...ARCANE_MISSTEP_SIGNATURES,
  ...ARCANE_BURDEN_SIGNATURES,
  ...ARCANE_DRAINS_SIGNATURES,
  ...ARCANE_STEALS_SIGNATURES,
  ...ARCANE_MANTRAS_SIGNATURES,
  ...ARCANE_ECONOMY_SIGNATURES,
  ...ARCANE_TEMPO_SIGNATURES,
  ...ARCANE_MISCHIEF_SIGNATURES,
};
