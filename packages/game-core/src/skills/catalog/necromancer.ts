import {
  AREA_ADJACENT,
  AREA_EARSHOT,
  AREA_IN_THE_AREA,
  AREA_NEARBY,
  RANGE_MELEE,
  RANGE_SPELL,
} from "../../distances.js";
import type { Magnitude, Skill } from "../types.js";
import {
  BONE_FIEND,
  BONE_HORROR,
  BONE_MINION,
  FLESH_GOLEM,
  SHAMBLING_HORROR,
  VAMPIRIC_HORROR,
} from "./shared.js";

/** Life Transfer's 6...12 s (#2313), on each foe it hexes and on its caster. */
const LIFE_TRANSFER_SECONDS: Magnitude = {
  scaling: { attributeId: "necromancer.blood-magic", atZero: 6, atTwelve: 10.8 },
};

export const NECROMANCER_SKILLS: readonly Skill[] = [
  {
    id: "necromancer.blood-renewal-lite",
    name: "Vital Transfer",
    gwId: undefined,
    type: "spell",
    elite: false,
    profession: "necromancer",
    attributeId: "necromancer.blood-magic",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 1,
    rechargeSeconds: 4,
    range: RANGE_SPELL,
    target: "single-ally",
    attack: undefined,
    // An *original* skill, not an import: the corpus's sacrifice skills
    // all also need hexes or regeneration, so none of them could be
    // implemented honestly yet. This one exists to exercise the
    // sacrifice-health + heal effect combination the engine does support,
    // and is named/derived independently rather than mislabelled as a
    // reference skill.
    effects: [
      { kind: "sacrifice-health", percentOfMax: 10 },
      {
        kind: "heal",
        received: "heal",
        amount: {
          scaling: { attributeId: "necromancer.blood-magic", atZero: 30, atTwelve: 90 },
        },
      },
    ],
  },
  {
    id: "necromancer.faintheartedness",
    name: "Faintheartedness",
    gwId: 135,
    type: "hex",
    elite: false,
    profession: "necromancer",
    attributeId: "necromancer.curses",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 1,
    rechargeSeconds: 8,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "(4...18 seconds.) Target foe attacks 50% slower and has -1...3
    // Health degeneration."
    effects: [
      {
        kind: "apply-status",
        statusId: "faintheartedness",
        durationSeconds: {
          scaling: { attributeId: "necromancer.curses", atZero: 4, atTwelve: 15.2 },
        },
      },
    ],
  },
  {
    id: "necromancer.weaken-armor",
    name: "Weaken Armor",
    gwId: 159,
    type: "spell",
    elite: false,
    profession: "necromancer",
    attributeId: "necromancer.curses",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0.5,
    rechargeSeconds: 5,
    range: RANGE_SPELL,
    target: "single-enemy",
    // "Target foe and foes adjacent to your target": the target, then
    // every foe adjacent to it.
    area: {
      radius: AREA_ADJACENT,
      origin: "target",
      affects: "enemies",
      maxTargets: undefined,
      includesCaster: false,
    },
    attack: undefined,
    // "...have Cracked Armor for 5...17...20 seconds": 17 s, its rank-12 value.
    effects: [
      {
        kind: "apply-status",
        statusId: "cracked-armor",
        durationSeconds: {
          scaling: { attributeId: "necromancer.curses", atZero: 5, atTwelve: 17 },
        },
      },
    ],
  },
  {
    id: "necromancer.malaise",
    name: "Malaise",
    gwId: 140,
    type: "hex",
    elite: false,
    profession: "necromancer",
    attributeId: "necromancer.curses",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 2,
    rechargeSeconds: 2,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // GW1's energy-degeneration hex (#503), for 5...35 seconds.
    // Left out: the caster's own -1 health degeneration while it lasts,
    // and the damage that ends it when the foe's energy reaches 0.
    effects: [
      {
        kind: "apply-status",
        statusId: "malaise",
        durationSeconds: {
          scaling: { attributeId: "necromancer.curses", atZero: 5, atTwelve: 29 },
        },
      },
    ],
  },
  {
    id: "necromancer.enfeeble",
    name: "Enfeeble",
    gwId: 117,
    type: "spell",
    elite: false,
    profession: "necromancer",
    attributeId: "necromancer.curses",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0.25,
    rechargeSeconds: 10,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "Target suffers from weakness for 10...26...30 seconds": 26 s, its
    // rank-12 value. Weakness's first source (#762).
    effects: [
      {
        kind: "apply-status",
        statusId: "weakness",
        durationSeconds: {
          scaling: { attributeId: "necromancer.curses", atZero: 10, atTwelve: 26 },
        },
      },
    ],
  },
  {
    id: "necromancer.enfeebling-blood",
    name: "Enfeebling Blood",
    gwId: 118,
    type: "spell",
    elite: false,
    profession: "necromancer",
    attributeId: "necromancer.curses",
    cost: { kind: "energy", amount: 1 },
    activationSeconds: 1,
    rechargeSeconds: 8,
    range: RANGE_SPELL,
    target: "single-enemy",
    // "Target foe and all nearby foes".
    area: {
      radius: AREA_NEARBY,
      origin: "target",
      affects: "enemies",
      maxTargets: undefined,
      includesCaster: false,
    },
    attack: undefined,
    // The 17% sacrifice is paid once a cast, however many foes it reaches;
    // "...suffer from weakness for 1...13...16 seconds": 13 s, its rank-12
    // value.
    effects: [
      { kind: "sacrifice-health", percentOfMax: 17 },
      { kind: "apply-status", statusId: "weakness", durationSeconds: { flat: 13 } },
    ],
  },
  {
    id: "necromancer.rotting-flesh",
    name: "Rotting Flesh",
    gwId: 106,
    type: "spell",
    elite: false,
    profession: "necromancer",
    attributeId: "necromancer.death-magic",
    cost: { kind: "energy", amount: 15 },
    activationSeconds: 3,
    rechargeSeconds: 3,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "Target fleshy foe becomes Diseased for 10...22...25 seconds": 22 s,
    // its rank-12 value. Disease spreads on its own (#765), to the same
    // kind of body; a body that is not fleshy never takes it (#3881).
    effects: [
      {
        kind: "apply-status",
        statusId: "disease",
        durationSeconds: {
          scaling: { attributeId: "necromancer.death-magic", atZero: 10, atTwelve: 22 },
        },
      },
    ],
  },
  {
    id: "necromancer.blood-ritual",
    name: "Blood Ritual",
    gwId: 157,
    type: "enchantment",
    elite: false,
    profession: "necromancer",
    attributeId: "necromancer.blood-magic",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 1,
    rechargeSeconds: 2,
    // A touch skill: the ally must be at hand, and not the caster, or
    // it would be a free +3 energy for the Necromancer.
    touch: true,
    range: RANGE_MELEE,
    target: "single-other-ally",
    attack: undefined,
    // GW1's energy-regeneration enchantment (#503), for as long as its rank allows.
    effects: [
      { kind: "sacrifice-health", percentOfMax: 17 },
      {
        kind: "apply-status",
        statusId: "blood-ritual",
        durationSeconds: {
          scaling: { attributeId: "necromancer.blood-magic", atZero: 8, atTwelve: 12.8 },
        },
      },
    ],
  },
  {
    id: "necromancer.parasitic-bond",
    name: "Parasitic Bond",
    gwId: 99,
    type: "hex",
    elite: false,
    profession: "necromancer",
    attributeId: "necromancer.curses",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 1,
    rechargeSeconds: 2,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "For 20 seconds, target foe suffers health degeneration of 1. The
    // caster is healed for 30...102...120 when Parasitic Bond ends." The
    // heal is the hex's, at rank 12 (#887).
    effects: [{ kind: "apply-status", statusId: "parasitic-bond", durationSeconds: { flat: 20 } }],
  },
  {
    id: "necromancer.contagion",
    name: "Contagion",
    gwId: 1356,
    type: "enchantment",
    elite: true,
    profession: "necromancer",
    attributeId: "necromancer.death-magic",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 1,
    rechargeSeconds: 10,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "For 60 seconds, whenever you suffer from a new Condition, all foes
    // in the area suffer from that same Condition and you sacrifice
    // 10...6...5% maximum Health." The spread and the 6% are the
    // enchantment's (#887).
    effects: [{ kind: "apply-status", statusId: "contagion", durationSeconds: { flat: 60 } }],
  },
  {
    id: "necromancer.animate-bone-horror",
    name: "Animate Bone Horror",
    gwId: 83,
    type: "spell",
    elite: false,
    profession: "necromancer",
    attributeId: "necromancer.death-magic",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 1,
    rechargeSeconds: 5,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // The nearest fresh corpse within cast range, as Soul Feast's (#467).
    corpse: { radius: RANGE_SPELL, elseSacrificePercent: undefined },
    // "Exploit nearest corpse to animate a level 1...14...17 Bone Horror."
    effects: [{ kind: "summon", creature: BONE_HORROR, count: 1 }],
  },
  {
    id: "necromancer.animate-bone-fiend",
    name: "Animate Bone Fiend",
    gwId: 84,
    type: "spell",
    elite: false,
    profession: "necromancer",
    attributeId: "necromancer.death-magic",
    cost: { kind: "energy", amount: 15 },
    activationSeconds: 1,
    rechargeSeconds: 5,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // The nearest fresh corpse within cast range, as Animate Bone Horror's.
    corpse: { radius: RANGE_SPELL, elseSacrificePercent: undefined },
    // "Exploit nearest corpse to animate a level 1...14...17 bone fiend.
    // Bone fiends can attack at range."
    effects: [{ kind: "summon", creature: BONE_FIEND, count: 1 }],
  },
  {
    id: "necromancer.animate-bone-minions",
    name: "Animate Bone Minions",
    gwId: 85,
    type: "spell",
    elite: false,
    profession: "necromancer",
    attributeId: "necromancer.death-magic",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 1,
    rechargeSeconds: 5,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // The nearest fresh corpse within cast range, as Soul Feast's (#467).
    corpse: { radius: RANGE_SPELL, elseSacrificePercent: undefined },
    // "Exploit nearest corpse to animate two level 0...10...12 Bone Minions."
    effects: [{ kind: "summon", creature: BONE_MINION, count: 2 }],
  },
  {
    id: "necromancer.animate-vampiric-horror",
    name: "Animate Vampiric Horror",
    gwId: 805,
    type: "spell",
    elite: false,
    profession: "necromancer",
    attributeId: "necromancer.death-magic",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 1,
    rechargeSeconds: 15,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    corpse: { radius: RANGE_SPELL, elseSacrificePercent: undefined },
    // "Exploit nearest corpse to animate a level 1...17 Vampiric Horror.
    // Whenever a Vampiric Horror you control deals damage, you gain the
    // same amount of Health" (#1836).
    effects: [{ kind: "summon", creature: VAMPIRIC_HORROR, count: 1 }],
  },
  {
    id: "necromancer.animate-flesh-golem",
    name: "Animate Flesh Golem",
    gwId: 832,
    type: "spell",
    elite: true,
    profession: "necromancer",
    attributeId: "necromancer.death-magic",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 1,
    rechargeSeconds: 30,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    corpse: { radius: RANGE_SPELL, elseSacrificePercent: undefined },
    // "Exploit nearest corpse to animate a level 3...25 Flesh Golem. The
    // Flesh Golem leaves 1...4 exploitable corpses. You can have only one
    // Flesh Golem at a time" (#1836).
    effects: [{ kind: "summon", creature: FLESH_GOLEM, count: 1 }],
  },
  {
    id: "necromancer.animate-shambling-horror",
    name: "Animate Shambling Horror",
    gwId: 1351,
    type: "spell",
    elite: false,
    profession: "necromancer",
    attributeId: "necromancer.death-magic",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 1,
    rechargeSeconds: 25,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    corpse: { radius: RANGE_SPELL, elseSacrificePercent: undefined },
    // "Exploit nearest corpse to create a level 1...17 shambling horror.
    // When the shambling horror dies, it is replaced by a level 0...15
    // jagged horror that causes Bleeding with each of its attacks" (#1836).
    effects: [{ kind: "summon", creature: SHAMBLING_HORROR, count: 1 }],
  },
  {
    id: "necromancer.putrid-flesh",
    name: "Putrid Flesh",
    gwId: 1353,
    type: "spell",
    elite: false,
    profession: "necromancer",
    attributeId: "necromancer.death-magic",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 0.25,
    rechargeSeconds: 0,
    range: RANGE_SPELL,
    target: "own-minion",
    attack: undefined,
    // "Destroy one of your target animated undead minions. All foes near
    // that creature are Diseased for 5...15 seconds" (#1836): 13 at 12.
    effects: [
      {
        kind: "splash",
        hits: "foes",
        radius: AREA_NEARBY,
        maxTargets: undefined,
        effects: [
          {
            kind: "apply-status",
            statusId: "disease",
            durationSeconds: {
              scaling: { attributeId: "necromancer.death-magic", atZero: 5, atTwelve: 13 },
            },
          },
        ],
      },
      { kind: "destroy-target-minion" },
    ],
  },
  {
    id: "necromancer.order-of-undeath",
    name: "Order of Undeath",
    gwId: 1352,
    type: "spell",
    elite: true,
    profession: "necromancer",
    attributeId: "necromancer.death-magic",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 1,
    rechargeSeconds: 5,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "For 5 seconds, your minions deal +3...13...16 damage. You lose 2%
    // maximum Health each time a minion hits" (#1915).
    effects: [{ kind: "apply-status", statusId: "order-of-undeath", durationSeconds: { flat: 5 } }],
  },
  {
    id: "necromancer.aura-of-the-lich",
    name: "Aura of the Lich",
    gwId: 114,
    type: "enchantment",
    elite: true,
    profession: "necromancer",
    attributeId: "necromancer.death-magic",
    cost: { kind: "energy", amount: 15 },
    activationSeconds: 2,
    rechargeSeconds: 45,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // Every fresh corpse in earshot, or none (#1915).
    corpse: { radius: AREA_EARSHOT, elseSacrificePercent: undefined, all: true },
    // "Exploit all fresh corpses in earshot. You animate a level 1...14...17
    // Bone Horror, plus one for each corpse exploited. For 5...37...45
    // seconds, you have +1 Death Magic" (#1915).
    effects: [
      { kind: "summon", creature: BONE_HORROR, count: 1, perExploitedCorpse: true },
      {
        kind: "apply-status",
        statusId: "aura-of-the-lich",
        durationSeconds: {
          scaling: { attributeId: "necromancer.death-magic", atZero: 5, atTwelve: 37 },
        },
      },
    ],
  },
  {
    id: "necromancer.infuse-condition",
    name: "Infuse Condition",
    gwId: 139,
    type: "enchantment",
    elite: false,
    profession: "necromancer",
    attributeId: "necromancer.death-magic",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 1,
    rechargeSeconds: 20,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "For 15...51...60 seconds, conditions you would receive go to your
    // closest minion instead" (#1915).
    effects: [
      {
        kind: "apply-status",
        statusId: "infuse-condition",
        durationSeconds: {
          scaling: { attributeId: "necromancer.death-magic", atZero: 15, atTwelve: 51 },
        },
      },
    ],
  },
  {
    id: "necromancer.blood-of-the-master",
    name: "Blood of the Master",
    gwId: 120,
    type: "spell",
    elite: false,
    profession: "necromancer",
    attributeId: "necromancer.death-magic",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 1,
    rechargeSeconds: 2,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "All of your undead allies are healed for 30...99...116 Health. You
    // sacrifice 2% maximum Health per minion healed" (#1986): anyone's
    // minions, wherever they are; the 5% is the cost's.
    effects: [
      { kind: "sacrifice-health", percentOfMax: 5 },
      {
        kind: "splash",
        hits: "allied-minions",
        radius: Number.POSITIVE_INFINITY,
        maxTargets: undefined,
        effects: [
          {
            kind: "heal",
            received: "heal",
            amount: {
              scaling: { attributeId: "necromancer.death-magic", atZero: 30, atTwelve: 98.8 },
            },
          },
          { kind: "sacrifice-health", percentOfMax: 2 },
        ],
      },
    ],
  },
  {
    id: "necromancer.veratas-sacrifice",
    name: "Verata's Sacrifice",
    gwId: 90,
    type: "spell",
    elite: false,
    profession: "necromancer",
    attributeId: "necromancer.death-magic",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 2,
    rechargeSeconds: 60,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "For 5...9...10 seconds, your undead allies gain +10 Health
    // regeneration. All conditions are removed from those allies and
    // transferred to you. If ... you have control of 3 or fewer minions,
    // Verata's Sacrifice instantly recharges" (#1986), the count as the
    // cast went off; the 15% is the cost's.
    effects: [
      { kind: "sacrifice-health", percentOfMax: 15 },
      {
        kind: "splash",
        hits: "own-minions",
        radius: Number.POSITIVE_INFINITY,
        maxTargets: undefined,
        effects: [
          {
            kind: "apply-status",
            statusId: "veratas-sacrifice",
            durationSeconds: {
              scaling: { attributeId: "necromancer.death-magic", atZero: 5, atTwelve: 9 },
            },
          },
          {
            kind: "transfer-conditions",
            from: "target",
            count: { flat: Number.POSITIVE_INFINITY },
            durationMultiplier: 1,
          },
        ],
      },
      {
        kind: "if",
        condition: { kind: "caster-controls-at-most", creature: "minion", count: 3 },
        effects: [{ kind: "recharge-faster", fraction: 1 }],
      },
    ],
  },
  {
    id: "necromancer.veratas-gaze",
    name: "Verata's Gaze",
    gwId: 87,
    type: "spell",
    elite: false,
    profession: "necromancer",
    attributeId: "necromancer.death-magic",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 1,
    // GW1 Aftercast delay: named among the exceptions that have none.
    aftercast: false,
    rechargeSeconds: 5,
    range: RANGE_SPELL,
    target: "enemy-minion",
    attack: undefined,
    failChanceUnless: { attributeId: "necromancer.death-magic", rank: 5, chance: 0.5 },
    // "If target minion has a master, it becomes masterless. If that minion
    // is masterless, it becomes your minion and is healed for 60...76...80
    // Health" (#2092). It fails half the time at Death Magic 4 or less
    // (#5315).
    effects: [
      {
        kind: "gaze-minion",
        heal: { scaling: { attributeId: "necromancer.death-magic", atZero: 60, atTwelve: 76 } },
      },
    ],
  },
  {
    id: "necromancer.veratas-aura",
    name: "Verata's Aura",
    gwId: 88,
    type: "enchantment",
    elite: false,
    profession: "necromancer",
    attributeId: "necromancer.death-magic",
    cost: { kind: "energy", amount: 15 },
    activationSeconds: 0.75,
    rechargeSeconds: 30,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    failChanceUnless: { attributeId: "necromancer.death-magic", rank: 5, chance: 0.5 },
    // "For 120...264...300 seconds, all foe minions in the area become your
    // minions. When Verata's Aura ends, those minions become masterless"
    // (#2092): bound to the enchantment, so a recast refreshes them all.
    // The 33% is the cost's.
    effects: [
      { kind: "sacrifice-health", percentOfMax: 33 },
      {
        kind: "apply-status",
        statusId: "veratas-aura",
        durationSeconds: {
          scaling: { attributeId: "necromancer.death-magic", atZero: 120, atTwelve: 264 },
        },
      },
      {
        kind: "splash",
        hits: "foe-minions",
        radius: AREA_IN_THE_AREA,
        maxTargets: undefined,
        effects: [{ kind: "take-control", bondStatusId: "veratas-aura" }],
      },
    ],
  },
  {
    id: "necromancer.malign-intervention",
    name: "Malign Intervention",
    gwId: 122,
    type: "hex",
    elite: false,
    profession: "necromancer",
    attributeId: "necromancer.death-magic",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 1,
    rechargeSeconds: 5,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "For 5...17...20 seconds, target foe receives 20% less from healing.
    // If that foe dies, a masterless level 1...14...17 bone horror is
    // created" (#2092): the status carries both.
    effects: [
      {
        kind: "apply-status",
        statusId: "malign-intervention",
        durationSeconds: {
          scaling: { attributeId: "necromancer.death-magic", atZero: 5, atTwelve: 17 },
        },
      },
    ],
  },
  {
    id: "necromancer.dark-bond",
    name: "Dark Bond",
    gwId: 138,
    type: "enchantment",
    elite: false,
    profession: "necromancer",
    attributeId: "necromancer.blood-magic",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 2,
    rechargeSeconds: 20,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "For 30...54...60 seconds, 75% of the damage you take is redirected
    // to your closest minion" (#1986).
    effects: [
      {
        kind: "apply-status",
        statusId: "dark-bond",
        durationSeconds: {
          scaling: { attributeId: "necromancer.blood-magic", atZero: 30, atTwelve: 54 },
        },
      },
    ],
  },
  {
    id: "necromancer.jagged-bones",
    name: "Jagged Bones",
    gwId: 1355,
    type: "enchantment",
    elite: true,
    profession: "necromancer",
    attributeId: "necromancer.death-magic",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 1,
    rechargeSeconds: 10,
    range: RANGE_SPELL,
    target: "allied-minion",
    attack: undefined,
    // "Enchantment Spell. For 60 seconds, when target animated undead ally
    // dies, it is replaced by a level 0...12...15 Jagged Horror" (#1986).
    effects: [{ kind: "apply-status", statusId: "jagged-bones", durationSeconds: { flat: 60 } }],
  },
  {
    id: "necromancer.taste-of-death",
    name: "Taste of Death",
    gwId: 152,
    type: "spell",
    elite: false,
    profession: "necromancer",
    attributeId: "necromancer.death-magic",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0.25,
    rechargeSeconds: 0,
    range: RANGE_SPELL,
    target: "allied-minion",
    attack: undefined,
    // "Steal up to 100...340...400 Health from target allied minion" (#1915).
    effects: [
      {
        kind: "life-steal",
        amount: {
          scaling: { attributeId: "necromancer.death-magic", atZero: 100, atTwelve: 340 },
        },
      },
    ],
  },
  {
    id: "necromancer.feast-for-the-dead",
    name: "Feast for the Dead",
    gwId: 1354,
    type: "spell",
    elite: false,
    profession: "necromancer",
    attributeId: "necromancer.death-magic",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0.25,
    rechargeSeconds: 10,
    range: RANGE_SPELL,
    target: "allied-minion",
    attack: undefined,
    // "Destroy target animated undead ally. All of your other animated
    // undead allies are healed for 10...100 Health" (#1836), wherever
    // they are.
    effects: [
      {
        kind: "splash",
        hits: "own-minions",
        radius: Number.POSITIVE_INFINITY,
        maxTargets: undefined,
        effects: [
          {
            kind: "heal",
            received: "heal",
            amount: {
              scaling: { attributeId: "necromancer.death-magic", atZero: 10, atTwelve: 82 },
            },
          },
        ],
      },
      { kind: "destroy-target-minion" },
    ],
  },
  {
    id: "necromancer.soul-feast",
    name: "Soul Feast",
    gwId: 96,
    type: "spell",
    elite: false,
    profession: "necromancer",
    attributeId: "necromancer.death-magic",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 1,
    rechargeSeconds: 0,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // The nearest fresh corpse of either team within cast range of the
    // caster, no line of sight (#466, Q2).
    corpse: { radius: RANGE_SPELL, elseSacrificePercent: undefined },
    // "Exploit nearest corpse to steal 50...234...280 Health."
    effects: [
      {
        kind: "steal-from-corpse",
        amount: {
          scaling: { attributeId: "necromancer.death-magic", atZero: 50, atTwelve: 234 },
        },
      },
    ],
  },
  {
    id: "necromancer.well-of-suffering",
    name: "Well of Suffering",
    gwId: 93,
    type: "well",
    elite: false,
    profession: "necromancer",
    attributeId: "necromancer.death-magic",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 1,
    rechargeSeconds: 10,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // The nearest fresh corpse, as Soul Feast's (#1104).
    corpse: { radius: RANGE_SPELL, elseSacrificePercent: { flat: 66 } },
    // PvP: "Exploit nearest corpse to create a Well of Suffering at its
    // location. For 10...26...30 seconds, foes in that area suffer health
    // degeneration of -1...5...6."
    effects: [
      {
        kind: "create-ground-effect",
        anchor: "corpse",
        durationSeconds: {
          scaling: { attributeId: "necromancer.death-magic", atZero: 10, atTwelve: 26 },
        },
        act: {
          kind: "aura",
          aura: { statusId: "well-of-suffering", affects: "foes", radius: AREA_IN_THE_AREA },
        },
      },
    ],
  },
  {
    id: "necromancer.well-of-the-profane",
    name: "Well of the Profane",
    gwId: 94,
    type: "well",
    elite: false,
    profession: "necromancer",
    attributeId: "necromancer.death-magic",
    cost: { kind: "energy", amount: 25 },
    activationSeconds: 3,
    rechargeSeconds: 10,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // The nearest fresh corpse, as Well of Suffering's (#1732).
    corpse: { radius: RANGE_SPELL, elseSacrificePercent: { flat: 66 } },
    failChanceUnless: { attributeId: "necromancer.death-magic", rank: 5, chance: 0.5 },
    // "Exploit nearest corpse to create a Well of the Profane at its
    // location. For 8...20 seconds, foes in that area are stripped of all
    // enchantments and cannot be the target of further enchantments." It
    // fails half the time at Death Magic 4 or less (#5315).
    effects: [
      {
        kind: "create-ground-effect",
        anchor: "corpse",
        durationSeconds: {
          scaling: { attributeId: "necromancer.death-magic", atZero: 8, atTwelve: 17.6 },
        },
        act: {
          kind: "aura",
          aura: { statusId: "well-of-the-profane", affects: "foes", radius: AREA_IN_THE_AREA },
        },
      },
    ],
  },
  {
    id: "necromancer.well-of-silence",
    name: "Well of Silence",
    gwId: 1660,
    type: "well",
    elite: false,
    profession: "necromancer",
    attributeId: "necromancer.curses",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 1,
    rechargeSeconds: 20,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // The nearest fresh corpse, as Well of Suffering's (#1732). Its "target corpse" is
    // played as the nearest.
    corpse: { radius: RANGE_SPELL, elseSacrificePercent: { flat: 66 } },
    // "Exploit target corpse to create a Well of Silence for 10...30
    // seconds. Foes within the well cannot use shouts or chants and suffer
    // -1...4 Health degeneration."
    effects: [
      {
        kind: "create-ground-effect",
        anchor: "corpse",
        durationSeconds: {
          scaling: { attributeId: "necromancer.curses", atZero: 10, atTwelve: 26 },
        },
        act: {
          kind: "aura",
          aura: { statusId: "well-of-silence", affects: "foes", radius: AREA_IN_THE_AREA },
        },
      },
    ],
  },
  {
    id: "necromancer.well-of-darkness",
    name: "Well of Darkness",
    gwId: 1366,
    type: "well",
    elite: false,
    profession: "necromancer",
    attributeId: "necromancer.curses",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 1,
    rechargeSeconds: 20,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // The nearest fresh corpse, as Well of Suffering's (#1732).
    corpse: { radius: RANGE_SPELL, elseSacrificePercent: { flat: 66 } },
    // "Exploit nearest corpse to create a Well of Darkness for 5...50
    // seconds. Hexed foes within the Well of Darkness miss 50% of the
    // time."
    effects: [
      {
        kind: "create-ground-effect",
        anchor: "corpse",
        durationSeconds: {
          scaling: { attributeId: "necromancer.curses", atZero: 5, atTwelve: 41 },
        },
        act: {
          kind: "aura",
          aura: { statusId: "well-of-darkness", affects: "foes", radius: AREA_IN_THE_AREA },
        },
      },
    ],
  },
  {
    id: "necromancer.well-of-ruin",
    name: "Well of Ruin",
    gwId: 2236,
    type: "well",
    elite: false,
    profession: "necromancer",
    attributeId: "necromancer.curses",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 1,
    rechargeSeconds: 20,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // The nearest fresh corpse, as Well of Suffering's (#1732).
    corpse: { radius: RANGE_SPELL, elseSacrificePercent: { flat: 66 } },
    // "Exploit nearest corpse to create a Well of Ruin at its location.
    // For 5...30 seconds, whenever a foe in the well takes physical
    // damage, that foe has Cracked Armor for 5...20 seconds."
    effects: [
      {
        kind: "create-ground-effect",
        anchor: "corpse",
        durationSeconds: {
          scaling: { attributeId: "necromancer.curses", atZero: 5, atTwelve: 25 },
        },
        act: {
          kind: "aura",
          aura: { statusId: "well-of-ruin", affects: "foes", radius: AREA_IN_THE_AREA },
        },
      },
    ],
  },
  {
    id: "necromancer.well-of-blood",
    name: "Well of Blood",
    gwId: 92,
    type: "well",
    elite: false,
    profession: "necromancer",
    attributeId: "necromancer.blood-magic",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 1,
    rechargeSeconds: 2,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    corpse: { radius: RANGE_SPELL, elseSacrificePercent: { flat: 66 } },
    // "Exploit nearest corpse or sacrifice 66% health to create a Well of
    // Blood at its location. For 8...20 seconds, allies in that area
    // receive +1...6 Health regeneration" (#1730).
    effects: [
      {
        kind: "create-ground-effect",
        anchor: "corpse",
        durationSeconds: {
          scaling: { attributeId: "necromancer.blood-magic", atZero: 8, atTwelve: 17.6 },
        },
        act: {
          kind: "aura",
          aura: { statusId: "well-of-blood", affects: "allies", radius: AREA_IN_THE_AREA },
        },
      },
    ],
  },
  {
    id: "necromancer.well-of-power",
    name: "Well of Power",
    gwId: 91,
    type: "well",
    elite: true,
    profession: "necromancer",
    attributeId: "necromancer.blood-magic",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 1,
    rechargeSeconds: 10,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    corpse: { radius: RANGE_SPELL, elseSacrificePercent: { flat: 66 } },
    // "Exploit nearest corpse or sacrifice 66% health to create a Well of
    // Power at that location. For 10...30 seconds, allies within the area
    // gain +1...6 Health regeneration and +2 Energy regeneration" (#1730).
    effects: [
      {
        kind: "create-ground-effect",
        anchor: "corpse",
        durationSeconds: {
          scaling: { attributeId: "necromancer.blood-magic", atZero: 10, atTwelve: 26 },
        },
        act: {
          kind: "aura",
          aura: { statusId: "well-of-power", affects: "allies", radius: AREA_IN_THE_AREA },
        },
      },
    ],
  },
  {
    id: "necromancer.well-of-weariness",
    name: "Well of Weariness",
    gwId: 818,
    type: "well",
    elite: false,
    profession: "necromancer",
    attributeId: "necromancer.curses",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 1,
    rechargeSeconds: 5,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    corpse: { radius: RANGE_SPELL, elseSacrificePercent: { flat: 66 } },
    // "Exploit target corpse or sacrifice 66% health to create a Well of
    // Weariness for 10...55 seconds. Enemies within the Well of Weariness
    // suffer -1 Energy degeneration" (#1730): the nearest corpse, as the
    // other wells'.
    effects: [
      {
        kind: "create-ground-effect",
        anchor: "corpse",
        durationSeconds: {
          scaling: { attributeId: "necromancer.curses", atZero: 10, atTwelve: 46 },
        },
        act: {
          kind: "aura",
          aura: { statusId: "well-of-weariness", affects: "foes", radius: AREA_IN_THE_AREA },
        },
      },
    ],
  },
  {
    id: "necromancer.shadow-of-fear",
    name: "Shadow of Fear",
    gwId: 136,
    type: "hex",
    elite: false,
    profession: "necromancer",
    attributeId: "necromancer.curses",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 2,
    rechargeSeconds: 5,
    range: RANGE_SPELL,
    target: "single-enemy",
    // "Target foe and all adjacent foes": the target, then every foe
    // adjacent to it.
    area: {
      radius: AREA_ADJACENT,
      origin: "target",
      affects: "enemies",
      maxTargets: undefined,
      includesCaster: false,
    },
    attack: undefined,
    // "...attack 50% slower for the next 5...25...30 seconds."
    effects: [
      {
        kind: "apply-status",
        statusId: "shadow-of-fear",
        durationSeconds: {
          scaling: { attributeId: "necromancer.curses", atZero: 5, atTwelve: 25 },
        },
      },
    ],
  },

  /* ---------------------------------------------------------------------- */
  /* Necromancer curses (#935)                                              */
  /* ---------------------------------------------------------------------- */

  {
    id: "necromancer.spiteful-spirit",
    name: "Spiteful Spirit",
    gwId: 121,
    type: "hex",
    elite: true,
    profession: "necromancer",
    attributeId: "necromancer.curses",
    cost: { kind: "energy", amount: 15 },
    activationSeconds: 2,
    rechargeSeconds: 10,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "For 10...22...25 seconds, whenever target foe attacks or uses a
    // skill, Spiteful Spirit deals 15...39...45 shadow damage to that foe
    // and all adjacent allies of that foe." The damage is the hex's.
    effects: [
      {
        kind: "apply-status",
        statusId: "spiteful-spirit",
        durationSeconds: {
          scaling: { attributeId: "necromancer.curses", atZero: 10, atTwelve: 22 },
        },
      },
    ],
  },
  {
    id: "necromancer.cacophony",
    name: "Cacophony",
    gwId: 1998,
    type: "hex",
    elite: false,
    profession: "necromancer",
    attributeId: "necromancer.curses",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 1,
    rechargeSeconds: 15,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "For 15 seconds, whenever target foe uses a shout or chant, that foe
    // takes 30...90...105 damage" (#1913). The damage is the hex's.
    effects: [{ kind: "apply-status", statusId: "cacophony", durationSeconds: { flat: 15 } }],
  },
  {
    id: "necromancer.soul-bind",
    name: "Soul Bind",
    gwId: 901,
    type: "hex",
    elite: true,
    profession: "necromancer",
    attributeId: "necromancer.curses",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 1,
    rechargeSeconds: 5,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "For 30 seconds, whenever target foe is healed by a skill, the healer
    // takes 20...68...80 damage" (#1913). The damage is the hex's.
    effects: [{ kind: "apply-status", statusId: "soul-bind", durationSeconds: { flat: 30 } }],
  },
  {
    id: "necromancer.insidious-parasite",
    name: "Insidious Parasite",
    gwId: 123,
    type: "hex",
    elite: false,
    profession: "necromancer",
    attributeId: "necromancer.curses",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 1,
    rechargeSeconds: 8,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "For 5...13...15 seconds, whenever target foe hits with an attack,
    // you steal 15...39...45 health from that foe." The steal is the hex's.
    effects: [
      {
        kind: "apply-status",
        statusId: "insidious-parasite",
        durationSeconds: {
          scaling: { attributeId: "necromancer.curses", atZero: 5, atTwelve: 13 },
        },
      },
    ],
  },
  {
    id: "necromancer.mark-of-pain",
    name: "Mark of Pain",
    gwId: 150,
    type: "hex",
    elite: false,
    profession: "necromancer",
    attributeId: "necromancer.curses",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 1,
    rechargeSeconds: 20,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "For 30 seconds, whenever target foe takes physical damage, Mark of
    // Pain deals 10...34...40 shadow damage to adjacent foes." The damage
    // is the hex's.
    effects: [{ kind: "apply-status", statusId: "mark-of-pain", durationSeconds: { flat: 30 } }],
  },
  /* ---------------------------------------------------------------------- */
  /* Necromancer Curses hexes (#1332)                                       */
  /* ---------------------------------------------------------------------- */
  {
    id: "necromancer.barbs",
    name: "Barbs",
    gwId: 101,
    type: "hex",
    elite: false,
    profession: "necromancer",
    attributeId: "necromancer.curses",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 1,
    rechargeSeconds: 5,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "For 30 seconds, target foe takes 4...16 more damage when hit by
    // physical damage."
    effects: [{ kind: "apply-status", statusId: "barbs", durationSeconds: { flat: 30 } }],
  },
  {
    id: "necromancer.price-of-failure",
    name: "Price of Failure",
    gwId: 103,
    type: "hex",
    elite: false,
    profession: "necromancer",
    attributeId: "necromancer.curses",
    cost: { kind: "energy", amount: 15 },
    activationSeconds: 2,
    rechargeSeconds: 20,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "For 30 seconds, target foe has a 25% chance to miss with attacks and
    // takes 1...46 damage whenever that foe fails to hit in combat." The
    // damage is the hex's.
    effects: [
      { kind: "apply-status", statusId: "price-of-failure", durationSeconds: { flat: 30 } },
    ],
  },
  {
    id: "necromancer.suffering",
    name: "Suffering",
    gwId: 108,
    type: "hex",
    elite: false,
    profession: "necromancer",
    attributeId: "necromancer.curses",
    cost: { kind: "energy", amount: 15 },
    activationSeconds: 1,
    rechargeSeconds: 10,
    range: RANGE_SPELL,
    target: "single-enemy",
    // "Target foe and all nearby foes": the target, then every foe near it.
    area: {
      radius: AREA_NEARBY,
      origin: "target",
      affects: "enemies",
      maxTargets: undefined,
      includesCaster: false,
    },
    attack: undefined,
    // "For 6...30 seconds, target foe and all nearby foes suffer -0...3
    // Health degeneration": 25 s, its rank-12 value.
    effects: [
      {
        kind: "apply-status",
        statusId: "suffering",
        durationSeconds: {
          scaling: { attributeId: "necromancer.curses", atZero: 6, atTwelve: 25.2 },
        },
      },
    ],
  },
  {
    id: "necromancer.defile-flesh",
    name: "Defile Flesh",
    gwId: 129,
    type: "hex",
    elite: false,
    profession: "necromancer",
    attributeId: "necromancer.curses",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 1,
    rechargeSeconds: 10,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "For 5...35 seconds, target foe gains only two-thirds Health from
    // healing": 29 s, its rank-12 value. Every heal, as Deep Wound's.
    // The corpus's 10% sacrifice is paid once a cast.
    effects: [
      { kind: "sacrifice-health", percentOfMax: 10 },
      {
        kind: "apply-status",
        statusId: "defile-flesh",
        durationSeconds: {
          scaling: { attributeId: "necromancer.curses", atZero: 5, atTwelve: 29 },
        },
      },
    ],
  },
  {
    id: "necromancer.rigor-mortis",
    name: "Rigor Mortis",
    gwId: 137,
    type: "hex",
    elite: false,
    profession: "necromancer",
    attributeId: "necromancer.curses",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 1,
    rechargeSeconds: 20,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "For 8...20 seconds, target foe cannot block": 18 s, its rank-12
    // value.
    effects: [
      {
        kind: "apply-status",
        statusId: "rigor-mortis",
        durationSeconds: {
          scaling: { attributeId: "necromancer.curses", atZero: 8, atTwelve: 17.6 },
        },
      },
    ],
  },
  {
    id: "necromancer.lingering-curse",
    name: "Lingering Curse",
    gwId: 142,
    type: "hex",
    elite: true,
    profession: "necromancer",
    attributeId: "necromancer.curses",
    cost: { kind: "energy", amount: 15 },
    activationSeconds: 1,
    rechargeSeconds: 10,
    range: RANGE_SPELL,
    target: "single-enemy",
    // "Target foe and all nearby foes": the target, then every foe near it.
    area: {
      radius: AREA_NEARBY,
      origin: "target",
      affects: "enemies",
      maxTargets: undefined,
      includesCaster: false,
    },
    attack: undefined,
    // "For 6...30 seconds, target foe and all nearby foes suffer -1...4
    // Health degeneration, and receive 25% less benefit from healing": 25 s,
    // its rank-12 value.
    effects: [
      {
        kind: "apply-status",
        statusId: "lingering-curse",
        durationSeconds: {
          scaling: { attributeId: "necromancer.curses", atZero: 6, atTwelve: 25.2 },
        },
      },
    ],
  },
  {
    id: "necromancer.vampiric-gaze",
    name: "Vampiric Gaze",
    gwId: 153,
    type: "spell",
    elite: false,
    profession: "necromancer",
    attributeId: "necromancer.blood-magic",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 1,
    rechargeSeconds: 8,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "Steal up to 18...52...60 Health from target foe."
    effects: [
      {
        kind: "life-steal",
        amount: {
          scaling: { attributeId: "necromancer.blood-magic", atZero: 18, atTwelve: 51.6 },
        },
      },
    ],
  },
  {
    id: "necromancer.rend-enchantments",
    name: "Rend Enchantments",
    gwId: 141,
    type: "spell",
    elite: false,
    profession: "necromancer",
    attributeId: "necromancer.curses",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 2,
    rechargeSeconds: 20,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "Remove 5...8...9 enchantments from target foe. For each Monk
    // Enchantment removed, you lose 55...31...25" Health: fewer, the
    // better you are at Curses.
    effects: [
      { kind: "remove-status", category: "enchantment", count: 8 },
      {
        kind: "lose-health",
        amount: { scaling: { attributeId: "necromancer.curses", atZero: 55, atTwelve: 31 } },
        perRemovedOfProfession: "monk",
      },
    ],
  },
  {
    id: "necromancer.plague-touch",
    name: "Plague Touch",
    gwId: 154,
    type: "skill",
    elite: false,
    profession: "necromancer",
    attributeId: "necromancer.curses",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0.75,
    rechargeSeconds: 0,
    // "Target touched foe", as Throw Dirt's.
    touch: true,
    range: RANGE_MELEE,
    target: "single-enemy",
    attack: undefined,
    // "Transfer 1...3...3 negative conditions and their remaining
    // durations from yourself to target touched foe."
    effects: [
      { kind: "transfer-conditions", from: "caster", count: { flat: 3 }, durationMultiplier: 1 },
    ],
  },
  /* ---------------------------------------------------------------------- */
  /* Necromancer Blood Magic staples (#1338)                                */
  /* ---------------------------------------------------------------------- */
  {
    id: "necromancer.vampiric-touch",
    name: "Vampiric Touch",
    gwId: 156,
    type: "skill",
    elite: false,
    profession: "necromancer",
    attributeId: "necromancer.blood-magic",
    cost: { kind: "energy", amount: 15 },
    activationSeconds: 0.75,
    rechargeSeconds: 2,
    // "Touch target foe", as Plague Touch's.
    touch: true,
    range: RANGE_MELEE,
    target: "single-enemy",
    attack: undefined,
    // "...to steal up to 29...65...74 Health."
    effects: [
      {
        kind: "life-steal",
        amount: {
          scaling: { attributeId: "necromancer.blood-magic", atZero: 29, atTwelve: 65 },
        },
      },
    ],
  },
  {
    id: "necromancer.vampiric-swarm",
    name: "Vampiric Swarm",
    gwId: 1075,
    type: "spell",
    elite: false,
    profession: "necromancer",
    attributeId: "necromancer.blood-magic",
    cost: { kind: "energy", amount: 15 },
    activationSeconds: 2,
    rechargeSeconds: 8,
    range: RANGE_SPELL,
    target: "single-enemy",
    // "...from up to three foes in the area": the target first, then the
    // nearest two, as Chain Lightning's.
    area: {
      radius: AREA_IN_THE_AREA,
      origin: "target",
      affects: "enemies",
      maxTargets: 3,
      includesCaster: false,
    },
    attack: undefined,
    // "Vampiric Swarm steals up to 15...51...60 Health..."
    effects: [
      {
        kind: "life-steal",
        amount: {
          scaling: { attributeId: "necromancer.blood-magic", atZero: 15, atTwelve: 51 },
        },
      },
    ],
  },
  {
    id: "necromancer.shadow-strike",
    name: "Shadow Strike",
    gwId: 102,
    type: "spell",
    elite: false,
    profession: "necromancer",
    attributeId: "necromancer.blood-magic",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 2,
    rechargeSeconds: 15,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "Target foe takes 12...41...48 shadow damage. If that foe's Health is
    // above 50%, you steal up to 12...41...48 Health." The `if` reads the
    // foe before this spell's own damage lands.
    effects: [
      {
        kind: "if",
        condition: { kind: "target-health-above", fraction: 0.5 },
        effects: [
          {
            kind: "life-steal",
            amount: {
              scaling: { attributeId: "necromancer.blood-magic", atZero: 12, atTwelve: 40.8 },
            },
          },
        ],
      },
      {
        kind: "damage",
        amount: {
          scaling: { attributeId: "necromancer.blood-magic", atZero: 12, atTwelve: 40.8 },
        },
        type: "shadow",
        armorPenetration: 0,
      },
    ],
  },
  {
    id: "necromancer.blood-of-the-aggressor",
    name: "Blood of the Aggressor",
    gwId: 902,
    type: "spell",
    elite: false,
    profession: "necromancer",
    attributeId: "necromancer.blood-magic",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 1,
    rechargeSeconds: 5,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "Steal up to 5...37...45 Health from target foe. If that foe was
    // attacking, that foe suffers Weakness for 3...10...12 seconds."
    effects: [
      {
        kind: "if",
        condition: { kind: "target-attacking" },
        effects: [
          {
            kind: "apply-status",
            statusId: "weakness",
            durationSeconds: {
              scaling: { attributeId: "necromancer.blood-magic", atZero: 3, atTwelve: 10.2 },
            },
          },
        ],
      },
      {
        kind: "life-steal",
        amount: {
          scaling: { attributeId: "necromancer.blood-magic", atZero: 5, atTwelve: 37 },
        },
      },
    ],
  },
  {
    id: "necromancer.barbed-signet",
    name: "Barbed Signet",
    gwId: 131,
    type: "signet",
    elite: false,
    profession: "necromancer",
    attributeId: "necromancer.blood-magic",
    cost: undefined,
    activationSeconds: 1,
    rechargeSeconds: 10,
    range: RANGE_SPELL,
    target: "single-enemy",
    // "...on target foe and all adjacent foes", as Shadow of Fear's.
    area: {
      radius: AREA_ADJACENT,
      origin: "target",
      affects: "enemies",
      maxTargets: undefined,
      includesCaster: false,
    },
    attack: undefined,
    // The 8% sacrifice is paid once a use. "You inflict Bleeding for
    // 3...13...15 seconds."
    effects: [
      { kind: "sacrifice-health", percentOfMax: 8 },
      {
        kind: "apply-status",
        statusId: "bleeding",
        durationSeconds: {
          scaling: { attributeId: "necromancer.blood-magic", atZero: 3, atTwelve: 12.6 },
        },
      },
    ],
  },
  {
    id: "necromancer.signet-of-sorrow",
    name: "Signet of Sorrow",
    gwId: 1363,
    type: "signet",
    elite: false,
    profession: "necromancer",
    attributeId: "necromancer.soul-reaping",
    cost: undefined,
    activationSeconds: 1,
    rechargeSeconds: 30,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "Target foe takes 15...63...75 damage. If target foe is near a
    // corpse or has a dead pet, this skill recharges instantly."
    effects: [
      {
        kind: "damage",
        amount: {
          scaling: { attributeId: "necromancer.soul-reaping", atZero: 15, atTwelve: 63 },
        },
        type: "typeless",
        armorPenetration: 0,
      },
      {
        kind: "if",
        condition: { kind: "target-near-corpse-or-dead-pet", radius: AREA_NEARBY },
        effects: [{ kind: "recharge-faster", fraction: 1 }],
      },
    ],
  },
  {
    id: "necromancer.offering-of-blood",
    name: "Offering of Blood",
    gwId: 146,
    type: "spell",
    elite: true,
    profession: "necromancer",
    attributeId: "necromancer.blood-magic",
    cost: { kind: "energy", amount: 1 },
    activationSeconds: 0.25,
    rechargeSeconds: 15,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "You gain 8...18...20 Energy", for a 20% sacrifice.
    effects: [
      { kind: "sacrifice-health", percentOfMax: 20 },
      {
        kind: "energy-gain",
        amount: {
          scaling: { attributeId: "necromancer.blood-magic", atZero: 8, atTwelve: 17.6 },
        },
      },
    ],
  },
  /* ---------------------------------------------------------------------- */
  /* Hex and enchantment gain triggers (#1403)                              */
  /* ---------------------------------------------------------------------- */
  {
    id: "necromancer.soul-barbs",
    name: "Soul Barbs",
    gwId: 100,
    type: "hex",
    elite: false,
    profession: "necromancer",
    attributeId: "necromancer.curses",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 2,
    rechargeSeconds: 10,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "For 30 seconds, target foe takes 15...30 damage when an enchantment
    // or hex is cast on that target." The damage is the hex's.
    effects: [{ kind: "apply-status", statusId: "soul-barbs", durationSeconds: { flat: 30 } }],
  },
  {
    id: "necromancer.defile-defenses",
    name: "Defile Defenses",
    gwId: 2188,
    type: "hex",
    elite: false,
    profession: "necromancer",
    attributeId: "necromancer.curses",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 1,
    rechargeSeconds: 5,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "For 5...20 seconds, the next time target foe blocks, that foe takes
    // 30...120 damage": 17 s, its rank-12 value.
    effects: [
      {
        kind: "apply-status",
        statusId: "defile-defenses",
        durationSeconds: {
          scaling: { attributeId: "necromancer.curses", atZero: 5, atTwelve: 17 },
        },
      },
    ],
  },
  // Necromancer and Elementalist staples (#1540).
  {
    id: "necromancer.blood-is-power",
    name: "Blood is Power",
    gwId: 119,
    type: "enchantment",
    elite: true,
    profession: "necromancer",
    attributeId: "necromancer.blood-magic",
    cost: { kind: "energy", amount: 1 },
    activationSeconds: 0.25,
    rechargeSeconds: 0,
    range: RANGE_SPELL,
    target: "single-other-ally",
    attack: undefined,
    // "For 10 seconds, target other ally gains +3...6 Energy
    // regeneration", for 33% of the caster's health.
    effects: [
      { kind: "sacrifice-health", percentOfMax: 33 },
      { kind: "apply-status", statusId: "blood-is-power", durationSeconds: { flat: 10 } },
    ],
  },
  {
    id: "necromancer.order-of-pain",
    name: "Order of Pain",
    gwId: 134,
    type: "enchantment",
    elite: false,
    profession: "necromancer",
    attributeId: "necromancer.blood-magic",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 2,
    rechargeSeconds: 0,
    range: RANGE_SPELL,
    target: "self",
    area: { origin: "party" },
    attack: undefined,
    // "For 5 seconds, whenever a party member hits a foe with physical
    // damage, that party member does +3...16 damage": the bonus is the
    // enchantment's. The 17% sacrifice is the caster's, once a use.
    effects: [
      { kind: "sacrifice-health", percentOfMax: 17 },
      { kind: "apply-status", statusId: "order-of-pain", durationSeconds: { flat: 5 } },
    ],
  },
  {
    id: "necromancer.plague-signet",
    name: "Plague Signet",
    gwId: 132,
    type: "signet",
    elite: true,
    profession: "necromancer",
    attributeId: "necromancer.curses",
    cost: undefined,
    activationSeconds: 1,
    rechargeSeconds: 4,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    failChanceUnless: { attributeId: "necromancer.curses", rank: 5, chance: 0.5 },
    // "Transfer all negative conditions with 100...200% of their remaining
    // durations from yourself to target foe", over Curses
    // (#5315). It fails half the time at Curses 4 or less.
    effects: [
      {
        kind: "transfer-conditions",
        from: "caster",
        count: { flat: Infinity },
        durationMultiplier: {
          scaling: { attributeId: "necromancer.curses", atZero: 1, atTwelve: 1.8 },
        },
      },
    ],
  },
  /* ---------------------------------------------------------------------- */
  /* Necromancer staples 2 (#1583)                                          */
  /* ---------------------------------------------------------------------- */
  {
    id: "necromancer.wither",
    name: "Wither",
    gwId: 125,
    type: "hex",
    elite: true,
    profession: "necromancer",
    attributeId: "necromancer.curses",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 1,
    rechargeSeconds: 5,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "For 5...35 seconds, target foe suffers -2...4 Health degeneration and
    // -1 Energy degeneration. If target foe's Energy reaches 0, that foe
    // takes 15...75 damage and Wither ends": 29 s, its rank-12 value.
    effects: [
      {
        kind: "apply-status",
        statusId: "wither",
        durationSeconds: {
          scaling: { attributeId: "necromancer.curses", atZero: 5, atTwelve: 29 },
        },
      },
    ],
  },
  {
    id: "necromancer.life-siphon",
    name: "Life Siphon",
    gwId: 109,
    type: "hex",
    elite: false,
    profession: "necromancer",
    attributeId: "necromancer.blood-magic",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 1,
    rechargeSeconds: 5,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "For 12...24 seconds, target foe suffers -1...3 Health degeneration,
    // and you gain +1...3 Health regeneration": 22 s, its rank-12 value.
    effects: [
      {
        kind: "apply-status",
        statusId: "life-siphon",
        durationSeconds: {
          scaling: { attributeId: "necromancer.blood-magic", atZero: 12, atTwelve: 21.6 },
        },
      },
    ],
  },
  {
    id: "necromancer.reckless-haste",
    name: "Reckless Haste",
    gwId: 834,
    type: "hex",
    elite: false,
    profession: "necromancer",
    attributeId: "necromancer.curses",
    cost: { kind: "energy", amount: 15 },
    activationSeconds: 1,
    rechargeSeconds: 12,
    range: RANGE_SPELL,
    target: "single-enemy",
    area: {
      radius: AREA_ADJACENT,
      origin: "target",
      affects: "enemies",
      maxTargets: undefined,
      includesCaster: false,
    },
    attack: undefined,
    // "For 6...12 seconds, target foe and all adjacent foes are hexed with
    // Reckless Haste": 11 s, its rank-12 value.
    effects: [
      {
        kind: "apply-status",
        statusId: "reckless-haste",
        durationSeconds: {
          scaling: { attributeId: "necromancer.curses", atZero: 6, atTwelve: 10.8 },
        },
      },
    ],
  },
  {
    id: "necromancer.corrupt-enchantment",
    name: "Corrupt Enchantment",
    gwId: 1362,
    type: "hex",
    elite: true,
    profession: "necromancer",
    attributeId: "necromancer.curses",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0.75,
    rechargeSeconds: 5,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "Remove one enchantment from target foe. If an enchantment is removed
    // in this way, that foe suffers from -1...8 Health degeneration for 10
    // seconds."
    effects: [
      { kind: "remove-status", category: "enchantment", count: 1 },
      {
        kind: "if",
        condition: { kind: "removed", category: "enchantment" },
        effects: [
          { kind: "apply-status", statusId: "corrupt-enchantment", durationSeconds: { flat: 10 } },
        ],
      },
    ],
  },
  {
    id: "necromancer.strip-enchantment",
    name: "Strip Enchantment",
    gwId: 143,
    type: "spell",
    elite: false,
    profession: "necromancer",
    attributeId: "necromancer.blood-magic",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 1,
    rechargeSeconds: 20,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "Remove 0...2 enchantments from target foe. If an enchantment is
    // removed, you steal 5...65 Health": 2, its rank-12 value.
    effects: [
      { kind: "remove-status", category: "enchantment", count: 2 },
      {
        kind: "if",
        condition: { kind: "removed", category: "enchantment" },
        effects: [
          {
            kind: "life-steal",
            amount: {
              scaling: { attributeId: "necromancer.blood-magic", atZero: 5, atTwelve: 53 },
            },
          },
        ],
      },
    ],
  },
  {
    id: "necromancer.deathly-chill",
    name: "Deathly Chill",
    gwId: 89,
    type: "spell",
    elite: false,
    profession: "necromancer",
    attributeId: "necromancer.death-magic",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 1,
    rechargeSeconds: 5,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "Target foe is struck for 5...50 cold damage. If that foe's Health is
    // above 50%, you deal an additional 5...50 shadow damage", read before
    // the cold lands.
    effects: [
      {
        kind: "damage",
        amount: { scaling: { attributeId: "necromancer.death-magic", atZero: 5, atTwelve: 41 } },
        type: "cold",
        armorPenetration: 0,
      },
      {
        kind: "if",
        condition: { kind: "target-health-above", fraction: 0.5 },
        effects: [
          {
            kind: "damage",
            amount: {
              scaling: { attributeId: "necromancer.death-magic", atZero: 5, atTwelve: 41 },
            },
            type: "shadow",
            armorPenetration: 0,
          },
        ],
      },
    ],
  },
  {
    id: "necromancer.putrid-explosion",
    name: "Putrid Explosion",
    gwId: 95,
    type: "spell",
    elite: false,
    profession: "necromancer",
    attributeId: "necromancer.death-magic",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 1,
    rechargeSeconds: 5,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    corpse: { radius: RANGE_SPELL, near: "target", elseSacrificePercent: undefined },
    // "The corpse nearest your target explodes, sending out a shockwave
    // that deals 24...120 damage to nearby foes": one pulse where the
    // corpse lies, at once.
    effects: [
      {
        kind: "create-ground-effect",
        anchor: "corpse",
        durationSeconds: { flat: 1 },
        act: {
          kind: "pulse",
          pulse: {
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
                  scaling: { attributeId: "necromancer.death-magic", atZero: 24, atTwelve: 100.8 },
                },
                type: "typeless",
                armorPenetration: 0,
              },
            ],
          },
        },
      },
    ],
  },
  {
    id: "necromancer.signet-of-agony",
    name: "Signet of Agony",
    gwId: 145,
    type: "signet",
    elite: false,
    profession: "necromancer",
    attributeId: "necromancer.blood-magic",
    cost: undefined,
    activationSeconds: 0.75,
    rechargeSeconds: 20,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // PvP: "Sacrifice 10% Health. You suffer from Bleeding for 25 seconds.
    // All nearby foes take 10...70 damage": 58, its rank-12 value.
    effects: [
      { kind: "sacrifice-health", percentOfMax: 10 },
      { kind: "caster-gains-status", statusId: "bleeding", durationSeconds: 25 },
      {
        kind: "splash",
        hits: "foes",
        radius: AREA_NEARBY,
        maxTargets: undefined,
        effects: [
          {
            kind: "damage",
            amount: {
              scaling: { attributeId: "necromancer.blood-magic", atZero: 10, atTwelve: 58 },
            },
            type: "typeless",
            armorPenetration: 0,
          },
        ],
      },
    ],
  },
  /* ---------------------------------------------------------------------- */
  /* Necromancer staples 3 (#1640)                                          */
  /* ---------------------------------------------------------------------- */
  {
    id: "necromancer.dark-pact",
    name: "Dark Pact",
    gwId: 133,
    type: "spell",
    elite: false,
    profession: "necromancer",
    attributeId: "necromancer.blood-magic",
    cost: { kind: "energy", amount: 1 },
    activationSeconds: 1,
    rechargeSeconds: 2,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "Sacrifice 10% Health. Deal 20...60 shadow damage to target foe."
    effects: [
      { kind: "sacrifice-health", percentOfMax: 10 },
      {
        kind: "damage",
        amount: { scaling: { attributeId: "necromancer.blood-magic", atZero: 20, atTwelve: 52 } },
        type: "shadow",
        armorPenetration: 0,
      },
    ],
  },
  {
    id: "necromancer.lifebane-strike",
    name: "Lifebane Strike",
    gwId: 1067,
    type: "spell",
    elite: false,
    profession: "necromancer",
    attributeId: "necromancer.blood-magic",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 2,
    rechargeSeconds: 15,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "Target foe takes 12...48 shadow damage. If that foe's Health is above
    // 50%, you steal up to 12...48 Health", read before the damage lands,
    // as Deathly Chill's.
    effects: [
      {
        kind: "damage",
        amount: { scaling: { attributeId: "necromancer.blood-magic", atZero: 12, atTwelve: 40.8 } },
        type: "shadow",
        armorPenetration: 0,
      },
      {
        kind: "if",
        condition: { kind: "target-health-above", fraction: 0.5 },
        effects: [
          {
            kind: "life-steal",
            amount: {
              scaling: { attributeId: "necromancer.blood-magic", atZero: 12, atTwelve: 40.8 },
            },
          },
        ],
      },
    ],
  },
  {
    id: "necromancer.taste-of-pain",
    name: "Taste of Pain",
    gwId: 1069,
    type: "spell",
    elite: false,
    profession: "necromancer",
    attributeId: "necromancer.death-magic",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0.25,
    rechargeSeconds: 10,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "If target foe is below 50% Health, you gain 30...150 Health."
    effects: [
      {
        kind: "if",
        condition: { kind: "target-health-below", fraction: 0.5 },
        effects: [
          {
            kind: "heal",
            received: "gain",
            amount: {
              scaling: { attributeId: "necromancer.death-magic", atZero: 30, atTwelve: 126 },
            },
            recipient: "caster",
          },
        ],
      },
    ],
  },
  {
    id: "necromancer.signet-of-lost-souls",
    name: "Signet of Lost Souls",
    gwId: 1365,
    type: "signet",
    elite: false,
    profession: "necromancer",
    attributeId: "necromancer.soul-reaping",
    cost: undefined,
    activationSeconds: 0.25,
    rechargeSeconds: 8,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "If target foe is below 50% Health, you gain 10...100 Health and
    // 1...10 Energy."
    effects: [
      {
        kind: "if",
        condition: { kind: "target-health-below", fraction: 0.5 },
        effects: [
          {
            kind: "heal",
            received: "gain",
            amount: {
              scaling: { attributeId: "necromancer.soul-reaping", atZero: 10, atTwelve: 82 },
            },
            recipient: "caster",
          },
          {
            kind: "energy-gain",
            amount: {
              scaling: { attributeId: "necromancer.soul-reaping", atZero: 1, atTwelve: 8.2 },
            },
          },
        ],
      },
    ],
  },
  {
    id: "necromancer.fetid-ground",
    name: "Fetid Ground",
    gwId: 841,
    type: "spell",
    elite: false,
    profession: "necromancer",
    attributeId: "necromancer.death-magic",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0.75,
    rechargeSeconds: 10,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "Target foe is struck for 15...65 cold damage. If that foe is knocked
    // down, that foe becomes Poisoned for 5...20 seconds": 17 s, its
    // rank-12 value.
    effects: [
      {
        kind: "damage",
        amount: { scaling: { attributeId: "necromancer.death-magic", atZero: 15, atTwelve: 55 } },
        type: "cold",
        armorPenetration: 0,
      },
      {
        kind: "if",
        condition: { kind: "target-knocked-down" },
        effects: [
          {
            kind: "apply-status",
            statusId: "poison",
            durationSeconds: {
              scaling: { attributeId: "necromancer.death-magic", atZero: 5, atTwelve: 17 },
            },
          },
        ],
      },
    ],
  },
  {
    id: "necromancer.toxic-chill",
    name: "Toxic Chill",
    gwId: 1659,
    type: "spell",
    elite: true,
    profession: "necromancer",
    attributeId: "necromancer.death-magic",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 1,
    rechargeSeconds: 5,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "Target foe is struck for 15...75 cold damage. If that foe is under
    // the effects of a hex or enchantment, that foe becomes Poisoned for
    // 10...25 seconds": 22 s, its rank-12 value.
    effects: [
      {
        kind: "damage",
        amount: { scaling: { attributeId: "necromancer.death-magic", atZero: 15, atTwelve: 63 } },
        type: "cold",
        armorPenetration: 0,
      },
      {
        kind: "if",
        condition: { kind: "target-has-any", categories: ["hex", "enchantment"] },
        effects: [
          {
            kind: "apply-status",
            statusId: "poison",
            durationSeconds: {
              scaling: { attributeId: "necromancer.death-magic", atZero: 10, atTwelve: 22 },
            },
          },
        ],
      },
    ],
  },
  {
    id: "necromancer.bitter-chill",
    name: "Bitter Chill",
    gwId: 1068,
    type: "spell",
    elite: false,
    profession: "necromancer",
    attributeId: "necromancer.death-magic",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 1,
    rechargeSeconds: 10,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "Target foe is struck for 15...60 cold damage. If that foe had more
    // Health than you, Bitter Chill recharges instantly", read before the
    // cold lands.
    effects: [
      {
        kind: "damage",
        amount: { scaling: { attributeId: "necromancer.death-magic", atZero: 15, atTwelve: 51 } },
        type: "cold",
        armorPenetration: 0,
      },
      {
        kind: "if",
        condition: { kind: "target-more-health" },
        effects: [{ kind: "recharge-faster", fraction: 1 }],
      },
    ],
  },
  {
    id: "necromancer.rip-enchantment",
    name: "Rip Enchantment",
    gwId: 955,
    type: "spell",
    elite: false,
    profession: "necromancer",
    attributeId: "necromancer.curses",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 1,
    rechargeSeconds: 15,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "Remove 1 enchantment from target foe. If an enchantment was removed,
    // that foe suffers from Bleeding for 5...25 seconds": 21 s, its rank-12
    // value.
    effects: [
      { kind: "remove-status", category: "enchantment", count: 1 },
      {
        kind: "if",
        condition: { kind: "removed", category: "enchantment" },
        effects: [
          {
            kind: "apply-status",
            statusId: "bleeding",
            durationSeconds: {
              scaling: { attributeId: "necromancer.curses", atZero: 5, atTwelve: 21 },
            },
          },
        ],
      },
    ],
  },
  {
    id: "necromancer.gaze-of-contempt",
    name: "Gaze of Contempt",
    gwId: 766,
    type: "spell",
    elite: false,
    profession: "necromancer",
    attributeId: undefined,
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 2,
    rechargeSeconds: 10,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "If target foe has more than 50% Health, that foe loses all
    // enchantments."
    effects: [
      {
        kind: "if",
        condition: { kind: "target-health-above", fraction: 0.5 },
        effects: [{ kind: "remove-status", category: "enchantment", count: "all" }],
      },
    ],
  },
  /* ---------------------------------------------------------------------- */
  /* Necromancer touch skills (#1643), at their rank-12 values              */
  /* ---------------------------------------------------------------------- */
  {
    id: "necromancer.vile-touch",
    name: "Vile Touch",
    gwId: 155,
    type: "skill",
    elite: false,
    profession: "necromancer",
    attributeId: "necromancer.death-magic",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 0.75,
    rechargeSeconds: 2,
    // "Touch target foe", as Plague Touch's.
    touch: true,
    range: RANGE_MELEE,
    target: "single-enemy",
    attack: undefined,
    // "Touch target foe to deal 20...56...65 damage": no type named, so typeless.
    effects: [
      {
        kind: "damage",
        amount: { scaling: { attributeId: "necromancer.death-magic", atZero: 20, atTwelve: 56 } },
        type: "typeless",
        armorPenetration: 0,
      },
    ],
  },
  {
    id: "necromancer.touch-of-agony",
    name: "Touch of Agony",
    gwId: 158,
    type: "skill",
    elite: false,
    profession: "necromancer",
    attributeId: "necromancer.blood-magic",
    cost: { kind: "energy", amount: 1 },
    activationSeconds: 0.75,
    rechargeSeconds: 3,
    // "Touch target foe", as Plague Touch's.
    touch: true,
    range: RANGE_MELEE,
    target: "single-enemy",
    attack: undefined,
    // Sacrifice 10% Health. "Target touched foe takes 20...50...58 shadow
    // damage." The sacrifice can kill its user, as Dark Pact's.
    effects: [
      { kind: "sacrifice-health", percentOfMax: 10 },
      {
        kind: "damage",
        amount: { scaling: { attributeId: "necromancer.blood-magic", atZero: 20, atTwelve: 50.4 } },
        type: "shadow",
        armorPenetration: 0,
      },
    ],
  },
  {
    id: "necromancer.wallows-bite",
    name: "Wallow's Bite",
    gwId: 1078,
    type: "skill",
    elite: false,
    profession: "necromancer",
    attributeId: "necromancer.blood-magic",
    cost: { kind: "energy", amount: 1 },
    activationSeconds: 0.75,
    rechargeSeconds: 3,
    // "Touch target foe", as Plague Touch's.
    touch: true,
    range: RANGE_MELEE,
    target: "single-enemy",
    attack: undefined,
    // Touch of Agony's Factions twin: sacrifice 10% Health, "target touched
    // foe takes 20...50...58 damage", shadow by the wiki's progression.
    effects: [
      { kind: "sacrifice-health", percentOfMax: 10 },
      {
        kind: "damage",
        amount: { scaling: { attributeId: "necromancer.blood-magic", atZero: 20, atTwelve: 50.4 } },
        type: "shadow",
        armorPenetration: 0,
      },
    ],
  },
  {
    id: "necromancer.vampiric-bite",
    name: "Vampiric Bite",
    gwId: 1077,
    type: "skill",
    elite: false,
    profession: "necromancer",
    attributeId: "necromancer.blood-magic",
    cost: { kind: "energy", amount: 15 },
    activationSeconds: 0.75,
    rechargeSeconds: 2,
    // "Touch target foe", as Plague Touch's.
    touch: true,
    range: RANGE_MELEE,
    target: "single-enemy",
    attack: undefined,
    // "Touch target foe to steal up to 29...65...74 Health."
    effects: [
      {
        kind: "life-steal",
        amount: {
          scaling: { attributeId: "necromancer.blood-magic", atZero: 29, atTwelve: 65 },
        },
      },
    ],
  },
  {
    id: "necromancer.enfeebling-touch",
    name: "Enfeebling Touch",
    gwId: 1079,
    type: "skill",
    elite: false,
    profession: "necromancer",
    attributeId: "necromancer.curses",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0.75,
    rechargeSeconds: 3,
    // "Target touched foe", as Plague Touch's.
    touch: true,
    range: RANGE_MELEE,
    target: "single-enemy",
    attack: undefined,
    // "Target touched foe loses 5...53...65 Health and suffers from
    // Weakness for 5...17...20 seconds": the corpus's 5...65 over the
    // wiki's 5...50 (ADR-0038). Health loss, not damage.
    effects: [
      {
        kind: "lose-health",
        amount: { scaling: { attributeId: "necromancer.curses", atZero: 5, atTwelve: 53 } },
        recipient: "target",
      },
      {
        kind: "apply-status",
        statusId: "weakness",
        durationSeconds: {
          scaling: { attributeId: "necromancer.curses", atZero: 5, atTwelve: 17 },
        },
      },
    ],
  },
  {
    id: "necromancer.pain-of-disenchantment",
    name: "Pain of Disenchantment",
    gwId: 1359,
    type: "spell",
    elite: true,
    profession: "necromancer",
    attributeId: "necromancer.curses",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 1,
    rechargeSeconds: 15,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "Target foe loses 1...3...3 enchantments. If an enchantment was lost
    // in this way, that foe and all adjacent foes lose 10...82...100
    // Health": once, however many came off. A splash leaves out its
    // centre, so the target's loss is its own.
    effects: [
      { kind: "remove-status", category: "enchantment", count: 3 },
      {
        kind: "if",
        condition: { kind: "removed", category: "enchantment" },
        effects: [
          {
            kind: "lose-health",
            amount: { scaling: { attributeId: "necromancer.curses", atZero: 10, atTwelve: 82 } },
            recipient: "target",
          },
          {
            kind: "splash",
            hits: "foes",
            radius: AREA_ADJACENT,
            maxTargets: undefined,
            effects: [
              {
                kind: "lose-health",
                amount: {
                  scaling: { attributeId: "necromancer.curses", atZero: 10, atTwelve: 82 },
                },
                recipient: "target",
              },
            ],
          },
        ],
      },
    ],
  },
  /* ---------------------------------------------------------------------- */
  /* Death triggers (#1762)                                                 */
  /* ---------------------------------------------------------------------- */
  {
    id: "necromancer.reapers-mark",
    name: "Reaper's Mark",
    gwId: 808,
    type: "hex",
    elite: true,
    profession: "necromancer",
    attributeId: "necromancer.soul-reaping",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 1,
    rechargeSeconds: 10,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "For 30 seconds, target foe suffers -1...5 Health degeneration. If
    // that foe dies while hexed with Reaper's Mark, you gain 5...15 Energy."
    effects: [{ kind: "apply-status", statusId: "reapers-mark", durationSeconds: { flat: 30 } }],
  },
  {
    id: "necromancer.putrid-bile",
    name: "Putrid Bile",
    gwId: 2058,
    type: "hex",
    elite: false,
    profession: "necromancer",
    attributeId: "necromancer.death-magic",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 1,
    rechargeSeconds: 12,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "For 5...25 seconds, target foe suffers -1...3 Health degeneration. If
    // that foe dies while under the effects of this hex, all nearby foes
    // take 25...85 damage": 21 s, its rank-12 value.
    effects: [
      {
        kind: "apply-status",
        statusId: "putrid-bile",
        durationSeconds: {
          scaling: { attributeId: "necromancer.death-magic", atZero: 5, atTwelve: 21 },
        },
      },
    ],
  },
  {
    id: "necromancer.icy-veins",
    name: "Icy Veins",
    gwId: 821,
    type: "hex",
    elite: true,
    profession: "necromancer",
    attributeId: "necromancer.soul-reaping",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 1,
    rechargeSeconds: 5,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "Target foe is struck for 10...90 cold damage. For 10...35 seconds, if
    // target foe dies all nearby foes are struck for 20...110 cold
    // damage": 30 s, its rank-12 value.
    effects: [
      {
        kind: "damage",
        amount: {
          scaling: { attributeId: "necromancer.soul-reaping", atZero: 10, atTwelve: 74 },
        },
        type: "cold",
        armorPenetration: 0,
      },
      {
        kind: "apply-status",
        statusId: "icy-veins",
        durationSeconds: {
          scaling: { attributeId: "necromancer.soul-reaping", atZero: 10, atTwelve: 30 },
        },
      },
    ],
  },

  /* ---------------------------------------------------------------------- */
  /* 'N for each X' (#1760)                                                 */
  /* ---------------------------------------------------------------------- */

  {
    id: "necromancer.desecrate-enchantments",
    name: "Desecrate Enchantments",
    gwId: 112,
    type: "spell",
    elite: false,
    profession: "necromancer",
    attributeId: "necromancer.curses",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 2,
    rechargeSeconds: 15,
    range: RANGE_SPELL,
    target: "single-enemy",
    area: {
      radius: AREA_NEARBY,
      origin: "target",
      affects: "enemies",
      maxTargets: undefined,
      includesCaster: false,
    },
    attack: undefined,
    // "Target foe and all nearby foes take 6...60 shadow damage and 4...20
    // shadow damage for each enchantment on them": one packet each, counted
    // on each foe as it lands (#1760).
    effects: [
      {
        kind: "damage",
        amount: { scaling: { attributeId: "necromancer.curses", atZero: 6, atTwelve: 49.2 } },
        type: "shadow",
        armorPenetration: 0,
        per: {
          count: { kind: "statuses", on: "target", categories: ["enchantment"] },
          amount: { scaling: { attributeId: "necromancer.curses", atZero: 4, atTwelve: 16.8 } },
          max: undefined,
        },
      },
    ],
  },
  {
    id: "necromancer.defile-enchantments",
    name: "Defile Enchantments",
    gwId: 1070,
    type: "spell",
    elite: false,
    profession: "necromancer",
    attributeId: "necromancer.curses",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 2,
    rechargeSeconds: 15,
    range: RANGE_SPELL,
    target: "single-enemy",
    area: {
      radius: AREA_NEARBY,
      origin: "target",
      affects: "enemies",
      maxTargets: undefined,
      includesCaster: false,
    },
    attack: undefined,
    // "Target foe and all nearby foes take 6...60 shadow damage and 4...20
    // shadow damage for each enchantment on them": one packet each, counted
    // on each foe as it lands (#1760).
    effects: [
      {
        kind: "damage",
        amount: { scaling: { attributeId: "necromancer.curses", atZero: 6, atTwelve: 49.2 } },
        type: "shadow",
        armorPenetration: 0,
        per: {
          count: { kind: "statuses", on: "target", categories: ["enchantment"] },
          amount: { scaling: { attributeId: "necromancer.curses", atZero: 4, atTwelve: 16.8 } },
          max: undefined,
        },
      },
    ],
  },

  /* ---------------------------------------------------------------------- */
  /* Caster staples (#1870), at their rank-12 values                        */
  /* ---------------------------------------------------------------------- */
  {
    id: "necromancer.blood-renewal",
    name: "Blood Renewal",
    gwId: 115,
    type: "enchantment",
    elite: false,
    profession: "necromancer",
    attributeId: "necromancer.blood-magic",
    cost: { kind: "energy", amount: 1 },
    activationSeconds: 1,
    rechargeSeconds: 7,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "For 7 seconds, you gain +3...5...6 Health regeneration. When Blood
    // Renewal ends, you gain 40...160...190 Health." The status heals;
    // the 15% sacrifice is paid up front.
    effects: [
      { kind: "sacrifice-health", percentOfMax: 15 },
      { kind: "apply-status", statusId: "blood-renewal", durationSeconds: { flat: 7 } },
    ],
  },
  {
    id: "necromancer.meekness",
    name: "Meekness",
    gwId: 1260,
    type: "hex",
    elite: false,
    profession: "necromancer",
    attributeId: "necromancer.curses",
    cost: { kind: "energy", amount: 15 },
    activationSeconds: 1,
    rechargeSeconds: 20,
    range: RANGE_SPELL,
    target: "single-enemy",
    // "Target foe and all foes in the area": the target, then every foe in
    // the area around it.
    area: {
      radius: AREA_IN_THE_AREA,
      origin: "target",
      affects: "enemies",
      maxTargets: undefined,
      includesCaster: false,
    },
    attack: undefined,
    // The 17% sacrifice is paid once a cast, however many foes it reaches;
    // "For 5...25...30 seconds, ... attack 50% slower": 25 s.
    effects: [
      { kind: "sacrifice-health", percentOfMax: 17 },
      {
        kind: "apply-status",
        statusId: "meekness",
        durationSeconds: {
          scaling: { attributeId: "necromancer.curses", atZero: 5, atTwelve: 25 },
        },
      },
    ],
  },

  /* ---------------------------------------------------------------------- */
  /* Caster staples 2 (#1872), at their rank-12 values                      */
  /* ---------------------------------------------------------------------- */
  {
    id: "necromancer.vocal-minority",
    name: "Vocal Minority",
    gwId: 883,
    type: "hex",
    elite: false,
    profession: "necromancer",
    attributeId: "necromancer.curses",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 1,
    rechargeSeconds: 20,
    range: RANGE_SPELL,
    target: "single-enemy",
    // "Target foe and all nearby foes": the target, then every foe near it.
    area: {
      radius: AREA_NEARBY,
      origin: "target",
      affects: "enemies",
      maxTargets: undefined,
      includesCaster: false,
    },
    attack: undefined,
    // "For 5...20 seconds": 17 s.
    effects: [
      {
        kind: "apply-status",
        statusId: "vocal-minority",
        durationSeconds: {
          scaling: { attributeId: "necromancer.curses", atZero: 5, atTwelve: 17 },
        },
      },
    ],
  },
  /* ---------------------------------------------------------------------- */
  /* Casting-state hexes (#1931)                                             */
  /* ---------------------------------------------------------------------- */

  {
    id: "necromancer.spinal-shivers",
    name: "Spinal Shivers",
    gwId: 124,
    type: "hex",
    elite: false,
    profession: "necromancer",
    attributeId: "necromancer.curses",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 2,
    rechargeSeconds: 15,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "For 10...34...40 seconds, whenever target foe is struck for cold
    // damage while using a skill, that skill is interrupted and you lose
    // 8...4...3 Energy or Spinal Shivers ends": 34 s. The rest is the hex's.
    effects: [
      {
        kind: "apply-status",
        statusId: "spinal-shivers",
        durationSeconds: {
          scaling: { attributeId: "necromancer.curses", atZero: 10, atTwelve: 34 },
        },
      },
    ],
  },
  {
    id: "necromancer.shivers-of-dread",
    name: "Shivers of Dread",
    gwId: 1071,
    type: "hex",
    elite: false,
    profession: "necromancer",
    attributeId: "necromancer.curses",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 2,
    rechargeSeconds: 15,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // Factions' copy of Spinal Shivers, the same numbers.
    effects: [
      {
        kind: "apply-status",
        statusId: "shivers-of-dread",
        durationSeconds: {
          scaling: { attributeId: "necromancer.curses", atZero: 10, atTwelve: 34 },
        },
      },
    ],
  },
  {
    id: "necromancer.death-nova",
    name: "Death Nova",
    gwId: 104,
    type: "enchantment",
    elite: false,
    profession: "necromancer",
    attributeId: "necromancer.death-magic",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 2,
    rechargeSeconds: 0,
    range: RANGE_SPELL,
    target: "single-ally",
    attack: undefined,
    // "For 30 seconds, if target ally dies, all adjacent foes take
    // 26...85...100 damage and are Poisoned for 15 seconds." The rest is the
    // enchantment's.
    effects: [{ kind: "apply-status", statusId: "death-nova", durationSeconds: { flat: 30 } }],
  },
  {
    id: "necromancer.wail-of-doom",
    name: "Wail of Doom",
    gwId: 764,
    type: "hex",
    elite: true,
    profession: "necromancer",
    attributeId: "necromancer.soul-reaping",
    cost: { kind: "energy", amount: 1 },
    activationSeconds: 0.25,
    rechargeSeconds: 15,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "Sacrifice 10% maximum Health. For 2...5...6 seconds, all of target
    // foe's attributes are set to 0" (#1929): the corpus's numbers, not the
    // wiki's later 1...3...4.
    effects: [
      { kind: "sacrifice-health", percentOfMax: 10 },
      {
        kind: "apply-status",
        statusId: "wail-of-doom",
        durationSeconds: {
          scaling: { attributeId: "necromancer.soul-reaping", atZero: 2, atTwelve: 5.2 },
        },
      },
    ],
  },
  {
    id: "necromancer.atrophy",
    name: "Atrophy",
    gwId: 2237,
    type: "hex",
    elite: false,
    profession: "necromancer",
    attributeId: "necromancer.curses",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 1,
    rechargeSeconds: 20,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "For 3...6...7 seconds, target foe's primary attribute is reduced to
    // 0" (#1929).
    effects: [
      {
        kind: "apply-status",
        statusId: "atrophy",
        durationSeconds: {
          scaling: { attributeId: "necromancer.curses", atZero: 3, atTwelve: 6.2 },
        },
      },
    ],
  },
  /* ---------------------------------------------------------------------- */
  /* Blood Magic orders and leeches (#1979)                                 */
  /* ---------------------------------------------------------------------- */
  {
    id: "necromancer.order-of-the-vampire",
    name: "Order of the Vampire",
    gwId: 148,
    type: "enchantment",
    elite: true,
    profession: "necromancer",
    attributeId: "necromancer.blood-magic",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 2,
    rechargeSeconds: 5,
    range: RANGE_SPELL,
    target: "self",
    area: { origin: "party" },
    attack: undefined,
    // "For 5 seconds, whenever a party member who is not under another
    // Necromancer enchantment hits a foe with physical damage, that party
    // member steals up to 3...16 Health": the steal is the enchantment's.
    // The 17% sacrifice is the caster's, once a use.
    effects: [
      { kind: "sacrifice-health", percentOfMax: 17 },
      { kind: "apply-status", statusId: "order-of-the-vampire", durationSeconds: { flat: 5 } },
    ],
  },
  {
    id: "necromancer.dark-fury",
    name: "Dark Fury",
    gwId: 147,
    type: "enchantment",
    elite: false,
    profession: "necromancer",
    attributeId: "necromancer.blood-magic",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 0.75,
    rechargeSeconds: 5,
    range: RANGE_SPELL,
    target: "self",
    area: { origin: "party" },
    attack: undefined,
    failChanceUnless: { attributeId: "necromancer.blood-magic", rank: 5, chance: 0.5 },
    // "For 5 seconds, whenever a party member hits with an attack, that
    // party member gains one additional strike of adrenaline", for 17% of
    // the caster's Health. It fails half the time at Blood Magic 4 or less
    // (#5315).
    effects: [
      { kind: "sacrifice-health", percentOfMax: 17 },
      { kind: "apply-status", statusId: "dark-fury", durationSeconds: { flat: 5 } },
    ],
  },
  {
    id: "necromancer.awaken-the-blood",
    name: "Awaken the Blood",
    gwId: 111,
    type: "enchantment",
    elite: false,
    profession: "necromancer",
    attributeId: "necromancer.blood-magic",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 1,
    rechargeSeconds: 45,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "For 20...44 seconds, you have +2 Blood Magic and +2 Curses, and
    // your Health sacrifices are 50% larger": 39 s, its rank-12 value.
    effects: [
      {
        kind: "apply-status",
        statusId: "awaken-the-blood",
        durationSeconds: {
          scaling: { attributeId: "necromancer.blood-magic", atZero: 20, atTwelve: 39.2 },
        },
      },
    ],
  },
  {
    id: "necromancer.soul-leech",
    name: "Soul Leech",
    gwId: 128,
    type: "hex",
    elite: true,
    profession: "necromancer",
    attributeId: "necromancer.blood-magic",
    cost: { kind: "energy", amount: 15 },
    activationSeconds: 1,
    rechargeSeconds: 7,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "For 10 seconds, whenever target foe casts a spell, you steal up to
    // 16...80 Health from that foe": 67, on the hex.
    effects: [{ kind: "apply-status", statusId: "soul-leech", durationSeconds: { flat: 10 } }],
  },
  // Enchantment party moves (#1975).
  {
    id: "necromancer.order-of-apostasy",
    name: "Order of Apostasy",
    gwId: 863,
    type: "enchantment",
    elite: true,
    profession: "necromancer",
    attributeId: "necromancer.curses",
    cost: { kind: "energy", amount: 25 },
    activationSeconds: 2,
    rechargeSeconds: 0,
    range: RANGE_SPELL,
    target: "self",
    area: { origin: "party" },
    attack: undefined,
    // "For 5 seconds, whenever a party member hits a foe with physical
    // damage, that foe loses one enchantment. For each Monk enchantment
    // removed, you lose 10...3% maximum Health": the strip and its price
    // are the enchantment's.
    effects: [
      { kind: "apply-status", statusId: "order-of-apostasy", durationSeconds: { flat: 5 } },
    ],
  },
  {
    id: "necromancer.jaundiced-gaze",
    name: "Jaundiced Gaze",
    gwId: 763,
    type: "enchantment",
    elite: false,
    profession: "necromancer",
    attributeId: "necromancer.blood-magic",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 1,
    rechargeSeconds: 15,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "Remove an enchantment from target foe. If an enchantment is removed,
    // for the next 1...20 seconds, your next enchantment spell casts 0...1
    // seconds faster and costs 1...10 less Energy": 16 s.
    effects: [
      { kind: "remove-status", category: "enchantment", count: 1 },
      {
        kind: "if",
        condition: { kind: "removed", category: "enchantment" },
        effects: [
          {
            kind: "apply-status",
            on: "caster",
            statusId: "jaundiced-gaze",
            durationSeconds: {
              scaling: { attributeId: "necromancer.blood-magic", atZero: 1, atTwelve: 16.2 },
            },
          },
        ],
      },
    ],
  },
  // Necromancer staples (#2230).
  {
    id: "necromancer.virulence",
    name: "Virulence",
    gwId: 107,
    type: "spell",
    elite: true,
    profession: "necromancer",
    attributeId: "necromancer.death-magic",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 1,
    rechargeSeconds: 15,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "If target foe was already suffering from a condition, that foe
    // suffers from Disease, Poison, and Weakness for 3...15 seconds": 12.6 s.
    // The check is read once, before any of the three lands.
    effects: [
      {
        kind: "if",
        condition: { kind: "target-has-any", categories: ["condition"] },
        effects: [
          {
            kind: "apply-status",
            statusId: "disease",
            durationSeconds: {
              scaling: { attributeId: "necromancer.death-magic", atZero: 3, atTwelve: 12.6 },
            },
          },
          {
            kind: "apply-status",
            statusId: "poison",
            durationSeconds: {
              scaling: { attributeId: "necromancer.death-magic", atZero: 3, atTwelve: 12.6 },
            },
          },
          {
            kind: "apply-status",
            statusId: "weakness",
            durationSeconds: {
              scaling: { attributeId: "necromancer.death-magic", atZero: 3, atTwelve: 12.6 },
            },
          },
        ],
      },
    ],
  },
  {
    id: "necromancer.chilblains",
    name: "Chilblains",
    gwId: 144,
    type: "spell",
    elite: false,
    profession: "necromancer",
    attributeId: "necromancer.curses",
    cost: { kind: "energy", amount: 25 },
    activationSeconds: 2,
    rechargeSeconds: 8,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "You become Poisoned for 10 seconds. Foes in the area of your target
    // are struck for 10...44 cold damage and lose 1...2 enchantments": 37.2
    // and 2.
    effects: [
      { kind: "caster-gains-status", statusId: "poison", durationSeconds: 10 },
      {
        kind: "damage",
        amount: { scaling: { attributeId: "necromancer.curses", atZero: 10, atTwelve: 37.2 } },
        type: "cold",
        armorPenetration: 0,
      },
      { kind: "remove-status", category: "enchantment", count: 2 },
      {
        kind: "splash",
        hits: "foes",
        radius: AREA_IN_THE_AREA,
        maxTargets: undefined,
        effects: [
          {
            kind: "damage",
            amount: { scaling: { attributeId: "necromancer.curses", atZero: 10, atTwelve: 37.2 } },
            type: "cold",
            armorPenetration: 0,
          },
          { kind: "remove-status", category: "enchantment", count: 2 },
        ],
      },
    ],
  },
  {
    id: "necromancer.deathly-swarm",
    name: "Deathly Swarm",
    gwId: 105,
    type: "spell",
    elite: false,
    profession: "necromancer",
    attributeId: "necromancer.death-magic",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 2,
    rechargeSeconds: 6,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "Flies out slowly", as Fireball: a foe who sees it leave can step out
    // of its path, and then nobody is struck.
    projectile: { speed: RANGE_SPELL },
    // "Strikes for 30...90 cold damage on up to three targets in the
    // area": 78 on the target and the nearest two foes.
    effects: [
      {
        kind: "damage",
        amount: { scaling: { attributeId: "necromancer.death-magic", atZero: 30, atTwelve: 78 } },
        type: "cold",
        armorPenetration: 0,
      },
      {
        kind: "splash",
        hits: "foes",
        radius: AREA_IN_THE_AREA,
        maxTargets: 2,
        effects: [
          {
            kind: "damage",
            amount: {
              scaling: { attributeId: "necromancer.death-magic", atZero: 30, atTwelve: 78 },
            },
            type: "cold",
            armorPenetration: 0,
          },
        ],
      },
    ],
  },
  {
    id: "necromancer.ravenous-gaze",
    name: "Ravenous Gaze",
    gwId: 862,
    type: "spell",
    elite: true,
    profession: "necromancer",
    attributeId: "necromancer.blood-magic",
    cost: { kind: "energy", amount: 1 },
    activationSeconds: 1,
    rechargeSeconds: 10,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // 8% Health, paid once a cast. "Deal 20...40 damage and steal 20...40
    // Health from target foe and all nearby foes": 36 and 36.
    effects: [
      { kind: "sacrifice-health", percentOfMax: 8 },
      {
        kind: "damage",
        amount: { scaling: { attributeId: "necromancer.blood-magic", atZero: 20, atTwelve: 36 } },
        type: "typeless",
        armorPenetration: 0,
      },
      {
        kind: "life-steal",
        amount: { scaling: { attributeId: "necromancer.blood-magic", atZero: 20, atTwelve: 36 } },
      },
      {
        kind: "splash",
        hits: "foes",
        radius: AREA_NEARBY,
        maxTargets: undefined,
        effects: [
          {
            kind: "damage",
            amount: {
              scaling: { attributeId: "necromancer.blood-magic", atZero: 20, atTwelve: 36 },
            },
            type: "typeless",
            armorPenetration: 0,
          },
          {
            kind: "life-steal",
            amount: {
              scaling: { attributeId: "necromancer.blood-magic", atZero: 20, atTwelve: 36 },
            },
          },
        ],
      },
    ],
  },
  {
    id: "necromancer.vampiric-spirit",
    name: "Vampiric Spirit",
    gwId: 819,
    type: "enchantment",
    elite: true,
    profession: "necromancer",
    attributeId: "necromancer.blood-magic",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 1,
    rechargeSeconds: 8,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "Steal up to 15...60 Health from target foe. For 10 seconds, you have
    // +5...10 Health regeneration": 51, and the enchantment on the caster.
    effects: [
      {
        kind: "life-steal",
        amount: { scaling: { attributeId: "necromancer.blood-magic", atZero: 15, atTwelve: 51 } },
      },
      { kind: "caster-gains-status", statusId: "vampiric-spirit", durationSeconds: 10 },
    ],
  },
  /* ---------------------------------------------------------------------- */
  /* Count conditions (#2247), at their rank-12 values                       */
  /* ---------------------------------------------------------------------- */
  {
    id: "necromancer.discord",
    name: "Discord",
    gwId: 817,
    type: "spell",
    elite: true,
    profession: "necromancer",
    attributeId: "necromancer.death-magic",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 2,
    rechargeSeconds: 2,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // PvP: "If target foe is suffering from a condition and under the
    // effects of a hex or an enchantment, that foe suffers 30...110
    // damage": 94.
    effects: [
      {
        kind: "if",
        condition: {
          kind: "all-of",
          conditions: [
            { kind: "target-has", category: "condition" },
            { kind: "target-has-any", categories: ["hex", "enchantment"] },
          ],
        },
        effects: [
          {
            kind: "damage",
            amount: {
              scaling: { attributeId: "necromancer.death-magic", atZero: 30, atTwelve: 94 },
            },
            type: "typeless",
            armorPenetration: 0,
          },
        ],
      },
    ],
  },
  /* ---------------------------------------------------------------------- */
  /* Condition movement (#2259), at their rank-12 values                    */
  /* ---------------------------------------------------------------------- */
  {
    id: "necromancer.plague-sending",
    name: "Plague Sending",
    gwId: 149,
    type: "spell",
    elite: false,
    profession: "necromancer",
    attributeId: "necromancer.curses",
    cost: { kind: "energy", amount: 1 },
    activationSeconds: 1,
    rechargeSeconds: 5,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "Transfer 1...3 negative conditions and their remaining durations
    // from yourself to target foe and all adjacent foes": 2.6, so 3 at 12,
    // for 10% of the caster's Health, paid with none to move.
    effects: [
      { kind: "sacrifice-health", percentOfMax: 10 },
      {
        kind: "transfer-conditions",
        from: "caster",
        count: { scaling: { attributeId: "necromancer.curses", atZero: 1, atTwelve: 2.6 } },
        durationMultiplier: 1,
        copyToFoesWithin: AREA_ADJACENT,
      },
    ],
  },
  {
    id: "necromancer.mark-of-fury",
    name: "Mark of Fury",
    gwId: 1360,
    type: "hex",
    elite: false,
    profession: "necromancer",
    attributeId: "necromancer.blood-magic",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0.75,
    rechargeSeconds: 10,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "For 5 seconds, allies hitting target foe gain 0...2 strikes of
    // adrenaline. When this hex ends, that foe suffers from Cracked Armor
    // for 1...15 seconds": the status's.
    effects: [{ kind: "apply-status", statusId: "mark-of-fury", durationSeconds: { flat: 5 } }],
  },
  {
    id: "necromancer.foul-feast",
    name: "Foul Feast",
    gwId: 2057,
    type: "spell",
    elite: false,
    profession: "necromancer",
    attributeId: "necromancer.soul-reaping",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0.25,
    rechargeSeconds: 4,
    range: RANGE_SPELL,
    target: "single-other-ally",
    attack: undefined,
    // "All conditions are transferred from target other ally to yourself.
    // For each condition acquired in this way, you gain 0...45 Health and
    // 2...4 Energy. This skill recharges twice as fast if you remove
    // Disease from your target": 36 and 3.6. Disease is read before the
    // transfer takes it.
    effects: [
      {
        kind: "if",
        condition: { kind: "target-has-status", statusId: "disease" },
        effects: [{ kind: "recharge-faster", fraction: 0.5 }],
      },
      {
        kind: "transfer-conditions",
        from: "target",
        count: { flat: Number.POSITIVE_INFINITY },
        durationMultiplier: 1,
        healPerCondition: {
          scaling: { attributeId: "necromancer.soul-reaping", atZero: 0, atTwelve: 36 },
        },
      },
      {
        kind: "energy-gain",
        amount: { scaling: { attributeId: "necromancer.soul-reaping", atZero: 2, atTwelve: 3.6 } },
        perRemoved: "condition",
      },
    ],
  },
  {
    id: "necromancer.consume-corpse",
    name: "Consume Corpse",
    gwId: 98,
    type: "spell",
    elite: false,
    profession: "necromancer",
    attributeId: "necromancer.death-magic",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 1,
    // GW1 Aftercast delay: a shadow step that does not exclusively target a foe has none.
    aftercast: false,
    rechargeSeconds: 0,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "Exploit a random corpse" (#2268); none in reach, no use.
    corpse: { radius: RANGE_SPELL, pick: "random", elseSacrificePercent: undefined },
    // "You teleport to that corpse's location and gain 25...100 Health and
    // 5...20 Energy."
    effects: [
      { kind: "shadow-step", to: "corpse" },
      {
        kind: "heal",
        received: "gain",
        amount: {
          scaling: { attributeId: "necromancer.death-magic", atZero: 25, atTwelve: 85 },
        },
        recipient: "caster",
      },
      {
        kind: "energy-gain",
        amount: {
          scaling: { attributeId: "necromancer.death-magic", atZero: 5, atTwelve: 17 },
        },
      },
    ],
  },
  {
    id: "necromancer.necrotic-traversal",
    name: "Necrotic Traversal",
    gwId: 97,
    type: "spell",
    elite: false,
    profession: "necromancer",
    attributeId: "necromancer.death-magic",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0.75,
    rechargeSeconds: 0,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "Exploit a random corpse or sacrifice 30...20% health" (#2268): the
    // price falls as Death Magic rises.
    corpse: {
      radius: RANGE_SPELL,
      pick: "random",
      elseSacrificePercent: {
        scaling: { attributeId: "necromancer.death-magic", atZero: 30, atTwelve: 22 },
      },
    },
    // "...to teleport to target foe's location. You become Diseased for 6
    // seconds and all nearby foes become Poisoned for 5...20 seconds": the
    // target, and every other foe near where you land.
    effects: [
      { kind: "shadow-step", to: "target" },
      { kind: "apply-status", statusId: "disease", durationSeconds: { flat: 6 }, on: "caster" },
      {
        kind: "apply-status",
        statusId: "poison",
        durationSeconds: {
          scaling: { attributeId: "necromancer.death-magic", atZero: 5, atTwelve: 17 },
        },
      },
      {
        kind: "splash",
        hits: "foes",
        radius: AREA_NEARBY,
        around: "caster",
        maxTargets: undefined,
        effects: [
          {
            kind: "apply-status",
            statusId: "poison",
            durationSeconds: {
              scaling: { attributeId: "necromancer.death-magic", atZero: 5, atTwelve: 17 },
            },
          },
        ],
      },
    ],
  },
  {
    id: "necromancer.masochism",
    name: "Masochism",
    gwId: 2139,
    type: "enchantment",
    elite: false,
    profession: "necromancer",
    attributeId: "necromancer.soul-reaping",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 1,
    rechargeSeconds: 20,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // PvP: "For 30 seconds, you gain 1...3 Energy whenever you sacrifice
    // Health": the status's.
    effects: [{ kind: "apply-status", statusId: "masochism", durationSeconds: { flat: 30 } }],
  },
  {
    id: "necromancer.spoil-victor",
    name: "Spoil Victor",
    gwId: 1066,
    type: "hex",
    elite: true,
    profession: "necromancer",
    attributeId: "necromancer.blood-magic",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 1,
    rechargeSeconds: 10,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // The PvP split (3233): "For 3...15 seconds, whenever target foe attacks
    // or casts a spell on a creature with less Health that foe loses
    // 15...75 Health" (#2282); the base record is 1066.
    effects: [
      {
        kind: "apply-status",
        statusId: "spoil-victor",
        durationSeconds: {
          scaling: { attributeId: "necromancer.blood-magic", atZero: 3, atTwelve: 12.6 },
        },
      },
    ],
  },
  /* ---------------------------------------------------------------------- */
  /* Staples (#2278), at their rank-12 values                               */
  /* ---------------------------------------------------------------------- */
  {
    id: "necromancer.mark-of-subversion",
    name: "Mark of Subversion",
    gwId: 127,
    type: "hex",
    elite: false,
    profession: "necromancer",
    attributeId: "necromancer.blood-magic",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 2,
    rechargeSeconds: 30,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "For 6 seconds, the next time target foe casts a spell that targets
    // an ally of that foe, the spell fails and you steal up to 10...92
    // Health from that foe." The steal is the hex's own.
    effects: [
      { kind: "apply-status", statusId: "mark-of-subversion", durationSeconds: { flat: 6 } },
    ],
  },
  {
    id: "necromancer.signet-of-suffering",
    name: "Signet of Suffering",
    gwId: 1364,
    type: "signet",
    elite: true,
    profession: "necromancer",
    attributeId: "necromancer.blood-magic",
    cost: undefined,
    activationSeconds: 0,
    rechargeSeconds: 4,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "You suffer from Bleeding for 6 seconds. The next Necromancer skill
    // that targets a foe causes Bleeding for 2...16 seconds" (#2333): no
    // duration, it waits for that skill.
    effects: [
      { kind: "caster-gains-status", statusId: "bleeding", durationSeconds: 6 },
      {
        kind: "apply-status",
        statusId: "signet-of-suffering",
        durationSeconds: { flat: Number.POSITIVE_INFINITY },
      },
    ],
  },
  /* ---------------------------------------------------------------------- */
  /* Staples (#2313), at their rank-12 values                               */
  /* ---------------------------------------------------------------------- */
  {
    id: "necromancer.unholy-feast",
    name: "Unholy Feast",
    gwId: 110,
    type: "spell",
    elite: false,
    profession: "necromancer",
    attributeId: "necromancer.blood-magic",
    cost: { kind: "energy", amount: 15 },
    activationSeconds: 0.75,
    rechargeSeconds: 20,
    range: RANGE_SPELL,
    // "Foes in the area": the area around you, so it needs no target.
    target: "self",
    attack: undefined,
    // The base record; its numbers are the PvP split's (3058), 20 s
    // recharge. "Steal up to 10...65 Health from up to 1...4 foes in the
    // area": the nearest 3 at rank 12, 54 from each.
    effects: [
      {
        kind: "splash",
        hits: "foes",
        radius: AREA_IN_THE_AREA,
        maxTargets: {
          scaling: { attributeId: "necromancer.blood-magic", atZero: 1, atTwelve: 3.4 },
        },
        effects: [
          {
            kind: "life-steal",
            amount: {
              scaling: { attributeId: "necromancer.blood-magic", atZero: 10, atTwelve: 54 },
            },
          },
        ],
      },
    ],
  },
  {
    id: "necromancer.tainted-flesh",
    name: "Tainted Flesh",
    gwId: 113,
    type: "enchantment",
    elite: true,
    profession: "necromancer",
    attributeId: "necromancer.death-magic",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 1,
    rechargeSeconds: 0,
    range: RANGE_SPELL,
    target: "self",
    area: {
      radius: AREA_IN_THE_AREA,
      origin: "caster",
      affects: "allies",
      maxTargets: undefined,
      includesCaster: true,
    },
    attack: undefined,
    // "For 20...44 seconds, allies in the area are immune to disease, and
    // anyone striking those allies in melee becomes Diseased for 3...15
    // seconds": 39 s, the caster among them.
    effects: [
      {
        kind: "apply-status",
        statusId: "tainted-flesh",
        durationSeconds: {
          scaling: { attributeId: "necromancer.death-magic", atZero: 20, atTwelve: 39.2 },
        },
      },
    ],
  },
  {
    id: "necromancer.dark-aura",
    name: "Dark Aura",
    gwId: 116,
    type: "enchantment",
    elite: false,
    profession: "necromancer",
    attributeId: "necromancer.death-magic",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 1,
    rechargeSeconds: 10,
    range: RANGE_SPELL,
    target: "single-ally",
    attack: undefined,
    // "For 30 seconds, whenever target ally sacrifices Health, Dark Aura
    // deals 5...50 shadow damage to adjacent foes, and you lose 5...20
    // Health."
    effects: [{ kind: "apply-status", statusId: "dark-aura", durationSeconds: { flat: 30 } }],
  },
  {
    id: "necromancer.life-transfer",
    name: "Life Transfer",
    gwId: 126,
    type: "hex",
    elite: true,
    profession: "necromancer",
    attributeId: "necromancer.blood-magic",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 1,
    rechargeSeconds: 20,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "For 6...12 seconds, target foe and adjacent foes suffer -3...8
    // Health degeneration, which you gain as Health regeneration": as Life
    // Siphon's, the caster's regeneration for each foe it hexed (#4167).
    effects: [
      { kind: "apply-status", statusId: "life-transfer", durationSeconds: LIFE_TRANSFER_SECONDS },
      {
        kind: "splash",
        hits: "foes",
        radius: AREA_ADJACENT,
        maxTargets: undefined,
        effects: [
          {
            kind: "apply-status",
            statusId: "life-transfer",
            durationSeconds: LIFE_TRANSFER_SECONDS,
          },
        ],
      },
    ],
  },
  {
    id: "necromancer.demonic-flesh",
    name: "Demonic Flesh",
    gwId: 130,
    type: "enchantment",
    elite: false,
    profession: "necromancer",
    attributeId: "necromancer.blood-magic",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 1,
    rechargeSeconds: 30,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "For 30...60 seconds, whenever you use a skill that targets a foe,
    // you deal 5...20 shadow damage to all other foes adjacent to you."
    effects: [
      {
        kind: "apply-status",
        statusId: "demonic-flesh",
        durationSeconds: {
          scaling: { attributeId: "necromancer.blood-magic", atZero: 30, atTwelve: 54 },
        },
      },
    ],
  },
  {
    id: "necromancer.feast-of-corruption",
    name: "Feast of Corruption",
    gwId: 151,
    type: "spell",
    elite: true,
    profession: "necromancer",
    attributeId: "necromancer.curses",
    cost: { kind: "energy", amount: 15 },
    activationSeconds: 2,
    rechargeSeconds: 15,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "Target foe and all adjacent foes are struck for 16...80 shadow
    // damage. You steal up to 8...40 Health from each struck foe who is
    // suffering from a hex": the hexes read once the damage is dealt.
    effects: [
      {
        kind: "splash",
        hits: "foes",
        radius: AREA_ADJACENT,
        includesCentre: true,
        maxTargets: undefined,
        effects: [
          {
            kind: "damage",
            amount: {
              scaling: { attributeId: "necromancer.curses", atZero: 16, atTwelve: 67.2 },
            },
            type: "shadow",
            armorPenetration: 0,
          },
        ],
      },
      {
        kind: "splash",
        hits: "foes",
        radius: AREA_ADJACENT,
        includesCentre: true,
        maxTargets: undefined,
        onlyIf: { kind: "target-has", category: "hex" },
        effects: [
          {
            kind: "life-steal",
            amount: {
              scaling: { attributeId: "necromancer.curses", atZero: 8, atTwelve: 33.6 },
            },
          },
        ],
      },
    ],
  },
  {
    id: "necromancer.weaken-knees",
    name: "Weaken Knees",
    gwId: 822,
    type: "hex",
    elite: true,
    profession: "necromancer",
    attributeId: "necromancer.curses",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 1,
    rechargeSeconds: 5,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "For 1...16 seconds, target foe suffers -1...4 Health degeneration
    // and takes 5...20 damage while moving."
    effects: [
      {
        kind: "apply-status",
        statusId: "weaken-knees",
        durationSeconds: {
          scaling: { attributeId: "necromancer.curses", atZero: 1, atTwelve: 13 },
        },
      },
    ],
  },
  // Staples (#2314).
  {
    id: "necromancer.ulcerous-lungs",
    name: "Ulcerous Lungs",
    gwId: 1358,
    type: "hex",
    elite: false,
    profession: "necromancer",
    attributeId: "necromancer.curses",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 1,
    rechargeSeconds: 10,
    range: RANGE_SPELL,
    target: "single-enemy",
    // "Target foe and all nearby foes."
    area: {
      radius: AREA_NEARBY,
      origin: "target",
      affects: "enemies",
      maxTargets: undefined,
      includesCaster: false,
    },
    attack: undefined,
    // "For 10...30 seconds, target foe and all nearby foes suffer from -4
    // Health degeneration when Bleeding, and whenever they use a shout or
    // chant, they Bleed for 5...20 seconds": 26 s at rank 12.
    effects: [
      {
        kind: "apply-status",
        statusId: "ulcerous-lungs",
        durationSeconds: {
          scaling: { attributeId: "necromancer.curses", atZero: 10, atTwelve: 26 },
        },
      },
    ],
  },
  {
    id: "necromancer.blood-bond",
    name: "Blood Bond",
    gwId: 835,
    type: "hex",
    elite: false,
    profession: "necromancer",
    attributeId: "necromancer.blood-magic",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 1,
    rechargeSeconds: 8,
    range: RANGE_SPELL,
    target: "single-enemy",
    // "Target foe and all adjacent foes."
    area: {
      radius: AREA_ADJACENT,
      origin: "target",
      affects: "enemies",
      maxTargets: undefined,
      includesCaster: false,
    },
    attack: undefined,
    // "For 3...12 seconds, target foe and all adjacent foes are hexed with
    // Blood Bond": 10.2 s at rank 12.
    effects: [
      {
        kind: "apply-status",
        statusId: "blood-bond",
        durationSeconds: {
          scaling: { attributeId: "necromancer.blood-magic", atZero: 3, atTwelve: 10.2 },
        },
      },
    ],
  },
  {
    id: "necromancer.poisoned-heart",
    name: "Poisoned Heart",
    gwId: 840,
    type: "spell",
    elite: false,
    profession: "necromancer",
    attributeId: "necromancer.curses",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0.25,
    rechargeSeconds: 12,
    range: RANGE_SPELL,
    // "You and all adjacent foes": round you, so it needs no target.
    target: "self",
    attack: undefined,
    // "You and all adjacent foes are Poisoned for 5...15 seconds": 13 s at
    // rank 12, the caster too.
    effects: [
      {
        kind: "apply-status",
        statusId: "poison",
        durationSeconds: {
          scaling: { attributeId: "necromancer.curses", atZero: 5, atTwelve: 13 },
        },
        on: "caster",
      },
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
              scaling: { attributeId: "necromancer.curses", atZero: 5, atTwelve: 13 },
            },
          },
        ],
      },
    ],
  },
  {
    id: "necromancer.vile-miasma",
    name: "Vile Miasma",
    gwId: 828,
    type: "hex",
    elite: false,
    profession: "necromancer",
    attributeId: "necromancer.death-magic",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 1,
    rechargeSeconds: 15,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "Target foe is struck for 10...65 cold damage. If suffering from a
    // condition, that foe is hexed with Vile Miasma and suffers -1...5
    // Health degeneration for 10 seconds": 54 at rank 12; no condition, no
    // hex.
    effects: [
      {
        kind: "damage",
        amount: {
          scaling: { attributeId: "necromancer.death-magic", atZero: 10, atTwelve: 54 },
        },
        type: "cold",
        armorPenetration: 0,
      },
      {
        kind: "if",
        condition: { kind: "target-has-any", categories: ["condition"] },
        effects: [{ kind: "apply-status", statusId: "vile-miasma", durationSeconds: { flat: 10 } }],
      },
    ],
  },
  {
    id: "necromancer.depravity",
    name: "Depravity",
    gwId: 820,
    type: "hex",
    elite: true,
    profession: "necromancer",
    attributeId: "necromancer.curses",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 1,
    rechargeSeconds: 15,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "For 5...20 seconds, whenever target foe casts a spell, that foe and
    // one nearby foe lose 1...5 Energy": 17 s at rank 12.
    effects: [
      {
        kind: "apply-status",
        statusId: "depravity",
        durationSeconds: {
          scaling: { attributeId: "necromancer.curses", atZero: 5, atTwelve: 17 },
        },
      },
    ],
  },
  {
    id: "necromancer.cultists-fervor",
    name: "Cultist's Fervor",
    gwId: 806,
    type: "enchantment",
    elite: true,
    profession: "necromancer",
    attributeId: "necromancer.blood-magic",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 1,
    rechargeSeconds: 15,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "For 5 seconds and 3 seconds longer for every rank of Soul Reaping,
    // your Necromancer spells cost -1...6 Energy to cast, but you suffer
    // from Bleeding for 10 seconds each time you cast a Necromancer spell":
    // the duration at Soul Reaping, 41 s at rank 12, whatever its own
    // attribute.
    effects: [
      {
        kind: "apply-status",
        statusId: "cultists-fervor",
        durationSeconds: {
          scaling: { attributeId: "necromancer.soul-reaping", atZero: 5, atTwelve: 41 },
        },
      },
    ],
  },
  {
    id: "necromancer.blood-drinker",
    name: "Blood Drinker",
    gwId: 1076,
    type: "spell",
    elite: false,
    profession: "necromancer",
    attributeId: "necromancer.blood-magic",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 2,
    rechargeSeconds: 8,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "If your Health is above 90%, you begin Bleeding for 6 seconds. Steal
    // up to 20...65 Health from target foe": 56 at rank 12, in the text's
    // order, so the check reads your Health before the steal.
    effects: [
      {
        kind: "if",
        condition: { kind: "not", condition: { kind: "caster-health-below", fraction: 0.9 } },
        effects: [
          {
            kind: "apply-status",
            statusId: "bleeding",
            durationSeconds: { flat: 6 },
            on: "caster",
          },
        ],
      },
      {
        kind: "life-steal",
        amount: {
          scaling: { attributeId: "necromancer.blood-magic", atZero: 20, atTwelve: 56 },
        },
      },
    ],
  },
  /* ---------------------------------------------------------------------- */
  /* Mechanics (#2321), each scaled number by its rank                       */
  /* ---------------------------------------------------------------------- */
  {
    id: "necromancer.rising-bile",
    name: "Rising Bile",
    gwId: 935,
    type: "hex",
    elite: false,
    profession: "necromancer",
    attributeId: "necromancer.death-magic",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 1,
    rechargeSeconds: 20,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "For 20 seconds, this hex does nothing. When Rising Bile ends, that
    // foe and all foes in the area take 1...6 damage for each second Rising
    // Bile was in effect." The burst is the hex's own.
    effects: [{ kind: "apply-status", statusId: "rising-bile", durationSeconds: { flat: 20 } }],
  },
  {
    id: "necromancer.grenths-balance",
    name: "Grenth's Balance",
    gwId: 86,
    type: "spell",
    elite: true,
    profession: "necromancer",
    attributeId: undefined,
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 0.25,
    rechargeSeconds: 10,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "If target foe has more Health than you, you gain half the difference
    // (up to your maximum Health), and that foe loses an equal amount. If
    // this foe has less Health than you, you lose half the difference, and
    // that foe gains an equal amount."
    effects: [{ kind: "balance-health" }],
  },
  {
    id: "necromancer.oppressive-gaze",
    name: "Oppressive Gaze",
    gwId: 864,
    type: "spell",
    elite: false,
    profession: "necromancer",
    attributeId: "necromancer.blood-magic",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 1,
    rechargeSeconds: 10,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "Target foe and adjacent foes take 10...30 shadow damage. Foes
    // already suffering from a condition are Poisoned and Weakened for
    // 3...12 seconds" (#2406): 26 and 10 at rank 12. The conditions go
    // first, so "already" reads each foe before its own Poison lands.
    effects: [
      {
        kind: "splash",
        hits: "foes",
        radius: AREA_ADJACENT,
        includesCentre: true,
        maxTargets: undefined,
        onlyIf: { kind: "target-has", category: "condition" },
        effects: [
          {
            kind: "apply-status",
            statusId: "poison",
            durationSeconds: {
              scaling: { attributeId: "necromancer.blood-magic", atZero: 3, atTwelve: 10.2 },
            },
          },
          {
            kind: "apply-status",
            statusId: "weakness",
            durationSeconds: {
              scaling: { attributeId: "necromancer.blood-magic", atZero: 3, atTwelve: 10.2 },
            },
          },
        ],
      },
      {
        kind: "splash",
        hits: "foes",
        radius: AREA_ADJACENT,
        includesCentre: true,
        maxTargets: undefined,
        effects: [
          {
            kind: "damage",
            amount: {
              scaling: { attributeId: "necromancer.blood-magic", atZero: 10, atTwelve: 26 },
            },
            type: "shadow",
            armorPenetration: 0,
          },
        ],
      },
    ],
  },
  {
    id: "necromancer.envenom-enchantments",
    name: "Envenom Enchantments",
    gwId: 936,
    type: "spell",
    elite: false,
    profession: "necromancer",
    attributeId: "necromancer.curses",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 1,
    rechargeSeconds: 15,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "Target foe loses one enchantment. For every remaining enchantment,
    // target foe is poisoned for 3...10 seconds" (#2406): 8.6 s each at
    // rank 12, counted once the one is gone; none left, no Poison.
    effects: [
      { kind: "remove-status", category: "enchantment", count: 1 },
      {
        kind: "apply-status",
        statusId: "poison",
        durationSeconds: { flat: 0 },
        per: {
          count: { kind: "statuses", on: "target", categories: ["enchantment"] },
          amount: { scaling: { attributeId: "necromancer.curses", atZero: 3, atTwelve: 8.6 } },
          max: undefined,
        },
      },
    ],
  },
  {
    id: "necromancer.withering-aura",
    name: "Withering Aura",
    gwId: 1997,
    type: "enchantment",
    elite: false,
    profession: "necromancer",
    attributeId: "necromancer.death-magic",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 1,
    rechargeSeconds: 3,
    range: RANGE_SPELL,
    target: "single-ally",
    attack: undefined,
    // "For 5...20 seconds, target ally's melee attacks cause Weakness for
    // 5...20 seconds" (#2411): 17 s at rank 12, and the Weakness the
    // caster's too, whatever the ally's Death Magic.
    effects: [
      {
        kind: "apply-status",
        statusId: "withering-aura",
        durationSeconds: {
          scaling: { attributeId: "necromancer.death-magic", atZero: 5, atTwelve: 17 },
        },
      },
    ],
  },
  {
    id: "necromancer.hexers-vigor",
    name: "Hexer's Vigor",
    gwId: 2138,
    type: "enchantment",
    elite: false,
    profession: "necromancer",
    attributeId: "necromancer.soul-reaping",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0.25,
    rechargeSeconds: 10,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "For 10 seconds, you have +1...8 Health regeneration. Hexer's Vigor
    // ends if you cast a non-hex skill" (#2411).
    effects: [{ kind: "apply-status", statusId: "hexers-vigor", durationSeconds: { flat: 10 } }],
  },
  {
    id: "necromancer.angorodons-gaze",
    name: "Angorodon's Gaze",
    gwId: 2189,
    type: "spell",
    elite: false,
    profession: "necromancer",
    attributeId: "necromancer.soul-reaping",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 1,
    rechargeSeconds: 10,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "Steal 10...50 Health from target foe. If you are suffering from a
    // condition, you gain 3...12 Energy" (#2499).
    effects: [
      {
        kind: "life-steal",
        amount: {
          scaling: { attributeId: "necromancer.soul-reaping", atZero: 10, atTwelve: 42 },
        },
      },
      {
        kind: "if",
        condition: { kind: "caster-has", category: "condition" },
        effects: [
          {
            kind: "energy-gain",
            amount: {
              scaling: { attributeId: "necromancer.soul-reaping", atZero: 3, atTwelve: 10.2 },
            },
          },
        ],
      },
    ],
  },
];
