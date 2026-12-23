import {
  AREA_ADJACENT,
  AREA_EARSHOT,
  AREA_NEARBY,
  RANGE_COMPASS,
  RANGE_MELEE,
  RANGE_SPELL,
} from "../../distances.js";
import { KNOCKDOWN_SECONDS, type Skill } from "../types.js";

export const WARRIOR_SKILLS: readonly Skill[] = [
  {
    id: "warrior.swift-chop",
    name: "Swift Chop",
    gwId: 341,
    type: "attack",
    elite: false,
    profession: "warrior",
    attributeId: "warrior.axe-mastery",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0,
    rechargeSeconds: 4,
    range: RANGE_MELEE,
    target: "single-enemy",
    attack: {
      weapon: "axe",
      weaponDamage: 1,
      bonusDamage: { scaling: { attributeId: "warrior.axe-mastery", atZero: 1, atTwelve: 16.2 } },
      // "If Swift Chop is blocked, target foe takes 1...16 damage and
      // suffers a Deep Wound for 20 seconds."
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
          amount: { scaling: { attributeId: "warrior.axe-mastery", atZero: 1, atTwelve: 16.2 } },
          type: "typeless",
          armorPenetration: 0,
        },
        { kind: "apply-status", statusId: "deep-wound", durationSeconds: { flat: 20 } },
      ],
    },
    effects: [],
  },
  {
    id: "warrior.backbreaker",
    name: "Backbreaker",
    gwId: 358,
    type: "attack",
    elite: true,
    profession: "warrior",
    attributeId: "warrior.hammer-mastery",
    cost: { kind: "adrenaline", amount: 9 },
    activationSeconds: 0,
    rechargeSeconds: 0,
    range: RANGE_MELEE,
    target: "single-enemy",
    // GW1: +1...16 damage and a knockdown, 4 s with 8 Strength or more and
    // 2 s below. A PvP Backbreaker has the Strength, so it is a flat 4 s (#544).
    attack: {
      weapon: "hammer",
      weaponDamage: 1,
      bonusDamage: {
        scaling: { attributeId: "warrior.hammer-mastery", atZero: 1, atTwelve: 16.2 },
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
    effects: [{ kind: "knockdown", durationSeconds: 4 }],
  },
  {
    id: "warrior.hammer-bash",
    name: "Hammer Bash",
    gwId: 331,
    type: "attack",
    elite: false,
    profession: "warrior",
    attributeId: "warrior.hammer-mastery",
    // GW1: "Lose all adrenaline. If Hammer Bash hits, your target is
    // knocked down." The loss is the price, paid on a miss too (#1097).
    cost: { kind: "adrenaline", amount: 6 },
    losesAllAdrenaline: true,
    activationSeconds: 0,
    rechargeSeconds: 0,
    range: RANGE_MELEE,
    target: "single-enemy",
    attack: {
      weapon: "hammer",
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
    effects: [{ kind: "knockdown", durationSeconds: KNOCKDOWN_SECONDS }],
  },

  /* ---------------------------------------------------------------------- */
  /* Skills enabled by the status/interrupt mechanics (Sprints 12-15)         */
  /* ---------------------------------------------------------------------- */

  {
    id: "warrior.distracting-blow",
    name: "Distracting Blow",
    gwId: 325,
    type: "attack",
    elite: false,
    profession: "warrior",
    // GW1's "No Attribute": nothing scales, and any warrior can use it.
    attributeId: undefined,
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0.5,
    rechargeSeconds: 10,
    range: RANGE_MELEE,
    target: "single-enemy",
    // No area: the real skill also disrupts foes adjacent to the target,
    // but only with a scythe, and there are no scythes yet.
    // A swing of any melee weapon that deals no damage: still an attack,
    // so blind makes it miss, and a miss interrupts nothing.
    attack: {
      weapon: "melee",
      weaponDamage: 0,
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
    effects: [{ kind: "interrupt" }],
  },
  {
    id: "warrior.sever-artery",
    name: "Sever Artery",
    gwId: 382,
    type: "attack",
    elite: false,
    profession: "warrior",
    attributeId: "warrior.swordsmanship",
    cost: { kind: "adrenaline", amount: 3 },
    activationSeconds: 0,
    rechargeSeconds: 0,
    range: RANGE_MELEE,
    target: "single-enemy",
    attack: {
      weapon: "sword",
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
    // "...the opponent begins bleeding for 5...21...25 seconds": 21 s, its
    // rank-12 value.
    effects: [
      {
        kind: "apply-status",
        statusId: "bleeding",
        durationSeconds: {
          scaling: { attributeId: "warrior.swordsmanship", atZero: 5, atTwelve: 21 },
        },
      },
    ],
  },
  {
    id: "warrior.eviscerate",
    name: "Eviscerate",
    gwId: 338,
    type: "attack",
    elite: true,
    profession: "warrior",
    attributeId: "warrior.axe-mastery",
    cost: { kind: "adrenaline", amount: 8 },
    activationSeconds: 0,
    rechargeSeconds: 0,
    range: RANGE_MELEE,
    target: "single-enemy",
    attack: {
      weapon: "axe",
      weaponDamage: 1,
      bonusDamage: { scaling: { attributeId: "warrior.axe-mastery", atZero: 10, atTwelve: 38 } },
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
    // "...and inflict a Deep Wound ... for 5...17...20 seconds": 17 s, its
    // rank-12 value.
    effects: [
      {
        kind: "apply-status",
        statusId: "deep-wound",
        durationSeconds: {
          scaling: { attributeId: "warrior.axe-mastery", atZero: 5, atTwelve: 17 },
        },
      },
    ],
  },
  {
    id: "warrior.executioners-strike",
    name: "Executioner's Strike",
    gwId: 336,
    type: "attack",
    elite: false,
    profession: "warrior",
    attributeId: "warrior.axe-mastery",
    cost: { kind: "adrenaline", amount: 7 },
    activationSeconds: 0,
    rechargeSeconds: 0,
    range: RANGE_MELEE,
    target: "single-enemy",
    attack: {
      weapon: "axe",
      weaponDamage: 1,
      bonusDamage: { scaling: { attributeId: "warrior.axe-mastery", atZero: 15, atTwelve: 39 } },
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
  },

  /* ---------------------------------------------------------------------- */
  /* Stances (#523): one at a time, a new one ends the old                  */
  /* ---------------------------------------------------------------------- */

  {
    id: "warrior.sprint",
    name: "Sprint",
    gwId: 349,
    type: "stance",
    elite: false,
    profession: "warrior",
    attributeId: "warrior.strength",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0,
    rechargeSeconds: 15,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "For 8...13...14 seconds, you move 25% faster": 13 s, its rank-12
    // value.
    effects: [
      {
        kind: "apply-status",
        statusId: "sprint",
        durationSeconds: {
          scaling: { attributeId: "warrior.strength", atZero: 8, atTwelve: 12.8 },
        },
      },
    ],
  },
  {
    id: "warrior.frenzy",
    name: "Frenzy",
    gwId: 346,
    type: "stance",
    elite: false,
    profession: "warrior",
    attributeId: "warrior.strength",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0,
    rechargeSeconds: 4,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "For 8 seconds, you attack 33% faster but take 160% damage."
    effects: [{ kind: "apply-status", statusId: "frenzy", durationSeconds: { flat: 8 } }],
  },

  /* ---------------------------------------------------------------------- */
  /* Signets and shouts (#524)                                               */
  /* ---------------------------------------------------------------------- */

  {
    id: "warrior.healing-signet",
    name: "Healing Signet",
    gwId: 1,
    type: "signet",
    elite: false,
    profession: "warrior",
    attributeId: "warrior.tactics",
    // A signet costs nothing: usable at 0 energy.
    cost: undefined,
    activationSeconds: 2,
    rechargeSeconds: 4,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "You have -40 armor while using this skill."
    whileActivating: "healing-signet-armor",
    // A heal, though the text says "gain": the wiki's bug (#3999).
    effects: [
      {
        kind: "heal",
        received: "heal",
        amount: { scaling: { attributeId: "warrior.tactics", atZero: 82, atTwelve: 154 } },
      },
    ],
  },
  {
    id: "warrior.watch-yourself",
    name: '"Watch Yourself!"',
    gwId: 348,
    type: "shout",
    elite: false,
    profession: "warrior",
    attributeId: "warrior.tactics",
    cost: { kind: "adrenaline", amount: 4 },
    activationSeconds: 0,
    rechargeSeconds: 4,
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
    // +21 armor for 10 seconds, ending after 3 incoming attacks: its
    // rank-12 numbers, in the status.
    effects: [{ kind: "apply-status", statusId: "watch-yourself", durationSeconds: { flat: 10 } }],
  },
  {
    id: "warrior.bonettis-defense",
    name: "Bonetti's Defense",
    gwId: 380,
    type: "stance",
    elite: false,
    profession: "warrior",
    attributeId: "warrior.tactics",
    cost: { kind: "adrenaline", amount: 8 },
    activationSeconds: 0,
    rechargeSeconds: 0,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "For 5...11 seconds, you have a 75% chance to block melee and
    // projectile attacks" (#1329): 10 s, its rank-12 value. The block's
    // 5 Energy and its end on a skill are the status's.
    effects: [
      {
        kind: "apply-status",
        statusId: "bonettis-defense",
        durationSeconds: { scaling: { attributeId: "warrior.tactics", atZero: 5, atTwelve: 9.8 } },
      },
    ],
  },
  {
    id: "warrior.deflect-arrows",
    name: "Deflect Arrows",
    gwId: 373,
    type: "stance",
    elite: false,
    profession: "warrior",
    attributeId: "warrior.tactics",
    cost: { kind: "adrenaline", amount: 5 },
    activationSeconds: 0,
    rechargeSeconds: 12,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "For 1...6 seconds, you have a 75% chance to block attacks" (#1329):
    // 5 s, its rank-12 value; the Bleeding a blocked projectile spreads is
    // the status's.
    effects: [
      {
        kind: "apply-status",
        statusId: "deflect-arrows",
        durationSeconds: { scaling: { attributeId: "warrior.tactics", atZero: 1, atTwelve: 5 } },
      },
    ],
  },
  {
    id: "warrior.gladiators-defense",
    name: "Gladiator's Defense",
    gwId: 372,
    type: "stance",
    elite: true,
    profession: "warrior",
    attributeId: "warrior.tactics",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0,
    rechargeSeconds: 20,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "For 5...11 seconds, you have a 75% chance to block incoming
    // attacks" (#1329): 10 s, its rank-12 value; the attacker's 29 damage
    // on a blocked melee attack is the status's.
    effects: [
      {
        kind: "apply-status",
        statusId: "gladiators-defense",
        durationSeconds: { scaling: { attributeId: "warrior.tactics", atZero: 5, atTwelve: 9.8 } },
      },
    ],
  },
  {
    id: "warrior.disciplined-stance",
    name: "Disciplined Stance",
    gwId: 376,
    type: "stance",
    elite: false,
    profession: "warrior",
    attributeId: "warrior.tactics",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0,
    rechargeSeconds: 15,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "For 1...4 seconds, you gain +10 armor and have a 75% chance to
    // block attacks" (#1329): 3 s, its rank-12 value.
    effects: [
      {
        kind: "apply-status",
        statusId: "disciplined-stance",
        durationSeconds: { scaling: { attributeId: "warrior.tactics", atZero: 1, atTwelve: 3.4 } },
      },
    ],
  },
  {
    id: "warrior.balanced-stance",
    name: "Balanced Stance",
    gwId: 371,
    type: "stance",
    elite: false,
    profession: "warrior",
    attributeId: "warrior.tactics",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0,
    rechargeSeconds: 30,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "For 8...20 seconds, you cannot be knocked down and you do not
    // suffer extra damage from a critical attack" (#1329): 18 s, its
    // rank-12 value.
    effects: [
      {
        kind: "apply-status",
        statusId: "balanced-stance",
        durationSeconds: { scaling: { attributeId: "warrior.tactics", atZero: 8, atTwelve: 17.6 } },
      },
    ],
  },
  {
    id: "warrior.disrupting-chop",
    name: "Disrupting Chop",
    gwId: 340,
    type: "attack",
    elite: false,
    profession: "warrior",
    attributeId: "warrior.axe-mastery",
    cost: { kind: "adrenaline", amount: 5 },
    activationSeconds: 0,
    rechargeSeconds: 0,
    range: RANGE_MELEE,
    target: "single-enemy",
    attack: {
      weapon: "axe",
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
    // "If it hits, this attack interrupts the target's current action. If
    // that action was a skill, that skill is disabled for an additional
    // 20 seconds."
    effects: [
      { kind: "interrupt" },
      { kind: "disable-skill", which: "interrupted", seconds: { flat: 20 } },
    ],
  },

  /* ---------------------------------------------------------------------- */
  /* Warrior and Monk staples (#936)                                        */
  /* ---------------------------------------------------------------------- */

  {
    id: "warrior.cyclone-axe",
    name: "Cyclone Axe",
    gwId: 330,
    type: "attack",
    elite: false,
    profession: "warrior",
    attributeId: "warrior.axe-mastery",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0,
    rechargeSeconds: 4,
    range: RANGE_MELEE,
    target: "single-enemy",
    // "Perform a spinning axe attack striking for +4...10...12 damage to
    // all adjacent opponents": the target, then every foe adjacent to
    // you, each its own blow.
    area: {
      radius: AREA_ADJACENT,
      origin: "caster",
      affects: "enemies",
      maxTargets: undefined,
      includesCaster: false,
    },
    attack: {
      weapon: "axe",
      weaponDamage: 1,
      bonusDamage: { scaling: { attributeId: "warrior.axe-mastery", atZero: 4, atTwelve: 10.4 } },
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
  },
  {
    id: "warrior.for-great-justice",
    name: '"For Great Justice!"',
    gwId: 343,
    type: "shout",
    elite: false,
    profession: "warrior",
    // GW1's "No Attribute": any warrior can use it.
    attributeId: undefined,
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0,
    rechargeSeconds: 45,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // The PvP split: "For 8 seconds, whenever you hit with an attack, you
    // gain 1 additional strike of adrenaline."
    effects: [
      { kind: "apply-status", statusId: "for-great-justice", durationSeconds: { flat: 8 } },
    ],
  },
  /* ---------------------------------------------------------------------- */
  /* Warrior Swordsmanship staples (#1354)                                  */
  /* ---------------------------------------------------------------------- */
  {
    id: "warrior.hamstring",
    name: "Hamstring",
    gwId: 320,
    type: "attack",
    elite: false,
    profession: "warrior",
    attributeId: "warrior.swordsmanship",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0,
    rechargeSeconds: 10,
    range: RANGE_MELEE,
    target: "single-enemy",
    attack: {
      weapon: "sword",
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
    // "If this attack hits, your target is Crippled for 3...15 seconds": 13 s,
    // its rank-12 value.
    effects: [
      {
        kind: "apply-status",
        statusId: "crippled",
        durationSeconds: {
          scaling: { attributeId: "warrior.swordsmanship", atZero: 3, atTwelve: 12.6 },
        },
      },
    ],
  },
  {
    id: "warrior.pure-strike",
    name: "Pure Strike",
    gwId: 328,
    type: "attack",
    elite: false,
    profession: "warrior",
    attributeId: "warrior.swordsmanship",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0,
    rechargeSeconds: 8,
    range: RANGE_MELEE,
    target: "single-enemy",
    attack: {
      weapon: "sword",
      weaponDamage: 1,
      bonusDamage: { scaling: { attributeId: "warrior.swordsmanship", atZero: 1, atTwelve: 24.2 } },
      conditionalBonus: undefined,
      strikes: 1,
      unblockable: { kind: "caster-lacks", category: "stance" },
      chain: undefined,
      criticalWhen: undefined,
      damageType: undefined,
      armorPenetration: 0,
      flightSpeed: undefined,
      onCritical: [],
      onFailedToHit: [],
      onBlocked: [],
    },
    // "If Pure Strike hits, you strike for +1...30 damage. If you are not using
    // a stance, Pure Strike cannot be blocked": +24, its rank-12 value. The
    // stance is read as the block is rolled.
    effects: [],
  },
  {
    id: "warrior.gash",
    name: "Gash",
    gwId: 384,
    type: "attack",
    elite: false,
    profession: "warrior",
    attributeId: "warrior.swordsmanship",
    cost: { kind: "adrenaline", amount: 5 },
    activationSeconds: 0,
    rechargeSeconds: 0,
    range: RANGE_MELEE,
    target: "single-enemy",
    attack: {
      weapon: "sword",
      weaponDamage: 1,
      bonusDamage: undefined,
      conditionalBonus: {
        condition: { kind: "target-has-status", statusId: "bleeding" },
        amount: { scaling: { attributeId: "warrior.swordsmanship", atZero: 5, atTwelve: 17 } },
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
    // "If this attack hits a Bleeding foe, you strike for 5...20 more damage
    // and that foe suffers a Deep Wound ... for 5...20 seconds": 17 and 17 s at
    // rank 12. The bleeding is read before this blow's own effects land.
    effects: [
      {
        kind: "if",
        condition: { kind: "target-has-status", statusId: "bleeding" },
        effects: [
          {
            kind: "apply-status",
            statusId: "deep-wound",
            durationSeconds: {
              scaling: { attributeId: "warrior.swordsmanship", atZero: 5, atTwelve: 17 },
            },
          },
        ],
      },
    ],
  },
  {
    id: "warrior.final-thrust",
    name: "Final Thrust",
    gwId: 385,
    type: "attack",
    elite: false,
    profession: "warrior",
    attributeId: "warrior.swordsmanship",
    cost: { kind: "adrenaline", amount: 8 },
    losesAllAdrenaline: true,
    activationSeconds: 0,
    rechargeSeconds: 0,
    range: RANGE_MELEE,
    target: "single-enemy",
    attack: {
      weapon: "sword",
      weaponDamage: 1,
      bonusDamage: { scaling: { attributeId: "warrior.swordsmanship", atZero: 5, atTwelve: 33 } },
      conditionalBonus: {
        condition: { kind: "target-health-below", fraction: 0.5 },
        amount: { scaling: { attributeId: "warrior.swordsmanship", atZero: 5, atTwelve: 33 } },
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
    // "Lose all adrenaline. If Final Thrust hits, you deal 5...40 more damage.
    // This damage is doubled if your target was below 50% Health": 33, its
    // rank-12 value, and 33 more below half. The loss is paid on a miss too.
    effects: [],
  },
  {
    id: "warrior.galrath-slash",
    name: "Galrath Slash",
    gwId: 383,
    type: "attack",
    elite: false,
    profession: "warrior",
    attributeId: "warrior.swordsmanship",
    cost: { kind: "adrenaline", amount: 7 },
    activationSeconds: 0,
    rechargeSeconds: 0,
    range: RANGE_MELEE,
    target: "single-enemy",
    attack: {
      weapon: "sword",
      weaponDamage: 1,
      bonusDamage: { scaling: { attributeId: "warrior.swordsmanship", atZero: 1, atTwelve: 32.2 } },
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
    // "This attack strikes for +1...40 damage if it hits": 32, its rank-12
    // value.
    effects: [],
  },
  {
    id: "warrior.savage-slash",
    name: "Savage Slash",
    gwId: 390,
    type: "attack",
    elite: false,
    profession: "warrior",
    attributeId: "warrior.swordsmanship",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0.5,
    rechargeSeconds: 10,
    range: RANGE_MELEE,
    target: "single-enemy",
    attack: {
      weapon: "sword",
      weaponDamage: 1,
      bonusDamage: undefined,
      conditionalBonus: {
        condition: { kind: "target-casting", spell: true },
        amount: { scaling: { attributeId: "warrior.swordsmanship", atZero: 1, atTwelve: 32.2 } },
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
    // "If this attack hits, it interrupts target foe's action. If that action
    // was a spell, you deal 1...40 extra damage": 32, its rank-12 value, read
    // as the blow lands, before the interrupt.
    effects: [{ kind: "interrupt" }],
  },
  {
    id: "warrior.hundred-blades",
    name: "Hundred Blades",
    gwId: 381,
    type: "skill",
    elite: true,
    profession: "warrior",
    attributeId: "warrior.swordsmanship",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0,
    rechargeSeconds: 20,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // PvP: "For 15 seconds, whenever you attack with a sword, all adjacent
    // foes take 10...30 slashing damage." The splash is the status's.
    effects: [{ kind: "apply-status", statusId: "hundred-blades", durationSeconds: { flat: 15 } }],
  },
  {
    id: "warrior.dragon-slash",
    name: "Dragon Slash",
    gwId: 907,
    type: "attack",
    elite: true,
    profession: "warrior",
    attributeId: "warrior.swordsmanship",
    cost: { kind: "adrenaline", amount: 7 },
    activationSeconds: 0,
    rechargeSeconds: 0,
    range: RANGE_MELEE,
    target: "single-enemy",
    attack: {
      weapon: "sword",
      weaponDamage: 1,
      bonusDamage: { scaling: { attributeId: "warrior.swordsmanship", atZero: 10, atTwelve: 34 } },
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
    // "If Dragon Slash hits, you strike for +10...40 damage and gain 1...5
    // strikes of adrenaline": +34 and 4 strikes, the rank-12 values. They land
    // after its own cost is paid.
    effects: [
      {
        kind: "adrenaline-gain",
        strikes: { scaling: { attributeId: "warrior.swordsmanship", atZero: 1, atTwelve: 4.2 } },
      },
    ],
  },
  /* ---------------------------------------------------------------------- */
  /* Warrior Hammer Mastery staples (#1357)                                 */
  /* ---------------------------------------------------------------------- */
  {
    id: "warrior.mighty-blow",
    name: "Mighty Blow",
    gwId: 351,
    type: "attack",
    elite: false,
    profession: "warrior",
    attributeId: "warrior.hammer-mastery",
    cost: { kind: "adrenaline", amount: 7 },
    activationSeconds: 0,
    rechargeSeconds: 0,
    range: RANGE_MELEE,
    target: "single-enemy",
    // "If this attack hits, you strike for +10...40 damage": 34 at rank 12.
    attack: {
      weapon: "hammer",
      weaponDamage: 1,
      bonusDamage: {
        scaling: { attributeId: "warrior.hammer-mastery", atZero: 10, atTwelve: 34 },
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
    effects: [],
  },
  {
    id: "warrior.crushing-blow",
    name: "Crushing Blow",
    gwId: 352,
    type: "attack",
    elite: false,
    profession: "warrior",
    attributeId: "warrior.hammer-mastery",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0,
    rechargeSeconds: 10,
    range: RANGE_MELEE,
    target: "single-enemy",
    // "If this attack hits, you strike for +1...20 damage. If you hit a
    // knocked-down foe you inflict a Deep Wound ... for 5...20 seconds":
    // +16 and 17 s at rank 12.
    attack: {
      weapon: "hammer",
      weaponDamage: 1,
      bonusDamage: {
        scaling: { attributeId: "warrior.hammer-mastery", atZero: 1, atTwelve: 16.2 },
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
    effects: [
      {
        kind: "if",
        condition: { kind: "target-knocked-down" },
        effects: [
          {
            kind: "apply-status",
            statusId: "deep-wound",
            durationSeconds: {
              scaling: { attributeId: "warrior.hammer-mastery", atZero: 5, atTwelve: 17 },
            },
          },
        ],
      },
    ],
  },
  {
    id: "warrior.irresistible-blow",
    name: "Irresistible Blow",
    gwId: 356,
    type: "attack",
    elite: false,
    profession: "warrior",
    attributeId: "warrior.hammer-mastery",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0,
    rechargeSeconds: 6,
    range: RANGE_MELEE,
    target: "single-enemy",
    // "If this attack hits, you strike for +5...20 damage. If Irresistible
    // Blow is blocked, your target is knocked down and takes 5...20
    // damage": 17 at rank 12, both.
    attack: {
      weapon: "hammer",
      weaponDamage: 1,
      bonusDamage: {
        scaling: { attributeId: "warrior.hammer-mastery", atZero: 5, atTwelve: 17 },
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
      onBlocked: [
        { kind: "knockdown", durationSeconds: KNOCKDOWN_SECONDS },
        {
          kind: "damage",
          amount: { scaling: { attributeId: "warrior.hammer-mastery", atZero: 5, atTwelve: 17 } },
          type: "typeless",
          armorPenetration: 0,
        },
      ],
    },
    effects: [],
  },
  {
    id: "warrior.counter-blow",
    name: "Counter Blow",
    gwId: 357,
    type: "attack",
    elite: false,
    profession: "warrior",
    attributeId: "warrior.hammer-mastery",
    cost: { kind: "adrenaline", amount: 4 },
    activationSeconds: 0,
    rechargeSeconds: 0,
    range: RANGE_MELEE,
    target: "single-enemy",
    attack: {
      weapon: "hammer",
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
    // "If this attack hits an attacking foe, that foe is knocked down."
    effects: [
      {
        kind: "if",
        condition: { kind: "target-attacking" },
        effects: [{ kind: "knockdown", durationSeconds: KNOCKDOWN_SECONDS }],
      },
    ],
  },
  {
    id: "warrior.heavy-blow",
    name: "Heavy Blow",
    gwId: 359,
    type: "attack",
    elite: false,
    profession: "warrior",
    attributeId: "warrior.hammer-mastery",
    // "Lose all adrenaline": the price, paid on a miss too, as Hammer Bash's.
    cost: { kind: "adrenaline", amount: 5 },
    losesAllAdrenaline: true,
    activationSeconds: 0,
    rechargeSeconds: 0,
    range: RANGE_MELEE,
    target: "single-enemy",
    // "If this attack hits a foe suffering from Weakness, that foe is
    // knocked down and you strike for +1...30 damage": +24 at rank 12.
    // Weakness is read as the blow lands, before this blow's own effects.
    attack: {
      weapon: "hammer",
      weaponDamage: 1,
      bonusDamage: undefined,
      conditionalBonus: {
        condition: { kind: "target-has-status", statusId: "weakness" },
        amount: { scaling: { attributeId: "warrior.hammer-mastery", atZero: 1, atTwelve: 24.2 } },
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
    effects: [
      {
        kind: "if",
        condition: { kind: "target-has-status", statusId: "weakness" },
        effects: [{ kind: "knockdown", durationSeconds: KNOCKDOWN_SECONDS }],
      },
    ],
  },
  {
    id: "warrior.staggering-blow",
    name: "Staggering Blow",
    gwId: 360,
    type: "attack",
    elite: false,
    profession: "warrior",
    attributeId: "warrior.hammer-mastery",
    cost: { kind: "adrenaline", amount: 4 },
    // The corpus's 1 s is the swing: a hammer attack takes its weapon's.
    activationSeconds: 0,
    rechargeSeconds: 0,
    range: RANGE_MELEE,
    target: "single-enemy",
    attack: {
      weapon: "hammer",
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
    // "If this hammer blow hits, your target will suffer from Weakness for
    // 5...20 seconds": 17 at rank 12.
    effects: [
      {
        kind: "apply-status",
        statusId: "weakness",
        durationSeconds: {
          scaling: { attributeId: "warrior.hammer-mastery", atZero: 5, atTwelve: 17 },
        },
      },
    ],
  },
  {
    id: "warrior.earth-shaker",
    name: "Earth Shaker",
    gwId: 354,
    type: "attack",
    elite: true,
    profession: "warrior",
    attributeId: "warrior.hammer-mastery",
    cost: { kind: "adrenaline", amount: 8 },
    activationSeconds: 0,
    rechargeSeconds: 0,
    range: RANGE_MELEE,
    target: "single-enemy",
    attack: {
      weapon: "hammer",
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
    failChanceUnless: { attributeId: "warrior.hammer-mastery", rank: 5, chance: 0.5 },
    // "Target foe and all adjacent foes are knocked down", on a hit. It fails
    // half the time at Hammer Mastery 4 or less (#5315).
    effects: [
      { kind: "knockdown", durationSeconds: KNOCKDOWN_SECONDS },
      {
        kind: "splash",
        hits: "foes",
        radius: AREA_ADJACENT,
        maxTargets: undefined,
        effects: [{ kind: "knockdown", durationSeconds: KNOCKDOWN_SECONDS }],
      },
    ],
  },
  {
    id: "warrior.devastating-hammer",
    name: "Devastating Hammer",
    gwId: 355,
    type: "attack",
    elite: true,
    profession: "warrior",
    attributeId: "warrior.hammer-mastery",
    cost: { kind: "adrenaline", amount: 7 },
    activationSeconds: 0,
    rechargeSeconds: 0,
    range: RANGE_MELEE,
    target: "single-enemy",
    attack: {
      weapon: "hammer",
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
    // "If Devastating Hammer hits, your target is knocked down and suffers
    // from Weakness for 5...20 seconds": 17 at rank 12.
    effects: [
      { kind: "knockdown", durationSeconds: KNOCKDOWN_SECONDS },
      {
        kind: "apply-status",
        statusId: "weakness",
        durationSeconds: {
          scaling: { attributeId: "warrior.hammer-mastery", atZero: 5, atTwelve: 17 },
        },
      },
    ],
  },
  /* ---------------------------------------------------------------------- */
  /* Warrior Strength staples (#1359)                                       */
  /* ---------------------------------------------------------------------- */
  {
    id: "warrior.power-attack",
    name: "Power Attack",
    gwId: 322,
    type: "attack",
    elite: false,
    profession: "warrior",
    attributeId: "warrior.strength",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0,
    rechargeSeconds: 3,
    range: RANGE_MELEE,
    target: "single-enemy",
    attack: {
      weapon: "melee",
      weaponDamage: 1,
      bonusDamage: { scaling: { attributeId: "warrior.strength", atZero: 10, atTwelve: 34 } },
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
    // "If this attack hits, you strike for +10...40 damage": +34, its
    // rank-12 value. Any melee weapon.
    effects: [],
  },
  {
    id: "warrior.bulls-strike",
    name: "Bull's Strike",
    gwId: 332,
    type: "attack",
    elite: false,
    profession: "warrior",
    attributeId: "warrior.strength",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0,
    rechargeSeconds: 10,
    range: RANGE_MELEE,
    target: "single-enemy",
    attack: {
      weapon: "melee",
      weaponDamage: 1,
      bonusDamage: undefined,
      conditionalBonus: {
        condition: { kind: "target-moving" },
        amount: { scaling: { attributeId: "warrior.strength", atZero: 5, atTwelve: 25 } },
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
    // "If this attack hits a moving foe, you strike for +5...30 damage, and
    // your target is knocked down": +25, its rank-12 value. Both read the
    // target as the blow lands; a standing foe takes a plain hit.
    effects: [
      {
        kind: "if",
        condition: { kind: "target-moving" },
        effects: [{ kind: "knockdown", durationSeconds: KNOCKDOWN_SECONDS }],
      },
    ],
  },
  {
    id: "warrior.protectors-strike",
    name: "Protector's Strike",
    gwId: 326,
    type: "attack",
    elite: false,
    profession: "warrior",
    attributeId: "warrior.strength",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0.5,
    rechargeSeconds: 6,
    range: RANGE_MELEE,
    target: "single-enemy",
    attack: {
      weapon: "melee",
      weaponDamage: 1,
      bonusDamage: undefined,
      conditionalBonus: {
        condition: { kind: "target-moving" },
        amount: { scaling: { attributeId: "warrior.strength", atZero: 10, atTwelve: 34 } },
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
    // PvP: "If this attack strikes a moving foe, you strike for 10...40 more
    // damage": 34, its rank-12 value. The PvP record recharges in 6 s.
    effects: [],
  },
  {
    id: "warrior.griffons-sweep",
    name: "Griffon's Sweep",
    gwId: 327,
    type: "attack",
    elite: false,
    profession: "warrior",
    attributeId: "warrior.strength",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0,
    rechargeSeconds: 8,
    range: RANGE_MELEE,
    target: "single-enemy",
    attack: {
      weapon: "melee",
      weaponDamage: 1,
      bonusDamage: { scaling: { attributeId: "warrior.strength", atZero: 5, atTwelve: 17 } },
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
        { kind: "knockdown", durationSeconds: KNOCKDOWN_SECONDS },
        {
          kind: "damage",
          amount: { scaling: { attributeId: "warrior.strength", atZero: 10, atTwelve: 29.2 } },
          type: "typeless",
          armorPenetration: 0,
        },
      ],
    },
    // "If this attack hits, you strike for +5...20 damage. If this attack
    // is blocked, your target is knocked down and suffers 10...34 damage":
    // +17 and 29, the rank-12 values. The block's are as Swift Chop's.
    effects: [],
  },
  {
    id: "warrior.rush",
    name: "Rush",
    gwId: 319,
    type: "stance",
    elite: false,
    profession: "warrior",
    attributeId: "warrior.strength",
    cost: { kind: "adrenaline", amount: 4 },
    activationSeconds: 0,
    rechargeSeconds: 0,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "For 8...20 seconds, you move 25% faster": 18 s, its rank-12 value.
    effects: [
      {
        kind: "apply-status",
        statusId: "rush",
        durationSeconds: {
          scaling: { attributeId: "warrior.strength", atZero: 8, atTwelve: 17.6 },
        },
      },
    ],
  },
  {
    id: "warrior.dolyak-signet",
    name: "Dolyak Signet",
    gwId: 361,
    type: "signet",
    elite: false,
    profession: "warrior",
    attributeId: "warrior.strength",
    // A signet costs nothing: usable at 0 energy.
    cost: undefined,
    activationSeconds: 0,
    rechargeSeconds: 20,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "For 8...20 seconds, you have +10...40 armor and cannot be knocked
    // down, but your movement is slowed by 75%": 18 s, its rank-12 value;
    // the armor is the status's.
    effects: [
      {
        kind: "apply-status",
        statusId: "dolyak-signet",
        durationSeconds: {
          scaling: { attributeId: "warrior.strength", atZero: 8, atTwelve: 17.6 },
        },
      },
    ],
  },
  {
    id: "warrior.endure-pain",
    name: "Endure Pain",
    gwId: 347,
    type: "skill",
    elite: false,
    profession: "warrior",
    attributeId: "warrior.strength",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0,
    rechargeSeconds: 30,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "For 7...18 seconds you have an additional 90...300 Health": 16 s, its
    // rank-12 value; the 258 Health is the status's.
    effects: [
      {
        kind: "apply-status",
        statusId: "endure-pain",
        durationSeconds: {
          scaling: { attributeId: "warrior.strength", atZero: 7, atTwelve: 15.8 },
        },
      },
    ],
  },
  {
    id: "warrior.warriors-endurance",
    name: "Warrior's Endurance",
    gwId: 374,
    type: "stance",
    elite: true,
    profession: "warrior",
    attributeId: "warrior.strength",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0,
    rechargeSeconds: 30,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // PvP, a stance: "For 5...35 seconds, you gain 3 Energy each time you
    // hit with a melee attack. Warrior's Endurance cannot raise your Energy
    // above 10...25": 29 s, its rank-12 value; the gain is the status's.
    effects: [
      {
        kind: "apply-status",
        statusId: "warriors-endurance",
        durationSeconds: { scaling: { attributeId: "warrior.strength", atZero: 5, atTwelve: 29 } },
      },
    ],
  },
  // Warrior staples (#1549).
  {
    id: "warrior.flail",
    name: "Flail",
    gwId: 1404,
    type: "stance",
    elite: false,
    profession: "warrior",
    attributeId: "warrior.strength",
    cost: { kind: "adrenaline", amount: 4 },
    activationSeconds: 0,
    rechargeSeconds: 0,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "For 1...15 seconds, you attack 33% faster but move 33% slower"
    // (PvP): 12 s, its rank-12 value.
    effects: [
      {
        kind: "apply-status",
        statusId: "flail",
        durationSeconds: {
          scaling: { attributeId: "warrior.strength", atZero: 1, atTwelve: 12.2 },
        },
      },
    ],
  },
  {
    id: "warrior.defy-pain",
    name: "Defy Pain",
    gwId: 318,
    type: "stance",
    elite: true,
    profession: "warrior",
    attributeId: "warrior.strength",
    cost: { kind: "adrenaline", amount: 5 },
    activationSeconds: 0,
    rechargeSeconds: 0,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "For 20 seconds, you have an additional 90...300 Health and an
    // additional 20 armor" (PvP): its numbers in the status.
    effects: [{ kind: "apply-status", statusId: "defy-pain", durationSeconds: { flat: 20 } }],
  },
  {
    id: "warrior.dismember",
    name: "Dismember",
    gwId: 337,
    type: "attack",
    elite: false,
    profession: "warrior",
    attributeId: "warrior.axe-mastery",
    cost: { kind: "adrenaline", amount: 5 },
    activationSeconds: 0,
    rechargeSeconds: 0,
    range: RANGE_MELEE,
    target: "single-enemy",
    attack: {
      weapon: "axe",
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
    // "If it hits, this axe blow will inflict a Deep Wound on target foe
    // ... for 5...20 seconds": 17 s, its rank-12 value.
    effects: [
      {
        kind: "apply-status",
        statusId: "deep-wound",
        durationSeconds: {
          scaling: { attributeId: "warrior.axe-mastery", atZero: 5, atTwelve: 17 },
        },
      },
    ],
  },
  {
    id: "warrior.jaizhenju-strike",
    name: "Jaizhenju Strike",
    gwId: 1135,
    type: "attack",
    elite: false,
    profession: "warrior",
    attributeId: "warrior.swordsmanship",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0,
    rechargeSeconds: 8,
    range: RANGE_MELEE,
    target: "single-enemy",
    attack: {
      weapon: "sword",
      weaponDamage: 1,
      bonusDamage: { scaling: { attributeId: "warrior.swordsmanship", atZero: 1, atTwelve: 24.2 } },
      conditionalBonus: undefined,
      strikes: 1,
      unblockable: { kind: "caster-lacks", category: "stance" },
      chain: undefined,
      criticalWhen: undefined,
      damageType: undefined,
      armorPenetration: 0,
      flightSpeed: undefined,
      onCritical: [],
      onFailedToHit: [],
      onBlocked: [],
    },
    // Pure Strike's text: "you strike for +1...30 damage. If you are not
    // using a stance, Jaizhenju Strike cannot be blocked": +24.
    effects: [],
  },
  {
    id: "warrior.riposte",
    name: "Riposte",
    gwId: 387,
    type: "skill",
    elite: false,
    profession: "warrior",
    attributeId: "warrior.tactics",
    cost: { kind: "adrenaline", amount: 4 },
    activationSeconds: 0,
    rechargeSeconds: 0,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "For 8 seconds, while you have a sword equipped, you block the next
    // melee attack": with no sword in hand on use, the adrenaline is spent
    // for nothing.
    effects: [
      {
        kind: "if",
        condition: { kind: "caster-wields", weapon: "sword" },
        effects: [{ kind: "apply-status", statusId: "riposte", durationSeconds: { flat: 8 } }],
      },
    ],
  },
  {
    id: "warrior.deadly-riposte",
    name: "Deadly Riposte",
    gwId: 388,
    type: "skill",
    elite: false,
    profession: "warrior",
    attributeId: "warrior.tactics",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0,
    rechargeSeconds: 10,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // As Riposte, with a sword in hand.
    effects: [
      {
        kind: "if",
        condition: { kind: "caster-wields", weapon: "sword" },
        effects: [
          { kind: "apply-status", statusId: "deadly-riposte", durationSeconds: { flat: 8 } },
        ],
      },
    ],
  },
  {
    id: "warrior.charge",
    name: '"Charge!"',
    gwId: 364,
    type: "shout",
    elite: true,
    profession: "warrior",
    attributeId: "warrior.tactics",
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
    // "All allies within earshot lose the Crippled condition. For 5...13
    // seconds, these allies move 33% faster": 11 s, its rank-12 value.
    effects: [
      { kind: "remove-status", category: "condition", count: 1, statusId: "crippled" },
      {
        kind: "apply-status",
        statusId: "charge",
        durationSeconds: { scaling: { attributeId: "warrior.tactics", atZero: 5, atTwelve: 11.4 } },
      },
    ],
  },
  {
    id: "warrior.enraging-charge",
    name: "Enraging Charge",
    gwId: 1414,
    type: "stance",
    elite: false,
    profession: "warrior",
    attributeId: "warrior.strength",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0,
    rechargeSeconds: 20,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "For 5...15 seconds, you move 25% faster": 13 s, its rank-12 value.
    // The adrenaline on a melee hit is the status's.
    effects: [
      {
        kind: "apply-status",
        statusId: "enraging-charge",
        durationSeconds: { scaling: { attributeId: "warrior.strength", atZero: 5, atTwelve: 13 } },
      },
    ],
  },
  {
    id: "warrior.shield-bash",
    name: "Shield Bash",
    gwId: 363,
    type: "skill",
    elite: false,
    profession: "warrior",
    attributeId: "warrior.strength",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0,
    rechargeSeconds: 20,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "For 5...11 seconds, while wielding a shield": 10 s, its rank-12
    // value. With no shield in hand on use, the energy is spent for
    // nothing.
    effects: [
      {
        kind: "if",
        condition: { kind: "caster-holds-shield" },
        effects: [
          {
            kind: "apply-status",
            statusId: "shield-bash",
            durationSeconds: {
              scaling: { attributeId: "warrior.strength", atZero: 5, atTwelve: 9.8 },
            },
          },
        ],
      },
    ],
  },
  {
    id: "warrior.shield-stance",
    name: "Shield Stance",
    gwId: 378,
    type: "stance",
    elite: false,
    profession: "warrior",
    attributeId: "warrior.tactics",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0,
    rechargeSeconds: 15,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "For 1...6 seconds, while using a shield": 5 s, its rank-12 value.
    // The damage cut reads Strength, not Tactics, as the status lands.
    effects: [
      {
        kind: "if",
        condition: { kind: "caster-holds-shield" },
        effects: [
          {
            kind: "apply-status",
            statusId: "shield-stance",
            durationSeconds: {
              scaling: { attributeId: "warrior.tactics", atZero: 1, atTwelve: 5 },
            },
          },
        ],
      },
    ],
  },
  {
    id: "warrior.rage-of-the-ntouka",
    name: "Rage of the Ntouka",
    gwId: 1408,
    type: "skill",
    elite: true,
    profession: "warrior",
    attributeId: "warrior.strength",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0,
    rechargeSeconds: 15,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "Gain 1...7 strikes of adrenaline": 6 at rank 12 (5.8). The 3 s
    // recharge on each adrenal skill is the status's.
    effects: [
      {
        kind: "adrenaline-gain",
        strikes: { scaling: { attributeId: "warrior.strength", atZero: 1, atTwelve: 5.8 } },
      },
      { kind: "apply-status", statusId: "rage-of-the-ntouka", durationSeconds: { flat: 8 } },
    ],
  },
  {
    id: "warrior.cleave",
    name: "Cleave",
    gwId: 335,
    type: "attack",
    elite: true,
    profession: "warrior",
    attributeId: "warrior.axe-mastery",
    cost: { kind: "adrenaline", amount: 4 },
    activationSeconds: 0,
    rechargeSeconds: 0,
    range: RANGE_MELEE,
    target: "single-enemy",
    attack: {
      weapon: "axe",
      weaponDamage: 1,
      bonusDamage: { scaling: { attributeId: "warrior.axe-mastery", atZero: 10, atTwelve: 34 } },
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
    // "If this attack hits, you strike for +10...40 damage and hit 1...2
    // adjacent foes for 10...40 slashing damage": 2 foes at rank 12 (1.8).
    // The splash is no blow: nothing blocks it, nothing crits it.
    effects: [
      {
        kind: "splash",
        hits: "foes",
        radius: AREA_ADJACENT,
        maxTargets: 2,
        effects: [
          {
            kind: "damage",
            amount: {
              scaling: { attributeId: "warrior.axe-mastery", atZero: 10, atTwelve: 34 },
            },
            type: "slashing",
            armorPenetration: 0,
          },
        ],
      },
    ],
  },
  {
    id: "warrior.penetrating-blow",
    name: "Penetrating Blow",
    gwId: 339,
    type: "attack",
    elite: false,
    profession: "warrior",
    attributeId: "warrior.axe-mastery",
    cost: { kind: "adrenaline", amount: 5 },
    activationSeconds: 0,
    rechargeSeconds: 0,
    range: RANGE_MELEE,
    target: "single-enemy",
    // "If this attack hits, you strike for +10...25 damage. This axe attack
    // has 20% armor penetration": +22 at rank 12.
    attack: {
      weapon: "axe",
      weaponDamage: 1,
      bonusDamage: { scaling: { attributeId: "warrior.axe-mastery", atZero: 10, atTwelve: 22 } },
      conditionalBonus: undefined,
      strikes: 1,
      unblockable: false,
      chain: undefined,
      criticalWhen: undefined,
      damageType: undefined,
      armorPenetration: 0.2,
      flightSpeed: undefined,
      onCritical: [],
      onFailedToHit: [],
      onBlocked: [],
    },
    effects: [],
  },
  {
    id: "warrior.sun-and-moon-slash",
    name: "Sun and Moon Slash",
    gwId: 851,
    type: "attack",
    elite: false,
    profession: "warrior",
    attributeId: "warrior.swordsmanship",
    cost: { kind: "adrenaline", amount: 8 },
    activationSeconds: 0,
    rechargeSeconds: 0,
    range: RANGE_MELEE,
    target: "single-enemy",
    // "Attack target foe twice. These attacks cannot be blocked."
    attack: {
      weapon: "sword",
      weaponDamage: 1,
      bonusDamage: undefined,
      conditionalBonus: undefined,
      strikes: 2,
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
    effects: [],
  },
  /* ---------------------------------------------------------------------- */
  /* Warrior staples 3 (#1658)                                              */
  /* ---------------------------------------------------------------------- */
  {
    id: "warrior.axe-twist",
    name: "Axe Twist",
    gwId: 342,
    type: "attack",
    elite: false,
    profession: "warrior",
    attributeId: "warrior.axe-mastery",
    cost: { kind: "adrenaline", amount: 5 },
    activationSeconds: 0,
    rechargeSeconds: 0,
    range: RANGE_MELEE,
    target: "single-enemy",
    // "If this attack hits a foe suffering from a Deep Wound, you strike
    // for 5...25 more damage and that foe suffers from Weakness for 20
    // seconds": the bonus, too, only against a Deep Wound.
    attack: {
      weapon: "axe",
      weaponDamage: 1,
      bonusDamage: undefined,
      conditionalBonus: {
        condition: { kind: "target-has-status", statusId: "deep-wound" },
        amount: { scaling: { attributeId: "warrior.axe-mastery", atZero: 5, atTwelve: 21 } },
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
    effects: [
      {
        kind: "if",
        condition: { kind: "target-has-status", statusId: "deep-wound" },
        effects: [{ kind: "apply-status", statusId: "weakness", durationSeconds: { flat: 20 } }],
      },
    ],
  },
  {
    id: "warrior.axe-rake",
    name: "Axe Rake",
    gwId: 334,
    type: "attack",
    elite: false,
    profession: "warrior",
    attributeId: "warrior.axe-mastery",
    cost: { kind: "adrenaline", amount: 5 },
    activationSeconds: 0,
    rechargeSeconds: 0,
    range: RANGE_MELEE,
    target: "single-enemy",
    // "If this attack hits a foe suffering from a Deep Wound, you strike
    // for +4...16 damage, and that foe becomes Crippled for 15 seconds."
    attack: {
      weapon: "axe",
      weaponDamage: 1,
      bonusDamage: undefined,
      conditionalBonus: {
        condition: { kind: "target-has-status", statusId: "deep-wound" },
        amount: { scaling: { attributeId: "warrior.axe-mastery", atZero: 4, atTwelve: 13.6 } },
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
    effects: [
      {
        kind: "if",
        condition: { kind: "target-has-status", statusId: "deep-wound" },
        effects: [{ kind: "apply-status", statusId: "crippled", durationSeconds: { flat: 15 } }],
      },
    ],
  },
  {
    id: "warrior.agonizing-chop",
    name: "Agonizing Chop",
    gwId: 1403,
    type: "attack",
    elite: false,
    profession: "warrior",
    attributeId: "warrior.axe-mastery",
    cost: { kind: "adrenaline", amount: 6 },
    activationSeconds: 1,
    rechargeSeconds: 0,
    range: RANGE_MELEE,
    target: "single-enemy",
    // "When this attack hits, you deal +5...20 damage. If target foe is
    // suffering from a Deep Wound, you interrupt that foe's action."
    attack: {
      weapon: "axe",
      weaponDamage: 1,
      bonusDamage: { scaling: { attributeId: "warrior.axe-mastery", atZero: 5, atTwelve: 17 } },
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
    effects: [
      {
        kind: "if",
        condition: { kind: "target-has-status", statusId: "deep-wound" },
        effects: [{ kind: "interrupt" }],
      },
    ],
  },
  {
    id: "warrior.triple-chop",
    name: "Triple Chop",
    gwId: 992,
    type: "attack",
    elite: true,
    profession: "warrior",
    attributeId: "warrior.axe-mastery",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0,
    rechargeSeconds: 10,
    range: RANGE_MELEE,
    target: "single-enemy",
    area: {
      radius: AREA_ADJACENT,
      origin: "target",
      affects: "enemies",
      maxTargets: undefined,
      includesCaster: false,
    },
    // "Attack target foe and adjacent foes. Each attack that hits deals
    // +10...40 damage": the target, then every foe adjacent to it, each its
    // own blow; Cyclone Axe's area is round you instead.
    attack: {
      weapon: "axe",
      weaponDamage: 1,
      bonusDamage: { scaling: { attributeId: "warrior.axe-mastery", atZero: 10, atTwelve: 34 } },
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
  },
  {
    id: "warrior.fierce-blow",
    name: "Fierce Blow",
    gwId: 850,
    type: "attack",
    elite: false,
    profession: "warrior",
    attributeId: "warrior.hammer-mastery",
    cost: { kind: "adrenaline", amount: 6 },
    activationSeconds: 0,
    rechargeSeconds: 0,
    range: RANGE_MELEE,
    target: "single-enemy",
    // "If Fierce Blow hits, you strike for +5...20 damage. If target foe
    // was suffering from Weakness, that foe also suffers from a Deep Wound
    // for 1...8 seconds": 7 at rank 12.
    attack: {
      weapon: "hammer",
      weaponDamage: 1,
      bonusDamage: { scaling: { attributeId: "warrior.hammer-mastery", atZero: 5, atTwelve: 17 } },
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
    effects: [
      {
        kind: "if",
        condition: { kind: "target-has-status", statusId: "weakness" },
        effects: [
          {
            kind: "apply-status",
            statusId: "deep-wound",
            durationSeconds: {
              scaling: { attributeId: "warrior.hammer-mastery", atZero: 1, atTwelve: 6.6 },
            },
          },
        ],
      },
    ],
  },
  {
    id: "warrior.overbearing-smash",
    name: "Overbearing Smash",
    gwId: 1410,
    type: "attack",
    elite: false,
    profession: "warrior",
    attributeId: "warrior.hammer-mastery",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0,
    rechargeSeconds: 20,
    range: RANGE_MELEE,
    target: "single-enemy",
    // "If this attack hits, you deal +1...20 damage. If target foe is
    // knocked down, that foe is Dazed for 1...8 seconds": 7 at rank 12.
    attack: {
      weapon: "hammer",
      weaponDamage: 1,
      bonusDamage: {
        scaling: { attributeId: "warrior.hammer-mastery", atZero: 1, atTwelve: 16.2 },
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
    effects: [
      {
        kind: "if",
        condition: { kind: "target-knocked-down" },
        effects: [
          {
            kind: "apply-status",
            statusId: "dazed",
            durationSeconds: {
              scaling: { attributeId: "warrior.hammer-mastery", atZero: 1, atTwelve: 6.6 },
            },
          },
        ],
      },
    ],
  },
  {
    id: "warrior.belly-smash",
    name: "Belly Smash",
    gwId: 350,
    type: "attack",
    elite: false,
    profession: "warrior",
    attributeId: "warrior.hammer-mastery",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 1,
    rechargeSeconds: 10,
    range: RANGE_MELEE,
    target: "single-enemy",
    // "If this attack strikes a foe who is knocked down, the resulting
    // dust cloud will blind adjacent foes for 3...7 seconds": 6 at rank 12,
    // on the foes round the target and not on the target, as a splash skips
    // its centre.
    attack: {
      weapon: "hammer",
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
    effects: [
      {
        kind: "if",
        condition: { kind: "target-knocked-down" },
        effects: [
          {
            kind: "splash",
            hits: "foes",
            radius: AREA_ADJACENT,
            maxTargets: undefined,
            effects: [
              {
                kind: "apply-status",
                statusId: "blind",
                durationSeconds: {
                  scaling: { attributeId: "warrior.hammer-mastery", atZero: 3, atTwelve: 6.2 },
                },
              },
            ],
          },
        ],
      },
    ],
  },
  {
    id: "warrior.magehunters-smash",
    name: "Magehunter's Smash",
    gwId: 1697,
    type: "attack",
    elite: true,
    profession: "warrior",
    attributeId: "warrior.hammer-mastery",
    cost: { kind: "adrenaline", amount: 8 },
    activationSeconds: 0,
    rechargeSeconds: 0,
    range: RANGE_MELEE,
    target: "single-enemy",
    // "If this attack hits, target foe is knocked down. If your target is
    // under the effects of an enchantment, this attack cannot be blocked."
    attack: {
      weapon: "hammer",
      weaponDamage: 1,
      bonusDamage: undefined,
      conditionalBonus: undefined,
      strikes: 1,
      unblockable: { kind: "target-has", category: "enchantment" },
      chain: undefined,
      criticalWhen: undefined,
      damageType: undefined,
      armorPenetration: 0,
      flightSpeed: undefined,
      onCritical: [],
      onFailedToHit: [],
      onBlocked: [],
    },
    effects: [{ kind: "knockdown", durationSeconds: KNOCKDOWN_SECONDS }],
  },
  {
    id: "warrior.enraged-smash",
    name: "Enraged Smash",
    gwId: 993,
    type: "attack",
    elite: true,
    profession: "warrior",
    attributeId: "warrior.hammer-mastery",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0,
    rechargeSeconds: 10,
    range: RANGE_MELEE,
    target: "single-enemy",
    // The PvP split: "If Enraged Smash hits, you gain 1...3 strikes of
    // adrenaline. If you hit a moving foe, you strike for +10...40 damage,
    // and your target is knocked down": 3 strikes at rank 12.
    attack: {
      weapon: "hammer",
      weaponDamage: 1,
      bonusDamage: undefined,
      conditionalBonus: {
        condition: { kind: "target-moving" },
        amount: { scaling: { attributeId: "warrior.hammer-mastery", atZero: 10, atTwelve: 34 } },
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
    effects: [
      {
        kind: "adrenaline-gain",
        strikes: { scaling: { attributeId: "warrior.hammer-mastery", atZero: 1, atTwelve: 2.6 } },
      },
      {
        kind: "if",
        condition: { kind: "target-moving" },
        effects: [{ kind: "knockdown", durationSeconds: KNOCKDOWN_SECONDS }],
      },
    ],
  },
  {
    id: "warrior.seeking-blade",
    name: "Seeking Blade",
    gwId: 386,
    type: "attack",
    elite: false,
    profession: "warrior",
    attributeId: "warrior.swordsmanship",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0,
    rechargeSeconds: 4,
    range: RANGE_MELEE,
    target: "single-enemy",
    // "If this attack hits you strike for +1...20 damage. If Seeking Blade
    // is blocked, your target begins Bleeding for 25 seconds and takes
    // 1...20 damage."
    attack: {
      weapon: "sword",
      weaponDamage: 1,
      bonusDamage: { scaling: { attributeId: "warrior.swordsmanship", atZero: 1, atTwelve: 16.2 } },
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
          amount: { scaling: { attributeId: "warrior.swordsmanship", atZero: 1, atTwelve: 16.2 } },
          type: "typeless",
          armorPenetration: 0,
        },
        { kind: "apply-status", statusId: "bleeding", durationSeconds: { flat: 25 } },
      ],
    },
    effects: [],
  },
  {
    id: "warrior.silverwing-slash",
    name: "Silverwing Slash",
    gwId: 1144,
    type: "attack",
    elite: false,
    profession: "warrior",
    attributeId: "warrior.swordsmanship",
    cost: { kind: "adrenaline", amount: 7 },
    activationSeconds: 0,
    rechargeSeconds: 0,
    range: RANGE_MELEE,
    target: "single-enemy",
    // "This attack strikes for +1...40 damage if it hits."
    attack: {
      weapon: "sword",
      weaponDamage: 1,
      bonusDamage: { scaling: { attributeId: "warrior.swordsmanship", atZero: 1, atTwelve: 32.2 } },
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
  },
  {
    id: "warrior.quivering-blade",
    name: "Quivering Blade",
    gwId: 892,
    type: "attack",
    elite: true,
    profession: "warrior",
    attributeId: "warrior.swordsmanship",
    cost: { kind: "adrenaline", amount: 4 },
    activationSeconds: 0,
    rechargeSeconds: 0,
    range: RANGE_MELEE,
    target: "single-enemy",
    // "If Quivering Blade hits, you strike for +10...40 damage. If this
    // attack hits a moving foe, that foe is Dazed for 10 seconds."
    attack: {
      weapon: "sword",
      weaponDamage: 1,
      bonusDamage: { scaling: { attributeId: "warrior.swordsmanship", atZero: 10, atTwelve: 34 } },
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
    effects: [
      {
        kind: "if",
        condition: { kind: "target-moving" },
        effects: [{ kind: "apply-status", statusId: "dazed", durationSeconds: { flat: 10 } }],
      },
    ],
  },
  {
    id: "warrior.steelfang-slash",
    name: "Steelfang Slash",
    gwId: 1702,
    type: "attack",
    elite: false,
    profession: "warrior",
    attributeId: "warrior.swordsmanship",
    cost: { kind: "adrenaline", amount: 7 },
    activationSeconds: 0,
    rechargeSeconds: 1,
    range: RANGE_MELEE,
    target: "single-enemy",
    // "If this attack hits, you deal +1...31 damage. If you hit a foe that
    // is knocked down, you gain 1...5 adrenaline": scaled by Swordsmanship.
    attack: {
      weapon: "sword",
      weaponDamage: 1,
      bonusDamage: { scaling: { attributeId: "warrior.swordsmanship", atZero: 1, atTwelve: 25 } },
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
    effects: [
      {
        kind: "if",
        condition: { kind: "target-knocked-down" },
        effects: [
          {
            kind: "adrenaline-gain",
            strikes: {
              scaling: { attributeId: "warrior.swordsmanship", atZero: 1, atTwelve: 4.2 },
            },
          },
        ],
      },
    ],
  },
  {
    id: "warrior.magehunter-strike",
    name: "Magehunter Strike",
    gwId: 1694,
    type: "attack",
    elite: true,
    profession: "warrior",
    attributeId: "warrior.strength",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0.5,
    rechargeSeconds: 3,
    range: RANGE_MELEE,
    target: "single-enemy",
    // "If this attack hits, you strike for +7...25 damage. If your target
    // is under the effects of an enchantment, this attack cannot be
    // blocked."
    attack: {
      weapon: "melee",
      weaponDamage: 1,
      bonusDamage: { scaling: { attributeId: "warrior.strength", atZero: 7, atTwelve: 21.4 } },
      conditionalBonus: undefined,
      strikes: 1,
      unblockable: { kind: "target-has", category: "enchantment" },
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
    id: "warrior.body-blow",
    name: "Body Blow",
    gwId: 2197,
    type: "attack",
    elite: false,
    profession: "warrior",
    attributeId: "warrior.strength",
    cost: { kind: "adrenaline", amount: 7 },
    activationSeconds: 0,
    rechargeSeconds: 0,
    range: RANGE_MELEE,
    target: "single-enemy",
    // "If this attack hits, target foe takes +10...40 damage. If target
    // foe has Cracked Armor, that foe suffers from a Deep Wound for
    // 0...15 seconds": 12 at rank 12.
    attack: {
      weapon: "melee",
      weaponDamage: 1,
      bonusDamage: { scaling: { attributeId: "warrior.strength", atZero: 10, atTwelve: 34 } },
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
    effects: [
      {
        kind: "if",
        condition: { kind: "target-has-status", statusId: "cracked-armor" },
        effects: [
          {
            kind: "apply-status",
            statusId: "deep-wound",
            durationSeconds: {
              scaling: { attributeId: "warrior.strength", atZero: 0, atTwelve: 12 },
            },
          },
        ],
      },
    ],
  },
  {
    id: "warrior.coward",
    name: '"Coward!"',
    gwId: 869,
    type: "shout",
    elite: true,
    profession: "warrior",
    // GW1's "No Attribute": any warrior can use it.
    attributeId: undefined,
    cost: { kind: "adrenaline", amount: 4 },
    activationSeconds: 0,
    rechargeSeconds: 4,
    range: RANGE_SPELL,
    target: "single-enemy",
    // The PvP split: "If target foe is moving, that foe is knocked down."
    attack: undefined,
    effects: [
      {
        kind: "if",
        condition: { kind: "target-moving" },
        effects: [{ kind: "knockdown", durationSeconds: KNOCKDOWN_SECONDS }],
      },
    ],
  },

  /* ---------------------------------------------------------------------- */
  /* 'N for each X' (#1760)                                                 */
  /* ---------------------------------------------------------------------- */

  {
    id: "warrior.victory-is-mine",
    name: '"Victory Is Mine!"',
    gwId: 365,
    type: "shout",
    elite: true,
    profession: "warrior",
    attributeId: "warrior.tactics",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0,
    rechargeSeconds: 10,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "You gain 10...68 Health and 3...7 Energy for each condition suffered
    // by target foe" (#1760): none, nothing, and the shout is still used.
    effects: [
      {
        kind: "heal",
        received: "gain",
        recipient: "caster",
        amount: { flat: 0 },
        per: {
          count: { kind: "statuses", on: "target", categories: ["condition"] },
          amount: { scaling: { attributeId: "warrior.tactics", atZero: 10, atTwelve: 56.4 } },
          max: undefined,
        },
      },
      {
        kind: "energy-gain",
        amount: { flat: 0 },
        per: {
          count: { kind: "statuses", on: "target", categories: ["condition"] },
          amount: { scaling: { attributeId: "warrior.tactics", atZero: 3, atTwelve: 6.2 } },
          max: undefined,
        },
      },
    ],
  },

  /* ---------------------------------------------------------------------- */
  /* Staples (#1869)                                                         */
  /* ---------------------------------------------------------------------- */

  {
    id: "warrior.keen-chop",
    name: "Keen Chop",
    gwId: 2009,
    type: "attack",
    elite: false,
    profession: "warrior",
    attributeId: "warrior.axe-mastery",
    cost: { kind: "adrenaline", amount: 3 },
    activationSeconds: 0,
    rechargeSeconds: 0,
    range: RANGE_MELEE,
    target: "single-enemy",
    // "If it hits, this attack always results in a critical hit."
    attack: {
      weapon: "axe",
      weaponDamage: 1,
      bonusDamage: undefined,
      conditionalBonus: undefined,
      strikes: 1,
      unblockable: false,
      chain: undefined,
      criticalWhen: "always",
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
    id: "warrior.penetrating-chop",
    name: "Penetrating Chop",
    gwId: 1136,
    type: "attack",
    elite: false,
    profession: "warrior",
    attributeId: "warrior.axe-mastery",
    cost: { kind: "adrenaline", amount: 5 },
    activationSeconds: 0,
    rechargeSeconds: 0,
    range: RANGE_MELEE,
    target: "single-enemy",
    // "If this attack hits, you strike for +10...25 damage. This axe
    // attack has 20% armor penetration": +22 at rank 12.
    attack: {
      weapon: "axe",
      weaponDamage: 1,
      bonusDamage: { scaling: { attributeId: "warrior.axe-mastery", atZero: 10, atTwelve: 22 } },
      conditionalBonus: undefined,
      strikes: 1,
      unblockable: false,
      chain: undefined,
      criticalWhen: undefined,
      damageType: undefined,
      armorPenetration: 0.2,
      flightSpeed: undefined,
      onCritical: [],
      onFailedToHit: [],
      onBlocked: [],
    },
    effects: [],
  },
  {
    id: "warrior.lacerating-chop",
    name: "Lacerating Chop",
    gwId: 849,
    type: "attack",
    elite: false,
    profession: "warrior",
    attributeId: "warrior.axe-mastery",
    cost: { kind: "adrenaline", amount: 5 },
    activationSeconds: 0,
    rechargeSeconds: 0,
    range: RANGE_MELEE,
    target: "single-enemy",
    // "If Lacerating Chop hits, you deal +5...20 damage. If it strikes a
    // knocked down foe your target suffers from Bleeding for 5...20
    // seconds": +17 and 17 s at rank 12.
    attack: {
      weapon: "axe",
      weaponDamage: 1,
      bonusDamage: { scaling: { attributeId: "warrior.axe-mastery", atZero: 5, atTwelve: 17 } },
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
    effects: [
      {
        kind: "if",
        condition: { kind: "target-knocked-down" },
        effects: [
          {
            kind: "apply-status",
            statusId: "bleeding",
            durationSeconds: {
              scaling: { attributeId: "warrior.axe-mastery", atZero: 5, atTwelve: 17 },
            },
          },
        ],
      },
    ],
  },
  {
    id: "warrior.frenzied-defense",
    name: "Frenzied Defense",
    gwId: 1700,
    type: "stance",
    elite: false,
    profession: "warrior",
    // GW1's "No Attribute": any warrior can use it.
    attributeId: undefined,
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0,
    rechargeSeconds: 10,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "For 8 seconds, you have a 75% chance to block incoming attacks, but
    // take double damage."
    effects: [{ kind: "apply-status", statusId: "frenzied-defense", durationSeconds: { flat: 8 } }],
  },
  {
    id: "warrior.flurry",
    name: "Flurry",
    gwId: 344,
    type: "stance",
    elite: false,
    profession: "warrior",
    // GW1's "No Attribute": any warrior can use it.
    attributeId: undefined,
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0,
    rechargeSeconds: 5,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "For 5 seconds, your attack rate is increased by 33%, but you deal
    // 25% less damage."
    effects: [{ kind: "apply-status", statusId: "flurry", durationSeconds: { flat: 5 } }],
  },
  // Your next N attacks (#1916).
  {
    id: "warrior.signet-of-strength",
    name: "Signet of Strength",
    gwId: 944,
    type: "signet",
    elite: false,
    profession: "warrior",
    attributeId: "warrior.strength",
    cost: undefined,
    activationSeconds: 1,
    rechargeSeconds: 45,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "Your next 1...13...16 attacks deal +5 damage": no duration, it
    // lasts until its 13 attacks are spent.
    effects: [
      {
        kind: "apply-status",
        statusId: "signet-of-strength",
        durationSeconds: { flat: Number.POSITIVE_INFINITY },
      },
    ],
  },
  {
    id: "warrior.furious-axe",
    name: "Furious Axe",
    gwId: 904,
    type: "attack",
    elite: false,
    profession: "warrior",
    attributeId: "warrior.axe-mastery",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0,
    rechargeSeconds: 6,
    range: RANGE_MELEE,
    target: "single-enemy",
    // "If Furious Axe hits, you strike for +5...35 damage. If it is
    // blocked you gain 3 strikes worth of adrenaline" (#1974): +29 at rank 12.
    attack: {
      weapon: "axe",
      weaponDamage: 1,
      bonusDamage: {
        scaling: { attributeId: "warrior.axe-mastery", atZero: 5, atTwelve: 29 },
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
      onBlocked: [{ kind: "adrenaline-gain", strikes: { flat: 3 } }],
    },
    effects: [],
  },
  {
    id: "warrior.leviathans-sweep",
    name: "Leviathan's Sweep",
    gwId: 1134,
    type: "attack",
    elite: false,
    profession: "warrior",
    attributeId: "warrior.strength",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0,
    rechargeSeconds: 8,
    range: RANGE_MELEE,
    target: "single-enemy",
    // "If this attack hits, you strike for +5...20 damage. If this attack
    // is blocked, your target is knocked down and suffers 10...34 damage"
    // (#1974): 17 and 29 at rank 12.
    attack: {
      weapon: "melee",
      weaponDamage: 1,
      bonusDamage: {
        scaling: { attributeId: "warrior.strength", atZero: 5, atTwelve: 17 },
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
      onBlocked: [
        { kind: "knockdown", durationSeconds: KNOCKDOWN_SECONDS },
        {
          kind: "damage",
          amount: { scaling: { attributeId: "warrior.strength", atZero: 10, atTwelve: 29.2 } },
          type: "typeless",
          armorPenetration: 0,
        },
      ],
    },
    effects: [],
  },
  {
    id: "warrior.wary-stance",
    name: "Wary Stance",
    gwId: 377,
    type: "stance",
    elite: false,
    profession: "warrior",
    attributeId: "warrior.tactics",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 0,
    rechargeSeconds: 10,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "For 1...6 seconds, you block any attack skills used against you"
    // (#1978): 5 s, its rank-12 value. The gain on a block and the end on
    // a skill are the status's.
    effects: [
      {
        kind: "apply-status",
        statusId: "wary-stance",
        durationSeconds: { scaling: { attributeId: "warrior.tactics", atZero: 1, atTwelve: 5 } },
      },
    ],
  },
  {
    id: "warrior.soldiers-defense",
    name: "Soldier's Defense",
    gwId: 1699,
    type: "stance",
    elite: false,
    profession: "warrior",
    attributeId: "warrior.tactics",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0,
    rechargeSeconds: 15,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "For 1...6 seconds, you have a 75% chance to block attacks while
    // under the effects of a shout or chant" (#1978): 5 s, its rank-12 value.
    effects: [
      {
        kind: "apply-status",
        statusId: "soldiers-defense",
        durationSeconds: { scaling: { attributeId: "warrior.tactics", atZero: 1, atTwelve: 5 } },
      },
    ],
  },
  {
    id: "warrior.defensive-stance",
    name: "Defensive Stance",
    gwId: 345,
    type: "stance",
    elite: false,
    profession: "warrior",
    attributeId: "warrior.tactics",
    cost: { kind: "adrenaline", amount: 5 },
    activationSeconds: 0,
    rechargeSeconds: 8,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "For 1...5 seconds, you have a 75% chance to block melee and
    // projectile attacks" (#1978): 4 s, its rank-12 value. The adrenaline
    // when it ends is the status's.
    effects: [
      {
        kind: "apply-status",
        statusId: "defensive-stance",
        durationSeconds: { scaling: { attributeId: "warrior.tactics", atZero: 1, atTwelve: 4.2 } },
      },
    ],
  },
  {
    id: "warrior.auspicious-parry",
    name: "Auspicious Parry",
    gwId: 1142,
    type: "stance",
    elite: true,
    profession: "warrior",
    attributeId: "warrior.tactics",
    cost: { kind: "adrenaline", amount: 1 },
    activationSeconds: 0,
    rechargeSeconds: 2,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "For 8 seconds, the next attack against you is blocked" (#1978). The
    // 3 strikes when it ends are the status's.
    effects: [{ kind: "apply-status", statusId: "auspicious-parry", durationSeconds: { flat: 8 } }],
  },

  /* ---------------------------------------------------------------------- */
  /* Warrior conditions (#2096)                                             */
  /* ---------------------------------------------------------------------- */

  {
    id: "warrior.thrill-of-victory",
    name: "Thrill of Victory",
    gwId: 324,
    type: "attack",
    elite: false,
    profession: "warrior",
    attributeId: "warrior.tactics",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0,
    rechargeSeconds: 8,
    range: RANGE_MELEE,
    target: "single-enemy",
    // "If this attack hits, you deal +20...40 damage. If you have more
    // Health than target foe, you gain 1...2 strikes of adrenaline." Read
    // after the blow, so its own damage counts; 2 strikes, its rank-12 value.
    attack: {
      weapon: "melee",
      weaponDamage: 1,
      bonusDamage: { scaling: { attributeId: "warrior.tactics", atZero: 20, atTwelve: 36 } },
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
    effects: [
      {
        kind: "if",
        condition: { kind: "target-less-health" },
        effects: [
          {
            kind: "adrenaline-gain",
            strikes: { scaling: { attributeId: "warrior.tactics", atZero: 1, atTwelve: 1.8 } },
          },
        ],
      },
    ],
  },
  {
    id: "warrior.you-will-die",
    name: '"You Will Die!"',
    gwId: 1141,
    type: "shout",
    elite: false,
    profession: "warrior",
    attributeId: "warrior.strength",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0,
    rechargeSeconds: 15,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "If target foe has less than 90% Health, you gain 1...3 strikes of
    // adrenaline": 3, its rank-12 value.
    effects: [
      {
        kind: "if",
        condition: { kind: "target-health-below", fraction: 0.9 },
        effects: [
          {
            kind: "adrenaline-gain",
            strikes: { scaling: { attributeId: "warrior.strength", atZero: 1, atTwelve: 2.6 } },
          },
        ],
      },
    ],
  },
  {
    id: "warrior.youre-all-alone",
    name: '"You\'re All Alone!"',
    gwId: 1412,
    type: "shout",
    elite: true,
    profession: "warrior",
    attributeId: undefined,
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0,
    rechargeSeconds: 10,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "If target foe is not near any allies, that foe suffers from Cripple
    // and Weakness for 8 seconds." Its pets and spirits are allies.
    effects: [
      {
        kind: "if",
        condition: { kind: "target-alone", radius: AREA_NEARBY },
        effects: [
          { kind: "apply-status", statusId: "crippled", durationSeconds: { flat: 8 } },
          { kind: "apply-status", statusId: "weakness", durationSeconds: { flat: 8 } },
        ],
      },
    ],
  },
  {
    id: "warrior.retreat",
    name: '"Retreat!"',
    gwId: 839,
    type: "shout",
    elite: false,
    profession: "warrior",
    attributeId: "warrior.tactics",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0,
    rechargeSeconds: 20,
    range: RANGE_SPELL,
    target: "self",
    // "All party members in earshot", the shouter among them.
    area: {
      radius: AREA_EARSHOT,
      origin: "caster",
      affects: "allies",
      maxTargets: undefined,
      includesCaster: true,
    },
    attack: undefined,
    // "If an ally is dead within earshot, all party members in earshot move
    // 33% faster for 5...11 seconds." With nobody dead, it is spent for
    // nothing.
    effects: [
      {
        kind: "if",
        condition: { kind: "caster-dead-ally-within", radius: AREA_EARSHOT },
        effects: [
          {
            kind: "apply-status",
            statusId: "retreat",
            durationSeconds: {
              scaling: { attributeId: "warrior.tactics", atZero: 5, atTwelve: 9.8 },
            },
          },
        ],
      },
    ],
  },
  {
    id: "warrior.protectors-defense",
    name: "Protector's Defense",
    gwId: 810,
    type: "skill",
    elite: false,
    profession: "warrior",
    attributeId: "warrior.tactics",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0,
    rechargeSeconds: 30,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "For 4...8 seconds, allies adjacent to you have a 75% chance to block
    // attacks. Protector's Defense ends if you move" (PvP): 7 s, its
    // rank-12 value. The block is the status's aura.
    effects: [
      {
        kind: "apply-status",
        statusId: "protectors-defense",
        durationSeconds: { scaling: { attributeId: "warrior.tactics", atZero: 4, atTwelve: 7.2 } },
      },
    ],
  },
  // Warrior mechanics 4 (#2180).
  {
    id: "warrior.disarm",
    name: "Disarm",
    gwId: 2066,
    type: "attack",
    elite: false,
    profession: "warrior",
    attributeId: "warrior.strength",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0.5,
    rechargeSeconds: 20,
    range: RANGE_MELEE,
    target: "single-enemy",
    attack: {
      weapon: "sword",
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
    // "Interrupt target foe's action. If that action was an attack, all of
    // that foe's attack skills are disabled for 0...3 seconds": 2.4 s at 12.
    effects: [
      { kind: "interrupt" },
      {
        kind: "if",
        condition: { kind: "interrupted-attack" },
        effects: [
          {
            kind: "disable-skill",
            which: "attacks",
            seconds: {
              scaling: { attributeId: "warrior.strength", atZero: 0, atTwelve: 2.4 },
            },
          },
        ],
      },
    ],
  },
  {
    id: "warrior.desperation-blow",
    name: "Desperation Blow",
    gwId: 323,
    type: "attack",
    elite: false,
    profession: "warrior",
    attributeId: "warrior.tactics",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0,
    rechargeSeconds: 7,
    range: RANGE_MELEE,
    target: "single-enemy",
    attack: {
      weapon: "melee",
      weaponDamage: 1,
      bonusDamage: { scaling: { attributeId: "warrior.tactics", atZero: 10, atTwelve: 34 } },
      conditionalBonus: undefined,
      strikes: 1,
      unblockable: false,
      chain: undefined,
      criticalWhen: undefined,
      damageType: undefined,
      armorPenetration: 0,
      flightSpeed: undefined,
      onCritical: [],
      // "After making a Desperation Blow, you are knocked down": a miss or
      // a block too.
      onFailedToHit: [{ kind: "knockdown", durationSeconds: KNOCKDOWN_SECONDS, on: "caster" }],
      onBlocked: [],
    },
    // "If this attack hits, you strike for +10...40 damage, and your target
    // suffers from one of the following conditions: Deep Wound (for 20
    // seconds), Weakness (for 20 seconds), Bleeding (for 25 seconds), or
    // Crippled (for 15 seconds)."
    effects: [
      {
        kind: "apply-random-status",
        choices: [
          { statusId: "deep-wound", durationSeconds: { flat: 20 } },
          { statusId: "weakness", durationSeconds: { flat: 20 } },
          { statusId: "bleeding", durationSeconds: { flat: 25 } },
          { statusId: "crippled", durationSeconds: { flat: 15 } },
        ],
      },
      { kind: "knockdown", durationSeconds: KNOCKDOWN_SECONDS, on: "caster" },
    ],
  },
  {
    id: "warrior.decapitate",
    name: "Decapitate",
    gwId: 1696,
    type: "attack",
    elite: true,
    profession: "warrior",
    attributeId: "warrior.axe-mastery",
    cost: { kind: "adrenaline", amount: 7 },
    losesAllAdrenaline: true,
    activationSeconds: 0,
    rechargeSeconds: 0,
    range: RANGE_MELEE,
    target: "single-enemy",
    attack: {
      weapon: "axe",
      weaponDamage: 1,
      bonusDamage: { scaling: { attributeId: "warrior.axe-mastery", atZero: 5, atTwelve: 65 } },
      conditionalBonus: undefined,
      strikes: 1,
      unblockable: true,
      chain: undefined,
      criticalWhen: "always",
      damageType: undefined,
      armorPenetration: 0,
      flightSpeed: undefined,
      onCritical: [],
      // "You lose all adrenaline and all Energy", whether it hits or not.
      onFailedToHit: [{ kind: "drain-own-energy" }],
      onBlocked: [],
    },
    // "This attack is unblockable, you deal +5...80 damage, and cause a
    // Deep Wound for 5...20 seconds. This attack is always critical and if
    // foe is killed, nearby foes are Weakened for 8 seconds."
    effects: [
      { kind: "drain-own-energy" },
      {
        kind: "apply-status",
        statusId: "deep-wound",
        durationSeconds: {
          scaling: { attributeId: "warrior.axe-mastery", atZero: 5, atTwelve: 17 },
        },
      },
      {
        kind: "if",
        condition: { kind: "target-killed" },
        effects: [
          {
            kind: "splash",
            hits: "foes",
            radius: AREA_NEARBY,
            maxTargets: undefined,
            effects: [{ kind: "apply-status", statusId: "weakness", durationSeconds: { flat: 8 } }],
          },
        ],
      },
    ],
  },
  {
    id: "warrior.battle-rage",
    name: "Battle Rage",
    gwId: 317,
    type: "stance",
    elite: true,
    profession: "warrior",
    attributeId: "warrior.strength",
    cost: { kind: "adrenaline", amount: 4 },
    activationSeconds: 0,
    rechargeSeconds: 0,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "For 5...20 seconds": 17 s at 12; the rest is the stance's.
    effects: [
      {
        kind: "apply-status",
        statusId: "battle-rage",
        durationSeconds: { scaling: { attributeId: "warrior.strength", atZero: 5, atTwelve: 17 } },
      },
    ],
  },
  {
    id: "warrior.shields-up",
    name: '"Shields Up!"',
    gwId: 367,
    type: "shout",
    elite: false,
    profession: "warrior",
    attributeId: "warrior.tactics",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 0,
    rechargeSeconds: 30,
    range: RANGE_SPELL,
    target: "self",
    // "You and all party members within earshot".
    area: {
      radius: AREA_EARSHOT,
      origin: "caster",
      affects: "allies",
      maxTargets: undefined,
      includesCaster: true,
    },
    attack: undefined,
    // "For 5...11 seconds ... +60 armor against incoming projectile
    // attacks": 9.8 s at 12.
    effects: [
      {
        kind: "apply-status",
        statusId: "shields-up",
        durationSeconds: { scaling: { attributeId: "warrior.tactics", atZero: 5, atTwelve: 9.8 } },
      },
    ],
  },

  /* ---------------------------------------------------------------------- */
  /* Warrior staples 4 (#2181)                                              */
  /* ---------------------------------------------------------------------- */

  {
    id: "warrior.tiger-stance",
    name: "Tiger Stance",
    gwId: 995,
    type: "stance",
    elite: false,
    profession: "warrior",
    attributeId: "warrior.strength",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0,
    rechargeSeconds: 20,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "For 4...10 seconds, you attack 33% faster. Tiger Stance ends if any
    // of your attacks fail to hit": 9 s, its rank-12 value. The end on a
    // miss is the status's.
    effects: [
      {
        kind: "apply-status",
        statusId: "tiger-stance",
        durationSeconds: { scaling: { attributeId: "warrior.strength", atZero: 4, atTwelve: 8.8 } },
      },
    ],
  },
  {
    id: "warrior.berserker-stance",
    name: "Berserker Stance",
    gwId: 370,
    type: "stance",
    elite: false,
    profession: "warrior",
    attributeId: "warrior.strength",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 0,
    rechargeSeconds: 10,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "For 8...14 seconds, you attack 33% faster and gain 100% more
    // adrenaline. Berserker Stance ends if you use a skill": 13 s, its
    // rank-12 value.
    effects: [
      {
        kind: "apply-status",
        statusId: "berserker-stance",
        durationSeconds: {
          scaling: { attributeId: "warrior.strength", atZero: 8, atTwelve: 12.8 },
        },
      },
    ],
  },
  {
    id: "warrior.skull-crack",
    name: "Skull Crack",
    gwId: 329,
    type: "attack",
    elite: true,
    profession: "warrior",
    attributeId: undefined,
    cost: { kind: "adrenaline", amount: 6 },
    activationSeconds: 0.25,
    rechargeSeconds: 0,
    range: RANGE_MELEE,
    target: "single-enemy",
    attack: {
      weapon: "melee",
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
    // "If it hits, this attack interrupts the target's current action. If
    // that foe was casting a spell, that foe is Dazed for 15 seconds." Any
    // action is interrupted; only a spell's dazes.
    effects: [
      { kind: "interrupt" },
      {
        kind: "if",
        condition: { kind: "interrupted-spell" },
        effects: [{ kind: "apply-status", statusId: "dazed", durationSeconds: { flat: 15 } }],
      },
    ],
  },
  {
    id: "warrior.crippling-slash",
    name: "Crippling Slash",
    gwId: 1415,
    type: "attack",
    elite: true,
    profession: "warrior",
    attributeId: "warrior.swordsmanship",
    cost: { kind: "adrenaline", amount: 5 },
    activationSeconds: 0,
    rechargeSeconds: 0,
    range: RANGE_MELEE,
    target: "single-enemy",
    attack: {
      weapon: "sword",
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
    // "If this attack hits, target foe is Crippled for 5...15 seconds and
    // begins Bleeding for 10...25 seconds": 13 s and 22 s, their rank-12
    // values.
    effects: [
      {
        kind: "apply-status",
        statusId: "crippled",
        durationSeconds: {
          scaling: { attributeId: "warrior.swordsmanship", atZero: 5, atTwelve: 13 },
        },
      },
      {
        kind: "apply-status",
        statusId: "bleeding",
        durationSeconds: {
          scaling: { attributeId: "warrior.swordsmanship", atZero: 10, atTwelve: 22 },
        },
      },
    ],
  },
  {
    id: "warrior.bulls-charge",
    name: "Bull's Charge",
    gwId: 379,
    type: "stance",
    elite: true,
    profession: "warrior",
    attributeId: "warrior.strength",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0,
    rechargeSeconds: 12,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "For 1...7 seconds, you move 50% faster and if you strike a moving
    // foe in melee, that foe is knocked down. Bull's Charge ends if you use
    // a skill": 6 s, its rank-12 value. The knockdown is the status's.
    effects: [
      {
        kind: "apply-status",
        statusId: "bulls-charge",
        durationSeconds: { scaling: { attributeId: "warrior.strength", atZero: 1, atTwelve: 5.8 } },
      },
    ],
  },
  {
    id: "warrior.counterattack",
    name: "Counterattack",
    gwId: 1693,
    type: "attack",
    elite: false,
    profession: "warrior",
    attributeId: "warrior.strength",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0,
    rechargeSeconds: 6,
    range: RANGE_MELEE,
    target: "single-enemy",
    // "If this attack hits, you strike for +5...35 damage. If you hit an
    // attacking foe, you gain 2...6 Energy": +29 and 5, their rank-12
    // values.
    attack: {
      weapon: "melee",
      weaponDamage: 1,
      bonusDamage: { scaling: { attributeId: "warrior.strength", atZero: 5, atTwelve: 29 } },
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
    effects: [
      {
        kind: "if",
        condition: { kind: "target-attacking" },
        effects: [
          {
            kind: "energy-gain",
            amount: { scaling: { attributeId: "warrior.strength", atZero: 2, atTwelve: 5.2 } },
          },
        ],
      },
    ],
  },
  {
    id: "warrior.knee-cutter",
    name: "Knee Cutter",
    gwId: 2010,
    type: "attack",
    elite: false,
    profession: "warrior",
    attributeId: "warrior.swordsmanship",
    cost: { kind: "adrenaline", amount: 5 },
    activationSeconds: 0,
    rechargeSeconds: 1,
    range: RANGE_MELEE,
    target: "single-enemy",
    attack: {
      weapon: "sword",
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
    // "If this attack hits a Crippled foe, you gain 2...7 Energy and 1...3
    // strikes of adrenaline": 6 and 3, their rank-12 values.
    effects: [
      {
        kind: "if",
        condition: { kind: "target-has-status", statusId: "crippled" },
        effects: [
          {
            kind: "energy-gain",
            amount: { scaling: { attributeId: "warrior.swordsmanship", atZero: 2, atTwelve: 6 } },
          },
          {
            kind: "adrenaline-gain",
            strikes: {
              scaling: { attributeId: "warrior.swordsmanship", atZero: 1, atTwelve: 2.6 },
            },
          },
        ],
      },
    ],
  },
  {
    id: "warrior.standing-slash",
    name: "Standing Slash",
    gwId: 996,
    type: "attack",
    elite: false,
    profession: "warrior",
    attributeId: "warrior.swordsmanship",
    cost: { kind: "adrenaline", amount: 6 },
    activationSeconds: 0,
    rechargeSeconds: 0,
    range: RANGE_MELEE,
    target: "single-enemy",
    // "If it hits, Standing Slash deals +5...20 damage plus an additional
    // 5...20 damage if you are in a stance": +17 and +17, their rank-12
    // values.
    attack: {
      weapon: "sword",
      weaponDamage: 1,
      bonusDamage: { scaling: { attributeId: "warrior.swordsmanship", atZero: 5, atTwelve: 17 } },
      conditionalBonus: {
        condition: { kind: "caster-has", category: "stance" },
        amount: { scaling: { attributeId: "warrior.swordsmanship", atZero: 5, atTwelve: 17 } },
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
    id: "warrior.soldiers-strike",
    name: "Soldier's Strike",
    gwId: 1695,
    type: "attack",
    elite: false,
    profession: "warrior",
    attributeId: "warrior.tactics",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0,
    rechargeSeconds: 4,
    range: RANGE_MELEE,
    target: "single-enemy",
    // "If this attack hits, you deal +10...40 more damage. If you are under
    // the effects of a chant or shout, this attack cannot be blocked": +34,
    // its rank-12 value. An echo is neither.
    attack: {
      weapon: "melee",
      weaponDamage: 1,
      bonusDamage: { scaling: { attributeId: "warrior.tactics", atZero: 10, atTwelve: 34 } },
      conditionalBonus: undefined,
      strikes: 1,
      unblockable: {
        kind: "any-of",
        conditions: [
          { kind: "caster-has", category: "shout" },
          { kind: "caster-has", category: "chant" },
        ],
      },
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
  // Condition movement (#2259).
  {
    id: "warrior.i-will-survive",
    name: '"I Will Survive!"',
    gwId: 368,
    type: "shout",
    elite: false,
    profession: "warrior",
    attributeId: "warrior.strength",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0,
    rechargeSeconds: 30,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "You gain +3 Health regeneration for each condition you are
    // suffering. This regeneration expires after 5...11 seconds": 9.8 s.
    effects: [
      {
        kind: "apply-status",
        statusId: "i-will-survive",
        durationSeconds: { scaling: { attributeId: "warrior.strength", atZero: 5, atTwelve: 9.8 } },
      },
    ],
  },
  {
    id: "warrior.wild-blow",
    name: "Wild Blow",
    gwId: 321,
    type: "attack",
    elite: false,
    profession: "warrior",
    // GW1's "No Attribute": any warrior can use it.
    attributeId: undefined,
    // "Lose all adrenaline" (#2282): on an energy skill, paid on a miss too.
    cost: { kind: "energy", amount: 5 },
    losesAllAdrenaline: true,
    activationSeconds: 0,
    rechargeSeconds: 8,
    range: RANGE_MELEE,
    target: "single-enemy",
    attack: {
      weapon: "melee",
      weaponDamage: 1,
      bonusDamage: undefined,
      conditionalBonus: undefined,
      strikes: 1,
      unblockable: true,
      chain: undefined,
      criticalWhen: "always",
      damageType: undefined,
      armorPenetration: 0,
      flightSpeed: undefined,
      onCritical: [],
      onFailedToHit: [],
      onBlocked: [],
    },
    // "If it hits, this attack will result in a critical hit and any stance
    // being used by your target ends. This attack cannot be blocked."
    effects: [{ kind: "remove-status", category: "stance", count: 1 }],
  },
  /* ---------------------------------------------------------------------- */
  /* Staples (#2278), at their rank-12 values                               */
  /* ---------------------------------------------------------------------- */
  {
    id: "warrior.shove",
    name: "Shove",
    gwId: 1146,
    type: "skill",
    elite: true,
    profession: "warrior",
    attributeId: "warrior.tactics",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0.75,
    // GW1 Aftercast delay: named among the exceptions that have none.
    aftercast: false,
    rechargeSeconds: 10,
    // "Target touched foe."
    touch: true,
    range: RANGE_MELEE,
    target: "single-enemy",
    attack: undefined,
    // "...takes 15...75 damage, their stance ends, and they are knocked
    // down."
    effects: [
      {
        kind: "damage",
        amount: { scaling: { attributeId: "warrior.tactics", atZero: 15, atTwelve: 63 } },
        type: "typeless",
        armorPenetration: 0,
      },
      { kind: "remove-status", category: "stance", count: 1 },
      { kind: "knockdown", durationSeconds: KNOCKDOWN_SECONDS },
    ],
  },

  /* ---------------------------------------------------------------------- */
  /* Warrior staples 5 (#2315)                                              */
  /* ---------------------------------------------------------------------- */

  {
    id: "warrior.to-the-limit",
    name: '"To the Limit!"',
    gwId: 316,
    type: "shout",
    elite: false,
    profession: "warrior",
    attributeId: "warrior.tactics",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0,
    rechargeSeconds: 10,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "For each foe within earshot (maximum 1...6), you gain one strike of
    // adrenaline. For 10...20 seconds, your maximum Health is increased by
    // 10...60": at most 5 strikes and 18 s at rank 12; the +50 Health is
    // the status's.
    effects: [
      {
        kind: "adrenaline-gain",
        strikes: { flat: 0 },
        per: {
          count: { kind: "foes-within", radius: AREA_EARSHOT },
          amount: { flat: 1 },
          max: { scaling: { attributeId: "warrior.tactics", atZero: 1, atTwelve: 5 } },
        },
      },
      {
        kind: "apply-status",
        statusId: "to-the-limit",
        durationSeconds: { scaling: { attributeId: "warrior.tactics", atZero: 10, atTwelve: 18 } },
      },
    ],
  },
  {
    id: "warrior.crude-swing",
    name: "Crude Swing",
    gwId: 353,
    type: "attack",
    elite: false,
    profession: "warrior",
    attributeId: "warrior.hammer-mastery",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0,
    rechargeSeconds: 5,
    range: RANGE_MELEE,
    target: "single-enemy",
    // "Attack all adjacent foes. Each foe you hit is struck for +1...20
    // damage": +16.2 at rank 12. The target, then every foe adjacent to
    // you, each its own blow, as Cyclone Axe's.
    area: {
      radius: AREA_ADJACENT,
      origin: "caster",
      affects: "enemies",
      maxTargets: undefined,
      includesCaster: false,
    },
    attack: {
      weapon: "hammer",
      weaponDamage: 1,
      bonusDamage: {
        scaling: { attributeId: "warrior.hammer-mastery", atZero: 1, atTwelve: 16.2 },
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
    effects: [],
  },
  {
    id: "warrior.whirling-axe",
    name: "Whirling Axe",
    gwId: 888,
    type: "attack",
    elite: true,
    profession: "warrior",
    attributeId: "warrior.axe-mastery",
    cost: { kind: "adrenaline", amount: 4 },
    activationSeconds: 0,
    rechargeSeconds: 0,
    range: RANGE_MELEE,
    target: "single-enemy",
    // "If Whirling Axe hits, you strike for +5...20 damage and any stance
    // being used by your target ends. This attack cannot be blocked": +17
    // at rank 12. A miss ends no stance.
    attack: {
      weapon: "axe",
      weaponDamage: 1,
      bonusDamage: { scaling: { attributeId: "warrior.axe-mastery", atZero: 5, atTwelve: 17 } },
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
    effects: [{ kind: "remove-status", category: "stance", count: 1 }],
  },
  {
    id: "warrior.forceful-blow",
    name: "Forceful Blow",
    gwId: 889,
    type: "attack",
    elite: true,
    profession: "warrior",
    attributeId: "warrior.hammer-mastery",
    cost: { kind: "adrenaline", amount: 5 },
    activationSeconds: 0,
    rechargeSeconds: 0,
    range: RANGE_MELEE,
    target: "single-enemy",
    // "If Forceful Blow hits, you strike for +10...30 damage and any stance
    // being used by target foe ends. Target foe suffers from Weakness for
    // 5...20 seconds. This attack cannot be blocked": +26 and 17 s at rank
    // 12, all on a hit.
    attack: {
      weapon: "hammer",
      weaponDamage: 1,
      bonusDamage: {
        scaling: { attributeId: "warrior.hammer-mastery", atZero: 10, atTwelve: 26 },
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
    effects: [
      { kind: "remove-status", category: "stance", count: 1 },
      {
        kind: "apply-status",
        statusId: "weakness",
        durationSeconds: {
          scaling: { attributeId: "warrior.hammer-mastery", atZero: 5, atTwelve: 17 },
        },
      },
    ],
  },
  {
    id: "warrior.auspicious-blow",
    name: "Auspicious Blow",
    gwId: 905,
    type: "attack",
    elite: false,
    profession: "warrior",
    attributeId: "warrior.hammer-mastery",
    cost: { kind: "adrenaline", amount: 5 },
    activationSeconds: 0,
    rechargeSeconds: 0,
    range: RANGE_MELEE,
    target: "single-enemy",
    // The PvP split's text (3455): "If Auspicious Blow hits, you strike for
    // +5...20 damage and gain 2...4 Energy. If target foe is suffering from
    // Weakness, this attack is unblockable": +17 and 3.6 Energy at rank 12.
    attack: {
      weapon: "hammer",
      weaponDamage: 1,
      bonusDamage: {
        scaling: { attributeId: "warrior.hammer-mastery", atZero: 5, atTwelve: 17 },
      },
      conditionalBonus: undefined,
      strikes: 1,
      unblockable: { kind: "target-has-status", statusId: "weakness" },
      chain: undefined,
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
        amount: { scaling: { attributeId: "warrior.hammer-mastery", atZero: 2, atTwelve: 3.6 } },
      },
    ],
  },
  {
    id: "warrior.critical-chop",
    name: "Critical Chop",
    gwId: 1402,
    type: "attack",
    elite: false,
    profession: "warrior",
    attributeId: "warrior.axe-mastery",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 1,
    rechargeSeconds: 15,
    range: RANGE_MELEE,
    target: "single-enemy",
    // "If this attack hits, you inflict +5...20 damage. If this attack
    // results in a critical hit, target foe is interrupted": +17 at rank 12.
    attack: {
      weapon: "axe",
      weaponDamage: 1,
      bonusDamage: { scaling: { attributeId: "warrior.axe-mastery", atZero: 5, atTwelve: 17 } },
      conditionalBonus: undefined,
      strikes: 1,
      unblockable: false,
      chain: undefined,
      criticalWhen: undefined,
      damageType: undefined,
      armorPenetration: 0,
      flightSpeed: undefined,
      onCritical: [{ kind: "interrupt" }],
      onFailedToHit: [],
      onBlocked: [],
    },
    effects: [],
  },
  /* ---------------------------------------------------------------------- */
  /* Warrior staples (#2316)                                                */
  /* ---------------------------------------------------------------------- */

  {
    id: "warrior.charging-strike",
    name: "Charging Strike",
    gwId: 1405,
    type: "stance",
    elite: true,
    profession: "warrior",
    attributeId: "warrior.strength",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0,
    rechargeSeconds: 5,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // (PvP) "For 1...10 seconds, you run 33% faster. Your next successful
    // melee hit does +10...80 damage and this stance ends. This stance ends
    // if you use a skill." The speed and the blow are the status's.
    effects: [
      {
        kind: "apply-status",
        statusId: "charging-strike",
        durationSeconds: { scaling: { attributeId: "warrior.strength", atZero: 1, atTwelve: 8.2 } },
      },
    ],
  },
  {
    id: "warrior.headbutt",
    name: "Headbutt",
    gwId: 1406,
    type: "skill",
    elite: true,
    profession: "warrior",
    attributeId: "warrior.strength",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 0.75,
    rechargeSeconds: 10,
    // "Target touched foe."
    touch: true,
    range: RANGE_MELEE,
    target: "single-enemy",
    attack: undefined,
    // "...takes 40...100 damage. You are Dazed for 10 seconds."
    effects: [
      {
        kind: "damage",
        amount: { scaling: { attributeId: "warrior.strength", atZero: 40, atTwelve: 88 } },
        type: "typeless",
        armorPenetration: 0,
      },
      { kind: "caster-gains-status", statusId: "dazed", durationSeconds: 10 },
    ],
  },
  {
    id: "warrior.barbarous-slice",
    name: "Barbarous Slice",
    gwId: 1416,
    type: "attack",
    elite: false,
    profession: "warrior",
    attributeId: "warrior.swordsmanship",
    cost: { kind: "adrenaline", amount: 6 },
    activationSeconds: 0,
    rechargeSeconds: 0,
    range: RANGE_MELEE,
    target: "single-enemy",
    attack: {
      weapon: "sword",
      weaponDamage: 1,
      bonusDamage: { scaling: { attributeId: "warrior.swordsmanship", atZero: 5, atTwelve: 25 } },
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
    // "If this attack hits, you deal +5...30 damage. If you are currently
    // not in a stance, you also inflict Bleeding for 5...15 seconds." The
    // stance is read as the blow lands.
    effects: [
      {
        kind: "if",
        condition: { kind: "caster-lacks", category: "stance" },
        effects: [
          {
            kind: "apply-status",
            statusId: "bleeding",
            durationSeconds: {
              scaling: { attributeId: "warrior.swordsmanship", atZero: 5, atTwelve: 13 },
            },
          },
        ],
      },
    ],
  },
  {
    id: "warrior.signet-of-stamina",
    name: "Signet of Stamina",
    gwId: 1411,
    type: "signet",
    elite: false,
    profession: "warrior",
    attributeId: "warrior.strength",
    cost: undefined,
    activationSeconds: 0.25,
    rechargeSeconds: 20,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "You have +50...300 maximum Health. This signet ends if you
    // successfully hit with an attack." It has no time of its own; the
    // Health is the status's.
    effects: [
      {
        kind: "apply-status",
        statusId: "signet-of-stamina",
        durationSeconds: { flat: Number.POSITIVE_INFINITY },
      },
    ],
  },
  {
    id: "warrior.soldiers-stance",
    name: "Soldier's Stance",
    gwId: 1698,
    type: "stance",
    elite: true,
    profession: "warrior",
    attributeId: "warrior.tactics",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0,
    rechargeSeconds: 8,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // (PvP) "For 4...10 seconds, you attack 33% faster while under the
    // effects of a shout or chant." The speed is the status's.
    effects: [
      {
        kind: "apply-status",
        statusId: "soldiers-stance",
        durationSeconds: { scaling: { attributeId: "warrior.tactics", atZero: 4, atTwelve: 8.8 } },
      },
    ],
  },
  {
    id: "warrior.steady-stance",
    name: "Steady Stance",
    gwId: 1701,
    type: "stance",
    elite: true,
    profession: "warrior",
    attributeId: "warrior.tactics",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0,
    rechargeSeconds: 4,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "For 10 seconds, the next time you would be knocked down, you gain
    // 1...4 strikes of adrenaline and 1...7 Energy instead." The gain is
    // the status's.
    effects: [{ kind: "apply-status", statusId: "steady-stance", durationSeconds: { flat: 10 } }],
  },
  {
    id: "warrior.lions-comfort",
    name: "Lion's Comfort",
    gwId: 1407,
    type: "skill",
    elite: false,
    profession: "warrior",
    attributeId: "warrior.strength",
    cost: { kind: "adrenaline", amount: 4 },
    activationSeconds: 1,
    rechargeSeconds: 1,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "All of your signets are disabled for 12 seconds. You are healed for
    // 50...110 Health, and you gain 0...3 strikes of adrenaline."
    effects: [
      { kind: "disable-own-skills", which: "types", types: ["signet"], seconds: { flat: 12 } },
      {
        kind: "heal",
        received: "heal",
        amount: { scaling: { attributeId: "warrior.strength", atZero: 50, atTwelve: 98 } },
      },
      {
        kind: "adrenaline-gain",
        strikes: { scaling: { attributeId: "warrior.strength", atZero: 0, atTwelve: 2.4 } },
      },
    ],
  },
  {
    id: "warrior.warriors-cunning",
    name: "Warrior's Cunning",
    gwId: 362,
    type: "skill",
    elite: false,
    profession: "warrior",
    attributeId: "warrior.strength",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 0,
    rechargeSeconds: 60,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "For 5...11 seconds, your melee attacks cannot be blocked" (#2335).
    effects: [
      {
        kind: "apply-status",
        statusId: "warriors-cunning",
        durationSeconds: { scaling: { attributeId: "warrior.strength", atZero: 5, atTwelve: 9.8 } },
      },
    ],
  },
  {
    id: "warrior.dwarven-battle-stance",
    name: "Dwarven Battle Stance",
    gwId: 375,
    type: "stance",
    elite: true,
    profession: "warrior",
    attributeId: "warrior.strength",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0,
    rechargeSeconds: 20,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "For 5...11 seconds, if you are wielding a hammer, you attack 33%
    // faster, you gain +40 armor, and your attack skills interrupt foes
    // when they hit": the hammer gate is the status's (#2335).
    effects: [
      {
        kind: "apply-status",
        statusId: "dwarven-battle-stance",
        durationSeconds: { scaling: { attributeId: "warrior.strength", atZero: 5, atTwelve: 9.8 } },
      },
    ],
  },
  {
    id: "warrior.i-will-avenge-you",
    name: '"I Will Avenge You!"',
    gwId: 333,
    type: "shout",
    elite: false,
    profession: "warrior",
    attributeId: "warrior.strength",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0,
    rechargeSeconds: 45,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "For each dead ally, you gain 10 seconds of +3...6...7 Health
    // regeneration and your attacks are 25% faster" (#2320): 10 s for each
    // within compass range, none for none. The regen and speed are the
    // status's.
    effects: [
      {
        kind: "apply-status",
        statusId: "i-will-avenge-you",
        durationSeconds: { flat: 0 },
        per: {
          count: { kind: "dead-allies-within", radius: RANGE_COMPASS },
          amount: { flat: 10 },
          max: undefined,
        },
      },
    ],
  },
  {
    id: "warrior.fear-me",
    name: '"Fear Me!"',
    gwId: 366,
    type: "shout",
    elite: false,
    profession: "warrior",
    attributeId: "warrior.tactics",
    cost: { kind: "adrenaline", amount: 4 },
    activationSeconds: 0,
    rechargeSeconds: 4,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "All foes within earshot lose 2...5...6 Energy. For 1...12...15
    // seconds, you have an additional 5...25...30% chance to land a
    // critical hit with melee attacks against foes that are not moving"
    // (#2320). The chance is the status's.
    effects: [
      {
        kind: "splash",
        hits: "foes",
        radius: AREA_EARSHOT,
        around: "caster",
        maxTargets: undefined,
        effects: [
          {
            kind: "energy-loss",
            amount: { scaling: { attributeId: "warrior.tactics", atZero: 2, atTwelve: 5.2 } },
          },
        ],
      },
      {
        kind: "apply-status",
        statusId: "fear-me",
        durationSeconds: { scaling: { attributeId: "warrior.tactics", atZero: 1, atTwelve: 12.2 } },
      },
    ],
  },
  {
    id: "warrior.none-shall-pass",
    name: '"None Shall Pass!"',
    gwId: 891,
    type: "shout",
    elite: false,
    profession: "warrior",
    attributeId: "warrior.tactics",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0,
    rechargeSeconds: 45,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "All moving foes within earshot are knocked down. This skill
    // recharges 1...7...8 seconds faster for each foe knocked down in this
    // way (maximum 25 seconds)" (#2320). One already down is not counted.
    effects: [
      {
        kind: "splash",
        hits: "foes",
        radius: AREA_EARSHOT,
        around: "caster",
        maxTargets: undefined,
        onlyIf: { kind: "target-moving" },
        effects: [{ kind: "knockdown", durationSeconds: KNOCKDOWN_SECONDS }],
      },
      {
        kind: "recharge-faster",
        seconds: { flat: 0 },
        per: {
          count: { kind: "knocked-down" },
          amount: { scaling: { attributeId: "warrior.tactics", atZero: 1, atTwelve: 6.6 } },
          max: { flat: 25 },
        },
      },
    ],
  },
  {
    id: "warrior.on-your-knees",
    name: '"On Your Knees!"',
    gwId: 906,
    type: "shout",
    elite: false,
    profession: "warrior",
    attributeId: undefined,
    cost: { kind: "adrenaline", amount: 6 },
    losesAllAdrenaline: true,
    activationSeconds: 0,
    rechargeSeconds: 0,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "Lose all adrenaline. If any adjacent foe is knocked down, all of
    // your stances are recharged" (#2320).
    effects: [
      {
        kind: "if",
        condition: {
          kind: "count-at-least",
          count: { kind: "foes-within", radius: AREA_ADJACENT, knockedDown: true },
          atLeast: 1,
        },
        effects: [{ kind: "recharge-others", which: "stance" }],
      },
    ],
  },
  {
    id: "warrior.burst-of-aggression",
    name: "Burst of Aggression",
    gwId: 1413,
    type: "stance",
    elite: false,
    profession: "warrior",
    attributeId: "warrior.strength",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0,
    rechargeSeconds: 12,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "For 2...8...10 seconds, you attack 33% faster. When this stance
    // ends, you lose all adrenaline" (#2320): the status's.
    effects: [
      {
        kind: "apply-status",
        statusId: "burst-of-aggression",
        durationSeconds: { scaling: { attributeId: "warrior.strength", atZero: 2, atTwelve: 8.4 } },
      },
    ],
  },
  {
    id: "warrior.primal-rage",
    name: "Primal Rage",
    gwId: 831,
    type: "stance",
    elite: true,
    profession: "warrior",
    attributeId: "warrior.strength",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0,
    rechargeSeconds: 4,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // The PvP split's text (3458): "For 1...9 seconds, you attack 33% faster
    // and move 33% faster, but you take 200...150% damage" (#2406): 7 s at
    // rank 12. The speeds and the damage are the status's.
    effects: [
      {
        kind: "apply-status",
        statusId: "primal-rage",
        durationSeconds: { scaling: { attributeId: "warrior.strength", atZero: 1, atTwelve: 7.4 } },
      },
    ],
  },
  {
    id: "warrior.pulverizing-smash",
    name: "Pulverizing Smash",
    gwId: 2008,
    type: "attack",
    elite: false,
    profession: "warrior",
    attributeId: "warrior.hammer-mastery",
    cost: { kind: "adrenaline", amount: 4 },
    activationSeconds: 0,
    rechargeSeconds: 0,
    range: RANGE_MELEE,
    target: "single-enemy",
    // "If you hit a knocked-down foe, that foe suffers from Weakness and a
    // Deep Wound for 5...20 seconds" (#2406): 17 at rank 12.
    attack: {
      weapon: "hammer",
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
    effects: [
      {
        kind: "if",
        condition: { kind: "target-knocked-down" },
        effects: [
          {
            kind: "apply-status",
            statusId: "weakness",
            durationSeconds: {
              scaling: { attributeId: "warrior.hammer-mastery", atZero: 5, atTwelve: 17 },
            },
          },
          {
            kind: "apply-status",
            statusId: "deep-wound",
            durationSeconds: {
              scaling: { attributeId: "warrior.hammer-mastery", atZero: 5, atTwelve: 17 },
            },
          },
        ],
      },
    ],
  },
  {
    id: "warrior.renewing-smash",
    name: "Renewing Smash",
    gwId: 994,
    type: "attack",
    elite: false,
    profession: "warrior",
    attributeId: "warrior.hammer-mastery",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0,
    rechargeSeconds: 30,
    range: RANGE_MELEE,
    target: "single-enemy",
    // The PvP split's text (3143): "If Renewing Smash hits, it deals
    // +5...20 damage. If you hit a knocked-down foe, you gain 3 Energy and
    // this attack recharges instantly" (#2406): +17 at rank 12. A blow
    // lands as it is swung, so its own recharge is not running yet.
    attack: {
      weapon: "hammer",
      weaponDamage: 1,
      bonusDamage: {
        scaling: { attributeId: "warrior.hammer-mastery", atZero: 5, atTwelve: 17 },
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
    effects: [
      {
        kind: "if",
        condition: { kind: "target-knocked-down" },
        effects: [
          { kind: "energy-gain", amount: { flat: 3 } },
          { kind: "recharge-faster", fraction: 1 },
        ],
      },
    ],
  },
  {
    id: "warrior.mokele-smash",
    name: "Mokele Smash",
    gwId: 1409,
    type: "attack",
    elite: false,
    profession: "warrior",
    attributeId: "warrior.hammer-mastery",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0,
    rechargeSeconds: 12,
    range: RANGE_MELEE,
    target: "single-enemy",
    // "If this attack hits, you strike for +5...20 damage and gain 2
    // strikes of adrenaline" (#2406): +17 at rank 12.
    attack: {
      weapon: "hammer",
      weaponDamage: 1,
      bonusDamage: {
        scaling: { attributeId: "warrior.hammer-mastery", atZero: 5, atTwelve: 17 },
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
    effects: [{ kind: "adrenaline-gain", strikes: { flat: 2 } }],
  },
  /* ---------------------------------------------------------------------- */
  /* Staples (#2447)                                                        */
  /* ---------------------------------------------------------------------- */
  {
    id: "warrior.flourish",
    name: "Flourish",
    gwId: 389,
    type: "skill",
    elite: true,
    profession: "warrior",
    attributeId: "warrior.strength",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 1,
    rechargeSeconds: 8,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "All of your attack skills become recharged. You gain 2...7 Energy for
    // each skill recharged by Flourish": counted before they recharge, so
    // the gain comes first; Flourish is no attack and never counts itself.
    effects: [
      {
        kind: "energy-gain",
        amount: { flat: 0 },
        per: {
          count: {
            kind: "recharging-skills",
            of: "caster",
            attributeId: undefined,
            type: "attack",
          },
          amount: { scaling: { attributeId: "warrior.strength", atZero: 2, atTwelve: 6 } },
          max: undefined,
        },
      },
      { kind: "recharge-others", which: "attack" },
    ],
  },
  /* ---------------------------------------------------------------------- */
  /* Mechanics (#2501)                                                      */
  /* ---------------------------------------------------------------------- */
  {
    id: "warrior.soldiers-speed",
    name: "Soldier's Speed",
    gwId: 2196,
    type: "stance",
    elite: false,
    profession: "warrior",
    attributeId: "warrior.tactics",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0,
    rechargeSeconds: 12,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "For 3...18 seconds, you move 15% faster. You move an additional
    // 15% faster while under the effects of a chant or shout": 15 s at
    // 12; both speeds are the stance's.
    effects: [
      {
        kind: "apply-status",
        statusId: "soldiers-speed",
        durationSeconds: {
          scaling: { attributeId: "warrior.tactics", atZero: 3, atTwelve: 15 },
        },
      },
    ],
  },
  /* ---------------------------------------------------------------------- */
  /* Unwritten corpus skills, Warrior (#2500)                               */
  /* ---------------------------------------------------------------------- */
  {
    id: "warrior.drunken-blow",
    name: "Drunken Blow",
    gwId: 1133,
    type: "attack",
    elite: false,
    profession: "warrior",
    attributeId: "warrior.tactics",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0,
    rechargeSeconds: 7,
    range: RANGE_MELEE,
    target: "single-enemy",
    // "If this attack hits, you strike for +10...40 damage": +34 at rank 12.
    attack: {
      weapon: "melee",
      weaponDamage: 1,
      bonusDamage: { scaling: { attributeId: "warrior.tactics", atZero: 10, atTwelve: 34 } },
      conditionalBonus: undefined,
      strikes: 1,
      unblockable: false,
      chain: undefined,
      criticalWhen: undefined,
      damageType: undefined,
      armorPenetration: 0,
      flightSpeed: undefined,
      onCritical: [],
      // "After making a Drunken Blow, you are knocked down": a miss or a
      // block too, as Desperation Blow's.
      onFailedToHit: [{ kind: "knockdown", durationSeconds: KNOCKDOWN_SECONDS, on: "caster" }],
      onBlocked: [],
    },
    // "Your target suffers from one of the following conditions: Deep Wound
    // (for 20 seconds), Weakness (for 20 seconds), Bleeding (for 25
    // seconds), or Crippled (for 15 seconds)."
    effects: [
      {
        kind: "apply-random-status",
        choices: [
          { statusId: "deep-wound", durationSeconds: { flat: 20 } },
          { statusId: "weakness", durationSeconds: { flat: 20 } },
          { statusId: "bleeding", durationSeconds: { flat: 25 } },
          { statusId: "crippled", durationSeconds: { flat: 15 } },
        ],
      },
      { kind: "knockdown", durationSeconds: KNOCKDOWN_SECONDS, on: "caster" },
    ],
  },
  {
    id: "warrior.yeti-smash",
    name: "Yeti Smash",
    gwId: 1137,
    type: "attack",
    elite: false,
    profession: "warrior",
    attributeId: "warrior.hammer-mastery",
    cost: { kind: "adrenaline", amount: 6 },
    losesAllAdrenaline: true,
    activationSeconds: 0,
    rechargeSeconds: 0,
    range: RANGE_MELEE,
    target: "single-enemy",
    // "Attack all adjacent foes": the target, then every foe adjacent to
    // you, each its own blow, as Crude Swing's.
    area: {
      radius: AREA_ADJACENT,
      origin: "caster",
      affects: "enemies",
      maxTargets: undefined,
      includesCaster: false,
    },
    attack: {
      weapon: "hammer",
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
    failChanceUnless: { attributeId: "warrior.hammer-mastery", rank: 5, chance: 0.5 },
    // "If this attack strikes a foe suffering from a condition, that foe is
    // knocked down": each struck foe judged on its own. "50% failure chance
    // with Hammer Mastery 4 or less" (#5315): it fails, it does not swing.
    effects: [
      {
        kind: "if",
        condition: { kind: "target-has-any", categories: ["condition"] },
        effects: [{ kind: "knockdown", durationSeconds: KNOCKDOWN_SECONDS }],
      },
    ],
  },
  {
    id: "warrior.grapple",
    name: "Grapple",
    gwId: 2011,
    type: "skill",
    elite: false,
    profession: "warrior",
    // GW1's "No Attribute".
    attributeId: undefined,
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0.75,
    // GW1 Aftercast delay: named among the exceptions that have none.
    aftercast: false,
    rechargeSeconds: 8,
    // "Target touched foe."
    touch: true,
    range: RANGE_MELEE,
    target: "single-enemy",
    attack: undefined,
    // "You and target touched foe are knocked down. You lose your current
    // stance." In that order, as GW1's: the caster falls before its stance
    // ends, so an anti-knockdown stance still spares it, and is still lost.
    effects: [
      { kind: "knockdown", durationSeconds: KNOCKDOWN_SECONDS },
      { kind: "knockdown", durationSeconds: KNOCKDOWN_SECONDS, on: "caster" },
      { kind: "remove-status", category: "stance", count: 1, from: "caster" },
    ],
  },
  {
    id: "warrior.i-meant-to-do-that",
    name: '"I Meant to Do That!"',
    gwId: 2067,
    type: "shout",
    elite: false,
    profession: "warrior",
    attributeId: "warrior.strength",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0,
    rechargeSeconds: 8,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "If you are knocked down, you gain 1...6 strikes of adrenaline": 5 at
    // rank 12. A shout, so usable while knocked down.
    effects: [
      {
        kind: "if",
        condition: { kind: "target-knocked-down" },
        effects: [
          {
            kind: "adrenaline-gain",
            strikes: { scaling: { attributeId: "warrior.strength", atZero: 1, atTwelve: 5 } },
          },
        ],
      },
    ],
  },
  {
    id: "warrior.distracting-strike",
    name: "Distracting Strike",
    gwId: 2194,
    type: "attack",
    elite: false,
    profession: "warrior",
    attributeId: undefined,
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0.5,
    rechargeSeconds: 15,
    range: RANGE_MELEE,
    target: "single-enemy",
    // "If Distracting Strike hits, it deals no damage."
    attack: {
      weapon: "melee",
      weaponDamage: 0,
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
    // "And interrupts target foe's action. If target foe has Cracked Armor,
    // that skill is disabled for 30 seconds."
    effects: [
      { kind: "interrupt" },
      {
        kind: "if",
        condition: { kind: "target-has-status", statusId: "cracked-armor" },
        effects: [{ kind: "disable-skill", which: "interrupted", seconds: { flat: 30 } }],
      },
    ],
  },
  {
    id: "warrior.symbolic-strike",
    name: "Symbolic Strike",
    gwId: 2195,
    type: "attack",
    elite: false,
    profession: "warrior",
    attributeId: undefined,
    cost: { kind: "adrenaline", amount: 4 },
    activationSeconds: 0,
    rechargeSeconds: 0,
    range: RANGE_MELEE,
    target: "single-enemy",
    // "If this attack hits, you deal +12 damage for each signet you have
    // equipped (maximum 70 damage)." It is no signet itself.
    attack: {
      weapon: "melee",
      weaponDamage: 1,
      bonusDamage: undefined,
      conditionalBonus: undefined,
      bonusPer: {
        count: { kind: "bar-skills", type: "signet" },
        amount: { flat: 12 },
        max: { flat: 70 },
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
];
