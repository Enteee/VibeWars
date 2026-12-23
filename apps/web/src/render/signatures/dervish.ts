/** The Dervish's signature looks (#5330): one table per profession, see skill-signatures.ts. */

import type { SignatureTable } from "../skill-signatures.js";
import {
  CHILLING_VICTORY,
  CRIPPLING_SWEEP,
  CRIPPLING_VICTORY,
  EREMITES_ATTACK,
  FARMERS_SCYTHE,
  IRRESISTIBLE_SWEEP,
  LYSSAS_ASSAULT,
  PIOUS_ASSAULT,
  RADIANT_SCYTHE,
  REAP_IMPURITIES,
  REAPERS_SWEEP,
  RENDING_SWEEP,
  TWIN_MOON_SWEEP,
  VICTORIOUS_SWEEP,
  WEARYING_STRIKE,
  WOUNDING_STRIKE,
  ZEALOUS_SWEEP,
} from "../steel-scythes.js";

export const DERVISH_SIGNATURES: SignatureTable = {
  // Scythe Mastery board A, the reap (#5737)
  "dervish.victorious-sweep": VICTORIOUS_SWEEP,
  "dervish.zealous-sweep": ZEALOUS_SWEEP,
  "dervish.chilling-victory": CHILLING_VICTORY,
  "dervish.crippling-sweep": CRIPPLING_SWEEP,
  "dervish.reap-impurities": REAP_IMPURITIES,
  "dervish.crippling-victory": CRIPPLING_VICTORY,
  "dervish.lyssas-assault": LYSSAS_ASSAULT,
  "dervish.radiant-scythe": RADIANT_SCYTHE,
  "dervish.farmers-scythe": FARMERS_SCYTHE,
  // Scythe Mastery board B, the release (#5758)
  "dervish.wounding-strike": WOUNDING_STRIKE,
  "dervish.eremites-attack": EREMITES_ATTACK,
  "dervish.reapers-sweep": REAPERS_SWEEP,
  "dervish.pious-assault": PIOUS_ASSAULT,
  "dervish.wearying-strike": WEARYING_STRIKE,
  "dervish.irresistible-sweep": IRRESISTIBLE_SWEEP,
  "dervish.rending-sweep": RENDING_SWEEP,
  "dervish.twin-moon-sweep": TWIN_MOON_SWEEP,
};
