/** The Ranger's signature looks (#5330): one table per profession, see skill-signatures.ts. */

import type { SignatureTable } from "../skill-signatures.js";
import { STEEL_ARROWS_SIGNATURES } from "../steel-arrows.js";
import { STEEL_BONDS_SIGNATURES } from "../steel-bonds.js";
import { STEEL_COMPANIONS_SIGNATURES } from "../steel-companions.js";
import { STEEL_FOOTWORK_SIGNATURES } from "../steel-footwork.js";
import { STEEL_INTERRUPTS_SIGNATURES } from "../steel-interrupts.js";
import { STEEL_PAYOFFS_SIGNATURES } from "../steel-payoffs.js";
import { STEEL_POUNCES_SIGNATURES } from "../steel-pounces.js";
import { STEEL_PREPARATIONS_SIGNATURES } from "../steel-preparations.js";
import { STEEL_RITUALS_SIGNATURES } from "../steel-rituals.js";
import { STEEL_SEASONS_SIGNATURES } from "../steel-seasons.js";
import { STEEL_STRIKES_SIGNATURES } from "../steel-strikes.js";
import { STEEL_TRAPS_SIGNATURES } from "../steel-traps.js";
import { STEEL_VENOMS_SIGNATURES } from "../steel-venoms.js";
import { STEEL_VOLLEYS_SIGNATURES } from "../steel-volleys.js";
import { STEEL_WILD_SIGNATURES } from "../steel-wild.js";
import { STEEL_WINDS_SIGNATURES } from "../steel-winds.js";

export const RANGER_SIGNATURES: SignatureTable = {
  ...STEEL_ARROWS_SIGNATURES,
  ...STEEL_INTERRUPTS_SIGNATURES,
  ...STEEL_VOLLEYS_SIGNATURES,
  ...STEEL_PAYOFFS_SIGNATURES,
  ...STEEL_PREPARATIONS_SIGNATURES,
  ...STEEL_FOOTWORK_SIGNATURES,
  ...STEEL_WILD_SIGNATURES,
  ...STEEL_VENOMS_SIGNATURES,
  ...STEEL_TRAPS_SIGNATURES,
  ...STEEL_RITUALS_SIGNATURES,
  ...STEEL_WINDS_SIGNATURES,
  ...STEEL_SEASONS_SIGNATURES,
  ...STEEL_POUNCES_SIGNATURES,
  ...STEEL_STRIKES_SIGNATURES,
  ...STEEL_BONDS_SIGNATURES,
  ...STEEL_COMPANIONS_SIGNATURES,
};
