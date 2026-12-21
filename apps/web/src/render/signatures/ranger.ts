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
  BODY_SHOT,
  DETERMINED_SHOT,
  KEEN_ARROW,
  MARAUDERS_SHOT,
  OATH_SHOT,
  PREPARED_SHOT,
  SLOTH_HUNTERS_SHOT,
  ZOJUNS_SHOT,
} from "../steel-payoffs.js";
import {
  BARBED_ARROWS,
  EXPERT_FOCUS,
  GLASS_ARROWS,
  MARKSMANS_WAGER,
  MELANDRUS_ARROWS,
  RAPID_FIRE,
  READ_THE_WIND,
  SEEKING_ARROWS,
  TRAPPERS_FOCUS,
} from "../steel-preparations.js";
import {
  DODGE,
  ESCAPE,
  EXPERTS_DEXTERITY,
  LIGHTNING_REFLEXES,
  PRACTICED_STANCE,
  THROW_DIRT,
  TRAPPERS_SPEED,
  WHIRLING_DEFENSE,
  ZOJUNS_HASTE,
} from "../steel-footwork.js";
import {
  ARCHERS_SIGNET,
  DRYDERS_DEFENSES,
  MELANDRUS_RESILIENCE,
  NATURAL_STRIDE,
  SCAVENGERS_FOCUS,
  SERPENTS_QUICKNESS,
  STORM_CHASER,
  STORMS_EMBRACE,
  TROLL_UNGUENT,
} from "../steel-wild.js";
import {
  ANTIDOTE_SIGNET,
  INCENDIARY_ARROWS,
  POISON_ARROW,
  POISON_TIP_SIGNET,
} from "../steel-venoms.js";
import { BARBED_TRAP, PIERCING_TRAP, SNARE, TRIPWIRE, VIPERS_NEST } from "../steel-traps.js";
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
  // Marksmanship and Expertise, the payoffs (#5506).
  "ranger.determined-shot": DETERMINED_SHOT,
  "ranger.keen-arrow": KEEN_ARROW,
  "ranger.prepared-shot": PREPARED_SHOT,
  "ranger.sloth-hunters-shot": SLOTH_HUNTERS_SHOT,
  "ranger.marauders-shot": MARAUDERS_SHOT,
  "ranger.body-shot": BODY_SHOT,
  "ranger.oath-shot": OATH_SHOT,
  "ranger.zojuns-shot": ZOJUNS_SHOT,
  "ranger.point-blank-shot": ZOJUNS_SHOT,
  // The preparations, the take and the worn (#5516).
  "ranger.seeking-arrows": SEEKING_ARROWS,
  "ranger.read-the-wind": READ_THE_WIND,
  "ranger.rapid-fire": RAPID_FIRE,
  "ranger.trappers-focus": TRAPPERS_FOCUS,
  // The preparations, the riders (#5517).
  "ranger.glass-arrows": GLASS_ARROWS,
  "ranger.marksmans-wager": MARKSMANS_WAGER,
  "ranger.expert-focus": EXPERT_FOCUS,
  "ranger.barbed-arrows": BARBED_ARROWS,
  "ranger.melandrus-arrows": MELANDRUS_ARROWS,
  // Expertise, the stances: the vane kit and the shed (#5532).
  "ranger.lightning-reflexes": LIGHTNING_REFLEXES,
  "ranger.escape": ESCAPE,
  "ranger.dodge": DODGE,
  "ranger.zojuns-haste": ZOJUNS_HASTE,
  "ranger.trappers-speed": TRAPPERS_SPEED,
  // Expertise, the whirl, the worn and the dirt (#5533).
  "ranger.whirling-defense": WHIRLING_DEFENSE,
  "ranger.practiced-stance": PRACTICED_STANCE,
  "ranger.experts-dexterity": EXPERTS_DEXTERITY,
  "ranger.throw-dirt": THROW_DIRT,
  // Wilderness Survival, the stances: the bark kit, the wither and the snap (#5557).
  "ranger.natural-stride": NATURAL_STRIDE,
  "ranger.dryders-defenses": DRYDERS_DEFENSES,
  "ranger.melandrus-resilience": MELANDRUS_RESILIENCE,
  "ranger.serpents-quickness": SERPENTS_QUICKNESS,
  "ranger.storms-embrace": STORMS_EMBRACE,
  // Wilderness Survival, the fork, the salve, the beak and the seal (#5558).
  "ranger.storm-chaser": STORM_CHASER,
  "ranger.troll-unguent": TROLL_UNGUENT,
  "ranger.scavengers-focus": SCAVENGERS_FOCUS,
  "ranger.archers-signet": ARCHERS_SIGNET,
  // Wilderness Survival, the attacks and the signets: the burst, the embers, the bead and the cleanse (#5567).
  "ranger.poison-arrow": POISON_ARROW,
  "ranger.incendiary-arrows": INCENDIARY_ARROWS,
  "ranger.poison-tip-signet": POISON_TIP_SIGNET,
  "ranger.antidote-signet": ANTIDOTE_SIGNET,
  // The single-spring traps: the coil, the nest, the wire, the noose and the bodkin (#5582).
  "ranger.barbed-trap": BARBED_TRAP,
  "ranger.vipers-nest": VIPERS_NEST,
  "ranger.tripwire": TRIPWIRE,
  "ranger.snare": SNARE,
  "ranger.piercing-trap": PIERCING_TRAP,
};
