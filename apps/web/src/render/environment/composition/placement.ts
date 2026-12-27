/**
 * Where a scattered detail may lie (#4929, §9): never on a fight's floor
 * or near enough to muddy its telegraphs, never on water, a pit, stairs,
 * a deck or a transition band, and nothing that stands on open walkable
 * floor. Pure, over the scene.
 */

import { TALL_DECOR_KINDS } from "../../decor-art.js";
import {
  cairnProp,
  cratesProp,
  rockProp,
  rubbleHeapProp,
  fallenMasonryProp,
  graveSlabProp,
  snowdriftProp,
} from "../components/props.js";
import type { DetailLevel } from "../../vector/display-list.js";
import {
  boxOfPoints,
  distanceToOutline,
  grownBox,
  insideOf,
  insidePolygon,
  type Box,
  type Point,
} from "../../vector/path.js";
import type { Category, Component } from "../components/component.js";
import type { MaterialId } from "../materials/library.js";
import type { EnvironmentScene } from "./map-interpretation.js";
import type { TransitionBand } from "./transitions.js";
import { regionsOf, type RegionKind } from "./variation.js";

/** What a detail is placed by: its level, and whether it keeps to a structure. */
export interface Placing {
  readonly level: DetailLevel;
  readonly anchor: "open" | "structure";
  readonly reach: number;
}

/** Something details gather round: a wall's footprint, or a tall prop's. */
export interface Anchor {
  readonly category: Category;
  readonly outline: readonly Point[];
  readonly box: Box;
}

/** An area kept clear, and how far round it. */
interface Clear {
  readonly outline: readonly Point[];
  readonly box: Box;
  readonly margin: number;
  /**
   * Whether nothing may lay its body over it: a drop or a stair, which changes level (#5158),
   * or a gate, breakable or lever, which must stay in sight (#5204).
   */
  readonly whole: boolean;
}

/** The scene and what is worked out from it once, for placing on it. */
export interface Site {
  readonly scene: EnvironmentScene;
  readonly anchors: readonly Anchor[];
  readonly clear: readonly Clear[];
  /** The material of the floor a point lies on. */
  readonly materialAt: (at: Point) => MaterialId;
  /** What kind of ground a point is on. */
  readonly regionAt: (at: Point) => RegionKind;
}

/** How far round a fight's floor no detail or fine mark lies, so telegraphs read on plain ground. */
export const FIGHT_MARGIN = 40;
/** The tallest a detail may draw and still lie on open walkable floor, world units. */
export const LOW = 12;
/** How near a standing detail must be to a wall to count as touching it. */
const TOUCH = 18;
/** A tall prop's footprint radius, as an anchor. */
const TRUNK = 12;
/**
 * The feet of the decor that stands (#4933): half the footprint, by kind,
 * so no scattered root or moss lies over a crate or a trunk, which a
 * flat thing drawn after it would. A tree's is twice its trunk: its own
 * root strokes and contact shadow lie there, and the roots the scatter
 * gathers round it are a ring, not a second crown on the ground.
 */
const STANDING_FEET: ReadonlyMap<string, number> = new Map([
  ["tree", TRUNK * 2],
  ["dead-tree", TRUNK * 2],
  ["crates", cratesProp.dimensions.width / 2],
  ["rock", rockProp.dimensions.width / 2],
  ["cairn", cairnProp.dimensions.width / 2],
  ["rubble-heap", rubbleHeapProp.dimensions.width / 2],
  ["fallen-masonry", fallenMasonryProp.dimensions.width / 2],
  ["grave-slab", graveSlabProp.dimensions.width / 2],
  ["snowdrift", snowdriftProp.dimensions.width / 2],
]);

const area = (outline: readonly Point[], margin: number, whole = false): Clear => ({
  outline,
  box: grownBox(boxOfPoints(outline), margin),
  margin,
  whole,
});

const square = ({ x, y }: Point, r: number): readonly Point[] => [
  { x: x - r, y: y - r },
  { x: x + r, y: y - r },
  { x: x + r, y: y + r },
  { x: x - r, y: y + r },
];

/** Works out `scene`'s anchors and clear areas once. */
export function siteOf(scene: EnvironmentScene, bands: readonly TransitionBand[]): Site {
  const anchors: Anchor[] = [
    ...scene.walls
      .filter(({ layer }) => layer === scene.ground)
      .map(({ footprint }) => ({
        category: "structures" as const,
        outline: footprint,
        box: boxOfPoints(footprint),
      })),
    ...scene.decor
      .filter(({ kind, layer }) => layer === scene.ground && TALL_DECOR_KINDS.includes(kind))
      .map(({ at }) => {
        const outline = square(at, TRUNK);
        return { category: "nature" as const, outline, box: boxOfPoints(outline) };
      }),
    ...scene.water
      .filter(({ layer }) => layer === scene.ground)
      .map(({ outline }) => ({ category: "water" as const, outline, box: boxOfPoints(outline) })),
  ];
  const clear: Clear[] = [
    ...bands.map(({ band }) => area(band, 0)),
    ...scene.decor.flatMap(({ kind, at, layer, scale }) => {
      const foot = STANDING_FEET.get(kind);
      return foot === undefined || layer !== scene.ground
        ? []
        : [area(square(at, foot * scale), 2)];
    }),
    ...scene.water.map(({ outline }) => area(outline, 4)),
    ...scene.openings.map(({ outline }) => area(outline, 6, true)),
    ...scene.fixtures.map((outline) => area(outline, 8, true)),
    ...scene.walls.map(({ footprint }) => area(footprint, 0)),
    ...scene.floors
      .filter(({ source }) => source === "deck")
      .map(({ outline }) => area(outline, 0)),
    ...scene.stairs.map(({ area: { left, top, right, bottom } }) =>
      area(
        [
          { x: left, y: top },
          { x: right, y: top },
          { x: right, y: bottom },
          { x: left, y: bottom },
        ],
        8,
        true,
      ),
    ),
  ];
  return {
    scene,
    anchors,
    clear,
    materialAt: materialsOf(scene),
    regionAt: regionsOf(scene),
  };
}

const inBox = ({ x, y }: Point, box: Box): boolean =>
  x >= box.left && x <= box.right && y >= box.top && y <= box.bottom;

/** How far `at` is from `outline`: zero inside it. */
const distance = (at: Point, outline: readonly Point[]): number =>
  insidePolygon(at, outline) ? 0 : distanceToOutline(at, outline);

/** Whether `component` stands up off the floor, rather than lying flat on it. */
export const stands = (component: Pick<Component<unknown>, "layers" | "dimensions">): boolean =>
  component.layers.some((layer) => layer !== "floor") || component.dimensions.height > LOW;

/** The anchors within `reach` of `at`. */
export function anchorsNear(at: Point, reach: number, anchors: readonly Anchor[]): Anchor[] {
  return anchors.filter(
    ({ outline, box }) => inBox(at, grownBox(box, reach)) && distance(at, outline) < reach,
  );
}

/** Whether a detail placed by `rule` may lie at `at`. */
export function allowed(
  at: Point,
  rule: Placing,
  component: Pick<Component<unknown>, "layers" | "dimensions" | "scale">,
  site: Site,
): boolean {
  const { scene } = site;
  // Nothing lies past the map's edge, where its edge cells run on into the void (#5204).
  if (at.x < 0 || at.y < 0 || at.x > scene.width || at.y > scene.height) {
    return false;
  }
  const margin = rule.level === "form" ? 0 : FIGHT_MARGIN;
  for (const { at: centre, radius } of scene.combat) {
    if (Math.hypot(at.x - centre.x, at.y - centre.y) < radius + margin) {
      return false;
    }
  }
  const body = (component.dimensions.width / 2) * component.scale.max;
  for (const { outline, box, margin: kept, whole } of site.clear) {
    const round = whole ? kept + body : kept;
    if (inBox(at, grownBox(box, round)) && distance(at, outline) <= round) {
      return false;
    }
  }
  const walls = site.anchors.filter(({ category }) => category === "structures");
  if (rule.anchor === "structure") {
    const near = anchorsNear(
      at,
      rule.reach,
      site.anchors.filter(({ category }) => category !== "water"),
    );
    if (near.length === 0) {
      return false;
    }
  }
  if (
    stands(component) &&
    insidePolygon(at, scene.outline) &&
    anchorsNear(at, TOUCH, walls).length === 0
  ) {
    return false;
  }
  return true;
}

/** The material of the floor a point of `scene` lies on: a paving over the ground, else the ground. */
function materialsOf(scene: EnvironmentScene): (at: Point) => MaterialId {
  const ground = groundOf(scene);
  // The last floor laid lies on top.
  const floors = scene.floors
    .filter(({ layer, source }) => layer === scene.ground && source !== "deck")
    .map(({ material, outline, holes }) => ({
      material,
      inside: insideOf(outline),
      holes: holes.map(insideOf),
    }))
    .reverse();
  return (at) =>
    floors.find(({ inside, holes }) => inside(at) && !holes.some((hole) => hole(at)))?.material ??
    ground;
}

/** The ground floor's material. */
export function groundOf(scene: EnvironmentScene): MaterialId {
  const ground = scene.floors.find(({ source }) => source === "ground");
  if (ground === undefined) {
    throw new Error(`env2: map ${scene.mapId} has no ground`);
  }
  return ground.material;
}
