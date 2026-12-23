import { AREA_ADJACENT, RANGE_MELEE, RANGE_SPELL } from "../../distances.js";
import { KNOCKDOWN_SECONDS, type Skill } from "../types.js";

export const ASSASSIN_SKILLS: readonly Skill[] = [
  {
    id: "assassin.jagged-strike",
    name: "Jagged Strike",
    gwId: 782,
    type: "attack",
    elite: false,
    profession: "assassin",
    attributeId: "assassin.dagger-mastery",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0.5,
    rechargeSeconds: 2,
    range: RANGE_MELEE,
    target: "single-enemy",
    // A lead attack: it opens a dagger chain for an off-hand attack (#831).
    attack: {
      weapon: "daggers",
      weaponDamage: 1,
      bonusDamage: undefined,
      conditionalBonus: undefined,
      strikes: 1,
      unblockable: false,
      chain: { role: "lead", follows: undefined },
      criticalWhen: undefined,
      damageType: undefined,
      armorPenetration: 0,
      flightSpeed: undefined,
      onCritical: [],
      onFailedToHit: [],
      onBlocked: [],
    },
    // "...your target suffers from Bleeding for 5...17...20 seconds": 17 s,
    // its rank-12 value.
    effects: [
      {
        kind: "apply-status",
        statusId: "bleeding",
        durationSeconds: {
          scaling: { attributeId: "assassin.dagger-mastery", atZero: 5, atTwelve: 17 },
        },
      },
    ],
  },
  {
    id: "assassin.black-lotus-strike",
    name: "Black Lotus Strike",
    gwId: 779,
    type: "attack",
    elite: false,
    profession: "assassin",
    attributeId: "assassin.critical-strikes",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0,
    rechargeSeconds: 6,
    range: RANGE_MELEE,
    target: "single-enemy",
    // "If it hits, Black Lotus Strike strikes for +10...27...31 damage."
    attack: {
      weapon: "daggers",
      weaponDamage: 1,
      bonusDamage: {
        scaling: { attributeId: "assassin.critical-strikes", atZero: 10, atTwelve: 26.8 },
      },
      conditionalBonus: undefined,
      strikes: 1,
      unblockable: false,
      chain: { role: "lead", follows: undefined },
      criticalWhen: undefined,
      damageType: undefined,
      armorPenetration: 0,
      flightSpeed: undefined,
      onCritical: [],
      onFailedToHit: [],
      onBlocked: [],
    },
    // "If target foe is suffering from a Hex, you gain 5...11...13 Energy."
    effects: [
      {
        kind: "if",
        condition: { kind: "target-has", category: "hex" },
        effects: [
          {
            kind: "energy-gain",
            amount: {
              scaling: { attributeId: "assassin.critical-strikes", atZero: 5, atTwelve: 11.4 },
            },
          },
        ],
      },
    ],
  },
  {
    id: "assassin.fox-fangs",
    name: "Fox Fangs",
    gwId: 780,
    type: "attack",
    elite: false,
    profession: "assassin",
    attributeId: "assassin.dagger-mastery",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0.5,
    rechargeSeconds: 6,
    range: RANGE_MELEE,
    target: "single-enemy",
    // "Must follow a lead attack. Fox Fangs cannot be blocked or evaded and
    // strikes for +10...22...25 damage if it hits." Nothing evades here, so
    // unblockable is all of it.
    attack: {
      weapon: "daggers",
      weaponDamage: 1,
      bonusDamage: {
        scaling: { attributeId: "assassin.dagger-mastery", atZero: 10, atTwelve: 22 },
      },
      conditionalBonus: undefined,
      strikes: 1,
      unblockable: true,
      chain: { role: "off-hand", follows: "lead" },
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
    id: "assassin.wild-strike",
    name: "Wild Strike",
    gwId: 1022,
    type: "attack",
    elite: false,
    profession: "assassin",
    attributeId: "assassin.dagger-mastery",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0,
    rechargeSeconds: 6,
    range: RANGE_MELEE,
    target: "single-enemy",
    // "Must follow a lead attack. If it hits, this attack strikes for
    // +10...30...35 damage ... This attack cannot be blocked."
    attack: {
      weapon: "daggers",
      weaponDamage: 1,
      bonusDamage: {
        scaling: { attributeId: "assassin.dagger-mastery", atZero: 10, atTwelve: 30 },
      },
      conditionalBonus: undefined,
      strikes: 1,
      unblockable: true,
      chain: { role: "off-hand", follows: "lead" },
      criticalWhen: undefined,
      damageType: undefined,
      armorPenetration: 0,
      flightSpeed: undefined,
      onCritical: [],
      onFailedToHit: [],
      onBlocked: [],
    },
    // "...and any Stance being used by target foe ends."
    effects: [{ kind: "remove-status", category: "stance", count: 1 }],
  },
  {
    id: "assassin.death-blossom",
    name: "Death Blossom",
    gwId: 775,
    type: "attack",
    elite: false,
    profession: "assassin",
    attributeId: "assassin.dagger-mastery",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0,
    rechargeSeconds: 6,
    range: RANGE_MELEE,
    target: "single-enemy",
    // "Must follow an off-hand attack. If it hits, Death Blossom strikes
    // target foe for +20...40...45 damage and all adjacent foes take
    // 20...40...45 damage." A dual attack: both blows splash.
    attack: {
      weapon: "daggers",
      weaponDamage: 1,
      bonusDamage: {
        scaling: { attributeId: "assassin.dagger-mastery", atZero: 20, atTwelve: 40 },
      },
      conditionalBonus: undefined,
      strikes: 2,
      unblockable: false,
      chain: { role: "dual", follows: "off-hand" },
      criticalWhen: undefined,
      damageType: undefined,
      armorPenetration: 0,
      flightSpeed: undefined,
      onCritical: [],
      onFailedToHit: [],
      onBlocked: [],
    },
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
              scaling: { attributeId: "assassin.dagger-mastery", atZero: 20, atTwelve: 40 },
            },
            type: "piercing",
            armorPenetration: 0,
          },
        ],
      },
    ],
  },
  {
    id: "assassin.twisting-fangs",
    name: "Twisting Fangs",
    gwId: 776,
    type: "attack",
    elite: false,
    profession: "assassin",
    attributeId: "assassin.critical-strikes",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 0,
    rechargeSeconds: 15,
    range: RANGE_MELEE,
    target: "single-enemy",
    // "Must follow an off-hand attack. If it hits, Twisting Fangs strikes
    // for +10...18...20 damage and struck foe suffers from Bleeding and
    // Deep Wound for 5...17...20 seconds": 17 s, its rank-12 value.
    attack: {
      weapon: "daggers",
      weaponDamage: 1,
      bonusDamage: {
        scaling: { attributeId: "assassin.critical-strikes", atZero: 10, atTwelve: 18 },
      },
      conditionalBonus: undefined,
      strikes: 2,
      unblockable: false,
      chain: { role: "dual", follows: "off-hand" },
      criticalWhen: undefined,
      damageType: undefined,
      armorPenetration: 0,
      flightSpeed: undefined,
      onCritical: [],
      onFailedToHit: [],
      onBlocked: [],
    },
    effects: [
      {
        kind: "apply-status",
        statusId: "bleeding",
        durationSeconds: {
          scaling: { attributeId: "assassin.critical-strikes", atZero: 5, atTwelve: 17 },
        },
      },
      {
        kind: "apply-status",
        statusId: "deep-wound",
        durationSeconds: {
          scaling: { attributeId: "assassin.critical-strikes", atZero: 5, atTwelve: 17 },
        },
      },
    ],
  },
  {
    id: "assassin.horns-of-the-ox",
    name: "Horns of the Ox",
    gwId: 777,
    type: "attack",
    elite: false,
    profession: "assassin",
    attributeId: "assassin.dagger-mastery",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0,
    rechargeSeconds: 12,
    range: RANGE_MELEE,
    target: "single-enemy",
    // "Must follow an off-hand attack. If it hits, Horns of the Ox strikes
    // for +1...9...11 damage. If struck foe is not adjacent to any allies,
    // that foe is knocked down."
    attack: {
      weapon: "daggers",
      weaponDamage: 1,
      bonusDamage: {
        scaling: { attributeId: "assassin.dagger-mastery", atZero: 1, atTwelve: 9 },
      },
      conditionalBonus: undefined,
      strikes: 2,
      unblockable: false,
      chain: { role: "dual", follows: "off-hand" },
      criticalWhen: undefined,
      damageType: undefined,
      armorPenetration: 0,
      flightSpeed: undefined,
      onCritical: [],
      onFailedToHit: [],
      onBlocked: [],
    },
    effects: [
      {
        kind: "if",
        condition: { kind: "target-alone", radius: AREA_ADJACENT },
        effects: [{ kind: "knockdown", durationSeconds: KNOCKDOWN_SECONDS }],
      },
    ],
  },
  {
    id: "assassin.moebius-strike",
    name: "Moebius Strike",
    gwId: 781,
    type: "attack",
    elite: true,
    profession: "assassin",
    attributeId: "assassin.dagger-mastery",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0,
    rechargeSeconds: 2,
    range: RANGE_MELEE,
    target: "single-enemy",
    // "Must follow a Dual Attack. If it hits, Moebius Strike strikes for
    // +10...30...35 damage. If you strike a foe whose Health is below 50%,
    // all your other attack skills are recharged." An off-hand attack that
    // follows a dual: lead, off-hand, dual, Moebius, dual, and round.
    attack: {
      weapon: "daggers",
      weaponDamage: 1,
      bonusDamage: {
        scaling: { attributeId: "assassin.dagger-mastery", atZero: 10, atTwelve: 30 },
      },
      conditionalBonus: undefined,
      strikes: 1,
      unblockable: false,
      chain: { role: "off-hand", follows: "dual" },
      criticalWhen: undefined,
      damageType: undefined,
      armorPenetration: 0,
      flightSpeed: undefined,
      onCritical: [],
      onFailedToHit: [],
      onBlocked: [],
    },
    effects: [
      {
        kind: "if",
        condition: { kind: "target-health-below", fraction: 0.5 },
        effects: [{ kind: "recharge-others", which: "attack" }],
      },
    ],
  },
  {
    id: "assassin.dash",
    name: "Dash",
    gwId: 1043,
    type: "stance",
    elite: false,
    profession: "assassin",
    // Linked to Shadow Arts (#1958). The PvP recharge is 12 s less 1 s per
    // 2 ranks, at most 6: a flat 6 s at the fixed rank 12 (#4241).
    attributeId: "assassin.shadow-arts",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0,
    rechargeSeconds: 6,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    effects: [{ kind: "apply-status", statusId: "dash", durationSeconds: { flat: 3 } }],
  },
  {
    id: "assassin.dark-escape",
    name: "Dark Escape",
    gwId: 1037,
    type: "stance",
    elite: false,
    profession: "assassin",
    attributeId: "assassin.shadow-arts",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0,
    rechargeSeconds: 30,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "For 5...13...15 seconds, you move 25% faster and take half damage":
    // 13 s, its rank-12 value.
    effects: [
      {
        kind: "apply-status",
        statusId: "dark-escape",
        durationSeconds: {
          scaling: { attributeId: "assassin.shadow-arts", atZero: 5, atTwelve: 13 },
        },
      },
    ],
  },

  /* ---------------------------------------------------------------------- */
  /* Assassin staples (#988)                                                */
  /* ---------------------------------------------------------------------- */
  {
    id: "assassin.deaths-charge",
    name: "Death's Charge",
    gwId: 952,
    type: "spell",
    elite: false,
    profession: "assassin",
    attributeId: "assassin.shadow-arts",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0.25,
    rechargeSeconds: 30,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "Shadow Step to target foe. If that foe has more Health than you, you
    // are healed for 65...173...200": who has more is read before the step.
    effects: [
      { kind: "shadow-step", to: "target" },
      {
        kind: "if",
        condition: { kind: "target-more-health" },
        effects: [
          {
            kind: "heal",
            received: "heal",
            recipient: "caster",
            amount: { scaling: { attributeId: "assassin.shadow-arts", atZero: 65, atTwelve: 173 } },
          },
        ],
      },
    ],
  },
  {
    id: "assassin.shadow-refuge",
    name: "Shadow Refuge",
    gwId: 814,
    type: "enchantment",
    elite: false,
    profession: "assassin",
    attributeId: "assassin.shadow-arts",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 1,
    rechargeSeconds: 8,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "For 6 seconds, you gain 5...9...10 Health regeneration. When Shadow
    // Refuge ends, you gain 40...88...100 Health if you are attacking."
    effects: [{ kind: "apply-status", statusId: "shadow-refuge", durationSeconds: { flat: 6 } }],
  },
  {
    id: "assassin.shroud-of-distress",
    name: "Shroud of Distress",
    gwId: 1031,
    type: "enchantment",
    elite: false,
    profession: "assassin",
    attributeId: "assassin.shadow-arts",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 1,
    rechargeSeconds: 45,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "For 30...54...60 seconds, if you are below 50% Health, you have a 75%
    // chance to block attacks": 54 s, its rank-12 value.
    effects: [
      {
        kind: "apply-status",
        statusId: "shroud-of-distress",
        durationSeconds: {
          scaling: { attributeId: "assassin.shadow-arts", atZero: 30, atTwelve: 54 },
        },
      },
    ],
  },
  {
    id: "assassin.critical-eye",
    name: "Critical Eye",
    gwId: 1018,
    type: "skill",
    elite: false,
    profession: "assassin",
    attributeId: "assassin.critical-strikes",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0,
    rechargeSeconds: 30,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "For 10...30...35 seconds, you have an additional 3...13...15% chance
    // to land a critical hit when attacking. You gain 1 Energy whenever you
    // score a critical hit": 30 s and 13%, the rank-12 values.
    effects: [
      {
        kind: "apply-status",
        statusId: "critical-eye",
        durationSeconds: {
          scaling: { attributeId: "assassin.critical-strikes", atZero: 10, atTwelve: 30 },
        },
      },
    ],
  },

  /* ---------------------------------------------------------------------- */
  /* Assassin staples 2 (#1041)                                             */
  /* ---------------------------------------------------------------------- */

  {
    id: "assassin.leaping-mantis-sting",
    name: "Leaping Mantis Sting",
    gwId: 1023,
    type: "attack",
    elite: false,
    profession: "assassin",
    attributeId: "assassin.dagger-mastery",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0.5,
    rechargeSeconds: 8,
    range: RANGE_MELEE,
    target: "single-enemy",
    // "If Mantis Sting hits, target foe takes +5...13...15 damage. If this
    // attack strikes a moving foe that foe is Crippled for 3...13...15
    // seconds": 13 s, its rank-12 value. The +13 is the 2012 update;
    // fandom's template still has the older +14...19.
    attack: {
      weapon: "daggers",
      weaponDamage: 1,
      bonusDamage: {
        scaling: { attributeId: "assassin.dagger-mastery", atZero: 5, atTwelve: 13 },
      },
      conditionalBonus: undefined,
      strikes: 1,
      unblockable: false,
      chain: { role: "lead", follows: undefined },
      criticalWhen: undefined,
      damageType: undefined,
      armorPenetration: 0,
      flightSpeed: undefined,
      onCritical: [],
      onFailedToHit: [],
      onBlocked: [],
    },
    effects: [
      {
        kind: "if",
        condition: { kind: "target-moving" },
        effects: [
          {
            kind: "apply-status",
            statusId: "crippled",
            durationSeconds: {
              scaling: { attributeId: "assassin.dagger-mastery", atZero: 3, atTwelve: 12.6 },
            },
          },
        ],
      },
    ],
  },
  {
    id: "assassin.jungle-strike",
    name: "Jungle Strike",
    gwId: 1021,
    type: "attack",
    elite: false,
    profession: "assassin",
    attributeId: "assassin.dagger-mastery",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0.5,
    rechargeSeconds: 6,
    range: RANGE_MELEE,
    target: "single-enemy",
    // "Must follow a lead attack. If it hits, this attack strikes for
    // +10...22...25 damage. If it hits a foe that was Crippled, that foe
    // and all adjacent foes take 1...25...31 damage." The 2026 update's 6 s
    // recharge; fandom still says 10. The same update dropped the "+" from
    // the 25, so it is its own damage on the foe, through armor as Death
    // Blossom's splash, not a bonus on the blow.
    attack: {
      weapon: "daggers",
      weaponDamage: 1,
      bonusDamage: {
        scaling: { attributeId: "assassin.dagger-mastery", atZero: 10, atTwelve: 22 },
      },
      conditionalBonus: undefined,
      strikes: 1,
      unblockable: false,
      chain: { role: "off-hand", follows: "lead" },
      criticalWhen: undefined,
      damageType: undefined,
      armorPenetration: 0,
      flightSpeed: undefined,
      onCritical: [],
      onFailedToHit: [],
      onBlocked: [],
    },
    effects: [
      {
        kind: "if",
        condition: { kind: "target-has-status", statusId: "crippled" },
        effects: [
          {
            kind: "damage",
            amount: {
              scaling: { attributeId: "assassin.dagger-mastery", atZero: 1, atTwelve: 25 },
            },
            type: "piercing",
            armorPenetration: 0,
          },
          {
            kind: "splash",
            hits: "foes",
            radius: AREA_ADJACENT,
            maxTargets: undefined,
            effects: [
              {
                kind: "damage",
                amount: {
                  scaling: { attributeId: "assassin.dagger-mastery", atZero: 1, atTwelve: 25 },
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
    id: "assassin.trampling-ox",
    name: "Trampling Ox",
    gwId: 2135,
    type: "attack",
    elite: false,
    profession: "assassin",
    attributeId: "assassin.dagger-mastery",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0,
    rechargeSeconds: 8,
    range: RANGE_MELEE,
    target: "single-enemy",
    // "Must follow an off-hand attack. If it hits, you deal +5...17...20
    // damage. If you hit a Crippled foe, that foe is knocked down." Both
    // blows may knock down; the second finds the foe down already.
    attack: {
      weapon: "daggers",
      weaponDamage: 1,
      bonusDamage: {
        scaling: { attributeId: "assassin.dagger-mastery", atZero: 5, atTwelve: 17 },
      },
      conditionalBonus: undefined,
      strikes: 2,
      unblockable: false,
      chain: { role: "dual", follows: "off-hand" },
      criticalWhen: undefined,
      damageType: undefined,
      armorPenetration: 0,
      flightSpeed: undefined,
      onCritical: [],
      onFailedToHit: [],
      onBlocked: [],
    },
    effects: [
      {
        kind: "if",
        condition: { kind: "target-has-status", statusId: "crippled" },
        effects: [{ kind: "knockdown", durationSeconds: KNOCKDOWN_SECONDS }],
      },
    ],
  },
  {
    id: "assassin.falling-spider",
    name: "Falling Spider",
    gwId: 778,
    type: "attack",
    elite: false,
    profession: "assassin",
    attributeId: "assassin.dagger-mastery",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0,
    rechargeSeconds: 8,
    range: RANGE_MELEE,
    target: "single-enemy",
    // "Must strike a knocked-down foe. If it hits, Falling Spider strikes
    // for +15...31...35 damage and target foe is Poisoned for 5...17...20":
    // 17 s. It needs no lead. On a standing foe it misses as GW1's
    // off-hand attacks do when their condition is unmet: energy spent,
    // recharged at once.
    attack: {
      weapon: "daggers",
      weaponDamage: 1,
      bonusDamage: {
        scaling: { attributeId: "assassin.dagger-mastery", atZero: 15, atTwelve: 31 },
      },
      conditionalBonus: undefined,
      strikes: 1,
      unblockable: false,
      chain: { role: "off-hand", follows: undefined, requires: { kind: "target-knocked-down" } },
      criticalWhen: undefined,
      damageType: undefined,
      armorPenetration: 0,
      flightSpeed: undefined,
      onCritical: [],
      onFailedToHit: [],
      onBlocked: [],
    },
    effects: [
      {
        kind: "apply-status",
        statusId: "poison",
        durationSeconds: {
          scaling: { attributeId: "assassin.dagger-mastery", atZero: 5, atTwelve: 17 },
        },
      },
    ],
  },
  /* ---------------------------------------------------------------------- */
  /* Assassin Deadly Arts staples (#1234)                                   */
  /* ---------------------------------------------------------------------- */
  {
    id: "assassin.shroud-of-silence",
    name: "Shroud of Silence",
    gwId: 801,
    type: "hex",
    elite: true,
    profession: "assassin",
    attributeId: "assassin.deadly-arts",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 0.75,
    rechargeSeconds: 30,
    // "Target touched foe."
    touch: true,
    range: RANGE_MELEE,
    target: "single-enemy",
    attack: undefined,
    // "All of your spells are disabled for 15 seconds. For 1...6 seconds,
    // target touched foe cannot cast spells": 5 s, its rank-12 value.
    effects: [
      { kind: "disable-own-skills", which: "spells", seconds: { flat: 15 } },
      {
        kind: "apply-status",
        statusId: "shroud-of-silence",
        durationSeconds: {
          scaling: { attributeId: "assassin.deadly-arts", atZero: 1, atTwelve: 5 },
        },
      },
    ],
  },
  {
    id: "assassin.expose-defenses",
    name: "Expose Defenses",
    gwId: 802,
    type: "hex",
    elite: false,
    profession: "assassin",
    attributeId: "assassin.deadly-arts",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 1,
    rechargeSeconds: 25,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "For 1...11 seconds, target foe cannot block your attacks": 9 s.
    effects: [
      {
        kind: "apply-status",
        statusId: "expose-defenses",
        durationSeconds: {
          scaling: { attributeId: "assassin.deadly-arts", atZero: 1, atTwelve: 9 },
        },
      },
    ],
  },
  {
    id: "assassin.enduring-toxin",
    name: "Enduring Toxin",
    gwId: 800,
    type: "hex",
    elite: false,
    profession: "assassin",
    attributeId: "assassin.deadly-arts",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0.25,
    rechargeSeconds: 10,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "For 5 seconds ... renewed for another 5 seconds" while its bearer
    // moves (`renewsWhileMoving`).
    effects: [{ kind: "apply-status", statusId: "enduring-toxin", durationSeconds: { flat: 5 } }],
  },
  {
    id: "assassin.mark-of-death",
    name: "Mark of Death",
    gwId: 785,
    type: "hex",
    elite: false,
    profession: "assassin",
    attributeId: "assassin.deadly-arts",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 0.25,
    rechargeSeconds: 20,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "For 4...10 seconds, target foe gains 50% less benefit from
    // healing": 8.8 s.
    effects: [
      {
        kind: "apply-status",
        statusId: "mark-of-death",
        durationSeconds: {
          scaling: { attributeId: "assassin.deadly-arts", atZero: 4, atTwelve: 8.8 },
        },
      },
    ],
  },
  {
    id: "assassin.dancing-daggers",
    name: "Dancing Daggers",
    gwId: 858,
    type: "spell",
    elite: false,
    profession: "assassin",
    attributeId: "assassin.deadly-arts",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 1,
    rechargeSeconds: 5,
    // "Dancing Daggers has half the normal range."
    range: RANGE_SPELL / 2,
    target: "single-enemy",
    attack: undefined,
    // "Send out three Dancing Daggers at target foe" (#1914), each its own
    // flight and dodge. Our own tuning, as GW1 publishes no speeds:
    // Disrupting Dagger's.
    projectile: { speed: 1.5 * RANGE_SPELL, shots: 3 },
    // "...each striking for 5...35 earth damage if they hit. This skill
    // counts as a lead attack": 29 each, and each dagger that lands
    // leaves the mark.
    effects: [
      {
        kind: "damage",
        amount: { scaling: { attributeId: "assassin.deadly-arts", atZero: 5, atTwelve: 29 } },
        type: "earth",
        armorPenetration: 0,
      },
      { kind: "chain-mark", role: "lead" },
    ],
  },
  {
    id: "assassin.disrupting-dagger",
    name: "Disrupting Dagger",
    gwId: 571,
    type: "spell",
    elite: false,
    profession: "assassin",
    attributeId: "assassin.deadly-arts",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0.25,
    rechargeSeconds: 10,
    // "This spell has half the normal range."
    range: RANGE_SPELL / 2,
    target: "single-enemy",
    attack: undefined,
    // Our own tuning, as GW1 publishes no speeds: Water Trident's.
    projectile: { speed: 1.5 * RANGE_SPELL },
    // "...strikes for 10...35 earth damage. If that foe was activating a
    // skill, that skill is interrupted": any skill, as it lands.
    effects: [
      {
        kind: "damage",
        amount: { scaling: { attributeId: "assassin.deadly-arts", atZero: 10, atTwelve: 30 } },
        type: "earth",
        armorPenetration: 0,
      },
      { kind: "interrupt", only: "skill" },
    ],
  },
  {
    id: "assassin.crippling-dagger",
    name: "Crippling Dagger",
    gwId: 1038,
    type: "spell",
    elite: false,
    profession: "assassin",
    attributeId: "assassin.deadly-arts",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 1,
    rechargeSeconds: 5,
    // "This spell has half the normal range."
    range: RANGE_SPELL / 2,
    target: "single-enemy",
    attack: undefined,
    projectile: { speed: 1.5 * RANGE_SPELL },
    // "...strikes for 15...60 earth damage if it hits, and Cripples moving
    // foes for 3...15 seconds": 12.6 s. Moving is read as it hits.
    effects: [
      {
        kind: "damage",
        amount: { scaling: { attributeId: "assassin.deadly-arts", atZero: 15, atTwelve: 51 } },
        type: "earth",
        armorPenetration: 0,
      },
      {
        kind: "if",
        condition: { kind: "target-moving" },
        effects: [
          {
            kind: "apply-status",
            statusId: "crippled",
            durationSeconds: {
              scaling: { attributeId: "assassin.deadly-arts", atZero: 3, atTwelve: 12.6 },
            },
          },
        ],
      },
    ],
  },
  {
    id: "assassin.iron-palm",
    name: "Iron Palm",
    gwId: 786,
    type: "skill",
    elite: false,
    profession: "assassin",
    attributeId: "assassin.deadly-arts",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0.75,
    rechargeSeconds: 20,
    // "Target touched foe."
    touch: true,
    range: RANGE_MELEE,
    target: "single-enemy",
    attack: undefined,
    // "...suffers 5...50 damage, and if that foe is suffering from a hex
    // or condition that foe is knocked down. Iron Palm counts as a lead
    // attack." No attack, so never blocked; its mark opens an off-hand.
    effects: [
      {
        kind: "damage",
        amount: { scaling: { attributeId: "assassin.deadly-arts", atZero: 5, atTwelve: 41 } },
        type: "typeless",
        armorPenetration: 0,
      },
      {
        kind: "if",
        condition: { kind: "target-has-any", categories: ["hex", "condition"] },
        effects: [{ kind: "knockdown", durationSeconds: KNOCKDOWN_SECONDS }],
      },
      { kind: "chain-mark", role: "lead" },
    ],
  },
  /* ---------------------------------------------------------------------- */
  /* Assassin Critical Strikes staples (#1315)                              */
  /* ---------------------------------------------------------------------- */
  {
    id: "assassin.critical-strike",
    name: "Critical Strike",
    gwId: 1019,
    type: "attack",
    elite: false,
    profession: "assassin",
    attributeId: "assassin.critical-strikes",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0,
    rechargeSeconds: 6,
    range: RANGE_MELEE,
    target: "single-enemy",
    // "Must follow an off-hand attack. If it hits, this attack strikes for
    // +10...30 damage, results in a critical hit": 26, its rank-12 value.
    attack: {
      weapon: "daggers",
      weaponDamage: 1,
      bonusDamage: {
        scaling: { attributeId: "assassin.critical-strikes", atZero: 10, atTwelve: 26 },
      },
      conditionalBonus: undefined,
      strikes: 2,
      unblockable: false,
      chain: { role: "dual", follows: "off-hand" },
      criticalWhen: "always",
      damageType: undefined,
      armorPenetration: 0,
      flightSpeed: undefined,
      onCritical: [],
      onFailedToHit: [],
      onBlocked: [],
    },
    // "...and you gain 1...3 Energy": 3 at rank 12 (2.6), on each blow that hits.
    effects: [
      {
        kind: "energy-gain",
        amount: {
          scaling: { attributeId: "assassin.critical-strikes", atZero: 1, atTwelve: 2.6 },
        },
      },
    ],
  },
  {
    id: "assassin.malicious-strike",
    name: "Malicious Strike",
    gwId: 1633,
    type: "attack",
    elite: false,
    profession: "assassin",
    attributeId: "assassin.critical-strikes",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0,
    rechargeSeconds: 6,
    range: RANGE_MELEE,
    target: "single-enemy",
    // "If this attack hits a foe suffering from a condition, you deal
    // +10...30 damage and this attack results in a critical hit": 26, its
    // rank-12 value. Both read as the blow lands.
    attack: {
      weapon: "daggers",
      weaponDamage: 1,
      bonusDamage: undefined,
      conditionalBonus: {
        condition: { kind: "target-has", category: "condition" },
        amount: {
          scaling: { attributeId: "assassin.critical-strikes", atZero: 10, atTwelve: 26 },
        },
      },
      strikes: 1,
      unblockable: false,
      chain: undefined,
      criticalWhen: { kind: "target-has", category: "condition" },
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
    id: "assassin.unsuspecting-strike",
    name: "Unsuspecting Strike",
    gwId: 783,
    type: "attack",
    elite: false,
    profession: "assassin",
    attributeId: "assassin.critical-strikes",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 0,
    rechargeSeconds: 2,
    range: RANGE_MELEE,
    target: "single-enemy",
    // "Lead Attack. If this attack hits, you strike for +19...31 damage. If
    // your target was above 90% Health you deal an additional 15...75
    // damage": 29 and 63, the rank-12 values.
    attack: {
      weapon: "daggers",
      weaponDamage: 1,
      bonusDamage: {
        scaling: { attributeId: "assassin.critical-strikes", atZero: 19, atTwelve: 28.6 },
      },
      conditionalBonus: {
        condition: { kind: "target-health-above", fraction: 0.9 },
        amount: {
          scaling: { attributeId: "assassin.critical-strikes", atZero: 15, atTwelve: 63 },
        },
      },
      strikes: 1,
      unblockable: false,
      chain: { role: "lead", follows: undefined },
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
    id: "assassin.critical-defenses",
    name: "Critical Defenses",
    gwId: 1027,
    type: "enchantment",
    elite: false,
    profession: "assassin",
    attributeId: "assassin.critical-strikes",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 1,
    rechargeSeconds: 30,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "For 4...10 seconds, you have a 75% chance to block. Critical
    // Defenses refreshes every time you land a critical hit": 9 s, its
    // rank-12 value.
    effects: [
      {
        kind: "apply-status",
        statusId: "critical-defenses",
        durationSeconds: {
          scaling: { attributeId: "assassin.critical-strikes", atZero: 4, atTwelve: 8.8 },
        },
      },
    ],
  },
  /* ---------------------------------------------------------------------- */
  /* Assassin Shadow Arts staples (#1326)                                   */
  /* ---------------------------------------------------------------------- */
  {
    id: "assassin.heart-of-shadow",
    name: "Heart of Shadow",
    gwId: 1032,
    type: "spell",
    elite: false,
    profession: "assassin",
    attributeId: "assassin.shadow-arts",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0.25,
    // GW1 Aftercast delay: a shadow step that does not exclusively target a foe has none.
    aftercast: false,
    rechargeSeconds: 15,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "You are healed for 30...150. Shadow Step to a nearby location
    // directly away from your target": 126, its rank-12 value.
    effects: [
      {
        kind: "heal",
        received: "heal",
        recipient: "caster",
        amount: { scaling: { attributeId: "assassin.shadow-arts", atZero: 30, atTwelve: 126 } },
      },
      { kind: "shadow-step", to: "away-from-selection" },
    ],
  },
  {
    id: "assassin.vipers-defense",
    name: "Viper's Defense",
    gwId: 769,
    type: "spell",
    elite: false,
    profession: "assassin",
    attributeId: "assassin.shadow-arts",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0.25,
    // GW1 Aftercast delay: a shadow step that does not exclusively target a foe has none.
    aftercast: false,
    rechargeSeconds: 10,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "All adjacent foes are Poisoned for 5...20 seconds. Shadow Step to a
    // nearby location directly away from your target": 17 s at rank 12.
    // The splash is centred on the caster, and leaves it out.
    effects: [
      {
        kind: "splash",
        hits: "foes",
        radius: AREA_ADJACENT,
        maxTargets: undefined,
        effects: [
          {
            kind: "apply-status",
            statusId: "poison",
            durationSeconds: {
              scaling: { attributeId: "assassin.shadow-arts", atZero: 5, atTwelve: 17 },
            },
          },
        ],
      },
      { kind: "shadow-step", to: "away-from-selection" },
    ],
  },
  {
    id: "assassin.deaths-retreat",
    name: "Death's Retreat",
    gwId: 1651,
    type: "spell",
    elite: false,
    profession: "assassin",
    attributeId: "assassin.shadow-arts",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0.25,
    // GW1 Aftercast delay: a shadow step that does not exclusively target a foe has none.
    aftercast: false,
    rechargeSeconds: 20,
    range: RANGE_SPELL,
    target: "single-other-ally",
    attack: undefined,
    // "Shadow Step to target ally. If you have less Health than that ally,
    // you gain 40...130 Health": 112 at rank 12. Who has more is read
    // before the step, as Death's Charge reads it.
    effects: [
      { kind: "shadow-step", to: "target" },
      {
        kind: "if",
        condition: { kind: "target-more-health" },
        effects: [
          {
            kind: "heal",
            received: "gain",
            recipient: "caster",
            amount: { scaling: { attributeId: "assassin.shadow-arts", atZero: 40, atTwelve: 112 } },
          },
        ],
      },
    ],
  },
  {
    id: "assassin.feigned-neutrality",
    name: "Feigned Neutrality",
    gwId: 1641,
    type: "enchantment",
    elite: false,
    profession: "assassin",
    attributeId: "assassin.shadow-arts",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0.25,
    rechargeSeconds: 25,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "For 4...10 seconds, you have +7 Health regeneration and +80 armor":
    // 9 s, its rank-12 value.
    effects: [
      {
        kind: "apply-status",
        statusId: "feigned-neutrality",
        durationSeconds: {
          scaling: { attributeId: "assassin.shadow-arts", atZero: 4, atTwelve: 8.8 },
        },
      },
    ],
  },
  {
    id: "assassin.way-of-perfection",
    name: "Way of Perfection",
    gwId: 1028,
    type: "enchantment",
    elite: false,
    profession: "assassin",
    attributeId: "assassin.shadow-arts",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0.25,
    rechargeSeconds: 30,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "For 60 seconds, whenever you successfully land a critical hit, you
    // gain 10...40 Health".
    effects: [
      { kind: "apply-status", statusId: "way-of-perfection", durationSeconds: { flat: 60 } },
    ],
  },
  {
    id: "assassin.caltrops",
    name: "Caltrops",
    gwId: 985,
    type: "spell",
    elite: false,
    profession: "assassin",
    attributeId: "assassin.shadow-arts",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0.25,
    rechargeSeconds: 10,
    // "Caltrops has half the normal range."
    range: RANGE_SPELL / 2,
    target: "single-enemy",
    area: {
      radius: AREA_ADJACENT,
      origin: "target",
      affects: "enemies",
      maxTargets: undefined,
      includesCaster: false,
    },
    attack: undefined,
    // "Target foe and all foes adjacent to your target are Crippled and
    // Bleeding for 5...15 seconds": 13 s at rank 12.
    effects: [
      {
        kind: "apply-status",
        statusId: "crippled",
        durationSeconds: {
          scaling: { attributeId: "assassin.shadow-arts", atZero: 5, atTwelve: 13 },
        },
      },
      {
        kind: "apply-status",
        statusId: "bleeding",
        durationSeconds: {
          scaling: { attributeId: "assassin.shadow-arts", atZero: 5, atTwelve: 13 },
        },
      },
    ],
  },
  // Shadow Prison (#1551), at its rank-12 value.
  {
    id: "assassin.shadow-prison",
    name: "Shadow Prison",
    gwId: 1652,
    type: "hex",
    elite: true,
    profession: "assassin",
    attributeId: "assassin.deadly-arts",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0.25,
    rechargeSeconds: 15,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "Shadow Step to target foe. For 1...7 seconds, that foe moves 66%
    // slower": 6 s.
    effects: [
      { kind: "shadow-step", to: "target" },
      {
        kind: "apply-status",
        statusId: "shadow-prison",
        durationSeconds: {
          scaling: { attributeId: "assassin.deadly-arts", atZero: 1, atTwelve: 5.8 },
        },
      },
    ],
  },
  /* ---------------------------------------------------------------------- */
  /* Assassin staples 3 (#1580), at their rank-12 values                    */
  /* ---------------------------------------------------------------------- */
  {
    id: "assassin.golden-lotus-strike",
    name: "Golden Lotus Strike",
    gwId: 1026,
    type: "attack",
    elite: false,
    profession: "assassin",
    attributeId: "assassin.dagger-mastery",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0,
    rechargeSeconds: 5,
    range: RANGE_MELEE,
    target: "single-enemy",
    // "Lead Attack. If it hits, this attack strikes for +5...20 damage. If
    // you are under the effects of an enchantment, you gain 5...8 Energy."
    attack: {
      weapon: "daggers",
      weaponDamage: 1,
      bonusDamage: { scaling: { attributeId: "assassin.dagger-mastery", atZero: 5, atTwelve: 17 } },
      conditionalBonus: undefined,
      strikes: 1,
      unblockable: false,
      chain: { role: "lead", follows: undefined },
      criticalWhen: undefined,
      damageType: undefined,
      armorPenetration: 0,
      flightSpeed: undefined,
      onCritical: [],
      onFailedToHit: [],
      onBlocked: [],
    },
    effects: [
      {
        kind: "if",
        condition: { kind: "caster-has", category: "enchantment" },
        effects: [
          {
            kind: "energy-gain",
            amount: {
              scaling: { attributeId: "assassin.dagger-mastery", atZero: 5, atTwelve: 7.4 },
            },
          },
        ],
      },
    ],
  },
  {
    id: "assassin.golden-phoenix-strike",
    name: "Golden Phoenix Strike",
    gwId: 989,
    type: "attack",
    elite: false,
    profession: "assassin",
    attributeId: "assassin.dagger-mastery",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0,
    rechargeSeconds: 8,
    range: RANGE_MELEE,
    target: "single-enemy",
    // "Off-Hand Attack. If you are not under the effects of an enchantment,
    // this skill misses. If it hits, Golden Phoenix Strike deals +10...30
    // damage and all adjacent foes take 10...30 damage." Unenchanted, it
    // misses out of sequence: no damage, no splash, no mark.
    attack: {
      weapon: "daggers",
      weaponDamage: 1,
      bonusDamage: {
        scaling: { attributeId: "assassin.dagger-mastery", atZero: 10, atTwelve: 26 },
      },
      conditionalBonus: undefined,
      strikes: 1,
      unblockable: false,
      chain: {
        role: "off-hand",
        follows: undefined,
        requires: { kind: "caster-has", category: "enchantment" },
      },
      criticalWhen: undefined,
      damageType: undefined,
      armorPenetration: 0,
      flightSpeed: undefined,
      onCritical: [],
      onFailedToHit: [],
      onBlocked: [],
    },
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
              scaling: { attributeId: "assassin.dagger-mastery", atZero: 10, atTwelve: 26 },
            },
            type: "typeless",
            armorPenetration: 0,
          },
        ],
      },
    ],
  },
  {
    id: "assassin.exhausting-assault",
    name: "Exhausting Assault",
    gwId: 975,
    type: "attack",
    elite: false,
    profession: "assassin",
    attributeId: "assassin.dagger-mastery",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0.5,
    rechargeSeconds: 8,
    range: RANGE_MELEE,
    target: "single-enemy",
    // "Dual Attack. Must follow a lead attack. Target foe's action is
    // interrupted. If that action was casting a spell, target foe suffers
    // 10 Overcast." The first blow that lands cuts it; the overcast once.
    attack: {
      weapon: "daggers",
      weaponDamage: 1,
      bonusDamage: undefined,
      conditionalBonus: undefined,
      strikes: 2,
      unblockable: false,
      chain: { role: "dual", follows: "lead" },
      criticalWhen: undefined,
      damageType: undefined,
      armorPenetration: 0,
      flightSpeed: undefined,
      onCritical: [],
      onFailedToHit: [],
      onBlocked: [],
    },
    effects: [
      { kind: "interrupt" },
      {
        kind: "if",
        condition: { kind: "interrupted-spell" },
        effects: [{ kind: "overcast", amount: { flat: 10 } }],
      },
    ],
  },
  {
    id: "assassin.mantis-touch",
    name: "Mantis Touch",
    gwId: 974,
    type: "skill",
    elite: false,
    profession: "assassin",
    attributeId: "assassin.deadly-arts",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0.75,
    rechargeSeconds: 10,
    range: RANGE_MELEE,
    target: "single-enemy",
    attack: undefined,
    // "Target foe becomes Crippled for 5...20 seconds. This skill counts as
    // an off-hand attack": 17 s. No attack, so never blocked.
    effects: [
      {
        kind: "apply-status",
        statusId: "crippled",
        durationSeconds: {
          scaling: { attributeId: "assassin.deadly-arts", atZero: 5, atTwelve: 17 },
        },
      },
      { kind: "chain-mark", role: "off-hand" },
    ],
  },
  {
    id: "assassin.palm-strike",
    name: "Palm Strike",
    gwId: 1045,
    type: "skill",
    elite: true,
    profession: "assassin",
    attributeId: "assassin.critical-strikes",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0.75,
    rechargeSeconds: 7,
    // "Target touched foe."
    touch: true,
    range: RANGE_MELEE,
    target: "single-enemy",
    attack: undefined,
    // "...takes 10...65 damage and is Crippled for 1...5 seconds. This
    // skill counts as an off-hand attack": 54 damage, 4 s. No attack, so
    // never blocked, as Iron Palm.
    effects: [
      {
        kind: "damage",
        amount: { scaling: { attributeId: "assassin.critical-strikes", atZero: 10, atTwelve: 54 } },
        type: "typeless",
        armorPenetration: 0,
      },
      {
        kind: "apply-status",
        statusId: "crippled",
        durationSeconds: {
          scaling: { attributeId: "assassin.critical-strikes", atZero: 1, atTwelve: 4.2 },
        },
      },
      { kind: "chain-mark", role: "off-hand" },
    ],
  },
  {
    id: "assassin.signet-of-toxic-shock",
    name: "Signet of Toxic Shock",
    gwId: 1647,
    type: "signet",
    elite: false,
    profession: "assassin",
    attributeId: "assassin.deadly-arts",
    cost: undefined,
    activationSeconds: 1,
    rechargeSeconds: 15,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "If target foe is suffering from Poison, that foe takes 10...100
    // damage": 82.
    effects: [
      {
        kind: "if",
        condition: { kind: "target-has-status", statusId: "poison" },
        effects: [
          {
            kind: "damage",
            amount: { scaling: { attributeId: "assassin.deadly-arts", atZero: 10, atTwelve: 82 } },
            type: "typeless",
            armorPenetration: 0,
          },
        ],
      },
    ],
  },
  {
    id: "assassin.beguiling-haze",
    name: "Beguiling Haze",
    gwId: 799,
    type: "spell",
    elite: true,
    profession: "assassin",
    attributeId: "assassin.shadow-arts",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 0.25,
    rechargeSeconds: 20,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "Shadow Step to target foe. That foe becomes Dazed for 3...9
    // seconds": 8 s.
    effects: [
      { kind: "shadow-step", to: "target" },
      {
        kind: "apply-status",
        statusId: "dazed",
        durationSeconds: {
          scaling: { attributeId: "assassin.shadow-arts", atZero: 3, atTwelve: 7.8 },
        },
      },
    ],
  },
  /* ---------------------------------------------------------------------- */
  /* Assassin staples 4 (#1637), at their rank-12 values                    */
  /* ---------------------------------------------------------------------- */
  {
    id: "assassin.black-mantis-thrust",
    name: "Black Mantis Thrust",
    gwId: 1024,
    type: "attack",
    elite: false,
    profession: "assassin",
    attributeId: "assassin.dagger-mastery",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 1,
    rechargeSeconds: 6,
    range: RANGE_MELEE,
    target: "single-enemy",
    // "Lead Attack. If this attack hits, you strike for +8...20 damage. If
    // target foe is suffering from a hex, that foe is Crippled for 3...15
    // seconds": 13 s.
    attack: {
      weapon: "daggers",
      weaponDamage: 1,
      bonusDamage: {
        scaling: { attributeId: "assassin.dagger-mastery", atZero: 8, atTwelve: 17.6 },
      },
      conditionalBonus: undefined,
      strikes: 1,
      unblockable: false,
      chain: { role: "lead", follows: undefined },
      criticalWhen: undefined,
      damageType: undefined,
      armorPenetration: 0,
      flightSpeed: undefined,
      onCritical: [],
      onFailedToHit: [],
      onBlocked: [],
    },
    effects: [
      {
        kind: "if",
        condition: { kind: "target-has", category: "hex" },
        effects: [
          {
            kind: "apply-status",
            statusId: "crippled",
            durationSeconds: {
              scaling: { attributeId: "assassin.dagger-mastery", atZero: 3, atTwelve: 12.6 },
            },
          },
        ],
      },
    ],
  },
  {
    id: "assassin.black-spider-strike",
    name: "Black Spider Strike",
    gwId: 1636,
    type: "attack",
    elite: false,
    profession: "assassin",
    attributeId: "assassin.dagger-mastery",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0,
    rechargeSeconds: 8,
    range: RANGE_MELEE,
    target: "single-enemy",
    // "Off-Hand Attack. Must strike a hexed foe. If it hits, this attack
    // strikes for +5...20 damage and target foe is Poisoned for 5...20
    // seconds": 17 s. No lead needed; on an unhexed foe it misses out of
    // sequence, as Falling Spider on a standing one.
    attack: {
      weapon: "daggers",
      weaponDamage: 1,
      bonusDamage: { scaling: { attributeId: "assassin.dagger-mastery", atZero: 5, atTwelve: 17 } },
      conditionalBonus: undefined,
      strikes: 1,
      unblockable: false,
      chain: {
        role: "off-hand",
        follows: undefined,
        requires: { kind: "target-has", category: "hex" },
      },
      criticalWhen: undefined,
      damageType: undefined,
      armorPenetration: 0,
      flightSpeed: undefined,
      onCritical: [],
      onFailedToHit: [],
      onBlocked: [],
    },
    effects: [
      {
        kind: "apply-status",
        statusId: "poison",
        durationSeconds: {
          scaling: { attributeId: "assassin.dagger-mastery", atZero: 5, atTwelve: 17 },
        },
      },
    ],
  },
  {
    id: "assassin.golden-fox-strike",
    name: "Golden Fox Strike",
    gwId: 1637,
    type: "attack",
    elite: false,
    profession: "assassin",
    attributeId: "assassin.dagger-mastery",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0,
    rechargeSeconds: 4,
    range: RANGE_MELEE,
    target: "single-enemy",
    // "Lead Attack. If this attack hits, target foe takes +10...30 damage.
    // If you are under the effects of an enchantment, this attack cannot
    // be blocked."
    attack: {
      weapon: "daggers",
      weaponDamage: 1,
      bonusDamage: {
        scaling: { attributeId: "assassin.dagger-mastery", atZero: 10, atTwelve: 26 },
      },
      conditionalBonus: undefined,
      strikes: 1,
      unblockable: { kind: "caster-has", category: "enchantment" },
      chain: { role: "lead", follows: undefined },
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
    id: "assassin.golden-fang-strike",
    name: "Golden Fang Strike",
    gwId: 1988,
    type: "attack",
    elite: false,
    profession: "assassin",
    attributeId: "assassin.dagger-mastery",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0,
    rechargeSeconds: 4,
    range: RANGE_MELEE,
    target: "single-enemy",
    // "Off-Hand Attack. Must follow a lead attack. If you are under the
    // effects of an enchantment and this attack hits, target foe suffers
    // from a Deep Wound for 5...20 seconds": 17 s.
    attack: {
      weapon: "daggers",
      weaponDamage: 1,
      bonusDamage: undefined,
      conditionalBonus: undefined,
      strikes: 1,
      unblockable: false,
      chain: { role: "off-hand", follows: "lead" },
      criticalWhen: undefined,
      damageType: undefined,
      armorPenetration: 0,
      flightSpeed: undefined,
      onCritical: [],
      onFailedToHit: [],
      onBlocked: [],
    },
    effects: [
      {
        kind: "if",
        condition: { kind: "caster-has", category: "enchantment" },
        effects: [
          {
            kind: "apply-status",
            statusId: "deep-wound",
            durationSeconds: {
              scaling: { attributeId: "assassin.dagger-mastery", atZero: 5, atTwelve: 17 },
            },
          },
        ],
      },
    ],
  },
  {
    id: "assassin.lotus-strike",
    name: "Lotus Strike",
    gwId: 1987,
    type: "attack",
    elite: false,
    profession: "assassin",
    attributeId: "assassin.dagger-mastery",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 0,
    rechargeSeconds: 12,
    range: RANGE_MELEE,
    target: "single-enemy",
    // "Off-Hand Attack. Must follow a lead attack. If it hits, this attack
    // strikes for +10...25 damage and you gain 5...20 Energy."
    attack: {
      weapon: "daggers",
      weaponDamage: 1,
      bonusDamage: {
        scaling: { attributeId: "assassin.dagger-mastery", atZero: 10, atTwelve: 22 },
      },
      conditionalBonus: undefined,
      strikes: 1,
      unblockable: false,
      chain: { role: "off-hand", follows: "lead" },
      criticalWhen: undefined,
      damageType: undefined,
      armorPenetration: 0,
      flightSpeed: undefined,
      onCritical: [],
      onFailedToHit: [],
      onBlocked: [],
    },
    effects: [
      {
        kind: "energy-gain",
        amount: { scaling: { attributeId: "assassin.dagger-mastery", atZero: 5, atTwelve: 17 } },
      },
    ],
  },
  {
    id: "assassin.falling-lotus-strike",
    name: "Falling Lotus Strike",
    gwId: 1990,
    type: "attack",
    elite: false,
    profession: "assassin",
    attributeId: "assassin.dagger-mastery",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0,
    rechargeSeconds: 8,
    range: RANGE_MELEE,
    target: "single-enemy",
    // "Off-Hand Attack. Must strike a knocked-down foe. If it hits, you
    // strike for +15...35 damage and gain 1...12 Energy." No lead needed,
    // as Falling Spider.
    attack: {
      weapon: "daggers",
      weaponDamage: 1,
      bonusDamage: {
        scaling: { attributeId: "assassin.dagger-mastery", atZero: 15, atTwelve: 31 },
      },
      conditionalBonus: undefined,
      strikes: 1,
      unblockable: false,
      chain: { role: "off-hand", follows: undefined, requires: { kind: "target-knocked-down" } },
      criticalWhen: undefined,
      damageType: undefined,
      armorPenetration: 0,
      flightSpeed: undefined,
      onCritical: [],
      onFailedToHit: [],
      onBlocked: [],
    },
    effects: [
      {
        kind: "energy-gain",
        amount: { scaling: { attributeId: "assassin.dagger-mastery", atZero: 1, atTwelve: 9.8 } },
      },
    ],
  },
  {
    id: "assassin.nine-tail-strike",
    name: "Nine Tail Strike",
    gwId: 986,
    type: "attack",
    elite: false,
    profession: "assassin",
    attributeId: "assassin.dagger-mastery",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0,
    rechargeSeconds: 8,
    range: RANGE_MELEE,
    target: "single-enemy",
    // "Dual Attack. Must follow an off-hand attack. Nine Tail Strike cannot
    // be blocked and strikes for +15...40 damage if it hits."
    attack: {
      weapon: "daggers",
      weaponDamage: 1,
      bonusDamage: {
        scaling: { attributeId: "assassin.dagger-mastery", atZero: 15, atTwelve: 35 },
      },
      conditionalBonus: undefined,
      strikes: 2,
      unblockable: true,
      chain: { role: "dual", follows: "off-hand" },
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
    id: "assassin.disrupting-stab",
    name: "Disrupting Stab",
    gwId: 1025,
    type: "attack",
    elite: false,
    profession: "assassin",
    attributeId: "assassin.dagger-mastery",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0,
    rechargeSeconds: 10,
    range: RANGE_MELEE,
    target: "single-enemy",
    // "Lead Attack. If this attack hits, it interrupts target foe's action.
    // If that action was a spell, it is disabled for 3...10 seconds": 9 s.
    attack: {
      weapon: "daggers",
      weaponDamage: 1,
      bonusDamage: undefined,
      conditionalBonus: undefined,
      strikes: 1,
      unblockable: false,
      chain: { role: "lead", follows: undefined },
      criticalWhen: undefined,
      damageType: undefined,
      armorPenetration: 0,
      flightSpeed: undefined,
      onCritical: [],
      onFailedToHit: [],
      onBlocked: [],
    },
    effects: [
      { kind: "interrupt" },
      {
        kind: "if",
        condition: { kind: "interrupted-spell" },
        effects: [{ kind: "disable-skill", which: "interrupted", seconds: { flat: 9 } }],
      },
    ],
  },
  {
    id: "assassin.temple-strike",
    name: "Temple Strike",
    gwId: 988,
    type: "attack",
    elite: true,
    profession: "assassin",
    attributeId: "assassin.dagger-mastery",
    cost: { kind: "energy", amount: 15 },
    activationSeconds: 0,
    rechargeSeconds: 20,
    range: RANGE_MELEE,
    target: "single-enemy",
    // "Elite Off-Hand Attack. Must follow a lead attack. If this attack
    // hits, target foe is Dazed and Blinded for 1...10 seconds, and if
    // target foe is casting a spell, that foe is interrupted": 8 s, cast
    // or not.
    attack: {
      weapon: "daggers",
      weaponDamage: 1,
      bonusDamage: undefined,
      conditionalBonus: undefined,
      strikes: 1,
      unblockable: false,
      chain: { role: "off-hand", follows: "lead" },
      criticalWhen: undefined,
      damageType: undefined,
      armorPenetration: 0,
      flightSpeed: undefined,
      onCritical: [],
      onFailedToHit: [],
      onBlocked: [],
    },
    effects: [
      { kind: "interrupt", only: "spell" },
      {
        kind: "apply-status",
        statusId: "dazed",
        durationSeconds: {
          scaling: { attributeId: "assassin.dagger-mastery", atZero: 1, atTwelve: 8.2 },
        },
      },
      {
        kind: "apply-status",
        statusId: "blind",
        durationSeconds: {
          scaling: { attributeId: "assassin.dagger-mastery", atZero: 1, atTwelve: 8.2 },
        },
      },
    ],
  },
  {
    id: "assassin.vampiric-assault",
    name: "Vampiric Assault",
    gwId: 1986,
    type: "attack",
    elite: false,
    profession: "assassin",
    attributeId: "assassin.deadly-arts",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0,
    rechargeSeconds: 8,
    range: RANGE_MELEE,
    target: "single-enemy",
    // "Dual Attack. Must follow an off-hand attack. If this attack hits,
    // you steal 10...40 Health": 34 per blow that hits.
    attack: {
      weapon: "daggers",
      weaponDamage: 1,
      bonusDamage: undefined,
      conditionalBonus: undefined,
      strikes: 2,
      unblockable: false,
      chain: { role: "dual", follows: "off-hand" },
      criticalWhen: undefined,
      damageType: undefined,
      armorPenetration: 0,
      flightSpeed: undefined,
      onCritical: [],
      onFailedToHit: [],
      onBlocked: [],
    },
    effects: [
      {
        kind: "life-steal",
        amount: { scaling: { attributeId: "assassin.deadly-arts", atZero: 10, atTwelve: 34 } },
      },
    ],
  },
  {
    id: "assassin.shattering-assault",
    name: "Shattering Assault",
    gwId: 1634,
    type: "attack",
    elite: true,
    profession: "assassin",
    attributeId: "assassin.critical-strikes",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 0,
    rechargeSeconds: 6,
    range: RANGE_MELEE,
    target: "single-enemy",
    // "Elite Dual Attack. Must follow an off-hand attack. If it hits, you
    // deal 5...50 damage and target foe loses one enchantment. This attack
    // cannot be blocked": one enchantment per blow that hits.
    attack: {
      weapon: "daggers",
      weaponDamage: 1,
      bonusDamage: {
        scaling: { attributeId: "assassin.critical-strikes", atZero: 5, atTwelve: 41 },
      },
      conditionalBonus: undefined,
      strikes: 2,
      unblockable: true,
      chain: { role: "dual", follows: "off-hand" },
      criticalWhen: undefined,
      damageType: undefined,
      armorPenetration: 0,
      flightSpeed: undefined,
      onCritical: [],
      onFailedToHit: [],
      onBlocked: [],
    },
    effects: [{ kind: "remove-status", category: "enchantment", count: 1 }],
  },
  {
    id: "assassin.signet-of-shadows",
    name: "Signet of Shadows",
    gwId: 876,
    type: "signet",
    elite: false,
    profession: "assassin",
    attributeId: "assassin.deadly-arts",
    cost: undefined,
    activationSeconds: 1,
    rechargeSeconds: 15,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "Target foe takes 5...35 damage. If your target was Blinded, that foe
    // suffers an additional 15...60 damage": 29, and 51 more in the same
    // packet on a Blind foe.
    effects: [
      {
        kind: "damage",
        amount: { scaling: { attributeId: "assassin.deadly-arts", atZero: 5, atTwelve: 29 } },
        type: "typeless",
        armorPenetration: 0,
        conditionalBonus: {
          condition: { kind: "target-has-status", statusId: "blind" },
          amount: { scaling: { attributeId: "assassin.deadly-arts", atZero: 15, atTwelve: 51 } },
        },
      },
    ],
  },
  /* ---------------------------------------------------------------------- */
  /* Assassin touch skills (#1643)                                          */
  /* ---------------------------------------------------------------------- */
  {
    id: "assassin.lift-enchantment",
    name: "Lift Enchantment",
    gwId: 1645,
    type: "skill",
    elite: false,
    profession: "assassin",
    // GW1's "No Attribute": any assassin can use it.
    attributeId: undefined,
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0.25,
    rechargeSeconds: 10,
    // "Touch target foe", as Plague Touch's.
    touch: true,
    range: RANGE_MELEE,
    target: "single-enemy",
    attack: undefined,
    // "If target touched foe is knocked down, that foe loses one
    // enchantment." Standing: nothing, the cost and recharge spent.
    effects: [
      {
        kind: "if",
        condition: { kind: "target-knocked-down" },
        effects: [{ kind: "remove-status", category: "enchantment", count: 1 }],
      },
    ],
  },
  {
    id: "assassin.desperate-strike",
    name: "Desperate Strike",
    gwId: 948,
    type: "attack",
    elite: false,
    profession: "assassin",
    attributeId: "assassin.dagger-mastery",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0,
    rechargeSeconds: 6,
    range: RANGE_MELEE,
    target: "single-enemy",
    // "Lead Attack. If you have less than 50...80% Health, you deal
    // +15...60 damage" (#1757): 74% and 51, their rank-12 values.
    attack: {
      weapon: "daggers",
      weaponDamage: 1,
      bonusDamage: undefined,
      conditionalBonus: {
        condition: { kind: "caster-health-below", fraction: 0.74 },
        amount: { scaling: { attributeId: "assassin.dagger-mastery", atZero: 15, atTwelve: 51 } },
      },
      strikes: 1,
      unblockable: false,
      chain: { role: "lead", follows: undefined },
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
    id: "assassin.repeating-strike",
    name: "Repeating Strike",
    gwId: 976,
    type: "attack",
    elite: false,
    profession: "assassin",
    attributeId: "assassin.dagger-mastery",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0,
    rechargeSeconds: 0,
    range: RANGE_MELEE,
    target: "single-enemy",
    // "Off-Hand Attack. Must follow an off-hand attack. If it hits, this
    // attack strikes for +10...30 damage. If it misses, it takes an
    // additional 15 seconds to recharge" (#1757): 26 at rank 12. A block or
    // an out-of-sequence miss is a miss too.
    attack: {
      weapon: "daggers",
      weaponDamage: 1,
      bonusDamage: {
        scaling: { attributeId: "assassin.dagger-mastery", atZero: 10, atTwelve: 26 },
      },
      conditionalBonus: undefined,
      strikes: 1,
      unblockable: false,
      chain: { role: "off-hand", follows: "off-hand" },
      criticalWhen: undefined,
      damageType: undefined,
      armorPenetration: 0,
      flightSpeed: undefined,
      onCritical: [],
      onFailedToHit: [{ kind: "lengthen-recharge", of: "this-skill", seconds: { flat: 15 } }],
      onBlocked: [],
    },
    effects: [],
  },
  {
    id: "assassin.impale",
    name: "Impale",
    gwId: 1033,
    type: "skill",
    elite: false,
    profession: "assassin",
    attributeId: "assassin.deadly-arts",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 1,
    rechargeSeconds: 15,
    range: RANGE_MELEE,
    target: "single-enemy",
    attack: undefined,
    // "Must follow a dual attack. Target foe is struck for 25...100 earth
    // damage and suffers from a Deep Wound for 5...20 seconds" (#1757): 85
    // and 17 s at rank 12. GW1 will not let it be used without the dual
    // mark; here a skill that is no attack has no "must follow", so without
    // it Impale is paid for, recharges and does nothing. The mark stays.
    effects: [
      {
        kind: "if",
        condition: { kind: "target-chain-mark", role: "dual" },
        effects: [
          {
            kind: "damage",
            amount: { scaling: { attributeId: "assassin.deadly-arts", atZero: 25, atTwelve: 85 } },
            type: "earth",
            armorPenetration: 0,
          },
          {
            kind: "apply-status",
            statusId: "deep-wound",
            durationSeconds: {
              scaling: { attributeId: "assassin.deadly-arts", atZero: 5, atTwelve: 17 },
            },
          },
        ],
      },
    ],
  },
  {
    id: "assassin.siphon-speed",
    name: "Siphon Speed",
    gwId: 951,
    type: "hex",
    elite: false,
    profession: "assassin",
    attributeId: "assassin.deadly-arts",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 1,
    rechargeSeconds: 30,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "For 5...15 seconds, target foe moves 33% slower and you move 33%
    // faster. This spell recharges 50% faster if cast on a moving foe"
    // (#1757): 13 s, its rank-12 value.
    effects: [
      {
        kind: "apply-status",
        statusId: "siphon-speed",
        durationSeconds: {
          scaling: { attributeId: "assassin.deadly-arts", atZero: 5, atTwelve: 13 },
        },
      },
      {
        kind: "if",
        condition: { kind: "target-moving" },
        effects: [{ kind: "recharge-faster", fraction: 0.5 }],
      },
    ],
  },
  {
    id: "assassin.way-of-the-fox",
    name: "Way of the Fox",
    gwId: 949,
    type: "enchantment",
    elite: false,
    profession: "assassin",
    attributeId: "assassin.shadow-arts",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0.25,
    rechargeSeconds: 30,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "For 10...35 seconds, your next 1...6 attacks cannot be blocked"
    // (#1757): 30 s, its rank-12 value; the count is the status's.
    effects: [
      {
        kind: "apply-status",
        statusId: "way-of-the-fox",
        durationSeconds: {
          scaling: { attributeId: "assassin.shadow-arts", atZero: 10, atTwelve: 30 },
        },
      },
    ],
  },
  /* ---------------------------------------------------------------------- */
  /* Death triggers (#1762)                                                 */
  /* ---------------------------------------------------------------------- */
  {
    id: "assassin.assassins-promise",
    name: "Assassin's Promise",
    gwId: 1035,
    type: "hex",
    elite: true,
    profession: "assassin",
    attributeId: "assassin.deadly-arts",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0.75,
    rechargeSeconds: 45,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "For 5...15 seconds, if target foe dies, you gain 5...20 Energy and
    // all your skills are recharged": 13 s, its rank-12 value.
    effects: [
      {
        kind: "apply-status",
        statusId: "assassins-promise",
        durationSeconds: {
          scaling: { attributeId: "assassin.deadly-arts", atZero: 5, atTwelve: 13 },
        },
      },
    ],
  },
  /* ---------------------------------------------------------------------- */
  /* Shadow Step and return (#1826)                                         */
  /* ---------------------------------------------------------------------- */
  {
    id: "assassin.shadow-fang",
    name: "Shadow Fang",
    gwId: 2052,
    type: "hex",
    elite: false,
    profession: "assassin",
    attributeId: "assassin.deadly-arts",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 0.25,
    rechargeSeconds: 20,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "Shadow Step to target foe. For 10 seconds, this hex does nothing.
    // When this hex ends, you return to your original location and that foe
    // suffers from a Deep Wound" (#1826): the hex's end does both.
    effects: [
      { kind: "shadow-step", to: "target" },
      { kind: "apply-status", statusId: "shadow-fang", durationSeconds: { flat: 10 } },
    ],
  },
  {
    id: "assassin.aura-of-displacement",
    name: "Aura of Displacement",
    gwId: 771,
    type: "enchantment",
    elite: true,
    profession: "assassin",
    // GW1's "No Attribute": any assassin can use it.
    attributeId: undefined,
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0.25,
    rechargeSeconds: 20,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "When you cast Aura of Displacement, Shadow Step to target foe. When
    // you stop maintaining Aura of Displacement you return to your original
    // location" (#1826): maintained on its caster, not the foe.
    effects: [
      { kind: "shadow-step", to: "target" },
      { kind: "maintain-status", on: "caster", statusId: "aura-of-displacement" },
    ],
  },
  {
    id: "assassin.shadow-meld",
    name: "Shadow Meld",
    gwId: 1654,
    type: "enchantment",
    elite: true,
    profession: "assassin",
    // GW1's "No Attribute": any assassin can use it.
    attributeId: undefined,
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0.25,
    // GW1 Aftercast delay: a shadow step that does not exclusively target a foe has none.
    aftercast: false,
    rechargeSeconds: 10,
    range: RANGE_SPELL,
    target: "single-other-ally",
    attack: undefined,
    // "Shadow Step to target other ally. When you stop maintaining this
    // enchantment, you return to your original location" (#1826).
    effects: [
      { kind: "shadow-step", to: "target" },
      { kind: "maintain-status", on: "caster", statusId: "shadow-meld" },
    ],
  },
  {
    id: "assassin.shadow-of-haste",
    name: "Shadow of Haste",
    gwId: 929,
    type: "stance",
    elite: false,
    profession: "assassin",
    attributeId: "assassin.shadow-arts",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0,
    rechargeSeconds: 45,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "For 10...34...40 seconds you move 15% faster than normal. When Shadow
    // of Haste ends, you Shadow Step to your original location" (#1826).
    effects: [
      {
        kind: "apply-status",
        statusId: "shadow-of-haste",
        durationSeconds: {
          scaling: { attributeId: "assassin.shadow-arts", atZero: 10, atTwelve: 34 },
        },
      },
    ],
  },
  {
    id: "assassin.return",
    name: "Return",
    gwId: 770,
    type: "spell",
    elite: false,
    profession: "assassin",
    attributeId: "assassin.shadow-arts",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0.25,
    // GW1 Aftercast delay: a shadow step that does not exclusively target a foe has none.
    aftercast: false,
    rechargeSeconds: 15,
    range: RANGE_SPELL,
    target: "single-other-ally",
    attack: undefined,
    // "All adjacent foes are Crippled for 3...7...8 seconds. Shadow Step to
    // target other ally's location" (#1826): foes adjacent to the caster,
    // before it steps. No way back.
    effects: [
      {
        kind: "splash",
        hits: "foes",
        radius: AREA_ADJACENT,
        around: "caster",
        maxTargets: undefined,
        effects: [
          {
            kind: "apply-status",
            statusId: "crippled",
            durationSeconds: {
              scaling: { attributeId: "assassin.shadow-arts", atZero: 3, atTwelve: 7 },
            },
          },
        ],
      },
      { kind: "shadow-step", to: "target" },
    ],
  },
  /* ---------------------------------------------------------------------- */
  /* 'N for each X' (#1760)                                                 */
  /* ---------------------------------------------------------------------- */

  {
    id: "assassin.sadists-signet",
    name: "Sadist's Signet",
    gwId: 1991,
    type: "signet",
    elite: false,
    profession: "assassin",
    attributeId: "assassin.deadly-arts",
    cost: undefined,
    activationSeconds: 1,
    rechargeSeconds: 8,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "You gain 10...34...40 Health for each condition on target foe" (#1760):
    // the wiki's current range; the corpus' 10...45 is pre-update.
    effects: [
      {
        kind: "heal",
        received: "gain",
        recipient: "caster",
        amount: { flat: 0 },
        per: {
          count: { kind: "statuses", on: "target", categories: ["condition"] },
          amount: { scaling: { attributeId: "assassin.deadly-arts", atZero: 10, atTwelve: 34 } },
          max: undefined,
        },
      },
    ],
  },
  /* ---------------------------------------------------------------------- */
  /* Shadow step 2 (#1930), at their rank-12 values                          */
  /* ---------------------------------------------------------------------- */
  {
    id: "assassin.recall",
    name: "Recall",
    gwId: 925,
    type: "enchantment",
    elite: false,
    profession: "assassin",
    // GW1's "No Attribute": any assassin can use it.
    attributeId: undefined,
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 1,
    rechargeSeconds: 10,
    range: RANGE_SPELL,
    target: "single-other-ally",
    attack: undefined,
    // "While you maintain Recall, nothing happens. When Recall ends, you
    // Shadow Step to the ally you targeted": maintained on its caster, the
    // ally remembered; the status's end does the rest.
    effects: [{ kind: "maintain-status", on: "caster", statusId: "recall" }],
  },
  {
    id: "assassin.spirit-walk",
    name: "Spirit Walk",
    gwId: 1040,
    type: "spell",
    elite: false,
    profession: "assassin",
    // GW1's "No Attribute": any assassin can use it.
    attributeId: undefined,
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0.25,
    // GW1 Aftercast delay: a shadow step that does not exclusively target a foe has none.
    aftercast: false,
    rechargeSeconds: 8,
    range: RANGE_SPELL,
    target: "allied-spirit",
    attack: undefined,
    // "Shadow Step to target spirit": GW1 allows a foe's too; here, as every
    // spirit skill, only one of the caster's side.
    effects: [{ kind: "shadow-step", to: "target" }],
  },
  {
    id: "assassin.swap",
    name: "Swap",
    gwId: 1653,
    type: "spell",
    elite: false,
    profession: "assassin",
    // GW1's "No Attribute": any assassin can use it.
    attributeId: undefined,
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0.25,
    // GW1 Aftercast delay: a shadow step that does not exclusively target a foe has none.
    aftercast: false,
    rechargeSeconds: 10,
    range: RANGE_SPELL,
    target: "allied-summoned-creature",
    attack: undefined,
    // "You and target summoned creature Shadow Step to each other's location."
    effects: [{ kind: "shadow-step", to: "swap" }],
  },
  {
    id: "assassin.dark-prison",
    name: "Dark Prison",
    gwId: 1044,
    type: "hex",
    elite: false,
    profession: "assassin",
    attributeId: "assassin.deadly-arts",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 0.25,
    rechargeSeconds: 30,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "Shadow Step to target foe. For 1...6 seconds, that foe moves 33%
    // slower": 5 s. The step and the hex land apart, as the wiki notes.
    effects: [
      { kind: "shadow-step", to: "target" },
      {
        kind: "apply-status",
        statusId: "dark-prison",
        durationSeconds: {
          scaling: { attributeId: "assassin.deadly-arts", atZero: 1, atTwelve: 5 },
        },
      },
    ],
  },
  {
    id: "assassin.shadow-walk",
    name: "Shadow Walk",
    gwId: 1650,
    type: "stance",
    elite: false,
    profession: "assassin",
    // GW1's "No Attribute": any assassin can use it.
    attributeId: undefined,
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0,
    rechargeSeconds: 30,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "Shadow Step to target foe. For 15 seconds, nothing happens. Your
    // attack skills are disabled for 1 second, and your stances and
    // enchantments are disabled for 10 seconds. When this stance ends, you
    // return to your original location": the stance on its caster.
    effects: [
      { kind: "shadow-step", to: "target" },
      {
        kind: "apply-status",
        on: "caster",
        statusId: "shadow-walk",
        durationSeconds: { flat: 15 },
      },
      { kind: "disable-own-skills", which: "types", types: ["attack"], seconds: { flat: 1 } },
      {
        kind: "disable-own-skills",
        which: "types",
        types: ["enchantment", "stance"],
        seconds: { flat: 10 },
      },
    ],
  },
  {
    id: "assassin.shadow-form",
    name: "Shadow Form",
    gwId: 826,
    type: "enchantment",
    elite: true,
    profession: "assassin",
    attributeId: "assassin.shadow-arts",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 1,
    rechargeSeconds: 60,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // PvP (#1951): "For 5...15 seconds, all hostile spells that target you
    // fail and all attacks against you miss. When Shadow Form ends, lose
    // all but 5...50 Health": 13 s.
    effects: [{ kind: "apply-status", statusId: "shadow-form", durationSeconds: { flat: 13 } }],
  },
  // Enchantment party moves (#1975).
  {
    id: "assassin.dark-apostasy",
    name: "Dark Apostasy",
    gwId: 1029,
    type: "enchantment",
    elite: true,
    profession: "assassin",
    attributeId: "assassin.critical-strikes",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 0.25,
    rechargeSeconds: 15,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "For 3...17 seconds, every time you successfully land a critical hit,
    // you remove one enchantment from your target. If you remove an
    // enchantment in this way, you lose 10...3 Energy or Dark Apostasy
    // ends": 14 s, and 4 Energy, the enchantment's.
    effects: [
      {
        kind: "apply-status",
        statusId: "dark-apostasy",
        durationSeconds: {
          scaling: { attributeId: "assassin.critical-strikes", atZero: 3, atTwelve: 14.2 },
        },
      },
    ],
  },
  {
    id: "assassin.mirrored-stance",
    name: "Mirrored Stance",
    gwId: 816,
    type: "hex",
    elite: false,
    profession: "assassin",
    attributeId: "assassin.shadow-arts",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0.25,
    rechargeSeconds: 15,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "For 10...35 seconds, whenever target foe enters a stance, you enter
    // the same stance" (#1965): 30.
    effects: [
      {
        kind: "apply-status",
        statusId: "mirrored-stance",
        durationSeconds: {
          scaling: { attributeId: "assassin.shadow-arts", atZero: 10, atTwelve: 30 },
        },
      },
    ],
  },
  /* ---------------------------------------------------------------------- */
  /* Chain and Paradox tools (#2134), at their rank-12 values               */
  /* ---------------------------------------------------------------------- */
  {
    id: "assassin.way-of-the-empty-palm",
    name: "Way of the Empty Palm",
    gwId: 987,
    type: "enchantment",
    elite: true,
    profession: "assassin",
    attributeId: "assassin.deadly-arts",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0.25,
    rechargeSeconds: 10,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "For 5...15 seconds, off-hand and dual attacks cost no Energy and
    // recharge 25...50% faster": 13 s.
    effects: [
      {
        kind: "apply-status",
        statusId: "way-of-the-empty-palm",
        durationSeconds: {
          scaling: { attributeId: "assassin.deadly-arts", atZero: 5, atTwelve: 13 },
        },
      },
    ],
  },
  {
    id: "assassin.mark-of-instability",
    name: "Mark of Instability",
    gwId: 978,
    type: "hex",
    elite: false,
    profession: "assassin",
    // GW1's "No Attribute".
    attributeId: undefined,
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 0.25,
    rechargeSeconds: 20,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "For 20 seconds, the next time you hit target foe with a dual attack
    // skill that foe is knocked down."
    effects: [
      { kind: "apply-status", statusId: "mark-of-instability", durationSeconds: { flat: 20 } },
    ],
  },
  {
    id: "assassin.deadly-paradox",
    name: "Deadly Paradox",
    gwId: 572,
    type: "stance",
    elite: false,
    profession: "assassin",
    attributeId: "assassin.deadly-arts",
    cost: { kind: "energy", amount: 15 },
    activationSeconds: 0,
    rechargeSeconds: 10,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "All of your attack skills are disabled for 10 seconds. For 5...15
    // seconds, your Assassin skills activate and recharge 33% faster": 13 s.
    // Its own recharge was paid before the stance lands.
    effects: [
      {
        kind: "disable-own-skills",
        which: "attacks",
        exceptWeapon: undefined,
        seconds: { flat: 10 },
      },
      {
        kind: "apply-status",
        statusId: "deadly-paradox",
        durationSeconds: {
          scaling: { attributeId: "assassin.deadly-arts", atZero: 5, atTwelve: 13 },
        },
      },
    ],
  },
  {
    id: "assassin.wastrels-collapse",
    name: "Wastrel's Collapse",
    gwId: 1644,
    type: "skill",
    elite: true,
    profession: "assassin",
    // GW1's "No Attribute".
    attributeId: undefined,
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0.25,
    rechargeSeconds: 20,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "Shadow Step to target foe. If target foe is not using a skill, that
    // foe is knocked down. All of your non-dagger attack skills are
    // disabled for 10 seconds."
    effects: [
      { kind: "shadow-step", to: "target" },
      {
        kind: "if",
        condition: { kind: "not", condition: { kind: "target-using-skill" } },
        effects: [{ kind: "knockdown", durationSeconds: KNOCKDOWN_SECONDS }],
      },
      {
        kind: "disable-own-skills",
        which: "attacks",
        exceptWeapon: "daggers",
        seconds: { flat: 10 },
      },
    ],
  },
  {
    id: "assassin.unseen-fury",
    name: "Unseen Fury",
    gwId: 1041,
    type: "stance",
    elite: false,
    profession: "assassin",
    attributeId: "assassin.shadow-arts",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0,
    rechargeSeconds: 45,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // PvP: "For 15...60 seconds, you cannot be blocked by Blinded foes": 51 s.
    effects: [
      {
        kind: "apply-status",
        statusId: "unseen-fury",
        durationSeconds: {
          scaling: { attributeId: "assassin.shadow-arts", atZero: 15, atTwelve: 51 },
        },
      },
    ],
  },
  /* ---------------------------------------------------------------------- */
  /* Assassin staples 6 (#2233)                                             */
  /* ---------------------------------------------------------------------- */
  {
    id: "assassin.entangling-asp",
    name: "Entangling Asp",
    gwId: 784,
    type: "spell",
    elite: false,
    profession: "assassin",
    attributeId: "assassin.deadly-arts",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 1,
    rechargeSeconds: 20,
    range: RANGE_MELEE,
    target: "single-enemy",
    attack: undefined,
    // "Must follow a lead attack. Target foe is knocked down and becomes
    // Poisoned for 5...20 seconds": 17 s at rank 12. As Impale, without
    // the lead mark it is paid for, recharges and does nothing.
    effects: [
      {
        kind: "if",
        condition: { kind: "target-chain-mark", role: "lead" },
        effects: [
          { kind: "knockdown", durationSeconds: KNOCKDOWN_SECONDS },
          {
            kind: "apply-status",
            statusId: "poison",
            durationSeconds: {
              scaling: { attributeId: "assassin.deadly-arts", atZero: 5, atTwelve: 17 },
            },
          },
        ],
      },
    ],
  },
  {
    id: "assassin.assault-enchantments",
    name: "Assault Enchantments",
    gwId: 1643,
    type: "skill",
    elite: true,
    profession: "assassin",
    // GW1's "No Attribute": any assassin can use it.
    attributeId: undefined,
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0.25,
    rechargeSeconds: 8,
    range: RANGE_MELEE,
    target: "single-enemy",
    attack: undefined,
    // "Must follow a dual attack. Target foe loses all enchantments." As
    // Impale, without the dual mark it is paid for and does nothing.
    effects: [
      {
        kind: "if",
        condition: { kind: "target-chain-mark", role: "dual" },
        effects: [{ kind: "remove-status", category: "enchantment", count: "all" }],
      },
    ],
  },
  {
    id: "assassin.hidden-caltrops",
    name: "Hidden Caltrops",
    gwId: 1642,
    type: "hex",
    elite: true,
    profession: "assassin",
    attributeId: "assassin.shadow-arts",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 1,
    rechargeSeconds: 12,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "Your non-Assassin skills are disabled for 3 seconds. For 1...10
    // seconds, target foe moves 50% slower. When this hex ends that foe is
    // crippled for 1...15 seconds": 8 s and 12 s at rank 12. The price is
    // paid even if the hex comes off at once.
    effects: [
      {
        kind: "disable-own-skills",
        which: "other-professions",
        profession: "assassin",
        exceptTypes: [],
        seconds: { flat: 3 },
      },
      {
        kind: "apply-status",
        statusId: "hidden-caltrops",
        durationSeconds: {
          scaling: { attributeId: "assassin.shadow-arts", atZero: 1, atTwelve: 8.2 },
        },
      },
    ],
  },
  /* ---------------------------------------------------------------------- */
  /* Count conditions (#2247), at their rank-12 values                       */
  /* ---------------------------------------------------------------------- */
  {
    id: "assassin.signet-of-twilight",
    name: "Signet of Twilight",
    gwId: 1648,
    type: "signet",
    elite: false,
    profession: "assassin",
    attributeId: undefined,
    cost: undefined,
    activationSeconds: 1,
    rechargeSeconds: 20,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "For each hex on target foe, that foe loses one enchantment".
    effects: [
      {
        kind: "remove-status",
        category: "enchantment",
        count: 0,
        perCount: { kind: "statuses", on: "target", categories: ["hex"] },
      },
    ],
  },
  {
    id: "assassin.signet-of-malice",
    name: "Signet of Malice",
    gwId: 1036,
    type: "signet",
    elite: false,
    profession: "assassin",
    attributeId: undefined,
    cost: undefined,
    activationSeconds: 0.25,
    rechargeSeconds: 5,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "For each condition suffered by target foe, you lose one condition".
    effects: [
      {
        kind: "remove-status",
        from: "caster",
        category: "condition",
        count: 0,
        perCount: { kind: "statuses", on: "target", categories: ["condition"] },
      },
    ],
  },
  {
    id: "assassin.signet-of-deadly-corruption",
    name: "Signet of Deadly Corruption",
    gwId: 2186,
    type: "signet",
    elite: false,
    profession: "assassin",
    attributeId: "assassin.deadly-arts",
    cost: undefined,
    activationSeconds: 1,
    rechargeSeconds: 12,
    range: RANGE_MELEE,
    target: "single-enemy",
    attack: undefined,
    // PvP: "Must follow a dual attack. Target foe takes 5...35 damage for
    // each condition on that foe (maximum 130 damage)": 29 each. As Impale,
    // without the dual mark it is paid for, recharges and does nothing.
    effects: [
      {
        kind: "if",
        condition: { kind: "target-chain-mark", role: "dual" },
        effects: [
          {
            kind: "damage",
            amount: { flat: 0 },
            type: "typeless",
            armorPenetration: 0,
            per: {
              count: { kind: "statuses", on: "target", categories: ["condition"] },
              amount: { scaling: { attributeId: "assassin.deadly-arts", atZero: 5, atTwelve: 29 } },
              max: { flat: 130 },
            },
          },
        ],
      },
    ],
  },
  {
    id: "assassin.way-of-the-assassin",
    name: "Way of the Assassin",
    gwId: 1649,
    type: "stance",
    elite: true,
    profession: "assassin",
    attributeId: "assassin.critical-strikes",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0,
    rechargeSeconds: 12,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "For the next 20 seconds while wielding daggers, you attack 5...20%
    // faster and have a +5...35% chance to land a critical hit": the
    // stance's.
    effects: [
      { kind: "apply-status", statusId: "way-of-the-assassin", durationSeconds: { flat: 20 } },
    ],
  },
  // Staples (#2368).
  {
    id: "assassin.golden-skull-strike",
    name: "Golden Skull Strike",
    gwId: 1635,
    type: "attack",
    elite: true,
    profession: "assassin",
    attributeId: "assassin.dagger-mastery",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 0,
    rechargeSeconds: 15,
    range: RANGE_MELEE,
    target: "single-enemy",
    // "Off-Hand Attack. If you are under the effects of an enchantment and
    // this attack hits, target foe is Dazed 1...12 seconds": 10 s at rank
    // 12. It needs no lead.
    attack: {
      weapon: "daggers",
      weaponDamage: 1,
      bonusDamage: undefined,
      conditionalBonus: undefined,
      strikes: 1,
      unblockable: false,
      chain: { role: "off-hand", follows: undefined },
      criticalWhen: undefined,
      damageType: undefined,
      armorPenetration: 0,
      flightSpeed: undefined,
      onCritical: [],
      onFailedToHit: [],
      onBlocked: [],
    },
    effects: [
      {
        kind: "if",
        condition: { kind: "caster-has", category: "enchantment" },
        effects: [
          {
            kind: "apply-status",
            statusId: "dazed",
            durationSeconds: {
              scaling: { attributeId: "assassin.dagger-mastery", atZero: 1, atTwelve: 9.8 },
            },
          },
        ],
      },
    ],
  },
  {
    id: "assassin.foxs-promise",
    name: "Fox's Promise",
    gwId: 1640,
    type: "enchantment",
    elite: true,
    profession: "assassin",
    attributeId: "assassin.dagger-mastery",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 1,
    rechargeSeconds: 20,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "For 5...20 seconds, your dagger attacks cannot be blocked": 17 s at
    // rank 12; the status ends on the first failed hit.
    effects: [
      {
        kind: "apply-status",
        statusId: "foxs-promise",
        durationSeconds: {
          scaling: { attributeId: "assassin.dagger-mastery", atZero: 5, atTwelve: 17 },
        },
      },
    ],
  },
  {
    id: "assassin.seeping-wound",
    name: "Seeping Wound",
    gwId: 1034,
    type: "hex",
    elite: true,
    profession: "assassin",
    attributeId: "assassin.critical-strikes",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 0.25,
    rechargeSeconds: 10,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "For 1...7 seconds, target foe moves 33% slower. That foe takes
    // 5...25 damage each second while suffering from a condition": 6 s
    // at rank 12; the damage is the status's.
    effects: [
      {
        kind: "apply-status",
        statusId: "seeping-wound",
        durationSeconds: {
          scaling: { attributeId: "assassin.critical-strikes", atZero: 1, atTwelve: 5.8 },
        },
      },
    ],
  },
  {
    id: "assassin.shameful-fear",
    name: "Shameful Fear",
    gwId: 927,
    type: "hex",
    elite: false,
    profession: "assassin",
    attributeId: "assassin.deadly-arts",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 1,
    rechargeSeconds: 10,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "For 10 seconds, target foe moves 10% faster than normal. For each
    // second, if that foe is moving, that foe takes 5...20 damage": the
    // status does both.
    effects: [{ kind: "apply-status", statusId: "shameful-fear", durationSeconds: { flat: 10 } }],
  },
  {
    id: "assassin.blinding-powder",
    name: "Blinding Powder",
    gwId: 973,
    type: "spell",
    elite: false,
    profession: "assassin",
    attributeId: "assassin.shadow-arts",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0.25,
    rechargeSeconds: 20,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "Must follow an off-hand attack. Target foe and all adjacent foes
    // become Blinded for 3...15 seconds": 13 s at rank 12. As Impale,
    // without the off-hand mark it is paid for, recharges and does nothing.
    effects: [
      {
        kind: "if",
        condition: { kind: "target-chain-mark", role: "off-hand" },
        effects: [
          {
            kind: "splash",
            hits: "foes",
            radius: AREA_ADJACENT,
            maxTargets: undefined,
            includesCentre: true,
            effects: [
              {
                kind: "apply-status",
                statusId: "blind",
                durationSeconds: {
                  scaling: { attributeId: "assassin.shadow-arts", atZero: 3, atTwelve: 12.6 },
                },
              },
            ],
          },
        ],
      },
    ],
  },
  {
    id: "assassin.smoke-powder-defense",
    name: "Smoke Powder Defense",
    gwId: 2136,
    type: "stance",
    elite: false,
    profession: "assassin",
    attributeId: "assassin.shadow-arts",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0,
    rechargeSeconds: 20,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "For 8 seconds, the next time you are struck, you take half damage
    // and all adjacent foes are Blinded" (#2362): the stance's.
    effects: [
      { kind: "apply-status", statusId: "smoke-powder-defense", durationSeconds: { flat: 8 } },
    ],
  },
  {
    id: "assassin.flashing-blades",
    name: "Flashing Blades",
    gwId: 1042,
    type: "stance",
    elite: true,
    profession: "assassin",
    attributeId: "assassin.dagger-mastery",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 0,
    rechargeSeconds: 30,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "For 5...30 seconds, you have a 75% chance to block incoming attacks
    // while attacking" (#2374): 25 s at rank 12; the attacker's damage on
    // a block is the status's.
    effects: [
      {
        kind: "apply-status",
        statusId: "flashing-blades",
        durationSeconds: {
          scaling: { attributeId: "assassin.dagger-mastery", atZero: 5, atTwelve: 25 },
        },
      },
    ],
  },
  {
    id: "assassin.sharpen-daggers",
    name: "Sharpen Daggers",
    gwId: 926,
    type: "enchantment",
    elite: false,
    profession: "assassin",
    attributeId: "assassin.critical-strikes",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0.5,
    rechargeSeconds: 20,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // Staples (#2413). "For 5...30 seconds, your dagger attacks cause
    // Bleeding for 5...15 seconds": 25 at rank 12; the status bleeds.
    effects: [
      {
        kind: "apply-status",
        statusId: "sharpen-daggers",
        durationSeconds: {
          scaling: { attributeId: "assassin.critical-strikes", atZero: 5, atTwelve: 25 },
        },
      },
    ],
  },
  {
    id: "assassin.assassins-remedy",
    name: "Assassin's Remedy",
    gwId: 1639,
    type: "enchantment",
    elite: false,
    profession: "assassin",
    attributeId: "assassin.critical-strikes",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 1,
    rechargeSeconds: 20,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // PvP: "For 30 seconds, the next 1...10 attack skills you use remove
    // one condition" (#2428): the uses are the status's.
    effects: [
      { kind: "apply-status", statusId: "assassins-remedy", durationSeconds: { flat: 30 } },
    ],
  },
  /* ---------------------------------------------------------------------- */
  /* Narrower filters (#2432)                                                */
  /* ---------------------------------------------------------------------- */
  {
    id: "assassin.blades-of-steel",
    name: "Blades of Steel",
    gwId: 1020,
    type: "attack",
    elite: false,
    profession: "assassin",
    attributeId: "assassin.dagger-mastery",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0,
    rechargeSeconds: 8,
    range: RANGE_MELEE,
    target: "single-enemy",
    // "Must follow an off-hand attack. If it hits, this attack strikes for
    // +5...16 damage (maximum bonus 60) for each recharging dagger
    // attack": itself among them, its recharge started as it strikes.
    attack: {
      weapon: "daggers",
      weaponDamage: 1,
      bonusDamage: undefined,
      conditionalBonus: undefined,
      bonusPer: {
        count: {
          kind: "recharging-skills",
          of: "caster",
          attributeId: undefined,
          type: "attack",
          weapon: "daggers",
        },
        amount: { scaling: { attributeId: "assassin.dagger-mastery", atZero: 5, atTwelve: 13.8 } },
        max: { flat: 60 },
      },
      strikes: 2,
      unblockable: false,
      chain: { role: "dual", follows: "off-hand" },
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
    id: "assassin.way-of-the-lotus",
    name: "Way of the Lotus",
    gwId: 977,
    type: "enchantment",
    elite: false,
    profession: "assassin",
    attributeId: "assassin.shadow-arts",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0.25,
    rechargeSeconds: 20,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "For 20 seconds, the next time you hit with a dual attack skill, you
    // gain 5...20 Energy": the hit is the status's.
    effects: [
      { kind: "apply-status", statusId: "way-of-the-lotus", durationSeconds: { flat: 20 } },
    ],
  },
  {
    id: "assassin.mark-of-insecurity",
    name: "Mark of Insecurity",
    gwId: 570,
    type: "hex",
    elite: true,
    profession: "assassin",
    attributeId: "assassin.deadly-arts",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 1,
    rechargeSeconds: 10,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "For 5...25 seconds, target foe suffers from -1...5 Health
    // degeneration, and enchantments and stances on that foe expire
    // 20...60% faster. All of your non-Assassin skills are disabled for 5
    // seconds" (#2373). The price is paid even if the hex comes off at once.
    effects: [
      {
        kind: "disable-own-skills",
        which: "other-professions",
        profession: "assassin",
        exceptTypes: [],
        seconds: { flat: 5 },
      },
      {
        kind: "apply-status",
        statusId: "mark-of-insecurity",
        durationSeconds: {
          scaling: { attributeId: "assassin.deadly-arts", atZero: 5, atTwelve: 21 },
        },
      },
    ],
  },
  /* ---------------------------------------------------------------------- */
  /* Dropped leftovers (#2446)                                             */
  /* ---------------------------------------------------------------------- */
  {
    id: "assassin.augury-of-death",
    name: "Augury of Death",
    gwId: 1646,
    type: "hex",
    elite: false,
    profession: "assassin",
    attributeId: "assassin.deadly-arts",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 1,
    rechargeSeconds: 20,
    range: RANGE_SPELL / 2,
    target: "single-enemy",
    attack: undefined,
    // "For 5...35 seconds, the next time damage would drop target foe's
    // Health below 50%, you inflict a Deep Wound for 5...20 seconds and
    // Shadow Step to that foe. This spell has half the normal range" (#2446).
    effects: [
      {
        kind: "apply-status",
        statusId: "augury-of-death",
        durationSeconds: {
          scaling: { attributeId: "assassin.deadly-arts", atZero: 5, atTwelve: 29 },
        },
      },
    ],
  },
  /* ---------------------------------------------------------------------- */
  /* Mechanics (#2479)                                                      */
  /* ---------------------------------------------------------------------- */
  {
    id: "assassin.shadow-shroud",
    name: "Shadow Shroud",
    gwId: 928,
    type: "hex",
    elite: true,
    profession: "assassin",
    attributeId: "assassin.shadow-arts",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0.25,
    rechargeSeconds: 20,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // The base record; its numbers are the PvP split's (3452). "For 2...7
    // seconds, target foe cannot be the target of enchantments": the
    // status's, which strips none already on it.
    effects: [
      {
        kind: "apply-status",
        statusId: "shadow-shroud",
        durationSeconds: {
          scaling: { attributeId: "assassin.shadow-arts", atZero: 2, atTwelve: 6 },
        },
      },
    ],
  },
  /* ---------------------------------------------------------------------- */
  /* Mechanics (#2501)                                                      */
  /* ---------------------------------------------------------------------- */
  {
    id: "assassin.deadly-haste",
    name: "Deadly Haste",
    gwId: 1638,
    type: "enchantment",
    elite: false,
    profession: "assassin",
    attributeId: "assassin.critical-strikes",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 1,
    rechargeSeconds: 20,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "For 10...35 seconds, half-ranged spells cast 5...50% faster and
    // recharge 5...60% faster": 30 s at 12; the rest is the enchantment's.
    effects: [
      {
        kind: "apply-status",
        statusId: "deadly-haste",
        durationSeconds: {
          scaling: { attributeId: "assassin.critical-strikes", atZero: 10, atTwelve: 30 },
        },
      },
    ],
  },
  /* ---------------------------------------------------------------------- */
  /* Mechanics (#2502)                                                      */
  /* ---------------------------------------------------------------------- */
  {
    id: "assassin.siphon-strength",
    name: "Siphon Strength",
    gwId: 827,
    type: "hex",
    elite: true,
    profession: "assassin",
    attributeId: "assassin.deadly-arts",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 1,
    rechargeSeconds: 10,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "For 5...20 seconds, target foe deals -5...50 damage with attacks and
    // all of your attacks against that foe have an additional 50% chance of
    // being a critical hit": 17 s at 12; the rest is the hex's.
    effects: [
      {
        kind: "apply-status",
        statusId: "siphon-strength",
        durationSeconds: {
          scaling: { attributeId: "assassin.deadly-arts", atZero: 5, atTwelve: 17 },
        },
      },
    ],
  },
  {
    id: "assassin.shadowy-burden",
    name: "Shadowy Burden",
    gwId: 950,
    type: "hex",
    elite: false,
    profession: "assassin",
    attributeId: "assassin.shadow-arts",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 0.25,
    rechargeSeconds: 15,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "For 3...15 seconds, target foe moves 25% slower and while target foe
    // has no other hexes, that foe has 20...30 less armor against your
    // attacks": 12.6 s at 12; the rest is the hex's.
    effects: [
      {
        kind: "apply-status",
        statusId: "shadowy-burden",
        durationSeconds: {
          scaling: { attributeId: "assassin.shadow-arts", atZero: 3, atTwelve: 12.6 },
        },
      },
    ],
  },
  /* ---------------------------------------------------------------------- */
  /* Mechanics (#2504)                                                      */
  /* ---------------------------------------------------------------------- */
  {
    id: "assassin.scorpion-wire",
    name: "Scorpion Wire",
    gwId: 815,
    type: "hex",
    elite: false,
    profession: "assassin",
    attributeId: "assassin.deadly-arts",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 1,
    // GW1 Aftercast delay: named among the exceptions that have none.
    aftercast: false,
    rechargeSeconds: 10,
    range: RANGE_SPELL / 2,
    target: "single-enemy",
    attack: undefined,
    // "For 8...20 seconds, the next time you and target foe are more than
    // 75' apart, you Shadow Step to that foe and that foe is knocked down.
    // This spell has half the normal range": the hex's trigger.
    effects: [
      {
        kind: "apply-status",
        statusId: "scorpion-wire",
        durationSeconds: {
          scaling: { attributeId: "assassin.deadly-arts", atZero: 8, atTwelve: 17.6 },
        },
      },
    ],
  },
  {
    id: "assassin.expunge-enchantments",
    name: "Expunge Enchantments",
    gwId: 990,
    type: "skill",
    elite: false,
    profession: "assassin",
    attributeId: "assassin.deadly-arts",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 0.75,
    rechargeSeconds: 30,
    // "Target touched foe."
    touch: true,
    range: RANGE_MELEE,
    target: "single-enemy",
    attack: undefined,
    // "Target foe loses 1 enchantment. All of your other non-attack skills
    // are disabled for 8...4 seconds. For each skill disabled in this way,
    // target touched foe loses 1 additional enchantment": 4.8 s at 12.
    effects: [
      { kind: "remove-status", category: "enchantment", count: 1 },
      {
        kind: "disable-own-skills",
        which: "other-non-attacks",
        seconds: { scaling: { attributeId: "assassin.deadly-arts", atZero: 8, atTwelve: 4.8 } },
      },
      {
        kind: "remove-status",
        category: "enchantment",
        count: 0,
        perCount: { kind: "own-skills-disabled" },
      },
    ],
  },
  {
    id: "assassin.locusts-fury",
    name: "Locust's Fury",
    gwId: 1030,
    type: "enchantment",
    elite: true,
    profession: "assassin",
    attributeId: "assassin.critical-strikes",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 0.5,
    rechargeSeconds: 10,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "For 10...35 seconds, you have an additional 50% chance to double
    // strike while using daggers."
    effects: [
      {
        kind: "apply-status",
        statusId: "locusts-fury",
        durationSeconds: {
          scaling: { attributeId: "assassin.critical-strikes", atZero: 10, atTwelve: 30 },
        },
      },
    ],
  },
  {
    id: "assassin.way-of-the-master",
    name: "Way of the Master",
    gwId: 2187,
    type: "enchantment",
    elite: false,
    profession: "assassin",
    attributeId: "assassin.critical-strikes",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0.25,
    rechargeSeconds: 30,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "For 60 seconds, while holding a non-dagger weapon, you have an
    // additional 3...33% chance to land a critical hit."
    effects: [
      {
        kind: "apply-status",
        statusId: "way-of-the-master",
        durationSeconds: { flat: 60 },
      },
    ],
  },
];
