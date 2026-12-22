/** The Warrior's signature looks (#5330): one table per profession, see skill-signatures.ts. */

import { capped } from "../fire-signatures.js";
import type { SignatureTable } from "../skill-signatures.js";
import {
  AGONIZING_CHOP,
  AXE_RAKE,
  AXE_TWIST,
  DECAPITATE,
  DISMEMBER,
  EVISCERATE,
  EXECUTIONERS_STRIKE,
  LACERATING_CHOP,
  SWIFT_CHOP,
} from "../steel-axe.js";
import {
  CLEAVE,
  CRITICAL_CHOP,
  CYCLONE_AXE,
  DISRUPTING_CHOP,
  FURIOUS_AXE,
  KEEN_CHOP,
  PENETRATING,
  TRIPLE_CHOP,
  WHIRLING_AXE,
} from "../steel-sweeps.js";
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
  RIDER_PARRY,
  TRIGGER_GLINT,
  SHIELD_BASH,
} from "../steel-blows.js";
import {
  bark,
  BREATH,
  gather,
  heldSignet,
  RAGE_FLICK,
  shoutWorn,
  wornSteel,
} from "../steel-signets.js";
import {
  BACKBREAKER,
  DEVASTATING_HAMMER,
  EARTH_SHAKER,
  ENRAGED_SMASH,
  IRRESISTIBLE_BLOW,
  MAGEHUNTERS_SMASH,
  PLAIN_SMASH,
  ROUND_SMASH,
} from "../steel-hammers.js";
import {
  AUSPICIOUS_BLOW,
  BELLY_SMASH,
  CRUSHING_BLOW,
  FIERCE_BLOW,
  FORCEFUL_BLOW,
  OVERBEARING_SMASH,
  PULVERIZING_SMASH,
  RENEWING_SMASH,
  STAGGERING_BLOW,
} from "../steel-smashes.js";
import {
  BONETTIS_DEFENSE,
  DEFENSIVE_STANCE,
  DISCIPLINED_STANCE,
  SHIELD_STANCE,
  SOLDIERS_DEFENSE,
  WARY_STANCE,
} from "../steel-blocks.js";
import { BULL, ENRAGING, steelStance, STRIKE } from "../steel-stances.js";
import {
  BARBAROUS_SLICE,
  CRIPPLING_SLASH,
  DRAGON_SLASH,
  FINAL_THRUST,
  GALRATH_SLASH,
  GASH,
  HAMSTRING,
  HUNDRED_BLADES,
  KNEE_CUTTER,
  PURE_STRIKE,
  QUIVERING_BLADE,
  SAVAGE_SLASH,
  SEEKING_BLADE,
  SEVER_ARTERY,
  STANDING_SLASH,
  STEELFANG_SLASH,
  SUN_AND_MOON_SLASH,
} from "../steel-swords.js";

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
  "warrior.sprint": { onBody: steelStance({ stride: true, elite: false }) },
  "warrior.rush": { onBody: steelStance({ stride: true, elite: false }) },
  "warrior.enraging-charge": {
    onBody: steelStance({ stride: true, charge: ENRAGING, elite: false }),
  },
  "warrior.bulls-charge": {
    onBody: steelStance({ stride: true, charge: BULL, elite: true }),
    impact: RIDER_FALL,
  },
  "warrior.charging-strike": { onBody: steelStance({ stride: true, charge: STRIKE, elite: true }) },
  "warrior.battle-rage": { onBody: steelStance({ stride: true, elite: true }) },
  // Strength: the teeth and the plate (#5490).
  "warrior.frenzy": { onBody: steelStance({ teeth: "tooth", nicks: true, elite: false }) },
  "warrior.flail": { onBody: steelStance({ teeth: "tooth", drag: true, elite: false }) },
  "warrior.tiger-stance": { onBody: steelStance({ teeth: "claw", elite: false }) },
  "warrior.berserker-stance": { onBody: steelStance({ teeth: "heavy", elite: false }) },
  "warrior.dwarven-battle-stance": capped({
    onBody: steelStance({ teeth: "block", elite: true }),
    impact: RIDER_PARRY,
  }),
  "warrior.burst-of-aggression": { onBody: steelStance({ teeth: "short", elite: false }) },
  "warrior.primal-rage": {
    onBody: steelStance({ stride: true, teeth: "tooth", nicks: true, elite: true }),
  },
  "warrior.defy-pain": { onBody: steelStance({ plate: true, elite: true }) },
  "warrior.warriors-endurance": capped({
    onBody: steelStance({ bead: true, elite: true }),
    impact: TRIGGER_GLINT,
  }),
  // Strength: the worn steel and the charges (#5502).
  "warrior.dolyak-signet": { onBody: wornSteel("dolyak") },
  "warrior.endure-pain": { onBody: wornSteel("endure") },
  "warrior.rage-of-the-ntouka": { onBody: wornSteel("ntouka"), impact: RAGE_FLICK },
  "warrior.signet-of-strength": { cast: gather("tip"), onBody: heldSignet("tip") },
  "warrior.signet-of-stamina": { cast: gather("hilt"), onBody: heldSignet("hilt") },
  "warrior.warriors-cunning": { onBody: wornSteel("cunning") },
  // Strength: the shouts and the breath (#5503).
  "warrior.you-will-die": { impact: bark("die") },
  "warrior.i-will-survive": { impact: bark("survive"), onBody: shoutWorn("stitches") },
  "warrior.i-will-avenge-you": { impact: bark("avenge"), onBody: shoutWorn("pennant") },
  "warrior.i-meant-to-do-that": { impact: bark("meant") },
  "warrior.lions-comfort": { impact: BREATH },
  "warrior.flourish": { impact: TRIGGER_GLINT },
  // Axe Mastery: the openers and the heavy chops (#5524).
  "warrior.executioners-strike": EXECUTIONERS_STRIKE,
  "warrior.eviscerate": EVISCERATE,
  "warrior.dismember": DISMEMBER,
  "warrior.swift-chop": SWIFT_CHOP,
  "warrior.decapitate": DECAPITATE,
  // Axe Mastery: the cash-ins and the chop on the fallen (#5525).
  "warrior.axe-twist": AXE_TWIST,
  "warrior.axe-rake": AXE_RAKE,
  "warrior.agonizing-chop": AGONIZING_CHOP,
  "warrior.lacerating-chop": LACERATING_CHOP,
  // Axe Mastery: the crit chop, the pierce and the axe interrupt (#5538).
  "warrior.furious-axe": FURIOUS_AXE,
  "warrior.keen-chop": KEEN_CHOP,
  "warrior.critical-chop": CRITICAL_CHOP,
  "warrior.penetrating-blow": PENETRATING,
  "warrior.penetrating-chop": PENETRATING,
  "warrior.disrupting-chop": DISRUPTING_CHOP,
  // Axe Mastery: the breaker and the sweeps (#5539).
  "warrior.whirling-axe": WHIRLING_AXE,
  "warrior.cleave": CLEAVE,
  "warrior.cyclone-axe": CYCLONE_AXE,
  "warrior.triple-chop": TRIPLE_CHOP,
  // Hammer Mastery: the smash, the print and the single knockdowns (#5553).
  "warrior.hammer-bash": PLAIN_SMASH,
  "warrior.backbreaker": BACKBREAKER,
  "warrior.devastating-hammer": DEVASTATING_HAMMER,
  "warrior.counter-blow": PLAIN_SMASH,
  "warrior.heavy-blow": PLAIN_SMASH,
  "warrior.enraged-smash": ENRAGED_SMASH,
  // Hammer Mastery: the block-beaters, the quake and the round smashes (#5554).
  "warrior.irresistible-blow": IRRESISTIBLE_BLOW,
  "warrior.magehunters-smash": MAGEHUNTERS_SMASH,
  "warrior.earth-shaker": EARTH_SHAKER,
  "warrior.crude-swing": ROUND_SMASH,
  "warrior.yeti-smash": ROUND_SMASH,
  // Hammer Mastery: the standing blows (#5573).
  "warrior.mighty-blow": PLAIN_SMASH,
  "warrior.staggering-blow": STAGGERING_BLOW,
  "warrior.fierce-blow": FIERCE_BLOW,
  "warrior.forceful-blow": FORCEFUL_BLOW,
  "warrior.auspicious-blow": AUSPICIOUS_BLOW,
  "warrior.mokele-smash": PLAIN_SMASH,
  // Hammer Mastery: the smashes on the fallen (#5574).
  "warrior.crushing-blow": CRUSHING_BLOW,
  "warrior.overbearing-smash": OVERBEARING_SMASH,
  "warrior.belly-smash": BELLY_SMASH,
  "warrior.pulverizing-smash": PULVERIZING_SMASH,
  "warrior.renewing-smash": RENEWING_SMASH,
  // Swordsmanship: the slash, the vein, the turned blade and the hamstring (#5588).
  "warrior.sever-artery": SEVER_ARTERY,
  "warrior.barbarous-slice": BARBAROUS_SLICE,
  "warrior.crippling-slash": CRIPPLING_SLASH,
  "warrior.seeking-blade": SEEKING_BLADE,
  // Swordsmanship: the cash-ins and the leg cut (#5589).
  "warrior.gash": GASH,
  "warrior.hamstring": HAMSTRING,
  "warrior.knee-cutter": KNEE_CUTTER,
  "warrior.quivering-blade": QUIVERING_BLADE,
  // Swordsmanship: the plain slashes (#5592).
  "warrior.galrath-slash": GALRATH_SLASH,
  "warrior.silverwing-slash": GALRATH_SLASH,
  "warrior.pure-strike": PURE_STRIKE,
  "warrior.jaizhenju-strike": PURE_STRIKE,
  "warrior.final-thrust": FINAL_THRUST,
  "warrior.standing-slash": STANDING_SLASH,
  // Swordsmanship: the twin pass, the cut-short and the hundred blades (#5593).
  "warrior.steelfang-slash": STEELFANG_SLASH,
  "warrior.dragon-slash": DRAGON_SLASH,
  "warrior.savage-slash": SAVAGE_SLASH,
  "warrior.sun-and-moon-slash": SUN_AND_MOON_SLASH,
  "warrior.hundred-blades": HUNDRED_BLADES,
  // Tactics: the worn guards (#5600).
  "warrior.disciplined-stance": DISCIPLINED_STANCE,
  "warrior.defensive-stance": DEFENSIVE_STANCE,
  "warrior.shield-stance": SHIELD_STANCE,
  "warrior.soldiers-defense": SOLDIERS_DEFENSE,
  "warrior.bonettis-defense": BONETTIS_DEFENSE,
  "warrior.wary-stance": WARY_STANCE,
};
