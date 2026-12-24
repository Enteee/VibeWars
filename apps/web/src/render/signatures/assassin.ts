/** The Assassin's signature looks (#5330): one table per profession, see skill-signatures.ts. */

import type { SignatureTable } from "../skill-signatures.js";
import {
  BLACK_MANTIS_THRUST,
  BLADES_OF_STEEL,
  DEATH_BLOSSOM,
  DESPERATE_STRIKE,
  DISRUPTING_STAB,
  EXHAUSTING_ASSAULT,
  FLASHING_BLADES,
  FOX_FANGS,
  FOXS_PROMISE,
  GOLDEN_FANG_STRIKE,
  GOLDEN_FOX_STRIKE,
  GOLDEN_LOTUS_STRIKE,
  HORNS_OF_THE_OX,
  JAGGED_STRIKE,
  JUNGLE_STRIKE,
  LEAPING_MANTIS_STING,
  LOTUS_STRIKE,
  NINE_TAIL_STRIKE,
  TEMPLE_STRIKE,
  TRAMPLING_OX,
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
  // Dagger Mastery, the duals (#5852): both thrusts at one landing.
  "assassin.death-blossom": DEATH_BLOSSOM,
  "assassin.horns-of-the-ox": HORNS_OF_THE_OX,
  "assassin.trampling-ox": TRAMPLING_OX,
  "assassin.exhausting-assault": EXHAUSTING_ASSAULT,
  "assassin.nine-tail-strike": NINE_TAIL_STRIKE,
  "assassin.blades-of-steel": BLADES_OF_STEEL,
  // Dagger Mastery, the elites (#5883): the pledge and its break, the blades up and the counter.
  "assassin.foxs-promise": FOXS_PROMISE,
  "assassin.flashing-blades": FLASHING_BLADES,
};
