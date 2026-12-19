/** The Ranger's signature looks (#5330): one table per profession, see skill-signatures.ts. */

import {
  BURNING_ARROW,
  CRIPPLING_SHOT,
  DEBILITATING_SHOT,
  FOCUSED_SHOT,
  HUNTERS_SHOT,
  MELANDRUS_SHOT,
  NEEDLING_SHOT,
  PENETRATING_ATTACK,
  PIN_DOWN,
  POWER_SHOT,
  SCREAMING_SHOT,
  SUNDERING_ATTACK,
} from "../steel-arrows.js";
import {
  BROAD_HEAD_ARROW,
  CONCUSSION_SHOT,
  DISRUPTING_ACCURACY,
  DISRUPTING_SHOT,
  DISTRACTING_SHOT,
  MAGEBANE_SHOT,
  PUNISHING_SHOT,
  SAVAGE_SHOT,
} from "../steel-interrupts.js";
import {
  ARCING_SHOT,
  BARRAGE,
  CALLED_SHOT,
  CROSSFIRE,
  DUAL_SHOT,
  FORKED_ARROW,
  PRECISION_SHOT,
  QUICK_SHOT,
  SPLINTER_SHOT,
  VOLLEY,
} from "../steel-volleys.js";
import type { SignatureTable } from "../skill-signatures.js";

export const RANGER_SIGNATURES: SignatureTable = {
  // Marksmanship, the arrows (#5472).
  "ranger.power-shot": POWER_SHOT,
  "ranger.pin-down": PIN_DOWN,
  "ranger.crippling-shot": CRIPPLING_SHOT,
  "ranger.hunters-shot": HUNTERS_SHOT,
  "ranger.screaming-shot": SCREAMING_SHOT,
  "ranger.melandrus-shot": MELANDRUS_SHOT,
  "ranger.burning-arrow": BURNING_ARROW,
  "ranger.debilitating-shot": DEBILITATING_SHOT,
  "ranger.penetrating-attack": PENETRATING_ATTACK,
  "ranger.sundering-attack": SUNDERING_ATTACK,
  "ranger.focused-shot": FOCUSED_SHOT,
  "ranger.needling-shot": NEEDLING_SHOT,
  // Marksmanship, the interrupts (#5488).
  "ranger.broad-head-arrow": BROAD_HEAD_ARROW,
  "ranger.punishing-shot": PUNISHING_SHOT,
  "ranger.savage-shot": SAVAGE_SHOT,
  "ranger.concussion-shot": CONCUSSION_SHOT,
  "ranger.disrupting-shot": DISRUPTING_SHOT,
  "ranger.disrupting-accuracy": DISRUPTING_ACCURACY,
  "ranger.distracting-shot": DISTRACTING_SHOT,
  "ranger.magebane-shot": MAGEBANE_SHOT,
  // Marksmanship, the volleys (#5499).
  "ranger.barrage": BARRAGE,
  "ranger.volley": VOLLEY,
  "ranger.splinter-shot": SPLINTER_SHOT,
  "ranger.arcing-shot": ARCING_SHOT,
  "ranger.crossfire": CROSSFIRE,
  "ranger.precision-shot": PRECISION_SHOT,
  "ranger.dual-shot": DUAL_SHOT,
  "ranger.forked-arrow": FORKED_ARROW,
  "ranger.called-shot": CALLED_SHOT,
  "ranger.quick-shot": QUICK_SHOT,
};
