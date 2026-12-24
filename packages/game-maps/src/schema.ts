import {
  distancePointToSegment,
  firstHit,
  GUARD_ROLE_IDS,
  MINIMAL_GW_INSPIRED_PVP_V1,
  minRampLength,
  harmfulNavCopies,
  MAX_HARMFUL_ZONE_POINTS,
  NAV_COPY_TOLERANCE,
  navCopy,
  rampLength,
  TWO_TEAM_MODES,
  UPHILL,
  ZONE_KINDS,
  ZONE_RULES,
  ZONE_TELEGRAPH_SECONDS,
  zoneReach,
  segmentsIntersect,
  type MatchMode,
  type Segment,
} from "@vibewars/game-core";
import { z } from "zod";

import {
  allWallSegments,
  cameraFacingEdges,
  pointInShape,
  segmentsCross,
  shapesOverlapInterior,
  shapeVertices,
  shapeInBounds,
  shapesOverlap,
  wallToSegments,
} from "./geometry.js";

/**
 * Declarative map format (ADR-0006), validated with zod rather than
 * hand-rolled checks: map data is exactly the kind of "strongly validated
 * declarative representation" zod exists for.
 *
 * A wall is a rectangle *or* an arbitrary polygon; both reduce to the same
 * `Segment[]` the collision/LOS engine in `@vibewars/game-core` consumes
 * (see `wallToSegments` in `./geometry.js`).
 */

// Before the first schema: zod else tries `Function("")` to see whether it may
// compile them, which the game page's Content-Security-Policy blocks and reports (#5805).
z.config({ jitless: true });

const vec2Schema = z.object({ x: z.number(), y: z.number() });

const rectWallSchema = z.object({
  kind: z.literal("rect"),
  x: z.number(),
  y: z.number(),
  width: z.number().positive(),
  height: z.number().positive(),
});

const polygonWallSchema = z.object({
  kind: z.literal("polygon"),
  // A polygon needs at least 3 points to enclose any area; two or fewer
  // points is not a shape, just a stray segment.
  points: z.array(vec2Schema).min(3),
});

/** An area: a wall's outline, a deck's footprint or a transition's area (ADR-0051). */
const shapeSchema = z.discriminatedUnion("kind", [rectWallSchema, polygonWallSchema]);

/**
 * World units a layer lifts what stands on it (ADR-0051): presentation,
 * but a pit's floor draws one step below its footprint, so its art has
 * to fit inside the map (#3997).
 */
export const ELEVATION_STEP = 56;

/** A discrete layer (ADR-0051): the map's `groundLayer` is the ground; its `layers` bounds it. */
const layerSchema = z.number().int().nonnegative();

/**
 * A shape standing on one layer: walls on other layers do not count (ADR-0051).
 * `rock` draws it as one rock, not built stone (#4379): presentation only.
 */
const wallSchema = z.discriminatedUnion("kind", [
  rectWallSchema.extend({ layer: layerSchema, rock: z.literal(true).optional() }),
  polygonWallSchema.extend({ layer: layerSchema, rock: z.literal(true).optional() }),
]);

/** The acts of the Heroes' Ascent's look, in climbing order (#3589, docs/art/visual-style.md §1b). */
export const ASCENT_ACTS = ["volcanic", "underworld", "heavenly"] as const;

export type AscentAct = (typeof ASCENT_ACTS)[number];

/** The materials a map is drawn in (#3172, docs/art/visual-style.md §1). */
export const BIOMES = [
  "hall",
  "heights",
  "wilds",
  "desert",
  "volcanic",
  "snow",
  "marsh",
  "jungle",
  "coast",
  "cavern",
] as const;
export type Biome = (typeof BIOMES)[number];

/**
 * What a deck is drawn as (#3067, #3078): the floor walks the same whatever
 * its look, but a tower, a wall-walk and a bridge each have a role in play.
 */
export const DECK_LOOKS = [
  "platform",
  "tower",
  "wall-walk",
  "terrace",
  "bridge-stone",
  "bridge-plank",
  "bridge-log",
  "ledge",
  "drift",
  "ruin",
  "arch",
  "gatehouse-roof",
  "rooftop",
  "pier",
  "plinth",
  "gallery",
] as const;

/** What a transition is drawn as (#3067); #3069 gives each its own climbing pace. */
export const TRANSITION_LOOKS = [
  "ramp",
  "stairs",
  "stairs-landing",
  "ladder",
  "rough-steps",
  "lift",
] as const;

/**
 * A deck that comes and goes (#3068). Up, it is walked as any deck; down,
 * nobody can step on it, and whoever stands on it is pushed off to its
 * nearer end (`push-off`, a drawbridge raised at its `hinge`) or falls to
 * the layer under it (`fall`, a rope bridge cut or a floor collapsed).
 * A switch that names it toggles it; a `once` deck goes down only once,
 * and an `afterCrossings` one goes down by itself once that many bodies
 * have stepped onto it.
 */
/** The most bodies a floor takes before it gives way (#3068), as `MAX_WIRE_CRACKS` in game-protocol. */
export const MAX_AFTER_CROSSINGS = 16;

const switchedDeckSchema = z.object({
  startsUp: z.boolean(),
  whenDown: z.enum(["push-off", "fall"]),
  once: z.boolean(),
  afterCrossings: z.number().int().positive().max(MAX_AFTER_CROSSINGS).nullable(),
  hinge: z.enum(["n", "e", "s", "w"]).nullable(),
});

/**
 * The looks a switched deck may have, by what it does going down (#3068):
 * a drawbridge is a bridge; what gives way under you is planks or a ruin.
 */
const SWITCHED_DECK_LOOKS: Readonly<
  Record<"push-off" | "fall", readonly (typeof DECK_LOOKS)[number][]>
> = {
  "push-off": ["bridge-stone", "bridge-plank", "bridge-log"],
  fall: ["bridge-plank", "ruin"],
};

/** What an overhang is drawn as (#3293, #4717): cloth, timber, leaves or stone. */
export const OVERHANG_LOOKS = ["awning", "lean-to", "canopy", "stone"] as const;

/** The most overhangs a map may hang (#3293). */
const MAX_OVERHANGS = 12;

/**
 * A roof nobody stands on (#3293): an awning, a lean-to or a canopy over
 * the ground or a deck below `layer`. Art only: the simulation never
 * sees it, so it needs no way up.
 */
const overhangSchema = z.object({
  id: z.string().min(1),
  layer: layerSchema,
  footprint: shapeSchema,
  look: z.enum(OVERHANG_LOOKS),
});

/** A walkable floor above the ground (ADR-0051). */
const deckSchema = z.object({
  id: z.string().min(1),
  layer: layerSchema,
  footprint: shapeSchema,
  look: z.enum(DECK_LOOKS),
  /** `null` for a deck that is always there. */
  switched: switchedDeckSchema.nullable(),
});

/**
 * A lift (#3079): a platform that carries whoever stands on it between a
 * transition's two layers, resting at each in turn. A `timer` lift rests
 * `restSeconds` at the bottom, travels `travelSeconds`, rests at the top
 * and travels down, over and over; a `lever` lift travels to the other
 * layer each time a switch naming it is flipped while it rests. A rest
 * lasts half a second at least, longer than any step, so a lift always
 * stops at each end.
 */
const liftSchema = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("timer"),
    restSeconds: z.number().min(0.5).max(60),
    travelSeconds: z.number().positive().max(10),
  }),
  z.object({ kind: z.literal("lever") }),
]);

/**
 * A ramp or stairs (ADR-0051): inside `area`, a body moves between `from`
 * and `to`, one above, climbing towards `uphill` (#2973). A lift (#3079)
 * is not climbed: it carries.
 */
const transitionSchema = z.object({
  id: z.string().min(1),
  from: layerSchema,
  to: layerSchema,
  area: shapeSchema,
  uphill: z.enum(["n", "e", "s", "w"]),
  look: z.enum(TRANSITION_LOOKS),
  /** `null` for a transition walked up and down. */
  lift: liftSchema.nullable(),
});

/** The most drop-offs on a map (#3069). */
export const MAX_DROP_OFFS = 16;

/**
 * A drop-off (#3069): a stretch of `layer`'s edge from `from` to `to`
 * that a body steps off onto the layer below, and never climbs.
 */
const dropOffSchema = z.object({
  layer: layerSchema,
  from: vec2Schema,
  to: vec2Schema,
});

/**
 * The most corners of a ground outline (#3066), or of a pit's (#4703): a roughened edge (#4303)
 * has one every 30 units or so. The bots path on its `navCopy`, which
 * has far fewer, against their node budget, `MAX_NAV_NODES`.
 */
export const MAX_OUTLINE_POINTS = 512;

/**
 * A hole in the ground down to the layer under it (#2973): open to the sky,
 * entered only by a ramp. A rect, or a simple polygon of whole-unit corners
 * whose rim can be roughened (#4703).
 */
const pitSchema = z.object({
  id: z.string().min(1),
  footprint: z.discriminatedUnion("kind", [
    rectWallSchema,
    z.object({
      kind: z.literal("polygon"),
      points: z
        .array(z.object({ x: z.number().int(), y: z.number().int() }))
        .min(3)
        .max(MAX_OUTLINE_POINTS),
    }),
  ]),
});

/** A floor of the layer under the ground, under the ground (#2973): always a rect. */
const tunnelSchema = z.object({
  id: z.string().min(1),
  footprint: rectWallSchema,
});

/**
 * The most corners of a ground outline's `navCopy` (#4303): each is a
 * node of the bots' walk graph, as a harmful zone's.
 */
export const MAX_OUTLINE_NAV_POINTS = 128;

/** What lies beyond a ground outline (#3066), each its own art; cliffs and deep water leave sight open. */
export const OUTSIDE_KINDS = ["cliff", "rock", "forest", "deep-water", "basalt"] as const;

/**
 * A map's ground (#3066): its whole rectangle, or a simple polygon inside
 * it, natural impassable land outside. Required, as `gates`. Its corners
 * are whole units (#4303): it goes on the wire in the welcome, all 512.
 */
const boundsSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("rect") }),
  z.object({
    kind: z.literal("outline"),
    outline: z
      .array(z.object({ x: z.number().int(), y: z.number().int() }))
      .min(3)
      .max(MAX_OUTLINE_POINTS),
    outside: z.enum(OUTSIDE_KINDS),
  }),
]);

/**
 * The most points round one body of water (#2983), or one zone: a
 * roughened shore (#4303) has one every 36 units or so.
 */
export const MAX_WATER_POINTS = 144;

/** The most bodies of water on a map (#2983). */
export const MAX_WATER_BODIES = 32;

/**
 * A body of water on one layer (#2983): deep water stops bodies as a wall
 * does, but not sight, shots or spells; shallow water slows bodies to
 * `SHALLOW_WATER_PACE` (#3463).
 */
const waterSchema = z.object({
  id: z.string().min(1),
  layer: layerSchema,
  depth: z.enum(["deep", "shallow"]),
  /**
   * A built basin (#4381), not natural water: it keeps its authored
   * edge, a stone rim and a centre piece, and no shore fades into it.
   * Always deep.
   */
  basin: z.literal(true).optional(),
  /**
   * A lit pool (#5149): its surface is drawn self-lit, over its layer's
   * lighting. Scenery only, no gameplay.
   */
  glow: z.literal(true).optional(),
  area: z.discriminatedUnion("kind", [
    rectWallSchema,
    polygonWallSchema.extend({ points: z.array(vec2Schema).min(3).max(MAX_WATER_POINTS) }),
  ]),
});

/** The most effect zones on a map (#3024). */
export const MAX_ZONES = 32;

/**
 * The most corners all of a map's harmful zones and teleport entries
 * have together as stored (#4303): a roughened zone has one every 40
 * units or so, and the bots read far fewer (`MAX_HARMFUL_ZONE_POINTS`).
 */
export const MAX_HARMFUL_ZONE_STORED_POINTS = 416;

/**
 * The most points on a moving zone's path (#3029): the simulation walks
 * all of it every tick, and its hull does not count them.
 */
export const MAX_ZONE_PATH_POINTS = 16;

/**
 * An effect zone on one layer (ADR-0053, #3024): ground that puts its
 * kind's status on whoever stands in it. The map names the kind only; what
 * it does is game-core's `ZONE_RULES`.
 */
const zoneSchema = z.object({
  id: z.string().min(1),
  kind: z.enum(ZONE_KINDS),
  layer: layerSchema,
  area: waterSchema.shape.area,
  /** A timed zone's beat (#3029); only a strike kind has one. */
  schedule: z
    .object({
      periodSeconds: z.number().positive(),
      activeSeconds: z.number().positive(),
      offsetSeconds: z.number().min(0),
    })
    .optional(),
  /** A moving zone's way (#3029), its area drawn at the first point; only a strike kind has one. */
  path: z
    .object({
      points: z.array(vec2Schema).min(2).max(MAX_ZONE_PATH_POINTS),
      speed: z.number().positive(),
    })
    .optional(),
});

/**
 * What is wrong with an atmosphere for its Ascent act (#3589): a volcanic
 * map has embers; an underworld one fog and no weather but rain; a
 * heavenly one motes and a shaft. Embers, motes and shafts belong to the
 * act that asks for them, so a map off the Ascent has none.
 */
function actIssues(
  act: AscentAct | null,
  atmosphere: z.infer<typeof atmosphereSchema>,
): { readonly path: readonly string[]; readonly message: string }[] {
  const issues: { path: readonly string[]; message: string }[] = [];
  const weather = atmosphere.weather?.kind ?? null;
  const needs: { readonly weather: readonly (typeof weather)[]; readonly shafts: boolean } =
    act === "volcanic"
      ? { weather: ["embers"], shafts: false }
      : act === "underworld"
        ? { weather: [null, "rain"], shafts: false }
        : act === "heavenly"
          ? { weather: ["motes"], shafts: true }
          : { weather: [null, "rain", "snow"], shafts: false };
  if (!needs.weather.includes(weather)) {
    issues.push({
      path: ["weather"],
      message: `a map of act ${String(act)} has weather ${needs.weather.map(String).join(" or ")}`,
    });
  }
  if (needs.shafts && atmosphere.shafts.length === 0) {
    issues.push({ path: ["shafts"], message: "a heavenly map has a light shaft" });
  }
  if (!needs.shafts && atmosphere.shafts.length > 0) {
    issues.push({ path: ["shafts"], message: "only a heavenly map has light shafts" });
  }
  if (act === "underworld" && atmosphere.fog.length === 0) {
    issues.push({ path: ["fog"], message: "an underworld map has a fog bank" });
  }
  return issues;
}

/**
 * What is wrong with a zone's timing (#3029): a strike kind needs a
 * schedule or a path, not both; a standing kind may have neither. A
 * schedule leaves room for its telegraph, and starts within its period.
 */
function zoneTimingIssues(
  zone: z.infer<typeof zoneSchema>,
): { readonly at: readonly string[]; readonly message: string }[] {
  const strikes = ZONE_RULES[zone.kind].trigger === "strike";
  const issues: { at: readonly string[]; message: string }[] = [];
  if (strikes && (zone.schedule === undefined) === (zone.path === undefined)) {
    issues.push({
      at: [],
      message: `zone ${zone.id} strikes: it needs a schedule or a path, not both`,
    });
  }
  if (!strikes && (zone.schedule !== undefined || zone.path !== undefined)) {
    issues.push({ at: [], message: `zone ${zone.id} stands: it has no schedule or path` });
  }
  const schedule = zone.schedule;
  if (schedule !== undefined) {
    if (schedule.periodSeconds < schedule.activeSeconds + ZONE_TELEGRAPH_SECONDS) {
      issues.push({
        at: ["schedule", "periodSeconds"],
        message: `zone ${zone.id}'s period is shorter than its active window and telegraph`,
      });
    }
    if (schedule.offsetSeconds >= schedule.periodSeconds) {
      issues.push({
        at: ["schedule", "offsetSeconds"],
        message: `zone ${zone.id}'s offset is not within its period`,
      });
    }
  }
  return issues;
}

/** A colour as `0xRRGGBB`. */
const colourSchema = z.number().int().min(0).max(0xffffff);

/** How much of a colour a source gives: 0 is none, 1 is all of it. */
const intensitySchema = z.number().min(0).max(1);

const ambientSchema = z.object({ colour: colourSchema, intensity: intensitySchema });

/** The most lights on a map (ADR-0052): the frame budget is sized for this many. */
export const MAX_LIGHTS = 32;
/**
 * The most lights a map may place (Q227, #4374). The rest of `MAX_LIGHTS` is
 * left for zone glow (`apps/web/src/render/zone-light.ts`).
 */
export const MAX_MAP_LIGHTS = 24;

/** A point light standing on one layer (ADR-0052); its `id` also seeds its flicker. */
const lightSchema = z.object({
  id: z.string().min(1),
  position: vec2Schema,
  layer: layerSchema,
  radius: z.number().positive(),
  colour: colourSchema,
  intensity: intensitySchema,
  /** How far it dims at its dimmest: 0 is steady, 1 goes dark. */
  flicker: z.number().min(0).max(1),
});

/** How a map is lit (ADR-0052). Only the renderer reads it, never the simulation. */
const lightingSchema = z.object({
  ambient: ambientSchema,
  indoorAmbient: ambientSchema,
  /**
   * Where the sun does not reach, and `indoorAmbient` replaces `ambient`:
   * each on its own layer, as a light (#4721).
   */
  indoor: z.array(z.object({ layer: layerSchema, footprint: shapeSchema })),
  sun: z
    .object({
      /** How high it stands: 90 is straight overhead. */
      elevationDeg: z.number().gt(0).max(90),
      colour: colourSchema,
      intensity: intensitySchema,
    })
    .optional(),
  lights: z.array(lightSchema).max(MAX_MAP_LIGHTS),
});

/** The most paved areas on a map (#3210). */
export const MAX_PAVING = 32;

/**
 * A paved surface on one layer's floor (#3210): a road, a square or a worn
 * track, or a stream of lava in rock nobody stands on (#3245), which is
 * scenery and hurts nobody. Only the renderer reads it, never the simulation.
 */
const pavingSchema = z.object({
  id: z.string().min(1),
  layer: layerSchema,
  look: z.enum(["cobbles", "flagstones", "dirt", "lava"]),
  area: waterSchema.shape.area,
});

/** What a decor prop is drawn as (#4013, #4018, #4019, #4020, #4022): scenery, never cover (ADR-0060). */
export const DECOR_KINDS = [
  "brazier",
  "crates",
  "tree",
  "fern",
  "cinders",
  "reed",
  "rock",
  "dead-tree",
  "bones",
  "cairn",
  "banner",
  "snowdrift",
  // The gothic set (#4252, #4297): ground pieces, then wall pieces.
  "floor-crack",
  "moss-patch",
  "bone-scatter",
  "skull",
  "rubble-heap",
  "fallen-masonry",
  "grave-slab",
  "rune-circle",
  "puddle",
  "roots",
  "ash-drift",
  "broken-sword",
  "chain-pile",
  "broken-urn",
  "banner-torn",
  "torch-bracket-unlit",
  "torch-bracket-lit",
  "creeping-vines",
  "hanging-chain",
  "wall-crack",
  "iron-grating",
  "torch-candle-niche",
  "carved-relief",
  "cobweb",
  "moss-run",
  "shield-plaque",
  // The tutorial's holy chamber (#4553): a soldier fallen long ago, flat on the floor.
  "fallen-body",
] as const;

/** A decor kind (#4013). */
export type DecorKind = (typeof DECOR_KINDS)[number];

/**
 * The kinds that move while idle (#4013): a flame flickers, a tree, a dead
 * tree, a fern or a reed sways, a banner ripples (#4020).
 */
export const ANIMATED_DECOR_KINDS: readonly DecorKind[] = [
  "brazier",
  "tree",
  "fern",
  "reed",
  "dead-tree",
  "banner",
];

/** The most decor props on a map (#4013). */
export const MAX_DECOR = 120;

/** The most animated decor props on a map (#4013). */
export const MAX_ANIMATED_DECOR = 16;

/** How far from every spawn point a decor prop stands (#4013), clear of the spawn bubble. */
export const DECOR_SPAWN_CLEARANCE = 300;

/** How far a floor prop stands from a stair, ramp or lift (#4733), so no tread hides it. */
export const DECOR_STAIR_CLEARANCE = 30;

/**
 * How far past a raised deck's lip a floor prop stands (#4766). A deck is
 * drawn lifted up the screen by its height, so it covers the ground just
 * north of it, and a prop there is hidden or cut off on the lip.
 */
export const DECOR_LIP_CLEARANCE = 30;

/** How near a lit piece its light stands (#4013), so art and light cannot drift. */
export const BRAZIER_LIGHT_REACH = 40;

/**
 * The kinds hung on a wall's camera-facing face (#4297), not stood on the
 * floor: `at` lies on that face's edge, and they never turn.
 */
export const WALL_DECOR_KINDS: readonly DecorKind[] = [
  "banner-torn",
  "torch-bracket-unlit",
  "torch-bracket-lit",
  "creeping-vines",
  "hanging-chain",
  "wall-crack",
  "iron-grating",
  "torch-candle-niche",
  "carved-relief",
  "cobweb",
  "moss-run",
  "shield-plaque",
];

/** How far from a camera-facing wall edge a wall piece's `at` may lie (#4297). */
export const WALL_DECOR_SNAP = 2;

/**
 * The kinds that burn (#4013, #4297), and the prefix of the light each
 * needs within `BRAZIER_LIGHT_REACH` on its layer.
 */
export const LIT_DECOR: Readonly<Partial<Record<DecorKind, string>>> = {
  brazier: "brazier-",
  "torch-bracket-lit": "torch-",
  "torch-candle-niche": "torch-",
};

/**
 * A prop on one layer's floor (#4013): drawn by the renderer, walked
 * through by everyone. Only the renderer reads it, never the simulation.
 */
const decorSchema = z.object({
  id: z.string().min(1),
  kind: z.enum(DECOR_KINDS),
  at: vec2Schema,
  layer: layerSchema,
  /** Degrees, clockwise from east. */
  rotation: z.number().min(0).lt(360),
  scale: z.number().min(0.75).max(1.5),
  /** Which of the kind's drawn shapes it takes. */
  variant: z.number().int().min(0).max(3),
});

/** The most fog banks on a map (#3032). */
export const MAX_FOG_BANKS = 8;

/** The most smoke or steam plumes on a map (#3032). */
export const MAX_PLUMES = 12;

/** The most light shafts on a map (#3589). */
export const MAX_SHAFTS = 6;

/**
 * A map's atmosphere (#3032): fog banks, plumes and weather. Only the
 * renderer reads it, never the simulation, and it changes nothing in play.
 */
const atmosphereSchema = z.object({
  /** Soft, slowly drifting haze over one layer's ground. */
  fog: z.array(z.object({ layer: layerSchema, area: waterSchema.shape.area })).max(MAX_FOG_BANKS),
  /** Smoke or steam rising from a point. */
  plumes: z
    .array(
      z.object({
        id: z.string().min(1),
        layer: layerSchema,
        position: vec2Schema,
        kind: z.enum(["smoke", "steam"]),
      }),
    )
    .max(MAX_PLUMES),
  /**
   * Soft beams slanting from the sun onto a point (#3589). Required, may be
   * empty: only a heavenly map has them.
   */
  shafts: z
    .array(
      z.object({
        id: z.string().min(1),
        layer: layerSchema,
        position: vec2Schema,
        radius: z.number().positive(),
      }),
    )
    .max(MAX_SHAFTS),
  /**
   * Over the whole view, or none: rain or snow, or an Ascent act's own
   * particles (#3589), rising embers or drifting gold motes.
   */
  weather: z
    .object({
      kind: z.enum(["rain", "snow", "embers", "motes"]),
      intensity: z.number().min(0).max(1),
    })
    .nullable(),
});

/**
 * The most things on a map that change how it is walked (#2691, #3068):
 * gates, breakable walls, switched teleports, switched decks and lifts
 * (#3079) together.
 * The match keeps paths for each way they can stand.
 */
export const MAX_TOGGLES = 8;

/** A pressure plate (#2691); `team` is whose plate it is, `null` for anyone's. */
const plateOpenerSchema = z.object({
  kind: z.literal("plate"),
  plate: vec2Schema,
  team: z.number().int().nonnegative().nullable(),
  /** Its plate stands on the altar's side (#2699): only from inside does it open. */
  oneWay: z.literal(true).optional(),
});

/**
 * What opens a gate: a plate held, a switch flipped (#3025), a breakable
 * wall struck down (#4527), or statues (#4581) all hit within
 * `withinSeconds` of each other; the last two open it for the match.
 */
const openerSchema = z.discriminatedUnion("kind", [
  plateOpenerSchema,
  z.object({ kind: z.literal("switch") }),
  z.object({ kind: z.literal("breakable"), breakable: z.string().min(1) }),
  z.object({
    kind: z.literal("statues"),
    statues: z.array(z.string().min(1)).min(2),
    withinSeconds: z.number().positive().max(60),
  }),
]);

/** A wall that its opener opens (#2691, #3025). */
const gateSchema = z.object({
  id: z.string().min(1),
  wall: wallSchema,
  opener: openerSchema,
  /**
   * What it stops while closed (#3031): `all` is stone; `bodies-and-shots`
   * is an energy barrier, which sight and a targeted spell pass.
   */
  blocks: z.enum(["all", "bodies-and-shots"]),
  /**
   * What it is drawn as while closed (#3068): a `door`, a `portcullis`,
   * a `secret` passage that looks like the rock wall round it, a
   * `drawbridge` raised over its ditch (#4527), or a `shrine-door`, a
   * pale gold-inlaid slab that sinks open (#4554).
   */
  look: z.enum(["door", "portcullis", "secret", "drawbridge", "shrine-door"]),
});

/** The most switches on a map (#3025). */
export const MAX_SWITCHES = 6;

/** A lever (#3025): flipping it toggles every gate, teleport (#3030) or switched deck (#3068) it names in `targets`. */
const switchSchema = z.object({
  id: z.string().min(1),
  layer: layerSchema,
  position: vec2Schema,
  targets: z.array(z.string().min(1)).min(1),
  /** Not drawn and not usable until the match reveals it (#4581). */
  hidden: z.literal(true).optional(),
});

/** The most teleports on a map (#3030). */
export const MAX_TELEPORTS = 6;

/**
 * A portal (#3030): a body that walks into `from` stands at `to` on the
 * same tick. One-way; a switch that names it turns it on and off, and
 * `enabled: false` starts it off.
 */
const teleportSchema = z.object({
  id: z.string().min(1),
  from: z.object({ layer: layerSchema, area: polygonWallSchema }),
  to: z.object({ layer: layerSchema, position: vec2Schema }),
  enabled: z.boolean(),
});

/** The most breakable walls on a map (#3031). */
export const MAX_BREAKABLES = 6;

/** The least health a breakable wall has (#3031); a target (#4527) may have as little as 1. */
export const MIN_WALL_HEALTH = 100;

/**
 * A wall with health (#3031): struck down, it is gone for the match. A
 * statue (#4581) is struck the same, but never loses health.
 */
const breakableSchema = z
  .object({
    id: z.string().min(1),
    wall: wallSchema,
    health: z.number().int().min(1).max(5000),
    /** It is a bullseye on a post (#4527), not a stretch of wall: drawn so, felled by one shot. */
    target: z.literal(true).optional(),
    /** It is a stone statue on a plinth (#4581): every hit counts, none harms it. */
    statue: z.literal(true).optional(),
  })
  .refine(({ target, statue }) => target !== true || statue !== true, {
    message: "a breakable is a target or a statue, not both",
    path: ["statue"],
  });

const spawnPointSchema = z.object({
  team: z.number().int().nonnegative(),
  layer: layerSchema,
  position: vec2Schema,
});

/**
 * A map objective: a team's Resurrection Shrine (#1186), where its dead
 * come back and Priest Annihilation's priest stands, where a Guild
 * Battle's Guild Lord stands (#1222), one of its base guards' posts
 * (#1223), or its flag stand and where each team's flag starts (#1225);
 * a Relic Run's altar and where each team's relic starts (#1374);
 * King of the Hill's altar and where each team's Ghostly Hero starts
 * (#1377); one of Capture Points' shrines (#1378); or a Storm Beacon
 * (#2694), a flag stand that strikes its owner's foes.
 */
const objectiveSchema = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("resurrection-shrine"),
    layer: layerSchema,
    team: z.number().int().nonnegative(),
    position: vec2Schema,
  }),
  z.object({
    kind: z.literal("guild-lord"),
    layer: layerSchema,
    team: z.number().int().nonnegative(),
    position: vec2Schema,
  }),
  z.object({
    kind: z.literal("guard"),
    layer: layerSchema,
    team: z.number().int().nonnegative(),
    role: z.enum(GUARD_ROLE_IDS),
    position: vec2Schema,
  }),
  z.object({
    kind: z.literal("flag-spawn"),
    layer: layerSchema,
    team: z.number().int().nonnegative(),
    position: vec2Schema,
  }),
  z.object({
    kind: z.literal("flag-stand"),
    layer: layerSchema,
    position: vec2Schema,
  }),
  z.object({
    kind: z.literal("relic-spawn"),
    layer: layerSchema,
    team: z.number().int().nonnegative(),
    position: vec2Schema,
  }),
  z.object({
    kind: z.literal("ghost-spawn"),
    layer: layerSchema,
    team: z.number().int().nonnegative(),
    position: vec2Schema,
  }),
  z.object({
    kind: z.literal("altar"),
    layer: layerSchema,
    position: vec2Schema,
  }),
  z.object({
    kind: z.literal("capture-point"),
    layer: layerSchema,
    /** The team whose base it stands in, if a match without that team goes without it (#2700). */
    base: z.literal(2).optional(),
    position: vec2Schema,
  }),
  z.object({
    kind: z.literal("storm-beacon"),
    layer: layerSchema,
    position: vec2Schema,
  }),
  // The Elite Zaishen Battle's (#2692): a party member entering it starts the clock.
  z.object({
    kind: z.literal("start-line"),
    layer: layerSchema,
    area: rectWallSchema,
  }),
]);

/** An objective that belongs to no team. */
type SharedKind = Extract<
  Objective,
  { kind: "flag-stand" | "altar" | "capture-point" | "storm-beacon" | "start-line" }
>["kind"];
type TeamKind = Exclude<Objective["kind"], SharedKind>;

/** Which team objectives each mode may have; none for a mode not here. A map with a `ghostLevel` may have `ghost-spawn`s too. */
const OBJECTIVES_BY_MODE: Readonly<Partial<Record<MatchMode, readonly TeamKind[]>>> = {
  "priest-annihilation": ["resurrection-shrine"],
  "guild-battle": ["resurrection-shrine", "guild-lord", "guard", "flag-spawn"],
  "relic-run": ["relic-spawn"],
  "king-of-the-hill": ["ghost-spawn"],
  "capture-points": ["resurrection-shrine"],
};

/** A Relic Run's team objectives where a ghost takes the relic (#2695): it has no altar, and its bases raise the dead. */
const OWN_GHOST_RELIC_OBJECTIVES: readonly TeamKind[] = [
  "relic-spawn",
  "ghost-spawn",
  "resurrection-shrine",
];

/** Which shared objectives each mode has; none for a mode not here. */
const SHARED_OBJECTIVES_BY_MODE: Readonly<Partial<Record<MatchMode, readonly SharedKind[]>>> = {
  annihilation: ["start-line"],
  "priest-annihilation": ["storm-beacon"],
  "guild-battle": ["flag-stand"],
  "relic-run": ["altar"],
  "king-of-the-hill": ["altar"],
  "capture-points": ["capture-point"],
};

/** The most capture points a map has; a snapshot must be able to carry them all. */
export const MAX_CAPTURE_POINTS = 7;

/** How many of each shared objective a map of a mode that has it has, at least and at most. */
const SHARED_COUNTS: Readonly<Record<SharedKind, { readonly min: number; readonly max: number }>> =
  {
    "flag-stand": { min: 1, max: 1 },
    altar: { min: 1, max: 1 },
    "capture-point": { min: 1, max: MAX_CAPTURE_POINTS },
    "storm-beacon": { min: 0, max: 1 },
    "start-line": { min: 0, max: 1 },
  };

/** The kinds a map of a mode that has them has exactly one of per spawning team. */
const ONE_PER_TEAM: readonly TeamKind[] = [
  "resurrection-shrine",
  "guild-lord",
  "flag-spawn",
  "relic-spawn",
  "ghost-spawn",
];

/** What a map calls each objective kind, in its validation messages. */
const OBJECTIVE_NAMES: Readonly<Record<Objective["kind"], string>> = {
  "resurrection-shrine": "resurrection shrine",
  "guild-lord": "Guild Lord",
  guard: "guard",
  "flag-spawn": "flag spawn",
  "flag-stand": "flag stand",
  "relic-spawn": "relic spawn",
  "ghost-spawn": "ghost spawn",
  altar: "altar",
  "capture-point": "capture point",
  "storm-beacon": "Storm Beacon",
  "start-line": "start line",
};

/**
 * The team sizes a map may suit (#2108): one side's players, as the
 * modes play them, 1v1 up to 8v8.
 */
export const TEAM_SIZES_ALL = [1, 2, 4, 8] as const;

/** One of `TEAM_SIZES_ALL`. */
export type TeamSize = (typeof TEAM_SIZES_ALL)[number];

/** A body's radius: an objective stands clear of every wall and edge by one. */
const BODY_RADIUS = MINIMAL_GW_INSPIRED_PVP_V1.collision.playerRadius;

/** The narrowest a ramp may be across (#2973): a body, and room either side. */
const MIN_RAMP_WIDTH = 2 * BODY_RADIUS + 4;

/** The widest a tower's top may be either way (#3067): room for two to four bodies, easy to rush. */
export const MAX_TOWER_SIZE = 120;

/** The widest a plinth may be either way (#3078): a statue's base, a capture spot one step up. */
export const MAX_PLINTH_SIZE = 200;

/** The widest a ladder may be across (#3067): under two bodies, so it is climbed single file. */
export const MAX_LADDER_WIDTH = 48;

/** How far a wall-walk may stand out past the walls under it (#3067). */
export const WALL_WALK_OVERHANG = 8;

/** How far apart the points are that test a wall-walk lies over walls. */
const WALL_WALK_SAMPLE = 8;

/**
 * Whether all of `footprint` lies over `walls`, give or take
 * `WALL_WALK_OVERHANG`: each point of a grid over it is in a wall, or
 * that close to one's edge.
 */
function overWalls(footprint: Shape, walls: readonly Wall[]): boolean {
  const corners = shapeVertices(footprint);
  const xs = corners.map(({ x }) => x);
  const ys = corners.map(({ y }) => y);
  const edges = allWallSegments(walls);
  const covered = (point: Vec2Data): boolean =>
    walls.some((wall) => pointInShape(point, wall)) ||
    edges.some((edge) => distancePointToSegment(point, edge) <= WALL_WALK_OVERHANG);
  const along = (low: number, high: number): number[] => {
    const steps = Math.max(1, Math.ceil((high - low) / WALL_WALK_SAMPLE));
    return Array.from({ length: steps + 1 }, (_, k) => low + ((high - low) * k) / steps);
  };
  const [left, right, top, bottom] = [
    Math.min(...xs),
    Math.max(...xs),
    Math.min(...ys),
    Math.max(...ys),
  ];
  return (
    along(left, right).every((x) =>
      along(top, bottom).every((y) => !pointInShape({ x, y }, footprint) || covered({ x, y })),
    ) && corners.every(covered)
  );
}

/**
 * Whether a ramp lies in one of `pits`, its high edge on that pit's edge
 * (#2973): a rect pit's side, or a polygon pit's rim (#4703).
 */
function inPitUpToItsEdge(transition: Transition, pits: readonly Pit[]): boolean {
  const corners = shapeVertices(transition.area);
  const uphill = UPHILL[transition.uphill];
  const along = (point: Vec2Data): number => point.x * uphill.x + point.y * uphill.y;
  const high = Math.max(...corners.map(along));
  const highEnd = corners.filter((corner) => along(corner) === high);
  return pits.some(
    (pit) =>
      corners.every((corner) => pointInShape(corner, pit.footprint)) &&
      (pit.footprint.kind === "rect"
        ? Math.max(...shapeVertices(pit.footprint).map(along)) === high
        : highEnd.every((corner) =>
            wallToSegments(pit.footprint).some(
              (side) => distancePointToSegment(corner, side) < 0.5,
            ),
          )),
  );
}

/** Points round a body's rim tested against a deck's walkable area. */
const RIM_SAMPLES = 32;

/** What `standsClear` reads of a map. */
export interface LayeredMap {
  readonly width: number;
  readonly height: number;
  readonly bounds: MapBounds;
  readonly walls: readonly Wall[];
  readonly groundLayer: number;
  readonly decks: readonly Deck[];
  readonly transitions: readonly Transition[];
  readonly pits: readonly Pit[];
  readonly tunnels: readonly Tunnel[];
}

/** Whether a body's whole circle at `position` is on `layer`'s walkable area (ADR-0051). */
function onWalkableArea(map: LayeredMap, position: Vec2Data, layer: number): boolean {
  const { x, y } = position;
  const ramps = map.transitions
    .filter((transition) => transition.from === layer || transition.to === layer)
    .map((transition) => transition.area);
  const rim = Array.from({ length: RIM_SAMPLES }, (_, index) => {
    const angle = (index / RIM_SAMPLES) * 2 * Math.PI;
    return { x: x + BODY_RADIUS * Math.cos(angle), y: y + BODY_RADIUS * Math.sin(angle) };
  });
  if (layer === map.groundLayer) {
    // Everywhere but a pit, unless on a ramp down into it (#2973).
    return (
      x >= BODY_RADIUS &&
      y >= BODY_RADIUS &&
      x <= map.width - BODY_RADIUS &&
      y <= map.height - BODY_RADIUS &&
      [position, ...rim].every(
        (point) =>
          (onGround(map.bounds, point) &&
            !map.pits.some((pit) => pointInShape(point, pit.footprint))) ||
          ramps.some((area) => pointInShape(point, area)),
      )
    );
  }
  const areas = [
    ...(layer < map.groundLayer
      ? [...map.pits, ...map.tunnels].map((below) => below.footprint)
      : map.decks.filter((deck) => deck.layer === layer).map((deck) => deck.footprint)),
    ...ramps,
  ];
  return [position, ...rim].every((point) => areas.some((area) => pointInShape(point, area)));
}

/** Whether `point` is on a map's ground (#3066): inside its outline, if it has one. */
function onGround(bounds: MapBounds, point: Vec2Data): boolean {
  return bounds.kind === "rect" || pointInShape(point, { kind: "polygon", points: bounds.outline });
}

/** Whether all of `shape` is on a map's ground (#3066): no corner outside, no side crossing its edge. */
function shapeOnGround(bounds: MapBounds, shape: Shape): boolean {
  if (bounds.kind === "rect") {
    return true;
  }
  const edge = wallToSegments({ kind: "polygon", points: bounds.outline });
  return (
    shapeVertices(shape).every((point) => onGround(bounds, point)) &&
    !wallToSegments(shape).some((side) => edge.some((other) => segmentsCross(side, other)))
  );
}

/**
 * Whether every north-south line crosses `outline` at most twice (#4703):
 * walking round it, x turns back once at its west end and once at its
 * east. A pit's far wall and floor are drawn down from its north rim to
 * the south rim under it, so there must be one of each.
 */
function xMonotone(outline: readonly Vec2Data[]): boolean {
  const turns = outline.map((point, k) => {
    const next = outline[(k + 1) % outline.length] ?? point;
    return Math.sign(next.x - point.x);
  });
  const moving = turns.filter((turn) => turn !== 0);
  return moving.filter((turn, k) => turn !== moving[(k + 1) % moving.length]).length <= 2;
}

/** Whether an outline is simple (#3066): no side crosses or touches another but its neighbours at a corner. */
function outlineSimple(outline: readonly Vec2Data[]): boolean {
  const sides = wallToSegments({ kind: "polygon", points: outline });
  return sides.every((side, i) =>
    sides.every((other, j) => {
      const neighbours = Math.abs(i - j) <= 1 || Math.abs(i - j) === sides.length - 1;
      return neighbours || !segmentsIntersect(side, other);
    }),
  );
}

/** A body at `position` is on `layer`'s walkable area and a radius from that layer's walls, and from `extra`. */
function standsClear(
  map: LayeredMap,
  position: Vec2Data,
  layer: number,
  extra: readonly Segment[] = [],
): boolean {
  const walls = allWallSegments(map.walls.filter((wall) => wall.layer === layer));
  return (
    onWalkableArea(map, position, layer) &&
    [...walls, ...extra].every((wall) => distancePointToSegment(position, wall) >= BODY_RADIUS)
  );
}

/** How far off its layer's edge a drop-off may lie, and how far apart the points are that test it (#3069). */
const DROP_OFF_SLACK = 4;
const DROP_OFF_SAMPLE = 8;

/** Whether `point` is on `layer`'s floor, ramps aside: its decks, the ground but its pits, or a pit (#3069). */
function onFloor(map: LayeredMap, point: Vec2Data, layer: number): boolean {
  if (layer === map.groundLayer) {
    return (
      onGround(map.bounds, point) && !map.pits.some((pit) => pointInShape(point, pit.footprint))
    );
  }
  const floors =
    layer < map.groundLayer
      ? [...map.pits, ...map.tunnels].map((below) => below.footprint)
      : map.decks.filter((deck) => deck.layer === layer).map((deck) => deck.footprint);
  return floors.some((floor) => pointInShape(point, floor));
}

/** A decor prop (#4013). */
export type Decor = z.infer<typeof decorSchema>;

/** Whether `point` lies in `area` grown by `DECOR_STAIR_CLEARANCE` on every side (#4733). */
function nearArea(point: Vec2Data, area: Shape): boolean {
  const by = DECOR_STAIR_CLEARANCE;
  if (area.kind === "rect") {
    return (
      point.x >= area.x - by &&
      point.x <= area.x + area.width + by &&
      point.y >= area.y - by &&
      point.y <= area.y + area.height + by
    );
  }
  return (
    pointInShape(point, area) ||
    wallToSegments(area).some((edge) => distancePointToSegment(point, edge) <= by)
  );
}

/**
 * Whether a prop at `point` is hidden by `area`, a deck `rise` above it
 * (#4766): the deck, lifted by its height, covers the band `rise` deep north
 * of its footprint, so the segment from `point` down that far touches it.
 */
function underLip(point: Vec2Data, area: Shape, rise: number): boolean {
  const foot = { x: point.x, y: point.y + rise };
  return (
    pointInShape(point, area) ||
    pointInShape(foot, area) ||
    wallToSegments(area).some((edge) => segmentsIntersect({ a: point, b: foot }, edge))
  );
}

/**
 * Why a decor prop may not stand where it is (#4013), or undefined: off
 * its layer's floor (outside the bounds, in a pit, off every deck), in a
 * wall or deep water of its layer, within a spawn bubble or beside a stair
 * of its layer (#4733), hidden behind a raised deck's lip (#4766), a lit kind in
 * any water of its layer (#4669: a fire never stands in a pool), or a lit
 * kind without its light beside it. A wall kind (#4297) hangs on a wall instead:
 * its `at` lies on a camera-facing edge of a wall of its layer, and it
 * never turns. The schema and the scatter tool ask the same question.
 */
export function decorRefusal(
  map: LayeredMap & Pick<MapData, "water" | "spawnPoints" | "lighting">,
  prop: Pick<Decor, "at" | "layer" | "kind" | "rotation">,
): string | undefined {
  const { at, layer } = prop;
  const inside = at.x >= 0 && at.y >= 0 && at.x <= map.width && at.y <= map.height;
  if (!inside) {
    return "is off its layer's floor";
  }
  if (WALL_DECOR_KINDS.includes(prop.kind)) {
    const hung = map.walls.some(
      (wall) =>
        wall.layer === layer &&
        cameraFacingEdges(wall).some(
          (edge) => !onMapFrame(map, edge) && distancePointToSegment(at, edge) <= WALL_DECOR_SNAP,
        ),
    );
    if (!hung) {
      return `is not within ${String(WALL_DECOR_SNAP)} of a camera-facing wall edge on its layer, off the map's frame`;
    }
    if (prop.rotation !== 0) {
      return "is a wall piece and does not turn";
    }
  } else {
    if (!onFloor(map, at, layer)) {
      return "is off its layer's floor";
    }
    if (map.walls.some((wall) => wall.layer === layer && pointInShape(at, wall))) {
      return "is in a wall";
    }
    const deep = (map.water ?? []).filter((body) => body.depth === "deep" && body.layer === layer);
    if (deep.some((body) => pointInShape(at, body.area))) {
      return "is in deep water";
    }
    const near = map.spawnPoints.some(
      (spawn) =>
        Math.hypot(spawn.position.x - at.x, spawn.position.y - at.y) <= DECOR_SPAWN_CLEARANCE,
    );
    if (near) {
      return `is within ${String(DECOR_SPAWN_CLEARANCE)} of a spawn point`;
    }
    const stair = map.transitions.find(
      (transition) =>
        (transition.from === layer || transition.to === layer) && nearArea(at, transition.area),
    );
    if (stair !== undefined) {
      return `is within ${String(DECOR_STAIR_CLEARANCE)} of transition ${stair.id}`;
    }
    const lip = map.decks.find(
      (deck) =>
        deck.layer > layer &&
        underLip(at, deck.footprint, (deck.layer - layer) * ELEVATION_STEP + DECOR_LIP_CLEARANCE),
    );
    if (lip !== undefined) {
      return `is hidden behind deck ${lip.id}'s lip`;
    }
  }
  const prefix = LIT_DECOR[prop.kind];
  if (prefix === undefined) {
    return undefined;
  }
  const wet = (map.water ?? []).some((body) => body.layer === layer && pointInShape(at, body.area));
  if (wet) {
    return "is a fire, in water";
  }
  const lit = (map.lighting?.lights ?? []).some(
    (light) =>
      light.id.startsWith(prefix) &&
      light.layer === layer &&
      Math.hypot(light.position.x - at.x, light.position.y - at.y) <= BRAZIER_LIGHT_REACH,
  );
  return lit
    ? undefined
    : `needs a ${prefix} light within ${String(BRAZIER_LIGHT_REACH)} on its layer`;
}

/**
 * Whether `edge` runs along the map's frame (#4675): a wall's side on the
 * map's own edge faces nothing a player sees, so nothing hangs on it.
 */
function onMapFrame(map: Pick<MapData, "width" | "height">, { a, b }: Segment): boolean {
  return (
    (a.y === b.y && (a.y === 0 || a.y === map.height)) ||
    (a.x === b.x && (a.x === 0 || a.x === map.width))
  );
}

/** Points along a drop-off, `DROP_OFF_SAMPLE` apart, ends included. */
function alongDropOff({ from, to }: DropOff): Vec2Data[] {
  const steps = Math.max(1, Math.ceil(Math.hypot(to.x - from.x, to.y - from.y) / DROP_OFF_SAMPLE));
  return Array.from({ length: steps + 1 }, (_, k) => ({
    x: from.x + ((to.x - from.x) * k) / steps,
    y: from.y + ((to.y - from.y) * k) / steps,
  }));
}

/**
 * Which way a body steps off a drop-off (#3069), a unit vector, or
 * `undefined` if it is no stretch of its layer's edge: all along it, its
 * layer's floor on one side and open on the other.
 */
export function dropOffOutward(map: LayeredMap, dropOff: DropOff): Vec2Data | undefined {
  const { layer, from, to } = dropOff;
  const length = Math.hypot(to.x - from.x, to.y - from.y);
  if (length === 0) {
    return undefined;
  }
  const points = alongDropOff(dropOff);
  return [
    { x: (from.y - to.y) / length, y: (to.x - from.x) / length },
    { x: (to.y - from.y) / length, y: (from.x - to.x) / length },
  ].find((out) =>
    points.every(
      (point) =>
        !onFloor(map, step(point, out, DROP_OFF_SLACK), layer) &&
        onFloor(map, step(point, out, -DROP_OFF_SLACK), layer),
    ),
  );
}

/** `point` moved `by` along the unit vector `way`. */
function step(point: Vec2Data, way: Vec2Data, by: number): Vec2Data {
  return { x: point.x + way.x * by, y: point.y + way.y * by };
}

/**
 * Why a drop-off (#3069) is wrong, or `undefined`: it is a stretch of a
 * raised layer's edge, and a body stands clear on the layer below where
 * the path finder lands it, a unit past one radius, and one diameter past
 * it, all along it, out of `deep` water. A wall below right under the
 * edge, as a mound's, is then clear of the landing, not a rounding off it.
 */
function dropOffFault(
  map: LayeredMap,
  dropOff: DropOff,
  deep: (point: Vec2Data) => boolean,
): string | undefined {
  if (dropOff.layer < 1) {
    return "is not a stretch of a raised edge";
  }
  const out = dropOffOutward(map, dropOff);
  if (out === undefined) {
    return `is not on layer ${String(dropOff.layer)}'s edge`;
  }
  const below = dropOff.layer - 1;
  const lands = alongDropOff(dropOff).every((point) =>
    [BODY_RADIUS + 1, 2 * BODY_RADIUS].every((by) => {
      const landing = step(point, out, by);
      return standsClear(map, landing, below) && !deep(landing);
    }),
  );
  return lands ? undefined : `lands where a body cannot stand on layer ${String(below)}`;
}

export const mapDataSchema = z
  .object({
    id: z
      .string()
      .min(1)
      .regex(/^[a-z0-9-]+$/, "map id must be lowercase-kebab-case"),
    name: z.string().min(1),
    /** The mode its matches play (#476), one of game-core's `MatchMode`s; there is no default. */
    mode: z.enum([
      "annihilation",
      "kill-count",
      "priest-annihilation",
      "guild-battle",
      "relic-run",
      "king-of-the-hill",
      "capture-points",
    ]),
    /** The team sizes it suits (#2108), one or several of `TEAM_SIZES_ALL`; there is no default. */
    teamSizes: z
      .array(z.literal(TEAM_SIZES_ALL))
      .min(1)
      .refine((sizes) => new Set(sizes).size === sizes.length, "team sizes must be unique"),
    /**
     * How many teams its matches have (#2682): two, or Heroes' Ascent's
     * three; every spawn is one of theirs. There is no default.
     */
    teams: z.union([z.literal(2), z.literal(3)]),
    width: z.number().positive(),
    height: z.number().positive(),
    /** Its ground (#3066): the whole rectangle, or an outline inside it. */
    bounds: boundsSchema,
    /** How many layers it has (ADR-0051), the ground and what is below and above it. */
    layers: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4)]),
    /** What its ground, walls, decks and ramps are made of (#3172). There is no default. */
    biome: z.enum(BIOMES),
    /** Its act of the Ascent's look (#3589), `null` off the Ascent. Only the renderer reads it. */
    ascentAct: z.enum(ASCENT_ACTS).nullable(),
    /** Which layer is the ground (#2973): 1 only on a map with a pit, the layer under it. */
    groundLayer: z.union([z.literal(0), z.literal(1)]),
    /** Required, may be empty, as `gates`: holes in the ground, on `groundLayer - 1` (#2973). */
    pits: z.array(pitSchema),
    /** Required, may be empty: floors under the ground, on `groundLayer - 1` (#2973). */
    tunnels: z.array(tunnelSchema),
    /** Required, may be empty, as `gates`. */
    decks: z.array(deckSchema),
    /** Required, may be empty, as `gates` (#3293). */
    overhangs: z.array(overhangSchema).max(MAX_OVERHANGS),
    /** Required, may be empty, as `gates`. */
    transitions: z.array(transitionSchema),
    /** Required, may be empty, as `gates` (#3069). */
    dropOffs: z.array(dropOffSchema).max(MAX_DROP_OFFS),
    walls: z.array(wallSchema),
    /** Its water (#2983); without it, the map has none. */
    water: z.array(waterSchema).max(MAX_WATER_BODIES).optional(),
    /** Its effect zones (ADR-0053); without it, the map has none. */
    zones: z.array(zoneSchema).max(MAX_ZONES).optional(),
    spawnPoints: z.array(spawnPointSchema).min(1),
    /** Required, may be empty: a map without objectives says so. */
    objectives: z.array(objectiveSchema),
    /** Required, may be empty, as `objectives` (#2691). */
    gates: z.array(gateSchema).max(MAX_TOGGLES),
    switches: z.array(switchSchema).max(MAX_SWITCHES).optional(),
    /** Its portals (#3030); without it, the map has none. */
    teleports: z.array(teleportSchema).max(MAX_TELEPORTS).optional(),
    /** Its breakable walls (#3031); without it, the map has none. */
    breakables: z.array(breakableSchema).max(MAX_BREAKABLES).optional(),
    /**
     * The level of its Ghostly Heroes (#2689): 20, 24 or 28, by where in
     * Heroes' Ascent it stands. With it, the map has one `ghost-spawn` per
     * team, whatever its mode; without it, none. King of the Hill needs one.
     */
    ghostLevel: z.union([z.literal(20), z.literal(24), z.literal(28)]).optional(),
    /** One of the Hall of Heroes' (#2700): it plays `HALLS_MATCH_RULES`. */
    halls: z.literal(true).optional(),
    /** Threefold Keep (#2699): it plays `THREEFOLD_KEEP_MATCH_RULES`. */
    keep: z.literal(true).optional(),
    /** Where a relic scores (#2695): a Relic Run map says, no other map does. */
    relicTarget: z.enum(["altar", "own-ghost"]).optional(),
    /** Whose relic a team carries (#2695): a Relic Run map says, no other map does. */
    relicCarry: z.enum(["own", "foe"]).optional(),
    /** How it is lit (ADR-0052); without it the map is lit flat. */
    lighting: lightingSchema.optional(),
    /** Its fog, smoke, steam and weather (#3032); without it, the map has none. */
    atmosphere: atmosphereSchema.optional(),
    /** Its paved surfaces (#3210): only the renderer reads them; without it, the map has none. */
    paving: z.array(pavingSchema).max(MAX_PAVING).optional(),
    /** Required, may be empty, as `gates` (#4013): its props. Only the renderer reads them. */
    decor: z.array(decorSchema).max(MAX_DECOR),
  })
  .superRefine((map, context) => {
    if (map.teams !== 2 && TWO_TEAM_MODES.includes(map.mode)) {
      context.addIssue({
        code: "custom",
        path: ["teams"],
        message: `a ${map.mode} map has two teams, not ${String(map.teams)}`,
      });
    }
    map.spawnPoints.forEach((spawn, index) => {
      if (spawn.team >= map.teams) {
        context.addIssue({
          code: "custom",
          path: ["spawnPoints", index, "team"],
          message: `spawn ${String(index)} is team ${String(spawn.team)}, not one of ${String(map.teams)}`,
        });
      }
    });
    const relicRun = map.mode === "relic-run";
    if (
      relicRun !== (map.relicTarget !== undefined) ||
      relicRun !== (map.relicCarry !== undefined)
    ) {
      context.addIssue({
        code: "custom",
        path: ["relicTarget"],
        message: "a relic-run map has a relicTarget and a relicCarry, and no other map does",
      });
    }
    const ownGhost = map.relicTarget === "own-ghost";
    const byMode = ownGhost ? OWN_GHOST_RELIC_OBJECTIVES : (OBJECTIVES_BY_MODE[map.mode] ?? []);
    const kinds: readonly TeamKind[] = [
      ...byMode,
      ...(map.ghostLevel !== undefined && !byMode.includes("ghost-spawn")
        ? (["ghost-spawn"] as const)
        : []),
      // A Storm Beacon is captured with a flag (#2694): one per team with it, none without.
      ...(map.objectives.some((objective) => objective.kind === "storm-beacon")
        ? (["flag-spawn"] as const)
        : []),
    ];
    if (byMode.includes("ghost-spawn") && map.ghostLevel === undefined) {
      context.addIssue({
        code: "custom",
        path: ["ghostLevel"],
        message: `a ${map.mode} map has ghosts, so a ghostLevel`,
      });
    }
    const shared = ownGhost ? [] : (SHARED_OBJECTIVES_BY_MODE[map.mode] ?? []);
    const allowed: readonly Objective["kind"][] = [...kinds, ...shared];
    for (const kind of new Set(map.objectives.map((objective) => objective.kind))) {
      if (!allowed.includes(kind)) {
        context.addIssue({
          code: "custom",
          path: ["objectives"],
          message: `a ${map.mode} map has no ${OBJECTIVE_NAMES[kind]}`,
        });
      }
    }
    for (const kind of shared) {
      const count = map.objectives.filter((objective) => objective.kind === kind).length;
      const { min, max } = SHARED_COUNTS[kind];
      if (count < min || count > max) {
        const wanted = min === max ? "one" : `${String(min)} to ${String(max)}`;
        context.addIssue({
          code: "custom",
          path: ["objectives"],
          message: `a ${map.mode} map has ${String(count)} ${OBJECTIVE_NAMES[kind]}s, not ${wanted}`,
        });
      }
    }
    const teams = new Set(map.spawnPoints.map((spawn) => spawn.team));
    for (const kind of kinds.filter((each) => ONE_PER_TEAM.includes(each))) {
      for (const team of teams) {
        const count = map.objectives.filter(
          (objective) => objective.kind === kind && objective.team === team,
        ).length;
        if (count !== 1) {
          context.addIssue({
            code: "custom",
            path: ["objectives"],
            message: `team ${String(team)} has ${String(count)} ${OBJECTIVE_NAMES[kind]}s, not one`,
          });
        }
      }
    }
    for (const team of teams) {
      const bodyguards = map.objectives.filter(
        (objective) =>
          objective.kind === "guard" && objective.team === team && objective.role === "bodyguard",
      ).length;
      if (bodyguards > 1) {
        context.addIssue({
          code: "custom",
          path: ["objectives"],
          message: `team ${String(team)} has ${String(bodyguards)} bodyguards, at most one`,
        });
      }
    }
    const layerInRange = (layer: number, path: (string | number)[]): void => {
      if (layer >= map.layers) {
        context.addIssue({
          code: "custom",
          path,
          message: `layer ${String(layer)} is not one of the map's ${String(map.layers)}`,
        });
      }
    };
    if (map.bounds.kind === "outline") {
      const { outline } = map.bounds;
      if (outline.some(({ x, y }) => x < 0 || y < 0 || x > map.width || y > map.height)) {
        context.addIssue({
          code: "custom",
          path: ["bounds", "outline"],
          message: "the ground's outline must lie on the map",
        });
      }
      if (!outlineSimple(outline)) {
        context.addIssue({
          code: "custom",
          path: ["bounds", "outline"],
          message: "the ground's outline must not cross itself",
        });
      }
      const navPoints = navCopy(outline, { tolerance: NAV_COPY_TOLERANCE, grow: "in" }).length;
      if (navPoints > MAX_OUTLINE_NAV_POINTS) {
        context.addIssue({
          code: "custom",
          path: ["bounds", "outline"],
          message: `the ground's outline has ${String(navPoints)} corners for the bots, more than ${String(MAX_OUTLINE_NAV_POINTS)}`,
        });
      }
    }
    // Spawns, objectives, levers and plates stand on the ground through
    // `standsClear`; a deck may overhang the outside, it is a floor above.
    const offGround = (shape: Shape, path: (string | number)[], what: string): void => {
      if (!shapeOnGround(map.bounds, shape)) {
        context.addIssue({
          code: "custom",
          path,
          message: `${what} must be inside the ground's outline`,
        });
      }
    };
    map.transitions.forEach((transition, index) => {
      offGround(transition.area, ["transitions", index, "area"], `transition ${String(index)}`);
    });
    map.gates.forEach((gate, index) => {
      if (gate.wall.layer === map.groundLayer) {
        offGround(gate.wall, ["gates", index, "wall"], `gate ${gate.id}`);
      }
    });
    (map.zones ?? []).forEach((zone, index) => {
      if (zone.layer === map.groundLayer) {
        offGround(zone.area, ["zones", index, "area"], `zone ${zone.id}`);
      }
    });
    map.objectives.forEach((objective, index) => {
      if (objective.kind === "start-line") {
        offGround(objective.area, ["objectives", index], "the start line");
      }
    });
    // A ground wall past the outline hangs its rock and collision in the
    // void beyond the rim (#4815); a wall on an upper layer is a deck's or
    // a bridge's and may overhang, as the deck does.
    map.walls.forEach((wall, index) => {
      if (wall.layer === map.groundLayer) {
        offGround(wall, ["walls", index], `wall ${String(index)}`);
      }
    });
    map.walls.forEach((wall, index) => {
      layerInRange(wall.layer, ["walls", index, "layer"]);
    });
    map.gates.forEach((gate, index) => {
      layerInRange(gate.wall.layer, ["gates", index, "wall", "layer"]);
    });
    (map.breakables ?? []).forEach((breakable, index) => {
      layerInRange(breakable.wall.layer, ["breakables", index, "wall", "layer"]);
    });
    map.objectives.forEach((objective, index) => {
      layerInRange(objective.layer, ["objectives", index, "layer"]);
    });
    map.spawnPoints.forEach((spawn, index) => {
      layerInRange(spawn.layer, ["spawnPoints", index, "layer"]);
      if (!standsClear(map, spawn.position, spawn.layer)) {
        context.addIssue({
          code: "custom",
          path: ["spawnPoints", index],
          message: `spawn ${String(index)} must be on its layer's walkable area and a body clear of that layer's walls`,
        });
      }
    });
    const overhangIds = new Set<string>();
    map.overhangs.forEach((overhang, index) => {
      layerInRange(overhang.layer, ["overhangs", index, "layer"]);
      if (overhang.layer <= map.groundLayer) {
        context.addIssue({
          code: "custom",
          path: ["overhangs", index, "layer"],
          message: `overhang ${overhang.id} is on layer ${String(overhang.layer)}, not above the ground`,
        });
      }
      if (overhangIds.has(overhang.id)) {
        context.addIssue({
          code: "custom",
          path: ["overhangs", index, "id"],
          message: `overhang id ${overhang.id} is used twice`,
        });
      }
      overhangIds.add(overhang.id);
      // Wholly over the ground (#4550): a beam past the edge hangs in the void.
      const inMap = shapeVertices(overhang.footprint).every(
        (corner) =>
          corner.x >= 0 && corner.y >= 0 && corner.x <= map.width && corner.y <= map.height,
      );
      if (!inMap || !shapeOnGround(map.bounds, overhang.footprint)) {
        context.addIssue({
          code: "custom",
          path: ["overhangs", index, "footprint"],
          message: `overhang ${overhang.id} must be inside the ground's outline`,
        });
      }
    });
    const deckIds = new Set<string>();
    const touches = (transition: Transition, deck: Deck): boolean =>
      (transition.to === deck.layer || transition.from === deck.layer) &&
      shapesOverlap(transition.area, deck.footprint);
    map.decks.forEach((deck, index) => {
      layerInRange(deck.layer, ["decks", index, "layer"]);
      if (deck.layer <= map.groundLayer) {
        context.addIssue({
          code: "custom",
          path: ["decks", index, "layer"],
          message: `deck ${deck.id} is on layer ${String(deck.layer)}, not above the ground`,
        });
      }
      if (deckIds.has(deck.id)) {
        context.addIssue({
          code: "custom",
          path: ["decks", index, "id"],
          message: `deck id ${deck.id} is used twice`,
        });
      }
      deckIds.add(deck.id);
      const corners = shapeVertices(deck.footprint);
      const across = (axis: "x" | "y"): number =>
        Math.max(...corners.map((corner) => corner[axis])) -
        Math.min(...corners.map((corner) => corner[axis]));
      if (deck.look === "tower" && Math.max(across("x"), across("y")) > MAX_TOWER_SIZE) {
        context.addIssue({
          code: "custom",
          path: ["decks", index, "footprint"],
          message: `tower ${deck.id} is ${String(across("x"))} × ${String(across("y"))}, wider than the ${String(MAX_TOWER_SIZE)} a tower may be`,
        });
      }
      if (deck.look === "plinth") {
        if (Math.max(across("x"), across("y")) > MAX_PLINTH_SIZE) {
          context.addIssue({
            code: "custom",
            path: ["decks", index, "footprint"],
            message: `plinth ${deck.id} is ${String(across("x"))} × ${String(across("y"))}, wider than the ${String(MAX_PLINTH_SIZE)} a plinth may be`,
          });
        }
        if (deck.layer !== map.groundLayer + 1) {
          context.addIssue({
            code: "custom",
            path: ["decks", index, "layer"],
            message: `plinth ${deck.id} is on layer ${String(deck.layer)}, not one step above the ground`,
          });
        }
      }
      if (
        deck.look === "pier" &&
        !(map.water ?? []).some(
          (body) => body.layer < deck.layer && shapesOverlap(body.area, deck.footprint),
        )
      ) {
        context.addIssue({
          code: "custom",
          path: ["decks", index, "footprint"],
          message: `pier ${deck.id} stands over no water`,
        });
      }
      if (deck.look === "wall-walk") {
        // A stone gate is wall to stand on, open or shut; an energy barrier is no floor (#3104).
        const gatesBelow = map.gates.filter(({ wall }) => wall.layer === deck.layer - 1);
        const stone = gatesBelow.filter(({ blocks }) => blocks === "all").map(({ wall }) => wall);
        const under = [...map.walls.filter((wall) => wall.layer === deck.layer - 1), ...stone];
        if (!overWalls(deck.footprint, under)) {
          const barriers = gatesBelow.filter(({ blocks }) => blocks === "bodies-and-shots");
          const spanned = overWalls(deck.footprint, [...under, ...barriers.map(({ wall }) => wall)])
            ? barriers.filter(
                (barrier) =>
                  !overWalls(deck.footprint, [
                    ...under,
                    ...barriers.filter((other) => other !== barrier).map(({ wall }) => wall),
                  ]),
              )
            : [];
          const gap = spanned.map(({ id }) => `, energy barrier ${id} is no floor`).join("");
          context.addIssue({
            code: "custom",
            path: ["decks", index, "footprint"],
            message: `wall-walk ${deck.id} does not lie over walls on layer ${String(deck.layer - 1)}${gap}`,
          });
        }
      }
      if (!shapeInBounds(deck.footprint, map.width, map.height)) {
        context.addIssue({
          code: "custom",
          path: ["decks", index, "footprint"],
          message: `deck ${deck.id}'s footprint is outside the map`,
        });
      }
      const reached = map.transitions.some(
        (transition) => transition.to === deck.layer && touches(transition, deck),
      );
      if (!reached) {
        context.addIssue({
          code: "custom",
          path: ["decks", index],
          message: `deck ${deck.id} has no transition up to it touching it`,
        });
      }
      const switched = deck.switched;
      if (switched !== null) {
        const issue = (message: string): void => {
          context.addIssue({ code: "custom", path: ["decks", index, "switched"], message });
        };
        if (!SWITCHED_DECK_LOOKS[switched.whenDown].includes(deck.look)) {
          issue(`deck ${deck.id} is a ${deck.look}, which cannot ${switched.whenDown}`);
        }
        if ((switched.whenDown === "push-off") !== (switched.hinge !== null)) {
          issue(`deck ${deck.id} has a hinge only if it pushes off, as a drawbridge does`);
        }
        if (switched.whenDown === "fall" && !switched.once) {
          issue(`deck ${deck.id} falls, so it goes down once`);
        }
        if (
          switched.afterCrossings !== null &&
          (!switched.startsUp || switched.whenDown !== "fall")
        ) {
          issue(`deck ${deck.id} collapses under crossings, so it starts up and falls`);
        }
        if (
          switched.afterCrossings === null &&
          !(map.switches ?? []).some((lever) => lever.targets.includes(deck.id))
        ) {
          issue(
            `deck ${deck.id} is switched, and no switch names it nor do crossings bring it down`,
          );
        }
      }
    });
    /** Whether a body at `position` on `layer` would stand on a switched deck (#3068). */
    const onSwitchedDeck = (position: Vec2Data, layer: number): boolean =>
      map.decks.some(
        (deck) =>
          deck.switched !== null &&
          deck.layer === layer &&
          (pointInShape(position, deck.footprint) ||
            wallToSegments(deck.footprint).some(
              (side) => distancePointToSegment(position, side) < BODY_RADIUS,
            )),
      );
    map.spawnPoints.forEach((spawn, index) => {
      if (onSwitchedDeck(spawn.position, spawn.layer)) {
        context.addIssue({
          code: "custom",
          path: ["spawnPoints", index],
          message: `spawn ${String(index)} stands on a switched deck`,
        });
      }
    });
    map.objectives.forEach((objective, index) => {
      if ("position" in objective && onSwitchedDeck(objective.position, objective.layer)) {
        context.addIssue({
          code: "custom",
          path: ["objectives", index],
          message: `objective ${String(index)} stands on a switched deck`,
        });
      }
    });
    (map.teleports ?? []).forEach((teleport, index) => {
      if (onSwitchedDeck(teleport.to.position, teleport.to.layer)) {
        context.addIssue({
          code: "custom",
          path: ["teleports", index, "to"],
          message: `teleport ${teleport.id} has its exit on a switched deck`,
        });
      }
    });
    map.transitions.forEach((transition, index) => {
      layerInRange(transition.from, ["transitions", index, "from"]);
      layerInRange(transition.to, ["transitions", index, "to"]);
      if (transition.to !== transition.from + 1) {
        context.addIssue({
          code: "custom",
          path: ["transitions", index, "to"],
          message: `transition ${String(index)} goes to ${String(transition.to)}, not one above ${String(transition.from)}`,
        });
      }
      if (!shapeInBounds(transition.area, map.width, map.height)) {
        context.addIssue({
          code: "custom",
          path: ["transitions", index, "area"],
          message: `transition ${String(index)}'s area is outside the map`,
        });
      }
      if (
        transition.from > map.groundLayer &&
        !map.decks.some((deck) => deck.layer === transition.from && touches(transition, deck))
      ) {
        context.addIssue({
          code: "custom",
          path: ["transitions", index, "from"],
          message: `transition ${String(index)} touches no deck on layer ${String(transition.from)}`,
        });
      }
      // Measured as pathing measures it (#2995).
      const area = shapeVertices(transition.area);
      const uphill = UPHILL[transition.uphill];
      const length = rampLength(area, uphill);
      const least = minRampLength(BODY_RADIUS);
      if (length < least) {
        context.addIssue({
          code: "custom",
          path: ["transitions", index],
          message: `transition ${String(index)} is ${length.toFixed(1)} long uphill, shorter than the ${least.toFixed(1)} a body needs to route over it`,
        });
      }
      const width = rampLength(area, { x: uphill.y, y: -uphill.x });
      if (width < MIN_RAMP_WIDTH) {
        context.addIssue({
          code: "custom",
          path: ["transitions", index, "area"],
          message: `transition ${String(index)} is ${width.toFixed(1)} wide, narrower than the ${String(MIN_RAMP_WIDTH)} a body needs`,
        });
      }
      if (transition.look === "ladder" && width > MAX_LADDER_WIDTH) {
        context.addIssue({
          code: "custom",
          path: ["transitions", index, "area"],
          message: `ladder ${String(index)} is ${width.toFixed(1)} wide, wider than the ${String(MAX_LADDER_WIDTH)} a ladder may be`,
        });
      }
      if (map.transitions.findIndex(({ id }) => id === transition.id) < index) {
        context.addIssue({
          code: "custom",
          path: ["transitions", index, "id"],
          message: `transition id ${transition.id} is used twice`,
        });
      }
      if ((transition.look === "lift") !== (transition.lift !== null)) {
        context.addIssue({
          code: "custom",
          path: ["transitions", index, "lift"],
          message:
            transition.lift === null
              ? `transition ${transition.id} looks a lift but does not run as one`
              : `lift ${transition.id} must look a lift`,
        });
      }
      if (transition.to === map.groundLayer && !inPitUpToItsEdge(transition, map.pits)) {
        context.addIssue({
          code: "custom",
          path: ["transitions", index, "area"],
          message: `transition ${String(index)} goes up to the ground, so lies in a pit with its high edge on the pit's`,
        });
      }
    });
    // A body keeps its layer until well up or down a ramp, so it walks through
    // a wall inside one that pathing routes round (#3665). Along an edge is fine.
    const blockers = [
      ...map.walls.map((wall, index) => ({
        wall,
        path: ["walls", index],
        name: `wall ${String(index)}`,
      })),
      ...map.gates.map(({ wall, id }, index) => ({
        wall,
        path: ["gates", index, "wall"],
        name: `gate ${id}`,
      })),
      ...(map.breakables ?? []).map(({ wall, id }, index) => ({
        wall,
        path: ["breakables", index, "wall"],
        name: `breakable ${id}`,
      })),
    ];
    for (const transition of map.transitions) {
      for (const { wall, path, name } of blockers) {
        if (
          (wall.layer === transition.from || wall.layer === transition.to) &&
          shapesOverlapInterior(wall, transition.area)
        ) {
          context.addIssue({
            code: "custom",
            path,
            message: `${map.id}: ${name} stands inside transition ${transition.id} on its layer ${String(wall.layer)}, so bodies walk through it while pathing goes round`,
          });
        }
      }
    }
    for (let layer = map.groundLayer + 1; layer < map.layers; layer += 1) {
      if (!map.decks.some((deck) => deck.layer === layer)) {
        context.addIssue({
          code: "custom",
          path: ["layers"],
          message: `layer ${String(layer)} has no deck`,
        });
      }
    }
    if (map.groundLayer === 0 && map.pits.length + map.tunnels.length > 0) {
      context.addIssue({
        code: "custom",
        path: ["groundLayer"],
        message: "pits and tunnels are below the ground, and layer 0 has nothing below it",
      });
    }
    if (map.groundLayer === 1 && map.pits.length === 0) {
      context.addIssue({
        code: "custom",
        path: ["groundLayer"],
        message: "the ground is layer 1, so layer 0 under it needs a pit",
      });
    }
    const belowIds = new Set<string>();
    const belowGround = (kind: "pits" | "tunnels", below: Pit | Tunnel, index: number): void => {
      if (belowIds.has(below.id)) {
        context.addIssue({
          code: "custom",
          path: [kind, index, "id"],
          message: `id ${below.id} is used twice`,
        });
      }
      belowIds.add(below.id);
      if (!shapeInBounds(below.footprint, map.width, map.height)) {
        context.addIssue({
          code: "custom",
          path: [kind, index, "footprint"],
          message: `${below.id}'s footprint is outside the map`,
        });
      }
    };
    map.pits.forEach((pit, index) => {
      belowGround("pits", pit, index);
      // The floor and its lip draw one step south of the footprint (#3997).
      const south = Math.max(...shapeVertices(pit.footprint).map(({ y }) => y));
      if (south + ELEVATION_STEP > map.height) {
        context.addIssue({
          code: "custom",
          path: ["pits", index, "footprint"],
          message: `${map.id}: pit ${pit.id} ends less than ${String(ELEVATION_STEP)} above the south edge, so its floor draws past the map`,
        });
      }
      if (pit.footprint.kind === "polygon") {
        if (!outlineSimple(pit.footprint.points)) {
          context.addIssue({
            code: "custom",
            path: ["pits", index, "footprint"],
            message: `pit ${pit.id}'s rim crosses itself`,
          });
        }
        if (!xMonotone(pit.footprint.points)) {
          context.addIssue({
            code: "custom",
            path: ["pits", index, "footprint"],
            message: `pit ${pit.id}'s rim turns back on itself east or west: a north-south line must cross it at most twice`,
          });
        }
        // A tunnel's mouth and passage are cut into a rect pit's walls (#3329).
        const crossed = map.tunnels.find((tunnel) =>
          shapesOverlap(tunnel.footprint, pit.footprint),
        );
        if (crossed !== undefined) {
          context.addIssue({
            code: "custom",
            path: ["pits", index, "footprint"],
            message: `pit ${pit.id} is a polygon, and tunnel ${crossed.id} runs into it: only a rect pit has tunnels`,
          });
        }
      }
    });
    map.tunnels.forEach((tunnel, index) => {
      belowGround("tunnels", tunnel, index);
      if (!map.pits.some((pit) => shapesOverlap(tunnel.footprint, pit.footprint))) {
        context.addIssue({
          code: "custom",
          path: ["tunnels", index],
          message: `tunnel ${tunnel.id} touches no pit`,
        });
      }
    });
    const altar = map.objectives.find((objective) => objective.kind === "altar")?.position;
    map.gates.forEach((gate, index) => {
      const opener = gate.opener;
      if (
        opener.kind === "plate" &&
        opener.oneWay === true &&
        (altar === undefined ||
          firstHit(opener.plate, altar, wallToSegments(gate.wall)) !== undefined)
      ) {
        context.addIssue({
          code: "custom",
          path: ["gates", index, "opener", "plate"],
          message: `one-way gate ${gate.id} needs its plate on the altar's side`,
        });
      }
    });
    const statues = new Set(
      (map.breakables ?? []).filter(({ statue }) => statue === true).map(({ id }) => id),
    );
    const felledBy = new Set(
      (map.breakables ?? []).filter(({ statue }) => statue !== true).map(({ id }) => id),
    );
    map.gates.forEach((gate, index) => {
      const opener = gate.opener;
      if (opener.kind === "breakable" && !felledBy.has(opener.breakable)) {
        context.addIssue({
          code: "custom",
          path: ["gates", index, "opener", "breakable"],
          message: `gate ${gate.id} opens on breakable ${opener.breakable}, which the map has not, or is a statue`,
        });
      }
      if (opener.kind === "statues") {
        opener.statues.forEach((id, at) => {
          if (!statues.has(id) || opener.statues.indexOf(id) !== at) {
            context.addIssue({
              code: "custom",
              path: ["gates", index, "opener", "statues", at],
              message: `gate ${gate.id} opens on statue ${id}, which the map has not, or names twice`,
            });
          }
        });
      }
    });
    map.gates.forEach((gate, index) => {
      const opener = gate.opener;
      if (opener.kind !== "plate") {
        return;
      }
      const clear = standsClear(map, opener.plate, gate.wall.layer, wallToSegments(gate.wall));
      if (!clear || (opener.team !== null && !teams.has(opener.team))) {
        context.addIssue({
          code: "custom",
          path: ["gates", index],
          message: `gate ${gate.id} needs a spawning team or none, and its plate on the map and a body clear of every wall`,
        });
      }
    });
    map.objectives.forEach((objective, index) => {
      if (objective.kind === "start-line") {
        const { x, y, width, height } = objective.area;
        if (x < 0 || y < 0 || x + width > map.width || y + height > map.height) {
          context.addIssue({
            code: "custom",
            path: ["objectives", index],
            message: `objective ${String(index)} must lie on the map`,
          });
        }
        return;
      }
      const teamed = !("team" in objective) || teams.has(objective.team);
      if (!teamed || !standsClear(map, objective.position, objective.layer)) {
        context.addIssue({
          code: "custom",
          path: ["objectives", index],
          message: `objective ${String(index)} must be a spawning team's or shared, on the map and a body clear of every wall`,
        });
      }
    });

    const water = map.water ?? [];
    const waterIds = new Set<string>();
    /** Whether a body at `point` would stand in any of `area`. */
    const bodyIn = (point: Vec2Data, area: Shape): boolean =>
      pointInShape(point, area) ||
      wallToSegments(area).some((side) => distancePointToSegment(point, side) < BODY_RADIUS);
    map.dropOffs.forEach((dropOff, index) => {
      layerInRange(dropOff.layer, ["dropOffs", index, "layer"]);
      const fault = dropOffFault(map, dropOff, (point) =>
        water.some(
          (body) =>
            body.depth === "deep" && body.layer === dropOff.layer - 1 && bodyIn(point, body.area),
        ),
      );
      if (fault !== undefined) {
        context.addIssue({
          code: "custom",
          path: ["dropOffs", index],
          message: `drop-off ${String(index)} ${fault}`,
        });
      }
    });
    water.forEach((body, index) => {
      layerInRange(body.layer, ["water", index, "layer"]);
      if (waterIds.has(body.id)) {
        context.addIssue({
          code: "custom",
          path: ["water", index, "id"],
          message: `water id ${body.id} is used twice`,
        });
      }
      waterIds.add(body.id);
      if (body.basin === true && body.depth !== "deep") {
        context.addIssue({
          code: "custom",
          path: ["water", index, "basin"],
          message: `water ${body.id} is a basin, so it must be deep`,
        });
      }
      if (body.basin === true && body.glow === true) {
        context.addIssue({
          code: "custom",
          path: ["water", index, "glow"],
          message: `water ${body.id} is a basin, so it cannot glow`,
        });
      }
      if (!shapeInBounds(body.area, map.width, map.height)) {
        context.addIssue({
          code: "custom",
          path: ["water", index, "area"],
          message: `water ${body.id} is outside the map`,
        });
      }
      const decks = map.decks.filter((deck) => deck.layer === body.layer);
      if (
        body.layer > map.groundLayer &&
        !shapeVertices(body.area).every((point) =>
          decks.some((deck) => pointInShape(point, deck.footprint)),
        )
      ) {
        context.addIssue({
          code: "custom",
          path: ["water", index, "area"],
          message: `water ${body.id} on layer ${String(body.layer)} is not on a deck`,
        });
      }
      water.slice(0, index).forEach((other) => {
        if (other.layer === body.layer && shapesOverlap(other.area, body.area)) {
          context.addIssue({
            code: "custom",
            path: ["water", index, "area"],
            message: `water ${body.id} overlaps water ${other.id}`,
          });
        }
      });
      const blocked = (path: (string | number)[], what: string): void => {
        context.addIssue({
          code: "custom",
          path: ["water", index, "area"],
          message: `${body.depth} water ${body.id} covers ${what} (${path.join(".")})`,
        });
      };
      // Nobody starts a fight wading (#3463): shallow water slows, so it
      // keeps off spawns too. An objective may stand in it.
      map.spawnPoints.forEach((spawn, at) => {
        if (spawn.layer === body.layer && bodyIn(spawn.position, body.area)) {
          blocked(["spawnPoints", at], "a spawn");
        }
      });
      if (body.depth === "shallow") {
        return;
      }
      map.objectives.forEach((objective, at) => {
        const covered =
          objective.layer === body.layer &&
          (objective.kind === "start-line"
            ? shapesOverlap(objective.area, body.area)
            : bodyIn(objective.position, body.area));
        if (covered) {
          blocked(["objectives", at], `an objective, ${OBJECTIVE_NAMES[objective.kind]}`);
        }
      });
      map.gates.forEach((gate, at) => {
        if (
          gate.wall.layer === body.layer &&
          (shapesOverlap(gate.wall, body.area) ||
            (gate.opener.kind === "plate" && bodyIn(gate.opener.plate, body.area)))
        ) {
          blocked(["gates", at], "a gate");
        }
      });
      (map.breakables ?? []).forEach((breakable, at) => {
        if (breakable.wall.layer === body.layer && shapesOverlap(breakable.wall, body.area)) {
          blocked(["breakables", at], "a breakable wall");
        }
      });
      (map.switches ?? []).forEach((lever, at) => {
        if (lever.layer === body.layer && bodyIn(lever.position, body.area)) {
          blocked(["switches", at], "a switch");
        }
      });
      map.transitions.forEach((transition, at) => {
        if (
          (transition.from === body.layer || transition.to === body.layer) &&
          shapesOverlap(transition.area, body.area)
        ) {
          blocked(["transitions", at], "a transition");
        }
      });
    });

    // A teleport's entry is ground routes go round as well (#3030). The
    // bots read each as its nav copy (#4303).
    const harmful = [
      ...(map.zones ?? [])
        .filter((zone) => ZONE_RULES[zone.kind].harmful)
        .map((zone) => zoneReach(shapeVertices(zone.area), zone.path)),
      ...(map.teleports ?? []).map(({ from }) => shapeVertices(from.area)),
    ];
    const storedPoints = harmful.reduce((sum, polygon) => sum + polygon.length, 0);
    if (storedPoints > MAX_HARMFUL_ZONE_STORED_POINTS) {
      context.addIssue({
        code: "custom",
        path: ["zones"],
        message: `harmful zones and teleport entries have ${String(storedPoints)} corners, more than ${String(MAX_HARMFUL_ZONE_STORED_POINTS)}`,
      });
    }
    const harmfulPoints = harmfulNavCopies(harmful).reduce((sum, copy) => sum + copy.length, 0);
    if (harmfulPoints > MAX_HARMFUL_ZONE_POINTS) {
      context.addIssue({
        code: "custom",
        path: ["zones"],
        message: `harmful zones and teleport entries have ${String(harmfulPoints)} corners for the bots, more than ${String(MAX_HARMFUL_ZONE_POINTS)}`,
      });
    }
    const zoneIds = new Set<string>();
    (map.zones ?? []).forEach((zone, index) => {
      layerInRange(zone.layer, ["zones", index, "layer"]);
      if (zoneIds.has(zone.id)) {
        context.addIssue({
          code: "custom",
          path: ["zones", index, "id"],
          message: `zone id ${zone.id} is used twice`,
        });
      }
      zoneIds.add(zone.id);
      if (!shapeInBounds(zone.area, map.width, map.height)) {
        context.addIssue({
          code: "custom",
          path: ["zones", index, "area"],
          message: `zone ${zone.id} is outside the map`,
        });
      }
      for (const { at, message } of zoneTimingIssues(zone)) {
        context.addIssue({ code: "custom", path: ["zones", index, ...at], message });
      }
      const reach = zoneReach(shapeVertices(zone.area), zone.path);
      if (
        zone.path !== undefined &&
        !reach.every(({ x, y }) => x >= 0 && y >= 0 && x <= map.width && y <= map.height)
      ) {
        context.addIssue({
          code: "custom",
          path: ["zones", index, "path"],
          message: `zone ${zone.id} moves outside the map`,
        });
      }
    });

    const gateKinds = new Map(map.gates.map((gate) => [gate.id, gate.opener.kind]));
    const switchedDeckIds = new Set(
      map.decks.flatMap((deck) => (deck.switched === null ? [] : [deck.id])),
    );
    const leverLiftIds = new Set(
      map.transitions.flatMap(({ id, lift }) => (lift?.kind === "lever" ? [id] : [])),
    );
    const liftCount = map.transitions.filter(({ lift }) => lift !== null).length;
    map.transitions.forEach((transition, index) => {
      if (
        transition.lift !== null &&
        (map.gates.some(({ id }) => id === transition.id) ||
          map.decks.some(({ id }) => id === transition.id) ||
          (map.teleports ?? []).some(({ id }) => id === transition.id))
      ) {
        context.addIssue({
          code: "custom",
          path: ["transitions", index, "id"],
          message: `lift id ${transition.id} is also a gate's, deck's or teleport's`,
        });
      }
    });
    map.gates.forEach((gate, index) => {
      if (
        map.gates.findIndex(({ id }) => id === gate.id) < index ||
        map.decks.some(({ id }) => id === gate.id)
      ) {
        context.addIssue({
          code: "custom",
          path: ["gates", index, "id"],
          message: `gate id ${gate.id} is used twice among gates and decks`,
        });
      }
    });
    const teleports = map.teleports ?? [];
    const teleportIds = new Set(teleports.map((teleport) => teleport.id));
    const switched = new Set<string>();
    const switchIds = new Set<string>();
    (map.switches ?? []).forEach((lever, index) => {
      layerInRange(lever.layer, ["switches", index, "layer"]);
      if (switchIds.has(lever.id)) {
        context.addIssue({
          code: "custom",
          path: ["switches", index, "id"],
          message: `switch id ${lever.id} is used twice`,
        });
      }
      switchIds.add(lever.id);
      if (!standsClear(map, lever.position, lever.layer)) {
        context.addIssue({
          code: "custom",
          path: ["switches", index, "position"],
          message: `switch ${lever.id} needs a body clear of every wall, on its layer's ground`,
        });
      }
      lever.targets.forEach((target, at) => {
        switched.add(target);
        const kind = gateKinds.get(target);
        if (
          kind !== "switch" &&
          !teleportIds.has(target) &&
          !switchedDeckIds.has(target) &&
          !leverLiftIds.has(target)
        ) {
          context.addIssue({
            code: "custom",
            path: ["switches", index, "targets", at],
            message:
              kind === undefined
                ? `switch ${lever.id} names ${target}, which is no gate, teleport, switched deck or lever lift`
                : `switch ${lever.id} names ${target}, a plate's gate`,
          });
        }
      });
    });
    map.transitions.forEach((transition, index) => {
      if (leverLiftIds.has(transition.id) && !switched.has(transition.id)) {
        context.addIssue({
          code: "custom",
          path: ["transitions", index, "lift"],
          message: `lever lift ${transition.id} is named by no switch`,
        });
      }
    });
    map.gates.forEach((gate, index) => {
      if (gate.opener.kind === "switch" && !switched.has(gate.id)) {
        context.addIssue({
          code: "custom",
          path: ["gates", index, "opener"],
          message: `gate ${gate.id} opens by switch, and no switch names it`,
        });
      }
    });
    teleports.forEach((teleport, index) => {
      const at = (...rest: (string | number)[]): (string | number)[] => [
        "teleports",
        index,
        ...rest,
      ];
      const issue = (path: (string | number)[], message: string): void => {
        context.addIssue({ code: "custom", path, message });
      };
      layerInRange(teleport.from.layer, at("from", "layer"));
      layerInRange(teleport.to.layer, at("to", "layer"));
      if (
        gateKinds.has(teleport.id) ||
        map.decks.some(({ id }) => id === teleport.id) ||
        teleports.findIndex(({ id }) => id === teleport.id) < index
      ) {
        issue(
          at("id"),
          `teleport id ${teleport.id} is used twice among gates, decks and teleports`,
        );
      }
      const exit = teleport.to;
      if (!standsClear(map, exit.position, exit.layer)) {
        issue(
          at("to"),
          `teleport ${teleport.id} needs its exit clear of every wall, on its layer's ground`,
        );
      }
      if (
        teleports.some(({ from }) => from.layer === exit.layer && bodyIn(exit.position, from.area))
      ) {
        issue(at("to"), `teleport ${teleport.id} has its exit in a teleport's entry`);
      }
      if (
        water.some(
          (body) =>
            body.depth === "deep" && body.layer === exit.layer && bodyIn(exit.position, body.area),
        )
      ) {
        issue(at("to"), `teleport ${teleport.id} has its exit in deep water`);
      }
      if (!teleport.enabled && !switched.has(teleport.id)) {
        issue(at("enabled"), `teleport ${teleport.id} starts off, and no switch names it`);
      }
    });
    const breakables = map.breakables ?? [];
    const breakableIds = new Set<string>();
    breakables.forEach((breakable, index) => {
      const issue = (message: string): void => {
        context.addIssue({ code: "custom", path: ["breakables", index], message });
      };
      if (breakableIds.has(breakable.id)) {
        issue(`breakable id ${breakable.id} is used twice`);
      }
      breakableIds.add(breakable.id);
      if (breakable.target !== true && breakable.health < MIN_WALL_HEALTH) {
        issue(
          `breakable ${breakable.id} needs health ${String(MIN_WALL_HEALTH)} or more: only a target has less`,
        );
      }
      const layer = breakable.wall.layer;
      const sides = wallToSegments(breakable.wall);
      const covers = (point: Vec2Data): boolean =>
        pointInShape(point, breakable.wall) ||
        sides.some((side) => distancePointToSegment(point, side) < BODY_RADIUS);
      (map.switches ?? []).forEach((lever) => {
        if (lever.layer === layer && covers(lever.position)) {
          issue(`breakable ${breakable.id} covers switch ${lever.id}`);
        }
      });
      map.gates.forEach((gate) => {
        const opener = gate.opener;
        if (opener.kind === "plate" && gate.wall.layer === layer && covers(opener.plate)) {
          issue(`breakable ${breakable.id} covers gate ${gate.id}'s plate`);
        }
      });
    });
    // Each gate, breakable, switched teleport, switched deck and lift doubles the match's pre-built paths.
    const toggles =
      map.gates.length +
      breakables.length +
      teleports.filter(({ id }) => switched.has(id)).length +
      switchedDeckIds.size +
      liftCount;
    if (toggles > MAX_TOGGLES) {
      context.addIssue({
        code: "custom",
        path: ["gates"],
        message: `${String(toggles)} gates, breakables, switched teleports, switched decks and lifts, more than ${String(MAX_TOGGLES)}`,
      });
    }

    const lighting = map.lighting;
    if (lighting !== undefined) {
      const lightIds = new Set<string>();
      lighting.lights.forEach((light, index) => {
        const onMap =
          light.position.x >= 0 &&
          light.position.y >= 0 &&
          light.position.x <= map.width &&
          light.position.y <= map.height;
        if (light.layer >= map.layers || !onMap || lightIds.has(light.id)) {
          context.addIssue({
            code: "custom",
            path: ["lighting", "lights", index],
            message: `light ${String(index)} must have its own id, on one of the map's layers and on the map`,
          });
        }
        lightIds.add(light.id);
      });
      // An indoor shape darkens its own layer (#4721): a deck of that layer is open sky.
      lighting.indoor.forEach((shape, index) => {
        layerInRange(shape.layer, ["lighting", "indoor", index, "layer"]);
        const deck = map.decks.find(
          (deck) =>
            deck.layer === shape.layer && shapesOverlapInterior(shape.footprint, deck.footprint),
        );
        if (deck !== undefined) {
          context.addIssue({
            code: "custom",
            path: ["lighting", "indoor", index, "footprint"],
            message: `indoor shape ${String(index)} lies over deck ${deck.id} of its own layer`,
          });
        }
      });
    }

    const atmosphere = map.atmosphere;
    if (atmosphere !== undefined) {
      atmosphere.fog.forEach((bank, index) => {
        layerInRange(bank.layer, ["atmosphere", "fog", index, "layer"]);
        if (!shapeInBounds(bank.area, map.width, map.height)) {
          context.addIssue({
            code: "custom",
            path: ["atmosphere", "fog", index, "area"],
            message: `fog bank ${String(index)} is outside the map`,
          });
        }
      });
      const plumeIds = new Set<string>();
      atmosphere.plumes.forEach((plume, index) => {
        layerInRange(plume.layer, ["atmosphere", "plumes", index, "layer"]);
        const onMap =
          plume.position.x >= 0 &&
          plume.position.y >= 0 &&
          plume.position.x <= map.width &&
          plume.position.y <= map.height;
        if (!onMap || plumeIds.has(plume.id)) {
          context.addIssue({
            code: "custom",
            path: ["atmosphere", "plumes", index],
            message: `plume ${String(index)} must have its own id and be on the map`,
          });
        }
        plumeIds.add(plume.id);
      });
      const shaftIds = new Set<string>();
      atmosphere.shafts.forEach((shaft, index) => {
        layerInRange(shaft.layer, ["atmosphere", "shafts", index, "layer"]);
        const onMap =
          shaft.position.x >= 0 &&
          shaft.position.y >= 0 &&
          shaft.position.x <= map.width &&
          shaft.position.y <= map.height;
        if (!onMap || shaftIds.has(shaft.id)) {
          context.addIssue({
            code: "custom",
            path: ["atmosphere", "shafts", index],
            message: `shaft ${String(index)} must have its own id and be on the map`,
          });
        }
        shaftIds.add(shaft.id);
      });
      for (const { path, message } of actIssues(map.ascentAct, atmosphere)) {
        context.addIssue({ code: "custom", path: ["atmosphere", ...path], message });
      }
    }

    const pavingIds = new Set<string>();
    (map.paving ?? []).forEach((paving, index) => {
      layerInRange(paving.layer, ["paving", index, "layer"]);
      if (pavingIds.has(paving.id)) {
        context.addIssue({
          code: "custom",
          path: ["paving", index, "id"],
          message: `paving id ${paving.id} is used twice`,
        });
      }
      pavingIds.add(paving.id);
      if (!shapeInBounds(paving.area, map.width, map.height)) {
        context.addIssue({
          code: "custom",
          path: ["paving", index, "area"],
          message: `paving ${paving.id} is outside the map`,
        });
      }
    });

    const decorIds = new Set<string>();
    let animated = 0;
    map.decor.forEach((prop, index) => {
      const issue = (path: (string | number)[], message: string): void => {
        context.addIssue({ code: "custom", path: ["decor", index, ...path], message });
      };
      layerInRange(prop.layer, ["decor", index, "layer"]);
      if (decorIds.has(prop.id)) {
        issue(["id"], `decor id ${prop.id} is used twice`);
      }
      decorIds.add(prop.id);
      const refusal = decorRefusal(map, prop);
      if (refusal !== undefined) {
        issue(["at"], `decor ${prop.id} ${refusal}`);
      }
      if (ANIMATED_DECOR_KINDS.includes(prop.kind)) {
        animated += 1;
        if (animated === MAX_ANIMATED_DECOR + 1) {
          issue(["kind"], `at most ${String(MAX_ANIMATED_DECOR)} decor props may move`);
        }
      }
    });
  });

export type Vec2Data = z.infer<typeof vec2Schema>;
export type RectWall = z.infer<typeof rectWallSchema>;
export type PolygonWall = z.infer<typeof polygonWallSchema>;
export type Shape = z.infer<typeof shapeSchema>;
export type Wall = z.infer<typeof wallSchema>;
export type Deck = z.infer<typeof deckSchema>;
export type DeckLook = Deck["look"];
export type Overhang = z.infer<typeof overhangSchema>;
export type OverhangLook = Overhang["look"];
export type TransitionLook = Transition["look"];
export type Transition = z.infer<typeof transitionSchema>;
export type Pit = z.infer<typeof pitSchema>;
export type Tunnel = z.infer<typeof tunnelSchema>;
export type DropOff = z.infer<typeof dropOffSchema>;
export type SpawnPoint = z.infer<typeof spawnPointSchema>;
export type Objective = z.infer<typeof objectiveSchema>;
export type MapLighting = z.infer<typeof lightingSchema>;
export type MapAtmosphere = z.infer<typeof atmosphereSchema>;
export type Water = z.infer<typeof waterSchema>;
export type MapPaving = z.infer<typeof pavingSchema>;
export type PavingLook = MapPaving["look"];
export type Zone = z.infer<typeof zoneSchema>;
export type Gate = z.infer<typeof gateSchema>;
export type GateLook = Gate["look"];
/** How a switched deck (#3068) comes and goes, as the map lays it out. */
export type SwitchedDeckData = NonNullable<Deck["switched"]>;
/** How a lift (#3079) runs, as the map lays it out. */
export type TransitionLift = NonNullable<Transition["lift"]>;
export type GateOpener = z.infer<typeof openerSchema>;
export type Switch = z.infer<typeof switchSchema>;
export type Teleport = z.infer<typeof teleportSchema>;
export type MapData = z.infer<typeof mapDataSchema>;
export type MapBounds = z.infer<typeof boundsSchema>;
export type OutsideKind = (typeof OUTSIDE_KINDS)[number];

export class MapValidationError extends Error {
  public override readonly name = "MapValidationError";
}

/**
 * Validate an arbitrary parsed JSON value as `MapData`, or throw with every
 * failing field named — never silently drop an unrecognized/malformed field
 * (brief §7.8's "never silently discard unknown fields" applies just as
 * much to map data as to skill data).
 */
export function validateMapData(value: unknown): MapData {
  const result = mapDataSchema.safeParse(value);
  if (!result.success) {
    const issues = result.error.issues
      .map((issue) => `  - ${issue.path.join(".") || "(root)"}: ${issue.message}`)
      .join("\n");
    throw new MapValidationError(`Invalid map data:\n${issues}`);
  }
  return result.data;
}
