import {
  AREA_ADJACENT,
  AREA_EARSHOT,
  AREA_NEARBY,
  RANGE_MELEE,
  RANGE_SPELL,
} from "../../distances.js";
import type {
  AttackSkillRule,
  CreateGroundEffect,
  DamageEffect,
  Magnitude,
  Skill,
  SkillEffect,
} from "../types.js";

/** A plain scythe attack skill's rule (#1551): one strike, nothing on a crit or a block. */
function scytheAttack(
  bonusDamage: Magnitude | undefined,
  onFailedToHit: readonly SkillEffect[],
): AttackSkillRule {
  return {
    weapon: "scythe",
    weaponDamage: 1,
    bonusDamage,
    conditionalBonus: undefined,
    strikes: 1,
    unblockable: false,
    chain: undefined,
    criticalWhen: undefined,
    damageType: undefined,
    armorPenetration: 0,
    flightSpeed: undefined,
    onCritical: [],
    onFailedToHit,
    onBlocked: [],
  };
}

/** "You lose 1 Dervish enchantment", as Wounding Strike's. */
const LOSE_DERVISH_ENCHANTMENT: SkillEffect = {
  kind: "remove-status",
  category: "enchantment",
  count: 1,
  profession: "dervish",
  from: "caster",
};

/**
 * Mystic Sandstorm's storm (#1551): every second for `seconds`, 34 earth
 * to each foe near where the Dervish stood, 18 more to one attacking.
 */
function sandstorm(seconds: number): CreateGroundEffect {
  return {
    kind: "create-ground-effect",
    anchor: "caster",
    durationSeconds: { flat: seconds },
    act: {
      kind: "pulse",
      pulse: {
        count: seconds,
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
            amount: { scaling: { attributeId: "dervish.earth-prayers", atZero: 10, atTwelve: 34 } },
            type: "earth",
            armorPenetration: 0,
            conditionalBonus: {
              condition: { kind: "target-attacking" },
              amount: {
                scaling: { attributeId: "dervish.earth-prayers", atZero: 10, atTwelve: 18 },
              },
            },
          },
        ],
      },
    },
  };
}

/** Pious Assault's spend (#1551), on a hit and on a miss alike. */
const PIOUS_ASSAULT: readonly SkillEffect[] = [
  LOSE_DERVISH_ENCHANTMENT,
  {
    kind: "if",
    condition: { kind: "removed", category: "enchantment", from: "caster" },
    effects: [
      { kind: "recharge-faster", fraction: 0.75 },
      {
        kind: "splash",
        hits: "foes",
        radius: AREA_ADJACENT,
        maxTargets: undefined,
        once: true,
        effects: [
          {
            kind: "damage",
            amount: {
              scaling: { attributeId: "dervish.scythe-mastery", atZero: 15, atTwelve: 35 },
            },
            type: "slashing",
            armorPenetration: 0,
          },
        ],
      },
    ],
  },
];

/** Chilling Victory's cold, to the victim and to each foe adjacent to it (#1551). */
const CHILLING_VICTORY_DAMAGE: DamageEffect = {
  kind: "damage",
  amount: { scaling: { attributeId: "dervish.scythe-mastery", atZero: 10, atTwelve: 26 } },
  type: "cold",
  armorPenetration: 0,
};

/**
 * Wearying Strike's spend (#1551), hit or miss: Weakness unless a Dervish
 * enchantment is there to lose, read before the loss, then the loss.
 */
const WEARYING_STRIKE_EITHER_WAY: readonly SkillEffect[] = [
  {
    kind: "if",
    condition: { kind: "caster-lacks", category: "enchantment", profession: "dervish" },
    effects: [{ kind: "caster-gains-status", statusId: "weakness", durationSeconds: 10 }],
  },
  LOSE_DERVISH_ENCHANTMENT,
];

export const DERVISH_SKILLS: readonly Skill[] = [
  {
    id: "dervish.mystic-sweep",
    name: "Mystic Sweep",
    gwId: 1484,
    type: "attack",
    elite: false,
    profession: "dervish",
    attributeId: "dervish.mysticism",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 1,
    rechargeSeconds: 6,
    range: RANGE_MELEE,
    target: "single-enemy",
    // "If this attack hits, you deal +3...10...12 damage. If you are
    // enchanted, this attack deals an additional +3...10...12 damage."
    attack: {
      weapon: "melee",
      weaponDamage: 1,
      bonusDamage: { scaling: { attributeId: "dervish.mysticism", atZero: 3, atTwelve: 10.2 } },
      conditionalBonus: {
        condition: { kind: "caster-has", category: "enchantment" },
        amount: { scaling: { attributeId: "dervish.mysticism", atZero: 3, atTwelve: 10.2 } },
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
    id: "dervish.mystic-regeneration",
    name: "Mystic Regeneration",
    gwId: 1516,
    type: "enchantment",
    elite: false,
    profession: "dervish",
    attributeId: "dervish.earth-prayers",
    cost: { kind: "energy", amount: 15 },
    activationSeconds: 0.25,
    rechargeSeconds: 15,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "For 5...17...20 seconds, you have +1...3...4 Health regeneration for
    // each enchantment (maximum of 3) on you" (PvP, #4264): 17 s, its
    // rank-12 value.
    effects: [
      {
        kind: "apply-status",
        statusId: "mystic-regeneration",
        durationSeconds: {
          scaling: { attributeId: "dervish.earth-prayers", atZero: 5, atTwelve: 17 },
        },
      },
    ],
  },
  {
    id: "dervish.fleeting-stability",
    name: "Fleeting Stability",
    gwId: 1514,
    type: "enchantment",
    elite: false,
    flash: true,
    profession: "dervish",
    attributeId: "dervish.earth-prayers",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0,
    rechargeSeconds: 10,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "For 2...7...8 seconds, you cannot be knocked down and move 25%
    // faster" (PvP, #4264): 7 s, its rank-12 value.
    effects: [
      {
        kind: "apply-status",
        statusId: "fleeting-stability",
        durationSeconds: {
          scaling: { attributeId: "dervish.earth-prayers", atZero: 2, atTwelve: 6.8 },
        },
      },
    ],
  },
  {
    id: "dervish.heart-of-fury",
    name: "Heart of Fury",
    gwId: 1762,
    type: "stance",
    elite: false,
    profession: "dervish",
    attributeId: "dervish.mysticism",
    cost: { kind: "adrenaline", amount: 4 },
    activationSeconds: 0,
    rechargeSeconds: 6,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "For 2...8...10 seconds, you attack 25% faster": 8 s, its rank-12 value.
    effects: [
      {
        kind: "apply-status",
        statusId: "heart-of-fury",
        durationSeconds: {
          scaling: { attributeId: "dervish.mysticism", atZero: 2, atTwelve: 8.4 },
        },
      },
    ],
  },
  {
    id: "dervish.wounding-strike",
    name: "Wounding Strike",
    gwId: 1536,
    type: "attack",
    elite: true,
    profession: "dervish",
    attributeId: "dervish.scythe-mastery",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0,
    rechargeSeconds: 3,
    range: RANGE_MELEE,
    target: "single-enemy",
    attack: {
      weapon: "scythe",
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
    // "If this attack hits, target foe suffers from Bleeding for 5...17...20
    // seconds, and you lose 1 Dervish enchantment. If an enchantment is
    // removed, target foe also suffers from a Deep Wound for 5...17...20
    // seconds": 17 s each, the rank-12 values.
    effects: [
      {
        kind: "apply-status",
        statusId: "bleeding",
        durationSeconds: {
          scaling: { attributeId: "dervish.scythe-mastery", atZero: 5, atTwelve: 17 },
        },
      },
      {
        kind: "remove-status",
        category: "enchantment",
        count: 1,
        profession: "dervish",
        from: "caster",
      },
      {
        kind: "if",
        condition: { kind: "removed", category: "enchantment", from: "caster" },
        effects: [
          {
            kind: "apply-status",
            statusId: "deep-wound",
            durationSeconds: {
              scaling: { attributeId: "dervish.scythe-mastery", atZero: 5, atTwelve: 17 },
            },
          },
        ],
      },
    ],
  },
  {
    id: "dervish.signet-of-pious-light",
    name: "Signet of Pious Light",
    gwId: 1530,
    type: "signet",
    elite: false,
    profession: "dervish",
    attributeId: "dervish.earth-prayers",
    // A signet costs nothing: usable at 0 energy.
    cost: undefined,
    activationSeconds: 1,
    rechargeSeconds: 20,
    range: RANGE_SPELL,
    target: "single-ally",
    attack: undefined,
    // "Remove 1 Dervish Enchantment. Target ally is healed for
    // 30...126...150 Health. If an Enchantment was removed in this way,
    // this Signet recharges 75% faster."
    effects: [
      {
        kind: "remove-status",
        category: "enchantment",
        count: 1,
        profession: "dervish",
        from: "caster",
      },
      {
        kind: "heal",
        received: "heal",
        amount: { scaling: { attributeId: "dervish.earth-prayers", atZero: 30, atTwelve: 126 } },
      },
      {
        kind: "if",
        condition: { kind: "removed", category: "enchantment", from: "caster" },
        effects: [{ kind: "recharge-faster", fraction: 0.75 }],
      },
    ],
  },
  {
    id: "dervish.pious-restoration",
    name: "Pious Restoration",
    gwId: 1529,
    type: "spell",
    elite: false,
    profession: "dervish",
    attributeId: "dervish.wind-prayers",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 1,
    rechargeSeconds: 15,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "You gain 80...136...150 Health and remove 1 Dervish enchantment. If
    // an enchantment was removed in this way, you also lose 1 hex" (PvP,
    // #4264).
    effects: [
      {
        kind: "heal",
        received: "gain",
        recipient: "caster",
        amount: { scaling: { attributeId: "dervish.wind-prayers", atZero: 80, atTwelve: 136 } },
      },
      {
        kind: "remove-status",
        category: "enchantment",
        count: 1,
        profession: "dervish",
        from: "caster",
      },
      {
        kind: "if",
        condition: { kind: "removed", category: "enchantment", from: "caster" },
        effects: [{ kind: "remove-status", category: "hex", count: 1, from: "caster" }],
      },
    ],
  },
  {
    id: "dervish.vow-of-strength",
    name: "Vow of Strength",
    gwId: 1759,
    type: "enchantment",
    elite: true,
    profession: "dervish",
    attributeId: "dervish.earth-prayers",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0.25,
    rechargeSeconds: 20,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "For 15 seconds, whenever you attack a foe with your scythe, you deal
    // 10...22...25 slashing damage to all adjacent foes": the status deals it.
    effects: [{ kind: "apply-status", statusId: "vow-of-strength", durationSeconds: { flat: 15 } }],
  },
  {
    id: "dervish.sand-shards",
    name: "Sand Shards",
    gwId: 1510,
    type: "enchantment",
    elite: false,
    flash: true,
    profession: "dervish",
    attributeId: "dervish.earth-prayers",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 0,
    rechargeSeconds: 10,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "For 30 seconds, the next 1...4...5 times you hit with a scythe, all
    // other adjacent foes take 10...50...60 earth damage": the status does.
    effects: [{ kind: "apply-status", statusId: "sand-shards", durationSeconds: { flat: 30 } }],
  },
  {
    id: "dervish.pious-haste",
    name: "Pious Haste",
    gwId: 1543,
    type: "stance",
    elite: false,
    profession: "dervish",
    attributeId: "dervish.mysticism",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0,
    rechargeSeconds: 12,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "You remove 1 Dervish enchantment and for 1...6...7 you move 25%
    // faster. If an enchantment was removed, you run 50% faster instead":
    // 6 s, its rank-12 value. The run is a stance too, so it replaces the
    // 25% one as it lands.
    effects: [
      {
        kind: "remove-status",
        category: "enchantment",
        count: 1,
        profession: "dervish",
        from: "caster",
      },
      {
        kind: "apply-status",
        statusId: "pious-haste",
        durationSeconds: {
          scaling: { attributeId: "dervish.mysticism", atZero: 1, atTwelve: 5.8 },
        },
      },
      {
        kind: "if",
        condition: { kind: "removed", category: "enchantment", from: "caster" },
        effects: [
          {
            kind: "apply-status",
            statusId: "pious-haste-run",
            durationSeconds: {
              scaling: { attributeId: "dervish.mysticism", atZero: 1, atTwelve: 5.8 },
            },
          },
        ],
      },
    ],
  },
  {
    id: "dervish.victorious-sweep",
    name: "Victorious Sweep",
    gwId: 1488,
    type: "attack",
    elite: false,
    profession: "dervish",
    attributeId: "dervish.scythe-mastery",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0,
    rechargeSeconds: 4,
    range: RANGE_MELEE,
    target: "single-enemy",
    // "If this attack hits, you deal +5...21...25 damage. If target foe has
    // less Health than you, you gain 30...70...80 Health." Read after the
    // blow, so its own damage counts.
    attack: {
      weapon: "melee",
      weaponDamage: 1,
      bonusDamage: { scaling: { attributeId: "dervish.scythe-mastery", atZero: 5, atTwelve: 21 } },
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
            kind: "heal",
            received: "gain",
            recipient: "caster",
            amount: {
              scaling: { attributeId: "dervish.scythe-mastery", atZero: 30, atTwelve: 70 },
            },
          },
        ],
      },
    ],
  },
  {
    id: "dervish.zealous-sweep",
    name: "Zealous Sweep",
    gwId: 2071,
    type: "attack",
    elite: false,
    profession: "dervish",
    attributeId: "dervish.scythe-mastery",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0,
    rechargeSeconds: 10,
    range: RANGE_MELEE,
    target: "single-enemy",
    // "If this attack hits, you deal +5...17...20 damage. You gain 3 Energy
    // and 1 strike of adrenaline for each foe you hit." A scythe cleaves,
    // so that is up to 3 (#977).
    attack: {
      weapon: "scythe",
      weaponDamage: 1,
      bonusDamage: { scaling: { attributeId: "dervish.scythe-mastery", atZero: 5, atTwelve: 17 } },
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
      { kind: "energy-gain", amount: { flat: 3 }, perTarget: true },
      { kind: "adrenaline-gain", strikes: { flat: 1 }, perTarget: true },
    ],
  },
  {
    id: "dervish.mystic-twister",
    name: "Mystic Twister",
    gwId: 1491,
    type: "spell",
    elite: false,
    profession: "dervish",
    attributeId: "dervish.wind-prayers",
    cost: { kind: "adrenaline", amount: 5 },
    activationSeconds: 0.5,
    rechargeSeconds: 4,
    range: RANGE_SPELL,
    target: "self",
    // "Deals 10...50...60 cold damage to all nearby foes. If you are
    // enchanted, this spell deals an additional +10...50...60 cold
    // damage": one packet, the bonus read as it lands (#977).
    area: {
      radius: AREA_NEARBY,
      origin: "caster",
      affects: "enemies",
      maxTargets: undefined,
      includesCaster: false,
    },
    attack: undefined,
    effects: [
      {
        kind: "damage",
        type: "cold",
        armorPenetration: 0,
        amount: { scaling: { attributeId: "dervish.wind-prayers", atZero: 10, atTwelve: 50 } },
        conditionalBonus: {
          condition: { kind: "caster-has", category: "enchantment" },
          amount: { scaling: { attributeId: "dervish.wind-prayers", atZero: 10, atTwelve: 50 } },
        },
      },
    ],
  },
  // Dervish earth enchantments and Eremite's Attack (#1021).
  {
    id: "dervish.eremites-attack",
    name: "Eremite's Attack",
    gwId: 1485,
    type: "attack",
    elite: false,
    profession: "dervish",
    attributeId: "dervish.scythe-mastery",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0,
    rechargeSeconds: 6,
    range: RANGE_MELEE,
    target: "single-enemy",
    // "If it hits, this attack deals +1...8...10 damage and removes a
    // Dervish enchantment. If an enchantment is removed, you do an
    // additional +1...8...10 damage and strike all adjacent foes": +8 and
    // +8, the rank-12 values. The blow reads the enchantment the removal
    // will take, before it lands (ADR-0029).
    attack: {
      weapon: "scythe",
      weaponDamage: 1,
      bonusDamage: { scaling: { attributeId: "dervish.scythe-mastery", atZero: 1, atTwelve: 8.2 } },
      conditionalBonus: {
        condition: { kind: "caster-has", category: "enchantment", profession: "dervish" },
        amount: { scaling: { attributeId: "dervish.scythe-mastery", atZero: 1, atTwelve: 8.2 } },
      },
      cleavesAllWhen: { kind: "caster-has", category: "enchantment", profession: "dervish" },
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
        kind: "remove-status",
        category: "enchantment",
        count: 1,
        profession: "dervish",
        from: "caster",
      },
    ],
  },
  {
    id: "dervish.staggering-force",
    name: "Staggering Force",
    gwId: 1498,
    type: "enchantment",
    elite: false,
    flash: true,
    profession: "dervish",
    attributeId: "dervish.earth-prayers",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 0,
    rechargeSeconds: 6,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "All nearby foes are struck for 10...34...40 earth damage. For 30
    // seconds, your attacks deal earth damage": 34, its rank-12 value. The
    // status turns the attacks, and cracks armor when it ends.
    effects: [
      { kind: "apply-status", statusId: "staggering-force", durationSeconds: { flat: 30 } },
      {
        kind: "splash",
        hits: "foes",
        radius: AREA_NEARBY,
        maxTargets: undefined,
        effects: [
          {
            kind: "damage",
            type: "earth",
            armorPenetration: 0,
            amount: { scaling: { attributeId: "dervish.earth-prayers", atZero: 10, atTwelve: 34 } },
          },
        ],
      },
    ],
  },
  {
    id: "dervish.dust-cloak",
    name: "Dust Cloak",
    gwId: 1497,
    type: "enchantment",
    elite: false,
    flash: true,
    profession: "dervish",
    attributeId: "dervish.earth-prayers",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 0,
    rechargeSeconds: 10,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "All nearby foes are struck for 10...34...40 earth damage. For 30
    // seconds, your attacks deal earth damage": 34. The status blinds
    // when it ends.
    effects: [
      { kind: "apply-status", statusId: "dust-cloak", durationSeconds: { flat: 30 } },
      {
        kind: "splash",
        hits: "foes",
        radius: AREA_NEARBY,
        maxTargets: undefined,
        effects: [
          {
            kind: "damage",
            type: "earth",
            armorPenetration: 0,
            amount: { scaling: { attributeId: "dervish.earth-prayers", atZero: 10, atTwelve: 34 } },
          },
        ],
      },
    ],
  },
  {
    id: "dervish.aura-of-thorns",
    name: "Aura of Thorns",
    gwId: 1495,
    type: "enchantment",
    elite: false,
    flash: true,
    profession: "dervish",
    attributeId: "dervish.earth-prayers",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 0,
    rechargeSeconds: 10,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "All nearby foes begin Bleeding for 5...13...15 seconds. For 30
    // seconds, this enchantment does nothing": 13 s. The status cripples
    // when it ends.
    effects: [
      { kind: "apply-status", statusId: "aura-of-thorns", durationSeconds: { flat: 30 } },
      {
        kind: "splash",
        hits: "foes",
        radius: AREA_NEARBY,
        maxTargets: undefined,
        effects: [
          {
            kind: "apply-status",
            statusId: "bleeding",
            durationSeconds: {
              scaling: { attributeId: "dervish.earth-prayers", atZero: 5, atTwelve: 13 },
            },
          },
        ],
      },
    ],
  },
  {
    id: "dervish.enchanted-haste",
    name: "Enchanted Haste",
    gwId: 1541,
    type: "enchantment",
    elite: false,
    flash: true,
    profession: "dervish",
    attributeId: undefined,
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 0,
    rechargeSeconds: 15,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "For 7 seconds, you move 25% faster. If this enchantment ends
    // prematurely, you lose 1 conditions" (#1421).
    effects: [{ kind: "apply-status", statusId: "enchanted-haste", durationSeconds: { flat: 7 } }],
  },
  {
    id: "dervish.heart-of-holy-flame",
    name: "Heart of Holy Flame",
    gwId: 1507,
    type: "enchantment",
    elite: false,
    flash: true,
    profession: "dervish",
    attributeId: "dervish.mysticism",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 0,
    rechargeSeconds: 10,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "All nearby foes take 5...30 holy damage. For 30 seconds afterward,
    // your attacks deal holy damage" (#1421): 25, its rank-12 value. The
    // status burns when it ends.
    effects: [
      { kind: "apply-status", statusId: "heart-of-holy-flame", durationSeconds: { flat: 30 } },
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
            amount: { scaling: { attributeId: "dervish.mysticism", atZero: 5, atTwelve: 25 } },
          },
        ],
      },
    ],
  },
  {
    id: "dervish.balthazars-rage",
    name: "Balthazar's Rage",
    gwId: 1496,
    type: "enchantment",
    elite: false,
    flash: true,
    profession: "dervish",
    attributeId: "dervish.mysticism",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 0,
    rechargeSeconds: 10,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "All nearby foes are set on fire for 1...3 seconds. For 20 seconds
    // afterward, this enchantment does nothing" (#1421): 3 s, its rank-12
    // value. The status gives adrenaline when it ends.
    effects: [
      { kind: "apply-status", statusId: "balthazars-rage", durationSeconds: { flat: 20 } },
      {
        kind: "splash",
        hits: "foes",
        radius: AREA_NEARBY,
        maxTargets: undefined,
        effects: [
          {
            kind: "apply-status",
            statusId: "burning",
            durationSeconds: {
              scaling: { attributeId: "dervish.mysticism", atZero: 1, atTwelve: 2.6 },
            },
          },
        ],
      },
    ],
  },
  {
    id: "dervish.harriers-haste",
    name: "Harrier's Haste",
    gwId: 1768,
    type: "enchantment",
    elite: false,
    flash: true,
    profession: "dervish",
    attributeId: "dervish.wind-prayers",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 0,
    rechargeSeconds: 10,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "For 2...8 seconds, you move 25% faster and deal +3...12 more damage
    // against moving foes" (#1421): 7 s, its rank-12 value.
    effects: [
      {
        kind: "apply-status",
        statusId: "harriers-haste",
        durationSeconds: {
          scaling: { attributeId: "dervish.wind-prayers", atZero: 2, atTwelve: 6.8 },
        },
      },
    ],
  },
  {
    id: "dervish.avatar-of-melandru",
    name: "Avatar of Melandru",
    gwId: 1522,
    type: "form",
    elite: true,
    disabledAfterUseSeconds: 45,
    profession: "dervish",
    attributeId: "dervish.mysticism",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 2,
    rechargeSeconds: 20,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "Elite Form. For 10...90 seconds, you have +100 Health, +30 elemental
    // armor, and your attacks deal earth damage. ... This skill is disabled
    // for 45 seconds" (#1437, PvP): 74 s, its rank-12 value.
    effects: [
      {
        kind: "apply-status",
        statusId: "avatar-of-melandru",
        durationSeconds: {
          scaling: { attributeId: "dervish.mysticism", atZero: 10, atTwelve: 74 },
        },
      },
    ],
  },
  {
    id: "dervish.avatar-of-dwayna",
    name: "Avatar of Dwayna",
    gwId: 1519,
    type: "form",
    elite: true,
    disabledAfterUseSeconds: 45,
    profession: "dervish",
    attributeId: "dervish.mysticism",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 2,
    rechargeSeconds: 20,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "Elite Form. For 10...90 seconds, your attacks deal holy damage. ...
    // This skill is disabled for 45 seconds" (#1437, PvP): 74 s, its
    // rank-12 value.
    effects: [
      {
        kind: "apply-status",
        statusId: "avatar-of-dwayna",
        durationSeconds: {
          scaling: { attributeId: "dervish.mysticism", atZero: 10, atTwelve: 74 },
        },
      },
    ],
  },
  {
    id: "dervish.avatar-of-balthazar",
    name: "Avatar of Balthazar",
    gwId: 1518,
    type: "form",
    elite: true,
    disabledAfterUseSeconds: 45,
    profession: "dervish",
    attributeId: "dervish.mysticism",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 2,
    rechargeSeconds: 20,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "Elite Form. For 10...74...90 seconds, you gain +20 armor against
    // physical damage, you gain adrenaline 25% faster, your attacks deal holy
    // damage ... This skill is disabled for 45 seconds" (#1455): 74 s, its
    // rank-12 value.
    effects: [
      {
        kind: "apply-status",
        statusId: "avatar-of-balthazar",
        durationSeconds: {
          scaling: { attributeId: "dervish.mysticism", atZero: 10, atTwelve: 74 },
        },
      },
    ],
  },
  {
    id: "dervish.avatar-of-grenth",
    name: "Avatar of Grenth",
    gwId: 1520,
    type: "form",
    elite: true,
    disabledAfterUseSeconds: 45,
    profession: "dervish",
    attributeId: "dervish.mysticism",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 2,
    rechargeSeconds: 20,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "Elite Form. For 10...74...90 seconds, your scythe attacks deal dark
    // damage, and steal 0...10...12 Health. You are immune to Disease ...
    // This skill is disabled for 45 seconds" (#1455): 74 s, its rank-12
    // value.
    effects: [
      {
        kind: "apply-status",
        statusId: "avatar-of-grenth",
        durationSeconds: {
          scaling: { attributeId: "dervish.mysticism", atZero: 10, atTwelve: 74 },
        },
      },
    ],
  },
  {
    id: "dervish.avatar-of-lyssa",
    name: "Avatar of Lyssa",
    gwId: 1521,
    type: "form",
    elite: true,
    disabledAfterUseSeconds: 45,
    profession: "dervish",
    attributeId: "dervish.mysticism",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 2,
    rechargeSeconds: 20,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "Elite Form. For 10...74...90 seconds, your Dervish enchantments
    // recharge 50% faster and your attacks deal chaos damage ... This skill
    // is disabled for 45 seconds" (#1455): 74 s, its rank-12 value.
    effects: [
      {
        kind: "apply-status",
        statusId: "avatar-of-lyssa",
        durationSeconds: {
          scaling: { attributeId: "dervish.mysticism", atZero: 10, atTwelve: 74 },
        },
      },
    ],
  },
  // Dervish staples (#1551), at their rank-12 values.
  {
    id: "dervish.mystic-sandstorm",
    name: "Mystic Sandstorm",
    gwId: 1532,
    type: "spell",
    elite: false,
    profession: "dervish",
    attributeId: "dervish.earth-prayers",
    cost: { kind: "adrenaline", amount: 5 },
    activationSeconds: 1,
    rechargeSeconds: 8,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "Create a Sandstorm at your location that lasts 3 seconds. Each
    // second, foes nearby this location take 10...40 earth damage.
    // Attacking foes take an additional 10...20 damage. If you are
    // enchanted when you cast this spell, it lasts twice as long": 34 and
    // 18, read at cast.
    effects: [
      {
        kind: "if",
        condition: { kind: "caster-lacks", category: "enchantment" },
        effects: [sandstorm(3)],
      },
      {
        kind: "if",
        condition: { kind: "caster-has", category: "enchantment" },
        effects: [sandstorm(6)],
      },
    ],
  },
  {
    id: "dervish.grenths-grasp",
    name: "Grenth's Grasp",
    gwId: 1756,
    type: "enchantment",
    elite: true,
    flash: true,
    profession: "dervish",
    attributeId: "dervish.wind-prayers",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0,
    rechargeSeconds: 10,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "For 20 seconds, your attack skills also Cripple that foe for
    // 1...11 seconds and you transfer 1...3 conditions from yourself to
    // that foe": the status carries both.
    effects: [{ kind: "apply-status", statusId: "grenths-grasp", durationSeconds: { flat: 20 } }],
  },
  {
    id: "dervish.rending-aura",
    name: "Rending Aura",
    gwId: 1765,
    type: "enchantment",
    elite: false,
    flash: true,
    profession: "dervish",
    attributeId: "dervish.wind-prayers",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 0,
    rechargeSeconds: 10,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "When you cast this enchantment, all nearby foes take 10...40 cold
    // damage. For 30 seconds, your attack skills remove enchantments from
    // knocked-down foes": 34. The status strips, and cracks armor as it ends.
    effects: [
      {
        kind: "splash",
        hits: "foes",
        radius: AREA_NEARBY,
        maxTargets: undefined,
        effects: [
          {
            kind: "damage",
            amount: { scaling: { attributeId: "dervish.wind-prayers", atZero: 10, atTwelve: 34 } },
            type: "cold",
            armorPenetration: 0,
          },
        ],
      },
      { kind: "apply-status", statusId: "rending-aura", durationSeconds: { flat: 30 } },
    ],
  },
  {
    id: "dervish.reapers-sweep",
    name: "Reaper's Sweep",
    gwId: 1767,
    type: "attack",
    elite: true,
    profession: "dervish",
    attributeId: "dervish.scythe-mastery",
    cost: { kind: "adrenaline", amount: 7 },
    activationSeconds: 0,
    rechargeSeconds: 0,
    range: RANGE_MELEE,
    target: "single-enemy",
    attack: scytheAttack(undefined, []),
    // "If this attack hits, you Cripple your target for 3...15 seconds. You
    // lose 1 Dervish enchantment. If an enchantment was removed, this
    // attack knocks down for 2...3 seconds": 13 s and 3 s.
    effects: [
      {
        kind: "apply-status",
        statusId: "crippled",
        durationSeconds: {
          scaling: { attributeId: "dervish.scythe-mastery", atZero: 3, atTwelve: 12.6 },
        },
      },
      LOSE_DERVISH_ENCHANTMENT,
      {
        kind: "if",
        condition: { kind: "removed", category: "enchantment", from: "caster" },
        effects: [{ kind: "knockdown", durationSeconds: 3 }],
      },
    ],
  },
  {
    // The PvP split's text (gwId 3266): no bonus damage, and it spends the
    // enchantment hit or miss.
    id: "dervish.pious-assault",
    name: "Pious Assault",
    gwId: 1490,
    type: "attack",
    elite: false,
    profession: "dervish",
    attributeId: "dervish.scythe-mastery",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0,
    rechargeSeconds: 12,
    range: RANGE_MELEE,
    target: "single-enemy",
    attack: { ...scytheAttack(undefined, PIOUS_ASSAULT), weapon: "melee" },
    // "You remove 1 Dervish enchantment. If a Dervish enchantment was
    // removed, this skill recharges 75% faster and adjacent foes take
    // 15...40 damage": 35, round the target.
    effects: PIOUS_ASSAULT,
  },
  {
    id: "dervish.chilling-victory",
    name: "Chilling Victory",
    gwId: 1539,
    type: "attack",
    elite: false,
    profession: "dervish",
    attributeId: "dervish.scythe-mastery",
    cost: { kind: "adrenaline", amount: 6 },
    activationSeconds: 0,
    rechargeSeconds: 0,
    range: RANGE_MELEE,
    target: "single-enemy",
    attack: scytheAttack(
      { scaling: { attributeId: "dervish.scythe-mastery", atZero: 3, atTwelve: 12.6 } },
      [],
    ),
    // "If it hits, this attack strikes for +3...15 damage. For each foe hit
    // who has less Health than you, that foe and all adjacent foes are
    // struck for 10...30 cold damage": 13 and 26. Read after the blow, as
    // Victorious Sweep's.
    effects: [
      {
        kind: "if",
        condition: { kind: "target-less-health" },
        effects: [
          CHILLING_VICTORY_DAMAGE,
          {
            kind: "splash",
            hits: "foes",
            radius: AREA_ADJACENT,
            maxTargets: undefined,
            effects: [CHILLING_VICTORY_DAMAGE],
          },
        ],
      },
    ],
  },
  {
    id: "dervish.wearying-strike",
    name: "Wearying Strike",
    gwId: 1537,
    type: "attack",
    elite: false,
    profession: "dervish",
    attributeId: "dervish.scythe-mastery",
    cost: { kind: "adrenaline", amount: 6 },
    activationSeconds: 0,
    rechargeSeconds: 0,
    range: RANGE_MELEE,
    target: "single-enemy",
    attack: scytheAttack(undefined, WEARYING_STRIKE_EITHER_WAY),
    // "You remove 1 Dervish enchantment. If an enchantment was removed, you
    // inflict a Deep Wound for 3...10 seconds. You suffer from Weakness for
    // 10 seconds if an enchantment is not removed": 9 s. The removal and
    // the Weakness, hit or miss; the Deep Wound needs the hit.
    effects: [
      ...WEARYING_STRIKE_EITHER_WAY,
      {
        kind: "if",
        condition: { kind: "removed", category: "enchantment", from: "caster" },
        effects: [
          {
            kind: "apply-status",
            statusId: "deep-wound",
            durationSeconds: {
              scaling: { attributeId: "dervish.scythe-mastery", atZero: 3, atTwelve: 8.6 },
            },
          },
        ],
      },
    ],
  },
  {
    id: "dervish.banishing-strike",
    name: "Banishing Strike",
    gwId: 1483,
    type: "attack",
    elite: false,
    profession: "dervish",
    attributeId: "dervish.mysticism",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0,
    rechargeSeconds: 3,
    range: RANGE_MELEE,
    target: "single-enemy",
    // "If it hits, this attack deals 10...60 holy damage. It deals double
    // damage to summoned creatures" (PvP): 50 holy in place of the
    // scythe's own, and 50 more on a summoned creature.
    attack: {
      weapon: "scythe",
      weaponDamage: 0,
      bonusDamage: { scaling: { attributeId: "dervish.mysticism", atZero: 10, atTwelve: 50 } },
      conditionalBonus: {
        condition: { kind: "target-is-summoned" },
        amount: { scaling: { attributeId: "dervish.mysticism", atZero: 10, atTwelve: 50 } },
      },
      strikes: 1,
      unblockable: false,
      chain: undefined,
      criticalWhen: undefined,
      damageType: "holy",
      armorPenetration: 0,
      flightSpeed: undefined,
      onCritical: [],
      onFailedToHit: [],
      onBlocked: [],
    },
    effects: [],
  },
  // Dervish staples 2 (#1604).
  {
    // The PvP split's text (gwId 3265): the enchantment goes hit or miss.
    id: "dervish.irresistible-sweep",
    name: "Irresistible Sweep",
    gwId: 1489,
    type: "attack",
    elite: false,
    profession: "dervish",
    attributeId: "dervish.scythe-mastery",
    cost: { kind: "adrenaline", amount: 5 },
    activationSeconds: 0,
    rechargeSeconds: 0,
    range: RANGE_MELEE,
    target: "single-enemy",
    // "Deal +3...15 damage and lose 1 Dervish enchantment. If you lose an
    // enchantment in this way, Irresistible Sweep cannot be blocked and
    // removes a stance": +13. The block is rolled before the loss, so the
    // enchantment it will take decides it; a hit strips the stance.
    attack: {
      ...scytheAttack(
        { scaling: { attributeId: "dervish.scythe-mastery", atZero: 3, atTwelve: 12.6 } },
        [LOSE_DERVISH_ENCHANTMENT],
      ),
      unblockable: { kind: "caster-has", category: "enchantment", profession: "dervish" },
    },
    effects: [
      LOSE_DERVISH_ENCHANTMENT,
      {
        kind: "if",
        condition: { kind: "removed", category: "enchantment", from: "caster" },
        effects: [{ kind: "remove-status", category: "stance", count: 1 }],
      },
    ],
  },
  {
    id: "dervish.crippling-sweep",
    name: "Crippling Sweep",
    gwId: 1535,
    type: "attack",
    elite: false,
    profession: "dervish",
    attributeId: "dervish.scythe-mastery",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0,
    rechargeSeconds: 6,
    range: RANGE_MELEE,
    target: "single-enemy",
    // "If this attack hits a foe, that foe is Crippled for 3...12 seconds.
    // This skill deals +3...15 extra damage if that foe is moving": 10 s
    // and +13.
    attack: {
      ...scytheAttack(undefined, []),
      conditionalBonus: {
        condition: { kind: "target-moving" },
        amount: { scaling: { attributeId: "dervish.scythe-mastery", atZero: 3, atTwelve: 12.6 } },
      },
    },
    effects: [
      {
        kind: "apply-status",
        statusId: "crippled",
        durationSeconds: {
          scaling: { attributeId: "dervish.scythe-mastery", atZero: 3, atTwelve: 10.2 },
        },
      },
    ],
  },
  {
    id: "dervish.rending-sweep",
    name: "Rending Sweep",
    gwId: 1753,
    type: "attack",
    elite: false,
    profession: "dervish",
    attributeId: "dervish.scythe-mastery",
    cost: { kind: "adrenaline", amount: 6 },
    activationSeconds: 0,
    rechargeSeconds: 0,
    range: RANGE_MELEE,
    target: "single-enemy",
    attack: scytheAttack(
      { scaling: { attributeId: "dervish.scythe-mastery", atZero: 5, atTwelve: 17 } },
      [],
    ),
    // "You deal +5...20 damage and lose 1 Dervish enchantment. If an
    // enchantment was lost, you remove an enchantment from each foe you
    // hit": +17. The loss is once a use; every foe the cleave hits is
    // stripped.
    effects: [
      LOSE_DERVISH_ENCHANTMENT,
      {
        kind: "if",
        condition: { kind: "removed", category: "enchantment", from: "caster" },
        effects: [{ kind: "remove-status", category: "enchantment", count: 1 }],
      },
    ],
  },
  {
    id: "dervish.pious-fury",
    name: "Pious Fury",
    gwId: 2146,
    type: "stance",
    elite: false,
    profession: "dervish",
    attributeId: "dervish.mysticism",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0,
    rechargeSeconds: 15,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "Remove 1 Dervish enchantment. For 1...5 seconds, you attack 25%
    // faster. If an enchantment was removed, this stance lasts twice as
    // long": 4 s, or 8. Both read the enchantments before the loss.
    effects: [
      {
        kind: "if",
        condition: { kind: "caster-lacks", category: "enchantment", profession: "dervish" },
        effects: [{ kind: "apply-status", statusId: "pious-fury", durationSeconds: { flat: 4 } }],
      },
      {
        kind: "if",
        condition: { kind: "caster-has", category: "enchantment", profession: "dervish" },
        effects: [{ kind: "apply-status", statusId: "pious-fury", durationSeconds: { flat: 8 } }],
      },
      LOSE_DERVISH_ENCHANTMENT,
    ],
  },
  {
    id: "dervish.zealous-renewal",
    name: "Zealous Renewal",
    gwId: 1763,
    type: "enchantment",
    elite: false,
    flash: true,
    profession: "dervish",
    attributeId: "dervish.mysticism",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0,
    rechargeSeconds: 10,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "All nearby foes take 5...30 holy damage. For 5...25 seconds, you
    // have -1 Energy regeneration and gain 1 Energy whenever you hit a
    // foe": 25 and 21 s, the rank-12 values. The status has the rest.
    effects: [
      {
        kind: "apply-status",
        statusId: "zealous-renewal",
        durationSeconds: { scaling: { attributeId: "dervish.mysticism", atZero: 5, atTwelve: 21 } },
      },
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
            amount: { scaling: { attributeId: "dervish.mysticism", atZero: 5, atTwelve: 25 } },
          },
        ],
      },
    ],
  },
  {
    id: "dervish.mirage-cloak",
    name: "Mirage Cloak",
    gwId: 1500,
    type: "enchantment",
    elite: false,
    flash: true,
    profession: "dervish",
    attributeId: "dervish.earth-prayers",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 0,
    rechargeSeconds: 15,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "For 1...7 seconds, you have a 30...60% chance to block incoming
    // attacks. When you cast this enchantment, all nearby foes are struck
    // for 10...40 earth damage": 6 s and 34, the rank-12 values.
    effects: [
      { kind: "apply-status", statusId: "mirage-cloak", durationSeconds: { flat: 6 } },
      {
        kind: "splash",
        hits: "foes",
        radius: AREA_NEARBY,
        maxTargets: undefined,
        effects: [
          {
            kind: "damage",
            type: "earth",
            armorPenetration: 0,
            amount: { scaling: { attributeId: "dervish.earth-prayers", atZero: 10, atTwelve: 34 } },
          },
        ],
      },
    ],
  },
  {
    id: "dervish.vital-boon",
    name: "Vital Boon",
    gwId: 1506,
    type: "enchantment",
    elite: false,
    profession: "dervish",
    attributeId: "dervish.earth-prayers",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 1,
    rechargeSeconds: 8,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "For 20 seconds, you have +40...100 maximum Health. When this
    // enchantment ends, you are healed for 75...200 Health": the status.
    effects: [{ kind: "apply-status", statusId: "vital-boon", durationSeconds: { flat: 20 } }],
  },
  {
    id: "dervish.guiding-hands",
    name: "Guiding Hands",
    gwId: 1513,
    type: "enchantment",
    elite: false,
    profession: "dervish",
    attributeId: "dervish.wind-prayers",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 0.25,
    rechargeSeconds: 15,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "For 20 seconds, your next 0...3 attacks cannot be blocked. When
    // activated, this skill removes the Blindness condition": 2 attacks,
    // its rank-12 value, on the status.
    effects: [
      { kind: "remove-status", category: "condition", count: 1, statusId: "blind" },
      { kind: "apply-status", statusId: "guiding-hands", durationSeconds: { flat: 20 } },
    ],
  },
  {
    id: "dervish.reap-impurities",
    name: "Reap Impurities",
    gwId: 1486,
    type: "attack",
    elite: false,
    profession: "dervish",
    attributeId: "dervish.scythe-mastery",
    cost: { kind: "adrenaline", amount: 5 },
    activationSeconds: 0,
    rechargeSeconds: 0,
    range: RANGE_MELEE,
    target: "single-enemy",
    attack: {
      ...scytheAttack(
        { scaling: { attributeId: "dervish.scythe-mastery", atZero: 3, atTwelve: 12.6 } },
        [],
      ),
      weapon: "melee",
    },
    // "If this attack hits, you deal +3...13...15 damage. Each foe you hit
    // loses 1 condition. For each foe who loses a condition, all foes
    // adjacent to that target foe take 10...34...40 holy damage": 13 and
    // 34, the rank-12 values.
    effects: [
      { kind: "remove-status", category: "condition", count: 1 },
      {
        kind: "if",
        condition: { kind: "removed", category: "condition" },
        effects: [
          {
            kind: "splash",
            hits: "foes",
            radius: AREA_ADJACENT,
            maxTargets: undefined,
            effects: [
              {
                kind: "damage",
                type: "holy",
                armorPenetration: 0,
                amount: {
                  scaling: { attributeId: "dervish.scythe-mastery", atZero: 10, atTwelve: 34 },
                },
              },
            ],
          },
        ],
      },
    ],
  },
  {
    id: "dervish.aura-slicer",
    name: "Aura Slicer",
    gwId: 2070,
    type: "attack",
    elite: false,
    profession: "dervish",
    attributeId: "dervish.mysticism",
    cost: { kind: "adrenaline", amount: 5 },
    activationSeconds: 0,
    rechargeSeconds: 0,
    range: RANGE_MELEE,
    target: "single-enemy",
    attack: { ...scytheAttack(undefined, []), weapon: "melee" },
    // PvP: "If this attack hits, you inflict Bleeding for 5...13...15
    // seconds. If you are enchanted, you also inflict Cracked Armor for
    // 1...8...10 second[s]": 13 and 8 s, the rank-12 values.
    effects: [
      {
        kind: "apply-status",
        statusId: "bleeding",
        durationSeconds: { scaling: { attributeId: "dervish.mysticism", atZero: 5, atTwelve: 13 } },
      },
      {
        kind: "if",
        condition: { kind: "caster-has", category: "enchantment" },
        effects: [
          {
            kind: "apply-status",
            statusId: "cracked-armor",
            durationSeconds: {
              scaling: { attributeId: "dervish.mysticism", atZero: 1, atTwelve: 8.2 },
            },
          },
        ],
      },
    ],
  },
  {
    id: "dervish.crippling-victory",
    name: "Crippling Victory",
    gwId: 2147,
    type: "attack",
    elite: false,
    profession: "dervish",
    attributeId: "dervish.scythe-mastery",
    cost: { kind: "adrenaline", amount: 6 },
    activationSeconds: 0,
    rechargeSeconds: 0,
    range: RANGE_MELEE,
    target: "single-enemy",
    attack: scytheAttack(undefined, []),
    // "If this attack hits a foe, that foe is Crippled for 3...7...8
    // seconds. If you have more Health than target foe, all adjacent foes
    // take 10...26...30 earth damage": 7 s and 26. Read after the blow, as
    // Chilling Victory's; the foe struck is spared.
    effects: [
      {
        kind: "apply-status",
        statusId: "crippled",
        durationSeconds: {
          scaling: { attributeId: "dervish.scythe-mastery", atZero: 3, atTwelve: 7 },
        },
      },
      {
        kind: "if",
        condition: { kind: "target-less-health" },
        effects: [
          {
            kind: "splash",
            hits: "foes",
            radius: AREA_ADJACENT,
            maxTargets: undefined,
            effects: [
              {
                kind: "damage",
                type: "earth",
                armorPenetration: 0,
                amount: {
                  scaling: { attributeId: "dervish.scythe-mastery", atZero: 10, atTwelve: 26 },
                },
              },
            ],
          },
        ],
      },
    ],
  },
  {
    id: "dervish.lyssas-assault",
    name: "Lyssa's Assault",
    gwId: 1538,
    type: "attack",
    elite: false,
    profession: "dervish",
    attributeId: "dervish.scythe-mastery",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0.5,
    rechargeSeconds: 15,
    range: RANGE_MELEE,
    target: "single-enemy",
    attack: { ...scytheAttack(undefined, []), weaponDamage: 0.5 },
    // "This attack interrupts an action if it hits. If you are enchanted,
    // any skill you interrupt is disabled for additional 1...8...10
    // second[s]. This attack does 50% normal damage": 8 s at rank 12.
    effects: [
      { kind: "interrupt" },
      {
        kind: "if",
        condition: { kind: "caster-has", category: "enchantment" },
        effects: [
          {
            kind: "disable-skill",
            which: "interrupted",
            seconds: {
              scaling: { attributeId: "dervish.scythe-mastery", atZero: 1, atTwelve: 8.2 },
            },
          },
        ],
      },
    ],
  },
  {
    id: "dervish.rending-touch",
    name: "Rending Touch",
    gwId: 1534,
    type: "spell",
    elite: false,
    profession: "dervish",
    attributeId: "dervish.mysticism",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0.75,
    rechargeSeconds: 12,
    range: RANGE_MELEE,
    target: "single-enemy",
    attack: undefined,
    // "Deals 15...55...65 cold damage to target foe. You lose one Dervish
    // enchantment. If an enchantment was removed, target foe loses 1
    // enchantment and you gain 2 strikes of adrenaline" (#4264). A touch, as
    // Vile Touch's.
    effects: [
      {
        kind: "damage",
        type: "cold",
        armorPenetration: 0,
        amount: { scaling: { attributeId: "dervish.mysticism", atZero: 15, atTwelve: 55 } },
      },
      LOSE_DERVISH_ENCHANTMENT,
      {
        kind: "if",
        condition: { kind: "removed", category: "enchantment", from: "caster" },
        effects: [
          { kind: "remove-status", category: "enchantment", count: 1 },
          { kind: "adrenaline-gain", strikes: { flat: 2 } },
        ],
      },
    ],
  },
  {
    id: "dervish.winds-of-disenchantment",
    name: "Winds of Disenchantment",
    gwId: 1533,
    type: "spell",
    elite: false,
    profession: "dervish",
    attributeId: "dervish.wind-prayers",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0.75,
    rechargeSeconds: 15,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "Lose 1 Dervish enchantment. If a Dervish enchantment was removed in
    // this way, all nearby foes lose 1 enchantment and take 20...68...80
    // cold damage": 68 at rank 12.
    effects: [
      LOSE_DERVISH_ENCHANTMENT,
      {
        kind: "if",
        condition: { kind: "removed", category: "enchantment", from: "caster" },
        effects: [
          {
            kind: "splash",
            hits: "foes",
            radius: AREA_NEARBY,
            maxTargets: undefined,
            effects: [
              { kind: "remove-status", category: "enchantment", count: 1 },
              {
                kind: "damage",
                type: "cold",
                armorPenetration: 0,
                amount: {
                  scaling: { attributeId: "dervish.wind-prayers", atZero: 20, atTwelve: 68 },
                },
              },
            ],
          },
        ],
      },
    ],
  },
  {
    id: "dervish.signet-of-pious-restraint",
    name: "Signet of Pious Restraint",
    gwId: 2014,
    type: "signet",
    elite: false,
    profession: "dervish",
    attributeId: "dervish.wind-prayers",
    cost: undefined,
    activationSeconds: 1,
    rechargeSeconds: 16,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // PvP: "Lose 1 Dervish enchantment and Cripple target foe 5...13...15
    // seconds. If an enchantment was removed, this skill recharges 50%
    // faster": 13 s at rank 12. A signet costs nothing.
    effects: [
      LOSE_DERVISH_ENCHANTMENT,
      {
        kind: "apply-status",
        statusId: "crippled",
        durationSeconds: {
          scaling: { attributeId: "dervish.wind-prayers", atZero: 5, atTwelve: 13 },
        },
      },
      {
        kind: "if",
        condition: { kind: "removed", category: "enchantment", from: "caster" },
        effects: [{ kind: "recharge-faster", fraction: 0.5 }],
      },
    ],
  },
  {
    id: "dervish.onslaught",
    name: "Onslaught",
    gwId: 1754,
    type: "enchantment",
    elite: true,
    flash: true,
    profession: "dervish",
    attributeId: "dervish.wind-prayers",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 0,
    rechargeSeconds: 10,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // PvP: "For 2...7...8 seconds, you attack and gain adrenaline 25%
    // faster": 7 s at rank 12. No movement bonus in PvP.
    effects: [{ kind: "apply-status", statusId: "onslaught", durationSeconds: { flat: 7 } }],
  },
  {
    id: "dervish.zealous-vow",
    name: "Zealous Vow",
    gwId: 1761,
    type: "enchantment",
    elite: true,
    profession: "dervish",
    attributeId: "dervish.wind-prayers",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0.25,
    rechargeSeconds: 12,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "For 20 seconds, you have -3 Energy regeneration, and you gain
    // 1...5...6 Energy every time you hit with an attack": the status.
    effects: [{ kind: "apply-status", statusId: "zealous-vow", durationSeconds: { flat: 20 } }],
  },
  {
    id: "dervish.featherfoot-grace",
    name: "Featherfoot Grace",
    gwId: 1766,
    type: "enchantment",
    elite: false,
    profession: "dervish",
    attributeId: "dervish.wind-prayers",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 0.25,
    rechargeSeconds: 15,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "For 5...17...20 seconds, you move 25% faster, and conditions expire
    // 50% faster": 17 s at rank 12.
    effects: [
      {
        kind: "apply-status",
        statusId: "featherfoot-grace",
        durationSeconds: {
          scaling: { attributeId: "dervish.wind-prayers", atZero: 5, atTwelve: 17 },
        },
      },
    ],
  },
  {
    id: "dervish.whirling-charge",
    name: "Whirling Charge",
    gwId: 1544,
    type: "enchantment",
    elite: false,
    flash: true,
    profession: "dervish",
    attributeId: "dervish.wind-prayers",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0,
    rechargeSeconds: 10,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // PvP: "For 1...6 seconds, you move 33% faster than normal. The next
    // time you strike a foe, all other nearby foes take 10...50 cold
    // damage and this enchantment ends": 5 s and 42, the rank-12 values.
    effects: [
      {
        kind: "apply-status",
        statusId: "whirling-charge",
        durationSeconds: {
          scaling: { attributeId: "dervish.wind-prayers", atZero: 1, atTwelve: 5 },
        },
      },
    ],
  },

  /* ---------------------------------------------------------------------- */
  /* The not condition (#1670), at rank 12                                  */
  /* ---------------------------------------------------------------------- */
  {
    id: "dervish.test-of-faith",
    name: "Test of Faith",
    gwId: 1545,
    type: "spell",
    elite: false,
    profession: "dervish",
    attributeId: "dervish.wind-prayers",
    cost: { kind: "adrenaline", amount: 5 },
    activationSeconds: 0.5,
    rechargeSeconds: 5,
    // A touch spell, as Vile Touch.
    range: RANGE_MELEE,
    target: "single-enemy",
    attack: undefined,
    // "Deals 15...63...75 cold damage and takes 1 enchantment from target
    // foe. If that foe was not enchanted, that foe is Dazed for 2...5...6
    // seconds." The `if` reads the foe as it stood before the spell, so
    // the enchantment it takes does not count.
    effects: [
      {
        kind: "damage",
        amount: { scaling: { attributeId: "dervish.wind-prayers", atZero: 15, atTwelve: 63 } },
        type: "cold",
        armorPenetration: 0,
      },
      {
        kind: "if",
        condition: { kind: "not", condition: { kind: "target-has", category: "enchantment" } },
        effects: [
          {
            kind: "apply-status",
            statusId: "dazed",
            durationSeconds: {
              scaling: { attributeId: "dervish.wind-prayers", atZero: 2, atTwelve: 5.2 },
            },
          },
        ],
      },
      { kind: "remove-status", category: "enchantment", count: 1 },
    ],
  },
  {
    id: "dervish.watchful-intervention",
    name: "Watchful Intervention",
    gwId: 1504,
    type: "enchantment",
    elite: false,
    profession: "dervish",
    attributeId: "dervish.mysticism",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 1,
    rechargeSeconds: 15,
    range: RANGE_SPELL,
    target: "single-ally",
    attack: undefined,
    // "For 60 seconds, the next time damage drops target ally's Health
    // below 25%, that ally is healed for 50...200 Health" (#1789).
    effects: [
      { kind: "apply-status", statusId: "watchful-intervention", durationSeconds: { flat: 60 } },
    ],
  },
  {
    id: "dervish.faithful-intervention",
    name: "Faithful Intervention",
    gwId: 1509,
    type: "enchantment",
    elite: false,
    profession: "dervish",
    attributeId: "dervish.mysticism",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 2,
    rechargeSeconds: 20,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // No duration in GW1 (#1789): it lasts until damage below half, a strip
    // or death ends it, and any end heals.
    effects: [
      {
        kind: "apply-status",
        statusId: "faithful-intervention",
        durationSeconds: { flat: Number.POSITIVE_INFINITY },
      },
    ],
  },

  /* ---------------------------------------------------------------------- */
  /* 'N for each X' (#1760)                                                 */
  /* ---------------------------------------------------------------------- */

  {
    id: "dervish.arcane-zeal",
    name: "Arcane Zeal",
    gwId: 1502,
    type: "enchantment",
    elite: true,
    profession: "dervish",
    attributeId: "dervish.mysticism",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 1,
    rechargeSeconds: 5,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "For 10 seconds, whenever you cast a spell, you gain 2 Energy for each
    // enchantment on you (maximum 2...7 Energy)". The status gains.
    effects: [{ kind: "apply-status", statusId: "arcane-zeal", durationSeconds: { flat: 10 } }],
  },
  {
    id: "dervish.mystic-vigor",
    name: "Mystic Vigor",
    gwId: 1503,
    type: "enchantment",
    elite: false,
    profession: "dervish",
    attributeId: "dervish.mysticism",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0.25,
    rechargeSeconds: 15,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "For 20 seconds, every time you successfully hit with an attack, you
    // gain 3...15 Health for each enchantment on you (maximum 25 Health)".
    // The status heals.
    effects: [{ kind: "apply-status", statusId: "mystic-vigor", durationSeconds: { flat: 20 } }],
  },
  {
    id: "dervish.extend-enchantments",
    name: "Extend Enchantments",
    gwId: 1508,
    type: "skill",
    elite: false,
    profession: "dervish",
    attributeId: "dervish.mysticism",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0,
    rechargeSeconds: 10,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "For 10 seconds, your next Dervish enchantment lasts 10...122...150%
    // longer" (#1761).
    effects: [
      { kind: "apply-status", statusId: "extend-enchantments", durationSeconds: { flat: 10 } },
    ],
  },
  // Not enchanted (#1916).
  {
    id: "dervish.natural-healing",
    name: "Natural Healing",
    gwId: 1525,
    type: "spell",
    elite: false,
    profession: "dervish",
    attributeId: "dervish.wind-prayers",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 1,
    rechargeSeconds: 6,
    // "If you are not enchanted, this spell activates 50% faster."
    activationWhile: {
      condition: { kind: "caster-lacks", category: "enchantment" },
      multiplier: 0.5,
    },
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "You are healed for 50...146...170 Health."
    effects: [
      {
        kind: "heal",
        received: "heal",
        amount: { scaling: { attributeId: "dervish.wind-prayers", atZero: 50, atTwelve: 146 } },
      },
    ],
  },
  // Dervish staples (#2207).
  {
    id: "dervish.mystic-healing",
    name: "Mystic Healing",
    gwId: 1527,
    type: "spell",
    elite: false,
    profession: "dervish",
    attributeId: "dervish.wind-prayers",
    cost: { kind: "energy", amount: 5 },
    // The PvP split (3272): 10 s.
    activationSeconds: 1,
    rechargeSeconds: 10,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "You are healed for 5...65 Health. Also heals all enchanted party
    // members for 5...65 Health": 53 at rank 12, however far.
    effects: [
      {
        kind: "heal",
        received: "heal",
        amount: { scaling: { attributeId: "dervish.wind-prayers", atZero: 5, atTwelve: 53 } },
      },
      {
        kind: "splash",
        hits: "party",
        radius: Number.POSITIVE_INFINITY,
        maxTargets: undefined,
        onlyBearing: "enchantment",
        effects: [
          {
            kind: "heal",
            received: "heal",
            amount: { scaling: { attributeId: "dervish.wind-prayers", atZero: 5, atTwelve: 53 } },
          },
        ],
      },
    ],
  },
  {
    id: "dervish.imbue-health",
    name: "Imbue Health",
    gwId: 1526,
    type: "spell",
    elite: false,
    profession: "dervish",
    attributeId: "dervish.mysticism",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 0.25,
    rechargeSeconds: 10,
    range: RANGE_SPELL,
    target: "single-other-ally",
    attack: undefined,
    // "Target other ally is healed for 5...50% of your current Health
    // (maximum 300 Health)": 41% at rank 12.
    effects: [
      {
        kind: "heal",
        received: "heal",
        amount: { scaling: { attributeId: "dervish.mysticism", atZero: 5, atTwelve: 41 } },
        ofCasterHealth: { max: 300 },
      },
    ],
  },
  {
    id: "dervish.intimidating-aura",
    name: "Intimidating Aura",
    gwId: 1531,
    type: "enchantment",
    elite: false,
    profession: "dervish",
    attributeId: "dervish.mysticism",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 0.75,
    rechargeSeconds: 20,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "For 60 seconds, you have +40...100 max Health and take 1...10 less
    // damage from foes with less Health than you". Both are the status's.
    effects: [
      { kind: "apply-status", statusId: "intimidating-aura", durationSeconds: { flat: 60 } },
    ],
  },
  {
    id: "dervish.eremites-zeal",
    name: "Eremite's Zeal",
    gwId: 1524,
    type: "enchantment",
    elite: false,
    profession: "dervish",
    attributeId: "dervish.mysticism",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0.25,
    rechargeSeconds: 15,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "You gain 1...3 Energy for each foe within earshot, maximum 8 Energy.
    // For 10 seconds afterward, this enchantment does nothing. When this
    // enchantment ends, you gain 1...3 Energy for each foe within earshot":
    // the second payout is the status's.
    effects: [
      {
        kind: "energy-gain",
        amount: { flat: 0 },
        per: {
          count: { kind: "foes-within", radius: AREA_EARSHOT },
          amount: { scaling: { attributeId: "dervish.mysticism", atZero: 1, atTwelve: 2.6 } },
          max: { flat: 8 },
        },
      },
      { kind: "apply-status", statusId: "eremites-zeal", durationSeconds: { flat: 10 } },
    ],
  },
  {
    id: "dervish.vow-of-silence",
    name: "Vow of Silence",
    gwId: 1517,
    type: "enchantment",
    elite: true,
    profession: "dervish",
    attributeId: "dervish.mysticism",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0.25,
    rechargeSeconds: 10,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "For 5...10 seconds, you cannot be the target of spells, and you
    // cannot cast spells": 9 s at rank 12.
    effects: [
      {
        kind: "apply-status",
        statusId: "vow-of-silence",
        durationSeconds: { scaling: { attributeId: "dervish.mysticism", atZero: 5, atTwelve: 9 } },
      },
    ],
  },
  {
    id: "dervish.conviction",
    name: "Conviction",
    gwId: 1540,
    type: "enchantment",
    elite: false,
    flash: true,
    profession: "dervish",
    attributeId: "dervish.earth-prayers",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0,
    rechargeSeconds: 10,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "For 10 seconds, you gain +10 armor if you have a condition and gain
    // 1...3 Health regen for each condition you are suffering from. When
    // this enchantment ends, you are cured of 1...2 conditions" (#2217).
    effects: [{ kind: "apply-status", statusId: "conviction", durationSeconds: { flat: 10 } }],
  },
  {
    id: "dervish.grenths-aura",
    name: "Grenth's Aura",
    gwId: 2013,
    type: "enchantment",
    elite: false,
    flash: true,
    profession: "dervish",
    attributeId: "dervish.wind-prayers",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 0,
    rechargeSeconds: 10,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "For 20 seconds, you deal 5...25 less damage and steal 5...25 Health
    // whenever you hit with a scythe attack. When you cast this
    // enchantment you steal 5...25 Health from all adjacent foes."
    effects: [
      { kind: "apply-status", statusId: "grenths-aura", durationSeconds: { flat: 20 } },
      {
        kind: "splash",
        hits: "foes",
        radius: AREA_ADJACENT,
        maxTargets: undefined,
        effects: [
          {
            kind: "life-steal",
            amount: { scaling: { attributeId: "dervish.wind-prayers", atZero: 5, atTwelve: 21 } },
          },
        ],
      },
    ],
  },
  /* ---------------------------------------------------------------------- */
  /* Staples (#2278), at their rank-12 values                               */
  /* ---------------------------------------------------------------------- */
  {
    id: "dervish.dwaynas-touch",
    name: "Dwayna's Touch",
    gwId: 1528,
    type: "spell",
    elite: false,
    profession: "dervish",
    attributeId: "dervish.wind-prayers",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0.75,
    rechargeSeconds: 5,
    // "Target touched ally."
    touch: true,
    range: RANGE_MELEE,
    target: "single-ally",
    attack: undefined,
    // "...is healed for 60 Health for each enchantment on you (maximum
    // 60...240)": none on you, none.
    effects: [
      {
        kind: "heal",
        received: "heal",
        amount: { flat: 0 },
        per: {
          count: { kind: "statuses", on: "caster", categories: ["enchantment"] },
          amount: { flat: 60 },
          max: { scaling: { attributeId: "dervish.wind-prayers", atZero: 60, atTwelve: 204 } },
        },
      },
    ],
  },
  // Staples (#2368).
  {
    id: "dervish.mystic-corruption",
    name: "Mystic Corruption",
    // The PvP split (3467); the base record is 1755.
    gwId: 1755,
    type: "enchantment",
    elite: false,
    flash: true,
    profession: "dervish",
    attributeId: "dervish.mysticism",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0,
    rechargeSeconds: 10,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "All adjacent foes suffer from Disease for 2...6 seconds. For 20
    // seconds, nothing happens. Disease duration is doubled if you are
    // enchanted when you activate this skill. When this enchantment ends,
    // all party members in earshot are cured of Disease" (PvP): 5 s at
    // rank 12, 10 enchanted. The Disease lands before the enchantment,
    // so it is not counted.
    effects: [
      {
        kind: "if",
        condition: { kind: "caster-has", category: "enchantment" },
        effects: [
          {
            kind: "splash",
            hits: "foes",
            radius: AREA_ADJACENT,
            maxTargets: undefined,
            effects: [
              {
                kind: "apply-status",
                statusId: "disease",
                durationSeconds: {
                  scaling: { attributeId: "dervish.mysticism", atZero: 4, atTwelve: 10.4 },
                },
              },
            ],
          },
        ],
      },
      {
        kind: "if",
        condition: { kind: "caster-lacks", category: "enchantment" },
        effects: [
          {
            kind: "splash",
            hits: "foes",
            radius: AREA_ADJACENT,
            maxTargets: undefined,
            effects: [
              {
                kind: "apply-status",
                statusId: "disease",
                durationSeconds: {
                  scaling: { attributeId: "dervish.mysticism", atZero: 2, atTwelve: 5.2 },
                },
              },
            ],
          },
        ],
      },
      { kind: "apply-status", statusId: "mystic-corruption", durationSeconds: { flat: 20 } },
    ],
  },
  {
    id: "dervish.meditation",
    name: "Meditation",
    gwId: 1523,
    type: "enchantment",
    elite: false,
    profession: "dervish",
    attributeId: "dervish.mysticism",
    cost: { kind: "energy", amount: 10 },
    // "Lose all adrenaline."
    losesAllAdrenaline: true,
    activationSeconds: 0.25,
    rechargeSeconds: 15,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // Staples (#2413). "For 20 seconds, you gain 1...4 Energy every time an
    // enchantment on you ends": the status does that.
    effects: [{ kind: "apply-status", statusId: "meditation", durationSeconds: { flat: 20 } }],
  },
  {
    id: "dervish.radiant-scythe",
    name: "Radiant Scythe",
    gwId: 2012,
    type: "attack",
    elite: false,
    profession: "dervish",
    attributeId: "dervish.scythe-mastery",
    cost: { kind: "adrenaline", amount: 6 },
    activationSeconds: 0,
    rechargeSeconds: 0,
    range: RANGE_MELEE,
    target: "single-enemy",
    // Staples (#2413). "This attack strikes for +1 damage for each point of
    // Energy you currently have, maximum 5...30 damage": 25 at rank 12,
    // the Energy read as the blow is made, before its own gain.
    attack: {
      weapon: "scythe",
      weaponDamage: 1,
      bonusDamage: undefined,
      conditionalBonus: undefined,
      bonusPer: {
        count: { kind: "energy", on: "caster" },
        amount: { flat: 1 },
        max: { scaling: { attributeId: "dervish.scythe-mastery", atZero: 5, atTwelve: 25 } },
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
    // "You gain 1...7 Energy if this attack hits": 5.8 at rank 12, once
    // however many foes the scythe cleaves (the corpus text, ADR-0038).
    effects: [
      {
        kind: "energy-gain",
        amount: { scaling: { attributeId: "dervish.scythe-mastery", atZero: 1, atTwelve: 5.8 } },
      },
    ],
  },
  {
    id: "dervish.farmers-scythe",
    name: "Farmer's Scythe",
    gwId: 2015,
    type: "attack",
    elite: false,
    profession: "dervish",
    attributeId: "dervish.scythe-mastery",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0,
    rechargeSeconds: 20,
    range: RANGE_MELEE,
    target: "single-enemy",
    // PvP: "If this attack hits, you deal +5...35 damage" (#2438): 29.
    attack: scytheAttack(
      { scaling: { attributeId: "dervish.scythe-mastery", atZero: 5, atTwelve: 29 } },
      [],
    ),
    // "If you hit more than one foe, this attack recharges instantly."
    effects: [
      {
        kind: "if",
        condition: { kind: "count-at-least", count: { kind: "targets" }, atLeast: 2 },
        effects: [{ kind: "recharge-faster", fraction: 1 }],
      },
    ],
  },
  {
    id: "dervish.harriers-grasp",
    name: "Harrier's Grasp",
    gwId: 1758,
    type: "enchantment",
    elite: false,
    flash: true,
    profession: "dervish",
    attributeId: "dervish.wind-prayers",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 0,
    rechargeSeconds: 15,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // PvP: "For 5...20 seconds, melee attacks against moving foes also
    // Cripple those foes. When you cast this enchantment, you are relieved
    // of Cripple and 1 other condition" (#2438): 17 s, its rank-12 value.
    effects: [
      { kind: "remove-status", category: "condition", count: 1, statusId: "crippled" },
      { kind: "remove-status", category: "condition", count: 1 },
      {
        kind: "apply-status",
        statusId: "harriers-grasp",
        durationSeconds: {
          scaling: { attributeId: "dervish.wind-prayers", atZero: 5, atTwelve: 17 },
        },
      },
    ],
  },
  {
    id: "dervish.pious-renewal",
    name: "Pious Renewal",
    gwId: 1499,
    type: "enchantment",
    elite: true,
    flash: true,
    profession: "dervish",
    attributeId: "dervish.mysticism",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0,
    rechargeSeconds: 8,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "For 8 seconds, nothing happens" (#2438): its end pays out.
    effects: [{ kind: "apply-status", statusId: "pious-renewal", durationSeconds: { flat: 8 } }],
  },
  // Release-time effects and a per-strike cut (#2459).
  {
    id: "dervish.twin-moon-sweep",
    name: "Twin Moon Sweep",
    gwId: 1487,
    type: "attack",
    elite: false,
    profession: "dervish",
    attributeId: "dervish.scythe-mastery",
    cost: { kind: "adrenaline", amount: 7 },
    activationSeconds: 0,
    rechargeSeconds: 0,
    range: RANGE_MELEE,
    target: "single-enemy",
    // "You lose 1 Dervish enchantment and gain 10...20 Health. If an
    // enchantment is lost in this way, you cannot be blocked, you strike
    // twice, with each strike doing 25% less damage than normal, and you
    // gain an additional 10...30 Health" (PvP): 18 and 26, once per use,
    // hit or miss. Its blows read the enchantment before the release
    // takes it.
    attack: {
      ...scytheAttack(undefined, []),
      weapon: "melee",
      strikes: {
        count: 2,
        oneWhile: { kind: "caster-lacks", category: "enchantment", profession: "dervish" },
        eachWeaponDamage: 0.75,
      },
      unblockable: { kind: "caster-has", category: "enchantment", profession: "dervish" },
      onRelease: [
        {
          kind: "heal",
          received: "gain",
          recipient: "caster",
          amount: { scaling: { attributeId: "dervish.scythe-mastery", atZero: 10, atTwelve: 18 } },
        },
        LOSE_DERVISH_ENCHANTMENT,
        {
          kind: "if",
          condition: { kind: "removed", category: "enchantment", from: "caster" },
          effects: [
            {
              kind: "heal",
              received: "gain",
              recipient: "caster",
              amount: {
                scaling: { attributeId: "dervish.scythe-mastery", atZero: 10, atTwelve: 26 },
              },
            },
          ],
        },
      ],
    },
    effects: [],
  },
  /* ---------------------------------------------------------------------- */
  /* Mechanics (#2479)                                                      */
  /* ---------------------------------------------------------------------- */
  {
    id: "dervish.lyssas-haste",
    name: "Lyssa's Haste",
    gwId: 1512,
    type: "enchantment",
    elite: false,
    flash: true,
    profession: "dervish",
    attributeId: "dervish.wind-prayers",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0,
    rechargeSeconds: 25,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    failChanceUnless: { attributeId: "dervish.wind-prayers", rank: 5, chance: 0.5 },
    // The base record; its numbers are the PvP split's (3348). "For 3...15
    // seconds, your Dervish enchantments recharge 33% faster. When you
    // activate this enchantment, all adjacent foes are interrupted. When
    // this enchantment ends, all adjacent foes are interrupted": the first
    // interrupt here, the faster recharge and the second in the status.
    effects: [
      {
        kind: "splash",
        hits: "foes",
        radius: AREA_ADJACENT,
        maxTargets: undefined,
        effects: [{ kind: "interrupt" }],
      },
      {
        kind: "apply-status",
        statusId: "lyssas-haste",
        durationSeconds: {
          scaling: { attributeId: "dervish.wind-prayers", atZero: 3, atTwelve: 12.6 },
        },
      },
    ],
  },
  /* ---------------------------------------------------------------------- */
  /* Mechanics (#2501)                                                      */
  /* ---------------------------------------------------------------------- */
  {
    id: "dervish.vow-of-piety",
    name: "Vow of Piety",
    gwId: 1505,
    type: "enchantment",
    elite: false,
    profession: "dervish",
    attributeId: "dervish.wind-prayers",
    cost: { kind: "energy", amount: 15 },
    activationSeconds: 0.25,
    rechargeSeconds: 45,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "For 20 seconds, you have +24 armor and +1...4 Health regeneration.
    // Vow of Piety renews whenever an enchantment on you ends": all the
    // enchantment's.
    effects: [
      {
        kind: "apply-status",
        statusId: "vow-of-piety",
        durationSeconds: { flat: 20 },
      },
    ],
  },
  {
    id: "dervish.signet-of-mystic-speed",
    name: "Signet of Mystic Speed",
    gwId: 2200,
    type: "signet",
    elite: false,
    profession: "dervish",
    attributeId: "dervish.wind-prayers",
    cost: undefined,
    activationSeconds: 1,
    rechargeSeconds: 20,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "For 30 seconds, your next 1...3 self-targeting enchantments cast
    // instantly. Flash enchantments do not consume uses of this skill":
    // the count and the instant cast are the status's.
    effects: [
      {
        kind: "apply-status",
        statusId: "signet-of-mystic-speed",
        durationSeconds: { flat: 30 },
      },
    ],
  },
  /* ---------------------------------------------------------------------- */
  /* Unwritten corpus skills (#2500)                                        */
  /* ---------------------------------------------------------------------- */
  {
    id: "dervish.attackers-insight",
    name: "Attacker's Insight",
    gwId: 1764,
    type: "enchantment",
    elite: false,
    flash: true,
    profession: "dervish",
    attributeId: "dervish.wind-prayers",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 0,
    rechargeSeconds: 10,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "For 3...10 seconds, you have a 50% chance to block while attacking.
    // When this enchantment ends you inflict Weakness on all adjacent foes
    // for 3...15 seconds" (#2500): 8.6 s at rank 12; the block and the
    // Weakness are the status's.
    effects: [
      {
        kind: "apply-status",
        statusId: "attackers-insight",
        durationSeconds: {
          scaling: { attributeId: "dervish.wind-prayers", atZero: 3, atTwelve: 8.6 },
        },
      },
    ],
  },
  {
    id: "dervish.shield-of-force",
    name: "Shield of Force",
    gwId: 2201,
    type: "enchantment",
    elite: false,
    flash: true,
    profession: "dervish",
    attributeId: "dervish.earth-prayers",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 0,
    rechargeSeconds: 12,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "For 1...16 seconds, blocks the next 1 attacks against you. If an
    // attack is blocked, all adjacent attacking foes are knocked down and
    // suffer from Weakness for 5...20 seconds" (#2500): 13 s at rank 12;
    // the block and what it does are the status's.
    effects: [
      {
        kind: "apply-status",
        statusId: "shield-of-force",
        durationSeconds: {
          scaling: { attributeId: "dervish.earth-prayers", atZero: 1, atTwelve: 13 },
        },
      },
    ],
  },
  {
    id: "dervish.ebon-dust-aura",
    name: "Ebon Dust Aura",
    gwId: 1760,
    type: "enchantment",
    elite: true,
    flash: true,
    profession: "dervish",
    attributeId: "dervish.earth-prayers",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 0,
    rechargeSeconds: 20,
    range: RANGE_SPELL,
    target: "self",
    area: {
      radius: AREA_NEARBY,
      origin: "caster",
      affects: "enemies",
      maxTargets: undefined,
      includesCaster: false,
    },
    attack: undefined,
    // "When you cast this enchantment, all nearby foes are Blinded for
    // 1...7 seconds. For 30 seconds, if you are wielding an earth weapon,
    // your melee attacks deal +3...30 earth damage. When this enchantment
    // ends, you are cured of Blindness" (#2513): 5.8 s at rank 12; the
    // bonus and the cure are the status's, on you once however many foes.
    effects: [
      {
        kind: "apply-status",
        statusId: "blind",
        durationSeconds: {
          scaling: { attributeId: "dervish.earth-prayers", atZero: 1, atTwelve: 5.8 },
        },
      },
      {
        kind: "apply-status",
        statusId: "ebon-dust-aura",
        durationSeconds: { flat: 30 },
        on: "caster",
      },
    ],
  },
  {
    id: "dervish.veil-of-thorns",
    name: "Veil of Thorns",
    gwId: 1757,
    type: "enchantment",
    elite: false,
    flash: true,
    profession: "dervish",
    attributeId: "dervish.earth-prayers",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 0,
    rechargeSeconds: 15,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "When you cast this enchantment, all nearby foes are struck for 5...50
    // piercing damage. For 5...25 seconds, you take 5...35% less damage from
    // spells" (#2503).
    effects: [
      {
        kind: "apply-status",
        statusId: "veil-of-thorns",
        durationSeconds: {
          scaling: { attributeId: "dervish.earth-prayers", atZero: 5, atTwelve: 21 },
        },
      },
      {
        kind: "splash",
        hits: "foes",
        radius: AREA_NEARBY,
        maxTargets: undefined,
        effects: [
          {
            kind: "damage",
            type: "piercing",
            armorPenetration: 0,
            amount: { scaling: { attributeId: "dervish.earth-prayers", atZero: 5, atTwelve: 41 } },
          },
        ],
      },
    ],
  },
  {
    id: "dervish.armor-of-sanctity",
    name: "Armor of Sanctity",
    gwId: 1515,
    type: "enchantment",
    elite: false,
    profession: "dervish",
    attributeId: "dervish.earth-prayers",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0.25,
    rechargeSeconds: 15,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "All adjacent foes suffer from Weakness for 5...15 seconds. For 15
    // seconds, you take 5...20 less damage from foes suffering from a
    // condition" (#2503).
    effects: [
      { kind: "apply-status", statusId: "armor-of-sanctity", durationSeconds: { flat: 15 } },
      {
        kind: "splash",
        hits: "foes",
        radius: AREA_ADJACENT,
        maxTargets: undefined,
        effects: [
          {
            kind: "apply-status",
            statusId: "weakness",
            durationSeconds: {
              scaling: { attributeId: "dervish.earth-prayers", atZero: 5, atTwelve: 13 },
            },
          },
        ],
      },
    ],
  },
  {
    id: "dervish.pious-concentration",
    name: "Pious Concentration",
    gwId: 1542,
    type: "stance",
    elite: false,
    profession: "dervish",
    attributeId: "dervish.earth-prayers",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 0,
    rechargeSeconds: 10,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "For 5...20 seconds, you cannot be interrupted, but each time you would
    // have been interrupted, you lose 1 Dervish enchantment or Pious
    // Concentration ends" (#2503).
    effects: [
      {
        kind: "apply-status",
        statusId: "pious-concentration",
        durationSeconds: {
          scaling: { attributeId: "dervish.earth-prayers", atZero: 5, atTwelve: 17 },
        },
      },
    ],
  },
  {
    id: "dervish.grenths-fingers",
    name: "Grenth's Fingers",
    gwId: 1493,
    type: "enchantment",
    elite: false,
    flash: true,
    profession: "dervish",
    attributeId: "dervish.wind-prayers",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0,
    rechargeSeconds: 10,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "All nearby foes are struck for 10...40 cold damage. For 30 seconds,
    // your attacks deal cold damage. When this enchantment ends, you transfer
    // 1...2 conditions to all nearby foes" (#2503): the transfer is the
    // status's end.
    effects: [
      { kind: "apply-status", statusId: "grenths-fingers", durationSeconds: { flat: 30 } },
      {
        kind: "splash",
        hits: "foes",
        radius: AREA_NEARBY,
        maxTargets: undefined,
        effects: [
          {
            kind: "damage",
            type: "cold",
            armorPenetration: 0,
            amount: { scaling: { attributeId: "dervish.wind-prayers", atZero: 10, atTwelve: 34 } },
          },
        ],
      },
    ],
  },
];
