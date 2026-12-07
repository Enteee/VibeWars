/**
 * Map 2.0's material library (#4925, #4927): every material a surface is
 * drawn in, and the tones they share. A floor, a wall or a deck names one;
 * a biome lists the ones it is built of (`biomes.ts`). A new material adds
 * a row here, not a renderer.
 *
 * Tones are #4924's study (docs/art/map-2/research.md, "Palette"): the
 * biome's visual-style §1 tones spread into a lit and a dark shade, no hue
 * near friend blue, foe red or nature green.
 */

import type { Material } from "./material.js";

/** Every material Map 2.0 draws. */
export type MaterialId =
  | "jungle-floor"
  | "meadow"
  | "camp-dirt"
  | "limestone-slabs"
  | "terrace-stone"
  | "ruin-stone"
  | "stair-stone"
  | "fieldstone"
  | "log-timber"
  | "shallow-water"
  | "lava-crust"
  | "packed-snow";

/** The tones every material shares: shadow, ink, moss and the biome's plants. */
export const SHARED = {
  shadow: 0x080b10,
  ink: 0x0b0f14,
  moss: 0x5c6a36,
  plant: 0x545a38,
  plantLit: 0x6e7644,
  plantDark: 0x3b4128,
  earth: 0x5a4a30,
  earthLit: 0x6a5a3b,
  earthDark: 0x4a3c27,
  rockTop: 0x737666,
  rockLit: 0xb7b9a4,
  wet: 0x171f1b,
  shallow: 0x2b545e,
  mid: 0x15323a,
  deep: 0x0e2228,
  foam: 0xb9d3d6,
  ripple: 0x78a4ab,
} as const;

/** The study's slab edge (research.md rule 3): lit north-west, shaded south-east. */
const SLAB_EDGE: Material["edge"] = { lit: 0.24, shade: 0.3, width: 1.1, lip: "front" };
/** A soft surface's: barely there, so it reads as ground, not plates. */
const SOFT_EDGE: Material["edge"] = { lit: 0.1, shade: 0.12, width: 0.8, lip: "front" };

/** Dressed stone's wear (research.md element 1): subtle cracks, chips, moss in the seams. */
const STONE_WEAR: Material["wear"] = {
  cracks: 0.35,
  chips: 0.3,
  moss: 0.3,
  warm: 0.12,
  specks: 0.6,
};
/** No cracks or chips: a surface that does not break in pieces. */
const NO_WEAR: Material["wear"] = { cracks: 0, chips: 0, moss: 0, warm: 0, specks: 0.2 };

const MATTE: Material["lighting"] = { sheen: 0.3, rise: 1 };
const STONE_LIGHT: Material["lighting"] = { sheen: 0.55, rise: 1 };

export const MATERIALS: Readonly<Record<MaterialId, Material>> = {
  "jungle-floor": {
    family: "grass",
    pattern: "patches",
    base: 0x232c26,
    secondary: [0x232c26, 0x283126, 0x1f2822],
    highlight: 0x2c3529,
    shadow: 0x1b231f,
    seam: 0x1b231f,
    face: 0x1b231f,
    roughness: 0.05,
    edge: SOFT_EDGE,
    wear: NO_WEAR,
    detailScale: 1,
    lighting: MATTE,
  },
  meadow: {
    family: "grass",
    pattern: "patches",
    base: 0x3b3f2a,
    secondary: [0x3b3f2a, 0x41462e, 0x363a27],
    highlight: 0x484d33,
    shadow: 0x2f3322,
    seam: 0x2f3322,
    face: 0x2f3322,
    roughness: 0.06,
    edge: SOFT_EDGE,
    wear: NO_WEAR,
    detailScale: 1.2,
    lighting: MATTE,
  },
  "camp-dirt": {
    family: "dirt",
    pattern: "trodden",
    base: 0x5a4a30,
    secondary: [0x5a4a30, 0x55462e, 0x604f34],
    highlight: 0x6a5a3b,
    shadow: 0x4a3c27,
    seam: 0x3e3322,
    face: 0x4a3c27,
    roughness: 0.06,
    edge: SOFT_EDGE,
    wear: { cracks: 0, chips: 0, moss: 0, warm: 0, specks: 0.5 },
    detailScale: 1,
    lighting: MATTE,
  },
  "limestone-slabs": {
    family: "stone",
    pattern: "slabs",
    base: 0x6d7362,
    secondary: [0x6d7362, 0x767c6a, 0x636857, 0x7c8270],
    highlight: 0xa5a890,
    shadow: 0x4b5044,
    seam: 0x3a3f35,
    face: 0x484a42,
    roughness: 0.08,
    edge: SLAB_EDGE,
    wear: STONE_WEAR,
    detailScale: 1,
    lighting: STONE_LIGHT,
  },
  /**
   * A pyramid's terrace: paler, larger slabs than the floor round it, and
   * a lit lip on its back edges too, so its top reads raised (#4950 review).
   */
  "terrace-stone": {
    family: "stone",
    pattern: "slabs",
    base: 0x858b7a,
    secondary: [0x858b7a, 0x8e9481, 0x7c8274, 0x959a86],
    highlight: 0xb8bba4,
    shadow: 0x50554a,
    seam: 0x40453a,
    face: 0x4c4e45,
    roughness: 0.08,
    edge: { ...SLAB_EDGE, lip: "round" },
    wear: STONE_WEAR,
    detailScale: 1.5,
    lighting: { ...STONE_LIGHT, rise: 2 },
  },
  "ruin-stone": {
    family: "stone",
    pattern: "slabs",
    base: 0x6a6d5c,
    secondary: [0x6a6d5c, 0x727562, 0x616455, 0x77796a],
    highlight: 0xa2a48c,
    shadow: 0x484b40,
    seam: 0x373a31,
    face: 0x45473f,
    roughness: 0.08,
    edge: SLAB_EDGE,
    wear: { ...STONE_WEAR, cracks: 0.45, chips: 0.4 },
    detailScale: 1.25,
    lighting: STONE_LIGHT,
  },
  "stair-stone": {
    family: "stone",
    pattern: "slabs",
    base: 0x767c6a,
    secondary: [0x767c6a, 0x6d7362, 0x7c8270],
    highlight: 0xa5a890,
    shadow: 0x4b5044,
    seam: 0x3a3f35,
    face: 0x484a42,
    roughness: 0.08,
    edge: SLAB_EDGE,
    wear: STONE_WEAR,
    detailScale: 1,
    lighting: STONE_LIGHT,
  },
  fieldstone: {
    family: "stone",
    pattern: "fieldstone",
    base: 0x5a5c52,
    secondary: [0x737666, 0x6b6e5f, 0x7a7c6b, 0x66695a],
    highlight: 0xb7b9a4,
    shadow: 0x33352f,
    seam: 0x2c2e28,
    face: 0x484a42,
    roughness: 0.08,
    edge: SLAB_EDGE,
    wear: STONE_WEAR,
    detailScale: 1,
    lighting: STONE_LIGHT,
  },
  "log-timber": {
    family: "wood",
    pattern: "logs",
    base: 0x5e4a32,
    secondary: [0x5e4a32, 0x665139, 0x56432d],
    highlight: 0x7c6546,
    shadow: 0x3e3020,
    seam: 0x2a2016,
    face: 0x3e3020,
    roughness: 0.06,
    edge: SLAB_EDGE,
    wear: { cracks: 0.2, chips: 0, moss: 0.15, warm: 0, specks: 0.2 },
    detailScale: 1,
    lighting: MATTE,
  },
  "shallow-water": {
    family: "water",
    pattern: "ripples",
    base: SHARED.mid,
    secondary: [SHARED.shallow, SHARED.mid, SHARED.deep],
    highlight: SHARED.ripple,
    shadow: SHARED.deep,
    seam: SHARED.wet,
    face: SHARED.deep,
    roughness: 0.04,
    edge: { lit: 0.3, shade: 0.2, width: 1.4, lip: "round" },
    wear: { cracks: 0, chips: 0, moss: 0, warm: 0, specks: 0.8 },
    detailScale: 1,
    lighting: { sheen: 0.7, rise: 0 },
  },
  /** Cooled crust plates, the heat showing only as a dull seam: danger orange stays the hazard's. */
  "lava-crust": {
    family: "lava",
    pattern: "slabs",
    base: 0x2b2320,
    secondary: [0x2b2320, 0x312824, 0x261f1c, 0x352b26],
    highlight: 0x4a3f3a,
    shadow: 0x1a1513,
    seam: 0x5a2c1c,
    face: 0x1f1917,
    roughness: 0.06,
    edge: { lit: 0.14, shade: 0.3, width: 1.2, lip: "front" },
    wear: { cracks: 0.5, chips: 0.1, moss: 0, warm: 0, specks: 0.15 },
    detailScale: 1.4,
    lighting: { sheen: 0.25, rise: 1 },
  },
  "packed-snow": {
    family: "snow",
    pattern: "patches",
    base: 0x9aa7ae,
    secondary: [0x9aa7ae, 0xa3afb5, 0x929fa6],
    highlight: 0xb4bfc4,
    shadow: 0x84929a,
    seam: 0x84929a,
    face: 0x6f7c84,
    roughness: 0.04,
    edge: SOFT_EDGE,
    wear: NO_WEAR,
    detailScale: 1.3,
    lighting: { sheen: 0.4, rise: 1 },
  },
};
