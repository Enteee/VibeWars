import type { AscentAct, Biome } from "@vibewars/game-maps/schema";

import {
  ACT_DECK_STONE,
  grade,
  mix as mixColour,
  shade,
  tonesOf,
  type BiomeTones,
} from "../arena-palette.js";
import { BIOME_DEFINITIONS } from "../environment/materials/biomes.js";

/**
 * The gothic texture pack's materials (#4309, study #4291,
 * docs/art/texture-pack-study.md): how a biome's wall top and wall face
 * slots (its `bake`, in Map 2.0's biome definitions, #4927) become a tile
 * `bakeTile` bakes, and the natural grounds a deck is topped with. The
 * colours come from the arena's biome tones in the gothic grade, so a
 * retinted biome retints its textures.
 */

/** A colour as 0..255 channels. */
export type Rgb = readonly [number, number, number];

/** One octave of value noise: `freq` cells per tile side (an integer). */
export interface Octave {
  readonly freq: number;
  readonly amp: number;
}

/** Slow darkening over every cell. */
export interface Grime {
  readonly amount: number;
  readonly octaves: readonly Octave[];
}

/** How a tile is cut into cells: stones, or courses of blocks. */
export type Pattern =
  | { readonly kind: "voronoi"; readonly n: number; readonly jitter: number; readonly hex?: true }
  | {
      readonly kind: "course";
      readonly rows: number;
      readonly cols: number;
      readonly stagger: boolean;
    };

/** Snow drift: a warped sine. */
export interface Ripple {
  readonly waves: number;
  readonly amp: number;
}

/** One slot of a biome as the study writes it: no colour, seed or variant yet. */
export interface MaterialShape {
  readonly pattern: Pattern;
  /** How far a cell's tone reaches from base to alt. */
  readonly tone: number;
  /** Joint width, px. */
  readonly mortar: number;
  readonly bevelWidth: number;
  readonly bevel: number;
  readonly grime: Grime;
  readonly cracks?: number;
  readonly moss?: number;
  /** World units one tile covers. */
  readonly scale: number;
}

/** A material's colours: a cell's base and lighter alt, its joints, its moss. */
export interface MaterialPalette {
  readonly base: Rgb;
  readonly alt: Rgb;
  readonly dark: Rgb;
  readonly moss: Rgb;
}

/** A slot ready to bake: its shape with a palette and a seed. */
export interface Material extends MaterialShape {
  readonly palette: MaterialPalette;
  readonly seed: number;
}

export type Slot = "top" | "face";

/** How one map varies its biome (`mapVariant`). */
export interface MapVariant {
  readonly seed: number;
  readonly scaleK: number;
  readonly wearK: number;
}

/** The tile's side, px. */
export const TILE = 128;

/** `colour` as channels. */
export const rgb = (colour: number): Rgb => [
  (colour >> 16) & 255,
  (colour >> 8) & 255,
  colour & 255,
];

const clamp255 = (v: number): number => Math.max(0, Math.min(255, v));
export const mul = (c: Rgb, f: number): Rgb => [
  clamp255(c[0] * f),
  clamp255(c[1] * f),
  clamp255(c[2] * f),
];
export const mix = (a: Rgb, b: Rgb, t: number): Rgb => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
];

/** FNV-1a over `s`, unsigned. */
export function hashString(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  }
  return h >>> 0;
}

/** A palette from a tone: base, a lighter alt, a dark joint colour. */
function palette(tone: number, plant: number, lift: number): MaterialPalette {
  const base = rgb(grade(tone));
  return {
    base: mul(base, lift),
    alt: mul(base, 1.28 * lift),
    dark: mul(base, 0.34),
    moss: mul(rgb(grade(plant)), 0.95),
  };
}

/**
 * The full material of one slot of one biome, varied as one map. On the
 * Heroes' Ascent the act's rock tints it (#3618), as it tints the
 * rest of the map, so Hall of Heroes stays pale stone.
 */
export function material(
  biome: Biome,
  slot: Slot,
  variant: MapVariant,
  ascentAct: AscentAct | null,
): Material {
  const d = BIOME_DEFINITIONS[biome].bake[slot];
  const t = tonesOf(biome, ascentAct);
  const lift = slot === "face" ? 0.52 : 1;
  return {
    ...d,
    palette: palette(t.rock, t.plant, lift),
    seed: variant.seed + hashString(slot),
    scale: Math.round(d.scale * variant.scaleK),
    ...(d.cracks === undefined ? {} : { cracks: Math.min(0.8, d.cracks * variant.wearK) }),
    ...(d.moss === undefined ? {} : { moss: Math.min(0.85, d.moss * variant.wearK) }),
  };
}

/**
 * `m` at `lift` of its brightness with its seed moved by `seed` (#4310):
 * its cells and their alt dimmed, its joints as they were, as `palette`
 * lifts. A paving's stones are the top at 62 %.
 */
export function dimmed(m: Material, lift: number, seed: number): Material {
  return {
    ...m,
    palette: { ...m.palette, base: mul(m.palette.base, lift), alt: mul(m.palette.alt, lift) },
    seed: m.seed + seed,
  };
}

/**
 * `m`'s pattern in the ungraded tone `base`, its seed moved by `seed` (#4799):
 * its cells take `base`, their alt keeps its ratio to the cells per
 * channel, so the stone keeps its texture and contrast; its joints and
 * moss stay. A stone deck is the top's pattern in the deck's stone.
 */
export function retoned(m: Material, base: number, seed: number): Material {
  const cells = rgb(grade(base));
  const ratio = (i: 0 | 1 | 2): number =>
    m.palette.base[i] === 0 ? 1 : m.palette.alt[i] / m.palette.base[i];
  return {
    ...m,
    palette: {
      ...m.palette,
      base: cells,
      alt: [
        clamp255(cells[0] * ratio(0)),
        clamp255(cells[1] * ratio(1)),
        clamp255(cells[2] * ratio(2)),
      ],
    },
    seed: m.seed + seed,
  };
}

/**
 * A natural ground: colours plus how its detail is scattered. `grains`
 * draw single bright or dark texels, `stones` small lit pebbles, `drift`
 * large soft light/dark swells, `sheen` wet blotches.
 */
export interface NaturalShape {
  readonly label: string;
  readonly base: number;
  readonly alt: number;
  readonly dark: number;
  readonly hi: number;
  readonly drift: number;
  readonly stones?: { readonly n: number; readonly size: number };
  readonly ripple?: Ripple;
  readonly sheen?: number;
  readonly grains: number;
  /** World units one tile covers. */
  readonly scale: number;
}

/** The natural grounds a deck top is tinted from (`deckNatural`). */
export const NATURAL: Readonly<Record<"dirt" | "snow", NaturalShape>> = {
  dirt: {
    label: "dirt",
    base: 0x4a3c2e,
    alt: 0x66523c,
    dark: 0x2a2018,
    hi: 0x8a7458,
    drift: 0.7,
    stones: { n: 70, size: 2.4 },
    grains: 0.05,
    scale: 256,
  },
  snow: {
    label: "snow",
    base: 0x9aa6b0,
    alt: 0xc4ccd4,
    dark: 0x6c7a8a,
    hi: 0xeef2f6,
    drift: 0.6,
    ripple: { waves: 3, amp: 0.06 },
    grains: 0.05,
    scale: 256,
  },
};

/**
 * What a deck's top is made of (#4713, docs/art/4713-deck-stairs.md): the
 * biome's built stone (#4310), boards, logs, roof tiles, packed earth or
 * snow. Each look's is `DECK_TOP` in `structure-art.ts`.
 */
export const DECK_MATERIALS = ["stone", "plank", "log", "roof-tile", "earth", "snow"] as const;
export type DeckMaterial = (typeof DECK_MATERIALS)[number];

/** The materials laid in rows, baked here as their own pattern. */
export type BoardMaterial = "plank" | "log" | "roof-tile";
/** The materials whose rows run one way, so a deck turns them to its long side. */
export type GrainedMaterial = "plank" | "log";

/** A deck top's baked tile: its material, and a grained one turned a quarter. */
export type DeckTile = DeckMaterial | `${GrainedMaterial}-turned`;
export const DECK_TILES: readonly DeckTile[] = [...DECK_MATERIALS, "plank-turned", "log-turned"];

/** A roof tile's clay, a quarter of its colour: warm, and nowhere near the foe red. */
const CLAY = 0x8a5a3a;
/** What snow on a deck is whitened toward, and the cool of its shade. */
const SNOW_WHITE = 0xeaf0f4;
const SNOW_SHADE = 0xa9bccb;

const lighter = (colour: number, share: number): number => mixColour(colour, 0xffffff, share);

/**
 * The body colour of a deck top of `material` in a map of `tones`,
 * ungraded (the study's): lighter than the ground beside it, so what is
 * walkable reads at a glance. Logs are the darkest and warmest, so a log
 * bridge never reads as stone.
 */
export function deckBody(material: DeckMaterial, tones: BiomeTones): number {
  switch (material) {
    case "stone":
      return lighter(tones.stone, 0.05);
    case "plank":
      return lighter(mixColour(tones.wood, tones.stone, 0.35), 0.18);
    case "log":
      return mixColour(tones.wood, tones.earth, 0.3);
    case "roof-tile":
      return mixColour(mixColour(tones.earth, tones.stone, 0.45), CLAY, 0.25);
    case "earth":
      return lighter(mixColour(tones.earth, tones.stone, 0.3), 0.12);
    case "snow":
      return mixColour(mixColour(tones.ground, SNOW_WHITE, 0.88), tones.stone, 0.04);
  }
}

/** A stone deck's body in map `biome`, `ascentAct` (#4799), ungraded: its act's deck stone on the Heroes' Ascent. */
export function stoneDeckBody(biome: Biome, ascentAct: AscentAct | null): number {
  const tones = tonesOf(biome, ascentAct);
  return deckBody(
    "stone",
    ascentAct === null ? tones : { ...tones, stone: ACT_DECK_STONE[ascentAct] },
  );
}

/** The body of a deck top of `material` in map `biome`, `ascentAct` (#4827), ungraded: a stone one in its act's deck stone. */
export function deckTopBody(
  material: DeckMaterial,
  biome: Biome,
  ascentAct: AscentAct | null,
): number {
  return material === "stone"
    ? stoneDeckBody(biome, ascentAct)
    : deckBody(material, tonesOf(biome, ascentAct));
}

/** What a stair's treads are made of: the stone or the wood of the deck it leads to. */
export type TreadMaterial = "stone" | "wood";

/** A stair tread's body colour in a map of `tones`, ungraded. */
export function treadBody(tread: TreadMaterial, tones: BiomeTones): number {
  return tread === "wood"
    ? lighter(mixColour(tones.wood, tones.stone, 0.35), 0.15)
    : deckBody("stone", tones);
}

/** Rows of boards, logs or tiles: how many down one tile, and tiles across a row. */
export interface BoardShape {
  readonly label: string;
  readonly rows: number;
  readonly cols: number;
  /** World units one tile covers: a board 10 units wide, a log 12, a tile 14 by 8. */
  readonly scale: number;
}

export const BOARDS: Record<BoardMaterial, BoardShape> = {
  plank: { label: "planks", rows: 12, cols: 1, scale: 120 },
  log: { label: "logs", rows: 10, cols: 1, scale: 120 },
  "roof-tile": { label: "roof tiles", rows: 14, cols: 8, scale: 112 },
};

/**
 * Packed earth and deck snow: the natural set's dirt and snow tinted to
 * the deck's body, so they lie lighter than the ground they stand over.
 */
export function deckNatural(material: "earth" | "snow", tones: BiomeTones): NaturalShape {
  const body = deckBody(material, tones);
  return material === "earth"
    ? {
        ...NATURAL.dirt,
        label: "packed earth",
        base: shade(body, 0.12),
        alt: lighter(body, 0.14),
        dark: shade(body, 0.5),
        hi: lighter(body, 0.35),
        drift: 1,
        sheen: 0.6,
        stones: { n: 110, size: 3 },
        grains: 0.09,
        scale: 192,
      }
    : {
        ...NATURAL.snow,
        label: "deck snow",
        base: mixColour(body, SNOW_SHADE, 0.5),
        alt: lighter(body, 0.4),
        dark: SNOW_SHADE,
        hi: 0xffffff,
        scale: 192,
      };
}
