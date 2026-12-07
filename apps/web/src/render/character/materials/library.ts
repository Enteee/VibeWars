import type { MaterialKind } from "../geometry.js";

/**
 * How each material takes the light (#4914, epic #4910 Stage 4). Pure
 * numbers: `../lighting.ts` turns them, with a shape's normal and
 * occlusion, into a gradient's stops. Lightness is a multiplier of the
 * tone's, as `tint` reads it: below 1 towards black, above towards white.
 * The values are `docs/art/character-2/materials.md`'s.
 */
export interface MaterialShading {
  /** Lightness at the lit contour, and at the shadow contour. */
  readonly lit: number;
  readonly dark: number;
  /**
   * A specular band across the run: where it peaks (0 the lit contour,
   * 1 the shadow contour), its full width, and the lightness it adds.
   */
  readonly highlight: {
    readonly at: number;
    readonly width: number;
    readonly gain: number;
  } | null;
  /** The opacity of a `light` stroke inside the lit outer contour, 0 for none. */
  readonly rim: number;
  /** 0..1: how much of the shading the surface ignores, its own light. */
  readonly emissive: number;
}

const band = (at: number, width: number, gain: number): MaterialShading["highlight"] => ({
  at,
  width,
  gain,
});

export const MATERIALS: Readonly<Record<MaterialKind, MaterialShading>> = {
  cloth: { lit: 1.14, dark: 0.78, highlight: null, rim: 0.1, emissive: 0 },
  leather: { lit: 1.12, dark: 0.7, highlight: band(0.2, 0.18, 0.12), rim: 0.1, emissive: 0 },
  metal: { lit: 1.4, dark: 0.55, highlight: band(0.22, 0.16, 0.5), rim: 0.3, emissive: 0 },
  skin: { lit: 1.1, dark: 0.84, highlight: band(0.32, 0.3, 0.06), rim: 0.04, emissive: 0 },
  wood: { lit: 1.1, dark: 0.72, highlight: null, rim: 0.08, emissive: 0 },
  flat: { lit: 1, dark: 1, highlight: null, rim: 0, emissive: 0 },
  gold: { lit: 1.35, dark: 0.62, highlight: band(0.26, 0.2, 0.45), rim: 0.35, emissive: 0 },
  bone: { lit: 1.12, dark: 0.72, highlight: band(0.3, 0.26, 0.18), rim: 0.2, emissive: 0 },
  magic: { lit: 1.2, dark: 0.9, highlight: band(0.5, 0.5, 0.25), rim: 0.4, emissive: 0.7 },
};

/**
 * A surface of the figure's body or gear: outlined, seamed, casting and
 * taking shadow. Folds and highlights (`flat`) and light (`magic`) are not.
 */
export function isSurface(kind: MaterialKind): boolean {
  return kind !== "flat" && kind !== "magic";
}

/**
 * A material that glows at `emissive` instead of its own (the magic's
 * breath, `pocEmissive`); one that does not glow is unchanged.
 */
export function glowing(material: MaterialShading, emissive: number | null): MaterialShading {
  return material.emissive === 0 || emissive === null ? material : { ...material, emissive };
}
