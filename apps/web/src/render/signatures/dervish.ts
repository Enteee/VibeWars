/** The Dervish's signature looks (#5330): one table per profession, see skill-signatures.ts. */

import type { SignatureTable } from "../skill-signatures.js";
import {
  CHILLING_VICTORY,
  CRIPPLING_SWEEP,
  CRIPPLING_VICTORY,
  FARMERS_SCYTHE,
  LYSSAS_ASSAULT,
  RADIANT_SCYTHE,
  REAP_IMPURITIES,
  VICTORIOUS_SWEEP,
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
};
