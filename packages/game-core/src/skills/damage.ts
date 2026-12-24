import { rollHitLocation } from "../equipment/armor.js";
import {
  isElementalDamage,
  isPhysicalDamage,
  type ArmorSlot,
  type DamageType,
} from "../equipment/types.js";
import type { ArmorCondition } from "../equipment/insignias.js";
import { wieldsFor } from "../equipment/weapons.js";
import type { SkillProfession } from "../professions.js";
import type { SimulationRng } from "../rng.js";
import type { CombatRules } from "../ruleset.js";
import { isAttacking, skillsOnBar } from "./attacking.js";
import { getSkill } from "./catalog.js";
import { modWhileHolds } from "./mod-conditions.js";
import { statAt, statAtTwelve } from "./scaling.js";
import {
  aggregateModifiers,
  getStatusDefinition,
  isSuppressed,
  statusArmorModifier,
} from "./status.js";
import { rankOf } from "./rank.js";
import { armorReductionOf, effectiveMaxHealth, raisedMaxHealth } from "./tick.js";
import type { Combatant, CreatureLevel, Surroundings } from "./types.js";

/**
 * The damage pipeline (ADR-0012).
 *
 * Every point of damage in the game funnels through here, which is the
 * point: before this module, `applyDamage` subtracted a number from
 * health and `StatusDefinition.armorModifier` was data nothing read.
 * Weakness said "-20 armor" in its tooltip and did nothing; Armor of
 * Earth claimed "+24 armor" and did nothing. One pipeline means a stat
 * either works everywhere or nowhere, and it is obvious which.
 */

/**
 * Where a hit came from. Armor itself is decided per part of the packet
 * (`armored`, `armorIgnoring`), not by the source: an attack skill's
 * bonus rides a weapon blow but ignores armor (#760).
 */
export type DamageSource = "weapon" | "skill" | "degeneration" | "life-steal";

export interface DamagePacket {
  /** Before mitigation; goes through the armor curve. */
  readonly armored: number;
  /**
   * Before mitigation; added after the armor curve. Holy, shadow and
   * typeless skill damage, an attack skill's "+N damage", degeneration
   * and life steal (GW1, #491/Q85).
   */
  readonly armorIgnoring: number;
  readonly type: DamageType;
  readonly source: DamageSource;
  /** Fraction of the target's armor ignored, 0..1. */
  readonly armorPenetration: number;
  /**
   * A projectile weapon's blow (#2180): a bow's, a spear's, a wand's or a
   * staff's. A spell's projectile is no attack. Absent: not one.
   */
  readonly projectile?: true;
  /**
   * A spell skill's own packet (#2503), what Veil of Thorns cuts; never a
   * spell's status's trigger or degeneration. Absent: not one.
   */
  readonly spell?: true;
  /**
   * Special armor against this packet alone (#2502, #4085), after armor
   * penetration: Shadowy Burden's −28 against its source's blows.
   * Absent: none.
   */
  readonly armorModifier?: number;
}

/** Skill damage of these types ignores armor (GW1). */
function ignoresArmor(type: DamageType): boolean {
  return type === "holy" || type === "shadow" || type === "typeless";
}

/**
 * A skill's own armor penetration, or what `caster`'s statuses give one of
 * `profession` (#1464, Cruel Was Daoshen), whichever is highest: all are
 * GW1's base penetration, and base never adds (#4085). `undefined` is no
 * skill's, and takes nothing.
 */
export function withSkillArmorPenetration(
  own: number,
  caster: Combatant,
  profession: SkillProfession | undefined,
): number {
  if (profession === undefined) {
    return own;
  }
  return aggregateModifiers(caster.statuses.active)
    .skillArmorPenetration.filter((rule) => rule.profession === profession)
    .reduce((highest, rule) => Math.max(highest, rule.share), own);
}

/** A skill's damage packet, of the effect's type and armor penetration. */
export function skillDamage(
  amount: number,
  type: DamageType,
  armorPenetration: number,
): DamagePacket {
  return ignoresArmor(type)
    ? { armored: 0, armorIgnoring: amount, type, source: "skill", armorPenetration }
    : { armored: amount, armorIgnoring: 0, type, source: "skill", armorPenetration };
}

/**
 * What `packet` takes off a breakable wall (#3031): it wears no armor,
 * and nothing else stands between them.
 */
export function wallDamage(
  packet: Pick<DamagePacket, "armored" | "armorIgnoring">,
  rules: CombatRules,
): number {
  return Math.round(packet.armored * armorMultiplier(0, rules) + packet.armorIgnoring);
}

/** Degeneration and life steal: armor never helps. */
export function unmitigatedDamage(amount: number, source: DamageSource): DamagePacket {
  return { armored: 0, armorIgnoring: amount, type: "typeless", source, armorPenetration: 0 };
}

/**
 * The piece a packet strikes (#1135), or `null` for one armor never
 * meets: holy, shadow and typeless damage, degeneration, life steal.
 * Those draw nothing; every armored packet draws one float, whatever the
 * target wears, so the stream never depends on gear.
 */
export type HitLocation = ArmorSlot | null;

export function hitLocationOf(packet: DamagePacket, rng: SimulationRng): HitLocation {
  return packet.armored > 0 ? rollHitLocation(rng) : null;
}

/** GW1's cap on a net armor bonus (#4085), unless one bonus alone is higher. */
export const ARMOR_BONUS_CAP = 25;

/**
 * The least a net armor penalty leaves (#763, #4085), unless core armor
 * is already under it: Cracked Armor's "not below 60".
 */
export const ARMOR_PENALTY_FLOOR = 60;

/**
 * `core` with the bonus pool's `bonuses` and penalties (GW1's step 2,
 * #4085): a net above the cap adds the cap or the largest single bonus;
 * a net loss never takes armor below the floor, nor below core under it.
 */
export function pooledArmor(core: number, pool: readonly number[]): number {
  const net = pool.reduce((sum, amount) => sum + amount, 0);
  if (net > ARMOR_BONUS_CAP) {
    return core + Math.max(ARMOR_BONUS_CAP, ...pool);
  }
  if (net >= 0) {
    return core + net;
  }
  return Math.max(core + net, Math.min(core, ARMOR_PENALTY_FLOOR));
}

/**
 * The defender's armor against this packet, struck at `location`, in
 * GW1's four steps (#4085): core armor; the bonus pool, capped; armor
 * penetration; special armor. Every conditional bonus is answerable from
 * the packet and the defender alone; an insignia's only on a hit to its
 * own piece (#1135). A status's (#1437) counts wherever the hit lands.
 */
export function effectiveArmor(
  target: Combatant,
  packet: DamagePacket,
  location: HitLocation,
): number {
  const holds = (conditions: readonly ArmorCondition[]): boolean =>
    conditions.every((condition) => conditionHolds(condition, target, packet));

  // Core: base and shield, inscriptions, insignias, the profession's own.
  const pieceArmor = location === null ? [] : target.equipment.pieceArmor[location];
  const core = [...target.equipment.conditionalArmor, ...pieceArmor]
    .filter((bonus) => holds(bonus.conditions))
    .reduce((sum, bonus) => sum + bonus.amount, target.equipment.baseArmor);

  // The pool: weapon mods, statuses, Cracked Armor's −20 (#763). Each
  // status is one bonus, Armor of Earth's +24, "Stand Your Ground!"'s +24
  // only while standing (#921). One held for a weapon only while the
  // target wields it (#2335), as Dwarven Battle Stance's off a hammer.
  // Special armor waits until after penetration: Healing Signet's −40,
  // and the packet's own, Shadowy Burden's against its caster (#2502).
  const pool = target.equipment.bonusArmor
    .filter((bonus) => holds(bonus.conditions))
    .map((bonus) => bonus.amount);
  let special = packet.armorModifier ?? 0;
  const wielded = target.equipment.mainHand.weapon.id;
  const counted = target.statuses.active.filter(({ id }) => {
    const weapon = getStatusDefinition(id).armorModifierWeapon;
    return weapon === undefined || wieldsFor(wielded, weapon);
  });
  for (const status of counted) {
    if (isSuppressed(counted, status)) {
      continue;
    }
    const definition = getStatusDefinition(status.id);
    const amount =
      statusArmorModifier(counted, status) +
      (target.moving ? 0 : definition.armorWhileStill) +
      definition.conditionalArmor
        .filter((bonus) => holds(bonus.conditions))
        .reduce((sum, bonus) => sum + Math.round(statAt(bonus.amount, status.ranks)), 0);
    if (definition.specialArmor) {
      special += amount;
    } else if (amount !== 0) {
      pool.push(amount);
    }
  }
  const reduction = armorReductionOf(target);
  if (reduction !== 0) {
    pool.push(-reduction);
  }

  // Penetration is a fraction of core and pool, so a shield and an
  // enchantment both dilute it rather than being bypassed flat.
  const armor = pooledArmor(core, pool) * (1 - packet.armorPenetration) + special;

  // Armor may be driven negative by stacked debuffs; the curve handles
  // that fine (it simply amplifies damage), but a floor keeps the
  // exponent from running away.
  return Math.max(-rulesFloor, armor);
}

/**
 * What the held set's mods cut off a physical hit (#2010), beside Rune
 * of Absorption: each whose condition holds, and one with a chance on its
 * roll, Luck of the Draw's 20%. Drawn only for a mod with a chance, so no
 * other fight's stream moves.
 */
function modPhysicalReduction(target: Combatant, rng: SimulationRng): number {
  let cut = 0;
  for (const mod of target.equipment.physicalReductions) {
    if (
      (mod.while === undefined || modWhileHolds(mod.while, target, undefined)) &&
      (mod.chance === undefined || rng.nextFloat() < mod.chance)
    ) {
      cut += mod.amount;
    }
  }
  return cut;
}

function conditionHolds(
  condition: ArmorCondition,
  target: Combatant,
  packet: DamagePacket,
): boolean {
  switch (condition.kind) {
    case "vs-physical":
      return isPhysicalDamage(packet.type);
    case "vs-elemental":
      return isElementalDamage(packet.type);
    case "vs-type":
      return packet.type === condition.type;
    case "vs-projectile":
      return packet.projectile === true;
    case "attacking":
      return isAttacking(target);
    case "enchantments-at-least":
      return target.statuses.countByCategory("enchantment") >= condition.count;
    case "recharging-at-least": {
      let recharging = 0;
      for (const seconds of target.cast.rechargeRemaining.values()) {
        if (seconds > 0) {
          recharging += 1;
        }
      }
      return recharging >= condition.count;
    }
    case "attribute-at-least":
      return rankOf(target, condition.attributeId) >= condition.rank;
    case "affected-by":
      return condition.categories.some((category) => target.statuses.countByCategory(category) > 0);
    case "no-enchantment":
      return target.statuses.countByCategory("enchantment") === 0;
    case "health-below":
      return target.health < condition.fraction * raisedMaxHealth(target);
    case "controls-at-least":
      return target.controlled[condition.creature] >= condition.count;
    case "activating":
      return target.cast.activeCast !== undefined;
    case "signets-at-least":
      return skillsOnBar(target, "signet") >= condition.count;
    case "mod-while":
      return modWhileHolds(condition.while, target, undefined);
  }
}

/** How far below zero effective armor may go before it stops mattering. */
const rulesFloor = 100;

/**
 * Apply the armor curve.
 *
 * `2^((reference - armor) / halving)`: damage doubles for every
 * `halving` points of armor below the reference and halves for every
 * `halving` above. At the reference it is exactly 1.0 — which is why
 * every skill in the catalog still deals precisely what it dealt before
 * armor existed, against the 60-armor casters they were tuned against,
 * and why letting holy, shadow and typeless damage and attack-skill
 * bonuses ignore armor (#760) changed nothing against a caster.
 */
export function armorMultiplier(armor: number, rules: CombatRules): number {
  return Math.pow(2, (rules.armorReferenceLevel - armor) / rules.armorHalvingPoints);
}

/**
 * What `target`'s statuses take off each packet by its own ranks
 * (#1592): Shield Stance's 2 a Strength rank, at most 15.
 */
export function rankedDamageReduction(target: Combatant): number {
  let reduction = 0;
  for (const { id } of target.statuses.active) {
    const perRank = getStatusDefinition(id).damageReductionPerRank;
    if (perRank !== undefined) {
      reduction += Math.min(perRank.max, perRank.perRank * rankOf(target, perRank.attributeId));
    }
  }
  return reduction;
}

/**
 * The product of `target`'s statuses' `damageTypeTakenMultiplier` for
 * damage of `type` (#1964): Mantra of Flame's 0.55 on fire, 1 on the rest.
 */
function damageTypeTakenMultiplier(target: Combatant, type: DamageType): number {
  let multiplier = 1;
  for (const { id } of target.statuses.active) {
    const byType = getStatusDefinition(id).damageTypeTakenMultiplier;
    if (byType?.type === type) {
      multiplier *= byType.multiplier;
    }
  }
  return multiplier;
}

/**
 * The product of `target`'s statuses' `spellDamageTakenMultiplier`
 * (#2503): Veil of Thorns's 0.65 at rank 12.
 */
function spellDamageTakenMultiplier(target: Combatant): number {
  let multiplier = 1;
  for (const { id, ranks } of target.statuses.active) {
    multiplier *= statAt(getStatusDefinition(id).spellDamageTakenMultiplier, ranks);
  }
  return multiplier;
}

/**
 * What `target`'s statuses take off each packet while it activates a
 * skill of their type (#1827): Armor of Unfeeling's 10 while casting a
 * binding ritual. Nothing once the activation is over.
 */
export function castingDamageReduction(target: Combatant): number {
  const cast = target.cast.activeCast;
  const type = cast === undefined ? undefined : getSkill(cast.skillId)?.type;
  if (type === undefined) {
    return 0;
  }
  let reduction = 0;
  for (const { id } of target.statuses.active) {
    const whileCasting = getStatusDefinition(id).damageReductionWhileCasting;
    if (whileCasting?.skillType === type) {
      reduction += whileCasting.amount;
    }
  }
  return reduction;
}

/**
 * What a packet does to its target (#4163): the health it takes, and
 * what the flat per-hit cuts (Shielding Hands, Shield of Absorption, a
 * rune) took off it first, which still charges adrenaline as GW1's does.
 */
export interface MitigatedDamage {
  readonly amount: number;
  readonly reduced: number;
}

/** As `mitigateHit`, the health it takes only. */
export function mitigate(
  packet: DamagePacket,
  target: Combatant,
  rules: CombatRules,
  location: HitLocation,
  rng: SimulationRng,
  surroundings: Surroundings,
): number {
  return mitigateHit(packet, target, rules, location, rng, surroundings).amount;
}

/**
 * How much damage a packet actually does to this target.
 *
 * Rounded once, at the end. Rounding earlier would make a long fight
 * drift away from the arithmetic by a few points per hit.
 * A protective spirit's status that changed the outcome records what its
 * spirit pays (#1265), so this is only for a packet that lands; a bond's
 * caster pays its Energy here (#2187), found in `surroundings`.
 */
export function mitigateHit(
  packet: DamagePacket,
  target: Combatant,
  rules: CombatRules,
  location: HitLocation,
  rng: SimulationRng,
  surroundings: Surroundings,
): MitigatedDamage {
  if (packet.armored + packet.armorIgnoring <= 0) {
    return { amount: 0, reduced: 0 };
  }

  // Winnowing's +4 (#1064): on the bearer of every physical hit, before
  // armor, so a fixed "deals only N" hit takes it too.
  const modifiers = aggregateModifiers(target.statuses.active);
  const armored =
    packet.armored + (isPhysicalDamage(packet.type) ? modifiers.physicalDamageTakenBonus : 0);
  const armor = effectiveArmor(target, packet, location);
  let dealt = armored * armorMultiplier(armor, rules) + packet.armorIgnoring;

  // Frenzy's 160% and Dark Escape's half (#919): every packet, armored
  // or not, after armor and before the flat shield below.
  dealt *= modifiers.damageTakenMultiplier;
  // Smoke Powder Defense's half (#2362): the first attack packet only.
  if (packet.source === "weapon") {
    dealt *= target.statuses.strikeAttackDamageTaken();
  }
  // The mantras of Earth, Flame, Frost and Lightning (#1964): one type's
  // cut, of the type as taken.
  dealt *= damageTypeTakenMultiplier(target, packet.type);
  // Veil of Thorns (#2503): a spell's own packet.
  if (packet.spell === true) {
    dealt *= spellDamageTakenMultiplier(target);
  }

  // Call of Protection (#1108): a flat cut off every packet, after
  // armor and the multiplier, before Rune of Absorption. Union's spirit
  // pays for every cut that took something (#1265). Shield Stance's
  // (#1592) is by the bearer's rank, beside it, and Armor of Unfeeling's
  // (#1827) only while it activates a binding ritual, and Shield of
  // Absorption's (#2190) grows with every packet. Reverse Hex's (#2428)
  // spends itself on the first packet armor left above 0.
  const unreduced = Math.max(0, Math.round(dealt));
  if (modifiers.damageReduction > 0 && dealt > 0) {
    target.statuses.chargeSources((definition) => statAtTwelve(definition.damageReduction) > 0);
  }
  dealt -=
    modifiers.damageReduction +
    rankedDamageReduction(target) +
    castingDamageReduction(target) +
    target.statuses.countHitTaken() +
    (dealt > 0 ? target.statuses.takeNextDamageReduction() : 0);

  // Rune of Absorption, last and only against physical hits. After
  // mitigation on purpose: it is a flat shield against each blow, so it
  // is proportionally worth most against the many small hits an
  // auto-attack chain produces, which is the niche it exists to fill.
  // Knight's (#1142) beside it, and stacking with it, but only on a hit
  // to its own piece.
  if (isPhysicalDamage(packet.type)) {
    dealt -= target.equipment.flatPhysicalReduction + modPhysicalReduction(target, rng);
    if (location !== null) {
      dealt -= target.equipment.pieceReduction[location];
    }
  }
  const reduced = unreduced - Math.max(0, Math.round(dealt));

  // Protective Spirit (#936), after everything else: no single hit takes
  // more than its share of the target's max health, deep wound's lower
  // max included, however much armor, Frenzy or a crit gave it.
  dealt = cappedPerHit(dealt, target, surroundings);

  // Shelter (#1265), last: an attack's blow, nothing else, and its spirit
  // pays only when the cap took something off.
  if (modifiers.attackDamageCapFraction !== undefined && packet.source === "weapon") {
    const cap = Math.floor(modifiers.attackDamageCapFraction * effectiveMaxHealth(target));
    if (Math.round(dealt) > cap) {
      dealt = cap;
      target.statuses.chargeSources(
        (definition) => definition.attackDamageCapFraction !== undefined,
      );
    }
  }

  return { amount: Math.max(0, Math.round(dealt)), reduced };
}

/**
 * `dealt` under the lowest `maxDamageFractionPerHit` on `target` that
 * holds (#936). A cap that costs its source Energy (#2187, Protective
 * Bond) is paid only when it takes something off; a source that cannot
 * pay, dead or gone, ends the status, and the next lowest cap is tried.
 */
function cappedPerHit(dealt: number, target: Combatant, surroundings: Surroundings): number {
  const caps = target.statuses.active
    .flatMap(({ id, sourceId, ranks }) => {
      const definition = getStatusDefinition(id);
      return definition.maxDamageFractionPerHit === undefined
        ? []
        : [{ id, sourceId, ranks, definition, fraction: definition.maxDamageFractionPerHit }];
    })
    .sort((a, b) => a.fraction - b.fraction);
  for (const { id, sourceId, ranks, definition, fraction } of caps) {
    const cap = Math.floor(fraction * effectiveMaxHealth(target));
    if (Math.round(dealt) <= cap) {
      return dealt;
    }
    if (definition.casterEnergyPerReduction === undefined) {
      return cap;
    }
    const upkeep = Math.round(statAt(definition.casterEnergyPerReduction, ranks));
    const payer = surroundings.get(sourceId)?.combatant;
    if (payer !== undefined && !payer.dead && payer.energy >= upkeep) {
      payer.energy -= upkeep;
      return cap;
    }
    target.statuses.end(id);
  }
  return dealt;
}

/**
 * What a creature's summoner's `rank` does to its blows (#1131): its GW1
 * level, linear in the rank, against its level at 12, to the power 1.5.
 * No source gives a formula; this one fits GWW's damage tables for Bone
 * Minion and Bone Horror within about a point at every rank 0-12.
 */
export function creatureDamageMultiplier(rank: number, levels: CreatureLevel): number {
  const level = (at: number): number =>
    levels.atZero + ((levels.atTwelve - levels.atZero) * at) / 12;
  return Math.pow(level(Math.max(0, rank)) / level(12), 1.5);
}

/**
 * What a spirit's summoner's `rank` does to its blows (#1239): GW1 states
 * the damage, "5...30", linear in the rank, so `atZero` at 0 and
 * `atTwelve` at 12, as a share of `atTwelve`. A blow of none at 12,
 * Bloodsong's or Wanderlust's (#1550), is none at every rank.
 */
export function creatureRankDamageMultiplier(
  rank: number,
  atZero: number,
  atTwelve: number,
): number {
  if (atTwelve === 0) {
    return 0;
  }
  return (atZero + ((atTwelve - atZero) * Math.max(0, rank)) / 12) / atTwelve;
}

/**
 * The attribute multiplier on weapon damage.
 *
 * Pivots on rank 12, not on the weapon's requirement of 9: at the pivot
 * the exponent is zero and the weapon deals exactly its stated damage,
 * which is what "a max-damage weapon" has to mean for the catalog
 * numbers to be readable. Above the pivot — reachable only with runes —
 * the slope flattens, so a superior rune is a bonus rather than a
 * second doubling.
 */
export function weaponAttributeMultiplier(rank: number, rules: CombatRules): number {
  const under = Math.min(rules.damageRankPivot, Math.max(0, rank));
  const over = Math.max(0, rank - rules.damageRankPivot);
  const exponent =
    (rules.damageRankSlopeUnder * under +
      rules.damageRankSlopeOver * over -
      rules.damageRankSlopeUnder * rules.damageRankPivot) /
    rules.armorHalvingPoints;
  return Math.pow(2, exponent);
}
