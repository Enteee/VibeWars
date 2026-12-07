/**
 * Map 2.0's material library (#4925): what a surface is made of, and the
 * tones it is drawn in. A floor, a wall or a deck names a material; its
 * component draws whatever the material's tones say. A new biome adds
 * rows here, not a renderer.
 *
 * Tones are #4924's study (docs/art/map-2/research.md, "Palette"): the
 * biome's visual-style §1 tones spread into a lit and a dark shade, no hue
 * near friend blue, foe red or nature green.
 */

import type { Biome, Deck, MapData, Transition } from "@vibewars/game-maps/schema";

/** A paved surface's look. */
type PavingLook = NonNullable<MapData["paving"]>[number]["look"];

/** Every material Map 2.0 draws. */
export type MaterialId =
  | "jungle-floor"
  | "camp-dirt"
  | "limestone-slabs"
  | "terrace-stone"
  | "ruin-stone"
  | "log-timber"
  | "fieldstone"
  | "stair-stone";

/** How a material's components draw. */
export type MaterialKind = "ground" | "dirt" | "slabs" | "fieldstone" | "timber";

/** A material's tones, 0xRRGGBB. */
export interface Material {
  readonly kind: MaterialKind;
  /** Its body. */
  readonly base: number;
  /** Its sunward edges and lighter patches. */
  readonly lit: number;
  /** Its shaded edges, darker patches and faces' feet. */
  readonly dark: number;
  /** Slabs and stones: the shades they are dealt in, and the bed between them. */
  readonly shades: readonly number[];
  readonly bed: number;
  /** A raised plane's side: a wall's or a deck's face. */
  readonly face: number;
}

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

export const MATERIALS: Readonly<Record<MaterialId, Material>> = {
  "jungle-floor": {
    kind: "ground",
    base: 0x232c26,
    lit: 0x2c3529,
    dark: 0x1b231f,
    shades: [0x232c26, 0x283126, 0x1f2822],
    bed: 0x1b231f,
    face: 0x1b231f,
  },
  "camp-dirt": {
    kind: "dirt",
    base: 0x5a4a30,
    lit: 0x6a5a3b,
    dark: 0x4a3c27,
    shades: [0x5a4a30, 0x55462e, 0x604f34],
    bed: 0x3e3322,
    face: 0x4a3c27,
  },
  "limestone-slabs": {
    kind: "slabs",
    base: 0x6d7362,
    lit: 0xa5a890,
    dark: 0x4b5044,
    shades: [0x6d7362, 0x767c6a, 0x636857, 0x7c8270],
    bed: 0x3a3f35,
    face: 0x484a42,
  },
  "terrace-stone": {
    kind: "slabs",
    base: 0x7a8070,
    lit: 0xb0b39c,
    dark: 0x50554a,
    shades: [0x7a8070, 0x838978, 0x71766a, 0x8a8f7c],
    bed: 0x40453a,
    face: 0x4c4e45,
  },
  "ruin-stone": {
    kind: "slabs",
    base: 0x6a6d5c,
    lit: 0xa2a48c,
    dark: 0x484b40,
    shades: [0x6a6d5c, 0x727562, 0x616455, 0x77796a],
    bed: 0x373a31,
    face: 0x45473f,
  },
  "log-timber": {
    kind: "timber",
    base: 0x5e4a32,
    lit: 0x7c6546,
    dark: 0x3e3020,
    shades: [0x5e4a32, 0x665139, 0x56432d],
    bed: 0x2a2016,
    face: 0x3e3020,
  },
  fieldstone: {
    kind: "fieldstone",
    base: 0x5a5c52,
    lit: 0xb7b9a4,
    dark: 0x33352f,
    shades: [0x737666, 0x6b6e5f, 0x7a7c6b, 0x66695a],
    bed: 0x2c2e28,
    face: 0x484a42,
  },
  "stair-stone": {
    kind: "slabs",
    base: 0x767c6a,
    lit: 0xa5a890,
    dark: 0x4b5044,
    shades: [0x767c6a, 0x6d7362, 0x7c8270],
    bed: 0x3a3f35,
    face: 0x484a42,
  },
};

/** The biomes Map 2.0 has materials for: its proof of concept's (#4925). */
const GROUND: Partial<Record<Biome, MaterialId>> = { jungle: "jungle-floor" };
const WALL: Partial<Record<Biome, MaterialId>> = { jungle: "fieldstone" };

const PAVING: Partial<Record<PavingLook, MaterialId>> = {
  dirt: "camp-dirt",
  flagstones: "limestone-slabs",
};

const DECK: Partial<Record<Deck["look"], MaterialId>> = {
  terrace: "terrace-stone",
  ruin: "ruin-stone",
  "bridge-log": "log-timber",
};

const STAIR: Partial<Record<Transition["look"], MaterialId>> = { stairs: "stair-stone" };

/** Thrown for a look Map 2.0 has no material for yet: never guessed (#4925). */
function unknown(what: string, value: string): never {
  throw new Error(`env2 has no material for ${what} "${value}" yet`);
}

export function groundMaterial(biome: Biome): MaterialId {
  return GROUND[biome] ?? unknown("biome", biome);
}

export function wallMaterial(biome: Biome): MaterialId {
  return WALL[biome] ?? unknown("biome", biome);
}

export function pavingMaterial(look: PavingLook): MaterialId {
  return PAVING[look] ?? unknown("paving", look);
}

export function deckMaterial(look: Deck["look"]): MaterialId {
  return DECK[look] ?? unknown("deck", look);
}

export function stairMaterial(look: Transition["look"]): MaterialId {
  return STAIR[look] ?? unknown("transition", look);
}
