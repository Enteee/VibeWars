/**
 * Map 2.0's component (#4926, ADR-0069): one reusable piece of
 * environment art, authored once and placed many times. It draws into a
 * raised element's three planes (floor, side, top) in its own local
 * space, and is placed by a controlled transform: a rotation and a scale
 * its definition allows, and a variant it has. A definition that names
 * an unknown material or no variant throws when its module loads: that
 * is an authoring error, not something a map can cause.
 */

import type { DetailLevel, Paint, Placed } from "../../vector/display-list.js";
import { placed } from "../../vector/display-list.js";
import {
  boxOfPoints,
  mapPath,
  seededRandom,
  type Box,
  type Point,
  type Random,
} from "../../vector/path.js";
import { MAX_SWAY_RAD, PERIOD_S } from "../animation/motion.js";
import { MATERIALS, type MaterialId } from "../materials/library.js";
import type { Material } from "../materials/material.js";
import { turned, type EnvLight } from "../lighting/light.js";

/**
 * How a moving element moves (#4931): a sway, sheared about its pivot by
 * up to `amplitude` radians either way, once each `periodS`, at cameras
 * that draw `movesFrom` or finer; wider ones see it still.
 */
export interface Motion {
  readonly kind: "sway";
  readonly amplitude: number;
  readonly periodS: number;
  readonly movesFrom: DetailLevel;
}

/**
 * Art that moves (#4931): drawn about its pivot, the point that stays put
 * (the base of a stem), and kept out of the baked tiles. Elements of one
 * `look` draw the same `parts`, so the motion layer bakes each look once.
 */
export interface Moving {
  /** World, once placed. */
  readonly pivot: Point;
  /** Relative to the pivot, unscaled. */
  readonly parts: readonly Placed[];
  readonly scale: number;
  readonly look: string;
  readonly motion: Motion;
}

/** Where a raised element's art goes: the floor under it, its sides, and its top; and what of it moves. */
export interface Built {
  readonly floor: Placed[];
  readonly side: Placed[];
  readonly top: Placed[];
  readonly moving: Moving[];
}

/** An empty `Built`. */
export const nothingBuilt = (): Built => ({ floor: [], side: [], top: [], moving: [] });

/** A plane of `Built`, in the order they paint. */
export type Layering = "floor" | "side" | "top";
export const LAYER_ORDER: readonly Layering[] = ["floor", "side", "top"];

/** The library's shelves (#4915 §Stage 3). */
export type Category = "ground" | "structures" | "elevation" | "nature" | "details" | "water";

/** An inclusive range. */
export interface Span {
  readonly min: number;
  readonly max: number;
}

/** No turning: art lit from the north-west stays lit from the north-west. */
export const UPRIGHT: Span = { min: 0, max: 0 };
/** No scaling: geometry the map gives in world units. */
export const LIFE_SIZE: Span = { min: 1, max: 1 };

/** Where and how one placement of a component goes. */
export interface Transform {
  readonly at: Point;
  /** Degrees, clockwise from east, as the map's decor has them. */
  readonly rotation: number;
  readonly scale: number;
  readonly variant: string;
}

/** A component's definition, before it is checked. */
export interface ComponentDefinition<Spec> {
  readonly id: string;
  readonly category: Category;
  /** The material it is drawn in; null when the placement's spec names one, or it draws in shared tones. */
  readonly material: MaterialId | null;
  /** Its anchor in local space: where `Transform.at` puts it. */
  readonly origin: Point;
  /** Its rough size at scale one, world units; zero for one that takes its outline from the map. */
  readonly dimensions: { readonly width: number; readonly height: number };
  readonly variants: readonly string[];
  readonly rotation: Span;
  readonly scale: Span;
  /** The planes it draws into. */
  readonly layers: readonly Layering[];
  /**
   * Draws one placement in local space, about `origin`. A dear one may
   * draw in steps, yielding between its parts, so a map's load spreads
   * it over frames (#4932).
   */
  readonly build: (
    built: Built,
    spec: Spec,
    variant: string,
    random: Random,
    light: EnvLight,
  ) => Iterable<void> | undefined;
}

/** A checked component. */
export type Component<Spec> = ComponentDefinition<Spec> & { readonly kind: "component" };

function spanOk({ min, max }: Span): boolean {
  return Number.isFinite(min) && Number.isFinite(max) && min <= max;
}

/** Checks `definition`: throws on an unknown material, no or repeated variants, or an empty range. */
export function defineComponent<Spec>(definition: ComponentDefinition<Spec>): Component<Spec> {
  const fail = (why: string): never => {
    throw new Error(`env2 component ${definition.id}: ${why}`);
  };
  if (definition.material !== null && !Object.hasOwn(MATERIALS, definition.material)) {
    fail(`unknown material ${definition.material}`);
  }
  if (definition.variants.length === 0) {
    fail("no variants");
  }
  if (new Set(definition.variants).size !== definition.variants.length) {
    fail("a variant twice");
  }
  if (!spanOk(definition.rotation) || !spanOk(definition.scale) || definition.scale.min <= 0) {
    fail("an empty rotation or scale range");
  }
  if (definition.layers.length === 0) {
    fail("no layers");
  }
  return { ...definition, kind: "component" };
}
/**
 * A small thing scattered on a floor (#4929): drawn about its origin
 * onto the floor plane, on the material of the floor it lies on, held
 * upright (its light comes from the north-west). `height` is how tall it
 * draws, world units: flat marks are a few, a boulder stands; `width` how
 * far across it spreads, if wider than most (#5158). A variant
 * `motion` gives one sways about its origin instead (#4931).
 */
export function floorDetail(definition: {
  readonly id: string;
  readonly category: Category;
  readonly variants: readonly string[];
  readonly height: number;
  readonly width?: number;
  readonly scale?: Span;
  readonly motion?: (variant: string) => Motion | undefined;
  readonly draw: (
    out: Placed[],
    variant: string,
    material: Material,
    random: Random,
    light: EnvLight,
  ) => void;
}): Component<Material> {
  const {
    id,
    category,
    variants,
    height,
    width = 24,
    scale = LIFE_SIZE,
    motion,
    draw,
  } = definition;
  return defineComponent<Material>({
    id,
    category,
    material: null,
    origin: { x: 0, y: 0 },
    dimensions: { width, height },
    variants,
    rotation: UPRIGHT,
    scale,
    layers: ["floor"],
    build: (built, material, variant, random, light) => {
      const moves = motion?.(variant);
      if (moves === undefined) {
        draw(built.floor, variant, material, random, light);
        return;
      }
      swaying(built, `${id}:${variant}`, moves, random, (out, look) => {
        draw(out, variant, material, look, light);
      });
    },
  });
}

/** The box `parts` reach about their pivot, unscaled. */
export function reachOf(parts: readonly Placed[]): Box {
  return boxOfPoints(
    parts.flatMap(({ box }) => [
      { x: box.left, y: box.top },
      { x: box.right, y: box.bottom },
    ]),
  );
}

/** The box `one` reaches at rest, world. */
export function restingBox({ pivot, parts, scale }: Moving): Box {
  const reach = reachOf(parts);
  return {
    left: pivot.x + reach.left * scale,
    top: pivot.y + reach.top * scale,
    right: pivot.x + reach.right * scale,
    bottom: pivot.y + reach.bottom * scale,
  };
}

/** The looks a moving thing is drawn in: few, so each bakes once, yet a field of them does not repeat. */
export const LOOKS = 6;

/**
 * Adds to `built` one element of `kind` that sways with `motion` about
 * the origin: one of its `LOOKS`, picked by `random`, drawn by `draw`
 * from the look's own stream, so every element of a look draws the same.
 */
export function swaying(
  built: Built,
  kind: string,
  motion: Motion,
  random: Random,
  draw: (out: Placed[], random: Random) => void,
): void {
  if (!(motion.amplitude >= 0 && motion.amplitude <= MAX_SWAY_RAD)) {
    throw new Error(
      `env2 ${kind}: sways ${String(motion.amplitude)} rad, more than ${String(MAX_SWAY_RAD)}`,
    );
  }
  if (!(motion.periodS >= PERIOD_S.min && motion.periodS <= PERIOD_S.max)) {
    throw new Error(`env2 ${kind}: sways every ${String(motion.periodS)} s`);
  }
  const look = `${kind}:${String(Math.floor(random() * LOOKS))}`;
  const parts: Placed[] = [];
  draw(parts, seededRandom(look));
  built.moving.push({ pivot: { x: 0, y: 0 }, parts, scale: 1, look, motion });
}

/**
 * A composite (#4915 §5: ruined wall = foundation + face + broken top +
 * cracks + debris): its parts drawn in order on one spec, each seeded by
 * its own id, so a composite draws exactly what its parts draw.
 */
export function composite<Spec>(
  id: string,
  category: Category,
  parts: readonly Component<Spec>[],
): Component<Spec> {
  const ranks = parts.map((part) => LAYER_ORDER.indexOf(part.layers[0] ?? "floor"));
  if (ranks.some((rank, i) => i > 0 && rank < (ranks[i - 1] ?? 0))) {
    throw new Error(`env2 component ${id}: parts out of layer order`);
  }
  const first = parts[0];
  if (first === undefined) {
    throw new Error(`env2 component ${id}: no parts`);
  }
  return defineComponent<Spec>({
    id,
    category,
    material: null,
    origin: first.origin,
    dimensions: first.dimensions,
    variants: first.variants,
    rotation: first.rotation,
    scale: first.scale,
    layers: LAYER_ORDER.filter((layer) => parts.some((part) => part.layers.includes(layer))),
    build: function* (built, spec, variant, random, light) {
      const seed = random();
      for (const part of parts) {
        yield* part.build(built, spec, variant, partRandom(seed, part.id), light) ?? [];
      }
    },
  });
}

/** A part's own stream, from its composite's draw and its id. */
export const partRandom = (seed: number, id: string): Random =>
  seededRandom(`${String(seed)}:${id}`);

const clamp = (value: number, { min, max }: Span): number => Math.min(max, Math.max(min, value));

/**
 * The placement `component` takes for what was asked: rotation and scale
 * held to its ranges (a fern lit from the north-west is never turned),
 * the variant by index. This is where map data meets a component.
 */
export function within<Spec>(
  component: Component<Spec>,
  at: Point,
  asked: { readonly rotation: number; readonly scale: number; readonly variant: number },
): Transform {
  const { variants } = component;
  return {
    at,
    rotation: clamp(asked.rotation, component.rotation),
    scale: clamp(asked.scale, component.scale),
    variant: variants[asked.variant % variants.length] ?? variants[0] ?? "",
  };
}

/** A placement at `at` with no turn, life size, first variant: what map geometry takes. */
export const asIs = <Spec>(component: Component<Spec>, at: Point = { x: 0, y: 0 }): Transform => ({
  at,
  rotation: 0,
  scale: 1,
  variant: component.variants[0] ?? "",
});

/**
 * Draws `component` into `built` at `transform`, lit by `light` as it
 * stands in the world: a turned one is lit in its own frame turned back.
 * Throws on an unknown variant, a rotation or scale out of its ranges, or
 * art drawn into a plane it did not declare.
 */
export function place<Spec>(
  built: Built,
  component: Component<Spec>,
  spec: Spec,
  transform: Transform,
  random: Random,
  light: EnvLight,
): void {
  for (const _ of placing(built, component, spec, transform, random, light)) {
    // Each step of a component that builds in steps, all in one go.
  }
}

/** `place`, a step of the component's build at a time (#4932). */
export function* placing<Spec>(
  built: Built,
  component: Component<Spec>,
  spec: Spec,
  transform: Transform,
  random: Random,
  light: EnvLight,
): Generator<void, void> {
  const fail = (why: string): never => {
    throw new Error(`env2 component ${component.id}: ${why}`);
  };
  if (!component.variants.includes(transform.variant)) {
    fail(`unknown variant ${transform.variant}`);
  }
  if (clamp(transform.rotation, component.rotation) !== transform.rotation) {
    fail(`rotation ${String(transform.rotation)} out of range`);
  }
  if (clamp(transform.scale, component.scale) !== transform.scale) {
    fail(`scale ${String(transform.scale)} out of range`);
  }
  const local = nothingBuilt();
  yield* component.build(
    local,
    spec,
    transform.variant,
    random,
    turned(light, -transform.rotation),
  ) ?? [];
  if (local.moving.length > 0 && transform.rotation !== 0) {
    fail("turned, but what moves is drawn upright");
  }
  const move = mover(component.origin, transform);
  const to = toWorld(component.origin, transform);
  built.moving.push(
    ...local.moving.map((one) => {
      const [x, y] = to(one.pivot.x, one.pivot.y);
      return { ...one, pivot: { x, y }, scale: one.scale * transform.scale };
    }),
  );
  for (const layer of LAYER_ORDER) {
    if (local[layer].length > 0 && !component.layers.includes(layer)) {
      fail(`drew into ${layer}, which it does not declare`);
    }
    built[layer].push(...(move === undefined ? local[layer] : local[layer].map(move)));
  }
}

/** Maps a local point to the world: about `origin`, scaled, turned, then put at `at`. */
function toWorld(
  origin: Point,
  { at, rotation, scale }: Pick<Transform, "at" | "rotation" | "scale">,
): (x: number, y: number) => readonly [number, number] {
  const a = (rotation * Math.PI) / 180;
  const [cos, sin] = [Math.cos(a) * scale, Math.sin(a) * scale];
  return (x, y) => {
    const [lx, ly] = [x - origin.x, y - origin.y];
    return [at.x + lx * cos - ly * sin, at.y + lx * sin + ly * cos];
  };
}

/** Maps a local paint to the world: about `origin`, scaled, turned, then put at `at`. None when that changes nothing. */
function mover(
  origin: Point,
  { at, rotation, scale }: Transform,
): ((p: Placed) => Placed) | undefined {
  const [dx, dy] = [at.x - origin.x, at.y - origin.y];
  if (rotation === 0 && scale === 1 && dx === 0 && dy === 0) {
    return undefined;
  }
  return mapPlaced(toWorld(origin, { at, rotation, scale }), scale);
}

/**
 * `parts` sheared about their pivot's row (#4931): each point moved
 * along x by `shear` times its height above the pivot, so a stem leans
 * and its foot stays put.
 */
export function sheared(parts: readonly Placed[], shear: number): Placed[] {
  return parts.map(mapPlaced((x, y) => [x - shear * y, y], 1));
}

/** Maps a paint's points through `point`, its strokes widened `widen` times. */
function mapPlaced(
  point: (x: number, y: number) => readonly [number, number],
  widen: number,
): (p: Placed) => Placed {
  const xy = ({ x, y }: Point): Point => {
    const [px, py] = point(x, y);
    return { x: px, y: py };
  };
  const paint = (p: Paint): Paint => {
    const path = mapPath(p.path, point);
    switch (p.kind) {
      case "fill":
        return { ...p, path };
      case "stroke":
        return { ...p, path, width: p.width * widen };
      case "gradient":
        return { ...p, path, from: xy(p.from), to: xy(p.to) };
      case "clip":
        return { ...p, path, paints: p.paints.map(move) };
    }
  };
  const move = (p: Placed): Placed => placed(paint(p.paint), p.level);
  return move;
}
