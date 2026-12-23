import {
  AREA_ADJACENT,
  AREA_EARSHOT,
  AREA_IN_THE_AREA,
  AREA_NEARBY,
  RANGE_MELEE,
  RANGE_SPELL,
} from "../../distances.js";
import { KNOCKDOWN_SECONDS, type HealEffect, type Skill } from "../types.js";

/**
 * Release Enchantments' heal (#2432): 5...35 for each Monk enchantment
 * its use took off the caster.
 */
const RELEASE_ENCHANTMENTS_HEAL: HealEffect = {
  kind: "heal",
  received: "heal",
  amount: { flat: 0 },
  per: {
    count: { kind: "removed", categories: ["enchantment"], profession: "monk" },
    amount: { scaling: { attributeId: "monk.divine-favor", atZero: 5, atTwelve: 29 } },
    max: undefined,
  },
};

export const MONK_SKILLS: readonly Skill[] = [
  {
    id: "monk.orison-of-healing",
    name: "Orison of Healing",
    gwId: 281,
    type: "spell",
    elite: false,
    profession: "monk",
    attributeId: "monk.healing-prayers",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 1,
    rechargeSeconds: 2,
    range: RANGE_SPELL,
    target: "single-ally",
    attack: undefined,
    // "Heal target ally for 30...70...80 Health".
    effects: [
      {
        kind: "heal",
        received: "heal",
        amount: {
          scaling: { attributeId: "monk.healing-prayers", atZero: 30, atTwelve: 70 },
        },
      },
    ],
  },
  {
    id: "monk.mend-condition",
    name: "Mend Condition",
    gwId: 275,
    type: "spell",
    elite: false,
    profession: "monk",
    attributeId: "monk.protection-prayers",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0.75,
    rechargeSeconds: 2,
    range: RANGE_SPELL,
    target: "single-other-ally",
    attack: undefined,
    // "Remove one condition from target other ally. If a condition is
    // removed, that ally is healed for 5...57...70 health."
    effects: [
      { kind: "remove-status", category: "condition", count: 1 },
      {
        kind: "if",
        condition: { kind: "removed", category: "condition" },
        effects: [
          {
            kind: "heal",
            received: "heal",
            amount: {
              scaling: { attributeId: "monk.protection-prayers", atZero: 5, atTwelve: 57 },
            },
          },
        ],
      },
    ],
  },
  {
    id: "monk.guardian",
    name: "Guardian",
    gwId: 258,
    type: "enchantment",
    elite: false,
    profession: "monk",
    attributeId: "monk.protection-prayers",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 1,
    rechargeSeconds: 6,
    range: RANGE_SPELL,
    target: "single-ally",
    attack: undefined,
    // A 50% chance to block attacks (#534), for as long as its rank allows.
    effects: [
      {
        kind: "apply-status",
        statusId: "guardian",
        durationSeconds: {
          scaling: { attributeId: "monk.protection-prayers", atZero: 2, atTwelve: 6 },
        },
      },
    ],
  },
  {
    id: "monk.mending",
    name: "Mending",
    gwId: 290,
    type: "enchantment",
    elite: false,
    profession: "monk",
    attributeId: "monk.healing-prayers",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 2,
    rechargeSeconds: 0,
    range: RANGE_SPELL,
    target: "single-ally",
    attack: undefined,
    // The first maintained enchantment (#837): +3 Health regeneration, its
    // rank-12 value, for −1 energy pip on its caster while it lasts.
    effects: [{ kind: "maintain-status", on: "target", statusId: "mending" }],
  },

  /* ---------------------------------------------------------------------- */
  /* An effect that depends on how things stand (#794)                      */
  /* ---------------------------------------------------------------------- */

  {
    id: "monk.word-of-healing",
    name: "Word of Healing",
    gwId: 282,
    type: "spell",
    elite: true,
    profession: "monk",
    attributeId: "monk.healing-prayers",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0.75,
    rechargeSeconds: 3,
    range: RANGE_SPELL,
    target: "single-ally",
    attack: undefined,
    // "Heal target ally for 5...81...100 Health. Heal for an additional
    // 30...98...115 Health if that ally is below 50% health."
    effects: [
      {
        kind: "heal",
        received: "heal",
        amount: { scaling: { attributeId: "monk.healing-prayers", atZero: 5, atTwelve: 81 } },
      },
      {
        kind: "if",
        condition: { kind: "target-health-below", fraction: 0.5 },
        effects: [
          {
            kind: "heal",
            received: "heal",
            amount: {
              scaling: { attributeId: "monk.healing-prayers", atZero: 30, atTwelve: 98 },
            },
          },
        ],
      },
    ],
  },
  {
    id: "monk.dwaynas-kiss",
    name: "Dwayna's Kiss",
    gwId: 283,
    type: "spell",
    elite: false,
    profession: "monk",
    attributeId: "monk.healing-prayers",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 1,
    rechargeSeconds: 3,
    range: RANGE_SPELL,
    target: "single-other-ally",
    attack: undefined,
    // "Heal target other ally for 20...56...65 Health and an additional
    // 15...35...40 Health for each enchantment or hex on that ally" (#920):
    // one heal (#1760).
    effects: [
      {
        kind: "heal",
        received: "heal",
        amount: { scaling: { attributeId: "monk.healing-prayers", atZero: 20, atTwelve: 56 } },
        per: {
          count: { kind: "statuses", on: "target", categories: ["enchantment", "hex"] },
          amount: { scaling: { attributeId: "monk.healing-prayers", atZero: 15, atTwelve: 35 } },
          max: undefined,
        },
      },
    ],
  },
  {
    id: "monk.heal-area",
    name: "Heal Area",
    gwId: 280,
    type: "spell",
    elite: false,
    profession: "monk",
    attributeId: "monk.healing-prayers",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 1,
    rechargeSeconds: 5,
    range: RANGE_SPELL,
    target: "self",
    // "Heal yourself and all adjacent creatures for 30...150...180
    // Health": foes too. Priest Annihilation's priest casts it (#1186).
    area: {
      radius: AREA_ADJACENT,
      origin: "caster",
      affects: "all",
      maxTargets: undefined,
      includesCaster: true,
    },
    attack: undefined,
    effects: [
      {
        kind: "heal",
        received: "heal",
        amount: { scaling: { attributeId: "monk.healing-prayers", atZero: 30, atTwelve: 150 } },
      },
    ],
  },

  /* ---------------------------------------------------------------------- */
  /* Resurrection (#812)                                                   */
  /* ---------------------------------------------------------------------- */

  {
    id: "monk.restore-life",
    name: "Restore Life",
    gwId: 314,
    type: "spell",
    elite: false,
    profession: "monk",
    attributeId: "monk.healing-prayers",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 4,
    rechargeSeconds: 8,
    // "Touch the body of a fallen party member": at hand, as Blood Ritual.
    touch: true,
    range: RANGE_MELEE,
    target: "single-dead-ally",
    attack: undefined,
    // "Target party member is returned to life with 20...56...65% health
    // and 42...80...90% energy."
    effects: [
      {
        kind: "resurrect",
        health: {
          kind: "percent",
          percent: {
            scaling: { attributeId: "monk.healing-prayers", atZero: 20, atTwelve: 56 },
          },
        },
        energyPercent: {
          scaling: { attributeId: "monk.healing-prayers", atZero: 42, atTwelve: 80.4 },
        },
        perPartyMemberWithin: undefined,
        at: "corpse",
      },
    ],
  },
  {
    id: "monk.rebirth",
    name: "Rebirth",
    gwId: 306,
    type: "spell",
    elite: false,
    profession: "monk",
    attributeId: "monk.protection-prayers",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 5,
    rechargeSeconds: 0,
    range: RANGE_SPELL,
    target: "single-dead-ally",
    attack: undefined,
    // "Target party member is returned to life with 25% Health and zero
    // Energy, and is teleported to your current location. All of target's
    // skills are disabled for 10...4...3 seconds. This spell consumes all
    // your remaining energy." 4 s at Protection Prayers 12.
    effects: [
      {
        kind: "resurrect",
        health: { kind: "percent", percent: { flat: 25 } },
        energyPercent: { flat: 0 },
        perPartyMemberWithin: undefined,
        at: "caster",
      },
      {
        kind: "if",
        condition: { kind: "resurrected" },
        effects: [
          {
            kind: "disable-skill",
            which: "all",
            seconds: {
              scaling: { attributeId: "monk.protection-prayers", atZero: 10, atTwelve: 4.4 },
            },
          },
        ],
      },
      { kind: "drain-own-energy" },
    ],
  },
  {
    id: "monk.protective-spirit",
    name: "Protective Spirit",
    gwId: 245,
    type: "enchantment",
    elite: false,
    profession: "monk",
    attributeId: "monk.protection-prayers",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 0.25,
    rechargeSeconds: 5,
    range: RANGE_SPELL,
    target: "single-ally",
    attack: undefined,
    // "For 5...19...23 seconds, target ally cannot lose more than 10%
    // health due to damage from a single attack or spell": 19 s, its
    // rank-12 value; the cap is the status's.
    effects: [
      {
        kind: "apply-status",
        statusId: "protective-spirit",
        durationSeconds: {
          scaling: { attributeId: "monk.protection-prayers", atZero: 5, atTwelve: 19.4 },
        },
      },
    ],
  },
  {
    id: "monk.infuse-health",
    name: "Infuse Health",
    gwId: 292,
    type: "spell",
    elite: false,
    profession: "monk",
    attributeId: "monk.healing-prayers",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 0.25,
    rechargeSeconds: 0,
    range: RANGE_SPELL,
    target: "single-other-ally",
    attack: undefined,
    // "Lose half your current health. Target other ally is healed for
    // 100...129...136% of the amount you lost."
    effects: [
      {
        kind: "give-health",
        fractionOfCurrent: 0.5,
        healPercent: {
          scaling: { attributeId: "monk.healing-prayers", atZero: 100, atTwelve: 128.8 },
        },
      },
    ],
  },

  /* ---------------------------------------------------------------------- */
  /* Monk and Necromancer staples (#944)                                    */
  /* ---------------------------------------------------------------------- */
  {
    id: "monk.patient-spirit",
    name: "Patient Spirit",
    gwId: 2061,
    type: "enchantment",
    elite: false,
    profession: "monk",
    attributeId: "monk.healing-prayers",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0.25,
    rechargeSeconds: 4,
    range: RANGE_SPELL,
    target: "single-ally",
    attack: undefined,
    // "For 2 seconds ... Unless this enchantment ends prematurely, that
    // ally is healed for 30...102...120 Health": the status's `expires`.
    effects: [{ kind: "apply-status", statusId: "patient-spirit", durationSeconds: { flat: 2 } }],
  },
  {
    id: "monk.holy-veil",
    name: "Holy Veil",
    gwId: 309,
    type: "enchantment",
    elite: false,
    profession: "monk",
    attributeId: undefined,
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 1,
    rechargeSeconds: 12,
    range: RANGE_SPELL,
    target: "single-ally",
    attack: undefined,
    // "While you maintain this enchantment, any hex cast on target ally
    // take twice as long to cast. When Holy Veil ends, one hex is removed."
    effects: [{ kind: "maintain-status", on: "target", statusId: "holy-veil" }],
  },

  /* ---------------------------------------------------------------------- */
  /* Monk staples (#987)                                                    */
  /* ---------------------------------------------------------------------- */

  {
    id: "monk.heal-other",
    name: "Heal Other",
    gwId: 286,
    type: "spell",
    elite: false,
    profession: "monk",
    attributeId: "monk.healing-prayers",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 0.75,
    rechargeSeconds: 3,
    range: RANGE_SPELL,
    target: "single-other-ally",
    attack: undefined,
    // "Heal target other ally for 35...151...180 health."
    effects: [
      {
        kind: "heal",
        received: "heal",
        amount: {
          scaling: { attributeId: "monk.healing-prayers", atZero: 35, atTwelve: 151 },
        },
      },
    ],
  },
  {
    id: "monk.reversal-of-fortune",
    name: "Reversal of Fortune",
    gwId: 307,
    type: "enchantment",
    elite: false,
    profession: "monk",
    attributeId: "monk.protection-prayers",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0.25,
    rechargeSeconds: 2,
    range: RANGE_SPELL,
    target: "single-ally",
    attack: undefined,
    // "For 8 seconds, the next time target ally would take damage or life
    // steal, that ally gains that amount of health instead, maximum
    // 15...67...80": the 67 cap is the status's.
    effects: [
      { kind: "apply-status", statusId: "reversal-of-fortune", durationSeconds: { flat: 8 } },
    ],
  },
  {
    id: "monk.smite-hex",
    name: "Smite Hex",
    gwId: 302,
    type: "spell",
    elite: false,
    profession: "monk",
    attributeId: "monk.smiting-prayers",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 1,
    rechargeSeconds: 12,
    range: RANGE_SPELL,
    target: "single-ally",
    attack: undefined,
    // "Remove a hex from target ally. If a hex is removed, foes in the area
    // suffer 10...70...85 holy damage": the area is the ally's.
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
                  scaling: { attributeId: "monk.smiting-prayers", atZero: 10, atTwelve: 70 },
                },
                type: "holy",
                armorPenetration: 0,
              },
            ],
          },
        ],
      },
    ],
  },
  {
    id: "monk.restore-condition",
    name: "Restore Condition",
    gwId: 276,
    type: "spell",
    elite: true,
    profession: "monk",
    attributeId: "monk.protection-prayers",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0.75,
    rechargeSeconds: 2,
    range: RANGE_SPELL,
    target: "single-other-ally",
    attack: undefined,
    // "Remove all conditions from target other ally. That ally is healed
    // 10...58...70 health for each condition removed."
    effects: [
      { kind: "remove-status", category: "condition", count: "all" },
      {
        kind: "heal",
        received: "heal",
        perRemoved: "condition",
        amount: {
          scaling: { attributeId: "monk.protection-prayers", atZero: 10, atTwelve: 58 },
        },
      },
    ],
  },
  /* ---------------------------------------------------------------------- */
  /* Monk staples 3 (#1039)                                                 */
  /* ---------------------------------------------------------------------- */

  {
    id: "monk.cure-hex",
    name: "Cure Hex",
    gwId: 2003,
    type: "spell",
    elite: false,
    profession: "monk",
    attributeId: "monk.healing-prayers",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 1,
    rechargeSeconds: 12,
    range: RANGE_SPELL,
    target: "single-ally",
    attack: undefined,
    // "Remove one Hex from target ally. If a Hex was removed, that ally is
    // healed for 30...86...100 Health": the current page's 86, not the 102
    // guildwars.fandom still quotes from before the cut.
    effects: [
      { kind: "remove-status", category: "hex", count: 1 },
      {
        kind: "if",
        condition: { kind: "removed", category: "hex" },
        effects: [
          {
            kind: "heal",
            received: "heal",
            amount: {
              scaling: { attributeId: "monk.healing-prayers", atZero: 30, atTwelve: 86 },
            },
          },
        ],
      },
    ],
  },
  {
    id: "monk.smite-condition",
    name: "Smite Condition",
    gwId: 2004,
    type: "spell",
    elite: false,
    profession: "monk",
    attributeId: "monk.smiting-prayers",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 1,
    rechargeSeconds: 7,
    range: RANGE_SPELL,
    target: "single-ally",
    attack: undefined,
    // "Remove one Condition from target ally. If a Condition was removed,
    // foes in the area take 10...50...60 damage": holy, and the area is the
    // ally's, as Smite Hex's.
    effects: [
      { kind: "remove-status", category: "condition", count: 1 },
      {
        kind: "if",
        condition: { kind: "removed", category: "condition" },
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
                  scaling: { attributeId: "monk.smiting-prayers", atZero: 10, atTwelve: 50 },
                },
                type: "holy",
                armorPenetration: 0,
              },
            ],
          },
        ],
      },
    ],
  },
  {
    id: "monk.mending-touch",
    name: "Mending Touch",
    gwId: 1401,
    type: "spell",
    elite: false,
    profession: "monk",
    attributeId: "monk.protection-prayers",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0.75,
    rechargeSeconds: 6,
    // "Touched ally": at hand, as Blood Ritual's.
    touch: true,
    range: RANGE_MELEE,
    target: "single-ally",
    attack: undefined,
    // "Touched ally loses two conditions and is healed for 15...51...60
    // Health for each condition removed in this way."
    effects: [
      { kind: "remove-status", category: "condition", count: 2 },
      {
        kind: "heal",
        received: "heal",
        perRemoved: "condition",
        amount: {
          scaling: { attributeId: "monk.protection-prayers", atZero: 15, atTwelve: 51 },
        },
      },
    ],
  },
  {
    id: "monk.vigorous-spirit",
    name: "Vigorous Spirit",
    gwId: 254,
    type: "enchantment",
    elite: false,
    profession: "monk",
    attributeId: "monk.healing-prayers",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0.25,
    rechargeSeconds: 4,
    range: RANGE_SPELL,
    target: "single-ally",
    attack: undefined,
    // "For 30 seconds, each time target ally attacks or casts a spell, that
    // ally is healed for 5...17...20 health": the 17 is the status's.
    effects: [{ kind: "apply-status", statusId: "vigorous-spirit", durationSeconds: { flat: 30 } }],
  },
  {
    id: "monk.symbol-of-wrath",
    name: "Symbol of Wrath",
    gwId: 247,
    type: "spell",
    elite: false,
    profession: "monk",
    attributeId: "monk.smiting-prayers",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 1,
    rechargeSeconds: 20,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "Create a Symbol of Wrath at target foe's location. For 5 seconds,
    // adjacent foes are struck for 10...34...40 holy damage each second"
    // (#1113): it stays where they stood.
    effects: [
      {
        kind: "create-ground-effect",
        anchor: "target",
        durationSeconds: { flat: 5 },
        act: {
          kind: "pulse",
          pulse: {
            count: 5,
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
                  scaling: { attributeId: "monk.smiting-prayers", atZero: 10, atTwelve: 34 },
                },
                type: "holy",
                armorPenetration: 0,
              },
            ],
          },
        },
      },
    ],
  },
  /* ---------------------------------------------------------------------- */
  /* Monk staples 2 (#1013)                                                 */
  /* ---------------------------------------------------------------------- */
  {
    id: "monk.remove-hex",
    name: "Remove Hex",
    gwId: 301,
    type: "spell",
    elite: false,
    profession: "monk",
    attributeId: undefined,
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 1,
    rechargeSeconds: 8,
    range: RANGE_SPELL,
    target: "single-ally",
    attack: undefined,
    // "Remove a hex from target ally": the newest.
    effects: [{ kind: "remove-status", category: "hex", count: 1 }],
  },
  {
    id: "monk.dismiss-condition",
    name: "Dismiss Condition",
    gwId: 1691,
    type: "spell",
    elite: false,
    profession: "monk",
    attributeId: "monk.protection-prayers",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0.75,
    rechargeSeconds: 3,
    range: RANGE_SPELL,
    target: "single-ally",
    attack: undefined,
    // "Remove one condition from target ally. If that ally is under the
    // effects of an Enchantment, that ally is healed for 15...63...75
    // Health": the enchantment is read before anything lands, and the heal
    // does not ask for a condition removed.
    effects: [
      { kind: "remove-status", category: "condition", count: 1 },
      {
        kind: "if",
        condition: { kind: "target-has", category: "enchantment" },
        effects: [
          {
            kind: "heal",
            received: "heal",
            amount: {
              scaling: { attributeId: "monk.protection-prayers", atZero: 15, atTwelve: 63 },
            },
          },
        ],
      },
    ],
  },
  {
    id: "monk.healing-breeze",
    name: "Healing Breeze",
    gwId: 288,
    type: "enchantment",
    elite: false,
    profession: "monk",
    attributeId: "monk.healing-prayers",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 1,
    // gw-memorial's current 5 s; guildwars.fandom's 2 s is stale.
    rechargeSeconds: 5,
    range: RANGE_SPELL,
    target: "single-ally",
    attack: undefined,
    // "For 15 seconds, target ally gains health regeneration of 4...8...9":
    // the status's +8.
    effects: [{ kind: "apply-status", statusId: "healing-breeze", durationSeconds: { flat: 15 } }],
  },
  {
    id: "monk.heal-party",
    name: "Heal Party",
    gwId: 287,
    type: "spell",
    elite: false,
    profession: "monk",
    attributeId: "monk.healing-prayers",
    cost: { kind: "energy", amount: 15 },
    // The PvP split (3232): 1 s, 10 s. The PvE numbers (287: 2 s, 2 s) are not used.
    activationSeconds: 1,
    rechargeSeconds: 10,
    range: RANGE_SPELL,
    target: "self",
    // "Heal entire party": the caster and every living team-mate, however
    // far, through walls. The party is the team.
    area: { origin: "party" },
    attack: undefined,
    // "...for 30...66...75 health."
    effects: [
      {
        kind: "heal",
        received: "heal",
        amount: {
          scaling: { attributeId: "monk.healing-prayers", atZero: 30, atTwelve: 66 },
        },
      },
    ],
  },
  {
    id: "monk.contemplation-of-purity",
    name: "Contemplation of Purity",
    gwId: 300,
    type: "skill",
    elite: false,
    profession: "monk",
    attributeId: "monk.divine-favor",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0.25,
    rechargeSeconds: 10,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "Lose all enchantments. For each one lost, you gain 0...64...80
    // health, lose one hex, and lose one condition (maximum 1...7...8
    // hexes and conditions)." With none to lose it only costs: one heal
    // of the whole, then the hexes and conditions, one each per
    // enchantment lost.
    effects: [
      { kind: "remove-status", category: "enchantment", count: "all", from: "caster" },
      {
        kind: "heal",
        received: "gain",
        perRemoved: "enchantment",
        amount: { scaling: { attributeId: "monk.divine-favor", atZero: 0, atTwelve: 64 } },
      },
      {
        kind: "remove-status",
        category: "hex",
        count: 0,
        from: "caster",
        perRemoved: {
          category: "enchantment",
          max: { scaling: { attributeId: "monk.divine-favor", atZero: 1, atTwelve: 6.6 } },
        },
      },
      {
        kind: "remove-status",
        category: "condition",
        count: 0,
        from: "caster",
        perRemoved: {
          category: "enchantment",
          max: { scaling: { attributeId: "monk.divine-favor", atZero: 1, atTwelve: 6.6 } },
        },
      },
    ],
  },
  {
    id: "monk.scourge-enchantment",
    name: "Scourge Enchantment",
    gwId: 1398,
    type: "hex",
    elite: false,
    profession: "monk",
    attributeId: "monk.smiting-prayers",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 1.5,
    rechargeSeconds: 5,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "For 30 seconds, each time target foe is the target of an
    // enchantment, the caster of that enchantment takes 15...75 damage."
    effects: [
      { kind: "apply-status", statusId: "scourge-enchantment", durationSeconds: { flat: 30 } },
    ],
  },
  {
    id: "monk.aegis",
    name: "Aegis",
    gwId: 257,
    type: "enchantment",
    elite: false,
    profession: "monk",
    attributeId: "monk.protection-prayers",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 0.25,
    rechargeSeconds: 30,
    range: RANGE_SPELL,
    target: "single-other-ally",
    attack: undefined,
    // The PvP page (#4169), the split of 257: "For 1...3 seconds,
    // target other party member cannot be the target of hostile spells, and
    // attacks against this party member fail": 1...3 is ranks 0...15, so
    // 3 seconds at rank 12, 4 at 19.
    effects: [
      {
        kind: "apply-status",
        statusId: "aegis",
        durationSeconds: {
          scaling: { attributeId: "monk.protection-prayers", atZero: 1, atTwelve: 2.6 },
        },
      },
    ],
  },
  {
    id: "monk.shield-of-deflection",
    name: "Shield of Deflection",
    gwId: 259,
    type: "enchantment",
    elite: true,
    profession: "monk",
    attributeId: "monk.protection-prayers",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 0.25,
    rechargeSeconds: 5,
    range: RANGE_SPELL,
    target: "single-ally",
    attack: undefined,
    // "For 3...10 seconds, target ally has a 75% chance to block attacks and
    // gains 15...30 armor": 9 seconds, its rank-12 value (#1511).
    effects: [
      {
        kind: "apply-status",
        statusId: "shield-of-deflection",
        durationSeconds: {
          scaling: { attributeId: "monk.protection-prayers", atZero: 3, atTwelve: 8.6 },
        },
      },
    ],
  },
  {
    id: "monk.shielding-hands",
    name: "Shielding Hands",
    gwId: 299,
    type: "enchantment",
    elite: false,
    profession: "monk",
    attributeId: "monk.protection-prayers",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0.25,
    rechargeSeconds: 15,
    range: RANGE_SPELL,
    target: "single-ally",
    attack: undefined,
    // "For 8 seconds, damage and life steal received by target ally is
    // reduced by 3...18. When Shielding Hands ends, that ally is healed for
    // 5...50 Health" (#1511): the numbers are the status's.
    effects: [{ kind: "apply-status", statusId: "shielding-hands", durationSeconds: { flat: 8 } }],
  },
  {
    id: "monk.zealous-benediction",
    name: "Zealous Benediction",
    gwId: 1687,
    type: "spell",
    elite: true,
    profession: "monk",
    attributeId: "monk.protection-prayers",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 0.75,
    rechargeSeconds: 4,
    range: RANGE_SPELL,
    target: "single-ally",
    attack: undefined,
    // "Heal target ally for 30...180 Health. If target was below 50% Health,
    // you gain 7 Energy" (#1511): the health is read before the heal.
    effects: [
      {
        kind: "heal",
        received: "heal",
        amount: { scaling: { attributeId: "monk.protection-prayers", atZero: 30, atTwelve: 150 } },
      },
      {
        kind: "if",
        condition: { kind: "target-health-below", fraction: 0.5 },
        effects: [{ kind: "energy-gain", amount: { flat: 7 } }],
      },
    ],
  },
  {
    id: "monk.draw-conditions",
    name: "Draw Conditions",
    gwId: 311,
    type: "spell",
    elite: false,
    profession: "monk",
    attributeId: "monk.protection-prayers",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0.25,
    rechargeSeconds: 4,
    range: RANGE_SPELL,
    target: "single-other-ally",
    attack: undefined,
    // "All negative conditions are transferred from target other ally to
    // yourself. For each condition acquired, you gain 6...26 Health" (#1511).
    effects: [
      {
        kind: "transfer-conditions",
        from: "target",
        count: { flat: Infinity },
        durationMultiplier: 1,
        healPerCondition: {
          scaling: { attributeId: "monk.protection-prayers", atZero: 6, atTwelve: 22 },
        },
      },
    ],
  },
  {
    id: "monk.spell-breaker",
    name: "Spell Breaker",
    gwId: 273,
    type: "enchantment",
    elite: true,
    profession: "monk",
    attributeId: "monk.divine-favor",
    cost: { kind: "energy", amount: 15 },
    activationSeconds: 1,
    rechargeSeconds: 45,
    range: RANGE_SPELL,
    target: "single-ally",
    attack: undefined,
    // "For 5...17 seconds, target ally cannot be the target of enemy
    // spells": 15 seconds, its rank-12 value (#1511).
    effects: [
      {
        kind: "apply-status",
        statusId: "spell-breaker",
        durationSeconds: {
          scaling: { attributeId: "monk.divine-favor", atZero: 5, atTwelve: 14.6 },
        },
      },
    ],
  },
  {
    id: "monk.blessed-light",
    name: "Blessed Light",
    gwId: 941,
    type: "spell",
    elite: true,
    profession: "monk",
    attributeId: "monk.divine-favor",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0.75,
    rechargeSeconds: 5,
    range: RANGE_SPELL,
    target: "single-ally",
    attack: undefined,
    // "Heal target ally for 10...120 Health and remove one condition and one hex" (#1511).
    effects: [
      {
        kind: "heal",
        received: "heal",
        amount: { scaling: { attributeId: "monk.divine-favor", atZero: 10, atTwelve: 98 } },
      },
      { kind: "remove-status", category: "condition", count: 1 },
      { kind: "remove-status", category: "hex", count: 1 },
    ],
  },
  {
    id: "monk.words-of-comfort",
    name: "Words of Comfort",
    gwId: 1396,
    type: "spell",
    elite: false,
    profession: "monk",
    attributeId: "monk.healing-prayers",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 1,
    rechargeSeconds: 4,
    range: RANGE_SPELL,
    target: "single-ally",
    attack: undefined,
    // "Target ally is healed for 20...65 Health and an additional 20...50
    // Health if that ally is suffering from a condition" (#1511).
    effects: [
      {
        kind: "heal",
        received: "heal",
        amount: { scaling: { attributeId: "monk.healing-prayers", atZero: 20, atTwelve: 56 } },
      },
      {
        kind: "if",
        condition: { kind: "target-has", category: "condition" },
        effects: [
          {
            kind: "heal",
            received: "heal",
            amount: { scaling: { attributeId: "monk.healing-prayers", atZero: 20, atTwelve: 44 } },
          },
        ],
      },
    ],
  },
  {
    id: "monk.light-of-deliverance",
    name: "Light of Deliverance",
    gwId: 1397,
    type: "spell",
    elite: true,
    profession: "monk",
    attributeId: "monk.healing-prayers",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 1,
    rechargeSeconds: 8,
    range: RANGE_SPELL,
    target: "self",
    area: { origin: "party" },
    attack: undefined,
    // Light of Deliverance (PvP), 2871: "All party members are healed for
    // 5...70 Health. All your Smiting Prayers are disabled for 20 seconds" (#1511).
    effects: [
      {
        kind: "heal",
        received: "heal",
        amount: { scaling: { attributeId: "monk.healing-prayers", atZero: 5, atTwelve: 57 } },
      },
      {
        kind: "disable-own-skills",
        which: "attribute",
        attributeId: "monk.smiting-prayers",
        seconds: { flat: 20 },
      },
    ],
  },
  {
    id: "monk.signet-of-rejuvenation",
    name: "Signet of Rejuvenation",
    gwId: 887,
    type: "signet",
    elite: false,
    profession: "monk",
    attributeId: "monk.healing-prayers",
    cost: undefined,
    activationSeconds: 1,
    rechargeSeconds: 8,
    range: RANGE_SPELL,
    target: "single-ally",
    attack: undefined,
    // "Heal target ally for 15...75. If target ally is casting a spell or
    // attacking, that ally is healed for an additional 15...75 Health" (#1511).
    effects: [
      {
        kind: "heal",
        received: "heal",
        amount: { scaling: { attributeId: "monk.healing-prayers", atZero: 15, atTwelve: 63 } },
      },
      {
        kind: "if",
        condition: { kind: "target-casting-or-attacking" },
        effects: [
          {
            kind: "heal",
            received: "heal",
            amount: { scaling: { attributeId: "monk.healing-prayers", atZero: 15, atTwelve: 63 } },
          },
        ],
      },
    ],
  },
  // The anti-summon skills (#1528): double damage, or more, against a
  // summoned creature.
  {
    id: "monk.banish",
    name: "Banish",
    gwId: 252,
    type: "spell",
    elite: false,
    profession: "monk",
    attributeId: "monk.smiting-prayers",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 1,
    rechargeSeconds: 10,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "Target foe takes 20...65 holy damage. This spell does double damage
    // to summoned creatures": 56, and 56 more on one, as one packet.
    effects: [
      {
        kind: "damage",
        type: "holy",
        armorPenetration: 0,
        amount: { scaling: { attributeId: "monk.smiting-prayers", atZero: 20, atTwelve: 56 } },
        conditionalBonus: {
          condition: { kind: "target-is-summoned" },
          amount: { scaling: { attributeId: "monk.smiting-prayers", atZero: 20, atTwelve: 56 } },
        },
      },
    ],
  },

  /* ---------------------------------------------------------------------- */
  /* Monk smiting staples (#1519)                                           */
  /* ---------------------------------------------------------------------- */
  {
    id: "monk.smite",
    name: "Smite",
    gwId: 240,
    type: "spell",
    elite: false,
    profession: "monk",
    attributeId: "monk.smiting-prayers",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 1,
    rechargeSeconds: 10,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "This attack deals 10...55 Holy damage. If attacking, your target
    // takes an additional 10...35 Holy damage": 46 and 30 at rank 12.
    // Attacking is read before the damage lands.
    effects: [
      {
        kind: "damage",
        amount: { scaling: { attributeId: "monk.smiting-prayers", atZero: 10, atTwelve: 46 } },
        type: "holy",
        armorPenetration: 0,
        conditionalBonus: {
          condition: { kind: "target-attacking" },
          amount: { scaling: { attributeId: "monk.smiting-prayers", atZero: 10, atTwelve: 30 } },
        },
      },
    ],
  },
  {
    id: "monk.spear-of-light",
    name: "Spear of Light",
    gwId: 1130,
    type: "spell",
    elite: false,
    profession: "monk",
    attributeId: "monk.smiting-prayers",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 1,
    rechargeSeconds: 15,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // As fast as Lightning Orb's: GW1 publishes no speed.
    projectile: { speed: 1.5 * RANGE_SPELL },
    // "...deals 26...56 holy damage if it hits. Spear of Light deals
    // +15...60 damage if it hits an attacking foe": 50 and 51 at rank 12,
    // attacking read as it lands.
    effects: [
      {
        kind: "damage",
        amount: { scaling: { attributeId: "monk.smiting-prayers", atZero: 26, atTwelve: 50 } },
        type: "holy",
        armorPenetration: 0,
        conditionalBonus: {
          condition: { kind: "target-attacking" },
          amount: { scaling: { attributeId: "monk.smiting-prayers", atZero: 15, atTwelve: 51 } },
        },
      },
    ],
  },
  {
    id: "monk.word-of-censure",
    name: "Word of Censure",
    gwId: 1129,
    type: "spell",
    elite: true,
    profession: "monk",
    attributeId: "monk.smiting-prayers",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 1,
    rechargeSeconds: 2,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "Target foe takes 30...130 holy damage. If your target was below 50%
    // Health, Word of Censure takes 20 additional seconds to recharge":
    // 110 at rank 12, the health read before the damage.
    effects: [
      {
        kind: "damage",
        amount: { scaling: { attributeId: "monk.smiting-prayers", atZero: 30, atTwelve: 110 } },
        type: "holy",
        armorPenetration: 0,
      },
      {
        kind: "if",
        condition: { kind: "target-health-below", fraction: 0.5 },
        effects: [{ kind: "lengthen-recharge", of: "this-skill", seconds: { flat: 20 } }],
      },
    ],
  },
  {
    id: "monk.ray-of-judgment",
    name: "Ray of Judgment",
    gwId: 830,
    type: "spell",
    elite: true,
    profession: "monk",
    attributeId: "monk.smiting-prayers",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 1,
    rechargeSeconds: 15,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "Invoke a Ray of Judgment at target foe's location. For 5 seconds,
    // foes adjacent to that location are struck for 10...50 holy damage
    // and begin Burning for 1...3 seconds every second": 42 and 3 s at
    // rank 12. It stays where they stood, as Symbol of Wrath.
    effects: [
      {
        kind: "create-ground-effect",
        anchor: "target",
        durationSeconds: { flat: 5 },
        act: {
          kind: "pulse",
          pulse: {
            count: 5,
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
                  scaling: { attributeId: "monk.smiting-prayers", atZero: 10, atTwelve: 42 },
                },
                type: "holy",
                armorPenetration: 0,
              },
              {
                kind: "apply-status",
                statusId: "burning",
                durationSeconds: {
                  scaling: { attributeId: "monk.smiting-prayers", atZero: 1, atTwelve: 2.6 },
                },
              },
            ],
          },
        },
      },
    ],
  },
  {
    id: "monk.judges-insight",
    name: "Judge's Insight",
    gwId: 267,
    type: "enchantment",
    elite: false,
    profession: "monk",
    attributeId: "monk.smiting-prayers",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 2,
    rechargeSeconds: 10,
    range: RANGE_SPELL,
    target: "single-ally",
    attack: undefined,
    // "For 8...20 seconds, target ally's attacks deal holy damage and have
    // +20% armor penetration": 18 s at rank 12.
    effects: [
      {
        kind: "apply-status",
        statusId: "judges-insight",
        durationSeconds: {
          scaling: { attributeId: "monk.smiting-prayers", atZero: 8, atTwelve: 17.6 },
        },
      },
    ],
  },
  {
    id: "monk.bane-signet",
    name: "Bane Signet",
    gwId: 296,
    type: "signet",
    elite: false,
    profession: "monk",
    attributeId: "monk.smiting-prayers",
    cost: undefined,
    activationSeconds: 1,
    rechargeSeconds: 15,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "Target foe takes 30...60 holy damage. If target foe was attacking,
    // that foe is knocked down": 54 at rank 12.
    effects: [
      {
        kind: "damage",
        amount: { scaling: { attributeId: "monk.smiting-prayers", atZero: 30, atTwelve: 54 } },
        type: "holy",
        armorPenetration: 0,
      },
      {
        kind: "if",
        condition: { kind: "target-attacking" },
        effects: [{ kind: "knockdown", durationSeconds: KNOCKDOWN_SECONDS }],
      },
    ],
  },
  {
    id: "monk.castigation-signet",
    name: "Castigation Signet",
    gwId: 2006,
    type: "signet",
    elite: false,
    profession: "monk",
    attributeId: "monk.smiting-prayers",
    cost: undefined,
    activationSeconds: 1,
    rechargeSeconds: 15,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "Target foe takes 26...56 holy damage. If that foe was attacking,
    // you gain 4...14 Energy": 50 and 12 at rank 12.
    effects: [
      {
        kind: "damage",
        amount: { scaling: { attributeId: "monk.smiting-prayers", atZero: 26, atTwelve: 50 } },
        type: "holy",
        armorPenetration: 0,
      },
      {
        kind: "if",
        condition: { kind: "target-attacking" },
        effects: [
          {
            kind: "energy-gain",
            amount: { scaling: { attributeId: "monk.smiting-prayers", atZero: 4, atTwelve: 12 } },
          },
        ],
      },
    ],
  },
  {
    id: "monk.signet-of-judgment",
    name: "Signet of Judgment",
    gwId: 294,
    type: "signet",
    elite: true,
    profession: "monk",
    attributeId: "monk.smiting-prayers",
    cost: undefined,
    activationSeconds: 1,
    rechargeSeconds: 20,
    // PvP: "This signet has half the normal range."
    range: RANGE_SPELL / 2,
    target: "single-enemy",
    attack: undefined,
    // PvP: "Target foe is knocked down. That foe and all adjacent foes
    // take 5...50 holy damage": 41 at rank 12.
    effects: [
      { kind: "knockdown", durationSeconds: KNOCKDOWN_SECONDS },
      {
        kind: "damage",
        amount: { scaling: { attributeId: "monk.smiting-prayers", atZero: 5, atTwelve: 41 } },
        type: "holy",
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
            amount: { scaling: { attributeId: "monk.smiting-prayers", atZero: 5, atTwelve: 41 } },
            type: "holy",
            armorPenetration: 0,
          },
        ],
      },
    ],
  },
  {
    id: "monk.holy-strike",
    name: "Holy Strike",
    gwId: 312,
    type: "skill",
    elite: false,
    profession: "monk",
    attributeId: "monk.smiting-prayers",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0.75,
    rechargeSeconds: 8,
    // "Touched target foe", as Plague Touch's.
    touch: true,
    range: RANGE_MELEE,
    target: "single-enemy",
    attack: undefined,
    // "Touched target foe takes 10...55 holy damage. If knocked down, your
    // target takes an additional 10...55 holy damage": 46 and 46 at rank 12.
    effects: [
      {
        kind: "damage",
        amount: { scaling: { attributeId: "monk.smiting-prayers", atZero: 10, atTwelve: 46 } },
        type: "holy",
        armorPenetration: 0,
        conditionalBonus: {
          condition: { kind: "target-knocked-down" },
          amount: { scaling: { attributeId: "monk.smiting-prayers", atZero: 10, atTwelve: 46 } },
        },
      },
    ],
  },
  // Monk staples 5 (#1650).
  {
    id: "monk.healing-whisper",
    name: "Healing Whisper",
    gwId: 958,
    type: "spell",
    elite: false,
    profession: "monk",
    attributeId: "monk.healing-prayers",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 1,
    rechargeSeconds: 1,
    // "This spell has half the normal range."
    range: RANGE_SPELL / 2,
    target: "single-other-ally",
    attack: undefined,
    // "Target other ally is healed for 40...100": 88 at rank 12.
    effects: [
      {
        kind: "heal",
        received: "heal",
        amount: { scaling: { attributeId: "monk.healing-prayers", atZero: 40, atTwelve: 88 } },
      },
    ],
  },
  {
    id: "monk.jameis-gaze",
    name: "Jamei's Gaze",
    gwId: 1120,
    type: "spell",
    elite: false,
    profession: "monk",
    attributeId: "monk.healing-prayers",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 0.75,
    rechargeSeconds: 3,
    range: RANGE_SPELL,
    target: "single-other-ally",
    attack: undefined,
    // "Heal target other ally for 35...180 Health": 151 at rank 12.
    effects: [
      {
        kind: "heal",
        received: "heal",
        amount: { scaling: { attributeId: "monk.healing-prayers", atZero: 35, atTwelve: 151 } },
      },
    ],
  },
  {
    id: "monk.glimmer-of-light",
    name: "Glimmer of Light",
    gwId: 1686,
    type: "spell",
    elite: true,
    profession: "monk",
    attributeId: "monk.healing-prayers",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0.25,
    rechargeSeconds: 1,
    range: RANGE_SPELL,
    target: "single-ally",
    attack: undefined,
    // "Heal target ally for 10...115 Health": 94 at rank 12.
    effects: [
      {
        kind: "heal",
        received: "heal",
        amount: { scaling: { attributeId: "monk.healing-prayers", atZero: 10, atTwelve: 94 } },
      },
    ],
  },
  {
    id: "monk.healing-light",
    name: "Healing Light",
    gwId: 867,
    type: "spell",
    elite: true,
    profession: "monk",
    attributeId: "monk.healing-prayers",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0.75,
    rechargeSeconds: 4,
    range: RANGE_SPELL,
    target: "single-ally",
    attack: undefined,
    // "Heal target ally for 40...120 Health. If your target has an
    // enchantment, you gain 1...3 Energy": 104 and 3 at rank 12.
    effects: [
      {
        kind: "heal",
        received: "heal",
        amount: { scaling: { attributeId: "monk.healing-prayers", atZero: 40, atTwelve: 104 } },
      },
      {
        kind: "if",
        condition: { kind: "target-has", category: "enchantment" },
        effects: [
          {
            kind: "energy-gain",
            amount: { scaling: { attributeId: "monk.healing-prayers", atZero: 1, atTwelve: 2.6 } },
          },
        ],
      },
    ],
  },
  {
    id: "monk.signet-of-devotion",
    name: "Signet of Devotion",
    gwId: 293,
    type: "signet",
    elite: false,
    profession: "monk",
    attributeId: "monk.divine-favor",
    cost: undefined,
    activationSeconds: 2,
    rechargeSeconds: 5,
    range: RANGE_SPELL,
    target: "single-ally",
    attack: undefined,
    // "Heal target ally for 20...120 Health": 100 at rank 12.
    effects: [
      {
        kind: "heal",
        received: "heal",
        amount: { scaling: { attributeId: "monk.divine-favor", atZero: 20, atTwelve: 100 } },
      },
    ],
  },
  {
    id: "monk.divine-healing",
    name: "Divine Healing",
    gwId: 279,
    type: "spell",
    elite: false,
    profession: "monk",
    attributeId: "monk.divine-favor",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 1,
    rechargeSeconds: 12,
    range: RANGE_SPELL,
    target: "self",
    area: {
      radius: AREA_EARSHOT,
      origin: "caster",
      affects: "allies",
      maxTargets: undefined,
      includesCaster: true,
    },
    attack: undefined,
    // "Heal yourself and party members within earshot for 15...60
    // points": 51 at rank 12.
    effects: [
      {
        kind: "heal",
        received: "heal",
        amount: { scaling: { attributeId: "monk.divine-favor", atZero: 15, atTwelve: 51 } },
      },
    ],
  },
  {
    id: "monk.heavens-delight",
    name: "Heaven's Delight",
    gwId: 1117,
    type: "spell",
    elite: false,
    profession: "monk",
    attributeId: "monk.divine-favor",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 1,
    rechargeSeconds: 12,
    range: RANGE_SPELL,
    target: "self",
    area: {
      radius: AREA_EARSHOT,
      origin: "caster",
      affects: "allies",
      maxTargets: undefined,
      includesCaster: true,
    },
    attack: undefined,
    // Divine Healing's Factions twin: "Heals you and party members within
    // earshot for 15...60 points": 51 at rank 12.
    effects: [
      {
        kind: "heal",
        received: "heal",
        amount: { scaling: { attributeId: "monk.divine-favor", atZero: 15, atTwelve: 51 } },
      },
    ],
  },
  {
    id: "monk.purge-conditions",
    name: "Purge Conditions",
    gwId: 278,
    type: "spell",
    elite: false,
    profession: "monk",
    attributeId: undefined,
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0.25,
    rechargeSeconds: 20,
    range: RANGE_SPELL,
    target: "single-ally",
    attack: undefined,
    // "Remove all conditions ... from target ally."
    effects: [{ kind: "remove-status", category: "condition", count: "all" }],
  },
  {
    id: "monk.mend-ailment",
    name: "Mend Ailment",
    gwId: 277,
    type: "spell",
    elite: false,
    profession: "monk",
    attributeId: "monk.protection-prayers",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0.75,
    rechargeSeconds: 5,
    range: RANGE_SPELL,
    target: "single-ally",
    attack: undefined,
    // "Remove one condition ... from target ally. For each remaining
    // condition, that ally is healed for 5...70 Health": 57 at rank 12, per
    // condition still on the ally once the one is off.
    effects: [
      { kind: "remove-status", category: "condition", count: 1 },
      {
        kind: "if",
        condition: { kind: "removed", category: "condition" },
        effects: [
          {
            kind: "heal",
            received: "heal",
            amount: { flat: 0 },
            per: {
              count: { kind: "statuses", on: "target", categories: ["condition"] },
              amount: {
                scaling: { attributeId: "monk.protection-prayers", atZero: 5, atTwelve: 57 },
              },
              max: undefined,
            },
          },
        ],
      },
    ],
  },
  {
    id: "monk.stonesoul-strike",
    name: "Stonesoul Strike",
    gwId: 1131,
    type: "skill",
    elite: false,
    profession: "monk",
    attributeId: "monk.smiting-prayers",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0.75,
    rechargeSeconds: 8,
    // "Touched target foe", as Plague Touch's.
    touch: true,
    range: RANGE_MELEE,
    target: "single-enemy",
    attack: undefined,
    // Holy Strike's Factions twin: "Touched target foe takes 10...55 holy
    // damage. If knocked down, your target takes an additional 10...55 holy
    // damage": 46 and 46 at rank 12.
    effects: [
      {
        kind: "damage",
        amount: { scaling: { attributeId: "monk.smiting-prayers", atZero: 10, atTwelve: 46 } },
        type: "holy",
        armorPenetration: 0,
        // One packet of 92 on a knocked-down foe (#1650), not Holy Strike's two.
        conditionalBonus: {
          condition: { kind: "target-knocked-down" },
          amount: { scaling: { attributeId: "monk.smiting-prayers", atZero: 10, atTwelve: 46 } },
        },
      },
    ],
  },
  {
    id: "monk.shield-of-regeneration",
    name: "Shield of Regeneration",
    gwId: 261,
    type: "enchantment",
    elite: true,
    profession: "monk",
    attributeId: "monk.protection-prayers",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 0.25,
    rechargeSeconds: 8,
    range: RANGE_SPELL,
    target: "single-ally",
    attack: undefined,
    // "For 5...13 seconds, target ally gains +3...10 Health regeneration and
    // 20...45 armor": 11 seconds, its rank-12 value; the rest is the status's.
    effects: [
      {
        kind: "apply-status",
        statusId: "shield-of-regeneration",
        durationSeconds: {
          scaling: { attributeId: "monk.protection-prayers", atZero: 5, atTwelve: 11.4 },
        },
      },
    ],
  },
  // Monk staples 6 (#1748).
  {
    id: "monk.ethereal-light",
    name: "Ethereal Light",
    gwId: 959,
    type: "spell",
    elite: false,
    profession: "monk",
    attributeId: "monk.healing-prayers",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 1,
    rechargeSeconds: 5,
    // "This spell is easily interrupted": any blow that lands on the Monk
    // in its 1 s activation interrupts it.
    easilyInterrupted: true,
    range: RANGE_SPELL,
    target: "single-ally",
    attack: undefined,
    // "Target ally is healed for 25...100": 85 at rank 12.
    effects: [
      {
        kind: "heal",
        received: "heal",
        amount: { scaling: { attributeId: "monk.healing-prayers", atZero: 25, atTwelve: 85 } },
      },
    ],
  },
  {
    id: "monk.gift-of-health",
    name: "Gift of Health",
    gwId: 1121,
    type: "spell",
    elite: false,
    profession: "monk",
    attributeId: "monk.healing-prayers",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0.75,
    rechargeSeconds: 5,
    range: RANGE_SPELL,
    target: "single-other-ally",
    attack: undefined,
    // "All of your other Healing Prayers skills are disabled for 10...5
    // seconds. Target other ally is healed for 15...150 Health": 6 s and
    // 123 at rank 12. Its own recharge is its own.
    effects: [
      {
        kind: "heal",
        received: "heal",
        amount: { scaling: { attributeId: "monk.healing-prayers", atZero: 15, atTwelve: 123 } },
      },
      {
        kind: "disable-own-skills",
        which: "attribute",
        attributeId: "monk.healing-prayers",
        seconds: { flat: 6 },
      },
    ],
  },
  {
    id: "monk.live-vicariously",
    name: "Live Vicariously",
    gwId: 291,
    type: "enchantment",
    elite: false,
    profession: "monk",
    attributeId: "monk.healing-prayers",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 2,
    rechargeSeconds: 0,
    range: RANGE_SPELL,
    target: "single-ally",
    attack: undefined,
    // "While you maintain this enchantment, whenever target ally hits a
    // foe, you gain 2...17 Health": the 14 is the status's.
    effects: [{ kind: "maintain-status", on: "target", statusId: "live-vicariously" }],
  },
  {
    id: "monk.purifying-veil",
    name: "Purifying Veil",
    gwId: 2007,
    type: "enchantment",
    elite: false,
    profession: "monk",
    attributeId: "monk.protection-prayers",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 1,
    rechargeSeconds: 6,
    range: RANGE_SPELL,
    target: "single-ally",
    attack: undefined,
    // "While you maintain this enchantment, conditions expire 5...50%
    // faster on target ally. When this enchantment ends, one condition is
    // removed from that ally": the status's.
    effects: [{ kind: "maintain-status", on: "target", statusId: "purifying-veil" }],
  },
  {
    id: "monk.pacifism",
    name: "Pacifism",
    gwId: 264,
    type: "hex",
    elite: false,
    profession: "monk",
    attributeId: "monk.protection-prayers",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 2,
    rechargeSeconds: 15,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "For 4...8 seconds, target foe cannot attack. This effect ends if the
    // target takes damage": 7 s, its rank-12 value; the rest is the status's.
    effects: [
      {
        kind: "apply-status",
        statusId: "pacifism",
        durationSeconds: {
          scaling: { attributeId: "monk.protection-prayers", atZero: 4, atTwelve: 7.2 },
        },
      },
    ],
  },
  {
    id: "monk.watchful-spirit",
    name: "Watchful Spirit",
    gwId: 255,
    type: "enchantment",
    elite: false,
    profession: "monk",
    attributeId: "monk.divine-favor",
    cost: { kind: "energy", amount: 15 },
    activationSeconds: 1,
    rechargeSeconds: 5,
    range: RANGE_SPELL,
    target: "single-ally",
    attack: undefined,
    // "While you maintain this enchantment, target ally gains +2 Health
    // regeneration. That ally is healed for 30...180 Health when Watchful
    // Spirit ends": the status's, its heal on every end, a drop included.
    effects: [{ kind: "maintain-status", on: "target", statusId: "watchful-spirit" }],
  },
  {
    id: "monk.kirins-wrath",
    name: "Kirin's Wrath",
    gwId: 1113,
    type: "spell",
    elite: false,
    profession: "monk",
    attributeId: "monk.smiting-prayers",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 1,
    rechargeSeconds: 10,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "For 5 seconds, foes adjacent to the location in which the spell was
    // cast take 8...32 holy damage each second": 27 at rank 12. It stays
    // where the Monk stood, as Symbol of Wrath stays where its foe did.
    effects: [
      {
        kind: "create-ground-effect",
        anchor: "caster",
        durationSeconds: { flat: 5 },
        act: {
          kind: "pulse",
          pulse: {
            count: 5,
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
                  scaling: { attributeId: "monk.smiting-prayers", atZero: 8, atTwelve: 27.2 },
                },
                type: "holy",
                armorPenetration: 0,
              },
            ],
          },
        },
      },
    ],
  },
  {
    id: "monk.signet-of-removal",
    name: "Signet of Removal",
    gwId: 1690,
    type: "signet",
    elite: true,
    profession: "monk",
    attributeId: undefined,
    cost: undefined,
    activationSeconds: 0.25,
    rechargeSeconds: 5,
    range: RANGE_SPELL,
    target: "single-ally",
    attack: undefined,
    // "If target ally is under the effects of an enchantment, that ally
    // loses one hex and one condition." Unenchanted, it is spent for nothing.
    effects: [
      {
        kind: "if",
        condition: { kind: "target-has", category: "enchantment" },
        effects: [
          { kind: "remove-status", category: "hex", count: 1 },
          { kind: "remove-status", category: "condition", count: 1 },
        ],
      },
    ],
  },
  {
    id: "monk.spirit-bond",
    name: "Spirit Bond",
    gwId: 1114,
    type: "enchantment",
    elite: false,
    profession: "monk",
    attributeId: "monk.protection-prayers",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 0.25,
    rechargeSeconds: 5,
    range: RANGE_SPELL,
    target: "single-ally",
    attack: undefined,
    // PvP: 5 s recharge. "For 8 seconds, whenever target ally takes more
    // than 50 damage ... that ally is healed for 30...90 Health" (#1754):
    // the heal and its count are the status's.
    effects: [{ kind: "apply-status", statusId: "spirit-bond", durationSeconds: { flat: 8 } }],
  },
  {
    id: "monk.holy-wrath",
    name: "Holy Wrath",
    gwId: 249,
    type: "enchantment",
    elite: false,
    profession: "monk",
    attributeId: "monk.smiting-prayers",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 1,
    rechargeSeconds: 10,
    range: RANGE_SPELL,
    target: "single-other-ally",
    attack: undefined,
    // "For 10...30 seconds, the next 1...10 times target other ally takes
    // attack damage, this spell deals 66% of the damage back to the source"
    // (#1754): 26 seconds, its rank-12 value; the rest is the status's.
    effects: [
      {
        kind: "apply-status",
        statusId: "holy-wrath",
        durationSeconds: {
          scaling: { attributeId: "monk.smiting-prayers", atZero: 10, atTwelve: 26 },
        },
      },
    ],
  },
  {
    id: "monk.balthazars-aura",
    name: "Balthazar's Aura",
    gwId: 272,
    type: "enchantment",
    elite: false,
    profession: "monk",
    attributeId: "monk.smiting-prayers",
    cost: { kind: "energy", amount: 15 },
    activationSeconds: 1,
    rechargeSeconds: 20,
    range: RANGE_SPELL,
    target: "single-ally",
    attack: undefined,
    // "For 8 seconds, foes adjacent to target ally take 10...30 holy damage
    // each second" (#1754): the pulse is the status's.
    effects: [{ kind: "apply-status", statusId: "balthazars-aura", durationSeconds: { flat: 8 } }],
  },
  {
    id: "monk.healing-touch",
    name: "Healing Touch",
    gwId: 313,
    type: "spell",
    elite: false,
    profession: "monk",
    attributeId: "monk.healing-prayers",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0.75,
    rechargeSeconds: 5,
    // "Touched ally": at hand, as Mending Touch's.
    touch: true,
    range: RANGE_MELEE,
    target: "single-ally",
    // "Health gain from Divine Favor is doubled for this spell" (#1754).
    divineFavorDoubled: true,
    attack: undefined,
    // "Heal target touched ally for 20...80 Health."
    effects: [
      {
        kind: "heal",
        received: "heal",
        amount: {
          scaling: { attributeId: "monk.healing-prayers", atZero: 20, atTwelve: 68 },
        },
      },
    ],
  },
  {
    id: "monk.judges-intervention",
    name: "Judge's Intervention",
    gwId: 1390,
    type: "enchantment",
    elite: false,
    profession: "monk",
    attributeId: "monk.smiting-prayers",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0.25,
    rechargeSeconds: 8,
    range: RANGE_SPELL,
    target: "single-ally",
    attack: undefined,
    // "For 10 seconds, the next time target ally receives damage that would
    // be fatal, the damage is negated and one nearby foe takes 30...180 holy
    // damage" (#1789): the negation and the smite are the status's.
    effects: [
      { kind: "apply-status", statusId: "judges-intervention", durationSeconds: { flat: 10 } },
    ],
  },
  /* ---------------------------------------------------------------------- */
  /* Death triggers (#1762)                                                 */
  /* ---------------------------------------------------------------------- */
  {
    id: "monk.dwaynas-sorrow",
    name: "Dwayna's Sorrow",
    gwId: 838,
    type: "enchantment",
    elite: false,
    profession: "monk",
    attributeId: "monk.healing-prayers",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 1,
    rechargeSeconds: 5,
    range: RANGE_SPELL,
    target: "single-ally",
    attack: undefined,
    // "For 30 seconds, target ally and all nearby allies are enchanted with
    // Dwayna's Sorrow. If an ally dies while under the effects of Dwayna's
    // Sorrow, your party is healed for 5...50."
    effects: [
      { kind: "apply-status", statusId: "dwaynas-sorrow", durationSeconds: { flat: 30 } },
      {
        kind: "splash",
        hits: "allies",
        radius: AREA_NEARBY,
        maxTargets: undefined,
        effects: [
          { kind: "apply-status", statusId: "dwaynas-sorrow", durationSeconds: { flat: 30 } },
        ],
      },
    ],
  },
  {
    id: "monk.divine-spirit",
    name: "Divine Spirit",
    gwId: 310,
    type: "enchantment",
    elite: false,
    profession: "monk",
    attributeId: "monk.divine-favor",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 0.25,
    rechargeSeconds: 60,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "For 1...11...14 seconds, Monk spells cost you 5 less Energy to cast"
    // (#1761): the discount is the status's.
    effects: [
      {
        kind: "apply-status",
        statusId: "divine-spirit",
        durationSeconds: {
          scaling: { attributeId: "monk.divine-favor", atZero: 1, atTwelve: 11.4 },
        },
      },
    ],
  },
  {
    id: "monk.blessed-aura",
    name: "Blessed Aura",
    gwId: 256,
    type: "enchantment",
    elite: false,
    profession: "monk",
    attributeId: "monk.divine-favor",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 2,
    rechargeSeconds: 2,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "While you maintain this enchantment, Monk enchantments you cast last
    // 10...30...35% longer" (#1761).
    effects: [{ kind: "maintain-status", on: "target", statusId: "blessed-aura" }],
  },
  {
    id: "monk.scribes-insight",
    name: "Scribe's Insight",
    gwId: 1684,
    type: "enchantment",
    elite: true,
    profession: "monk",
    attributeId: "monk.divine-favor",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0.25,
    rechargeSeconds: 20,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "For 10...30...35 seconds, you gain 3 Energy whenever you use a
    // signet" (#1913).
    effects: [
      {
        kind: "apply-status",
        statusId: "scribes-insight",
        durationSeconds: {
          scaling: { attributeId: "monk.divine-favor", atZero: 10, atTwelve: 30 },
        },
      },
    ],
  },
  {
    id: "monk.healers-covenant",
    name: "Healer's Covenant",
    gwId: 1394,
    type: "enchantment",
    elite: true,
    profession: "monk",
    attributeId: "monk.healing-prayers",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0.25,
    rechargeSeconds: 5,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "While you maintain this enchantment, your Healing Prayers spells heal
    // for 20% less Health, but cost 1...3...4 less Energy" (#1761).
    effects: [{ kind: "maintain-status", on: "target", statusId: "healers-covenant" }],
  },
  {
    id: "monk.holy-haste",
    name: "Holy Haste",
    gwId: 1685,
    type: "enchantment",
    elite: false,
    profession: "monk",
    attributeId: "monk.divine-favor",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 1,
    rechargeSeconds: 10,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "For 1...48...60 seconds, your Healing Prayers spells cast 50% faster.
    // This enchantment ends if you cast another enchantment" (#1761).
    effects: [
      {
        kind: "apply-status",
        statusId: "holy-haste",
        durationSeconds: {
          scaling: { attributeId: "monk.divine-favor", atZero: 1, atTwelve: 48.2 },
        },
      },
    ],
  },

  /* ---------------------------------------------------------------------- */
  /* Caster staples (#1870), at their rank-12 values                        */
  /* ---------------------------------------------------------------------- */
  {
    id: "monk.aura-of-stability",
    name: "Aura of Stability",
    gwId: 2063,
    type: "enchantment",
    elite: false,
    profession: "monk",
    attributeId: "monk.protection-prayers",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0.25,
    rechargeSeconds: 12,
    range: RANGE_SPELL,
    target: "single-other-ally",
    attack: undefined,
    // "For 3...7...8 seconds, target other ally cannot be knocked down": 7 s.
    effects: [
      {
        kind: "apply-status",
        statusId: "aura-of-stability",
        durationSeconds: {
          scaling: { attributeId: "monk.protection-prayers", atZero: 3, atTwelve: 7 },
        },
      },
    ],
  },
  {
    id: "monk.healing-ring",
    name: "Healing Ring",
    gwId: 1262,
    type: "spell",
    elite: false,
    profession: "monk",
    attributeId: "monk.healing-prayers",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 1,
    rechargeSeconds: 10,
    range: RANGE_SPELL,
    target: "self",
    // "Heal adjacent creatures for 30...150...180 Health. The caster is not
    // healed": foes too, as Heal Area's.
    area: {
      radius: AREA_ADJACENT,
      origin: "caster",
      affects: "all",
      maxTargets: undefined,
      includesCaster: false,
    },
    attack: undefined,
    effects: [
      {
        kind: "heal",
        received: "heal",
        amount: { scaling: { attributeId: "monk.healing-prayers", atZero: 30, atTwelve: 150 } },
      },
    ],
  },

  /* ---------------------------------------------------------------------- */
  /* Caster staples 2 (#1872), at their rank-12 values                      */
  /* ---------------------------------------------------------------------- */
  {
    id: "monk.vital-blessing",
    name: "Vital Blessing",
    gwId: 289,
    type: "enchantment",
    elite: false,
    profession: "monk",
    attributeId: "monk.protection-prayers",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 0.75,
    rechargeSeconds: 2,
    range: RANGE_SPELL,
    target: "single-ally",
    attack: undefined,
    // Maintained, as Mending is: +168 maximum Health while it lasts, for −1
    // energy pip on its caster.
    effects: [{ kind: "maintain-status", on: "target", statusId: "vital-blessing" }],
  },
  /* ---------------------------------------------------------------------- */
  /* Party-wide condition and hex moves (#1954)                              */
  /* ---------------------------------------------------------------------- */

  {
    id: "monk.martyr",
    name: "Martyr",
    gwId: 298,
    type: "spell",
    elite: true,
    profession: "monk",
    attributeId: undefined,
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0.25,
    rechargeSeconds: 10,
    range: RANGE_SPELL,
    target: "self",
    area: { origin: "party" },
    attack: undefined,
    // "Transfer all conditions and their remaining durations from your
    // allies to you": the party is the team, at any distance. The caster is
    // one of it, and keeps its own.
    effects: [
      {
        kind: "transfer-conditions",
        from: "target",
        count: { flat: Infinity },
        durationMultiplier: 1,
      },
    ],
  },
  {
    id: "monk.empathic-removal",
    name: "Empathic Removal",
    gwId: 1126,
    type: "spell",
    elite: true,
    profession: "monk",
    attributeId: undefined,
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 1,
    rechargeSeconds: 7,
    range: RANGE_SPELL,
    target: "single-other-ally",
    attack: undefined,
    // "You and target other ally lose 1 condition and 1 hex, and are
    // healed for 50": both are healed, whatever was removed.
    effects: [
      { kind: "remove-status", category: "condition", count: 1 },
      { kind: "remove-status", category: "hex", count: 1 },
      { kind: "heal", received: "heal", amount: { flat: 50 } },
      { kind: "remove-status", category: "condition", count: 1, from: "caster" },
      { kind: "remove-status", category: "hex", count: 1, from: "caster" },
      { kind: "heal", received: "heal", amount: { flat: 50 }, recipient: "caster" },
    ],
  },
  {
    id: "monk.divert-hexes",
    name: "Divert Hexes",
    gwId: 1692,
    type: "spell",
    elite: true,
    profession: "monk",
    attributeId: "monk.protection-prayers",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0.75,
    rechargeSeconds: 8,
    range: RANGE_SPELL,
    target: "single-ally",
    attack: undefined,
    // "Remove up to 1...3 hexes from target ally. For each hex removed in
    // this way, that ally loses one condition and gains 15...75 Health."
    effects: [
      {
        kind: "remove-status",
        category: "hex",
        count: { scaling: { attributeId: "monk.protection-prayers", atZero: 1, atTwelve: 2.6 } },
      },
      {
        kind: "remove-status",
        category: "condition",
        count: 1,
        perRemoved: { category: "hex", max: { flat: 3 } },
      },
      {
        kind: "heal",
        received: "gain",
        amount: { scaling: { attributeId: "monk.protection-prayers", atZero: 15, atTwelve: 63 } },
        perRemoved: "hex",
      },
    ],
  },
  {
    id: "monk.shield-guardian",
    name: "Shield Guardian",
    gwId: 885,
    type: "enchantment",
    elite: false,
    profession: "monk",
    attributeId: "monk.protection-prayers",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 1.5,
    rechargeSeconds: 25,
    range: RANGE_SPELL,
    target: "self",
    area: {
      radius: AREA_EARSHOT,
      origin: "caster",
      affects: "allies",
      maxTargets: undefined,
      includesCaster: true,
    },
    attack: undefined,
    // The PvP split (3454): "For 1...4 seconds, all party members in
    // earshot have a 75% chance to block attacks" (#1974): 3 s, its
    // rank-12 value. The heal on a block is the status's.
    effects: [{ kind: "apply-status", statusId: "shield-guardian", durationSeconds: { flat: 3 } }],
  },
  // Enchantment party moves (#1975).
  {
    id: "monk.air-of-enchantment",
    name: "Air of Enchantment",
    gwId: 1115,
    type: "enchantment",
    elite: true,
    profession: "monk",
    attributeId: "monk.protection-prayers",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0.25,
    rechargeSeconds: 8,
    range: RANGE_SPELL,
    target: "single-other-ally",
    attack: undefined,
    // "For 4...10 seconds, enchantments cast on target other ally cost 10
    // less Energy (minimum 1 Energy)": 9 s.
    effects: [
      {
        kind: "apply-status",
        statusId: "air-of-enchantment",
        durationSeconds: {
          scaling: { attributeId: "monk.protection-prayers", atZero: 4, atTwelve: 8.8 },
        },
      },
    ],
  },
  {
    id: "monk.spell-shield",
    name: "Spell Shield",
    gwId: 957,
    type: "enchantment",
    elite: false,
    profession: "monk",
    attributeId: "monk.divine-favor",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 1,
    rechargeSeconds: 30,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "For 5...20 seconds, while you are casting spells, foes cannot target
    // you with spells" (#2189): 5 s at rank 0, 17 at 12; the status's.
    effects: [
      {
        kind: "apply-status",
        statusId: "spell-shield",
        durationSeconds: { scaling: { attributeId: "monk.divine-favor", atZero: 5, atTwelve: 17 } },
      },
    ],
  },
  {
    id: "monk.withdraw-hexes",
    name: "Withdraw Hexes",
    gwId: 942,
    type: "spell",
    elite: true,
    profession: "monk",
    attributeId: "monk.divine-favor",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 1,
    rechargeSeconds: 5,
    range: RANGE_SPELL,
    target: "single-ally",
    attack: undefined,
    failChanceUnless: { attributeId: "monk.divine-favor", rank: 5, chance: 0.5 },
    // "Remove all hexes from target ally and all adjacent allies. This spell
    // takes an additional 2 seconds to recharge for each hex removed in this
    // way. (50% failure chance with Divine Favor 4 or less.)" (#2189).
    effects: [
      { kind: "remove-status", category: "hex", count: "all" },
      {
        kind: "splash",
        hits: "allies",
        radius: AREA_ADJACENT,
        maxTargets: undefined,
        effects: [{ kind: "remove-status", category: "hex", count: "all" }],
      },
      { kind: "lengthen-recharge", of: "this-skill", seconds: { flat: 2 }, perRemoved: "hex" },
    ],
  },
  {
    id: "monk.convert-hexes",
    name: "Convert Hexes",
    gwId: 303,
    type: "spell",
    elite: false,
    profession: "monk",
    attributeId: "monk.protection-prayers",
    cost: { kind: "energy", amount: 15 },
    activationSeconds: 1,
    rechargeSeconds: 12,
    range: RANGE_SPELL,
    target: "single-other-ally",
    attack: undefined,
    // "Remove all hexes from target other ally. For 8...20 seconds, that ally
    // gains +10 armor for each Necromancer hex that was removed" (#2189).
    effects: [
      { kind: "remove-status", category: "hex", count: "all" },
      {
        kind: "apply-status",
        statusId: "convert-hexes",
        durationSeconds: {
          scaling: { attributeId: "monk.protection-prayers", atZero: 8, atTwelve: 17.6 },
        },
        stacksPerRemovedOfProfession: "necromancer",
      },
    ],
  },
  // Protection staples (#2187): each the proof of a new primitive.
  {
    id: "monk.reversal-of-damage",
    name: "Reversal of Damage",
    gwId: 1400,
    type: "enchantment",
    elite: false,
    profession: "monk",
    attributeId: "monk.smiting-prayers",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0.25,
    rechargeSeconds: 3,
    range: RANGE_SPELL,
    target: "single-ally",
    attack: undefined,
    // "For 8 seconds, the next time target ally would take damage, the
    // source of that damage takes that much damage instead, maximum
    // 5...75": the 61 cap is the status's.
    effects: [
      { kind: "apply-status", statusId: "reversal-of-damage", durationSeconds: { flat: 8 } },
    ],
  },
  {
    id: "monk.spotless-mind",
    name: "Spotless Mind",
    gwId: 2064,
    type: "enchantment",
    elite: false,
    profession: "monk",
    attributeId: "monk.healing-prayers",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0.25,
    rechargeSeconds: 12,
    range: RANGE_SPELL,
    target: "single-other-ally",
    attack: undefined,
    // "For 1...12...15 seconds, target other ally loses a hex every 5
    // seconds": 12 s at rank 12; the pulse is the status's.
    effects: [
      {
        kind: "apply-status",
        statusId: "spotless-mind",
        durationSeconds: {
          scaling: { attributeId: "monk.healing-prayers", atZero: 1, atTwelve: 12.2 },
        },
      },
    ],
  },
  {
    id: "monk.spotless-soul",
    name: "Spotless Soul",
    gwId: 2065,
    type: "enchantment",
    elite: false,
    profession: "monk",
    attributeId: "monk.healing-prayers",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0.25,
    rechargeSeconds: 12,
    range: RANGE_SPELL,
    target: "single-other-ally",
    attack: undefined,
    // "For 1...12...15 seconds, target other ally loses a condition every 3
    // seconds": 12 s at rank 12; the pulse is the status's.
    effects: [
      {
        kind: "apply-status",
        statusId: "spotless-soul",
        durationSeconds: {
          scaling: { attributeId: "monk.healing-prayers", atZero: 1, atTwelve: 12.2 },
        },
      },
    ],
  },
  {
    id: "monk.mark-of-protection",
    name: "Mark of Protection",
    gwId: 269,
    type: "enchantment",
    elite: true,
    profession: "monk",
    attributeId: "monk.protection-prayers",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 0.25,
    rechargeSeconds: 15,
    range: RANGE_SPELL,
    target: "single-ally",
    attack: undefined,
    // "For 10 seconds, whenever target ally would take damage, that ally
    // is healed for that amount instead, maximum 6...49...60. All your
    // Protection Prayers are disabled for 5 seconds": the cap is the status's.
    effects: [
      { kind: "apply-status", statusId: "mark-of-protection", durationSeconds: { flat: 10 } },
      {
        kind: "disable-own-skills",
        which: "attribute",
        attributeId: "monk.protection-prayers",
        seconds: { flat: 5 },
      },
    ],
  },
  {
    id: "monk.protective-bond",
    name: "Protective Bond",
    gwId: 263,
    type: "enchantment",
    elite: false,
    profession: "monk",
    attributeId: "monk.protection-prayers",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 2,
    rechargeSeconds: 0,
    range: RANGE_SPELL,
    target: "single-ally",
    attack: undefined,
    // Maintained (#837): "target ally cannot lose more than 5% max Health
    // due to damage from a single attack or spell. When Protective Bond
    // prevents damage, you lose 6...4...3 Energy or the spell ends": the
    // cap and its Energy are the status's.
    effects: [{ kind: "maintain-status", on: "target", statusId: "protective-bond" }],
  },
  /* ---------------------------------------------------------------------- */
  /* Monk staples (#2190)                                                   */
  /* ---------------------------------------------------------------------- */
  {
    id: "monk.shield-of-absorption",
    name: "Shield of Absorption",
    gwId: 1399,
    type: "enchantment",
    elite: false,
    profession: "monk",
    attributeId: "monk.protection-prayers",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 1,
    rechargeSeconds: 10,
    range: RANGE_SPELL,
    target: "single-ally",
    attack: undefined,
    // "For 3...7 seconds, damage received by target ally is reduced by 5
    // each time that ally is hit": 6.2 s, rounded to 6.
    effects: [
      {
        kind: "apply-status",
        statusId: "shield-of-absorption",
        durationSeconds: {
          scaling: { attributeId: "monk.protection-prayers", atZero: 3, atTwelve: 6.2 },
        },
      },
    ],
  },
  {
    id: "monk.divine-intervention",
    name: "Divine Intervention",
    gwId: 246,
    type: "enchantment",
    elite: false,
    profession: "monk",
    attributeId: "monk.divine-favor",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0.25,
    rechargeSeconds: 30,
    range: RANGE_SPELL,
    target: "single-ally",
    attack: undefined,
    // "For 10 seconds, the next time target ally receives damage that would
    // be fatal, the damage is negated and that ally is healed for 26...240
    // Health": the negation and the heal are the status's.
    effects: [
      { kind: "apply-status", statusId: "divine-intervention", durationSeconds: { flat: 10 } },
    ],
  },
  {
    id: "monk.healing-hands",
    name: "Healing Hands",
    gwId: 285,
    type: "enchantment",
    elite: true,
    profession: "monk",
    attributeId: "monk.healing-prayers",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0.25,
    rechargeSeconds: 15,
    range: RANGE_SPELL,
    target: "single-ally",
    attack: undefined,
    // "For 10 seconds, whenever target ally takes damage, that ally is
    // healed for 5...35 Health": the heal is the status's.
    effects: [{ kind: "apply-status", statusId: "healing-hands", durationSeconds: { flat: 10 } }],
  },
  {
    id: "monk.shield-of-judgment",
    name: "Shield of Judgment",
    gwId: 262,
    type: "enchantment",
    elite: true,
    profession: "monk",
    attributeId: "monk.smiting-prayers",
    cost: { kind: "energy", amount: 15 },
    activationSeconds: 1,
    rechargeSeconds: 45,
    range: RANGE_SPELL,
    target: "single-ally",
    attack: undefined,
    // "For 8...20 seconds, anyone striking target ally with an attack is
    // knocked down and suffers 5...50 holy damage": 17.6 s, rounded to 18;
    // the smite is the status's.
    effects: [
      {
        kind: "apply-status",
        statusId: "shield-of-judgment",
        durationSeconds: {
          scaling: { attributeId: "monk.smiting-prayers", atZero: 8, atTwelve: 17.6 },
        },
      },
    ],
  },
  {
    id: "monk.zealots-fire",
    name: "Zealot's Fire",
    gwId: 271,
    type: "enchantment",
    elite: false,
    profession: "monk",
    attributeId: "monk.smiting-prayers",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 0.25,
    rechargeSeconds: 30,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "For 60 seconds, whenever you use a skill that targets an ally, all
    // foes adjacent to that target are struck for 5...35 fire damage and
    // you lose 1 Energy" (#2282).
    effects: [
      {
        kind: "apply-status",
        statusId: "zealots-fire",
        durationSeconds: { flat: 60 },
      },
    ],
  },
  /* ---------------------------------------------------------------------- */
  /* Removed and maintained counts (#2260)                                   */
  /* ---------------------------------------------------------------------- */
  {
    id: "monk.purge-signet",
    name: "Purge Signet",
    gwId: 295,
    type: "signet",
    elite: false,
    profession: "monk",
    attributeId: undefined,
    cost: undefined,
    activationSeconds: 2,
    rechargeSeconds: 20,
    range: RANGE_SPELL,
    target: "single-ally",
    attack: undefined,
    // "Remove all hexes and conditions from target ally. You lose 10 Energy
    // for each hex and each condition removed": what it cannot pay, it
    // does not.
    effects: [
      { kind: "remove-status", category: "hex", count: "all" },
      { kind: "remove-status", category: "condition", count: "all" },
      {
        kind: "energy-loss",
        amount: { flat: 0 },
        on: "caster",
        per: {
          count: { kind: "removed", categories: ["hex", "condition"] },
          amount: { flat: 10 },
          max: undefined,
        },
      },
    ],
  },
  {
    id: "monk.blessed-signet",
    name: "Blessed Signet",
    gwId: 297,
    type: "signet",
    elite: false,
    profession: "monk",
    attributeId: "monk.divine-favor",
    cost: undefined,
    activationSeconds: 2,
    rechargeSeconds: 10,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "For each enchantment you are maintaining, you gain 3 Energy. You
    // cannot gain more than 3...24 Energy in this way": 19.8 at rank 12.
    effects: [
      {
        kind: "energy-gain",
        amount: { flat: 0 },
        per: {
          count: { kind: "maintained-enchantments" },
          amount: { flat: 3 },
          max: { scaling: { attributeId: "monk.divine-favor", atZero: 3, atTwelve: 19.8 } },
        },
      },
    ],
  },
  /* ---------------------------------------------------------------------- */
  /* Staples (#2278), at their rank-12 values                               */
  /* ---------------------------------------------------------------------- */
  {
    id: "monk.signet-of-mystic-wrath",
    name: "Signet of Mystic Wrath",
    gwId: 1689,
    type: "signet",
    elite: false,
    profession: "monk",
    attributeId: "monk.smiting-prayers",
    cost: undefined,
    activationSeconds: 2,
    rechargeSeconds: 20,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "Target foe takes 25 holy damage for each enchantment on you
    // (maximum 30...120 holy damage)": none on you, none.
    effects: [
      {
        kind: "damage",
        amount: { flat: 0 },
        type: "holy",
        armorPenetration: 0,
        per: {
          count: { kind: "statuses", on: "caster", categories: ["enchantment"] },
          amount: { flat: 25 },
          max: { scaling: { attributeId: "monk.smiting-prayers", atZero: 30, atTwelve: 102 } },
        },
      },
    ],
  },
  /* ---------------------------------------------------------------------- */
  /* Bonds and rank-scaled multipliers (#2291)                              */
  /* ---------------------------------------------------------------------- */
  {
    id: "monk.life-bond",
    name: "Life Bond",
    gwId: 241,
    type: "enchantment",
    elite: false,
    profession: "monk",
    attributeId: "monk.protection-prayers",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 2,
    rechargeSeconds: 0,
    range: RANGE_SPELL,
    target: "single-other-ally",
    attack: undefined,
    // Maintained: "whenever target other ally takes damage from an attack,
    // half the damage is redirected to you", less 3...30: the status's.
    effects: [{ kind: "maintain-status", on: "target", statusId: "life-bond" }],
  },
  {
    id: "monk.life-attunement",
    name: "Life Attunement",
    gwId: 244,
    type: "enchantment",
    elite: false,
    profession: "monk",
    attributeId: "monk.protection-prayers",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 2,
    rechargeSeconds: 0,
    range: RANGE_SPELL,
    target: "single-ally",
    attack: undefined,
    // Maintained: "target ally deals 30% less damage with attacks, but
    // gains 14...50% more Health when healed": the status's.
    effects: [{ kind: "maintain-status", on: "target", statusId: "life-attunement" }],
  },
  {
    id: "monk.aura-of-faith",
    name: "Aura of Faith",
    gwId: 260,
    type: "enchantment",
    elite: true,
    profession: "monk",
    attributeId: "monk.protection-prayers",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0.25,
    rechargeSeconds: 8,
    range: RANGE_SPELL,
    target: "single-ally",
    attack: undefined,
    // "For 3 seconds, target ally gains 50...100% more Health when healed
    // and takes 5...50% less damage": the numbers are the status's.
    effects: [{ kind: "apply-status", statusId: "aura-of-faith", durationSeconds: { flat: 3 } }],
  },
  {
    id: "monk.peace-and-harmony",
    name: "Peace and Harmony",
    gwId: 266,
    type: "enchantment",
    elite: true,
    profession: "monk",
    attributeId: "monk.divine-favor",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0.25,
    rechargeSeconds: 15,
    range: RANGE_SPELL,
    target: "single-ally",
    attack: undefined,
    // PvP: "Target ally loses 0...4 conditions and hexes. For 1...3
    // seconds, conditions and hexes expire 90% faster on that ally. All of
    // your Smiting Prayers are disabled for 20 seconds."
    effects: [
      {
        kind: "remove-status",
        category: "condition",
        orCategory: "hex",
        count: { scaling: { attributeId: "monk.divine-favor", atZero: 0, atTwelve: 3.2 } },
      },
      {
        kind: "apply-status",
        statusId: "peace-and-harmony",
        durationSeconds: {
          scaling: { attributeId: "monk.divine-favor", atZero: 1, atTwelve: 2.6 },
        },
      },
      {
        kind: "disable-own-skills",
        which: "attribute",
        attributeId: "monk.smiting-prayers",
        seconds: { flat: 20 },
      },
    ],
  },
  {
    id: "monk.vengeance",
    name: "Vengeance",
    gwId: 315,
    type: "enchantment",
    elite: false,
    profession: "monk",
    attributeId: undefined,
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 4,
    rechargeSeconds: 30,
    range: RANGE_SPELL,
    target: "single-dead-ally",
    attack: undefined,
    // "Bring target dead party member back to life at full Health and full
    // Energy. For 30 seconds, that party member deals 25% more damage..." (#2311).
    effects: [
      {
        kind: "resurrect",
        health: { kind: "percent", percent: { flat: 100 } },
        energyPercent: { flat: 100 },
        perPartyMemberWithin: undefined,
        at: "corpse",
      },
      { kind: "apply-status", statusId: "vengeance", durationSeconds: { flat: 30 } },
    ],
  },
  {
    id: "monk.healing-burst",
    name: "Healing Burst",
    gwId: 1118,
    type: "spell",
    elite: true,
    profession: "monk",
    attributeId: "monk.healing-prayers",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0.75,
    rechargeSeconds: 6,
    range: RANGE_SPELL,
    target: "single-ally",
    attack: undefined,
    // "Target ally is healed for 20...120. All party members in earshot of
    // your target gain Health equal to the Divine Favor bonus from this
    // spell. Your Smiting Prayers are disabled for 20 seconds" (#2311). The
    // target's own bonus is the cast's, once. The party's "gain" is healing
    // all the same (#3999): the wiki's Healing page names it an exception.
    effects: [
      {
        kind: "heal",
        received: "heal",
        amount: { scaling: { attributeId: "monk.healing-prayers", atZero: 20, atTwelve: 100 } },
      },
      {
        kind: "splash",
        hits: "party",
        radius: AREA_EARSHOT,
        maxTargets: undefined,
        effects: [{ kind: "heal", received: "heal", amount: { flat: 0 }, divineFavorBonus: true }],
      },
      {
        kind: "disable-own-skills",
        which: "attribute",
        attributeId: "monk.smiting-prayers",
        seconds: { flat: 20 },
      },
    ],
  },
  /* ---------------------------------------------------------------------- */
  /* Adrenaline in points (#2302)                                           */
  /* ---------------------------------------------------------------------- */
  {
    id: "monk.balthazars-spirit",
    name: "Balthazar's Spirit",
    gwId: 242,
    type: "enchantment",
    elite: false,
    profession: "monk",
    attributeId: "monk.smiting-prayers",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 2,
    rechargeSeconds: 0,
    range: RANGE_SPELL,
    target: "single-ally",
    attack: undefined,
    // Maintained: adrenaline points and Energy whenever the ally takes damage.
    effects: [{ kind: "maintain-status", on: "target", statusId: "balthazars-spirit" }],
  },
  /* ---------------------------------------------------------------------- */
  /* Monk staples (#2286), at their rank-12 values                          */
  /* ---------------------------------------------------------------------- */
  {
    id: "monk.essence-bond",
    name: "Essence Bond",
    gwId: 250,
    type: "enchantment",
    elite: false,
    profession: "monk",
    attributeId: undefined,
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 2,
    rechargeSeconds: 0,
    range: RANGE_SPELL,
    target: "single-ally",
    attack: undefined,
    // "While you maintain this enchantment, whenever target ally takes
    // physical or elemental damage, you gain 1 Energy": the status's.
    effects: [{ kind: "maintain-status", on: "target", statusId: "essence-bond" }],
  },
  {
    id: "monk.life-barrier",
    name: "Life Barrier",
    gwId: 270,
    type: "enchantment",
    elite: true,
    profession: "monk",
    attributeId: "monk.protection-prayers",
    cost: { kind: "energy", amount: 15 },
    activationSeconds: 2,
    rechargeSeconds: 5,
    range: RANGE_SPELL,
    target: "single-other-ally",
    attack: undefined,
    // "While you maintain this enchantment, damage dealt to target other
    // ally is reduced by 20...50%. If your Health is below 50% when that
    // ally takes damage, Life Barrier ends": the status's.
    effects: [{ kind: "maintain-status", on: "target", statusId: "life-barrier" }],
  },
  {
    id: "monk.retribution",
    name: "Retribution",
    gwId: 248,
    type: "enchantment",
    elite: false,
    profession: "monk",
    attributeId: "monk.smiting-prayers",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 2,
    rechargeSeconds: 0,
    range: RANGE_SPELL,
    target: "single-ally",
    attack: undefined,
    // "While you maintain this enchantment, whenever target ally takes
    // attack damage, this spell deals 33% of the damage back to the source
    // (maximum 5...20 damage)": the status's.
    effects: [{ kind: "maintain-status", on: "target", statusId: "retribution" }],
  },
  {
    id: "monk.scourge-healing",
    name: "Scourge Healing",
    gwId: 251,
    type: "hex",
    elite: false,
    profession: "monk",
    attributeId: "monk.smiting-prayers",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 2,
    rechargeSeconds: 5,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "For 30 seconds, every time target foe is healed, the healer takes
    // 15...80 holy damage": the status's.
    effects: [{ kind: "apply-status", statusId: "scourge-healing", durationSeconds: { flat: 30 } }],
  },
  {
    id: "monk.healing-seed",
    name: "Healing Seed",
    gwId: 274,
    type: "enchantment",
    elite: false,
    profession: "monk",
    attributeId: "monk.healing-prayers",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 2,
    rechargeSeconds: 25,
    range: RANGE_SPELL,
    target: "single-other-ally",
    attack: undefined,
    // "For 10 seconds, whenever target other ally takes damage, that ally
    // and all adjacent allies gain 3...30 Health": the status's.
    effects: [{ kind: "apply-status", statusId: "healing-seed", durationSeconds: { flat: 10 } }],
  },
  {
    id: "monk.succor",
    name: "Succor",
    gwId: 308,
    type: "enchantment",
    elite: false,
    profession: "monk",
    attributeId: undefined,
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 1,
    rechargeSeconds: 10,
    range: RANGE_SPELL,
    target: "single-other-ally",
    attack: undefined,
    // "While you maintain this enchantment, target other ally gains +1
    // Health and +1 Energy regeneration, but you lose 1 Energy each time
    // that ally casts a spell": the status's.
    effects: [{ kind: "maintain-status", on: "target", statusId: "succor" }],
  },
  {
    id: "monk.divine-boon",
    name: "Divine Boon",
    gwId: 284,
    type: "enchantment",
    elite: false,
    profession: "monk",
    attributeId: "monk.divine-favor",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0.25,
    rechargeSeconds: 10,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "While you maintain this enchantment, whenever you cast a Protection
    // Prayer or Divine Favor spell that targets an ally, that ally is
    // healed for 15...60 Health, and you lose 1 Energy": the status's.
    effects: [{ kind: "maintain-status", on: "caster", statusId: "divine-boon" }],
  },
  {
    id: "monk.restful-breeze",
    name: "Restful Breeze",
    gwId: 886,
    type: "enchantment",
    elite: false,
    profession: "monk",
    attributeId: "monk.healing-prayers",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 1,
    rechargeSeconds: 8,
    range: RANGE_SPELL,
    target: "single-ally",
    attack: undefined,
    // "For 8...18 seconds, target ally has +10 Health regeneration. This
    // enchantment ends if that ally attacks or uses a skill": the status's.
    effects: [
      {
        kind: "apply-status",
        statusId: "restful-breeze",
        durationSeconds: {
          scaling: { attributeId: "monk.healing-prayers", atZero: 8, atTwelve: 16 },
        },
      },
    ],
  },
  {
    id: "monk.watchful-healing",
    name: "Watchful Healing",
    gwId: 1392,
    type: "enchantment",
    elite: false,
    profession: "monk",
    attributeId: "monk.divine-favor",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 1,
    rechargeSeconds: 10,
    range: RANGE_SPELL,
    target: "single-ally",
    attack: undefined,
    // "For 10 seconds, target ally gains +1...4 Health regeneration. If
    // this skill ends prematurely, that ally gains 30...120 Health"
    // (#2374): the regeneration and the heal are the status's.
    effects: [
      { kind: "apply-status", statusId: "watchful-healing", durationSeconds: { flat: 10 } },
    ],
  },
  {
    id: "monk.resurrection-chant",
    name: "Resurrection Chant",
    gwId: 1128,
    type: "spell",
    elite: false,
    profession: "monk",
    attributeId: "monk.healing-prayers",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 6,
    rechargeSeconds: 15,
    range: RANGE_SPELL / 2,
    target: "single-dead-ally",
    attack: undefined,
    // Staples (#2414). "Resurrect target party member with up to your
    // current Health and 5...35% Energy. This spell has half the normal
    // range": 29% at rank 12; the Monk loses none of it.
    effects: [
      {
        kind: "resurrect",
        health: { kind: "caster-current", casterLosesFractionOfCurrent: 0 },
        energyPercent: {
          scaling: { attributeId: "monk.healing-prayers", atZero: 5, atTwelve: 29 },
        },
        perPartyMemberWithin: undefined,
        at: "corpse",
      },
    ],
  },
  {
    id: "monk.defenders-zeal",
    name: "Defender's Zeal",
    gwId: 1688,
    type: "hex",
    elite: true,
    profession: "monk",
    attributeId: "monk.smiting-prayers",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 1,
    rechargeSeconds: 5,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "For 10...30 seconds, whenever target foe hits with an attack, you
    // gain 2 Energy": 26 s at rank 12.
    effects: [
      {
        kind: "apply-status",
        statusId: "defenders-zeal",
        durationSeconds: {
          scaling: { attributeId: "monk.smiting-prayers", atZero: 10, atTwelve: 26 },
        },
      },
    ],
  },
  /* ---------------------------------------------------------------------- */
  /* Rank-scaled reversal and next-hit cut (#2428)                          */
  /* ---------------------------------------------------------------------- */
  {
    id: "monk.life-sheath",
    name: "Life Sheath",
    gwId: 1123,
    type: "enchantment",
    elite: true,
    profession: "monk",
    attributeId: "monk.protection-prayers",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0.25,
    rechargeSeconds: 2,
    range: RANGE_SPELL,
    target: "single-ally",
    attack: undefined,
    // "Remove 0...2 conditions from target ally. For 8 seconds, the next
    // time that ally would take damage or life steal, that ally gains
    // that amount of Health instead (maximum 20...100)": the cap is the
    // status's, at the caster's rank.
    effects: [
      {
        kind: "remove-status",
        category: "condition",
        count: {
          scaling: { attributeId: "monk.protection-prayers", atZero: 0, atTwelve: 1.6 },
        },
      },
      { kind: "apply-status", statusId: "life-sheath", durationSeconds: { flat: 8 } },
    ],
  },
  {
    id: "monk.reverse-hex",
    name: "Reverse Hex",
    gwId: 848,
    type: "enchantment",
    elite: false,
    profession: "monk",
    attributeId: "monk.protection-prayers",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 0.25,
    rechargeSeconds: 10,
    range: RANGE_SPELL,
    target: "single-ally",
    attack: undefined,
    // "Remove one hex from target ally. If a hex was removed in this way,
    // for 5...10 seconds, the next time target ally would take damage,
    // that damage is reduced by 5...50": the cut is the status's.
    effects: [
      { kind: "remove-status", category: "hex", count: 1 },
      {
        kind: "if",
        condition: { kind: "removed", category: "hex" },
        effects: [
          {
            kind: "apply-status",
            statusId: "reverse-hex",
            durationSeconds: {
              scaling: { attributeId: "monk.protection-prayers", atZero: 5, atTwelve: 9 },
            },
          },
        ],
      },
    ],
  },
  /* ---------------------------------------------------------------------- */
  /* Narrower filters (#2432)                                                */
  /* ---------------------------------------------------------------------- */
  {
    id: "monk.release-enchantments",
    name: "Release Enchantments",
    gwId: 960,
    type: "spell",
    elite: false,
    profession: "monk",
    attributeId: "monk.divine-favor",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0.25,
    rechargeSeconds: 5,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "Lose all enchantments. Each party member is healed for 5...35
    // Health for each Monk enchantment lost": the caster, then the rest
    // of the party, however far. None lost heals none.
    effects: [
      { kind: "remove-status", category: "enchantment", count: "all", from: "caster" },
      RELEASE_ENCHANTMENTS_HEAL,
      {
        kind: "splash",
        hits: "party",
        radius: Number.POSITIVE_INFINITY,
        maxTargets: undefined,
        effects: [RELEASE_ENCHANTMENTS_HEAL],
      },
    ],
  },
  {
    id: "monk.pensive-guardian",
    name: "Pensive Guardian",
    gwId: 1683,
    type: "enchantment",
    elite: false,
    profession: "monk",
    attributeId: "monk.protection-prayers",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 1,
    rechargeSeconds: 5,
    range: RANGE_SPELL,
    target: "single-ally",
    attack: undefined,
    // "For 5...11 seconds, target ally has a 50% chance to block attacks
    // from enchanted foes": the block is the status's.
    effects: [
      {
        kind: "apply-status",
        statusId: "pensive-guardian",
        durationSeconds: {
          scaling: { attributeId: "monk.protection-prayers", atZero: 5, atTwelve: 9.8 },
        },
      },
    ],
  },
  {
    id: "monk.healing-ribbon",
    name: "Healing Ribbon",
    gwId: 2062,
    type: "spell",
    elite: false,
    profession: "monk",
    attributeId: "monk.healing-prayers",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 1,
    rechargeSeconds: 5,
    range: RANGE_SPELL,
    target: "single-other-ally",
    attack: undefined,
    // "Target other ally is healed for 20...110 Health. Up to 2 additional
    // allies near target ally are healed for 10...100 Health" (#2367).
    effects: [
      {
        kind: "heal",
        received: "heal",
        amount: { scaling: { attributeId: "monk.healing-prayers", atZero: 20, atTwelve: 92 } },
      },
      {
        kind: "splash",
        hits: "allies",
        radius: AREA_NEARBY,
        maxTargets: 2,
        effects: [
          {
            kind: "heal",
            received: "heal",
            amount: {
              scaling: { attributeId: "monk.healing-prayers", atZero: 10, atTwelve: 82 },
            },
          },
        ],
      },
    ],
  },
  {
    id: "monk.strength-of-honor",
    name: "Strength of Honor",
    gwId: 243,
    type: "enchantment",
    elite: false,
    profession: "monk",
    attributeId: "monk.smiting-prayers",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 2,
    rechargeSeconds: 15,
    range: RANGE_SPELL,
    target: "single-ally",
    attack: undefined,
    // "While you maintain this enchantment, target ally deals 1...5 more
    // damage in melee" (PvP, #2367). The damage is the status's.
    effects: [{ kind: "maintain-status", on: "target", statusId: "strength-of-honor" }],
  },
  /* ---------------------------------------------------------------------- */
  /* Staples (#2447)                                                        */
  /* ---------------------------------------------------------------------- */
  {
    id: "monk.deny-hexes",
    name: "Deny Hexes",
    gwId: 991,
    type: "spell",
    elite: false,
    profession: "monk",
    attributeId: "monk.divine-favor",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 1,
    rechargeSeconds: 12,
    range: RANGE_SPELL,
    target: "single-ally",
    attack: undefined,
    // "Remove one hex from target ally and one additional hex for each
    // recharging Divine Favor skill you have": Deny Hexes is recharging as
    // it lands, so at least two go, the count read before either removal.
    effects: [
      {
        kind: "remove-status",
        category: "hex",
        count: 1,
      },
      {
        kind: "remove-status",
        category: "hex",
        count: 0,
        perCount: {
          kind: "recharging-skills",
          of: "caster",
          attributeId: "monk.divine-favor",
          type: undefined,
        },
      },
    ],
  },
  {
    id: "monk.renew-life",
    name: "Renew Life",
    gwId: 1263,
    type: "spell",
    elite: false,
    profession: "monk",
    attributeId: "monk.healing-prayers",
    cost: { kind: "energy", amount: 15 },
    activationSeconds: 4,
    rechargeSeconds: 5,
    // "Resurrect target touched dead target party member": at hand, as
    // Restore Life.
    touch: true,
    range: RANGE_MELEE,
    target: "single-dead-ally",
    attack: undefined,
    // "...with 50% Health and 5...20% Energy. That party member and all
    // allies within earshot are healed for 55...130 Health": raised first,
    // as a splash passes the dead by, then healed with the rest.
    effects: [
      {
        kind: "resurrect",
        health: { kind: "percent", percent: { flat: 50 } },
        energyPercent: {
          scaling: { attributeId: "monk.healing-prayers", atZero: 5, atTwelve: 17 },
        },
        perPartyMemberWithin: undefined,
        at: "corpse",
      },
      {
        kind: "splash",
        hits: "allies",
        radius: AREA_EARSHOT,
        maxTargets: undefined,
        includesCentre: true,
        effects: [
          {
            kind: "heal",
            received: "heal",
            amount: {
              scaling: { attributeId: "monk.healing-prayers", atZero: 55, atTwelve: 115 },
            },
          },
        ],
      },
    ],
  },
  /* ---------------------------------------------------------------------- */
  /* Mechanics (#2453)                                                      */
  /* ---------------------------------------------------------------------- */
  {
    id: "monk.extinguish",
    name: "Extinguish",
    gwId: 943,
    type: "spell",
    elite: false,
    profession: "monk",
    attributeId: "monk.protection-prayers",
    cost: { kind: "energy", amount: 15 },
    activationSeconds: 1,
    rechargeSeconds: 12,
    range: RANGE_SPELL,
    target: "self",
    area: { origin: "party" },
    attack: undefined,
    // "Remove one condition from each party member. Party members relieved
    // of Burning are healed for 10...100 Health": 82 at rank 12. The party
    // is the team, the caster included.
    effects: [
      { kind: "remove-status", category: "condition", count: 1 },
      {
        kind: "heal",
        received: "heal",
        perRemoved: "condition",
        perRemovedStatusId: "burning",
        amount: {
          scaling: { attributeId: "monk.protection-prayers", atZero: 10, atTwelve: 82 },
        },
      },
    ],
  },
  {
    id: "monk.smiters-boon",
    name: "Smiter's Boon",
    gwId: 2005,
    type: "enchantment",
    elite: false,
    profession: "monk",
    attributeId: "monk.divine-favor",
    cost: { kind: "energy", amount: 25 },
    activationSeconds: 0.25,
    rechargeSeconds: 90,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // The base record; its numbers are the PvP split's (2895). "For 4
    // seconds, your Smiting Prayers have double the Divine Favor bonus."
    effects: [{ kind: "apply-status", statusId: "smiters-boon", durationSeconds: { flat: 4 } }],
  },
  /* ---------------------------------------------------------------------- */
  /* Dropped leftovers (#2446)                                             */
  /* ---------------------------------------------------------------------- */
  {
    id: "monk.healers-boon",
    name: "Healer's Boon",
    gwId: 1393,
    type: "enchantment",
    elite: true,
    profession: "monk",
    attributeId: "monk.divine-favor",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0.25,
    rechargeSeconds: 10,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "For 10...55 seconds. Healing Prayers spells cast 50% faster and heal
    // for 50% more Health" (#2446): the Divine Favor bonus is not boosted.
    effects: [
      {
        kind: "apply-status",
        statusId: "healers-boon",
        durationSeconds: {
          scaling: { attributeId: "monk.divine-favor", atZero: 10, atTwelve: 46 },
        },
      },
    ],
  },
  {
    id: "monk.light-of-dwayna",
    name: "Light of Dwayna",
    gwId: 304,
    type: "spell",
    elite: false,
    profession: "monk",
    attributeId: undefined,
    cost: { kind: "energy", amount: 25 },
    activationSeconds: 4,
    rechargeSeconds: 20,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "Resurrect all dead party members in the area. They are returned to
    // life with 25% Health and zero Energy" (#2446). A dead foe is never raised.
    effects: [
      {
        kind: "splash",
        hits: "party",
        radius: AREA_IN_THE_AREA,
        around: "caster",
        dead: true,
        maxTargets: undefined,
        effects: [
          {
            kind: "resurrect",
            health: { kind: "percent", percent: { flat: 25 } },
            energyPercent: { flat: 0 },
            perPartyMemberWithin: undefined,
            at: "corpse",
          },
        ],
      },
    ],
  },
  /* ---------------------------------------------------------------------- */
  /* Mechanics (#2470)                                                      */
  /* ---------------------------------------------------------------------- */
  {
    id: "monk.unyielding-aura",
    name: "Unyielding Aura",
    gwId: 268,
    type: "enchantment",
    elite: true,
    profession: "monk",
    attributeId: "monk.divine-favor",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 3,
    rechargeSeconds: 15,
    range: RANGE_SPELL,
    target: "single-dead-ally",
    attack: undefined,
    failChanceUnless: { attributeId: "monk.divine-favor", rank: 5, chance: 0.5 },
    // The base record; its numbers are the PvP split's (2891). "Bring target
    // dead party member back to life at full Health and full Energy. If you
    // stop maintaining this enchantment or if this enchantment is removed,
    // that party member dies and leaves an exploited corpse": the status's.
    // Raised first, as a dead wearer is maintained nothing; and only one
    // this cast raised, not an ally another brought back mid-cast.
    effects: [
      {
        kind: "resurrect",
        health: { kind: "percent", percent: { flat: 100 } },
        energyPercent: { flat: 100 },
        perPartyMemberWithin: undefined,
        at: "corpse",
      },
      {
        kind: "if",
        condition: { kind: "resurrected" },
        effects: [{ kind: "maintain-status", on: "target", statusId: "unyielding-aura" }],
      },
    ],
  },
  // Count of adrenal skills on the target's bar (#2459).
  {
    id: "monk.signet-of-rage",
    name: "Signet of Rage",
    gwId: 1269,
    type: "signet",
    elite: false,
    profession: "monk",
    attributeId: "monk.smiting-prayers",
    cost: undefined,
    activationSeconds: 1,
    rechargeSeconds: 20,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "Target foe takes 5...50 holy damage and +5...10 holy damage for each
    // adrenaline skill that foe has": 41 and 9 at rank 12, charged or not.
    effects: [
      {
        kind: "damage",
        amount: { scaling: { attributeId: "monk.smiting-prayers", atZero: 5, atTwelve: 41 } },
        type: "holy",
        armorPenetration: 0,
        per: {
          count: { kind: "adrenaline-skills", on: "target" },
          amount: { scaling: { attributeId: "monk.smiting-prayers", atZero: 5, atTwelve: 9 } },
          max: undefined,
        },
      },
    ],
  },

  /* ---------------------------------------------------------------------- */
  /* Corpus skills on existing mechanics (#2499)                            */
  /* ---------------------------------------------------------------------- */
  {
    id: "monk.scourge-sacrifice",
    name: "Scourge Sacrifice",
    gwId: 253,
    type: "hex",
    elite: false,
    profession: "monk",
    attributeId: "monk.smiting-prayers",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 1,
    rechargeSeconds: 5,
    range: RANGE_SPELL,
    target: "single-enemy",
    attack: undefined,
    // "For 8...20 seconds, every time target foe and adjacent foes
    // sacrifice life, they sacrifice twice the normal amount."
    effects: [
      {
        kind: "splash",
        hits: "foes",
        radius: AREA_ADJACENT,
        includesCentre: true,
        maxTargets: undefined,
        effects: [
          {
            kind: "apply-status",
            statusId: "scourge-sacrifice",
            durationSeconds: {
              scaling: { attributeId: "monk.smiting-prayers", atZero: 8, atTwelve: 17.6 },
            },
          },
        ],
      },
    ],
  },
  {
    id: "monk.amity",
    name: "Amity",
    gwId: 265,
    type: "hex",
    elite: true,
    profession: "monk",
    attributeId: "monk.protection-prayers",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0.25,
    rechargeSeconds: 20,
    range: RANGE_SPELL,
    target: "self",
    attack: undefined,
    // "For 4...12 seconds, adjacent foes cannot attack. For each foe, Amity
    // ends if that foe takes damage": each foe its own hex.
    effects: [
      {
        kind: "splash",
        hits: "foes",
        radius: AREA_ADJACENT,
        maxTargets: undefined,
        effects: [
          {
            kind: "apply-status",
            statusId: "amity",
            durationSeconds: {
              scaling: { attributeId: "monk.protection-prayers", atZero: 4, atTwelve: 10.4 },
            },
          },
        ],
      },
    ],
  },
  {
    id: "monk.resurrect",
    name: "Resurrect",
    gwId: 305,
    type: "spell",
    elite: false,
    profession: "monk",
    attributeId: undefined,
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 5,
    rechargeSeconds: 8,
    range: RANGE_SPELL,
    target: "single-dead-ally",
    attack: undefined,
    // "Resurrect target party member. Target party member is returned to
    // life with 25% Health and zero Energy": where it fell.
    effects: [
      {
        kind: "resurrect",
        health: { kind: "percent", percent: { flat: 25 } },
        energyPercent: { flat: 0 },
        perPartyMemberWithin: undefined,
        at: "corpse",
      },
    ],
  },
  {
    id: "monk.boon-signet",
    name: "Boon Signet",
    gwId: 847,
    type: "signet",
    elite: true,
    profession: "monk",
    attributeId: "monk.divine-favor",
    cost: undefined,
    activationSeconds: 1,
    rechargeSeconds: 6,
    range: RANGE_SPELL,
    target: "single-ally",
    attack: undefined,
    // "Heal target ally for 20...80 Health. Your next Healing or Protection
    // Prayer spell that targets an ally heals for an additional 20...100
    // Health": the status gives that, as a heal of its own.
    effects: [
      {
        kind: "heal",
        received: "heal",
        amount: { scaling: { attributeId: "monk.divine-favor", atZero: 20, atTwelve: 68 } },
      },
      {
        kind: "apply-status",
        statusId: "boon-signet",
        durationSeconds: { flat: Number.POSITIVE_INFINITY },
        on: "caster",
      },
    ],
  },
  {
    id: "monk.kareis-healing-circle",
    name: "Karei's Healing Circle",
    gwId: 1119,
    type: "spell",
    elite: false,
    profession: "monk",
    attributeId: "monk.healing-prayers",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 1,
    rechargeSeconds: 5,
    range: RANGE_SPELL,
    target: "self",
    // "Heal yourself and all adjacent creatures for 30...180 points": foes
    // too, as Heal Area.
    area: {
      radius: AREA_ADJACENT,
      origin: "caster",
      affects: "all",
      maxTargets: undefined,
      includesCaster: true,
    },
    attack: undefined,
    effects: [
      {
        kind: "heal",
        received: "heal",
        amount: { scaling: { attributeId: "monk.healing-prayers", atZero: 30, atTwelve: 150 } },
      },
    ],
  },
  {
    id: "monk.supportive-spirit",
    name: "Supportive Spirit",
    gwId: 1391,
    type: "enchantment",
    elite: false,
    profession: "monk",
    attributeId: "monk.healing-prayers",
    cost: { kind: "energy", amount: 10 },
    activationSeconds: 0.75,
    rechargeSeconds: 8,
    range: RANGE_SPELL,
    target: "single-ally",
    attack: undefined,
    // "For 5...23 seconds, whenever target ally takes damage while knocked
    // down, that ally is healed for 5...50 Health": the status heals.
    effects: [
      {
        kind: "apply-status",
        statusId: "supportive-spirit",
        durationSeconds: {
          scaling: { attributeId: "monk.healing-prayers", atZero: 5, atTwelve: 19.4 },
        },
      },
    ],
  },
  {
    id: "monk.balthazars-pendulum",
    name: "Balthazar's Pendulum",
    gwId: 1395,
    type: "enchantment",
    elite: true,
    profession: "monk",
    attributeId: "monk.smiting-prayers",
    cost: { kind: "energy", amount: 5 },
    activationSeconds: 0.25,
    rechargeSeconds: 5,
    range: RANGE_SPELL,
    target: "single-ally",
    attack: undefined,
    // "For 5...25 seconds, the next time target ally would be knocked down by
    // a foe, that foe is knocked down instead" (#2503).
    effects: [
      {
        kind: "apply-status",
        statusId: "balthazars-pendulum",
        durationSeconds: {
          scaling: { attributeId: "monk.smiting-prayers", atZero: 5, atTwelve: 21 },
        },
      },
    ],
  },
];
