import {
  AREA_ADJACENT,
  AREA_IN_THE_AREA,
  AREA_NEARBY,
  RANGE_MELEE,
  RANGE_SPELL,
} from "../../distances.js";
import {
  KNOCKDOWN_SECONDS,
  type Magnitude,
  type Skill,
  type UnconditionalEffect,
} from "../types.js";
import { ILLUSION_OF_PAIN_HEAL } from "./shared.js";

/** Ether Lord's 5...10 s (#2287), on its target and on its caster. */
const ETHER_LORD_SECONDS: Magnitude = {
  scaling: { attributeId: "mesmer.inspiration-magic", atZero: 5, atTwelve: 9 },
};

/** Soothing Images' 8...20 s (#2287), on its target and on each adjacent foe. */
const SOOTHING_IMAGES_SECONDS: Magnitude = {
  scaling: { attributeId: "mesmer.illusion-magic", atZero: 8, atTwelve: 17.6 },
};

/** Complicate's 5...12 (#2165): 11 s, on its target and on each foe in the area. */
const COMPLICATE_DISABLE: Magnitude = {
  scaling: { attributeId: "mesmer.domination-magic", atZero: 5, atTwelve: 10.6 },
};

/** Stolen Speed's 1...10 s (#2459), on its target and on each adjacent foe. */
const STOLEN_SPEED_SECONDS: Magnitude = {
  scaling: { attributeId: "mesmer.fast-casting", atZero: 1, atTwelve: 8.2 },
};

/** Signet of Weariness's 3...8 Energy and 1...12 s Weakness (#2231), on its target and each nearby foe. */
const WEARINESS: readonly UnconditionalEffect[] = [
  {
    kind: "energy-loss",
    amount: { scaling: { attributeId: "mesmer.domination-magic", atZero: 3, atTwelve: 7 } },
  },
  {
    kind: "apply-status",
    statusId: "weakness",
    durationSeconds: {
      scaling: { attributeId: "mesmer.domination-magic", atZero: 1, atTwelve: 9.8 },
    },
  },
];

export const MESMER_SKILLS: readonly Skill[] = [
  /* ---------------------------------------------------------------------- */
  /* An effect that depends on an earlier one (#521)                         */
  /* ---------------------------------------------------------------------- */

  {
    id: "mesmer.power-spike",
    name: "Power Spike",
    gwId: 23,
    type: "spell",
    elite: false,
    profession: "mesmer",
    attributeId: "mesmer.domination-magic",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0.25,
    rechargeSeconds: 12,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "If target foe is casting a Spell or Chant, the Skill is interrupted
    // and target foe takes 30...102...120 damage."
    effects: [
      { kind: "interrupt", only: "spell-or-chant" },
      {
        kind: "if",
        condition: { kind: "interrupted" },
        effects: [
          {
            kind: "damage",
            amount: {
              scaling: { attributeId: "mesmer.domination-magic", atZero: 30, atTwelve: 102 },
            },
            type: "typeless",
            armorPenetration: 0,
          },
        ],
      },
    ],
  },
  {
    id: "mesmer.power-drain",
    name: "Power Drain",
    gwId: 25,
    type: "spell",
    elite: false,
    profession: "mesmer",
    attributeId: "mesmer.inspiration-magic",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0.25,
    rechargeSeconds: 20,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "If target foe is casting a Spell or Chant, the Skill is interrupted
    // and you gain 1...25...31 Energy."
    effects: [
      { kind: "interrupt", only: "spell-or-chant" },
      {
        kind: "if",
        condition: { kind: "interrupted" },
        effects: [
          {
            kind: "energy-gain",
            amount: {
              scaling: { attributeId: "mesmer.inspiration-magic", atZero: 1, atTwelve: 25 },
            },
          },
        ],
      },
    ],
  },
  {
    id: "mesmer.leech-signet",
    name: "Leech Signet",
    gwId: 61,
    type: "signet",
    elite: false,
    profession: "mesmer",
    attributeId: "mesmer.inspiration-magic",
    // A signet costs nothing: usable at 0 energy.
    cost: undefined,
    activationSeconds: 0.25,
    rechargeSeconds: 30,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "Interrupt target foe's action. If that action was a spell, you gain
    // 3...13...15 Energy" (#920): any action, and energy for a spell only.
    effects: [
      { kind: "interrupt" },
      {
        kind: "if",
        condition: { kind: "interrupted-spell" },
        effects: [
          {
            kind: "energy-gain",
            amount: {
              scaling: { attributeId: "mesmer.inspiration-magic", atZero: 3, atTwelve: 12.6 },
            },
          },
        ],
      },
    ],
  },
  {
    id: "mesmer.shatter-enchantment",
    name: "Shatter Enchantment",
    gwId: 69,
    type: "spell",
    elite: false,
    profession: "mesmer",
    attributeId: "mesmer.domination-magic",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 1,
    rechargeSeconds: 20,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "Remove an enchantment from target foe. If an enchantment is
    // removed, that foe takes 14...83...100 damage."
    effects: [
      { kind: "remove-status", category: "enchantment", count: 1 },
      {
        kind: "if",
        condition: { kind: "removed", category: "enchantment" },
        effects: [
          {
            kind: "damage",
            amount: {
              scaling: { attributeId: "mesmer.domination-magic", atZero: 14, atTwelve: 82.8 },
            },
            type: "typeless",
            armorPenetration: 0,
          },
        ],
      },
    ],
  },
  {
    id: "mesmer.drain-enchantment",
    name: "Drain Enchantment",
    gwId: 68,
    type: "spell",
    elite: false,
    profession: "mesmer",
    attributeId: "mesmer.inspiration-magic",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 2,
    rechargeSeconds: 20,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "Remove an Enchantment from target foe. If an Enchantment is
    // removed, you gain 8...15...17 Energy and 40...104...120 Health."
    effects: [
      { kind: "remove-status", category: "enchantment", count: 1 },
      {
        kind: "if",
        condition: { kind: "removed", category: "enchantment" },
        effects: [
          {
            kind: "energy-gain",
            amount: {
              scaling: { attributeId: "mesmer.inspiration-magic", atZero: 8, atTwelve: 15.2 },
            },
          },
          {
            kind: "heal",
            received: "gain",
            recipient: "caster",
            amount: {
              scaling: { attributeId: "mesmer.inspiration-magic", atZero: 40, atTwelve: 104 },
            },
          },
        ],
      },
    ],
  },

  /* ---------------------------------------------------------------------- */
  /* Energy loss, and amounts per point lost (#793)                         */
  /* ---------------------------------------------------------------------- */

  {
    id: "mesmer.energy-burn",
    name: "Energy Burn",
    gwId: 42,
    type: "spell",
    elite: false,
    profession: "mesmer",
    attributeId: "mesmer.domination-magic",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 2,
    rechargeSeconds: 20,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "Target foe loses 1...8...10 Energy and takes 9 damage for each
    // point of energy lost."
    effects: [
      {
        kind: "energy-loss",
        amount: { scaling: { attributeId: "mesmer.domination-magic", atZero: 1, atTwelve: 8.2 } },
      },
      {
        kind: "damage",
        amount: { flat: 9 },
        type: "typeless",
        armorPenetration: 0,
        perEnergyLost: true,
      },
    ],
  },
  {
    id: "mesmer.energy-tap",
    name: "Energy Tap",
    gwId: 80,
    type: "spell",
    elite: false,
    profession: "mesmer",
    attributeId: "mesmer.inspiration-magic",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 2,
    rechargeSeconds: 30,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "Target foe loses 4...6...7 Energy. You then gain 2 Energy for each
    // point of Energy target foe lost."
    effects: [
      {
        kind: "energy-loss",
        amount: { scaling: { attributeId: "mesmer.inspiration-magic", atZero: 4, atTwelve: 6.4 } },
      },
      { kind: "energy-gain", amount: { flat: 2 }, perEnergyLost: true },
    ],
  },
  {
    id: "mesmer.energy-surge",
    name: "Energy Surge",
    gwId: 39,
    type: "spell",
    elite: true,
    profession: "mesmer",
    attributeId: "mesmer.domination-magic",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 2,
    rechargeSeconds: 15,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "Target foe loses 1...8...10 energy. For each point of energy lost,
    // that foe and all nearby foes take 7 damage and all nearby foes take
    // 75% of that damage" (PvP, #920): nearby the target, 5.25 a point of
    // what the target lost, rounded as all damage is.
    effects: [
      {
        kind: "energy-loss",
        amount: { scaling: { attributeId: "mesmer.domination-magic", atZero: 1, atTwelve: 8.2 } },
      },
      {
        kind: "damage",
        amount: { flat: 7 },
        type: "typeless",
        armorPenetration: 0,
        perEnergyLost: true,
      },
      {
        kind: "splash",
        hits: "foes",
        radius: AREA_NEARBY,
        maxTargets: undefined,
        effects: [
          {
            kind: "damage",
            amount: { flat: 5.25 },
            type: "typeless",
            armorPenetration: 0,
            perEnergyLost: true,
          },
        ],
      },
    ],
  },

  /* ---------------------------------------------------------------------- */
  /* Hexes that answer what their target does (#469)                        */
  /* ---------------------------------------------------------------------- */
  {
    id: "mesmer.backfire",
    name: "Backfire",
    gwId: 28,
    type: "hex",
    elite: false,
    profession: "mesmer",
    attributeId: "mesmer.domination-magic",
    cost: { kind: "energy", amount: 15 },
    activationSeconds: 3,
    rechargeSeconds: 20,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "For 10 seconds, whenever target foe casts a spell, that foe takes
    // 35...119...140 damage." The damage is the hex's, at rank 12.
    effects: [{ kind: "apply-status", statusId: "backfire", durationSeconds: { flat: 10 } }],
  },
  {
    id: "mesmer.diversion",
    name: "Diversion",
    gwId: 30,
    type: "hex",
    elite: false,
    profession: "mesmer",
    attributeId: "mesmer.domination-magic",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 3,
    rechargeSeconds: 12,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "For 6 seconds, the next time target foe uses a skill, that skill
    // takes an additional 10...47...56 seconds to recharge." The extra
    // recharge is the hex's, at rank 12 (#949).
    effects: [{ kind: "apply-status", statusId: "diversion", durationSeconds: { flat: 6 } }],
  },
  {
    id: "mesmer.arcane-echo",
    name: "Arcane Echo",
    gwId: 75,
    type: "enchantment",
    elite: false,
    profession: "mesmer",
    attributeId: undefined,
    cost: { kind: "energy", amount: 15 },
    activationSeconds: 2,
    rechargeSeconds: 20,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "If you cast a spell in the next 20 seconds, Arcane Echo is replaced
    // with that spell for 20 seconds." The copy is the status's (#469).
    effects: [{ kind: "apply-status", statusId: "arcane-echo", durationSeconds: { flat: 20 } }],
  },
  {
    id: "mesmer.echo",
    name: "Echo",
    gwId: 74,
    type: "enchantment",
    elite: true,
    profession: "mesmer",
    attributeId: undefined,
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 1,
    rechargeSeconds: 10,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "For 30 seconds, Echo is replaced with the next skill you use. Echo
    // acts as this skill for 30 seconds." The copy is the status's (#469).
    effects: [{ kind: "apply-status", statusId: "echo", durationSeconds: { flat: 30 } }],
  },
  {
    id: "mesmer.empathy",
    name: "Empathy",
    gwId: 26,
    type: "hex",
    elite: false,
    profession: "mesmer",
    attributeId: "mesmer.domination-magic",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 2,
    rechargeSeconds: 10,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "For 5...13...15 seconds, whenever target foe attacks, that foe takes
    // 15...39...45 damage" (PvP). Both at rank 12, as every status is.
    effects: [
      {
        kind: "apply-status",
        statusId: "empathy",
        durationSeconds: {
          scaling: { attributeId: "mesmer.domination-magic", atZero: 5, atTwelve: 13 },
        },
      },
    ],
  },

  /* ---------------------------------------------------------------------- */
  /* Disables (#914): an interrupt that also locks the skill out            */
  /* ---------------------------------------------------------------------- */

  {
    id: "mesmer.power-block",
    name: "Power Block",
    gwId: 5,
    type: "spell",
    elite: true,
    profession: "mesmer",
    attributeId: "mesmer.domination-magic",
    cost: { kind: "energy", amount: 15 },
    activationSeconds: 0.25,
    rechargeSeconds: 20,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "If target foe is casting a spell or chant, that skill and all
    // skills of the same attribute are disabled for 1...10...12 seconds
    // and that skill is interrupted."
    effects: [
      { kind: "interrupt", only: "spell-or-chant" },
      {
        kind: "disable-skill",
        which: "interrupted-and-attribute",
        seconds: { scaling: { attributeId: "mesmer.domination-magic", atZero: 1, atTwelve: 9.8 } },
      },
    ],
  },

  /* ---------------------------------------------------------------------- */
  /* Mesmer and Elementalist staples (#938)                                 */
  /* ---------------------------------------------------------------------- */
  {
    id: "mesmer.cry-of-frustration",
    name: "Cry of Frustration",
    gwId: 57,
    type: "spell",
    elite: false,
    profession: "mesmer",
    attributeId: "mesmer.domination-magic",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 0.25,
    rechargeSeconds: 20,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "If target foe is using a skill, that foe and all foes in the area
    // are interrupted and suffer 15...63...75 damage and foes in the area
    // take 75% of that damage." Not using one: nothing, to anyone.
    effects: [
      { kind: "interrupt", only: "skill" },
      {
        kind: "if",
        condition: { kind: "interrupted" },
        effects: [
          {
            kind: "damage",
            amount: {
              scaling: { attributeId: "mesmer.domination-magic", atZero: 15, atTwelve: 63 },
            },
            type: "typeless",
            armorPenetration: 0,
          },
          {
            kind: "splash",
            hits: "foes",
            radius: AREA_IN_THE_AREA,
            maxTargets: undefined,
            effects: [
              { kind: "interrupt" },
              {
                kind: "damage",
                amount: {
                  scaling: {
                    attributeId: "mesmer.domination-magic",
                    atZero: 11.25,
                    atTwelve: 47.25,
                  },
                },
                type: "typeless",
                armorPenetration: 0,
              },
            ],
          },
        ],
      },
    ],
  },
  {
    id: "mesmer.mantra-of-recovery",
    name: "Mantra of Recovery",
    gwId: 13,
    type: "stance",
    elite: true,
    profession: "mesmer",
    attributeId: "mesmer.fast-casting",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0,
    rechargeSeconds: 15,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "For 5...17...20 seconds, spells you cast recharge 33% faster."
    effects: [
      {
        kind: "apply-status",
        statusId: "mantra-of-recovery",
        durationSeconds: {
          scaling: { attributeId: "mesmer.fast-casting", atZero: 5, atTwelve: 17 },
        },
      },
    ],
  },
  {
    id: "mesmer.mantra-of-concentration",
    name: "Mantra of Concentration",
    gwId: 16,
    type: "stance",
    elite: false,
    profession: "mesmer",
    attributeId: "mesmer.inspiration-magic",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0,
    rechargeSeconds: 30,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "For 1...31...38 seconds, the next time you would be interrupted, you are not." (#1964)
    effects: [
      {
        kind: "apply-status",
        statusId: "mantra-of-concentration",
        durationSeconds: {
          scaling: { attributeId: "mesmer.inspiration-magic", atZero: 1, atTwelve: 30.6 },
        },
      },
    ],
  },
  {
    id: "mesmer.mantra-of-resolve",
    name: "Mantra of Resolve",
    gwId: 17,
    type: "stance",
    elite: false,
    profession: "mesmer",
    attributeId: "mesmer.inspiration-magic",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 0,
    rechargeSeconds: 20,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "PvP: for 5 seconds, you cannot be interrupted. Each time you would be, lose 10...5...4 Energy or Mantra of Resolve ends." (#1964)
    effects: [
      { kind: "apply-status", statusId: "mantra-of-resolve", durationSeconds: { flat: 5 } },
    ],
  },
  {
    id: "mesmer.mantra-of-earth",
    name: "Mantra of Earth",
    gwId: 6,
    type: "stance",
    elite: false,
    profession: "mesmer",
    attributeId: "mesmer.inspiration-magic",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 0,
    rechargeSeconds: 20,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "For 30...78...90 seconds, earth damage you take is reduced by 26...45...50%, and you gain 2 Energy whenever you take earth damage." (#1964)
    effects: [
      {
        kind: "apply-status",
        statusId: "mantra-of-earth",
        durationSeconds: {
          scaling: { attributeId: "mesmer.inspiration-magic", atZero: 30, atTwelve: 78 },
        },
      },
    ],
  },
  {
    id: "mesmer.mantra-of-flame",
    name: "Mantra of Flame",
    gwId: 7,
    type: "stance",
    elite: false,
    profession: "mesmer",
    attributeId: "mesmer.inspiration-magic",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 0,
    rechargeSeconds: 20,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "As Mantra of Earth, for fire damage." (#1964)
    effects: [
      {
        kind: "apply-status",
        statusId: "mantra-of-flame",
        durationSeconds: {
          scaling: { attributeId: "mesmer.inspiration-magic", atZero: 30, atTwelve: 78 },
        },
      },
    ],
  },
  {
    id: "mesmer.mantra-of-frost",
    name: "Mantra of Frost",
    gwId: 8,
    type: "stance",
    elite: false,
    profession: "mesmer",
    attributeId: "mesmer.inspiration-magic",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 0,
    rechargeSeconds: 20,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "As Mantra of Earth, for cold damage." (#1964)
    effects: [
      {
        kind: "apply-status",
        statusId: "mantra-of-frost",
        durationSeconds: {
          scaling: { attributeId: "mesmer.inspiration-magic", atZero: 30, atTwelve: 78 },
        },
      },
    ],
  },
  {
    id: "mesmer.mantra-of-lightning",
    name: "Mantra of Lightning",
    gwId: 9,
    type: "stance",
    elite: false,
    profession: "mesmer",
    attributeId: "mesmer.inspiration-magic",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 0,
    rechargeSeconds: 20,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "As Mantra of Earth, for lightning damage." (#1964)
    effects: [
      {
        kind: "apply-status",
        statusId: "mantra-of-lightning",
        durationSeconds: {
          scaling: { attributeId: "mesmer.inspiration-magic", atZero: 30, atTwelve: 78 },
        },
      },
    ],
  },
  /* ---------------------------------------------------------------------- */
  /* Mesmer Illusion Magic staples (#1228)                                  */
  /* ---------------------------------------------------------------------- */
  {
    id: "mesmer.conjure-phantasm",
    name: "Conjure Phantasm",
    gwId: 31,
    type: "hex",
    elite: false,
    profession: "mesmer",
    attributeId: "mesmer.illusion-magic",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 1,
    rechargeSeconds: 5,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "For 4...15...18 seconds, target foe experiences -5 Health
    // degeneration": 15 s, its rank-12 value.
    effects: [
      {
        kind: "apply-status",
        statusId: "conjure-phantasm",
        durationSeconds: {
          scaling: { attributeId: "mesmer.illusion-magic", atZero: 4, atTwelve: 15.2 },
        },
      },
    ],
  },
  {
    id: "mesmer.imagined-burden",
    name: "Imagined Burden",
    gwId: 76,
    type: "hex",
    elite: false,
    profession: "mesmer",
    attributeId: "mesmer.illusion-magic",
    cost: { kind: "energy", amount: 15 },
    activationSeconds: 1,
    rechargeSeconds: 30,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "For 8...18...20 seconds, target foe moves 50% slower": 18 s.
    effects: [
      {
        kind: "apply-status",
        statusId: "imagined-burden",
        durationSeconds: {
          scaling: { attributeId: "mesmer.illusion-magic", atZero: 8, atTwelve: 17.6 },
        },
      },
    ],
  },
  {
    id: "mesmer.phantom-pain",
    name: "Phantom Pain",
    gwId: 44,
    type: "hex",
    elite: false,
    profession: "mesmer",
    attributeId: "mesmer.illusion-magic",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 2,
    rechargeSeconds: 10,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "For 10 seconds ... When Phantom Pain ends, that foe suffers a Deep
    // Wound": the hex carries the wound.
    effects: [{ kind: "apply-status", statusId: "phantom-pain", durationSeconds: { flat: 10 } }],
  },
  {
    id: "mesmer.shrinking-armor",
    name: "Shrinking Armor",
    gwId: 2054,
    type: "hex",
    elite: false,
    profession: "mesmer",
    attributeId: "mesmer.illusion-magic",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 1,
    rechargeSeconds: 8,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "For 10 seconds ... When this hex ends, that foe has Cracked Armor":
    // the hex carries the crack.
    effects: [{ kind: "apply-status", statusId: "shrinking-armor", durationSeconds: { flat: 10 } }],
  },
  {
    id: "mesmer.illusion-of-haste",
    name: "Illusion of Haste",
    gwId: 37,
    type: "enchantment",
    elite: false,
    profession: "mesmer",
    attributeId: "mesmer.illusion-magic",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 1,
    // PvP's 8 s (3373), not PvE's 5.
    rechargeSeconds: 8,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "For 5...10...11 seconds, you move 33% faster" (PvP): 10 s, its
    // rank-12 value. The cripple as it ends is the enchantment's.
    effects: [
      {
        kind: "apply-status",
        statusId: "illusion-of-haste",
        durationSeconds: {
          scaling: { attributeId: "mesmer.illusion-magic", atZero: 5, atTwelve: 9.8 },
        },
      },
    ],
  },
  {
    id: "mesmer.ineptitude",
    name: "Ineptitude",
    gwId: 47,
    type: "hex",
    elite: true,
    profession: "mesmer",
    attributeId: "mesmer.illusion-magic",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 1,
    rechargeSeconds: 15,
    range: RANGE_SPELL,
    target: "single-enemy",
    // "...the target foe or any adjacent foe": the target, then every foe
    // adjacent to it, each hexed on its own.
    area: {
      radius: AREA_ADJACENT,
      origin: "target",
      affects: "enemies",
      maxTargets: undefined,
      includesCaster: false,
    },
    attack: undefined,
    effects: [{ kind: "apply-status", statusId: "ineptitude", durationSeconds: { flat: 4 } }],
  },
  {
    id: "mesmer.clumsiness",
    name: "Clumsiness",
    gwId: 43,
    type: "hex",
    elite: false,
    profession: "mesmer",
    attributeId: "mesmer.illusion-magic",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 2,
    rechargeSeconds: 12,
    range: RANGE_SPELL,
    target: "single-enemy",
    // "...target and adjacent foes are hexed with Clumsiness": each its
    // own, and each loses only its own next attack (#1593).
    area: {
      radius: AREA_ADJACENT,
      origin: "target",
      affects: "enemies",
      maxTargets: undefined,
      includesCaster: false,
    },
    attack: undefined,
    effects: [{ kind: "apply-status", statusId: "clumsiness", durationSeconds: { flat: 4 } }],
  },
  {
    id: "mesmer.crippling-anguish",
    name: "Crippling Anguish",
    gwId: 54,
    type: "hex",
    elite: true,
    profession: "mesmer",
    attributeId: "mesmer.illusion-magic",
    // PvP's (3152): 10 energy and 20 s, not PvE's 5 and 12.
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 1,
    rechargeSeconds: 20,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "For 5...17...20 seconds, target moves 50% slower and suffers
    // -2...5...6 Health degeneration" (PvP): 17 s.
    effects: [
      {
        kind: "apply-status",
        statusId: "crippling-anguish",
        durationSeconds: {
          scaling: { attributeId: "mesmer.illusion-magic", atZero: 5, atTwelve: 17 },
        },
      },
    ],
  },
  /* ---------------------------------------------------------------------- */
  /* Mesmer skill-use punishers (#1473)                                     */
  /* ---------------------------------------------------------------------- */
  {
    id: "mesmer.wastrels-worry",
    name: "Wastrel's Worry",
    // The base record; its numbers are the PvP split's (3447), 4 s recharge.
    gwId: 50,
    type: "hex",
    elite: false,
    profession: "mesmer",
    attributeId: "mesmer.domination-magic",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0.25,
    rechargeSeconds: 4,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "After 3 seconds ...": the hex carries the damage, dealt as it expires.
    effects: [{ kind: "apply-status", statusId: "wastrels-worry", durationSeconds: { flat: 3 } }],
  },
  {
    id: "mesmer.overload",
    name: "Overload",
    gwId: 898,
    type: "hex",
    elite: false,
    profession: "mesmer",
    attributeId: "mesmer.domination-magic",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0.25,
    rechargeSeconds: 5,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "If target foe is using a skill, Overload deals 15...63...75 damage
    // to that foe and 75% of that damage to all adjacent foes": 47, 75% of
    // the rank-12 63 rounded, read as the hex lands.
    effects: [
      { kind: "apply-status", statusId: "overload", durationSeconds: { flat: 5 } },
      {
        kind: "if",
        condition: { kind: "target-using-skill" },
        effects: [
          {
            kind: "damage",
            amount: {
              scaling: { attributeId: "mesmer.domination-magic", atZero: 15, atTwelve: 63 },
            },
            type: "typeless",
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
                  scaling: { attributeId: "mesmer.domination-magic", atZero: 11, atTwelve: 47 },
                },
                type: "typeless",
                armorPenetration: 0,
              },
            ],
          },
        ],
      },
    ],
  },
  {
    id: "mesmer.frustration",
    name: "Frustration",
    // The base record; its numbers are the PvP split's (3190), 15 s recharge.
    gwId: 1341,
    type: "hex",
    elite: false,
    profession: "mesmer",
    attributeId: "mesmer.illusion-magic",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 1,
    rechargeSeconds: 15,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "For 5...17...20 seconds": 17 s, its rank-12 value.
    effects: [
      {
        kind: "apply-status",
        statusId: "frustration",
        durationSeconds: {
          scaling: { attributeId: "mesmer.illusion-magic", atZero: 5, atTwelve: 17 },
        },
      },
    ],
  },
  {
    id: "mesmer.price-of-pride",
    name: "Price of Pride",
    gwId: 1655,
    type: "hex",
    elite: false,
    profession: "mesmer",
    attributeId: "mesmer.domination-magic",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 1,
    rechargeSeconds: 8,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    effects: [{ kind: "apply-status", statusId: "price-of-pride", durationSeconds: { flat: 5 } }],
  },
  {
    id: "mesmer.signet-of-humility",
    name: "Signet of Humility",
    gwId: 62,
    type: "signet",
    elite: false,
    profession: "mesmer",
    attributeId: "mesmer.inspiration-magic",
    // A signet costs nothing: usable at 0 energy.
    cost: undefined,
    activationSeconds: 3,
    rechargeSeconds: 20,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "Target foe's elite skill is disabled for 1...13...16 seconds. Your
    // non-Mesmer skills are disabled for 4 seconds": the price is paid
    // whether or not the foe has an elite.
    effects: [
      {
        kind: "disable-skill",
        which: "elite",
        seconds: { scaling: { attributeId: "mesmer.inspiration-magic", atZero: 1, atTwelve: 13 } },
      },
      {
        kind: "disable-own-skills",
        which: "other-professions",
        profession: "mesmer",
        exceptTypes: [],
        seconds: { flat: 4 },
      },
    ],
  },
  {
    id: "mesmer.migraine",
    name: "Migraine",
    // The base record; its numbers are the PvP split's (3183), 4...16 s.
    gwId: 53,
    type: "hex",
    elite: true,
    profession: "mesmer",
    attributeId: "mesmer.illusion-magic",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 2,
    rechargeSeconds: 12,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "For 4...16 seconds": 14 s, its rank-12 13.6 rounded.
    effects: [{ kind: "apply-status", statusId: "migraine", durationSeconds: { flat: 14 } }],
  },
  {
    id: "mesmer.visions-of-regret",
    name: "Visions of Regret",
    // The base record; its numbers are the PvP split's (3234), 30 s recharge.
    gwId: 878,
    type: "hex",
    elite: true,
    profession: "mesmer",
    attributeId: "mesmer.domination-magic",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 2,
    rechargeSeconds: 30,
    range: RANGE_SPELL,
    target: "single-enemy",
    // "...target foe and adjacent foes": the target, then every foe
    // adjacent to it, each hexed on its own.
    area: {
      radius: AREA_ADJACENT,
      origin: "target",
      affects: "enemies",
      maxTargets: undefined,
      includesCaster: false,
    },
    attack: undefined,
    effects: [
      { kind: "apply-status", statusId: "visions-of-regret", durationSeconds: { flat: 10 } },
    ],
  },
  {
    id: "mesmer.unnatural-signet",
    name: "Unnatural Signet",
    // The base record; its numbers are the PvP split's (3188), 20 s recharge.
    gwId: 934,
    type: "signet",
    elite: false,
    profession: "mesmer",
    attributeId: "mesmer.domination-magic",
    // A signet costs nothing: usable at 0 energy.
    cost: undefined,
    activationSeconds: 1,
    rechargeSeconds: 20,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "Target foe takes 10...50...60 damage. If that foe is under the
    // effects of a hex or enchantment, foes adjacent to your target take
    // 10...50...60 damage. All your non-Mesmer skills except signets are
    // disabled for 10 seconds" (PvP).
    effects: [
      {
        kind: "damage",
        amount: {
          scaling: { attributeId: "mesmer.domination-magic", atZero: 10, atTwelve: 50 },
        },
        type: "typeless",
        armorPenetration: 0,
      },
      {
        kind: "if",
        condition: { kind: "target-has-any", categories: ["hex", "enchantment"] },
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
                  scaling: { attributeId: "mesmer.domination-magic", atZero: 10, atTwelve: 50 },
                },
                type: "typeless",
                armorPenetration: 0,
              },
            ],
          },
        ],
      },
      {
        kind: "disable-own-skills",
        which: "other-professions",
        profession: "mesmer",
        exceptTypes: ["signet"],
        seconds: { flat: 10 },
      },
    ],
  },
  {
    id: "mesmer.hex-breaker",
    name: "Hex Breaker",
    gwId: 10,
    type: "stance",
    elite: false,
    profession: "mesmer",
    attributeId: "mesmer.domination-magic",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0,
    rechargeSeconds: 15,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "For 5...80 seconds, the next time you are the target of a hex, that
    // hex fails and the caster takes 10...46 damage": 65 s, its rank-12
    // value.
    effects: [
      {
        kind: "apply-status",
        statusId: "hex-breaker",
        durationSeconds: {
          scaling: { attributeId: "mesmer.domination-magic", atZero: 5, atTwelve: 65 },
        },
      },
    ],
  },
  {
    id: "mesmer.guilt",
    name: "Guilt",
    gwId: 46,
    type: "hex",
    elite: false,
    profession: "mesmer",
    attributeId: "mesmer.domination-magic",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 2,
    rechargeSeconds: 25,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "For 6 seconds, the next time target foe casts a spell that targets
    // a foe, the spell fails and you steal up to 5...14 Energy from that
    // foe" (#1475): the steal is the hex's, at rank 12.
    effects: [{ kind: "apply-status", statusId: "guilt", durationSeconds: { flat: 6 } }],
  },
  {
    id: "mesmer.shame",
    name: "Shame",
    gwId: 51,
    type: "hex",
    elite: false,
    profession: "mesmer",
    attributeId: "mesmer.domination-magic",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 2,
    rechargeSeconds: 30,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "For 6 seconds, the next time target foe casts a spell that targets
    // an ally, the spell fails and you steal up to 5...14 Energy from that
    // foe" (#1475).
    effects: [{ kind: "apply-status", statusId: "shame", durationSeconds: { flat: 6 } }],
  },
  {
    id: "mesmer.mistrust",
    name: "Mistrust",
    gwId: 979,
    type: "hex",
    elite: false,
    profession: "mesmer",
    attributeId: "mesmer.domination-magic",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 2,
    rechargeSeconds: 12,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "For 6 seconds, the next spell that target foe casts on one of your
    // allies fails and deals 10...60 damage to that foe and 75% of that
    // damage to all nearby foes" (PvP, #1475).
    effects: [{ kind: "apply-status", statusId: "mistrust", durationSeconds: { flat: 6 } }],
  },
  {
    id: "mesmer.fragility",
    name: "Fragility",
    gwId: 19,
    type: "hex",
    elite: false,
    profession: "mesmer",
    attributeId: "mesmer.illusion-magic",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 1,
    rechargeSeconds: 8,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "For 8...20 seconds, target and adjacent foes take 5...20 damage
    // each time they suffer or recover from a new condition" (PvP, #1475):
    // 18 s, its rank-12 value.
    effects: [
      {
        kind: "apply-status",
        statusId: "fragility",
        durationSeconds: {
          scaling: { attributeId: "mesmer.illusion-magic", atZero: 8, atTwelve: 17.6 },
        },
      },
      {
        kind: "splash",
        hits: "foes",
        radius: AREA_ADJACENT,
        maxTargets: undefined,
        effects: [
          {
            kind: "apply-status",
            statusId: "fragility",
            durationSeconds: {
              scaling: { attributeId: "mesmer.illusion-magic", atZero: 8, atTwelve: 17.6 },
            },
          },
        ],
      },
    ],
  },
  {
    id: "mesmer.panic",
    name: "Panic",
    gwId: 52,
    type: "hex",
    elite: true,
    profession: "mesmer",
    attributeId: "mesmer.domination-magic",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 1,
    rechargeSeconds: 15,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "For 1...10 seconds, target foe and all nearby foes are hexed with
    // Panic" (#1501): 8 s, its rank-12 value. The interrupt is the hex's.
    effects: [
      {
        kind: "apply-status",
        statusId: "panic",
        durationSeconds: {
          scaling: { attributeId: "mesmer.domination-magic", atZero: 1, atTwelve: 8.2 },
        },
      },
      {
        kind: "splash",
        hits: "foes",
        radius: AREA_NEARBY,
        maxTargets: undefined,
        effects: [
          {
            kind: "apply-status",
            statusId: "panic",
            durationSeconds: {
              scaling: { attributeId: "mesmer.domination-magic", atZero: 1, atTwelve: 8.2 },
            },
          },
        ],
      },
    ],
  },
  {
    id: "mesmer.wastrels-demise",
    name: "Wastrel's Demise",
    gwId: 1335,
    type: "hex",
    elite: false,
    profession: "mesmer",
    attributeId: "mesmer.domination-magic",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0.25,
    rechargeSeconds: 4,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "For 5 seconds, target foe is hexed with Wastrel's Demise" (#1501):
    // the pulses are the hex's.
    effects: [{ kind: "apply-status", statusId: "wastrels-demise", durationSeconds: { flat: 5 } }],
  },
  {
    id: "mesmer.epidemic",
    name: "Epidemic",
    gwId: 78,
    type: "spell",
    elite: false,
    profession: "mesmer",
    attributeId: undefined,
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0.25,
    rechargeSeconds: 5,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "Spread all negative conditions and their remaining durations from
    // target foe to all foes adjacent to your target" (#1501).
    effects: [{ kind: "spread-conditions", radius: AREA_ADJACENT }],
  },
  {
    id: "mesmer.spiritual-pain",
    name: "Spiritual Pain",
    gwId: 1336,
    type: "spell",
    elite: false,
    profession: "mesmer",
    attributeId: "mesmer.domination-magic",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 1,
    rechargeSeconds: 12,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "Target foe takes 5...40 damage. All hostile summoned creatures in
    // the area of that foe take 25...125 damage" (PvP): 33, and 105.
    effects: [
      {
        kind: "damage",
        type: "typeless",
        armorPenetration: 0,
        amount: { scaling: { attributeId: "mesmer.domination-magic", atZero: 5, atTwelve: 33 } },
      },
      {
        kind: "splash",
        hits: "foe-creatures",
        radius: AREA_IN_THE_AREA,
        maxTargets: undefined,
        effects: [
          {
            kind: "damage",
            type: "typeless",
            armorPenetration: 0,
            amount: {
              scaling: { attributeId: "mesmer.domination-magic", atZero: 25, atTwelve: 105 },
            },
          },
        ],
      },
    ],
  },
  /* ---------------------------------------------------------------------- */
  /* Mesmer staples (#1570), at their rank-12 values                        */
  /* ---------------------------------------------------------------------- */
  {
    id: "mesmer.power-leak",
    name: "Power Leak",
    gwId: 24,
    type: "spell",
    elite: false,
    profession: "mesmer",
    attributeId: "mesmer.domination-magic",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 0.25,
    rechargeSeconds: 20,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "If target foe is casting a spell or chant, that skill is interrupted
    // and target foe loses 3...17 Energy": 14.
    effects: [
      { kind: "interrupt", only: "spell-or-chant" },
      {
        kind: "if",
        condition: { kind: "interrupted" },
        effects: [
          {
            kind: "energy-loss",
            amount: {
              scaling: { attributeId: "mesmer.domination-magic", atZero: 3, atTwelve: 14.2 },
            },
          },
        ],
      },
    ],
  },
  {
    id: "mesmer.blackout",
    name: "Blackout",
    gwId: 29,
    type: "skill",
    elite: false,
    profession: "mesmer",
    attributeId: "mesmer.domination-magic",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 1,
    rechargeSeconds: 12,
    // "Touched target foe."
    touch: true,
    range: RANGE_MELEE,
    target: "single-enemy",
    attack: undefined,
    // "For 2...8 seconds, all of touched target foe's skills are disabled,
    // and all of your skills are disabled for 5 seconds": 7. A cast the
    // foe is in finishes: a disable is no interrupt.
    effects: [
      {
        kind: "disable-skill",
        which: "all",
        seconds: { scaling: { attributeId: "mesmer.domination-magic", atZero: 2, atTwelve: 6.8 } },
      },
      { kind: "disable-own-skills", which: "all", seconds: { flat: 5 } },
    ],
  },
  {
    id: "mesmer.shatter-hex",
    name: "Shatter Hex",
    gwId: 67,
    type: "spell",
    elite: false,
    profession: "mesmer",
    attributeId: "mesmer.domination-magic",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 1,
    rechargeSeconds: 10,
    range: RANGE_SPELL,
    target: "single-ally",
    attack: undefined,
    // "Remove a hex from target ally. If a hex is removed, foes near that
    // ally take 30...120 damage": 102, as Smite Hex's.
    effects: [
      { kind: "remove-status", category: "hex", count: 1 },
      {
        kind: "if",
        condition: { kind: "removed", category: "hex" },
        effects: [
          {
            kind: "splash",
            hits: "foes",
            radius: AREA_NEARBY,
            maxTargets: undefined,
            effects: [
              {
                kind: "damage",
                amount: {
                  scaling: { attributeId: "mesmer.domination-magic", atZero: 30, atTwelve: 102 },
                },
                type: "typeless",
                armorPenetration: 0,
              },
            ],
          },
        ],
      },
    ],
  },
  {
    id: "mesmer.psychic-instability",
    name: "Psychic Instability",
    gwId: 1057,
    type: "spell",
    elite: true,
    profession: "mesmer",
    attributeId: "mesmer.fast-casting",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0.25,
    rechargeSeconds: 20,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    failChanceUnless: { attributeId: "mesmer.fast-casting", rank: 5, chance: 0.5 },
    // "Interrupts the target foe's action. If that action is a skill, that
    // foe and all adjacent foes are knocked down for 2...3 seconds" (PvP):
    // 3. A swing is interrupted (#1709) but knocks no one down. It fails
    // half the time at Fast Casting 4 or less (#5315).
    effects: [
      { kind: "interrupt" },
      {
        kind: "if",
        condition: { kind: "interrupted" },
        effects: [
          { kind: "knockdown", durationSeconds: 3 },
          {
            kind: "splash",
            hits: "foes",
            radius: AREA_ADJACENT,
            maxTargets: undefined,
            effects: [{ kind: "knockdown", durationSeconds: 3 }],
          },
        ],
      },
    ],
  },
  {
    id: "mesmer.arcane-conundrum",
    name: "Arcane Conundrum",
    gwId: 36,
    type: "hex",
    elite: false,
    profession: "mesmer",
    attributeId: "mesmer.illusion-magic",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 2,
    rechargeSeconds: 30,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "For 5...15 seconds, spells cast by target foe and all adjacent foes
    // take twice as long to cast. When this hex ends, you gain 1...7
    // energy": 13 s, and 6 for each foe it caught.
    effects: [
      {
        kind: "apply-status",
        statusId: "arcane-conundrum",
        durationSeconds: {
          scaling: { attributeId: "mesmer.illusion-magic", atZero: 5, atTwelve: 13 },
        },
      },
      {
        kind: "splash",
        hits: "foes",
        radius: AREA_ADJACENT,
        maxTargets: undefined,
        effects: [
          {
            kind: "apply-status",
            statusId: "arcane-conundrum",
            durationSeconds: {
              scaling: { attributeId: "mesmer.illusion-magic", atZero: 5, atTwelve: 13 },
            },
          },
        ],
      },
    ],
  },

  /* ---------------------------------------------------------------------- */
  /* Mesmer staples 3 (#1627)                                               */
  /* ---------------------------------------------------------------------- */
  {
    id: "mesmer.ether-feast",
    name: "Ether Feast",
    gwId: 40,
    type: "spell",
    elite: false,
    profession: "mesmer",
    attributeId: "mesmer.inspiration-magic",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 1,
    rechargeSeconds: 8,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "Target foe loses 3 Energy. You are healed 20...65 for each point of
    // Energy lost": 56 a point.
    effects: [
      { kind: "energy-loss", amount: { flat: 3 } },
      {
        kind: "heal",
        received: "heal",
        amount: { scaling: { attributeId: "mesmer.inspiration-magic", atZero: 20, atTwelve: 56 } },
        recipient: "caster",
        perEnergyLost: true,
      },
    ],
  },
  {
    id: "mesmer.drain-delusions",
    name: "Drain Delusions",
    gwId: 1337,
    type: "spell",
    elite: false,
    profession: "mesmer",
    attributeId: "mesmer.inspiration-magic",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0.25,
    rechargeSeconds: 12,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "Remove one Mesmer hex from target foe. If a hex was removed in this
    // way, that foe loses 1...5 Energy and you gain 4 Energy for each point
    // lost": 4, so 16.
    effects: [
      { kind: "remove-status", category: "hex", count: 1, profession: "mesmer" },
      {
        kind: "if",
        condition: { kind: "removed", category: "hex" },
        effects: [
          {
            kind: "energy-loss",
            amount: {
              scaling: { attributeId: "mesmer.inspiration-magic", atZero: 1, atTwelve: 4.2 },
            },
          },
          { kind: "energy-gain", amount: { flat: 4 }, perEnergyLost: true },
        ],
      },
    ],
  },
  {
    id: "mesmer.signet-of-disruption",
    name: "Signet of Disruption",
    gwId: 860,
    type: "signet",
    elite: false,
    profession: "mesmer",
    attributeId: "mesmer.domination-magic",
    // A signet costs nothing: usable at 0 energy.
    cost: undefined,
    activationSeconds: 0.25,
    rechargeSeconds: 15,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "If target foe is casting a spell, the spell is interrupted and that
    // foe suffers 10...51 damage. If that foe is hexed, Signet of
    // Disruption can interrupt any non-spell skills": 43, for a spell
    // only, hexed or not.
    effects: [
      {
        kind: "if",
        condition: { kind: "target-has", category: "hex" },
        effects: [{ kind: "interrupt", only: "skill" }],
      },
      { kind: "interrupt", only: "spell" },
      {
        kind: "if",
        condition: { kind: "interrupted-spell" },
        effects: [
          {
            kind: "damage",
            amount: {
              scaling: { attributeId: "mesmer.domination-magic", atZero: 10, atTwelve: 42.8 },
            },
            type: "typeless",
            armorPenetration: 0,
          },
        ],
      },
    ],
  },
  {
    // The PvP split's numbers (gwId 3195): 10 energy, 10...92 damage.
    id: "mesmer.wandering-eye",
    name: "Wandering Eye",
    gwId: 2056,
    type: "hex",
    elite: false,
    profession: "mesmer",
    attributeId: "mesmer.illusion-magic",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 2,
    rechargeSeconds: 12,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    effects: [{ kind: "apply-status", statusId: "wandering-eye", durationSeconds: { flat: 4 } }],
  },
  {
    id: "mesmer.hex-eater-vortex",
    name: "Hex Eater Vortex",
    gwId: 1348,
    type: "spell",
    elite: true,
    profession: "mesmer",
    attributeId: "mesmer.domination-magic",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0.25,
    rechargeSeconds: 15,
    range: RANGE_SPELL,
    target: "single-ally",
    attack: undefined,
    // "Remove a hex from target ally. If a hex is removed in this way, foes
    // in the area of that ally take 30...90 damage and lose one
    // enchantment": 78.
    effects: [
      { kind: "remove-status", category: "hex", count: 1 },
      {
        kind: "if",
        condition: { kind: "removed", category: "hex" },
        effects: [
          {
            kind: "splash",
            hits: "foes",
            radius: AREA_IN_THE_AREA,
            maxTargets: undefined,
            effects: [
              {
                kind: "damage",
                amount: {
                  scaling: { attributeId: "mesmer.domination-magic", atZero: 30, atTwelve: 78 },
                },
                type: "typeless",
                armorPenetration: 0,
              },
              { kind: "remove-status", category: "enchantment", count: 1 },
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
    id: "mesmer.waste-not-want-not",
    name: "Waste Not, Want Not",
    gwId: 1995,
    type: "spell",
    elite: false,
    profession: "mesmer",
    attributeId: "mesmer.inspiration-magic",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0.25,
    rechargeSeconds: 15,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "If target foe is not casting a spell or attacking, you gain
    // 8...12...13 Energy."
    effects: [
      {
        kind: "if",
        condition: { kind: "not", condition: { kind: "target-casting-or-attacking" } },
        effects: [
          {
            kind: "energy-gain",
            amount: {
              scaling: { attributeId: "mesmer.inspiration-magic", atZero: 8, atTwelve: 12 },
            },
          },
        ],
      },
    ],
  },
  // Attribute hexes (#1765).
  {
    id: "mesmer.shatter-delusions",
    name: "Shatter Delusions",
    gwId: 27,
    type: "spell",
    elite: false,
    profession: "mesmer",
    attributeId: "mesmer.domination-magic",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0.25,
    rechargeSeconds: 10,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "Remove one Mesmer hex from target foe. If a hex is removed, that foe
    // takes 15...75 damage and all adjacent foes take 75% of that damage":
    // 63 and 47. PvP's 10 s recharge.
    effects: [
      { kind: "remove-status", category: "hex", count: 1, profession: "mesmer" },
      {
        kind: "if",
        condition: { kind: "removed", category: "hex" },
        effects: [
          {
            kind: "damage",
            amount: {
              scaling: { attributeId: "mesmer.domination-magic", atZero: 15, atTwelve: 63 },
            },
            type: "typeless",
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
                  scaling: {
                    attributeId: "mesmer.domination-magic",
                    atZero: 11.25,
                    atTwelve: 47.25,
                  },
                },
                type: "typeless",
                armorPenetration: 0,
              },
            ],
          },
        ],
      },
    ],
  },
  {
    id: "mesmer.illusion-of-weakness",
    name: "Illusion of Weakness",
    gwId: 32,
    type: "enchantment",
    elite: false,
    profession: "mesmer",
    attributeId: "mesmer.illusion-magic",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 2,
    rechargeSeconds: 30,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "You lose 50...240 Health" (#1789): health loss, not damage, so it
    // never ends the enchantment it comes with, which has no duration.
    effects: [
      {
        kind: "lose-health",
        amount: { scaling: { attributeId: "mesmer.illusion-magic", atZero: 50, atTwelve: 202 } },
        perRemovedOfProfession: undefined,
      },
      {
        kind: "apply-status",
        statusId: "illusion-of-weakness",
        durationSeconds: { flat: Number.POSITIVE_INFINITY },
      },
    ],
  },

  /* ---------------------------------------------------------------------- */
  /* 'N for each X' (#1760)                                                 */
  /* ---------------------------------------------------------------------- */

  {
    id: "mesmer.channeling",
    name: "Channeling",
    gwId: 38,
    type: "enchantment",
    elite: false,
    profession: "mesmer",
    attributeId: "mesmer.inspiration-magic",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 1,
    rechargeSeconds: 10,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "For 8...56 seconds, whenever you cast a spell, you gain 1 Energy for
    // each foe in the area": 46 s, its rank-12 value. The status gains.
    effects: [
      {
        kind: "apply-status",
        statusId: "channeling",
        durationSeconds: {
          scaling: { attributeId: "mesmer.inspiration-magic", atZero: 8, atTwelve: 46.4 },
        },
      },
    ],
  },

  /* ---------------------------------------------------------------------- */
  /* Caster staples (#1870), at their rank-12 values                        */
  /* ---------------------------------------------------------------------- */
  {
    id: "mesmer.ethereal-burden",
    name: "Ethereal Burden",
    gwId: 45,
    type: "hex",
    elite: false,
    profession: "mesmer",
    attributeId: "mesmer.illusion-magic",
    cost: { kind: "energy", amount: 15 },
    activationSeconds: 1.5,
    rechargeSeconds: 30,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "For 6...11...12 seconds, target foe moves 50% slower. When Ethereal
    // Burden ends, you gain 10...16...18 Energy": 11 s; the status gives it.
    effects: [
      {
        kind: "apply-status",
        statusId: "ethereal-burden",
        durationSeconds: {
          scaling: { attributeId: "mesmer.illusion-magic", atZero: 6, atTwelve: 10.8 },
        },
      },
    ],
  },
  {
    id: "mesmer.sum-of-all-fears",
    name: "Sum of All Fears",
    gwId: 1996,
    type: "hex",
    elite: false,
    profession: "mesmer",
    attributeId: "mesmer.illusion-magic",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 1.5,
    rechargeSeconds: 10,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "For 4...10...12 seconds, target foe moves, attacks, and casts spells
    // 33% slower": 10 s.
    effects: [
      {
        kind: "apply-status",
        statusId: "sum-of-all-fears",
        durationSeconds: {
          scaling: { attributeId: "mesmer.illusion-magic", atZero: 4, atTwelve: 10.4 },
        },
      },
    ],
  },

  /* ---------------------------------------------------------------------- */
  /* Caster staples 2 (#1872), at their rank-12 values                      */
  /* ---------------------------------------------------------------------- */
  {
    id: "mesmer.elemental-resistance",
    name: "Elemental Resistance",
    gwId: 72,
    type: "stance",
    elite: false,
    profession: "mesmer",
    attributeId: "mesmer.inspiration-magic",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 0,
    rechargeSeconds: 20,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "For 30...90 seconds": 78 s; the armor is the status's.
    effects: [
      {
        kind: "apply-status",
        statusId: "elemental-resistance",
        durationSeconds: {
          scaling: { attributeId: "mesmer.inspiration-magic", atZero: 30, atTwelve: 78 },
        },
      },
    ],
  },
  {
    id: "mesmer.physical-resistance",
    name: "Physical Resistance",
    gwId: 73,
    type: "stance",
    elite: false,
    profession: "mesmer",
    attributeId: "mesmer.inspiration-magic",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 0,
    rechargeSeconds: 20,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "For 30...90 seconds": 78 s; the armor is the status's.
    effects: [
      {
        kind: "apply-status",
        statusId: "physical-resistance",
        durationSeconds: {
          scaling: { attributeId: "mesmer.inspiration-magic", atZero: 30, atTwelve: 78 },
        },
      },
    ],
  },
  /* ---------------------------------------------------------------------- */
  /* Casting-state hexes (#1931)                                             */
  /* ---------------------------------------------------------------------- */

  {
    id: "mesmer.power-leech",
    name: "Power Leech",
    gwId: 803,
    type: "hex",
    elite: true,
    profession: "mesmer",
    attributeId: "mesmer.inspiration-magic",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0.25,
    rechargeSeconds: 20,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "If target foe is casting a Spell or Chant, that skill is interrupted.
    // For 10 seconds, whenever target foe casts a spell, you steal up to
    // 5...13...15 Energy." The hex goes on even when the interrupt is
    // prevented: what the foe was casting decides, read before it lands.
    effects: [
      { kind: "interrupt", only: "spell-or-chant" },
      {
        kind: "if",
        condition: { kind: "target-casting", spell: true, orChant: true },
        effects: [{ kind: "apply-status", statusId: "power-leech", durationSeconds: { flat: 10 } }],
      },
    ],
  },
  {
    id: "mesmer.power-flux",
    name: "Power Flux",
    gwId: 953,
    type: "hex",
    elite: true,
    profession: "mesmer",
    attributeId: "mesmer.domination-magic",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 0.25,
    rechargeSeconds: 15,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "If target foe is casting a Spell or Chant, that skill is interrupted
    // and target foe suffers -2 Energy degeneration for 4...9...10 seconds":
    // 9 s (8.8). The hex goes on even when the interrupt is prevented.
    effects: [
      { kind: "interrupt", only: "spell-or-chant" },
      {
        kind: "if",
        condition: { kind: "target-casting", spell: true, orChant: true },
        effects: [
          {
            kind: "apply-status",
            statusId: "power-flux",
            durationSeconds: {
              scaling: { attributeId: "mesmer.domination-magic", atZero: 4, atTwelve: 8.8 },
            },
          },
        ],
      },
    ],
  },
  {
    id: "mesmer.signet-of-illusions",
    name: "Signet of Illusions",
    gwId: 1346,
    type: "signet",
    elite: true,
    profession: "mesmer",
    attributeId: "mesmer.illusion-magic",
    cost: undefined,
    activationSeconds: 2,
    rechargeSeconds: 5,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "Your next 1...3...3 non-Illusion spells use your Illusion attribute"
    // (#1929): no duration, it lasts until its 3 are spent.
    effects: [
      {
        kind: "apply-status",
        statusId: "signet-of-illusions",
        durationSeconds: { flat: Number.POSITIVE_INFINITY },
      },
    ],
  },
  {
    id: "mesmer.inspired-enchantment",
    name: "Inspired Enchantment",
    gwId: 21,
    type: "spell",
    elite: false,
    profession: "mesmer",
    attributeId: "mesmer.inspiration-magic",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 1,
    rechargeSeconds: 0,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "Remove an enchantment from target foe and gain 3...15 Energy. For 20
    // seconds, Inspired Enchantment is replaced with the enchantment removed from target
    // foe" (#1928). Nothing removed: no Energy, no copy.
    effects: [
      { kind: "remove-status", category: "enchantment", count: 1 },
      {
        kind: "if",
        condition: { kind: "removed", category: "enchantment" },
        effects: [
          {
            kind: "energy-gain",
            amount: {
              scaling: { attributeId: "mesmer.inspiration-magic", atZero: 3, atTwelve: 12.6 },
            },
          },
          { kind: "copy-removed", seconds: 20 },
        ],
      },
    ],
  },
  {
    id: "mesmer.revealed-enchantment",
    name: "Revealed Enchantment",
    gwId: 1048,
    type: "spell",
    elite: false,
    profession: "mesmer",
    attributeId: "mesmer.inspiration-magic",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 1,
    rechargeSeconds: 0,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "Remove an enchantment from target foe and gain 3...15 Energy. For 20
    // seconds, Revealed Enchantment is replaced with the enchantment removed from target
    // foe" (#1928). Nothing removed: no Energy, no copy.
    effects: [
      { kind: "remove-status", category: "enchantment", count: 1 },
      {
        kind: "if",
        condition: { kind: "removed", category: "enchantment" },
        effects: [
          {
            kind: "energy-gain",
            amount: {
              scaling: { attributeId: "mesmer.inspiration-magic", atZero: 3, atTwelve: 12.6 },
            },
          },
          { kind: "copy-removed", seconds: 20 },
        ],
      },
    ],
  },
  {
    id: "mesmer.inspired-hex",
    name: "Inspired Hex",
    gwId: 22,
    type: "spell",
    elite: false,
    profession: "mesmer",
    attributeId: "mesmer.inspiration-magic",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 1,
    rechargeSeconds: 0,
    range: RANGE_SPELL,
    target: "single-ally",
    attack: undefined,
    // "Remove a hex from target ally and gain 4...10 Energy. For 20 seconds,
    // Inspired Hex is replaced with the hex that was removed" (#1928).
    effects: [
      { kind: "remove-status", category: "hex", count: 1 },
      {
        kind: "if",
        condition: { kind: "removed", category: "hex" },
        effects: [
          {
            kind: "energy-gain",
            amount: {
              scaling: { attributeId: "mesmer.inspiration-magic", atZero: 4, atTwelve: 8.8 },
            },
          },
          { kind: "copy-removed", seconds: 20 },
        ],
      },
    ],
  },
  {
    id: "mesmer.revealed-hex",
    name: "Revealed Hex",
    gwId: 1049,
    type: "spell",
    elite: false,
    profession: "mesmer",
    attributeId: "mesmer.inspiration-magic",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 1,
    rechargeSeconds: 0,
    range: RANGE_SPELL,
    target: "single-ally",
    attack: undefined,
    // "Remove a hex from target ally and gain 4...10 Energy. For 20 seconds,
    // Revealed Hex is replaced with the hex that was removed" (#1928).
    effects: [
      { kind: "remove-status", category: "hex", count: 1 },
      {
        kind: "if",
        condition: { kind: "removed", category: "hex" },
        effects: [
          {
            kind: "energy-gain",
            amount: {
              scaling: { attributeId: "mesmer.inspiration-magic", atZero: 4, atTwelve: 8.8 },
            },
          },
          { kind: "copy-removed", seconds: 20 },
        ],
      },
    ],
  },
  {
    id: "mesmer.arcane-thievery",
    name: "Arcane Thievery",
    gwId: 81,
    type: "spell",
    elite: false,
    profession: "mesmer",
    attributeId: "mesmer.domination-magic",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 1,
    rechargeSeconds: 0,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "For 5...35 seconds, one random spell is disabled for target foe, and
    // Arcane Thievery is replaced by that spell" (#1928).
    effects: [
      {
        kind: "disable-skill",
        which: "random-spell",
        seconds: {
          scaling: { attributeId: "mesmer.domination-magic", atZero: 5, atTwelve: 29 },
        },
      },
      { kind: "copy-disabled", which: "random-spell" },
    ],
  },
  {
    id: "mesmer.arcane-larceny",
    name: "Arcane Larceny",
    gwId: 1062,
    type: "spell",
    elite: false,
    profession: "mesmer",
    attributeId: "mesmer.domination-magic",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 1,
    rechargeSeconds: 0,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "For 5...35 seconds, one random spell is disabled for target foe, and
    // Arcane Larceny is replaced by that spell" (#1928).
    effects: [
      {
        kind: "disable-skill",
        which: "random-spell",
        seconds: {
          scaling: { attributeId: "mesmer.domination-magic", atZero: 5, atTwelve: 29 },
        },
      },
      { kind: "copy-disabled", which: "random-spell" },
    ],
  },
  /* ---------------------------------------------------------------------- */
  /* Party-wide condition and hex moves (#1954)                              */
  /* ---------------------------------------------------------------------- */

  {
    id: "mesmer.mirror-of-disenchantment",
    name: "Mirror of Disenchantment",
    // The base record; its numbers are the PvP split's (3194), 10e, 20 s.
    gwId: 1349,
    type: "spell",
    elite: false,
    profession: "mesmer",
    attributeId: undefined,
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 1,
    rechargeSeconds: 20,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "Remove one enchantment from target foe. All of that foe's party
    // members also lose that same enchantment": the party is the team, at
    // any distance, its minions and spirits included.
    effects: [
      { kind: "remove-status", category: "enchantment", count: 1 },
      {
        kind: "splash",
        hits: "foes",
        radius: Infinity,
        maxTargets: undefined,
        effects: [
          { kind: "remove-status", category: "enchantment", count: 1, sameAsRemoved: true },
        ],
      },
    ],
  },
  {
    id: "mesmer.extend-conditions",
    name: "Extend Conditions",
    gwId: 1333,
    type: "spell",
    elite: true,
    profession: "mesmer",
    attributeId: "mesmer.inspiration-magic",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0.25,
    rechargeSeconds: 5,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "Spread all conditions from target foe to all foes near your target.
    // The durations of those conditions are increased by 5...100%
    // (maximum 30 seconds)." The target's own are unchanged.
    effects: [
      {
        kind: "spread-conditions",
        radius: AREA_NEARBY,
        extendPercent: {
          scaling: { attributeId: "mesmer.inspiration-magic", atZero: 5, atTwelve: 81 },
        },
        maxSeconds: 30,
      },
    ],
  },
  {
    id: "mesmer.hex-eater-signet",
    name: "Hex Eater Signet",
    gwId: 1059,
    type: "signet",
    elite: false,
    profession: "mesmer",
    attributeId: "mesmer.inspiration-magic",
    cost: undefined,
    activationSeconds: 1,
    rechargeSeconds: 15,
    // "Remove all hexes from target touched ally."
    touch: true,
    range: RANGE_MELEE,
    target: "single-ally",
    attack: undefined,
    // "Target touched ally and up to 2...5 adjacent allies each lose one
    // hex. You gain 1...4 Energy for each hex removed this way." An
    // unhexed neighbour takes no slot.
    effects: [
      { kind: "remove-status", category: "hex", count: 1 },
      {
        kind: "splash",
        hits: "allies",
        radius: AREA_ADJACENT,
        maxTargets: {
          scaling: { attributeId: "mesmer.inspiration-magic", atZero: 2, atTwelve: 4.4 },
        },
        onlyBearing: "hex",
        effects: [{ kind: "remove-status", category: "hex", count: 1 }],
      },
      {
        kind: "energy-gain",
        amount: { scaling: { attributeId: "mesmer.inspiration-magic", atZero: 1, atTwelve: 3.4 } },
        perRemoved: "hex",
      },
    ],
  },
  {
    id: "mesmer.arcane-mimicry",
    name: "Arcane Mimicry",
    gwId: 65,
    type: "spell",
    elite: false,
    profession: "mesmer",
    // GW1's "No Attribute": any mesmer can use it.
    attributeId: undefined,
    cost: { kind: "energy", amount: 15 },
    activationSeconds: 2,
    rechargeSeconds: 60,
    range: RANGE_SPELL,
    target: "single-other-ally",
    attack: undefined,
    // "For 20 seconds, Arcane Mimicry becomes the non-form elite skill from
    // target other ally" (#1965). None: no copy, and it recharges.
    effects: [{ kind: "copy-elite", seconds: { flat: 20 } }],
  },
  {
    id: "mesmer.distortion",
    name: "Distortion",
    gwId: 11,
    type: "stance",
    elite: false,
    profession: "mesmer",
    attributeId: "mesmer.illusion-magic",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0,
    rechargeSeconds: 8,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "For 1...5 seconds, you have a 75% chance to block attacks" (#1974):
    // 4 s, its rank-12 value. Each block's 2 Energy is the status's.
    effects: [
      {
        kind: "apply-status",
        statusId: "distortion",
        durationSeconds: {
          scaling: { attributeId: "mesmer.illusion-magic", atZero: 1, atTwelve: 4.2 },
        },
      },
    ],
  },

  /* ---------------------------------------------------------------------- */
  /* Mesmer energy and utility (#2132)                                      */
  /* ---------------------------------------------------------------------- */

  {
    id: "mesmer.ether-signet",
    name: "Ether Signet",
    gwId: 881,
    type: "signet",
    elite: false,
    profession: "mesmer",
    attributeId: "mesmer.inspiration-magic",
    // A signet costs nothing: usable at 0 energy.
    cost: undefined,
    activationSeconds: 1,
    rechargeSeconds: 45,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "If you have less than 5...10 Energy, gain 10...20 Energy": 9 and
    // 18. At 9 or more it does nothing, and recharges all the same.
    effects: [
      {
        kind: "if",
        condition: {
          kind: "caster-energy-below",
          amount: { scaling: { attributeId: "mesmer.inspiration-magic", atZero: 5, atTwelve: 9 } },
        },
        effects: [
          {
            kind: "energy-gain",
            amount: {
              scaling: { attributeId: "mesmer.inspiration-magic", atZero: 10, atTwelve: 18 },
            },
          },
        ],
      },
    ],
  },
  {
    id: "mesmer.lyssas-aura",
    name: "Lyssa's Aura",
    gwId: 813,
    type: "enchantment",
    elite: true,
    profession: "mesmer",
    attributeId: "mesmer.inspiration-magic",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 1,
    rechargeSeconds: 30,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "For 10 seconds, you have +0...5 Energy regeneration. This
    // enchantment reapplies itself every time you cast a spell on a foe":
    // +4, its rank-12 value. The renewal is the status's.
    effects: [{ kind: "apply-status", statusId: "lyssas-aura", durationSeconds: { flat: 10 } }],
  },
  {
    id: "mesmer.persistence-of-memory",
    name: "Persistence of Memory",
    gwId: 1338,
    type: "enchantment",
    elite: false,
    profession: "mesmer",
    attributeId: "mesmer.fast-casting",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 1,
    rechargeSeconds: 20,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "For 5...20 seconds, whenever a spell you cast is interrupted, that
    // spell is instantly recharged": 17 s. The recharge is the status's.
    effects: [
      {
        kind: "apply-status",
        statusId: "persistence-of-memory",
        durationSeconds: {
          scaling: { attributeId: "mesmer.fast-casting", atZero: 5, atTwelve: 17 },
        },
      },
    ],
  },
  {
    id: "mesmer.power-return",
    name: "Power Return",
    gwId: 931,
    type: "spell",
    elite: false,
    profession: "mesmer",
    attributeId: "mesmer.fast-casting",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0.25,
    rechargeSeconds: 7,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "If target foe is casting a spell or chant, that skill is interrupted
    // and target foe gains 10...5 Energy": 6, fewer the higher the rank.
    effects: [
      { kind: "interrupt", only: "spell-or-chant" },
      {
        kind: "if",
        condition: { kind: "interrupted" },
        effects: [
          {
            kind: "energy-gain",
            toTarget: true,
            amount: { scaling: { attributeId: "mesmer.fast-casting", atZero: 10, atTwelve: 6 } },
          },
        ],
      },
    ],
  },
  {
    id: "mesmer.signet-of-midnight",
    name: "Signet of Midnight",
    gwId: 58,
    type: "signet",
    elite: true,
    profession: "mesmer",
    // GW1's "No Attribute": any mesmer can use it, and its 15 s is flat.
    attributeId: undefined,
    // A signet costs nothing: usable at 0 energy.
    cost: undefined,
    activationSeconds: 2,
    rechargeSeconds: 10,
    // "Target touched foe."
    touch: true,
    range: RANGE_MELEE,
    target: "single-enemy",
    attack: undefined,
    // "You and target touched foe become Blinded for 15 seconds."
    effects: [
      { kind: "apply-status", statusId: "blind", durationSeconds: { flat: 15 } },
      { kind: "caster-gains-status", statusId: "blind", durationSeconds: 15 },
    ],
  },
  /* ---------------------------------------------------------------------- */
  /* Mesmer interrupts (#2165)                                              */
  /* ---------------------------------------------------------------------- */
  {
    id: "mesmer.power-lock",
    name: "Power Lock",
    gwId: 1994,
    type: "spell",
    elite: false,
    profession: "mesmer",
    attributeId: "mesmer.domination-magic",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0.25,
    rechargeSeconds: 20,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "If target foe is casting a spell or chant, that skill is
    // interrupted and disabled for an additional 5...13 seconds": 11 s.
    effects: [
      { kind: "interrupt", only: "spell-or-chant" },
      {
        kind: "disable-skill",
        which: "interrupted",
        seconds: { scaling: { attributeId: "mesmer.domination-magic", atZero: 5, atTwelve: 11.4 } },
      },
    ],
  },
  {
    id: "mesmer.signet-of-distraction",
    name: "Signet of Distraction",
    gwId: 1992,
    type: "signet",
    elite: false,
    profession: "mesmer",
    attributeId: "mesmer.domination-magic",
    // A signet costs nothing: usable at 0 energy.
    cost: undefined,
    activationSeconds: 0.25,
    rechargeSeconds: 15,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "If target foe is casting a spell, that spell is interrupted and
    // disabled for 1...5 seconds for each signet you have equipped": 4 s
    // each, this one counted.
    effects: [
      { kind: "interrupt", only: "spell" },
      {
        kind: "disable-skill",
        which: "interrupted",
        seconds: { scaling: { attributeId: "mesmer.domination-magic", atZero: 1, atTwelve: 4.2 } },
        perOwnSignet: true,
      },
    ],
  },
  {
    id: "mesmer.complicate",
    name: "Complicate",
    gwId: 932,
    type: "spell",
    elite: false,
    profession: "mesmer",
    attributeId: "mesmer.domination-magic",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 0.25,
    rechargeSeconds: 20,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "If target foe is using a skill, that skill is interrupted and
    // disabled for target foe and all foes in the area for an additional
    // 5...12 seconds": 11 s, for each foe in the area that holds it.
    effects: [
      { kind: "interrupt", only: "skill" },
      { kind: "disable-skill", which: "interrupted", seconds: COMPLICATE_DISABLE },
      {
        kind: "if",
        condition: { kind: "interrupted" },
        effects: [
          {
            kind: "splash",
            hits: "foes",
            radius: AREA_IN_THE_AREA,
            maxTargets: undefined,
            effects: [
              { kind: "disable-skill", which: "centre-interrupted", seconds: COMPLICATE_DISABLE },
            ],
          },
        ],
      },
    ],
  },
  {
    id: "mesmer.web-of-disruption",
    name: "Web of Disruption",
    // The base record; its numbers are the PvP split's (3386), 10 energy.
    gwId: 1344,
    type: "hex",
    elite: false,
    profession: "mesmer",
    // GW1's "No Attribute": its 10 s is flat.
    attributeId: undefined,
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 0.25,
    rechargeSeconds: 15,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "Interrupt target foe. For 10 seconds, target foe is hexed with Web
    // of Disruption. When this hex ends, that foe is interrupted again."
    effects: [
      { kind: "interrupt" },
      { kind: "apply-status", statusId: "web-of-disruption", durationSeconds: { flat: 10 } },
    ],
  },
  /* ---------------------------------------------------------------------- */
  /* Mesmer staples 5 (#2231)                                               */
  /* ---------------------------------------------------------------------- */
  {
    id: "mesmer.energy-drain",
    name: "Energy Drain",
    gwId: 79,
    type: "spell",
    elite: true,
    profession: "mesmer",
    attributeId: "mesmer.inspiration-magic",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 1,
    rechargeSeconds: 20,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "Target foe loses 2...9 Energy. You gain 3 Energy for each point of
    // Energy lost."
    effects: [
      {
        kind: "energy-loss",
        amount: { scaling: { attributeId: "mesmer.inspiration-magic", atZero: 2, atTwelve: 7.6 } },
      },
      { kind: "energy-gain", amount: { flat: 3 }, perEnergyLost: true },
    ],
  },
  {
    id: "mesmer.signet-of-weariness",
    name: "Signet of Weariness",
    gwId: 59,
    type: "signet",
    elite: false,
    profession: "mesmer",
    attributeId: "mesmer.domination-magic",
    cost: undefined,
    activationSeconds: 2,
    rechargeSeconds: 30,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "Target foe and all nearby foes lose 3...8 Energy and suffer from
    // Weakness for 1...12 seconds."
    effects: [
      ...WEARINESS,
      {
        kind: "splash",
        hits: "foes",
        radius: AREA_NEARBY,
        maxTargets: undefined,
        effects: WEARINESS,
      },
    ],
  },
  {
    id: "mesmer.conjure-nightmare",
    name: "Conjure Nightmare",
    gwId: 859,
    type: "hex",
    elite: false,
    profession: "mesmer",
    attributeId: "mesmer.illusion-magic",
    cost: { kind: "energy", amount: 15 },
    activationSeconds: 1,
    rechargeSeconds: 5,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "For 2...16 seconds, target foe suffers -8 Health degeneration."
    effects: [
      {
        kind: "apply-status",
        statusId: "conjure-nightmare",
        durationSeconds: {
          scaling: { attributeId: "mesmer.illusion-magic", atZero: 2, atTwelve: 13.2 },
        },
      },
    ],
  },
  {
    id: "mesmer.images-of-remorse",
    name: "Images of Remorse",
    gwId: 899,
    type: "hex",
    elite: false,
    profession: "mesmer",
    attributeId: "mesmer.illusion-magic",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 1,
    rechargeSeconds: 5,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "For 5...10 seconds, target foe suffers -1...3 Health degeneration.
    // If that foe was attacking, that foe takes 10...52 damage."
    effects: [
      {
        kind: "if",
        condition: { kind: "target-attacking" },
        effects: [
          {
            kind: "damage",
            amount: {
              scaling: { attributeId: "mesmer.illusion-magic", atZero: 10, atTwelve: 43.6 },
            },
            type: "typeless",
            armorPenetration: 0,
          },
        ],
      },
      {
        kind: "apply-status",
        statusId: "images-of-remorse",
        durationSeconds: {
          scaling: { attributeId: "mesmer.illusion-magic", atZero: 5, atTwelve: 9 },
        },
      },
    ],
  },
  {
    id: "mesmer.confusing-images",
    name: "Confusing Images",
    gwId: 2137,
    type: "hex",
    elite: false,
    profession: "mesmer",
    attributeId: "mesmer.illusion-magic",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 1,
    rechargeSeconds: 20,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "For 2...10 seconds, target foe takes twice as long to activate
    // non-attack skills."
    effects: [
      {
        kind: "apply-status",
        statusId: "confusing-images",
        durationSeconds: {
          scaling: { attributeId: "mesmer.illusion-magic", atZero: 2, atTwelve: 8.4 },
        },
      },
    ],
  },
  {
    id: "mesmer.discharge-enchantment",
    name: "Discharge Enchantment",
    gwId: 1347,
    type: "spell",
    elite: false,
    profession: "mesmer",
    attributeId: "mesmer.inspiration-magic",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 1,
    rechargeSeconds: 15,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "Remove one enchantment from target foe. If that foe is hexed, this
    // skill recharges 20...50% faster": 44%, its rank-12 fraction.
    effects: [
      { kind: "remove-status", category: "enchantment", count: 1 },
      {
        kind: "if",
        condition: { kind: "target-has", category: "hex" },
        effects: [{ kind: "recharge-faster", fraction: 0.44 }],
      },
    ],
  },
  {
    id: "mesmer.expel-hexes",
    name: "Expel Hexes",
    gwId: 954,
    type: "spell",
    elite: true,
    profession: "mesmer",
    // GW1's "No Attribute".
    attributeId: undefined,
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 1,
    rechargeSeconds: 8,
    range: RANGE_SPELL,
    target: "single-ally",
    attack: undefined,
    // "Remove up to 2 hexes from target ally."
    effects: [{ kind: "remove-status", category: "hex", count: 2 }],
  },
  /* ---------------------------------------------------------------------- */
  /* Count conditions (#2247), at their rank-12 values                       */
  /* ---------------------------------------------------------------------- */
  {
    id: "mesmer.accumulated-pain",
    name: "Accumulated Pain",
    gwId: 1052,
    type: "spell",
    elite: false,
    profession: "mesmer",
    attributeId: "mesmer.illusion-magic",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 2,
    rechargeSeconds: 15,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // PvP: "Target foe takes 10...35 damage. If target foe is suffering
    // from 2 or more hexes, that foe suffers a Deep Wound for 5...20
    // seconds": 30 and 17 s. Hexes from anyone count.
    effects: [
      {
        kind: "damage",
        amount: { scaling: { attributeId: "mesmer.illusion-magic", atZero: 10, atTwelve: 30 } },
        type: "typeless",
        armorPenetration: 0,
      },
      {
        kind: "if",
        condition: {
          kind: "count-at-least",
          count: { kind: "statuses", on: "target", categories: ["hex"] },
          atLeast: 2,
        },
        effects: [
          {
            kind: "apply-status",
            statusId: "deep-wound",
            durationSeconds: {
              scaling: { attributeId: "mesmer.illusion-magic", atZero: 5, atTwelve: 17 },
            },
          },
        ],
      },
    ],
  },
  {
    id: "mesmer.lyssas-balance",
    name: "Lyssa's Balance",
    gwId: 877,
    type: "spell",
    elite: false,
    profession: "mesmer",
    attributeId: undefined,
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 1,
    rechargeSeconds: 15,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "Target foe loses one enchantment. If you have more enchantments than
    // target foe, this skill has no effect": as many still strips.
    effects: [
      {
        kind: "if",
        condition: {
          kind: "count-at-most",
          count: { kind: "statuses", on: "caster", categories: ["enchantment"] },
          than: { kind: "statuses", on: "target", categories: ["enchantment"] },
        },
        effects: [{ kind: "remove-status", category: "enchantment", count: 1 }],
      },
    ],
  },
  /* ---------------------------------------------------------------------- */
  /* Condition movement (#2259), at their rank-12 values                    */
  /* ---------------------------------------------------------------------- */
  {
    id: "mesmer.fevered-dreams",
    name: "Fevered Dreams",
    gwId: 55,
    type: "hex",
    elite: true,
    profession: "mesmer",
    attributeId: "mesmer.illusion-magic",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 1,
    rechargeSeconds: 15,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // PvP: "For 5...15 seconds, whenever target foe suffers from a new
    // condition, all foes in the area suffer from that condition as well":
    // 13 s. The PvE Daze is not the PvP skill's.
    effects: [
      {
        kind: "apply-status",
        statusId: "fevered-dreams",
        durationSeconds: {
          scaling: { attributeId: "mesmer.illusion-magic", atZero: 5, atTwelve: 13 },
        },
      },
    ],
  },
  {
    id: "mesmer.keystone-signet",
    name: "Keystone Signet",
    gwId: 63,
    type: "signet",
    elite: true,
    profession: "mesmer",
    attributeId: "mesmer.fast-casting",
    // A signet costs nothing: usable at 0 energy.
    cost: undefined,
    activationSeconds: 1,
    rechargeSeconds: 15,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "All of your signets except Keystone Signet are recharged. For 20
    // seconds, the next 0...6 times you use a signet that targets a foe,
    // all other foes adjacent to your target take 15...60 damage and are
    // interrupted": the status counts them.
    effects: [
      { kind: "recharge-others", which: "signet" },
      { kind: "apply-status", statusId: "keystone-signet", durationSeconds: { flat: 20 } },
    ],
  },
  /* ---------------------------------------------------------------------- */
  /* Staples (#2278), at their rank-12 values                               */
  /* ---------------------------------------------------------------------- */
  {
    id: "mesmer.mantra-of-recall",
    name: "Mantra of Recall",
    gwId: 82,
    type: "enchantment",
    elite: true,
    profession: "mesmer",
    attributeId: "mesmer.inspiration-magic",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 1,
    rechargeSeconds: 30,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "For 20 seconds, you gain no benefit from it. You gain 10...25 Energy
    // when Mantra of Recall ends." The gain is the enchantment's own end.
    effects: [
      { kind: "apply-status", statusId: "mantra-of-recall", durationSeconds: { flat: 20 } },
    ],
  },
  /* ---------------------------------------------------------------------- */
  /* Source-targets triggers, signet lockout, interrupted copies (#2290)     */
  /* ---------------------------------------------------------------------- */
  {
    id: "mesmer.mind-wrack",
    name: "Mind Wrack",
    // The base record; its numbers are the PvP split's (2734).
    gwId: 49,
    type: "hex",
    elite: false,
    profession: "mesmer",
    attributeId: "mesmer.domination-magic",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 1,
    rechargeSeconds: 7,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "For 5...40 seconds, whenever this foe is the target of one of your
    // non-hex Mesmer skills, that foe loses 1 Energy." The rest is the hex's.
    effects: [
      {
        kind: "apply-status",
        statusId: "mind-wrack",
        durationSeconds: {
          scaling: { attributeId: "mesmer.domination-magic", atZero: 5, atTwelve: 33 },
        },
      },
    ],
  },
  {
    id: "mesmer.ignorance",
    name: "Ignorance",
    gwId: 35,
    type: "hex",
    elite: false,
    profession: "mesmer",
    attributeId: "mesmer.domination-magic",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 1,
    rechargeSeconds: 10,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "For 8...20 seconds target foe cannot use signets."
    effects: [
      {
        kind: "apply-status",
        statusId: "ignorance",
        durationSeconds: {
          scaling: { attributeId: "mesmer.domination-magic", atZero: 8, atTwelve: 17.6 },
        },
      },
    ],
  },
  {
    id: "mesmer.simple-thievery",
    name: "Simple Thievery",
    gwId: 1350,
    type: "spell",
    elite: true,
    profession: "mesmer",
    attributeId: "mesmer.domination-magic",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 0.25,
    rechargeSeconds: 10,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "Interrupt target foe's action. If that action was a skill, that skill
    // is disabled for 5...20 seconds, and Simple Thievery is replaced by
    // that skill": a plain swing interrupted disables and copies nothing.
    effects: [
      { kind: "interrupt" },
      {
        kind: "disable-skill",
        which: "interrupted",
        seconds: {
          scaling: { attributeId: "mesmer.domination-magic", atZero: 5, atTwelve: 17 },
        },
      },
      { kind: "copy-disabled", which: "interrupted" },
    ],
  },
  {
    id: "mesmer.enchanters-conundrum",
    name: "Enchanter's Conundrum",
    gwId: 1345,
    type: "hex",
    elite: true,
    profession: "mesmer",
    attributeId: "mesmer.domination-magic",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 2,
    rechargeSeconds: 20,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // PvP (#2291): "For 10 seconds, target foe casts enchantments
    // 100...200% slower. If target foe is not under the effects of an
    // enchantment when this hex is applied, that foe takes 10...100 damage
    // and all adjacent foes take 75% of that damage": 82 and 61, read
    // before the hex lands; the splash's curve sits a quarter low, so its
    // rounding is 75% rounded down at every rank.
    effects: [
      {
        kind: "if",
        condition: { kind: "not", condition: { kind: "target-has", category: "enchantment" } },
        effects: [
          {
            kind: "damage",
            amount: {
              scaling: { attributeId: "mesmer.domination-magic", atZero: 10, atTwelve: 82 },
            },
            type: "typeless",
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
                  scaling: {
                    attributeId: "mesmer.domination-magic",
                    atZero: 7.25,
                    atTwelve: 61.25,
                  },
                },
                type: "typeless",
                armorPenetration: 0,
              },
            ],
          },
        ],
      },
      {
        kind: "apply-status",
        statusId: "enchanters-conundrum",
        durationSeconds: { flat: 10 },
      },
    ],
  },
  /* ---------------------------------------------------------------------- */
  /* Staples (#2287), at their rank-12 values                               */
  /* ---------------------------------------------------------------------- */
  {
    id: "mesmer.ether-lord",
    name: "Ether Lord",
    gwId: 41,
    type: "hex",
    elite: false,
    profession: "mesmer",
    attributeId: "mesmer.inspiration-magic",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 2,
    rechargeSeconds: 20,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "You lose all Energy. For 5...10 seconds, target foe suffers -1...3
    // Energy degeneration, and you experience +1...3 Energy regeneration":
    // the cost is paid first, then the rest goes.
    effects: [
      { kind: "drain-own-energy" },
      { kind: "apply-status", statusId: "ether-lord", durationSeconds: ETHER_LORD_SECONDS },
      {
        kind: "apply-status",
        statusId: "ether-lord-regeneration",
        durationSeconds: ETHER_LORD_SECONDS,
        on: "caster",
      },
    ],
  },
  {
    id: "mesmer.spirit-of-failure",
    name: "Spirit of Failure",
    gwId: 48,
    type: "hex",
    elite: false,
    profession: "mesmer",
    attributeId: "mesmer.inspiration-magic",
    cost: { kind: "energy", amount: 15 },
    activationSeconds: 3,
    rechargeSeconds: 20,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "For 30 seconds, target foe has a 25% chance to miss with attacks.
    // You gain 1...3 Energy whenever that foe fails to hit in combat."
    effects: [
      { kind: "apply-status", statusId: "spirit-of-failure", durationSeconds: { flat: 30 } },
    ],
  },
  {
    id: "mesmer.spirit-shackles",
    name: "Spirit Shackles",
    gwId: 66,
    type: "hex",
    elite: false,
    profession: "mesmer",
    attributeId: "mesmer.inspiration-magic",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 3,
    rechargeSeconds: 8,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "For 5...20 seconds, target foe loses 5 Energy whenever that foe attacks."
    effects: [
      {
        kind: "apply-status",
        statusId: "spirit-shackles",
        durationSeconds: {
          scaling: { attributeId: "mesmer.inspiration-magic", atZero: 5, atTwelve: 17 },
        },
      },
    ],
  },
  {
    id: "mesmer.soothing-images",
    name: "Soothing Images",
    gwId: 56,
    type: "hex",
    elite: false,
    profession: "mesmer",
    attributeId: "mesmer.illusion-magic",
    cost: { kind: "energy", amount: 15 },
    activationSeconds: 2,
    rechargeSeconds: 8,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "For 8...20 seconds, target foe and all adjacent foes cannot gain
    // adrenaline": what each holds already stays.
    effects: [
      {
        kind: "apply-status",
        statusId: "soothing-images",
        durationSeconds: SOOTHING_IMAGES_SECONDS,
      },
      {
        kind: "splash",
        hits: "foes",
        radius: AREA_ADJACENT,
        maxTargets: undefined,
        effects: [
          {
            kind: "apply-status",
            statusId: "soothing-images",
            durationSeconds: SOOTHING_IMAGES_SECONDS,
          },
        ],
      },
    ],
  },
  {
    id: "mesmer.psychic-distraction",
    name: "Psychic Distraction",
    gwId: 1053,
    type: "spell",
    elite: true,
    profession: "mesmer",
    attributeId: "mesmer.domination-magic",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 0.25,
    rechargeSeconds: 2,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "All of your other skills are disabled for 8 seconds. If target foe
    // is using a skill, that skill is interrupted and disabled for an
    // additional 5...12 seconds."
    effects: [
      { kind: "disable-own-skills", which: "others", seconds: { flat: 8 } },
      { kind: "interrupt", only: "skill" },
      {
        kind: "disable-skill",
        which: "interrupted",
        seconds: { scaling: { attributeId: "mesmer.domination-magic", atZero: 5, atTwelve: 10.6 } },
      },
    ],
  },
  {
    id: "mesmer.chaos-storm",
    name: "Chaos Storm",
    gwId: 77,
    type: "spell",
    elite: false,
    profession: "mesmer",
    attributeId: "mesmer.domination-magic",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 2,
    rechargeSeconds: 30,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "Create a Chaos Storm at target foe's location that lasts for 10
    // seconds. Each second, foes adjacent to this location take 5...25
    // damage and lose 0...2 Energy": it stays where the foe stood as the
    // cast ended, as Maelstrom's.
    effects: [
      {
        kind: "create-ground-effect",
        anchor: "target",
        durationSeconds: { flat: 10 },
        act: {
          kind: "pulse",
          pulse: {
            count: 10,
            everySeconds: 1,
            delaySeconds: 0,
            area: {
              radius: AREA_ADJACENT,
              origin: "caster",
              affects: "enemies",
              maxTargets: undefined,
              includesCaster: false,
            },
            effects: [
              {
                kind: "damage",
                amount: {
                  scaling: { attributeId: "mesmer.domination-magic", atZero: 5, atTwelve: 21 },
                },
                type: "typeless",
                armorPenetration: 0,
              },
              {
                kind: "energy-loss",
                amount: {
                  scaling: { attributeId: "mesmer.domination-magic", atZero: 0, atTwelve: 1.6 },
                },
              },
            ],
          },
        },
      },
    ],
  },
  {
    id: "mesmer.arcane-languor",
    name: "Arcane Languor",
    gwId: 804,
    type: "hex",
    elite: true,
    profession: "mesmer",
    attributeId: "mesmer.fast-casting",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 2,
    rechargeSeconds: 15,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "For 1...10 seconds, all spells cast by the target foe cause 10 Overcast."
    effects: [
      {
        kind: "apply-status",
        statusId: "arcane-languor",
        durationSeconds: {
          scaling: { attributeId: "mesmer.fast-casting", atZero: 1, atTwelve: 8.2 },
        },
      },
    ],
  },
  {
    id: "mesmer.illusion-of-pain",
    name: "Illusion of Pain",
    gwId: 879,
    type: "hex",
    elite: false,
    profession: "mesmer",
    attributeId: "mesmer.illusion-magic",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 2,
    rechargeSeconds: 5,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // The base record; its numbers are the PvP split's (3374). "For 8
    // seconds, target foe has -3...10 Health degeneration and takes 3...10
    // damage each second. When Illusion of Pain ends or is reapplied, that
    // foe is healed for 36...120": a recast replaces the hex, which no end
    // trigger sees, so the heal for it is the recast's own, once.
    effects: [
      {
        kind: "if",
        condition: { kind: "target-has-status", statusId: "illusion-of-pain" },
        effects: [{ kind: "heal", received: "heal", amount: ILLUSION_OF_PAIN_HEAL }],
      },
      { kind: "apply-status", statusId: "illusion-of-pain", durationSeconds: { flat: 8 } },
    ],
  },
  {
    id: "mesmer.feedback",
    name: "Feedback",
    gwId: 1061,
    type: "spell",
    elite: false,
    profession: "mesmer",
    attributeId: "mesmer.inspiration-magic",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 1,
    rechargeSeconds: 30,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "Target foe loses one enchantment. If an enchantment is removed in
    // this way, that foe also loses 4...10 Energy."
    effects: [
      { kind: "remove-status", category: "enchantment", count: 1 },
      {
        kind: "if",
        condition: { kind: "removed", category: "enchantment" },
        effects: [
          {
            kind: "energy-loss",
            amount: {
              scaling: { attributeId: "mesmer.inspiration-magic", atZero: 4, atTwelve: 8.8 },
            },
          },
        ],
      },
    ],
  },
  {
    id: "mesmer.ether-phantom",
    name: "Ether Phantom",
    gwId: 1343,
    type: "hex",
    elite: false,
    profession: "mesmer",
    attributeId: "mesmer.inspiration-magic",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 1,
    rechargeSeconds: 10,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "For 10 seconds, target foe has -1 Energy degeneration. If this hex
    // is removed prematurely, that foe loses 1...5 Energy."
    effects: [{ kind: "apply-status", statusId: "ether-phantom", durationSeconds: { flat: 10 } }],
  },
  {
    id: "mesmer.hypochondria",
    name: "Hypochondria",
    gwId: 1334,
    type: "spell",
    elite: false,
    profession: "mesmer",
    attributeId: undefined,
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0.25,
    rechargeSeconds: 7,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "Transfer all conditions from all foes in the area to target foe" (#2311).
    effects: [
      {
        kind: "transfer-conditions",
        from: { foesWithin: AREA_IN_THE_AREA },
        count: { flat: Number.POSITIVE_INFINITY },
        durationMultiplier: 1,
      },
    ],
  },
  {
    id: "mesmer.tease",
    name: "Tease",
    // The PvP split (3463); the base record is 1342.
    gwId: 1342,
    type: "spell",
    elite: true,
    profession: "mesmer",
    attributeId: "mesmer.inspiration-magic",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0.25,
    rechargeSeconds: 20,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "If target foe is using a skill, that foe and other foes in the area
    // are interrupted and you steal 0...5 Energy from all foes in the
    // area" (PvP, #2374): 4 at rank 12. A foe not using a skill: nothing.
    effects: [
      {
        kind: "if",
        condition: { kind: "target-using-skill" },
        effects: [
          {
            kind: "splash",
            hits: "foes",
            radius: AREA_IN_THE_AREA,
            includesCentre: true,
            maxTargets: undefined,
            effects: [
              { kind: "interrupt" },
              {
                kind: "energy-steal",
                amount: {
                  scaling: { attributeId: "mesmer.inspiration-magic", atZero: 0, atTwelve: 4 },
                },
              },
            ],
          },
        ],
      },
    ],
  },
  {
    id: "mesmer.signet-of-recall",
    name: "Signet of Recall",
    gwId: 1993,
    type: "signet",
    elite: false,
    profession: "mesmer",
    attributeId: "mesmer.inspiration-magic",
    cost: undefined,
    activationSeconds: 0.25,
    rechargeSeconds: 20,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "For 6 seconds, you have -4 Energy regeneration. When this effect
    // ends, you gain 13...20 Energy" (#2374): the energy is the status's.
    effects: [{ kind: "apply-status", statusId: "signet-of-recall", durationSeconds: { flat: 6 } }],
  },
  {
    id: "mesmer.sympathetic-visage",
    name: "Sympathetic Visage",
    gwId: 34,
    type: "enchantment",
    elite: false,
    profession: "mesmer",
    attributeId: "mesmer.illusion-magic",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 1,
    rechargeSeconds: 20,
    range: RANGE_SPELL,
    target: "single-ally",
    attack: undefined,
    // Staples (#2414). "For 4...10 seconds, whenever target ally is hit by
    // a melee attack, all adjacent foes lose all adrenaline and 3 Energy":
    // 8.8 s at rank 12; the trigger is the status's.
    effects: [
      {
        kind: "apply-status",
        statusId: "sympathetic-visage",
        durationSeconds: {
          scaling: { attributeId: "mesmer.illusion-magic", atZero: 4, atTwelve: 8.8 },
        },
      },
    ],
  },
  {
    id: "mesmer.mantra-of-inscriptions",
    name: "Mantra of Inscriptions",
    gwId: 15,
    type: "stance",
    elite: false,
    profession: "mesmer",
    attributeId: "mesmer.inspiration-magic",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 0,
    rechargeSeconds: 20,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "For 5...25 seconds, signets you successfully activate while in this
    // stance recharge 10...40% faster": 21 s at rank 12, the share the
    // stance's.
    effects: [
      {
        kind: "apply-status",
        statusId: "mantra-of-inscriptions",
        durationSeconds: {
          scaling: { attributeId: "mesmer.inspiration-magic", atZero: 5, atTwelve: 21 },
        },
      },
    ],
  },
  {
    id: "mesmer.shared-burden",
    name: "Shared Burden",
    gwId: 900,
    type: "hex",
    elite: true,
    profession: "mesmer",
    attributeId: "mesmer.illusion-magic",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 2,
    rechargeSeconds: 20,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "For 5...20 seconds, target foe and all foes in the area attack, cast
    // spells, and move 33% slower" (PvP, #2367).
    effects: [
      {
        kind: "splash",
        hits: "foes",
        radius: AREA_IN_THE_AREA,
        includesCentre: true,
        maxTargets: undefined,
        effects: [
          {
            kind: "apply-status",
            statusId: "shared-burden",
            durationSeconds: {
              scaling: { attributeId: "mesmer.illusion-magic", atZero: 5, atTwelve: 17 },
            },
          },
        ],
      },
    ],
  },
  {
    id: "mesmer.signet-of-clumsiness",
    name: "Signet of Clumsiness",
    gwId: 1657,
    type: "signet",
    elite: false,
    profession: "mesmer",
    attributeId: "mesmer.illusion-magic",
    // A signet costs nothing: usable at 0 energy.
    cost: undefined,
    activationSeconds: 0.25,
    rechargeSeconds: 12,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "If target foe is attacking, that foe and all adjacent foes are
    // interrupted and take 15...60 damage. Any foes using attack skills are
    // knocked down" (PvP, #2367). The knockdown is picked first, while they
    // are still using it.
    effects: [
      {
        kind: "if",
        condition: { kind: "target-attacking" },
        effects: [
          {
            kind: "splash",
            hits: "foes",
            radius: AREA_ADJACENT,
            includesCentre: true,
            maxTargets: undefined,
            onlyUsing: "attack",
            effects: [{ kind: "knockdown", durationSeconds: KNOCKDOWN_SECONDS }],
          },
          {
            kind: "splash",
            hits: "foes",
            radius: AREA_ADJACENT,
            includesCentre: true,
            maxTargets: undefined,
            effects: [
              { kind: "interrupt" },
              {
                kind: "damage",
                amount: {
                  scaling: { attributeId: "mesmer.illusion-magic", atZero: 15, atTwelve: 51 },
                },
                type: "typeless",
                armorPenetration: 0,
              },
            ],
          },
        ],
      },
    ],
  },
  {
    id: "mesmer.air-of-disenchantment",
    name: "Air of Disenchantment",
    gwId: 1656,
    type: "hex",
    elite: true,
    profession: "mesmer",
    attributeId: "mesmer.illusion-magic",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 1,
    rechargeSeconds: 10,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "Remove one enchantment from target foe and all nearby foes. For
    // 5...20 seconds, enchantments expire 150...300% faster on those foes"
    // (#2373).
    effects: [
      {
        kind: "splash",
        hits: "foes",
        radius: AREA_NEARBY,
        includesCentre: true,
        maxTargets: undefined,
        effects: [
          { kind: "remove-status", category: "enchantment", count: 1 },
          {
            kind: "apply-status",
            statusId: "air-of-disenchantment",
            durationSeconds: {
              scaling: { attributeId: "mesmer.illusion-magic", atZero: 5, atTwelve: 17 },
            },
          },
        ],
      },
    ],
  },
  {
    id: "mesmer.mantra-of-signets",
    name: "Mantra of Signets",
    gwId: 18,
    type: "stance",
    elite: false,
    profession: "mesmer",
    attributeId: "mesmer.inspiration-magic",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0,
    rechargeSeconds: 20,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // PvP: "For 10...40 seconds, you have +3 armor for each signet you have
    // equipped" (#2438): 34 s, its rank-12 value; no signet, no armor.
    effects: [
      {
        kind: "apply-status",
        statusId: "mantra-of-signets",
        durationSeconds: {
          scaling: { attributeId: "mesmer.inspiration-magic", atZero: 10, atTwelve: 34 },
        },
        stacksPer: { kind: "bar-skills", type: "signet" },
      },
    ],
  },
  /* ---------------------------------------------------------------------- */
  /* Staples (#2447)                                                        */
  /* ---------------------------------------------------------------------- */
  {
    id: "mesmer.signet-of-disenchantment",
    name: "Signet of Disenchantment",
    gwId: 882,
    type: "signet",
    elite: false,
    profession: "mesmer",
    attributeId: undefined,
    cost: undefined,
    activationSeconds: 1,
    rechargeSeconds: 15,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "Lose all Energy. Target foe loses one enchantment": the Energy goes
    // whether or not the foe has one; the newest goes first.
    effects: [
      { kind: "drain-own-energy" },
      { kind: "remove-status", category: "enchantment", count: 1 },
    ],
  },
  {
    id: "mesmer.ancestors-visage",
    name: "Ancestor's Visage",
    gwId: 1054,
    type: "enchantment",
    elite: false,
    profession: "mesmer",
    attributeId: "mesmer.illusion-magic",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 1,
    rechargeSeconds: 20,
    range: RANGE_SPELL,
    target: "single-ally",
    attack: undefined,
    // "For 4...10 seconds, whenever target ally is hit by a melee attack,
    // all adjacent foes lose all adrenaline and 3 Energy": Sympathetic
    // Visage's text under its own id; 8.8 s at rank 12, the 3 Energy flat.
    effects: [
      {
        kind: "apply-status",
        statusId: "ancestors-visage",
        durationSeconds: {
          scaling: { attributeId: "mesmer.illusion-magic", atZero: 4, atTwelve: 8.8 },
        },
      },
    ],
  },
  /* ---------------------------------------------------------------------- */
  /* Dropped leftovers (#2446)                                             */
  /* ---------------------------------------------------------------------- */
  {
    id: "mesmer.symbolic-celerity",
    name: "Symbolic Celerity",
    gwId: 1340,
    type: "enchantment",
    elite: false,
    profession: "mesmer",
    attributeId: "mesmer.fast-casting",
    cost: { kind: "energy", amount: 15 },
    activationSeconds: 1,
    rechargeSeconds: 30,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "For 36...60 seconds, all of your signets use your Fast Casting
    // attribute instead of their normal attributes" (#2446).
    effects: [
      {
        kind: "apply-status",
        statusId: "symbolic-celerity",
        durationSeconds: {
          scaling: { attributeId: "mesmer.fast-casting", atZero: 36, atTwelve: 55.2 },
        },
      },
    ],
  },
  /* ---------------------------------------------------------------------- */
  /* Mechanics (#2472)                                                      */
  /* ---------------------------------------------------------------------- */
  {
    id: "mesmer.illusionary-weaponry",
    name: "Illusionary Weaponry",
    gwId: 33,
    type: "enchantment",
    elite: true,
    profession: "mesmer",
    attributeId: "mesmer.illusion-magic",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 1,
    rechargeSeconds: 10,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "For 30 seconds, your melee attacks neither hit nor fail to hit.
    // Instead, Illusionary Weaponry deals 20...60 damage to your targets
    // for each melee attack" (PvP): the damage at the Mesmer's Illusion
    // Magic as it landed, typeless.
    effects: [
      { kind: "apply-status", statusId: "illusionary-weaponry", durationSeconds: { flat: 30 } },
    ],
  },
  {
    id: "mesmer.aneurysm",
    name: "Aneurysm",
    gwId: 2055,
    type: "spell",
    elite: false,
    profession: "mesmer",
    attributeId: "mesmer.domination-magic",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 1,
    rechargeSeconds: 5,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "Target foe regains all Energy. For each point of Energy gained in
    // this way, that foe takes 1...3 damage and all adjacent foes lose 1
    // Energy. (Maximum 1...30 Energy lost)." Each point's damage rounds
    // once, as all damage does: 3 a point at 12. The adjacent foes count
    // what the foe hit gained, their splash's centre.
    effects: [
      { kind: "energy-refill", on: "target" },
      {
        kind: "damage",
        amount: { flat: 0 },
        type: "typeless",
        armorPenetration: 0,
        per: {
          count: { kind: "energy-gained", on: "target" },
          amount: {
            scaling: { attributeId: "mesmer.domination-magic", atZero: 1, atTwelve: 2.6 },
          },
          max: undefined,
        },
      },
      {
        kind: "splash",
        hits: "foes",
        radius: AREA_ADJACENT,
        maxTargets: undefined,
        effects: [
          {
            kind: "energy-loss",
            amount: { flat: 0 },
            per: {
              count: { kind: "energy-gained", on: "target" },
              amount: { flat: 1 },
              max: {
                scaling: { attributeId: "mesmer.domination-magic", atZero: 1, atTwelve: 24.2 },
              },
            },
          },
        ],
      },
    ],
  },
  // Faster casting for the hex's own source (#2459).
  {
    id: "mesmer.stolen-speed",
    name: "Stolen Speed",
    gwId: 880,
    type: "hex",
    elite: true,
    profession: "mesmer",
    attributeId: "mesmer.fast-casting",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 1,
    rechargeSeconds: 12,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "For 1...10 seconds, spells cast by the target foe and all adjacent
    // foes take 100% longer to cast. Spells you cast that target these foes
    // take 50% less time to cast" (PvP): 8.2 s at rank 12.
    effects: [
      { kind: "apply-status", statusId: "stolen-speed", durationSeconds: STOLEN_SPEED_SECONDS },
      {
        kind: "splash",
        hits: "foes",
        radius: AREA_ADJACENT,
        maxTargets: undefined,
        effects: [
          { kind: "apply-status", statusId: "stolen-speed", durationSeconds: STOLEN_SPEED_SECONDS },
        ],
      },
    ],
  },
  /* ---------------------------------------------------------------------- */
  /* Attack backfire (#2471)                                               */
  /* ---------------------------------------------------------------------- */
  {
    id: "mesmer.calculated-risk",
    name: "Calculated Risk",
    gwId: 2053,
    type: "hex",
    elite: false,
    profession: "mesmer",
    attributeId: "mesmer.illusion-magic",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 1,
    rechargeSeconds: 12,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "For 3...12 seconds, target foe's attacks do +10 damage, but there is
    // a 50% chance that the damage from each attack will be done to that foe
    // instead. (Maximum 15...60 damage.)" (PvP, #2471).
    effects: [
      {
        kind: "apply-status",
        statusId: "calculated-risk",
        durationSeconds: {
          scaling: { attributeId: "mesmer.illusion-magic", atZero: 3, atTwelve: 10.2 },
        },
      },
    ],
  },

  /* ---------------------------------------------------------------------- */
  /* Corpus skills on existing mechanics (#2499)                            */
  /* ---------------------------------------------------------------------- */
  {
    id: "mesmer.mantra-of-persistence",
    name: "Mantra of Persistence",
    gwId: 14,
    type: "stance",
    elite: false,
    profession: "mesmer",
    attributeId: "mesmer.inspiration-magic",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0,
    rechargeSeconds: 15,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "For 5...25 seconds, any Illusion Magic hex you cast lasts 10...40%
    // longer": the stance carries the multiplier.
    effects: [
      {
        kind: "apply-status",
        statusId: "mantra-of-persistence",
        durationSeconds: {
          scaling: { attributeId: "mesmer.inspiration-magic", atZero: 5, atTwelve: 21 },
        },
      },
    ],
  },
  {
    id: "mesmer.kitahs-burden",
    name: "Kitah's Burden",
    gwId: 1056,
    type: "hex",
    elite: false,
    profession: "mesmer",
    attributeId: "mesmer.illusion-magic",
    cost: { kind: "energy", amount: 15 },
    activationSeconds: 1.5,
    rechargeSeconds: 30,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "For 6...12 seconds, target foe moves 50% slower. When Kitah's Burden
    // ends you gain 10...18 Energy": the status gives it, as Ethereal
    // Burden's.
    effects: [
      {
        kind: "apply-status",
        statusId: "kitahs-burden",
        durationSeconds: {
          scaling: { attributeId: "mesmer.illusion-magic", atZero: 6, atTwelve: 10.8 },
        },
      },
    ],
  },
  {
    id: "mesmer.symbolic-posture",
    name: "Symbolic Posture",
    gwId: 1658,
    type: "stance",
    elite: false,
    profession: "mesmer",
    attributeId: "mesmer.fast-casting",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 0,
    rechargeSeconds: 20,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "For 5...20 seconds, the next signet you activate recharges 20...80%
    // faster": one use, the stance's.
    effects: [
      {
        kind: "apply-status",
        statusId: "symbolic-posture",
        durationSeconds: {
          scaling: { attributeId: "mesmer.fast-casting", atZero: 5, atTwelve: 17 },
        },
      },
    ],
  },
  /* ---------------------------------------------------------------------- */
  /* Mechanics (#2501)                                                      */
  /* ---------------------------------------------------------------------- */
  {
    id: "mesmer.recurring-insecurity",
    name: "Recurring Insecurity",
    gwId: 1055,
    type: "hex",
    elite: true,
    profession: "mesmer",
    attributeId: "mesmer.illusion-magic",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 1,
    rechargeSeconds: 3,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "For 5 seconds, target foe suffers from -1...6 Health degeneration.
    // If that foe has another hex when Recurring Insecurity would end, it
    // is reapplied": the degeneration and the reapplying are the hex's.
    effects: [
      {
        kind: "apply-status",
        statusId: "recurring-insecurity",
        durationSeconds: { flat: 5 },
      },
    ],
  },
  /* ---------------------------------------------------------------------- */
  /* Mechanics (#2502)                                                      */
  /* ---------------------------------------------------------------------- */
  {
    id: "mesmer.auspicious-incantation",
    name: "Auspicious Incantation",
    gwId: 930,
    type: "enchantment",
    elite: false,
    profession: "mesmer",
    attributeId: "mesmer.inspiration-magic",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 1,
    rechargeSeconds: 20,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "For 20 seconds, the next spell you cast is disabled for an additional
    // 10...5 seconds, and you gain 110...200% of that spell's Energy cost":
    // the rest is the enchantment's.
    effects: [
      {
        kind: "apply-status",
        statusId: "auspicious-incantation",
        durationSeconds: { flat: 20 },
      },
    ],
  },
  {
    id: "mesmer.symbols-of-inspiration",
    name: "Symbols of Inspiration",
    gwId: 1339,
    type: "skill",
    elite: true,
    profession: "mesmer",
    attributeId: "mesmer.fast-casting",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 1,
    rechargeSeconds: 10,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "For 6...40 seconds, this skill becomes the Elite of target foe. Elite
    // skills you cast use your Fast Casting attribute instead of their
    // normal attributes": 33 s at 12, the copy as Arcane Mimicry's, the
    // borrowing as long, from the skills used after it.
    effects: [
      {
        kind: "copy-elite",
        seconds: { scaling: { attributeId: "mesmer.fast-casting", atZero: 6, atTwelve: 33.2 } },
      },
      {
        kind: "apply-status",
        statusId: "symbols-of-inspiration",
        on: "caster",
        durationSeconds: {
          scaling: { attributeId: "mesmer.fast-casting", atZero: 6, atTwelve: 33.2 },
        },
      },
    ],
  },
  {
    id: "mesmer.shatter-storm",
    name: "Shatter Storm",
    gwId: 933,
    type: "spell",
    elite: true,
    profession: "mesmer",
    attributeId: undefined,
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 1,
    rechargeSeconds: 0,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "Target foe loses all enchantments. For each enchantment removed
    // this way, Shatter Storm is disabled for an additional 7 seconds":
    // Withdraw Hexes's pattern (#2189).
    effects: [
      { kind: "remove-status", category: "enchantment", count: "all" },
      {
        kind: "lengthen-recharge",
        of: "this-skill",
        seconds: { flat: 7 },
        perRemoved: "enchantment",
      },
    ],
  },
];
