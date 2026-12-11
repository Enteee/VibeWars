import type {
  AscentAct,
  Biome,
  DeckLook,
  OverhangLook,
  PavingLook,
  TransitionLook,
} from "@vibewars/game-maps/schema";

/** Shaded toward black by `share`, 0 to 1. */
export function shade(colour: number, share: number): number {
  const channel = (at: number): number => Math.round(((colour >> at) & 0xff) * (1 - share)) << at;
  return channel(16) | channel(8) | channel(0);
}

/**
 * The Grim gothic grade (#4056, docs/art/visual-style.md §1): every world
 * material's lightness pushed away from mid-grey by `contrast` and scaled
 * by `value`, and its chroma scaled by `saturation` in the darks, rising to
 * whole from `chromaKept`'s low to its high lightness, so each biome keeps its
 * hues, its darks greyer and its light warm tones (sand) as warm. Calibrated once, on the hall: its floor and
 * wall top land within six points of the mock's 0x3a3834 and 0x5e5a54. Hazards, gameplay
 * marks, water, fire and bodies are never graded (§6).
 */
export const GOTHIC_GRADE = {
  value: 0.94,
  saturation: 0.6,
  contrast: 1.08,
  chromaKept: { low: 0.45, high: 0.75 },
} as const;

/** `colour` in the gothic grade: black stays black, and lighter is always lighter. */
export function grade(colour: number): number {
  const r = ((colour >> 16) & 0xff) / 255;
  const g = ((colour >> 8) & 0xff) / 255;
  const b = (colour & 0xff) / 255;
  const high = Math.max(r, g, b);
  const low = Math.min(r, g, b);
  const lightness = (high + low) / 2;
  const chroma = high - low;
  const hue =
    chroma === 0
      ? 0
      : high === r
        ? ((g - b) / chroma + 6) % 6
        : high === g
          ? (b - r) / chroma + 2
          : (r - g) / chroma + 4;
  // value · contrast > 1, so two tones end further apart than they began: darker, never flatter.
  const l = Math.max(
    0,
    Math.min(1, GOTHIC_GRADE.value * (0.5 + GOTHIC_GRADE.contrast * (lightness - 0.5))),
  );
  // Its chroma, not its HSL saturation, is scaled, so a darkened tone grows no brighter hue;
  // a light one keeps more of it (smoothstep), so sand stays sand.
  const { low: from, high: to } = GOTHIC_GRADE.chromaKept;
  const rise = Math.max(0, Math.min(1, (lightness - from) / (to - from)));
  const kept =
    GOTHIC_GRADE.saturation + (1 - GOTHIC_GRADE.saturation) * rise * rise * (3 - 2 * rise);
  const reach = Math.min(chroma * kept, 2 * Math.min(l, 1 - l)) / 2;
  // Back from hue, saturation and lightness, as CSS does.
  const channel = (n: number): number => {
    const k = (n + hue * 2) % 12;
    return Math.round((l - reach * Math.max(-1, Math.min(k - 3, 9 - k, 1))) * 255);
  };
  return (channel(0) << 16) | (channel(8) << 8) | channel(4);
}

/** A look's colours: each one, a pair of them, or `undefined` where there is none. */
type GradedColours<Look> = {
  readonly [Slot in keyof Look]: number | readonly number[] | undefined;
};

/** `colours`, each in the gothic grade. */
function gradeAll<Look extends GradedColours<Look>>(colours: Look): Look {
  return Object.fromEntries(
    Object.entries<number | readonly number[] | undefined>(colours).map(([slot, colour]) => [
      slot,
      colour === undefined
        ? undefined
        : typeof colour === "number"
          ? grade(colour)
          : colour.map(grade),
    ]),
  ) as Look;
}

/** Each look of `looks` in the gothic grade. */
function gradeEach<Look extends string, LookColours extends GradedColours<LookColours>>(
  looks: Record<Look, LookColours>,
): Record<Look, LookColours> {
  return Object.fromEntries(
    (Object.keys(looks) as Look[]).map((look) => [look, gradeAll(looks[look])]),
  ) as Record<Look, LookColours>;
}

/** The arena's static colours. */
export interface ArenaPalette {
  /** The ground's fill; `undefined` leaves the scene's background showing. */
  readonly floor: number | undefined;
  readonly wallTop: number;
  readonly wallFace: number;
  readonly wallLit: number;
  readonly wallStroke: number;
  readonly support: number;
  readonly deckTop: number;
  readonly plank: number;
  readonly slab: number;
  readonly rampTop: number;
  readonly rampPanel: number;
  readonly rampChevron: number;
}

/** The gothic outline (#4056, visual-style §4): round every wall top, deck edge and cover cap, in every biome. */
export const WALL_STROKE = 0x08080a;
/** The scene's background, past the arena: the ground of a flat map, which has no floor fill. */
export const ARENA_BACKGROUND = 0x0a0b0d;

/** `palette` in the gothic grade, outlined in `WALL_STROKE`. */
function gradePalette(palette: ArenaPalette): ArenaPalette {
  return { ...gradeAll(palette), wallStroke: WALL_STROKE };
}

/** Direction D: docs/art/art-direction.md, "2.5D: Graphic layers". */
const GRAPHIC_LAYERS: ArenaPalette = {
  floor: 0x26303f,
  wallTop: 0x4b5a70,
  wallFace: shade(0x4b5a70, 0.4),
  wallLit: 0xa9bbd0,
  wallStroke: WALL_STROKE,
  support: shade(0x62748c, 0.3),
  deckTop: 0xa0b2c7,
  plank: shade(0xa0b2c7, 0.15),
  slab: shade(0x8fa4bd, 0.4),
  rampTop: 0xa9bbd0,
  rampPanel: shade(0xa9bbd0, 0.15),
  rampChevron: 0x4b5a70,
};

/** The colours of a map, of one layer or many (#4824): its biome's materials. */
export function arenaPalette(map: MapLook): ArenaPalette {
  return materialsOf(map).palette;
}

export const DECK_SHADOW = { colour: 0x080b10, alpha: 0.55, offset: 32 };
/**
 * The shade under an awning, lean-to or canopy (#3293): softer than a
 * deck's, laid twice, the second nearer, so its edge blurs.
 */
export const OVERHANG_SHADE = { colour: 0x080b10, alpha: 0.2, offsets: [6, 14] } as const;
export const DECK_TINT = { colour: 0x0d131c, alpha: 0.55 };
/**
 * The dark mouth on the ground under a gallery's way in (#4591): bands
 * `depth` deep out from its edge, each lighter than the last.
 */
export const GALLERY_MOUTH = { colour: 0x14100c, alphas: [0.7, 0.45, 0.2], depth: 70 } as const;
export const DECK_LIP = 0xffffff;

/**
 * How much darker a pit's floor is than the ground (#4037), one value for
 * every biome. The light map multiplies over it too, so a darker floor
 * ends near black on a dark biome at dusk, whatever lights the map.
 */
export const PIT_FLOOR_SHADE = 0.2;

/**
 * A pit (#2973): its floor, and a tunnel's (#3329), `PIT_FLOOR_SHADE`
 * darker than the ground, in the biome's tone, so the light in it warms a
 * floor and not a void.
 */
export function pitFloor(palette: ArenaPalette): number {
  return shade(palette.floor ?? ARENA_BACKGROUND, PIT_FLOOR_SHADE);
}
/** Its far wall: the biome's rock, darker still. */
export function pitWall(palette: ArenaPalette): number {
  return shade(palette.wallTop, 0.6);
}
/**
 * How far a pit's lit lip (#5137) is lifted from the ground toward white:
 * the ground's own highlight, in its hue, never a grey frame.
 */
const PIT_LIP_LIFT = 0.22;

/** A pit's rim where the light falls on it (#5137): the ground, `PIT_LIP_LIFT` lighter. */
export function pitLip(palette: ArenaPalette): number {
  return mix(palette.floor ?? ARENA_BACKGROUND, 0xffffff, PIT_LIP_LIFT);
}
/** `colour`, shaded until it is no lighter than `than`. */
function noLighter(colour: number, than: number): number {
  const luma = (c: number): number =>
    0.2126 * (c >> 16) + 0.7152 * ((c >> 8) & 0xff) + 0.0722 * (c & 0xff);
  const [own, cap] = [luma(colour), luma(than)];
  return own <= cap ? colour : shade(colour, 1 - cap / own);
}
/**
 * A ramp or stair down into a pit, under env2 (#5137): its treads
 * `PIT_FLOOR_SHADE` darker than its own stone at the head, and never
 * lighter than the ground at the rim, to the pit's floor at the foot
 * (`rampChevron`, the riser's colour), its sides the pit's wall, so the
 * hole reads darker than the ground round it.
 */
export function pitRampPalette(palette: ArenaPalette): ArenaPalette {
  const ground = palette.floor ?? ARENA_BACKGROUND;
  return {
    ...palette,
    rampTop: noLighter(shade(palette.rampTop, PIT_FLOOR_SHADE), ground),
    rampPanel: noLighter(shade(palette.rampPanel, PIT_FLOOR_SHADE), ground),
    rampChevron: pitFloor(palette),
    slab: pitWall(palette),
  };
}
/**
 * How much darker than the floor a tunnel's mouth is (#4380): dark enough
 * to read as an opening into shade under its rim, never a hole into nothing.
 */
const TUNNEL_MOUTH_SHADE = 0.3;

/** Where a tunnel leaves a pit: the floor's tone `TUNNEL_MOUTH_SHADE` darker, so it reads as a way in. */
export function tunnelMouth(palette: ArenaPalette): number {
  return shade(palette.floor ?? ARENA_BACKGROUND, TUNNEL_MOUTH_SHADE);
}

/**
 * A tunnel's mouth in a pit, step by step from the pit's floor to its wall
 * (#4814): each step's black over whatever is under it, so it darkens into
 * the rock from the ramp's own tone, pale or dark, black-grey and never the
 * blue of deep water.
 */
export const TUNNEL_MOUTH_STEPS = [0.24, 0.45, 0.64, 0.78, 0.89] as const;

/**
 * How a depth of water looks (#2984, #4058): line widths are CSS px. Deep
 * water sits a pit wall below the floor behind a stone lip, in the
 * biome's colours; `rings` fills darken it toward the middle. `cell` tints
 * the liquid cells' light network over it.
 */
export interface WaterLook {
  readonly fill: number;
  readonly fillAlpha: number;
  readonly rings: number;
  readonly ring: number;
  readonly ringAlpha: number;
  /** Deep water's lip and sunk wall; shallow water has none, its bank is foam (#4311). */
  readonly lip: boolean;
  readonly ripple: number;
  readonly rippleAlpha: number;
  readonly cell: number;
  readonly cellAlpha: number;
}

/**
 * Deep water is dark, still and opaque, sunk behind a stone lip: it
 * cannot be walked. Shallow is the same hue, lighter and see-through, the
 * floor showing, with no lip. They differ by value and edge, not by hue
 * (docs/art/art-direction.md). The hue is the same in every biome.
 */
export const WATER_LOOK: Record<"deep" | "shallow", WaterLook> = {
  deep: {
    fill: 0x0e2228,
    fillAlpha: 1,
    rings: 4,
    ring: 0x040c10,
    ringAlpha: 0.3,
    lip: true,
    ripple: 0xb4d2dc,
    rippleAlpha: 0.35,
    cell: 0x3c6a78,
    cellAlpha: 0.2,
  },
  shallow: {
    fill: 0x5ea8b8,
    fillAlpha: 0.5,
    rings: 0,
    ring: 0x040c10,
    ringAlpha: 0,
    lip: false,
    ripple: 0xd2ecf2,
    rippleAlpha: 0.4,
    cell: 0x8cc0cc,
    cellAlpha: 0.14,
  },
};

/**
 * A torch's or fire's mark (#2989): a dark stand under a bright flame, so
 * the flame reads by value against the floor and the light pool around it.
 */
export const LIGHT_MARK_LOOK = {
  stand: 0x2a2018,
  stone: 0x5a5650,
  flame: 0xffb347,
  core: 0xfff1c4,
  /** A brazier's iron (#3504): its side, its rim where its own fire lights it, and its 2 px outline. */
  iron: 0x3a3430,
  ironRim: 0x7a6250,
  outline: 0x120e0c,
  /** A brazier's coals and flame: fire colours (docs/art/visual-style.md §2). */
  coals: 0xff9040,
  blaze: 0xffd23d,
  /** The contact shadow under a brazier, and how dark. */
  shadow: 0x000000,
  shadowAlpha: 0.35,
};

/**
 * A switch's lever (#3025, #3053, docs/art/3053-hazards.md): a stone base
 * and a wooden arm, which reads by its angle, standing or lying; its knob
 * is brass while up, with a small brass glow, and dull grey once thrown.
 */
export const SWITCH_MARK_LOOK = {
  base: 0x827b70,
  baseFace: shade(0x827b70, 0.4),
  outline: 0x23211d,
  arm: 0x8a5a2a,
  armEdge: 0x3a2412,
  knobUp: 0xe8c27a,
  knobDown: 0x6a6560,
  shadow: 0x0b0a08,
};

/**
 * A portal (#3030, docs/art/3030-world-elements.md): ten rune stones round
 * a swirl dish. On, the dish swirls aqua round a white core, the runes
 * glow and a wisp rises; off, the dish is dark under a dashed grey ring
 * and the runes are dead. Aqua is help-class, never a harmful hue.
 */
export const TELEPORT_MARK_LOOK = {
  stone: 0x827b70,
  stoneFace: 0x6f695f,
  stoneTop: 0xc4bdb0,
  outline: 0x23211d,
  dish: 0x12161d,
  swirl: 0x5fe0d0,
  core: 0xffffff,
  offRing: 0x6a6f78,
  shadow: 0x0b0a08,
};

/**
 * A gate's door (#3061, #3053, docs/art/3053-hazards.md): oak leaves in an
 * iron frame, with iron bands and a brass knob; open, the leaves stand
 * swung back against the walls over a dark sill. Its pressure plate is
 * stone, sinking when held, its ring brass.
 */
export const GATE_DOOR_LOOK = {
  body: 0x7a4e26,
  face: shade(0x7a4e26, 0.4),
  lit: 0xa8743e,
  edge: 0x3b4759,
  band: 0x2a2a30,
  knob: 0xe8c27a,
  sill: 0x14161a,
  plate: 0x8f887b,
  plateFace: 0x4d4943,
  plateOutline: 0x23211d,
  plateHeld: 0x6f695f,
};

/**
 * The cloud a drawbridge throws up as it lands (#4582): canyon dirt in
 * shadow, and its top caught warm by the canyon light.
 */
export const BRIDGE_DUST_LOOK = {
  dust: 0x8a7457,
  lit: 0xd8b98a,
};

/** A switched deck (#3068) gone down or giving way: its cracks, its holes, the chains and frayed rope. */
export const SWITCHED_DECK_LOOK = {
  crack: 0x1c2330,
  hole: 0x0b0e14,
  chain: 0x8a8f99,
  fray: 0xd9a54a,
};

/**
 * The holy chamber's back door (#4554, docs/art/4517-canyon-chamber-study.md §4):
 * a pale stone slab, a gold cross and ring inlaid, that sinks open on a
 * dark doorway. Not oak, not iron, so it never reads as the drawbridge.
 */
export const SHRINE_DOOR_LOOK = {
  body: 0xc9b98f,
  face: shade(0xc9b98f, 0.4),
  lit: 0xe8dcb8,
  edge: 0x5c5038,
  gold: 0xffcc4d,
  dark: 0x0b0e14,
};

/** A portcullis (#3068): an iron grid in a stone arch, and the dark it closes. */
export const GATE_PORTCULLIS_LOOK = {
  iron: 0x7a8aa4,
  ironShade: 0x4a5568,
  dark: 0x0b0e14,
};

/** How a breakable wall's face is laid (#3370): dressed blocks, small bricks, a sheet of ice, or field stones. */
export type BreakableCourses = "blocks" | "bricks" | "ice" | "fieldstone";

/** A breakable wall's material (#3370): its stone, its cracks, and what it falls to. */
export interface BreakableLook {
  readonly courses: BreakableCourses;
  readonly top: number;
  readonly face: number;
  readonly lit: number;
  /** The joints between its blocks, or the strata in its ice. */
  readonly mortar: number;
  readonly edge: number;
  readonly crack: number;
  /** What glows in its cracks once it is badly hurt; `undefined` where nothing does. */
  readonly glow: number | undefined;
  /** Moss on its top and upper face; `undefined` where none grows. */
  readonly moss: number | undefined;
  readonly rubble: number;
  readonly rubbleFace: number;
  readonly dust: number;
  readonly shadow: number;
}

/**
 * A breakable wall of chiselled stone (#3031, docs/art/3030-world-elements.md),
 * warmer than a map wall's blue-grey, so it reads as one that can break:
 * the hall's and the heights' look, and every map of one layer's.
 */
export const BREAKABLE_WALL_LOOK: BreakableLook = {
  courses: "blocks",
  top: 0xa69f92,
  face: 0x6f695f,
  lit: 0xc4bdb0,
  mortar: 0x4d4943,
  edge: 0x23211d,
  crack: 0x17150f,
  glow: undefined,
  moss: undefined,
  rubble: 0x8f887b,
  rubbleFace: 0x5e5850,
  dust: 0x9a948a,
  shadow: 0x0b0a08,
};

/**
 * An energy barrier (#3031, docs/art/3030-world-elements.md): two slate
 * posts with aqua lamps and, closed, a shimmering aqua curtain between
 * them with bright edges; open, the posts and a faint dashed ghost.
 */
export const BARRIER_LOOK = {
  post: 0x4b5a70,
  postTop: 0x6a7c96,
  postEdge: 0x1c222b,
  lamp: 0x5fe0d0,
  curtain: 0x5fe0d0,
  edge: 0xc8fff6,
  ghost: 0x5fe0d0,
};

/** What a deck of one look is built of (#3067): its top, the lines on it, its face, its edge. */
export interface DeckLookColours {
  readonly top: number;
  readonly detail: number;
  readonly side: number;
  /** A parapet's or a railing's top, or a terrace's grass lip. */
  readonly edgeTop: number;
  /** A parapet's face, a railing's posts, or a gallery's lintel. */
  readonly edgeFace: number;
  /** Piers and posts down to the layer below. */
  readonly support: number;
}

/** Each deck look's materials in the hall (#3067): stone and steel, earth and moss, wood. */
const DECK_LOOK: Record<DeckLook, DeckLookColours> = {
  platform: {
    top: GRAPHIC_LAYERS.deckTop,
    detail: GRAPHIC_LAYERS.plank,
    side: GRAPHIC_LAYERS.slab,
    edgeTop: GRAPHIC_LAYERS.wallLit,
    edgeFace: GRAPHIC_LAYERS.wallFace,
    support: GRAPHIC_LAYERS.support,
  },
  tower: {
    top: 0x9aa6b4,
    detail: shade(0x9aa6b4, 0.22),
    side: 0x5c6a7c,
    edgeTop: 0xb8c5d4,
    edgeFace: shade(0x5c6a7c, 0.25),
    support: shade(0x5c6a7c, 0.35),
  },
  "wall-walk": {
    top: 0x8e9cae,
    detail: shade(0x8e9cae, 0.2),
    side: shade(0x4b5a70, 0.4),
    edgeTop: 0xa9bbd0,
    edgeFace: 0x4b5a70,
    support: shade(0x4b5a70, 0.4),
  },
  terrace: {
    top: 0x6b6448,
    detail: 0x4f5e3c,
    side: 0x5a4630,
    edgeTop: 0x6f8350,
    edgeFace: shade(0x5a4630, 0.3),
    support: shade(0x5a4630, 0.3),
  },
  "bridge-stone": {
    top: 0xaeb2b4,
    detail: shade(0xaeb2b4, 0.2),
    side: 0x6f695f,
    edgeTop: 0xc4bdb0,
    edgeFace: 0x827b70,
    support: shade(0x6f695f, 0.2),
  },
  "bridge-plank": {
    top: 0x8a6a46,
    detail: shade(0x8a6a46, 0.35),
    side: shade(0x8a6a46, 0.5),
    edgeTop: 0xc2ab7e,
    edgeFace: 0x3a2a1a,
    support: 0x3a2a1a,
  },
  "bridge-log": {
    top: 0x7a5e40,
    detail: shade(0x7a5e40, 0.3),
    side: shade(0x7a5e40, 0.5),
    edgeTop: 0x9d8160,
    edgeFace: shade(0x7a5e40, 0.6),
    support: shade(0x7a5e40, 0.6),
  },
  ledge: {
    top: 0x6b7a90,
    detail: shade(0x6b7a90, 0.2),
    side: 0x3a4658,
    edgeTop: 0x8e9db2,
    edgeFace: shade(0x3a4658, 0.3),
    support: shade(0x3a4658, 0.3),
  },
  /** Snow lying deep on a bank or a ridge (#3286): pale, rock in its face and showing through. */
  drift: {
    top: 0xb4c4d6,
    detail: shade(0xb4c4d6, 0.14),
    side: 0x5c6a7c,
    edgeTop: 0xd8e2ee,
    edgeFace: shade(0x5c6a7c, 0.3),
    support: shade(0x5c6a7c, 0.4),
  },
  /** Masonry fallen in: the same stone as a stone bridge, weathered darker. */
  ruin: {
    top: 0x9a9588,
    detail: shade(0x9a9588, 0.25),
    side: 0x5f5a50,
    edgeTop: 0xb4ae9f,
    edgeFace: shade(0x5f5a50, 0.3),
    support: shade(0x5f5a50, 0.4),
  },
  /** Rock, its opening `support`: the dark under it. */
  arch: {
    top: 0x7e8796,
    detail: shade(0x7e8796, 0.2),
    side: 0x4a5262,
    edgeTop: 0x9aa5b6,
    edgeFace: shade(0x4a5262, 0.3),
    support: 0x161a21,
  },
  /** Masonry with merlons; its passage `support`, its grid `edgeTop` iron. */
  "gatehouse-roof": {
    top: 0xa6b4c6,
    detail: shade(0xa6b4c6, 0.2),
    side: 0x5a6676,
    edgeTop: 0x8c96a4,
    edgeFace: shade(0x5a6676, 0.25),
    support: 0x161a21,
  },
  /** Plaster: warm and desaturated, not danger orange; its door `support`. */
  rooftop: {
    top: 0xb5a98f,
    detail: shade(0xb5a98f, 0.2),
    side: 0x6a604f,
    edgeTop: 0xcfc4aa,
    edgeFace: shade(0x6a604f, 0.3),
    support: 0x2a2219,
  },
  pier: {
    top: 0x8f7150,
    detail: shade(0x8f7150, 0.35),
    side: shade(0x8f7150, 0.45),
    edgeTop: 0xb39572,
    edgeFace: 0x3a2a1a,
    support: 0x3a2a1a,
  },
  /** Two tiers of stone; `edgeTop` the brass of a lever's, though a plinth draws no edge or ring (#4804). */
  plinth: {
    top: 0xa9adb4,
    detail: shade(0xa9adb4, 0.22),
    side: 0x5d6470,
    edgeTop: 0xe8c27a,
    edgeFace: shade(0x5d6470, 0.25),
    support: 0x7d8592,
  },
  /**
   * High ground walked under (#4591): pale lit stone, the lightest big
   * shape about it, its lip lighter still, a dark retaining face, and a
   * pale-gold lintel over its way in.
   */
  gallery: {
    top: 0xa8977c,
    detail: 0x8a7a62,
    side: 0x3a2f26,
    edgeTop: 0xd0c0a0,
    edgeFace: 0xd9c27a,
    support: 0x14100c,
  },
};

/** What a transition of one look is built of (#3067): its slope, its treads and risers. */
export interface TransitionLookColours {
  readonly top: number;
  /** A ramp's panels, a stair's lit nosing, a ladder's rungs. */
  readonly step: number;
  /** A ramp's chevrons, a stair's riser, a ladder's rails. */
  readonly riser: number;
  readonly side: number;
}

/** Each transition look's materials in the hall (#3067). */
const TRANSITION_LOOK: Record<TransitionLook, TransitionLookColours> = {
  ramp: {
    top: GRAPHIC_LAYERS.rampTop,
    step: GRAPHIC_LAYERS.rampPanel,
    riser: GRAPHIC_LAYERS.rampChevron,
    side: GRAPHIC_LAYERS.slab,
  },
  stairs: { top: 0xa2aebd, step: 0xccd6e2, riser: 0x56637a, side: GRAPHIC_LAYERS.slab },
  "stairs-landing": { top: 0xa8b4c3, step: 0xccd6e2, riser: 0x56637a, side: GRAPHIC_LAYERS.slab },
  ladder: { top: 0x2c3442, step: 0xa07a4c, riser: 0x6a4a2a, side: shade(0x2c3442, 0.3) },
  "rough-steps": { top: 0x6f6a58, step: 0x8f8a72, riser: 0x433e30, side: 0x4a4436 },
  /** Plank platform, brass chains and chevrons, an iron frame (#3079, docs/art/3079-lift.md). */
  lift: { top: 0xa07a48, step: 0xd4a843, riser: 0x7a8aa4, side: 0x4a3320 },
};

/** A biome's base tones (#3172, docs/art/visual-style.md §1). */
export interface BiomeTones {
  readonly ground: number;
  /** Walls, cliffs, ledges: rock as it stands. */
  readonly rock: number;
  /** Decks, stairs and masonry: dressed stone, and the light on its edges. */
  readonly stone: number;
  readonly wood: number;
  readonly earth: number;
  /** Moss and grass. */
  readonly plant: number;
}

/** What one colour of the hall's is made of: `kept` is the same in every biome, as brass and iron are. */
type Material = keyof BiomeTones | "kept";

/** The hall's tones, which every other biome's colours are tinted from. */
const HALL_TONES: BiomeTones = {
  ground: GRAPHIC_LAYERS.floor ?? ARENA_BACKGROUND,
  rock: GRAPHIC_LAYERS.wallTop,
  stone: GRAPHIC_LAYERS.deckTop,
  wood: 0x8a6a46,
  earth: 0x5a4630,
  plant: 0x4f5e3c,
};

/** Each biome's tones; the heights are the hall's until their maps are rebuilt (#3064). */
export const BIOME_TONES: Record<Biome, BiomeTones> = {
  hall: HALL_TONES,
  heights: HALL_TONES,
  /** Moss on dark earth (#3071): the hall's dressed stone and wood, built in a wood. */
  wilds: {
    ...HALL_TONES,
    ground: 0x3b3f2a,
    rock: 0x5b5f58,
  },
  /** Warm sandstone, desaturated so danger orange and yellow stay the loudest warm things. */
  desert: {
    ground: 0x5e5441,
    rock: 0x6e6252,
    stone: 0xc2b296,
    wood: 0x8a6a46,
    earth: 0x6e5a40,
    /** Dry scrub: green would be nature's. */
    plant: 0x6a6448,
  },
  /**
   * A cooling crust of basalt and ash (#3225): near-black, a breath warm,
   * so the lava on it is by far the hottest thing on the ground.
   */
  volcanic: {
    ground: 0x2b2421,
    rock: 0x4a4340,
    stone: 0x8c827a,
    /** Charred. */
    wood: 0x5e4632,
    earth: 0x4a3426,
    /** Ash-choked scrub. */
    plant: 0x5a5444,
  },
  /**
   * A frozen river (#3286, docs/art/3072-frozen-crossing.md): neutral greys,
   * the river ice a breath cooler, kept mid-grey so the friend blue holds on it.
   */
  snow: {
    /** River ice: the floor that shows, the banks being decks. */
    ground: 0x7d8a8e,
    rock: 0x4d4a4a,
    stone: 0x9ea4ab,
    wood: 0x7a6248,
    /** Thaw slush. */
    earth: 0x6a6050,
    plant: 0x6a6a58,
  },
  /**
   * A dark river ford (#3434, docs/art/3074-blackwater-ford.md): the wilds'
   * dark ground a little cooler, dry olive reed and silt, all low chroma.
   */
  marsh: {
    ...HALL_TONES,
    ground: 0x2a3430,
    rock: 0x54594f,
    /** Silt. */
    earth: 0x4a4034,
    /** Dry reed: green would be nature's. */
    plant: 0x5c5a3a,
  },
  /**
   * Overgrown temple ruins (#3436, docs/art/3074-jungle-ruins.md): a dark wet
   * floor with mossy grey stone, olive vine and clay, all low chroma, so the
   * nature green and the friend blue stay the loudest things.
   */
  jungle: {
    ...HALL_TONES,
    ground: 0x232c26,
    /** Mossy stone. */
    rock: 0x5a5c52,
    /** Clay. */
    earth: 0x5a4a30,
    /** Vine: olive, never nature's green. */
    plant: 0x545a38,
  },
  /**
   * An island guild hall (#3445, docs/art/3077-guild-hall-isle.md): wet sand
   * and grey sea rock with dry olive plants, beside a deep teal sea; no tone
   * near the friend blue, the foe red or the nature green.
   */
  coast: {
    ...HALL_TONES,
    /** Wet sand. */
    ground: 0x7d7358,
    /** Grey sea rock. */
    rock: 0x5b6770,
    /** Weathered pale stone. */
    stone: 0xa49c88,
    /** Driftwood. */
    wood: 0x7a6a56,
    /** Dark tide sand. */
    earth: 0x5e5644,
    /** Dry olive: green would be nature's. */
    plant: 0x6d6a3e,
  },
  /**
   * A cavern under a thin ceiling (#3444, docs/art/3077-hollow-deep.md): cold
   * slate, its only colour the violet glow of its pools, which is light, not
   * a tone. Every tone is low chroma, well away from the friend blue, the foe
   * red, the nature green and the magic violet.
   */
  cavern: {
    ground: 0x232a33,
    rock: 0x4a5260,
    /** Dressed slate: the shelves, the dais and the stairs. */
    stone: 0x8a909c,
    /** Old rope-bridge timber, grey with damp. */
    wood: 0x6a6052,
    /** Cave silt. */
    earth: 0x403428,
    /** Lichen: a dull violet grey, the glow's ghost. */
    plant: 0x4f4a5c,
  },
};

/**
 * A mire on snow (#4813, docs/art/4813-slush-swatch.png): trampled
 * meltwater over dirty snow, grey-blue, with a pale wet sheen and a little
 * grit. Never green and never bubbling: bubbles are warm mud's.
 */
export const SLUSH = {
  /** Its body, dark to light. */
  dark: 0x6b777e,
  light: 0x8a959b,
  sheen: 0xf2f8fc,
  grit: 0x4a4238,
  /** What the snow turns into just outside it: darker, so its edge reads. */
  halo: 0x3a4248,
} as const;

/**
 * Each act's ground and wall rock (#3618, §1b), laid over the biome's own
 * tones: the rest of a map's materials are tinted from them as from a biome's.
 */
export const ACT_TONES: Record<AscentAct, Pick<BiomeTones, "ground" | "rock">> = {
  /** Basalt crust. */
  volcanic: { ground: 0x2b2320, rock: 0x4a4340 },
  /** Slate. */
  underworld: { ground: 0x1f2428, rock: 0x38424a },
  /** Pale stone: the one pale floor. */
  heavenly: { ground: 0xe8dfc8, rock: 0xb9ad92 },
};

/**
 * The stone of an act's decks (#4799): its rock 30 %
 * toward white, so they are of the act and lighter than its floor. Only
 * decks take it; the act's other stone, treads too, stays the biome's.
 * Heavenly's is its rock 5 % darker (#4801): its floor bakes lighter
 * than any stone top can, so its deck is told apart by at least 0.07
 * luminance and the lip carries the height (Q292, visual-style.md §1b).
 */
export const ACT_DECK_STONE: Record<AscentAct, number> = {
  volcanic: 0x807b79,
  underworld: 0x747b80,
  heavenly: 0xb0a58a,
};

/** What each colour of the arena is made of. */
const PALETTE_MATERIAL: Record<keyof ArenaPalette, Material> = {
  floor: "ground",
  wallTop: "rock",
  wallFace: "rock",
  wallLit: "rock",
  wallStroke: "kept",
  support: "rock",
  deckTop: "stone",
  plank: "stone",
  slab: "stone",
  rampTop: "stone",
  rampPanel: "stone",
  rampChevron: "rock",
};

/** What a look is made of, and the colours of it that are something else. */
interface LookMaterial<Colours> {
  readonly of: Material;
  readonly but?: Partial<Record<keyof Colours, Material>>;
}

const DECK_MATERIAL: Record<DeckLook, LookMaterial<DeckLookColours>> = {
  platform: { of: "stone", but: { edgeFace: "rock", support: "rock" } },
  tower: { of: "stone" },
  "wall-walk": { of: "stone", but: { side: "rock", edgeFace: "rock", support: "rock" } },
  terrace: { of: "earth", but: { detail: "plant", edgeTop: "plant" } },
  "bridge-stone": { of: "stone" },
  "bridge-plank": { of: "wood" },
  "bridge-log": { of: "wood" },
  ledge: { of: "rock" },
  drift: { of: "stone", but: { side: "rock", edgeFace: "rock", support: "rock" } },
  ruin: { of: "stone" },
  arch: { of: "rock" },
  "gatehouse-roof": { of: "stone", but: { edgeTop: "kept" } },
  rooftop: { of: "earth" },
  pier: { of: "wood" },
  plinth: { of: "stone", but: { edgeTop: "kept" } },
  gallery: { of: "kept" },
};

const TRANSITION_MATERIAL: Record<TransitionLook, LookMaterial<TransitionLookColours>> = {
  ramp: { of: "stone", but: { riser: "rock" } },
  stairs: { of: "stone" },
  "stairs-landing": { of: "stone" },
  ladder: { of: "wood", but: { top: "rock", side: "rock" } },
  "rough-steps": { of: "earth" },
  lift: { of: "wood", but: { step: "kept", riser: "kept" } },
};

/** `colour`, of the hall's `material`, in `tones`: each channel scaled as the tone's is to the hall's. */
function tint(colour: number, material: Material, tones: BiomeTones): number {
  if (material === "kept") {
    return colour;
  }
  const to = tones[material];
  const from = HALL_TONES[material];
  const channel = (at: number): number =>
    Math.min(
      255,
      Math.round((((colour >> at) & 0xff) * ((to >> at) & 0xff)) / ((from >> at) & 0xff)),
    ) << at;
  return channel(16) | channel(8) | channel(0);
}

/** `colours`, each tinted as what `made` says it is made of. */
function tintAll<Colours extends { readonly [Slot in keyof Colours]: number | undefined }>(
  colours: Colours,
  made: (slot: keyof Colours) => Material,
  tones: BiomeTones,
): Colours {
  return Object.fromEntries(
    (Object.keys(colours) as (keyof Colours & string)[]).map((slot) => {
      const colour = colours[slot];
      return [slot, colour === undefined ? undefined : tint(colour, made(slot), tones)];
    }),
  ) as Colours;
}

/** A paving look laid in stones, slabs or pebbles (#3210); lava is a molten zone's ground (#3245). */
export type StonePavingLook = Exclude<PavingLook, "lava">;

/** What a paved surface of one look is made of (#3210): its bed, its stones, their lit edge, its rim. */
export interface PavingLookColours {
  /** Under and between the stones: mortar, packed sand, the dirt itself. */
  readonly bed: number;
  readonly stone: number;
  readonly light: number;
  /** The darker line round its edge and under each stone. */
  readonly rim: number;
}

/** `from` moved `share` of the way to `to`, channel by channel. */
export function mix(from: number, to: number, share: number): number {
  const channel = (at: number): number =>
    Math.round(((from >> at) & 0xff) + (((to >> at) & 0xff) - ((from >> at) & 0xff)) * share) << at;
  return channel(16) | channel(8) | channel(0);
}

/**
 * Each paving look in `tones` laid on `base` (#3210): a floor material,
 * so each colour is what it lies on, the ground or a deck's top (#4827),
 * moved part of the way to what it is laid in, never brighter than the
 * stone of a deck.
 */
function pavingColours(
  base: number,
  tones: BiomeTones,
): Record<StonePavingLook, PavingLookColours> {
  const rim = shade(base, 0.45);
  return {
    cobbles: {
      bed: shade(base, 0.25),
      stone: mix(base, tones.stone, 0.32),
      light: mix(base, tones.stone, 0.5),
      rim,
    },
    flagstones: {
      bed: shade(base, 0.3),
      stone: mix(base, tones.rock, 0.6),
      light: mix(base, tones.stone, 0.4),
      rim,
    },
    dirt: {
      bed: mix(base, tones.earth, 0.55),
      stone: mix(base, tones.rock, 0.6),
      light: mix(base, tones.earth, 0.75),
      rim,
    },
  };
}
/** An overhang look's colours (#3293): its roof, the stripes or slats or leaves on it (a stone's lit rim), and its eave. */
export interface OverhangLookColours {
  readonly roof: number;
  readonly detail: number;
  readonly eave: number;
}

/**
 * Each overhang look in `tones` (#3293): a cloth awning dyed from the
 * biome's earth and stone, a timber lean-to of its wood, a leafy canopy
 * of its plants, a fallen beam of its stone (#4717): its lit rim, its
 * shaded south face.
 */
function overhangColours(tones: BiomeTones): Record<OverhangLook, OverhangLookColours> {
  return {
    awning: {
      roof: mix(tones.earth, tones.stone, 0.55),
      detail: shade(tones.earth, 0.15),
      eave: shade(tones.earth, 0.45),
    },
    "lean-to": {
      roof: tones.wood,
      detail: shade(tones.wood, 0.35),
      eave: shade(tones.wood, 0.55),
    },
    canopy: {
      roof: tones.plant,
      detail: mix(tones.plant, tones.stone, 0.25),
      eave: shade(tones.plant, 0.5),
    },
    stone: {
      roof: tones.stone,
      detail: mix(tones.stone, 0xffffff, 0.35),
      eave: shade(tones.stone, 0.65),
    },
  };
}

/**
 * A biome's decor colours (#4013), in the gothic look (#4059): the mock's
 * hall colours tinted by what each is made of. Crates, barrels and trunks
 * are its wood, a crown and a fern its plants, a cinder drift (#4018) its
 * stone burnt to ash, a snowdrift (#4022) its ground under snow. Iron and
 * fire are the same everywhere.
 */
export interface DecorColours {
  /** A crate's or a barrel's planks, the dark bands round them, and the lines across a lid. */
  readonly wood: number;
  readonly woodBand: number;
  readonly plank: number;
  readonly trunk: number;
  /** A crown's four blobs, from the darkest, lowest one to the lightest, on top. */
  readonly leaves: readonly number[];
  readonly plant: number;
  readonly plantLit: number;
  readonly plantShade: number;
  readonly ash: number;
  readonly ashLit: number;
  readonly ashShade: number;
  /** A snowdrift's body, the light on its crest, the shade on its lee side (#4022). */
  readonly snow: number;
  readonly snowLit: number;
  readonly snowShade: number;
  /** A boulder's or a cairn's stone: its body, the light on its north-west facet, its shaded foot. */
  readonly rock: number;
  readonly rockLit: number;
  readonly rockShade: number;
  /** Old bone, and a banner's cloth and the shade in its folds. */
  readonly bone: number;
  readonly cloth: number;
  readonly clothShade: number;
  readonly iron: number;
  readonly coals: number;
  /** Fire, never graded: a cinder's glow, its brighter spark, and a flame from its foot to its tip. */
  readonly ember: number;
  readonly spark: number;
  readonly flame: readonly number[];
  /** The study's grey stone in this biome's rock (#4297): what the gothic set's colours are pulled toward. */
  readonly gothicStone: number;
}

/** How many tones a brazier's flame is stacked in, from its foot to its tip (#4059). */
const FLAME_TONES = 5;

function decorColours(tones: BiomeTones): DecorColours {
  return {
    wood: tint(0x5a4030, "wood", tones),
    woodBand: tint(0x4a3020, "wood", tones),
    plank: tint(0x5a3a1e, "wood", tones),
    trunk: tint(0x30241c, "wood", tones),
    leaves: [0, 1, 2, 3].map((k) => tint(mix(0x1c2a1c, 0x4a5a34, k / 3), "plant", tones)),
    plant: tones.plant,
    plantLit: mix(tones.plant, 0xf0f0a0, 0.25),
    plantShade: shade(tones.plant, 0.42),
    ash: mix(tones.ground, tones.stone, 0.4),
    ashLit: mix(tones.ground, tones.stone, 0.6),
    ashShade: mix(tones.ground, tones.stone, 0.15),
    snow: mix(tones.ground, 0xf0f4f7, 0.88),
    snowLit: mix(tones.ground, 0xfbfdfe, 0.95),
    snowShade: mix(tones.ground, 0xc2ceda, 0.35),
    rock: tones.rock,
    rockLit: mix(tones.rock, 0xf0ece0, 0.22),
    rockShade: shade(tones.rock, 0.4),
    bone: mix(0xc8bea4, tones.ground, 0.2),
    cloth: 0x6e2222,
    clothShade: shade(0x6e2222, 0.4),
    iron: 0x5a5450,
    coals: 0x2a1a10,
    ember: 0xe0662a,
    spark: 0xffa040,
    flame: Array.from({ length: FLAME_TONES }, (_, k) =>
      mix(0xd8401a, 0xffe890, k / (FLAME_TONES - 1)),
    ),
    gothicStone: tint(0x5b6272, "rock", tones),
  };
}

/** Decor in the gothic grade (#4059), but its fire: a flame is a light, and stays one. */
function gradeDecor(decor: DecorColours): DecorColours {
  return { ...gradeAll(decor), ember: decor.ember, spark: decor.spark, flame: decor.flame };
}

/** A map's materials (#3172): its arena's colours, and each deck, transition and paving look's. */
export interface BiomeMaterials {
  readonly palette: ArenaPalette;
  readonly deck: Record<DeckLook, DeckLookColours>;
  readonly transition: Record<TransitionLook, TransitionLookColours>;
  readonly paving: Record<StonePavingLook, PavingLookColours>;
  readonly overhang: Record<OverhangLook, OverhangLookColours>;
  readonly dressing: GroundDressingTones;
  readonly breakable: BreakableLook;
  readonly decor: DecorColours;
}

function lookColours<
  Look extends string,
  Colours extends { readonly [Slot in keyof Colours]: number | undefined },
>(
  looks: Record<Look, Colours>,
  materials: Record<Look, LookMaterial<Colours>>,
  tones: BiomeTones,
): Record<Look, Colours> {
  return Object.fromEntries(
    (Object.keys(looks) as Look[]).map((look) => {
      const { of, but } = materials[look];
      return [look, tintAll(looks[look], (slot) => but?.[slot] ?? of, tones)];
    }),
  ) as Record<Look, Colours>;
}

/** The marks scattered on a biome's ground (#3484), from its own tones. */
export interface GroundDressingTones {
  /** The biome's first mark: a crack, a pebble, a tuft, a cinder or a drift. */
  readonly mark: number;
  /** Its second: grit, stones, ripples or cracks. */
  readonly accent: number;
  /** Every mark's outline: the ground, much darker. */
  readonly outline: number;
}

function dressingTones(tones: BiomeTones, mark: number, accent: number): GroundDressingTones {
  return {
    mark,
    accent,
    outline: shade(tones.ground, 0.55),
  };
}

/**
 * Each biome's two marks (#3484, visual-style §4), from its tones: both
 * near its ground, so none reads as a signal, a pickup or a zone.
 */
const GROUND_MARKS: Record<Biome, (tones: BiomeTones) => readonly [mark: number, accent: number]> =
  {
    // Cracked flags and grit.
    hall: (tones) => [shade(tones.ground, 0.4), mix(tones.ground, tones.rock, 0.5)],
    // Pebbles of the rock, and its chips.
    heights: (tones) => [mix(tones.ground, tones.rock, 0.55), shade(tones.rock, 0.25)],
    // Grass tufts and field stones.
    wilds: (tones) => [mix(tones.plant, tones.ground, 0.25), mix(tones.ground, tones.rock, 0.55)],
    // Pebbles, and ripple lines the wind leaves.
    desert: (tones) => [mix(tones.ground, tones.rock, 0.55), mix(tones.ground, tones.stone, 0.22)],
    // Cinders and cracks in the crust: cold, never an ember.
    volcanic: (tones) => [mix(tones.ground, tones.stone, 0.3), shade(tones.ground, 0.5)],
    // Drift ridges on the ice, and its frost.
    snow: (tones) => [mix(tones.ground, tones.stone, 0.6), shade(tones.ground, 0.12)],
    // Dry reed tufts and silt patches.
    marsh: (tones) => [mix(tones.plant, tones.ground, 0.3), mix(tones.ground, tones.earth, 0.6)],
    // Vine leaves and clay crumbs.
    jungle: (tones) => [mix(tones.plant, tones.ground, 0.3), mix(tones.ground, tones.earth, 0.6)],
    // Shells and pebbles of the sea rock, and tide ripples.
    coast: (tones) => [mix(tones.ground, tones.rock, 0.55), mix(tones.ground, tones.earth, 0.6)],
    // Fallen stone chips and silt grit.
    cavern: (tones) => [mix(tones.ground, tones.rock, 0.55), mix(tones.ground, tones.earth, 0.6)],
  };

/** A biome's materials tinted from the hall's by `tones`, before the gothic grade. */
function tintedMaterials(biome: Biome, tones: BiomeTones): BiomeMaterials {
  return {
    palette: tintAll(GRAPHIC_LAYERS, (slot) => PALETTE_MATERIAL[slot], tones),
    deck: lookColours(DECK_LOOK, DECK_MATERIAL, tones),
    transition: lookColours(TRANSITION_LOOK, TRANSITION_MATERIAL, tones),
    paving: pavingColours(tones.ground, tones),
    overhang: overhangColours(tones),
    dressing: dressingTones(tones, ...GROUND_MARKS[biome](tones)),
    breakable: breakableLookOf(biome, tones),
    decor: decorColours(tones),
  };
}

/** A biome's materials, before the gothic grade: what its test compares against (#4056). */
export function ungradedMaterials(biome: Biome): BiomeMaterials {
  return tintedMaterials(biome, BIOME_TONES[biome]);
}

/** Every material in the gothic grade (#4056), decor too (#4059), here and only here. */
function biomeMaterials(biome: Biome, tones: BiomeTones): BiomeMaterials {
  const { palette, deck, transition, paving, overhang, dressing, breakable, decor } =
    tintedMaterials(biome, tones);
  return {
    palette: gradePalette(palette),
    deck: gradeEach(deck),
    transition: gradeEach(transition),
    paving: gradeEach(paving),
    overhang: gradeEach(overhang),
    dressing: gradeAll(dressing),
    breakable: gradeBreakable(breakable),
    decor: gradeDecor(decor),
  };
}

/** Each biome's materials (#3172), tinted from the hall's by its tones. */
export const BIOME: Record<Biome, BiomeMaterials> = {
  hall: biomeMaterials("hall", BIOME_TONES.hall),
  heights: biomeMaterials("heights", BIOME_TONES.heights),
  wilds: biomeMaterials("wilds", BIOME_TONES.wilds),
  desert: biomeMaterials("desert", BIOME_TONES.desert),
  volcanic: biomeMaterials("volcanic", BIOME_TONES.volcanic),
  snow: biomeMaterials("snow", BIOME_TONES.snow),
  marsh: biomeMaterials("marsh", BIOME_TONES.marsh),
  jungle: biomeMaterials("jungle", BIOME_TONES.jungle),
  coast: biomeMaterials("coast", BIOME_TONES.coast),
  cavern: biomeMaterials("cavern", BIOME_TONES.cavern),
};

/** What a map is drawn in: its biome, and the Ascent act laid over it (#3618). */
export interface MapLook {
  readonly biome: Biome;
  readonly ascentAct: AscentAct | null;
}

const ACT_MATERIALS = new Map<string, BiomeMaterials>();

/** A map's tones (#3618): its biome's, on the Heroes' Ascent with its act's ground and rock over them. */
export function tonesOf(biome: Biome, ascentAct: AscentAct | null): BiomeTones {
  return ascentAct === null
    ? BIOME_TONES[biome]
    : { ...BIOME_TONES[biome], ...ACT_TONES[ascentAct] };
}

/**
 * A map's materials (#3618): its biome's, or on the Heroes' Ascent its
 * biome's tones with its act's ground and rock laid over them, so each
 * act's floor and walls are the same whatever biome it stands on.
 */
export function materialsOf(map: MapLook): BiomeMaterials {
  const { biome, ascentAct } = map;
  if (ascentAct === null) {
    return BIOME[biome];
  }
  const key = `${biome}/${ascentAct}`;
  const known = ACT_MATERIALS.get(key);
  if (known !== undefined) {
    return known;
  }
  const materials = biomeMaterials(biome, tonesOf(biome, ascentAct));
  ACT_MATERIALS.set(key, materials);
  return materials;
}

/**
 * Each biome's breakable wall (#3370): a weaker patch of its own walls,
 * tinted from its tones. Basalt with embers in its cracks, mud brick with
 * straw-pale mortar, blue-white ice that cracks white, mossy field stone;
 * the chiselled stone elsewhere, in its rock.
 */
function breakableLookOf(biome: Biome, tones: BiomeTones): BreakableLook {
  switch (biome) {
    case "volcanic":
      return {
        courses: "blocks",
        top: mix(tones.rock, tones.stone, 0.18),
        face: shade(tones.rock, 0.08),
        lit: mix(tones.rock, tones.stone, 0.55),
        mortar: shade(tones.rock, 0.62),
        edge: shade(tones.rock, 0.8),
        crack: 0x1c0d08,
        glow: 0xe0662a,
        moss: undefined,
        rubble: mix(tones.rock, tones.stone, 0.12),
        rubbleFace: shade(tones.rock, 0.4),
        dust: mix(tones.ground, tones.stone, 0.45),
        shadow: BREAKABLE_WALL_LOOK.shadow,
      };
    case "desert":
      return {
        courses: "bricks",
        top: mix(tones.earth, tones.stone, 0.62),
        face: mix(tones.earth, tones.stone, 0.3),
        lit: mix(tones.stone, 0xffffff, 0.18),
        mortar: mix(tones.stone, 0xeee0b4, 0.55),
        edge: shade(tones.earth, 0.65),
        crack: shade(tones.earth, 0.72),
        glow: undefined,
        moss: undefined,
        rubble: mix(tones.earth, tones.stone, 0.5),
        rubbleFace: mix(tones.earth, tones.ground, 0.3),
        dust: mix(tones.stone, tones.earth, 0.4),
        shadow: BREAKABLE_WALL_LOOK.shadow,
      };
    case "snow":
      return {
        courses: "ice",
        top: mix(tones.stone, 0xd6ecfa, 0.7),
        face: mix(tones.stone, 0x7fa9c6, 0.6),
        lit: 0xf2faff,
        mortar: mix(tones.stone, 0xc4e0f2, 0.6),
        edge: mix(tones.rock, 0x2c4a60, 0.5),
        crack: 0xf4fbff,
        glow: undefined,
        moss: undefined,
        rubble: mix(tones.stone, 0xd6ecfa, 0.55),
        rubbleFace: mix(tones.stone, 0x7fa9c6, 0.45),
        dust: 0xe4eef4,
        shadow: BREAKABLE_WALL_LOOK.shadow,
      };
    case "wilds":
    case "marsh":
    case "jungle":
    case "coast":
      return {
        courses: "fieldstone",
        top: mix(tones.rock, tones.stone, 0.4),
        face: shade(tones.rock, 0.12),
        lit: mix(tones.rock, tones.stone, 0.75),
        mortar: shade(tones.rock, 0.5),
        edge: shade(tones.rock, 0.75),
        crack: shade(tones.rock, 0.8),
        glow: undefined,
        moss: mix(tones.plant, 0x7a9a4a, 0.35),
        rubble: mix(tones.rock, tones.stone, 0.3),
        rubbleFace: shade(tones.rock, 0.25),
        dust: mix(tones.ground, tones.stone, 0.5),
        shadow: BREAKABLE_WALL_LOOK.shadow,
      };
    case "cavern":
      // A stalagmite wall: the slate in rough blocks, no moss, no glow.
      return {
        courses: "blocks",
        top: mix(tones.rock, tones.stone, 0.22),
        face: shade(tones.rock, 0.1),
        lit: mix(tones.rock, tones.stone, 0.6),
        mortar: shade(tones.rock, 0.6),
        edge: shade(tones.rock, 0.8),
        crack: shade(tones.rock, 0.85),
        glow: undefined,
        moss: undefined,
        rubble: mix(tones.rock, tones.stone, 0.15),
        rubbleFace: shade(tones.rock, 0.4),
        dust: mix(tones.ground, tones.stone, 0.45),
        shadow: BREAKABLE_WALL_LOOK.shadow,
      };
    case "hall":
    case "heights": {
      const { courses, glow, moss, ...colours } = BREAKABLE_WALL_LOOK;
      return { courses, glow, moss, ...tintAll(colours, () => "rock", tones) };
    }
  }
}

/** `look` in the gothic grade, but for the glow in its cracks: that tells how hurt it is (§6). */
function gradeBreakable(look: BreakableLook): BreakableLook {
  const { courses, glow, ...colours } = look;
  return { courses, glow, ...gradeAll(colours) };
}

/** The material a map's breakable walls are (#3370), under its Ascent act's rock (#3618). */
export function breakableLook(map: MapLook): BreakableLook {
  return materialsOf(map).breakable;
}

/** The colours a map's paving is drawn in, in its biome's materials. */
export function pavingPalette(map: MapLook): Record<StonePavingLook, PavingLookColours> {
  return materialsOf(map).paving;
}

/**
 * The colours paving on a deck of map `map` is drawn in (#4827): mixed
 * from `top`, that deck's top tone ungraded, not from the ground, so a
 * square on a deck reads as laid on it rather than as a hole in it.
 */
export function deckPavingColours(
  map: MapLook,
  top: number,
): Record<StonePavingLook, PavingLookColours> {
  const { cobbles, flagstones, dirt } = pavingColours(top, tonesOf(map.biome, map.ascentAct));
  // A deck's top is lighter than the ground, so its bed and rim sit deeper
  // under the stones, or a paved floor reads as a film on the deck.
  const laid = { bed: shade(top, DECK_PAVING_BED), rim: shade(top, DECK_PAVING_RIM) };
  return gradeEach({
    cobbles: { ...cobbles, ...laid },
    flagstones: { ...flagstones, ...laid },
    dirt,
  });
}

/** How much darker than a deck's top the bed between paving's stones on it is (#4827). */
const DECK_PAVING_BED = 0.5;
/** How much darker than a deck's top the rim round paving on it is (#4827). */
const DECK_PAVING_RIM = 0.6;

/**
 * The colours of each kind of land outside a map (#3066), from the study, in
 * the gothic grade (#4056); deep water is the water card's. None is danger
 * orange, acid green or friend blue.
 */
export const OUTSIDE_LOOK = {
  cliff: gradeAll({
    base: 0x2d3748,
    grain: [0x252e3c, 0x343f52],
    streak: 0x4a5a70,
    lip: 0xa9bbd0,
    deep: 0x0b0f14,
  }),
  rock: gradeAll({
    base: 0x3f3c37,
    grain: [0x36332f, 0x4a4640],
    crevice: 0x14120f,
    rim: 0xb4ad9f,
    chunk: 0x55504a,
  }),
  forest: gradeAll({
    base: 0x1c2a1f,
    grain: [0x18241a, 0x223226],
    shadow: 0x0e1610,
    canopy: 0x2c4a2e,
    lit: 0x3f6a3d,
    spot: 0x5f8c55,
  }),
  "deep-water": { base: 0x18304a, grain: [0x152a40, 0x1c3754], ripple: 0x2f5878, shore: 0x8fb8d6 },
  // Its warmth is a dull ember, far below danger orange: the crust is cold enough to stand beside.
  basalt: gradeAll({
    base: 0x161312,
    grain: [0x110f0e, 0x1e1a18],
    top: 0x3a3431,
    lit: 0x4a4340,
    crack: 0x0c0a09,
    ember: 0x6e3018,
    ash: 0x8c827a,
  }),
};
