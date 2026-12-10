/**
 * What a Map 2.0 material is (#4927, epic #4915 §8.1): how a surface is
 * built, not only what colour it is. A floor, a wall or a deck names a
 * material; its component draws whatever the material's properties say,
 * so a new material or biome is a row of data, never a code path.
 */

/** The first set of materials (§8.1): what a surface is made of. */
export type MaterialFamily = "stone" | "dirt" | "grass" | "water" | "lava" | "wood" | "snow";

/**
 * How a surface is cut, and so which drawer lays it: slabs in running
 * bond, irregular polygonal plates (ice floes, a crust) with no rows or
 * courses, fieldstone courses, logs side by side, low-contrast patches,
 * trodden dirt, or water's depth bands and ripples.
 */
export type SurfacePattern =
  "slabs" | "plates" | "fieldstone" | "logs" | "patches" | "trodden" | "ripples";

/** A material, its tones 0xRRGGBB and its shares 0..1. */
export interface Material {
  readonly family: MaterialFamily;
  readonly pattern: SurfacePattern;
  /** Its body. */
  readonly base: number;
  /** The shades its slabs, stones and logs are dealt in. */
  readonly secondary: readonly number[];
  /** Its sunward edges and lighter patches. */
  readonly highlight: number;
  /** Its shaded edges, darker patches and faces' feet. */
  readonly shadow: number;
  /** Outline treatment: the seam between its pieces, and the bed under them. */
  readonly seam: number;
  /** A raised plane's side: a wall's or a deck's face. */
  readonly face: number;
  /**
   * Roughness-like variation: how far a piece's mottles move from its
   * tone, lighter and darker.
   */
  readonly roughness: number;
  /**
   * Edge treatment: a piece's north-west edge lit and south-east edge
   * shaded by these shares, `width` units wide; `lip` lights a raised
   * plane's top along its front edges only, or along its back edges too.
   */
  readonly edge: {
    readonly lit: number;
    readonly shade: number;
    readonly width: number;
    readonly lip: "front" | "round";
  };
  /**
   * Crack and wear frequency: the share of pieces with a crack, a chipped
   * corner, moss in a seam, or a warm cast; `specks`, small highlights per
   * 500 square units at the detail scale.
   */
  readonly wear: {
    readonly cracks: number;
    readonly chips: number;
    readonly moss: number;
    readonly warm: number;
    readonly specks: number;
  };
  /** Detail scale: its pieces' size against the study's, 1 for a floor's. */
  readonly detailScale: number;
  /**
   * Lighting response: `sheen` lightens its small highlights, `rise` its
   * top per level it stands up (1 is the study's).
   */
  readonly lighting: { readonly sheen: number; readonly rise: number };
}
