/**
 * Procedural composition (#4929, §12 Phase 4, §14.3): what a map's floor
 * is scattered with, as rules per biome, dealt per ground cell. Large
 * forms come first, then details, then fine marks, and details gather
 * round structures rather than spreading evenly over open floor. Each
 * rule keeps its own spacing on one grid across the whole map, and each
 * cell draws from its own stream, so any cell dealt in any order draws
 * the same.
 */

import type { AscentAct, Biome } from "@vibewars/game-maps/schema";

import { placed, type DetailLevel, type Placed } from "../../vector/display-list.js";
import { between, boxesMeet, grownBox, type Point, type Random } from "../../vector/path.js";
import { nothingBuilt, place, type Component, type Moving } from "../components/component.js";
import {
  ashPatch,
  cinderFlecks,
  crackDetail,
  pebbleDetail,
  rubbleDetail,
  wornPatch,
} from "../components/details.js";
import {
  boulderProp,
  coverBlade,
  coverClump,
  coverPatch,
  fallenBranch,
  driftPatch,
  groundMoss,
  groundRoots,
} from "../components/nature.js";
import { MATERIALS, type MaterialId } from "../materials/library.js";
import type { Material, MaterialFamily } from "../materials/material.js";
import type { EnvironmentScene } from "./map-interpretation.js";
import {
  allowed,
  anchorsNear,
  groundOf,
  materialAt,
  type Placing,
  type Site,
} from "./placement.js";
import { composeRandom } from "./seed.js";
import { pickVariant, regionAt, type VariantRule, type VariationContext } from "./variation.js";

/** One kind of detail a biome's floor is scattered with. */
export interface ScatterRule extends Placing {
  readonly component: Component<Material>;
  readonly level: DetailLevel;
  /** Placements per 10 000 square units at density 1, before anything is ruled out. */
  readonly density: number;
  readonly materials: readonly MaterialId[] | "any";
  /** `structure`: only within `reach` of a wall or a tall prop. */
  readonly anchor: "open" | "structure";
  readonly reach: number;
  /** The least distance between two of this rule's placements. */
  readonly spacing: number;
  /** Thins with the ground cover's weight, as vegetation does (#4924). */
  readonly grows: boolean;
  /** Its variants by place; none takes the component's first. */
  readonly variants: readonly VariantRule[];
}

/** The side of a ground cell, world units (`compose.ts` `CELL`). */
const CELL = 160;
/** How near a structure, tree or pool counts as `near` for a variant. */
const NEAR = 48;

const ofFamily = (...families: readonly MaterialFamily[]): readonly MaterialId[] =>
  (Object.keys(MATERIALS) as MaterialId[]).filter((id) => families.includes(MATERIALS[id].family));
const STONE = ofFamily("stone");
const LAVA = ofFamily("lava");
const EARTH = ofFamily("grass", "dirt");

const rule = (
  component: Component<Material>,
  level: DetailLevel,
  density: number,
  spacing: number,
  more: Partial<Omit<ScatterRule, "component" | "level" | "density" | "spacing">> = {},
): ScatterRule => ({
  component,
  level,
  density,
  spacing,
  materials: "any",
  anchor: "open",
  reach: 0,
  grows: false,
  variants: [],
  ...more,
});

/** Ground cover (research.md "The vegetation pass"): dark patches, clumps, blades, `k` as thick. */
const cover = (k: number): readonly ScatterRule[] => [
  rule(coverPatch, "form", 9 * k, 14, { grows: true }),
  rule(coverClump, "detail", 34 * k, 6, {
    grows: true,
    variants: [
      { variant: "fern", weight: 2, biomes: ["jungle", "marsh", "wilds"] },
      { variant: "rosette", weight: 4.5 },
      { variant: "tuft", weight: 3.5 },
      { variant: "reed", weight: 12, regions: ["bank"] },
    ],
  }),
  rule(coverBlade, "fine", 40 * k, 3, { grows: true }),
];

/** Boulders: only against a wall on walkable floor, or out past the ground's edge. */
const boulders: readonly ScatterRule[] = [
  rule(boulderProp, "form", 5, 70, { anchor: "structure", reach: 30 }),
  rule(boulderProp, "form", 1.5, 90),
];

/** Rubble and loose stone round a ruin, its own or the floor's. */
const ruins: readonly ScatterRule[] = [
  rule(rubbleDetail, "detail", 14, 26, {
    anchor: "structure",
    reach: 48,
    variants: [
      { variant: "ruin", weight: 3, near: "structures" },
      { variant: "own", weight: 1, materials: STONE },
    ],
  }),
  rule(pebbleDetail, "fine", 18, 9, {
    anchor: "structure",
    reach: 60,
    variants: [{ variant: "stone", weight: 1 }],
  }),
];

/** Ruins on a volcanic floor shed basalt, not pale rock: rubble and pebbles in the floor's own tone (#5064). */
const volcanicRuins: readonly ScatterRule[] = [
  rule(rubbleDetail, "detail", 14, 26, {
    anchor: "structure",
    reach: 48,
    variants: [{ variant: "own", weight: 1 }],
  }),
  rule(pebbleDetail, "fine", 18, 9, {
    anchor: "structure",
    reach: 60,
    variants: [{ variant: "own", weight: 1 }],
  }),
];

/** A stone or paved floor: worn patches, now and then a crack, a little rubble, loose chips. */
const stoneFloor: readonly ScatterRule[] = [
  rule(wornPatch, "form", 1.5, 50, { materials: STONE }),
  rule(crackDetail, "detail", 3, 26, {
    materials: STONE,
    variants: [{ variant: "hair", weight: 1 }],
  }),
  rule(rubbleDetail, "detail", 0.4, 100, {
    materials: STONE,
    variants: [{ variant: "own", weight: 1 }],
  }),
  rule(pebbleDetail, "fine", 4, 14, {
    materials: STONE,
    variants: [{ variant: "own", weight: 1 }],
  }),
];

/** A forest or wild floor: roots by the trees and ruins, moss in their damp, fallen wood, stones. */
const wildFloor: readonly ScatterRule[] = [
  rule(groundRoots, "detail", 6, 40, { anchor: "structure", reach: 44, materials: EARTH }),
  rule(groundMoss, "detail", 10, 30, { anchor: "structure", reach: 36 }),
  rule(fallenBranch, "detail", 0.8, 110, { materials: EARTH }),
  rule(pebbleDetail, "fine", 2.5, 16, {
    materials: EARTH,
    variants: [{ variant: "stone", weight: 1 }],
  }),
];

/** A volcanic floor: ash drifts, seared cracks showing the warm seam, cooling cinders; no glow (#4931). */
const volcanicFloor: readonly ScatterRule[] = [
  rule(ashPatch, "form", 3, 45),
  rule(crackDetail, "detail", 6, 22, {
    variants: [
      { variant: "seared", weight: 3, materials: LAVA },
      { variant: "hair", weight: 1 },
    ],
  }),
  rule(cinderFlecks, "fine", 5, 14, { materials: LAVA }),
];

/**
 * A kept marble floor under the heavenly act (#5174): faint wear, a rare
 * hairline crack and a few chips, no rubble out on the floor, so the
 * palest ground of any map stays calm under a fight at Wide.
 */
const heavenlyFloor: readonly ScatterRule[] = [
  rule(wornPatch, "form", 0.8, 60, { materials: STONE }),
  rule(crackDetail, "detail", 1.2, 36, {
    materials: STONE,
    variants: [{ variant: "hair", weight: 1 }],
  }),
  rule(pebbleDetail, "fine", 2, 18, {
    materials: STONE,
    variants: [{ variant: "own", weight: 1 }],
  }),
];

/** A tended gallery's walls and plinths: a little fallen stone at their feet, a third of a ruin's. */
const heavenlyRuins: readonly ScatterRule[] = [
  rule(rubbleDetail, "detail", 5, 30, {
    anchor: "structure",
    reach: 36,
    variants: [{ variant: "own", weight: 1, materials: STONE }],
  }),
  rule(pebbleDetail, "fine", 6, 12, {
    anchor: "structure",
    reach: 44,
    variants: [{ variant: "stone", weight: 1 }],
  }),
];

/** Every biome's rules (materials/biomes.ts), dealt form first, then detail, then fine. */
export const SCATTER: Readonly<Record<Biome, readonly ScatterRule[]>> = {
  hall: [
    ...stoneFloor,
    ...ruins,
    rule(groundMoss, "detail", 4, 40, { anchor: "structure", reach: 24 }),
  ],
  heights: [...stoneFloor, ...ruins, ...boulders],
  wilds: [...cover(1), ...wildFloor, ...stoneFloor, ...ruins, ...boulders],
  desert: [...stoneFloor, ...ruins, ...boulders],
  volcanic: [...volcanicFloor, ...volcanicRuins, ...boulders],
  snow: [
    ...stoneFloor,
    ...ruins,
    // Drifts onto the ice (#5052): a few on open ice, more at the banks' feet.
    rule(driftPatch, "form", 2.5, 44, { materials: ["river-ice"], grows: true }),
  ],
  marsh: [...cover(0.8), ...wildFloor, ...ruins],
  jungle: [...cover(1), ...wildFloor, ...stoneFloor, ...ruins, ...boulders],
  coast: [...cover(0.4), ...stoneFloor, ...ruins, ...boulders],
  cavern: [...stoneFloor, ...ruins, ...boulders],
};

/**
 * An Ascent act's rules, in place of its biome's as its ground is (#5104):
 * a dead or burning floor grows no ground cover, whatever the biome under it.
 */
export const ACT_SCATTER: Readonly<Record<AscentAct, readonly ScatterRule[]>> = {
  volcanic: [...volcanicFloor, ...volcanicRuins, ...boulders],
  underworld: [...stoneFloor, ...ruins, ...boulders],
  heavenly: [...heavenlyFloor, ...heavenlyRuins],
};

const ORDER: Readonly<Record<DetailLevel, number>> = { form: 0, detail: 1, fine: 2 };

/** What a map's cells are scattered from. */
export interface Scattering {
  readonly site: Site;
  readonly rules: readonly ScatterRule[];
  /** The ground cover's weight at a point, 0 to 1. */
  readonly weight: (at: Point) => number;
  /** Multiplies every rule's density. */
  readonly density: number;
}

/** `scene`'s scattering: its act's rules, else its biome's, large forms first. */
export function scattering(site: Site, weight: (at: Point) => number, density: number): Scattering {
  const { biome, ascentAct } = site.scene;
  const own = ascentAct === null ? SCATTER[biome] : ACT_SCATTER[ascentAct];
  const rules = [...own].sort((a, b) => ORDER[a.level] - ORDER[b.level]);
  return { site, rules, weight, density };
}

/** `p` drawn at `level`, and everything it clips. */
function atLevel(p: Placed, level: DetailLevel): Placed {
  const { paint } = p;
  return placed(
    paint.kind === "clip"
      ? { ...paint, paints: paint.paints.map((inner) => atLevel(inner, level)) }
      : paint,
    level,
  );
}

/**
 * Rule `rule`'s grid over one cell: `n` squares a side, each holding at
 * most one placement, kept `spacing` from its square's sides, so two
 * placements are never nearer than `spacing` even across cells.
 */
function grid(rule: ScatterRule, density: number): { n: number; chance: number } {
  const d = rule.density * density;
  if (d <= 0) {
    return { n: 0, chance: 0 };
  }
  const n = Math.min(
    Math.ceil(CELL / Math.sqrt(10000 / d)),
    Math.max(1, Math.floor(CELL / rule.spacing)),
  );
  const g = CELL / n;
  return { n, chance: Math.min(1, (d * g * g) / 10000) };
}

/** A ground cell's scattering: its three passes, and what of it moves (#4931). */
export interface CellScatter {
  readonly passes: [Placed[], Placed[], Placed[]];
  readonly moving: Moving[];
}

/**
 * Ground cell `cx`, `cy`'s scattering, in three passes: forms on the
 * ground itself (under pavings and bands), then forms on pavings and
 * details, then fine marks.
 */
export function scatterCell(scattering: Scattering, cx: number, cy: number): CellScatter {
  const steps = scatteringCell(scattering, cx, cy);
  for (;;) {
    const step = steps.next();
    if (step.done === true) {
      return step.value;
    }
  }
}

/**
 * `scatterCell` a row of a rule's grid at a time: a dense cell is the
 * dearest thing a tile waits for, so it spreads over frames (#4932). Each
 * rule draws from its own stream, so the steps change nothing.
 */
export function* scatteringCell(
  { site, rules, weight, density }: Scattering,
  cx: number,
  cy: number,
): Generator<void, CellScatter> {
  const { scene } = site;
  const dealt: CellScatter = { passes: [[], [], []], moving: [] };
  const ground = groundOf(scene);
  for (const [index, rule] of rules.entries()) {
    const { n, chance } = grid(rule, density);
    if (n === 0) {
      continue;
    }
    const [left, top] = [cx * CELL, cy * CELL];
    const box = { left, top, right: left + CELL, bottom: top + CELL };
    if (
      rule.anchor === "structure" &&
      !site.anchors.some((anchor) => boxesMeet(grownBox(anchor.box, rule.reach), box))
    ) {
      continue;
    }
    const g = CELL / n;
    const jitter = Math.max(0, g - rule.spacing);
    const random = composeRandom(scene, `scatter:${String(index)}:${String(cx)}:${String(cy)}`);
    for (let gy = 0; gy < n; gy += 1) {
      for (let gx = 0; gx < n; gx += 1) {
        const [roll, jx, jy] = [random(), random(), random()];
        if (roll >= chance) {
          continue;
        }
        const at = {
          x: left + gx * g + (g - jitter) / 2 + jx * jitter,
          y: top + gy * g + (g - jitter) / 2 + jy * jitter,
        };
        laid(dealt, rule, at, ground, site, weight, random);
      }
      yield;
    }
  }
  return dealt;
}

/** Places one of `rule` at `at` into its pass, if it may lie there. */
function laid(
  { passes, moving }: CellScatter,
  rule: ScatterRule,
  at: Point,
  ground: MaterialId,
  site: Site,
  weight: (at: Point) => number,
  random: Random,
): void {
  const { scene } = site;
  if (rule.grows && random() >= weight(at)) {
    return;
  }
  const material = materialAt(scene, at);
  if (rule.materials !== "any" && !rule.materials.includes(material)) {
    return;
  }
  if (!allowed(at, rule, rule.component, site)) {
    return;
  }
  const variant =
    rule.variants.length === 0
      ? rule.component.variants[0]
      : pickVariant(rule.variants, context(scene, site, at, material), random);
  if (variant === undefined) {
    return;
  }
  const { scale } = rule.component;
  const built = nothingBuilt();
  place(
    built,
    rule.component,
    MATERIALS[material],
    { at, rotation: 0, scale: between(random, scale.min, scale.max), variant },
    random,
    scene.light,
  );
  const pass =
    rule.level === "fine"
      ? passes[2]
      : rule.level === "detail" || material !== ground
        ? passes[1]
        : passes[0];
  pass.push(...built.floor.map((p) => atLevel(p, rule.level)));
  moving.push(
    ...built.moving.map((one) => ({
      ...one,
      parts: one.parts.map((p) => atLevel(p, rule.level)),
      look: `${one.look}@${rule.level}`,
    })),
  );
}

/** What `at` is, for its variant. */
function context(
  scene: EnvironmentScene,
  site: Site,
  at: Point,
  material: MaterialId,
): VariationContext {
  return {
    biome: scene.biome,
    material,
    region: regionAt(scene, at),
    near: anchorsNear(at, NEAR, site.anchors).map(({ category }) => category),
  };
}
