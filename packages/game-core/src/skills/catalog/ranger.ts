import {
  AREA_ADJACENT,
  AREA_EARSHOT,
  AREA_IN_THE_AREA,
  AREA_NEARBY,
  PET_REACH,
  RANGE_MELEE,
  RANGE_NATURE_RITUAL,
  RANGE_SPELL,
} from "../../distances.js";
import { KNOCKDOWN_SECONDS, type Skill, type SkillType, type StateCondition } from "../types.js";
import { RANGE_LONG, WOLF, spiritBody } from "./shared.js";

/** Melandru's Shot's "a foe that is moving or knocked down" (#1539). */
const MOVING_OR_KNOCKED_DOWN: StateCondition = {
  kind: "any-of",
  conditions: [{ kind: "target-moving" }, { kind: "target-knocked-down" }],
};

/** Marauder's Shot's and Tiger's Fury's "all your non-attack skills" (#2190): every type but an attack. */
const NON_ATTACK: readonly SkillType[] = [
  "spell",
  "enchantment",
  "hex",
  "signet",
  "shout",
  "stance",
  "preparation",
  "glyph",
  "chant",
  "echo",
  "weapon-spell",
  "nature-ritual",
  "binding-ritual",
  "ward",
  "well",
  "item-spell",
  "trap",
  "pet-attack",
  "form",
  "skill",
];

/**
 * Zojun's Shot, or Point Blank Shot, whose text is the same (#1539):
 * "Shoot an arrow that has half the normal range, but strikes for
 * +10...40 damage": +34.
 */
function zojunsShot(id: string, name: string, gwId: number): Skill {
  return {
    id,
    name,
    gwId,
    type: "attack",
    elite: false,
    profession: "ranger",
    attributeId: "ranger.expertise",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0,
    rechargeSeconds: 3,
    range: RANGE_LONG / 2,
    target: "single-enemy",
    attack: {
      weapon: "bow",
      weaponDamage: 1,
      bonusDamage: { scaling: { attributeId: "ranger.expertise", atZero: 10, atTwelve: 34 } },
      conditionalBonus: undefined,
      strikes: 1,
      unblockable: false,
      chain: undefined,
      criticalWhen: undefined,
      damageType: undefined,
      armorPenetration: 0,
      flightSpeed: undefined,
      onCritical: [],
      onFailedToHit: [],
      onBlocked: [],
    },
    effects: [],
  };
}

export const RANGER_SKILLS: readonly Skill[] = [
  {
    id: "ranger.barrage",
    name: "Barrage",
    gwId: 395,
    type: "attack",
    elite: true,
    profession: "ranger",
    attributeId: "ranger.marksmanship",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0,
    rechargeSeconds: 1,
    range: RANGE_LONG,
    target: "single-enemy",
    // The volley: an arrow at each of up to six foes adjacent to the
    // target, each a blow of the bow plus the bonus.
    area: {
      radius: AREA_ADJACENT,
      origin: "target",
      affects: "enemies",
      maxTargets: 6,
      includesCaster: false,
    },
    attack: {
      weapon: "bow",
      weaponDamage: 1,
      bonusDamage: { scaling: { attributeId: "ranger.marksmanship", atZero: 5, atTwelve: 17 } },
      conditionalBonus: undefined,
      strikes: 1,
      unblockable: false,
      chain: undefined,
      criticalWhen: undefined,
      damageType: undefined,
      armorPenetration: 0,
      flightSpeed: undefined,
      onCritical: [],
      onFailedToHit: [],
      onBlocked: [],
      // "All your preparations are removed", before the arrows fly (#1629).
      removesPreparations: true,
    },
    effects: [],
  },
  {
    id: "ranger.broad-head-arrow",
    name: "Broad Head Arrow",
    gwId: 1198,
    type: "attack",
    elite: true,
    profession: "ranger",
    attributeId: "ranger.marksmanship",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 0,
    rechargeSeconds: 10,
    range: RANGE_LONG,
    target: "single-enemy",
    attack: {
      weapon: "bow",
      weaponDamage: 1,
      bonusDamage: undefined,
      conditionalBonus: undefined,
      strikes: 1,
      unblockable: false,
      chain: undefined,
      criticalWhen: undefined,
      damageType: undefined,
      armorPenetration: 0,
      flightSpeed: undefined,
      onCritical: [],
      onFailedToHit: [],
      onBlocked: [],
    },
    // The real elite: Daze the target. Applying Dazed interrupts a spell
    // by itself (#546), so it still shuts a caster down, a spell-caster
    // only. It lands with the arrow (#416). (The real arrow also flies
    // slower; per-skill arrow speeds are not modelled.)
    effects: [
      {
        kind: "apply-status",
        statusId: "dazed",
        durationSeconds: {
          scaling: { attributeId: "ranger.marksmanship", atZero: 5, atTwelve: 17 },
        },
      },
    ],
  },
  {
    id: "ranger.troll-unguent",
    name: "Troll Unguent",
    gwId: 446,
    type: "skill",
    elite: false,
    profession: "ranger",
    attributeId: "ranger.wilderness-survival",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 3,
    rechargeSeconds: 10,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // Strong self-regeneration behind a long 3s cast — the canonical
    // "interrupt me" target, which is exactly why it pairs well with the
    // interrupt skills above in a test and in play.
    effects: [{ kind: "apply-status", statusId: "regeneration", durationSeconds: { flat: 13 } }],
  },
  {
    id: "ranger.punishing-shot",
    name: "Punishing Shot",
    gwId: 409,
    type: "attack",
    elite: true,
    profession: "ranger",
    attributeId: "ranger.marksmanship",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 0.5,
    rechargeSeconds: 5,
    range: RANGE_LONG,
    target: "single-enemy",
    attack: {
      weapon: "bow",
      weaponDamage: 1,
      bonusDamage: { scaling: { attributeId: "ranger.marksmanship", atZero: 10, atTwelve: 18 } },
      conditionalBonus: undefined,
      strikes: 1,
      unblockable: false,
      chain: undefined,
      criticalWhen: undefined,
      damageType: undefined,
      armorPenetration: 0,
      flightSpeed: undefined,
      onCritical: [],
      onFailedToHit: [],
      onBlocked: [],
    },
    // "...and your target is interrupted": when the arrow lands, so a miss
    // interrupts nothing.
    effects: [{ kind: "interrupt" }],
  },
  {
    id: "ranger.pin-down",
    name: "Pin Down",
    gwId: 392,
    type: "attack",
    elite: false,
    profession: "ranger",
    attributeId: "ranger.marksmanship",
    cost: { kind: "energy", amount: 15 },
    activationSeconds: 0,
    rechargeSeconds: 8,
    range: RANGE_LONG,
    target: "single-enemy",
    attack: {
      weapon: "bow",
      weaponDamage: 1,
      bonusDamage: undefined,
      conditionalBonus: undefined,
      strikes: 1,
      unblockable: false,
      chain: undefined,
      criticalWhen: undefined,
      damageType: undefined,
      armorPenetration: 0,
      flightSpeed: undefined,
      onCritical: [],
      onFailedToHit: [],
      onBlocked: [],
    },
    // "If Pin Down hits, your target is crippled for 3...13...15 seconds":
    // 13 s, its rank-12 value, when the arrow lands.
    effects: [
      {
        kind: "apply-status",
        statusId: "crippled",
        durationSeconds: {
          scaling: { attributeId: "ranger.marksmanship", atZero: 3, atTwelve: 12.6 },
        },
      },
    ],
  },
  {
    id: "ranger.hunters-shot",
    name: "Hunter's Shot",
    gwId: 391,
    type: "attack",
    elite: false,
    profession: "ranger",
    attributeId: "ranger.marksmanship",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 1,
    rechargeSeconds: 10,
    range: RANGE_LONG,
    target: "single-enemy",
    attack: {
      weapon: "bow",
      weaponDamage: 1,
      bonusDamage: undefined,
      conditionalBonus: undefined,
      strikes: 1,
      unblockable: false,
      chain: undefined,
      criticalWhen: undefined,
      damageType: undefined,
      armorPenetration: 0,
      flightSpeed: undefined,
      onCritical: [],
      onFailedToHit: [],
      onBlocked: [],
    },
    // "If Hunter's Shot hits, your target begins Bleeding for 3...21...25
    // seconds": 21 s, its rank-12 value, when the arrow lands.
    effects: [
      {
        kind: "apply-status",
        statusId: "bleeding",
        durationSeconds: {
          scaling: { attributeId: "ranger.marksmanship", atZero: 3, atTwelve: 20.6 },
        },
      },
    ],
  },
  {
    id: "ranger.crippling-shot",
    name: "Crippling Shot",
    gwId: 393,
    type: "attack",
    elite: true,
    profession: "ranger",
    attributeId: "ranger.marksmanship",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 0,
    // The corpus's 2 s (PvP 3450); its 2010 "twice as fast" arrow is
    // gone, so it flies at the bow's speed.
    rechargeSeconds: 2,
    range: RANGE_LONG,
    target: "single-enemy",
    // "This attack cannot be blocked", as Wild Throw.
    attack: {
      weapon: "bow",
      weaponDamage: 1,
      bonusDamage: undefined,
      conditionalBonus: undefined,
      strikes: 1,
      unblockable: true,
      chain: undefined,
      criticalWhen: undefined,
      damageType: undefined,
      armorPenetration: 0,
      flightSpeed: undefined,
      onCritical: [],
      onFailedToHit: [],
      onBlocked: [],
    },
    // "Inflicts Crippled condition (4...14 seconds)" (corpus, PvP 3450),
    // when the arrow lands.
    effects: [
      {
        kind: "apply-status",
        statusId: "crippled",
        durationSeconds: {
          scaling: { attributeId: "ranger.marksmanship", atZero: 4, atTwelve: 12 },
        },
      },
    ],
  },
  {
    id: "ranger.debilitating-shot",
    name: "Debilitating Shot",
    gwId: 406,
    type: "attack",
    elite: false,
    profession: "ranger",
    attributeId: "ranger.marksmanship",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 0,
    rechargeSeconds: 10,
    range: RANGE_LONG,
    target: "single-enemy",
    attack: {
      weapon: "bow",
      weaponDamage: 1,
      bonusDamage: undefined,
      conditionalBonus: undefined,
      strikes: 1,
      unblockable: false,
      chain: undefined,
      criticalWhen: undefined,
      damageType: undefined,
      armorPenetration: 0,
      flightSpeed: undefined,
      onCritical: [],
      onFailedToHit: [],
      onBlocked: [],
    },
    // "If Debilitating Shot hits, your target loses 1...8...10 energy."
    effects: [
      {
        kind: "energy-loss",
        amount: { scaling: { attributeId: "ranger.marksmanship", atZero: 1, atTwelve: 8.2 } },
      },
    ],
  },
  {
    id: "ranger.burning-arrow",
    name: "Burning Arrow",
    gwId: 1466,
    type: "attack",
    elite: true,
    profession: "ranger",
    attributeId: "ranger.marksmanship",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 0,
    rechargeSeconds: 5,
    range: RANGE_LONG,
    target: "single-enemy",
    // "If this attack hits, you strike for +10...26...30 damage..."
    attack: {
      weapon: "bow",
      weaponDamage: 1,
      bonusDamage: { scaling: { attributeId: "ranger.marksmanship", atZero: 10, atTwelve: 26 } },
      conditionalBonus: undefined,
      strikes: 1,
      unblockable: false,
      chain: undefined,
      criticalWhen: undefined,
      damageType: undefined,
      armorPenetration: 0,
      flightSpeed: undefined,
      onCritical: [],
      onFailedToHit: [],
      onBlocked: [],
    },
    // "Inflicts Burning condition (2...8 seconds)".
    effects: [
      {
        kind: "apply-status",
        statusId: "burning",
        durationSeconds: {
          scaling: { attributeId: "ranger.marksmanship", atZero: 2, atTwelve: 6.8 },
        },
      },
    ],
  },
  {
    id: "ranger.throw-dirt",
    name: "Throw Dirt",
    gwId: 424,
    type: "skill",
    elite: false,
    profession: "ranger",
    attributeId: "ranger.expertise",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 1,
    rechargeSeconds: 30,
    // "Target touched foe": the foe must be at hand.
    touch: true,
    range: RANGE_MELEE,
    target: "single-enemy",
    // "...and foes adjacent to your target".
    area: {
      radius: AREA_ADJACENT,
      origin: "target",
      affects: "enemies",
      maxTargets: undefined,
      includesCaster: false,
    },
    attack: undefined,
    // "...become blinded for 3...13...15 seconds": 13 s, its rank-12 value.
    effects: [
      {
        kind: "apply-status",
        statusId: "blind",
        durationSeconds: {
          scaling: { attributeId: "ranger.expertise", atZero: 3, atTwelve: 12.6 },
        },
      },
    ],
  },
  {
    id: "ranger.natural-stride",
    name: "Natural Stride",
    gwId: 1727,
    type: "stance",
    elite: false,
    profession: "ranger",
    attributeId: "ranger.wilderness-survival",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0,
    rechargeSeconds: 12,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "For 1...7...8 seconds, you run 33% faster and have a 50% chance to
    // block incoming attacks": 7 s, its rank-12 value.
    effects: [
      {
        kind: "apply-status",
        statusId: "natural-stride",
        durationSeconds: {
          scaling: { attributeId: "ranger.wilderness-survival", atZero: 1, atTwelve: 6.6 },
        },
      },
    ],
  },
  {
    id: "ranger.lightning-reflexes",
    name: "Lightning Reflexes",
    gwId: 453,
    type: "stance",
    elite: false,
    profession: "ranger",
    attributeId: "ranger.expertise",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 0,
    // PvP: 45 s; the PvE copy recharges in 30.
    rechargeSeconds: 45,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "For 5...10...11 seconds, you have a 75% chance to block melee and
    // projectile attacks, and you attack 33% faster": 10 s, its rank-12
    // value.
    effects: [
      {
        kind: "apply-status",
        statusId: "lightning-reflexes",
        durationSeconds: { scaling: { attributeId: "ranger.expertise", atZero: 5, atTwelve: 9.8 } },
      },
    ],
  },
  {
    id: "ranger.escape",
    name: "Escape",
    gwId: 448,
    type: "stance",
    elite: true,
    profession: "ranger",
    attributeId: "ranger.expertise",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0,
    rechargeSeconds: 12,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "For 1...7...8 seconds, you move 33% faster and have a 75% chance to
    // block attacks. Escape ends if you make a melee attack" (PvP): 7 s,
    // its rank-12 value.
    effects: [
      {
        kind: "apply-status",
        statusId: "escape",
        durationSeconds: { scaling: { attributeId: "ranger.expertise", atZero: 1, atTwelve: 6.6 } },
      },
    ],
  },

  /* ---------------------------------------------------------------------- */
  /* Preparations (#525): ride your attacks, one at a time                  */
  /* ---------------------------------------------------------------------- */

  {
    id: "ranger.apply-poison",
    name: "Apply Poison",
    gwId: 435,
    type: "preparation",
    elite: false,
    profession: "ranger",
    attributeId: "ranger.wilderness-survival",
    cost: { kind: "energy", amount: 15 },
    activationSeconds: 2,
    // GW1 Aftercast delay: a Prophecies or Core preparation has none.
    aftercast: false,
    rechargeSeconds: 12,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "For 24 seconds, enemies struck by your physical attacks become
    // poisoned for 3...13...15 seconds": the poison is the status's
    // `onAttackHit`.
    effects: [{ kind: "apply-status", statusId: "apply-poison", durationSeconds: { flat: 24 } }],
  },
  {
    id: "ranger.savage-shot",
    name: "Savage Shot",
    gwId: 426,
    type: "attack",
    elite: false,
    profession: "ranger",
    attributeId: "ranger.marksmanship",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 0.5,
    rechargeSeconds: 5,
    range: RANGE_LONG,
    target: "single-enemy",
    // "If Savage Shot hits, your target's action is interrupted. If that
    // action was a spell, you strike for 13...25...28 damage." The bonus
    // is read as the arrow lands, before its interrupt cuts the spell.
    attack: {
      weapon: "bow",
      weaponDamage: 1,
      bonusDamage: undefined,
      conditionalBonus: {
        condition: { kind: "target-casting", spell: true },
        amount: { scaling: { attributeId: "ranger.marksmanship", atZero: 13, atTwelve: 25 } },
      },
      strikes: 1,
      unblockable: false,
      chain: undefined,
      criticalWhen: undefined,
      damageType: undefined,
      armorPenetration: 0,
      flightSpeed: undefined,
      onCritical: [],
      onFailedToHit: [],
      onBlocked: [],
    },
    effects: [{ kind: "interrupt" }],
  },
  {
    id: "ranger.concussion-shot",
    name: "Concussion Shot",
    gwId: 408,
    type: "attack",
    elite: false,
    profession: "ranger",
    attributeId: "ranger.marksmanship",
    cost: { kind: "energy", amount: 25 },
    activationSeconds: 0.5,
    rechargeSeconds: 5,
    range: RANGE_LONG,
    target: "single-enemy",
    // "This attack deals only 1...13...16 damage": Distracting Shot's
    // shape, the arrow's own roll counts for nothing (ADR-0029, #760).
    attack: {
      weapon: "bow",
      weaponDamage: 0,
      bonusDamage: { scaling: { attributeId: "ranger.marksmanship", atZero: 1, atTwelve: 13 } },
      conditionalBonus: undefined,
      strikes: 1,
      unblockable: false,
      chain: undefined,
      criticalWhen: undefined,
      damageType: undefined,
      armorPenetration: 0,
      flightSpeed: undefined,
      onCritical: [],
      onFailedToHit: [],
      onBlocked: [],
    },
    // "If Concussion Shot hits while target foe is casting a spell, the
    // spell is interrupted and your target is dazed for 5...17...20
    // seconds": 17 s. A chant is not a spell. On a foe already Dazed the
    // arrow's own hit cuts the spell (#817); the daze still refreshes.
    effects: [
      { kind: "interrupt", only: "spell" },
      {
        kind: "if",
        condition: { kind: "interrupted-spell" },
        effects: [
          {
            kind: "apply-status",
            statusId: "dazed",
            durationSeconds: {
              scaling: { attributeId: "ranger.marksmanship", atZero: 5, atTwelve: 17 },
            },
          },
        ],
      },
    ],
  },
  {
    id: "ranger.distracting-shot",
    name: "Distracting Shot",
    gwId: 399,
    type: "attack",
    elite: false,
    profession: "ranger",
    attributeId: "ranger.expertise",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0.5,
    rechargeSeconds: 10,
    range: RANGE_LONG,
    target: "single-enemy",
    // "If Distracting Shot hits, it interrupts target foe's action but
    // deals only 1...13...16 damage": the arrow's own roll counts for
    // nothing, and the bonus it deals ignores armor (ADR-0029, #760).
    attack: {
      weapon: "bow",
      weaponDamage: 0,
      bonusDamage: { scaling: { attributeId: "ranger.expertise", atZero: 1, atTwelve: 13 } },
      conditionalBonus: undefined,
      strikes: 1,
      unblockable: false,
      chain: undefined,
      criticalWhen: undefined,
      damageType: undefined,
      armorPenetration: 0,
      flightSpeed: undefined,
      onCritical: [],
      onFailedToHit: [],
      onBlocked: [],
    },
    // "If the interrupted action was a skill, that skill is disabled for
    // an additional 20 seconds."
    effects: [
      { kind: "interrupt" },
      { kind: "disable-skill", which: "interrupted", seconds: { flat: 20 } },
    ],
  },

  /* ---------------------------------------------------------------------- */
  /* Pets (#1046)                                                           */
  /* ---------------------------------------------------------------------- */
  {
    id: "ranger.charm-animal",
    name: "Charm Animal",
    gwId: 411,
    type: "skill",
    elite: false,
    profession: "ranger",
    attributeId: "ranger.beast-mastery",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 10,
    rechargeSeconds: 0,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "Once charmed, your animal companion will travel with you whenever
    // you have Charm Animal equipped." No match has an animal to charm:
    // on the bar, it brings the wolf, and it is never cast.
    companion: WOLF,
    effects: [],
  },
  {
    id: "ranger.comfort-animal",
    name: "Comfort Animal",
    gwId: 436,
    type: "skill",
    elite: false,
    profession: "ranger",
    attributeId: "ranger.beast-mastery",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 1,
    rechargeSeconds: 1,
    range: RANGE_SPELL,
    target: "companion",
    attack: undefined,
    // The PvP version (3045): "Your pet gains 40...120 Health. Resurrects
    // your pet (10...58% Health)": 104 and 48.4% at rank 12. The heal
    // skips the dead and the resurrection the living, so one cast is
    // never both.
    effects: [
      {
        kind: "heal",
        received: "heal",
        amount: {
          scaling: { attributeId: "ranger.beast-mastery", atZero: 40, atTwelve: 104 },
        },
      },
      {
        kind: "resurrect",
        health: {
          kind: "percent",
          percent: {
            scaling: { attributeId: "ranger.beast-mastery", atZero: 10, atTwelve: 48.4 },
          },
        },
        energyPercent: { flat: 0 },
        perPartyMemberWithin: undefined,
        at: "corpse",
      },
    ],
  },

  /* ---------------------------------------------------------------------- */
  /* Pet attacks (#1046)                                                    */
  /* ---------------------------------------------------------------------- */
  {
    id: "ranger.brutal-strike",
    name: "Brutal Strike",
    gwId: 444,
    type: "pet-attack",
    elite: false,
    profession: "ranger",
    attributeId: "ranger.beast-mastery",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 0,
    rechargeSeconds: 5,
    range: AREA_EARSHOT,
    target: "companion",
    attack: undefined,
    // "Your animal companion attempts a brutal strike that deals
    // +5...29...35 damage. If that attack strikes a foe whose health is
    // below 50%, that foe takes an additional +5...29...35 damage."
    petAttack: {
      weaponDamage: 1,
      bonusDamage: { scaling: { attributeId: "ranger.beast-mastery", atZero: 5, atTwelve: 29 } },
      conditionalBonus: {
        condition: { kind: "target-health-below", fraction: 0.5 },
        amount: { scaling: { attributeId: "ranger.beast-mastery", atZero: 5, atTwelve: 29 } },
      },
      strikes: 1,
      unblockable: false,
      chain: undefined,
      criticalWhen: undefined,
      damageType: undefined,
      armorPenetration: 0,
      flightSpeed: undefined,
      onCritical: [],
      onFailedToHit: [],
      onBlocked: [],
    },
    effects: [],
  },
  {
    id: "ranger.maiming-strike",
    name: "Maiming Strike",
    gwId: 438,
    type: "pet-attack",
    elite: false,
    profession: "ranger",
    attributeId: "ranger.beast-mastery",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 0,
    rechargeSeconds: 5,
    range: AREA_EARSHOT,
    target: "companion",
    attack: undefined,
    // "Your animal companion attempts a maiming strike that deals
    // +5...17...20 damage."
    petAttack: {
      weaponDamage: 1,
      bonusDamage: { scaling: { attributeId: "ranger.beast-mastery", atZero: 5, atTwelve: 17 } },
      conditionalBonus: undefined,
      strikes: 1,
      unblockable: false,
      chain: undefined,
      criticalWhen: undefined,
      damageType: undefined,
      armorPenetration: 0,
      flightSpeed: undefined,
      onCritical: [],
      onFailedToHit: [],
      onBlocked: [],
    },
    // "If that attack hits, that foe becomes Crippled for 3...13...15
    // seconds": 13 s, its rank-12 value, as Pin Down's.
    effects: [
      {
        kind: "apply-status",
        statusId: "crippled",
        durationSeconds: {
          scaling: { attributeId: "ranger.beast-mastery", atZero: 3, atTwelve: 12.6 },
        },
      },
    ],
  },
  {
    id: "ranger.disrupting-lunge",
    name: "Disrupting Lunge",
    gwId: 445,
    type: "pet-attack",
    elite: false,
    profession: "ranger",
    attributeId: "ranger.beast-mastery",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0,
    rechargeSeconds: 10,
    range: AREA_EARSHOT,
    target: "companion",
    attack: undefined,
    // "Your animal companion attempts a disrupting lunge that deals
    // +1...10...12 damage."
    petAttack: {
      weaponDamage: 1,
      bonusDamage: { scaling: { attributeId: "ranger.beast-mastery", atZero: 1, atTwelve: 9.8 } },
      conditionalBonus: undefined,
      strikes: 1,
      unblockable: false,
      chain: undefined,
      criticalWhen: undefined,
      damageType: undefined,
      armorPenetration: 0,
      flightSpeed: undefined,
      onCritical: [],
      onFailedToHit: [],
      onBlocked: [],
    },
    // "If that attack strikes a foe using a skill, that skill is
    // interrupted and is disabled for an additional 20 seconds", as
    // Distracting Shot's.
    effects: [
      { kind: "interrupt", only: "skill" },
      { kind: "disable-skill", which: "interrupted", seconds: { flat: 20 } },
    ],
  },

  /* ---------------------------------------------------------------------- */
  /* Pet calls and bonds (#1108)                                            */
  /* ---------------------------------------------------------------------- */
  {
    id: "ranger.call-of-haste",
    name: "Call of Haste",
    gwId: 415,
    type: "shout",
    elite: false,
    profession: "ranger",
    attributeId: "ranger.beast-mastery",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 0,
    rechargeSeconds: 25,
    range: PET_REACH,
    target: "living-companion",
    attack: undefined,
    // The PvP version: "For 30 seconds, your animal companion has a 25%
    // faster attack speed and moves 25% faster."
    effects: [{ kind: "apply-status", statusId: "call-of-haste", durationSeconds: { flat: 30 } }],
  },
  {
    id: "ranger.call-of-protection",
    name: "Call of Protection",
    gwId: 412,
    type: "shout",
    elite: false,
    profession: "ranger",
    attributeId: "ranger.beast-mastery",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0,
    rechargeSeconds: 90,
    range: PET_REACH,
    target: "living-companion",
    attack: undefined,
    // "For 120 seconds, your animal companion has a 5...17...20 base
    // damage reduction."
    effects: [
      { kind: "apply-status", statusId: "call-of-protection", durationSeconds: { flat: 120 } },
    ],
  },
  {
    id: "ranger.symbiotic-bond",
    name: "Symbiotic Bond",
    gwId: 423,
    type: "shout",
    elite: false,
    profession: "ranger",
    attributeId: "ranger.beast-mastery",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 0,
    rechargeSeconds: 55,
    range: PET_REACH,
    target: "living-companion",
    attack: undefined,
    // "For 120...264...300 seconds, your animal companion gains
    // +1...3...3 health regeneration, and half of any physical damage
    // dealt to your animal companion is redirected to you."
    effects: [
      {
        kind: "apply-status",
        statusId: "symbiotic-bond",
        durationSeconds: {
          scaling: { attributeId: "ranger.beast-mastery", atZero: 120, atTwelve: 264 },
        },
      },
    ],
  },
  {
    id: "ranger.revive-animal",
    name: "Revive Animal",
    gwId: 422,
    type: "skill",
    elite: false,
    profession: "ranger",
    attributeId: "ranger.beast-mastery",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0.25,
    rechargeSeconds: 5,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "Resurrect all nearby allied animal companions. They come back to
    // life with 10...77...94% Health."
    effects: [
      {
        kind: "resurrect-companions",
        radius: AREA_NEARBY,
        healthPercent: {
          scaling: { attributeId: "ranger.beast-mastery", atZero: 10, atTwelve: 77.2 },
        },
      },
    ],
  },

  /* ---------------------------------------------------------------------- */
  /* Spirits (#1064)                                                        */
  /* ---------------------------------------------------------------------- */
  {
    id: "ranger.winnowing",
    name: "Winnowing",
    gwId: 463,
    type: "nature-ritual",
    elite: false,
    profession: "ranger",
    attributeId: "ranger.wilderness-survival",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 2,
    rechargeSeconds: 60,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "Create a level 1...8...10 Spirit. Non-spirit creatures within range
    // take 4 additional damage whenever they take physical damage. This
    // Spirit dies after 30...198...240 seconds." A level-8 spirit: 20 Health
    // and 2 + 6 armor per level.
    effects: [
      {
        kind: "summon",
        count: 1,
        creature: {
          kind: "spirit",
          look: "nature-spirit",
          name: "Winnowing",
          ...spiritBody("ranger.wilderness-survival", [1, 10]),
          attack: undefined,
          durationSeconds: {
            scaling: { attributeId: "ranger.wilderness-survival", atZero: 30, atTwelve: 198 },
          },
          behaviour: { kind: "idle" },
          aura: { statusId: "winnowing", affects: "all", radius: RANGE_NATURE_RITUAL },
          replacedBy: undefined,
          leavesCorpses: undefined,
          onePerOwner: false,
          onDeath: "vanish",
          ownerDisableOnDeath: undefined,
          deathBurst: undefined,
          onDeathInRange: undefined,
        },
      },
    ],
  },
  {
    id: "ranger.barbed-trap",
    name: "Barbed Trap",
    gwId: 458,
    type: "trap",
    elite: false,
    profession: "ranger",
    attributeId: "ranger.wilderness-survival",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 2,
    rechargeSeconds: 20,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // PvP: "When Barbed Trap is triggered, all nearby foes are struck for
    // 7...20...23 piercing damage, become Crippled, and begin Bleeding for
    // 3...21...25 seconds. Barbed Trap ends after 90 seconds" (#1105): the
    // conditions last 21 s, their rank-12 value.
    effects: [
      {
        kind: "create-ground-effect",
        anchor: "caster",
        durationSeconds: { flat: 90 },
        act: {
          kind: "trap",
          trap: {
            triggerRadius: AREA_ADJACENT,
            springsAtEnd: false,
            spring: {
              count: 1,
              everySeconds: 1,
              delaySeconds: 0,
              area: {
                radius: AREA_NEARBY,
                origin: "caster",
                affects: "enemies",
                maxTargets: undefined,
                includesCaster: false,
              },
              effects: [
                {
                  kind: "damage",
                  amount: {
                    scaling: {
                      attributeId: "ranger.wilderness-survival",
                      atZero: 7,
                      atTwelve: 19.8,
                    },
                  },
                  type: "piercing",
                  armorPenetration: 0,
                },
                {
                  kind: "apply-status",
                  statusId: "crippled",
                  durationSeconds: {
                    scaling: {
                      attributeId: "ranger.wilderness-survival",
                      atZero: 3,
                      atTwelve: 20.6,
                    },
                  },
                },
                {
                  kind: "apply-status",
                  statusId: "bleeding",
                  durationSeconds: {
                    scaling: {
                      attributeId: "ranger.wilderness-survival",
                      atZero: 3,
                      atTwelve: 20.6,
                    },
                  },
                },
              ],
            },
          },
        },
      },
    ],
  },
  {
    id: "ranger.flame-trap",
    name: "Flame Trap",
    gwId: 459,
    type: "trap",
    elite: false,
    profession: "ranger",
    attributeId: "ranger.wilderness-survival",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 2,
    rechargeSeconds: 20,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "When Flame Trap is triggered, every second (for 3 seconds total),
    // all nearby foes are struck for 5...17...20 fire damage and set on
    // fire for 1...3...3 seconds. Flame Trap automatically triggers after
    // 90 seconds" (#1113): Burning lasts 3 s, its rank-12 value.
    effects: [
      {
        kind: "create-ground-effect",
        anchor: "caster",
        durationSeconds: { flat: 90 },
        act: {
          kind: "trap",
          trap: {
            triggerRadius: AREA_ADJACENT,
            springsAtEnd: true,
            spring: {
              count: 3,
              everySeconds: 1,
              delaySeconds: 0,
              area: {
                radius: AREA_NEARBY,
                origin: "caster",
                affects: "enemies",
                maxTargets: undefined,
                includesCaster: false,
              },
              effects: [
                {
                  kind: "damage",
                  amount: {
                    scaling: { attributeId: "ranger.wilderness-survival", atZero: 5, atTwelve: 17 },
                  },
                  type: "fire",
                  armorPenetration: 0,
                },
                {
                  kind: "apply-status",
                  statusId: "burning",
                  durationSeconds: {
                    scaling: {
                      attributeId: "ranger.wilderness-survival",
                      atZero: 1,
                      atTwelve: 2.6,
                    },
                  },
                },
              ],
            },
          },
        },
      },
    ],
  },
  // Ranger staples (#1539).
  {
    id: "ranger.dual-shot",
    name: "Dual Shot",
    gwId: 396,
    type: "attack",
    elite: false,
    profession: "ranger",
    attributeId: undefined,
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 0,
    rechargeSeconds: 10,
    range: RANGE_LONG,
    target: "single-enemy",
    // "Shoot two arrows simultaneously at target foe. These arrows deal
    // 25% less damage": one flight, two blows as it lands, each rolling
    // its own blind, block and crit.
    attack: {
      weapon: "bow",
      weaponDamage: 0.75,
      bonusDamage: undefined,
      conditionalBonus: undefined,
      strikes: 2,
      unblockable: false,
      chain: undefined,
      criticalWhen: undefined,
      damageType: undefined,
      armorPenetration: 0,
      flightSpeed: undefined,
      onCritical: [],
      onFailedToHit: [],
      onBlocked: [],
    },
    effects: [],
  },
  {
    id: "ranger.melandrus-shot",
    name: "Melandru's Shot",
    gwId: 853,
    type: "attack",
    elite: true,
    profession: "ranger",
    attributeId: "ranger.marksmanship",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 1,
    rechargeSeconds: 12,
    range: RANGE_LONG,
    target: "single-enemy",
    // "If it hits a foe that is moving or knocked down, that foe takes
    // +10...25 damage" (PvP): +22, read as the arrow lands.
    attack: {
      weapon: "bow",
      weaponDamage: 1,
      bonusDamage: undefined,
      conditionalBonus: {
        condition: MOVING_OR_KNOCKED_DOWN,
        amount: { scaling: { attributeId: "ranger.marksmanship", atZero: 10, atTwelve: 22 } },
      },
      strikes: 1,
      unblockable: false,
      chain: undefined,
      criticalWhen: undefined,
      damageType: undefined,
      armorPenetration: 0,
      flightSpeed: undefined,
      onCritical: [],
      onFailedToHit: [],
      onBlocked: [],
    },
    // "If Melandru's Shot hits, your target begins Bleeding for 5...25
    // seconds ... and is Crippled for 5...15 seconds": 21 s, and 13 s on a
    // foe moving or knocked down.
    effects: [
      {
        kind: "apply-status",
        statusId: "bleeding",
        durationSeconds: {
          scaling: { attributeId: "ranger.marksmanship", atZero: 5, atTwelve: 21 },
        },
      },
      {
        kind: "if",
        condition: MOVING_OR_KNOCKED_DOWN,
        effects: [
          {
            kind: "apply-status",
            statusId: "crippled",
            durationSeconds: {
              scaling: { attributeId: "ranger.marksmanship", atZero: 5, atTwelve: 13 },
            },
          },
        ],
      },
    ],
  },
  zojunsShot("ranger.zojuns-shot", "Zojun's Shot", 1192),
  zojunsShot("ranger.point-blank-shot", "Point Blank Shot", 407),
  {
    id: "ranger.whirling-defense",
    name: "Whirling Defense",
    gwId: 450,
    type: "stance",
    elite: false,
    profession: "ranger",
    attributeId: "ranger.expertise",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 0,
    rechargeSeconds: 60,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "For 8...20 seconds, you have 75% chance to block attacks": 18 s,
    // its rank-12 value; the damage a blocked projectile spreads is the
    // status's.
    effects: [
      {
        kind: "apply-status",
        statusId: "whirling-defense",
        durationSeconds: {
          scaling: { attributeId: "ranger.expertise", atZero: 8, atTwelve: 17.6 },
        },
      },
    ],
  },
  {
    id: "ranger.serpents-quickness",
    name: "Serpent's Quickness",
    gwId: 456,
    type: "stance",
    elite: false,
    profession: "ranger",
    attributeId: "ranger.wilderness-survival",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0,
    rechargeSeconds: 45,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "For 15...30 seconds, recharge times for your skills are reduced by
    // 33%": 27 s, its rank-12 value.
    effects: [
      {
        kind: "apply-status",
        statusId: "serpents-quickness",
        durationSeconds: {
          scaling: { attributeId: "ranger.wilderness-survival", atZero: 15, atTwelve: 27 },
        },
      },
    ],
  },
  {
    id: "ranger.dodge",
    name: "Dodge",
    gwId: 425,
    type: "stance",
    elite: false,
    profession: "ranger",
    attributeId: "ranger.expertise",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0,
    rechargeSeconds: 30,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "For 5...11 seconds, you move 33% faster and have a 27...75% chance
    // to block incoming projectiles": 10 s, its rank-12 value.
    effects: [
      {
        kind: "apply-status",
        statusId: "dodge",
        durationSeconds: { scaling: { attributeId: "ranger.expertise", atZero: 5, atTwelve: 9.8 } },
      },
    ],
  },
  // Infuriating Heat, with the Necromancer and Elementalist staples (#1540).
  {
    id: "ranger.infuriating-heat",
    name: "Infuriating Heat",
    gwId: 1730,
    type: "nature-ritual",
    elite: true,
    profession: "ranger",
    attributeId: "ranger.expertise",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 2,
    rechargeSeconds: 30,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // Infuriating Heat (PvP), 3466: "Create a level 1...10 spirit.
    // Non-spirit creatures within its range gain adrenaline 33...66% as
    // fast. This spirit dies after 30...120 seconds." A level-8 spirit, as
    // Winnowing's: 20 Health and 2 + 6 armor per level.
    effects: [
      {
        kind: "summon",
        count: 1,
        creature: {
          kind: "spirit",
          look: "nature-spirit",
          name: "Infuriating Heat",
          ...spiritBody("ranger.expertise", [1, 10]),
          attack: undefined,
          durationSeconds: {
            scaling: { attributeId: "ranger.expertise", atZero: 30, atTwelve: 102 },
          },
          behaviour: { kind: "idle" },
          aura: { statusId: "infuriating-heat", affects: "all", radius: RANGE_NATURE_RITUAL },
          replacedBy: undefined,
          leavesCorpses: undefined,
          onePerOwner: false,
          onDeath: "vanish",
          ownerDisableOnDeath: undefined,
          deathBurst: undefined,
          onDeathInRange: undefined,
        },
      },
    ],
  },
  // Ranger staples 2 (#1629), each at its rank-12 value.
  {
    id: "ranger.power-shot",
    name: "Power Shot",
    gwId: 394,
    type: "attack",
    elite: false,
    profession: "ranger",
    attributeId: "ranger.marksmanship",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 0,
    rechargeSeconds: 3,
    range: RANGE_LONG,
    target: "single-enemy",
    attack: {
      weapon: "bow",
      weaponDamage: 1,
      bonusDamage: { scaling: { attributeId: "ranger.marksmanship", atZero: 25, atTwelve: 45 } },
      conditionalBonus: undefined,
      strikes: 1,
      unblockable: false,
      chain: undefined,
      criticalWhen: undefined,
      damageType: undefined,
      armorPenetration: 0,
      flightSpeed: undefined,
      onCritical: [],
      onFailedToHit: [],
      onBlocked: [],
    },
    // "If Power Shot hits, target foe takes 25...50 damage": +45.
    effects: [],
  },
  {
    id: "ranger.precision-shot",
    name: "Precision Shot",
    gwId: 400,
    type: "attack",
    elite: false,
    profession: "ranger",
    attributeId: "ranger.marksmanship",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 1,
    rechargeSeconds: 6,
    // "This action is easily interrupted": any blow that lands on the
    // Ranger in its 1 s activation interrupts it, as a trap's.
    easilyInterrupted: true,
    range: RANGE_LONG,
    target: "single-enemy",
    attack: {
      weapon: "bow",
      weaponDamage: 1,
      bonusDamage: { scaling: { attributeId: "ranger.marksmanship", atZero: 3, atTwelve: 8.6 } },
      conditionalBonus: undefined,
      strikes: 1,
      unblockable: true,
      chain: undefined,
      criticalWhen: undefined,
      damageType: undefined,
      armorPenetration: 0,
      flightSpeed: undefined,
      onCritical: [],
      onFailedToHit: [],
      onBlocked: [],
    },
    // "If Precision Shot hits, you strike for +3...10 damage. Precision
    // Shot cannot be blocked": +9.
    effects: [],
  },
  {
    id: "ranger.determined-shot",
    name: "Determined Shot",
    gwId: 402,
    type: "attack",
    elite: false,
    profession: "ranger",
    attributeId: "ranger.marksmanship",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0,
    rechargeSeconds: 10,
    range: RANGE_LONG,
    target: "single-enemy",
    attack: {
      weapon: "bow",
      weaponDamage: 1,
      bonusDamage: { scaling: { attributeId: "ranger.marksmanship", atZero: 5, atTwelve: 17 } },
      conditionalBonus: undefined,
      strikes: 1,
      unblockable: false,
      chain: undefined,
      criticalWhen: undefined,
      damageType: undefined,
      armorPenetration: 0,
      flightSpeed: undefined,
      onCritical: [],
      onFailedToHit: [{ kind: "recharge-others", which: "attack" }],
      onBlocked: [],
    },
    // "If Determined Shot hits, you strike for +5...20 damage. If Determined
    // Shot fails to hit, all of your attack skills are recharged": +17, and
    // a block, a blind miss or a dodge recharges the others.
    effects: [],
  },
  {
    id: "ranger.keen-arrow",
    name: "Keen Arrow",
    gwId: 1720,
    type: "attack",
    elite: false,
    profession: "ranger",
    attributeId: "ranger.marksmanship",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0,
    rechargeSeconds: 12,
    range: RANGE_LONG,
    target: "single-enemy",
    attack: {
      weapon: "bow",
      weaponDamage: 1,
      bonusDamage: { scaling: { attributeId: "ranger.marksmanship", atZero: 5, atTwelve: 13 } },
      conditionalBonus: undefined,
      strikes: 1,
      unblockable: false,
      chain: undefined,
      criticalWhen: undefined,
      damageType: undefined,
      armorPenetration: 0,
      flightSpeed: undefined,
      onCritical: [
        {
          kind: "damage",
          amount: { scaling: { attributeId: "ranger.marksmanship", atZero: 5, atTwelve: 25 } },
          type: "piercing",
          armorPenetration: 0,
        },
      ],
      onFailedToHit: [],
      onBlocked: [],
    },
    // PvP, 3147: "If this attack hits, you strike for +5...15 damage. If
    // you land a critical hit, you deal an additional +5...30 damage": +13,
    // and 25 piercing more on a critical.
    effects: [],
  },
  {
    id: "ranger.prepared-shot",
    name: "Prepared Shot",
    gwId: 1465,
    type: "attack",
    elite: true,
    profession: "ranger",
    attributeId: "ranger.marksmanship",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0,
    rechargeSeconds: 6,
    range: RANGE_LONG,
    target: "single-enemy",
    attack: {
      weapon: "bow",
      weaponDamage: 1,
      bonusDamage: { scaling: { attributeId: "ranger.marksmanship", atZero: 10, atTwelve: 22 } },
      conditionalBonus: undefined,
      strikes: 1,
      unblockable: false,
      chain: undefined,
      criticalWhen: undefined,
      damageType: undefined,
      armorPenetration: 0,
      flightSpeed: undefined,
      onCritical: [],
      onFailedToHit: [],
      onBlocked: [],
    },
    // "If this attack hits, you strike for +10...25 damage. If you are
    // under the effects of a preparation, you gain 1...9 Energy": +22 and
    // 7 energy, the preparation read when the arrow lands.
    effects: [
      {
        kind: "if",
        condition: { kind: "caster-has", category: "preparation" },
        effects: [
          {
            kind: "energy-gain",
            amount: { scaling: { attributeId: "ranger.marksmanship", atZero: 1, atTwelve: 7.4 } },
          },
        ],
      },
    ],
  },
  {
    id: "ranger.poison-arrow",
    name: "Poison Arrow",
    gwId: 404,
    type: "attack",
    elite: true,
    profession: "ranger",
    attributeId: "ranger.wilderness-survival",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0,
    rechargeSeconds: 1,
    range: RANGE_LONG,
    target: "single-enemy",
    attack: {
      weapon: "bow",
      weaponDamage: 1,
      bonusDamage: undefined,
      conditionalBonus: undefined,
      strikes: 1,
      unblockable: false,
      chain: undefined,
      criticalWhen: undefined,
      damageType: undefined,
      armorPenetration: 0,
      flightSpeed: undefined,
      onCritical: [],
      onFailedToHit: [],
      onBlocked: [],
    },
    // "If Poison Arrow hits, your target becomes Poisoned for 5...20
    // seconds": 17 s.
    effects: [
      {
        kind: "apply-status",
        statusId: "poison",
        durationSeconds: {
          scaling: { attributeId: "ranger.wilderness-survival", atZero: 5, atTwelve: 17 },
        },
      },
    ],
  },
  {
    id: "ranger.volley",
    name: "Volley",
    gwId: 2144,
    type: "attack",
    elite: false,
    profession: "ranger",
    attributeId: "ranger.marksmanship",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0,
    rechargeSeconds: 2,
    range: RANGE_LONG,
    target: "single-enemy",
    area: {
      radius: AREA_ADJACENT,
      origin: "target",
      affects: "enemies",
      maxTargets: 4,
      includesCaster: false,
    },
    attack: {
      weapon: "bow",
      weaponDamage: 1,
      bonusDamage: { scaling: { attributeId: "ranger.marksmanship", atZero: 1, atTwelve: 8.2 } },
      conditionalBonus: undefined,
      strikes: 1,
      unblockable: false,
      chain: undefined,
      criticalWhen: undefined,
      damageType: undefined,
      armorPenetration: 0,
      flightSpeed: undefined,
      onCritical: [],
      onFailedToHit: [],
      onBlocked: [],
      removesPreparations: true,
    },
    // "All your preparations are removed. Shoot arrows at target foe and
    // up to 3 foes adjacent to your target. These arrows strike for
    // +1...10 damage if they hit": +8, as Barrage's volley, four arrows.
    effects: [],
  },
  {
    id: "ranger.kindle-arrows",
    name: "Kindle Arrows",
    gwId: 433,
    type: "preparation",
    elite: false,
    profession: "ranger",
    attributeId: "ranger.wilderness-survival",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 2,
    // GW1 Aftercast delay: a Prophecies or Core preparation has none.
    aftercast: false,
    rechargeSeconds: 12,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "For 24 seconds, your arrows deal fire damage and hit for an
    // additional 3...24 fire damage": the status's.
    effects: [{ kind: "apply-status", statusId: "kindle-arrows", durationSeconds: { flat: 24 } }],
  },
  {
    id: "ranger.ignite-arrows",
    name: "Ignite Arrows",
    gwId: 431,
    type: "preparation",
    elite: false,
    profession: "ranger",
    attributeId: "ranger.wilderness-survival",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 2,
    // GW1 Aftercast delay: a Prophecies or Core preparation has none.
    aftercast: false,
    rechargeSeconds: 12,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "For 24 seconds, your arrows explode on contact, dealing 3...18 fire
    // damage to target and all adjacent foes": the status's.
    effects: [{ kind: "apply-status", statusId: "ignite-arrows", durationSeconds: { flat: 24 } }],
  },
  {
    id: "ranger.dust-trap",
    name: "Dust Trap",
    gwId: 457,
    type: "trap",
    elite: false,
    profession: "ranger",
    attributeId: "ranger.wilderness-survival",
    cost: { kind: "energy", amount: 25 },
    activationSeconds: 2,
    rechargeSeconds: 30,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "When Dust Trap is triggered, every second (for 5 seconds total), all
    // nearby foes are Blinded for 3...8 seconds and take 10...25 damage.
    // Dust Trap ends after 90 seconds": 7 s and 22, typeless, the corpus
    // naming none.
    effects: [
      {
        kind: "create-ground-effect",
        anchor: "caster",
        durationSeconds: { flat: 90 },
        act: {
          kind: "trap",
          trap: {
            triggerRadius: AREA_ADJACENT,
            springsAtEnd: true,
            spring: {
              count: 5,
              everySeconds: 1,
              delaySeconds: 0,
              area: {
                radius: AREA_NEARBY,
                origin: "caster",
                affects: "enemies",
                maxTargets: undefined,
                includesCaster: false,
              },
              effects: [
                {
                  kind: "apply-status",
                  statusId: "blind",
                  durationSeconds: {
                    scaling: { attributeId: "ranger.wilderness-survival", atZero: 3, atTwelve: 7 },
                  },
                },
                {
                  kind: "damage",
                  amount: {
                    scaling: {
                      attributeId: "ranger.wilderness-survival",
                      atZero: 10,
                      atTwelve: 22,
                    },
                  },
                  type: "typeless",
                  armorPenetration: 0,
                },
              ],
            },
          },
        },
      },
    ],
  },
  {
    id: "ranger.spike-trap",
    name: "Spike Trap",
    gwId: 461,
    type: "trap",
    elite: true,
    profession: "ranger",
    attributeId: "ranger.wilderness-survival",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 2,
    rechargeSeconds: 20,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "When Spike Trap is triggered, every second (for 2 seconds total), all
    // nearby foes are struck for 10...40 piercing damage, become Crippled
    // for 3...25 seconds, and are knocked down. Spike Trap ends after 90
    // seconds": 34 and 21 s, each spring knocking down again.
    effects: [
      {
        kind: "create-ground-effect",
        anchor: "caster",
        durationSeconds: { flat: 90 },
        act: {
          kind: "trap",
          trap: {
            triggerRadius: AREA_ADJACENT,
            springsAtEnd: true,
            spring: {
              count: 2,
              everySeconds: 1,
              delaySeconds: 0,
              area: {
                radius: AREA_NEARBY,
                origin: "caster",
                affects: "enemies",
                maxTargets: undefined,
                includesCaster: false,
              },
              effects: [
                {
                  kind: "damage",
                  amount: {
                    scaling: {
                      attributeId: "ranger.wilderness-survival",
                      atZero: 10,
                      atTwelve: 34,
                    },
                  },
                  type: "piercing",
                  armorPenetration: 0,
                },
                {
                  kind: "apply-status",
                  statusId: "crippled",
                  durationSeconds: {
                    scaling: {
                      attributeId: "ranger.wilderness-survival",
                      atZero: 3,
                      atTwelve: 20.6,
                    },
                  },
                },
                { kind: "knockdown", durationSeconds: KNOCKDOWN_SECONDS },
              ],
            },
          },
        },
      },
    ],
  },
  {
    id: "ranger.antidote-signet",
    name: "Antidote Signet",
    gwId: 427,
    type: "signet",
    elite: false,
    profession: "ranger",
    attributeId: undefined,
    cost: undefined,
    activationSeconds: 1,
    rechargeSeconds: 4,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "Cleanse yourself of Poison, Disease, Blindness, and one additional
    // condition": those three, then the newest other.
    effects: [
      { kind: "remove-status", category: "condition", count: 1, statusId: "poison" },
      { kind: "remove-status", category: "condition", count: 1, statusId: "disease" },
      { kind: "remove-status", category: "condition", count: 1, statusId: "blind" },
      { kind: "remove-status", category: "condition", count: 1 },
    ],
  },

  /* ---------------------------------------------------------------------- */
  /* Ranger staples 3 (#1676), at rank 12                                   */
  /* ---------------------------------------------------------------------- */
  {
    id: "ranger.called-shot",
    name: "Called Shot",
    gwId: 403,
    type: "attack",
    elite: false,
    profession: "ranger",
    attributeId: undefined,
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0,
    rechargeSeconds: 3,
    range: RANGE_LONG,
    target: "single-enemy",
    // "Shoot an arrow that moves 3 times faster and cannot be blocked."
    attack: {
      weapon: "bow",
      weaponDamage: 1,
      bonusDamage: undefined,
      conditionalBonus: undefined,
      strikes: 1,
      unblockable: true,
      chain: undefined,
      criticalWhen: undefined,
      damageType: undefined,
      armorPenetration: 0,
      flightSpeed: { multiplier: 3, when: undefined },
      onCritical: [],
      onFailedToHit: [],
      onBlocked: [],
    },
    effects: [],
  },
  {
    id: "ranger.arcing-shot",
    name: "Arcing Shot",
    gwId: 1467,
    type: "attack",
    elite: false,
    profession: "ranger",
    attributeId: "ranger.marksmanship",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0,
    rechargeSeconds: 3,
    range: RANGE_LONG,
    target: "single-enemy",
    // "If this arrow hits, it strikes for +10...35 damage. This arrow
    // cannot be blocked, but it moves 50% slower": +30.
    attack: {
      weapon: "bow",
      weaponDamage: 1,
      bonusDamage: { scaling: { attributeId: "ranger.marksmanship", atZero: 10, atTwelve: 30 } },
      conditionalBonus: undefined,
      strikes: 1,
      unblockable: true,
      chain: undefined,
      criticalWhen: undefined,
      damageType: undefined,
      armorPenetration: 0,
      flightSpeed: { multiplier: 0.5, when: undefined },
      onCritical: [],
      onFailedToHit: [],
      onBlocked: [],
    },
    effects: [],
  },
  {
    id: "ranger.splinter-shot",
    name: "Splinter Shot",
    gwId: 852,
    type: "attack",
    elite: false,
    profession: "ranger",
    attributeId: "ranger.marksmanship",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 0,
    rechargeSeconds: 5,
    range: RANGE_LONG,
    target: "single-enemy",
    // "If Splinter Shot hits, you deal +3...15 damage. If Splinter Shot is
    // blocked, all foes in the area of your target take 5...65 damage":
    // +13, and 53 on the target and each foe in its area, typeless, the
    // corpus naming none. A splash skips its centre, so the target takes
    // its own.
    attack: {
      weapon: "bow",
      weaponDamage: 1,
      bonusDamage: { scaling: { attributeId: "ranger.marksmanship", atZero: 3, atTwelve: 12.6 } },
      conditionalBonus: undefined,
      strikes: 1,
      unblockable: false,
      chain: undefined,
      criticalWhen: undefined,
      damageType: undefined,
      armorPenetration: 0,
      flightSpeed: undefined,
      onCritical: [],
      onFailedToHit: [],
      onBlocked: [
        {
          kind: "damage",
          amount: { scaling: { attributeId: "ranger.marksmanship", atZero: 5, atTwelve: 53 } },
          type: "typeless",
          armorPenetration: 0,
        },
        {
          kind: "splash",
          hits: "foes",
          radius: AREA_IN_THE_AREA,
          maxTargets: undefined,
          effects: [
            {
              kind: "damage",
              amount: {
                scaling: { attributeId: "ranger.marksmanship", atZero: 5, atTwelve: 53 },
              },
              type: "typeless",
              armorPenetration: 0,
            },
          ],
        },
      ],
    },
    effects: [],
  },
  {
    id: "ranger.magebane-shot",
    name: "Magebane Shot",
    gwId: 1726,
    type: "attack",
    elite: true,
    profession: "ranger",
    attributeId: undefined,
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 0.5,
    rechargeSeconds: 5,
    range: RANGE_LONG,
    target: "single-enemy",
    // "This attack cannot be blocked."
    attack: {
      weapon: "bow",
      weaponDamage: 1,
      bonusDamage: undefined,
      conditionalBonus: undefined,
      strikes: 1,
      unblockable: true,
      chain: undefined,
      criticalWhen: undefined,
      damageType: undefined,
      armorPenetration: 0,
      flightSpeed: undefined,
      onCritical: [],
      onFailedToHit: [],
      onBlocked: [],
    },
    // "If this attack hits, it interrupts target foe's action. If that
    // action was a spell, it is disabled for an additional 10 seconds."
    effects: [
      { kind: "interrupt" },
      {
        kind: "if",
        condition: { kind: "interrupted-spell" },
        effects: [{ kind: "disable-skill", which: "interrupted", seconds: { flat: 10 } }],
      },
    ],
  },
  {
    id: "ranger.pounce",
    name: "Pounce",
    gwId: 1206,
    type: "pet-attack",
    elite: false,
    profession: "ranger",
    attributeId: "ranger.beast-mastery",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0,
    rechargeSeconds: 10,
    range: AREA_EARSHOT,
    target: "companion",
    attack: undefined,
    // "Your animal companion's next attack is a Pounce that deals +5...20
    // damage": +17.
    petAttack: {
      weaponDamage: 1,
      bonusDamage: { scaling: { attributeId: "ranger.beast-mastery", atZero: 5, atTwelve: 17 } },
      conditionalBonus: undefined,
      strikes: 1,
      unblockable: false,
      chain: undefined,
      criticalWhen: undefined,
      damageType: undefined,
      armorPenetration: 0,
      flightSpeed: undefined,
      onCritical: [],
      onFailedToHit: [],
      onBlocked: [],
    },
    // "If the attack strikes a moving foe, that foe is knocked down."
    effects: [
      {
        kind: "if",
        condition: { kind: "target-moving" },
        effects: [{ kind: "knockdown", durationSeconds: KNOCKDOWN_SECONDS }],
      },
    ],
  },
  {
    id: "ranger.bestial-pounce",
    name: "Bestial Pounce",
    gwId: 437,
    type: "pet-attack",
    elite: false,
    profession: "ranger",
    attributeId: "ranger.beast-mastery",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0,
    rechargeSeconds: 10,
    range: AREA_EARSHOT,
    target: "companion",
    attack: undefined,
    // "Your animal companion attempts a Bestial Pounce that deals +5...20
    // damage": +17.
    petAttack: {
      weaponDamage: 1,
      bonusDamage: { scaling: { attributeId: "ranger.beast-mastery", atZero: 5, atTwelve: 17 } },
      conditionalBonus: undefined,
      strikes: 1,
      unblockable: false,
      chain: undefined,
      criticalWhen: undefined,
      damageType: undefined,
      armorPenetration: 0,
      flightSpeed: undefined,
      onCritical: [],
      onFailedToHit: [],
      onBlocked: [],
    },
    // "If the attack strikes a foe who is casting a spell, that foe is
    // knocked down."
    effects: [
      {
        kind: "if",
        condition: { kind: "target-casting", spell: true },
        effects: [{ kind: "knockdown", durationSeconds: KNOCKDOWN_SECONDS }],
      },
    ],
  },
  {
    id: "ranger.feral-lunge",
    name: "Feral Lunge",
    gwId: 439,
    type: "pet-attack",
    elite: false,
    profession: "ranger",
    attributeId: "ranger.beast-mastery",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0,
    rechargeSeconds: 10,
    range: AREA_EARSHOT,
    target: "companion",
    attack: undefined,
    // "Your animal companion attempts a Feral Lunge that deals +5...35
    // damage": +29.
    petAttack: {
      weaponDamage: 1,
      bonusDamage: { scaling: { attributeId: "ranger.beast-mastery", atZero: 5, atTwelve: 29 } },
      conditionalBonus: undefined,
      strikes: 1,
      unblockable: false,
      chain: undefined,
      criticalWhen: undefined,
      damageType: undefined,
      armorPenetration: 0,
      flightSpeed: undefined,
      onCritical: [],
      onFailedToHit: [],
      onBlocked: [],
    },
    // "If the attack strikes a foe who is attacking, that foe suffers from
    // Bleeding for 5...25 seconds": 21 s.
    effects: [
      {
        kind: "if",
        condition: { kind: "target-attacking" },
        effects: [
          {
            kind: "apply-status",
            statusId: "bleeding",
            durationSeconds: {
              scaling: { attributeId: "ranger.beast-mastery", atZero: 5, atTwelve: 21 },
            },
          },
        ],
      },
    ],
  },
  {
    id: "ranger.poisonous-bite",
    name: "Poisonous Bite",
    gwId: 1205,
    type: "pet-attack",
    elite: false,
    profession: "ranger",
    attributeId: "ranger.beast-mastery",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0,
    rechargeSeconds: 7,
    range: AREA_EARSHOT,
    target: "companion",
    attack: undefined,
    petAttack: {
      weaponDamage: 1,
      bonusDamage: undefined,
      conditionalBonus: undefined,
      strikes: 1,
      unblockable: false,
      chain: undefined,
      criticalWhen: undefined,
      damageType: undefined,
      armorPenetration: 0,
      flightSpeed: undefined,
      onCritical: [],
      onFailedToHit: [],
      onBlocked: [],
    },
    // "Your animal companion attempts a Poisonous Bite that Poisons target
    // foe for 5...20 seconds": 17 s.
    effects: [
      {
        kind: "apply-status",
        statusId: "poison",
        durationSeconds: {
          scaling: { attributeId: "ranger.beast-mastery", atZero: 5, atTwelve: 17 },
        },
      },
    ],
  },
  {
    id: "ranger.vipers-nest",
    name: "Viper's Nest",
    gwId: 1211,
    type: "trap",
    elite: false,
    profession: "ranger",
    attributeId: "ranger.beast-mastery",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 2,
    rechargeSeconds: 20,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "When it is triggered, all nearby foes are struck for 5...35
    // piercing damage and become Poisoned for 5...20 seconds. Viper's Nest
    // expires after 90 seconds": 29 and 17 s, of Beast Mastery as the
    // corpus has it.
    effects: [
      {
        kind: "create-ground-effect",
        anchor: "caster",
        durationSeconds: { flat: 90 },
        act: {
          kind: "trap",
          trap: {
            triggerRadius: AREA_ADJACENT,
            springsAtEnd: false,
            spring: {
              count: 1,
              everySeconds: 1,
              delaySeconds: 0,
              area: {
                radius: AREA_NEARBY,
                origin: "caster",
                affects: "enemies",
                maxTargets: undefined,
                includesCaster: false,
              },
              effects: [
                {
                  kind: "damage",
                  amount: {
                    scaling: { attributeId: "ranger.beast-mastery", atZero: 5, atTwelve: 29 },
                  },
                  type: "piercing",
                  armorPenetration: 0,
                },
                {
                  kind: "apply-status",
                  statusId: "poison",
                  durationSeconds: {
                    scaling: { attributeId: "ranger.beast-mastery", atZero: 5, atTwelve: 17 },
                  },
                },
              ],
            },
          },
        },
      },
    ],
  },
  {
    id: "ranger.tripwire",
    name: "Tripwire",
    gwId: 1476,
    type: "trap",
    elite: false,
    profession: "ranger",
    attributeId: "ranger.wilderness-survival",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 2,
    rechargeSeconds: 30,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "When Tripwire is triggered, all nearby foes are struck for 5...20
    // piercing damage. Any Crippled foes are knocked down. Tripwire ends
    // after 90 seconds": 17.
    effects: [
      {
        kind: "create-ground-effect",
        anchor: "caster",
        durationSeconds: { flat: 90 },
        act: {
          kind: "trap",
          trap: {
            triggerRadius: AREA_ADJACENT,
            springsAtEnd: false,
            spring: {
              count: 1,
              everySeconds: 1,
              delaySeconds: 0,
              area: {
                radius: AREA_NEARBY,
                origin: "caster",
                affects: "enemies",
                maxTargets: undefined,
                includesCaster: false,
              },
              effects: [
                {
                  kind: "damage",
                  amount: {
                    scaling: { attributeId: "ranger.wilderness-survival", atZero: 5, atTwelve: 17 },
                  },
                  type: "piercing",
                  armorPenetration: 0,
                },
                {
                  kind: "if",
                  condition: { kind: "target-has-status", statusId: "crippled" },
                  effects: [{ kind: "knockdown", durationSeconds: KNOCKDOWN_SECONDS }],
                },
              ],
            },
          },
        },
      },
    ],
  },
  {
    id: "ranger.smoke-trap",
    name: "Smoke Trap",
    gwId: 1729,
    type: "trap",
    elite: true,
    profession: "ranger",
    attributeId: "ranger.wilderness-survival",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 2,
    rechargeSeconds: 15,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "When Smoke Trap is triggered, foes in the area are Blinded and Dazed
    // for 5...10 seconds. Smoke Trap ends after 90 seconds": 9 s.
    effects: [
      {
        kind: "create-ground-effect",
        anchor: "caster",
        durationSeconds: { flat: 90 },
        act: {
          kind: "trap",
          trap: {
            triggerRadius: AREA_ADJACENT,
            springsAtEnd: false,
            spring: {
              count: 1,
              everySeconds: 1,
              delaySeconds: 0,
              area: {
                radius: AREA_IN_THE_AREA,
                origin: "caster",
                affects: "enemies",
                maxTargets: undefined,
                includesCaster: false,
              },
              effects: [
                {
                  kind: "apply-status",
                  statusId: "blind",
                  durationSeconds: {
                    scaling: { attributeId: "ranger.wilderness-survival", atZero: 5, atTwelve: 9 },
                  },
                },
                {
                  kind: "apply-status",
                  statusId: "dazed",
                  durationSeconds: {
                    scaling: { attributeId: "ranger.wilderness-survival", atZero: 5, atTwelve: 9 },
                  },
                },
              ],
            },
          },
        },
      },
    ],
  },
  {
    id: "ranger.zojuns-haste",
    name: "Zojun's Haste",
    gwId: 1196,
    type: "stance",
    elite: false,
    profession: "ranger",
    attributeId: "ranger.expertise",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0,
    rechargeSeconds: 30,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "For 5...11 seconds, you move 33% faster and have a 27...75% chance
    // to block incoming projectiles. Zojun's Haste ends if you attack":
    // 10 s, as Dodge's.
    effects: [
      {
        kind: "apply-status",
        statusId: "zojuns-haste",
        durationSeconds: { scaling: { attributeId: "ranger.expertise", atZero: 5, atTwelve: 9.8 } },
      },
    ],
  },

  /* ---------------------------------------------------------------------- */
  /* The not condition (#1670), at rank 12                                  */
  /* ---------------------------------------------------------------------- */
  {
    id: "ranger.sloth-hunters-shot",
    name: "Sloth Hunter's Shot",
    // The PvP version's numbers (2925), under the skill's own id.
    gwId: 2069,
    type: "attack",
    elite: false,
    profession: "ranger",
    attributeId: "ranger.marksmanship",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 0,
    rechargeSeconds: 15,
    range: RANGE_LONG,
    target: "single-enemy",
    // "If this attack hits, target foe takes +5...17...20 damage. If that
    // foe is not using a skill, Sloth Hunter's Shot does an additional
    // +5...13...15 damage" (the wiki's PvP numbers; the corpus has the two
    // ranges the other way round).
    attack: {
      weapon: "bow",
      weaponDamage: 1,
      bonusDamage: { scaling: { attributeId: "ranger.marksmanship", atZero: 5, atTwelve: 17 } },
      conditionalBonus: {
        condition: { kind: "not", condition: { kind: "target-using-skill" } },
        amount: { scaling: { attributeId: "ranger.marksmanship", atZero: 5, atTwelve: 13 } },
      },
      strikes: 1,
      unblockable: false,
      chain: undefined,
      criticalWhen: undefined,
      damageType: undefined,
      armorPenetration: 0,
      flightSpeed: undefined,
      onCritical: [],
      onFailedToHit: [],
      onBlocked: [],
    },
    effects: [],
  },

  /* ---------------------------------------------------------------------- */
  /* Ranger staples 4 (#1742), at rank 12                                   */
  /* ---------------------------------------------------------------------- */
  {
    id: "ranger.seeking-arrows",
    name: "Seeking Arrows",
    gwId: 893,
    type: "preparation",
    elite: false,
    profession: "ranger",
    attributeId: "ranger.marksmanship",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 2,
    // GW1 Aftercast delay: a Factions preparation keeps it.
    aftercast: true,
    rechargeSeconds: 15,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "For 3...14 seconds, your arrows cannot be blocked. Seeking Arrows
    // ends if you fail to hit": 12 s.
    effects: [
      {
        kind: "apply-status",
        statusId: "seeking-arrows",
        durationSeconds: {
          scaling: { attributeId: "ranger.marksmanship", atZero: 3, atTwelve: 11.8 },
        },
      },
    ],
  },
  {
    id: "ranger.barbed-arrows",
    name: "Barbed Arrows",
    gwId: 1470,
    type: "preparation",
    elite: false,
    profession: "ranger",
    attributeId: "ranger.wilderness-survival",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 2,
    // GW1 Aftercast delay: a Nightfall preparation keeps it.
    aftercast: true,
    rechargeSeconds: 12,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    whileActivating: "barbed-arrows-armor",
    // "For 24 seconds, your arrows cause Bleeding for 3...15 seconds. You
    // have -40 armor while activating this skill": the statuses'.
    effects: [{ kind: "apply-status", statusId: "barbed-arrows", durationSeconds: { flat: 24 } }],
  },
  {
    id: "ranger.melandrus-arrows",
    name: "Melandru's Arrows",
    gwId: 429,
    type: "preparation",
    elite: true,
    profession: "ranger",
    attributeId: "ranger.wilderness-survival",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 2,
    // GW1 Aftercast delay: a Prophecies or Core preparation has none.
    aftercast: false,
    rechargeSeconds: 12,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "For 18 seconds, whenever your arrows hit, they cause Bleeding for
    // 3...25 seconds, and if they hit a target who is under an enchantment,
    // they do +8...28 damage": the status's.
    effects: [
      { kind: "apply-status", statusId: "melandrus-arrows", durationSeconds: { flat: 18 } },
    ],
  },
  {
    id: "ranger.read-the-wind",
    name: "Read the Wind",
    gwId: 432,
    type: "preparation",
    elite: false,
    profession: "ranger",
    attributeId: "ranger.marksmanship",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 2,
    // GW1 Aftercast delay: a Prophecies or Core preparation has none.
    aftercast: false,
    rechargeSeconds: 12,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // The PvP version's (2969): "For 24 seconds, your arrows move twice as
    // fast", without the PvE one's extra damage.
    effects: [{ kind: "apply-status", statusId: "read-the-wind", durationSeconds: { flat: 24 } }],
  },
  {
    id: "ranger.crossfire",
    name: "Crossfire",
    gwId: 1469,
    type: "attack",
    elite: false,
    profession: "ranger",
    attributeId: "ranger.marksmanship",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0,
    rechargeSeconds: 4,
    range: RANGE_LONG,
    target: "single-enemy",
    // "If this attack hits target foe, it deals +5...20 damage. If that foe
    // is near any of your allies, this attack cannot be blocked": +17.
    attack: {
      weapon: "bow",
      weaponDamage: 1,
      bonusDamage: { scaling: { attributeId: "ranger.marksmanship", atZero: 5, atTwelve: 17 } },
      conditionalBonus: undefined,
      strikes: 1,
      unblockable: { kind: "target-near-caster-ally", radius: AREA_NEARBY },
      chain: undefined,
      criticalWhen: undefined,
      damageType: undefined,
      armorPenetration: 0,
      flightSpeed: undefined,
      onCritical: [],
      onFailedToHit: [],
      onBlocked: [],
    },
    effects: [],
  },
  {
    id: "ranger.penetrating-attack",
    name: "Penetrating Attack",
    // The PvP version's numbers (2861), under the skill's own id.
    gwId: 398,
    type: "attack",
    elite: false,
    profession: "ranger",
    attributeId: "ranger.marksmanship",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 1,
    rechargeSeconds: 4,
    range: RANGE_LONG,
    target: "single-enemy",
    // "If Penetrating Attack hits, you strike for +5...15 damage and this
    // attack has 10% armor penetration": +13.
    attack: {
      weapon: "bow",
      weaponDamage: 1,
      bonusDamage: { scaling: { attributeId: "ranger.marksmanship", atZero: 5, atTwelve: 13 } },
      conditionalBonus: undefined,
      strikes: 1,
      unblockable: false,
      chain: undefined,
      criticalWhen: undefined,
      damageType: undefined,
      armorPenetration: 0.1,
      flightSpeed: undefined,
      onCritical: [],
      onFailedToHit: [],
      onBlocked: [],
    },
    effects: [],
  },
  // Nature rituals 1 (#1745): each a level-8 spirit, as Winnowing's (20 Health
  // and 2 + 6 armor per level), whose aura reaches non-spirits of both teams.
  {
    id: "ranger.fertile-season",
    name: "Fertile Season",
    gwId: 467,
    type: "nature-ritual",
    elite: false,
    profession: "ranger",
    attributeId: "ranger.beast-mastery",
    cost: { kind: "energy", amount: 15 },
    activationSeconds: 2,
    rechargeSeconds: 60,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "Non-spirit creatures within range have +50...150 maximum Health and
    // gain +8 armor. This spirit dies after 15...90 seconds."
    effects: [
      {
        kind: "summon",
        count: 1,
        creature: {
          kind: "spirit",
          look: "nature-spirit",
          name: "Fertile Season",
          ...spiritBody("ranger.beast-mastery", [1, 10]),
          attack: undefined,
          durationSeconds: {
            scaling: { attributeId: "ranger.beast-mastery", atZero: 15, atTwelve: 75 },
          },
          behaviour: { kind: "idle" },
          aura: { statusId: "fertile-season", affects: "all", radius: RANGE_NATURE_RITUAL },
          replacedBy: undefined,
          leavesCorpses: undefined,
          onePerOwner: false,
          onDeath: "vanish",
          ownerDisableOnDeath: undefined,
          deathBurst: undefined,
          onDeathInRange: undefined,
        },
      },
    ],
  },
  {
    id: "ranger.quickening-zephyr",
    name: "Quickening Zephyr",
    gwId: 475,
    type: "nature-ritual",
    elite: false,
    profession: "ranger",
    attributeId: "ranger.wilderness-survival",
    cost: { kind: "energy", amount: 25 },
    activationSeconds: 2,
    rechargeSeconds: 60,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "For non-spirit creatures within its range, all skills recharge twice
    // as fast and cost 30% more of the base Energy to cast. This spirit
    // dies after 15...90 seconds."
    effects: [
      {
        kind: "summon",
        count: 1,
        creature: {
          kind: "spirit",
          look: "nature-spirit",
          name: "Quickening Zephyr",
          ...spiritBody("ranger.wilderness-survival", [1, 10]),
          attack: undefined,
          durationSeconds: {
            scaling: { attributeId: "ranger.wilderness-survival", atZero: 15, atTwelve: 75 },
          },
          behaviour: { kind: "idle" },
          aura: { statusId: "quickening-zephyr", affects: "all", radius: RANGE_NATURE_RITUAL },
          replacedBy: undefined,
          leavesCorpses: undefined,
          onePerOwner: false,
          onDeath: "vanish",
          ownerDisableOnDeath: undefined,
          deathBurst: undefined,
          onDeathInRange: undefined,
        },
      },
    ],
  },
  {
    id: "ranger.frozen-soil",
    name: "Frozen Soil",
    gwId: 471,
    type: "nature-ritual",
    elite: false,
    profession: "ranger",
    attributeId: "ranger.wilderness-survival",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 2,
    rechargeSeconds: 30,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "Non-spirit creatures within its range cannot activate resurrection
    // skills. This spirit dies after 30...180 seconds."
    effects: [
      {
        kind: "summon",
        count: 1,
        creature: {
          kind: "spirit",
          look: "nature-spirit",
          name: "Frozen Soil",
          ...spiritBody("ranger.wilderness-survival", [1, 10]),
          attack: undefined,
          durationSeconds: {
            scaling: { attributeId: "ranger.wilderness-survival", atZero: 30, atTwelve: 150 },
          },
          behaviour: { kind: "idle" },
          aura: { statusId: "frozen-soil", affects: "all", radius: RANGE_NATURE_RITUAL },
          replacedBy: undefined,
          leavesCorpses: undefined,
          onePerOwner: false,
          onDeath: "vanish",
          ownerDisableOnDeath: undefined,
          deathBurst: undefined,
          onDeathInRange: undefined,
        },
      },
    ],
  },
  {
    id: "ranger.muddy-terrain",
    name: "Muddy Terrain",
    gwId: 477,
    type: "nature-ritual",
    elite: false,
    profession: "ranger",
    attributeId: "ranger.wilderness-survival",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 2,
    rechargeSeconds: 30,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "Non-spirit creatures within its range move 10% slower and speed
    // boosts have no effect. This spirit dies after 30...180 seconds."
    effects: [
      {
        kind: "summon",
        count: 1,
        creature: {
          kind: "spirit",
          look: "nature-spirit",
          name: "Muddy Terrain",
          ...spiritBody("ranger.wilderness-survival", [1, 10]),
          attack: undefined,
          durationSeconds: {
            scaling: { attributeId: "ranger.wilderness-survival", atZero: 30, atTwelve: 150 },
          },
          behaviour: { kind: "idle" },
          aura: { statusId: "muddy-terrain", affects: "all", radius: RANGE_NATURE_RITUAL },
          replacedBy: undefined,
          leavesCorpses: undefined,
          onePerOwner: false,
          onDeath: "vanish",
          ownerDisableOnDeath: undefined,
          deathBurst: undefined,
          onDeathInRange: undefined,
        },
      },
    ],
  },
  {
    id: "ranger.conflagration",
    name: "Conflagration",
    gwId: 466,
    type: "nature-ritual",
    elite: false,
    profession: "ranger",
    attributeId: "ranger.wilderness-survival",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 2,
    rechargeSeconds: 60,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "For non-spirit creatures within its range, all arrows that hit strike
    // for fire damage. This spirit dies after 30...240 seconds."
    effects: [
      {
        kind: "summon",
        count: 1,
        creature: {
          kind: "spirit",
          look: "nature-spirit",
          name: "Conflagration",
          ...spiritBody("ranger.wilderness-survival", [1, 10]),
          attack: undefined,
          durationSeconds: {
            scaling: { attributeId: "ranger.wilderness-survival", atZero: 30, atTwelve: 198 },
          },
          behaviour: { kind: "idle" },
          aura: { statusId: "conflagration", affects: "all", radius: RANGE_NATURE_RITUAL },
          replacedBy: undefined,
          leavesCorpses: undefined,
          onePerOwner: false,
          onDeath: "vanish",
          ownerDisableOnDeath: undefined,
          deathBurst: undefined,
          onDeathInRange: undefined,
        },
      },
    ],
  },
  {
    id: "ranger.predatory-season",
    name: "Predatory Season",
    gwId: 470,
    type: "nature-ritual",
    elite: false,
    profession: "ranger",
    attributeId: "ranger.beast-mastery",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 2,
    rechargeSeconds: 60,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "For non-spirit creatures within its range, all healing is reduced by
    // 20%. If any of your attacks hit, you gain 5 Health. This spirit dies
    // after 30...240 seconds."
    effects: [
      {
        kind: "summon",
        count: 1,
        creature: {
          kind: "spirit",
          look: "nature-spirit",
          name: "Predatory Season",
          ...spiritBody("ranger.beast-mastery", [1, 10]),
          attack: undefined,
          durationSeconds: {
            scaling: { attributeId: "ranger.beast-mastery", atZero: 30, atTwelve: 198 },
          },
          behaviour: { kind: "idle" },
          aura: { statusId: "predatory-season", affects: "all", radius: RANGE_NATURE_RITUAL },
          replacedBy: undefined,
          leavesCorpses: undefined,
          onePerOwner: false,
          onDeath: "vanish",
          ownerDisableOnDeath: undefined,
          deathBurst: undefined,
          onDeathInRange: undefined,
        },
      },
    ],
  },
  {
    id: "ranger.winter",
    name: "Winter",
    gwId: 462,
    type: "nature-ritual",
    elite: false,
    profession: "ranger",
    attributeId: "ranger.wilderness-survival",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 2,
    rechargeSeconds: 60,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "For creatures within its range, all elemental damage is cold damage
    // instead. This spirit dies after 30...240 seconds."
    effects: [
      {
        kind: "summon",
        count: 1,
        creature: {
          kind: "spirit",
          look: "nature-spirit",
          name: "Winter",
          ...spiritBody("ranger.wilderness-survival", [1, 10]),
          attack: undefined,
          durationSeconds: {
            scaling: { attributeId: "ranger.wilderness-survival", atZero: 30, atTwelve: 198 },
          },
          behaviour: { kind: "idle" },
          aura: { statusId: "winter", affects: "all", radius: RANGE_NATURE_RITUAL },
          replacedBy: undefined,
          leavesCorpses: undefined,
          onePerOwner: false,
          onDeath: "vanish",
          ownerDisableOnDeath: undefined,
          deathBurst: undefined,
          onDeathInRange: undefined,
        },
      },
    ],
  },
  {
    id: "ranger.edge-of-extinction",
    name: "Edge of Extinction",
    gwId: 464,
    type: "nature-ritual",
    elite: false,
    profession: "ranger",
    attributeId: "ranger.beast-mastery",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 2,
    rechargeSeconds: 60,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // Nature rituals 3 (#1886). "Create a level 1...10 spirit. If a
    // non-spirit creature within range dies, Edge of Extinction deals
    // 14...50 damage to all creatures of the same type that are below 90%
    // Health and within range of the spirit. This spirit dies after
    // 30...240 seconds."
    effects: [
      {
        kind: "summon",
        count: 1,
        creature: {
          kind: "spirit",
          look: "nature-spirit",
          name: "Edge of Extinction",
          ...spiritBody("ranger.beast-mastery", [1, 10]),
          attack: undefined,
          durationSeconds: {
            scaling: { attributeId: "ranger.beast-mastery", atZero: 30, atTwelve: 198 },
          },
          behaviour: { kind: "idle" },
          aura: undefined,
          replacedBy: undefined,
          leavesCorpses: undefined,
          onePerOwner: false,
          onDeath: "vanish",
          ownerDisableOnDeath: undefined,
          deathBurst: undefined,
          onDeathInRange: {
            kind: "damage-same-type",
            damage: {
              scaling: { attributeId: "ranger.beast-mastery", atZero: 14, atTwelve: 42.8 },
            },
            belowHealthFraction: 0.9,
          },
        },
      },
    ],
  },
  {
    id: "ranger.pestilence",
    name: "Pestilence",
    gwId: 870,
    type: "nature-ritual",
    elite: false,
    profession: "ranger",
    attributeId: "ranger.wilderness-survival",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 2,
    rechargeSeconds: 60,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "Create a level 1...10 spirit. When any non-spirit creature within
    // its range dies, conditions on that creature spread to any creature
    // in the area already suffering from a condition. This spirit dies
    // after 30...180 seconds."
    effects: [
      {
        kind: "summon",
        count: 1,
        creature: {
          kind: "spirit",
          look: "nature-spirit",
          name: "Pestilence",
          ...spiritBody("ranger.wilderness-survival", [1, 10]),
          attack: undefined,
          durationSeconds: {
            scaling: { attributeId: "ranger.wilderness-survival", atZero: 30, atTwelve: 150 },
          },
          behaviour: { kind: "idle" },
          aura: undefined,
          replacedBy: undefined,
          leavesCorpses: undefined,
          onePerOwner: false,
          onDeath: "vanish",
          ownerDisableOnDeath: undefined,
          deathBurst: undefined,
          onDeathInRange: { kind: "spread-conditions", radius: AREA_IN_THE_AREA },
        },
      },
    ],
  },
  {
    id: "ranger.energizing-wind",
    name: "Energizing Wind",
    gwId: 474,
    type: "nature-ritual",
    elite: false,
    profession: "ranger",
    attributeId: "ranger.beast-mastery",
    cost: { kind: "energy", amount: 15 },
    activationSeconds: 2,
    rechargeSeconds: 60,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "Create a level 1...6 spirit. For non-spirit creatures within its
    // range, all skills cost 15 less Energy (minimum cost 10 Energy), and
    // skills recharge 25% slower. This spirit dies after 1...60 seconds."
    effects: [
      {
        kind: "summon",
        count: 1,
        creature: {
          kind: "spirit",
          look: "nature-spirit",
          name: "Energizing Wind",
          ...spiritBody("ranger.beast-mastery", [1, 6]),
          attack: undefined,
          durationSeconds: {
            scaling: { attributeId: "ranger.beast-mastery", atZero: 1, atTwelve: 48.2 },
          },
          behaviour: { kind: "idle" },
          aura: { statusId: "energizing-wind", affects: "all", radius: RANGE_NATURE_RITUAL },
          replacedBy: undefined,
          leavesCorpses: undefined,
          onePerOwner: false,
          onDeath: "vanish",
          ownerDisableOnDeath: undefined,
          deathBurst: undefined,
          onDeathInRange: undefined,
        },
      },
    ],
  },
  {
    id: "ranger.primal-echoes",
    name: "Primal Echoes",
    gwId: 469,
    type: "nature-ritual",
    elite: false,
    profession: "ranger",
    attributeId: "ranger.beast-mastery",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 2,
    rechargeSeconds: 60,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "Create a level 1...10 spirit. For non-spirit creatures within its
    // range, signets cost 10 Energy to use. This spirit dies after
    // 30...240 seconds."
    effects: [
      {
        kind: "summon",
        count: 1,
        creature: {
          kind: "spirit",
          look: "nature-spirit",
          name: "Primal Echoes",
          ...spiritBody("ranger.beast-mastery", [1, 10]),
          attack: undefined,
          durationSeconds: {
            scaling: { attributeId: "ranger.beast-mastery", atZero: 30, atTwelve: 198 },
          },
          behaviour: { kind: "idle" },
          aura: { statusId: "primal-echoes", affects: "all", radius: RANGE_NATURE_RITUAL },
          replacedBy: undefined,
          leavesCorpses: undefined,
          onePerOwner: false,
          onDeath: "vanish",
          ownerDisableOnDeath: undefined,
          deathBurst: undefined,
          onDeathInRange: undefined,
        },
      },
    ],
  },
  {
    id: "ranger.roaring-winds",
    name: "Roaring Winds",
    gwId: 1725,
    type: "nature-ritual",
    elite: false,
    profession: "ranger",
    attributeId: "ranger.wilderness-survival",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 2,
    rechargeSeconds: 60,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "Create a level 1...10 spirit. Chants and shouts cost 1...5 more
    // Energy. This spirit dies after 30...180 seconds."
    effects: [
      {
        kind: "summon",
        count: 1,
        creature: {
          kind: "spirit",
          look: "nature-spirit",
          name: "Roaring Winds",
          ...spiritBody("ranger.wilderness-survival", [1, 10]),
          attack: undefined,
          durationSeconds: {
            scaling: { attributeId: "ranger.wilderness-survival", atZero: 30, atTwelve: 150 },
          },
          behaviour: { kind: "idle" },
          aura: { statusId: "roaring-winds", affects: "all", radius: RANGE_NATURE_RITUAL },
          replacedBy: undefined,
          leavesCorpses: undefined,
          onePerOwner: false,
          onDeath: "vanish",
          ownerDisableOnDeath: undefined,
          deathBurst: undefined,
          onDeathInRange: undefined,
        },
      },
    ],
  },
  {
    id: "ranger.quicksand",
    name: "Quicksand",
    gwId: 1473,
    type: "nature-ritual",
    elite: true,
    profession: "ranger",
    attributeId: "ranger.wilderness-survival",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 2,
    rechargeSeconds: 30,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // Nature rituals 4 (#1956). "Create a level 1...10 spirit. All
    // non-spirit creatures within its range lose 1 Energy each time they
    // attack or use a skill. This spirit dies after 30...180 seconds."
    effects: [
      {
        kind: "summon",
        count: 1,
        creature: {
          kind: "spirit",
          look: "nature-spirit",
          name: "Quicksand",
          ...spiritBody("ranger.wilderness-survival", [1, 10]),
          attack: undefined,
          durationSeconds: {
            scaling: { attributeId: "ranger.wilderness-survival", atZero: 30, atTwelve: 150 },
          },
          behaviour: { kind: "idle" },
          aura: { statusId: "quicksand", affects: "all", radius: RANGE_NATURE_RITUAL },
          replacedBy: undefined,
          leavesCorpses: undefined,
          onePerOwner: false,
          onDeath: "vanish",
          ownerDisableOnDeath: undefined,
          deathBurst: undefined,
          onDeathInRange: undefined,
        },
      },
    ],
  },
  {
    id: "ranger.famine",
    name: "Famine",
    gwId: 997,
    type: "nature-ritual",
    elite: true,
    profession: "ranger",
    attributeId: "ranger.wilderness-survival",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 2,
    rechargeSeconds: 15,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "Create a level 1...10 spirit. Whenever a non-spirit creature in its
    // range reaches 0 Energy, that creature takes 20...70 damage. This
    // spirit dies after 30...180 seconds."
    effects: [
      {
        kind: "summon",
        count: 1,
        creature: {
          kind: "spirit",
          look: "nature-spirit",
          name: "Famine",
          ...spiritBody("ranger.wilderness-survival", [1, 10]),
          attack: undefined,
          durationSeconds: {
            scaling: { attributeId: "ranger.wilderness-survival", atZero: 30, atTwelve: 150 },
          },
          behaviour: { kind: "idle" },
          aura: { statusId: "famine", affects: "all", radius: RANGE_NATURE_RITUAL },
          replacedBy: undefined,
          leavesCorpses: undefined,
          onePerOwner: false,
          onDeath: "vanish",
          ownerDisableOnDeath: undefined,
          deathBurst: undefined,
          onDeathInRange: undefined,
        },
      },
    ],
  },
  {
    id: "ranger.lacerate",
    name: "Lacerate",
    gwId: 961,
    type: "nature-ritual",
    elite: true,
    profession: "ranger",
    attributeId: "ranger.beast-mastery",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 2,
    rechargeSeconds: 15,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "Create a level 1...10 spirit. Bleeding creatures within its range
    // suffer -2 Health degeneration. When this spirit dies, all non-spirit
    // creatures within its range that have less than 90% Health begin
    // Bleeding for 5...25 seconds. This spirit dies after 30...240
    // seconds."
    effects: [
      {
        kind: "summon",
        count: 1,
        creature: {
          kind: "spirit",
          look: "nature-spirit",
          name: "Lacerate",
          ...spiritBody("ranger.beast-mastery", [1, 10]),
          attack: undefined,
          durationSeconds: {
            scaling: { attributeId: "ranger.beast-mastery", atZero: 30, atTwelve: 198 },
          },
          behaviour: { kind: "idle" },
          aura: { statusId: "lacerate", affects: "all", radius: RANGE_NATURE_RITUAL },
          replacedBy: undefined,
          leavesCorpses: undefined,
          onePerOwner: false,
          onDeath: "vanish",
          ownerDisableOnDeath: undefined,
          deathBurst: {
            effect: "apply-status",
            statusId: "bleeding",
            durationSeconds: {
              scaling: { attributeId: "ranger.beast-mastery", atZero: 5, atTwelve: 21 },
            },
            belowHealthFraction: 0.9,
            affects: "all",
            radius: RANGE_NATURE_RITUAL,
          },
          onDeathInRange: undefined,
        },
      },
    ],
  },
  {
    id: "ranger.symbiosis",
    name: "Symbiosis",
    gwId: 468,
    type: "nature-ritual",
    elite: false,
    profession: "ranger",
    attributeId: "ranger.beast-mastery",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 2,
    rechargeSeconds: 60,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "For each enchantment on a non-spirit creature within
    // range, that creature has +27...150 maximum Health. This spirit dies
    // after 30...240 seconds."
    effects: [
      {
        kind: "summon",
        count: 1,
        creature: {
          kind: "spirit",
          look: "nature-spirit",
          name: "Symbiosis",
          ...spiritBody("ranger.beast-mastery", [1, 10]),
          attack: undefined,
          durationSeconds: {
            scaling: { attributeId: "ranger.beast-mastery", atZero: 30, atTwelve: 198 },
          },
          behaviour: { kind: "idle" },
          aura: { statusId: "symbiosis", affects: "all", radius: RANGE_NATURE_RITUAL },
          replacedBy: undefined,
          leavesCorpses: undefined,
          onePerOwner: false,
          onDeath: "vanish",
          ownerDisableOnDeath: undefined,
          deathBurst: undefined,
          onDeathInRange: undefined,
        },
      },
    ],
  },
  {
    id: "ranger.favorable-winds",
    name: "Favorable Winds",
    gwId: 472,
    type: "nature-ritual",
    elite: false,
    profession: "ranger",
    attributeId: "ranger.marksmanship",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 2,
    rechargeSeconds: 60,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "For non-spirit creatures within its range, arrows move
    // twice as fast and strike for +6 damage. This spirit dies after
    // 30...240 seconds."
    effects: [
      {
        kind: "summon",
        count: 1,
        creature: {
          kind: "spirit",
          look: "nature-spirit",
          name: "Favorable Winds",
          ...spiritBody("ranger.marksmanship", [1, 10]),
          attack: undefined,
          durationSeconds: {
            scaling: { attributeId: "ranger.marksmanship", atZero: 30, atTwelve: 198 },
          },
          behaviour: { kind: "idle" },
          aura: { statusId: "favorable-winds", affects: "all", radius: RANGE_NATURE_RITUAL },
          replacedBy: undefined,
          leavesCorpses: undefined,
          onePerOwner: false,
          onDeath: "vanish",
          ownerDisableOnDeath: undefined,
          deathBurst: undefined,
          onDeathInRange: undefined,
        },
      },
    ],
  },
  {
    id: "ranger.brambles",
    name: "Brambles",
    gwId: 947,
    type: "nature-ritual",
    elite: false,
    profession: "ranger",
    attributeId: "ranger.wilderness-survival",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 2,
    rechargeSeconds: 60,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "Non-spirit creatures that are knocked down in its range
    // take 5 damage and begin Bleeding for 5...20 seconds. This spirit dies
    // after 30...240 seconds."
    effects: [
      {
        kind: "summon",
        count: 1,
        creature: {
          kind: "spirit",
          look: "nature-spirit",
          name: "Brambles",
          ...spiritBody("ranger.wilderness-survival", [1, 10]),
          attack: undefined,
          durationSeconds: {
            scaling: { attributeId: "ranger.wilderness-survival", atZero: 30, atTwelve: 198 },
          },
          behaviour: { kind: "idle" },
          aura: { statusId: "brambles", affects: "all", radius: RANGE_NATURE_RITUAL },
          replacedBy: undefined,
          leavesCorpses: undefined,
          onePerOwner: false,
          onDeath: "vanish",
          ownerDisableOnDeath: undefined,
          deathBurst: undefined,
          onDeathInRange: undefined,
        },
      },
    ],
  },
  {
    id: "ranger.tranquility",
    name: "Tranquility",
    gwId: 1213,
    type: "nature-ritual",
    elite: false,
    profession: "ranger",
    attributeId: "ranger.wilderness-survival",
    cost: { kind: "energy", amount: 15 },
    activationSeconds: 2,
    rechargeSeconds: 60,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "Enchantments cast by non-spirit creatures within its
    // range expire 10...30% faster. This spirit dies after 15...120
    // seconds." (PvP, 3460)
    effects: [
      {
        kind: "summon",
        count: 1,
        creature: {
          kind: "spirit",
          look: "nature-spirit",
          name: "Tranquility",
          ...spiritBody("ranger.wilderness-survival", [1, 10]),
          attack: undefined,
          durationSeconds: {
            scaling: { attributeId: "ranger.wilderness-survival", atZero: 15, atTwelve: 99 },
          },
          behaviour: { kind: "idle" },
          aura: { statusId: "tranquility", affects: "all", radius: RANGE_NATURE_RITUAL },
          replacedBy: undefined,
          leavesCorpses: undefined,
          onePerOwner: false,
          onDeath: "vanish",
          ownerDisableOnDeath: undefined,
          deathBurst: undefined,
          onDeathInRange: undefined,
        },
      },
    ],
  },
  {
    id: "ranger.toxicity",
    name: "Toxicity",
    gwId: 1472,
    type: "nature-ritual",
    elite: false,
    profession: "ranger",
    attributeId: "ranger.beast-mastery",
    cost: { kind: "energy", amount: 15 },
    activationSeconds: 2,
    rechargeSeconds: 60,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "Poisoned or Diseased creatures within its range suffer
    // -2 Health degeneration. This spirit dies after 30...180 seconds."
    effects: [
      {
        kind: "summon",
        count: 1,
        creature: {
          kind: "spirit",
          look: "nature-spirit",
          name: "Toxicity",
          ...spiritBody("ranger.beast-mastery", [1, 10]),
          attack: undefined,
          durationSeconds: {
            scaling: { attributeId: "ranger.beast-mastery", atZero: 30, atTwelve: 150 },
          },
          behaviour: { kind: "idle" },
          aura: { statusId: "toxicity", affects: "all", radius: RANGE_NATURE_RITUAL },
          replacedBy: undefined,
          leavesCorpses: undefined,
          onePerOwner: false,
          onDeath: "vanish",
          ownerDisableOnDeath: undefined,
          deathBurst: undefined,
          onDeathInRange: undefined,
        },
      },
    ],
  },
  {
    id: "ranger.greater-conflagration",
    name: "Greater Conflagration",
    gwId: 465,
    type: "nature-ritual",
    elite: true,
    profession: "ranger",
    attributeId: "ranger.wilderness-survival",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 2,
    rechargeSeconds: 15,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "For non-spirit creatures within its range, all physical
    // damage is fire damage instead. This spirit dies after 30...240
    // seconds."
    effects: [
      {
        kind: "summon",
        count: 1,
        creature: {
          kind: "spirit",
          look: "nature-spirit",
          name: "Greater Conflagration",
          ...spiritBody("ranger.wilderness-survival", [1, 10]),
          attack: undefined,
          durationSeconds: {
            scaling: { attributeId: "ranger.wilderness-survival", atZero: 30, atTwelve: 198 },
          },
          behaviour: { kind: "idle" },
          aura: { statusId: "greater-conflagration", affects: "all", radius: RANGE_NATURE_RITUAL },
          replacedBy: undefined,
          leavesCorpses: undefined,
          onePerOwner: false,
          onDeath: "vanish",
          ownerDisableOnDeath: undefined,
          deathBurst: undefined,
          onDeathInRange: undefined,
        },
      },
    ],
  },
  {
    id: "ranger.practiced-stance",
    name: "Practiced Stance",
    gwId: 449,
    type: "stance",
    elite: true,
    profession: "ranger",
    attributeId: "ranger.expertise",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0,
    rechargeSeconds: 15,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "For 20...32...35 seconds, your preparations recharge 50% faster and
    // last 30...246...300% longer" (#1761).
    effects: [
      {
        kind: "apply-status",
        statusId: "practiced-stance",
        durationSeconds: { scaling: { attributeId: "ranger.expertise", atZero: 20, atTwelve: 32 } },
      },
    ],
  },

  // Pets 2 (#1865): effects that reach your pet, or its owner. The PvP
  // pair under their base records' gwIds, as #1827's.
  {
    id: "ranger.otyughs-cry",
    name: "Otyugh's Cry",
    gwId: 447,
    type: "shout",
    elite: false,
    profession: "ranger",
    attributeId: "ranger.beast-mastery",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0,
    rechargeSeconds: 30,
    range: PET_REACH,
    target: "living-companion",
    attack: undefined,
    // The PvP version: "For 5...13...15 seconds, your animal companion
    // gains +24 armor and cannot be blocked."
    effects: [{ kind: "apply-status", statusId: "otyughs-cry", durationSeconds: { flat: 13 } }],
  },
  {
    id: "ranger.predatory-bond",
    name: "Predatory Bond",
    gwId: 1194,
    type: "shout",
    elite: false,
    profession: "ranger",
    attributeId: "ranger.beast-mastery",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 0,
    rechargeSeconds: 30,
    range: PET_REACH,
    target: "living-companion",
    attack: undefined,
    // The PvP version: "For 5...17...20 seconds, successful attacks by
    // your animal companion heal you for 1...25...31 Health."
    effects: [
      {
        kind: "apply-status",
        statusId: "predatory-bond",
        durationSeconds: {
          scaling: { attributeId: "ranger.beast-mastery", atZero: 5, atTwelve: 17 },
        },
      },
    ],
  },
  {
    id: "ranger.companionship",
    name: "Companionship",
    gwId: 2141,
    type: "skill",
    elite: false,
    profession: "ranger",
    attributeId: "ranger.beast-mastery",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 2,
    rechargeSeconds: 10,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "If you have less Health than your pet, you are healed for
    // 30...102...120 Health. If your pet has less Health than you, it is
    // healed for 30...102...120 Health." Equal: nobody.
    effects: [
      {
        kind: "if",
        condition: { kind: "caster-health-below-companion" },
        effects: [
          {
            kind: "heal",
            received: "heal",
            amount: { scaling: { attributeId: "ranger.beast-mastery", atZero: 30, atTwelve: 102 } },
            recipient: "caster",
          },
        ],
      },
      {
        kind: "if",
        condition: { kind: "companion-health-below-caster" },
        effects: [
          {
            kind: "heal",
            received: "heal",
            amount: { scaling: { attributeId: "ranger.beast-mastery", atZero: 30, atTwelve: 102 } },
            recipient: "companion",
          },
        ],
      },
    ],
  },
  {
    id: "ranger.rampage-as-one",
    name: "Rampage as One",
    gwId: 1721,
    type: "skill",
    elite: true,
    profession: "ranger",
    attributeId: "ranger.beast-mastery",
    cost: { kind: "energy", amount: 25 },
    activationSeconds: 0,
    rechargeSeconds: 10,
    range: PET_REACH,
    target: "living-companion",
    attack: undefined,
    // "For 3...13...15 seconds, both you and your animal companion attack
    // 33% faster and run 25% faster." Refused without a living pet.
    effects: [
      {
        kind: "apply-status",
        statusId: "rampage-as-one",
        durationSeconds: {
          scaling: { attributeId: "ranger.beast-mastery", atZero: 3, atTwelve: 12.6 },
        },
      },
      { kind: "caster-gains-status", statusId: "rampage-as-one", durationSeconds: 13 },
    ],
  },
  {
    id: "ranger.run-as-one",
    name: "Run as One",
    gwId: 811,
    type: "stance",
    elite: false,
    profession: "ranger",
    attributeId: "ranger.beast-mastery",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0,
    rechargeSeconds: 15,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "For 5...13...15 seconds, you and your pet run 25% faster." No pet:
    // just you.
    effects: [
      {
        kind: "apply-status",
        statusId: "run-as-one",
        durationSeconds: {
          scaling: { attributeId: "ranger.beast-mastery", atZero: 5, atTwelve: 13 },
        },
      },
      { kind: "companion-gains-status", statusId: "run-as-one", durationSeconds: { flat: 13 } },
    ],
  },
  {
    id: "ranger.savage-pounce",
    name: "Savage Pounce",
    gwId: 1201,
    type: "pet-attack",
    elite: false,
    profession: "ranger",
    attributeId: "ranger.beast-mastery",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0,
    rechargeSeconds: 10,
    range: AREA_EARSHOT,
    target: "companion",
    attack: undefined,
    petAttack: {
      weaponDamage: 1,
      bonusDamage: { scaling: { attributeId: "ranger.beast-mastery", atZero: 5, atTwelve: 17 } },
      conditionalBonus: undefined,
      strikes: 1,
      unblockable: false,
      chain: undefined,
      criticalWhen: undefined,
      damageType: undefined,
      armorPenetration: 0,
      flightSpeed: undefined,
      onCritical: [],
      onFailedToHit: [],
      onBlocked: [],
    },
    // "Your animal companion attempts a Savage Pounce that deals
    // +5...17...20 damage. If the attack strikes a foe who is casting a
    // spell, that foe is knocked down."
    effects: [
      {
        kind: "if",
        condition: { kind: "target-casting", spell: true },
        effects: [{ kind: "knockdown", durationSeconds: KNOCKDOWN_SECONDS }],
      },
    ],
  },
  {
    id: "ranger.bestial-mauling",
    name: "Bestial Mauling",
    gwId: 1203,
    type: "pet-attack",
    elite: false,
    profession: "ranger",
    attributeId: "ranger.beast-mastery",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0,
    rechargeSeconds: 10,
    range: AREA_EARSHOT,
    target: "companion",
    attack: undefined,
    petAttack: {
      weaponDamage: 1,
      bonusDamage: { scaling: { attributeId: "ranger.beast-mastery", atZero: 5, atTwelve: 17 } },
      conditionalBonus: undefined,
      strikes: 1,
      unblockable: false,
      chain: undefined,
      criticalWhen: undefined,
      damageType: undefined,
      armorPenetration: 0,
      flightSpeed: undefined,
      onCritical: [],
      onFailedToHit: [],
      onBlocked: [],
    },
    // "Your animal companion attempts a Bestial Mauling that deals
    // +5...17...20 damage. If the attack strikes a knocked-down foe, that
    // foe is Dazed for 4...9...10 seconds."
    effects: [
      {
        kind: "if",
        condition: { kind: "target-knocked-down" },
        effects: [
          {
            kind: "apply-status",
            statusId: "dazed",
            durationSeconds: {
              scaling: { attributeId: "ranger.beast-mastery", atZero: 4, atTwelve: 8.8 },
            },
          },
        ],
      },
    ],
  },
  // Staples (#1869).
  {
    id: "ranger.hekets-rampage",
    name: "Heket's Rampage",
    gwId: 1728,
    type: "stance",
    elite: false,
    profession: "ranger",
    attributeId: "ranger.beast-mastery",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0,
    rechargeSeconds: 10,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "For 5...11 seconds, you attack 33% faster. This stance ends if you
    // use an attack skill": 10 s at rank 12.
    effects: [
      {
        kind: "apply-status",
        statusId: "hekets-rampage",
        durationSeconds: {
          scaling: { attributeId: "ranger.beast-mastery", atZero: 5, atTwelve: 9.8 },
        },
      },
    ],
  },
  {
    id: "ranger.sundering-attack",
    name: "Sundering Attack",
    // The PvP version's numbers (2864), under the skill's own id.
    gwId: 1191,
    type: "attack",
    elite: false,
    profession: "ranger",
    attributeId: "ranger.marksmanship",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 1,
    rechargeSeconds: 4,
    range: RANGE_LONG,
    target: "single-enemy",
    // "If Sundering Attack hits, you strike for +5...15 damage and this
    // attack has 10% armor penetration": +13.
    attack: {
      weapon: "bow",
      weaponDamage: 1,
      bonusDamage: { scaling: { attributeId: "ranger.marksmanship", atZero: 5, atTwelve: 13 } },
      conditionalBonus: undefined,
      strikes: 1,
      unblockable: false,
      chain: undefined,
      criticalWhen: undefined,
      damageType: undefined,
      armorPenetration: 0.1,
      flightSpeed: undefined,
      onCritical: [],
      onFailedToHit: [],
      onBlocked: [],
    },
    effects: [],
  },
  // Shots that fly differently (#1914).
  {
    id: "ranger.focused-shot",
    name: "Focused Shot",
    gwId: 909,
    type: "attack",
    elite: false,
    profession: "ranger",
    attributeId: "ranger.marksmanship",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0,
    rechargeSeconds: 8,
    range: RANGE_LONG,
    target: "single-enemy",
    // "This shot moves three times faster, cannot be blocked, and strikes
    // for +10...40 damage": +34.
    attack: {
      weapon: "bow",
      weaponDamage: 1,
      bonusDamage: { scaling: { attributeId: "ranger.marksmanship", atZero: 10, atTwelve: 34 } },
      conditionalBonus: undefined,
      strikes: 1,
      unblockable: true,
      chain: undefined,
      criticalWhen: undefined,
      damageType: undefined,
      armorPenetration: 0,
      flightSpeed: { multiplier: 3, when: undefined },
      onCritical: [],
      onFailedToHit: [],
      onBlocked: [],
    },
    // "...but all of your other attack skills are disabled for 8...4
    // seconds": 4.8, rounded to 5, the wiki's whole seconds. On a hit
    // only, as the wiki has it: a shot that fails disables nothing.
    effects: [
      {
        kind: "disable-own-skills",
        which: "attacks",
        exceptWeapon: undefined,
        seconds: { scaling: { attributeId: "ranger.marksmanship", atZero: 8, atTwelve: 4.8 } },
      },
    ],
  },
  {
    id: "ranger.needling-shot",
    name: "Needling Shot",
    gwId: 1197,
    type: "attack",
    elite: false,
    profession: "ranger",
    attributeId: "ranger.marksmanship",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0.75,
    rechargeSeconds: 4,
    range: RANGE_LONG,
    target: "single-enemy",
    // "Needling Shot strikes for only 10...30 damage and moves faster than
    // normal": Concussion Shot's shape, the arrow's own roll counts for
    // nothing, 26 armor-ignoring. GW1 says no more than "faster": half as
    // fast again is our tuning.
    attack: {
      weapon: "bow",
      weaponDamage: 0,
      bonusDamage: { scaling: { attributeId: "ranger.marksmanship", atZero: 10, atTwelve: 26 } },
      conditionalBonus: undefined,
      strikes: 1,
      unblockable: false,
      chain: undefined,
      criticalWhen: undefined,
      damageType: undefined,
      armorPenetration: 0,
      flightSpeed: { multiplier: 1.5, when: undefined },
      onCritical: [],
      onFailedToHit: [],
      onBlocked: [],
    },
    // "If Needling Shot strikes a foe below 50% Health, Needling Shot
    // recharges instantly. Your other attack skills are disabled for 2
    // seconds": both on a hit, the Health read after the blow.
    effects: [
      {
        kind: "if",
        condition: { kind: "target-health-below", fraction: 0.5 },
        effects: [{ kind: "recharge-reset" }],
      },
      {
        kind: "disable-own-skills",
        which: "attacks",
        exceptWeapon: undefined,
        seconds: { flat: 2 },
      },
    ],
  },
  {
    id: "ranger.forked-arrow",
    name: "Forked Arrow",
    gwId: 1722,
    type: "attack",
    elite: false,
    profession: "ranger",
    attributeId: undefined,
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 0,
    rechargeSeconds: 5,
    range: RANGE_LONG,
    target: "single-enemy",
    // "Shoot two arrows simultaneously at target foe. If you are under the
    // effects of an enchantment or hex, you shoot only one arrow": read as
    // it leaves the bow.
    attack: {
      weapon: "bow",
      weaponDamage: 1,
      bonusDamage: undefined,
      conditionalBonus: undefined,
      strikes: {
        count: 2,
        oneWhile: {
          kind: "any-of",
          conditions: [
            { kind: "caster-has", category: "enchantment" },
            { kind: "caster-has", category: "hex" },
          ],
        },
      },
      unblockable: false,
      chain: undefined,
      criticalWhen: undefined,
      damageType: undefined,
      armorPenetration: 0,
      flightSpeed: undefined,
      onCritical: [],
      onFailedToHit: [],
      onBlocked: [],
    },
    effects: [],
  },
  // Your next attack (#1916).
  {
    id: "ranger.poison-tip-signet",
    name: "Poison Tip Signet",
    gwId: 2199,
    type: "signet",
    elite: false,
    profession: "ranger",
    attributeId: "ranger.wilderness-survival",
    cost: undefined,
    activationSeconds: 1,
    rechargeSeconds: 6,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "For 60 seconds, your next attack also inflicts Poison for
    // 8...14...15 seconds": the poison is the status's `onAttackHit`.
    effects: [
      { kind: "apply-status", statusId: "poison-tip-signet", durationSeconds: { flat: 60 } },
    ],
  },
  // Attributes raised (#1941).
  {
    id: "ranger.experts-dexterity",
    name: "Expert's Dexterity",
    gwId: 1724,
    type: "stance",
    elite: true,
    profession: "ranger",
    attributeId: "ranger.expertise",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0,
    rechargeSeconds: 20,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "For 1...16...20 seconds, you attack 15% faster and your
    // Marksmanship attribute is increased by 1" (#1941): PvP's (2959),
    // not PvE's 33% and +2.
    effects: [
      {
        kind: "apply-status",
        statusId: "experts-dexterity",
        durationSeconds: {
          scaling: { attributeId: "ranger.expertise", atZero: 1, atTwelve: 16.2 },
        },
      },
    ],
  },
  // Touch and trap riders (#1966), at rank 12.
  {
    id: "ranger.strike-as-one",
    name: "Strike as One",
    gwId: 1468,
    type: "shout",
    elite: true,
    profession: "ranger",
    attributeId: "ranger.beast-mastery",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0,
    rechargeSeconds: 10,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "Your animal companion instantly moves to your target and causes
    // Bleeding for 5...15 seconds with its next attack. The next time you
    // hit with an attack, target foe is Crippled for 5...15 seconds." No
    // pet: only your Cripple.
    effects: [
      { kind: "companion-steps-to-target" },
      {
        kind: "companion-gains-status",
        statusId: "strike-as-one-pet",
        durationSeconds: { flat: 10 },
      },
      { kind: "caster-gains-status", statusId: "strike-as-one", durationSeconds: 10 },
    ],
  },
  {
    id: "ranger.trappers-focus",
    name: "Trapper's Focus",
    gwId: 946,
    type: "preparation",
    elite: true,
    profession: "ranger",
    attributeId: "ranger.expertise",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 2,
    // GW1 Aftercast delay: a Factions preparation keeps it.
    aftercast: true,
    rechargeSeconds: 12,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "For 12...36 seconds, your trap skills are not easily interruptible
    // and your Wilderness Survival attribute is increased by 0...4."
    effects: [
      {
        kind: "apply-status",
        statusId: "trappers-focus",
        durationSeconds: {
          scaling: { attributeId: "ranger.expertise", atZero: 12, atTwelve: 31.2 },
        },
      },
    ],
  },
  {
    id: "ranger.trappers-speed",
    name: "Trapper's Speed",
    gwId: 1475,
    type: "stance",
    elite: false,
    profession: "ranger",
    attributeId: "ranger.expertise",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0,
    rechargeSeconds: 20,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "For 5...30 seconds, your Traps recharge 25% faster and activate 25%
    // faster. This stance ends if you successfully hit with an attack."
    effects: [
      {
        kind: "apply-status",
        statusId: "trappers-speed",
        durationSeconds: { scaling: { attributeId: "ranger.expertise", atZero: 5, atTwelve: 25 } },
      },
    ],
  },
  // Pets 3 (#1957): pet attacks that pay their owner, and Heal as One. A
  // pet attack's effects land with the pet as their caster.
  {
    id: "ranger.predators-pounce",
    name: "Predator's Pounce",
    gwId: 443,
    type: "pet-attack",
    elite: false,
    profession: "ranger",
    attributeId: "ranger.beast-mastery",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0,
    rechargeSeconds: 5,
    range: AREA_EARSHOT,
    target: "companion",
    attack: undefined,
    petAttack: {
      weaponDamage: 1,
      bonusDamage: { scaling: { attributeId: "ranger.beast-mastery", atZero: 5, atTwelve: 29 } },
      conditionalBonus: undefined,
      strikes: 1,
      unblockable: false,
      chain: undefined,
      criticalWhen: undefined,
      damageType: undefined,
      armorPenetration: 0,
      flightSpeed: undefined,
      onCritical: [],
      onFailedToHit: [],
      onBlocked: [],
    },
    // "Your animal companion attempts a Predator's Pounce that deals
    // +5...35 damage. If that attack hits, your animal companion gains
    // 5...50 Health."
    effects: [
      {
        kind: "heal",
        received: "gain",
        amount: { scaling: { attributeId: "ranger.beast-mastery", atZero: 5, atTwelve: 41 } },
        recipient: "caster",
      },
    ],
  },
  {
    id: "ranger.scavenger-strike",
    name: "Scavenger Strike",
    gwId: 440,
    type: "pet-attack",
    elite: false,
    profession: "ranger",
    attributeId: "ranger.beast-mastery",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0,
    rechargeSeconds: 10,
    range: AREA_EARSHOT,
    target: "companion",
    attack: undefined,
    petAttack: {
      weaponDamage: 1,
      bonusDamage: { scaling: { attributeId: "ranger.beast-mastery", atZero: 10, atTwelve: 22 } },
      conditionalBonus: undefined,
      strikes: 1,
      unblockable: false,
      chain: undefined,
      criticalWhen: undefined,
      damageType: undefined,
      armorPenetration: 0,
      flightSpeed: undefined,
      onCritical: [],
      onFailedToHit: [],
      onBlocked: [],
    },
    // "...deals +10...25 damage. If the attack strikes a foe who is
    // suffering from a condition, you gain 3...15 Energy."
    effects: [
      {
        kind: "if",
        condition: { kind: "target-has-any", categories: ["condition"] },
        effects: [
          {
            kind: "energy-gain",
            amount: { scaling: { attributeId: "ranger.beast-mastery", atZero: 3, atTwelve: 12.6 } },
            recipient: "owner",
          },
        ],
      },
    ],
  },
  {
    id: "ranger.ferocious-strike",
    name: "Ferocious Strike",
    gwId: 442,
    type: "pet-attack",
    elite: true,
    profession: "ranger",
    attributeId: "ranger.beast-mastery",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0,
    rechargeSeconds: 8,
    range: AREA_EARSHOT,
    target: "companion",
    attack: undefined,
    petAttack: {
      weaponDamage: 1,
      bonusDamage: { scaling: { attributeId: "ranger.beast-mastery", atZero: 13, atTwelve: 25 } },
      conditionalBonus: undefined,
      strikes: 1,
      unblockable: false,
      chain: undefined,
      criticalWhen: undefined,
      damageType: undefined,
      armorPenetration: 0,
      flightSpeed: undefined,
      onCritical: [],
      onFailedToHit: [],
      onBlocked: [],
    },
    // "...deals +13...28 damage. If that attack hits, you gain adrenaline
    // and 3...10 Energy": 1 strike at any rank.
    effects: [
      {
        kind: "energy-gain",
        amount: { scaling: { attributeId: "ranger.beast-mastery", atZero: 3, atTwelve: 8.6 } },
        recipient: "owner",
      },
      { kind: "adrenaline-gain", strikes: { flat: 1 }, recipient: "owner" },
    ],
  },
  {
    id: "ranger.melandrus-assault",
    name: "Melandru's Assault",
    gwId: 441,
    type: "pet-attack",
    elite: false,
    profession: "ranger",
    attributeId: "ranger.beast-mastery",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 0,
    rechargeSeconds: 5,
    range: AREA_EARSHOT,
    target: "companion",
    attack: undefined,
    petAttack: {
      weaponDamage: 1,
      bonusDamage: { scaling: { attributeId: "ranger.beast-mastery", atZero: 5, atTwelve: 17 } },
      conditionalBonus: {
        condition: { kind: "target-has-any", categories: ["enchantment"] },
        amount: { scaling: { attributeId: "ranger.beast-mastery", atZero: 5, atTwelve: 29 } },
      },
      strikes: 1,
      unblockable: false,
      chain: undefined,
      criticalWhen: undefined,
      damageType: undefined,
      armorPenetration: 0,
      flightSpeed: undefined,
      onCritical: [],
      onFailedToHit: [],
      onBlocked: [],
    },
    // The base record; its numbers are the PvP split's (3047): "...deals
    // +5...20 damage. If that attack strikes a foe with an enchantment,
    // that foe and all adjacent foes take +5...35 additional damage."
    effects: [
      {
        kind: "if",
        condition: { kind: "target-has-any", categories: ["enchantment"] },
        effects: [
          {
            kind: "splash",
            hits: "foes",
            radius: AREA_ADJACENT,
            maxTargets: undefined,
            effects: [
              {
                kind: "damage",
                amount: {
                  scaling: { attributeId: "ranger.beast-mastery", atZero: 5, atTwelve: 29 },
                },
                type: "piercing",
                armorPenetration: 0,
              },
            ],
          },
        ],
      },
    ],
  },
  {
    id: "ranger.enraged-lunge",
    name: "Enraged Lunge",
    gwId: 1202,
    type: "pet-attack",
    elite: true,
    profession: "ranger",
    attributeId: "ranger.beast-mastery",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0,
    rechargeSeconds: 5,
    range: AREA_EARSHOT,
    target: "companion",
    attack: undefined,
    petAttack: {
      weaponDamage: 1,
      bonusDamage: undefined,
      conditionalBonus: undefined,
      bonusPer: {
        count: {
          kind: "recharging-skills",
          of: "owner",
          attributeId: "ranger.beast-mastery",
          type: undefined,
        },
        amount: { scaling: { attributeId: "ranger.beast-mastery", atZero: 3, atTwelve: 19 } },
        max: { flat: 60 },
      },
      strikes: 1,
      unblockable: false,
      chain: undefined,
      criticalWhen: undefined,
      damageType: undefined,
      armorPenetration: 0,
      flightSpeed: undefined,
      onCritical: [],
      onFailedToHit: [],
      onBlocked: [],
    },
    // The base record; its numbers are the PvP split's (3051): "...deals
    // +3...23 damage (maximum bonus 60) for each recharging Beast Mastery
    // skill." Arming starts its own recharge, so it counts itself.
    effects: [],
  },
  {
    id: "ranger.heal-as-one",
    name: "Heal as One",
    // The base record; its numbers are the PvP split's (3144).
    gwId: 1195,
    type: "skill",
    elite: true,
    profession: "ranger",
    attributeId: "ranger.beast-mastery",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 1,
    rechargeSeconds: 8,
    range: RANGE_SPELL,
    target: "companion",
    attack: undefined,
    // "If you or your animal companion are below 75% Health, you are both
    // healed for 25...145 Health. If your companion is dead, it is
    // resurrected with 50% Health." A dead pet is below 75%; the heal
    // skips it and the resurrection the living.
    effects: [
      {
        kind: "if",
        condition: {
          kind: "any-of",
          conditions: [
            { kind: "caster-health-below", fraction: 0.75 },
            { kind: "target-health-below", fraction: 0.75 },
          ],
        },
        effects: [
          {
            kind: "heal",
            received: "heal",
            amount: { scaling: { attributeId: "ranger.beast-mastery", atZero: 25, atTwelve: 121 } },
          },
          {
            kind: "heal",
            received: "heal",
            amount: { scaling: { attributeId: "ranger.beast-mastery", atZero: 25, atTwelve: 121 } },
            recipient: "caster",
          },
        ],
      },
      {
        kind: "resurrect",
        health: { kind: "percent", percent: { flat: 50 } },
        energyPercent: { flat: 0 },
        perPartyMemberWithin: undefined,
        at: "corpse",
      },
    ],
  },
  {
    id: "ranger.glass-arrows",
    name: "Glass Arrows",
    gwId: 1199,
    type: "preparation",
    elite: true,
    profession: "ranger",
    attributeId: "ranger.expertise",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 2,
    // GW1 Aftercast delay: a Factions preparation keeps it.
    aftercast: true,
    rechargeSeconds: 12,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // The PvP split (3145): "For 10...35 seconds, your arrows strike for
    // +6...18 damage if they hit and cause Bleeding for 10...20 seconds
    // if they are Blocked" (#1974): 30 s, its rank-12 value. The damage and
    // the Bleeding are the status's.
    effects: [
      {
        kind: "apply-status",
        statusId: "glass-arrows",
        durationSeconds: { scaling: { attributeId: "ranger.expertise", atZero: 10, atTwelve: 30 } },
      },
    ],
  },
  /* ---------------------------------------------------------------------- */
  /* Ranger staples 5 (#2133), at rank 12                                   */
  /* ---------------------------------------------------------------------- */
  {
    id: "ranger.disrupting-accuracy",
    name: "Disrupting Accuracy",
    gwId: 1723,
    type: "preparation",
    elite: false,
    profession: "ranger",
    attributeId: "ranger.marksmanship",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 2,
    // GW1 Aftercast delay: a Nightfall preparation keeps it.
    aftercast: true,
    rechargeSeconds: 12,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "For 36 seconds, whenever your arrows land a critical hit, they also
    // interrupt the target": the interrupt is the status's.
    effects: [
      { kind: "apply-status", statusId: "disrupting-accuracy", durationSeconds: { flat: 36 } },
    ],
  },
  {
    id: "ranger.oath-shot",
    name: "Oath Shot",
    gwId: 405,
    type: "attack",
    elite: true,
    profession: "ranger",
    attributeId: "ranger.expertise",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 0,
    rechargeSeconds: 25,
    range: RANGE_LONG,
    target: "single-enemy",
    // "If Oath Shot hits, all of your other skills are recharged. If it
    // misses, all of your skills are disabled for 10...4 seconds. Oath Shot
    // has a 50% chance to miss with Expertise 7 or less": 5 s at rank 12.
    attack: {
      weapon: "bow",
      weaponDamage: 1,
      bonusDamage: undefined,
      conditionalBonus: undefined,
      strikes: 1,
      unblockable: false,
      missChanceAtOrBelowRank: { attributeId: "ranger.expertise", rank: 7, chance: 0.5 },
      chain: undefined,
      criticalWhen: undefined,
      damageType: undefined,
      armorPenetration: 0,
      flightSpeed: undefined,
      onCritical: [],
      onFailedToHit: [
        {
          kind: "disable-own-skills",
          which: "all",
          seconds: { scaling: { attributeId: "ranger.expertise", atZero: 10, atTwelve: 5.2 } },
        },
      ],
      onBlocked: [],
    },
    effects: [{ kind: "recharge-others", which: "all" }],
  },
  {
    id: "ranger.marksmans-wager",
    name: "Marksman's Wager",
    gwId: 430,
    type: "preparation",
    elite: true,
    profession: "ranger",
    attributeId: "ranger.expertise",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 1,
    // GW1 Aftercast delay: a Prophecies or Core preparation has none.
    aftercast: false,
    rechargeSeconds: 24,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "For 18 seconds, you gain 5...10 Energy whenever your arrows hit, and
    // lose 10 Energy whenever they fail to strike": the Energy is the
    // status's, 9 at rank 12.
    effects: [{ kind: "apply-status", statusId: "marksmans-wager", durationSeconds: { flat: 18 } }],
  },
  {
    id: "ranger.storm-chaser",
    name: "Storm Chaser",
    gwId: 455,
    type: "stance",
    elite: false,
    profession: "ranger",
    attributeId: "ranger.wilderness-survival",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 0,
    rechargeSeconds: 20,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "For 8...20 seconds, you move 25% faster and gain 1...5 Energy
    // whenever you take elemental damage": 18 s at rank 12.
    effects: [
      {
        kind: "apply-status",
        statusId: "storm-chaser",
        durationSeconds: {
          scaling: { attributeId: "ranger.wilderness-survival", atZero: 8, atTwelve: 17.6 },
        },
      },
    ],
  },
  {
    id: "ranger.screaming-shot",
    name: "Screaming Shot",
    gwId: 1719,
    type: "attack",
    elite: false,
    profession: "ranger",
    attributeId: "ranger.marksmanship",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 0,
    rechargeSeconds: 8,
    range: RANGE_LONG,
    target: "single-enemy",
    attack: {
      weapon: "bow",
      weaponDamage: 1,
      bonusDamage: { scaling: { attributeId: "ranger.marksmanship", atZero: 10, atTwelve: 22 } },
      conditionalBonus: undefined,
      strikes: 1,
      unblockable: false,
      chain: undefined,
      criticalWhen: undefined,
      damageType: undefined,
      armorPenetration: 0,
      flightSpeed: undefined,
      onCritical: [],
      onFailedToHit: [],
      onBlocked: [],
    },
    // "Shoot an arrow that strikes for +10...25 damage. If target foe is
    // within earshot, that foe begins Bleeding for 5...20 seconds": +22
    // and 17 s at rank 12, the distance read as the arrow lands.
    effects: [
      {
        kind: "if",
        condition: { kind: "target-within", radius: AREA_EARSHOT },
        effects: [
          {
            kind: "apply-status",
            statusId: "bleeding",
            durationSeconds: {
              scaling: { attributeId: "ranger.marksmanship", atZero: 5, atTwelve: 17 },
            },
          },
        ],
      },
    ],
  },
  /* ---------------------------------------------------------------------- */
  /* Ranger staples (#2190)                                                 */
  /* ---------------------------------------------------------------------- */
  {
    id: "ranger.disrupting-shot",
    name: "Disrupting Shot",
    gwId: 2143,
    type: "attack",
    elite: false,
    profession: "ranger",
    attributeId: "ranger.marksmanship",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 0.5,
    rechargeSeconds: 15,
    range: RANGE_LONG,
    target: "single-enemy",
    attack: {
      weapon: "bow",
      weaponDamage: 1,
      bonusDamage: undefined,
      conditionalBonus: undefined,
      strikes: 1,
      unblockable: false,
      chain: undefined,
      criticalWhen: undefined,
      damageType: undefined,
      armorPenetration: 0,
      flightSpeed: undefined,
      onCritical: [],
      onFailedToHit: [],
      onBlocked: [],
    },
    // "If this attack hits, target foe's action is interrupted. If that
    // action was a skill, you strike for +10...40 damage": +34, a packet
    // of the arrow's own type after it lands, as Power Spike's.
    effects: [
      { kind: "interrupt" },
      {
        kind: "if",
        condition: { kind: "interrupted" },
        effects: [
          {
            kind: "damage",
            amount: {
              scaling: { attributeId: "ranger.marksmanship", atZero: 10, atTwelve: 34 },
            },
            type: "piercing",
            armorPenetration: 0,
          },
        ],
      },
    ],
  },
  {
    id: "ranger.incendiary-arrows",
    name: "Incendiary Arrows",
    gwId: 428,
    type: "attack",
    elite: true,
    profession: "ranger",
    attributeId: "ranger.wilderness-survival",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0,
    rechargeSeconds: 5,
    range: RANGE_LONG,
    target: "single-enemy",
    // "Shoot arrows at target foe and up to 2 foes near your target": the
    // target and the two nearest it, as Barrage's volley.
    area: {
      radius: AREA_NEARBY,
      origin: "target",
      affects: "enemies",
      maxTargets: 3,
      includesCaster: false,
    },
    attack: {
      weapon: "bow",
      weaponDamage: 1,
      bonusDamage: undefined,
      conditionalBonus: undefined,
      strikes: 1,
      unblockable: false,
      chain: undefined,
      criticalWhen: undefined,
      damageType: undefined,
      armorPenetration: 0,
      flightSpeed: undefined,
      onCritical: [],
      onFailedToHit: [],
      onBlocked: [],
    },
    // "Those foes are set on fire for 1...3 seconds": 2.6, rounded to 3,
    // on each arrow that hits.
    effects: [
      {
        kind: "apply-status",
        statusId: "burning",
        durationSeconds: {
          scaling: { attributeId: "ranger.wilderness-survival", atZero: 1, atTwelve: 2.6 },
        },
      },
    ],
  },
  {
    id: "ranger.marauders-shot",
    name: "Marauder's Shot",
    gwId: 908,
    type: "attack",
    elite: false,
    profession: "ranger",
    attributeId: "ranger.marksmanship",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0,
    rechargeSeconds: 6,
    range: RANGE_LONG,
    target: "single-enemy",
    // "If Marauder's Shot hits, you strike for +25...55 damage": +49.
    attack: {
      weapon: "bow",
      weaponDamage: 1,
      bonusDamage: { scaling: { attributeId: "ranger.marksmanship", atZero: 25, atTwelve: 49 } },
      conditionalBonus: undefined,
      strikes: 1,
      unblockable: false,
      chain: undefined,
      criticalWhen: undefined,
      damageType: undefined,
      armorPenetration: 0,
      flightSpeed: undefined,
      onCritical: [],
      onFailedToHit: [],
      onBlocked: [],
    },
    // "...and all your non-attack skills are disabled for 5 seconds": on a
    // hit only, as Focused Shot's.
    effects: [
      { kind: "disable-own-skills", which: "types", types: NON_ATTACK, seconds: { flat: 5 } },
    ],
  },
  {
    id: "ranger.body-shot",
    name: "Body Shot",
    gwId: 2198,
    type: "attack",
    elite: false,
    profession: "ranger",
    attributeId: "ranger.marksmanship",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0,
    rechargeSeconds: 8,
    range: RANGE_LONG,
    target: "single-enemy",
    // "If this attack hits, you deal +5...20 damage": +17.
    attack: {
      weapon: "bow",
      weaponDamage: 1,
      bonusDamage: { scaling: { attributeId: "ranger.marksmanship", atZero: 5, atTwelve: 17 } },
      conditionalBonus: undefined,
      strikes: 1,
      unblockable: false,
      chain: undefined,
      criticalWhen: undefined,
      damageType: undefined,
      armorPenetration: 0,
      flightSpeed: undefined,
      onCritical: [],
      onFailedToHit: [],
      onBlocked: [],
    },
    // "If it hits a foe with Cracked Armor, you gain 5...10 Energy": 9.
    effects: [
      {
        kind: "if",
        condition: { kind: "target-has-status", statusId: "cracked-armor" },
        effects: [
          {
            kind: "energy-gain",
            amount: { scaling: { attributeId: "ranger.marksmanship", atZero: 5, atTwelve: 9 } },
          },
        ],
      },
    ],
  },
  {
    id: "ranger.quick-shot",
    name: "Quick Shot",
    gwId: 397,
    type: "attack",
    elite: true,
    profession: "ranger",
    // GW1's "No Attribute".
    attributeId: undefined,
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0.5,
    rechargeSeconds: 1,
    range: RANGE_LONG,
    target: "single-enemy",
    // "Shoot an arrow that moves twice as fast."
    attack: {
      weapon: "bow",
      weaponDamage: 1,
      bonusDamage: undefined,
      conditionalBonus: undefined,
      strikes: 1,
      unblockable: false,
      chain: undefined,
      criticalWhen: undefined,
      damageType: undefined,
      armorPenetration: 0,
      flightSpeed: { multiplier: 2, when: undefined },
      onCritical: [],
      onFailedToHit: [],
      onBlocked: [],
    },
    effects: [],
  },
  {
    id: "ranger.tigers-fury",
    name: "Tiger's Fury",
    gwId: 454,
    type: "stance",
    elite: false,
    profession: "ranger",
    attributeId: "ranger.beast-mastery",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 0,
    rechargeSeconds: 10,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "All your non-attack skills are disabled for 5 seconds. For 5...11
    // seconds, you attack 25% faster": 9.8 s, rounded to 10.
    effects: [
      { kind: "disable-own-skills", which: "types", types: NON_ATTACK, seconds: { flat: 5 } },
      {
        kind: "apply-status",
        statusId: "tigers-fury",
        durationSeconds: {
          scaling: { attributeId: "ranger.beast-mastery", atZero: 5, atTwelve: 9.8 },
        },
      },
    ],
  },
  {
    id: "ranger.melandrus-resilience",
    name: "Melandru's Resilience",
    gwId: 451,
    type: "stance",
    elite: true,
    profession: "ranger",
    attributeId: "ranger.wilderness-survival",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0,
    rechargeSeconds: 15,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "For 8...20 seconds, you gain +4 Health regeneration and +1 Energy
    // regeneration for each condition and hex you are suffering" (#2189).
    effects: [
      {
        kind: "apply-status",
        statusId: "melandrus-resilience",
        durationSeconds: {
          scaling: { attributeId: "ranger.wilderness-survival", atZero: 8, atTwelve: 17.6 },
        },
      },
    ],
  },
  {
    id: "ranger.expert-focus",
    name: "Expert Focus",
    gwId: 2145,
    type: "preparation",
    elite: false,
    profession: "ranger",
    attributeId: "ranger.expertise",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 2,
    // GW1 Aftercast delay: an Eye of the North preparation keeps it.
    aftercast: true,
    rechargeSeconds: 12,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "For 24 seconds, your bow attack skills cost 1...2 less Energy and deal
    // 1...10 extra damage" (#2189): the status's.
    effects: [{ kind: "apply-status", statusId: "expert-focus", durationSeconds: { flat: 24 } }],
  },
  {
    id: "ranger.rapid-fire",
    name: "Rapid Fire",
    gwId: 2068,
    type: "preparation",
    elite: false,
    profession: "ranger",
    attributeId: "ranger.marksmanship",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 2,
    // GW1 Aftercast delay: an Eye of the North preparation keeps it.
    aftercast: true,
    rechargeSeconds: 12,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "For 5...25 seconds, you attack 33% faster while wielding a bow"
    // (#2189): 5 s at rank 0, 21 at 12.
    effects: [
      {
        kind: "apply-status",
        statusId: "rapid-fire",
        durationSeconds: {
          scaling: { attributeId: "ranger.marksmanship", atZero: 5, atTwelve: 21 },
        },
      },
    ],
  },
  {
    id: "ranger.choking-gas",
    name: "Choking Gas",
    gwId: 434,
    type: "preparation",
    elite: false,
    profession: "ranger",
    attributeId: "ranger.wilderness-survival",
    cost: { kind: "energy", amount: 15 },
    activationSeconds: 2,
    // GW1 Aftercast delay: a Prophecies or Core preparation has none.
    aftercast: false,
    rechargeSeconds: 24,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // Ranger staples (#2317). "For 1...12 seconds, your arrows deal 1...8
    // more damage and spread Choking Gas": the status's.
    effects: [
      {
        kind: "apply-status",
        statusId: "choking-gas",
        durationSeconds: {
          scaling: { attributeId: "ranger.wilderness-survival", atZero: 1, atTwelve: 9.8 },
        },
      },
    ],
  },
  {
    id: "ranger.dryders-defenses",
    name: "Dryder's Defenses",
    gwId: 452,
    type: "stance",
    elite: false,
    profession: "ranger",
    attributeId: "ranger.wilderness-survival",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0,
    rechargeSeconds: 60,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "For 5...11 seconds, you gain 75% chance to block attacks and 34...60
    // armor against elemental damage."
    effects: [
      {
        kind: "apply-status",
        statusId: "dryders-defenses",
        durationSeconds: {
          scaling: { attributeId: "ranger.wilderness-survival", atZero: 5, atTwelve: 9.8 },
        },
      },
    ],
  },
  {
    id: "ranger.healing-spring",
    name: "Healing Spring",
    gwId: 460,
    type: "trap",
    elite: false,
    profession: "ranger",
    attributeId: "ranger.wilderness-survival",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 2,
    rechargeSeconds: 20,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "For 10 seconds, all adjacent allies are healed for 15...60 every 2
    // seconds": a spring where you stand, which needs no foe to spring it,
    // healing you and whoever is beside it the step it is placed and every
    // 2 seconds after, 5 times.
    effects: [
      {
        kind: "create-ground-effect",
        anchor: "caster",
        durationSeconds: { flat: 10 },
        act: {
          kind: "pulse",
          pulse: {
            count: 5,
            everySeconds: 2,
            delaySeconds: 0,
            area: {
              radius: AREA_ADJACENT,
              origin: "caster",
              affects: "allies",
              maxTargets: undefined,
              includesCaster: true,
            },
            effects: [
              {
                kind: "heal",
                received: "heal",
                amount: {
                  scaling: { attributeId: "ranger.wilderness-survival", atZero: 15, atTwelve: 51 },
                },
              },
            ],
          },
        },
      },
    ],
  },
  {
    id: "ranger.snare",
    name: "Snare",
    gwId: 854,
    type: "trap",
    elite: false,
    profession: "ranger",
    attributeId: "ranger.wilderness-survival",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 1.5,
    rechargeSeconds: 15,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "When Snare is triggered, all nearby foes become Crippled for 3...15
    // seconds. Snare ends after 90 seconds", as Barbed Trap.
    effects: [
      {
        kind: "create-ground-effect",
        anchor: "caster",
        durationSeconds: { flat: 90 },
        act: {
          kind: "trap",
          trap: {
            triggerRadius: AREA_ADJACENT,
            springsAtEnd: false,
            spring: {
              count: 1,
              everySeconds: 1,
              delaySeconds: 0,
              area: {
                radius: AREA_NEARBY,
                origin: "caster",
                affects: "enemies",
                maxTargets: undefined,
                includesCaster: false,
              },
              effects: [
                {
                  kind: "apply-status",
                  statusId: "crippled",
                  durationSeconds: {
                    scaling: {
                      attributeId: "ranger.wilderness-survival",
                      atZero: 3,
                      atTwelve: 12.6,
                    },
                  },
                },
              ],
            },
          },
        },
      },
    ],
  },
  {
    id: "ranger.bestial-fury",
    name: "Bestial Fury",
    gwId: 1209,
    type: "stance",
    elite: false,
    profession: "ranger",
    attributeId: "ranger.beast-mastery",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 0,
    rechargeSeconds: 10,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // Tiger's Fury's text: "All your non-attack skills are disabled for 5
    // seconds. For 5...11 seconds, you attack 25% faster."
    effects: [
      { kind: "disable-own-skills", which: "types", types: NON_ATTACK, seconds: { flat: 5 } },
      {
        kind: "apply-status",
        statusId: "bestial-fury",
        durationSeconds: {
          scaling: { attributeId: "ranger.beast-mastery", atZero: 5, atTwelve: 9.8 },
        },
      },
    ],
  },
  {
    id: "ranger.scavengers-focus",
    name: "Scavenger's Focus",
    gwId: 1471,
    type: "skill",
    elite: true,
    profession: "ranger",
    attributeId: "ranger.wilderness-survival",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0,
    rechargeSeconds: 12,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "For 10 seconds, if you strike a foe who is suffering from a
    // condition you gain 3...12 Energy": the status's.
    effects: [
      { kind: "apply-status", statusId: "scavengers-focus", durationSeconds: { flat: 10 } },
    ],
  },
  {
    id: "ranger.piercing-trap",
    name: "Piercing Trap",
    gwId: 2140,
    type: "trap",
    elite: false,
    profession: "ranger",
    attributeId: "ranger.wilderness-survival",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 2,
    rechargeSeconds: 30,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "When Piercing Trap is triggered, all nearby foes are struck for
    // 5...50 piercing damage. Any foes with Cracked Armor are struck for an
    // additional 15...60 damage. Piercing Trap ends after 90 seconds."
    effects: [
      {
        kind: "create-ground-effect",
        anchor: "caster",
        durationSeconds: { flat: 90 },
        act: {
          kind: "trap",
          trap: {
            triggerRadius: AREA_ADJACENT,
            springsAtEnd: false,
            spring: {
              count: 1,
              everySeconds: 1,
              delaySeconds: 0,
              area: {
                radius: AREA_NEARBY,
                origin: "caster",
                affects: "enemies",
                maxTargets: undefined,
                includesCaster: false,
              },
              effects: [
                {
                  kind: "damage",
                  amount: {
                    scaling: { attributeId: "ranger.wilderness-survival", atZero: 5, atTwelve: 41 },
                  },
                  type: "piercing",
                  armorPenetration: 0,
                },
                {
                  kind: "if",
                  condition: { kind: "target-has-status", statusId: "cracked-armor" },
                  effects: [
                    {
                      kind: "damage",
                      amount: {
                        scaling: {
                          attributeId: "ranger.wilderness-survival",
                          atZero: 15,
                          atTwelve: 51,
                        },
                      },
                      type: "piercing",
                      armorPenetration: 0,
                    },
                  ],
                },
              ],
            },
          },
        },
      },
    ],
  },
  {
    id: "ranger.feral-aggression",
    name: "Feral Aggression",
    gwId: 2142,
    type: "skill",
    elite: false,
    profession: "ranger",
    attributeId: "ranger.beast-mastery",
    cost: { kind: "energy", amount: 15 },
    activationSeconds: 0,
    // GW1 Aftercast delay: one of the skills without an activation time that has it.
    aftercast: true,
    rechargeSeconds: 20,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "For 5...20 seconds, your pet attacks 33% faster and deals 3...10
    // additional damage." No living pet: nothing.
    effects: [
      {
        kind: "companion-gains-status",
        statusId: "feral-aggression",
        durationSeconds: {
          scaling: { attributeId: "ranger.beast-mastery", atZero: 5, atTwelve: 17 },
        },
      },
    ],
  },
  // Ranger mechanics (#2321), each scaled number by its rank.
  {
    id: "ranger.natures-renewal",
    name: "Nature's Renewal",
    gwId: 476,
    type: "nature-ritual",
    elite: false,
    profession: "ranger",
    attributeId: "ranger.wilderness-survival",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 2,
    rechargeSeconds: 60,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // Nature's Renewal (PvP), 3445, on the base record: "Create a level
    // 1...10 spirit. For 30...240 seconds, enchantments and hexes cast by
    // non-spirit creatures take 50...75% longer to cast, and it costs twice
    // as much Energy to maintain enchantments. This spirit dies after
    // 30...240 seconds." Its aura is the status's.
    effects: [
      {
        kind: "summon",
        count: 1,
        creature: {
          kind: "spirit",
          look: "nature-spirit",
          name: "Nature's Renewal",
          ...spiritBody("ranger.wilderness-survival", [1, 10]),
          attack: undefined,
          durationSeconds: {
            scaling: { attributeId: "ranger.wilderness-survival", atZero: 30, atTwelve: 198 },
          },
          behaviour: { kind: "idle" },
          aura: { statusId: "natures-renewal", affects: "all", radius: RANGE_NATURE_RITUAL },
          replacedBy: undefined,
          leavesCorpses: undefined,
          onePerOwner: false,
          onDeath: "vanish",
          ownerDisableOnDeath: undefined,
          deathBurst: undefined,
          onDeathInRange: undefined,
        },
      },
    ],
  },
  {
    id: "ranger.equinox",
    name: "Equinox",
    gwId: 1212,
    type: "nature-ritual",
    elite: true,
    profession: "ranger",
    attributeId: "ranger.wilderness-survival",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 2,
    rechargeSeconds: 15,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "Create a level 1...10 spirit. Spells cast within its range that
    // cause Overcast cause an additional 10 Overcast. This spirit dies
    // after 30...240 seconds." Its aura is the status's.
    effects: [
      {
        kind: "summon",
        count: 1,
        creature: {
          kind: "spirit",
          look: "nature-spirit",
          name: "Equinox",
          ...spiritBody("ranger.wilderness-survival", [1, 10]),
          attack: undefined,
          durationSeconds: {
            scaling: { attributeId: "ranger.wilderness-survival", atZero: 30, atTwelve: 198 },
          },
          behaviour: { kind: "idle" },
          aura: { statusId: "equinox", affects: "all", radius: RANGE_NATURE_RITUAL },
          replacedBy: undefined,
          leavesCorpses: undefined,
          onePerOwner: false,
          onDeath: "vanish",
          ownerDisableOnDeath: undefined,
          deathBurst: undefined,
          onDeathInRange: undefined,
        },
      },
    ],
  },
  {
    id: "ranger.archers-signet",
    name: "Archer's Signet",
    gwId: 1200,
    type: "signet",
    elite: true,
    profession: "ranger",
    attributeId: "ranger.expertise",
    cost: undefined,
    activationSeconds: 1,
    rechargeSeconds: 12,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "For 1...24 seconds, conditions you apply while wielding a bow last
    // 150% longer": the status's, 19.4 s at rank 12.
    effects: [
      {
        kind: "apply-status",
        statusId: "archers-signet",
        durationSeconds: {
          scaling: { attributeId: "ranger.expertise", atZero: 1, atTwelve: 19.4 },
        },
      },
    ],
  },
  /* ---------------------------------------------------------------------- */
  /* Mechanics (#2501)                                                      */
  /* ---------------------------------------------------------------------- */
  {
    id: "ranger.storms-embrace",
    name: "Storm's Embrace",
    gwId: 1474,
    type: "stance",
    elite: false,
    profession: "ranger",
    attributeId: undefined,
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0,
    rechargeSeconds: 30,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "For 10 seconds, you move 25% faster. This stance is refreshed
    // whenever you take Elemental damage": both the stance's.
    effects: [
      {
        kind: "apply-status",
        statusId: "storms-embrace",
        durationSeconds: { flat: 10 },
      },
    ],
  },
];
