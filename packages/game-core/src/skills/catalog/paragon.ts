import { AREA_EARSHOT, AREA_NEARBY, RANGE_MELEE, RANGE_SPELL } from "../../distances.js";
import { WEAPONS } from "../../equipment/weapons.js";
import type { Skill } from "../types.js";

export const PARAGON_SKILLS: readonly Skill[] = [
  {
    id: "paragon.wild-throw",
    name: "Wild Throw",
    gwId: 1605,
    type: "attack",
    elite: false,
    profession: "paragon",
    attributeId: "paragon.spear-mastery",
    cost: { kind: "adrenaline", amount: 7 },
    activationSeconds: 0,
    rechargeSeconds: 0,
    range: WEAPONS.spear.range,
    target: "single-enemy",
    // "All of your non-spear attack skills are disabled for 3 seconds"
    // waits for disabled skills (#469). It never matters to a bar with
    // only spear attacks.
    attack: {
      weapon: "spear",
      weaponDamage: 1,
      bonusDamage: {
        scaling: { attributeId: "paragon.spear-mastery", atZero: 5, atTwelve: 17 },
      },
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
    // "...and any Stance being used by your target ends."
    effects: [{ kind: "remove-status", category: "stance", count: 1 }],
  },
  {
    id: "paragon.cruel-spear",
    name: "Cruel Spear",
    gwId: 1548,
    type: "attack",
    elite: true,
    profession: "paragon",
    attributeId: "paragon.spear-mastery",
    cost: { kind: "adrenaline", amount: 6 },
    activationSeconds: 0,
    rechargeSeconds: 0,
    range: WEAPONS.spear.range,
    target: "single-enemy",
    attack: {
      weapon: "spear",
      weaponDamage: 1,
      bonusDamage: {
        scaling: { attributeId: "paragon.spear-mastery", atZero: 10, atTwelve: 42 },
      },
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
    // "If it hits a non-moving target, you inflict a Deep Wound for
    // 5...17...20 seconds": read as the spear lands (#921).
    effects: [
      {
        kind: "if",
        condition: { kind: "target-not-moving" },
        effects: [
          {
            kind: "apply-status",
            statusId: "deep-wound",
            durationSeconds: {
              scaling: { attributeId: "paragon.spear-mastery", atZero: 5, atTwelve: 17 },
            },
          },
        ],
      },
    ],
  },
  {
    id: "paragon.barbed-spear",
    name: "Barbed Spear",
    gwId: 1600,
    type: "attack",
    elite: false,
    profession: "paragon",
    attributeId: "paragon.spear-mastery",
    cost: { kind: "adrenaline", amount: 2 },
    activationSeconds: 0,
    rechargeSeconds: 0,
    range: WEAPONS.spear.range,
    target: "single-enemy",
    attack: {
      weapon: "spear",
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
    // "If this attack hits, your target begins Bleeding for 5...17...20
    // seconds": 17 s, its rank-12 value.
    effects: [
      {
        kind: "apply-status",
        statusId: "bleeding",
        durationSeconds: {
          scaling: { attributeId: "paragon.spear-mastery", atZero: 5, atTwelve: 17 },
        },
      },
    ],
  },
  {
    id: "paragon.maiming-spear",
    name: "Maiming Spear",
    gwId: 2150,
    type: "attack",
    elite: false,
    profession: "paragon",
    attributeId: "paragon.spear-mastery",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0,
    rechargeSeconds: 5,
    range: WEAPONS.spear.range,
    target: "single-enemy",
    attack: {
      weapon: "spear",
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
    // "If your attack hits a Bleeding foe, that foe is Crippled for
    // 5...17...20 seconds": read as the spear lands.
    effects: [
      {
        kind: "if",
        condition: { kind: "target-has-status", statusId: "bleeding" },
        effects: [
          {
            kind: "apply-status",
            statusId: "crippled",
            durationSeconds: {
              scaling: { attributeId: "paragon.spear-mastery", atZero: 5, atTwelve: 17 },
            },
          },
        ],
      },
    ],
  },
  {
    id: "paragon.merciless-spear",
    name: "Merciless Spear",
    gwId: 1603,
    type: "attack",
    elite: false,
    profession: "paragon",
    attributeId: "paragon.spear-mastery",
    cost: { kind: "adrenaline", amount: 6 },
    activationSeconds: 0,
    rechargeSeconds: 0,
    range: WEAPONS.spear.range,
    target: "single-enemy",
    attack: {
      weapon: "spear",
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
    // "If this attack hits a foe with less than 50% Health, that foe
    // suffers from a Deep Wound for 5...17...20 seconds": read after the
    // spear's own damage has landed.
    effects: [
      {
        kind: "if",
        condition: { kind: "target-health-below", fraction: 0.5 },
        effects: [
          {
            kind: "apply-status",
            statusId: "deep-wound",
            durationSeconds: {
              scaling: { attributeId: "paragon.spear-mastery", atZero: 5, atTwelve: 17 },
            },
          },
        ],
      },
    ],
  },
  {
    id: "paragon.stunning-strike",
    name: "Stunning Strike",
    gwId: 1602,
    type: "attack",
    elite: true,
    profession: "paragon",
    attributeId: "paragon.spear-mastery",
    cost: { kind: "adrenaline", amount: 8 },
    activationSeconds: 0,
    rechargeSeconds: 0,
    range: WEAPONS.spear.range,
    target: "single-enemy",
    attack: {
      weapon: "spear",
      weaponDamage: 1,
      bonusDamage: {
        scaling: { attributeId: "paragon.spear-mastery", atZero: 10, atTwelve: 42 },
      },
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
    // "If it hits a foe suffering from a Condition, that foe is also Dazed
    // for 4...9...10 seconds": 9 s, read after the spear has landed.
    effects: [
      {
        kind: "if",
        condition: { kind: "target-has", category: "condition" },
        effects: [
          {
            kind: "apply-status",
            statusId: "dazed",
            durationSeconds: {
              scaling: { attributeId: "paragon.spear-mastery", atZero: 4, atTwelve: 8.8 },
            },
          },
        ],
      },
    ],
  },
  {
    id: "paragon.harriers-toss",
    name: "Harrier's Toss",
    gwId: 1549,
    type: "attack",
    elite: false,
    profession: "paragon",
    attributeId: "paragon.spear-mastery",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 1,
    rechargeSeconds: 10,
    range: WEAPONS.spear.range,
    target: "single-enemy",
    // "If this attack hits a moving foe, it deals an additional
    // 5...33...40 damage": one packet with the +17, read as the spear
    // lands on `moving`, one tick late (#921).
    attack: {
      weapon: "spear",
      weaponDamage: 1,
      bonusDamage: {
        scaling: { attributeId: "paragon.spear-mastery", atZero: 5, atTwelve: 17 },
      },
      conditionalBonus: {
        condition: { kind: "target-moving" },
        amount: { scaling: { attributeId: "paragon.spear-mastery", atZero: 5, atTwelve: 33 } },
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
    id: "paragon.fall-back",
    name: '"Fall Back!"',
    gwId: 1595,
    type: "shout",
    elite: false,
    profession: "paragon",
    attributeId: "paragon.command",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 0,
    rechargeSeconds: 25,
    range: RANGE_SPELL,
    target: "self",
    // "All allies within earshot", the shouter among them.
    area: {
      radius: AREA_EARSHOT,
      origin: "caster",
      affects: "allies",
      maxTargets: undefined,
      includesCaster: true,
    },
    attack: undefined,
    // 13 Health per second while moving and 33% faster for 9 seconds,
    // ending on a hit: its rank-12 numbers, in the status.
    effects: [
      {
        kind: "apply-status",
        statusId: "fall-back",
        durationSeconds: { scaling: { attributeId: "paragon.command", atZero: 4, atTwelve: 8.8 } },
      },
    ],
  },
  {
    id: "paragon.stand-your-ground",
    name: '"Stand Your Ground!"',
    gwId: 1589,
    type: "shout",
    elite: false,
    profession: "paragon",
    attributeId: "paragon.command",
    cost: { kind: "energy", amount: 15 },
    activationSeconds: 0,
    rechargeSeconds: 30,
    range: RANGE_SPELL,
    target: "self",
    // "All party members within earshot", the shouter among them.
    area: {
      radius: AREA_EARSHOT,
      origin: "caster",
      affects: "allies",
      maxTargets: undefined,
      includesCaster: true,
    },
    attack: undefined,
    // +24 armor when not moving for 17 seconds, ending if its bearer
    // attacks: its rank-12 numbers, in the status.
    effects: [
      {
        kind: "apply-status",
        statusId: "stand-your-ground",
        durationSeconds: { scaling: { attributeId: "paragon.command", atZero: 5, atTwelve: 17 } },
      },
    ],
  },
  {
    id: "paragon.incoming",
    name: '"Incoming!"',
    gwId: 1596,
    type: "shout",
    elite: true,
    profession: "paragon",
    attributeId: "paragon.command",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 0,
    rechargeSeconds: 25,
    range: RANGE_SPELL,
    target: "self",
    // "All allies within earshot", the shouter among them.
    area: {
      radius: AREA_EARSHOT,
      origin: "caster",
      affects: "allies",
      maxTargets: undefined,
      includesCaster: true,
    },
    attack: undefined,
    // 33% faster and 13 Health per second while moving for 9 seconds:
    // its rank-12 numbers, in the status (#956).
    effects: [
      {
        kind: "apply-status",
        statusId: "incoming",
        durationSeconds: { scaling: { attributeId: "paragon.command", atZero: 4, atTwelve: 8.8 } },
      },
    ],
  },
  {
    id: "paragon.make-haste",
    name: '"Make Haste!"',
    gwId: 1591,
    type: "shout",
    elite: false,
    profession: "paragon",
    attributeId: "paragon.command",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0,
    rechargeSeconds: 10,
    range: RANGE_SPELL,
    target: "single-other-ally",
    attack: undefined,
    // "For 5...17...20 seconds, target other ally moves 33% faster. This
    // skill ends if that ally successfully hits with an attack." (#956)
    effects: [
      {
        kind: "apply-status",
        statusId: "make-haste",
        durationSeconds: { scaling: { attributeId: "paragon.command", atZero: 5, atTwelve: 17 } },
      },
    ],
  },

  /* ---------------------------------------------------------------------- */
  /* Chants and weapon spells (#758)                                         */
  /* ---------------------------------------------------------------------- */

  {
    id: "paragon.anthem-of-flame",
    name: "Anthem of Flame",
    gwId: 1557,
    type: "chant",
    elite: false,
    profession: "paragon",
    attributeId: "paragon.leadership",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 1,
    rechargeSeconds: 10,
    range: RANGE_SPELL,
    target: "self",
    // "Each party member within earshot", the chanter among them.
    area: {
      radius: AREA_EARSHOT,
      origin: "caster",
      affects: "allies",
      maxTargets: undefined,
      includesCaster: true,
    },
    attack: undefined,
    // "For 10 seconds, the next attack skill used ... also causes Burning
    // for 1...3...3 seconds": the burning is the status's `nextAttackSkill`.
    effects: [{ kind: "apply-status", statusId: "anthem-of-flame", durationSeconds: { flat: 10 } }],
  },
  {
    id: "paragon.defensive-anthem",
    name: "Defensive Anthem",
    gwId: 1555,
    type: "chant",
    elite: true,
    profession: "paragon",
    attributeId: "paragon.leadership",
    cost: { kind: "energy", amount: 15 },
    activationSeconds: 2,
    rechargeSeconds: 15,
    range: RANGE_SPELL,
    target: "self",
    // "Each party member within earshot", the chanter among them.
    area: {
      radius: AREA_EARSHOT,
      origin: "caster",
      affects: "allies",
      maxTargets: undefined,
      includesCaster: true,
    },
    attack: undefined,
    // A 50% block for 9 seconds, ending on a member's attack-skill hit:
    // its rank-12 numbers, in the status (#956).
    effects: [
      {
        kind: "apply-status",
        statusId: "defensive-anthem",
        durationSeconds: {
          scaling: { attributeId: "paragon.leadership", atZero: 4, atTwelve: 8.8 },
        },
      },
    ],
  },
  {
    id: "paragon.song-of-restoration",
    name: "Song of Restoration",
    gwId: 1771,
    type: "chant",
    elite: true,
    profession: "paragon",
    attributeId: "paragon.motivation",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 1,
    rechargeSeconds: 20,
    range: RANGE_SPELL,
    target: "self",
    // "Each party member within earshot", the chanter among them.
    area: {
      radius: AREA_EARSHOT,
      origin: "caster",
      affects: "allies",
      maxTargets: undefined,
      includesCaster: true,
    },
    attack: undefined,
    // "For 10 seconds, the next time each party member within earshot uses
    // a Skill, that party member gains 45...97...110 Health" (PvP, #999):
    // 97 at rank 12, in the status. A heal, not a gain, as the fandom's
    // anomaly note has it, so Deep Wound cuts it. The chanter's own cast
    // does not use it up: its next skill does.
    effects: [
      { kind: "apply-status", statusId: "song-of-restoration", durationSeconds: { flat: 10 } },
    ],
  },
  {
    id: "paragon.aggressive-refrain",
    name: "Aggressive Refrain",
    gwId: 1774,
    type: "echo",
    elite: false,
    profession: "paragon",
    attributeId: "paragon.leadership",
    cost: { kind: "energy", amount: 15 },
    activationSeconds: 1,
    rechargeSeconds: 20,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "For 5...25 seconds, you attack 25% faster but have -20 armor. This
    // echo is reapplied every time a chant or shout ends on you": 21 s at
    // rank 12.
    effects: [
      {
        kind: "apply-status",
        statusId: "aggressive-refrain",
        durationSeconds: {
          scaling: { attributeId: "paragon.leadership", atZero: 5, atTwelve: 21 },
        },
      },
    ],
  },
  {
    id: "paragon.blazing-finale",
    name: "Blazing Finale",
    gwId: 1575,
    type: "echo",
    elite: false,
    profession: "paragon",
    attributeId: "paragon.leadership",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 1,
    rechargeSeconds: 8,
    range: RANGE_SPELL,
    target: "single-ally-not-spirit",
    attack: undefined,
    // "For 10...35 seconds, whenever a chant or shout ends on target
    // non-spirit ally, all foes adjacent to that ally are set on Fire for
    // 1...5 seconds" (PvP): 30 s and 4 s at rank 12.
    effects: [
      {
        kind: "apply-status",
        statusId: "blazing-finale",
        durationSeconds: {
          scaling: { attributeId: "paragon.leadership", atZero: 10, atTwelve: 30 },
        },
      },
    ],
  },
  {
    id: "paragon.burning-refrain",
    name: "Burning Refrain",
    gwId: 1576,
    type: "echo",
    elite: false,
    profession: "paragon",
    attributeId: "paragon.leadership",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 1,
    rechargeSeconds: 10,
    range: RANGE_SPELL,
    target: "single-ally-not-spirit",
    attack: undefined,
    // "For 20 seconds, if target non-spirit ally hits a foe with more Health
    // than that ally, that foe is set on Fire for 1...3 seconds. This echo
    // is reapplied every time a chant or shout ends on that ally": 3 s at
    // rank 12.
    effects: [{ kind: "apply-status", statusId: "burning-refrain", durationSeconds: { flat: 20 } }],
  },
  {
    id: "paragon.enduring-harmony",
    name: "Enduring Harmony",
    gwId: 1574,
    type: "echo",
    elite: false,
    profession: "paragon",
    attributeId: "paragon.leadership",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 1,
    rechargeSeconds: 10,
    range: RANGE_SPELL,
    target: "single-ally-not-spirit",
    attack: undefined,
    // "For 10...35 seconds, chants and shouts last 50% longer on target
    // non-spirit ally": 30 s at rank 12.
    effects: [
      {
        kind: "apply-status",
        statusId: "enduring-harmony",
        durationSeconds: {
          scaling: { attributeId: "paragon.leadership", atZero: 10, atTwelve: 30 },
        },
      },
    ],
  },
  {
    id: "paragon.finale-of-restoration",
    name: "Finale of Restoration",
    gwId: 1577,
    type: "echo",
    elite: false,
    profession: "paragon",
    attributeId: "paragon.motivation",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 1,
    rechargeSeconds: 10,
    range: RANGE_SPELL,
    target: "single-ally-not-spirit",
    attack: undefined,
    // "For 10...35 seconds, the next 5 times that a chant or shout ends on
    // target non-spirit ally, that ally is healed for 15...75 Health"
    // (PvP): 30 s at rank 12.
    effects: [
      {
        kind: "apply-status",
        statusId: "finale-of-restoration",
        durationSeconds: {
          scaling: { attributeId: "paragon.motivation", atZero: 10, atTwelve: 30 },
        },
      },
    ],
  },
  {
    id: "paragon.hasty-refrain",
    name: "Hasty Refrain",
    gwId: 2075,
    type: "echo",
    elite: false,
    profession: "paragon",
    attributeId: "paragon.leadership",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 1,
    rechargeSeconds: 10,
    range: RANGE_SPELL,
    target: "single-ally",
    attack: undefined,
    // "For 8...20 seconds, target ally moves 25% faster. This echo is
    // reapplied every time a chant or shout ends on that ally": 18 s at
    // rank 12. A spirit may wear it.
    effects: [
      {
        kind: "apply-status",
        statusId: "hasty-refrain",
        durationSeconds: {
          scaling: { attributeId: "paragon.leadership", atZero: 8, atTwelve: 17.6 },
        },
      },
    ],
  },
  {
    id: "paragon.mending-refrain",
    name: "Mending Refrain",
    gwId: 1578,
    type: "echo",
    elite: false,
    profession: "paragon",
    attributeId: "paragon.motivation",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 1,
    rechargeSeconds: 8,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "For 15 seconds, you have +2...3 Health regeneration. This echo is
    // reapplied every time a chant or shout ends on you" (PvP): +3 at rank
    // 12.
    effects: [{ kind: "apply-status", statusId: "mending-refrain", durationSeconds: { flat: 15 } }],
  },
  {
    id: "paragon.purifying-finale",
    name: "Purifying Finale",
    gwId: 1579,
    type: "echo",
    elite: false,
    profession: "paragon",
    attributeId: "paragon.motivation",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0.25,
    rechargeSeconds: 5,
    range: RANGE_SPELL,
    target: "single-ally-not-spirit",
    attack: undefined,
    // "For 10...35 seconds, target non-spirit ally loses 1 condition
    // whenever a chant or shout ends on that ally": 30 s at rank 12.
    effects: [
      {
        kind: "apply-status",
        statusId: "purifying-finale",
        durationSeconds: {
          scaling: { attributeId: "paragon.motivation", atZero: 10, atTwelve: 30 },
        },
      },
    ],
  },
  {
    id: "paragon.bladeturn-refrain",
    name: "Bladeturn Refrain",
    gwId: 1580,
    type: "echo",
    elite: false,
    profession: "paragon",
    attributeId: "paragon.command",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 1,
    rechargeSeconds: 8,
    range: RANGE_SPELL,
    target: "single-ally-not-spirit",
    attack: undefined,
    // "For 20 seconds, target non-spirit ally has +10...40 armor against
    // slashing damage. This echo is reapplied every time a chant or shout
    // ends on that ally" (PvP, #1485): +34 at rank 12.
    effects: [
      { kind: "apply-status", statusId: "bladeturn-refrain", durationSeconds: { flat: 20 } },
    ],
  },
  {
    id: "paragon.energizing-finale",
    name: "Energizing Finale",
    gwId: 1775,
    type: "echo",
    elite: false,
    profession: "paragon",
    attributeId: "paragon.motivation",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 1,
    rechargeSeconds: 5,
    range: RANGE_SPELL,
    target: "single-ally-not-spirit",
    attack: undefined,
    // "For 10...35 seconds, whenever a shout or chant ends on target
    // non-spirit ally, that ally gains 1...2 Energy" (#1485): 30 s and 2 at
    // rank 12.
    effects: [
      {
        kind: "apply-status",
        statusId: "energizing-finale",
        durationSeconds: {
          scaling: { attributeId: "paragon.motivation", atZero: 10, atTwelve: 30 },
        },
      },
    ],
  },
  {
    id: "paragon.soldiers-fury",
    name: "Soldier's Fury",
    gwId: 1773,
    type: "echo",
    elite: true,
    profession: "paragon",
    attributeId: "paragon.leadership",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 1,
    rechargeSeconds: 5,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "For 10...35 seconds, if you are under the effects of a chant or a
    // shout, you attack 33% faster and gain 33% more adrenaline, but you
    // have -20 armor" (#1485): 30 s at rank 12.
    effects: [
      {
        kind: "apply-status",
        statusId: "soldiers-fury",
        durationSeconds: {
          scaling: { attributeId: "paragon.leadership", atZero: 10, atTwelve: 30 },
        },
      },
    ],
  },

  /* ---------------------------------------------------------------------- */
  /* Paragon chants 2 (#1483): the next skill of a kind                      */
  /* ---------------------------------------------------------------------- */

  {
    id: "paragon.zealous-anthem",
    name: "Zealous Anthem",
    gwId: 1561,
    type: "chant",
    elite: false,
    profession: "paragon",
    attributeId: "paragon.motivation",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 1,
    rechargeSeconds: 10,
    range: RANGE_SPELL,
    target: "self",
    // "Each ally within earshot", the chanter among them.
    area: {
      radius: AREA_EARSHOT,
      origin: "caster",
      affects: "allies",
      maxTargets: undefined,
      includesCaster: true,
    },
    attack: undefined,
    // "For 10 seconds, the next time each ally within earshot uses an attack
    // skill, that ally gains 1...8 Energy": 7 at rank 12, in the status.
    effects: [{ kind: "apply-status", statusId: "zealous-anthem", durationSeconds: { flat: 10 } }],
  },
  {
    id: "paragon.aria-of-zeal",
    name: "Aria of Zeal",
    gwId: 1562,
    type: "chant",
    elite: false,
    profession: "paragon",
    attributeId: "paragon.motivation",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 1,
    rechargeSeconds: 10,
    range: RANGE_SPELL,
    target: "self",
    // "Each ally within earshot", the chanter among them.
    area: {
      radius: AREA_EARSHOT,
      origin: "caster",
      affects: "allies",
      maxTargets: undefined,
      includesCaster: true,
    },
    attack: undefined,
    // "For 10 seconds, the next time each ally within earshot uses a spell,
    // that ally gains 1...6 Energy": 5 at rank 12, in the status.
    effects: [{ kind: "apply-status", statusId: "aria-of-zeal", durationSeconds: { flat: 10 } }],
  },
  {
    id: "paragon.lyric-of-zeal",
    name: "Lyric of Zeal",
    gwId: 1563,
    type: "chant",
    elite: false,
    profession: "paragon",
    attributeId: "paragon.motivation",
    cost: { kind: "adrenaline", amount: 6 },
    activationSeconds: 1,
    rechargeSeconds: 0,
    range: RANGE_SPELL,
    target: "self",
    // "Each ally within earshot", the chanter among them.
    area: {
      radius: AREA_EARSHOT,
      origin: "caster",
      affects: "allies",
      maxTargets: undefined,
      includesCaster: true,
    },
    attack: undefined,
    // "For 10 seconds, the next time each ally within earshot uses a signet,
    // that ally gains 1...8 Energy": 7 at rank 12, in the status.
    effects: [{ kind: "apply-status", statusId: "lyric-of-zeal", durationSeconds: { flat: 10 } }],
  },
  {
    id: "paragon.aria-of-restoration",
    name: "Aria of Restoration",
    gwId: 1566,
    type: "chant",
    elite: false,
    profession: "paragon",
    attributeId: "paragon.motivation",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 1,
    rechargeSeconds: 10,
    range: RANGE_SPELL,
    target: "self",
    // "Each ally within earshot", the chanter among them.
    area: {
      radius: AREA_EARSHOT,
      origin: "caster",
      affects: "allies",
      maxTargets: undefined,
      includesCaster: true,
    },
    attack: undefined,
    // "For 10 seconds, the next time each party member within earshot uses a
    // spell, that party member gains 30...90 Health": 78 at rank 12, in the
    // status.
    effects: [
      { kind: "apply-status", statusId: "aria-of-restoration", durationSeconds: { flat: 10 } },
    ],
  },
  {
    id: "paragon.chorus-of-restoration",
    name: "Chorus of Restoration",
    gwId: 1565,
    type: "chant",
    elite: false,
    profession: "paragon",
    attributeId: "paragon.motivation",
    cost: { kind: "adrenaline", amount: 4 },
    activationSeconds: 1,
    rechargeSeconds: 5,
    range: RANGE_SPELL,
    target: "self",
    // "Each ally within earshot", the chanter among them.
    area: {
      radius: AREA_EARSHOT,
      origin: "caster",
      affects: "allies",
      maxTargets: undefined,
      includesCaster: true,
    },
    attack: undefined,
    // "For 10 seconds, the next time each ally within earshot uses a shout or
    // chant, that ally is healed for 30...90 Health": 78 at rank 12, in the
    // status. Its own cast is not one: the status lands after the use.
    effects: [
      { kind: "apply-status", statusId: "chorus-of-restoration", durationSeconds: { flat: 10 } },
    ],
  },
  {
    id: "paragon.lyric-of-purification",
    name: "Lyric of Purification",
    gwId: 1772,
    type: "chant",
    elite: false,
    profession: "paragon",
    attributeId: "paragon.motivation",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 1,
    rechargeSeconds: 10,
    range: RANGE_SPELL,
    target: "self",
    // "Each ally within earshot", the chanter among them.
    area: {
      radius: AREA_EARSHOT,
      origin: "caster",
      affects: "allies",
      maxTargets: undefined,
      includesCaster: true,
    },
    attack: undefined,
    // "For 5...20 seconds, the next time each ally within earshot uses a
    // signet, that ally loses 1 condition": 17 s at rank 12.
    effects: [
      {
        kind: "apply-status",
        statusId: "lyric-of-purification",
        durationSeconds: {
          scaling: { attributeId: "paragon.motivation", atZero: 5, atTwelve: 17 },
        },
      },
    ],
  },
  {
    id: "paragon.song-of-purification",
    name: "Song of Purification",
    gwId: 1570,
    type: "chant",
    elite: true,
    profession: "paragon",
    attributeId: "paragon.motivation",
    cost: { kind: "adrenaline", amount: 3 },
    activationSeconds: 2,
    rechargeSeconds: 0,
    range: RANGE_SPELL,
    target: "self",
    // "Each ally within earshot", the chanter among them.
    area: {
      radius: AREA_EARSHOT,
      origin: "caster",
      affects: "allies",
      maxTargets: undefined,
      includesCaster: true,
    },
    attack: undefined,
    // "For 20 seconds, the next 1...6 skills used by each ally within
    // earshot remove 1 condition from that ally": 5 skills at rank 12, in
    // the status.
    effects: [
      { kind: "apply-status", statusId: "song-of-purification", durationSeconds: { flat: 20 } },
    ],
  },
  {
    id: "paragon.hexbreaker-aria",
    name: "Hexbreaker Aria",
    gwId: 1571,
    type: "chant",
    elite: false,
    profession: "paragon",
    attributeId: undefined,
    cost: { kind: "adrenaline", amount: 8 },
    activationSeconds: 2,
    rechargeSeconds: 0,
    range: RANGE_SPELL,
    target: "self",
    // "Each ally within earshot", the chanter among them.
    area: {
      radius: AREA_EARSHOT,
      origin: "caster",
      affects: "allies",
      maxTargets: undefined,
      includesCaster: true,
    },
    attack: undefined,
    // "For 10 seconds, the next time each ally within earshot casts a spell,
    // that ally loses 1 hex". No attribute.
    effects: [{ kind: "apply-status", statusId: "hexbreaker-aria", durationSeconds: { flat: 10 } }],
  },
  {
    id: "paragon.anthem-of-fury",
    name: "Anthem of Fury",
    gwId: 1553,
    type: "chant",
    elite: true,
    profession: "paragon",
    attributeId: "paragon.leadership",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 1,
    rechargeSeconds: 10,
    range: RANGE_SPELL,
    target: "self",
    // "Each ally within earshot", the chanter among them.
    area: {
      radius: AREA_EARSHOT,
      origin: "caster",
      affects: "allies",
      maxTargets: undefined,
      includesCaster: true,
    },
    attack: undefined,
    // "For 10 seconds, all party members within earshot gain 2...5 strikes
    // of adrenaline the next time they use an attack skill": 4 at rank 12,
    // in the status.
    effects: [{ kind: "apply-status", statusId: "anthem-of-fury", durationSeconds: { flat: 10 } }],
  },
  {
    id: "paragon.anthem-of-weariness",
    name: "Anthem of Weariness",
    gwId: 2017,
    type: "chant",
    elite: false,
    profession: "paragon",
    attributeId: "paragon.command",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 1,
    rechargeSeconds: 10,
    range: RANGE_SPELL,
    target: "self",
    // "Each ally within earshot", the chanter among them.
    area: {
      radius: AREA_EARSHOT,
      origin: "caster",
      affects: "allies",
      maxTargets: undefined,
      includesCaster: true,
    },
    attack: undefined,
    // "For 8 seconds, the next attack skill used by each ally within earshot
    // also causes Weakness for 1...16 seconds": 13 s at rank 12, the status's
    // `nextAttackSkill`.
    effects: [
      { kind: "apply-status", statusId: "anthem-of-weariness", durationSeconds: { flat: 8 } },
    ],
  },
  {
    id: "paragon.crippling-anthem",
    name: "Crippling Anthem",
    gwId: 1554,
    type: "chant",
    elite: true,
    profession: "paragon",
    attributeId: "paragon.command",
    cost: { kind: "adrenaline", amount: 3 },
    activationSeconds: 1,
    rechargeSeconds: 0,
    range: RANGE_SPELL,
    target: "self",
    // "Each ally within earshot", the chanter among them.
    area: {
      radius: AREA_EARSHOT,
      origin: "caster",
      affects: "allies",
      maxTargets: undefined,
      includesCaster: true,
    },
    attack: undefined,
    // "For 10 seconds, the next attack skill used by each ally within earshot
    // causes Crippling for 5...15 seconds": 13 s at rank 12, the status's
    // `nextAttackSkill`.
    effects: [
      { kind: "apply-status", statusId: "crippling-anthem", durationSeconds: { flat: 10 } },
    ],
  },
  {
    id: "paragon.anthem-of-disruption",
    name: "Anthem of Disruption",
    gwId: 2018,
    type: "chant",
    elite: false,
    profession: "paragon",
    attributeId: "paragon.command",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 2,
    rechargeSeconds: 15,
    range: RANGE_SPELL,
    target: "self",
    // "Each ally within earshot", the chanter among them.
    area: {
      radius: AREA_EARSHOT,
      origin: "caster",
      affects: "allies",
      maxTargets: undefined,
      includesCaster: true,
    },
    attack: undefined,
    // "For 1...10 seconds, the next attack skill used by each ally within
    // earshot also interrupts an action" (PvP): 8 s at rank 12. The
    // interrupt is the status's `nextAttackSkill`.
    effects: [
      {
        kind: "apply-status",
        statusId: "anthem-of-disruption",
        durationSeconds: { scaling: { attributeId: "paragon.command", atZero: 1, atTwelve: 8.2 } },
      },
    ],
  },

  /* ---------------------------------------------------------------------- */
  /* Paragon chants 3 (#1505): how the next skill goes                       */
  /* ---------------------------------------------------------------------- */

  {
    id: "paragon.song-of-concentration",
    name: "Song of Concentration",
    gwId: 1567,
    type: "chant",
    elite: false,
    profession: "paragon",
    attributeId: undefined,
    cost: { kind: "adrenaline", amount: 8 },
    activationSeconds: 2,
    rechargeSeconds: 5,
    range: RANGE_SPELL,
    target: "self",
    // "Each ally within earshot", the chanter among them.
    area: {
      radius: AREA_EARSHOT,
      origin: "caster",
      affects: "allies",
      maxTargets: undefined,
      includesCaster: true,
    },
    attack: undefined,
    // "For 10 seconds, the next skill used by each ally within earshot
    // cannot be interrupted": the status's `nextSkillRule`.
    effects: [
      { kind: "apply-status", statusId: "song-of-concentration", durationSeconds: { flat: 10 } },
    ],
  },
  {
    id: "paragon.anthem-of-guidance",
    name: "Anthem of Guidance",
    gwId: 1568,
    type: "chant",
    elite: true,
    profession: "paragon",
    attributeId: "paragon.command",
    cost: { kind: "adrenaline", amount: 2 },
    activationSeconds: 1,
    rechargeSeconds: 0,
    range: RANGE_SPELL,
    target: "self",
    // "Each ally within earshot", the chanter among them.
    area: {
      radius: AREA_EARSHOT,
      origin: "caster",
      affects: "allies",
      maxTargets: undefined,
      includesCaster: true,
    },
    attack: undefined,
    // "For 10 seconds, the next attack skill used by each party member
    // within earshot cannot be blocked": in PvP the party is the allies.
    effects: [
      { kind: "apply-status", statusId: "anthem-of-guidance", durationSeconds: { flat: 10 } },
    ],
  },
  {
    id: "paragon.energizing-chorus",
    name: "Energizing Chorus",
    gwId: 1569,
    type: "chant",
    elite: false,
    profession: "paragon",
    attributeId: "paragon.motivation",
    cost: { kind: "adrenaline", amount: 3 },
    activationSeconds: 1,
    rechargeSeconds: 0,
    range: RANGE_SPELL,
    target: "self",
    // "Each ally within earshot", the chanter among them.
    area: {
      radius: AREA_EARSHOT,
      origin: "caster",
      affects: "allies",
      maxTargets: undefined,
      includesCaster: true,
    },
    attack: undefined,
    // "For 10 seconds, the next shout or chant used by each ally within
    // earshot costs 3...7 less Energy": 6 at rank 12, in the status.
    effects: [
      { kind: "apply-status", statusId: "energizing-chorus", durationSeconds: { flat: 10 } },
    ],
  },
  {
    id: "paragon.anthem-of-envy",
    name: "Anthem of Envy",
    gwId: 1559,
    type: "chant",
    elite: false,
    profession: "paragon",
    attributeId: "paragon.command",
    cost: { kind: "adrenaline", amount: 6 },
    activationSeconds: 1,
    rechargeSeconds: 6,
    range: RANGE_SPELL,
    target: "self",
    // "Each ally within earshot", the chanter among them.
    area: {
      radius: AREA_EARSHOT,
      origin: "caster",
      affects: "allies",
      maxTargets: undefined,
      includesCaster: true,
    },
    attack: undefined,
    // "For 10 seconds, the next attack skill used by each ally within
    // earshot deals +10...20 damage against foes with more than 50%
    // Health" (PvP, 3148's numbers): 18 at rank 12, in the status.
    effects: [{ kind: "apply-status", statusId: "anthem-of-envy", durationSeconds: { flat: 10 } }],
  },
  {
    id: "paragon.signet-of-return",
    name: "Signet of Return",
    gwId: 1778,
    type: "signet",
    elite: false,
    profession: "paragon",
    attributeId: "paragon.leadership",
    cost: undefined,
    activationSeconds: 4,
    rechargeSeconds: 20,
    range: RANGE_SPELL,
    target: "single-dead-ally",
    attack: undefined,
    // "Resurrect target party member with 5...13...15% Health and
    // 1...3...4% Energy for each party member within earshot." 13% and 3%
    // at Leadership 12; the caster is a party member.
    effects: [
      {
        kind: "resurrect",
        health: {
          kind: "percent",
          percent: { scaling: { attributeId: "paragon.leadership", atZero: 5, atTwelve: 13 } },
        },
        energyPercent: { scaling: { attributeId: "paragon.leadership", atZero: 1, atTwelve: 3.4 } },
        perPartyMemberWithin: AREA_EARSHOT,
        at: "corpse",
      },
    ],
  },

  /* ---------------------------------------------------------------------- */
  /* Paragon command (#923)                                                 */
  /* ---------------------------------------------------------------------- */

  {
    id: "paragon.spear-of-lightning",
    name: "Spear of Lightning",
    gwId: 1551,
    type: "attack",
    elite: false,
    profession: "paragon",
    attributeId: "paragon.spear-mastery",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0,
    rechargeSeconds: 6,
    range: WEAPONS.spear.range,
    target: "single-enemy",
    // "If this attack hits, it deals +10...18...20 lightning damage. This
    // attack has 25% armor penetration." GW1 makes the whole blow one
    // lightning packet, the spear's damage and the bonus alike.
    attack: {
      weapon: "spear",
      weaponDamage: 1,
      bonusDamage: {
        scaling: { attributeId: "paragon.spear-mastery", atZero: 10, atTwelve: 18 },
      },
      conditionalBonus: undefined,
      strikes: 1,
      unblockable: false,
      chain: undefined,
      criticalWhen: undefined,
      damageType: "lightning",
      armorPenetration: 0.25,
      flightSpeed: undefined,
      onCritical: [],
      onFailedToHit: [],
      onBlocked: [],
    },
    effects: [],
  },
  {
    id: "paragon.never-surrender",
    name: '"Never Surrender!"',
    gwId: 1598,
    type: "shout",
    elite: false,
    profession: "paragon",
    attributeId: "paragon.command",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0,
    rechargeSeconds: 20,
    range: RANGE_SPELL,
    target: "self",
    // "All party members within earshot", the shouter among them.
    area: {
      radius: AREA_EARSHOT,
      origin: "caster",
      affects: "allies",
      maxTargets: undefined,
      includesCaster: true,
    },
    attack: undefined,
    // PvP: "...and below 75% Health, gain +1...4...5 Health regeneration"
    // for 10 seconds. Read as it lands; it stays on one healed above.
    effects: [
      {
        kind: "if",
        condition: { kind: "target-health-below", fraction: 0.75 },
        effects: [
          { kind: "apply-status", statusId: "never-surrender", durationSeconds: { flat: 10 } },
        ],
      },
    ],
  },
  {
    id: "paragon.leaders-comfort",
    name: "Leader's Comfort",
    gwId: 1584,
    type: "skill",
    elite: false,
    profession: "paragon",
    attributeId: "paragon.leadership",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 2,
    rechargeSeconds: 8,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "You gain 30...66...75 Health. For each ally within earshot, you
    // also gain +10...18...20 Health (maximum 140 Health)." The caster is
    // one of those allies, as GW1 counts it, and 140 caps the whole heal.
    // A heal, though the text says "gain": the wiki's bug (#3999).
    effects: [
      {
        kind: "heal",
        received: "heal",
        amount: { scaling: { attributeId: "paragon.leadership", atZero: 30, atTwelve: 66 } },
        perAlly: {
          amount: { scaling: { attributeId: "paragon.leadership", atZero: 10, atTwelve: 18 } },
          radius: AREA_EARSHOT,
          max: 140,
        },
      },
    ],
  },

  /* ---------------------------------------------------------------------- */
  /* Paragon spears (#1486)                                                  */
  /* ---------------------------------------------------------------------- */

  {
    id: "paragon.blazing-spear",
    name: "Blazing Spear",
    gwId: 1546,
    type: "attack",
    elite: false,
    profession: "paragon",
    attributeId: "paragon.spear-mastery",
    cost: { kind: "adrenaline", amount: 6 },
    activationSeconds: 0,
    rechargeSeconds: 0,
    range: WEAPONS.spear.range,
    target: "single-enemy",
    attack: {
      weapon: "spear",
      weaponDamage: 1,
      bonusDamage: {
        scaling: { attributeId: "paragon.spear-mastery", atZero: 5, atTwelve: 21 },
      },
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
    // "If this attack hits, it deals +5...25 damage and sets target foe on
    // Fire for 1...3 seconds" (#1486): 3 s, its rank-12 value.
    effects: [
      {
        kind: "apply-status",
        statusId: "burning",
        durationSeconds: {
          scaling: { attributeId: "paragon.spear-mastery", atZero: 1, atTwelve: 2.6 },
        },
      },
    ],
  },
  {
    id: "paragon.mighty-throw",
    name: "Mighty Throw",
    gwId: 1547,
    type: "attack",
    elite: false,
    profession: "paragon",
    attributeId: "paragon.spear-mastery",
    cost: { kind: "adrenaline", amount: 4 },
    activationSeconds: 1,
    rechargeSeconds: 1,
    range: WEAPONS.spear.range,
    target: "single-enemy",
    attack: {
      weapon: "spear",
      weaponDamage: 1,
      bonusDamage: {
        scaling: { attributeId: "paragon.spear-mastery", atZero: 10, atTwelve: 34 },
      },
      conditionalBonus: undefined,
      strikes: 1,
      unblockable: false,
      chain: undefined,
      criticalWhen: undefined,
      damageType: undefined,
      armorPenetration: 0,
      flightSpeed: { multiplier: 3, when: undefined },
      onCritical: [],
      onFailedToHit: [],
      onBlocked: [],
    },
    // "Your spear moves three times faster. If it hits, you deal +10...40
    // damage" (PvP: 1 s recharge, #1486). Fewer moving targets sidestep it.
    effects: [],
  },
  {
    id: "paragon.unblockable-throw",
    name: "Unblockable Throw",
    gwId: 1550,
    type: "attack",
    elite: false,
    profession: "paragon",
    attributeId: "paragon.spear-mastery",
    cost: { kind: "adrenaline", amount: 6 },
    activationSeconds: 1,
    rechargeSeconds: 1,
    range: WEAPONS.spear.range,
    target: "single-enemy",
    attack: {
      weapon: "spear",
      weaponDamage: 1,
      bonusDamage: {
        scaling: { attributeId: "paragon.spear-mastery", atZero: 10, atTwelve: 34 },
      },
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
    // "If this attack hits, you deal +10...40 damage. This attack cannot
    // be blocked" (#1486).
    effects: [],
  },
  {
    id: "paragon.wearying-spear",
    name: "Wearying Spear",
    gwId: 1552,
    type: "attack",
    elite: false,
    profession: "paragon",
    attributeId: "paragon.spear-mastery",
    cost: { kind: "adrenaline", amount: 3 },
    activationSeconds: 0,
    rechargeSeconds: 0,
    range: WEAPONS.spear.range,
    target: "single-enemy",
    attack: {
      weapon: "spear",
      weaponDamage: 1,
      bonusDamage: {
        scaling: { attributeId: "paragon.spear-mastery", atZero: 10, atTwelve: 34 },
      },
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
    // "If this attack hits, you deal +10...40 damage. You are Weakened for
    // 5 seconds" (#1486): only on a hit, as the wiki notes, so a blocked
    // spear weakens no one.
    effects: [{ kind: "caster-gains-status", statusId: "weakness", durationSeconds: 5 }],
  },
  {
    id: "paragon.vicious-attack",
    name: "Vicious Attack",
    gwId: 1601,
    type: "attack",
    elite: false,
    profession: "paragon",
    attributeId: "paragon.spear-mastery",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0,
    rechargeSeconds: 8,
    range: WEAPONS.spear.range,
    target: "single-enemy",
    attack: {
      weapon: "spear",
      weaponDamage: 1,
      bonusDamage: {
        scaling: { attributeId: "paragon.spear-mastery", atZero: 5, atTwelve: 17 },
      },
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
          kind: "apply-status",
          statusId: "deep-wound",
          durationSeconds: {
            scaling: { attributeId: "paragon.spear-mastery", atZero: 5, atTwelve: 13 },
          },
        },
      ],
      onFailedToHit: [],
      onBlocked: [],
    },
    // "If you land a critical hit with this attack, target foe suffers from
    // a Deep Wound for 5...15 seconds" (#1486): 13 s, rolled or forced.
    effects: [],
  },
  {
    id: "paragon.disrupting-throw",
    name: "Disrupting Throw",
    gwId: 1604,
    type: "attack",
    elite: false,
    profession: "paragon",
    attributeId: "paragon.spear-mastery",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0.5,
    rechargeSeconds: 10,
    range: WEAPONS.spear.range,
    target: "single-enemy",
    attack: {
      weapon: "spear",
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
    // "If this attack hits a foe suffering from a condition, that foe is
    // interrupted" (#1486): read as the spear lands.
    effects: [
      {
        kind: "if",
        condition: { kind: "target-has", category: "condition" },
        effects: [{ kind: "interrupt" }],
      },
    ],
  },
  {
    id: "paragon.slayers-spear",
    name: "Slayer's Spear",
    gwId: 1783,
    type: "attack",
    elite: false,
    profession: "paragon",
    attributeId: "paragon.spear-mastery",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 0,
    rechargeSeconds: 4,
    range: WEAPONS.spear.range,
    target: "single-enemy",
    attack: {
      weapon: "spear",
      weaponDamage: 1,
      bonusDamage: {
        scaling: { attributeId: "paragon.spear-mastery", atZero: 5, atTwelve: 21 },
      },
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
    // "If that foe has more Health than you, that foe suffers from a Deep
    // Wound for 5...20 seconds" (#1486): 17 s, read after the spear's damage.
    effects: [
      {
        kind: "if",
        condition: { kind: "target-more-health" },
        effects: [
          {
            kind: "apply-status",
            statusId: "deep-wound",
            durationSeconds: {
              scaling: { attributeId: "paragon.spear-mastery", atZero: 5, atTwelve: 17 },
            },
          },
        ],
      },
    ],
  },
  {
    id: "paragon.swift-javelin",
    name: "Swift Javelin",
    gwId: 1784,
    type: "attack",
    elite: false,
    profession: "paragon",
    attributeId: "paragon.spear-mastery",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0,
    rechargeSeconds: 10,
    range: WEAPONS.spear.range,
    target: "single-enemy",
    // "If you are under the effects of an enchantment, this spear flies
    // twice as fast and cannot be blocked" (#1486): its speed is read at
    // release, its block as it lands, so an enchantment lost in flight
    // keeps the speed but allows the block.
    attack: {
      weapon: "spear",
      weaponDamage: 1,
      bonusDamage: {
        scaling: { attributeId: "paragon.spear-mastery", atZero: 5, atTwelve: 17 },
      },
      conditionalBonus: undefined,
      strikes: 1,
      unblockable: { kind: "caster-has", category: "enchantment" },
      chain: undefined,
      criticalWhen: undefined,
      damageType: undefined,
      armorPenetration: 0,
      flightSpeed: { multiplier: 2, when: { kind: "caster-has", category: "enchantment" } },
      onCritical: [],
      onFailedToHit: [],
      onBlocked: [],
    },
    effects: [],
  },
  {
    id: "paragon.chest-thumper",
    name: "Chest Thumper",
    gwId: 2074,
    type: "attack",
    elite: false,
    profession: "paragon",
    attributeId: "paragon.spear-mastery",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0,
    rechargeSeconds: 5,
    range: WEAPONS.spear.range,
    target: "single-enemy",
    attack: {
      weapon: "spear",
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
    // "If this attack hits a foe with Cracked Armor, that foe suffers a
    // Deep Wound for 5...20 seconds" (#1486): 17 s.
    effects: [
      {
        kind: "if",
        condition: { kind: "target-has-status", statusId: "cracked-armor" },
        effects: [
          {
            kind: "apply-status",
            statusId: "deep-wound",
            durationSeconds: {
              scaling: { attributeId: "paragon.spear-mastery", atZero: 5, atTwelve: 17 },
            },
          },
        ],
      },
    ],
  },
  {
    id: "paragon.spear-of-redemption",
    name: "Spear of Redemption",
    gwId: 2238,
    type: "attack",
    elite: false,
    profession: "paragon",
    attributeId: "paragon.spear-mastery",
    cost: { kind: "adrenaline", amount: 3 },
    activationSeconds: 0,
    rechargeSeconds: 0,
    range: WEAPONS.spear.range,
    target: "single-enemy",
    attack: {
      weapon: "spear",
      weaponDamage: 1,
      bonusDamage: {
        scaling: { attributeId: "paragon.spear-mastery", atZero: 5, atTwelve: 17 },
      },
      conditionalBonus: undefined,
      strikes: 1,
      unblockable: false,
      chain: undefined,
      criticalWhen: undefined,
      damageType: undefined,
      armorPenetration: 0,
      flightSpeed: undefined,
      onCritical: [],
      onFailedToHit: [{ kind: "remove-status", category: "condition", count: 1, from: "caster" }],
      onBlocked: [],
    },
    // "If it fails to hit, you lose one condition" (#1486): blind, a
    // block, a dodge or a wall.
    effects: [],
  },
  {
    id: "paragon.spear-swipe",
    name: "Spear Swipe",
    gwId: 2210,
    type: "attack",
    elite: false,
    profession: "paragon",
    attributeId: "paragon.leadership",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0,
    rechargeSeconds: 20,
    range: RANGE_MELEE,
    target: "single-enemy",
    // "This attack has melee range" (#1486): still a thrown spear, not a
    // melee attack, so it flies and is blocked as a projectile.
    attack: {
      weapon: "spear",
      weaponDamage: 1,
      bonusDamage: {
        scaling: { attributeId: "paragon.leadership", atZero: 5, atTwelve: 17 },
      },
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
    // "...target foe is Dazed for 4...10 seconds": 9 s.
    effects: [
      {
        kind: "apply-status",
        statusId: "dazed",
        durationSeconds: {
          scaling: { attributeId: "paragon.leadership", atZero: 4, atTwelve: 8.8 },
        },
      },
    ],
  },
  {
    id: "paragon.holy-spear",
    name: "Holy Spear",
    gwId: 2209,
    type: "attack",
    elite: false,
    profession: "paragon",
    attributeId: "paragon.spear-mastery",
    cost: { kind: "adrenaline", amount: 4 },
    activationSeconds: 0,
    rechargeSeconds: 0,
    range: WEAPONS.spear.range,
    target: "single-enemy",
    attack: {
      weapon: "spear",
      weaponDamage: 1,
      bonusDamage: {
        scaling: { attributeId: "paragon.spear-mastery", atZero: 5, atTwelve: 17 },
      },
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
    // "If this attack hits, you deal +5...20 damage. If it hits a summoned
    // creature, all nearby foes take 15...90 holy damage, and are set on
    // fire for 3 seconds": +17, and 75 holy.
    effects: [
      {
        kind: "if",
        condition: { kind: "target-is-summoned" },
        effects: [
          {
            kind: "splash",
            hits: "foes",
            radius: AREA_NEARBY,
            maxTargets: undefined,
            effects: [
              {
                kind: "damage",
                type: "holy",
                armorPenetration: 0,
                amount: {
                  scaling: { attributeId: "paragon.spear-mastery", atZero: 15, atTwelve: 75 },
                },
              },
              { kind: "apply-status", statusId: "burning", durationSeconds: { flat: 3 } },
            ],
          },
        ],
      },
    ],
  },

  /* ---------------------------------------------------------------------- */
  /* The not condition (#1670), at rank 12                                  */
  /* ---------------------------------------------------------------------- */
  {
    id: "paragon.signet-of-synergy",
    name: "Signet of Synergy",
    gwId: 1585,
    type: "signet",
    elite: false,
    profession: "paragon",
    attributeId: "paragon.motivation",
    // A signet costs nothing: usable at 0 energy.
    cost: undefined,
    activationSeconds: 1,
    rechargeSeconds: 10,
    range: RANGE_SPELL,
    target: "single-other-ally",
    attack: undefined,
    // "Target other ally is healed for 40...88...100 Health. If you are not
    // under the effects of an enchantment, you are also healed for
    // 40...88...100 Health."
    effects: [
      {
        kind: "heal",
        received: "heal",
        amount: { scaling: { attributeId: "paragon.motivation", atZero: 40, atTwelve: 88 } },
      },
      {
        kind: "if",
        condition: { kind: "caster-lacks", category: "enchantment" },
        effects: [
          {
            kind: "heal",
            received: "heal",
            amount: { scaling: { attributeId: "paragon.motivation", atZero: 40, atTwelve: 88 } },
            recipient: "caster",
          },
        ],
      },
    ],
  },

  /* ---------------------------------------------------------------------- */
  /* Paragon staples 4 (#1677), at rank 12                                  */
  /* ---------------------------------------------------------------------- */
  {
    id: "paragon.go-for-the-eyes",
    name: '"Go for the Eyes!"',
    gwId: 1558,
    type: "shout",
    elite: false,
    profession: "paragon",
    attributeId: "paragon.command",
    cost: { kind: "adrenaline", amount: 4 },
    activationSeconds: 0,
    rechargeSeconds: 4,
    range: RANGE_SPELL,
    target: "self",
    // "...each ally within earshot", the shouter among them.
    area: {
      radius: AREA_EARSHOT,
      origin: "caster",
      affects: "allies",
      maxTargets: undefined,
      includesCaster: true,
    },
    attack: undefined,
    // PvP: "For 10 seconds, the next time each ally within earshot makes an
    // attack, that attack has an additional 30...75% chance to critical":
    // 66% at Command 12, in the status.
    effects: [{ kind: "apply-status", statusId: "go-for-the-eyes", durationSeconds: { flat: 10 } }],
  },
  {
    id: "paragon.never-give-up",
    name: '"Never Give Up!"',
    gwId: 1593,
    type: "shout",
    elite: false,
    profession: "paragon",
    attributeId: "paragon.command",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0,
    rechargeSeconds: 20,
    range: RANGE_SPELL,
    target: "self",
    // "All allies within earshot", the shouter among them.
    area: {
      radius: AREA_EARSHOT,
      origin: "caster",
      affects: "allies",
      maxTargets: undefined,
      includesCaster: true,
    },
    attack: undefined,
    // PvP: "All allies within earshot and below 75% Health gain 1...10
    // Energy."
    effects: [
      {
        kind: "if",
        condition: { kind: "target-health-below", fraction: 0.75 },
        effects: [
          {
            kind: "energy-gain",
            amount: { scaling: { attributeId: "paragon.command", atZero: 1, atTwelve: 8.2 } },
            toTarget: true,
          },
        ],
      },
    ],
  },
  {
    id: "paragon.the-power-is-yours",
    name: '"The Power Is Yours!"',
    gwId: 1782,
    type: "shout",
    elite: true,
    profession: "paragon",
    attributeId: "paragon.motivation",
    cost: { kind: "adrenaline", amount: 4 },
    activationSeconds: 0,
    rechargeSeconds: 0,
    range: RANGE_SPELL,
    target: "self",
    // "All allies within earshot", the shouter among them.
    area: {
      radius: AREA_EARSHOT,
      origin: "caster",
      affects: "allies",
      maxTargets: undefined,
      includesCaster: true,
    },
    attack: undefined,
    // "For 2...4 seconds, all allies within earshot gain 1...2 Energy
    // regeneration": 4 s and 2 pips at Motivation 12, the pips in the status.
    effects: [
      {
        kind: "apply-status",
        statusId: "the-power-is-yours",
        durationSeconds: {
          scaling: { attributeId: "paragon.motivation", atZero: 2, atTwelve: 3.6 },
        },
      },
    ],
  },
  {
    id: "paragon.its-just-a-flesh-wound",
    name: '"It\'s Just a Flesh Wound."',
    gwId: 1599,
    type: "shout",
    elite: true,
    profession: "paragon",
    attributeId: "paragon.motivation",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0,
    rechargeSeconds: 2,
    range: RANGE_SPELL,
    target: "single-other-ally",
    attack: undefined,
    // "Target other ally loses all conditions. If a condition was removed in
    // this way, that ally moves 25% faster for 1...10 seconds": 8 s at
    // Motivation 12. The condition is read before any goes.
    effects: [
      {
        kind: "if",
        condition: { kind: "target-has", category: "condition" },
        effects: [
          {
            kind: "apply-status",
            statusId: "its-just-a-flesh-wound",
            durationSeconds: {
              scaling: { attributeId: "paragon.motivation", atZero: 1, atTwelve: 8.2 },
            },
          },
        ],
      },
      { kind: "remove-status", category: "condition", count: "all" },
    ],
  },
  {
    id: "paragon.focused-anger",
    name: "Focused Anger",
    gwId: 1769,
    type: "skill",
    elite: true,
    profession: "paragon",
    attributeId: "paragon.leadership",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 0,
    rechargeSeconds: 45,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "For 45 seconds, you gain 0...150% more adrenaline": 120% at
    // Leadership 12, in the status.
    effects: [{ kind: "apply-status", statusId: "focused-anger", durationSeconds: { flat: 45 } }],
  },
  {
    id: "paragon.awe",
    name: "Awe",
    gwId: 1573,
    type: "skill",
    elite: false,
    profession: "paragon",
    attributeId: "paragon.leadership",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 0.75,
    rechargeSeconds: 10,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "If this skill hits a knocked-down foe, that foe becomes Dazed for
    // 5...15 seconds": 13 s at Leadership 12. No attack: nothing to miss.
    effects: [
      {
        kind: "if",
        condition: { kind: "target-knocked-down" },
        effects: [
          {
            kind: "apply-status",
            statusId: "dazed",
            durationSeconds: {
              scaling: { attributeId: "paragon.leadership", atZero: 5, atTwelve: 13 },
            },
          },
        ],
      },
    ],
  },
  {
    id: "paragon.glowing-signet",
    name: "Glowing Signet",
    gwId: 1581,
    type: "signet",
    elite: false,
    profession: "paragon",
    attributeId: "paragon.leadership",
    cost: undefined,
    activationSeconds: 0.25,
    rechargeSeconds: 15,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "If target foe is Burning, you gain 5...15 Energy."
    effects: [
      {
        kind: "if",
        condition: { kind: "target-has-status", statusId: "burning" },
        effects: [
          {
            kind: "energy-gain",
            amount: { scaling: { attributeId: "paragon.leadership", atZero: 5, atTwelve: 13 } },
          },
        ],
      },
    ],
  },
  {
    id: "paragon.signet-of-aggression",
    name: "Signet of Aggression",
    gwId: 1776,
    type: "signet",
    elite: false,
    profession: "paragon",
    attributeId: undefined,
    cost: undefined,
    activationSeconds: 1,
    rechargeSeconds: 5,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "If you are under the effects of a shout or chant, you gain 2 strikes
    // of adrenaline." An echo is neither.
    effects: [
      {
        kind: "if",
        condition: {
          kind: "any-of",
          conditions: [
            { kind: "caster-has", category: "shout" },
            { kind: "caster-has", category: "chant" },
          ],
        },
        effects: [{ kind: "adrenaline-gain", strikes: { flat: 2 } }],
      },
    ],
  },
  {
    id: "paragon.remedy-signet",
    name: "Remedy Signet",
    gwId: 1777,
    type: "signet",
    elite: false,
    profession: "paragon",
    attributeId: undefined,
    cost: undefined,
    activationSeconds: 1,
    rechargeSeconds: 4,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "You lose 1 condition."
    effects: [{ kind: "remove-status", category: "condition", count: 1 }],
  },
  // Not enchanted (#1916).
  {
    id: "paragon.natural-temper",
    name: "Natural Temper",
    gwId: 1770,
    type: "skill",
    elite: false,
    profession: "paragon",
    attributeId: "paragon.leadership",
    cost: { kind: "adrenaline", amount: 3 },
    activationSeconds: 0,
    rechargeSeconds: 0,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "For 4...13...15 seconds, you gain 33% more adrenaline while not
    // under the effects of an enchantment."
    effects: [
      {
        kind: "apply-status",
        statusId: "natural-temper",
        durationSeconds: {
          scaling: { attributeId: "paragon.leadership", atZero: 4, atTwelve: 12.8 },
        },
      },
    ],
  },
  // Touch riders (#1966): the PvP split, under its base record's gwId.
  {
    id: "paragon.cant-touch-this",
    name: '"Can\'t Touch This!"',
    gwId: 1780,
    type: "shout",
    elite: false,
    profession: "paragon",
    attributeId: "paragon.command",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0,
    rechargeSeconds: 10,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "For 20 seconds, the next 1...5 touch skills used against you fail"
    // (PvP): 4 at rank 12.
    effects: [{ kind: "apply-status", statusId: "cant-touch-this", durationSeconds: { flat: 20 } }],
  },
  {
    id: "paragon.angelic-bond",
    name: "Angelic Bond",
    gwId: 1587,
    type: "skill",
    elite: true,
    profession: "paragon",
    attributeId: "paragon.leadership",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 1,
    rechargeSeconds: 15,
    range: RANGE_SPELL,
    target: "self",
    // "You and all allies in earshot", the caster among them.
    area: {
      radius: AREA_EARSHOT,
      origin: "caster",
      affects: "allies",
      maxTargets: undefined,
      includesCaster: true,
    },
    attack: undefined,
    // "For 10 seconds, the next time an ally in earshot would take fatal
    // damage, that damage is negated and that ally is healed for 20...200
    // Health; then Angelic Bond ends on all other allies" (#1955): 164 at
    // rank 12, in the status.
    effects: [{ kind: "apply-status", statusId: "angelic-bond", durationSeconds: { flat: 10 } }],
  },
  {
    id: "paragon.godspeed",
    name: "Godspeed",
    gwId: 1556,
    type: "shout",
    elite: false,
    profession: "paragon",
    attributeId: "paragon.command",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 0,
    rechargeSeconds: 30,
    range: RANGE_SPELL,
    target: "self",
    // "Allies in earshot", the shouter among them.
    area: {
      radius: AREA_EARSHOT,
      origin: "caster",
      affects: "allies",
      maxTargets: undefined,
      includesCaster: true,
    },
    attack: undefined,
    // "For 5...20 seconds, allies in earshot move 25% faster while
    // enchanted" (#1955): 17 s at rank 12.
    effects: [
      {
        kind: "apply-status",
        statusId: "godspeed",
        durationSeconds: { scaling: { attributeId: "paragon.command", atZero: 5, atTwelve: 17 } },
      },
    ],
  },
  {
    id: "paragon.lead-the-way",
    name: '"Lead the Way!"',
    gwId: 1590,
    type: "shout",
    elite: false,
    profession: "paragon",
    attributeId: "paragon.leadership",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0,
    rechargeSeconds: 8,
    range: RANGE_SPELL,
    target: "single-ally",
    attack: undefined,
    // "Target ally moves 25% faster for 1...5 seconds for each ally in
    // earshot (maximum 30 seconds)" (#1955): 4 s each at rank 12, the
    // shouter among them.
    effects: [
      {
        kind: "apply-status",
        statusId: "lead-the-way",
        durationSeconds: { flat: 0 },
        per: {
          count: { kind: "allies-within", radius: AREA_EARSHOT },
          amount: { flat: 4 },
          max: { flat: 30 },
        },
      },
    ],
  },
  {
    id: "paragon.help",
    name: '"Help!"',
    gwId: 1594,
    type: "shout",
    elite: false,
    profession: "paragon",
    attributeId: "paragon.command",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0,
    rechargeSeconds: 15,
    range: RANGE_SPELL,
    target: "single-ally-not-spirit",
    attack: undefined,
    // PvP: "Target non-spirit ally gains 5...50 Health. For 1...10
    // seconds, other allies' spells targeting that ally cast 50% faster"
    // (#1955): 41 and 8 s at rank 12.
    effects: [
      {
        kind: "heal",
        received: "gain",
        amount: { scaling: { attributeId: "paragon.command", atZero: 5, atTwelve: 41 } },
      },
      {
        kind: "apply-status",
        statusId: "help",
        durationSeconds: { scaling: { attributeId: "paragon.command", atZero: 1, atTwelve: 8.2 } },
      },
    ],
  },
  {
    id: "paragon.brace-yourself",
    name: '"Brace Yourself!"',
    gwId: 1572,
    type: "shout",
    elite: false,
    profession: "paragon",
    attributeId: "paragon.command",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0,
    rechargeSeconds: 8,
    range: RANGE_SPELL,
    target: "single-other-ally",
    attack: undefined,
    // PvP: "For 5...15 seconds, the next time target other ally would be
    // knocked down, 1 nearby foe takes 15...90 damage instead" (#1955):
    // 13 s and 75 at rank 12, in the status.
    effects: [
      {
        kind: "apply-status",
        statusId: "brace-yourself",
        durationSeconds: { scaling: { attributeId: "paragon.command", atZero: 5, atTwelve: 13 } },
      },
    ],
  },
  // Paragon staples (#2222).
  {
    id: "paragon.song-of-power",
    name: "Song of Power",
    gwId: 1560,
    type: "chant",
    elite: false,
    profession: "paragon",
    attributeId: "paragon.motivation",
    cost: { kind: "energy", amount: 15 },
    activationSeconds: 1,
    rechargeSeconds: 30,
    range: RANGE_SPELL,
    target: "self",
    // "Each ally within earshot", the user among them.
    area: {
      radius: AREA_EARSHOT,
      origin: "caster",
      affects: "allies",
      maxTargets: undefined,
      includesCaster: true,
    },
    attack: undefined,
    // "For 5...20 seconds, each ally within earshot gains 4 Energy
    // regeneration until that ally uses a skill": each ally's ends apart.
    effects: [
      {
        kind: "apply-status",
        statusId: "song-of-power",
        durationSeconds: {
          scaling: { attributeId: "paragon.motivation", atZero: 5, atTwelve: 17 },
        },
      },
    ],
  },
  {
    id: "paragon.ballad-of-restoration",
    name: "Ballad of Restoration",
    gwId: 1564,
    type: "chant",
    elite: false,
    profession: "paragon",
    attributeId: "paragon.motivation",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 1,
    rechargeSeconds: 20,
    range: RANGE_SPELL,
    target: "self",
    // PvP: "each party member within earshot", the user among them.
    area: {
      radius: AREA_EARSHOT,
      origin: "caster",
      affects: "allies",
      maxTargets: undefined,
      includesCaster: true,
    },
    attack: undefined,
    // "For 10 seconds, the next time each party member within earshot takes
    // damage, that party member gains 15...75 Health": 63 at rank 12, in
    // the status.
    effects: [
      { kind: "apply-status", statusId: "ballad-of-restoration", durationSeconds: { flat: 10 } },
    ],
  },
  {
    id: "paragon.leaders-zeal",
    name: "Leader's Zeal",
    gwId: 1583,
    type: "skill",
    elite: false,
    profession: "paragon",
    attributeId: "paragon.motivation",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0,
    rechargeSeconds: 12,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "For each nearby ally, you gain 2...4 Energy (maximum 8...12 Energy)":
    // 4 each, at most 11, at rank 12. You are not your own ally.
    effects: [
      {
        kind: "energy-gain",
        amount: { flat: 0 },
        per: {
          count: { kind: "allies-within", radius: AREA_NEARBY, excludesCaster: true },
          amount: { scaling: { attributeId: "paragon.motivation", atZero: 2, atTwelve: 3.6 } },
          max: { scaling: { attributeId: "paragon.motivation", atZero: 8, atTwelve: 11.2 } },
        },
      },
    ],
  },
  {
    id: "paragon.make-your-time",
    name: '"Make Your Time!"',
    gwId: 1779,
    type: "shout",
    elite: false,
    profession: "paragon",
    attributeId: "paragon.leadership",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 0,
    rechargeSeconds: 10,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "You gain 2 strikes of adrenaline for each party member within earshot
    // (maximum 1...8 adrenaline)": at most 7 strikes at rank 12. Every
    // ally counts, as in GW1; you do not.
    effects: [
      {
        kind: "adrenaline-gain",
        strikes: { flat: 0 },
        per: {
          count: { kind: "allies-within", radius: AREA_EARSHOT, excludesCaster: true },
          amount: { flat: 2 },
          max: { scaling: { attributeId: "paragon.leadership", atZero: 1, atTwelve: 6.6 } },
        },
      },
    ],
  },
  {
    id: "paragon.theyre-on-fire",
    name: '"They\'re on Fire!"',
    gwId: 1597,
    type: "shout",
    elite: false,
    profession: "paragon",
    attributeId: "paragon.leadership",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 0,
    rechargeSeconds: 10,
    range: RANGE_SPELL,
    target: "self",
    // "Party members within earshot", the user among them.
    area: {
      radius: AREA_EARSHOT,
      origin: "caster",
      affects: "allies",
      maxTargets: undefined,
      includesCaster: true,
    },
    attack: undefined,
    // "For 10 seconds, party members within earshot take 5...35% less damage
    // from foes suffering from Burning": 29% at rank 12, in the status.
    effects: [{ kind: "apply-status", statusId: "theyre-on-fire", durationSeconds: { flat: 10 } }],
  },
  {
    id: "paragon.find-their-weakness",
    name: '"Find Their Weakness!"',
    gwId: 1781,
    type: "shout",
    elite: false,
    profession: "paragon",
    attributeId: "paragon.command",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 0,
    rechargeSeconds: 15,
    range: RANGE_SPELL,
    target: "single-ally",
    attack: undefined,
    // PvP: "For 5...20 seconds, the next time target ally criticals, that
    // ally also inflicts a Deep Wound for 5...20 seconds": 17 s, and a 17 s
    // Deep Wound in the status, at rank 12.
    effects: [
      {
        kind: "apply-status",
        statusId: "find-their-weakness",
        durationSeconds: { scaling: { attributeId: "paragon.command", atZero: 5, atTwelve: 17 } },
      },
    ],
  },
  {
    id: "paragon.inspirational-speech",
    name: "Inspirational Speech",
    gwId: 2207,
    type: "skill",
    elite: false,
    profession: "paragon",
    attributeId: "paragon.motivation",
    cost: { kind: "energy", amount: 5 },
    // "You lose all adrenaline": the Paragon's pools empty as it is used.
    losesAllAdrenaline: true,
    activationSeconds: 0,
    // GW1 Aftercast delay: one of the skills without an activation time that has it.
    aftercast: true,
    rechargeSeconds: 10,
    range: RANGE_SPELL,
    target: "single-other-ally",
    attack: undefined,
    // Staples (#2413). "...target other ally gains 1...8 strikes of
    // adrenaline": 6.6 at rank 12, at the Paragon's Motivation; each of
    // the ally's adrenal skills capped at its cost, none if it has none.
    effects: [
      {
        kind: "adrenaline-gain",
        strikes: { scaling: { attributeId: "paragon.motivation", atZero: 1, atTwelve: 6.6 } },
        recipient: "target",
      },
    ],
  },
  /* ---------------------------------------------------------------------- */
  /* Mechanics (#2479)                                                      */
  /* ---------------------------------------------------------------------- */
  {
    id: "paragon.we-shall-return",
    name: '"We Shall Return!"',
    gwId: 1592,
    type: "shout",
    elite: false,
    profession: "paragon",
    attributeId: "paragon.command",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0,
    rechargeSeconds: 15,
    range: RANGE_SPELL,
    target: "self",
    // "Party members within earshot", the shouter among them.
    area: {
      radius: AREA_EARSHOT,
      origin: "caster",
      affects: "allies",
      maxTargets: undefined,
      includesCaster: true,
    },
    attack: undefined,
    // The base record; its numbers are the PvP split's (3033). "For 10
    // seconds, whenever party members within earshot use a resurrection
    // skill, their fallen allies return with 10...75% more Health and
    // 5...50% more Energy": the status's.
    effects: [{ kind: "apply-status", statusId: "we-shall-return", durationSeconds: { flat: 10 } }],
  },
  /* ---------------------------------------------------------------------- */
  /* Unwritten corpus skills (#2500)                                        */
  /* ---------------------------------------------------------------------- */
  {
    id: "paragon.burning-shield",
    name: "Burning Shield",
    gwId: 2208,
    type: "skill",
    elite: false,
    profession: "paragon",
    attributeId: "paragon.leadership",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0,
    // GW1 Aftercast delay: one of the skills without an activation time that has it.
    aftercast: true,
    rechargeSeconds: 20,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "For 3...9 seconds, while wielding a shield, the next attack skill
    // used against you is blocked. If it was a melee attack, your attacker
    // is set on fire for 1...6 seconds" (#2500): 7.8 s at rank 12. The
    // shield is checked on use, as Shield Bash's: with none in hand, the
    // energy is spent for nothing. The block and the fire are the status's.
    effects: [
      {
        kind: "if",
        condition: { kind: "caster-holds-shield" },
        effects: [
          {
            kind: "apply-status",
            statusId: "burning-shield",
            durationSeconds: {
              scaling: { attributeId: "paragon.leadership", atZero: 3, atTwelve: 7.8 },
            },
          },
        ],
      },
    ],
  },
  {
    id: "paragon.angelic-protection",
    name: "Angelic Protection",
    gwId: 1586,
    type: "skill",
    elite: false,
    profession: "paragon",
    attributeId: "paragon.leadership",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0,
    rechargeSeconds: 30,
    range: RANGE_SPELL,
    target: "single-other-ally",
    attack: undefined,
    // "For 10 seconds, any time target other ally takes more than 250...80
    // damage per second, that ally is healed for any damage over that
    // amount" (#2503).
    effects: [
      { kind: "apply-status", statusId: "angelic-protection", durationSeconds: { flat: 10 } },
    ],
  },
  {
    id: "paragon.cautery-signet",
    name: "Cautery Signet",
    gwId: 1588,
    type: "signet",
    elite: true,
    profession: "paragon",
    attributeId: undefined,
    cost: undefined,
    activationSeconds: 2,
    rechargeSeconds: 15,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "All party members lose all conditions. You are set on Fire for 1
    // second for each condition removed in this way": the caster's own
    // count, however far the party.
    effects: [
      { kind: "remove-status", category: "condition", count: "all" },
      {
        kind: "splash",
        hits: "party",
        radius: Number.POSITIVE_INFINITY,
        maxTargets: undefined,
        effects: [{ kind: "remove-status", category: "condition", count: "all" }],
      },
      {
        kind: "apply-status",
        statusId: "burning",
        durationSeconds: { flat: 0 },
        on: "caster",
        per: {
          count: { kind: "removed", categories: ["condition"] },
          amount: { flat: 1 },
          max: undefined,
        },
      },
    ],
  },
];
