/**
 * The Dervish's pious (epic #5273), as the asset-designer's study draws them
 * (docs/art/5273-holy-pious-study.md, #6012): what is left of Mysticism, on
 * looks other boards own. Light on steel means an enchantment paid for it.
 *
 * The three attacks are the scythe's reap (`steel-scythes.ts`). Mystic Sweep's
 * crescent has its outer edge in Holy's light while she is enchanted, Aura
 * Slicer's when that cracked armor. Banishing Strike has no weapon damage, so
 * its crescent is light alone, and on a minion or a spirit the judgement ray
 * lands at the feet as well.
 */

import type { Box } from "./graphics-cull.js";
import { holyRay, RAY_HEIGHT, rayBeat } from "./holy-strikes.js";
import { capped, STILL_FLASH } from "./signature-kit.js";
import type { ImpactArt, ImpactFrame, Point, SignatureTable } from "./skill-signatures.js";
import { struck } from "./steel-blows.js";
import { reapImpact } from "./steel-scythes.js";

// Holy, the pious: the attacks (G1).

/** How wide the ray on a summoned body is, px: Banish's. */
const BANISH_WIDTH = 6;

/** Whether she wore an enchantment as she swung: Mystic Sweep's second bonus. */
const enchanted = (frame: ImpactFrame): boolean => frame.casterEnchantments > 0;
/** Whether the strike cracked armor, which Aura Slicer does only when she is enchanted. */
const cracked = (frame: ImpactFrame): boolean =>
  frame.hits.some((hit) => hit.applied.includes("cracked-armor"));

/** `box`, tall enough to hold a ray falling on `at`. */
function underRay(box: Box, at: Point): Box {
  return { ...box, top: Math.min(box.top, at.y - RAY_HEIGHT) };
}

/** Banishing Strike's: the crescent of light, and the ray at the feet of each summoned body it struck. */
function banishingImpact(): ImpactArt {
  const reap = reapImpact({ light: true });
  return {
    ...reap,
    paintGround(painter, frame) {
      if (frame.reducedMotion && frame.age >= STILL_FLASH) {
        return;
      }
      for (const hit of struck(frame)) {
        if (hit.summoned) {
          holyRay(painter, hit.at, BANISH_WIDTH, RAY_HEIGHT, rayBeat(frame));
        }
      }
    },
    bounds: (x, y, radius) => underRay(reap.bounds(x, y, radius), { x, y }),
    hitBounds: (at) => underRay(reap.hitBounds?.(at) ?? reap.bounds(at.x, at.y, 0), at),
  };
}

export const HOLY_PIOUS_SIGNATURES: SignatureTable = {
  // Mysticism, the attacks (G1).
  "dervish.mystic-sweep": capped({ impact: reapImpact({ lit: enchanted }) }),
  "dervish.banishing-strike": capped({ impact: banishingImpact() }),
  "dervish.aura-slicer": capped({ impact: reapImpact({ lit: cracked }) }),
};
