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

import { ACT_DECK_STONE, ACT_TONES, BIOME_TONES, SLUSH, WATER_LOOK } from "../../arena-palette.js";
import type { Material } from "./material.js";
import { darker, lighter, mixTone } from "./tones.js";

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
  | "packed-snow"
  // Stone (#4927): each biome's floors, walls and deck stone, and the three Ascent acts'.
  | "hall-flagstone"
  | "cobblestone"
  | "roof-slate"
  | "hall-ashlar"
  | "hall-deck-stone"
  | "weathered-slab"
  | "mossy-wall-stone"
  | "sandstone-ashlar"
  | "sandstone-deck"
  | "basalt-crust"
  | "basalt-wall"
  | "basalt-deck"
  | "basalt-ruin"
  | "frost-granite"
  | "frosted-deck-stone"
  | "bog-stone"
  | "sea-rock"
  | "shell-lime"
  | "slate-floor"
  | "slate-wall"
  | "slate-deck"
  | "act-basalt-floor"
  | "act-basalt-deck"
  | "underworld-slate"
  | "underworld-wall"
  | "underworld-deck"
  | "underworld-cairn"
  | "underworld-earth"
  | "underworld-flags"
  | "underworld-cobbles"
  | "heavenly-marble"
  | "heavenly-wall"
  | "heavenly-deck"
  | "heavenly-earth"
  // Dirt: earth, sand, silt, ash and gravel.
  | "hall-earth"
  | "desert-sand"
  | "desert-earth"
  | "cinder-earth"
  | "ash"
  | "marsh-silt"
  | "silt-earth"
  | "wet-sand"
  | "coast-earth"
  | "cave-silt"
  | "gravel"
  | "mud"
  | "leaf-litter"
  // Grass: each biome's plant, olive and never nature's green.
  | "moss-grass"
  | "scrub"
  | "ash-scrub"
  | "frost-grass"
  | "reed"
  | "vine"
  | "coast-olive"
  | "lichen"
  // Water and lava.
  | "deep-water"
  | "molten-lava"
  | "ember-crust"
  // Wood: each biome's timber, as planks and as logs.
  | "oak-plank"
  | "oak-log"
  | "charred-plank"
  | "charred-log"
  | "frost-plank"
  | "frost-log"
  | "driftwood"
  | "driftwood-log"
  | "cave-plank"
  | "cave-log"
  | "bog-plank"
  | "bog-log"
  // Snow and ice.
  | "wind-frost"
  | "river-ice"
  | "slush";

/** The tones every material shares: shadow, ink, moss and the biome's plants. */
export const SHARED = {
  shadow: 0x080b10,
  ink: 0x0b0f14,
  moss: 0x5c6a36,
  plant: BIOME_TONES.jungle.plant,
  plantLit: 0x6e7644,
  plantDark: 0x3b4128,
  earth: BIOME_TONES.jungle.earth,
  earthLit: 0x6a5a3b,
  earthDark: 0x4a3c27,
  rockTop: 0x737666,
  rockLit: 0xb7b9a4,
  wet: 0x171f1b,
  shallow: 0x2b545e,
  mid: 0x15323a,
  deep: WATER_LOOK.deep.fill,
  foam: 0xb9d3d6,
  ripple: 0x78a4ab,
  /**
   * A glow pool's surface (#5149) and the caustic cells on it: the Help
   * family's clear-water end, paler and greyer than a spring zone so it
   * stays scenery, and off the friend blue.
   */
  glow: 0x88b8d6,
  glowCell: 0xa6cbe2,
} as const;

/** The blue in river ice (#5052): what the plates lean to, never reach. */
const ICE_BLUE = 0x6f8fa4;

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
/** The volcanic act's hall floor and deck stone under a bright warm sun (#5164): pre-cooled, see `act-basalt-floor`. */
const VOLCANIC_HALL_FLOOR = 0x1f2226;
const VOLCANIC_HALL_DECK = 0x5c6068;
/** Scarred Earth's hulks (#5125): the volcanic deck stone more than half-way to its rock. */
const BASALT_RUIN_STONE = mixTone(BIOME_TONES.volcanic.stone, BIOME_TONES.volcanic.rock, 0.55);
/** No cracks or chips: a surface that does not break in pieces. */
const NO_WEAR: Material["wear"] = { cracks: 0, chips: 0, moss: 0, warm: 0, specks: 0.2 };

const MATTE: Material["lighting"] = { sheen: 0.3, rise: 1 };
const STONE_LIGHT: Material["lighting"] = { sheen: 0.55, rise: 1 };
/** Blackwater Ford's piles (#5120): the hall's oak half-way to the underworld's floor, black with its water. */
const BOG_TIMBER = mixTone(BIOME_TONES.hall.wood, ACT_TONES.underworld.ground, 0.5);
/** Its boards within a hair of each other: a pier under a 0.4 ambient is walked on, not read as a signal (§9). */
const BOG_TIMBER_SHADES = [
  BOG_TIMBER,
  lighter(BOG_TIMBER, 0.02),
  darker(BOG_TIMBER, 0.08),
] as const;

// ---------------------------------------------------------------- the families' rules (#4927)
// What each family is built of, written up in docs/art/map-2/materials.md.
// A material below names its family, its tones and the few numbers that
// make it itself; the rest is the family's.

/** A stone's shades: the base, a lighter, a darker and a lightest, as the Jungle Ruins study dealt its slabs. */
const dealt = (base: number): readonly number[] => [
  base,
  lighter(base, 0.07),
  darker(base, 0.1),
  lighter(base, 0.13),
];
/** A cover's shades: the base, its lighter patch and its darker mark. */
const patched = (base: number, t = 0.1): readonly number[] => [
  base,
  lighter(base, t),
  darker(base, 0.1),
];

type Over = Partial<Material>;
/** Walls and dressed courses: a sharper lit edge than a floor's slabs. */
const WALL_EDGE: Material["edge"] = { lit: 0.28, shade: 0.36, width: 1.3, lip: "front" };
/** A deck's stone: larger, paler pieces and a lip all the way round, so its top reads raised (#4950). */
const DECK_EDGE: Material["edge"] = { ...SLAB_EDGE, lip: "round" };
const DECK_WEAR: Material["wear"] = { cracks: 0.15, chips: 0.2, moss: 0.1, warm: 0.1, specks: 0.5 };
const WALL_WEAR: Material["wear"] = {
  cracks: 0.25,
  chips: 0.3,
  moss: 0.15,
  warm: 0.1,
  specks: 0.5,
};

/** Stone: slabs or courses in several shades, dark seams, a lit north-west edge and a dark south-east one, cracks and chipped corners. */
const stone = (base: number, over: Over = {}): Material => ({
  family: "stone",
  pattern: "slabs",
  base,
  secondary: dealt(base),
  highlight: lighter(base, 0.4),
  shadow: darker(base, 0.35),
  seam: darker(base, 0.55),
  face: darker(base, 0.4),
  roughness: 0.08,
  edge: SLAB_EDGE,
  wear: STONE_WEAR,
  detailScale: 1,
  lighting: STONE_LIGHT,
  ...over,
});

/** Dirt: low-contrast patches in two shades, trodden marks and pebbles, no seam; it laps softly over what it meets. */
/** Elonian Plateau's sand: the desert ground tone lifted a step, see `desert-sand`. */
const SAND = lighter(BIOME_TONES.desert.ground, 0.1);
/** Guild Hall Isle's wet sand and driftwood, see `wet-sand` and `driftwood`. */
const WET_SAND = 0x878472;
const DRIFTWOOD = 0x938d7f;
/**
 * The heights' slab (#5158): a cold slate a step lighter and greyer than
 * the hall floor it borrowed, so a plateau never reads as a hall's flags.
 * Not a biome tone: the legacy renderer still draws the heights in the
 * hall's, and `BIOME_TONES` is its palette too.
 */
const WEATHERED_SLAB = 0x363e4b;
/**
 * The heavenly floor's ivory (#5174). The act's ground tone, `0xe8dfc8`,
 * is the legacy renderer's palette: under the act's warm sun and ambient
 * the env2 bake takes a fifth off every channel and most off the blue, so
 * that cream bakes to a tan. This cooler, paler ivory bakes to the cream
 * the style table names.
 */
const HEAVENLY_IVORY = 0xf0ece2;
/** The heavenly act's earth (#5200): a step under its deck stone, warm and low in chroma; at the wall tone a track vanished into the cream at Near. */
const HEAVENLY_EARTH = 0xafa388;

const dirt = (base: number, over: Over = {}): Material => ({
  family: "dirt",
  pattern: "trodden",
  base,
  secondary: patched(base, 0.08),
  highlight: lighter(base, 0.12),
  shadow: darker(base, 0.25),
  seam: darker(base, 0.4),
  face: darker(base, 0.3),
  roughness: 0.06,
  edge: SOFT_EDGE,
  wear: { cracks: 0, chips: 0, moss: 0, warm: 0, specks: 0.5 },
  detailScale: 1,
  lighting: MATTE,
  ...over,
});

/** Grass: olive patches with tufts, feathered edges, no seam. Never nature's green: a plant's hue sits near 70°. */
const grass = (base: number, over: Over = {}): Material => ({
  family: "grass",
  pattern: "patches",
  base,
  secondary: patched(base, 0.12),
  highlight: lighter(base, 0.2),
  shadow: darker(base, 0.3),
  seam: darker(base, 0.4),
  face: darker(base, 0.3),
  roughness: 0.05,
  edge: SOFT_EDGE,
  wear: NO_WEAR,
  detailScale: 1,
  lighting: MATTE,
  ...over,
});

/** Wood: boards side by side with a dark seam, grain and a knot now and then, a lit top edge; logs are the darkest and warmest. */
const wood = (base: number, board: "plank" | "log", over: Over = {}): Material => ({
  family: "wood",
  pattern: "logs",
  base: board === "log" ? mixTone(base, SHARED.earth, 0.3) : base,
  secondary: [base, lighter(base, 0.08), darker(base, 0.08)],
  highlight: lighter(base, 0.3),
  shadow: darker(base, 0.4),
  seam: darker(base, 0.6),
  face: darker(base, 0.4),
  roughness: 0.06,
  edge: board === "log" ? { lit: 0.24, shade: 0.3, width: 1.4, lip: "round" } : SLAB_EDGE,
  wear: { cracks: 0.2, chips: 0.05, moss: 0.1, warm: 0, specks: 0.2 },
  detailScale: board === "log" ? 1 : 0.8,
  lighting: MATTE,
  ...over,
});

/**
 * Snow: calm, mid-grey, so friend blue and foe red keep their contrast on
 * it (visual-style §2, #5037). Its variation is in the hollows: the shadow
 * tone is a blue-grey well under the base, while the lit tones rise no
 * further over the base than Jungle Ruins' floor's do (a WCAG spread of
 * 1.13; `materials.test.ts` holds it), so no patch reads as a bright
 * shape under a fight. The sheen is low for the same reason.
 */
const snow = (base: number, over: Over = {}): Material => ({
  family: "snow",
  pattern: "patches",
  base,
  secondary: [base, lighter(base, 0.05), mixTone(base, 0x6c7a8a, 0.35)],
  highlight: lighter(base, 0.08),
  shadow: mixTone(base, 0x6c7a8a, 0.6),
  seam: mixTone(base, 0x6c7a8a, 0.6),
  face: mixTone(base, 0x4a5560, 0.5),
  roughness: 0.04,
  edge: SOFT_EDGE,
  wear: NO_WEAR,
  detailScale: 1.6,
  lighting: { sheen: 0.15, rise: 1 },
  ...over,
});

/** Cobbles (#5074): a worn grey-brown sett, between the wilds rock and its earth. */
const COBBLE = 0x5c554b;

/** Roof slate (#5095): a dark grey-blue, cooler and darker than any floor stone. */
const SLATE = 0x484c5b;
/** The underworld deck, a step under the palette tone: lit by env2 it stood a third brighter than legacy's terrace tops over a darker floor (#5104). */
const UNDERWORLD_DECK = darker(ACT_DECK_STONE.underworld, 0.18);
/** The underworld's trodden earth: a breath lighter and warmer than its slate, no more. */
const UNDERWORLD_EARTH = 0x2e2b27;
/** The underworld's laid floors (#5120): the deck stone a third of the way up from the slate, no further. */
const UNDERWORLD_FLAGS = mixTone(ACT_TONES.underworld.ground, UNDERWORLD_DECK, 0.35);

/**
 * A lava stream's molten sheet (#5211), self-lit inside its `lava-crust`
 * banks. Scenery nobody stands on, so a step dimmer and deeper red than a
 * molten zone: its brightest crack stays under the zone's fill, its green
 * lower, and the hot orange is the hazard's alone.
 */
export const LAVA_STREAM = {
  /** The sheet's heart, the crust's seam stepping up to it from the banks. */
  heart: 0xa8361a,
  /** The cooling crust cells floating on it. */
  cell: 0x3e2018,
  /** The bright cracks between them. */
  crack: 0xd24a1c,
} as const;

export const MATERIALS: Readonly<Record<MaterialId, Material>> = {
  "jungle-floor": {
    family: "grass",
    pattern: "patches",
    base: BIOME_TONES.jungle.ground,
    secondary: [BIOME_TONES.jungle.ground, 0x283126, 0x1f2822],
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
    base: BIOME_TONES.wilds.ground,
    secondary: [BIOME_TONES.wilds.ground, 0x41462e, 0x363a27],
    highlight: 0x42472f,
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
    base: BIOME_TONES.jungle.earth,
    secondary: [BIOME_TONES.jungle.earth, 0x55462e, 0x604f34],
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
    base: BIOME_TONES.jungle.rock,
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
    base: ACT_TONES.volcanic.ground,
    secondary: [ACT_TONES.volcanic.ground, 0x2e2522, 0x27201d, 0x322826],
    highlight: 0x342b28,
    shadow: 0x1a1513,
    seam: 0x4e2a1c,
    face: 0x1f1917,
    roughness: 0.06,
    edge: { lit: 0.08, shade: 0.3, width: 1.1, lip: "front" },
    wear: { cracks: 0.35, chips: 0.08, moss: 0, warm: 0, specks: 0.12 },
    detailScale: 1.4,
    lighting: { sheen: 0.12, rise: 1 },
  },
  /** The drift decks (biomes.ts): the snow the fights stand on, calmest of all (#5037). */
  "packed-snow": {
    family: "snow",
    pattern: "patches",
    base: 0x9aa7ae,
    secondary: [0x9aa7ae, 0xa0acb2, 0x929fa6],
    highlight: 0xa4b0b6,
    shadow: 0x8c989f,
    seam: 0x84929a,
    face: 0x6f7c84,
    roughness: 0.04,
    edge: SOFT_EDGE,
    wear: NO_WEAR,
    detailScale: 1.2,
    lighting: { sheen: 0.15, rise: 1 },
  },

  // ---- Stone: a biome's floors, walls and deck stone (visual-style §1 tones).
  /** The hall's floor: cold blue-grey flags, a crack in a third. */
  /**
   * The hall's paving: flags parted by their dark seams, cracks and chipped
   * corners, not by brightness. No tone rises further over the base than
   * Jungle Ruins' floor's does (materials.test.ts, #5051), so a paved
   * route stays calm under a fight.
   */
  "hall-flagstone": stone(BIOME_TONES.hall.ground, {
    secondary: [
      BIOME_TONES.hall.ground,
      lighter(BIOME_TONES.hall.ground, 0.04),
      darker(BIOME_TONES.hall.ground, 0.1),
      darker(BIOME_TONES.hall.ground, 0.05),
    ],
    highlight: lighter(BIOME_TONES.hall.ground, 0.04),
    edge: { ...SLAB_EDGE, lit: 0.16 },
    wear: { ...STONE_WEAR, moss: 0.1 },
  }),
  /**
   * Cobbles (#5074): small worn setts in a grey-brown, laid in courses and
   * parted by their darker joints, chipped and mossed where the grass
   * reaches them. Low-contrast like the flags, so a bridge landing stays
   * calm under the fight for it. Every biome lays its `cobbles` in it.
   */
  cobblestone: stone(COBBLE, {
    secondary: [
      COBBLE,
      lighter(COBBLE, 0.03),
      darker(COBBLE, 0.08),
      mixTone(COBBLE, 0x4e4034, 0.4),
    ],
    highlight: lighter(COBBLE, 0.04),
    shadow: darker(COBBLE, 0.3),
    seam: darker(COBBLE, 0.5),
    roughness: 0.06,
    edge: { ...SLAB_EDGE, lit: 0.14, shade: 0.2, width: 0.8 },
    wear: { ...STONE_WEAR, cracks: 0.1, chips: 0.5, moss: 0.3 },
    detailScale: 0.26,
    lighting: { sheen: 0.4, rise: 1 },
  }),
  /**
   * Roof slate (#5095): small dark grey-blue slates laid in courses, their
   * edges lit, so a roof reads as a roof from above and stays below the
   * fight in contrast. Every biome roofs its `rooftop` and
   * `gatehouse-roof` decks in it.
   */
  /**
   * Every roof deck (#5095): slate courses, a cool blue-violet a shade
   * darker than the hall's ashlar, so a roof is neither the walls nor a
   * cobbled yard. Walkable, so held to the §9 light spread: its lift over
   * the walks below comes from the level wash and the lit rim, not from
   * its own tones. Moss in the courses, as on any roof over a moat.
   */
  "roof-slate": stone(SLATE, {
    secondary: [SLATE, lighter(SLATE, 0.03), darker(SLATE, 0.08), mixTone(SLATE, 0x3b3f4e, 0.5)],
    highlight: lighter(SLATE, 0.04),
    shadow: darker(SLATE, 0.3),
    seam: darker(SLATE, 0.5),
    roughness: 0.05,
    edge: { ...SLAB_EDGE, lit: 0.2, shade: 0.28, width: 0.9 },
    wear: { ...STONE_WEAR, cracks: 0.1, chips: 0.15, moss: 0.22, warm: 0 },
    detailScale: 0.5,
  }),
  "hall-ashlar": stone(BIOME_TONES.hall.rock, {
    edge: WALL_EDGE,
    wear: WALL_WEAR,
    detailScale: 0.8,
  }),
  /**
   * The hall's and the wilds' deck stone, a quarter of the way toward the
   * biome's rock (#5074, as #5064 did for the basalt deck): straight, the
   * pale stone glared near-white under Moss Vale's torches on the arches.
   */
  "hall-deck-stone": stone(mixTone(BIOME_TONES.hall.stone, BIOME_TONES.hall.rock, 0.25), {
    edge: DECK_EDGE,
    wear: DECK_WEAR,
    detailScale: 1.5,
  }),
  /**
   * The heights (#5158): larger weathered slabs, more broken than the
   * hall's, in their own cold slate (`WEATHERED_SLAB`). The ground
   * patches every floor gets are drawn in `highlight` and `shadow`; at
   * `stone()`'s defaults they laid pale and near-black blobs over half
   * of Broken Tower's plateau, so both sit near the base, as
   * `hall-flagstone`'s do, and the slabs are parted by seams, cracks,
   * chipped corners and their lit rims instead. Held to the §9 light
   * spread like every walked-on stone.
   */
  "weathered-slab": stone(WEATHERED_SLAB, {
    secondary: [
      WEATHERED_SLAB,
      lighter(WEATHERED_SLAB, 0.06),
      darker(WEATHERED_SLAB, 0.12),
      lighter(WEATHERED_SLAB, 0.03),
      darker(WEATHERED_SLAB, 0.06),
    ],
    highlight: lighter(WEATHERED_SLAB, 0.05),
    shadow: darker(WEATHERED_SLAB, 0.12),
    seam: darker(WEATHERED_SLAB, 0.62),
    roughness: 0.1,
    edge: { ...SLAB_EDGE, lit: 0.26, shade: 0.38 },
    wear: { ...STONE_WEAR, cracks: 0.5, chips: 0.4, moss: 0.12 },
    detailScale: 1.3,
  }),
  "mossy-wall-stone": stone(BIOME_TONES.wilds.rock, {
    pattern: "fieldstone",
    edge: WALL_EDGE,
    wear: { ...WALL_WEAR, moss: 0.55 },
    detailScale: 0.8,
  }),
  "sandstone-ashlar": stone(BIOME_TONES.desert.rock, {
    edge: WALL_EDGE,
    wear: { ...WALL_WEAR, warm: 0.2, moss: 0 },
    detailScale: 0.9,
  }),
  /**
   * The mesa tops: the biome's pale stone pulled a third toward its rock
   * (#5093, as #5074 did for the hall deck): straight, it is the lightest
   * material in the library and glares under Elonian Plateau's sun; its
   * lit edges rise no more than the hall deck's.
   */
  "sandstone-deck": stone(mixTone(BIOME_TONES.desert.stone, BIOME_TONES.desert.rock, 0.35), {
    highlight: lighter(mixTone(BIOME_TONES.desert.stone, BIOME_TONES.desert.rock, 0.35), 0.3),
    edge: DECK_EDGE,
    wear: { ...DECK_WEAR, warm: 0.2, moss: 0 },
    detailScale: 1.5,
  }),
  /** Basalt: tight dark plates, a breath warm, so lava on it is by far the hottest thing on the ground. */
  "basalt-crust": stone(BIOME_TONES.volcanic.ground, {
    secondary: [BIOME_TONES.volcanic.ground, 0x312824, 0x261f1c, 0x352b26],
    seam: 0x15110f,
    edge: { ...SLAB_EDGE, shade: 0.4 },
    wear: { ...STONE_WEAR, cracks: 0.5, moss: 0, warm: 0.2 },
    detailScale: 0.8,
  }),
  "basalt-wall": stone(BIOME_TONES.volcanic.rock, {
    edge: { ...WALL_EDGE, shade: 0.42 },
    wear: { ...WALL_WEAR, moss: 0 },
    detailScale: 0.7,
  }),
  "basalt-deck": stone(mixTone(BIOME_TONES.volcanic.stone, BIOME_TONES.volcanic.rock, 0.3), {
    edge: DECK_EDGE,
    wear: { ...DECK_WEAR, moss: 0 },
    detailScale: 1.4,
  }),
  /**
   * A volcanic ruin's deck (#5125): the hulks of Scarred Earth. The deck
   * stone more than half-way to the biome's rock, laid as a broken
   * pavement, not a deck: slabs little more than half the great deck's
   * size, one in five scorched dark, parted by seams near black and
   * wider than the deck's, a square chipped lip where the deck's is
   * rounded, most slabs cracked or chipped, no moss, a dull sheen.
   * Nothing grows here, and nothing on it is whole.
   */
  "basalt-ruin": stone(BASALT_RUIN_STONE, {
    secondary: [
      BASALT_RUIN_STONE,
      darker(BASALT_RUIN_STONE, 0.24),
      lighter(BASALT_RUIN_STONE, 0.08),
      darker(BASALT_RUIN_STONE, 0.1),
      lighter(BASALT_RUIN_STONE, 0.14),
    ],
    seam: darker(BASALT_RUIN_STONE, 0.78),
    edge: { ...SLAB_EDGE, lit: 0.18, shade: 0.36, width: 1.6 },
    wear: { cracks: 0.7, chips: 0.6, moss: 0, warm: 0.12, specks: 0.7 },
    detailScale: 0.8,
    lighting: { sheen: 0.35, rise: 1 },
  }),
  /**
   * The underworld's roads (#5104): cold dark earth, the same calm spread as
   * `hall-earth`, whose warm tone under Barrow Field's dark ambient was a
   * bright brown band across the moor, the one thing on the floor that glowed.
   */
  "underworld-earth": dirt(UNDERWORLD_EARTH, {
    secondary: [UNDERWORLD_EARTH, lighter(UNDERWORLD_EARTH, 0.03), darker(UNDERWORLD_EARTH, 0.08)],
    highlight: lighter(UNDERWORLD_EARTH, 0.04),
  }),
  /** Snow's dressed stone: frost-split granite and a frosted deck, neutral greys. */
  "frost-granite": stone(BIOME_TONES.snow.rock, {
    pattern: "fieldstone",
    edge: WALL_EDGE,
    wear: { ...WALL_WEAR, cracks: 0.3, moss: 0 },
    detailScale: 0.9,
  }),
  "frosted-deck-stone": stone(BIOME_TONES.snow.stone, {
    edge: DECK_EDGE,
    wear: { ...DECK_WEAR, moss: 0 },
    detailScale: 1.5,
    lighting: { sheen: 0.65, rise: 1 },
  }),
  "bog-stone": stone(BIOME_TONES.marsh.rock, {
    pattern: "fieldstone",
    edge: WALL_EDGE,
    wear: { ...WALL_WEAR, moss: 0.35 },
  }),
  "sea-rock": stone(BIOME_TONES.coast.rock, {
    pattern: "fieldstone",
    edge: WALL_EDGE,
    wear: { ...WALL_WEAR, moss: 0.05 },
    detailScale: 0.9,
  }),
  /**
   * Weathered shell-lime (#5165, Guild Hall Isle's halls, ramparts, dais
   * and courtyards): a chalky pale grey, pre-cooled because the island's
   * low golden sun turns the biome's warm stone tone into sandstone, laid
   * in flags a size under the mesas' dressed blocks and chipped at the
   * corners, so the decks read as a sea-worn pavement, not a desert mesa.
   */
  "shell-lime": stone(0x9aa09c, {
    edge: DECK_EDGE,
    wear: { ...DECK_WEAR, chips: 0.3, moss: 0.05, warm: 0 },
    detailScale: 1.1,
  }),
  /** The cavern's slate: cold, close-jointed, its violet is a light and never a surface tone. */
  "slate-floor": stone(BIOME_TONES.cavern.ground, {
    wear: { ...STONE_WEAR, cracks: 0.45, moss: 0 },
    detailScale: 0.9,
  }),
  "slate-wall": stone(BIOME_TONES.cavern.rock, {
    edge: WALL_EDGE,
    wear: { ...WALL_WEAR, cracks: 0.4, moss: 0 },
    detailScale: 0.8,
  }),
  "slate-deck": stone(BIOME_TONES.cavern.stone, {
    edge: DECK_EDGE,
    wear: { ...DECK_WEAR, moss: 0 },
    detailScale: 1.4,
  }),
  // The Heroes' Ascent's acts (visual-style §1b): each lays its ground, rock and deck stone over the biome's.
  /**
   * The volcanic act's hall floor (#5164, the Elite Zaishen Battle):
   * dressed basalt flags, not Ember Pits' broken crust. Large, calm
   * slabs in four shades a hair apart, few cracks and specks, a seam a
   * step under the stone, so 8v8 fights sit on a quiet dark floor (§9).
   * The base is the act's crust pre-cooled: under this map's 0.9 sun
   * and 0.75 ambient, both warm, the palette's 0x2b2320 came out a
   * mid brown and its dealt shades pale blotches; this comes out a dark
   * neutral grey, a step under legacy's floor.
   */
  "act-basalt-floor": stone(VOLCANIC_HALL_FLOOR, {
    secondary: [
      VOLCANIC_HALL_FLOOR,
      lighter(VOLCANIC_HALL_FLOOR, 0.05),
      darker(VOLCANIC_HALL_FLOOR, 0.08),
      lighter(VOLCANIC_HALL_FLOOR, 0.08),
    ],
    highlight: lighter(VOLCANIC_HALL_FLOOR, 0.2),
    seam: darker(VOLCANIC_HALL_FLOOR, 0.45),
    edge: { ...SLAB_EDGE, lit: 0.14, shade: 0.22 },
    wear: { ...STONE_WEAR, cracks: 0.2, chips: 0.15, moss: 0, warm: 0.06, specks: 0.25 },
    detailScale: 1.7,
    lighting: { sheen: 0.3, rise: 1 },
  }),
  /** The act's deck stone cooled and darkened (#5164): the palette's grey came out a pale tan under the same sun, lighter than legacy's tiers. */
  "act-basalt-deck": stone(VOLCANIC_HALL_DECK, {
    edge: DECK_EDGE,
    wear: { ...DECK_WEAR, moss: 0 },
    detailScale: 1.4,
  }),
  /**
   * The underworld's floor (#5104): cold split slate, parted by its cracks
   * and seams, not by brightness. Held to the §9 light spread like every
   * fight floor; the dark ambient of a Barrow Field is the point, and a
   * paler tone in it would be the one thing that glows.
   */
  "underworld-slate": stone(ACT_TONES.underworld.ground, {
    secondary: [
      ACT_TONES.underworld.ground,
      lighter(ACT_TONES.underworld.ground, 0.04),
      darker(ACT_TONES.underworld.ground, 0.1),
      darker(ACT_TONES.underworld.ground, 0.05),
    ],
    highlight: lighter(ACT_TONES.underworld.ground, 0.04),
    edge: { ...SLAB_EDGE, lit: 0.16 },
    wear: { ...STONE_WEAR, cracks: 0.45, moss: 0 },
    detailScale: 0.9,
  }),
  "underworld-wall": stone(ACT_TONES.underworld.rock, {
    edge: WALL_EDGE,
    wear: { ...WALL_WEAR, moss: 0 },
    detailScale: 0.8,
  }),
  /** The underworld's mounds and stairs: the same calm spread, the deck stone is walked on. */
  "underworld-deck": stone(UNDERWORLD_DECK, {
    secondary: [
      UNDERWORLD_DECK,
      lighter(UNDERWORLD_DECK, 0.04),
      darker(UNDERWORLD_DECK, 0.1),
      darker(UNDERWORLD_DECK, 0.05),
    ],
    highlight: lighter(UNDERWORLD_DECK, 0.04),
    edge: DECK_EDGE,
    wear: { ...DECK_WEAR, moss: 0 },
    detailScale: 1.4,
  }),
  /**
   * The underworld's cairns (#5129): a `ruin` deck on the act is piled
   * stone, not a dressed platform. The deck's tone and its calm spread,
   * laid as small undressed stones a third the deck's size, chipped, in
   * seams a step darker, so a cairn parts from the moss banks and the
   * crowns, which stay `underworld-deck`, by its cut and not by its light.
   */
  "underworld-cairn": stone(UNDERWORLD_DECK, {
    secondary: [
      UNDERWORLD_DECK,
      lighter(UNDERWORLD_DECK, 0.04),
      darker(UNDERWORLD_DECK, 0.1),
      darker(UNDERWORLD_DECK, 0.05),
    ],
    highlight: lighter(UNDERWORLD_DECK, 0.04),
    seam: darker(UNDERWORLD_DECK, 0.65),
    roughness: 0.12,
    edge: DECK_EDGE,
    wear: { ...DECK_WEAR, moss: 0, cracks: 0.3, chips: 0.4 },
    detailScale: 0.55,
  }),
  /**
   * The underworld's camps (#5120): the deck stone laid as a floor takes
   * the floor's tone. Laid as the deck itself it was a pale rectangle on a
   * black floor, louder than a telegraph; a laid floor on the fight floor
   * reads laid by its seams and slab size, never by brightness.
   */
  "underworld-flags": stone(UNDERWORLD_FLAGS, {
    secondary: [
      UNDERWORLD_FLAGS,
      lighter(UNDERWORLD_FLAGS, 0.04),
      darker(UNDERWORLD_FLAGS, 0.1),
      darker(UNDERWORLD_FLAGS, 0.05),
    ],
    highlight: lighter(UNDERWORLD_FLAGS, 0.04),
    edge: { ...SLAB_EDGE, lit: 0.16 },
    wear: { ...STONE_WEAR, cracks: 0.25, moss: 0 },
    detailScale: 1.2,
  }),
  /** The same stone as small setts: a cobbled yard under the act (Hollow Deep's camps). */
  "underworld-cobbles": stone(UNDERWORLD_FLAGS, {
    secondary: [
      UNDERWORLD_FLAGS,
      lighter(UNDERWORLD_FLAGS, 0.04),
      darker(UNDERWORLD_FLAGS, 0.1),
      darker(UNDERWORLD_FLAGS, 0.05),
    ],
    highlight: lighter(UNDERWORLD_FLAGS, 0.04),
    shadow: darker(UNDERWORLD_FLAGS, 0.3),
    seam: darker(UNDERWORLD_FLAGS, 0.5),
    edge: { ...SLAB_EDGE, lit: 0.14, shade: 0.2, width: 0.8 },
    wear: { ...STONE_WEAR, cracks: 0.1, chips: 0.5, moss: 0 },
    detailScale: 0.26,
  }),
  /**
   * Heavenly: the one pale floor (#5174). A ground in `slabs` bakes as a
   * flat fill under soft blobs, so the marble is laid as `plates`, like
   * river ice: wide slabs in four ivory tones a hair apart on a grey bed
   * that shows as hairline joints, veined by their cracks. Its mottles sit
   * a step off the slab, never the act's rock tone, so no blotch reads as
   * a shape under a fight; nothing grows on it and nothing warms it.
   */
  "heavenly-marble": stone(HEAVENLY_IVORY, {
    pattern: "plates",
    secondary: [
      HEAVENLY_IVORY,
      lighter(HEAVENLY_IVORY, 0.03),
      darker(HEAVENLY_IVORY, 0.03),
      0xe9e7e0,
    ],
    highlight: lighter(HEAVENLY_IVORY, 0.05),
    shadow: darker(HEAVENLY_IVORY, 0.1),
    seam: darker(HEAVENLY_IVORY, 0.16),
    face: ACT_DECK_STONE.heavenly,
    roughness: 0.03,
    wear: { cracks: 0.3, chips: 0, moss: 0, warm: 0, specks: 0.2 },
    detailScale: 1.8,
  }),
  "heavenly-wall": stone(ACT_TONES.heavenly.rock, {
    edge: WALL_EDGE,
    wear: { ...WALL_WEAR, moss: 0 },
    detailScale: 0.9,
  }),
  /** Darker than its floor (Q292), the one deck that is; its lip is still the lightest line and its face the darkest. */
  "heavenly-deck": stone(ACT_DECK_STONE.heavenly, {
    highlight: 0xfbf6ea,
    face: 0x8a7f68,
    edge: DECK_EDGE,
    wear: { ...DECK_WEAR, moss: 0 },
    detailScale: 1.5,
  }),

  // ---- Dirt: earth floors and paths, sand, silt, ash and gravel.
  /**
   * The wilds' and the hall's trodden track: its lighter patches rise no
   * further over the earth than Jungle Ruins' floor's do (#5074), so the
   * tracks a fight runs along stay as calm as the meadow beside them.
   */
  "hall-earth": dirt(BIOME_TONES.hall.earth, {
    secondary: [
      BIOME_TONES.hall.earth,
      lighter(BIOME_TONES.hall.earth, 0.03),
      darker(BIOME_TONES.hall.earth, 0.08),
    ],
    highlight: lighter(BIOME_TONES.hall.earth, 0.04),
  }),
  /**
   * Wind-rippled sand, the fight floor of the desert (#5093). Its base is a
   * step above the biome's ground tone, and its patches, which the ground
   * painter draws in `highlight` and `shadow`, rise or fall a breath from
   * it: `dirt()`'s shadow, a quarter darker, made large dark blotches that
   * read as damp earth beside legacy's pale sand. The lit grain rises
   * barely over the base, so under the 50 degree sun it lights no harder
   * than Jungle Ruins' floor and team colour stays the contrast.
   */
  "desert-sand": dirt(SAND, {
    pattern: "patches",
    secondary: [SAND, lighter(SAND, 0.03), darker(SAND, 0.03)],
    shadow: darker(SAND, 0.04),
    highlight: lighter(SAND, 0.04),
    roughness: 0.05,
    wear: { cracks: 0.35, chips: 0, moss: 0, warm: 0.1, specks: 0.6 },
    detailScale: 0.7,
  }),
  "desert-earth": dirt(BIOME_TONES.desert.earth, {
    wear: { cracks: 0.2, chips: 0, moss: 0, warm: 0.1, specks: 0.5 },
  }),
  /**
   * Ash-choked tracks: a trodden grey-brown a step above the crust, not the
   * biome's earth, which the orange light turns to a bright orange band; its
   * body spreads no further than Jungle Ruins' floor (#5064).
   */
  "cinder-earth": dirt(0x3a302a, {
    secondary: [0x3a302a, 0x403530, darker(0x3a302a, 0.1)],
    highlight: 0x423731,
    wear: { cracks: 0.1, chips: 0, moss: 0, warm: 0.15, specks: 0.6 },
  }),
  /**
   * The heavenly act's tracks and banks (#5200): a warm, low-chroma earth
   * a step under the act's deck stone, fine grit and a touch of warmth,
   * no moss. At the wall tone the tracks went tan at Close and smeared into
   * the cream at Near (r1 shots); a step darker they read as tracks. Without
   * it a heavenly ford's dirt falls through to the marsh's bog mud, dark on
   * the cream floor.
   */
  "heavenly-earth": dirt(HEAVENLY_EARTH, {
    secondary: [HEAVENLY_EARTH, lighter(HEAVENLY_EARTH, 0.03), darker(HEAVENLY_EARTH, 0.06)],
    highlight: lighter(HEAVENLY_EARTH, 0.06),
    shadow: darker(HEAVENLY_EARTH, 0.18),
    wear: { cracks: 0, chips: 0, moss: 0, warm: 0.1, specks: 0.5 },
  }),
  /** Cool greys: the volcanic maps' light is orange, and a warm grey comes out tan under it (#5064). */
  ash: dirt(0x26292b, {
    pattern: "patches",
    secondary: [0x26292b, 0x3d4347, 0x131415],
    highlight: 0x5f676c,
    shadow: 0x131415,
    wear: { cracks: 0, chips: 0, moss: 0, warm: 0, specks: 0.8 },
  }),
  /** Wet silt: a sheen on it, moss where it is still. */
  "marsh-silt": dirt(BIOME_TONES.marsh.ground, {
    wear: { cracks: 0, chips: 0, moss: 0.25, warm: 0, specks: 0.3 },
    lighting: { sheen: 0.5, rise: 1 },
  }),
  "silt-earth": dirt(BIOME_TONES.marsh.earth, {
    wear: { cracks: 0, chips: 0, moss: 0.2, warm: 0, specks: 0.4 },
  }),
  /**
   * Wet sand (#5165, Guild Hall Isle's shore): a pale grey-taupe a step
   * over and cooler than the biome's ground tone, which the low golden sun
   * turned to mud; its wet and dry patches sit three hundredths apart and
   * its hollows five, so the floor stays calm under an 8v8 (§9) and lights
   * no harder than Jungle Ruins' ground; the sheen is the tide's.
   */
  "wet-sand": dirt(WET_SAND, {
    pattern: "patches",
    secondary: [WET_SAND, lighter(WET_SAND, 0.03), darker(WET_SAND, 0.03)],
    shadow: darker(WET_SAND, 0.05),
    highlight: lighter(WET_SAND, 0.05),
    roughness: 0.05,
    wear: { cracks: 0, chips: 0, moss: 0, warm: 0, specks: 0.7 },
    detailScale: 1.2,
    lighting: { sheen: 0.45, rise: 1 },
  }),
  /** The camps' dark tide sand: trodden, a shade under the shore, calmed the same way (#5165). */
  "coast-earth": dirt(BIOME_TONES.coast.earth, {
    secondary: patched(BIOME_TONES.coast.earth, 0.05),
    shadow: darker(BIOME_TONES.coast.earth, 0.12),
    highlight: lighter(BIOME_TONES.coast.earth, 0.08),
    wear: { cracks: 0, chips: 0, moss: 0, warm: 0, specks: 0.5 },
  }),
  "cave-silt": dirt(BIOME_TONES.cavern.earth, {
    wear: { cracks: 0, chips: 0, moss: 0, warm: 0, specks: 0.4 },
  }),
  /**
   * Gravel (#5158, Broken Tower's camps): trodden grey grit whose identity
   * is its specks. The first row's pale highlight and near-black shadow
   * laid camouflage blotches over the camp; both now sit near the base,
   * and the pebbles say gravel.
   */
  gravel: dirt(0x585650, {
    pattern: "patches",
    secondary: [0x585650, 0x5e5b54, 0x514f49],
    highlight: 0x605d57,
    shadow: 0x4e4c46,
    wear: { cracks: 0, chips: 0, moss: 0, warm: 0, specks: 1 },
  }),
  mud: dirt(0x33291f, {
    secondary: [0x33291f, 0x4a3c2c, 0x1a1410],
    highlight: 0x6a5a48,
    shadow: 0x1a1410,
    wear: { cracks: 0, chips: 0, moss: 0, warm: 0, specks: 0.2 },
    lighting: { sheen: 0.6, rise: 1 },
  }),
  "leaf-litter": dirt(0x33301c, {
    pattern: "patches",
    secondary: [0x33301c, 0x5a4a24, 0x201e13],
    highlight: 0x8a6a30,
    shadow: 0x1c1a10,
    wear: { cracks: 0, chips: 0, moss: 0.2, warm: 0.3, specks: 0.4 },
  }),

  // ---- Grass: each biome's plant tone.
  "moss-grass": grass(0x545e3a),
  scrub: grass(BIOME_TONES.desert.plant, { wear: { ...NO_WEAR, warm: 0.2 } }),
  "ash-scrub": grass(BIOME_TONES.volcanic.plant, { roughness: 0.04 }),
  "frost-grass": grass(BIOME_TONES.snow.plant, { lighting: { sheen: 0.4, rise: 1 } }),
  reed: grass(BIOME_TONES.marsh.plant, { wear: { ...NO_WEAR, warm: 0.2 }, detailScale: 1.4 }),
  vine: grass(BIOME_TONES.jungle.plant, {
    secondary: [BIOME_TONES.jungle.plant, 0x6e7644, 0x444a2f],
    highlight: 0x6e7644,
    shadow: 0x3b4128,
  }),
  "coast-olive": grass(BIOME_TONES.coast.plant, { wear: { ...NO_WEAR, warm: 0.1 } }),
  lichen: grass(BIOME_TONES.cavern.plant, { roughness: 0.04, detailScale: 0.6 }),

  // ---- Water and lava: never graded, their tones shared by every biome.
  /** Deep water: dark, still and opaque, its bands stepping down from the shore; the ford above it is `shallow-water`. */
  "deep-water": {
    family: "water",
    pattern: "ripples",
    base: SHARED.deep,
    secondary: [SHARED.shallow, SHARED.mid, SHARED.deep],
    highlight: SHARED.ripple,
    shadow: WATER_LOOK.deep.ring,
    seam: SHARED.wet,
    face: WATER_LOOK.deep.ring,
    roughness: 0.03,
    edge: { lit: 0.2, shade: 0.3, width: 1.4, lip: "round" },
    wear: { cracks: 0, chips: 0, moss: 0, warm: 0, specks: 0.5 },
    detailScale: 1,
    lighting: { sheen: 0.6, rise: 0 },
  },
  /** Molten lava: a hot sheet under crust plates, the seams blazing (zone-look.ts's molten hues, visual-style §7 Lava). */
  "molten-lava": {
    family: "lava",
    pattern: "slabs",
    base: 0xb8401a,
    secondary: [0xb8401a, 0xff5a1f, 0x8a2e12, 0xd9481c],
    highlight: 0xffd23d,
    shadow: 0x5a1c0a,
    seam: 0xff5a1f,
    face: 0x5a1c0a,
    roughness: 0.08,
    edge: { lit: 0.3, shade: 0.2, width: 1.2, lip: "front" },
    wear: { cracks: 0.6, chips: 0, moss: 0, warm: 0.5, specks: 0.6 },
    detailScale: 1.4,
    lighting: { sheen: 0.8, rise: 0 },
  },
  /** Scorched ground: char with dying ember seams (zone-look.ts's scorched hues). */
  "ember-crust": {
    family: "lava",
    pattern: "slabs",
    base: 0x3a1a10,
    secondary: [0x3a1a10, 0x45201a, 0x2c130c, 0x50251a],
    highlight: 0xff8a3d,
    shadow: 0x1a0c08,
    seam: 0xb8401a,
    face: 0x1a0c08,
    roughness: 0.06,
    edge: { lit: 0.14, shade: 0.3, width: 1.2, lip: "front" },
    wear: { cracks: 0.35, chips: 0.1, moss: 0, warm: 0.3, specks: 0.3 },
    detailScale: 1.2,
    lighting: { sheen: 0.3, rise: 1 },
  },

  // ---- Wood: each biome's timber (BIOME_TONES' wood), as planks and as logs.
  "oak-plank": wood(BIOME_TONES.hall.wood, "plank"),
  "oak-log": wood(BIOME_TONES.hall.wood, "log"),
  "charred-plank": wood(BIOME_TONES.volcanic.wood, "plank", {
    wear: { cracks: 0.35, chips: 0.1, moss: 0, warm: 0.1, specks: 0.1 },
  }),
  "charred-log": wood(BIOME_TONES.volcanic.wood, "log", {
    wear: { cracks: 0.35, chips: 0.1, moss: 0, warm: 0.1, specks: 0.1 },
  }),
  "frost-plank": wood(BIOME_TONES.snow.wood, "plank", { lighting: { sheen: 0.4, rise: 1 } }),
  "frost-log": wood(BIOME_TONES.snow.wood, "log", { lighting: { sheen: 0.4, rise: 1 } }),
  /**
   * Driftwood (#5165, Guild Hall Isle's piers): salt-bleached to a silver
   * grey, in boards over half as wide again as a hall's planks, split along the
   * grain; the biome's brown wood tone came out as new pine under the pier
   * torches.
   */
  driftwood: wood(DRIFTWOOD, "plank", {
    wear: { cracks: 0.4, chips: 0.15, moss: 0.05, warm: 0, specks: 0.3 },
    detailScale: 1.6,
  }),
  "driftwood-log": wood(DRIFTWOOD, "log", {
    wear: { cracks: 0.4, chips: 0.15, moss: 0.05, warm: 0, specks: 0.3 },
  }),
  "cave-plank": wood(BIOME_TONES.cavern.wood, "plank", {
    wear: { cracks: 0.2, chips: 0.05, moss: 0.2, warm: 0, specks: 0.2 },
  }),
  "cave-log": wood(BIOME_TONES.cavern.wood, "log", {
    wear: { cracks: 0.2, chips: 0.05, moss: 0.2, warm: 0, specks: 0.2 },
  }),
  /**
   * Blackwater Ford's mill and piers (#5120): the hall's oak gone black in
   * the water, no bright grain, wet-sheened, moss in the seams, boards
   * split. Its lit tones rise no further over its base than Jungle Ruins'
   * floor's (materials.test.ts), the first timber held to the floor rule.
   */
  "bog-plank": wood(BOG_TIMBER, "plank", {
    secondary: BOG_TIMBER_SHADES,
    highlight: lighter(BOG_TIMBER, 0.03),
    wear: { cracks: 0.3, chips: 0.05, moss: 0.25, warm: 0, specks: 0.25 },
    lighting: { sheen: 0.3, rise: 1 },
  }),
  "bog-log": wood(BOG_TIMBER, "log", {
    secondary: BOG_TIMBER_SHADES,
    highlight: lighter(BOG_TIMBER, 0.03),
    wear: { cracks: 0.3, chips: 0.05, moss: 0.25, warm: 0, specks: 0.25 },
    lighting: { sheen: 0.3, rise: 1 },
  }),

  // ---- Snow and ice (`packed-snow` above is the drift).
  /** Wind-scoured snow: paler and bluer than the drifts it patches (#4859). */
  "wind-frost": snow(0xaebccb, {
    secondary: [0xaebccb, 0xb4c1cd, 0x93a2b4],
    highlight: 0xb8c5d1,
    shadow: 0x8494a8,
    roughness: 0.03,
    detailScale: 1.6,
  }),
  /**
   * River ice: a cracked sheet, mid-grey so friend blue holds on it
   * (docs/art/3072-frozen-crossing.md). The plates part by pale hairline
   * cracks, not by brightness or a bevel: no plate is lighter than the
   * snow's ceiling allows (#5037), and the specks are few and dull.
   */
  "river-ice": snow(BIOME_TONES.snow.ground, {
    // Floes (#5052): one sheet in four tones a hair apart, all leaning to
    // ice blue, so no plate is a flagstone dealt against its neighbour;
    // parted by hairline cracks, a bed barely darker than the sheet with
    // a frost rim along it, not mortar and a bevel: ice is flat, and its
    // cracks are pale. Most plates carry a crack, two in five a frost bloom.
    pattern: "plates",
    secondary: [
      mixTone(BIOME_TONES.snow.ground, ICE_BLUE, 0.3),
      mixTone(BIOME_TONES.snow.ground, ICE_BLUE, 0.45),
      mixTone(darker(BIOME_TONES.snow.ground, 0.03), ICE_BLUE, 0.4),
      mixTone(lighter(BIOME_TONES.snow.ground, 0.02), ICE_BLUE, 0.55),
    ],
    highlight: 0x86929a,
    shadow: 0x66737a,
    seam: mixTone(darker(BIOME_TONES.snow.ground, 0.2), ICE_BLUE, 0.5),
    face: 0x4a5560,
    roughness: 0.03,
    // `lit` is the frost rim's lift, `width` its reach: ice has no shaded side.
    edge: { lit: 0.12, shade: 0, width: 0.7, lip: "front" },
    wear: { cracks: 0.7, chips: 0, moss: 0, warm: 0, specks: 0.4 },
    detailScale: 1.6,
    lighting: { sheen: 0.2, rise: 1 },
  }),
  /** Thaw slush: meltwater over dirty snow, grey-blue with a pale wet sheen and a little grit (SLUSH). */
  slush: snow(BIOME_TONES.snow.earth, {
    pattern: "trodden",
    secondary: [BIOME_TONES.snow.earth, darker(SLUSH.light, 0.03), SLUSH.dark],
    highlight: SLUSH.sheen,
    shadow: SLUSH.grit,
    seam: SLUSH.halo,
    face: SLUSH.grit,
    roughness: 0.06,
    wear: { cracks: 0, chips: 0, moss: 0, warm: 0, specks: 0.6 },
    detailScale: 1,
    lighting: { sheen: 0.55, rise: 1 },
  }),
};
