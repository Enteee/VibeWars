/**
 * Deterministic variation (#4929, §8.4): which variant of a detail a
 * place gets, chosen by what the place is, so a crust's cracks are
 * seared, a bank's clumps are reeds and a ruin's rubble is its stone.
 * Pure: the same rules, context and stream always pick the same.
 */

import type { Biome } from "@vibewars/game-maps/schema";

import { insideOf, outlineNear, type Point, type Random } from "../../vector/path.js";
import type { Category } from "../components/component.js";
import type { MaterialId } from "../materials/library.js";
import type { EnvironmentScene } from "./map-interpretation.js";

/** What kind of ground a point is: open floor, a deck's top, a water's bank, or the map's edge. */
export type RegionKind = "floor" | "deck" | "bank" | "edge";

/** What a place is, for choosing what lies on it. */
export interface VariationContext {
  readonly biome: Biome;
  readonly material: MaterialId;
  readonly region: RegionKind;
  /** What stands within reach: walls are `structures`, trees `nature`, pools `water`. */
  readonly near: readonly Category[];
}

/**
 * One variant and how often it is picked, where it applies: every
 * filter given must hold (`near` when that category is within reach).
 */
export interface VariantRule {
  readonly variant: string;
  readonly weight: number;
  readonly biomes?: readonly Biome[];
  readonly materials?: readonly MaterialId[];
  readonly regions?: readonly RegionKind[];
  readonly near?: Category;
}

/** How near a bank is to water, and the edge to the ground's outline, world units. */
const BANK = 28;
const EDGE = 40;

/** Whether `rule` applies in `context`. */
function applies(rule: VariantRule, context: VariationContext): boolean {
  return (
    (rule.biomes?.includes(context.biome) ?? true) &&
    (rule.materials?.includes(context.material) ?? true) &&
    (rule.regions?.includes(context.region) ?? true) &&
    (rule.near === undefined || context.near.includes(rule.near))
  );
}

/**
 * The variant `rules` give `context`, by weight among those that apply;
 * none when none does. Draws exactly one number from `random`, whatever
 * it picks, so what comes after it in the stream never shifts.
 */
export function pickVariant(
  rules: readonly VariantRule[],
  context: VariationContext,
  random: Random,
): string | undefined {
  const roll = random();
  const open = rules.filter((rule) => applies(rule, context));
  const total = open.reduce((sum, { weight }) => sum + weight, 0);
  let left = roll * total;
  for (const rule of open) {
    left -= rule.weight;
    if (left < 0) {
      return rule.variant;
    }
  }
  return undefined;
}

/** What kind of ground a point is on `scene`'s ground. */
export function regionsOf(scene: EnvironmentScene): (at: Point) => RegionKind {
  const decks = scene.decks
    .filter(({ layer }) => layer > scene.ground)
    .map(({ footprint }) => insideOf(footprint));
  const water = scene.water.map(({ outline }) => ({
    inside: insideOf(outline),
    near: outlineNear(outline, BANK),
  }));
  const inMap = insideOf(scene.outline);
  const fromEdge = outlineNear(scene.outline, EDGE);
  return (at) => {
    if (decks.some((inside) => inside(at))) {
      return "deck";
    }
    if (water.some(({ inside, near }) => inside(at) || near(at) < BANK)) {
      return "bank";
    }
    if (!inMap(at) || fromEdge(at) < EDGE) {
      return "edge";
    }
    return "floor";
  };
}
