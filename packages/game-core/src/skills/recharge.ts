import { AREA_EARSHOT } from "../distances.js";
import type { CastRule } from "./cast-state.js";
import { spellModComesUp } from "./spell-mods.js";
import { aggregateModifiers, reducedRecharge, stackedRechargeFaster } from "./status.js";
import { spiritsWithin } from "./targeting.js";
import { isSpell, type Combatant, type Skill, type SkillContext } from "./types.js";

/** What a recharge reads of the match: the rolls, and who stands where. */
export type RechargeContext = Pick<SkillContext, "rng" | "surroundings">;

/** What the use itself did to its recharge: `SkillOutcome`'s. */
export interface RechargeChange {
  readonly rechargeFraction: number;
  readonly rechargeShorterSeconds: number;
  readonly rechargeLongerSeconds: number;
}

/** What a use interrupted or knocked down did: nothing. */
const NO_RECHARGE_CHANGE: RechargeChange = {
  rechargeFraction: 0,
  rechargeShorterSeconds: 0,
  rechargeLongerSeconds: 0,
};

/**
 * How many seconds `skill` recharges once `combatant` used it, paid for
 * under `rule`: the one rule for a cast that finished and for one
 * interrupted or knocked down, which recharges as if used (ADR-0029).
 * `change` `undefined`: the cast was cancelled so, and a share for a
 * finished use alone (#5812), Mantra of Inscriptions', leaves it.
 */
export function usedRecharge(
  combatant: Combatant,
  skill: Skill,
  rule: CastRule,
  { rng, surroundings }: RechargeContext,
  change?: RechargeChange,
): number {
  const { rechargeFraction, rechargeShorterSeconds, rechargeLongerSeconds } =
    change ?? NO_RECHARGE_CHANGE;
  // A glyph's hold on the spell (#1730): Renewal's 0 over Sacrifice's 30 more.
  if (rule.rechargesInstantly) {
    return 0;
  }
  // A spell recharges faster under Mantra of Recovery (#938) or Weapon
  // of Quickening (#975), and a binding ritual under Weapon of
  // Quickening (#1064). An enchantment of Avatar of Lyssa's profession
  // (#1455) takes its share too. Serpent's Quickness's share (#1539) is
  // any skill's. Ghostly Haste's (#2504) holds in earshot of a spirit.
  const modifiers = aggregateModifiers(combatant.statuses.active);
  const body = surroundings.get(combatant.id);
  const nearSpiritShares =
    modifiers.spellRechargeFasterNearSpirit.length > 0 &&
    body !== undefined &&
    spiritsWithin(surroundings.values(), body, AREA_EARSHOT) > 0
      ? modifiers.spellRechargeFasterNearSpirit
      : [];
  const enchantmentShares = modifiers.enchantmentRechargeFaster
    .filter(({ profession }) => skill.type === "enchantment" && skill.profession === profession)
    .map(({ share }) => share);
  const typeShares = isSpell(skill.type)
    ? [...modifiers.spellRechargeFaster, ...nearSpiritShares, ...enchantmentShares]
    : skill.type === "binding-ritual"
      ? modifiers.bindingRitualRechargeFaster
      : [];
  // A status on the caster's skills of its kind (#1761), as Practiced
  // Stance's preparations, as its use was paid for.
  // Every source multiplies, two or more at most halving it (#4089).
  const faster = stackedRechargeFaster([
    ...modifiers.skillRechargeFaster,
    ...typeShares,
    change === undefined ? rule.own.rechargeFasterCancelled : rule.own.rechargeFaster,
    rule.rechargeFaster,
  ]);
  // "None Shall Pass!"'s seconds (#2320), never below 0 s.
  const shortened = Math.max(
    0,
    reducedRecharge(skill.rechargeSeconds * (1 - rechargeFraction), faster) -
      rechargeShorterSeconds,
  );
  // Energizing Wind's slower share (#1886), once the faster is off.
  const seconds =
    shortened * (1 + rule.own.rechargeSlower) + rechargeLongerSeconds + rule.extraRechargeSeconds;
  // Of Memory's chance (#2011) halves the whole of it.
  return spellModComesUp(combatant.equipment.spellMods.rechargeHalves, skill, rng)
    ? seconds * 0.5
    : seconds;
}
