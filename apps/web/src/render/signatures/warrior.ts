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
  SHIELD_BASH,
} from "../steel-blows.js";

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
};
