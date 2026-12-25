import type { SimulationRng } from "../rng.js";
import type { CombatRules } from "../ruleset.js";

import type { ResolvedEquipment } from "../equipment/resolve.js";
import type { SkillBar } from "../build.js";
import type { DamageType } from "../equipment/types.js";
import type { Behaviour } from "../match/behaviour.js";
import type { CreatureLook } from "../creature-looks.js";
import type { CreatureKind } from "../match/simulation.js";
import type { ProfessionId, SkillProfession } from "../professions.js";
import type { CastState, SlotSkill } from "./cast-state.js";
import type { StatusStat } from "./status.js";
import type { TargetCandidate } from "./targeting.js";
import type { RankHolder } from "./rank.js";
import type { AttackState } from "./weapon-attack.js";
import type {
  AttributeDelta,
  OwnSkillBoost,
  StatusCategory,
  StatusId,
  StatusSet,
} from "./status.js";
import type { HealthLossGuard } from "./loss-guard.js";

/**
 * The composable skill/effect system (brief §6).
 *
 * The central design rule: a skill is *data* — an identity plus a list of
 * effects — never a bespoke class with custom logic. Adding a skill means
 * adding a record; adding a new *mechanic* means adding one effect kind
 * plus its handler. This is what makes "hundreds of skills without a
 * switch statement the size of a building" (brief §41) achievable.
 */

export type ResourceKind = "energy" | "adrenaline";

export type SkillCost =
  | { readonly kind: "energy"; readonly amount: number }
  | { readonly kind: "adrenaline"; readonly amount: number };

/**
 * How a skill's magnitude scales with an attribute rank.
 *
 * `atZero`/`atTwelve` mirror how the source corpus expresses scaling
 * ("1...16...20" = value at rank 0, 12, and 15). We interpolate linearly
 * between the rank-0 and rank-12 values, which is both the dominant shape
 * in the real data and trivially testable — rather than encoding a
 * bespoke curve per skill.
 */
export interface AttributeScaling {
  readonly attributeId: string;
  readonly atZero: number;
  readonly atTwelve: number;
}

/**
 * A line in a creature's whole level (#1899): a GW1 minion is level 21,
 * never 20.6, and its Health is 80 + 20·21, so Health steps with the
 * rank where the level does. `level` is rounded at the rank first.
 */
export interface LevelScaling {
  readonly level: AttributeScaling;
  readonly atLevelZero: number;
  readonly perLevel: number;
}

/** A magnitude that is flat, attribute-scaled, or a line in a whole level. */
export type Magnitude =
  | { readonly flat: number }
  | { readonly scaling: AttributeScaling }
  | { readonly byLevel: LevelScaling };

export type TargetRule =
  | "self"
  | "single-enemy"
  | "single-ally"
  /** An ally other than the caster (GW1's "Cannot target self"). */
  | "single-other-ally"
  /** Any single target including self; the caster chooses. */
  | "single-any"
  /** A dead ally other than the caster: a resurrection's (#812). */
  | "single-dead-ally"
  /** A living spirit on the caster's team, whoever made it (#1309): GW1's "allied spirit". */
  | "allied-spirit"
  /**
   * A living spirit another team's character made (#1965): Signet of
   * Binding's "target enemy-controlled spirit". Never a map's, which no
   * one controls.
   */
  | "enemy-spirit"
  /**
   * A living minion not on the caster's team (#2092): Verata's Gaze's
   * "target minion", a foe's or a masterless one.
   */
  | "enemy-minion"
  /** A living minion the caster made (#1836): Putrid Flesh's "target minion". */
  | "own-minion"
  /** A living minion on the caster's team, whoever made it (#1836): Feast for the Dead's. */
  | "allied-minion"
  /**
   * A living spirit or minion on the caster's team, whoever made it
   * (#1827): GW1's "allied summoned creature". Never a pet, which is
   * charmed rather than summoned, nor a player.
   */
  | "allied-summoned-creature"
  /** As `"single-ally"`, yourself included, but never a spirit (#1423): GW1's "Cannot target spirits". */
  | "single-ally-not-spirit"
  /** The caster's own companion, alive or dead, whatever is selected (#1046). */
  | "companion"
  /** As `"companion"`, but only a living one (#1108): a call on a dead pet is refused. */
  | "living-companion";

/* -------------------------------------------------------------------------- */
/* Effects                                                                     */
/* -------------------------------------------------------------------------- */

export interface DamageEffect {
  readonly kind: "damage";
  readonly amount: Magnitude;
  /** GW1's type, which decides the typed armor that applies (#759). */
  readonly type: DamageType;
  /** The share of the target's armor it ignores, 0..1: Lightning Orb's 0.25 (#761). */
  readonly armorPenetration: number;
  /**
   * The amount is per point of energy the same target lost to an earlier
   * `energy-loss` of this skill, as Energy Burn's "9 damage for each
   * point of energy lost" (#793). None lost: no damage. Inside a
   * `splash`, the energy its centre lost, as Energy Surge's (#920).
   */
  readonly perEnergyLost?: true;
  /**
   * More damage, in the same packet, to each target for which
   * `condition` holds as it lands, as Mystic Twister's "if you are
   * enchanted, deals 10...50...60 more damage" (#977): one packet, so
   * mitigated, and capped, once.
   */
  readonly conditionalBonus?: ConditionalBonus;
  /**
   * More for each of a count, in the same packet (#1760), as Desecrate
   * Enchantments' "6...60 damage and 4...20 for each enchantment".
   */
  readonly per?: PerCount;
}

/** What a `per` counts, as its effect lands (#1760). */
export type CountRule =
  | {
      readonly kind: "statuses";
      /** Whose: the effect's target, or its caster (a trigger's bearer). */
      readonly on: "target" | "caster";
      readonly categories: readonly StatusCategory[];
    }
  /**
   * Living foes of the caster within `radius` of the caster; with
   * `knockedDown` only those knocked down now (#2320): "On Your Knees!"'s
   * "if any adjacent foe is knocked down".
   */
  | { readonly kind: "foes-within"; readonly radius: number; readonly knockedDown?: true }
  /**
   * Dead allies of the caster within `radius` of the caster, the caster
   * not counted (#2320), each as `caster-dead-ally-within` finds one:
   * "I Will Avenge You!"'s "for each dead ally".
   */
  | { readonly kind: "dead-allies-within"; readonly radius: number }
  /**
   * Foes an earlier effect of this same use knocked down (#2320), its
   * `knocked-down` events, as `removed` reads them: "None Shall Pass!"'s
   * "for each foe knocked down".
   */
  | { readonly kind: "knocked-down" }
  /**
   * Living allies of the caster within `radius` of the caster, the caster
   * included (#1955), or with `excludesCaster` only the others (#2222):
   * Leader's Zeal's "for each nearby ally".
   */
  | { readonly kind: "allies-within"; readonly radius: number; readonly excludesCaster?: true }
  /**
   * The skills on a bar that are recharging, of `attributeId` and of
   * `type` where each is set: the bar of the caster's living owner, a
   * pet's (#1957), as Enraged Lunge's "for each of your Beast Mastery
   * skills that is recharging", no owner 0; or the caster's own (#2321),
   * as Doom's "for each of your binding rituals that is recharging". A
   * skill disabled but not recharging is not counted. With `weapon`, only
   * attack skills of that weapon (#2432): Blades of Steel's "for each
   * recharging dagger attack".
   */
  | {
      readonly kind: "recharging-skills";
      readonly of: "owner" | "caster";
      readonly attributeId: string | undefined;
      readonly type: SkillType | undefined;
      readonly weapon?: AttackWeaponClass;
    }
  /**
   * Whole seconds the status whose end trigger lands this was on (#2321),
   * as Rising Bile's "for each second this hex was in effect"; in a ground
   * pulse, the pulses so far, this one too (#2459), as Savannah Heat's
   * "for each second this spell has been in effect". 0 elsewhere.
   */
  | { readonly kind: "held-seconds" }
  /**
   * Whole points of Energy, rounded down (#1984): Ether Prodigy's "lose 2
   * Health for each point of Energy you have".
   */
  | { readonly kind: "energy"; readonly on: "target" | "caster" }
  /**
   * Whole points of Energy the target gained from earlier effects of this
   * same use, its `energy-gain` events, rounded down (#2472); inside a
   * `splash`, its centre's: Aneurysm's "for each point of Energy gained in
   * this way, that foe takes 1...3 damage and all adjacent foes lose 1
   * Energy". None gained: 0.
   */
  | { readonly kind: "energy-gained"; readonly on: "target" }
  /**
   * Statuses of `categories` an earlier effect of this same use took off
   * anyone (#2260), inside a `splash` or not: Purge Signet's "you lose 10
   * Energy for each hex and condition removed". Read before the use, as a
   * state is, it is 0. With `profession`, only statuses of that profession
   * (#2432): Release Enchantments' "for each Monk enchantment lost".
   */
  | {
      readonly kind: "removed";
      readonly categories: readonly StatusCategory[];
      readonly profession?: ProfessionId;
    }
  /**
   * Enchantments the caster maintains (#2260), on anyone living, as its
   * upkeep counts them: Blessed Signet's "for each enchantment you are
   * maintaining". A timed one is not maintained.
   */
  | { readonly kind: "maintained-enchantments" }
  /**
   * Skills of `type` on the caster's bar (#2438), recharging or not:
   * Mantra of Signets' "for each signet you have equipped".
   */
  | { readonly kind: "bar-skills"; readonly type: SkillType }
  /**
   * Adrenal skills on the target's bar (#2459), charged or not: Signet
   * of Rage's "+5...10 holy damage for each adrenaline skill that foe
   * has".
   */
  | { readonly kind: "adrenaline-skills"; readonly on: "target" }
  /**
   * Foes the landing attack hit (#2438), its primary and any it cleaved,
   * a blocked or missed one not counted; 0 outside an attack: Farmer's
   * Scythe's "if you hit more than one foe".
   */
  | { readonly kind: "targets" }
  /**
   * The caster's Overcast, whole points of Energy, as the effect resolves
   * (#2504): Second Wind's "for each point of Energy restricted by
   * Overcast".
   */
  | { readonly kind: "overcast" }
  /**
   * The caster's own skills an earlier `disable-own-skills` of this same
   * use disabled, or kept disabled longer, its `skill-disabled` events
   * (#2504): Expunge Enchantments' "for each skill disabled in this way".
   */
  | { readonly kind: "own-skills-disabled" };

/**
 * "+`amount` for each" (#1760): the effect's own amount plus `amount`
 * for each of what `count` counts, the total capped at `max` when set.
 * One packet, one heal or one gain, never one a count.
 */
export interface PerCount {
  readonly count: CountRule;
  readonly amount: Magnitude;
  readonly max: Magnitude | undefined;
}

/** Healing, or Health gain, as GW1 tells them apart (#3999). */
export type HealReceived = "heal" | "gain";

export interface HealEffect {
  readonly kind: "heal";
  readonly amount: Magnitude;
  /**
   * How the GW1 text gives it (#3999): "is healed for" is `heal`, which
   * the healed one's healing modifiers (Deep Wound, Mark of Death, Life
   * Attunement…) scale; "gains N Health" is `gain`, which they do not.
   */
  readonly received: HealReceived;
  /**
   * `caster`: the caster is healed, as Drain Enchantment's "you gain N
   * Health" (#521). `companion`: the caster's living pet, Companionship's
   * (#1865); `owner`: the living owner of the caster, a pet, as Predatory
   * Bond's "successful attacks by your animal companion heal you". Neither
   * there: nobody. Absent: the target.
   */
  readonly recipient?: "caster" | "companion" | "owner";
  /** More for each of a count, in the same heal (#1760): Dwayna's Kiss's. */
  readonly per?: PerCount;
  /**
   * Plus the caster's Divine Favor bonus for this skill (#2311), as Healing
   * Burst's party "gains Health equal to this spell's Divine Favor bonus":
   * 0 at Divine Favor 0, and for a skill Divine Favor does not touch.
   */
  readonly divineFavorBonus?: true;
  /**
   * More for each living ally of the caster within `radius` of it, the
   * caster included, as Leader's Comfort's "+18 Health for each ally
   * within earshot (maximum 140 Health)" (#923): the whole heal, base and
   * per ally, is capped at `max` before healing modifiers.
   */
  readonly perAlly?: PerAllyHeal;
  /**
   * The amount is per status of this category an earlier `remove-status`
   * of this skill took off the heal's target, as Restore Condition's
   * "healed 10...58...70 Health for each condition removed" (#987). None
   * removed: no heal.
   */
  readonly perRemoved?: StatusCategory;
  /**
   * With `perRemoved`, only statuses of this id count, as Extinguish's
   * "Party members relieved of Burning are healed for 10...100 Health"
   * (#2453).
   */
  readonly perRemovedStatusId?: StatusId;
  /**
   * The amount is per spirit an earlier `destroy-allied-spirits` of this
   * skill destroyed (#1309), as Feast of Souls' "for each spirit destroyed
   * in this way". None destroyed: no heal.
   */
  readonly perDestroyedSpirit?: true;
  /**
   * The amount is per point of energy the target lost to an earlier
   * `energy-loss` of this skill, as Ether Feast's "You are healed 20...65
   * for each point of Energy lost" (#1627), `DamageEffect.perEnergyLost`'s
   * twin. None lost: no heal.
   */
  readonly perEnergyLost?: true;
  /**
   * The amount is per point of the base energy cost of the skill the
   * trigger answers, rounded half up (#1614): Aura of Restoration's
   * "healed for 200...400% of the Energy cost each time you cast a spell".
   * No energy cost, or no such skill: no heal.
   */
  readonly perUsedSkillEnergy?: true;
  /**
   * Only a recipient under this share of its effective maximum Health is
   * healed (#1951): Mist Form's "allies under 80% Health". Absent: any.
   */
  readonly onlyBelowHealthFraction?: number;
  /**
   * The amount is a percentage of the caster's current Health as the heal
   * lands, at most `max` (#2207): Imbue Health's "healed for 5...50% of
   * your current Health (maximum 300 Health)". Rounded down.
   */
  readonly ofCasterHealth?: { readonly max: number };
}

/** Leader's Comfort's heal per ally in earshot (#923). */
export interface PerAllyHeal {
  readonly amount: Magnitude;
  readonly radius: number;
  readonly max: number;
}

/**
 * Energy gained by the effect's caster or, with `toTarget`, by its target.
 * A count of what the caster did or controls only reads as its own gain:
 * the two do not mix.
 */
export type EnergyGainEffect = EnergyGainToCaster | EnergyGainToTarget;

export interface EnergyGainToCaster {
  readonly kind: "energy-gain";
  readonly amount: Magnitude;
  /**
   * Per point of energy the target lost to an earlier `energy-loss`, as
   * Energy Tap's "2 Energy for each point of Energy target foe lost"
   * (#793). None lost: no gain. Inside a `splash`, the energy its centre
   * lost (#920).
   */
  readonly perEnergyLost?: true;
  /**
   * Once for each target the skill hit, rather than once a use, as
   * Zealous Sweep's "for each foe you hit, you gain 3 Energy" (#977).
   */
  readonly perTarget?: true;
  /**
   * Once for each of the caster's living spirits and minions within
   * `radius` of it, at most `max` in all (#1316): Signet of Creation's
   * "4 Energy for every summoned creature you control within earshot
   * (maximum 3...12 Energy)". A pet is charmed, not summoned, and does
   * not count. None: no gain.
   */
  readonly perOwnCreatureWithin?: { readonly radius: number; readonly max: Magnitude };
  /**
   * The energy the gain never takes its recipient above (#1359): Warrior's
   * Endurance's "cannot raise your Energy above 10...25". A recipient
   * already above gains nothing and loses nothing. Absent: its maximum.
   */
  readonly upTo?: Magnitude;
  /**
   * Per point of the base energy cost of the skill the trigger answers,
   * rounded half up (#1614): Fire Attunement's "30% of the base Energy
   * cost of the skill". No energy cost, or no such skill: no gain.
   */
  readonly perUsedSkillEnergy?: true;
  /** More for each of a count, in the same gain (#1760): Channeling's. */
  readonly per?: PerCount;
  /**
   * `owner`: the living owner of the caster, a pet, gains it, as
   * Scavenger Strike's "you gain 3...15 Energy" (#1957). No owner: nobody.
   */
  readonly recipient?: "owner";
  /**
   * Per status of this category any earlier `remove-status` of this use
   * took off anyone, a splash's included (#1954): Hex Eater Signet's "1...4
   * Energy for each hex removed this way". None removed: no gain.
   */
  readonly perRemoved?: StatusCategory;
  readonly toTarget?: never;
}

export interface EnergyGainToTarget extends Omit<
  EnergyGainToCaster,
  "perEnergyLost" | "perOwnCreatureWithin" | "perRemoved" | "recipient" | "toTarget"
> {
  /**
   * The effect's target gains it, not its caster (#1485): in a status
   * trigger aimed at the bearer, the bearer. Energizing Finale's "that
   * ally gains 1...2 Energy".
   */
  readonly toTarget: true;
  readonly perEnergyLost?: never;
  readonly perOwnCreatureWithin?: never;
  readonly perRemoved?: never;
  readonly recipient?: never;
}

/**
 * The effect's target regains all its Energy (#2472), up to the maximum
 * overcast leaves it: Aneurysm's "target foe regains all Energy". The
 * gain is an `energy-gain` event, as any other, so an `energy-gained`
 * count reads it; a target already full, or dead, gains none.
 */
export interface EnergyRefillEffect {
  readonly kind: "energy-refill";
  readonly on: "target";
}

/**
 * The caster gains `strikes` strikes of adrenaline in every adrenaline
 * skill that is not recharging, each capped at its cost, as a hit's
 * strike (#977); whole strikes at the caster's rank, as Thrill of
 * Victory's "1...2" (#2143). `perTarget`: once for each target the skill hit, as
 * Zealous Sweep's "1 strike of adrenaline for each foe you hit".
 * `perOwnMeleeAttackSkill` (#1978): once for each melee attack skill on
 * the caster's bar, at most `max` times: Defensive Stance's "1 strike of
 * adrenaline for each melee attack skill on your bar (maximum 3)".
 * `recipient: "owner"`: the caster's living owner, a pet's, gains them
 * instead, as Ferocious Strike's (#1957); no owner, nobody. `"target"`:
 * the effect's target gains them (#2259), at the caster's rank, as Mark
 * of Fury's "allies hitting target foe gain 0...2 strikes"; a dead one,
 * nobody. `per`: more strikes for each of a count (#2222), "Make Your
 * Time!"'s "2 strikes of adrenaline for each party member within earshot
 * (maximum 1...8)". `units` instead of `strikes` (#2302): raw points, 25 to
 * a strike, as Balthazar's Spirit's "gains 2...5 adrenaline".
 */
export type AdrenalineGainEffect = {
  readonly kind: "adrenaline-gain";
  readonly perTarget?: true;
  readonly perOwnMeleeAttackSkill?: { readonly max: number };
  readonly per?: PerCount;
  readonly recipient?: "owner" | "target";
} & (
  | { readonly strikes: Magnitude; readonly units?: never }
  | { readonly units: Magnitude; readonly strikes?: never }
);

/**
 * The effect's target, or with `on: "caster"` its caster (#2260), loses
 * up to `amount` energy (never below 0). `per`: more for each of a count,
 * as Purge Signet's "you lose 10 Energy for each hex and condition
 * removed".
 */
export interface EnergyLossEffect {
  readonly kind: "energy-loss";
  readonly amount: Magnitude;
  readonly on?: "caster";
  readonly per?: PerCount;
}

/**
 * The target loses up to `amount` energy and the caster gains exactly
 * what it lost (#1455), GW1's energy stealing: Avatar of Lyssa's. A foe
 * with none gives nothing.
 */
export interface EnergyStealEffect {
  readonly kind: "energy-steal";
  readonly amount: Magnitude;
}

/**
 * Steal up to `amount` health from the target (#935), GW1's life
 * stealing: not damage, so no armor, no adrenaline and nothing that
 * reacts to damage sees it. The caster gains what the target lost.
 */
export interface LifeStealEffect {
  readonly kind: "life-steal";
  readonly amount: Magnitude;
}

/**
 * The caster gains up to `amount` Health from the corpse its skill
 * exploited (#466), as Soul Feast's "steal 50...234...280 Health": life
 * stealing's gain without a living target. Not a heal: no healing
 * modifier, capped at effective maximum health.
 */
export interface StealFromCorpseEffect {
  readonly kind: "steal-from-corpse";
  readonly amount: Magnitude;
}

/** Health sacrificed by the *caster*, as a percentage of their maximum. */
export interface SacrificeHealthEffect {
  readonly kind: "sacrifice-health";
  readonly percentOfMax: number;
}

/**
 * The *caster* loses `amount` health for each status of this profession
 * an earlier `remove-status` of this use took off the target (#944), as
 * Rend Enchantments' "for each Monk enchantment removed, you lose
 * 55...31...25 Health". Not damage: never mitigated, and it can kill, as
 * a sacrifice. `perRemovedOfProfession` `undefined`: `amount` once,
 * flat (#1550), as Wanderlust's spirit's "loses 70...50 Health".
 */
export type LoseHealthEffect = LoseHealthByCaster | LoseHealthByTarget;

export interface LoseHealthByCaster {
  readonly kind: "lose-health";
  readonly amount: Magnitude;
  readonly perRemovedOfProfession: ProfessionId | undefined;
  readonly recipient?: never;
}

/**
 * The effect's target loses `amount` health, not the caster (#1648), as
 * Enfeebling Touch's "target foe loses 5...53...65 Health". Not damage:
 * no armor, no damage modifiers and nothing that answers damage; only
 * invulnerability stops it, and it can kill.
 */
export interface LoseHealthByTarget {
  readonly kind: "lose-health";
  readonly amount: Magnitude;
  readonly recipient: "target";
  readonly perRemovedOfProfession?: never;
  /** More for each of a count (#1984): Ether Prodigy's 2 per point of Energy. */
  readonly per?: PerCount;
}

/**
 * The effect's target loses all of its Health above `keep` (#1951), as
 * Shadow Form's end: "lose all but 5...50 Health". Health loss, not
 * damage, as `LoseHealthByTarget`'s. At or below `keep`, or dead: nothing.
 */
export interface LoseHealthToEffect {
  readonly kind: "lose-health-to";
  readonly keep: Magnitude;
}

/**
 * Move up to `count` conditions, newest first, each with the time it had
 * left, `from` the caster onto the target (#944), as Plague Touch's, or
 * from the target onto the caster (#1511), as Draw Conditions'. Each
 * lands as any condition the giver put on: the longer duration wins,
 * with `durationMultiplier` times the time it had left (#1540), at the
 * caster's rank (#5315): Plague Signet's "with 100...200% of their
 * remaining durations" over Curses, Plague Touch's 1.
 * `healPerCondition`: the caster is healed that much per condition moved.
 * `count` scales with the caster's rank (#2259), as Plague Sending's
 * "1...3"; `{ flat: Infinity }` moves them all. A giver who is the taker,
 * as Martyr's caster among its party (#1954), keeps its own as they are.
 * `foesWithin` gathers instead (#2311): every condition of each living foe
 * of the caster within that radius of the target, the target aside, moves
 * onto the target, `count` of each, as Hypochondria's.
 */
export interface TransferConditionsEffect {
  readonly kind: "transfer-conditions";
  readonly from: "caster" | "target" | { readonly foesWithin: number };
  readonly count: Magnitude;
  readonly durationMultiplier: StatusStat;
  readonly healPerCondition?: Magnitude;
  /**
   * Only `from: "caster"` (#2259): each living foe of the caster within
   * this radius of the target, the target aside, gets a copy of each
   * moved condition with the same time, landing as the caster's (the
   * longer duration wins): Plague Sending's "to target foe and all
   * adjacent foes".
   */
  readonly copyToFoesWithin?: number;
}

/**
 * Move up to `count` of the caster's conditions, newest first, onto every
 * living foe within `radius` of the caster (#2503), as Grenth's Fingers'
 * "transfer 1...2 conditions to all nearby foes": each foe gets a copy
 * with the time it had left, landing as the caster's (the longer
 * duration wins), and the caster loses each once. It needs no target, so
 * an `ends` trigger may hold it. With no foe in reach nothing moves.
 */
export interface TransferConditionsToAreaEffect {
  readonly kind: "transfer-conditions-to-area";
  readonly count: Magnitude;
  readonly radius: number;
}

/**
 * Copy every condition on the target, with the time it has left, onto
 * each foe of the caster within `radius` of the target (#1501), as
 * Epidemic's. The target keeps its own and gets no copy. Each copy lands
 * as a condition the caster put on: the longer duration wins.
 */
export interface SpreadConditionsEffect {
  readonly kind: "spread-conditions";
  readonly radius: number;
  /**
   * Each copy lands with this many percent more time than the target's
   * has left, at most `maxSeconds` (#1954): Extend Conditions' "durations
   * ... increased by 5...100% (maximum 30 seconds)". Absent: the same time.
   */
  readonly extendPercent?: Magnitude;
  readonly maxSeconds?: number;
}

/**
 * The caster gives the target some of its own health (#936), as Infuse
 * Health's "lose half your current health; target other ally is healed
 * for 100...129% of the amount you lost". The loss is
 * `floor(fractionOfCurrent × health)`, a sacrifice, not damage, so it can
 * never kill; the heal is `healPercent` of it, through the heal path.
 */
export interface GiveHealthEffect {
  readonly kind: "give-health";
  readonly fractionOfCurrent: number;
  readonly healPercent: Magnitude;
}

/**
 * The caster and the target even out their Health (#2321), Grenth's
 * Balance's: the one with more loses half the difference, rounded down,
 * and the other gains exactly what it lost, never over its effective
 * maximum. A gain is not a heal and a loss is not damage; a foe that
 * cannot lose Health gives nothing.
 */
export interface BalanceHealthEffect {
  readonly kind: "balance-health";
}

/**
 * Apply a condition/hex/enchantment to the effect's target, or to the
 * caster whatever it targeted (`on: "caster"`, #1930), as Shadow Walk's
 * stance while it Shadow Steps to a foe.
 */
export interface ApplyStatusEffect {
  readonly kind: "apply-status";
  readonly statusId: StatusId;
  readonly durationSeconds: Magnitude;
  readonly on?: "caster";
  /**
   * Lands only if an earlier `remove-status` took a status of this
   * profession off the bearer, with one `stacks` for each (#2189):
   * Convert Hexes' "+10 armor for each Necromancer hex that was removed".
   * A recast sets the count anew. Absent: one stack, always.
   */
  readonly stacksPerRemovedOfProfession?: ProfessionId;
  /**
   * One `stacks` for each of what it counts as it lands (#2438), set anew
   * on a recast: Mantra of Signets' "+3 armor for each signet you have
   * equipped". Unlike `stacksPerRemovedOfProfession`, a count of none
   * still lands the status, at 0 stacks.
   */
  readonly stacksPer?: CountRule;
  /**
   * Seconds more for each of a count (#1955): "Lead the Way!"'s "1...5
   * seconds for each ally in earshot (maximum 30 seconds)".
   */
  readonly per?: PerCount;
}

/**
 * Apply one of `choices` to the effect's target (#2180), picked with the
 * match's rng, each as likely: Desperation Blow's "one of the following
 * conditions". Each lands as an `apply-status` of it would.
 */
export interface ApplyRandomStatusEffect {
  readonly kind: "apply-random-status";
  readonly choices: readonly {
    readonly statusId: StatusId;
    readonly durationSeconds: Magnitude;
  }[];
}

/**
 * Maintain an enchantment on the target (#837): it lasts until something
 * ends it, and costs its caster an energy pip while it does. `on` is who
 * wears it: the target, or the caster whatever it targeted (#1826), as
 * Aura of Displacement's caster does while it Shadow Steps to a foe.
 */
export interface MaintainStatusEffect {
  readonly kind: "maintain-status";
  readonly statusId: StatusId;
  readonly on: "target" | "caster";
}

/** Remove up to `count` statuses of a category from the target. */
export interface RemoveStatusEffect {
  readonly kind: "remove-status";
  readonly category: StatusCategory;
  /**
   * Statuses of this category go too, newest first among both, out of the
   * one `count` (#2291): Peace and Harmony's "loses 0...4 conditions and
   * hexes". Absent: `category` alone.
   */
  readonly orCategory?: StatusCategory;
  /**
   * How many, newest first; `"all"` as Restore Condition's "remove all
   * conditions"; a `Magnitude` as Divert Hexes' "remove up to 1...3 hexes"
   * (#1954). Ignored when `perRemoved` or `perCount` is set.
   */
  readonly count: number | "all" | Magnitude;
  /**
   * Only statuses of this profession (`StatusDefinition.profession`), as
   * "lose 1 Dervish enchantment" (#845). Absent: any.
   */
  readonly profession?: ProfessionId;
  /**
   * Only this status, which must be of `category` (#1549): "Charge!"'s
   * "lose the Crippled condition". Absent: any of the category.
   */
  readonly statusId?: StatusId;
  /**
   * `caster`: from the caster, once per use however many targets, as
   * `heal`'s `recipient` (#845). Absent: the target.
   */
  readonly from?: "caster";
  /**
   * The count is per living spirit, any team's, within this radius of the
   * target (#1064), as Mend Body and Soul's "loses one condition for each
   * Spirit within earshot". Absent: `count` as it is.
   */
  readonly perSpiritNear?: number;
  /**
   * The count is the number of statuses of `category` an earlier
   * `remove-status` of this use took off the same bearer, capped at
   * `max`, as Contemplation of Purity's "for each one lost, ... lose one
   * hex (maximum 1...7...8)" (#1205). Absent: `count` as it is.
   */
  readonly perRemoved?: { readonly category: StatusCategory; readonly max: Magnitude };
  /**
   * The count is what this counts, read before this removal (#2247), as
   * Signet of Twilight's "for each hex on target foe, that foe loses one
   * enchantment". At most one of `perSpiritNear`, `perRemoved` and
   * `perCount`. Absent: `count` as it is.
   */
  readonly perCount?: CountRule;
  /**
   * Only the status the newest earlier `status-removed` of `category` in
   * this use took off, whoever bore it (#1954): Mirror of Disenchantment's
   * "also lose that same enchantment". None removed: nothing.
   */
  readonly sameAsRemoved?: true;
}

/**
 * This use's recharge is `fraction` shorter, as Signet of Pious Light's
 * "recharges 75% faster" (#845), or `seconds` shorter, `per` what it
 * counts, never below 0 s (#2320): "None Shall Pass!"'s "recharges 1...8
 * seconds faster for each foe knocked down (maximum 25)". Acts on the
 * caster, once.
 */
export type RechargeFasterEffect =
  | { readonly kind: "recharge-faster"; readonly fraction: number }
  | { readonly kind: "recharge-faster"; readonly seconds: Magnitude; readonly per: PerCount };

/**
 * This skill recharges at once (#1914), as Needling Shot's "if it hits a
 * foe below 50% Health, it recharges instantly", inside an `if`. Unlike
 * `recharge-faster` it lands with a shot, its recharge already running,
 * and ends it there. Acts on the caster, once.
 */
export interface RechargeResetEffect {
  readonly kind: "recharge-reset";
  /**
   * `used-skill`: the skill the trigger answers recharges instead, by its
   * key (#2132), as Persistence of Memory's "whenever a spell you cast is
   * interrupted, that spell is instantly recharged". No such skill: none.
   * Absent: this skill.
   */
  readonly of?: "used-skill";
}

/**
 * Interrupt the target's in-progress cast (brief §14). Only lands if the
 * target is actually casting — a mistimed interrupt is wasted, which is
 * the entire skill-expression point of the mechanic.
 */
export interface InterruptEffect {
  readonly kind: "interrupt";
  /**
   * None: an action, a skill being used or a plain swing under way
   * (#1709), as GW1 interrupts "all attacks". `skill`: a skill being
   * used, never a plain swing, as Cry of Frustration's "if target foe is
   * using a skill". `spell`: only a spell (`isSpell`) is interrupted, as
   * Concussion Shot's "while target foe is casting a spell" (#1008); a
   * chant is not one. `spell-or-chant`: a spell or a chant, as Power
   * Spike's "If target foe is casting a Spell or Chant" (#521). Anything
   * else is left alone, as if the target were not casting.
   */
  readonly only?: "skill" | "spell" | "spell-or-chant";
}

/**
 * Knock the target down (#468): for `durationSeconds` it cannot move,
 * attack or use skills, and whatever it was doing ends. Not an
 * interrupt, and not a status: `Combatant.knockdownRemaining`. With
 * `on: "caster"`, the caster falls instead (#2180), whatever it
 * targeted: Desperation Blow's "after making a Desperation Blow, you are
 * knocked down".
 */
export interface KnockdownEffect {
  readonly kind: "knockdown";
  readonly durationSeconds: number;
  readonly on?: "caster";
}

/**
 * Shadow Step (#988): the caster moves to the effect's target, as Death's
 * Charge's "Shadow Step to target foe" (`"target"`), or away from what it
 * has selected (#1326), as Heart of Shadow's "Shadow Step to a nearby
 * location directly away from your target" (`"away-from-selection"`), or
 * trades places with it (#1930), as Swap's "you and target summoned
 * creature Shadow Step to each other's locations" (`"swap"`), or to the
 * corpse this use exploited (#2268), as Consume Corpse's "teleport to that
 * corpse" (`"corpse"`; none exploited, no step). The effect
 * layer only reports it (`shadow-stepped`, `shadow-stepped-away`,
 * `shadow-swapped`); the simulation places the bodies.
 */
export interface ShadowStepEffect {
  readonly kind: "shadow-step";
  readonly to: "target" | "away-from-selection" | "swap" | "corpse";
}

/**
 * Bring a dead target back to life (#812, #474), as Restore Life's
 * "returned to life with 20...56...65% health and 42...80...90% energy".
 * A living target is left alone, and so is everything below: no health
 * lost, no teleport.
 */
export interface ResurrectEffect {
  readonly kind: "resurrect";
  readonly health: ResurrectHealth;
  /** A share of the target's maximum energy. */
  readonly energyPercent: Magnitude;
  /**
   * Both percentages are per party member within this radius of the
   * caster: the caster and its living team-mates, creatures aside, each
   * share capped at 100 (Signet of Return's "for each party member within
   * earshot"). `undefined`: once.
   */
  readonly perPartyMemberWithin: number | undefined;
  /**
   * Where it stands up: where it lies, or beside the caster (Rebirth's
   * "teleported to your current location").
   */
  readonly at: "corpse" | "caster";
}

/**
 * Bring back every dead allied companion within `radius` of the caster
 * (#1108), anyone's, in participant order, with `healthPercent` of its
 * maximum and no energy: Revive Animal. Acts on the caster, once; with
 * none there it does nothing, paid for.
 */
export interface ResurrectCompanionsEffect {
  readonly kind: "resurrect-companions";
  /** Centre to centre, world units. Walls do not block it. */
  readonly radius: number;
  readonly healthPercent: Magnitude;
}

/** How much health a resurrection returns (#474). */
export type ResurrectHealth =
  /** A share of the target's maximum: Restore Life's 56%. */
  | { readonly kind: "percent"; readonly percent: Magnitude }
  /**
   * The caster first loses `casterLosesFractionOfCurrent` of its current
   * health, floored, as Infuse Health's loss (never kills, not damage);
   * the target gets the caster's health after it, at most its own
   * maximum: Flesh of My Flesh's "lose half your Health ... with your
   * current Health".
   */
  | { readonly kind: "caster-current"; readonly casterLosesFractionOfCurrent: number };

/**
 * The caster's energy drops to 0 (#474): Rebirth's "consumes all your
 * remaining energy". Acts on the caster, once.
 */
export interface DrainOwnEnergyEffect {
  readonly kind: "drain-own-energy";
}

/**
 * The target suffers `amount` overcast (#1580), through `addOvercast`:
 * Exhausting Assault's "target foe suffers 10 Overcast". Its energy
 * ceiling drops; any energy above the new ceiling is lost.
 */
export interface OvercastEffect {
  readonly kind: "overcast";
  readonly amount: Magnitude;
}

/**
 * The caster gains a status, with itself as source (#1367): Ice Spear's
 * "you gain +1...4 Health regeneration for 5 seconds". Acts on the caster,
 * once however many targets the skill reached, as GW1's "you gain" does.
 */
export interface CasterGainsStatusEffect {
  readonly kind: "caster-gains-status";
  readonly statusId: StatusId;
  readonly durationSeconds: number;
}

/**
 * The caster's living pet gains a status, with the caster as source
 * (#1865): Run as One's "you and your pet run 25% faster". Once however
 * many targets; no pet, or a dead one: nothing, and nothing refused.
 */
export interface CompanionGainsStatusEffect {
  readonly kind: "companion-gains-status";
  readonly statusId: StatusId;
  /** At the caster's ranks (#2317): Feral Aggression's 5...20 seconds. */
  readonly durationSeconds: Magnitude;
}

/**
 * The caster's living pet moves beside the effect's target at once and
 * attacks it (#1966): Strike as One's "your animal companion instantly
 * moves to your target". Once however many targets; no pet, a dead one
 * or a dead target: nothing. A pet at heel moves and does not attack.
 */
export interface CompanionStepsToTargetEffect {
  readonly kind: "companion-steps-to-target";
}

/**
 * Apply `effects` to every foe of the caster within `radius` of the
 * effect's target, the target itself excluded (#885), as Death Blossom's
 * "all adjacent foes take 20...40 damage". Not a blow: no block, no crit
 * and no chain mark on a foe it reaches. `foe-creatures` reaches only the
 * foes' summoned creatures, never a player nor a pet (#1309, #1528):
 * Consume Soul's "all hostile summoned creatures in earshot of that foe".
 * `allies` reaches the
 * caster's side instead, the caster included (#1316): Spirit's Gift's "all
 * allies near that creature"; `non-spirit-allies` leaves out its spirits
 * (#1951), Mist Form's "non-spirit allies". `party` reaches the caster's side's players,
 * never a creature (#1434): Protective Was Kaolai's "all party members",
 * at a radius of `Infinity`, as `PartyArea` reaches them. `own-spirits`
 * reaches the caster's own living spirits (#1777), and is the one measured
 * from the caster, not the target: GW1's "your spirits within earshot" is
 * earshot of you, even when the skill strikes a foe (Spirit Boon Strike).
 * `allied-minions` reaches every living minion on the caster's side,
 * anyone's, measured from the caster as `own-minions` (#1986): Blood of
 * the Master's "all animated undead allies". `foe-minions` reaches every
 * living minion not on the caster's side, a masterless one too (#2092):
 * Verata's Aura's "foe minions in the area".
 * `around: "caster"` centres it on the caster instead, whatever it
 * targeted (#1826): Return's "all adjacent foes", cast on an ally.
 */
export interface SplashEffect {
  readonly kind: "splash";
  readonly hits:
    | "foes"
    | "foe-creatures"
    | "foe-minions"
    | "allies"
    | "non-spirit-allies"
    | "party"
    | "own-spirits"
    | "own-minions"
    | "allied-minions";
  readonly radius: number;
  readonly around?: "caster";
  /**
   * At most this many, the nearest to the centre first, a tie by id
   * (#1316): Explosive Growth's "up to 5 foes", or by attribute, as Hex
   * Eater Signet's "up to 2...5 adjacent allies" (#1954). `undefined`:
   * all of them.
   */
  readonly maxTargets: number | Magnitude | undefined;
  /**
   * Only those bearing a status of this category, picked before
   * `maxTargets` (#1954): Hex Eater Signet's allies "each lose one hex"
   * spend no slot on one with none. Absent: anyone.
   */
  readonly onlyBearing?: StatusCategory;
  /**
   * Only those using a skill of this type as it lands, picked before
   * `maxTargets` (#2282): Glimmering Mark's "foes using attack skills are
   * Blinded". Absent: anyone.
   */
  readonly onlyUsing?: SkillType;
  /**
   * Only those for whom this holds as the splash lands, picked before
   * `maxTargets` (#2288): Gust's "foes struck by Gust while attacking or
   * moving are knocked down". Absent: anyone.
   */
  readonly onlyIf?: StateCondition;
  /**
   * The target is reached too, as one of them (#2282): Glimmering Mark's
   * "target foe and all foes adjacent". Absent: the target is not.
   */
  readonly includesCentre?: true;
  /**
   * Picks only the dead (#2446), as Light of Dwayna's "resurrect all dead
   * party members in the area". Absent: only the living.
   */
  readonly dead?: true;
  /**
   * Round the caster as well as the centre, a character near both
   * reached once (#2288): Gust's "all foes adjacent to you and your
   * target". Absent: round the centre alone.
   */
  readonly alsoAround?: "caster";
  /**
   * Each character is reached once a use, however many victims of the
   * attack it stands beside (#5828): Pious Assault's "adjacent foes take
   * 15...40 damage". Absent: once for each victim.
   */
  readonly once?: true;
  readonly effects: readonly UnconditionalEffect[];
}

/**
 * The skill's target is put beside the caster (#1777): Draw Spirit's
 * "teleport target allied spirit to your location". A spirit never walks,
 * so it stays there; it keeps its owner and its timer.
 */
export interface PullToCasterEffect {
  readonly kind: "pull-to-caster";
}

/**
 * The skill's target, a living allied spirit, is destroyed (#1309):
 * Rupture Soul's "target allied spirit is destroyed". It leaves as an
 * expired spirit does: no corpse, no killer and no morale. Acts once, on
 * the primary target, after the effects listed before it.
 */
export interface DestroyTargetSpiritEffect {
  readonly kind: "destroy-target-spirit";
}

/**
 * The living spirit nearest the caster within earshot, any team's, loses
 * `health` Health, or what it has; the target is healed `healPerPoint` for
 * each point it lost (#1947): Spirit Transfer's. The spirit can die of it.
 * Acts once, on the primary target. None in earshot: the simulation
 * refuses the cast before it starts.
 */
export interface DrainNearestSpiritEffect {
  readonly kind: "drain-nearest-spirit";
  readonly health: Magnitude;
  readonly healPerPoint: number;
}

/**
 * The living spirit nearest the caster within `RANGE_SPELL`, any team's,
 * loses all its Energy, and the caster gains `percent` % of it, rounded
 * (#2504): Spirit Siphon's "the spirit closest to you loses all Energy.
 * You gain 30...60% of that Energy". Acts once. None in range: nothing,
 * the cast still paid for.
 */
export interface DrainNearestSpiritEnergyEffect {
  readonly kind: "drain-nearest-spirit-energy";
  readonly percent: Magnitude;
}

/**
 * The skill's target, a living allied minion, is destroyed (#1836), as
 * `destroy-target-spirit` a spirit: Putrid Flesh's and Feast for the
 * Dead's "it is destroyed". No killer and no morale, but what its death
 * leaves, a corpse or its replacement, it still leaves.
 */
export interface DestroyTargetMinionEffect {
  readonly kind: "destroy-target-minion";
}

/**
 * A minion's blow gives its owner the Health it took (#1836): Vampiric
 * Horror's "you gain the same amount of Health". Not a heal, so nothing
 * that changes heals changes it, and not a steal. A dead or gone owner
 * gains nothing.
 */
export interface OwnerGainsDamageDealtEffect {
  readonly kind: "owner-gains-damage-dealt";
}

/**
 * Every living allied spirit within `radius` of the caster is destroyed,
 * as `destroy-target-spirit` (#1309): Feast of Souls' "destroy all nearby
 * allies' spirits". A heal after it with `perDestroyedSpirit` counts them.
 * Acts on the caster, once.
 */
export interface DestroyAlliedSpiritsEffect {
  readonly kind: "destroy-allied-spirits";
  readonly radius: number;
}

/**
 * Every living spirit the caster created dies, at any distance (#2502):
 * Reclaim Essence's "all of your spirits die". An ally's are left alone.
 * An `if` after it on `spirit-destroyed` holds if one did. Acts on the
 * caster, once.
 */
export interface DestroyOwnSpiritsEffect {
  readonly kind: "destroy-own-spirits";
}

/**
 * Every other skill of the caster of this type recharges at once (#885),
 * as Moebius Strike's "all your other attack skills are recharged". Acts
 * on the caster, once. `all` (#1762), from a status's trigger, recharges
 * every skill on the bar, the status's own included: Assassin's Promise.
 * `signet` (#2275), every other signet: Keystone Signet's. `stance`
 * (#2320), every stance: "On Your Knees!"'s. A `type`, with a
 * `profession` only of it (#2502): Anguished Was Lingwah's "all your
 * Ritualist hexes are recharged", Reclaim Essence's binding rituals. A
 * dead caster recharges nothing.
 */
export interface RechargeOthersEffect {
  readonly kind: "recharge-others";
  readonly which:
    | "attack"
    | "signet"
    | "stance"
    | "all"
    | { readonly type: SkillType; readonly profession?: ProfessionId };
}

/**
 * The target loses all its adrenaline (#2320), every pool, as a skill's
 * `losesAllAdrenaline` empties them: Burst of Aggression's "when this
 * stance ends, you lose all adrenaline", from an `ends` trigger.
 */
export interface AdrenalineLossEffect {
  readonly kind: "adrenaline-loss";
}

/**
 * Disable the skill this resolution interrupted on the target (#914): it
 * cannot be used for `seconds`, running alongside its recharge, as
 * Distracting Shot's "that skill is disabled for an additional 20
 * seconds". With `interrupted-and-attribute`, every skill on the
 * target's bar of the same attribute too, as Power Block's; a skill with
 * no attribute disables only itself. Nothing interrupted: nothing. With
 * `all`, every skill on the target's bar, nothing interrupted needed
 * (#474): Rebirth's "all of target's skills are disabled". With `elite`,
 * the elite skill on the target's bar (#1473), Signet of Humility's; no
 * elite: nothing. With `random-spell`, one spell on the target's bar,
 * picked with the match's rng (#1928), Arcane Thievery's; no spell: nothing.
 * With `centre-interrupted`, only inside a `splash` (#2165), the skill
 * interrupted on the splash's centre, on each foe whose bar holds it,
 * Complicate's "disabled for target foe and all foes in the area"; nothing
 * interrupted, or a foe without it: nothing. `perOwnSignet` multiplies
 * `seconds` by the signets on the caster's bar, this one included (#2165),
 * as Signet of Distraction's "for each signet you have equipped".
 * With `attacks`, every attack skill on the target's bar (#2180),
 * Disarm's "all of that foe's attack skills are disabled".
 */
export interface DisableSkillEffect {
  readonly kind: "disable-skill";
  readonly which:
    | "interrupted"
    | "interrupted-and-attribute"
    | "all"
    | "elite"
    | "random-spell"
    | "centre-interrupted"
    | "attacks";
  readonly seconds: Magnitude;
  readonly perOwnSignet?: true;
}

/**
 * The slot of the skill resolving holds, for `seconds`, a copy of the
 * skill that put on what an earlier `remove-status` took off (#1928), as
 * Inspired Enchantment's "this skill is replaced by the enchantment you
 * removed"; then the original is back, and starts its recharge, as
 * Echo's (#469). Nothing removed, or removed but put on by no skill, by
 * another copier or by a skill not in the game: no copy.
 */
export interface CopyRemovedEffect {
  readonly kind: "copy-removed";
  readonly seconds: number;
}

/**
 * The slot of the skill resolving holds a copy of the skill an earlier
 * `disable-skill` of the same `which` disabled on the target, for as long
 * as it disabled it: with `random-spell`, the spell it picked (#1928),
 * Arcane Thievery's; with `interrupted`, the skill this skill interrupted
 * (#2290), Simple Thievery's. Nothing disabled, or a plain attack
 * interrupted: no copy.
 */
export interface CopyDisabledEffect {
  readonly kind: "copy-disabled";
  readonly which: "random-spell" | "interrupted";
}

/**
 * The slot of the skill resolving holds a copy of the first elite from
 * the left on the target's bar that is not a form, for `seconds` (#1965):
 * Arcane Mimicry's. None: no copy.
 */
export interface CopyEliteEffect {
  readonly kind: "copy-elite";
  /** At the caster's ranks (#2502): Symbols of Inspiration's 6...40. */
  readonly seconds: Magnitude;
}

/**
 * A skill takes `seconds` longer to recharge. Recharge, not a disable:
 * what ends a recharge ends it.
 *
 * `target-last-skill`: the skill its target just used (#949), as
 * Diversion's "the next time target foe uses a skill, that skill takes an
 * additional 47 seconds to recharge". No skill just used: nothing.
 *
 * `this-skill`: the skill resolving, this use only (#1519), as Word of
 * Censure's "takes 20 additional seconds to recharge". Acts on the caster,
 * once; whoever starts that recharge adds it (`resolveSkillEffects`).
 */
export interface LengthenRechargeEffect {
  readonly kind: "lengthen-recharge";
  readonly of: "target-last-skill" | "this-skill";
  readonly seconds: Magnitude;
  /**
   * `seconds` for each status of this category an earlier `remove-status`
   * of the use took off anyone (#2189), as Withdraw Hexes' "an additional
   * 2 seconds to recharge for each hex removed". `this-skill` only.
   * Absent: `seconds` once.
   */
  readonly perRemoved?: StatusCategory;
}

/**
 * Disable the caster's own bar skills of one kind for `seconds` (#1234),
 * running alongside their recharges as `disable-skill`'s do, as Shroud of
 * Silence's "all of your spells are disabled for 15 seconds". `spells`:
 * every spell (`isSpell`) on the bar. `attribute` (#1511): every skill
 * of `attributeId` on the bar but the one used, as Light of Deliverance
 * (PvP)'s "all your Smiting Prayers are disabled". `other-professions`
 * (#1473): every skill on the bar not of `profession`, the using skill's
 * own, a common skill included, but those of `exceptTypes`: Unnatural
 * Signet's "all your non-Mesmer skills except signets". `all` (#1570):
 * every skill on the bar, the one used included, as Blackout's "all of
 * your skills are disabled for 5 seconds". `others` (#2287): every skill
 * on the bar but the one used, as Psychic Distraction's "all of your other
 * skills are disabled for 8 seconds". `other-non-attacks` (#2504): every
 * skill on the bar but the one used and attack skills, as Expunge
 * Enchantments' "all of your other non-attack skills". `attacks` (#1914): every
 * attack skill on the bar but the one used, as Focused Shot's "your other
 * attack skills are disabled", but those of `exceptWeapon` (#2134), as
 * Wastrel's Collapse's "your non-dagger attack skills". `types` (#1930): every skill on the
 * bar of one of `types`, the one used included, as Shadow Walk's "your
 * enchantments and stances are disabled"; a status it keeps up runs on.
 * None on it: nothing. `seconds` scales
 * with the caster's rank, as Focused Shot's 8...5...4.
 */
export type DisableOwnSkillsEffect =
  | {
      readonly kind: "disable-own-skills";
      readonly which: "spells";
      readonly seconds: Magnitude;
    }
  | {
      readonly kind: "disable-own-skills";
      readonly which: "all";
      readonly seconds: Magnitude;
    }
  | {
      readonly kind: "disable-own-skills";
      readonly which: "others";
      readonly seconds: Magnitude;
    }
  | {
      readonly kind: "disable-own-skills";
      readonly which: "other-non-attacks";
      readonly seconds: Magnitude;
    }
  | {
      readonly kind: "disable-own-skills";
      readonly which: "attacks";
      readonly exceptWeapon: AttackWeaponClass | undefined;
      readonly seconds: Magnitude;
    }
  | {
      readonly kind: "disable-own-skills";
      readonly which: "attribute";
      readonly attributeId: string;
      readonly seconds: Magnitude;
    }
  | {
      readonly kind: "disable-own-skills";
      readonly which: "other-professions";
      readonly profession: ProfessionId;
      readonly exceptTypes: readonly SkillType[];
      readonly seconds: Magnitude;
    }
  | {
      readonly kind: "disable-own-skills";
      readonly which: "types";
      readonly types: readonly SkillType[];
      readonly seconds: Magnitude;
    };

/**
 * Leave the caster's chain mark of `role` on the target (#1234), as a
 * chain attack's hit does (`chain.ts`), from a skill that is no attack:
 * Iron Palm's "counts as a lead attack", Mantis Touch's "counts as an
 * off-hand attack" (#1580).
 */
export interface ChainMarkEffect {
  readonly kind: "chain-mark";
  readonly role: "lead" | "off-hand";
}

/**
 * What a `summon` makes (#1052, ADR-0035): a body that is not a player,
 * with health, armor and a team, and no skill bar, attributes or energy.
 */
export interface CreatureTemplate {
  readonly kind: CreatureKind;
  /** How it is drawn (#1162): the glyph on its plate. */
  readonly look: CreatureLook;
  /** Shown in the target frame and the name label, as "Bone Minion". */
  readonly name: string;
  /** Scaled by the summoning skill's caster, as any other magnitude. */
  readonly maxHealth: Magnitude;
  /** Scaled by the summoner, as `maxHealth` (#467 child 3). */
  readonly armor: Magnitude;
  /** Its blows; `undefined`: it never swings (a spirit). */
  readonly attack: CreatureAttack | undefined;
  /** Seconds it lasts; omitted: until it is killed. */
  readonly durationSeconds?: Magnitude;
  /** What it does every few seconds it lives (#2477); omitted: nothing. */
  readonly pulse?: SpiritPulse;
  /** What it does each tick. */
  readonly behaviour: Behaviour;
  /** `undefined`: it projects nothing (every minion). Only a spirit has one. */
  readonly aura: Aura | undefined;
  /**
   * What its death leaves (#1046). `"vanish"`: it is gone at the end of
   * the step, as a spirit or minion is. `"lie"`: it stays a dead
   * participant where it fell, until something brings it back.
   */
  readonly onDeath: "vanish" | "lie";
  /**
   * Seconds its owner's whole bar is disabled when it dies, scaled by
   * the owner (GW1's pet, #1046); `undefined`: nothing happens to the owner.
   */
  readonly ownerDisableOnDeath: Magnitude | undefined;
  /** What its death does round it (#1550); `undefined`: nothing. */
  readonly deathBurst: DeathBurst | undefined;
  /** What another's death in its range does (#1886), a spirit's; `undefined`: nothing. */
  readonly onDeathInRange: DeathInRange | undefined;
  /**
   * Who stands up where it fell, its owner's, when it dies or is destroyed
   * (#1836): Shambling Horror's Jagged Horror. Not when its owner is dead
   * or gone; `undefined`: nobody.
   */
  readonly replacedBy: { readonly creature: CreatureTemplate; readonly count: number } | undefined;
  /**
   * The exploitable corpses its death leaves (#1836), read on its owner
   * at summoning, rounded: Flesh Golem's "1...4". It lies until the last
   * is exploited. `undefined`: none, as any creature (ADR-0035).
   */
  readonly leavesCorpses: Magnitude | undefined;
  /** A new one from the same skill and owner kills the old one first (#1836): Flesh Golem. */
  readonly onePerOwner: boolean;
}

/**
 * A spirit's heal on one ally (#2477), Preservation's "every 4 seconds,
 * this spirit heals one non-spirit ally in the area for 10...115 Health":
 * every `everySeconds` it lives, the living non-spirit ally within
 * `radius` with the lowest share of its Health, the lowest id among
 * equals, is healed for `heal`, at its owner's ranks. Nobody hurt: none.
 */
export interface SpiritPulse {
  readonly everySeconds: number;
  readonly heal: Magnitude;
  readonly radius: number;
}

/**
 * A spirit's last act (#1550), as Destruction's "when this spirit dies,
 * foes in the area take 1...10 damage for each second this spirit was
 * alive" or Life's heal: killed, destroyed or at the end of its lifespan,
 * every living non-spirit of `affects` within `radius` of it takes, or
 * is healed, `perSecondAlive` × its whole seconds alive, at most `max`.
 * Damage is typeless, from its owner. `"apply-status"`, Lacerate's
 * (#1956): every one of them strictly below `belowHealthFraction` of its
 * maximum gets `statusId` for `durationSeconds`, from its owner.
 * `"resurrect"`, Restoration's (#2478): every dead non-spirit of
 * `affects` within `radius`, its owner's corpse too, stands up where it
 * lies with `healthPercent` of its maximum and no Energy.
 */
export type DeathBurst =
  | {
      readonly effect: "damage" | "heal";
      /** Scaled by its owner, read once at summoning (#1603). */
      readonly perSecondAlive: Magnitude;
      /** `undefined`: no cap. */
      readonly max: number | undefined;
      readonly affects: "allies" | "foes" | "all";
      readonly radius: number;
    }
  | {
      readonly effect: "apply-status";
      readonly statusId: StatusId;
      /** Scaled by its owner, read once at summoning. */
      readonly durationSeconds: Magnitude;
      readonly belowHealthFraction: number;
      readonly affects: "allies" | "foes" | "all";
      readonly radius: number;
    }
  | {
      readonly effect: "resurrect";
      /** Scaled by its owner, read once at summoning. */
      readonly healthPercent: Magnitude;
      readonly affects: "allies" | "foes" | "all";
      readonly radius: number;
    };

/**
 * What a spirit does when a non-spirit body dies within its
 * `RANGE_NATURE_RITUAL` (#1886), whatever its team, cause or killer.
 * `"damage-same-type"`, Edge of Extinction's: every living body of the
 * dead one's type (its `CreatureKind`, or `"character"`) in the
 * spirit's range, below `belowHealthFraction` of its maximum, takes
 * `damage`, typeless, from the spirit; scaled by its owner, read once at
 * summoning. `"spread-conditions"`, Pestilence's: each condition on the
 * dead one, with the time it had left and its own source, lands on every
 * living non-spirit within `radius` of the corpse that already has one.
 */
export type DeathInRange =
  | {
      readonly kind: "damage-same-type";
      readonly damage: Magnitude;
      readonly belowHealthFraction: number;
    }
  | { readonly kind: "spread-conditions"; readonly radius: number };

/**
 * A creature's melee or ranged blow (#467 child 3), as a weapon's numbers.
 * `damageMin`–`damageMax` is what it deals with its summoner at rank 12 in
 * `attributeId`, against armor 60. The summoner's rank, read once at
 * summoning, scales every blow as `scaling` says.
 */
export interface CreatureAttack {
  readonly attributeId: string;
  readonly damageMin: number;
  readonly damageMax: number;
  readonly scaling: CreatureDamageScaling;
  readonly damageType: DamageType;
  readonly attackIntervalSeconds: number;
  readonly range: number;
  /** World units per second, a shot's; `undefined`: a melee blow. */
  readonly projectileSpeed: number | undefined;
  /** What each blow that hits does besides its damage (#1239); a missed or blocked one, nothing. */
  readonly onHit: readonly OnHitEffect[];
}

/**
 * How a creature's summoner's rank scales its blows, one way each.
 * `level`: through its GW1 level (`creatureDamageMultiplier`, #1131), ×1
 * at 12 and ×0 at a level of 0, a minion's. `weapon-mastery`: as weapon
 * mastery scales a player's (`weaponAttributeMultiplier`), a pet's.
 * `rank`: linear in the rank, `atZero` at 0 and `damageMax` at 12, as
 * GW1 states a spirit's "attacks deal 5...30 damage" (#1239).
 */
export type CreatureDamageScaling =
  | { readonly kind: "level"; readonly level: CreatureLevel }
  | { readonly kind: "weapon-mastery" }
  | { readonly kind: "rank"; readonly atZero: number };

/**
 * What a blow lands on whoever it hits (#1239): Shadowsong's blindness,
 * Dissonance's interrupt; Bloodsong's life steal, Anguish's damage on a
 * hexed foe and Wanderlust's knockdown, paid in the spirit's own Health
 * (#1550). The attacker is the caster: it steals, and it pays.
 */
export type OnHitEffect = UnconditionalOnHitEffect | ConditionalOnHitEffect;

/** Every on-hit effect but `if`: what an on-hit `if` may hold. */
export type UnconditionalOnHitEffect =
  | ApplyStatusEffect
  | InterruptEffect
  | RemoveStatusEffect
  | DamageEffect
  | LifeStealEffect
  | KnockdownEffect
  | LoseHealthEffect
  | OwnerGainsDamageDealtEffect;

/** An `if` (#1550) holding only on-hit effects. */
export interface ConditionalOnHitEffect {
  readonly kind: "if";
  readonly condition: EffectCondition;
  readonly effects: readonly UnconditionalOnHitEffect[];
}

/**
 * A minion's GW1 level with its summoner at rank 0 and 12 in the
 * attack's attribute, linear in the rank between and past (#1131).
 */
export interface CreatureLevel {
  readonly atZero: number;
  readonly atTwelve: number;
}

/** What a spirit projects while it lives (#1064), or a ground effect while it lasts (#1087). */
export interface Aura {
  /** Worn by every body it affects, for as long as it is in range. */
  readonly statusId: StatusId;
  /**
   * Relative to the source's team. `all`: a nature ritual's, both teams.
   * `allies`: a binding ritual's or a ward's. `foes`: the other teams'.
   */
  readonly affects: "all" | "allies" | "foes";
  /** Centre to centre, world units. Walls do not block it. */
  readonly radius: number;
  /**
   * The source does not wear it itself (#2096): Protector's Defense's
   * "allies adjacent to you".
   */
  readonly excludesSource?: true;
}

/**
 * The caster takes control of its target, a spirit (#1965) or a minion
 * (#2092): Signet of Binding's, Verata's Aura's. It is the caster's from
 * then on, on its team, and leaves with it, keeping what it has left.
 * Acts on each target; the simulation moves it, as it makes a `summon`'s.
 * A dead caster takes nothing. Never a cull: the cap is checked at the
 * caster's next raise.
 */
export interface TakeControlEffect {
  readonly kind: "take-control";
  /**
   * The caster's status that holds it (#2092): Verata's Aura's. Once the
   * caster no longer bears it, the creature goes masterless. `undefined`:
   * it is the caster's for good.
   */
  readonly bondStatusId: StatusId | undefined;
}

/**
 * Verata's Gaze on its target, a foe's minion (#2092): one with a master
 * goes masterless; a masterless one is healed for `heal` and becomes the
 * caster's, as a `take-control`'s. The simulation moves it.
 */
export interface GazeMinionEffect {
  readonly kind: "gaze-minion";
  readonly heal: Magnitude;
}

/**
 * Summon `count` creatures at the caster, on the caster's team, owned by
 * it (#1052). Acts on the caster, once. A match holds at most
 * `MAX_CREATURES`: past it, as many as fit, possibly none.
 */
export interface SummonEffect {
  readonly kind: "summon";
  readonly creature: CreatureTemplate;
  readonly count: number;
  /**
   * One more for each corpse the skill exploited (#1915), as Aura of the
   * Lich's "plus one per corpse exploited". Absent: `count` alone.
   */
  readonly perExploitedCorpse?: true;
  /**
   * Where the primary target stands (#1947), as Gaze of Fury's spirit
   * takes the destroyed one's place. Absent: at the corpse, or the caster.
   */
  readonly at?: "target";
}

/**
 * Effects that land again and again from a ground effect (#1113): `count`
 * times, `everySeconds` apart, the first the step it is placed, each on
 * whoever `area` takes around it, from its owner.
 */
export interface PulseRule {
  /** At least 1. */
  readonly count: number;
  /** More than 0. */
  readonly everySeconds: number;
  /**
   * The age at which its first pulse lands (#1270): Spirit Rift's "after 3
   * seconds". 0: the step it is placed.
   */
  readonly delaySeconds: number;
  /** Who a pulse hits; `origin: "caster"` means the effect's position. */
  readonly area: RadiusArea;
  readonly effects: readonly SkillEffect[];
}

/**
 * A trap's rule (#1105): the first step a living foe's centre is within
 * `triggerRadius` of it, it springs into `spring`'s pulses from its owner
 * and is gone. One pulse is a single hit; more leave a pulse effect where
 * the trap lay (#1113).
 */
export interface TrapRule {
  /** A foe's centre this close springs it. */
  readonly triggerRadius: number;
  /** Whether it springs by itself as its time runs out, as Flame Trap's "automatically triggers". */
  readonly springsAtEnd: boolean;
  readonly spring: PulseRule;
}

/**
 * What a pulse effect lands once as it ends (#2329), as Searing Heat's
 * "When Searing Heat ends, foes in the area of effect are set on fire":
 * on whoever `area` takes around it, from its owner, also when the cap
 * ends it early.
 */
export interface PulseEnd {
  /** Who it hits; `origin: "caster"` means the effect's position. */
  readonly area: RadiusArea;
  readonly effects: readonly SkillEffect[];
}

/**
 * What a ground effect does while it lasts: a ward projects an aura
 * (#1087), a trap waits for a foe to spring it (#1105), a pulse lands its
 * effects every interval (#1113), and `atEnd`'s once as it ends (#2329).
 */
export type GroundAct =
  | { readonly kind: "aura"; readonly aura: Aura }
  | { readonly kind: "trap"; readonly trap: TrapRule }
  | { readonly kind: "pulse"; readonly pulse: PulseRule; readonly atEnd?: PulseEnd };

/**
 * Leave a ground effect as the skill lands (#1087): a circle that is not
 * a body, doing `act` for `durationSeconds`. `caster`: where the caster
 * stands (a ward, a trap). `corpse`: where the corpse the skill exploited
 * lies (a well, #1104), so only a skill with a `corpse` rule has one.
 * `target`: where the cast's target stands (a symbol, #1113). A pulse
 * lasts its `count × everySeconds`. Acts on the caster, once. A match
 * holds at most `MAX_GROUND_EFFECTS`: past it, the oldest ends early.
 */
export interface CreateGroundEffect {
  readonly kind: "create-ground-effect";
  readonly anchor: "caster" | "corpse" | "target";
  readonly durationSeconds: Magnitude;
  readonly act: GroundAct;
}

/** How long "knocks down" lasts when a skill names no duration (GW1). */
export const KNOCKDOWN_SECONDS = 2;

/** What an earlier effect of the same skill did to the same target (#521). */
export type EventCondition =
  /**
   * An `interrupt` earlier in the list cancelled a skill, never a plain
   * swing (#1709): Psychic Instability's "if that action is a skill".
   */
  | { readonly kind: "interrupted" }
  /**
   * An `interrupt` earlier in the list cancelled a spell (`isSpell`; a
   * chant is not one), as Leech Signet's "if that action was a spell" (#920).
   */
  | { readonly kind: "interrupted-spell" }
  /**
   * An `interrupt` earlier in the list cancelled an attack (#2180): an
   * attack skill or a plain swing, as Disarm's "if that action was an
   * attack".
   */
  | { readonly kind: "interrupted-attack" }
  /**
   * Damage earlier in the list brought this target to 0 Health (#2180):
   * Decapitate's "if foe is killed".
   */
  | { readonly kind: "target-killed" }
  /**
   * A `remove-status` earlier in the list removed at least one status of
   * this category; with `from: "caster"`, from the caster (#845), which
   * holds for every target of that use.
   */
  | { readonly kind: "removed"; readonly category: StatusCategory; readonly from?: "caster" }
  /**
   * A `resurrect` earlier in the list brought this target back (#474), so
   * Rebirth's disable stays off a living ally whom another res reached first.
   */
  | { readonly kind: "resurrected" }
  /**
   * An effect earlier in the list destroyed a spirit or a minion (#2502),
   * its `creature-destroyed` events, whoever it targeted: Reclaim
   * Essence's "if a spirit died in this way".
   */
  | { readonly kind: "creature-destroyed" };

/**
 * How the target or the caster stands (#794), read once, before any
 * effect of the skill lands, so a heal cannot lift its own target out of
 * its bonus.
 */
export type StateCondition =
  /** The effect's target is below this fraction of its maximum health (0.5 = 50%). */
  | { readonly kind: "target-health-below"; readonly fraction: number }
  /** The effect's target is above this fraction of its maximum health (#1315); equal is not above. */
  | { readonly kind: "target-health-above"; readonly fraction: number }
  /**
   * The caster is below this fraction of its maximum health (#1757):
   * Desperate Strike's "if you have less than 74% Health". Equal is not
   * below.
   */
  | { readonly kind: "caster-health-below"; readonly fraction: number }
  /**
   * The caster has less Health than its living pet, or the pet less than
   * the caster (#1865), absolute Health: Companionship's. Equal is
   * neither; no living pet: false.
   */
  | { readonly kind: "caster-health-below-companion" }
  | { readonly kind: "companion-health-below-caster" }
  /**
   * The effect's target bears the caster's chain mark of this role
   * (#1757), read and left as it is: Impale's "must follow a dual
   * attack".
   */
  | { readonly kind: "target-chain-mark"; readonly role: ChainRole }
  /**
   * The effect's target has at least one status of this category; with a
   * `profession` or an `attribute`, one carrying it (#1765): Icy Prism's
   * "if target foe is suffering from a Water Magic hex". Whose skill
   * applied it does not matter. `not` asks for none.
   */
  | {
      readonly kind: "target-has";
      readonly category: StatusCategory;
      readonly profession?: ProfessionId;
      readonly attribute?: string;
    }
  /**
   * The effect's target has at least one status of any of these categories
   * (#1234): Iron Palm's "suffering from a hex or condition".
   */
  | { readonly kind: "target-has-any"; readonly categories: readonly StatusCategory[] }
  /**
   * The effect's target is activating a spell (`isSpell`); a chant is not
   * one, unless `orChant` (#1931), as Power Leech's "if target foe is
   * casting a Spell or Chant".
   */
  | { readonly kind: "target-casting"; readonly spell: true; readonly orChant?: true }
  /**
   * The effect's target is activating any skill, an attack skill included
   * (#1473): Overload's "if target foe is using a skill". A plain weapon
   * swing is no skill.
   */
  | { readonly kind: "target-using-skill" }
  /**
   * The effect's target has no hex of this profession's but the status
   * whose trigger is resolving (#1473): Visions of Regret's "if not under
   * the effects of another Mesmer hex". Outside a trigger: no such hex.
   */
  | { readonly kind: "target-lacks-other-hex"; readonly profession: ProfessionId }
  /**
   * The caster has at least one status of this category; with a
   * `profession`, one of that profession's (#1021): Eremite's Attack's
   * "if a Dervish enchantment is removed", read before it is.
   */
  | {
      readonly kind: "caster-has";
      readonly category: StatusCategory;
      readonly profession?: ProfessionId;
    }
  /**
   * The caster has no status of this category (#1354), the negation of
   * `caster-has`: Pure Strike's "if you are not using a stance". With
   * `profession`, none of that profession's (#1551): Wearying Strike's
   * "if a Dervish enchantment is not removed". `excluding` is not counted
   * (#1979): Order of the Vampire's "another Necromancer enchantment".
   */
  | {
      readonly kind: "caster-lacks";
      readonly category: StatusCategory;
      readonly profession?: ProfessionId;
      readonly excluding?: StatusId;
    }
  /**
   * No living ally of the effect's target, the target itself excluded,
   * stands within `radius` of it (#885): Horns of the Ox's "not adjacent
   * to any allies".
   */
  | { readonly kind: "target-alone"; readonly radius: number }
  /**
   * A living ally of the caster's, the caster itself excluded, stands
   * within `radius` of the effect's target (#1742): Crossfire's "if that
   * foe is near any of your allies". Allies as `target-alone` counts them,
   * pets and spirits included.
   */
  | { readonly kind: "target-near-caster-ally"; readonly radius: number }
  /**
   * The effect's target stands within `radius` of the caster (#2133),
   * read as the effect lands: Screaming Shot's "if target foe is within
   * earshot", measured as its arrow hits, not as it leaves the bow.
   */
  | { readonly kind: "target-within"; readonly radius: number }
  /** The effect's target did not walk in the previous tick (#921, `Combatant.moving`). */
  | { readonly kind: "target-not-moving" }
  /**
   * The effect's target is knocked down (#985, `Combatant.knockdownRemaining`):
   * Aftershock's "knocked down foes are struck for ... additional".
   */
  | { readonly kind: "target-knocked-down" }
  /**
   * The effect's target walked in the previous tick (#997,
   * `Combatant.moving`): Water Trident's "a moving foe".
   */
  | { readonly kind: "target-moving" }
  /**
   * The effect's target is on another team than the caster (#2288): Ride
   * the Lightning's "if your target is a foe".
   */
  | { readonly kind: "target-foe" }
  /**
   * The effect's target is moving and its statuses make it move faster
   * than normal (#2290): their aggregate `moveSpeedMultiplier` is above 1.
   * Churning Earth's "moving faster than normal".
   */
  | { readonly kind: "target-moving-faster" }
  /**
   * The effect's target has this status (#997): Stoning's "suffering from
   * Weakness", Searing Flames' "already on fire".
   */
  | { readonly kind: "target-has-status"; readonly statusId: StatusId }
  /**
   * The effect's target does not have this status (#997): Searing Flames'
   * "foes not already on fire".
   */
  | { readonly kind: "target-lacks-status"; readonly statusId: StatusId }
  /**
   * The caster has more energy than the effect's target (#918): Mind
   * Shock's "if you have more energy than target foe". Equal is not more.
   */
  | { readonly kind: "caster-more-energy" }
  /**
   * The caster has less Energy than `amount`, at its own rank (#2132):
   * Ether Signet's "if you have less than 5...10 Energy". Equal is not
   * below.
   */
  | { readonly kind: "caster-energy-below"; readonly amount: Magnitude }
  /**
   * The caster is overcast, above 0, as the effect resolves (#1366):
   * Flare's "if you are Overcast". A spell's own overcast is paid as its
   * activation starts, so one with overcast counts its own.
   */
  | { readonly kind: "caster-overcast" }
  /**
   * The caster's main hand is a weapon of this class (#939): Vow of
   * Strength's and Sand Shards' "with your scythe".
   */
  | { readonly kind: "caster-wields"; readonly weapon: AttackWeaponClass }
  /**
   * The caster holds a shield in the set in hand (#1592): Shield Bash's
   * "while wielding a shield". A focus is no shield.
   */
  | { readonly kind: "caster-holds-shield" }
  /**
   * The caster holds a Ritualist's ashes, an `"item"` status (#2212):
   * Channeled Strike's and Soothing Memories' "if you are holding an item".
   */
  | { readonly kind: "caster-holds-item" }
  /**
   * The effect's target has less health than the caster, absolute, not a
   * share (#939): Victorious Sweep's "if target foe has less Health than
   * you". Equal is not less.
   */
  | { readonly kind: "target-less-health" }
  /**
   * The effect's target has more health than the caster, absolute (#988):
   * Death's Charge's "if that foe has more Health than you". Equal is not
   * more.
   */
  | { readonly kind: "target-more-health" }
  /**
   * The effect's target is alive and attacking (#988): an auto-attack
   * swinging, not walking to its foe, or an attack skill being activated,
   * as Shadow Refuge's "if you are attacking".
   */
  | { readonly kind: "target-attacking" }
  /**
   * The exact negation of `target-attacking` (#1654), as `target-not-moving`
   * is of `target-moving`: Warmonger's Weapon's "if that foe is not attacking".
   */
  | { readonly kind: "target-not-attacking" }
  /**
   * One of `conditions` holds, each read as it would be alone (#1539):
   * Melandru's Shot's "if target foe is moving or knocked down". An
   * empty list never holds.
   */
  | { readonly kind: "any-of"; readonly conditions: readonly StateCondition[] }
  /**
   * `condition` does not hold, read at the same moment it would be (#1670):
   * Test of Faith's "if target foe is not enchanted". New negations use
   * this rather than a kind of their own.
   */
  | { readonly kind: "not"; readonly condition: StateCondition }
  /**
   * Every one of `conditions` holds, each read as it would be alone
   * (#2247): Discord's "suffering from a condition and under the effects
   * of a hex or an enchantment". No `all-of` inside one. An empty list
   * always holds.
   */
  | {
      readonly kind: "all-of";
      readonly conditions: readonly Exclude<StateCondition, { readonly kind: "all-of" }>[];
    }
  /**
   * What `count` counts, read as `per` reads it, is at least `atLeast`
   * (#2247): Accumulated Pain's "suffering from 2 or more hexes".
   */
  | { readonly kind: "count-at-least"; readonly count: CountRule; readonly atLeast: number }
  /**
   * What `count` counts is at most what `than` does (#2247): Lyssa's
   * Balance works unless "you have more enchantments than target foe", so
   * equal holds.
   */
  | { readonly kind: "count-at-most"; readonly count: CountRule; readonly than: CountRule }
  /**
   * The effect's target is a summoned creature (#1528): a minion or a
   * spirit, never a pet or a map NPC (`isSummoned`). Banish's "double
   * damage if target foe is a summoned creature".
   */
  | { readonly kind: "target-is-summoned" }
  /**
   * The effect's target is activating a spell (`isSpell`) or is attacking
   * (#1511), either once: Signet of Rejuvenation's "casting a spell or
   * attacking". An attack held while a spell is cast counts once.
   */
  | { readonly kind: "target-casting-or-attacking" }
  /**
   * No living spirit, any team's, stands within `radius` of the caster
   * (#1064): Spirit Light's sacrifice, which it skips near one.
   */
  | { readonly kind: "caster-no-spirit-within"; readonly radius: number }
  /**
   * A living spirit, any team's, stands within `radius` of the caster
   * (#1270): Spirit Burn's and Essence Strike's "if any spirits are within
   * earshot". The twin of `caster-no-spirit-within`.
   */
  | { readonly kind: "caster-spirit-within"; readonly radius: number }
  /**
   * The caster controls at most `count` living `creature`s (#1986), as
   * counted at the start of the tick: Verata's Sacrifice's "if you control
   * 3 or fewer minions".
   */
  | {
      readonly kind: "caster-controls-at-most";
      readonly creature: "minion";
      readonly count: number;
    }
  /**
   * A living spirit, any team's, or a fresh corpse lies within `radius` of
   * the caster (#1270): Lamentation's "within earshot of a spirit or
   * corpse". The corpse is not exploited.
   */
  | { readonly kind: "caster-spirit-or-corpse-within"; readonly radius: number }
  /**
   * A fresh corpse lies within `radius` of the effect's target, or the
   * target's pet is dead (#2250): Signet of Sorrow's "if target foe is near
   * a corpse or its pet is dead", "near" being `AREA_NEARBY`. An exploited
   * corpse does not count; a living target is never its own corpse.
   */
  | { readonly kind: "target-near-corpse-or-dead-pet"; readonly radius: number }
  /**
   * A dead body of the caster's team other than the caster lies within
   * `radius` of it (#2096): "Retreat!"'s "if an ally is dead within
   * earshot". An exploited corpse and a dead pet count.
   */
  | { readonly kind: "caster-dead-ally-within"; readonly radius: number };

export type EffectCondition = EventCondition | StateCondition;

/**
 * Effects that land only if a condition holds for the same target: an
 * earlier effect of the skill did something to it (#521), as Power
 * Spike's damage if it interrupted a spell, or it or the caster stands
 * a certain way (#794), as Word of Healing's more if the ally is below
 * half health. Evaluated per target.
 */
export interface ConditionalEffect {
  readonly kind: "if";
  readonly condition: EffectCondition;
  /** Applied only when the condition holds. No nesting. */
  readonly effects: readonly UnconditionalEffect[];
}

/** Every effect but `if`: what an `if` may hold. */
export type UnconditionalEffect =
  | DamageEffect
  | HealEffect
  | EnergyGainEffect
  | EnergyRefillEffect
  | AdrenalineGainEffect
  | EnergyLossEffect
  | EnergyStealEffect
  | LifeStealEffect
  | StealFromCorpseEffect
  | SacrificeHealthEffect
  | LoseHealthEffect
  | LoseHealthToEffect
  | TransferConditionsEffect
  | SpreadConditionsEffect
  | TransferConditionsToAreaEffect
  | GiveHealthEffect
  | BalanceHealthEffect
  | ApplyStatusEffect
  | ApplyRandomStatusEffect
  | MaintainStatusEffect
  | RemoveStatusEffect
  | InterruptEffect
  | KnockdownEffect
  | ShadowStepEffect
  | ResurrectEffect
  | ResurrectCompanionsEffect
  | DrainOwnEnergyEffect
  | OvercastEffect
  | CasterGainsStatusEffect
  | CompanionGainsStatusEffect
  | CompanionStepsToTargetEffect
  | RechargeFasterEffect
  | RechargeResetEffect
  | SplashEffect
  | PullToCasterEffect
  | DestroyTargetSpiritEffect
  | DrainNearestSpiritEffect
  | DrainNearestSpiritEnergyEffect
  | DestroyTargetMinionEffect
  | OwnerGainsDamageDealtEffect
  | DestroyAlliedSpiritsEffect
  | DestroyOwnSpiritsEffect
  | RechargeOthersEffect
  | AdrenalineLossEffect
  | DisableSkillEffect
  | CopyRemovedEffect
  | CopyDisabledEffect
  | CopyEliteEffect
  | LengthenRechargeEffect
  | DisableOwnSkillsEffect
  | ChainMarkEffect
  | SummonEffect
  | TakeControlEffect
  | GazeMinionEffect
  | CreateGroundEffect;

export type SkillEffect = UnconditionalEffect | ConditionalEffect;

/* -------------------------------------------------------------------------- */
/* Skills                                                                      */
/* -------------------------------------------------------------------------- */

/**
 * What kind of skill this is, as GW1 names it. Shown to the player as a
 * badge, so a skill's nature reads by shape rather than by colour (#75).
 * An attack skill is also a blow of its weapon (ADR-0029).
 */
export type SkillType =
  | "attack"
  | "spell"
  | "enchantment"
  | "hex"
  | "signet"
  | "shout"
  | "stance"
  | "preparation"
  | "glyph"
  | "chant"
  /**
   * A Paragon's echo (#1423): a single-ally buff that renews or fires
   * whenever a chant or shout ends on its bearer. Not a spell.
   */
  | "echo"
  | "weapon-spell"
  | "nature-ritual"
  | "binding-ritual"
  | "ward"
  | "well"
  /**
   * A Ritualist's item spell (#1434): ashes held for a bonus, a drop
   * effect when they fall. A spell, and a bundle in the hands.
   */
  | "item-spell"
  | "trap"
  | "pet-attack"
  /** A GW1 form (#1437): a status of its own on the caster, never an enchantment. */
  | "form"
  | "skill";

/**
 * Whether a skill of this type is a spell, as GW1's rules that "affect
 * spells" mean it: enchantments, hexes, weapon spells, wards (#1087), wells
 * (#1104) and item spells (#1434) are spells,
 * signets, shouts, chants, stances and glyphs are not (#524, #526, #527,
 * #758). Every such rule asks this, never the type directly.
 */
export function isSpell(type: SkillType): boolean {
  return (
    type === "spell" ||
    type === "enchantment" ||
    type === "hex" ||
    type === "weapon-spell" ||
    type === "ward" ||
    type === "well" ||
    type === "item-spell"
  );
}

/**
 * Whether `combatant` loses no health and gains no hex or condition now
 * (#1208, a shrine raise's 5 s). Every site that takes health asks this.
 */
export function isInvulnerable(combatant: Combatant): boolean {
  return combatant.invulnerableRemaining > 0;
}

/**
 * Whether a skill is interrupted by any attack that lands on its user
 * while it is being used (#1105, GW1's "easily interrupted"): a trap is,
 * and a skill that says so (#1629), as Precision Shot.
 */
export function isEasilyInterrupted(skill: Skill): boolean {
  return skill.type === "trap" || skill.easilyInterrupted === true;
}

/**
 * The weapon an attack skill needs (ADR-0029). `melee` is any of the six
 * melee weapons, not fists; `bow` is any of the five bows.
 */
export type AttackWeaponClass =
  "axe" | "sword" | "hammer" | "daggers" | "scythe" | "spear" | "bow" | "melee";

/** An attack skill's miss chance at a low rank (#2133): Oath Shot's. */
export interface MissChanceAtOrBelowRank {
  readonly attributeId: string;
  readonly rank: number;
  /** Each blow's chance to miss, 0..1. */
  readonly chance: number;
}

/** Bonus damage an attack skill adds only while `condition` holds (#794). */
export interface ConditionalBonus {
  readonly condition: StateCondition;
  readonly amount: Magnitude;
}

/** A thrown attack's faster flight (#1486). */
export interface FlightSpeed {
  readonly multiplier: number;
  /** Read at release, the attacker as caster; `undefined`: always. */
  readonly when: StateCondition | undefined;
}

/**
 * An attack skill's blows on each victim: 1, 2, or two but one while a
 * state holds (#1914), read at release with the attacker as the caster:
 * Forked Arrow's "if you are enchanted or hexed, only one arrow".
 */
export type Strikes =
  | 1
  | 2
  | {
      readonly count: 2;
      readonly oneWhile: StateCondition;
      /**
       * What each blow's weapon roll is multiplied by when it strikes
       * more than once (#2459): Twin Moon Sweep's "each strike doing 25%
       * less damage than normal", 0.75. Absent: 1.
       */
      readonly eachWeaponDamage?: number;
    };

/** What makes an attack skill a blow of its weapon (ADR-0029). */
export interface AttackSkillRule {
  readonly weapon: AttackWeaponClass;
  /**
   * What the weapon's roll is multiplied by: 1 for a blow of the weapon,
   * 0 for one that deals no damage but still hits (Distracting Blow).
   */
  readonly weaponDamage: number;
  /** Added to the weapon's roll before armor; `undefined`: no bonus. */
  readonly bonusDamage: Magnitude | undefined;
  /**
   * While this holds for the caster as the skill hits, its cleave takes
   * every living foe adjacent to its target, not the weapon's
   * `cleaveTargets` (#1021): Eremite's Attack's "strike all adjacent
   * foes". Read once, with the primary as the target. A weapon that does
   * not cleave does not start to. Absent: the weapon's cap.
   */
  readonly cleavesAllWhen?: StateCondition;
  /**
   * The blow's damage type instead of the weapon's (#923): Spear of
   * Lightning's whole blow is lightning, weapon and bonus alike.
   * `undefined`: the weapon's.
   */
  readonly damageType: DamageType | undefined;
  /**
   * GW1 base armor penetration (#923), as Spear of Lightning's "25% armor
   * penetration". Base penetration does not stack: the blow takes the
   * larger of this and Strength's. 0: none of its own.
   */
  readonly armorPenetration: number;
  /**
   * More bonus while a state holds (#794), read as each blow lands on its
   * victim, and added to that blow: Mystic Sweep's "If you are enchanted,
   * +10 damage". One damage number, not a second hit. `undefined`: none.
   */
  readonly conditionalBonus: ConditionalBonus | undefined;
  /**
   * More bonus for each of a count, read as the skill's blow is made
   * (#1957), capped at its `max`: Enraged Lunge's "+3...23 damage for
   * each of your Beast Mastery skills that is recharging". Absent: none.
   */
  readonly bonusPer?: PerCount;
  /**
   * When a blow of it is a critical hit whatever the roll (#1315):
   * `"always"`, Critical Strike's "results in a critical hit"; a
   * condition, read as each blow lands on its victim as
   * `conditionalBonus` is, Malicious Strike's "hits a foe suffering from
   * a condition". A blocked or missed blow is none. `undefined`: only the
   * roll.
   */
  readonly criticalWhen: StateCondition | "always" | undefined;
  /**
   * How many blows it strikes each victim (#885): 2 for a dual attack,
   * each rolling its own blind, block, crit and damage, with the skill's
   * effects on each that hits. A ranged attack skill flies once: 1.
   */
  readonly strikes: Strikes;
  /**
   * Whether no block stops it (Wild Throw's "This attack cannot be
   * blocked"), or while which state holds (#1354), read per blow as its
   * block is rolled, with the attacker as the caster: Pure Strike's "if
   * you are not using a stance, Pure Strike cannot be blocked".
   */
  readonly unblockable: boolean | StateCondition;
  /**
   * A chance each blow misses while its user's rank in an attribute is at
   * most `rank` (#2133): Oath Shot's "50% chance to miss with Expertise 7
   * or less". The effective rank, read as the roll is made, an arrow's at
   * its release. Rolled per blow after blindness and before the block; a
   * miss as blindness's is, so `onFailedToHit` lands. Absent: none.
   */
  readonly missChanceAtOrBelowRank?: MissChanceAtOrBelowRank;
  /**
   * What a blocked blow does to its target instead of the skill's
   * `effects` (#534): Swift Chop's damage and Deep Wound. Usually none.
   */
  readonly onBlocked: readonly SkillEffect[];
  /**
   * GW1's "all your preparations are removed" (#1629): Barrage's and
   * Volley's. Its user's preparations end as it is released, before its
   * blows or shots, so none rides them. Absent: they stay.
   */
  readonly removesPreparations?: true;
  /**
   * What an attack skill's release does, once per use, hit or miss
   * (#2459), after `removesPreparations` and before its blows or shots,
   * its target the primary: Twin Moon Sweep's "You lose 1 Dervish
   * enchantment and gain 10...20 Health". With it, `strikes` and
   * `unblockable` are read once, at the primary, before it runs, so its
   * removal does not undo them. Absent: nothing.
   */
  readonly onRelease?: readonly SkillEffect[];
  /**
   * How much faster than its weapon's shot it flies (#1486): Mighty
   * Throw's "three times faster". Read at release; a melee blow ignores
   * it. `undefined`: the weapon's speed.
   */
  readonly flightSpeed: FlightSpeed | undefined;
  /**
   * What a blow of it that is a critical hit, rolled or forced, does to
   * its victim after `effects` (#1486): Vicious Attack's "if you land a
   * critical hit with this attack". A blocked blow is no critical.
   */
  readonly onCritical: readonly SkillEffect[];
  /**
   * What a blow of it that fails to hit does, its intended victim the
   * target (#1486): a blind miss, a block (after `onBlocked`), a dodge
   * or an obstruction. Spear of Redemption's "if it fails to hit, you
   * lose one condition". A melee chain attack out of sequence fails too,
   * once for the use (#1757): Repeating Strike's "if it misses". A victim
   * that died in flight is neither.
   */
  readonly onFailedToHit: readonly SkillEffect[];
  /** Its place in a dagger chain (#831); `undefined`: not a chain attack. */
  readonly chain: ChainStep | undefined;
}

/**
 * A pet attack's blow (#1046): its owner pays, and its pet's next blow
 * is it, of the pet's own weapon, the owner's unused.
 */
export type PetAttackRule = Omit<AttackSkillRule, "weapon">;

/** How long a pet attack waits for its pet's next blow (#1046). */
export const PET_ATTACK_SECONDS = 10;

/**
 * What makes `skill` a blow (#1046): an attack skill's rule, or a pet
 * attack's, its weapon the pet's own. `undefined` for any other skill.
 */
export function blowRuleOf(skill: Skill): PetAttackRule | undefined {
  return skill.attack ?? skill.petAttack;
}

/** GW1's dagger chain: a lead attack, then an off-hand, then a dual (#831). */
export type ChainRole = "lead" | "off-hand" | "dual";

/** Where a chain attack stands in its chain (#831). */
export interface ChainStep {
  readonly role: ChainRole;
  /**
   * The mark of yours its target must bear for it to hit, as Fox Fangs'
   * "Must follow a lead attack"; `undefined`: it may open a chain.
   */
  readonly follows: ChainRole | undefined;
  /**
   * A state that must hold for it to hit, read per victim with
   * `stateHolds` before its first blow (#1041): Falling Spider's "Must
   * strike a knocked-down foe". Unmet, it misses out of sequence, as an
   * unmet `follows` does. Absent: no requirement but `follows`.
   */
  readonly requires?: StateCondition;
}

/** A chain mark one attacker left on one target (#831). */
export interface ChainMark {
  readonly role: ChainRole;
  remainingSeconds: number;
}

/** A skill's faster or slower activation while its caster holds, or lacks, a status (#1916). */
export interface ActivationWhile {
  readonly condition: Extract<StateCondition, { kind: "caster-has" | "caster-lacks" }>;
  readonly multiplier: number;
}

/** `Skill.failChanceUnless` (#2189). */
export interface FailChanceUnless {
  readonly attributeId: string;
  readonly rank: number;
  /** In [0, 1]. */
  readonly chance: number;
}

export interface Skill {
  readonly id: string;
  readonly name: string;
  readonly type: SkillType;
  /**
   * GW1's own skill id, the PvE (base) record's, as template codes use it
   * (#458): a PvP split takes the base id. `undefined` only for a skill
   * this game made up (Vital Transfer).
   */
  readonly gwId: number | undefined;
  /**
   * A GW1 elite skill (#459): drawn with a gold frame, and at most one
   * per bar (`validatePlayerBuild`).
   */
  readonly elite: boolean;
  /**
   * A GW1 flash enchantment (#1421): instant, it keeps the caster's swing
   * and stride, and disables the caster's other flash skills for
   * `FLASH_LOCKOUT_SECONDS`. Always a 0 s enchantment on the caster.
   * Absent: not a flash enchantment.
   */
  readonly flash?: true;
  /**
   * GW1's "This skill is disabled for N seconds" (#1437): used, it is
   * disabled this long, beyond the recharge it shows. A longer recharge
   * left is kept. Absent: only its recharge.
   */
  readonly disabledAfterUseSeconds?: number;
  /**
   * The profession this skill belongs to, and therefore who may equip it:
   * a character whose primary or secondary it is (brief §6's skill shape).
   *
   * Stated explicitly rather than inferred from the effect list: a skill
   * whose effects are not attribute-scaled (a pure interrupt, say) still
   * belongs to a profession, and inferring it would wrongly make such
   * skills equippable by everyone — a real bug this field replaced.
   * `"common"` may be equipped by everyone (#474): Resurrection Signet.
   */
  readonly profession: SkillProfession;
  /**
   * The attribute of `profession` it is linked to; `undefined` for GW1's
   * "No Attribute" skills, whose numbers are written for rank 0 (#445).
   */
  readonly attributeId: string | undefined;
  readonly cost: SkillCost | undefined;
  /**
   * GW1 "Lose all adrenaline" (#1097): using the skill empties every pool,
   * and its blow earns none back, whatever it costs: Hammer Bash's
   * adrenaline, Wild Blow's energy (#2282).
   */
  readonly losesAllAdrenaline?: true;
  /**
   * Maximum energy it takes away when activation starts, on top of its
   * cost (#461): GW1's overcast, once called exhaustion. Absent: none.
   */
  readonly overcast?: number;
  /** Cast time in seconds. `0` is instant. */
  readonly activationSeconds: number;
  /**
   * GW1's per-skill aftercast exception (wiki "Aftercast delay", #3998):
   * `false` for one with an activation time that has none, as Apply
   * Poison or Shadow Meld; `true` for an instant one that has it, as
   * Inspirational Speech. Absent: its type and activation time decide
   * (`hasAftercast`).
   */
  readonly aftercast?: boolean;
  readonly rechargeSeconds: number;
  /**
   * GW1's "only recharges when you gain a morale boost" (#474): used, it is
   * spent rather than recharging, until `CastState.refreshSpent`.
   * `rechargeSeconds` is 0. Absent: it recharges by time, as every other skill.
   */
  readonly rechargesOnMoraleBoost?: true;
  /**
   * A map NPC's own action, as King of the Hill's Claim Resource
   * (#1377): never listed for a player, and refused on a player's bar.
   * Absent: a player's skill.
   */
  readonly npcOnly?: true;
  /**
   * GW1's "this action is easily interrupted" (#1629): any attack that
   * lands on its user while it is being used interrupts it, as a trap's.
   * Absent: only what interrupts any skill does.
   */
  readonly easilyInterrupted?: true;
  /**
   * A touch skill (#1966): its corpus text has its user touch the target,
   * "target touched foe". What "Can't Touch This!" fails. Absent: not one.
   */
  readonly touch?: true;
  /**
   * It fails with `chance` unless its caster has `rank` or more in
   * `attributeId` (#2189): Withdraw Hexes' "50% failure chance with Divine
   * Favor 4 or less". Rolled as it finishes, a failure is paid for and
   * recharges, as a spell failed by Guilt, and does nothing else. Absent:
   * it never fails so.
   */
  readonly failChanceUnless?: FailChanceUnless;
  /**
   * GW1's "Health gain from Divine Favor is doubled for this spell"
   * (#1754): Healing Touch's. Absent: the normal bonus.
   */
  readonly divineFavorDoubled?: true;
  /**
   * Its activation times `multiplier` while `condition` holds for its
   * caster as the activation starts (#1916): Natural Healing's "activates
   * 50% faster if you are not enchanted". Absent: no such change.
   */
  readonly activationWhile?: ActivationWhile;
  /** Maximum distance to target, in world units. */
  readonly range: number;
  /** What must be selected, and whether the cast is legal. */
  readonly target: TargetRule;
  /** Who else is caught once it lands. Absent: only the target. */
  readonly area?: AreaRule;
  /** Set exactly when `type === "attack"` (ADR-0029). */
  readonly attack: AttackSkillRule | undefined;
  /** Set exactly when `type === "pet-attack"` (#1046); `attack` is then `undefined`. */
  readonly petAttack?: PetAttackRule;
  /**
   * A status the caster bears while activating it, gone the moment the
   * cast ends however it ends (#524): Healing Signet's armor loss.
   * Absent: none.
   */
  readonly whileActivating?: StatusId;
  /**
   * A spell that flies (#535): at cast completion it leaves the caster as
   * a led shot, and its effects and area land with it, or not at all if
   * it is dodged. Absent: it lands at once.
   */
  readonly projectile?: SkillProjectile;
  /** Absent: it needs no corpse. */
  readonly corpse?: CorpseRule;
  /**
   * The creature this skill brings while it is on its owner's bar (#1046),
   * as Charm Animal's "travels with you whenever you have Charm Animal
   * equipped". Absent: none. Such a skill is never cast in a match.
   */
  readonly companion?: CreatureTemplate;
  readonly effects: readonly SkillEffect[];
}

/** A skill that exploits a corpse (#466): Soul Feast, later wells and minions. */
export interface CorpseRule {
  /** The nearest fresh corpse within this of the caster, world units. */
  readonly radius: number;
  /**
   * `target`: nearest the cast's target instead, within `radius` of it
   * (#1583): Putrid Explosion's "the corpse nearest your target". Absent:
   * nearest the caster.
   */
  readonly near?: "target";
  /**
   * Every fresh corpse within `radius` of the caster, not the nearest
   * (#1915): Aura of the Lich's "exploit all fresh corpses in earshot".
   * It needs none: with none, the skill still goes off.
   */
  readonly all?: true;
  /**
   * `random`: one fresh corpse within `radius` of the caster, picked with
   * the match's rng as the use lands, not the nearest (#2268): Consume
   * Corpse's "exploit a random corpse". Not with `near` or `all`.
   */
  readonly pick?: "random";
  /**
   * A well's "or sacrifice 66% health" (#1730): with no fresh corpse in
   * reach as it resolves, the caster sacrifices this % of its max Health
   * and the skill goes off where it stands. Scaled by the skill's
   * attribute (#2268), as Necrotic Traversal's 30...20%. `undefined`: no
   * corpse, no use.
   */
  readonly elseSacrificePercent: Magnitude | undefined;
}

/** How a flying spell flies (#535). */
export interface SkillProjectile {
  /**
   * World units per second. GW1 publishes no spell speeds, so these are
   * this project's tuning.
   */
  readonly speed: number;
  /**
   * How many it fires at the one target (#1914), each its own flight and
   * dodge, its effects landing with each: Dancing Daggers' "three
   * daggers". Absent: one.
   */
  readonly shots?: number;
  /**
   * One shot at each target the area finds as it leaves, the primary
   * first, each landing the effects on its own victim and splashing no
   * one (#1914): Lava Arrows' "an arrow at up to 3 foes near the target".
   * Absent: one shot at the primary target, the area landing round it.
   */
  readonly spread?: true;
}

/**
 * An area a skill also hits (ADR-0018). Orthogonal to `target`: Fireball
 * is still a legal-single-enemy spell, with a splash.
 */
export type AreaRule = RadiusArea | PartyArea;

/** Everyone on a side within `radius` of the caster or the target (ADR-0018). */
export interface RadiusArea {
  readonly radius: number;
  /** Centred on the caster, or on the target it was cast at. */
  readonly origin: "caster" | "target";
  readonly affects: "enemies" | "allies" | "all";
  /** At most this many hit, the primary target included. */
  readonly maxTargets: number | undefined;
  /** Whether the caster can be caught in its own area. */
  readonly includesCaster: boolean;
}

/**
 * The caster and every living combatant on its team, at any distance and
 * through walls (#1013): Heal Party's "entire party". GW1's party is the
 * team here.
 */
export interface PartyArea {
  readonly origin: "party";
}

/* -------------------------------------------------------------------------- */
/* Simulation-facing combatant view                                            */
/* -------------------------------------------------------------------------- */

/**
 * What the skill engine needs to know about a combatant. Deliberately a
 * narrow interface rather than the full match entity: the engine does not
 * know about wire messages, peers, or rendering.
 */
export interface Combatant {
  readonly id: string;
  health: number;
  /** After morale (#843): the simulation sets it when morale moves. */
  maxHealth: number;
  energy: number;
  /** After morale (#843), as `maxHealth`. */
  maxEnergy: number;
  /**
   * Morale in percent (#843, GW1), in [`MORALE_FLOOR`, `MORALE_CEILING`]:
   * the death penalty below 0, a boost above. Kept across a respawn.
   */
  morale: number;
  /**
   * The team of the last foe whose damage or steal took its Health
   * (#2689), since it last died: the kill's credit, kept as the hit lands
   * so it outlives a hitter gone since, such as a minion. `undefined`:
   * none yet.
   */
  lastFoeTeam: number | undefined;
  /**
   * Maximum energy lost to overcast (#461), recovering over time; the
   * ceiling energy fills to is `maxEnergy − overcast`, and may be below 0.
   */
  overcast: number;
  /**
   * Energy regeneration before statuses, in pips (`ENERGY_PER_PIP`): the
   * weapon set in hand's, as `maxEnergy` is (#2007).
   */
  baseEnergyPips: number;
  /**
   * Units per adrenaline skill on the bar (#463), keyed like
   * `cast.rechargeRemaining`. Exactly the bar's adrenaline skills are keys,
   * set at 0 when the combatant is made, and a copy's while it stands (#469).
   */
  readonly adrenaline: Map<string, number>;
  /**
   * When this combatant was last in combat for its adrenaline (#828), in
   * seconds of match time: a blow or attack skill started, damage taken
   * from a foe, or adrenaline gained. Set when made and on a respawn;
   * `adrenalineLossSeconds` after it, every pool empties.
   */
  lastCombatAt: number;
  /** The bar it was made with (#914): what Power Block reads to disable a whole attribute. */
  readonly skillBar: SkillBar;
  /** Attribute ranks by attribute id; absent means rank 0. */
  readonly attributeRanks: ReadonlyMap<string, number>;
  /**
   * While a spell that borrows an attribute resolves (#1929), Signet of
   * Illusions': its own attribute `from` reads the rank in `to`. Set and
   * cleared around that resolution by `withRankLoan`; `null`
   * otherwise.
   */
  borrowedAttribute: { readonly from: string; readonly to: string } | null;
  /**
   * While a skill resolves (#1941), the attribute deltas of the statuses
   * its start spent, Glyph of Elemental Power's last spell's +2: set and
   * cleared around it by `withRankLoan`; empty otherwise.
   */
  heldAttributeDeltas: readonly AttributeDelta[];
  /** A spirit someone takes control of changes sides (#1965). */
  team: number;
  /** Set once health reaches 0; a dead combatant is skipped by the simulation. */
  dead: boolean;
  /** Active conditions, hexes and enchantments. */
  readonly statuses: StatusSet;
  /** In-progress cast and per-skill recharge; also the interrupt target. */
  readonly cast: CastState;
  /**
   * The weapon auto-attack in progress, if any (ADR-0026). Lives next to
   * `cast` because a cast pauses it and resets its swing.
   */
  attack: AttackState | undefined;
  /**
   * Seconds left lying down from a knockdown (#468); `0` standing. A
   * state of its own rather than a status, so nothing that removes
   * statuses can stand anyone up.
   */
  knockdownRemaining: number;
  /**
   * Seconds left invulnerable after a shrine raised it (#1208); `0` not.
   * Still a target, still healed, enchanted, knocked down and
   * interrupted: only health loss, hexes and conditions are refused
   * (`isInvulnerable`).
   */
  invulnerableRemaining: number;
  /**
   * Match times Soul Reaping last triggered (#530), at most the 3 that can
   * still count against the next. Kept across a respawn.
   */
  soulReapingTriggers: readonly number[];
  /**
   * The `seq` its next maintained enchantment gets (#837): one more than
   * its last, so its newest and its oldest can be told apart.
   */
  nextMaintainSeq: number;
  /**
   * Chain marks this combatant placed, by target id (#831): what its next
   * off-hand attack on each may follow.
   */
  readonly chainMarks: Map<string, ChainMark>;
  /**
   * It walked during the previous tick (#921): its position changed from
   * that tick's start to its end. Written for everyone at the end of each
   * tick, so it reads the same whoever resolves first, one tick late.
   * Knocked down, in aftercast, dead or walking into a wall: not moving.
   * A respawn or a reset clears it.
   */
  moving: boolean;
  /**
   * Its living minions, spirits (#1188) and pets (#1206), counted by the
   * simulation at the start of each tick: what Minion Master's, Shaman's
   * and Beastmaster's insignias read.
   */
  readonly controlled: Record<"minion" | "spirit" | "pet", number>;
  /**
   * Weapon, armor and rune effects of the weapon set in hand, already
   * resolved (ADR-0012, ADR-0036).
   *
   * Every set was resolved once before this combatant was built, and a
   * weapon swap only points this at another of them: the simulation's
   * swap is its one writer, and nothing is ever resolved again, which is
   * what guarantees a rune cannot be applied twice.
   */
  equipment: ResolvedEquipment;
  /**
   * A Guild Lord's Bodyguard cut and per-second cap on the Health it
   * loses (#1223); `undefined` for anyone else. The simulation sets it.
   */
  lossGuard: HealthLossGuard | undefined;
}

export interface SkillContext {
  readonly caster: Combatant;
  readonly target: Combatant | undefined;
  readonly rng: SimulationRng;
  /**
   * Combat numbers, threaded rather than imported.
   *
   * `game-core` must not pick a ruleset on the caller's behalf — the
   * whole point of the abstraction (brief §11) is that a balance
   * experiment is a different object, not a different build.
   */
  readonly rules: CombatRules;
  /**
   * Everyone in the match by id, where they stand (#885): what a splash
   * and "target is alone" read. Not a target list: who an area hits is
   * `resolveTargets`'.
   */
  readonly surroundings: Surroundings;
  /**
   * The skill the target just used, and the key it waits under (#469),
   * when a status's trigger answers that use (#949): what
   * `lengthen-recharge` lengthens. Absent elsewhere.
   */
  readonly usedSkill?: SlotSkill | undefined;
  /**
   * The centre of the `splash` the effect lands in (#2472), whom an
   * `energy-gained` count reads rather than the splash's target: Aneurysm's
   * adjacent foes lose what the foe it hit gained. Absent outside a splash.
   */
  readonly splashCentre?: Combatant | undefined;
  /**
   * The skill landing (#1511), when one does rather than a status's
   * trigger: what `disable-own-skills` `attribute` spares. Absent elsewhere.
   */
  readonly skillId?: string | undefined;
  /**
   * The corpse the skill landing exploited (#2268): where `shadow-step`
   * `corpse` goes. Absent when it exploited none.
   */
  readonly corpseId?: string | undefined;
  /**
   * The status whose trigger these effects are (#1473): what
   * `target-lacks-other-hex` does not count. Absent outside a trigger.
   */
  readonly firingStatusId?: StatusId | undefined;
  /**
   * Whole seconds the status whose end trigger these effects are was on
   * (#2321), or the ground pulse they are has been in effect, one a pulse
   * (#2459): what `held-seconds` counts. Absent elsewhere, where it counts 0.
   */
  readonly heldSeconds?: number | undefined;
  /**
   * Foes the attack landing hit (#2438): what `targets` counts. Absent
   * outside an attack, where it counts 0.
   */
  readonly targetsHit?: number | undefined;
  /**
   * Whom this use's `once` splashes have reached (#5828), by id: each adds
   * to it. Absent for a trigger, which is no use.
   */
  readonly splashedOnce?: Set<string> | undefined;
  /**
   * The profession of the skill, or of the status whose trigger fires
   * (#1464), whose effects these are: which `skillArmorPenetration` its
   * damage takes. Absent for what is no skill's.
   */
  readonly profession?: SkillProfession | undefined;
  /**
   * What the caster's statuses do to the skill landing (#1761):
   * `SkillResolution.own`. Absent for a trigger, which is no use.
   */
  readonly own?: OwnSkillBoost | undefined;
  /**
   * Whose attribute ranks scale the statuses these effects put on (#1976),
   * when not the caster's: Mirrored Stance's copy takes the foe's (#1965),
   * and a next-skill status its source's, as it landed (#2143). Damage
   * and stolen Health read them too (#2411): Order of Pain's bonus is
   * its Necromancer's, in whoever's hit.
   */
  readonly ranksFrom?: RankHolder | undefined;
}

/**
 * One body in `Surroundings`: a target candidate, and whether its corpse
 * was exploited (#1270), so a condition can ask for a fresh corpse.
 */
export interface SurroundingBody extends TargetCandidate {
  readonly corpseExploited: boolean;
}

/** Everyone in the match by id, where they stand (#885). */
export type Surroundings = ReadonlyMap<string, SurroundingBody>;
