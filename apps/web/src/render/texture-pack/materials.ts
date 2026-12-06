import type { AscentAct, Biome } from "@vibewars/game-maps/schema";

import {
  ACT_DECK_STONE,
  grade,
  mix as mixColour,
  shade,
  tonesOf,
  type BiomeTones,
} from "../arena-palette.js";

/**
 * The gothic texture pack's materials (#4309, study #4291,
 * docs/art/texture-pack-study.md): per biome a floor, a wall top and a
 * wall face, each a plain description that `bakeTile` turns into a tile,
 * and the natural grounds a floor wears in patches. The colours come from
 * the arena's biome tones in the gothic grade, so a retinted biome
 * retints its textures.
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

/** How a tile is cut into cells: stones, courses of blocks, or none. */
export type Pattern =
  | { readonly kind: "voronoi"; readonly n: number; readonly jitter: number; readonly hex?: true }
  | {
      readonly kind: "course";
      readonly rows: number;
      readonly cols: number;
      readonly stagger: boolean;
    }
  | { readonly kind: "none" };

/** Sand and snow drift: a warped sine. */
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
  readonly ripple?: Ripple;
  readonly pebbles?: true;
  /** Darkens the slot's palette: snow and coast floors, so marks still read on them. */
  readonly lift?: number;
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

export type Slot = "floor" | "top" | "face";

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
export const MATERIALS: Record<Biome, { readonly label: string } & Record<Slot, MaterialShape>> = {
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

/**
 * The full material of one slot of one biome, varied as one map. On the
 * Heroes' Ascent the act's ground and rock tint it (#3618), as they tint
 * the rest of the map, so Hall of Heroes stays pale stone.
 */
export function material(
  biome: Biome,
  slot: Slot,
  variant: MapVariant,
  ascentAct: AscentAct | null,
): Material {
  const d = MATERIALS[biome][slot];
  const t = tonesOf(biome, ascentAct);
  const tone = slot === "floor" ? t.ground : t.rock;
  const lift = (slot === "face" ? 0.52 : 1) * (d.lift ?? 1);
  return {
    ...d,
    palette: palette(tone, t.plant, lift),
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

/** Scattered short strokes: grass blades, or leaves when `wide`. */
export interface Blades {
  readonly n: number;
  readonly len: number;
  readonly hi: number;
  readonly dark: number;
  readonly wide?: true;
}

/**
 * A natural ground: colours plus how its detail is scattered. `blades` draw
 * short strokes, `grains` single bright or dark texels, `stones` small lit
 * pebbles, `drift` large soft light/dark swells, `sheen` wet blotches.
 */
export interface NaturalShape {
  readonly label: string;
  readonly base: number;
  readonly alt: number;
  readonly dark: number;
  readonly hi: number;
  readonly drift: number;
  readonly blades?: Blades;
  readonly stones?: { readonly n: number; readonly size: number };
  readonly ripple?: Ripple;
  readonly sheen?: number;
  readonly grains: number;
  /** World units one tile covers. */
  readonly scale: number;
}

export type NaturalKind =
  "grass" | "dirt" | "sand" | "snow" | "frost" | "gravel" | "mud" | "leaves" | "ash" | "moss";

export const NATURAL: Record<NaturalKind, NaturalShape> = {
  grass: {
    label: "grass",
    base: 0x2f3d24,
    alt: 0x4a5a2c,
    dark: 0x1c2616,
    hi: 0x7a8a40,
    drift: 0.5,
    blades: { n: 900, len: 5, hi: 0.55, dark: 0.35 },
    grains: 0.01,
    scale: 256,
  },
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
  sand: {
    label: "sand",
    base: 0x8a7a58,
    alt: 0xa89870,
    dark: 0x5e5238,
    hi: 0xc8b88c,
    drift: 0.35,
    ripple: { waves: 5, amp: 0.05 },
    grains: 0.12,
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
  // Wind-scoured snow, paler and bluer than the drifts it patches: a snow
  // floor varies in light, never in umber smudges (#4859).
  frost: {
    label: "wind-scoured snow",
    base: 0xaebccb,
    alt: 0xd0d9e2,
    dark: 0x8494a8,
    hi: 0xf4f7fa,
    drift: 0.45,
    ripple: { waves: 5, amp: 0.04 },
    grains: 0.03,
    scale: 256,
  },
  gravel: {
    label: "gravel",
    base: 0x585650,
    alt: 0x7a766c,
    dark: 0x2c2a26,
    hi: 0xa09a8c,
    drift: 0.3,
    stones: { n: 260, size: 2.2 },
    grains: 0.08,
    scale: 256,
  },
  mud: {
    label: "mud",
    base: 0x33291f,
    alt: 0x4a3c2c,
    dark: 0x1a1410,
    hi: 0x6a5a48,
    drift: 0.8,
    sheen: 0.5,
    stones: { n: 20, size: 2 },
    grains: 0.02,
    scale: 256,
  },
  leaves: {
    label: "leaf litter",
    base: 0x33301c,
    alt: 0x5a4a24,
    dark: 0x1c1a10,
    hi: 0x8a6a30,
    drift: 0.55,
    blades: { n: 520, len: 3, hi: 0.5, dark: 0.45, wide: true },
    grains: 0.03,
    scale: 256,
  },
  ash: {
    label: "ash and cinder",
    base: 0x2a2724,
    alt: 0x45403a,
    dark: 0x141210,
    hi: 0x6a645a,
    drift: 0.7,
    stones: { n: 90, size: 1.8 },
    grains: 0.1,
    scale: 256,
  },
  moss: {
    label: "moss and stone",
    base: 0x2c3626,
    alt: 0x45553a,
    dark: 0x161e14,
    hi: 0x6a7a50,
    drift: 0.8,
    stones: { n: 40, size: 2.6 },
    blades: { n: 300, len: 3, hi: 0.5, dark: 0.3 },
    grains: 0.02,
    scale: 256,
  },
};

/**
 * Which two natural covers a biome's floor wears, and how much of the
 * ground each takes. `fine` is the share of a fine field in where the
 * cover thins, and `fade` the width of its edge: wilds and desert open
 * in small soft gaps, not one dark blob hundreds of units across (#4806).
 * Snow lies whole (an amount past 2.07 leaves no floor): its floor, river
 * ice, is a tenth of the snow's luminance and read as a smudge in any gap
 * (#4859).
 */
export const COVER: Record<
  Biome,
  {
    readonly a: NaturalKind;
    readonly b: NaturalKind;
    readonly amount: number;
    readonly fine: number;
    readonly fade: number;
  }
> = {
  hall: { a: "moss", b: "dirt", amount: 0.22, fine: 0, fade: 0.1 },
  heights: { a: "grass", b: "gravel", amount: 0.5, fine: 0, fade: 0.1 },
  wilds: { a: "grass", b: "dirt", amount: 0.9, fine: 0.75, fade: 0.2 },
  desert: { a: "sand", b: "gravel", amount: 0.95, fine: 0.75, fade: 0.2 },
  volcanic: { a: "ash", b: "gravel", amount: 0.75, fine: 0, fade: 0.1 },
  snow: { a: "snow", b: "frost", amount: 2.1, fine: 0, fade: 0.1 },
  marsh: { a: "mud", b: "grass", amount: 0.85, fine: 0, fade: 0.1 },
  jungle: { a: "leaves", b: "grass", amount: 0.85, fine: 0, fade: 0.1 },
  coast: { a: "sand", b: "grass", amount: 0.8, fine: 0, fade: 0.1 },
  cavern: { a: "gravel", b: "dirt", amount: 0.6, fine: 0, fade: 0.1 },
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
