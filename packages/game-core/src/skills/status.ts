/**
 * Conditions, hexes and enchantments (brief §12–§13).
 *
 * All three are *timed status effects* on a combatant and share one
 * lifecycle (apply → tick → expire/remove), so they share one
 * implementation parameterised by `category` rather than three parallel
 * systems that would inevitably drift apart. What differs between them is
 * genuine game rules, encoded as data here:
 *
 * - `condition`  — negative, applied by foes, removed by condition removal.
 * - `hex`        — negative, applied by foes, removed by hex removal.
 * - `enchantment`— positive, applied by allies, removed by enchantment removal/strip.
 * - `stance`     — positive, on yourself only, ended by stance removal (#465).
 * - `preparation`— on yourself only; changes your attacks while it lasts (#525).
 * - `glyph`      — on yourself only; changes your next spells, then is gone (#526).
 * - `shout`      — a shout's lingering effect (#524); no removal touches it.
 * - `chant`      — a chant's lingering effect (#758); no removal touches it.
 * - `weapon-spell`— a spell on an ally's weapon (#758), one at a time; not
 *   an enchantment, so enchantment removal leaves it.
 * - `form`       — a GW1 form on its caster (#1437), one at a time; not an
 *   enchantment, so no removal touches it. Its end stops what the bearer does.
 * - `skill-effect`— none of GW1's removable kinds: Healing Signet's armor
 *   loss while it is activated. No removal touches it either.
 *
 * Re-application does not stack duration (GW1-style): the longer of the
 * existing and incoming duration wins. That single rule is why a spammed
 * short condition cannot out-last one well-timed long one. An exclusive
 * category (`EXCLUSIVE_CATEGORIES`) is the exception: one at a time. A
 * hex or an enchantment is the other (#3981): recast at the same or a
 * higher rank it is newly cast, and at a lower one nothing changes.
 */

import { RANGE_SPELL } from "../distances.js";
import type { ArmorCondition } from "../equipment/insignias.js";
import { isElementalDamage, isPhysicalDamage, type DamageType } from "../equipment/types.js";
import { wieldsFor, type Weapon, type WeaponId } from "../equipment/weapons.js";
import type { ProfessionId } from "../professions.js";
import type { Vec2 } from "../vec2.js";
import type { SlotSkill } from "./cast-state.js";
import {
  isSpell,
  type AttackWeaponClass,
  type AttributeScaling,
  type Aura,
  type ChainRole,
  type Combatant,
  type ConditionalBonus,
  type CreatureTemplate,
  type Skill,
  type SkillEffect,
  type SkillType,
} from "./types.js";
import { statAt } from "./scaling.js";
import { COMMON_STATUSES, type CommonStatusId } from "./statuses/common.js";
import { WARRIOR_STATUSES, type WarriorStatusId } from "./statuses/warrior.js";
import { RANGER_STATUSES, type RangerStatusId } from "./statuses/ranger.js";
import { MONK_STATUSES, type MonkStatusId } from "./statuses/monk.js";
import { NECROMANCER_STATUSES, type NecromancerStatusId } from "./statuses/necromancer.js";
import { MESMER_STATUSES, type MesmerStatusId } from "./statuses/mesmer.js";
import { ELEMENTALIST_STATUSES, type ElementalistStatusId } from "./statuses/elementalist.js";
import { ASSASSIN_STATUSES, type AssassinStatusId } from "./statuses/assassin.js";
import { RITUALIST_STATUSES, type RitualistStatusId } from "./statuses/ritualist.js";
import { PARAGON_STATUSES, type ParagonStatusId } from "./statuses/paragon.js";
import { DERVISH_STATUSES, type DervishStatusId } from "./statuses/dervish.js";
import { ENVIRONMENT_STATUSES, type EnvironmentStatusId } from "./statuses/environment.js";

export type StatusCategory =
  | "condition"
  | "hex"
  | "enchantment"
  | "stance"
  | "preparation"
  | "glyph"
  | "shout"
  | "chant"
  /** A Paragon's echo (#1423): no removal touches one; only its end or a death does. */
  | "echo"
  | "weapon-spell"
  /**
   * A Ritualist's ashes (#1434), held while an item spell lasts. Nothing
   * removes them: every end is a drop, and fires its `ends` triggers.
   */
  | "item"
  | "form"
  | "skill-effect"
  /**
   * Ground the bearer stands in (#3027), GW1's environment effects. No
   * removal touches one; only its end or a death does, as an echo's.
   */
  | "environment";

/**
 * Categories of which a combatant has at most one at a time (GW1): a new
 * one ends whichever is up, the same one included, and starts at its full
 * duration.
 */
export const EXCLUSIVE_CATEGORIES: ReadonlySet<StatusCategory> = new Set([
  "stance",
  "preparation",
  "glyph",
  "weapon-spell",
  "item",
  "form",
]);

/**
 * The categories a recast replaces by rank, not by duration (#3981): GW1's
 * `Enchantment` notes, "If the current attribute rank is the same or
 * higher than the original, the enchantment will behave as if newly cast
 * at that value", and hexes alike.
 */
const RECAST_BY_RANK: ReadonlySet<StatusCategory> = new Set(["hex", "enchantment"]);

export type StatusId =
  | CommonStatusId
  | WarriorStatusId
  | RangerStatusId
  | MonkStatusId
  | NecromancerStatusId
  | MesmerStatusId
  | ElementalistStatusId
  | AssassinStatusId
  | RitualistStatusId
  | ParagonStatusId
  | DervishStatusId
  | EnvironmentStatusId;

/**
 * What renews a status (`StatusDefinition.renewsOn`, #2501):
 * - `chant-or-shout-ends`: a chant or a shout ends on the bearer (#1423),
 *   a refrain's "this echo is reapplied every time a chant or shout ends on you";
 * - `bearer-casts-spell`: the bearer casts a spell (#1614), Kinetic Armor's;
 * - `bearer-casts-spell-at-foe`: a spell at a foe (#2132), Lyssa's Aura's;
 *   one at the bearer itself or an ally renews nothing;
 * - `bearer-takes-elemental-damage`: the bearer loses Health to cold, fire,
 *   lightning or earth damage, after any block, Storm's Embrace's;
 * - `bearer-enchantment-ends`: another enchantment on it ends, removed,
 *   stripped or expired, Vow of Piety's. A death's ends count not.
 */
export type RenewEvent =
  | "chant-or-shout-ends"
  | "bearer-casts-spell"
  | "bearer-casts-spell-at-foe"
  | "bearer-takes-elemental-damage"
  | "bearer-enchantment-ends";

/** A status's modifiers that hold only while its bearer is under another (#1485). */
export interface WhileUnder {
  /**
   * The bearer must have a status, not this one, of one of these
   * categories or one of these ids (#1873): either list matching counts,
   * and one of the two is not empty. Toxicity's "Poisoned or Diseased".
   */
  readonly categories: readonly StatusCategory[];
  readonly statusIds: readonly StatusId[];
  readonly attackDurationMultiplier: number;
  readonly adrenalineGainFaster: number;
  /** Summed into the bearer's pips as the status's own (#1654): Resilient Weapon's. */
  readonly healthPips: StatusStat;
  /** Summed into the bearer's armor against every type, as the status's own (#1654). */
  readonly armorModifier: StatusStat;
  /**
   * The bearer's chance to miss with attacks, joined with its other
   * `attackMissChance`s as they join each other (#1732): Well of
   * Darkness's "hexed foes miss 50% of the time".
   */
  readonly attackMissChance: number;
  /** Summed into each of the bearer's blows as the status's own (#2501): Spirit's Strength's. */
  readonly attackDamageDelta: StatusStat;
  /** Multiplied into the bearer's speed as the status's own (#2501): Soldier's Speed's 15% more. */
  readonly moveSpeedMultiplier: number;
}

/** Health one pip of regeneration or degeneration is worth, per second (GW1). */
export const HEALTH_PER_PIP = 2;
/** Energy one pip of regeneration is worth, per second (GW1). */
export const ENERGY_PER_PIP = 1 / 3;
/** The most pips a net regeneration or degeneration can reach, either way (GW1). */
export const MAX_PIPS = 10;

/** A net pip count as it applies: clamped to `MAX_PIPS` either way. */
export function clampPips(pips: number): number {
  return Math.max(-MAX_PIPS, Math.min(MAX_PIPS, pips));
}

/**
 * A chance to block incoming attacks (#534): a blocked attack does nothing.
 * `against` says which attacks: melee blows, projectiles, or both. Spells
 * are never blocked. `attackSkillsOnly` (#1978): only an attack skill's
 * blow or shot, never a plain swing: Wary Stance's "block attack skills".
 */
export interface BlockRule {
  readonly chance: number;
  readonly against: "all" | "melee" | "projectile";
  readonly attackSkillsOnly?: true;
}

/**
 * A status stat (#1976): flat, or scaled by the rank of its source in an
 * attribute, as GW1 writes Endure Pain's "90...258 Health". The rank is
 * the one captured as the status lands (`ActiveStatus.ranks`), and is read
 * through `statAt`.
 */
export type StatusStat = number | { readonly scaling: AttributeScaling };

/**
 * A bond's share of hits on its bearer (#2291), sent to the status's
 * source: `share` of each hit `from` names, rounded down, then less
 * `reduction` for the source, never below 0. The bearer is spared the
 * whole share either way.
 */
export interface RedirectsDamage {
  readonly share: number;
  /** `physical`: a hit of a physical type; `attack`: a weapon blow, of any type. */
  readonly from: "physical" | "attack";
  readonly reduction: StatusStat;
}

/** An insignia's `ConditionalArmor`, its amount a `StatusStat` (#2278): Ward Against Harm's 12...24. */
export interface StatusConditionalArmor {
  readonly amount: StatusStat;
  /** Every one must hold; `[]` always does. */
  readonly conditions: readonly ArmorCondition[];
}

/** The ranks of a status none of whose stats scale (#1976). */
export const NO_RANKS: ReadonlyMap<string, number> = new Map();

/** The fields of a `StatusDefinition` that are a `StatusStat`. */
type StatusStatKey = {
  [K in keyof StatusDefinition]: StatusStat extends StatusDefinition[K] ? K : never;
}[keyof StatusDefinition];

/** Every `StatusStatKey`: a field widened to `StatusStat` must be listed here. */
const STATUS_STAT_KEYS: Readonly<Record<StatusStatKey, true>> = {
  healthPips: true,
  armorModifier: true,
  maxHealthBonus: true,
  maxHealthPerMaxEnergy: true,
  physicalDamageTakenBonus: true,
  attackDurationMultiplier: true,
  conditionDurationMultiplier: true,
  damageTakenMultiplier: true,
  healingMultiplier: true,
  adrenalineGainFaster: true,
  damageReduction: true,
  damageReductionFromWeakerFoe: true,
  damageReductionFromConditionedFoe: true,
  spellDamageTakenMultiplier: true,
  damagePerSecondCap: true,
  casterEnergyPerReduction: true,
  healthPipsPerCondition: true,
  criticalChanceBonus: true,
  attackDamageDelta: true,
  damageDealtMultiplier: true,
  energyPips: true,
  moveSpeedMultiplier: true,
  reversesNextDamage: true,
  nextDamageReduction: true,
  endsAfterTriggers: true,
  conditionsExpireFaster: true,
  enchantmentsExpireFaster: true,
  stancesExpireFaster: true,
};

/** The fields of an `OwnSkillModifier` that are a `StatusStat` (#2158). */
type OwnSkillStatKey = {
  [K in keyof OwnSkillModifier]: StatusStat extends OwnSkillModifier[K] ? K : never;
}[keyof OwnSkillModifier];

/** Every `OwnSkillStatKey`, as `STATUS_STAT_KEYS`. */
const OWN_SKILL_STAT_KEYS: Readonly<Record<OwnSkillStatKey, true>> = {
  energyPercentOff: true,
  energyDiscount: true,
  energySurcharge: true,
  activationMultiplier: true,
  activationSecondsLess: true,
  rechargeFaster: true,
  durationMultiplier: true,
  uses: true,
};

/** The fields of a `WhileUnder` that are a `StatusStat` (#2191). */
type WhileUnderStatKey = {
  [K in keyof WhileUnder]: StatusStat extends WhileUnder[K] ? K : never;
}[keyof WhileUnder];

/** Every `WhileUnderStatKey`, as `STATUS_STAT_KEYS`. */
const WHILE_UNDER_STAT_KEYS: Readonly<Record<WhileUnderStatKey, true>> = {
  attackDamageDelta: true,
  healthPips: true,
  armorModifier: true,
};

/** The attributes `id`'s scaled stats name, each once: what its source's ranks are read in. */
export function scaledStatAttributes(id: StatusId): readonly string[] {
  const definition = getStatusDefinition(id);
  const attributes = new Set<string>();
  for (const key of Object.keys(STATUS_STAT_KEYS) as StatusStatKey[]) {
    const stat = definition[key];
    if (stat !== undefined && typeof stat !== "number") {
      attributes.add(stat.scaling.attributeId);
    }
  }
  // Way of the Empty Palm's recharge share is its caster's (#2158).
  for (const modifier of definition.ownSkillModifiers) {
    for (const key of Object.keys(OWN_SKILL_STAT_KEYS) as OwnSkillStatKey[]) {
      const stat = modifier[key];
      if (stat !== undefined && typeof stat !== "number") {
        attributes.add(stat.scaling.attributeId);
      }
    }
  }
  // Teinai's Prison's degen is its caster's Water Magic (#2191).
  if (definition.whileUnder !== undefined) {
    for (const key of Object.keys(WHILE_UNDER_STAT_KEYS) as WhileUnderStatKey[]) {
      const stat = definition.whileUnder[key];
      if (typeof stat !== "number") {
        attributes.add(stat.scaling.attributeId);
      }
    }
  }
  // Reversal of Damage's and Mark of Protection's caps are their caster's (#2187),
  // Ward Against Harm's elemental armor (#2278), Retribution's cap (#2286),
  // Chilling Winds' lengthening (#2311), Illusionary Weaponry's damage (#2472),
  // Calculated Risk's cap (#2471) and Shadowy Burden's armor (#2502).
  for (const stat of [
    definition.reflectsNextDamage?.cap,
    definition.replacesMeleeBlows?.damage,
    definition.reflectsAttackDamage?.max,
    definition.attackBackfire?.max,
    definition.redirectsDamage?.reduction,
    definition.damageToHealing?.cap,
    definition.nextIncomingHexDurationMultiplier?.multiplier,
    ...definition.conditionalArmor.map(({ amount }) => amount),
    definition.resurrectionBonus?.healthPercent,
    definition.resurrectionBonus?.energyPercent,
    definition.sourceAttacks?.armorModifier,
  ]) {
    if (stat !== undefined && typeof stat !== "number") {
      attributes.add(stat.scaling.attributeId);
    }
  }
  // Anthem of Fury's strikes are its Paragon's, not the ally's (#2143),
  // and Keystone Signet's uses its Mesmer's (#2275).
  if (definition.nextSkill !== undefined) {
    scalingAttributes(definition.nextSkill, attributes);
  }
  // Auspicious Incantation's recharge and Energy are its Mesmer's (#2502).
  if (definition.nextSkillRule !== undefined) {
    scalingAttributes(definition.nextSkillRule, attributes);
  }
  // Glyph of Swiftness' count is its Elementalist's (#2453).
  if (definition.nextSpells !== undefined) {
    scalingAttributes(definition.nextSpells, attributes);
  }
  // Withering Aura's Weakness is its Necromancer's, not the ally's (#2411).
  for (const rider of [definition.onAttackHit, definition.onAttackBlocked]) {
    if (rider?.atSourceRanks === true) {
      scalingAttributes(rider, attributes);
    }
  }
  // Agony's pulse hurts at its Ritualist's rank, and costs the spirit so (#2275).
  if (definition.pulse !== undefined) {
    scalingAttributes(definition.pulse, attributes);
  }
  // Jagged Bones's horror stands up at its caster's rank (#1986).
  if (definition.replacedOnDeathBy !== undefined && definition.attribute !== undefined) {
    attributes.add(definition.attribute);
  }
  return [...attributes];
}

/**
 * Whether a recast at `incoming` ranks replaces the one up at `existing`
 * (#3981): when no attribute both name is lower. They name the ones its
 * stats scale in and its skill's (`statusRanks`), so Aegis compares its
 * Protection Prayers; one that names none is always replaced.
 */
export function recastReplaces(
  existing: ReadonlyMap<string, number>,
  incoming: ReadonlyMap<string, number>,
): boolean {
  return [...existing].every(([attributeId, rank]) => (incoming.get(attributeId) ?? rank) >= rank);
}

/** Every `scaling.attributeId` anywhere in `value`, into `into`. */
function scalingAttributes(value: unknown, into: Set<string>): void {
  if (typeof value !== "object" || value === null) {
    return;
  }
  const entries: [string, unknown][] = Object.entries(value);
  for (const [key, field] of entries) {
    if (
      key === "scaling" &&
      typeof field === "object" &&
      field !== null &&
      "attributeId" in field &&
      typeof field.attributeId === "string"
    ) {
      into.add(field.attributeId);
    } else {
      scalingAttributes(field, into);
    }
  }
}

export interface StatusDefinition {
  readonly id: StatusId;
  readonly name: string;
  readonly category: StatusCategory;
  /**
   * The profession of the skill that applies it (#845): "Dervish
   * enchantment" asks this. `undefined`: a condition or anything no
   * profession owns.
   */
  readonly profession: ProfessionId | undefined;
  /**
   * `block` holds only while the bearer is attacking (#2374), as
   * `target-attacking` counts it: Flashing Blades' "while attacking".
   */
  readonly blockWhileAttacking: boolean;
  /**
   * The attribute of the skill that applies it (#1765), as `profession`:
   * "if target foe is suffering from a Water Magic hex" asks this.
   * `undefined`: not tagged, which only Elementalist hexes are so far.
   */
  readonly attribute: string | undefined;
  /**
   * Health regeneration while active, in GW1 pips (`HEALTH_PER_PIP`):
   * negative degenerates. Every status's pips sum, clamped to
   * `MAX_PIPS` either way, and apply continuously, not in lumps.
   */
  readonly healthPips: StatusStat;
  /**
   * Health pips for each enchantment on the bearer, itself included,
   * counting at most `max` (#845): Mystic Regeneration. Summed with
   * `healthPips`. `undefined`: none.
   */
  readonly healthPipsPerEnchantment: PipsPerEnchantment | undefined;
  /**
   * Health pips for each condition, and for each hex, on the bearer
   * (#2189), recounted as they come and go: Melandru's Resilience's "+4
   * Health regeneration for each condition and hex"; Conviction's 1...3 a
   * condition scales (#2217). Summed with `healthPips`. 0: none.
   */
  readonly healthPipsPerCondition: StatusStat;
  readonly healthPipsPerHex: number;
  /**
   * Energy regeneration while active, in pips (`ENERGY_PER_PIP`), summed
   * with the base; at its source's rank where GW1's scales (#2328).
   */
  readonly energyPips: StatusStat;
  /** Energy pips for each condition, and for each hex, as `healthPipsPerCondition` (#2189). */
  readonly energyPipsPerCondition: number;
  readonly energyPipsPerHex: number;
  /** Flat armor modifier while active. */
  readonly armorModifier: StatusStat;
  /**
   * `armorModifier`, its own and its `whileUnder` one, holds only while
   * the bearer wields this weapon (#2335), as `criticalChanceBonusWeapon`:
   * Dwarven Battle Stance's "if you are wielding a hammer". Read per hit,
   * so a swap counts from the next one. `undefined`: whatever it wields.
   */
  readonly armorModifierWeapon: AttackWeaponClass | undefined;
  /**
   * Armor added against a hit only when its conditions hold (#1437), as
   * an insignia's: Avatar of Melandru's "+30 elemental armor".
   */
  readonly conditionalArmor: readonly StatusConditionalArmor[];
  /**
   * Armor added while the bearer is not moving (#921, `Combatant.moving`):
   * "Stand Your Ground!"'s +24.
   */
  readonly armorWhileStill: number;
  /**
   * Health per second healed while the bearer is moving (#921): "Fall
   * Back!"'s. A heal, so `healingMultiplier` scales it; not pips, so
   * outside `MAX_PIPS` and not regeneration.
   */
  readonly healthPerSecondWhileMoving: number;
  /**
   * Health per second healed, moving or not (#975): Spirit Light
   * Weapon's. A heal, like `healthPerSecondWhileMoving`: scaled by
   * `healingMultiplier`, outside `MAX_PIPS` and not regeneration.
   */
  readonly healthPerSecond: number;
  /**
   * Health per second healed on top of `healthPerSecond` while the bearer
   * is within earshot of a living spirit, any team's (#1064): Spirit Light
   * Weapon's "an additional 21 Health per second". A heal, as its sibling.
   */
  readonly healthPerSecondNearSpirit: number;
  /**
   * As `spellRechargeFaster`, for a spell the bearer finishes in earshot
   * of a spirit, any owner's (#2504): Ghostly Haste's 0.25. Proximity is
   * read as the recharge starts.
   */
  readonly spellRechargeFasterNearSpirit: number;
  /**
   * A penalty in the armor bonus pool (#763, #4085): Cracked Armor's 20.
   * The pool never takes armor below `ARMOR_PENALTY_FLOOR`, or below core
   * armor already under it. 0: none.
   */
  readonly armorReduction: number;
  /**
   * GW1's special armor (#4085): this status's armor is added after armor
   * penetration, outside the +25 bonus cap. Healing Signet's −40, Mantra
   * of Signets' +3, Barbed Arrows' −40; Shadowy Burden's, which rides its
   * caster's packets (`DamagePacket.armorModifier`).
   */
  readonly specialArmor: boolean;
  /**
   * Movement speed multiplier while active (1 = unaffected), at the
   * caster's rank where it scales (#2428): Burning Speed's 1.30...1.42.
   */
  readonly moveSpeedMultiplier: StatusStat;
  /**
   * A move speed multiplier that holds only while the bearer is enchanted
   * (#1955): Godspeed's 1.25. A boost, so `preventsSpeedBoosts` bars it;
   * a slow, Icy Shackles' 0.294 (#2453), it does not. 1: none.
   */
  readonly moveSpeedWhileEnchanted: number;
  /**
   * Every status's `moveSpeedMultiplier` above 1 counts as 1 while it
   * holds (#1745): Muddy Terrain's "speed boosts have no effect". Slows
   * still apply.
   */
  readonly preventsSpeedBoosts: boolean;
  /**
   * Its `moveSpeedMultiplier` breaks the +33% cap on stacked boosts
   * (#4095): Dash, Pious Haste and Burning Speed run at their own number.
   */
  readonly breaksSpeedCap: boolean;
  /**
   * Its bearer gains no adrenaline while it holds (#2287): Soothing
   * Images' "cannot gain adrenaline". What it holds already stays.
   */
  readonly preventsAdrenalineGain: boolean;
  /**
   * When it ends, for any reason, its caster Shadow Steps back to where it
   * stood when it put it up (#1826): GW1's "you return to your original
   * location". Not when it is replaced by a recast of itself: that one
   * returns to where this one's would have with `recastKeepsPoint`
   * (#1930), as Shadow Walk's "you will return to your original location
   * (from the first time you used the skill)", and to its own cast spot
   * without, as Shadow of Haste's. `skillId` is the skill the step back is
   * logged as. `undefined`: no return.
   */
  readonly returnsSource:
    { readonly skillId: string; readonly recastKeepsPoint: boolean } | undefined;
  /**
   * When it ends, for any reason, its caster Shadow Steps to the ally it
   * was cast on, and all its skills are disabled for `disableSeconds`
   * (#1930): Recall's "when Recall ends, you Shadow Step to that ally".
   * Only a maintained one knows its ally (`stepTargetId`). Not when it is
   * replaced by a recast of itself, nor with either of the two dead.
   * `skillId` is the skill the step is logged as. `undefined`: no step.
   */
  readonly stepsToTarget: { readonly skillId: string; readonly disableSeconds: number } | undefined;
  /**
   * Chance in [0, 1] that the bearer's *attacks* miss. Drawn from the
   * injectable simulation RNG, never Math.random (brief §35).
   */
  readonly attackMissChance: number;
  /**
   * What the bearer loses of its maximum health (deep wound's signature):
   * `fraction` of it, at most `cap`. `undefined`: none.
   */
  readonly maxHealthLoss: MaxHealthLoss | undefined;
  /**
   * Maximum health added while it lasts (#1359): Endure Pain's "an
   * additional 90...300 Health". Gaining it raises health by as much;
   * losing it clamps health to the maximum left, so the extra is lost.
   */
  readonly maxHealthBonus: StatusStat;
  /**
   * Maximum health added for each enchantment on the bearer, any source's,
   * counted live (#1873): Symbiosis's "+27...150 maximum Health" for each.
   * Summed into `maxHealthBonus`; losing an enchantment clamps health as
   * losing that does. 0: none.
   */
  readonly maxHealthBonusPerEnchantment: number;
  /**
   * Maximum health added for each point of the bearer's own maximum
   * Energy, read live (#2503): Energy Boon's 1...3. Gaining and losing it
   * go as `maxHealthBonus`'s. 0: none.
   */
  readonly maxHealthPerMaxEnergy: StatusStat;
  /**
   * Maximum energy added while it lasts (#1464): Mighty Was Vorizun's 30.
   * Gaining it raises only the ceiling; losing it clamps energy to the
   * ceiling left, as `maxHealthBonus` does health.
   */
  readonly maxEnergyBonus: number;
  /**
   * An aura's status lands only on a body holding an item (#2478):
   * Empowerment's "allies within its range holding an item". An item is
   * an `"item"` status, a Ritualist's ashes, or a carried flag or relic;
   * picking one up or dropping it puts the status on or takes it off the
   * next step, clamping as any lost bonus does.
   */
  readonly onlyWhileHoldingItem: boolean;
  /**
   * Damage the bearer's minions add to each hit (#1915), before armor,
   * as Order of Undeath's "your minions deal +3...13...16 damage".
   */
  readonly minionDamageBonus: number;
  /**
   * The share of its effective maximum Health, in %, the bearer loses each
   * time one of its minions lands a hit (#1915): Order of Undeath's 2%.
   * Health loss, not damage or sacrifice.
   */
  readonly minionHitHealthLossPercent: number;
  /**
   * A condition the bearer would gain goes to its closest living minion
   * instead (#1915), as Infuse Condition. None alive: it lands on the
   * bearer.
   */
  readonly redirectsConditionsToMinion: boolean;
  /**
   * Multiplier on the heals the bearer receives from skills (1 = unaffected),
   * by its source's rank (#2291): Life Attunement's 1.14...1.5.
   * Regeneration and life steal ignore it.
   */
  readonly healingMultiplier: StatusStat;
  /**
   * Multiplier on the bearer's weapon roll (#762): weakness's 0.34. An
   * attack skill's bonus damage is not scaled.
   */
  readonly weaponDamageMultiplier: number;
  /**
   * Multiplier on every damage the bearer deals (#2311), skill or weapon,
   * after its target's mitigation: Vengeance's 1.25. 1: none.
   */
  readonly damageDealtMultiplier: StatusStat;
  /**
   * The bearer dies when it ends, for any reason but its bearer's death
   * (#2311): Vengeance's "when Vengeance ends, that ally dies".
   */
  readonly killsBearerOnEnd: boolean;
  /**
   * The death `killsBearerOnEnd` deals leaves an exploited corpse (#2470):
   * Unyielding Aura's "that party member dies and leaves an exploited corpse".
   */
  readonly exploitsCorpseOnDeath: boolean;
  /** A death while the bearer holds it pays no death penalty (#2311), its end-death too. */
  readonly noDeathPenalty: boolean;
  /**
   * The bearer's death while it holds it kills its source too, sparing the
   * source the death penalty (#2479): Death Pact Signet's "the next time
   * that ally dies within 120 seconds, so do you". A dead source is left
   * as it is; a source that holds one of its own passes the death on.
   */
  readonly killsSourceOnDeath: boolean;
  /**
   * It ends on every bearer the moment its source dies (#4165): the hexes
   * the GW1 `Death` page lists, "automatically removed when the caster
   * dies", such as Life Siphon. Never on a caster-side status.
   */
  readonly endsOnSourceDeath: boolean;
  /**
   * A hex's caster half (#4167): its source holds this `linked` status
   * while any of its hexes of this id lives on a foe, Life Siphon's "you
   * gain +1...3 Health regeneration", its health pips once for each.
   * `undefined`: none.
   */
  readonly casterStatus: StatusId | undefined;
  /**
   * A hex's `casterStatus` (#4167): it has no timer of its own, and the
   * simulation holds it while its hexes live, stacked once for each.
   */
  readonly linked: boolean;
  /**
   * Percentage points of maximum Health and Energy added to what each
   * resurrection the bearer's skill brings back, each capped at 100 (#2479):
   * "We Shall Return!"'s "their fallen allies return with 10...75% more
   * Health and 5...50% more Energy". `undefined`: none.
   */
  readonly resurrectionBonus:
    { readonly healthPercent: StatusStat; readonly energyPercent: StatusStat } | undefined;
  /**
   * Damage added to each physical hit the bearer takes (#1064):
   * Winnowing's 4. After the attacker's side and before armor, fixed
   * "deals only N damage" hits included: it is on the victim, not on the
   * attack.
   */
  readonly physicalDamageTakenBonus: StatusStat;
  /**
   * The type elemental damage the bearer takes becomes, before armor is
   * read (#1745): Winter's "all elemental damage is cold damage instead".
   * Cold, fire, lightning and earth turn; physical and the rest stay.
   * After the attacker's `attackDamageType`, so Conflagration's fire
   * arrows are cold under Winter. `undefined`: none.
   */
  readonly elementalDamageTakenAs: DamageType | undefined;
  /**
   * The type physical damage the bearer takes becomes, before armor is
   * read (#2503): Stone Striker's "whenever you take physical damage,
   * that damage is converted to earth damage". `undefined`: none.
   */
  readonly physicalDamageTakenAs: DamageType | undefined;
  /**
   * The type the bearer's attacks deal, the weapon's roll included
   * (#1021): Staggering Force's and Dust Cloak's "your attacks deal
   * earth damage". An attack skill's own `damageType` (Spear of
   * Lightning) still wins. `undefined`: the weapon's.
   */
  readonly attackDamageType: DamageType | undefined;
  /**
   * `attackDamageType` holds only while the bearer wields this weapon
   * (#1455): Avatar of Grenth's "your scythe attacks deal dark damage".
   * `undefined`: whatever it wields.
   */
  readonly attackDamageTypeWeapon: AttackWeaponClass | undefined;
  /**
   * The type every physical packet the bearer deals becomes, attacks and
   * skills alike (#1873): Greater Conflagration's "all physical damage is
   * fire damage instead". After the bearer's `attackDamageType` and before
   * the victim's `elementalDamageTakenAs`, so armor reads the new type.
   * `undefined`: none.
   */
  readonly physicalDamageDealtAs: DamageType | undefined;
  /**
   * The type every elemental packet the bearer deals becomes, as
   * `physicalDamageDealtAs` does for physical (#2503): Stone Striker's
   * earth. `undefined`: none.
   */
  readonly elementalDamageDealtAs: DamageType | undefined;
  /**
   * Base armor penetration of the bearer's weapon attacks (#1519, #4085):
   * Sundering Weapon's "10% armor penetration". It joins the blow's and
   * Strength's: the highest counts. 0: none.
   */
  readonly attackArmorPenetration: number;
  /**
   * Bonus armor penetration of the bearer's weapon attacks (#4085):
   * Judge's Insight's "armor penetration +20%", added to the highest
   * base. 0: none.
   */
  readonly attackBonusArmorPenetration: number;
  /**
   * Added to each of the bearer's weapon blows before armor (#1654), a
   * plain swing's or an attack skill's, each blow of a dual attack:
   * Nightmare Weapon's "-10...50 damage". A blow never goes below 0.
   * Summed over statuses. 0: none.
   */
  readonly attackDamageDelta: StatusStat;
  /**
   * `attackDamageDelta` holds only while the bearer wields this weapon
   * (#1873): Favorable Winds' "arrows strike for +6 damage". `undefined`:
   * whatever it wields.
   */
  readonly attackDamageDeltaWeapon: AttackWeaponClass | undefined;
  /**
   * Added to the bearer's attributes in each scope (#762, #1941): weakness's
   * −1 to all, Glyph of Elemental Power's +2 to the elemental ones. A
   * negative one never lowers a rank bought at 0. Read through `rankOf`
   * alone (ADR-0019).
   */
  readonly attributeDeltas: readonly AttributeDelta[];
  /**
   * The bearer's rank in a set of attributes, whatever its sheet, runes
   * and deltas say (#1929): Wail of Doom's "all of target foe's
   * attributes are 0", Master of Magic's "your elemental attributes are
   * set to 13". The newest such status wins. Read through `rankOf`
   * alone. `undefined`: none.
   */
  readonly attributeSet: AttributeSet | undefined;
  /**
   * The bearer's next `uses` skills of `skillType` not of `attributeId`
   * scale with its rank in `attributeId` instead of their own attribute
   * (#1929): Signet of Illusions' "your next 3 non-Illusion spells use your
   * Illusion attribute". A skill spends one as it finishes. With no `uses`,
   * every one while it lasts (#2446): Symbolic Celerity's "all of your
   * signets use your Fast Casting attribute". `undefined`: none.
   */
  readonly borrowsAttribute: BorrowedAttribute | undefined;
  /**
   * Multiplier on the bearer's spell cast time; >1 is a penalty. Dazed
   * doubles it. A signet or any other skill that is not a spell ignores
   * it (#524).
   */
  readonly castTimeMultiplier: number;
  /**
   * Multiplier on the activation of every skill the bearer starts that is
   * not an attack skill (#1473): spells, signets, shouts and the rest.
   * Migraine's "takes 100% longer to activate skills" is 2. It stacks with
   * `castTimeMultiplier`: Dazed and Migraine make a spell 2.5× as long, GW1's
   * cap (#4089).
   */
  readonly skillActivationMultiplier: number;
  /**
   * GW1's daze (#546): applying it interrupts a spell the bearer is
   * casting, and so does every attack that lands on the bearer while it
   * lasts. Anything that is not a spell is left alone.
   */
  readonly interruptsSpells: boolean;
  /**
   * Multiplier on how long the bearer's attacks take, swings and attack
   * skills alike; <1 is faster (ADR-0029). "50% slower" is 1.5, as GW1
   * counts it.
   */
  readonly attackDurationMultiplier: StatusStat;
  /**
   * `attackDurationMultiplier` holds only while the bearer wields this
   * weapon (#2189), as `attackDamageTypeWeapon`: Rapid Fire's "you attack
   * 33% faster while wielding a bow". `undefined`: whatever it wields.
   */
  readonly attackDurationMultiplierWeapon: AttackWeaponClass | undefined;
  /**
   * Multiplier on how long a condition the bearer applies lasts (#2321),
   * by its source's rank, as Archer's Signet's "150% longer" is 2.5. Only
   * a condition an `apply-status` puts on; one transferred or spread keeps
   * its own. 1: none.
   */
  readonly conditionDurationMultiplier: StatusStat;
  /**
   * `conditionDurationMultiplier` holds only while the bearer's main hand
   * is this weapon as the condition lands (#2321): Archer's Signet's
   * "while wielding a bow". `undefined`: whatever it wields.
   */
  readonly conditionDurationMultiplierWeapon: AttackWeaponClass | undefined;
  /**
   * Upkeep pips each enchantment the bearer maintains costs (#2321):
   * Nature's Renewal's "maintained enchantments cost twice as much". The
   * highest on the bearer counts; 1: as any.
   */
  readonly upkeepMultiplier: number;
  /**
   * More Overcast a spell with Overcast of its own causes the bearer as it
   * finishes (#2321): Equinox's +10. Its own lands as it starts; an
   * interrupted or cancelled spell takes none. The highest on the bearer
   * counts; 0: none.
   */
  readonly overcastSurcharge: number;
  /**
   * A recast while it holds changes nothing (#2321): neither its duration
   * nor its source nor its ranks. Rising Bile ends 20 s after the first
   * cast, however often it is recast.
   */
  readonly ignoresReapplication: boolean;
  /**
   * Multiplier on how fast the bearer's shots fly (#1742): Read the
   * Wind's "your arrows move twice as fast" is 2. Read as each shot is
   * released, so one in flight keeps its speed; a melee blow and a spell
   * ignore it. 1: the weapon's speed.
   */
  readonly projectileSpeedMultiplier: number;
  /**
   * The bearer cannot start a spell (#1234): Shroud of Silence's "cannot
   * cast spells". A spell already being cast goes off; anything that is
   * not a spell is left alone.
   */
  readonly preventsSpells: boolean;
  /**
   * The bearer cannot attack (#1575): Obsidian Flesh's "cannot attack". It
   * starts no auto-attack, a queued one stops, and an attack skill is
   * refused before anything is paid. An attack skill already being used
   * goes off; a spell or a touch skill is left alone.
   */
  readonly preventsAttacks: boolean;
  /**
   * The bearer cannot start a resurrection skill (#1745): Frozen Soil's
   * "cannot activate resurrection skills". Refused before anything is
   * paid, as `preventsAttacks` refuses an attack skill; one already being
   * cast goes off.
   */
  readonly preventsResurrection: boolean;
  /**
   * A foe of the bearer cannot start a spell with the bearer as its target
   * (#1511): Spell Breaker's "cannot be the target of enemy spells". A cast
   * already started goes off; an area or a splash still reaches the
   * bearer, and an ally's spell or a foe's non-spell is left alone.
   */
  readonly untargetableByFoeSpells: boolean;
  /**
   * `untargetableByFoeSpells` holds only while the bearer is activating a
   * spell (#2189): Spell Shield's "while you are casting spells, foes
   * cannot target you with spells".
   */
  readonly whileCasting: boolean;
  /**
   * No other character, foe or ally, can start a spell with the bearer as
   * its target (#2207): Vow of Silence's "you cannot be the target of
   * spells". An area or a splash still reaches the bearer, as
   * `untargetableByFoeSpells`'s.
   */
  readonly untargetableBySpells: boolean;
  /**
   * A foe's spell whose chosen target is the bearer fails as it finishes
   * (#1951): Shadow Form's "hostile spells that target you fail". It is
   * paid for, ready again at once (#5828), and does nothing else.
   * Unlike `untargetableByFoeSpells` it may be started; an area or a
   * splash still reaches the bearer.
   */
  readonly foeSpellsFail: boolean;
  /**
   * Every blow at the bearer misses (#1951): Shadow Form's "attacks
   * against you miss", as a blind attacker's miss, never a block, so
   * nothing that answers a block fires.
   */
  readonly attacksAgainstMiss: boolean;
  /**
   * The bearer can hold no enchantment (#1732): Well of the Profane's
   * "stripped of all enchantments and cannot be the target of further
   * enchantments". Gaining it ends every enchantment on the bearer, its
   * triggers answering as for any removal; one applied later does not
   * land, and an enchantment spell is refused at it before anything is
   * paid, the bearer's own on itself included.
   */
  readonly preventsEnchantments: boolean;
  /**
   * The bearer cannot be the target of enchantments (#2479): Shadow
   * Shroud's. As `preventsEnchantments`, but strips nothing on gain: the
   * enchantments already on it stay.
   */
  readonly refusesEnchantments: boolean;
  /**
   * The bearer cannot use a shout or a chant (#1732): Well of Silence's.
   * Refused before anything is paid, as `preventsAttacks` refuses an
   * attack skill; one already used is not undone.
   */
  readonly preventsShoutsAndChants: boolean;
  /**
   * The bearer cannot use a signet (#2290): Ignorance's. Refused as
   * `preventsShoutsAndChants` refuses a shout; one already activating
   * finishes.
   */
  readonly preventsSignets: boolean;
  /**
   * The bearer cannot block an attack of the status's source (#1234):
   * Expose Defenses' "cannot block your attacks". Anyone else's still
   * rolls block.
   */
  readonly unblockableBySource: boolean;
  /**
   * A Blinded foe cannot block the bearer's attacks (#2134): Unseen Fury's
   * "you cannot be blocked by Blinded foes". Checked as the block is rolled.
   */
  readonly unblockableByBlinded: boolean;
  /**
   * The bearer cannot block at all (#1332): Rigor Mortis's "cannot block".
   * Every attack, melee or projectile, from anyone, rolls no block.
   */
  readonly preventsBlocking: boolean;
  /**
   * Seconds it starts again for when it runs out while the bearer is
   * moving (#1234): Enduring Toxin's "if that foe is moving when it would
   * end, it is renewed". Any other end is final. `undefined`: it ends.
   */
  readonly renewsWhileMoving: number | undefined;
  /** While active, a knockdown does nothing to the bearer (#468). */
  readonly preventsKnockdown: boolean;
  /**
   * As `preventsKnockdown`, but only a foe's knockdown (#2503): Balthazar's
   * Pendulum's "would be knocked down by a foe". An ally's, or the
   * bearer's own, still lands.
   */
  readonly preventsFoeKnockdown: boolean;
  /** It ends when it stops a knockdown (#845): Fleeting Stability. */
  readonly endsOnKnockdownPrevented: boolean;
  /**
   * A critical hit on the bearer deals a normal roll, not the weapon's
   * critical damage (#1329): Balanced Stance's "you do not suffer extra
   * damage from a critical attack". It is still a critical for the
   * attacker.
   */
  readonly ignoresCriticalDamage: boolean;
  /**
   * No blow the bearer lands is a critical hit (#2212): Dulled Weapon's
   * "cannot land critical hits", even a skill's that always crits. The
   * crit roll is still drawn, so the stream does not move.
   */
  readonly preventsCriticals: boolean;
  /**
   * No blow on the bearer is a critical hit (#2373): Stone Sheath's
   * "immune to critical hits", whatever the source. Unlike
   * `ignoresCriticalDamage`, the blow is no crit for the attacker
   * either, so nothing that rides a crit fires. The roll is still drawn.
   */
  readonly preventsCriticalHits: boolean;
  /**
   * The bearer's spells of this attribute have double the Divine Favor
   * bonus (#2453): Smiter's Boon's `monk.smiting-prayers`. Two copies
   * still double it once. `undefined`: none.
   */
  readonly divineFavorDoubledFor: string | undefined;
  /**
   * While it is up, its bearer projects this aura as a spirit does
   * (#2096): Protector's Defense's block for the allies adjacent to it.
   * `undefined`: none.
   */
  readonly projectsAura: Aura | undefined;
  /** The bearer's chance to block attacks; `undefined`: none. */
  readonly block: BlockRule | undefined;
  /**
   * `block` holds only while the bearer's health is below this share of
   * its maximum after a deep wound (#988): Shroud of Distress's "if you
   * are below 50% Health". `undefined`: at any health.
   */
  readonly blockBelowHealth: number | undefined;
  /**
   * `block` holds only while the bearer is under another status of one of
   * these categories or ids (#1978): Soldier's Defense's "while under the
   * effects of a shout or chant". `undefined`: always.
   */
  readonly blockWhileUnder: Pick<WhileUnder, "categories" | "statusIds"> | undefined;
  /**
   * `block` holds only against an attacker under a status of one of these
   * categories or ids when the blow is checked (#2432): Pensive
   * Guardian's "attacks from enchanted foes". `undefined`: any attacker.
   */
  readonly blockAttackerUnder: Pick<WhileUnder, "categories" | "statusIds"> | undefined;
  /** Added to the bearer's chance to land a critical hit (#988): Critical Eye's 0.13. */
  readonly criticalChanceBonus: StatusStat;
  /**
   * `criticalChanceBonus` holds only while the bearer wields this weapon
   * (#2275), as `attackDurationMultiplierWeapon`: Way of the Assassin's
   * "while wielding daggers", or while it holds any weapon but this one
   * (#2504), `not`: Way of the Master's "while holding a non-dagger
   * weapon", so never empty-handed. `undefined`: whatever it wields.
   */
  readonly criticalChanceBonusWeapon:
    AttackWeaponClass | { readonly not: AttackWeaponClass } | undefined;
  /**
   * `criticalChanceBonus` holds only against a victim of this kind
   * (#2320), read as the blow lands: "Fear Me!"'s "against foes that are
   * not moving". `undefined`: any victim.
   */
  readonly criticalChanceBonusVersus: "not-moving" | undefined;
  /**
   * What the attacks of this status's source against its bearer gain
   * (#2502): Siphon Strength's "all of your attacks against that foe have
   * an additional 50% chance of being a critical hit". Another attacker's
   * do not. `undefined`: none.
   */
  readonly sourceAttacks: SourceAttacks | undefined;
  /** Energy the bearer gains on each critical hit it lands, beyond Critical Strikes' (#988). */
  readonly energyPerCritical: number;
  /**
   * Health the bearer gains on each critical hit it lands (#1326): Way of
   * Perfection's. A gain, not a heal: no healing modifier touches it.
   */
  readonly healthPerCritical: number;
  /**
   * Each critical hit the bearer lands puts its remaining time back to
   * the duration it was applied with (#1315): Critical Defenses'.
   */
  readonly refreshesOnCritical: boolean;
  /**
   * What each critical hit the bearer lands does to its victim (#1975):
   * Dark Apostasy's strip. `effects` resolve with the bearer as caster
   * and the victim as target, logged as `skillId`. If they removed an
   * enchantment, the bearer pays `energyIfRemoved` Energy, or, short of
   * it, the status ends; the removal stands. `undefined`: none.
   */
  readonly onCriticalHit: CriticalHitRider | undefined;
  /**
   * It ends after this many incoming attacks, each a hit or a block
   * (#524); `undefined`: only its duration ends it. Counted on each
   * bearer's own status, so allies sharing a shout wear theirs out apart.
   */
  readonly endsAfterAttacks: number | undefined;
  /**
   * The bearer's next this many attacks cannot be blocked, and then it
   * ends (#1604): Guiding Hands'. One swing or one attack skill spends 1,
   * hit or miss, a cleave's and a double strike's blows included; a shot
   * keeps what it was released with. `undefined`: blocks as ever.
   */
  readonly unblockableAttacks: number | undefined;
  /**
   * It ends after this many of the bearer's attacks (#1916): Signet of
   * Strength's "your next 13 attacks". A hit, a miss and a block each
   * spend one, as `unblockableAttacks` does, a cleave's one swing too.
   * `undefined`: no such limit.
   */
  readonly endsAfterAttackCount: number | undefined;
  /**
   * Every attack of the bearer's cannot be blocked while it lasts, and
   * nothing is spent (#1654): Guided Weapon's. false: blocks as ever.
   */
  readonly attacksUnblockable: boolean;
  /**
   * `attacksUnblockable` holds only for an attack with this weapon class
   * (#2335), as `criticalChanceBonusWeapon`: Warrior's Cunning's "your
   * melee attacks", so never a bow shot or a thrown spear. `undefined`:
   * any attack.
   */
  readonly attacksUnblockableWeapon: AttackWeaponClass | undefined;
  /**
   * Effects on whoever the bearer's physical attacks hit while it lasts
   * (#525): a preparation's rider, as Apply Poison's poison. Applied
   * where a blow lands, swing, attack skill or arrow alike, never on a
   * miss or a block.
   */
  readonly onAttackHit: AttackHitRider | undefined;
  /**
   * Effects on whoever blocks one of the bearer's physical attacks while
   * it lasts (#1974), shaped as `onAttackHit`: Glass Arrows' Bleeding on
   * a foe that blocked an arrow. A miss is no block, so it adds nothing.
   */
  readonly onAttackBlocked: AttackHitRider | undefined;
  /**
   * It ends after this many of the bearer's hits with a weapon of
   * `weapon` (#939): Sand Shards' "the next 4 times you hit with a
   * scythe". Each victim a blow lands on is a hit, a cleave's included;
   * a blow of another weapon spends none. `undefined`: no such limit.
   */
  readonly endsAfterHits: EndsAfterHits | undefined;
  /**
   * What it does to the bearer's next spells (#526): each costs
   * `costReduction` less energy, and it ends once `count` spells have
   * started. `undefined`: spells leave it alone.
   */
  readonly nextSpells: NextSpells | undefined;
  /**
   * It spreads (#765): every living combatant adjacent to a bearer, on
   * either team, catches it, once per outbreak. Disease's signature.
   */
  readonly spreads: boolean;
  /**
   * Effects on whoever the bearer's next attack skill hits (#758): a
   * chant's rider, as Anthem of Flame's burning. It ends when that attack
   * skill resolves, hit, miss or block, and applies only on a hit.
   * `undefined`: attack skills leave it alone.
   */
  readonly nextAttackSkill: readonly SkillEffect[] | undefined;
  /**
   * More damage on the bearer's next attack skill's blows (#1505), in the
   * blow, read on each victim before it lands: Anthem of Envy's "+10...20
   * damage against foes with more than 50% Health". Spent as
   * `nextAttackSkill` is. `undefined`: attack skills leave it alone.
   */
  readonly nextAttackSkillBonus: ConditionalBonus | undefined;
  /**
   * What the bearer's next skills of a kind do for the bearer itself
   * (#1483): once a matching skill's use completes, its effects resolve
   * on the bearer, and it ends after `count` of them. An interrupted skill
   * and a weapon swing do not count. `undefined`: skills leave it alone.
   */
  readonly nextSkill: NextSkill | undefined;
  /**
   * How the bearer's next skill of a kind goes (#1505): it cannot be
   * interrupted, cannot be blocked, or costs less. Consumed as that skill
   * starts, before its cost is paid, and it ends then; an interrupt later
   * does not give it back. `undefined`: skills leave it alone.
   */
  readonly nextSkillRule: NextSkillRule | undefined;
  /**
   * It ends the moment the bearer attacks (#758): strikes a blow or
   * releases a shot, swing or attack skill alike. A weapon spell's price.
   */
  readonly endsWhenBearerAttacks: boolean;
  /**
   * It ends the moment the bearer makes a melee attack (#976): a swing or
   * a melee attack skill, hit, miss or block. A shot or a thrown spear
   * keeps it. Escape's price.
   */
  readonly endsWhenBearerAttacksInMelee: boolean;
  /**
   * It ends the moment the bearer starts moving (#2096): Protector's
   * Defense's "ends if you move". Being knocked down is not moving.
   */
  readonly endsWhenBearerMoves: boolean;
  /**
   * It ends the moment one of the bearer's attacks hits (#919): a blow
   * lands, swing, attack skill or arrow alike. A miss or a block keeps
   * it. Dark Escape's price.
   */
  readonly endsWhenBearerHits: boolean;
  /**
   * It ends the moment one of the bearer's attacks fails to hit (#1742):
   * a blow or arrow missed, was blocked, was dodged or struck a wall.
   * Seeking Arrows' "ends if you fail to hit".
   */
  readonly endsWhenBearerMisses: boolean;
  /**
   * It ends the moment the bearer uses a skill (#949), after its own
   * triggers have answered that use: Diversion's "the next time target
   * foe uses a skill". An interrupted or cancelled skill is not used.
   */
  readonly endsWhenBearerUsesSkill: boolean;
  /**
   * It ends the moment the bearer uses an adrenal skill (#1329), as
   * `endsWhenBearerUsesSkill` does for any: Disciplined Stance's "ends if
   * you use an adrenal skill".
   */
  readonly endsWhenBearerUsesAdrenalSkill: boolean;
  /**
   * It ends the moment the bearer uses a skill that costs no adrenaline
   * (#2180), as `endsWhenBearerUsesSkill` does for any: Battle Rage's
   * "ends if you use any non-adrenal skills".
   */
  readonly endsWhenBearerUsesNonAdrenalSkill: boolean;
  /**
   * It ends the moment the bearer uses a skill `nextSkillAnswers` does not
   * answer for this (#2411): Hexer's Vigor's "ends if you use a non-hex
   * skill". A plain swing is no skill and keeps it. `undefined`: none.
   */
  readonly endsWhenBearerUsesSkillNot: NextSkill["which"] | undefined;
  /**
   * It ends the moment the bearer starts an attack skill (#1869), before
   * that attack is timed, so the attack does not get its speed: Heket's
   * Rampage's "ends if you use an attack skill". A plain swing keeps it.
   */
  readonly endsWhenBearerUsesAttackSkill: boolean;
  /**
   * It ends, unspent, the moment the bearer starts a skill its
   * `nextSkillRule` does not answer (#1730): Glyph of Sacrifice's "ends
   * prematurely if you use a non-spell skill".
   */
  readonly endsWhenBearerUsesOtherSkill: boolean;
  /**
   * It ends the moment its source uses a skill on the bearer (#2282),
   * before that skill's effects resolve, so they never see it: Glimmering
   * Mark's "this hex ends if you use a skill that targets this foe".
   * Anyone else's skill leaves it.
   */
  readonly endsWhenSourceTargets: boolean;
  /**
   * It ends once one of its triggers has fired (#1022): Vengeful Weapon's
   * and Weapon of Remedy's "the next time". Ended where the trigger fires,
   * after its effects, logged as its expiry.
   */
  readonly endsWhenTriggered: boolean;
  /**
   * It ends the moment one of the bearer's attack skills hits (#956): a
   * plain swing or arrow keeps it, as does a miss or a block. Defensive
   * Anthem's price.
   */
  readonly endsWhenBearerHitsWithAttackSkill: boolean;
  /**
   * It ends the moment a new status of one of these categories lands on
   * the bearer (#919): Natural Stride's hex or enchantment. A refresh of
   * one already on it does not end it.
   */
  readonly endsWhenBearerGains: readonly ("hex" | "enchantment")[];
  /**
   * Statuses that never land on the bearer (#1455): Avatar of Grenth's
   * "you are immune to Disease". An apply or a spread does nothing, and
   * one already on the bearer ends as this one begins.
   */
  readonly immuneTo: readonly StatusId[];
  /**
   * Statuses that never land on the bearer, but unlike `immuneTo` one
   * already on it keeps running (#2373): Frigid Armor's "cannot be set
   * on fire". An apply or a spread is refused as `immuneTo` refuses it.
   */
  readonly refuses: readonly StatusId[];
  /**
   * Multiplier on the damage the bearer takes (#919): Frenzy's 1.6, Dark
   * Escape's 0.5. Applied to every damage packet after armor; health
   * loss and degeneration never pass through it.
   */
  readonly damageTakenMultiplier: StatusStat;
  /**
   * As `damageTakenMultiplier`, but on the first attack packet only that
   * lands on the bearer under it (#2362): Smoke Powder Defense's "the next
   * time you are struck, you take half damage", 0.5. Spent as that packet is
   * mitigated, so a second blow in the same tick takes it whole; a spell's
   * packet, or a blocked or missed attack, spends nothing. 1: none.
   */
  readonly attackDamageTakenMultiplier: number;
  /**
   * Taken off every damage packet the bearer takes, after armor and
   * `damageTakenMultiplier` (#1108): Call of Protection's 17. Never below 0.
   * Stoneflesh Aura's 1...31 by its caster's Earth Magic (#2453).
   */
  readonly damageReduction: StatusStat;
  /**
   * As `damageReduction`, by the bearer's rank in `attributeId` (#1592):
   * `perRank` a rank, at most `max`, Shield Stance's "reduced by 2 for each
   * rank of Strength (maximum 15)". Read as each packet lands, so a
   * Tactics-only bearer takes nothing off. `undefined`: none.
   */
  readonly damageReductionPerRank:
    { readonly attributeId: string; readonly perRank: number; readonly max: number } | undefined;
  /**
   * As `damageReduction`, but `n` times this off the `n`th packet the
   * bearer takes under it (#2190): Shield of Absorption's 5, 10, 15 ...
   * A recast starts the count again. `undefined`: none.
   */
  readonly damageReductionPerHitTaken: number | undefined;
  /**
   * As `damageReduction`, but off the next packet only that armor left
   * above 0, and then the status ends (#2428): Reverse Hex's 5...41.
   * `undefined`: none.
   */
  readonly nextDamageReduction: StatusStat | undefined;
  /**
   * As `damageReduction`, but only while the bearer is activating a skill
   * of `skillType` (#1827): Armor of Unfeeling's "10 base damage reduction
   * while casting binding rituals". Read as each packet lands, so it ends
   * the moment the activation finishes or is interrupted. `undefined`: none.
   */
  readonly damageReductionWhileCasting:
    { readonly skillType: SkillType; readonly amount: number } | undefined;
  /**
   * Damage from a dealer carrying a hex of `attributeId` is cut by
   * `fraction` (#1951): Mist Form's "33% less damage from foes under a
   * Water Magic hex". Read as each packet lands, after every other
   * mitigation; several multiply. `undefined`: none.
   */
  readonly damageReductionFromHexedSource:
    { readonly attributeId: string; readonly fraction: number } | undefined;
  /**
   * As `damageReductionFromHexedSource`, but from a dealer suffering status
   * `statusId` (#2222): "They're on Fire!"'s "29% less damage from foes
   * suffering from Burning". Read as each packet lands. `undefined`: none.
   */
  readonly damageReductionFromSourceWith:
    { readonly statusId: StatusId; readonly fraction: number } | undefined;
  /**
   * Taken off each packet a foe whose current Health is lower than the
   * bearer's deals (#2207): Intimidating Aura's "take 1...10 less damage
   * from foes with less Health than you". Compared as the packet lands;
   * equal Health takes nothing off. Never below 0. 0: none.
   */
  readonly damageReductionFromWeakerFoe: StatusStat;
  /**
   * Taken off each packet a foe suffering any condition deals (#2503):
   * Armor of Sanctity's "take 5...20 less damage from foes suffering from
   * a condition". Read as the packet lands. Never below 0. 0: none.
   */
  readonly damageReductionFromConditionedFoe: StatusStat;
  /**
   * Multiplier on the damage a spell skill deals the bearer (#2503): Veil
   * of Thorns's "5...35% less damage from spells", 0.95...0.65. Only a
   * spell's own packet; an attack, a degeneration or a spell's status's
   * trigger never. Read with `damageTakenMultiplier`. 1: none.
   */
  readonly spellDamageTakenMultiplier: StatusStat;
  /**
   * The most damage the bearer keeps in any one second (#2503): Angelic
   * Protection's "takes more than 250...80 damage per second, healed for
   * any damage over that amount". Damage over it, in a rolling second, is
   * healed at once; the window is the bearer's and is emptied when the
   * status ends. The lowest of several counts. `undefined`: none.
   */
  readonly damagePerSecondCap: StatusStat | undefined;
  /**
   * Damage of `type` the bearer takes is multiplied by `multiplier` (#1964):
   * Mantra of Flame's "fire damage you take is reduced by 45%", 0.55.
   * Read as each packet lands, after `damageTakenMultiplier`, of the type
   * as taken (after `elementalDamageTakenAs`). `undefined`: none.
   */
  readonly damageTypeTakenMultiplier:
    { readonly type: DamageType; readonly multiplier: number } | undefined;
  /**
   * The bearer is destroyed when this runs its time (#1827), as
   * `destroy-target-spirit` destroys: no corpse, no killer, no morale.
   * Signet of Ghostly Might's "After 10 seconds, that creature is
   * destroyed". Only a summoned creature is; a removal before its time,
   * or the bearer dying first, destroys nothing.
   */
  readonly destroysBearerOnExpiry: boolean;
  /**
   * Creatures a `take-control` takes are held by it (#2092): Verata's
   * Aura's foe minions, which go masterless once its bearer no longer has
   * it. Every `bondStatusId` names one of these.
   */
  readonly bindsCreatures: boolean;
  /**
   * A share of each qualifying hit on the bearer that its source takes
   * instead (#1108, #2291): Symbiotic Bond's half of a physical one, Life
   * Bond's half of an attack's. `undefined`: none.
   */
  readonly redirectsDamage: RedirectsDamage | undefined;
  /**
   * The share of each hit on the bearer, of any type, that its closest
   * living minion takes instead (#1986): Dark Bond's 0.75, rounded down.
   * No minion as it lands: the bearer takes it. 0: none.
   */
  readonly redirectsDamageToMinion: number;
  /**
   * What stands up where the bearer, a minion, dies (#1986): Jagged
   * Bones's Jagged Horror, for the minion's owner, at the level the
   * status's source's rank in its `attribute` makes, kept in its `ranks`.
   * Beside the minion's own replacement. A destroyed minion did not die:
   * none. `masterless`: Malign Intervention's horror (#2092), which rises
   * masterless where any bearer dies, a player too. `undefined`: none.
   */
  readonly replacedOnDeathBy:
    | {
        readonly creature: CreatureTemplate;
        readonly count: number;
        readonly masterless?: true;
      }
    | undefined;
  /**
   * The most of its max health the bearer can lose to one hit (#936):
   * Protective Spirit's 0.1. Applied last in `mitigate`, so it caps
   * every typed damage packet; degeneration and sacrifice are not hits.
   * `undefined`: no cap.
   */
  readonly maxDamageFractionPerHit: number | undefined;
  /**
   * What the bearer's `maxDamageFractionPerHit` costs its source (#2187):
   * Protective Bond's 6...3 Energy each time it actually takes something off a
   * hit. A source that cannot pay, or is dead or gone, ends the status and
   * that hit is not capped by it. `undefined`: the cap is free.
   */
  readonly casterEnergyPerReduction: StatusStat | undefined;
  /**
   * As `maxDamageFractionPerHit`, but only for an attack's blow (#1265):
   * Shelter's 0.1, after everything else in `mitigate`. A spell, life
   * steal and degeneration are not capped. `undefined`: no cap.
   */
  readonly attackDamageCapFraction: number | undefined;
  /** Taken off every life steal on the bearer (#1265): Union's 15. Never below 0. */
  readonly lifeStealReduction: number;
  /**
   * Every Health sacrifice the bearer makes is multiplied by this (#1979):
   * Awaken the Blood's 1.5. Not "lose N Health", which is no sacrifice. 1: none.
   */
  readonly sacrificeMultiplier: number;
  /**
   * A knockdown of the bearer lasts at least this long (#1265):
   * Earthbind's 3 s. `undefined`: as long as it says.
   */
  readonly knockdownMinSeconds: number | undefined;
  /**
   * The health the status's source loses each time the status changes an
   * outcome for its bearer (#1265): a protective spirit paying for its
   * protection, Shelter's 51 for a capped blow. Plain health loss, no
   * armor, and it can kill; a source already dead or gone pays nothing.
   * `undefined`: the protection is free.
   */
  readonly sourceLosesHealth: number | undefined;
  /**
   * The next damage or life steal the bearer would take heals it instead,
   * up to this much, and the status ends (#987): Reversal of Fortune's
   * 15...67, the cap at the caster's rank as it landed (#2428).
   * The whole packet is negated, after `mitigate`; degeneration and
   * sacrifice are neither. `undefined`: no reversal.
   */
  readonly reversesNextDamage: StatusStat | undefined;
  /**
   * The next damage the bearer would take is negated, its dealer takes
   * as much of the same type, up to the cap, from the status's source, and
   * the status ends (#2187): Reversal of Damage's 61. Any damage, attack or
   * spell, after `mitigate`; a packet mitigated to 0 does not spend it.
   * A dealer dead or gone takes nothing, the damage is still negated.
   * `undefined`: none.
   */
  readonly reflectsNextDamage: ReflectsNextDamage | undefined;
  /**
   * Each melee blow the bearer makes, a plain swing or an attack skill's,
   * neither hits nor fails to hit: no roll, no weapon damage, no
   * adrenaline and no on-hit effect, and its target takes this damage
   * instead (#2472): Illusionary Weaponry's "your melee attacks neither
   * hit nor fail to hit. Instead, Illusionary Weaponry deals 20...60
   * damage to your targets for each melee attack". Ranged blows are
   * untouched. `undefined`: blows are blows.
   */
  readonly replacesMeleeBlows: ReplacesMeleeBlows | undefined;
  /**
   * Every damage the bearer would take while it lasts heals it instead, up
   * to the cap a hit (#2187): Mark of Protection's 6...60. Not spent by a hit;
   * after `mitigate`, so a bond's cap comes first. `undefined`: none.
   */
  readonly damageToHealing: { readonly cap: StatusStat } | undefined;
  /**
   * The next damage or life steal that would kill the bearer is dropped
   * whole, and the status ends (#1789): Judge's Intervention's. After
   * invulnerability, a reversal, a bond's share and a guard; damage that
   * leaves the bearer alive passes and does not spend it. Its
   * `bearer-fatal-damage-negated` triggers fire at the dealer.
   */
  readonly negatesFatalDamage: boolean;
  /**
   * When the bearer's copy negates fatal damage, every other copy of it
   * that the same source put up ends (#1955): Angelic Bond's "then it ends
   * on all other allies". Ended where the negation drains.
   */
  readonly endsEverywhereWhenSpent: boolean;
  /**
   * A share of each attack's damage that hits the bearer goes back to the
   * attacker (#1754): Holy Wrath's. `undefined`: none.
   */
  readonly reflectsAttackDamage: ReflectsAttackDamage | undefined;
  /**
   * Each blow the bearer lands may turn back on it (#2471): Calculated
   * Risk's. `undefined`: none.
   */
  readonly attackBackfire: AttackBackfire | undefined;
  /**
   * Strikes of adrenaline the bearer gains on top of each hit it lands
   * (#936): "For Great Justice!"'s 1. Taking damage is not a hit.
   */
  readonly extraStrikesPerHit: number;
  /**
   * The bearer gains adrenaline this much faster (#1455), from hits,
   * damage taken and skills alike: Avatar of Balthazar's 0.25.
   */
  readonly adrenalineGainFaster: StatusStat;
  /**
   * Where `adrenalineGainFaster` reaches (#2180): `all` of it, or only
   * what the bearer's own blows earn, `attacks`, as Battle Rage's "gain
   * double adrenaline from attacks". GW1's multipliers are `attacks`
   * unless stated (#4163): only Focused Anger's reaches `all`.
   */
  readonly adrenalineGainFasterFrom: "all" | "attacks";
  /**
   * The share taken off the recharge of each spell the bearer finishes
   * (#938): Mantra of Recovery's 0.33. Read as the recharge starts, so
   * a recharge already running keeps its length when the status ends.
   */
  readonly spellRechargeFaster: number;
  /**
   * Added to the chance the bearer's swing strikes twice, capped at 1,
   * while it wields `doubleStrikeChanceBonusWeapon` (#2504): Locust's
   * Fury's 0.5 "while using daggers". 0: none.
   */
  readonly doubleStrikeChanceBonus: number;
  readonly doubleStrikeChanceBonusWeapon: AttackWeaponClass | undefined;
  /**
   * The share taken off the recharge of each skill the bearer finishes,
   * of any type (#1539): Serpent's Quickness's 0.33. Read as
   * `spellRechargeFaster` is; with a type's own share, the larger counts.
   */
  readonly skillRechargeFaster: number;
  /**
   * Multiplier on the base Energy cost of every skill the bearer uses
   * (#1745): Quickening Zephyr's "cost 30% more of the base Energy" is
   * 1.3. Several multiply; the base is scaled and rounded half up before
   * Expertise, a glyph or a chant takes anything off. 1: unaffected.
   */
  readonly energyCostMultiplier: number;
  /**
   * Energy the bearer loses each time it pays for a skill or starts a
   * plain swing (#3027), never below 0: quicksand's "lose 1 Energy each
   * time you attack or use a skill". 0: none.
   */
  readonly energyLossOnAction: number;
  /**
   * Health the bearer loses each time it pays for a skill (#3028), one
   * costing nothing too, but not for a plain swing: tainted water's 15.
   * Health loss, not damage nor sacrifice, so it can kill. 0: none.
   */
  readonly healthLossOnSkill: number;
  /**
   * The share taken off the recharge of each binding ritual the bearer
   * finishes (#1064): Weapon of Quickening's 0.33, read as
   * `spellRechargeFaster` is.
   */
  readonly bindingRitualRechargeFaster: number;
  /**
   * The share taken off the recharge of each enchantment of `profession`
   * the bearer finishes (#1455), flash ones included: Avatar of Lyssa's
   * 0.5 for Dervish enchantments. Read as `spellRechargeFaster` is; with
   * it, the larger share counts. `undefined`: none.
   */
  readonly enchantmentRechargeFaster: EnchantmentRechargeFaster | undefined;
  /**
   * How the bearer's own skills of a kind go while it lasts (#1761):
   * Divine Spirit's "Monk spells cost 5 less Energy", Practiced Stance's
   * "preparations recharge 50% faster and last longer". `[]`: none.
   */
  readonly ownSkillModifiers: readonly OwnSkillModifier[];
  /**
   * Armor penetration added to the damage of each of the bearer's skills
   * of `profession` (#1464): Cruel Was Daoshen's 0.1 for Ritualist skills.
   * A weapon blow, a creature's attack and degeneration are not skills.
   * Added to the skill's own, at most 1 in all. `undefined`: none.
   */
  readonly skillArmorPenetration: SkillArmorPenetration | undefined;
  /**
   * Nothing interrupts the bearer's casts while it lasts (#1464): Tranquil
   * Was Tanasen's. The interrupting skill's other effects still land; a
   * knockdown still cancels the cast.
   */
  readonly uninterruptible: boolean;
  /**
   * Stops an interrupt of the bearer's cast or swing (#1964), checked
   * after `uninterruptible`, which spends nothing. `once`: Mantra of
   * Concentration's "the next time you would be interrupted, you are not",
   * and it ends. `pay-energy`: Mantra of Resolve's, `amount` Energy a
   * stop, and with less the status ends and the interrupt lands.
   * `lose-enchantment`: Pious Concentration's (#2503), one of the bearer's
   * `profession` enchantments a stop, the newest; with none, the status
   * ends and the interrupt lands. A knockdown is no interrupt and goes by.
   * `undefined`: none.
   */
  readonly interruptGuard: InterruptGuard | undefined;
  /**
   * The bearer's conditions run out this much faster (#1464): Pure Was Li
   * Ming's 0.5 takes `dt × 1.5` off each a tick. Hexes and enchantments
   * keep their rate. At the ranks it was put on with: Recovery's 20...50%
   * (#2477).
   */
  readonly conditionsExpireFaster: StatusStat;
  /** As `conditionsExpireFaster`, for its hexes (#2291): Peace and Harmony's 0.9. */
  readonly hexesExpireFaster: number;
  /**
   * As `conditionsExpireFaster`, for its enchantments (#2373), at the
   * ranks it was put on with: Air of Disenchantment's 1.5...3.
   */
  readonly enchantmentsExpireFaster: StatusStat;
  /** As `enchantmentsExpireFaster`, for its stances (#2373): Mark of Insecurity's. */
  readonly stancesExpireFaster: StatusStat;
  /**
   * Multiplier on how long a hex takes to cast on the bearer (#944): Holy
   * Veil's 2. Read once, as the cast begins; an instant hex stays instant.
   */
  readonly incomingHexCastTimeMultiplier: number;
  /**
   * The next hex of `attribute` that lands on the bearer lasts `multiplier`
   * times as long, by its source's rank (#2311), and this is spent:
   * Chilling Winds' "the next Water Magic hex ... lasts 25...100% longer".
   * `undefined`: none.
   */
  readonly nextIncomingHexDurationMultiplier: NextIncomingHexDuration | undefined;
  /**
   * Multiplier on how long an ally's spell takes to cast on the bearer
   * (#1955): "Help!"'s 0.5. Not the bearer's own spell, nor a foe's. Read
   * once, as the cast begins.
   */
  readonly incomingAllySpellCastTimeMultiplier: number;
  /**
   * Multiplier on how long a spell of the status's source takes to cast
   * on the bearer (#2459): Stolen Speed's "Spells you cast that target
   * these foes take 50% less time to cast", 0.5. Nobody else's spell,
   * nor one aimed elsewhere. Read once, as the cast begins.
   */
  readonly sourceSpellCastTimeMultiplier: number;
  /**
   * Energy off each enchantment cast on the bearer (#1975): Air of
   * Enchantment's 10. Taken off last, after the caster's own discounts
   * and glyphs, never below 1; a cost already at 1 or less stays. Only a
   * single-target enchantment whose chosen target is the bearer, any
   * caster's, the bearer's own on itself too. 0: none.
   */
  readonly enchantmentsOnBearerCostLess: number;
  /**
   * Damage added to each spirit's attack that hits the bearer (#1270):
   * Painful Bond's 18. Armor-ignoring, on the same blow; a missed or
   * blocked one adds nothing.
   */
  readonly damageFromSpiritAttacks: number;
  /**
   * The next hex about to land on the bearer fails, and the status ends
   * (#1403): Hex Breaker's. Its caster takes `damage`, typeless, from the
   * bearer, logged as `skillId`. Only the hex is stopped: the rest of the
   * spell lands. `undefined`: hexes land.
   */
  readonly breaksNextHex: { readonly damage: number; readonly skillId: string } | undefined;
  /**
   * The next spell the bearer finishes on a target of this side fails, and
   * the status ends (#1475): Guilt's and Mistrust's foe, Shame's ally. The
   * spell is paid for, ready again at once (#5828), and does nothing
   * else. `undefined`: spells go off.
   */
  readonly failsNextSpell: FailsNextSpell | undefined;
  /**
   * The next this many touch skills a foe uses on the bearer fail, and
   * the status ends after the last (#1966): "Can't Touch This!". Each is
   * paid for and ready again at once, as a failed spell. `undefined`: they land.
   */
  readonly failsFoeTouchSkills: number | undefined;
  /**
   * Every whole second it has been on the bearer, a pulse of growing
   * damage from its source hits the source's foes near it, and the bearer
   * if it says so (#1501): Wastrel's Demise's, or Balthazar's Aura's on an
   * ally (#1754). `undefined`: none.
   */
  readonly damagePulse: DamagePulse | undefined;
  /**
   * Every `everySeconds` it has been on the bearer, its effects run from
   * its source on the bearer (#2187): Spotless Mind's hex removal every
   * 5 s. The first at `everySeconds`, not at once; none past its
   * duration. `undefined`: none.
   */
  readonly pulse: EffectPulse | undefined;
  /**
   * Whenever one of these happens, its remaining time is back to the
   * duration it was applied with (#2501). Empty: never.
   */
  readonly renewsOn: readonly RenewEvent[];
  /**
   * As it would expire, it gets its full duration again, from the same
   * source at the same ranks, while the bearer holds another hex (#2501):
   * Recurring Insecurity's "if that foe has another hex when Recurring
   * Insecurity would end, it is reapplied". Not a new application: nothing
   * answering one fires. A removal ends it for good. `undefined`: never.
   */
  readonly reappliesOnExpiryIf: { readonly bearerHasOtherHex: true } | undefined;
  /**
   * It ends once its triggers have fired this many times (#1423): Finale
   * of Restoration's "the next 5 times", at the ranks it landed with,
   * rounded (#2438): Harrier's Grasp's "1...3 times". `undefined`: no
   * such limit.
   */
  readonly endsAfterTriggers: StatusStat | undefined;
  /**
   * Multiplier on the duration of a chant or a shout applied to the bearer
   * while it lasts (#1423): Enduring Harmony's 1.5. One already up keeps
   * the time it has, and one applied keeps its longer time after this
   * ends.
   */
  readonly chantShoutDurationMultiplier: number;
  /**
   * Modifiers it adds only while the bearer holds another status of one
   * of its categories (#1485): Soldier's Fury's "if you are under the
   * effects of a chant or a shout". `undefined`: none.
   */
  readonly whileUnder: WhileUnder | undefined;
  /**
   * It does nothing while the bearer holds another status of one of
   * these categories (#1916): Brutal Weapon's "as long as the bearer is
   * under no enchantments". Its time runs on. `undefined`: always counts.
   */
  readonly suppressedWhileUnder: readonly StatusCategory[] | undefined;
  /**
   * What it does when its bearer does something (#469): Backfire's damage
   * on each spell the bearer finishes. Applied by whoever put it on.
   */
  readonly triggers: readonly StatusTrigger[];
}

/**
 * Something that happens to the bearer that a status answers (#469):
 * it casts a spell, attacks, gains a condition it did not have (#887), or
 * the status itself ends, for any reason but a refresh or a reset (#887).
 * Or (#935) it completes any skill, lands a hit, or loses health to
 * physical damage. `expires` is only the end of its duration (#944):
 * Patient Spirit's "unless it ends prematurely". Or (#1022) it loses
 * health to damage or life steal from a foe. Or (#1329) it blocks a melee
 * or a projectile attack: only the status that blocked answers. Or
 * (#1332) one of its blows fails to hit.
 */
export type StatusTriggerEvent =
  | "bearer-casts-spell"
  | "bearer-attacks"
  /**
   * The bearer begins an attack (#1593), before it resolves: an attack
   * skill as its activation begins, a plain swing at its blow, before an
   * arrow leaves or the blow lands. Fired by the simulation. What answers
   * may cancel it (`cancel-attack`); a cancelled blow never `attacks`.
   */
  | "bearer-attack-begins"
  | "bearer-uses-skill"
  /**
   * A hex the bearer put on a foe landed, new or renewed (#1951): once per
   * foe, an area hex's too, of `StatusTrigger.appliedHex`'s attributes.
   * Elemental Flame's "whenever you apply an Elemental hex". Recorded on
   * the hexed foe, and fired at the drain, at it.
   */
  | "bearer-applies-hex"
  | "bearer-hits"
  /**
   * One of the bearer's blows did not land (#1332): it missed on a roll
   * (blind, Price of Failure) or the victim blocked it. A blow that never
   * reached, its victim dead, gone or dodging, is not a fail. Recorded,
   * and fired at the drain, as hits are.
   */
  | "bearer-fails-to-hit"
  | "bearer-takes-physical-damage"
  /** As `bearer-takes-physical-damage`, for elemental damage (#2453): Ward of Weakness. */
  | "bearer-takes-elemental-damage"
  /**
   * The bearer lost health to damage from anyone, or to degeneration
   * (#2499): any packet through `applyDamage`, and every tick its
   * degeneration takes health. Amity's "ends if that foe takes damage".
   * Sacrifice and life steal are neither.
   */
  | "bearer-takes-damage"
  /**
   * The bearer lost health to damage or life steal from a foe (#1022):
   * any typed packet through `applyDamage`, or a `stealLife`, whose dealer
   * is on the other team. Degeneration, sacrifice and a reversed packet are
   * neither. Recorded with the dealer, and fired at the drain, as hits are.
   */
  | "bearer-takes-damage-from-foe"
  /**
   * One packet of damage or one life steal, from anyone, took the bearer
   * from at least `StatusTrigger.healthBelow` of its effective maximum
   * Health to below it (#1789): Watchful Intervention's "the next time
   * damage drops target ally's Health below 25%". Health loss and
   * degeneration are not damage. Recorded with the dealer, the offender
   * when there is one, and fired at the drain; a status waiting to answer
   * one does not answer another.
   */
  | "bearer-health-drops-below"
  /**
   * The bearer's status that negates fatal damage (#1789) dropped a
   * killing packet and ended: only that status's triggers fire, at the
   * dealer, the offender when there is one. Recorded, and fired at the
   * drain.
   */
  | "bearer-fatal-damage-negated"
  /**
   * An attack by a foe hit the bearer (#1464): a swing, an attack skill or
   * an arrow that landed, never a miss or a block. Recorded with the
   * attacker, who is the offender, and fired at the drain, as damage from a
   * foe is. Vengeful Was Khanhei's.
   */
  | "bearer-hit-by-attack"
  /**
   * A foe's blow, shot or spell is aimed at the bearer (#2095): once for
   * each blow or shot as it resolves, before its blind, block and damage
   * rolls, so a miss and a block count; once for each spell whose chosen
   * target is the bearer, as it finishes, before anything fails it. An
   * area spell with no chosen target never counts. Recorded with the
   * foe, the offender, and fired at the drain. Sliver Armor's.
   */
  | "bearer-targeted-by-foe"
  /**
   * A skill's heal effect landed on the bearer (#1913), its amount above
   * 0, an overheal at full Health too: Soul Bind's. Pips, regeneration,
   * life steal and Divine Favor's bonus are no such heal. Recorded with
   * the healer, the offender, and fired at the drain, as damage from a
   * foe is.
   */
  | "bearer-healed-by-skill"
  /**
   * The bearer blocked a melee or a projectile attack (#1329), and the
   * status holding the trigger is the one whose share the block roll fell
   * in. Recorded with the attacker, who is the offender, and fired at the
   * drain, as damage from a foe is.
   */
  | "bearer-blocks-melee"
  | "bearer-blocks-projectile"
  /**
   * The bearer blocked any attack, melee or projectile, by any status
   * (#1403): every status on it that answers fires, not only the one that
   * blocked. Defile Defenses'. Recorded with the block.
   */
  | "bearer-blocks"
  /**
   * The bearer's skill was interrupted, by any source (#1473): an
   * interrupt effect, Dazed or a hit that breaks an easily interrupted
   * cast. A knockdown is no interrupt. Recorded with the interrupter,
   * the offender, and fired at the drain, as damage from a foe is.
   * Frustration's.
   */
  | "bearer-interrupted"
  /**
   * The bearer was knocked down, by any source (#1873): a new knockdown,
   * not one stopped, and never one on a body already down. Brambles'.
   * Recorded with the triggers that answered, and fired at the drain.
   */
  | "bearer-knocked-down"
  /**
   * The bearer sacrificed Health and lived (#2275), once per sacrifice
   * whatever its size: a `sacrifice-health`, a well's or corpse skill's
   * "or sacrifice", an Infuse Health. Masochism's. Health loss that is no
   * sacrifice does not answer. Recorded with the triggers that answered,
   * and fired at the drain.
   */
  | "bearer-sacrifices-health"
  /**
   * A knockdown on the bearer was stopped by a status that ends when it
   * stops one (#1955): "Brace Yourself!"'s. Recorded with the triggers of
   * the statuses that ended on it, and fired at the drain.
   */
  | "bearer-knockdown-prevented"
  /**
   * A hex or an enchantment landed on the bearer, new or renewed (#1403):
   * Soul Barbs'. A refresh that changes nothing is no gain, and the status
   * gained never answers its own landing. Recorded with the triggers that
   * answered and the gained status's source, and fired at the drain.
   */
  | "bearer-gains-hex-or-enchantment"
  /** As `bearer-gains-hex-or-enchantment`, for an enchantment only: Scourge Enchantment's. */
  | "bearer-gains-enchantment"
  /**
   * An enchantment on the bearer ended (#1437), for any reason but the
   * bearer's death: expiry, a strip, its own rule. Once per enchantment
   * lost, of `StatusTrigger.profession` if it names one: Avatar of
   * Melandru's "whenever you lose a Dervish enchantment". Recorded with the
   * triggers that answered, and fired at the drain.
   */
  | "bearer-loses-enchantment"
  /**
   * The bearer created a creature (#1316): a spirit or a minion, once for
   * each, as it enters the world. A pet is charmed, not created. Fired by
   * the simulation from the summon itself, with the creature.
   */
  | "bearer-creates-creature"
  | "bearer-gains-condition"
  /**
   * A condition on the bearer ended (#1475), expired or removed, for any
   * reason but the bearer's death: once per condition lost. A refresh is
   * no loss. Fragility's. Recorded with the triggers that answered, and
   * fired at the drain.
   */
  | "bearer-loses-condition"
  /**
   * A chant or a shout ended on the bearer (#1423), for any reason but a
   * refresh: its duration, an "ends when" rule or a removal. Every status
   * still on the bearer that answers it fires, in `active` order; a dead
   * bearer's have ended with it. An echo's.
   */
  | "bearer-chant-or-shout-ends"
  /**
   * The bearer has no energy left (#1583): checked each step, after
   * upkeep, so it fires every step it stays at 0 until the status ends.
   * Wither's "if target foe's Energy reaches 0", which ends when triggered.
   * A dead bearer never answers.
   */
  | "bearer-energy-empty"
  /**
   * The bearer's whole Energy dropped to 0 (#1956): checked as
   * `bearer-energy-empty`, when it is below 1 and had at least 1 at the
   * last check, so once per drop. Famine's "reaches 0 Energy".
   * A dead bearer never answers.
   */
  | "bearer-energy-drops-empty"
  /**
   * The status's source used a skill on the bearer (#2290), as
   * `endsWhenSourceTargets` sees it, before that skill's effects resolve.
   * Anyone else's skill does not answer; `usedSkill` filters it, the used
   * skill as `usedSkill`: Mind Wrack's "whenever you use a non-hex Mesmer
   * skill targeting this foe". Fired by the simulation from the use.
   */
  | "source-targets-bearer"
  /**
   * The status's living source and its living bearer are more than the
   * trigger's `apartBeyond` apart (#2504): checked each step, by the
   * simulation, after everyone has moved. Scorpion Wire's "the next time
   * you and target foe are more than 75' apart", which ends when triggered.
   */
  | "source-bearer-apart"
  /**
   * The bearer died while it was on (#1762): only what a death ends,
   * never an expiry or a removal earlier in the same tick. GW1's "if
   * target foe dies while hexed with this". `ends` and `ends-early`
   * answer a death too.
   */
  | "bearer-dies"
  | "ends"
  /**
   * It ended before its time ran out (#1421): stripped, cut short by its
   * own rule, or its bearer died. GW1's "if this enchantment ends
   * prematurely". A refresh is no end.
   */
  | "ends-early"
  | "expires";

/**
 * `StatusDefinition.damagePulse` (#1501). Pulse `k`, at `k` whole
 * seconds since the status was applied, deals `damage + growth × (k − 1)`.
 * A status that ends between pulses deals no partial one, and a renewal
 * starts the count again at 1.
 */
export interface DamagePulse {
  /** The first pulse's damage. */
  readonly damage: number;
  /** Added to each pulse after the first. */
  readonly growth: number;
  readonly type: DamageType;
  /** The source's foes within this of the bearer are hit. */
  readonly radius: number;
  /** Whether the bearer is hit too (#1754): a hex's is, an ally's enchantment's is not. */
  readonly hitsBearer: boolean;
  readonly skillId: string;
}

/** `StatusDefinition.pulse` (#2187). */
export interface EffectPulse {
  readonly everySeconds: number;
  /** Run from the status's source on the bearer, at its ranks as it landed (#2275). */
  readonly effects: readonly SkillEffect[];
  readonly skillId: string;
  /**
   * The source loses this much Health, as a protective spirit's charge,
   * for each pulse that cost the bearer Health (#2275): Agony's "the
   * spirit loses 3...10 Health for each foe hurt". A pulse that hurt
   * nobody costs nothing. `undefined`: none.
   */
  readonly chargesSourcePerHit?: StatusStat;
  /**
   * As `chargesSourcePerHit`, for each pulse that healed the bearer
   * (#2477): Rejuvenation's "loses 3...10 Health for each party member
   * healed". A bearer at full Health is not healed and costs nothing.
   */
  readonly chargesSourcePerHeal?: StatusStat;
}

/** `StatusDefinition.reflectsNextDamage` (#2187). */
export interface ReflectsNextDamage {
  readonly cap: StatusStat;
  readonly skillId: string;
}

/** `StatusDefinition.replacesMeleeBlows` (#2472). */
export interface ReplacesMeleeBlows {
  /** Typeless, at the status's ranks as it landed. */
  readonly damage: StatusStat;
  /** The skill the damage is reported as. */
  readonly skillId: string;
}

/** What a melee blow deals instead of hitting (#2472): `StatusSet.meleeBlowReplacement`'s. */
export interface MeleeBlowReplacement {
  readonly damage: number;
  readonly skillId: string;
}

/** A `damagePulse` that came due on the bearer (#1501): what it deals, from whom. */
export interface StatusPulse {
  readonly id: StatusId;
  readonly sourceId: string;
  readonly damage: number;
}

/** Within a hair, as a swing is: twenty additions of 0.05 fall just short of 1. */
const PULSE_EPSILON = 1e-6;

/** A status this close to its end is over: dt sums drift, and 3 s lasted a 61st tick (#5813). */
const DURATION_EPSILON = 1e-6;

/** `StatusDefinition.nextIncomingHexDurationMultiplier` (#2311). */
export interface NextIncomingHexDuration {
  /** The hex's `StatusDefinition.attribute`. */
  readonly attributeId: string;
  readonly multiplier: StatusStat;
}

/**
 * `StatusDefinition.reflectsAttackDamage` (#1754). Each foe's attack that
 * hits the bearer costs that attacker `min(share × damage the bearer
 * took, max)` damage of `type`, from the status's source, logged as
 * `skillId`; a blow that took nothing reflects nothing. `max` scales by
 * the ranks it was put on with, as Retribution's 5...20 (#2286). After
 * `times` reflections the status ends; `undefined`, never, as
 * Retribution's, which lasts while maintained. A reflection is no attack, so it is never
 * reflected again, and one at an attacker dead or gone does not count.
 */
export interface ReflectsAttackDamage {
  readonly share: number;
  readonly max: StatusStat;
  readonly type: DamageType;
  readonly times: number | undefined;
  readonly skillId: string;
}

/**
 * `StatusDefinition.attackBackfire` (#2471). Each blow the bearer lands
 * rolls `chance`; on success the struck target takes nothing and the
 * bearer takes what the target would have, after the target's armor,
 * up to `max`, which scales by the ranks it was put on with. A miss or a
 * block rolls nothing. The backfire is no hit on the bearer.
 */
export interface AttackBackfire {
  readonly chance: number;
  readonly max: StatusStat;
}

/** `StatusDefinition.skillArmorPenetration` (#1464). */
export interface SkillArmorPenetration {
  readonly share: number;
  readonly profession: ProfessionId;
}

/** `StatusDefinition.interruptGuard` (#1964). */
export type InterruptGuard =
  | { readonly kind: "once" }
  | { readonly kind: "pay-energy"; readonly amount: number }
  | { readonly kind: "lose-enchantment"; readonly profession: ProfessionId };

/** `StatusDefinition.failsNextSpell` (#1475). */
export interface FailsNextSpell {
  /**
   * Which spells it catches, by the side of the spell's chosen target:
   * one on the other team from the bearer, or one on its own, the bearer
   * included when it targeted itself. A spell with no chosen target, a
   * "you" spell, a well or a ward, never matches.
   */
  readonly on: "foe-targeted" | "ally-targeted";
  /** Applied with the status's source as caster and the bearer as target. */
  readonly effects: readonly SkillEffect[];
  /** What the failure is logged as. */
  readonly skillId: string;
}

/** Which of the bearer's own skills a modifier touches (#1761). All set fields must match. */
export interface OwnSkillFilter {
  /** `spell` is any `isSpell` type. */
  readonly type: SkillType | "spell" | undefined;
  readonly attributeId: string | undefined;
  readonly profession: ProfessionId | undefined;
  /** Attack skills of one of these chain roles (#2134), as Way of the Empty Palm's. */
  readonly chainRoles: readonly ChainRole[] | undefined;
  /** Attack skills of this weapon (#2189), as Expert Focus's "your bow attack skills". */
  readonly weapon: AttackWeaponClass | undefined;
  /** Only skills that target a foe (#2311), as Iron Mist's "Air Magic spells that target a foe". */
  readonly targetsFoe: boolean;
  /**
   * Only half-ranged skills (#2501), as Deadly Haste's "half-ranged
   * spells": half spell range, at someone other than the user.
   */
  readonly halfRange: boolean;
  /** Only skills that target their user (#2501), as Signet of Mystic Speed's "self-targeting". */
  readonly targetsSelf: boolean;
  /** No flash enchantment (#2501): Signet of Mystic Speed's are instant already. */
  readonly notFlash: boolean;
}

/** `StatusDefinition.ownSkillModifiers` (#1761). */
export interface OwnSkillModifier {
  readonly filter: OwnSkillFilter;
  /**
   * The Energy the skill costs as its base (#1886), even one with no cost
   * of its own, as Primal Echoes' "signets cost 10 Energy"; then raised,
   * cut and discounted as any. `undefined`: its own.
   */
  readonly energyBase: number | undefined;
  /** Energy off the cost, never below `energyFloor`. 0: none. */
  readonly energyDiscount: StatusStat;
  /**
   * The least a discount leaves (#1886); a cost already below it is left
   * alone, as Energizing Wind's "minimum cost 10 Energy". 1: never below 1.
   */
  readonly energyFloor: number;
  /** Energy on the cost after the discount (#1886), as Roaring Winds'. 0: none. */
  readonly energySurcharge: StatusStat;
  /** On activation time, by its source's rank (#2291). 1: none. */
  readonly activationMultiplier: StatusStat;
  /**
   * Seconds off the activation time, after every multiplier, never below
   * 0 (#1975): Jaundiced Gaze's "casts 1 second faster". 0: none.
   */
  readonly activationSecondsLess: StatusStat;
  /** The share taken off the recharge, as `spellRechargeFaster`. 0: none. */
  readonly rechargeFaster: StatusStat;
  /**
   * `rechargeFaster` answers only a use that finished (#5812), as Mantra of
   * Inscriptions' "signets you successfully activate": not one interrupted.
   */
  readonly rechargeFasterIfFinished: boolean;
  /**
   * The share the recharge grows by once `rechargeFaster` is off (#1886),
   * as Energizing Wind's "recharge 25% slower". 0: none.
   */
  readonly rechargeSlower: number;
  /** On the duration of every status the skill applies, to anyone. 1: none. */
  readonly durationMultiplier: StatusStat;
  /** On every heal the skill does. 1: none. */
  readonly healMultiplier: number;
  /**
   * `healMultiplier` leaves the Divine Favor bonus alone (#2446), as
   * Healer's Boon's 50% more. Healer's Covenant's 20% less is the bonus's too.
   */
  readonly sparesDivineFavor: boolean;
  /** Its cast is not easily interrupted (#1966), as Trapper's Focus's traps. */
  readonly notEasilyInterrupted: boolean;
  /** Overcast its user takes as each use begins (#2311), as Iron Mist's 2. 0: none. */
  readonly overcastPerUse: number;
  /**
   * The share of the skill's base cost taken off before `energyDiscount`,
   * rounded half up (#2501): Attuned Was Songkai's "cost 5...50% of the
   * base Energy". Every one's adds. 0: none.
   */
  readonly energyPercentOff: StatusStat;
  /**
   * It holds only while the bearer holds an item (#2501), as
   * `caster-holds-item` reads it: Renewing Memories' "while holding an item".
   */
  readonly whileHoldingItem: boolean;
  /**
   * Skills it answers before the status ends, rounded at the bearer's
   * ranks as it lands (#2478): Soul Twisting's "1...3". `undefined`: as
   * long as the status lasts.
   */
  readonly uses: StatusStat | undefined;
}

/**
 * What every matching `OwnSkillModifier` on a caster does to one use of a
 * skill (#1761), taken as it is paid for and kept by the cast: discounts
 * and surcharges add, multipliers multiply, the highest base, floor
 * and recharge shares count, and any one's "not easily interrupted".
 */
export interface OwnSkillBoost {
  readonly energyBase: number | undefined;
  readonly energyDiscount: number;
  readonly energyFloor: number;
  readonly energySurcharge: number;
  readonly activationMultiplier: number;
  readonly activationSecondsLess: number;
  readonly rechargeFaster: number;
  /** `rechargeFaster` for a use interrupted or knocked down: without the `rechargeFasterIfFinished` ones (#5812). */
  readonly rechargeFasterCancelled: number;
  readonly rechargeSlower: number;
  readonly durationMultiplier: number;
  readonly healMultiplier: number;
  /** On the Divine Favor bonus: the `healMultiplier`s that do not spare it (#2446). */
  readonly favorHealMultiplier: number;
  /** Any of them says so. */
  readonly notEasilyInterrupted: boolean;
  /** Every one's, summed. */
  readonly overcast: number;
  /** The share of the base cost off (#2501), every one's summed. */
  readonly energyPercentOff: number;
}

/** A use no `OwnSkillModifier` touched. */
export const NO_OWN_SKILL_BOOST: OwnSkillBoost = {
  energyBase: undefined,
  energyDiscount: 0,
  energyFloor: 1,
  energySurcharge: 0,
  activationMultiplier: 1,
  activationSecondsLess: 0,
  rechargeFaster: 0,
  rechargeFasterCancelled: 0,
  rechargeSlower: 0,
  durationMultiplier: 1,
  healMultiplier: 1,
  favorHealMultiplier: 1,
  notEasilyInterrupted: false,
  overcast: 0,
  energyPercentOff: 0,
};

/** Whether `skill` is one `filter` names (#1761). */
export function ownSkillAnswers(filter: OwnSkillFilter, skill: Skill): boolean {
  const type =
    filter.type === undefined ||
    (filter.type === "spell" ? isSpell(skill.type) : skill.type === filter.type);
  return (
    type &&
    (filter.attributeId === undefined || skill.attributeId === filter.attributeId) &&
    (filter.profession === undefined || skill.profession === filter.profession) &&
    (filter.chainRoles === undefined ||
      (skill.attack?.chain !== undefined && filter.chainRoles.includes(skill.attack.chain.role))) &&
    (filter.weapon === undefined || skill.attack?.weapon === filter.weapon) &&
    (!filter.targetsFoe || skill.target === "single-enemy") &&
    (!filter.halfRange || (skill.target !== "self" && skill.range === RANGE_SPELL / 2)) &&
    (!filter.targetsSelf || skill.target === "self") &&
    (!filter.notFlash || !skill.flash)
  );
}

/** Own skills a status answers as it lands at `ranks` (#2478): its first `uses`, rounded. */
function ownSkillUses(
  definition: StatusDefinition,
  ranks: ReadonlyMap<string, number>,
): number | undefined {
  const uses = definition.ownSkillModifiers.find(({ uses }) => uses !== undefined)?.uses;
  return uses === undefined ? undefined : Math.round(statAt(uses, ranks));
}

/**
 * What `active`'s modifiers do to a use of `skill` now (#1761), each
 * scaled number at its own status's ranks (#2158), Energy whole. The
 * floor is the highest of theirs, so one of 0 (#2189), Expert Focus's,
 * holds only alone.
 */
export function ownSkillBoost(active: readonly ActiveStatus[], skill: Skill): OwnSkillBoost {
  // Renewing Memories' (#2501), as `caster-holds-item` reads it.
  const holding = active.some(({ id }) => getStatusDefinition(id).category === "item");
  const answering = active
    .flatMap(({ id, ranks }) =>
      getStatusDefinition(id).ownSkillModifiers.map((modifier) => ({ modifier, ranks })),
    )
    .filter(
      ({ modifier }) =>
        ownSkillAnswers(modifier.filter, skill) && (!modifier.whileHoldingItem || holding),
    );
  if (answering.length === 0) {
    return NO_OWN_SKILL_BOOST;
  }
  return answering.reduce<OwnSkillBoost>(
    (boost, { modifier, ranks }) => ({
      energyBase:
        modifier.energyBase === undefined
          ? boost.energyBase
          : Math.max(boost.energyBase ?? 0, modifier.energyBase),
      energyDiscount: boost.energyDiscount + Math.round(statAt(modifier.energyDiscount, ranks)),
      energyFloor: Math.max(boost.energyFloor, modifier.energyFloor),
      energySurcharge: boost.energySurcharge + Math.round(statAt(modifier.energySurcharge, ranks)),
      activationMultiplier:
        boost.activationMultiplier * statAt(modifier.activationMultiplier, ranks),
      activationSecondsLess:
        boost.activationSecondsLess + statAt(modifier.activationSecondsLess, ranks),
      rechargeFaster: Math.max(boost.rechargeFaster, statAt(modifier.rechargeFaster, ranks)),
      rechargeFasterCancelled: modifier.rechargeFasterIfFinished
        ? boost.rechargeFasterCancelled
        : Math.max(boost.rechargeFasterCancelled, statAt(modifier.rechargeFaster, ranks)),
      rechargeSlower: Math.max(boost.rechargeSlower, modifier.rechargeSlower),
      durationMultiplier: boost.durationMultiplier * statAt(modifier.durationMultiplier, ranks),
      healMultiplier: boost.healMultiplier * modifier.healMultiplier,
      favorHealMultiplier: modifier.sparesDivineFavor
        ? boost.favorHealMultiplier
        : boost.favorHealMultiplier * modifier.healMultiplier,
      notEasilyInterrupted: boost.notEasilyInterrupted || modifier.notEasilyInterrupted,
      overcast: boost.overcast + modifier.overcastPerUse,
      energyPercentOff: boost.energyPercentOff + statAt(modifier.energyPercentOff, ranks),
    }),
    { ...NO_OWN_SKILL_BOOST, energyFloor: 0 },
  );
}

/** `StatusDefinition.enchantmentRechargeFaster` (#1455). */
export interface EnchantmentRechargeFaster {
  readonly share: number;
  readonly profession: ProfessionId;
}

export interface StatusTrigger {
  readonly on: StatusTriggerEvent;
  /**
   * Applied with the status's source as caster, on `target`: the bearer
   * (Backfire's damage), or the source itself (Parasitic Bond's heal, #887).
   * Or `offender` (#1022): the bearer turns on the foe whose damage or
   * steal set it off. The bearer is the effects' caster and that foe their
   * target, so "that ally steals ... from that foe" heals the bearer, and a
   * `remove-status` with `from: "caster"` strips the bearer.
   * Or `created` (#1316): the bearer is the effects' caster and the
   * creature it just created their target, so a splash centres on it.
   * Or `gained-source` (#1403): the status's source turns on whoever put
   * the gained hex or enchantment on the bearer, as Scourge Enchantment
   * hurts the enchanter.
   * Or `source-on-offender` (#1789): the status's source turns on the
   * offender, with its own ranks, as Judge's Intervention smites whoever
   * struck the killing blow.
   * Or `healer` (#1913): the status's source turns on whoever healed the
   * bearer, only a foe of the source's, as Soul Bind hurts the healer.
   * Or `hexed-foe` (#1951): the bearer turns on the foe its hex just
   * landed on, as Elemental Flame sets it on fire.
   * Or `skill-target` (#2282): the status's source turns on whoever the
   * bearer's skill was used on, as Zealot's Fire burns round that ally.
   */
  readonly effects: readonly TriggerEffect[];
  readonly target:
    | "bearer"
    | "source"
    | "offender"
    | "created"
    | "gained-source"
    | "source-on-offender"
    | "healer"
    | "hexed-foe"
    | "skill-target";
  /**
   * On `bearer-attacks`, `bearer-hits` and `bearer-fails-to-hit` only
   * (#1354, #1359, #2133): it fires only for an attack made with a weapon
   * of this class in the bearer's main hand, as Hundred Blades' "whenever
   * you attack with a sword". On `bearer-hit-by-attack` too (#2313), for
   * the attacker's weapon: Tainted Flesh's "anyone striking those allies
   * in melee".
   * `melee` is any weapon that strikes in melee, never a bow nor a thrown
   * spear: Warrior's Endurance's "each time you hit with a melee attack".
   * Absent: any attack.
   */
  readonly weapon?: AttackWeaponClass;
  /**
   * On `bearer-hits` only (#2432): it fires only for a hit of an attack
   * skill of this chain role, as Way of the Lotus's "the next time you hit
   * with a dual attack skill". Absent: any hit.
   */
  readonly chainRole?: ChainRole;
  /**
   * On `bearer-blocks` only (#1549): it fires only for a blocked attack of
   * this kind, whichever status's share the roll fell in, as Riposte's
   * "block the next melee attack". Absent: any block.
   */
  readonly blocked?: "melee" | "projectile";
  /**
   * On `bearer-loses-enchantment` only (#1437): it fires only for an
   * enchantment of this profession's (`StatusDefinition.profession`).
   * Absent: any enchantment.
   */
  readonly profession?: ProfessionId;
  /**
   * On `bearer-takes-damage-from-foe` only (#1540): it fires only for
   * damage of this type, never for a life steal, as Mark of Rodgort's
   * "whenever each foe is struck for fire damage"; `elemental` (#2133),
   * any of cold, fire, lightning or earth, as Storm Chaser's; `physical`
   * (#2286), any of slashing, piercing or blunt, as Essence Bond's. Absent:
   * any damage or steal.
   */
  readonly damageType?: DamageType | "elemental" | "physical";
  /**
   * On `bearer-takes-damage-from-foe` only (#1931): it fires only while the
   * bearer is using a skill, never mid-swing nor idle, as Spinal Shivers'
   * "whenever target foe is struck for cold damage while using a skill".
   * Absent: whatever the bearer is doing.
   */
  readonly whileUsingSkill?: true;
  /**
   * On `bearer-takes-damage-from-foe` only (#1754): it fires only for one
   * packet of damage that took more than this much health, never for a
   * life steal, as Spirit Bond's "whenever target ally takes more than 50
   * damage". Absent: any damage or steal.
   */
  readonly minDamage?: number;
  /**
   * On `bearer-health-drops-below`, and only there (#1789): the share of
   * the bearer's effective maximum Health, in (0, 1), the packet must take
   * it below, from at least that.
   */
  readonly healthBelow?: number;
  /**
   * On `source-bearer-apart`, and only there (#2504): the distance the
   * source and the bearer must be more than apart.
   */
  readonly apartBeyond?: number;
  /**
   * On `bearer-hit-by-attack` only (#2134): it fires only for a hit by the
   * status's source, and with `chainRole`, only by an attack skill of that
   * role, as Mark of Instability's "the next time you hit target foe with a
   * dual attack". Absent: any foe's hit.
   */
  readonly hitBy?: { readonly fromSource: true; readonly chainRole?: ChainRole };
  /**
   * On `bearer-applies-hex`, and only there (#1951): the hex's attribute
   * must be in `attributes`, as Elemental Flame's "Elemental hex".
   */
  readonly appliedHex?: { readonly attributes: AttributeScope };
  /**
   * On `bearer-uses-skill` only (#1437): it fires only for a skill of this
   * type and profession, as Avatar of Dwayna's "whenever you use a Dervish
   * attack skill". With `elite`, only an elite skill (#1473): Price of
   * Pride's. With `adrenal`, only one paid for in adrenaline (#1592): Rage of
   * the Ntouka's "whenever you use an adrenal skill". With `attributes`,
   * only a skill of an attribute in that scope (#1614, #1951): Fire
   * Attunement's "each time you use Fire Magic", Mist Form's "elemental
   * spell". On `bearer-casts-spell` too, and on `bearer-interrupted`, for
   * the skill interrupted (#2132), never a plain swing. With `spell`, any
   * spell (`isSpell`), a hex or an enchantment too: Persistence of
   * Memory's "a spell you cast". With `targets` "ally" (#2282), only a skill
   * used on an ally of the bearer's or on the bearer: Zealot's Fire's
   * "whenever you use a skill that targets an ally"; "foe" (#2333), only
   * one used on a creature of another team: Signet of Suffering's "the
   * next Necromancer skill that targets a foe". "other-ally" (#2499), only
   * one used on an ally, never on the bearer: Boon Signet's "spell that
   * targets an ally". No aim answers neither.
   * On `source-targets-bearer` too (#2290); with `notType`, only a skill
   * not of that type, Mind Wrack's "non-hex Mesmer skill". Absent: any
   * skill.
   */
  readonly usedSkill?: {
    readonly type?: SkillType;
    readonly notType?: SkillType;
    readonly spell?: true;
    readonly attributes?: AttributeScope;
    readonly profession?: ProfessionId;
    readonly elite?: true;
    readonly adrenal?: true;
    readonly targets?: "ally" | "other-ally" | "foe";
  };
  /**
   * On `bearer-attacks` and `bearer-casts-spell` only (#2282): it fires
   * only when the attack's or the spell's target had less Health than
   * the bearer as the attack or the cast began, as Spoil Victor's "attacks
   * or casts a spell on a creature with less Health". Equal is not less.
   */
  readonly victimHasLessHealth?: true;
  /**
   * Its first splash round the bearer is logged as its strike's area
   * (#5412), so the renderer plays it at the bearer's feet at the
   * splash's size: Death Nova's, Putrid Bile's, Icy Veins', Dark Aura's flare.
   * Absent: the strike plays at the first creature it hit.
   */
  readonly logsArea?: true;
  /** The skill the log names it after: "mesmer.backfire". */
  readonly skillId: string;
}

/**
 * What a status adds to each of the bearer's physical hits (#525), and
 * the skill the log names it after, apart from the blow (#939): "Sand
 * Shards hits", not "Scythe hits". `attackSkillsOnly` (#1551): only a blow
 * of an attack skill carries it, on each victim, before that skill's own
 * effects, as Grenth's Grasp's "your attack skills also"; a plain swing
 * carries none. `weapon` (#1629): only a blow of that weapon class
 * carries it, as Kindle Arrows' "your arrows"; `undefined`: any.
 * `weaponDamage` (#1984): only a blow of a weapon whose own damage type
 * is this carries it, elemental blows included, as Conjure Flame's "while
 * you wield a fire weapon"; a conversion such as Greater Conflagration's
 * does not count. `undefined`: any, physical blows only.
 */
export interface AttackHitRider {
  readonly effects: readonly SkillEffect[];
  readonly skillId: string;
  readonly attackSkillsOnly: boolean;
  readonly weapon: AttackWeaponClass | undefined;
  readonly weaponDamage: DamageType | undefined;
  /**
   * Its effects resolve at the status's captured ranks, its source's
   * (#2411), not the attacker's: Withering Aura's Weakness lasts as long
   * as its Necromancer's Death Magic says, whoever swings. `false`: the
   * attacker's own, as its blow.
   */
  readonly atSourceRanks: boolean;
  /**
   * The status's source loses this share of its effective maximum Health,
   * rounded up, for each status of `profession` the rider removed
   * (#1975): Order of Apostasy's 4% per Monk enchantment. Health loss,
   * not damage; a dead source loses nothing. `undefined`: none.
   */
  readonly sourceLosesPerRemoved?: {
    readonly profession: ProfessionId;
    readonly percentOfMax: number;
  };
  /**
   * A hit whose rider put a status on the victim spends one of the
   * status's `endsAfterTriggers` (#2438): Harrier's Grasp's "ends after
   * you apply Cripple 1...3 times". A hit the rider lands nothing with
   * spends none.
   */
  readonly spendsTrigger?: true;
}

/** `StatusDefinition.onCriticalHit` (#1975). */
export interface CriticalHitRider {
  readonly effects: readonly SkillEffect[];
  readonly energyIfRemoved: number;
  readonly skillId: string;
  /**
   * The status ends once it fired (#2222): "Find Their Weakness!"'s "the
   * next time target ally criticals". `false`: every critical.
   */
  readonly endsWhenFired: boolean;
  /**
   * Only a critical hit made with a weapon of this class in the bearer's
   * main hand (#2133), as `AttackHitRider.weapon`: Disrupting Accuracy's
   * "your arrows". `undefined`: any weapon.
   */
  readonly weapon: AttackWeaponClass | undefined;
}

/** How many of the bearer's hits, with which weapon, a status lasts (#939). */
export interface EndsAfterHits {
  readonly count: number;
  /** `undefined`: a hit with any weapon whose blow carries riders (#1022): Splinter Weapon's. */
  readonly weapon: AttackWeaponClass | undefined;
}

/**
 * Contagion's spread (#887): the condition the bearer just gained, for the
 * duration it was put on the bearer, on every living one of `to` within
 * `radius` of it, as the trigger's caster's. `"bearer-foes"`: the
 * bearer's foes, Contagion's; `"bearer-allies"` (#2259): the bearer's
 * allies, the bearer aside, Fevered Dreams' "all foes in the area" of the
 * hexed foe. It needs positions, so the simulation resolves it.
 */
export interface SpreadGainedConditionEffect {
  readonly kind: "spread-gained-condition";
  readonly radius: number;
  readonly to: "bearer-foes" | "bearer-allies";
}

/**
 * An echo's copy (#469): the trigger's own skill's slot holds the skill the
 * bearer just used, for `seconds`, then gives it back. Only a spell, with
 * `spellsOnly`; never another copier (`copiesSkill`). The simulation's
 * trigger context names the skill used.
 */
export interface EchoEffect {
  readonly kind: "echo";
  readonly spellsOnly: boolean;
  readonly seconds: number;
}

/**
 * Mirrored Stance's copy (#1965): the stance the bearer just entered, by
 * the skill the simulation's trigger context names, goes on the status's
 * source too, as the bearer would put it on itself, at its ranks. Only
 * the skill's `apply-status`es of a stance; whatever else it does is not
 * copied.
 */
export interface MirrorStanceEffect {
  readonly kind: "mirror-stance";
}

/**
 * Clumsiness's interrupt (#1593): the attack the bearer is beginning, on
 * `bearer-attack-begins`, is interrupted. An attack skill is, as by an
 * `interrupt`, and recharges; a plain swing never lands, and its swing
 * timer starts over. Answering any other event, it does nothing.
 */
export interface CancelAttackEffect {
  readonly kind: "cancel-attack";
}

/**
 * Spinal Shivers' price (#1931): the status's source loses `amount` Energy,
 * or, with less than that or dead, the status ends and the trigger's
 * remaining effects do not happen: "the hex ends if its caster dies".
 */
export interface PayEnergyOrEndEffect {
  readonly kind: "pay-energy-or-end";
  readonly amount: number;
}

/**
 * What a trigger can do: any skill effect, Contagion's spread, an echo,
 * a cancelled attack or a price its source pays to keep it.
 */
export type TriggerEffect =
  | SkillEffect
  | SpreadGainedConditionEffect
  | EchoEffect
  | MirrorStanceEffect
  | CancelAttackEffect
  | PayEnergyOrEndEffect;

/** Where a returning status takes its source back to (#1826): the spot, and its layer (#4736). */
export interface ReturnPoint {
  readonly position: Vec2;
  readonly layer: number;
}

/**
 * What happened to a `StatusSet` that a trigger may answer (#887), in the
 * order it happened, until the simulation drains it: a condition newly on
 * the bearer, or a status gone from it, with who had applied it and
 * whether its duration ran out (`expired`, #944) rather than something
 * ending it. Or (#935) a hit the bearer landed, or physical damage it
 * took, with the triggers on it that answered at that moment (#953): a
 * killing blow ends them before the drain, and they still fire for it.
 * Or (#1022) damage or life steal it took from a foe, with that foe.
 * Or (#1108) the share of a physical hit a bond sent to `toId`, its source.
 * Or (#1329) an attack from `offenderId` a status blocked, with its triggers.
 * Or (#1403) a hex or an enchantment `id` from `sourceId` newly on it or
 * renewed, with the triggers that answered; or a hex from `toId` that
 * `statusId` stopped, and the damage `toId` takes for it.
 */
export type StatusChange =
  | { readonly kind: "gained-condition"; readonly id: StatusId; readonly durationSeconds: number }
  | {
      readonly kind: "gained-hex-or-enchantment";
      readonly id: StatusId;
      readonly sourceId: string;
      readonly fired: readonly AnsweringTrigger[];
    }
  /** The bearer's hex `id` landed on `hexedId`, new or renewed (#1951). */
  | {
      readonly kind: "applied-hex";
      readonly id: StatusId;
      readonly hexedId: string;
      readonly fired: readonly AnsweringTrigger[];
    }
  | {
      readonly kind: "broke-hex";
      readonly statusId: StatusId;
      readonly toId: string;
      readonly damage: number;
      readonly skillId: string;
    }
  | {
      readonly kind: "ended";
      readonly id: StatusId;
      readonly sourceId: string;
      readonly expired: boolean;
      /** Ended by its bearer's death (#1762), `endAll`. */
      readonly death: boolean;
      /** Whole seconds it was on (#2321), `heldSecondsOf`: Rising Bile's count. */
      readonly heldSeconds: number;
      /** Where its source returns to (`returnsSource`, #1826); `null` for no return. */
      readonly returnPoint: ReturnPoint | null;
      /** Whom its source steps to (`stepsToTarget`, #1930); `null` for no step. */
      readonly stepTargetId: string | null;
    }
  /** An enchantment `id` left the bearer, alive (#1437), with the triggers that answered. */
  | {
      readonly kind: "lost-enchantment";
      readonly id: StatusId;
      readonly fired: readonly AnsweringTrigger[];
    }
  /** A condition `id` left the bearer, alive (#1475), with the triggers that answered. */
  | {
      readonly kind: "lost-condition";
      readonly id: StatusId;
      readonly fired: readonly AnsweringTrigger[];
    }
  | { readonly kind: "hit"; readonly fired: readonly AnsweringTrigger[] }
  | { readonly kind: "failed-to-hit"; readonly fired: readonly AnsweringTrigger[] }
  | { readonly kind: "took-physical-damage"; readonly fired: readonly AnsweringTrigger[] }
  | { readonly kind: "took-elemental-damage"; readonly fired: readonly AnsweringTrigger[] }
  | { readonly kind: "took-damage"; readonly fired: readonly AnsweringTrigger[] }
  | {
      readonly kind: "knocked-down" | "sacrificed-health";
      readonly fired: readonly AnsweringTrigger[];
    }
  /**
   * A knockdown `offenderId` tried was stopped (#845, #2503), with the
   * triggers that answered: Balthazar's Pendulum knocks the offender down.
   */
  | {
      readonly kind: "knockdown-prevented";
      readonly offenderId: string;
      readonly fired: readonly AnsweringTrigger[];
    }
  | {
      readonly kind: "took-damage-from-foe";
      readonly offenderId: string;
      readonly fired: readonly AnsweringTrigger[];
    }
  | {
      readonly kind: "hit-by-attack";
      readonly offenderId: string;
      readonly fired: readonly AnsweringTrigger[];
    }
  /** A foe aimed a blow, shot or spell at the bearer (#2095); `offenderId` is the foe. */
  | {
      readonly kind: "targeted-by-foe";
      readonly offenderId: string;
      readonly fired: readonly AnsweringTrigger[];
    }
  /** A skill healed the bearer (#1913); `offenderId` is the healer. */
  | {
      readonly kind: "healed-by-skill";
      readonly offenderId: string;
      readonly fired: readonly AnsweringTrigger[];
    }
  /**
   * Damage or a steal took the bearer's Health below a line (#1789);
   * `offenderId` dealt it, `undefined` when nobody did.
   */
  | {
      readonly kind: "health-dropped";
      readonly offenderId: string | undefined;
      readonly fired: readonly AnsweringTrigger[];
    }
  /**
   * Status `statusId` from `sourceId` dropped a killing packet (#1789),
   * and ended; `offenderId` dealt it, `undefined` when nobody did.
   */
  | {
      readonly kind: "fatal-negated";
      readonly offenderId: string | undefined;
      readonly statusId: StatusId;
      readonly sourceId: string;
      readonly fired: readonly AnsweringTrigger[];
    }
  /**
   * Status `statusId`, already ended, from `sourceId` sends `damage` back
   * to `toId`, whose damage it negated (#2187).
   */
  | {
      readonly kind: "reflected-next";
      readonly statusId: StatusId;
      readonly sourceId: string;
      readonly toId: string;
      readonly damage: number;
    }
  /** Status `statusId` from `sourceId` sends `damage` back to `toId`, who hit the bearer (#1754). */
  | {
      readonly kind: "reflected";
      readonly statusId: StatusId;
      readonly sourceId: string;
      readonly toId: string;
      readonly damage: number;
    }
  | {
      readonly kind: "blocked";
      readonly offenderId: string;
      readonly fired: readonly AnsweringTrigger[];
      /** What the block spent (#5812); `undefined`: its status fires without limit, or not at all. */
      readonly spent: SpentTrigger | undefined;
    }
  /**
   * `offenderId` interrupted the bearer (#1473), with the triggers that
   * answered. `undefined`: a shot whose archer has left the match.
   * `skill`: the skill it interrupted, by its key (#2132); `undefined` for
   * a plain swing.
   */
  | {
      readonly kind: "interrupted";
      readonly offenderId: string | undefined;
      readonly skill: SlotSkill | undefined;
      readonly fired: readonly AnsweringTrigger[];
    }
  /**
   * A share of a hit on the bearer (#1108), for `toId`, its bond's source,
   * or, `toClosestMinion`, for the bearer's closest living minion as it
   * lands (#1986): Dark Bond's.
   */
  | {
      readonly kind: "redirected-damage";
      readonly toId: string;
      readonly amount: number;
      readonly toClosestMinion: boolean;
    }
  /** A status of `toId`'s changed an outcome, and `toId` pays `amount` health (#1265). */
  | {
      readonly kind: "charged-source";
      readonly statusId: StatusId;
      readonly toId: string;
      readonly amount: number;
    };

/** A trigger on the bearer that answered an event, the status that holds it, and who applied it. */
export interface AnsweringTrigger {
  readonly statusId: StatusId;
  readonly sourceId: string;
  readonly trigger: StatusTrigger;
}

/** A trigger of `statusId` spent as its event happened, before it fires (#5812), and whether that ended it. */
export interface SpentTrigger {
  readonly statusId: StatusId;
  readonly ended: boolean;
}

/** A share of maximum health a status takes, at most `cap` (GW1's deep wound). */
export interface MaxHealthLoss {
  readonly fraction: number;
  readonly cap: number;
}

/** Pips for each enchantment on the bearer, at most `max` of them counted (#845). */
export interface PipsPerEnchantment {
  readonly pips: number;
  readonly max: number;
}

/**
 * A glyph's hold on the next spells: how many, and how much cheaper
 * (#526). With `noOvercast` they cause no Overcast (#1941): Glyph of
 * Energy's.
 */
export interface NextSpells {
  /** At its source's rank as it landed, rounded (#2453): Glyph of Swiftness' 1...5. */
  readonly count: StatusStat;
  readonly costReduction: number;
  readonly noOvercast: boolean;
  /**
   * Each of those spells recharges this share faster (#2453): Glyph of
   * Swiftness' 0.25. Taken as the spell starts, so the last one still has it.
   */
  readonly rechargeFaster: number;
  /**
   * Each of those spells' projectiles flies this many times as fast
   * (#2453): Glyph of Swiftness' "200% faster", 3. Taken as it starts.
   */
  readonly projectileSpeedMultiplier: number;
}

/**
 * Which attributes a set or a delta holds (#1929, #1941): `all` of them,
 * the bearer's `primary` one, the four `elemental` ones, every one of a
 * `profession` (whatever the bearer's own), or one `attributeId`.
 */
export type AttributeScope =
  | "all"
  | "primary"
  | "elemental"
  | { readonly profession: ProfessionId }
  | { readonly attributeId: string };

/** What a status adds to the bearer's attributes in `scope` (#1941). */
export interface AttributeDelta {
  readonly scope: AttributeScope;
  readonly amount: number;
}

/**
 * An `attributeSet`'s rank over its `scope` (#1929). With `plusEquipment`
 * the runes and headgear still add theirs, as Wail of Doom leaves them;
 * without, they are overridden too, as Master of Magic overrides them.
 */
export interface AttributeSet {
  readonly scope: AttributeScope;
  readonly rank: number;
  readonly plusEquipment: boolean;
}

/** `StatusDefinition.sourceAttacks` (#2502). */
export interface SourceAttacks {
  /** Added to the source's chance to crit its bearer. 0: none. */
  readonly criticalChanceBonus: number;
  /**
   * On the bearer's armor against the source's blows, at the source's
   * ranks, rounded: Shadowy Burden's "20...30 less armor against your
   * attacks". 0: none.
   */
  readonly armorModifier: StatusStat;
  /**
   * `armorModifier` holds only while the bearer has no other hex, read as
   * each blow lands: Shadowy Burden's "while target foe has no other
   * hexes". The crit chance holds either way.
   */
  readonly onlyWhileNoOtherHex: boolean;
}

/** A borrowed attribute's hold on the bearer's next spells (#1929). */
export interface BorrowedAttribute {
  readonly attributeId: string;
  /**
   * Which of the bearer's skills borrow it: `spell` is any `isSpell` type
   * (#2446), `elite` any elite skill (#2502), Symbols of Inspiration's
   * "elite skills you cast".
   */
  readonly skillType: "spell" | "signet" | "elite";
  /** How many borrow it before it ends; `undefined`: every one while it lasts (#2446). */
  readonly uses: number | undefined;
}

/**
 * A chant's hold on the bearer's next skills of a kind (#1483), as Aria of
 * Zeal's "the next time each ally within earshot uses a spell, that ally
 * gains 1...6 Energy".
 */
export interface NextSkill {
  /**
   * Which of the bearer's skills set it off: `spell` is any `isSpell`
   * type; `signet-at-foe` a signet that targets a foe (#2275), Keystone
   * Signet's.
   */
  readonly which:
    "attack-skill" | "spell" | "hex" | "signet" | "signet-at-foe" | "shout-or-chant" | "any";
  /**
   * How many such skills it answers before it ends (Song of Purification:
   * 1...6), at its source's rank as it landed (#2275): Keystone Signet's
   * 0...6. None: it answers nothing.
   */
  readonly count: StatusStat;
  /**
   * Resolved with the bearer as both caster and target; `at`
   * `skill-target` (#2275), with the skill's target as the target, so a
   * `splash` reaches around it: Keystone Signet's "all other foes
   * adjacent to your target". A skill with no target left resolves none.
   */
  readonly effects: readonly SkillEffect[];
  readonly at?: "skill-target";
  /** The skill the log names it after: "paragon.aria-of-zeal". */
  readonly skillId: string;
}

/**
 * A chant's hold on how the bearer's next skill of a kind goes (#1505), as
 * Song of Concentration's "the next skill used by each ally within
 * earshot cannot be interrupted".
 */
export interface NextSkillRule {
  /** As `NextSkill.which`. */
  readonly which: NextSkill["which"];
  /** That skill's activation cannot be interrupted. */
  readonly uninterruptible: boolean;
  /** That attack skill's blows cannot be blocked. */
  readonly unblockable: boolean;
  /** Energy off that skill's cost, never below 0. */
  readonly energyDiscount: number;
  /** That skill's activation is 0 s (#1730): Glyph of Sacrifice's. */
  readonly castsInstantly: boolean;
  /**
   * Seconds added to that skill's recharge (#1730): Glyph of Sacrifice's
   * 30; at its source's ranks (#2502), Auspicious Incantation's 10...5,
   * falling as the rank rises.
   */
  readonly extraRechargeSeconds: StatusStat;
  /** That skill recharges at once (#1730), over any `extraRechargeSeconds`. */
  readonly rechargesInstantly: boolean;
  /** The bearer's Energy goes to 0 once that skill is paid for (#1730). */
  readonly losesAllEnergy: boolean;
  /**
   * The share of that skill's base Energy cost the bearer gains once it
   * is paid for, at its source's ranks, rounded half up (#2502):
   * Auspicious Incantation's "you gain 110...200% of that spell's Energy
   * cost". No Energy cost: none. 0: none.
   */
  readonly energyGainOfCost: StatusStat;
  /**
   * That skill, if of `type`, recharges `fraction` faster (#1941): Ritual
   * Lord's binding ritual, 50%. `undefined`: none.
   */
  readonly rechargeFasterIfType:
    { readonly type: SkillType; readonly fraction: number } | undefined;
  /**
   * `skillId`, the skill that applied it, recharges at once when that
   * skill is of this type (#1941): Ritual Lord's binding ritual.
   */
  readonly resetsOwnRechargeIfType: SkillType | undefined;
  /** The skill the log names it after: "paragon.song-of-concentration". */
  readonly skillId: string;
}

/** Whether `skill` borrows for a `BorrowedAttribute` of `skillType` (#1929, #2502). */
function borrowerAnswers(skillType: BorrowedAttribute["skillType"], skill: Skill): boolean {
  switch (skillType) {
    case "spell":
      return isSpell(skill.type);
    case "signet":
      return skill.type === "signet";
    case "elite":
      return skill.elite;
  }
}

/** Whether `skill` is of the kind `which` names (#1483). */
export function nextSkillAnswers(which: NextSkill["which"], skill: Skill): boolean {
  switch (which) {
    case "attack-skill":
      return skill.attack !== undefined;
    case "spell":
      return isSpell(skill.type);
    case "hex":
      return skill.type === "hex";
    case "signet":
      return skill.type === "signet";
    case "signet-at-foe":
      return skill.type === "signet" && skill.target === "single-enemy";
    case "shout-or-chant":
      return skill.type === "shout" || skill.type === "chant";
    case "any":
      return true;
  }
}

/**
 * Status definitions. Conditions follow GW1: its mechanics and its
 * magnitudes (#492). Every other status carries its skill's rank-12
 * values.
 */
export const STATUS_DEFINITIONS: Readonly<Record<StatusId, StatusDefinition>> = {
  ...COMMON_STATUSES,
  ...WARRIOR_STATUSES,
  ...RANGER_STATUSES,
  ...MONK_STATUSES,
  ...NECROMANCER_STATUSES,
  ...MESMER_STATUSES,
  ...ELEMENTALIST_STATUSES,
  ...ASSASSIN_STATUSES,
  ...RITUALIST_STATUSES,
  ...PARAGON_STATUSES,
  ...DERVISH_STATUSES,
  ...ENVIRONMENT_STATUSES,
};

/**
 * One application of a spreading status by a skill, and everyone it has
 * reached (#765): the bearer it was applied to, and each combatant that
 * caught it since. Shared by every copy it spread to, so a cured
 * combatant still next to a carrier of the same outbreak is not caught
 * again. A new cast is a new outbreak. Compared by identity, so it needs
 * no id, and it is gone once no status holds it.
 */
export interface Outbreak {
  readonly infected: Set<string>;
  /** Invulnerable bodies it has already been refused by (#1233): each says so once. */
  readonly refused: Set<string>;
}

export interface ActiveStatus {
  readonly id: StatusId;
  /** Seconds of duration still remaining. */
  remainingSeconds: number;
  /** The length of the application that set this entry: a duration bar's full width. */
  durationSeconds: number;
  /** Incoming attacks before it ends (`endsAfterAttacks`); `undefined`: no such limit. */
  attacksLeft: number | undefined;
  /** The bearer's hits before it ends (`endsAfterHits`); `undefined`: no such limit. */
  hitsLeft: number | undefined;
  /** Packets the bearer took under it (`damageReductionPerHitTaken`). */
  hitsTaken: number;
  /** Its `attackDamageTakenMultiplier` has cut an attack already (#2362). */
  struck: boolean;
  /** The bearer's unblockable attacks before it ends (`unblockableAttacks`); `undefined`: none. */
  unblockableLeft: number | undefined;
  /** The bearer's attacks before it ends (`endsAfterAttackCount`); `undefined`: no such limit. */
  attacksMadeLeft: number | undefined;
  /** Spells still to start before it ends (`nextSpells`); `undefined`: no such limit. */
  spellsLeft: number | undefined;
  /** Skills still to borrow an attribute for (`borrowsAttribute`); `undefined`: no such limit. */
  castsLeft: number | undefined;
  /** Skills still to answer before it ends (`nextSkill`); `undefined`: no such limit. */
  skillsLeft: number | undefined;
  /** Own skills still to touch before it ends (`OwnSkillModifier.uses`); `undefined`: no such limit. */
  ownSkillsLeft: number | undefined;
  /** Times its triggers may still fire before it ends (`endsAfterTriggers`); `undefined`: no such limit. */
  triggersLeft: number | undefined;
  /** Reflections before it ends (`reflectsAttackDamage`); `undefined`: no such limit. */
  reflectionsLeft: number | undefined;
  /** Foes' touch skills still to fail before it ends (`failsFoeTouchSkills`); `undefined`: none. */
  touchFailsLeft: number | undefined;
  /** Whether `nextIncomingHexDurationMultiplier` is still to lengthen a hex (#2311). */
  hexLengtheningLeft: boolean;
  /**
   * How many times over its `armorModifier` and `healthPips` count (#2189):
   * Convert Hexes' +10 for each Necromancer hex removed
   * (`ApplyStatusEffect.stacksPerRemovedOfProfession`), a `linked` status's
   * pips for each of its hexes alive (#4167). 1 for every other.
   */
  readonly stacks: number;
  /** Who applied it — needed so a future "when this ends, heal the caster"
   *  effect knows whom to credit. */
  readonly sourceId: string;
  /**
   * The skill that put it on (#1928): what Inspired Hex's copy is of.
   * `undefined` for one a trigger, a zone or a spirit put on.
   */
  readonly sourceSkillId: string | undefined;
  /**
   * Its source's rank in each attribute its scaled stats name (#1976), as
   * `rankOf` read it as it landed: weakness and attribute changes
   * included, and fixed from then on, as GW1 does. Empty for one with none.
   */
  readonly ranks: ReadonlyMap<string, number>;
  /** The outbreak it belongs to, for a status that spreads; `null` for every other. */
  outbreak: Outbreak | null;
  /**
   * Set for a maintained enchantment (#837): one with no end of its own,
   * which costs its caster an energy pip while it lasts. `seq` orders its
   * caster's, newest highest. `outOfRangeSeconds`: how long its bearer has
   * been beyond compass range of its caster, without a break (#839).
   * `null` for every other status.
   */
  readonly maintained: { readonly seq: number; outOfRangeSeconds: number } | null;
  /**
   * Worn from a spirit while in its range (#1064, `project`): no end of its
   * own, and it leaves when its bearer does. `ageSeconds`: how long it has
   * been worn since its bearer came into range (#2275), the clock its
   * `pulse` keeps. `null` for every other.
   */
  readonly projected: { ageSeconds: number } | null;
  /**
   * Where its source stood as it put it up, for a `returnsSource` status
   * (#1826), as `apply` or `maintain` put it up; `null` for every other, and for one replaced.
   */
  returnPoint: ReturnPoint | null;
  /**
   * The ally its source steps to as it ends, for a `stepsToTarget` status
   * (#1930), as `maintain` put it up; `null` for every other.
   */
  readonly stepTargetId: string | null;
}

/** A status as `StatusSet` holds it: only the set writes `stacks`, as its fold reads them. */
interface StoredStatus extends ActiveStatus {
  stacks: number;
}

/** A status `removeByCategory` took off, and the skill that put it on (#1928). */
export interface RemovedStatus {
  readonly id: StatusId;
  readonly sourceSkillId: string | undefined;
}

export function isStatusId(value: unknown): value is StatusId {
  return typeof value === "string" && Object.hasOwn(STATUS_DEFINITIONS, value);
}

/** Look up a status from an id of unknown provenance (a wire string, a tooltip). */
export function findStatusDefinition(id: string): StatusDefinition | undefined {
  return isStatusId(id) ? STATUS_DEFINITIONS[id] : undefined;
}

export function getStatusDefinition(id: StatusId): StatusDefinition {
  return STATUS_DEFINITIONS[id];
}

/**
 * Whether a trigger bound to damage of `wanted` answers damage of `type`
 * (#1540): any, with none wanted; `elemental` any elemental type (#2133),
 * `physical` any physical one (#2286).
 * A life steal, `undefined`, answers only a trigger that wants none.
 */
function damageTypeAnswers(
  wanted: DamageType | "elemental" | "physical" | undefined,
  type: DamageType | undefined,
): boolean {
  if (wanted === undefined) {
    return true;
  }
  if (type === undefined) {
    return false;
  }
  if (wanted === "elemental") {
    return isElementalDamage(type);
  }
  return wanted === "physical" ? isPhysicalDamage(type) : wanted === type;
}

/**
 * Whether `trigger` answers an attack with `weapon` (#1354): any, unless
 * it is bound to a class. `melee` (#1359) asks a weapon that strikes in
 * melee, so a spear, thrown, does not answer it.
 */
export function triggerAnswersWeapon(trigger: StatusTrigger, weapon: Weapon): boolean {
  return weaponAnswers(trigger.weapon, weapon);
}

/**
 * Whether a blow of `weapon` is one of the `required` class: any blow for
 * `undefined`, and a "melee" one never a thrown spear (#2335).
 */
function weaponAnswers(required: AttackWeaponClass | undefined, weapon: Weapon): boolean {
  if (required === undefined) {
    return true;
  }
  return (
    wieldsFor(weapon.id, required) && (required !== "melee" || weapon.projectileSpeed === undefined)
  );
}

/**
 * Whether `trigger` answers a strike by a foe with `weapon` (#2313): as
 * `triggerAnswersWeapon`, but any blow that flies no projectile is melee,
 * a minion's, a pet's or a fist's too, as Tainted Flesh's "anyone
 * striking those allies in melee".
 */
function strikerAnswers(trigger: StatusTrigger, weapon: Weapon): boolean {
  return trigger.weapon === "melee"
    ? weapon.projectileSpeed === undefined
    : triggerAnswersWeapon(trigger, weapon);
}

/** How `StatusSet`'s `spent` names `id` from `sourceId` (#1955). */
function spentKey(id: StatusId, sourceId: string): string {
  return `${id}/${sourceId}`;
}

/**
 * Whole seconds `status` has been on (#2321); a projected one by its own
 * clock (#2275). A maintained one, which runs none, counts 0.
 */
function heldSecondsOf(status: ActiveStatus): number {
  if (status.projected !== null) {
    return Math.floor(status.projected.ageSeconds);
  }
  return Number.isFinite(status.durationSeconds)
    ? Math.floor(status.durationSeconds - status.remainingSeconds)
    : 0;
}

/**
 * What a bearer's body is made of (#3881), for what it can carry. GW1's
 * *Fleshy*: a `"non-fleshy"` body (a minion but the Flesh Golem, a ghost)
 * never bleeds, sickens or takes poison; a `"spirit"` takes no hex and no
 * condition but Burning.
 */
export type BodyTrait = "fleshy" | "non-fleshy" | "spirit";

/** The conditions only a fleshy body carries (#3881). */
const FLESHY_ONLY: readonly StatusId[] = ["bleeding", "poison", "disease"];

/** What a quiet set's drain hands back (#5795): shared, so a tick with no changes allocates nothing. */
const NO_CHANGES: readonly StatusChange[] = Object.freeze([]);

/**
 * All active statuses on one combatant, plus the lifecycle rules that
 * govern them.
 */
export class StatusSet {
  readonly #statuses = new Map<StatusId, StoredStatus>();
  /** What `active` and `modifiers` last returned; `undefined` once the set changed. */
  #active: readonly ActiveStatus[] | undefined;
  #fold: StatusModifiers | undefined;
  /** The `foldEpoch` that `#fold` was folded in. */
  #foldEpoch = foldEpoch;
  #changes: StatusChange[] = [];
  #pulses: StatusPulse[] = [];
  #effectPulses: {
    readonly id: StatusId;
    readonly sourceId: string;
    readonly ranks: ReadonlyMap<string, number>;
  }[] = [];
  readonly #spent: Set<string>;
  readonly #body: BodyTrait;
  /**
   * How many seconds faster than real time each status has run out
   * (#2373, `advance`), so its pulses keep real time. None once its
   * remaining time is put back.
   */
  readonly #hastened = new WeakMap<ActiveStatus, number>();
  /**
   * The damage the bearer kept in the last second under a
   * `damagePerSecondCap` (#2503), each with seconds since it landed.
   */
  readonly #recentDamage: { age: number; amount: number }[] = [];

  /** The set changed in what `active` or a fold reads: membership, order or stacks. */
  #touch(): void {
    this.#active = undefined;
    this.#fold = undefined;
  }

  #set(id: StatusId, status: StoredStatus): void {
    this.#statuses.set(id, status);
    this.#touch();
  }

  #delete(id: StatusId): boolean {
    const had = this.#statuses.delete(id);
    if (had) {
      this.#touch();
    }
    return had;
  }

  /**
   * Age the cap's window by `dt` in place and drop what is a second old.
   * Runs every tick for every combatant, so it allocates nothing: entries
   * land in order and age together, which makes the expired ones a prefix.
   */
  #ageRecentDamage(dt: number): void {
    if (this.#recentDamage.length === 0) {
      return;
    }
    let expired = 0;
    for (const entry of this.#recentDamage) {
      entry.age += dt;
      if (entry.age >= 1) {
        expired++;
      }
    }
    if (expired > 0) {
      this.#recentDamage.splice(0, expired);
    }
  }

  /**
   * `body`: what the bearer is made of (#3881), for what it is immune to.
   * `spent`: the match's `endsEverywhereWhenSpent` statuses spent this
   * tick (#1955), as `spentKey`s, shared by every set in it, so
   * one Angelic Bond saves exactly one ally even when two die in a tick.
   */
  public constructor(body: BodyTrait, spent = new Set<string>()) {
    this.#body = body;
    this.#spent = spent;
  }

  /**
   * What happened to this set since the last drain (#887), oldest first,
   * and forget it: the simulation reads it once a tick for the triggers.
   */
  public drainChanges(): readonly StatusChange[] {
    if (this.#changes.length === 0) {
      return NO_CHANGES;
    }
    const changes = this.#changes;
    this.#changes = [];
    return changes;
  }

  /**
   * The damage pulses that came due since the last drain (#1501), oldest
   * first, and forget them: the simulation lands them once a tick.
   */
  public drainPulses(): StatusPulse[] {
    const pulses = this.#pulses;
    this.#pulses = [];
    return pulses;
  }

  /**
   * The effect pulses (`pulse`, #2187) that came due since the last drain,
   * oldest first, and forget them: the simulation runs them once a tick.
   */
  public drainEffectPulses(): {
    readonly id: StatusId;
    readonly sourceId: string;
    readonly ranks: ReadonlyMap<string, number>;
  }[] {
    const pulses = this.#effectPulses;
    this.#effectPulses = [];
    return pulses;
  }

  /**
   * Take `ids` off the bearer, each recorded as ended: `expired` when its
   * duration ran out (`advance`), and for every other end not (#944).
   */
  #end(ids: readonly StatusId[], expired = false, death = false): void {
    for (const id of ids) {
      const status = this.#statuses.get(id);
      if (status !== undefined) {
        this.#delete(id);
        this.#changes.push({
          kind: "ended",
          id,
          sourceId: status.sourceId,
          expired,
          death,
          heldSeconds: heldSecondsOf(status),
          returnPoint: status.returnPoint,
          stepTargetId: status.stepTargetId,
        });
        if (getStatusDefinition(id).damagePerSecondCap !== undefined) {
          this.#recentDamage.length = 0;
        }
        if (!death) {
          // Vow of Piety's (#2501): gone already, its own end renews nothing.
          if (getStatusDefinition(id).category === "enchantment") {
            this.#renew("bearer-enchantment-ends");
          }
          this.#lostEnchantment(id);
          this.#lostCondition(id);
        }
      }
    }
  }

  /**
   * Record enchantment `id` gone from the bearer (#1437), only if a status
   * still on it answers that, with the triggers that do: one bound to a
   * profession only for that profession's enchantment.
   */
  #lostEnchantment(id: StatusId): void {
    const { category, profession } = getStatusDefinition(id);
    if (category !== "enchantment") {
      return;
    }
    const fired = this.triggersOn("bearer-loses-enchantment").filter(
      ({ trigger }) => trigger.profession === undefined || trigger.profession === profession,
    );
    if (fired.length > 0) {
      this.#changes.push({ kind: "lost-enchantment", id, fired });
    }
  }

  /**
   * Record condition `id` gone from the bearer (#1475), only if a status
   * still on it answers that, with the triggers that do.
   */
  #lostCondition(id: StatusId): void {
    if (getStatusDefinition(id).category !== "condition") {
      return;
    }
    const fired = this.triggersOn("bearer-loses-condition");
    if (fired.length > 0) {
      this.#changes.push({ kind: "lost-condition", id, fired });
    }
  }

  /**
   * The bearer landed a hit with `weapon` (#935), recorded only if a
   * status on it answers one, with the triggers that do (#953): one bound
   * to a weapon class only for that class (#1359), and one bound to a
   * chain role only for an attack skill of that role (#2432).
   */
  public recordHit(weapon: Weapon, chainRole: ChainRole | undefined): void {
    const fired = this.#answering("bearer-hits").filter(
      ({ trigger }) =>
        triggerAnswersWeapon(trigger, weapon) &&
        (trigger.chainRole === undefined || trigger.chainRole === chainRole),
    );
    if (fired.length > 0) {
      this.#changes.push({ kind: "hit", fired });
    }
  }

  /**
   * One of the bearer's blows with `weapon` missed or was blocked (#1332),
   * recorded only if a status on it answers that, with the triggers that
   * do: one bound to a weapon class only for that class (#2133).
   */
  public recordFailedHit(weapon: Weapon): void {
    const fired = this.#answering("bearer-fails-to-hit").filter(({ trigger }) =>
      triggerAnswersWeapon(trigger, weapon),
    );
    if (fired.length > 0) {
      this.#changes.push({ kind: "failed-to-hit", fired });
    }
  }

  /**
   * The bearer lost health to physical damage (#935), recorded only if a
   * status on it answers that, with the triggers that do (#953).
   */
  public recordPhysicalDamage(): void {
    const fired = this.#answering("bearer-takes-physical-damage");
    if (fired.length > 0) {
      this.#changes.push({ kind: "took-physical-damage", fired });
    }
  }

  /**
   * As `recordPhysicalDamage`, for `amount` of elemental damage (#2453).
   * Any above 0 renews what renews on it (#2501), Storm's Embrace.
   */
  public recordElementalDamage(amount: number): void {
    if (amount > 0) {
      this.#renew("bearer-takes-elemental-damage");
    }
    const fired = this.#answering("bearer-takes-elemental-damage");
    if (fired.length > 0) {
      this.#changes.push({ kind: "took-elemental-damage", fired });
    }
  }

  /** As `recordPhysicalDamage`, for any damage or degeneration (#2499). */
  public recordDamage(): void {
    const fired = this.#answering("bearer-takes-damage");
    if (fired.length > 0) {
      this.#changes.push({ kind: "took-damage", fired });
    }
  }

  /**
   * The bearer's hex `id` landed on `hexedId` (#1951), recorded only if a
   * status on it answers that, with the triggers that do; which of them
   * answer a hex of `id`'s attribute is the firing's to say.
   */
  public recordAppliedHex(id: StatusId, hexedId: string): void {
    const fired = this.#answering("bearer-applies-hex");
    if (fired.length > 0) {
      this.#changes.push({ kind: "applied-hex", id, hexedId, fired });
    }
  }

  /**
   * The bearer was knocked down (#1873), recorded only if a status on it
   * answers that, with the triggers that do.
   */
  public recordKnockdown(): void {
    const fired = this.#answering("bearer-knocked-down");
    if (fired.length > 0) {
      this.#changes.push({ kind: "knocked-down", fired });
    }
  }

  /**
   * The bearer sacrificed Health and lived (#2275), recorded only if a
   * status on it answers that, with the triggers that do: once for each
   * sacrifice.
   */
  public recordSacrifice(): void {
    const fired = this.#answering("bearer-sacrifices-health");
    if (fired.length > 0) {
      this.#changes.push({ kind: "sacrificed-health", fired });
    }
  }

  /**
   * Status `statusId` blocked an attack of this kind from `offenderId`
   * (#1329), recorded only if that status answers it, with its triggers:
   * another blocking status on the bearer does not. Every status that
   * answers any block (#1403), or any of this kind (#1549), does, after it.
   * One that ends after so many triggers spends one now (#5812), so an
   * attack later in the tick does not meet a status that has ended.
   */
  public recordBlock(statusId: StatusId, offenderId: string, kind: "melee" | "projectile"): void {
    const own = this.#answering(
      kind === "melee" ? "bearer-blocks-melee" : "bearer-blocks-projectile",
    ).filter((answering) => answering.statusId === statusId);
    const fired = [
      ...own,
      ...this.#answering("bearer-blocks").filter(
        ({ trigger }) => trigger.blocked === undefined || trigger.blocked === kind,
      ),
    ];
    if (fired.length > 0) {
      const spent =
        own.length > 0 && getStatusDefinition(statusId).endsAfterTriggers !== undefined
          ? { statusId, ended: this.spendTrigger(statusId) }
          : undefined;
      this.#changes.push({ kind: "blocked", offenderId, fired, spent });
    }
  }

  /**
   * The bearer lost `amount` health to damage of `type` or, `undefined`,
   * life steal from `offenderId`, a foe (#1022), recorded only if a status
   * on it answers that, with the triggers that do: one with a `damageType`
   * answers only that type (#1540), `elemental` any elemental one
   * (#2133), one with a `minDamage` only damage
   * above it (#1754), one `whileUsingSkill` only while
   * `usingSkill` (#1931). A status already waiting to answer one, undrained,
   * does not answer another: it fires once, at the first foe.
   */
  public recordDamageFromFoe(
    offenderId: string,
    type: DamageType | undefined,
    amount: number,
    usingSkill: boolean,
  ): void {
    const pending = new Set(
      this.#changes.flatMap((change) =>
        change.kind === "took-damage-from-foe" ? change.fired.map(({ statusId }) => statusId) : [],
      ),
    );
    const fired = this.#answering("bearer-takes-damage-from-foe").filter(
      ({ statusId, trigger }) =>
        !pending.has(statusId) &&
        damageTypeAnswers(trigger.damageType, type) &&
        (trigger.minDamage === undefined || (type !== undefined && amount > trigger.minDamage)) &&
        (trigger.whileUsingSkill === undefined || usingSkill),
    );
    if (fired.length > 0) {
      this.#changes.push({ kind: "took-damage-from-foe", offenderId, fired });
    }
  }

  /**
   * `offenderId` interrupted the bearer's skill (#1473), `skill`, or swing
   * (#1709), `undefined`, recorded only if a status on it answers that,
   * with the triggers that do: once for each interrupt.
   */
  public recordInterrupt(offenderId: string | undefined, skill: SlotSkill | undefined): void {
    const fired = this.#answering("bearer-interrupted");
    if (fired.length > 0) {
      this.#changes.push({ kind: "interrupted", offenderId, skill, fired });
    }
  }

  /**
   * `offenderId`, a foe, aimed a blow, shot or spell at the bearer
   * (#2095), recorded only if a status on it answers that, with the
   * triggers that do: once for each.
   */
  public recordTargetedByFoe(offenderId: string): void {
    const fired = this.#answering("bearer-targeted-by-foe");
    if (fired.length > 0) {
      this.#changes.push({ kind: "targeted-by-foe", offenderId, fired });
    }
  }

  /**
   * `healerId` healed the bearer with a skill (#1913), recorded only if a
   * status on it answers that, with the triggers that do: once for each
   * heal.
   */
  public recordHealedBySkill(healerId: string): void {
    const fired = this.#answering("bearer-healed-by-skill");
    if (fired.length > 0) {
      this.#changes.push({ kind: "healed-by-skill", offenderId: healerId, fired });
    }
  }

  /**
   * An attack by `offenderId`, a foe, hit the bearer (#1464) and took
   * `took` health, recorded only if a status on it answers that, with the
   * triggers that do. Every hit counts: two foes in one tick are two. Each
   * status that reflects attack damage (#1754) sends its share back.
   * `chainRole` is the hitting attack skill's (#2134), if it has one;
   * `weapon` the attacker's, a creature's fists too, for a trigger bound
   * to a class (#2313).
   */
  public recordHitByAttack(
    offenderId: string,
    took: number,
    chainRole: ChainRole | undefined,
    weapon: Weapon,
  ): void {
    const fired = this.#answering("bearer-hit-by-attack").filter(
      ({ sourceId, trigger }) =>
        strikerAnswers(trigger, weapon) &&
        (trigger.hitBy === undefined ||
          (sourceId === offenderId &&
            (trigger.hitBy.chainRole === undefined || trigger.hitBy.chainRole === chainRole))),
    );
    if (fired.length > 0) {
      this.#changes.push({ kind: "hit-by-attack", offenderId, fired });
    }
    if (took <= 0) {
      return;
    }
    for (const { id, sourceId, ranks } of this.active) {
      const reflects = getStatusDefinition(id).reflectsAttackDamage;
      if (reflects !== undefined) {
        this.#changes.push({
          kind: "reflected",
          statusId: id,
          sourceId,
          toId: offenderId,
          damage: Math.min(
            Math.round(reflects.share * took),
            Math.round(statAt(reflects.max, ranks)),
          ),
        });
      }
    }
  }

  /**
   * One packet took the bearer's Health from `from` to `to`, of `maxHealth`,
   * dealt by `offenderId` if anyone (#1789): recorded only if a status on
   * it answers a line the packet left Health under, with the triggers that
   * do. GW1 asks no crossing, only a real loss that does not kill (#1818):
   * a bearer already under the line answers its next hit. One packet may
   * answer two lines. A status already waiting to answer one, undrained,
   * does not answer another.
   */
  public recordHealthDrop(
    offenderId: string | undefined,
    from: number,
    to: number,
    maxHealth: number,
  ): void {
    if (to <= 0 || to >= from) {
      return;
    }
    const answering = this.#answering("bearer-health-drops-below");
    if (answering.length === 0) {
      return;
    }
    const pending = new Set(
      this.#changes.flatMap((change) =>
        change.kind === "health-dropped" ? change.fired.map(({ statusId }) => statusId) : [],
      ),
    );
    const fired = answering.filter(
      ({ statusId, trigger }) =>
        !pending.has(statusId) && to < (trigger.healthBelow ?? 0) * maxHealth,
    );
    if (fired.length > 0) {
      this.#changes.push({ kind: "health-dropped", offenderId, fired });
    }
  }

  /**
   * Spend the oldest status that negates fatal damage (#1789), but not a
   * copy of one already spent elsewhere this tick (#1955), recorded as
   * ended, with its `bearer-fatal-damage-negated` triggers aimed at
   * `offenderId`; `undefined` if none is up.
   */
  public takeFatalNegation(offenderId: string | undefined): StatusId | undefined {
    for (const status of this.#statuses.values()) {
      const definition = getStatusDefinition(status.id);
      const key = spentKey(status.id, status.sourceId);
      if (
        definition.negatesFatalDamage &&
        !(definition.endsEverywhereWhenSpent && this.#spent.has(key))
      ) {
        if (definition.endsEverywhereWhenSpent) {
          this.#spent.add(key);
        }
        this.#end([status.id]);
        const fired = definition.triggers
          .filter((trigger) => trigger.on === "bearer-fatal-damage-negated")
          .map((trigger) => ({ statusId: status.id, sourceId: status.sourceId, trigger }));
        this.#changes.push({
          kind: "fatal-negated",
          offenderId,
          statusId: status.id,
          sourceId: status.sourceId,
          fired,
        });
        return status.id;
      }
    }
    return undefined;
  }

  #answering(event: StatusTriggerEvent): AnsweringTrigger[] {
    return this.triggersOn(event);
  }

  /** Record a condition newly on the bearer (#887); any other category is not one. */
  #gained(id: StatusId, durationSeconds: number): void {
    if (getStatusDefinition(id).category === "condition") {
      this.#changes.push({ kind: "gained-condition", id, durationSeconds });
    }
  }

  /**
   * Record a hex or an enchantment `id` from `sourceId` landing on the
   * bearer, new or renewed (#1403), only if a status on it answers that,
   * with the triggers that do: `id` itself never answers its own landing.
   */
  #gainedHexOrEnchantment(id: StatusId, sourceId: string): void {
    const { category } = getStatusDefinition(id);
    if (category !== "hex" && category !== "enchantment") {
      return;
    }
    const fired = this.triggersOn(
      "bearer-gains-hex-or-enchantment",
      ...(category === "enchantment" ? (["bearer-gains-enchantment"] as const) : []),
    ).filter(({ statusId }) => statusId !== id);
    if (fired.length > 0) {
      this.#changes.push({ kind: "gained-hex-or-enchantment", id, sourceId, fired });
    }
  }

  /**
   * Whether hex `id` from `sourceId` fails to land (#1403): with a status
   * on the bearer that breaks the next hex, that status ends and the hex's
   * source is owed its damage. Anything not a hex lands.
   */
  #breaksHex(id: StatusId, sourceId: string): boolean {
    if (getStatusDefinition(id).category !== "hex") {
      return false;
    }
    for (const { id: breaker } of this.active) {
      const breaks = getStatusDefinition(breaker).breaksNextHex;
      if (breaks !== undefined) {
        this.#end([breaker]);
        this.#changes.push({ kind: "broke-hex", statusId: breaker, toId: sourceId, ...breaks });
        return true;
      }
    }
    return false;
  }

  /**
   * The status that fails the bearer's next spell on a target of this
   * side (#1475), if any: the newest of those that do, as removal takes
   * the newest first. It is not ended here.
   */
  public spellFailer(on: FailsNextSpell["on"]): ActiveStatus | undefined {
    return this.active.findLast(({ id }) => getStatusDefinition(id).failsNextSpell?.on === on);
  }

  /** The status that would stop the next hex on the bearer (#1403), oldest first, if any. */
  public hexBreaker(): StatusId | undefined {
    return this.active.find(({ id }) => getStatusDefinition(id).breaksNextHex !== undefined)?.id;
  }

  /** In the order applied, oldest first: one frozen array until the set changes. */
  public get active(): readonly ActiveStatus[] {
    return (this.#active ??= Object.freeze([...this.#statuses.values()]));
  }

  /** `aggregateModifiers(this.active)`, folded once until the set changes. */
  public get modifiers(): StatusModifiers {
    if (this.#foldEpoch !== foldEpoch) {
      this.#fold = undefined;
      this.#foldEpoch = foldEpoch;
    }
    return (this.#fold ??= aggregateModifiers(this.active));
  }

  /** Write how many times over `id` counts (`ActiveStatus.stacks`); not held: nothing. */
  public setStacks(id: StatusId, stacks: number): void {
    const held = this.#statuses.get(id);
    // `link` writes the same count every tick: that keeps the fold.
    if (held !== undefined && held.stacks !== stacks) {
      held.stacks = stacks;
      this.#touch();
    }
  }

  public has(id: StatusId): boolean {
    return this.#statuses.has(id);
  }

  public get(id: StatusId): ActiveStatus | undefined {
    return this.#statuses.get(id);
  }

  public get size(): number {
    return this.#statuses.size;
  }

  /**
   * Apply (or refresh) a status. Durations do not stack — the longer of
   * the existing and incoming duration wins, so re-applying a shorter
   * one never shortens a longer one already running. A hex or an
   * enchantment is replaced outright by a recast at the same or a higher
   * rank, even a shorter one, its source and ranks the new ones, and a
   * lower-rank recast leaves it as it is (#3981). In an exclusive
   * category the new one replaces every one of its category, itself
   * included, at the incoming duration (a stance, #523).
   *
   * A status that spreads starts a new outbreak, even where the duration
   * already running is the longer one: a new cast is a new outbreak (#765).
   *
   * Returns whether it is newly on the bearer: `false` for a refresh, or
   * for a duration of nothing. What a status does once, as it lands
   * (deep wound's health), hangs on this. A status newly on it ends every
   * one that ends when its bearer gains that category (#919). A hex a
   * status breaks never lands (#1403): `false`, and nothing else changes;
   * nor does one that `ignoresReapplication` already on the bearer (#2321).
   *
   * `returnPoint` is where its source stands as it casts, for a
   * `returnsSource` status (#1826): only the instance this call puts up
   * carries it. One kept for its longer duration keeps its own, and its
   * own `ranks` (#1976): whichever wins keeps the ranks it landed with.
   */
  public apply(
    id: StatusId,
    appliedSeconds: number,
    sourceId: string,
    ranks: ReadonlyMap<string, number>,
    returnPoint: ReturnPoint | null = null,
    sourceSkillId?: string,
  ): boolean {
    if (appliedSeconds <= 0 || this.isImmuneTo(id) || this.#breaksHex(id, sourceId)) {
      return false;
    }
    const wasActive = this.#statuses.has(id);
    const definition = getStatusDefinition(id);
    if (wasActive && definition.ignoresReapplication) {
      return false;
    }
    const durationSeconds =
      definition.category === "chant" || definition.category === "shout"
        ? appliedSeconds * this.#chantShoutDurationMultiplier()
        : appliedSeconds;
    const exclusive = EXCLUSIVE_CATEGORIES.has(definition.category);
    const replaced = this.#statuses.get(id);
    // A hex or an enchantment recast by rank (#3981): a lower one is
    // refused outright, its duration, source, ranks and counters as they were.
    const byRank = replaced !== undefined && RECAST_BY_RANK.has(definition.category);
    if (byRank && !recastReplaces(replaced.ranks, ranks)) {
      return false;
    }
    // A recast that replaces it: its source does not return (#1826), but
    // from where the new one does, when that one keeps its spot (#1930).
    let returnsTo = returnPoint;
    if (
      replaced !== undefined &&
      (exclusive || byRank || replaced.remainingSeconds < durationSeconds)
    ) {
      if (definition.returnsSource?.recastKeepsPoint === true && replaced.returnPoint !== null) {
        returnsTo = replaced.returnPoint;
      }
      replaced.returnPoint = null;
    }
    if (exclusive) {
      this.removeByCategory(definition.category);
    }
    const existing = this.#statuses.get(id);
    const outbreak = definition.spreads
      ? { infected: new Set<string>(), refused: new Set<string>() }
      : null;
    // A re-application is the newest, whichever duration wins: removal
    // takes the newest first (`removeByCategory`).
    this.#delete(id);
    if (!byRank && existing !== undefined && existing.remainingSeconds >= durationSeconds) {
      existing.outbreak = outbreak;
      // A recast signet starts its count again (#1916), never adds to it.
      existing.attacksMadeLeft = definition.endsAfterAttackCount;
      existing.castsLeft = definition.borrowsAttribute?.uses;
      existing.hitsTaken = 0;
      existing.struck = false;
      this.#set(id, existing);
      return false;
    }
    this.#set(id, {
      id,
      remainingSeconds: durationSeconds,
      durationSeconds,
      attacksLeft: definition.endsAfterAttacks,
      hitsLeft: definition.endsAfterHits?.count,
      hitsTaken: 0,
      struck: false,
      unblockableLeft: definition.unblockableAttacks,
      attacksMadeLeft: definition.endsAfterAttackCount,
      spellsLeft:
        definition.nextSpells === undefined
          ? undefined
          : Math.round(statAt(definition.nextSpells.count, ranks)),
      castsLeft: definition.borrowsAttribute?.uses,
      skillsLeft:
        definition.nextSkill === undefined
          ? undefined
          : Math.round(statAt(definition.nextSkill.count, ranks)),
      ownSkillsLeft: ownSkillUses(definition, ranks),
      triggersLeft:
        definition.endsAfterTriggers === undefined
          ? undefined
          : Math.round(statAt(definition.endsAfterTriggers, ranks)),
      reflectionsLeft: definition.reflectsAttackDamage?.times,
      touchFailsLeft: definition.failsFoeTouchSkills,
      hexLengtheningLeft: definition.nextIncomingHexDurationMultiplier !== undefined,
      stacks: 1,
      sourceId,
      sourceSkillId,
      ranks,
      outbreak,
      maintained: null,
      projected: null,
      returnPoint: definition.returnsSource === undefined ? null : returnsTo,
      stepTargetId: null,
    });
    this.#gainedHexOrEnchantment(id, sourceId);
    if (!wasActive) {
      this.#gained(id, durationSeconds);
      this.#endOnGaining(definition.category);
      this.#end(definition.immuneTo.filter((immune) => this.#statuses.has(immune)));
      this.#stripEnchantments(definition);
    }
    return !wasActive;
  }

  /**
   * Whether a status on the bearer keeps `id` off it (#1455): Avatar of
   * Grenth's Disease, or any enchantment under Well of the Profane (#1732).
   * Frigid Armor's `refuses` keeps Burning off too (#2373). A body that
   * is not fleshy refuses what only flesh carries, and a spirit every hex
   * and condition but Burning (#3881).
   */
  public isImmuneTo(id: StatusId): boolean {
    if (this.#body !== "fleshy" && FLESHY_ONLY.includes(id)) {
      return true;
    }
    if (this.#body === "spirit") {
      const { category } = getStatusDefinition(id);
      if (category === "hex" || (category === "condition" && id !== "burning")) {
        return true;
      }
    }
    if (getStatusDefinition(id).category === "enchantment" && preventsEnchantments(this.active)) {
      return true;
    }
    return this.active.some((status) => {
      const definition = getStatusDefinition(status.id);
      return definition.immuneTo.includes(id) || definition.refuses.includes(id);
    });
  }

  /**
   * Catch a spreading status from a bearer of `outbreak` (#765). The
   * longer duration wins, as for `apply`, but a combatant already
   * carrying it keeps the outbreak it has.
   * `ranks` are the carrier copy's (#1976): a caught one scales as the cast did.
   */
  public catch(
    id: StatusId,
    durationSeconds: number,
    sourceId: string,
    outbreak: Outbreak,
    ranks: ReadonlyMap<string, number>,
  ): void {
    if (durationSeconds <= 0 || this.isImmuneTo(id) || this.#breaksHex(id, sourceId)) {
      return;
    }
    const existing = this.#statuses.get(id);
    if (existing !== undefined) {
      if (durationSeconds > existing.remainingSeconds) {
        this.#gainedHexOrEnchantment(id, sourceId);
      }
      existing.remainingSeconds = Math.max(existing.remainingSeconds, durationSeconds);
      // A bar is never over full.
      existing.durationSeconds = Math.max(existing.durationSeconds, existing.remainingSeconds);
      this.#hastened.delete(existing);
      return;
    }
    this.#set(id, {
      id,
      remainingSeconds: durationSeconds,
      durationSeconds,
      attacksLeft: undefined,
      hitsLeft: undefined,
      hitsTaken: 0,
      struck: false,
      unblockableLeft: undefined,
      attacksMadeLeft: undefined,
      spellsLeft: undefined,
      castsLeft: undefined,
      skillsLeft: undefined,
      ownSkillsLeft: undefined,
      triggersLeft: undefined,
      reflectionsLeft: undefined,
      touchFailsLeft: undefined,
      hexLengtheningLeft: false,
      stacks: 1,
      sourceId,
      sourceSkillId: undefined,
      ranks,
      outbreak,
      maintained: null,
      projected: null,
      returnPoint: null,
      stepTargetId: null,
    });
    this.#gained(id, durationSeconds);
    this.#gainedHexOrEnchantment(id, sourceId);
  }

  /**
   * Maintain an enchantment from `sourceId` (#837): it lasts until
   * something ends it, so `advance` never expires it. One of the same id
   * already on the bearer is replaced, whoever maintains it, and this one
   * is the newest, as `apply` makes it. Returns whether it is newly on the
   * bearer; one that is ends what `apply` would end. Throws for a status that is not an enchantment: a catalog bug,
   * not data.
   * `stepTargetId` is the ally a `stepsToTarget` status steps its source
   * to (#1930).
   */
  public maintain(
    id: StatusId,
    sourceId: string,
    seq: number,
    ranks: ReadonlyMap<string, number>,
    returnPoint: ReturnPoint | null = null,
    stepTargetId: string | null = null,
    sourceSkillId?: string,
  ): boolean {
    const definition = getStatusDefinition(id);
    if (definition.category !== "enchantment") {
      throw new Error(`only an enchantment can be maintained, not ${id}`);
    }
    const wasActive = this.#delete(id);
    this.#set(id, {
      id,
      remainingSeconds: Number.POSITIVE_INFINITY,
      durationSeconds: Number.POSITIVE_INFINITY,
      attacksLeft: undefined,
      hitsLeft: undefined,
      hitsTaken: 0,
      struck: false,
      unblockableLeft: undefined,
      attacksMadeLeft: undefined,
      spellsLeft: undefined,
      castsLeft: undefined,
      skillsLeft: undefined,
      ownSkillsLeft: undefined,
      triggersLeft: undefined,
      reflectionsLeft: undefined,
      touchFailsLeft: undefined,
      hexLengtheningLeft: false,
      stacks: 1,
      sourceId,
      sourceSkillId,
      ranks,
      outbreak: null,
      maintained: { seq, outOfRangeSeconds: 0 },
      projected: null,
      returnPoint: definition.returnsSource === undefined ? null : returnPoint,
      stepTargetId: definition.stepsToTarget === undefined ? null : stepTargetId,
    });
    this.#gainedHexOrEnchantment(id, sourceId);
    if (!wasActive) {
      this.#endOnGaining("enchantment");
    }
    return !wasActive;
  }

  /**
   * Hold `id`, a `linked` caster status (#4167), for `stacks` of the
   * bearer's hexes alive on foes, the longest of them `remainingSeconds`
   * of `durationSeconds` from its end: `advance` never expires it, and the
   * simulation removes it with its last hex. Already held: its stacks and
   * clock follow, its ranks the ones it landed with. Returns whether it is
   * newly on the bearer.
   */
  public link(
    id: StatusId,
    sourceId: string,
    ranks: ReadonlyMap<string, number>,
    stacks: number,
    remainingSeconds: number,
    durationSeconds: number,
  ): boolean {
    const held = this.#statuses.get(id);
    if (held !== undefined) {
      this.setStacks(id, stacks);
      held.remainingSeconds = remainingSeconds;
      held.durationSeconds = durationSeconds;
      return false;
    }
    this.#set(id, {
      id,
      remainingSeconds,
      durationSeconds,
      attacksLeft: undefined,
      hitsLeft: undefined,
      hitsTaken: 0,
      struck: false,
      unblockableLeft: undefined,
      attacksMadeLeft: undefined,
      spellsLeft: undefined,
      castsLeft: undefined,
      skillsLeft: undefined,
      ownSkillsLeft: undefined,
      triggersLeft: undefined,
      reflectionsLeft: undefined,
      touchFailsLeft: undefined,
      hexLengtheningLeft: false,
      stacks,
      sourceId,
      sourceSkillId: undefined,
      ranks,
      outbreak: null,
      maintained: null,
      projected: null,
      returnPoint: null,
      stepTargetId: null,
    });
    return true;
  }

  /**
   * Wear `id` from a spirit, `sourceId` (#1064), for as long as the
   * simulation keeps projecting it: `advance` never expires it, and it is
   * removed when its bearer leaves every such spirit's range. Already
   * worn: nothing. Returns whether it is newly on the bearer.
   */
  public project(id: StatusId, sourceId: string, ranks: ReadonlyMap<string, number>): boolean {
    if (this.#statuses.has(id) || this.isImmuneTo(id)) {
      return false;
    }
    this.#set(id, {
      id,
      remainingSeconds: Number.POSITIVE_INFINITY,
      durationSeconds: Number.POSITIVE_INFINITY,
      attacksLeft: undefined,
      hitsLeft: undefined,
      hitsTaken: 0,
      struck: false,
      unblockableLeft: undefined,
      attacksMadeLeft: undefined,
      spellsLeft: undefined,
      castsLeft: undefined,
      skillsLeft: undefined,
      ownSkillsLeft: undefined,
      triggersLeft: undefined,
      reflectionsLeft: undefined,
      touchFailsLeft: undefined,
      hexLengtheningLeft: false,
      stacks: 1,
      sourceId,
      sourceSkillId: undefined,
      ranks,
      outbreak: null,
      maintained: null,
      projected: { ageSeconds: 0 },
      returnPoint: null,
      stepTargetId: null,
    });
    const definition = getStatusDefinition(id);
    this.#endOnGaining(definition.category);
    this.#stripEnchantments(definition);
    return true;
  }

  /** What a chant or a shout put on the bearer now lasts, times its applied duration (#1423). */
  #chantShoutDurationMultiplier(): number {
    let multiplier = 1;
    for (const { id } of this.#statuses.values()) {
      multiplier *= getStatusDefinition(id).chantShoutDurationMultiplier;
    }
    return multiplier;
  }

  /**
   * The bearer cast a spell (#1614), `atFoe` if at a foe (#2132): every
   * status that renews on that is renewed.
   */
  public castSpell(atFoe: boolean): void {
    this.#renew("bearer-casts-spell");
    if (atFoe) {
      this.#renew("bearer-casts-spell-at-foe");
    }
  }

  /**
   * Every status that renews on `event` is back to the duration it was
   * applied with (#2501).
   */
  #renew(event: RenewEvent): void {
    for (const status of this.#statuses.values()) {
      if (getStatusDefinition(status.id).renewsOn.includes(event)) {
        status.remainingSeconds = status.durationSeconds;
        this.#hastened.delete(status);
      }
    }
  }

  /**
   * A chant or a shout ended on the bearer (#1423): every status that
   * renews on that is back to the duration it was applied with, and the
   * triggers that answer it, in `active` order, are returned to fire.
   */
  public chantOrShoutEnded(): AnsweringTrigger[] {
    this.#renew("chant-or-shout-ends");
    return this.triggersOn("bearer-chant-or-shout-ends");
  }

  /**
   * One of `id`'s triggers fired (#1423): one fewer before it ends.
   * Returns whether that ended it, recorded as ended.
   */
  public spendTrigger(id: StatusId): boolean {
    const status = this.#statuses.get(id);
    if (status?.triggersLeft === undefined) {
      return false;
    }
    status.triggersLeft -= 1;
    if (status.triggersLeft > 0) {
      return false;
    }
    this.#end([id]);
    return true;
  }

  /**
   * `id` reflected a blow (#1754): one fewer before it ends. Returns
   * whether that ended it, recorded as ended.
   */
  public spendReflection(id: StatusId): boolean {
    const status = this.#statuses.get(id);
    if (status?.reflectionsLeft === undefined) {
      return false;
    }
    status.reflectionsLeft -= 1;
    if (status.reflectionsLeft > 0) {
      return false;
    }
    this.#end([id]);
    return true;
  }

  /** The newest status that fails a foe's touch skill on the bearer (#1966), if any. */
  public touchFailer(): ActiveStatus | undefined {
    return this.active.findLast(({ touchFailsLeft }) => touchFailsLeft !== undefined);
  }

  /**
   * `id` failed a foe's touch skill (#1966): one fewer before it ends.
   * Returns whether that ended it, recorded as ended.
   */
  public spendTouchFail(id: StatusId): boolean {
    const status = this.#statuses.get(id);
    if (status?.touchFailsLeft === undefined) {
      return false;
    }
    status.touchFailsLeft -= 1;
    if (status.touchFailsLeft > 0) {
      return false;
    }
    this.#end([id]);
    return true;
  }

  /**
   * A hex of `attributeId` is landing on the bearer (#2311): what the
   * newest status still lengthening one multiplies its duration by, at
   * that status's ranks, spending it. 1 with none: nothing is spent.
   */
  public lengthenIncomingHex(attributeId: string | undefined): number {
    const status = this.active.findLast(
      ({ id, hexLengtheningLeft }) =>
        hexLengtheningLeft &&
        getStatusDefinition(id).nextIncomingHexDurationMultiplier?.attributeId === attributeId,
    );
    const lengthening =
      status === undefined
        ? undefined
        : getStatusDefinition(status.id).nextIncomingHexDurationMultiplier;
    if (status === undefined || lengthening === undefined) {
      return 1;
    }
    status.hexLengtheningLeft = false;
    return statAt(lengthening.multiplier, status.ranks);
  }

  /** Gaining `definition`, end every enchantment on the bearer if it holds none (#1732). */
  #stripEnchantments(definition: StatusDefinition): void {
    if (definition.preventsEnchantments) {
      this.removeByCategory("enchantment");
    }
  }

  /** A status of `category` is newly on the bearer (#919): Natural Stride ends on a hex. */
  #endOnGaining(category: StatusCategory): void {
    this.#end(
      this.active
        .filter(({ id }) =>
          getStatusDefinition(id).endsWhenBearerGains.some((gained) => gained === category),
        )
        .map(({ id }) => id),
    );
  }

  /**
   * Remove every status, of every category: what a respawn leaves. A
   * reset, not an ending: nothing is recorded (#887).
   */
  public clear(): void {
    this.#statuses.clear();
    this.#touch();
  }

  /**
   * End every status, of every category, each recorded as ended, in
   * `active` order: what a death does (#940), so every `ends` trigger fires.
   * No `bearer-loses-enchantment` does.
   */
  public endAll(): void {
    // The dead lose no enchantment to answer (#1437).
    this.#end([...this.#statuses.keys()], false, true);
  }

  /**
   * End every `endsOnSourceDeath` status `sourceId` put on, each recorded
   * as ended (#4165): what its caster's death does to Life Siphon.
   */
  public endFromDeadSource(sourceId: string): void {
    this.#end(
      [...this.#statuses.values()]
        .filter(
          (status) =>
            status.sourceId === sourceId && getStatusDefinition(status.id).endsOnSourceDeath,
        )
        .map(({ id }) => id),
    );
  }

  /** End one status by id, recorded as ended (#1022): a trigger that spends it. */
  public end(id: StatusId): void {
    this.#end([id]);
  }

  /**
   * Take the bearer's ashes, its `"item"` status (#1434), off without
   * recording the end: the simulation fires their drop itself, where the
   * bearer stands now. `undefined` when it holds none.
   */
  public dropItem():
    { readonly id: StatusId; readonly sourceId: string; readonly heldSeconds: number } | undefined {
    for (const status of this.#statuses.values()) {
      if (getStatusDefinition(status.id).category === "item") {
        this.#delete(status.id);
        return { id: status.id, sourceId: status.sourceId, heldSeconds: heldSecondsOf(status) };
      }
    }
    return undefined;
  }

  /** Remove one status by id. Returns whether anything was removed. */
  public remove(id: StatusId): boolean {
    const had = this.#statuses.has(id);
    this.#end([id]);
    return had;
  }

  /**
   * Remove up to `count` statuses of a category — the shape every
   * "remove a condition"/"strip an enchantment" skill needs. Returns what
   * it actually removed, so a caller can report exactly what it stripped,
   * and the skill that put each on, for one that copies it (#1928).
   *
   * The newest applied goes first, as in GW1 (#521), where covering an
   * important enchantment or condition with a cheaper one is a tactic.
   * With a `profession`, only that profession's statuses go (#845): "lose
   * 1 Dervish enchantment". With a `statusId`, only that status (#1549):
   * "Charge!"'s "lose the Crippled condition". With an `orCategory`, its
   * statuses go too, out of the same count (#2291).
   */
  public removeByCategory(
    category: StatusCategory,
    count = Number.POSITIVE_INFINITY,
    profession?: ProfessionId,
    statusId?: StatusId,
    orCategory?: StatusCategory,
  ): RemovedStatus[] {
    const removed: RemovedStatus[] = [];
    for (const status of [...this.#statuses.values()].reverse()) {
      if (removed.length >= count) {
        break;
      }
      const definition = getStatusDefinition(status.id);
      if (
        (definition.category === category || definition.category === orCategory) &&
        (profession === undefined || definition.profession === profession) &&
        (statusId === undefined || status.id === statusId)
      ) {
        removed.push({ id: status.id, sourceSkillId: status.sourceSkillId });
      }
    }
    this.#end(removed.map(({ id }) => id));
    return removed;
  }

  /**
   * Split a hit of `amount` on the bearer (#1108, #1986): with a status
   * whose rule takes it, the newest, its share, rounded down, is recorded
   * and the rest returned; without one, all of it. A bond to its source
   * takes only the hits its `from` names, a `physical` one (Symbiotic
   * Bond) or an `attack` (Life Bond, less its reduction, #2291); one on
   * any hit (Dark Bond) to the closest minion.
   */
  public redirect(amount: number, physical: boolean, attack: boolean): number {
    for (const status of [...this.#statuses.values()].reverse()) {
      const definition = getStatusDefinition(status.id);
      const toClosestMinion = definition.redirectsDamageToMinion > 0;
      const bond = definition.redirectsDamage;
      const share = toClosestMinion
        ? definition.redirectsDamageToMinion
        : bond !== undefined && (bond.from === "physical" ? physical : attack)
          ? bond.share
          : 0;
      if (share > 0) {
        const sent = Math.floor(amount * share);
        const taken = Math.max(
          0,
          sent -
            (toClosestMinion || bond === undefined
              ? 0
              : Math.round(statAt(bond.reduction, status.ranks))),
        );
        if (taken > 0) {
          this.#changes.push({
            kind: "redirected-damage",
            toId: status.sourceId,
            amount: taken,
            toClosestMinion,
          });
        }
        return amount - sent;
      }
    }
    return amount;
  }

  /**
   * Every status on the bearer that `acted` names, and whose source pays
   * for it (#1265), records that payment for its source, landed when the
   * tick drains: Shelter's spirit loses 51 for the blow it capped.
   */
  public chargeSources(acted: (definition: StatusDefinition) => boolean): void {
    for (const status of this.#statuses.values()) {
      const definition = getStatusDefinition(status.id);
      if (definition.sourceLosesHealth !== undefined && acted(definition)) {
        this.#changes.push({
          kind: "charged-source",
          statusId: status.id,
          toId: status.sourceId,
          amount: definition.sourceLosesHealth,
        });
      }
    }
  }

  /**
   * Spend the newest status that reverses the next damage (#987),
   * recorded as ended, and return its cap; `undefined` if none is up.
   */
  public takeReversal(): { readonly id: StatusId; readonly cap: number } | undefined {
    for (const status of [...this.#statuses.values()].reverse()) {
      const cap = getStatusDefinition(status.id).reversesNextDamage;
      if (cap !== undefined) {
        this.#end([status.id]);
        return { id: status.id, cap: Math.round(statAt(cap, status.ranks)) };
      }
    }
    return undefined;
  }

  /**
   * Spend the newest status that reflects the next damage (#2187) on
   * `damage` from `dealerId`, recorded as ended, and return its
   * id; `undefined` if none is up. Up to its cap goes back to the dealer
   * when the tick drains; nobody's damage goes back to nobody.
   */
  public takeNextDamageReflection(
    dealerId: string | undefined,
    damage: number,
  ): StatusId | undefined {
    for (const status of [...this.#statuses.values()].reverse()) {
      const reflects = getStatusDefinition(status.id).reflectsNextDamage;
      if (reflects !== undefined) {
        this.#end([status.id]);
        if (dealerId !== undefined) {
          this.#changes.push({
            kind: "reflected-next",
            statusId: status.id,
            sourceId: status.sourceId,
            toId: dealerId,
            damage: Math.min(damage, Math.round(statAt(reflects.cap, status.ranks))),
          });
        }
        return status.id;
      }
    }
    return undefined;
  }

  /**
   * What the bearer's melee blows deal instead of hitting (#2472), from
   * the first status up that replaces them, at its ranks as it landed;
   * `undefined` if none is up.
   */
  public meleeBlowReplacement(): MeleeBlowReplacement | undefined {
    for (const status of this.#statuses.values()) {
      const replaces = getStatusDefinition(status.id).replacesMeleeBlows;
      if (replaces !== undefined) {
        return {
          damage: Math.round(statAt(replaces.damage, status.ranks)),
          skillId: replaces.skillId,
        };
      }
    }
    return undefined;
  }

  /** The cap on each hit a status turns into healing (#2187), the highest up; `undefined` if none. */
  public damageToHealingCap(): number | undefined {
    let cap: number | undefined;
    for (const { id, ranks } of this.#statuses.values()) {
      const turns = getStatusDefinition(id).damageToHealing;
      const at = turns === undefined ? undefined : Math.round(statAt(turns.cap, ranks));
      if (at !== undefined && (cap === undefined || at > cap)) {
        cap = at;
      }
    }
    return cap;
  }

  /**
   * Take up to `count` statuses of a category off the bearer, newest first,
   * as `removeByCategory`, with the time each had left (#944): Plague
   * Touch's "transfer ... with their remaining durations", and the ranks
   * each landed with (#1976).
   */
  public takeNewest(
    category: StatusCategory,
    count: number,
  ): Pick<ActiveStatus, "id" | "remainingSeconds" | "ranks">[] {
    const taken = [...this.#statuses.values()]
      .reverse()
      .filter(({ id }) => getStatusDefinition(id).category === category)
      .slice(0, count)
      .map(({ id, remainingSeconds, ranks }) => ({ id, remainingSeconds, ranks }));
    this.#end(taken.map(({ id }) => id));
    return taken;
  }

  /**
   * An attack hit the bearer or was blocked (#524): one fewer for every
   * status that ends after so many. Returns the ids that ended on it.
   */
  public countIncomingAttack(): StatusId[] {
    const ended: StatusId[] = [];
    for (const status of this.#statuses.values()) {
      if (status.attacksLeft !== undefined) {
        status.attacksLeft -= 1;
        if (status.attacksLeft <= 0) {
          ended.push(status.id);
        }
      }
    }
    this.#end(ended);
    return ended;
  }

  /**
   * The bearer attacked with `weapon` (#1604): whether a status of its own
   * makes this attack unblockable, one held for a weapon class only for a
   * blow of it (#2335), each such status one attack fewer, and the ids
   * that ended on it. A counted status, as Guiding Hands, counts every
   * attack, even one another status, as Guided Weapon, already made
   * unblockable: GW1's "next N attacks" counts attacks, not saves.
   */
  public spendUnblockableAttack(weapon: Weapon): {
    readonly unblockable: boolean;
    readonly ended: StatusId[];
  } {
    let unblockable = false;
    const ended: StatusId[] = [];
    for (const status of this.#statuses.values()) {
      const definition = getStatusDefinition(status.id);
      unblockable ||=
        definition.attacksUnblockable && weaponAnswers(definition.attacksUnblockableWeapon, weapon);
      if (status.unblockableLeft !== undefined && status.unblockableLeft > 0) {
        unblockable = true;
        status.unblockableLeft -= 1;
        if (status.unblockableLeft <= 0) {
          ended.push(status.id);
        }
      }
    }
    this.#end(ended);
    return { unblockable, ended };
  }

  /**
   * The bearer attacked (#1916): one fewer for every status that ends
   * after so many of its attacks, hit, miss or block. Returns the ids
   * that ended on it.
   */
  public spendAttack(): StatusId[] {
    const ended: StatusId[] = [];
    for (const status of this.#statuses.values()) {
      if (status.attacksMadeLeft !== undefined) {
        status.attacksMadeLeft -= 1;
        if (status.attacksMadeLeft <= 0) {
          ended.push(status.id);
        }
      }
    }
    this.#end(ended);
    return ended;
  }

  /**
   * The bearer is struck by an attack packet (#2362): every status that
   * cuts the first such packet and has not yet cut one is spent now.
   * Returns their multipliers, multiplied: 1 with none.
   */
  public strikeAttackDamageTaken(): number {
    let multiplier = 1;
    for (const status of this.#statuses.values()) {
      const cut = getStatusDefinition(status.id).attackDamageTakenMultiplier;
      if (cut !== 1 && !status.struck) {
        status.struck = true;
        multiplier *= cut;
      }
    }
    return multiplier;
  }

  /**
   * Spend the newest status that cuts the next packet (#2428), recorded
   * as ended, and return its cut at the caster's rank; 0 if none is up.
   */
  public takeNextDamageReduction(): number {
    for (const status of [...this.#statuses.values()].reverse()) {
      const cut = getStatusDefinition(status.id).nextDamageReduction;
      if (cut !== undefined) {
        this.#end([status.id]);
        return Math.round(statAt(cut, status.ranks));
      }
    }
    return 0;
  }

  /**
   * The bearer just lost `amount` Health to damage (#2503): returns what
   * of it its lowest `damagePerSecondCap` heals back, what takes the last
   * second's kept damage over the cap, and keeps the rest in the window.
   * 0 with no cap.
   */
  public damageOverCap(amount: number): number {
    let cap: number | undefined;
    for (const status of this.#statuses.values()) {
      const stat = getStatusDefinition(status.id).damagePerSecondCap;
      if (stat !== undefined) {
        const each = Math.round(statAt(stat, status.ranks));
        cap = cap === undefined ? each : Math.min(cap, each);
      }
    }
    if (cap === undefined) {
      return 0;
    }
    const kept = this.#recentDamage.reduce((sum, { amount: each }) => sum + each, 0);
    const over = Math.min(amount, Math.max(0, kept + amount - cap));
    this.#recentDamage.push({ age: 0, amount: amount - over });
    return over;
  }

  /**
   * The bearer took a packet (#2190): every status that takes more off
   * each one counts it. Returns what they take off this one, Shield of
   * Absorption's 5 off the first, 10 off the second, and so on.
   */
  public countHitTaken(): number {
    let reduction = 0;
    for (const status of this.#statuses.values()) {
      const step = getStatusDefinition(status.id).damageReductionPerHitTaken;
      if (step !== undefined) {
        status.hitsTaken += 1;
        reduction += step * status.hitsTaken;
      }
    }
    return reduction;
  }

  /**
   * One of the bearer's blows of `weaponId` hit (#939): one fewer for
   * every status that ends after so many hits with a weapon it is, or
   * with any weapon (#1022). Returns
   * the ids that ended on it.
   */
  public countHit(weaponId: WeaponId): StatusId[] {
    const ended: StatusId[] = [];
    for (const status of this.#statuses.values()) {
      const limit = getStatusDefinition(status.id).endsAfterHits;
      if (
        status.hitsLeft !== undefined &&
        limit !== undefined &&
        (limit.weapon === undefined || wieldsFor(weaponId, limit.weapon))
      ) {
        status.hitsLeft -= 1;
        if (status.hitsLeft <= 0) {
          ended.push(status.id);
        }
      }
    }
    this.#end(ended);
    return ended;
  }

  /**
   * The bearer started `skill` (#1505): every status whose
   * `nextSkillRule` answers its kind ends, and so does every one that
   * ends on any other kind (#1730), unanswered. Returns each, in
   * `active` order, with its rule and whether it answered.
   */
  public useNextSkillRules(skill: Skill): readonly {
    readonly statusId: StatusId;
    readonly rule: NextSkillRule;
    readonly answered: boolean;
    /** Its source's, as it landed (#2502): what its scaled numbers read. */
    readonly ranks: ReadonlyMap<string, number>;
  }[] {
    const used = this.active.flatMap(({ id, ranks }) => {
      const definition = getStatusDefinition(id);
      const rule = definition.nextSkillRule;
      if (rule === undefined) {
        return [];
      }
      const answered = nextSkillAnswers(rule.which, skill);
      return answered || definition.endsWhenBearerUsesOtherSkill
        ? [{ statusId: id, rule, answered, ranks }]
        : [];
    });
    this.#end(used.map(({ statusId }) => statusId));
    return used;
  }

  /**
   * The bearer started an attack skill (#1869): every status that ends
   * when it does is gone. Returns the ids that ended on it.
   */
  public endOnBearerStartAttackSkill(): StatusId[] {
    const ended = this.active
      .filter(({ id }) => getStatusDefinition(id).endsWhenBearerUsesAttackSkill)
      .map(({ id }) => id);
    this.#end(ended);
    return ended;
  }

  /**
   * The bearer used `skill` (#1761): one fewer for every status whose
   * counted `ownSkillModifiers` answer it, as Extend Enchantments' "your
   * next Dervish enchantment". Returns the ids that ended on it.
   */
  public useOwnSkillModifiers(skill: Skill): StatusId[] {
    const ended: StatusId[] = [];
    for (const status of this.#statuses.values()) {
      const counted = getStatusDefinition(status.id).ownSkillModifiers.some(
        ({ uses, filter }) => uses !== undefined && ownSkillAnswers(filter, skill),
      );
      if (status.ownSkillsLeft !== undefined && counted) {
        status.ownSkillsLeft -= 1;
        if (status.ownSkillsLeft <= 0) {
          ended.push(status.id);
        }
      }
    }
    this.#end(ended);
    return ended;
  }

  /**
   * A spell of the bearer's started (#526): one fewer for every status
   * that holds the next spells. Returns the ids that ended on it.
   */
  public countSpellStarted(): StatusId[] {
    const ended: StatusId[] = [];
    for (const status of this.#statuses.values()) {
      if (status.spellsLeft !== undefined) {
        status.spellsLeft -= 1;
        if (status.spellsLeft <= 0) {
          ended.push(status.id);
        }
      }
    }
    this.#end(ended);
    return ended;
  }

  /**
   * What the bearer's `skill` scales with instead of its own attribute
   * (#1929): the newest `borrowsAttribute` of its type, if `skill` is of
   * another attribute. One that counts its uses ends at its last, so any
   * still here has one left. A skill of no attribute scales with nothing
   * to borrow for.
   */
  public borrowedFor(skill: Skill): StatusId | undefined {
    if (skill.attributeId === undefined) {
      return undefined;
    }
    return [...this.#statuses.values()].reverse().find(({ id }) => {
      const borrows = getStatusDefinition(id).borrowsAttribute;
      return (
        borrows !== undefined &&
        borrowerAnswers(borrows.skillType, skill) &&
        borrows.attributeId !== skill.attributeId
      );
    })?.id;
  }

  /**
   * The bearer finished a skill that borrowed through `id` (#1929): one
   * use fewer, and at none it ends; one with no limit is left alone
   * (#2446). Returns the ids that ended on it.
   */
  public spendBorrowed(id: StatusId): StatusId[] {
    const status = this.#statuses.get(id);
    if (status?.castsLeft === undefined) {
      return [];
    }
    status.castsLeft -= 1;
    if (status.castsLeft > 0) {
      return [];
    }
    this.#end([id]);
    return [id];
  }

  /**
   * The bearer used `skill` (#1483): every status whose `nextSkill`
   * answers its kind counts it, but those in `spared`, which that skill
   * put on its own user (#999), so a chant never answers its own use.
   * Returns what they answer with, in `active` order, and the ids that
   * ended on it.
   */
  public useNextSkill(
    skill: Skill,
    spared: ReadonlySet<StatusId>,
  ): {
    readonly answered: readonly {
      readonly statusId: StatusId;
      readonly next: NextSkill;
      readonly ranks: ReadonlyMap<string, number>;
    }[];
    readonly ended: readonly StatusId[];
  } {
    const answered: {
      statusId: StatusId;
      next: NextSkill;
      ranks: ReadonlyMap<string, number>;
    }[] = [];
    const ended: StatusId[] = [];
    for (const status of this.active) {
      const next = getStatusDefinition(status.id).nextSkill;
      if (
        next === undefined ||
        status.skillsLeft === undefined ||
        status.skillsLeft <= 0 ||
        spared.has(status.id) ||
        !nextSkillAnswers(next.which, skill)
      ) {
        continue;
      }
      answered.push({ statusId: status.id, next, ranks: status.ranks });
      status.skillsLeft -= 1;
      if (status.skillsLeft <= 0) {
        ended.push(status.id);
      }
    }
    this.#end(ended);
    return { answered, ended };
  }

  /**
   * The bearer attacked (#758): every status that ends when it does is
   * gone, and, if it was a melee attack, every one that ends on one
   * (#976). Returns the ids that ended on it.
   */
  public endOnBearerAttack(kind: "melee" | "projectile"): StatusId[] {
    const ended = this.active
      .filter(({ id }) => {
        const definition = getStatusDefinition(id);
        return (
          definition.endsWhenBearerAttacks ||
          (kind === "melee" && definition.endsWhenBearerAttacksInMelee)
        );
      })
      .map(({ id }) => id);
    this.#end(ended);
    return ended;
  }

  /** The bearer started moving (#2096): every status that ends when it does is gone. Returns their ids. */
  public endOnBearerMove(): StatusId[] {
    const ended = this.active
      .filter(({ id }) => getStatusDefinition(id).endsWhenBearerMoves)
      .map(({ id }) => id);
    this.#end(ended);
    return ended;
  }

  /**
   * The bearer used a skill (#949): every status that ends when it does
   * is gone, and every one that ends on an adrenal skill if it was one
   * (#1329), or on a non-adrenal one if it was not (#2180), or on any
   * `endsWhenBearerUsesSkillNot` does not answer (#2411), but those in
   * `spared`, which that skill put on its own user (#999). Returns the
   * ids that ended on it.
   */
  public endOnBearerUseSkill(spared: ReadonlySet<StatusId>, skill: Skill): StatusId[] {
    const adrenal = skill.cost?.kind === "adrenaline";
    const ended = this.active
      .filter(({ id }) => {
        const definition = getStatusDefinition(id);
        const not = definition.endsWhenBearerUsesSkillNot;
        return (
          (definition.endsWhenBearerUsesSkill ||
            (adrenal && definition.endsWhenBearerUsesAdrenalSkill) ||
            (!adrenal && definition.endsWhenBearerUsesNonAdrenalSkill) ||
            (not !== undefined && !nextSkillAnswers(not, skill))) &&
          !spared.has(id)
        );
      })
      .map(({ id }) => id);
    this.#end(ended);
    return ended;
  }

  /**
   * `sourceId` used a skill on the bearer (#2282): every status of its
   * that ends when its source does is gone. Returns their ids.
   */
  public endOnSourceTargets(sourceId: string): StatusId[] {
    const ended = this.active
      .filter(
        (status) =>
          status.sourceId === sourceId && getStatusDefinition(status.id).endsWhenSourceTargets,
      )
      .map(({ id }) => id);
    this.#end(ended);
    return ended;
  }

  /**
   * One of the bearer's attacks hit (#919): every status that ends when it
   * does is gone, and, if it was an attack skill, every one that ends when
   * an attack skill hits (#956). Returns the ids that ended on it.
   */
  public endOnBearerHit(withAttackSkill: boolean): StatusId[] {
    const ended = this.active
      .filter(({ id }) => {
        const definition = getStatusDefinition(id);
        return (
          definition.endsWhenBearerHits ||
          (withAttackSkill && definition.endsWhenBearerHitsWithAttackSkill)
        );
      })
      .map(({ id }) => id);
    this.#end(ended);
    return ended;
  }

  /**
   * One of the bearer's attacks failed to hit (#1742): every status that
   * ends when it does is gone. Returns the ids that ended on it.
   */
  public endOnBearerMiss(): StatusId[] {
    const ended = this.active
      .filter(({ id }) => getStatusDefinition(id).endsWhenBearerMisses)
      .map(({ id }) => id);
    this.#end(ended);
    return ended;
  }

  /**
   * The bearer landed a critical hit (#1315): every status that refreshes
   * on one has its remaining time put back to the duration it was
   * applied with.
   */
  public refreshOnCritical(): void {
    for (const status of this.#statuses.values()) {
      if (getStatusDefinition(status.id).refreshesOnCritical) {
        status.remainingSeconds = status.durationSeconds;
        this.#hastened.delete(status);
      }
    }
  }

  /**
   * An interrupt was stopped (#1964): every status whose `interruptGuard`
   * is `once`, Mantra of Concentration's, is gone. Returns the ids that
   * ended on it.
   */
  public endOnInterruptGuarded(): StatusId[] {
    const ended = this.active
      .filter(({ id }) => getStatusDefinition(id).interruptGuard?.kind === "once")
      .map(({ id }) => id);
    this.#end(ended);
    return ended;
  }

  /**
   * A knockdown `offenderId` tried was stopped (#845): every status that
   * ends when it stops one is gone, its `bearer-knockdown-prevented`
   * triggers recorded (#1955) toward the offender (#2503). One that stops
   * only a foe's stays when `byFoe` is false, as it stopped nothing.
   * Returns the ids that ended on it.
   */
  public endOnKnockdownPrevented(offenderId: string, byFoe: boolean): StatusId[] {
    const ending = this.active.filter(({ id }) => {
      const definition = getStatusDefinition(id);
      return definition.endsOnKnockdownPrevented && (byFoe || !definition.preventsFoeKnockdown);
    });
    const fired = ending.flatMap(({ id, sourceId }) =>
      getStatusDefinition(id)
        .triggers.filter((trigger) => trigger.on === "bearer-knockdown-prevented")
        .map((trigger) => ({ statusId: id, sourceId, trigger })),
    );
    const ended = ending.map(({ id }) => id);
    this.#end(ended);
    if (fired.length > 0) {
      this.#changes.push({ kind: "knockdown-prevented", offenderId, fired });
    }
    return ended;
  }

  /**
   * Whether any status on the bearer has a trigger on `event` (#2520):
   * a per-tick check for a rare trigger, so it allocates nothing.
   */
  public hasTriggerOn(event: StatusTriggerEvent): boolean {
    for (const status of this.#statuses.values()) {
      for (const trigger of getStatusDefinition(status.id).triggers) {
        if (trigger.on === event) {
          return true;
        }
      }
    }
    return false;
  }

  /**
   * Every trigger on the bearer that answers one of `events` (#469,
   * #1403), in `active` order, with who applied the status that holds it.
   */
  public triggersOn(
    ...events: readonly StatusTriggerEvent[]
  ): { statusId: StatusId; sourceId: string; trigger: StatusTrigger }[] {
    return this.active.flatMap(({ id, sourceId }) =>
      getStatusDefinition(id)
        .triggers.filter((trigger) => events.includes(trigger.on))
        .map((trigger) => ({ statusId: id, sourceId, trigger })),
    );
  }

  /**
   * How many are up of a category; with a `profession`, only that
   * profession's (#1021); with an `attribute`, only that attribute's (#1765);
   * `excluding` is not counted (#1979).
   */
  public countByCategory(
    category: StatusCategory,
    profession?: ProfessionId,
    attribute?: string,
    excluding?: StatusId,
  ): number {
    let count = 0;
    for (const status of this.#statuses.values()) {
      const definition = getStatusDefinition(status.id);
      if (
        definition.category === category &&
        (profession === undefined || definition.profession === profession) &&
        (attribute === undefined || definition.attribute === attribute) &&
        status.id !== excluding
      ) {
        count += 1;
      }
    }
    return count;
  }

  /**
   * Advance all durations by `dt` seconds, dropping any that expire.
   * Returns the ids that expired on this tick so the caller can emit
   * end-of-status effects. Conditions run `conditionsExpireFaster`
   * faster (#1464), hexes `hexesExpireFaster` (#2291), enchantments and
   * stances theirs (#2373), read as the tick begins; their pulses keep
   * real time.
   */
  public advance(dt: number, moving: boolean): StatusId[] {
    const expired: StatusId[] = [];
    this.#ageRecentDamage(dt);
    const modifiers = this.modifiers;
    const categoryRate: Readonly<Partial<Record<StatusCategory, number>>> = {
      condition: 1 + modifiers.conditionsExpireFaster,
      hex: 1 + modifiers.hexesExpireFaster,
      enchantment: 1 + modifiers.enchantmentsExpireFaster,
      stance: 1 + modifiers.stancesExpireFaster,
    };
    // Read as the tick begins (#2501): a hex ending beside Recurring
    // Insecurity in this tick still reapplies it. A count, not a list, so
    // a tick allocates nothing for it (#2520).
    const hexesAtStart = this.countByCategory("hex");
    for (const status of this.#statuses.values()) {
      // A linked one keeps its hexes' clock, set by the simulation (#4167).
      if (getStatusDefinition(status.id).linked) {
        continue;
      }
      const rate = categoryRate[getStatusDefinition(status.id).category] ?? 1;
      this.#pulse(status, dt, rate);
      status.remainingSeconds -= dt * rate;
      if (rate !== 1 && Number.isFinite(status.remainingSeconds)) {
        this.#hastened.set(status, (this.#hastened.get(status) ?? 0) + dt * (rate - 1));
      }
      if (status.remainingSeconds > DURATION_EPSILON) {
        continue;
      }
      const { renewsWhileMoving: renews, reappliesOnExpiryIf } = getStatusDefinition(status.id);
      if (moving && renews !== undefined) {
        status.remainingSeconds = renews;
        status.durationSeconds = renews;
        this.#hastened.delete(status);
      } else if (
        reappliesOnExpiryIf !== undefined &&
        hexesAtStart - (getStatusDefinition(status.id).category === "hex" ? 1 : 0) > 0
      ) {
        status.remainingSeconds = status.durationSeconds;
        this.#hastened.delete(status);
      } else {
        expired.push(status.id);
      }
    }
    this.#end(expired, true);
    return expired;
  }

  /**
   * Record the pulses of `status` that fall due in the next `dt` (#1501):
   * one at each whole second since it was applied, none past its end,
   * so one ending between pulses deals no partial one. It runs out
   * `rate` times as fast as real time (#2373), its pulses at real time.
   */
  #pulse(status: ActiveStatus, dt: number, rate: number): void {
    // A projected one keeps its own clock (#2275): it has no duration.
    const before =
      status.projected === null
        ? status.durationSeconds - status.remainingSeconds - (this.#hastened.get(status) ?? 0)
        : status.projected.ageSeconds;
    if (status.projected !== null) {
      status.projected.ageSeconds += dt;
    }
    const until = before + Math.min(dt, status.remainingSeconds / rate);
    const every = getStatusDefinition(status.id).pulse?.everySeconds;
    if (every !== undefined) {
      // As below, in steps of `every` (#2187).
      const due = Math.floor(until / every + PULSE_EPSILON);
      for (let k = Math.floor(before / every + PULSE_EPSILON) + 1; k <= due; k += 1) {
        this.#effectPulses.push({ id: status.id, sourceId: status.sourceId, ranks: status.ranks });
      }
    }
    const pulse = getStatusDefinition(status.id).damagePulse;
    if (pulse === undefined) {
      return;
    }
    const last = Math.floor(until + PULSE_EPSILON);
    for (let k = Math.floor(before + PULSE_EPSILON) + 1; k <= last; k += 1) {
      this.#pulses.push({
        id: status.id,
        sourceId: status.sourceId,
        damage: pulse.damage + pulse.growth * (k - 1),
      });
    }
  }
}

/** Whether nobody can start a spell at a bearer of `statuses` (#2207, `untargetableBySpells`). */
export function untargetableBySpells(statuses: readonly Pick<ActiveStatus, "id">[]): boolean {
  return statuses.some(({ id }) => getStatusDefinition(id).untargetableBySpells);
}

/**
 * Whether a foe cannot start a spell at a bearer of `statuses` (#1511,
 * `untargetableByFoeSpells`); one held `whileCasting` (#2189) only while
 * `castingSpell`.
 */
export function untargetableByFoeSpells(
  statuses: readonly Pick<ActiveStatus, "id">[],
  castingSpell: boolean,
): boolean {
  return statuses.some(({ id }) => {
    const def = getStatusDefinition(id);
    return def.untargetableByFoeSpells && (castingSpell || !def.whileCasting);
  });
}

/** Whether every blow at the bearer misses (#1951, `attacksAgainstMiss`). */
export function attacksAgainstMiss(statuses: readonly Pick<ActiveStatus, "id">[]): boolean {
  return statuses.some(({ id }) => getStatusDefinition(id).attacksAgainstMiss);
}

/**
 * Whether a bearer of `statuses` cannot start a spell (#1234,
 * `preventsSpells`). The server's refusal and the skill bar's dimming
 * both ask this, so the two cannot disagree.
 */
export function preventsSpells(statuses: readonly Pick<ActiveStatus, "id">[]): boolean {
  return statuses.some(({ id }) => getStatusDefinition(id).preventsSpells);
}

/**
 * Whether a bearer of `statuses` cannot attack (#1575, `preventsAttacks`).
 * The server's refusal of a swing or an attack skill and the skill bar's
 * dimming all ask this, so they cannot disagree.
 */
export function preventsAttacks(statuses: readonly Pick<ActiveStatus, "id">[]): boolean {
  return statuses.some(({ id }) => getStatusDefinition(id).preventsAttacks);
}

/**
 * Whether a bearer of `statuses` cannot start a resurrection skill
 * (#1745, `preventsResurrection`). The refusal and the skill bar's
 * dimming both ask this, as they do `preventsAttacks`.
 */
export function preventsResurrection(statuses: readonly Pick<ActiveStatus, "id">[]): boolean {
  return statuses.some(({ id }) => getStatusDefinition(id).preventsResurrection);
}

/** The types a dealer turns its physical and its elemental damage into. */
export interface DamageDealtAs {
  readonly physical: DamageType | undefined;
  readonly elemental: DamageType | undefined;
}

/**
 * The types a bearer of `statuses` deals its damage as (#1873, #2503):
 * the first status's `physicalDamageDealtAs`, Greater Conflagration's
 * fire, and the first's `elementalDamageDealtAs`. `undefined`: its own.
 */
export function damageDealtAsOf(statuses: readonly Pick<ActiveStatus, "id">[]): DamageDealtAs {
  let physical: DamageType | undefined;
  let elemental: DamageType | undefined;
  for (const { id } of statuses) {
    const definition = getStatusDefinition(id);
    physical ??= definition.physicalDamageDealtAs;
    elemental ??= definition.elementalDamageDealtAs;
  }
  return { physical, elemental };
}

/**
 * The type a packet of `type` is as its dealer deals it (#1873, #2503):
 * physical damage turns into `dealtAs.physical` and elemental into
 * `dealtAs.elemental`, the dealer's `damageDealtAsOf`; anything else
 * stays. Read before the victim's `damageTypeTaken`.
 */
export function damageTypeDealt(type: DamageType, dealtAs: DamageDealtAs): DamageType {
  if (isPhysicalDamage(type)) {
    return dealtAs.physical ?? type;
  }
  if (isElementalDamage(type)) {
    return dealtAs.elemental ?? type;
  }
  return type;
}

/**
 * The type a packet of `type` is when it reaches a bearer of `statuses`
 * (#1745, #2503): elemental damage turns into a status's
 * `elementalDamageTakenAs`, Winter's cold, and physical into its
 * `physicalDamageTakenAs`, Stone Striker's earth; anything else stays.
 */
export function damageTypeTaken(
  type: DamageType,
  statuses: readonly Pick<ActiveStatus, "id">[],
): DamageType {
  const elemental = isElementalDamage(type);
  if (!elemental && !isPhysicalDamage(type)) {
    return type;
  }
  for (const { id } of statuses) {
    const definition = getStatusDefinition(id);
    const turned = elemental ? definition.elementalDamageTakenAs : definition.physicalDamageTakenAs;
    if (turned !== undefined) {
      return turned;
    }
  }
  return type;
}

/**
 * Whether a bearer of `statuses` can be given no enchantment (#1732,
 * `preventsEnchantments`; #2479, `refusesEnchantments`): the refusal of
 * an enchantment spell at it asks this, and so does every status landing
 * on it.
 */
export function preventsEnchantments(statuses: readonly Pick<ActiveStatus, "id">[]): boolean {
  return statuses.some(({ id }) => {
    const definition = getStatusDefinition(id);
    return definition.preventsEnchantments || definition.refusesEnchantments;
  });
}

/**
 * Whether a bearer of `statuses` cannot use a shout or a chant (#1732,
 * `preventsShoutsAndChants`). The server's refusal and the skill bar's
 * dimming both ask this.
 */
export function preventsShoutsAndChants(statuses: readonly Pick<ActiveStatus, "id">[]): boolean {
  return statuses.some(({ id }) => getStatusDefinition(id).preventsShoutsAndChants);
}

/**
 * Whether a bearer of `statuses` cannot use a signet (#2290,
 * `preventsSignets`). The server's refusal and the skill bar's dimming
 * both ask this.
 */
export function preventsSignets(statuses: readonly Pick<ActiveStatus, "id">[]): boolean {
  return statuses.some(({ id }) => getStatusDefinition(id).preventsSignets);
}

/**
 * How long a status lasts on `target`: its nominal duration, shortened
 * by the target's condition-duration runes and mods. As in GW1, each
 * reduction is taken off the original duration, rounded to a whole
 * second on its own, and they add up: a Rune of Restoration and a −20%
 * bleeding mod take an 8 s bleed to 8 − 2 − 2 = 4 s, never below 0.
 * Every path that puts a status on a combatant asks this first, so a
 * rune cannot work for skills and not for dummies. The reductions are
 * the wearer's, never the caster's.
 */
export function scaledStatusDuration(
  target: Pick<Combatant, "equipment">,
  statusId: StatusId,
  durationSeconds: number,
): number {
  const reductions = target.equipment.statusDurationReductions.get(statusId) ?? [];
  const removed = reductions.reduce((sum, r) => sum + Math.round(r * durationSeconds), 0);
  return Math.max(0, durationSeconds - removed);
}

/**
 * `base` seconds of a status after its modifiers, `scaled`, rounded to a
 * whole second (#4165), as the GW1 `Duration` page has it: "Increased or
 * decreased durations are rounded to a whole number of seconds". Of
 * Enchanting's ×1.2 makes an 11 s enchantment 13 s. An unmodified
 * duration keeps its fraction, and one that would round to nothing still
 * lands for 1 s. A duration reduced to exactly 0 stays 0.
 */
export function wholeSeconds(base: number, scaled: number): number {
  if (scaled === base || scaled <= 0) {
    return scaled;
  }
  return Math.max(1, Math.round(scaled));
}

/* -------------------------------------------------------------------------- */
/* Aggregated modifiers                                                        */
/* -------------------------------------------------------------------------- */

export interface StatusModifiers {
  /** Every status's health pips, summed and not yet clamped. */
  readonly healthPips: number;
  /** Every status's energy pips, summed and not yet clamped. */
  readonly energyPips: number;
  readonly armorModifier: number;
  /** Every status's, summed: armor while the bearer is not moving (#921). */
  readonly armorWhileStill: number;
  /** Every status's, summed: health per second while the bearer is moving (#921). */
  readonly healthPerSecondWhileMoving: number;
  /** Every status's, summed: health per second, moving or not (#975). */
  readonly healthPerSecond: number;
  /** Every status's, summed: health per second near a spirit (#1064). */
  readonly healthPerSecondNearSpirit: number;
  /** As `spellRechargeFaster`, in earshot of a spirit (#2504). */
  readonly spellRechargeFasterNearSpirit: readonly number[];
  /** The largest armor reduction; 0: none. */
  readonly armorReduction: number;
  /** Every status's speed boost (above 1), multiplied and not yet capped (#4095). */
  readonly moveSpeedBoost: number;
  /** Every status's slow (below 1), multiplied and not yet floored (#4095). */
  readonly moveSpeedSlow: number;
  /** The slowest single status's slow; 1: none (#4095). */
  readonly strongestSlow: number;
  /** The fastest `breaksSpeedCap` status's boost; 1: none (#4095). */
  readonly speedCapBreaker: number;
  readonly attackMissChance: number;
  /** The largest single status's: losses do not add up. */
  readonly maxHealthLoss: MaxHealthLoss | undefined;
  /** Every status's, summed (#1359). */
  readonly maxHealthBonus: number;
  /** Every status's, summed (#1464). */
  readonly maxEnergyBonus: number;
  /** Every status's, summed (#1915). */
  readonly minionDamageBonus: number;
  /** Every status's, multiplied, and floored at `HEALING_MULTIPLIER_FLOOR`. */
  readonly healingMultiplier: number;
  readonly weaponDamageMultiplier: number;
  /** Every status's, multiplied (#2311). */
  readonly damageDealtMultiplier: number;
  /** Every status's, summed (#1064). */
  readonly physicalDamageTakenBonus: number;
  /** Every status's `attributeDeltas`, in `active` order (#1941). */
  readonly attributeDeltas: readonly AttributeDelta[];
  /** Every status's `attributeSet`, oldest first (#1929). */
  readonly attributeSets: readonly AttributeSet[];
  /** Every status's that is not 1, one per status: `stackedActivationMultiplier` combines them (#4089). */
  readonly castTimeMultiplier: readonly number[];
  /** As `castTimeMultiplier` (#1473). */
  readonly skillActivationMultiplier: readonly number[];
  readonly attackDurationMultiplier: number;
  /** Every status's, multiplied (#1742). */
  readonly projectileSpeedMultiplier: number;
  /** Every status's, multiplied (#919). */
  readonly damageTakenMultiplier: number;
  /** Every status's, summed (#1108). */
  readonly damageReduction: number;
  /** The lowest single status's (#1265); `undefined`: no cap. */
  readonly attackDamageCapFraction: number | undefined;
  /** Every status's, summed (#1265). */
  readonly lifeStealReduction: number;
  /** Every status's, multiplied (#1979). */
  readonly sacrificeMultiplier: number;
  /** The longest single status's (#1265); `undefined`: none. */
  readonly knockdownMinSeconds: number | undefined;
  /** Every status's, summed (#936). */
  readonly extraStrikesPerHit: number;
  /**
   * Every status's share taken off a spell's recharge (#938), one per
   * status: `stackedRechargeFaster` combines them with the rest (#4089).
   */
  readonly spellRechargeFaster: readonly number[];
  /** As `spellRechargeFaster`, for a skill of any type (#1539). */
  readonly skillRechargeFaster: readonly number[];
  /** As `spellRechargeFaster`, for a binding ritual (#1064). */
  readonly bindingRitualRechargeFaster: readonly number[];
  /**
   * Every status's boost that reaches all adrenaline (#1455), one per
   * source: `stackedAdrenalineGainFaster` combines them (#4089).
   */
  readonly adrenalineGainFaster: readonly number[];
  /** What only the bearer's own blows gain faster on top (#2180): `adrenalineGainFasterFrom: "attacks"`. */
  readonly adrenalineGainFasterFromAttacks: readonly number[];
  /** Every status's (#1455): an enchantment of its profession takes its share. */
  readonly enchantmentRechargeFaster: readonly EnchantmentRechargeFaster[];
  /** Every status's (#1464): a skill takes every share that names its profession. */
  readonly skillArmorPenetration: readonly SkillArmorPenetration[];
  /** Any status's (#1464). */
  readonly uninterruptible: boolean;
  /** Every status's, summed (#1464). */
  readonly conditionsExpireFaster: number;
  /** Every status's, summed (#2291). */
  readonly hexesExpireFaster: number;
  /** Every status's, summed (#2373). */
  readonly enchantmentsExpireFaster: number;
  /** Every status's, summed (#2373). */
  readonly stancesExpireFaster: number;
  /** As `castTimeMultiplier` (#944). */
  readonly incomingHexCastTimeMultiplier: readonly number[];
  /** As `castTimeMultiplier` (#1955). */
  readonly incomingAllySpellCastTimeMultiplier: readonly number[];
  /** Every status's, summed (#988). */
  readonly criticalChanceBonus: number;
  /** The largest status's (#1519). */
  readonly attackArmorPenetration: number;
  /** Every status's, summed (#4085). */
  readonly attackBonusArmorPenetration: number;
  /** Every status's, summed (#988). */
  readonly energyPerCritical: number;
  /** Every status's, summed (#1326). */
  readonly healthPerCritical: number;
  /** Every status's, summed (#1270). */
  readonly damageFromSpiritAttacks: number;
  /** Any status's (#1329). */
  readonly ignoresCriticalDamage: boolean;
  /** Any status's (#2212). */
  readonly preventsCriticals: boolean;
  /** Any status's (#2373). */
  readonly preventsCriticalHits: boolean;
}

/**
 * The most recharge reductions together take off (GW1, Effect_stacking,
 * "Effect caps"): they multiply, and two or more never shorten a recharge
 * by more than half. A single one keeps its own share (#4089).
 */
export const MAX_RECHARGE_REDUCTION = 0.5;

/**
 * The bounds of an activation time's multiplier from two or more sources
 * (GW1, Effect_stacking, "Effect caps"): −25% to +150%. A single source
 * keeps its own; Fast Casting is outside them (#4089).
 */
export const MIN_ACTIVATION_MULTIPLIER = 0.75;
export const MAX_ACTIVATION_MULTIPLIER = 2.5;

/**
 * The bounds of what two or more adrenaline gain boosts together add (GW1,
 * Effect_stacking, "Effect caps"): −50% to +100%. A single one keeps its
 * own (#4089).
 */
export const MAX_ADRENALINE_GAIN_FASTER = 1;
export const MIN_ADRENALINE_GAIN_FASTER = -0.5;

/**
 * The share `shares` together take off a recharge (#4089): 1 − Π(1 − f),
 * at most `MAX_RECHARGE_REDUCTION` with two or more. Zeros are no source.
 */
export function stackedRechargeFaster(shares: readonly number[]): number {
  const sources = shares.filter((share) => share !== 0);
  const faster = 1 - sources.reduce((kept, share) => kept * (1 - share), 1);
  return sources.length > 1 ? Math.min(MAX_RECHARGE_REDUCTION, faster) : faster;
}

/**
 * The product of `multipliers` (#4089), within `MIN_ACTIVATION_MULTIPLIER`
 * to `MAX_ACTIVATION_MULTIPLIER` with two or more that are not 1.
 */
export function stackedActivationMultiplier(multipliers: readonly number[]): number {
  const sources = multipliers.filter((multiplier) => multiplier !== 1);
  const product = sources.reduce((total, multiplier) => total * multiplier, 1);
  return sources.length > 1
    ? Math.min(MAX_ACTIVATION_MULTIPLIER, Math.max(MIN_ACTIVATION_MULTIPLIER, product))
    : product;
}

/**
 * What `boosts` together add to adrenaline gain (#4089): Π(1 + b) − 1, at
 * within `MIN_ADRENALINE_GAIN_FASTER` to `MAX_ADRENALINE_GAIN_FASTER` with
 * two or more. Zeros are no source.
 */
export function stackedAdrenalineGainFaster(boosts: readonly number[]): number {
  const sources = boosts.filter((boost) => boost !== 0);
  const faster = sources.reduce((total, boost) => total * (1 + boost), 1) - 1;
  return sources.length > 1
    ? Math.min(MAX_ADRENALINE_GAIN_FASTER, Math.max(MIN_ADRENALINE_GAIN_FASTER, faster))
    : faster;
}

/**
 * A spell's recharge of `seconds`, `faster` shorter (`StatusModifiers.
 * spellRechargeFaster`, #975): never below 1 s, and one already under
 * 1 s is not raised to it.
 */
export function reducedRecharge(seconds: number, faster: number): number {
  return faster > 0 ? Math.max(Math.min(seconds, 1), seconds * (1 - faster)) : seconds;
}

/** The weakest heals get, whatever reduces them (GW1: at most −40%). */
export const HEALING_MULTIPLIER_FLOOR = 0.6;

/** The shortest stacked speed-ups make an attack (GW1: IAS caps at +33%, #4095). */
export const ATTACK_FASTER_CAP = 0.67;

/** The longest stacked slow-downs make an attack (GW1: DAS caps at −50%, #4095). */
export const ATTACK_SLOWER_CAP = 1.5;

/**
 * What `status` adds to its bearer's armor among `statuses` (#4085): its
 * `armorModifier` at its ranks and stacks, and its `whileUnder` one while
 * that holds. `aggregateModifiers` sums it; the armor pool weighs each.
 */
export function statusArmorModifier(
  statuses: readonly Pick<ActiveStatus, "id">[],
  status: Pick<ActiveStatus, "id" | "ranks"> & Partial<Pick<ActiveStatus, "stacks">>,
): number {
  const def = getStatusDefinition(status.id);
  const own = Math.round(statAt(def.armorModifier, status.ranks)) * (status.stacks ?? 1);
  return def.whileUnder !== undefined && isUnderAnother(statuses, status, def.whileUnder)
    ? own + Math.round(statAt(def.whileUnder.armorModifier, status.ranks))
    : own;
}

/**
 * Whether a status in `statuses` other than `self` is of one of `under`'s
 * categories (#1485) or one of its ids (#1873).
 */
export function isUnderAnother(
  statuses: readonly Pick<ActiveStatus, "id">[],
  self: Pick<ActiveStatus, "id">,
  under: Pick<WhileUnder, "categories" | "statusIds">,
): boolean {
  return statuses.some(
    (other) =>
      other !== self &&
      (under.statusIds.includes(other.id) ||
        under.categories.includes(getStatusDefinition(other.id).category)),
  );
}

/**
 * Whether `self` does nothing now (#1916): its bearer holds another
 * status of a category it is `suppressedWhileUnder`, as Brutal Weapon
 * beside an enchantment.
 */
export function isSuppressed(
  statuses: readonly Pick<ActiveStatus, "id">[],
  self: Pick<ActiveStatus, "id">,
): boolean {
  const categories = getStatusDefinition(self.id).suppressedWhileUnder;
  return categories !== undefined && isUnderAnother(statuses, self, { categories, statusIds: [] });
}

/**
 * Collapse every active status into one set of modifiers.
 *
 * Additive effects (health and energy pips, armor, attributes) sum;
 * multiplicative ones (healing, weapon damage, cast time,
 * damage taken, a hex's cast time on the bearer) multiply; miss chance takes the
 * worst rather than compounding, so two blinding effects cannot push a
 * player past certain failure in a way that feels arbitrary. A maximum
 * health loss and an armor reduction are each the largest single one,
 * a cap on damage per hit the lowest (#936), and healing is floored at `HEALING_MULTIPLIER_FLOOR`.
 * Attack duration is GW1's rule (#4095): speed-ups multiply, capped at
 * `ATTACK_FASTER_CAP`, slow-downs multiply, capped at `ATTACK_SLOWER_CAP`,
 * and the two multiply. Move speed comes out in parts, boosts and slows
 * apart, for `statusMoveSpeed` to cap. Pips per enchantment
 * (#845) count every enchantment in `statuses`, the one giving them
 * included; pips per condition and per hex (#2189) count those in
 * `statuses`. Under a status that bars speed boosts (#1745), only the
 * slows among the move speeds count. A status read without its
 * `stacks`, by id alone, counts once.
 */
export function aggregateModifiers(statuses: readonly FoldedStatus[]): StatusModifiers {
  const key = foldKey(statuses);
  const cached = foldCache.get(key);
  if (cached !== undefined) {
    return cached;
  }
  if (foldCache.size >= FOLD_CACHE_SIZE) {
    foldCache.clear();
  }
  const folded = frozen(foldModifiers(statuses));
  foldCache.set(key, folded);
  return folded;
}

/** What `aggregateModifiers` reads of a status, and all it reads. */
type FoldedStatus = Pick<ActiveStatus, "id" | "ranks"> & Partial<Pick<ActiveStatus, "stacks">>;

/**
 * Folds by content (#5242): the ordered ids, stacks and ranks, all a fold
 * reads, so a stack or rank written in place keys a new fold. Bounded,
 * emptied when full: a miss folds again to the same numbers.
 */
const foldCache = new Map<string, StatusModifiers>();
const FOLD_CACHE_SIZE = 512;
/** Counts `forgetFolds`, so a `StatusSet` drops the fold it keeps too. */
let foldEpoch = 0;

/**
 * Drop every cached fold: for a test that rewrites `STATUS_DEFINITIONS`,
 * which the cache's key does not see.
 */
export function forgetFolds(): void {
  foldCache.clear();
  foldEpoch += 1;
}

function foldKey(statuses: readonly FoldedStatus[]): string {
  let key = "";
  for (const { id, ranks, stacks } of statuses) {
    key += `${id}*${String(stacks ?? 1)}`;
    for (const [attribute, rank] of ranks) {
      key += `,${attribute}=${String(rank)}`;
    }
    key += ";";
  }
  return key;
}

/** A shared fold must not be written by a caller: it and its lists are frozen. */
function frozen(modifiers: StatusModifiers): StatusModifiers {
  for (const value of Object.values(modifiers)) {
    if (Array.isArray(value)) {
      Object.freeze(value);
    }
  }
  return Object.freeze(modifiers);
}

/**
 * The statuses in `statuses` that `isSuppressed` would answer for, in one
 * pass over the list's categories rather than one scan per status.
 */
function suppressedIn(statuses: readonly FoldedStatus[]): ReadonlySet<FoldedStatus> {
  const suppressed = new Set<FoldedStatus>();
  if (!statuses.some(({ id }) => getStatusDefinition(id).suppressedWhileUnder !== undefined)) {
    return suppressed;
  }
  const counts = new Map<StatusCategory, number>();
  for (const { id } of statuses) {
    const { category } = getStatusDefinition(id);
    counts.set(category, (counts.get(category) ?? 0) + 1);
  }
  for (const status of statuses) {
    const { category, suppressedWhileUnder } = getStatusDefinition(status.id);
    // Another status of the category: one more than the bearer's own.
    const underAnother = (under: StatusCategory): boolean =>
      (counts.get(under) ?? 0) > (under === category ? 1 : 0);
    if (suppressedWhileUnder?.some(underAnother) === true) {
      suppressed.add(status);
    }
  }
  return suppressed;
}

/** The uncached fold `aggregateModifiers` keeps; exported for its test. */
export function foldModifiers(statuses: readonly FoldedStatus[]): StatusModifiers {
  let healthPips = 0;
  let energyPips = 0;
  let armorModifier = 0;
  let armorWhileStill = 0;
  let healthPerSecondWhileMoving = 0;
  let healthPerSecond = 0;
  let healthPerSecondNearSpirit = 0;
  const spellRechargeFasterNearSpirit: number[] = [];
  let armorReduction = 0;
  let moveSpeedBoost = 1;
  let moveSpeedSlow = 1;
  let strongestSlow = 1;
  let speedCapBreaker = 1;
  // One status's slows together, Icy Shackles' 66% and 90% while enchanted:
  // a single skill may slow past the snare floor on its own (#4095).
  let ownSlow = 1;
  const speedBoostsBarred = statuses.some(({ id }) => getStatusDefinition(id).preventsSpeedBoosts);
  // Under a bar a boost is refused, a slow still lands (#1745, #2453).
  const addMoveSpeed = (multiplier: number, breaksCap: boolean): void => {
    const speed = speedBoostsBarred ? Math.min(1, multiplier) : multiplier;
    if (speed > 1) {
      moveSpeedBoost *= speed;
      speedCapBreaker = breaksCap ? Math.max(speedCapBreaker, speed) : speedCapBreaker;
    } else {
      moveSpeedSlow *= speed;
      ownSlow *= speed;
    }
  };
  let attackMissChance = 0;
  let maxHealthLoss: MaxHealthLoss | undefined;
  let maxHealthBonus = 0;
  let maxEnergyBonus = 0;
  let minionDamageBonus = 0;
  const healingMultipliers: number[] = [];
  let weaponDamageMultiplier = 1;
  let damageDealtMultiplier = 1;
  let physicalDamageTakenBonus = 0;
  const attributeDeltas: AttributeDelta[] = [];
  const attributeSets: AttributeSet[] = [];
  const castTimeMultiplier: number[] = [];
  const skillActivationMultiplier: number[] = [];
  let attackFaster = 1;
  let projectileSpeedMultiplier = 1;
  let attackSlower = 1;
  let damageTakenMultiplier = 1;
  let damageReduction = 0;
  let attackDamageCapFraction: number | undefined;
  let lifeStealReduction = 0;
  let sacrificeMultiplier = 1;
  let knockdownMinSeconds: number | undefined;
  let extraStrikesPerHit = 0;
  const adrenalineGainFaster: number[] = [];
  const adrenalineGainFasterFromAttacks: number[] = [];
  const enchantmentRechargeFaster: EnchantmentRechargeFaster[] = [];
  const skillArmorPenetration: SkillArmorPenetration[] = [];
  let uninterruptible = false;
  let conditionsExpireFaster = 0;
  let hexesExpireFaster = 0;
  let enchantmentsExpireFaster = 0;
  let stancesExpireFaster = 0;
  const spellRechargeFaster: number[] = [];
  const skillRechargeFaster: number[] = [];
  const bindingRitualRechargeFaster: number[] = [];
  const incomingHexCastTimeMultiplier: number[] = [];
  const incomingAllySpellCastTimeMultiplier: number[] = [];
  let damageFromSpiritAttacks = 0;
  let criticalChanceBonus = 0;
  let attackArmorPenetration = 0;
  let attackBonusArmorPenetration = 0;
  let energyPerCritical = 0;
  let healthPerCritical = 0;
  let ignoresCriticalDamage = false;
  let preventsCriticals = false;
  let preventsCriticalHits = false;
  const ofCategory = (category: StatusCategory): number =>
    statuses.filter((status) => getStatusDefinition(status.id).category === category).length;
  const enchantments = ofCategory("enchantment");
  const conditions = ofCategory("condition");
  const hexes = ofCategory("hex");

  const suppressed = suppressedIn(statuses);

  for (const status of statuses) {
    const def = getStatusDefinition(status.id);
    if (suppressed.has(status)) {
      continue;
    }
    const { ranks } = status;
    ownSlow = 1;
    healthPips += Math.round(statAt(def.healthPips, ranks)) * (status.stacks ?? 1);
    if (def.healthPipsPerEnchantment !== undefined) {
      const { pips, max } = def.healthPipsPerEnchantment;
      healthPips += pips * Math.min(enchantments, max);
    }
    healthPips +=
      Math.round(statAt(def.healthPipsPerCondition, ranks)) * conditions +
      def.healthPipsPerHex * hexes;
    energyPips +=
      Math.round(statAt(def.energyPips, ranks)) +
      def.energyPipsPerCondition * conditions +
      def.energyPipsPerHex * hexes;
    armorModifier += statusArmorModifier(statuses, status);
    armorWhileStill += def.armorWhileStill;
    healthPerSecondWhileMoving += def.healthPerSecondWhileMoving;
    healthPerSecond += def.healthPerSecond;
    healthPerSecondNearSpirit += def.healthPerSecondNearSpirit;
    if (def.spellRechargeFasterNearSpirit !== 0) {
      spellRechargeFasterNearSpirit.push(def.spellRechargeFasterNearSpirit);
    }
    armorReduction = Math.max(armorReduction, def.armorReduction);
    addMoveSpeed(statAt(def.moveSpeedMultiplier, ranks), def.breaksSpeedCap);
    if (enchantments > 0) {
      addMoveSpeed(def.moveSpeedWhileEnchanted, false);
    }
    attackMissChance = Math.max(attackMissChance, def.attackMissChance);
    if (
      def.maxHealthLoss !== undefined &&
      (maxHealthLoss === undefined || def.maxHealthLoss.fraction > maxHealthLoss.fraction)
    ) {
      maxHealthLoss = def.maxHealthLoss;
    }
    maxHealthBonus +=
      Math.round(statAt(def.maxHealthBonus, ranks)) +
      def.maxHealthBonusPerEnchantment * enchantments;
    maxEnergyBonus += def.maxEnergyBonus;
    minionDamageBonus += def.minionDamageBonus;
    healingMultipliers.push(statAt(def.healingMultiplier, ranks));
    weaponDamageMultiplier *= def.weaponDamageMultiplier;
    damageDealtMultiplier *= statAt(def.damageDealtMultiplier, ranks);
    physicalDamageTakenBonus += Math.round(statAt(def.physicalDamageTakenBonus, ranks));
    for (const delta of def.attributeDeltas) {
      attributeDeltas.push(delta);
    }
    if (def.attributeSet !== undefined) {
      attributeSets.push(def.attributeSet);
    }
    if (def.castTimeMultiplier !== 1) {
      castTimeMultiplier.push(def.castTimeMultiplier);
    }
    if (def.skillActivationMultiplier !== 1) {
      skillActivationMultiplier.push(def.skillActivationMultiplier);
    }
    const attackDuration = statAt(def.attackDurationMultiplier, ranks);
    attackFaster *= Math.min(1, attackDuration);
    attackSlower *= Math.max(1, attackDuration);
    projectileSpeedMultiplier *= def.projectileSpeedMultiplier;
    damageTakenMultiplier *= statAt(def.damageTakenMultiplier, ranks);
    damageReduction += Math.round(statAt(def.damageReduction, ranks));
    if (
      def.attackDamageCapFraction !== undefined &&
      (attackDamageCapFraction === undefined ||
        def.attackDamageCapFraction < attackDamageCapFraction)
    ) {
      attackDamageCapFraction = def.attackDamageCapFraction;
    }
    lifeStealReduction += def.lifeStealReduction;
    sacrificeMultiplier *= def.sacrificeMultiplier;
    if (
      def.knockdownMinSeconds !== undefined &&
      (knockdownMinSeconds === undefined || def.knockdownMinSeconds > knockdownMinSeconds)
    ) {
      knockdownMinSeconds = def.knockdownMinSeconds;
    }
    extraStrikesPerHit += def.extraStrikesPerHit;
    const adrenalineBoosts =
      def.adrenalineGainFasterFrom === "attacks"
        ? adrenalineGainFasterFromAttacks
        : adrenalineGainFaster;
    const adrenalineBoost = statAt(def.adrenalineGainFaster, ranks);
    if (adrenalineBoost !== 0) {
      adrenalineBoosts.push(adrenalineBoost);
    }
    if (def.whileUnder !== undefined && isUnderAnother(statuses, status, def.whileUnder)) {
      attackFaster *= Math.min(1, def.whileUnder.attackDurationMultiplier);
      attackSlower *= Math.max(1, def.whileUnder.attackDurationMultiplier);
      if (def.whileUnder.adrenalineGainFaster !== 0) {
        adrenalineBoosts.push(def.whileUnder.adrenalineGainFaster);
      }
      healthPips += Math.round(statAt(def.whileUnder.healthPips, ranks));
      attackMissChance = Math.max(attackMissChance, def.whileUnder.attackMissChance);
      addMoveSpeed(def.whileUnder.moveSpeedMultiplier, false);
    }
    if (def.enchantmentRechargeFaster !== undefined) {
      enchantmentRechargeFaster.push(def.enchantmentRechargeFaster);
    }
    if (def.skillArmorPenetration !== undefined) {
      skillArmorPenetration.push(def.skillArmorPenetration);
    }
    uninterruptible ||= def.uninterruptible;
    conditionsExpireFaster += statAt(def.conditionsExpireFaster, ranks);
    hexesExpireFaster += def.hexesExpireFaster;
    enchantmentsExpireFaster += statAt(def.enchantmentsExpireFaster, ranks);
    stancesExpireFaster += statAt(def.stancesExpireFaster, ranks);
    if (def.spellRechargeFaster !== 0) {
      spellRechargeFaster.push(def.spellRechargeFaster);
    }
    if (def.skillRechargeFaster !== 0) {
      skillRechargeFaster.push(def.skillRechargeFaster);
    }
    if (def.bindingRitualRechargeFaster !== 0) {
      bindingRitualRechargeFaster.push(def.bindingRitualRechargeFaster);
    }
    if (def.incomingHexCastTimeMultiplier !== 1) {
      incomingHexCastTimeMultiplier.push(def.incomingHexCastTimeMultiplier);
    }
    if (def.incomingAllySpellCastTimeMultiplier !== 1) {
      incomingAllySpellCastTimeMultiplier.push(def.incomingAllySpellCastTimeMultiplier);
    }
    damageFromSpiritAttacks += def.damageFromSpiritAttacks;
    criticalChanceBonus += statAt(def.criticalChanceBonus, ranks);
    attackArmorPenetration = Math.max(attackArmorPenetration, def.attackArmorPenetration);
    attackBonusArmorPenetration += def.attackBonusArmorPenetration;
    energyPerCritical += def.energyPerCritical;
    healthPerCritical += def.healthPerCritical;
    ignoresCriticalDamage ||= def.ignoresCriticalDamage;
    preventsCriticals ||= def.preventsCriticals;
    preventsCriticalHits ||= def.preventsCriticalHits;
    strongestSlow = Math.min(strongestSlow, ownSlow);
  }

  return {
    healthPips,
    energyPips,
    armorModifier,
    armorWhileStill,
    healthPerSecondWhileMoving,
    healthPerSecond,
    healthPerSecondNearSpirit,
    armorReduction,
    moveSpeedBoost,
    moveSpeedSlow,
    strongestSlow,
    speedCapBreaker,
    attackMissChance,
    maxHealthLoss,
    maxHealthBonus,
    maxEnergyBonus,
    minionDamageBonus,
    healingMultiplier: combinedHealingMultiplier(healingMultipliers),
    weaponDamageMultiplier,
    damageDealtMultiplier,
    physicalDamageTakenBonus,
    attributeDeltas,
    attributeSets,
    castTimeMultiplier,
    skillActivationMultiplier,
    attackDurationMultiplier:
      Math.max(ATTACK_FASTER_CAP, attackFaster) * Math.min(ATTACK_SLOWER_CAP, attackSlower),
    projectileSpeedMultiplier,
    damageTakenMultiplier,
    damageReduction,
    attackDamageCapFraction,
    lifeStealReduction,
    sacrificeMultiplier,
    knockdownMinSeconds,
    extraStrikesPerHit,
    spellRechargeFaster,
    spellRechargeFasterNearSpirit,
    skillRechargeFaster,
    bindingRitualRechargeFaster,
    adrenalineGainFaster,
    adrenalineGainFasterFromAttacks,
    enchantmentRechargeFaster,
    skillArmorPenetration,
    uninterruptible,
    conditionsExpireFaster,
    hexesExpireFaster,
    enchantmentsExpireFaster,
    stancesExpireFaster,
    incomingHexCastTimeMultiplier,
    incomingAllySpellCastTimeMultiplier,
    criticalChanceBonus,
    attackArmorPenetration,
    attackBonusArmorPenetration,
    energyPerCritical,
    healthPerCritical,
    damageFromSpiritAttacks,
    ignoresCriticalDamage,
    preventsCriticals,
    preventsCriticalHits,
  };
}

/**
 * Several healing reductions together (GW1): they multiply, and heals are
 * never cut below `HEALING_MULTIPLIER_FLOOR`.
 */
export function combinedHealingMultiplier(multipliers: readonly number[]): number {
  return Math.max(
    HEALING_MULTIPLIER_FLOOR,
    multipliers.reduce((product, multiplier) => product * multiplier, 1),
  );
}
