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
};
