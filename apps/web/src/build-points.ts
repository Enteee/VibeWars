import {
  MAX_ATTRIBUTE_RANK,
  MINIMAL_GW_INSPIRED_PVP_V1,
  accessibleAttributeIds,
  cumulativeCostForRank,
  totalCost,
} from "@vibewars/game-core";

import type { StoredCharacter } from "./storage/schema.js";

/**
 * A build's attribute points (#4632): what the build editor spends, and
 * what the menu quest waits on, apart from the editor's DOM.
 */

/** Attribute points left to spend, given the ruleset's budget. */
export function remainingPoints(character: StoredCharacter): number {
  const spent = totalCost(
    character.attributes.map((a) => ({ attributeId: a.attributeId, rank: a.rank })),
  );
  return MINIMAL_GW_INSPIRED_PVP_V1.attributes.attributePointBudget - spent;
}

/**
 * Whether one more rank in `attributeId` is affordable.
 *
 * Exposed (and tested) separately from the DOM so the "can I raise this?"
 * rule is verifiable without a browser — the same reason the renderer's
 * pure helpers live apart from the Phaser scene.
 */
export function canRaise(character: StoredCharacter, attributeId: string): boolean {
  const current = character.attributes.find((a) => a.attributeId === attributeId)?.rank ?? 0;
  if (current >= MAX_ATTRIBUTE_RANK) {
    return false;
  }
  const delta = cumulativeCostForRank(current + 1) - cumulativeCostForRank(current);
  return remainingPoints(character) >= delta;
}

/**
 * Whether `character`'s points are spent as far as they go: none left,
 * or too few for one more rank of any attribute it has. Rank costs can
 * strand a point or two, which never counts as unspent.
 */
export function pointsSpent(character: StoredCharacter): boolean {
  return !accessibleAttributeIds(character.primaryProfession, character.secondaryProfession).some(
    (attributeId) => canRaise(character, attributeId),
  );
}
