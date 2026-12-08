/**
 * Where a character's components shade each other (#4914, epic #4910
 * §7.5). Pure: no canvas. A component drawn over another lays a soft
 * shadow on it, offset away from the light (the hood on the torso, an
 * arm on the robe, the body on the cape behind it), and darkens what it
 * covers a little: ambient occlusion where components overlap.
 */
import { pathBounds, translatePath, type Bounds, type PathCommand } from "../vector/path.js";
import type { ShapeGroup } from "./geometry.js";
import { LIGHT, type Light } from "./lighting.js";
import { isSurface } from "./materials/library.js";

/**
 * A flat ink fill over a shape, clipped to it: every caster's path in
 * one fill, so where two casters' shadows meet they do not darken twice.
 */
export interface CastShadow {
  readonly paths: readonly (readonly PathCommand[])[];
  readonly alpha: number;
}

export interface ShapeShadows {
  /** 0..1: how much of the shape lies under components drawn over it. */
  readonly occlusion: number;
  readonly casts: readonly CastShadow[];
}

/**
 * A cast shadow, in bake px (materials.md): flat ink at
 * `alpha`, `offset` away from the light, its edge feathered over
 * `feather`. The spec's ceiling for any one paint is 0.35.
 */
export const CAST = { alpha: 0.22, offset: 1.2, feather: 1 } as const;

/**
 * Px per character unit in the bake the cast's numbers are judged at:
 * `STACK_BAKE_RADIUS` × `STACK_BAKE_SCALE`, 21 px a body radius. A
 * larger bake casts the same shadow, larger.
 */
const BAKE_PX = 21;

/**
 * The paints a cast shadow is laid in: half its alpha each, half the
 * feather nearer and further, so the edge fades over the feather and
 * the middle has the whole alpha. Offsets in character units.
 */
export const CAST_STEPS: readonly { readonly offset: number; readonly alpha: number }[] = [
  { offset: (CAST.offset - CAST.feather / 2) / BAKE_PX, alpha: CAST.alpha / 2 },
  { offset: (CAST.offset + CAST.feather / 2) / BAKE_PX, alpha: CAST.alpha / 2 },
];

function overlap(a: Bounds, b: Bounds): number {
  const w = Math.min(a.maxX, b.maxX) - Math.max(a.minX, b.minX);
  const h = Math.min(a.maxY, b.maxY) - Math.max(a.minY, b.minY);
  return w > 0 && h > 0 ? w * h : 0;
}

function area(b: Bounds): number {
  return Math.max(0, b.maxX - b.minX) * Math.max(0, b.maxY - b.minY);
}

/**
 * Every shape's shadows, by group and shape, in the draw list's order.
 * Only surfaces cast and take them; a group casts on the groups drawn
 * before it, never on its own shapes. A team surface takes none: an ink
 * shadow on it would take the team tone under `TEAM_DARK` (materials.md,
 * "The team slot"). Occlusion is the share of a shape's bounds the
 * casters' bounds cover, summed and at most 1.
 *
 * A first cut, not the spec's rule: the spec casts only from what is
 * later in the layer order *and nearer in depth*; this casts from every
 * later group whatever its depth, and judges overlap by bounds, not by
 * the paths themselves.
 */
export function shadowsOf(groups: readonly ShapeGroup[], light: Light = LIGHT): ShapeShadows[][] {
  const solids = groups.map((g) =>
    g.outlined === false
      ? []
      : g.shapes
          .filter((s) => s.fill !== undefined && isSurface(s.fill.material))
          .map((s) => ({ path: s.path, bounds: pathBounds(s.path) })),
  );
  return groups.map((group, index) =>
    group.shapes.map((shape) => {
      if (
        shape.fill === undefined ||
        !isSurface(shape.fill.material) ||
        shape.fill.tone === "team"
      ) {
        return { occlusion: 0, casts: [] };
      }
      const bounds = pathBounds(shape.path);
      const casters = solids.slice(index + 1).flat();
      const covered = casters.reduce((sum, caster) => sum + overlap(bounds, caster.bounds), 0);
      const casts: CastShadow[] = [];
      for (const step of CAST_STEPS) {
        const dx = -light.x * step.offset;
        const dy = -light.y * step.offset;
        const paths = casters
          .filter(
            (caster) =>
              overlap(bounds, {
                minX: caster.bounds.minX + dx,
                minY: caster.bounds.minY + dy,
                maxX: caster.bounds.maxX + dx,
                maxY: caster.bounds.maxY + dy,
              }) > 0,
          )
          .map((caster) => translatePath(caster.path, dx, dy));
        if (paths.length > 0) {
          casts.push({ paths, alpha: step.alpha });
        }
      }
      const own = area(bounds);
      return { occlusion: own > 0 ? Math.min(1, covered / own) : 0, casts };
    }),
  );
}
