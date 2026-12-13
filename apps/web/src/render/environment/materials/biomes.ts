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
import { MATERIALS, type MaterialId } from "./library.js";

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
  /** Every deck its biome builds in stone; timber and snow decks stay the biome's. */
  readonly deck: MaterialId;
  /** A stone deck look the act lays in its own cut, over `deck` (#5129). */
  readonly decks?: Partial<Record<DeckLook, MaterialId>>;
  /** A paving the act lays in its own tone; the rest stay the biome's (#5104). */
  readonly paving?: Partial<Record<PavingLook, MaterialId>>;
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
      // Fine grain at 32 and 64 as strong as the swells at 2, and a few dry
      // fissures, so a gap in the cover reads as earth, not a smudge (#4849).
      // Grain darkens on the whole, so the palette is lifted back.
      grime: {
        amount: 0.9,
        octaves: [
          { freq: 2, amp: 1 },
          { freq: 4, amp: 0.5 },
          { freq: 8, amp: 0.4 },
          { freq: 16, amp: 0.6 },
          { freq: 32, amp: 1 },
          { freq: 64, amp: 1 },
        ],
      },
      lift: 1.06,
      moss: 0.45,
      cracks: 0.2,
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

/** A biome's timber and dressed stone, laid under every look that is built of them. A ladder is the biome's plank timber, and every roof is slate (#5095); lifts have no material yet. */
const looks = (
  stone: MaterialId,
  timber: { readonly plank: MaterialId; readonly log: MaterialId },
  over: Partial<Pick<BiomeDefinition, "paving" | "deck" | "stair">> = {},
): Pick<BiomeDefinition, "paving" | "deck" | "stair"> => ({
  paving: { flagstones: stone, lava: "lava-crust", cobbles: "cobblestone", ...over.paving },
  deck: {
    platform: stone,
    tower: stone,
    "wall-walk": stone,
    terrace: stone,
    "bridge-stone": stone,
    ledge: stone,
    ruin: stone,
    arch: stone,
    plinth: stone,
    gallery: stone,
    "bridge-plank": timber.plank,
    pier: timber.plank,
    "bridge-log": timber.log,
    drift: "packed-snow",
    rooftop: "roof-slate",
    "gatehouse-roof": "roof-slate",
    ...over.deck,
  },
  stair: {
    stairs: stone,
    "stairs-landing": stone,
    "rough-steps": stone,
    ramp: stone,
    ladder: timber.plank,
    ...over.stair,
  },
});

const OAK = { plank: "oak-plank", log: "oak-log" } as const;
/** Blackwater Ford's (#5120): the hall's oak black with bog water. */
const BOG = { plank: "bog-plank", log: "bog-log" } as const;

/** `biome`'s row: its ground and walls, its looks, its palette and bake. */
const biome = (
  id: Biome,
  materials: Pick<BiomeDefinition, "ground" | "wall" | "paving" | "deck" | "stair">,
): BiomeDefinition => ({
  palette: BIOME_TONES[id],
  bake: BAKE[id],
  ...materials,
});

/**
 * Each biome as a combination (#4927, docs/art/map-2/materials.md): its
 * ground and walls, and what its decks, stairs and pavings are built of.
 * Jungle is the proof of concept's (#4925) and keeps its hand-tuned rows.
 */
export const BIOME_DEFINITIONS: Readonly<Record<Biome, BiomeDefinition>> = {
  /**
   * Gothic fortress: cold flagstones, dressed ashlar, pale deck stone, moss
   * in the seams. A paved court is the same dark flags as the floor (#5095):
   * in deck stone, Sunken Bastion's courtyard glared near-white under its
   * torches, and the pale stone is what marks a walk as raised.
   */
  hall: biome("hall", {
    ground: "hall-flagstone",
    wall: "hall-ashlar",
    ...looks("hall-deck-stone", OAK, {
      paving: { dirt: "hall-earth", flagstones: "hall-flagstone" },
    }),
  }),
  /** The heights (#5158): weathered slab, the hall's walls and decks, gravel camps, and a tower's base paved in the hall's flags. */
  heights: biome("heights", {
    ground: "weathered-slab",
    wall: "hall-ashlar",
    ...looks("hall-deck-stone", OAK, { paving: { dirt: "gravel", flagstones: "hall-flagstone" } }),
  }),
  /** A wood: moss on dark earth, fieldstone walls, the hall's decks built among the trees. */
  wilds: biome("wilds", {
    ground: "meadow",
    wall: "mossy-wall-stone",
    ...looks("hall-deck-stone", OAK, {
      paving: { dirt: "hall-earth", flagstones: "hall-flagstone" },
    }),
  }),
  /** Sand and sandstone, desaturated so danger orange and yellow stay the loudest warm things. */
  desert: biome("desert", {
    ground: "desert-sand",
    wall: "sandstone-ashlar",
    ...looks("sandstone-deck", OAK, {
      paving: { dirt: "desert-earth", flagstones: "sandstone-ashlar" },
      // Flat roofs of the town's own stone (#5140): slate is a wet-country
      // roof, navy with moss in its courses, and on a sandstone town it
      // reads as another map's building.
      deck: { rooftop: "sandstone-deck" },
    }),
  }),
  /** Volcanic: basalt crust, charred timber, cinder paths; the lava on it is the only hot thing. */
  volcanic: biome("volcanic", {
    ground: "lava-crust",
    wall: "basalt-wall",
    ...looks(
      "basalt-deck",
      { plank: "charred-plank", log: "charred-log" },
      {
        paving: { dirt: "cinder-earth", flagstones: "basalt-crust" },
        deck: { ruin: "basalt-ruin" },
      },
    ),
  }),
  /**
   * Frozen fortress: river ice between snow banks, frost-split granite, slush where it is trodden.
   * Its ground-like decks are banks of snow; only what is built is stone (#5052).
   */
  snow: biome("snow", {
    ground: "river-ice",
    wall: "frost-granite",
    ...looks(
      "frosted-deck-stone",
      { plank: "frost-plank", log: "frost-log" },
      {
        paving: { dirt: "slush" },
        deck: { platform: "packed-snow", terrace: "packed-snow", ledge: "packed-snow" },
      },
    ),
  }),
  /** A dark ford: wet silt, old bog stone, the hall's decks on piles. */
  marsh: biome("marsh", {
    ground: "marsh-silt",
    wall: "bog-stone",
    ...looks("hall-deck-stone", BOG, { paving: { dirt: "silt-earth" } }),
  }),
  /** Overgrown temple, the proof of concept (#4925): its rows are judged on Jungle Ruins' shots. */
  jungle: biome("jungle", {
    ground: "jungle-floor",
    wall: "fieldstone",
    ...looks(
      "terrace-stone",
      { plank: "oak-plank", log: "log-timber" },
      {
        paving: { dirt: "camp-dirt", flagstones: "limestone-slabs" },
        deck: { ruin: "ruin-stone" },
        stair: {
          stairs: "stair-stone",
          "stairs-landing": "stair-stone",
          "rough-steps": "stair-stone",
        },
      },
    ),
  }),
  /** An island: wet sand, grey sea rock, shell-lime decks and driftwood piers. */
  coast: biome("coast", {
    ground: "wet-sand",
    wall: "sea-rock",
    ...looks(
      "shell-lime",
      { plank: "driftwood", log: "driftwood-log" },
      { paving: { dirt: "coast-earth" } },
    ),
  }),
  /** A cavern: cold slate, damp timber, silt paths; its violet is a light, never a surface. */
  cavern: biome("cavern", {
    ground: "slate-floor",
    wall: "slate-wall",
    ...looks(
      "slate-deck",
      { plank: "cave-plank", log: "cave-log" },
      { paving: { dirt: "cave-silt" } },
    ),
  }),
};

/** The Heroes' Ascent's acts (visual-style §1b): each lays its ground and rock over the biome's; its accent is a light, never a surface. */
export const ACT_DEFINITIONS: Readonly<Record<AscentAct, ActDefinition>> = {
  volcanic: {
    ground: "act-basalt-floor",
    wall: "basalt-wall",
    deck: "act-basalt-deck",
    paving: { flagstones: "basalt-crust", dirt: "cinder-earth" },
  },
  underworld: {
    ground: "underworld-slate",
    wall: "underworld-wall",
    deck: "underworld-deck",
    decks: { ruin: "underworld-cairn" },
    paving: {
      dirt: "underworld-earth",
      flagstones: "underworld-flags",
      cobbles: "underworld-cobbles",
    },
  },
  heavenly: {
    ground: "heavenly-marble",
    wall: "heavenly-wall",
    deck: "heavenly-deck",
    paving: { dirt: "heavenly-earth" },
  },
};
/** A look Map 2.0 has no material for yet: never guessed (#4925). */
export class NoMaterialYet extends Error {}

function unknown(what: string, value: string): never {
  throw new NoMaterialYet(`env2 has no material for ${what} "${value}" yet`);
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

/** An act's own paving first; else the biome's, a stone one laid in the act's deck as its decks are (#5120). */
export function pavingMaterial({ biome, ascentAct }: Look, look: PavingLook): MaterialId {
  if (ascentAct === null) return BIOME_DEFINITIONS[biome].paving[look] ?? unknown("paving", look);
  const act = ACT_DEFINITIONS[ascentAct];
  const own = act.paving?.[look];
  if (own !== undefined) return own;
  const id = BIOME_DEFINITIONS[biome].paving[look] ?? unknown("paving", look);
  return MATERIALS[id].family === "stone" ? act.deck : id;
}

/** A stone deck is laid in the act's deck stone; wood is not, and nor is a roof, which is slate under every act (#5095, #5200). */
export function deckMaterial({ biome, ascentAct }: Look, look: DeckLook): MaterialId {
  const id = BIOME_DEFINITIONS[biome].deck[look] ?? unknown("deck", look);
  if (ascentAct === null || MATERIALS[id].family !== "stone" || id === "roof-slate") return id;
  const act = ACT_DEFINITIONS[ascentAct];
  return act.decks?.[look] ?? act.deck;
}

export function stairMaterial({ biome, ascentAct }: Look, look: TransitionLook): MaterialId {
  const id = BIOME_DEFINITIONS[biome].stair[look] ?? unknown("transition", look);
  return ascentAct !== null && MATERIALS[id].family === "stone"
    ? ACT_DEFINITIONS[ascentAct].deck
    : id;
}
