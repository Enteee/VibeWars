/** The Warrior's signature looks (#5330): one table per profession, see skill-signatures.ts. */

import type { SignatureTable } from "../skill-signatures.js";
import {
  BODY_BLOW,
  BULLS_STRIKE,
  COUNTERATTACK,
  DISARM,
  GRIFFONS_SWEEP,
  HEADBUTT,
  LEVIATHANS_SWEEP,
  MAGEHUNTER_STRIKE,
  POWER_ATTACK,
  PROTECTORS_STRIKE,
  RIDER_FALL,
  SHIELD_BASH,
} from "../steel-blows.js";
import { BULL, ENRAGING, speedStance, STRIKE } from "../steel-stances.js";

export const WARRIOR_SIGNATURES: SignatureTable = {
  // Strength: the blows (#5451).
  "warrior.power-attack": POWER_ATTACK,
  "warrior.bulls-strike": BULLS_STRIKE,
  "warrior.protectors-strike": PROTECTORS_STRIKE,
  "warrior.griffons-sweep": GRIFFONS_SWEEP,
  "warrior.magehunter-strike": MAGEHUNTER_STRIKE,
  "warrior.body-blow": BODY_BLOW,
  "warrior.leviathans-sweep": LEVIATHANS_SWEEP,
  "warrior.disarm": DISARM,
  "warrior.counterattack": COUNTERATTACK,
  "warrior.shield-bash": SHIELD_BASH,
  "warrior.headbutt": HEADBUTT,
  // Strength: the speed stances (#5485).
  "warrior.sprint": { onBody: speedStance({ elite: false }) },
  "warrior.rush": { onBody: speedStance({ elite: false }) },
  "warrior.enraging-charge": { onBody: speedStance({ charge: ENRAGING, elite: false }) },
  "warrior.bulls-charge": {
    onBody: speedStance({ charge: BULL, elite: true }),
    impact: RIDER_FALL,
  },
  "warrior.charging-strike": { onBody: speedStance({ charge: STRIKE, elite: true }) },
  "warrior.battle-rage": { onBody: speedStance({ elite: true }) },
};
