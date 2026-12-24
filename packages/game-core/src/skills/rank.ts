import { effectiveRank } from "../attributes.js";
import type { ResolvedEquipment } from "../equipment/resolve.js";
import { getAttribute } from "../professions.js";
import { aggregateModifiers, StatusSet, type AttributeScope } from "./status.js";
import type { Combatant } from "./types.js";

/*
 * Apart from `tick.ts` (#5878): `status.ts` reaches this module through
 * `scaling.ts`, so nothing here may import `attacking.ts` or
 * `cast-state.ts`, which read `status.ts` as they load.
 */

/** What `rankOf` reads of a combatant: a tooltip outside a match passes no statuses. */
export type RankHolder = Pick<
  Combatant,
  "attributeRanks" | "borrowedAttribute" | "heldAttributeDeltas" | "statuses"
> & {
  readonly equipment: Pick<ResolvedEquipment, "attributeBonuses">;
};

/**
 * A holder at `ranks` with nothing on: a build, not a moment of a fight,
 * for a tooltip or an editor (#637).
 */
export function outsideMatch(ranks: ReadonlyMap<string, number>): RankHolder {
  return {
    attributeRanks: ranks,
    borrowedAttribute: null,
    heldAttributeDeltas: [],
    statuses: new StatusSet("fleshy"),
    equipment: { attributeBonuses: new Map() },
  };
}

/**
 * The bearer's rank in `attributeId` right now (#762): its sheet's, runes
 * included, plus every in-scope `attributeDeltas` of its statuses and of
 * those held by the skill resolving (#1941), floored at 0 and capped. A
 * rank of 0 bought with points is never lowered, even when a rune raised
 * it, as GW1 says, but a boost raises it. A set rank (#1929) beats them
 * all. The one match-time reader of `attributeRanks` (ADR-0019).
 */
export function rankOf(holder: RankHolder, asked: string): number {
  const borrowed = holder.borrowedAttribute;
  const attributeId = borrowed !== null && borrowed.from === asked ? borrowed.to : asked;
  const rank = holder.attributeRanks.get(attributeId) ?? 0;
  const bonus = holder.equipment.attributeBonuses.get(attributeId) ?? 0;
  const { attributeDeltas, attributeSets } = aggregateModifiers(holder.statuses.active);
  const set = attributeSets.findLast(({ scope }) => inScope(scope, attributeId));
  if (set !== undefined) {
    return effectiveRank(set.rank, [{ delta: set.plusEquipment ? bonus : 0 }]);
  }
  // Plain loops: this runs on every rank read, so it allocates nothing.
  let delta = 0;
  for (const { scope, amount } of attributeDeltas) {
    if (inScope(scope, attributeId)) {
      delta += amount;
    }
  }
  for (const { scope, amount } of holder.heldAttributeDeltas) {
    if (inScope(scope, attributeId)) {
      delta += amount;
    }
  }
  if (delta < 0 && rank - bonus <= 0) {
    return rank;
  }
  return effectiveRank(rank, [{ delta }]);
}

/**
 * Whether an attribute set's or delta's `scope` holds `attributeId`
 * (#1929, #1941). A profession's scope holds its attributes whatever the
 * bearer's professions: a secondary Elementalist's are elemental too.
 */
export function inScope(scope: AttributeScope, attributeId: string): boolean {
  if (typeof scope === "object") {
    return "profession" in scope
      ? getAttribute(attributeId)?.professionId === scope.profession
      : scope.attributeId === attributeId;
  }
  switch (scope) {
    case "all":
      return true;
    case "primary":
      // Only a primary holds a rank, so the bearer's is whichever it has.
      return getAttribute(attributeId)?.isPrimary === true;
    case "elemental":
      return ELEMENTAL_ATTRIBUTES.has(attributeId);
  }
}

/** Master of Magic's "elemental attributes" (#1929). */
const ELEMENTAL_ATTRIBUTES: ReadonlySet<string> = new Set([
  "elementalist.air-magic",
  "elementalist.earth-magic",
  "elementalist.fire-magic",
  "elementalist.water-magic",
]);
