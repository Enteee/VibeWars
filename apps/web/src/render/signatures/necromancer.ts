/** The Necromancer's signature looks (#5330): one table per profession, see skill-signatures.ts. */

import {
  BLOOD_OF_THE_AGGRESSOR,
  DARK_PACT,
  LIFEBANE_STRIKE,
  RAVENOUS_GAZE,
  SHADOW_STRIKE,
  TOUCH_OF_AGONY,
  UNHOLY_FEAST,
  VAMPIRIC_BITE,
  VAMPIRIC_GAZE,
  VAMPIRIC_SWARM,
  VAMPIRIC_TOUCH,
  WALLOWS_BITE,
} from "../dark-steals.js";
import {
  BARBED_SIGNET,
  BLOOD_BOND,
  BLOOD_DRINKER,
  JAUNDICED_GAZE,
  LIFE_SIPHON,
  LIFE_TRANSFER,
  MARK_OF_FURY,
  MARK_OF_SUBVERSION,
  OPPRESSIVE_GAZE,
  SOUL_LEECH,
  SPOIL_VICTOR,
  STRIP_ENCHANTMENT,
  VAMPIRIC_SPIRIT,
} from "../dark-statuses.js";
import type { SignatureTable } from "../skill-signatures.js";

export const NECROMANCER_SIGNATURES: SignatureTable = {
  // Blood Magic: life-steals and strikes (#5332).
  "necromancer.vampiric-gaze": VAMPIRIC_GAZE,
  "necromancer.vampiric-touch": VAMPIRIC_TOUCH,
  "necromancer.vampiric-bite": VAMPIRIC_BITE,
  "necromancer.vampiric-swarm": VAMPIRIC_SWARM,
  "necromancer.unholy-feast": UNHOLY_FEAST,
  "necromancer.ravenous-gaze": RAVENOUS_GAZE,
  "necromancer.shadow-strike": SHADOW_STRIKE,
  "necromancer.lifebane-strike": LIFEBANE_STRIKE,
  "necromancer.blood-of-the-aggressor": BLOOD_OF_THE_AGGRESSOR,
  "necromancer.dark-pact": DARK_PACT,
  "necromancer.touch-of-agony": TOUCH_OF_AGONY,
  "necromancer.wallows-bite": WALLOWS_BITE,
  // Blood Magic: hexes and takes (#5354).
  "necromancer.life-siphon": LIFE_SIPHON,
  "necromancer.life-transfer": LIFE_TRANSFER,
  "necromancer.soul-leech": SOUL_LEECH,
  "necromancer.spoil-victor": SPOIL_VICTOR,
  "necromancer.mark-of-fury": MARK_OF_FURY,
  "necromancer.mark-of-subversion": MARK_OF_SUBVERSION,
  "necromancer.blood-bond": BLOOD_BOND,
  "necromancer.strip-enchantment": STRIP_ENCHANTMENT,
  "necromancer.jaundiced-gaze": JAUNDICED_GAZE,
  "necromancer.vampiric-spirit": VAMPIRIC_SPIRIT,
  "necromancer.blood-drinker": BLOOD_DRINKER,
  "necromancer.oppressive-gaze": OPPRESSIVE_GAZE,
  "necromancer.barbed-signet": BARBED_SIGNET,
};
