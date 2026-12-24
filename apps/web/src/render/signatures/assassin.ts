/** The Assassin's signature looks (#5330): one table per profession, see skill-signatures.ts. */

import type { SignatureTable } from "../skill-signatures.js";
import {
  BLACK_MANTIS_THRUST,
  DESPERATE_STRIKE,
  DISRUPTING_STAB,
  FOX_FANGS,
  GOLDEN_FANG_STRIKE,
  GOLDEN_FOX_STRIKE,
  GOLDEN_LOTUS_STRIKE,
  JAGGED_STRIKE,
  JUNGLE_STRIKE,
  LEAPING_MANTIS_STING,
  LOTUS_STRIKE,
  TEMPLE_STRIKE,
  WILD_STRIKE,
} from "../steel-daggers.js";

export const ASSASSIN_SIGNATURES: SignatureTable = {
  // Dagger Mastery, the leads (#5691): the thrust, its shadow and the opening.
  "assassin.jagged-strike": JAGGED_STRIKE,
  "assassin.leaping-mantis-sting": LEAPING_MANTIS_STING,
  "assassin.golden-lotus-strike": GOLDEN_LOTUS_STRIKE,
  "assassin.black-mantis-thrust": BLACK_MANTIS_THRUST,
  "assassin.golden-fox-strike": GOLDEN_FOX_STRIKE,
  "assassin.disrupting-stab": DISRUPTING_STAB,
  "assassin.desperate-strike": DESPERATE_STRIKE,
  // Dagger Mastery, the answers (#5851): the off-hand thrust and the latch.
  "assassin.fox-fangs": FOX_FANGS,
  "assassin.wild-strike": WILD_STRIKE,
  "assassin.jungle-strike": JUNGLE_STRIKE,
  "assassin.golden-fang-strike": GOLDEN_FANG_STRIKE,
  "assassin.lotus-strike": LOTUS_STRIKE,
  "assassin.temple-strike": TEMPLE_STRIKE,
};
