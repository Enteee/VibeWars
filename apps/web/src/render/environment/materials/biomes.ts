/**
 * Map 2.0's biomes as combinations (#4927, epic #4915 §7): each biome is
 * the materials it is built of, the palette its legacy art is tinted
 * from, and the legacy floor tile's bake, never a renderer of its own.
 * An Ascent act lays its own materials over its biome's. Adding a biome
 * adds a row here, not a code path.
 *
 * The concept's examples map onto ours: gothic fortress is the hall,
 * volcanic is volcanic, overgrown temple is the jungle, frozen fortress
 * is the snow.
 */

import type {
  AscentAct,
  Biome,
  DeckLook,
  PavingLook,
  TransitionLook,
} from "@vibewars/game-maps/schema";

import { BIOME_TONES, type BiomeTones } from "../../arena-palette.js";
import type { Grime, MaterialShape, Pattern, Slot } from "../../texture-pack/materials.js";
import type { MaterialId } from "./library.js";

/** One biome: what it is built of, tinted in, and baked as. */
export interface BiomeDefinition {
  /** Its floor between everything else. */
  readonly ground: MaterialId;
  /** Its ruined walls. */
  readonly wall: MaterialId;
  /** The materials of its pavings, decks and stairs, by look; a look not listed has none yet. */
  readonly paving: Partial<Record<PavingLook, MaterialId>>;
  readonly deck: Partial<Record<DeckLook, MaterialId>>;
  readonly stair: Partial<Record<TransitionLook, MaterialId>>;
  /** Its palette: the base tones the legacy renderer tints its art from. */
  readonly palette: BiomeTones;
  /** The legacy floor tile's study label and slots (#4309), which `bakeTile` bakes. */
  readonly bake: { readonly label: string } & Record<Slot, MaterialShape>;
}

/** What an Ascent act lays over its biome's materials (#3618). */
export interface ActDefinition {
  readonly ground: MaterialId;
  readonly wall: MaterialId;
}

function J<K extends Pattern["kind"]>(
  kind: K,
  o: Omit<Extract<Pattern, { kind: K }>, "kind">,
): Extract<Pattern, { kind: K }> {
  return { kind, ...o } as Extract<Pattern, { kind: K }>;
}

const OCT = (amount: number, f: readonly number[] = [3, 6, 12, 24]): Grime => ({
  amount,
  octaves: f.map((freq, i) => ({ freq, amp: 1 / 2 ** i })),
});

/**
 * Per biome: floor, top (wall top), face (wall face). `scale` is the world
 * units one 128 px tile covers; the floor's is the biggest, a wall's smallest.
 */
const BAKE: Record<Biome, BiomeDefinition["bake"]> = {
  hall: {
    label: "flagstone hall",
    floor: {
      pattern: J("voronoi", { n: 4, jitter: 0.38 }),
      tone: 0.55,
      mortar: 1.6,
      bevelWidth: 3,
      bevel: 0.35,
      grime: OCT(0.8),
      cracks: 0.35,
      scale: 384,
    },
    top: {
      pattern: J("course", { rows: 4, cols: 3, stagger: true }),
      tone: 0.5,
      mortar: 1.5,
      bevelWidth: 3,
      bevel: 0.3,
      grime: OCT(0.6),
      cracks: 0.2,
      scale: 256,
    },
    face: {
      pattern: J("course", { rows: 8, cols: 4, stagger: true }),
      tone: 0.5,
      mortar: 1.2,
      bevelWidth: 2,
      bevel: 0.3,
      grime: OCT(0.9),
      cracks: 0.25,
      scale: 256,
    },
  },
  heights: {
    label: "cut slab, weathered",
    floor: {
      pattern: J("voronoi", { n: 3, jitter: 0.22 }),
      tone: 0.6,
      mortar: 1.8,
      bevelWidth: 4,
      bevel: 0.4,
      grime: OCT(1.0),
      cracks: 0.5,
      scale: 448,
    },
    top: {
      pattern: J("course", { rows: 3, cols: 2, stagger: true }),
      tone: 0.6,
      mortar: 1.6,
      bevelWidth: 3,
      bevel: 0.35,
      grime: OCT(0.9),
      cracks: 0.4,
      scale: 320,
    },
    face: {
      pattern: J("course", { rows: 6, cols: 3, stagger: true }),
      tone: 0.55,
      mortar: 1.3,
      bevelWidth: 2,
      bevel: 0.3,
      grime: OCT(1.1),
      cracks: 0.4,
      scale: 320,
    },
  },
  wilds: {
    label: "mossy earth and stone",
    floor: {
      pattern: J("none", {}),
      tone: 0,
      mortar: 0,
      bevelWidth: 1,
      bevel: 0,
      grime: OCT(1.5, [2, 4, 8, 16, 32]),
      moss: 0.45,
      cracks: 0,
      scale: 384,
      pebbles: true,
    },
    top: {
      pattern: J("voronoi", { n: 5, jitter: 0.6 }),
      tone: 0.7,
      mortar: 1.6,
      bevelWidth: 3,
      bevel: 0.35,
      grime: OCT(1.0),
      moss: 0.55,
      scale: 256,
    },
    face: {
      pattern: J("voronoi", { n: 4, jitter: 0.5 }),
      tone: 0.6,
      mortar: 1.4,
      bevelWidth: 3,
      bevel: 0.35,
      grime: OCT(1.1),
      moss: 0.4,
      scale: 256,
    },
  },
  desert: {
    label: "sand and sandstone",
    floor: {
      pattern: J("none", {}),
      tone: 0,
      mortar: 0,
      bevelWidth: 1,
      bevel: 0,
      grime: OCT(0.9, [2, 4, 8, 16]),
      ripple: { waves: 5, amp: 0.05 },
      cracks: 0.35,
      pebbles: true,
      scale: 448,
    },
    top: {
      pattern: J("course", { rows: 4, cols: 3, stagger: true }),
      tone: 0.45,
      mortar: 1.5,
      bevelWidth: 3,
      bevel: 0.3,
      grime: OCT(0.8),
      cracks: 0.3,
      scale: 256,
    },
    face: {
      pattern: J("course", { rows: 8, cols: 4, stagger: true }),
      tone: 0.5,
      mortar: 1.2,
      bevelWidth: 2,
      bevel: 0.25,
      grime: OCT(1.0),
      cracks: 0.35,
      scale: 256,
    },
  },
  volcanic: {
    label: "basalt crust",
    floor: {
      pattern: J("voronoi", { n: 6, jitter: 0.2, hex: true }),
      tone: 0.5,
      mortar: 1.5,
      bevelWidth: 3,
      bevel: 0.4,
      grime: OCT(0.9),
      cracks: 0.5,
      scale: 384,
    },
    top: {
      pattern: J("voronoi", { n: 4, jitter: 0.2, hex: true }),
      tone: 0.5,
      mortar: 1.5,
      bevelWidth: 3,
      bevel: 0.45,
      grime: OCT(0.8),
      scale: 256,
    },
    face: {
      pattern: J("voronoi", { n: 4, jitter: 0.25, hex: true }),
      tone: 0.55,
      mortar: 1.4,
      bevelWidth: 3,
      bevel: 0.45,
      grime: OCT(1.0),
      cracks: 0.3,
      scale: 256,
    },
  },
  snow: {
    label: "river ice and packed snow",
    floor: {
      lift: 0.42,
      pattern: J("voronoi", { n: 3, jitter: 0.7 }),
      tone: 0.35,
      mortar: 0.9,
      bevelWidth: 2,
      bevel: 0.15,
      grime: OCT(0.7, [2, 4, 8, 16]),
      cracks: 0.6,
      scale: 448,
    },
    top: {
      pattern: J("course", { rows: 3, cols: 2, stagger: true }),
      tone: 0.3,
      mortar: 1.4,
      bevelWidth: 4,
      bevel: 0.3,
      grime: OCT(0.6),
      scale: 256,
    },
    face: {
      pattern: J("course", { rows: 6, cols: 3, stagger: true }),
      tone: 0.3,
      mortar: 1.2,
      bevelWidth: 3,
      bevel: 0.3,
      grime: OCT(0.8),
      cracks: 0.3,
      scale: 256,
    },
  },
  marsh: {
    label: "wet silt and old stone",
    floor: {
      pattern: J("none", {}),
      tone: 0,
      mortar: 0,
      bevelWidth: 1,
      bevel: 0,
      grime: OCT(1.4, [2, 4, 8, 16, 32]),
      moss: 0.25,
      scale: 384,
      pebbles: true,
    },
    top: {
      pattern: J("voronoi", { n: 4, jitter: 0.45 }),
      tone: 0.6,
      mortar: 1.6,
      bevelWidth: 3,
      bevel: 0.3,
      grime: OCT(1.0),
      moss: 0.35,
      scale: 256,
    },
    face: {
      pattern: J("course", { rows: 6, cols: 3, stagger: true }),
      tone: 0.55,
      mortar: 1.3,
      bevelWidth: 2,
      bevel: 0.3,
      grime: OCT(1.2),
      moss: 0.3,
      scale: 256,
    },
  },
  jungle: {
    label: "moss-flag temple floor",
    floor: {
      pattern: J("voronoi", { n: 4, jitter: 0.4 }),
      tone: 0.5,
      mortar: 1.8,
      bevelWidth: 3,
      bevel: 0.3,
      grime: OCT(1.0),
      moss: 0.6,
      cracks: 0.4,
      scale: 384,
    },
    top: {
      pattern: J("course", { rows: 4, cols: 3, stagger: true }),
      tone: 0.5,
      mortar: 1.5,
      bevelWidth: 3,
      bevel: 0.3,
      grime: OCT(0.9),
      moss: 0.5,
      cracks: 0.3,
      scale: 256,
    },
    face: {
      pattern: J("course", { rows: 8, cols: 4, stagger: true }),
      tone: 0.5,
      mortar: 1.3,
      bevelWidth: 2,
      bevel: 0.3,
      grime: OCT(1.1),
      moss: 0.5,
      scale: 256,
    },
  },
  coast: {
    label: "wet sand and sea rock",
    floor: {
      lift: 0.62,
      pattern: J("none", {}),
      tone: 0,
      mortar: 0,
      bevelWidth: 1,
      bevel: 0,
      grime: OCT(0.9, [2, 4, 8, 16]),
      ripple: { waves: 7, amp: 0.045 },
      scale: 448,
      pebbles: true,
    },
    top: {
      pattern: J("voronoi", { n: 5, jitter: 0.6 }),
      tone: 0.6,
      mortar: 1.6,
      bevelWidth: 3,
      bevel: 0.35,
      grime: OCT(0.8),
      scale: 256,
    },
    face: {
      pattern: J("voronoi", { n: 4, jitter: 0.5 }),
      tone: 0.6,
      mortar: 1.4,
      bevelWidth: 3,
      bevel: 0.35,
      grime: OCT(1.0),
      cracks: 0.3,
      scale: 256,
    },
  },
  cavern: {
    label: "cold slate",
    floor: {
      pattern: J("voronoi", { n: 4, jitter: 0.5 }),
      tone: 0.5,
      mortar: 1.5,
      bevelWidth: 3,
      bevel: 0.35,
      grime: OCT(1.1),
      cracks: 0.45,
      scale: 384,
    },
    top: {
      pattern: J("course", { rows: 3, cols: 2, stagger: true }),
      tone: 0.5,
      mortar: 1.5,
      bevelWidth: 3,
      bevel: 0.3,
      grime: OCT(1.0),
      cracks: 0.35,
      scale: 256,
    },
    face: {
      pattern: J("voronoi", { n: 3, jitter: 0.4 }),
      tone: 0.6,
      mortar: 1.3,
      bevelWidth: 3,
      bevel: 0.4,
      grime: OCT(1.2),
      cracks: 0.4,
      scale: 256,
    },
  },
};

const PAVING: BiomeDefinition["paving"] = {
  dirt: "camp-dirt",
  flagstones: "limestone-slabs",
  lava: "lava-crust",
};

const DECK: BiomeDefinition["deck"] = {
  terrace: "terrace-stone",
  ruin: "ruin-stone",
  "bridge-log": "log-timber",
};

const STAIR: BiomeDefinition["stair"] = { stairs: "stair-stone" };

/** `biome`'s row: its ground and walls, the shared looks, its palette and bake. */
const biome = (
  id: Biome,
  materials: Pick<BiomeDefinition, "ground" | "wall"> & Partial<BiomeDefinition>,
): BiomeDefinition => ({
  paving: PAVING,
  deck: DECK,
  stair: STAIR,
  palette: BIOME_TONES[id],
  bake: BAKE[id],
  ...materials,
});

export const BIOME_DEFINITIONS: Readonly<Record<Biome, BiomeDefinition>> = {
  hall: biome("hall", { ground: "limestone-slabs", wall: "fieldstone" }),
  heights: biome("heights", { ground: "limestone-slabs", wall: "fieldstone" }),
  wilds: biome("wilds", { ground: "meadow", wall: "fieldstone" }),
  desert: biome("desert", { ground: "camp-dirt", wall: "fieldstone" }),
  volcanic: biome("volcanic", { ground: "lava-crust", wall: "fieldstone" }),
  snow: biome("snow", { ground: "packed-snow", wall: "fieldstone" }),
  marsh: biome("marsh", { ground: "meadow", wall: "fieldstone" }),
  jungle: biome("jungle", { ground: "jungle-floor", wall: "fieldstone" }),
  coast: biome("coast", { ground: "meadow", wall: "fieldstone" }),
  cavern: biome("cavern", { ground: "camp-dirt", wall: "fieldstone" }),
};

export const ACT_DEFINITIONS: Readonly<Record<AscentAct, ActDefinition>> = {
  volcanic: { ground: "lava-crust", wall: "fieldstone" },
  underworld: { ground: "camp-dirt", wall: "fieldstone" },
  heavenly: { ground: "limestone-slabs", wall: "fieldstone" },
};

/** Thrown for a look Map 2.0 has no material for yet: never guessed (#4925). */
function unknown(what: string, value: string): never {
  throw new Error(`env2 has no material for ${what} "${value}" yet`);
}

/** A map's biome, and the Ascent act laid over it. */
interface Look {
  readonly biome: Biome;
  readonly ascentAct: AscentAct | null;
}

export function groundMaterial({ biome, ascentAct }: Look): MaterialId {
  return ascentAct === null ? BIOME_DEFINITIONS[biome].ground : ACT_DEFINITIONS[ascentAct].ground;
}

export function wallMaterial({ biome, ascentAct }: Look): MaterialId {
  return ascentAct === null ? BIOME_DEFINITIONS[biome].wall : ACT_DEFINITIONS[ascentAct].wall;
}

export function pavingMaterial({ biome }: Look, look: PavingLook): MaterialId {
  return BIOME_DEFINITIONS[biome].paving[look] ?? unknown("paving", look);
}

export function deckMaterial({ biome }: Look, look: DeckLook): MaterialId {
  return BIOME_DEFINITIONS[biome].deck[look] ?? unknown("deck", look);
}

export function stairMaterial({ biome }: Look, look: TransitionLook): MaterialId {
  return BIOME_DEFINITIONS[biome].stair[look] ?? unknown("transition", look);
}
