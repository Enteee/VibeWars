/**
 * Map 2.0's map interpretation (#4925, epic #4915 Stage 1): what a map's
 * gameplay data is, read as a place to draw. It reads `MapData` and gives
 * a scene description: floors with a material, walls with a top, a face,
 * an edge and a shadow, deck edges, stairs, pits, water, decor and lights.
 * The appearance is inferred from the fields the map already has (biome,
 * paving, deck and transition looks, decor, lighting): no schema change.
 *
 * Pure, no DOM, and it never changes the map it reads. A map it can't
 * read throws: it never guesses.
 */

import type { AscentAct, Biome, MapData } from "@vibewars/game-maps/schema";
import { ELEVATION_STEP } from "@vibewars/game-maps/schema";

import {
  deckMaterial,
  groundMaterial,
  pavingMaterial,
  stairMaterial,
  wallMaterial,
} from "../materials/biomes.js";
import type { MaterialId } from "../materials/library.js";
import { awayFromLight, envLight, type EnvLight } from "../lighting/light.js";
import {
  boxesMeet,
  boxOfPoints,
  cutToConvex,
  insidePolygon,
  signedArea,
  type Box,
  type Point,
} from "../../vector/path.js";

/** A shape as a map file has it. */
type MapShape =
  | {
      readonly kind: "rect";
      readonly x: number;
      readonly y: number;
      readonly width: number;
      readonly height: number;
    }
  | { readonly kind: "polygon"; readonly points: readonly Point[] };

/** A walkable surface, drawn in its material. */
export interface FloorRegion {
  readonly id: string;
  readonly layer: number;
  /** Clockwise on screen. */
  readonly outline: readonly Point[];
  /** What is cut out of it: pits, and the openings into what is below. */
  readonly holes: readonly (readonly Point[])[];
  readonly material: MaterialId;
  /** How far up it draws, world units: its layer's elevation. */
  readonly lift: number;
  /** What it is: the ground, a paving laid on a floor, or a deck's top. */
  readonly source: "ground" | "paving" | "deck";
  /** A lava stream, a paving whose look is `lava`: a molten sheet glows on it, inside its crust banks (#5211). */
  readonly molten: boolean;
}

/** One side of a wall: its top edge, and the face that falls from it. */
export interface WallSegment {
  readonly from: Point;
  readonly to: Point;
  /** Out of the wall, unit length. */
  readonly normal: Point;
  /** The segment at the wall's top, lifted. */
  readonly top: readonly [Point, Point];
  /** From the top's edge down to its foot: front-facing sides are seen. */
  readonly face: readonly Point[];
  readonly seen: boolean;
}

/** A wall standing on a floor. */
export interface WallPiece {
  readonly id: string;
  readonly layer: number;
  readonly footprint: readonly Point[];
  readonly material: MaterialId;
  /** Its foot's lift, and its height above it. */
  readonly lift: number;
  readonly height: number;
  /** Its top: the footprint lifted by `lift + height`. */
  readonly top: readonly Point[];
  readonly segments: readonly WallSegment[];
  /** Its corners, in footprint order. */
  readonly corners: readonly Point[];
  /** The sun's shadow on its floor, as rings whose union it is; none under a sun overhead. */
  readonly shadow: readonly (readonly Point[])[];
}

/** A deck's front edge: a cliff from its top down to its foot. */
export interface CliffEdge {
  readonly from: Point;
  readonly to: Point;
  /** Its outward normal on the map: which way the face looks, so how lit it is. */
  readonly normal: Point;
  /** The face's outline, lifted: top edge then foot edge. */
  readonly face: readonly Point[];
}

/** A deck, a platform over the layer below. */
export interface DeckPlatform {
  readonly id: string;
  readonly layer: number;
  readonly footprint: readonly Point[];
  readonly material: MaterialId;
  readonly look: MapData["decks"][number]["look"];
  /** Its top's lift, and where its sides reach down to. */
  readonly lift: number;
  readonly foot: number;
  readonly edges: readonly CliffEdge[];
  /** The sun's shadow on the floor below, as rings whose union it is. */
  readonly shadow: readonly (readonly Point[])[];
}

/** A stair between two layers. */
export interface Stair {
  readonly id: string;
  readonly from: number;
  readonly to: number;
  readonly area: Box;
  readonly uphill: "n" | "e" | "s" | "w";
  /** The map's look for it: a ladder is drawn as one, every other look as a flight (#5051). */
  readonly look: MapData["transitions"][number]["look"];
  readonly material: MaterialId;
  /** Its foot's and its head's lift. */
  readonly low: number;
  readonly high: number;
  /** Its treads, foot first: each a lifted quad. */
  readonly treads: readonly (readonly Point[])[];
  /** Its south side, when it shows: from the slope down to the lower floor. */
  readonly side: readonly Point[];
}

/** A hole in a floor: a pit, open to the sky or a tunnel's way in. */
export interface Opening {
  readonly id: string;
  readonly outline: readonly Point[];
}

/** Water on a floor. */
export interface WaterRegion {
  readonly id: string;
  readonly layer: number;
  readonly depth: "deep" | "shallow";
  /** A lit pool (#5149): its surface draws self-lit, in its layer's glow plane. */
  readonly glow: boolean;
  readonly outline: readonly Point[];
  readonly lift: number;
}

/** A prop on a floor, and who draws it: env2's components, or the legacy art for now. */
export interface DecorPlacement {
  readonly id: string;
  readonly kind: MapData["decor"][number]["kind"];
  readonly at: Point;
  readonly layer: number;
  readonly scale: number;
  readonly rotation: number;
  readonly variant: number;
  readonly lift: number;
  readonly drawnBy: "env2" | "legacy";
}

/** A light on the map, for its fall-off on the art round it. */
export interface LightSource {
  readonly id: string;
  readonly at: Point;
  readonly layer: number;
  readonly radius: number;
  readonly colour: number;
}

/** A floor the fight crosses: vegetation keeps off it (§9). */
export interface CombatFloor {
  readonly at: Point;
  readonly radius: number;
}

/** What env2 draws of a map. */
export interface EnvironmentScene {
  readonly mapId: string;
  /** What its materials and details are chosen by (#4929). */
  readonly biome: Biome;
  /** The Ascent act laid over its biome: its ground and its floor's scatter (#5104). */
  readonly ascentAct: AscentAct | null;
  readonly width: number;
  readonly height: number;
  readonly ground: number;
  /** The ground's outline, clockwise. */
  readonly outline: readonly Point[];
  /** The one light its art is shaded by, and the sun's shadow length per unit of height. */
  readonly light: EnvLight;
  readonly floors: readonly FloorRegion[];
  readonly walls: readonly WallPiece[];
  readonly decks: readonly DeckPlatform[];
  readonly stairs: readonly Stair[];
  readonly openings: readonly Opening[];
  readonly water: readonly WaterRegion[];
  readonly decor: readonly DecorPlacement[];
  readonly lights: readonly LightSource[];
  readonly combat: readonly CombatFloor[];
  /**
   * What the legacy renderer stands on the ground floor (#5158): its
   * gates, breakable walls and levers, which env2 keeps clear.
   */
  readonly fixtures: readonly (readonly Point[])[];
}

/** How far round a lever's post its legacy art reaches, world units. */
const LEVER_REACH = 16;
/** How tall a wall stands (the legacy renderer's `WALL_HEIGHT`). */
export const WALL_HEIGHT = 28;
/** How thick a bridge's deck is: under it is open air (the legacy `DECK_SLAB`). */
export const DECK_SLAB = 12;
/** How deep a stair's tread is, world units. */
const TREAD = 11;

/** The decor env2 draws in its own components; the rest keeps the legacy art (#4925, #4933). */
export const ENV2_DECOR: ReadonlySet<string> = new Set([
  "fern",
  "roots",
  "moss-patch",
  "reed",
  "crates",
  "tree",
  "puddle",
  "snowdrift",
  "rock",
  "rubble-heap",
  "cairn",
  "moss-run",
  "creeping-vines",
  "cinders",
  "floor-crack",
  "fallen-masonry",
  "dead-tree",
  "grave-slab",
]);

/** Deck looks that span open air, on no side face to the floor. */
const BRIDGES: ReadonlySet<string> = new Set(["bridge-log", "bridge-plank", "bridge-stone"]);

/**
 * The `MapData` fields env2 does not read, left to the legacy renderer
 * (#4925): the PR lists them rather than skipping them silently.
 */
export const LEGACY_FIELDS = [
  "zones",
  "overhangs",
  "dropOffs",
  "gates",
  "switches",
  "teleports",
  "breakables",
  "atmosphere",
  "tunnels' covers",
  "lifts",
] as const;

/** Thrown for a map env2 can't read: it never guesses. */
function malformed(map: MapData, why: string): never {
  throw new Error(`env2: map ${map.id} is malformed: ${why}`);
}

/** A shape's outline, clockwise on screen, checked. */
function outlineOf(map: MapData, shape: MapShape, what: string): readonly Point[] {
  const points =
    shape.kind === "rect"
      ? [
          { x: shape.x, y: shape.y },
          { x: shape.x + shape.width, y: shape.y },
          { x: shape.x + shape.width, y: shape.y + shape.height },
          { x: shape.x, y: shape.y + shape.height },
        ]
      : shape.points.map(({ x, y }) => ({ x, y }));
  if (points.length < 3) {
    malformed(map, `${what} has ${String(points.length)} points`);
  }
  if (points.some(({ x, y }) => !Number.isFinite(x) || !Number.isFinite(y))) {
    malformed(map, `${what} has a point that is not a number`);
  }
  const area = signedArea(points);
  if (Math.abs(area) < 1) {
    malformed(map, `${what} has no area`);
  }
  return area > 0 ? points : [...points].reverse();
}

/** The middle of a polygon's box. */
function middle(points: readonly Point[]): Point {
  const box = boxOfPoints(points);
  return { x: (box.left + box.right) / 2, y: (box.top + box.bottom) / 2 };
}

const lifted = (points: readonly Point[], by: number): readonly Point[] =>
  points.map(({ x, y }) => ({ x, y: y - by }));

/** Each side of a clockwise outline, with its outward normal. */
function sides(outline: readonly Point[]): { from: Point; to: Point; normal: Point }[] {
  return outline.map((from, i) => {
    const to = outline[(i + 1) % outline.length] ?? from;
    const length = Math.hypot(to.x - from.x, to.y - from.y) || 1;
    // Clockwise on screen (y down): the outside is on the left of travel.
    return { from, to, normal: { x: (to.y - from.y) / length, y: -(to.x - from.x) / length } };
  });
}

/**
 * The sun's shadow of a block on `outline`: the outline moved, and each
 * side swept along the move, all wound one way so their nonzero union is
 * the shadow. A hull would fill a concave block's bays: Canyon's rims
 * wrap the canyon floor, and their hulls blacked it out (#5144).
 */
function shadowOf(
  outline: readonly Point[],
  height: number,
  light: EnvLight,
): readonly (readonly Point[])[] {
  const { dx, dy } = awayFromLight(light, light.shadowPerHeight * height);
  if (Math.hypot(dx, dy) < 0.5) {
    return [];
  }
  const moved = outline.map(({ x, y }) => ({ x: x + dx, y: y + dy }));
  const swept = outline.map((from, i) => {
    const to = outline[(i + 1) % outline.length] ?? from;
    return [from, to, { x: to.x + dx, y: to.y + dy }, { x: from.x + dx, y: from.y + dy }];
  });
  return [moved, ...swept]
    .filter((ring) => Math.abs(signedArea(ring)) >= 0.5)
    .map((ring) => (signedArea(ring) > 0 ? ring : ring.reverse()));
}

/** The scene env2 draws of `map`. Throws for a malformed map. */
export function interpretMap(map: MapData): EnvironmentScene {
  if (!(map.width > 0 && map.height > 0)) {
    malformed(map, "it has no size");
  }
  const ground = map.groundLayer;
  const checkLayer = (layer: number, what: string): void => {
    if (layer < 0 || layer >= map.layers) {
      malformed(map, `${what} is on layer ${String(layer)} of ${String(map.layers)}`);
    }
  };
  const liftOf = (layer: number): number => (layer - ground) * ELEVATION_STEP;
  const light = envLight(map.lighting);
  const outline =
    map.bounds.kind === "outline"
      ? outlineOf(map, { kind: "polygon", points: map.bounds.outline }, "the ground's outline")
      : outlineOf(
          map,
          { kind: "rect", x: 0, y: 0, width: map.width, height: map.height },
          "the map",
        );

  const openings = map.pits.map((pit): Opening => ({
    id: pit.id,
    outline: outlineOf(map, pit.footprint, `pit ${pit.id}`),
  }));
  const tunnels = map.tunnels.map((tunnel) =>
    outlineOf(map, tunnel.footprint, `tunnel ${tunnel.id}`),
  );
  if (tunnels.length > 0 && openings.length === 0) {
    malformed(map, "it has a tunnel and no pit to enter it");
  }

  // A switched deck goes up and down in play: the arena scene draws it as it
  // stands, so a bake that cannot change never holds it over its river.
  const decks = map.decks
    .filter(({ switched }) => switched === null)
    .map((deck): DeckPlatform => {
      checkLayer(deck.layer, `deck ${deck.id}`);
      if (deck.layer <= ground) {
        malformed(map, `deck ${deck.id} is not above the ground`);
      }
      const footprint = outlineOf(map, deck.footprint, `deck ${deck.id}`);
      const lift = liftOf(deck.layer);
      const foot = BRIDGES.has(deck.look) ? lift - DECK_SLAB : liftOf(deck.layer - 1);
      const edges = sides(footprint)
        .filter(({ normal }) => normal.y > 0.25)
        .map(({ from, to, normal }): CliffEdge => ({
          from,
          to,
          normal,
          face: [
            { x: from.x, y: from.y - lift },
            { x: to.x, y: to.y - lift },
            { x: to.x, y: to.y - foot },
            { x: from.x, y: from.y - foot },
          ],
        }));
      return {
        id: deck.id,
        layer: deck.layer,
        footprint,
        material: deckMaterial(map, deck.look),
        look: deck.look,
        lift,
        foot,
        edges,
        shadow: shadowOf(footprint, lift - liftOf(deck.layer - 1), light),
      };
    });

  /** The deck a wall holds up: its side, which the deck draws. */
  const supports = (layer: number, footprint: readonly Point[]): boolean =>
    decks.some(
      (deck) => deck.layer === layer + 1 && insidePolygon(middle(footprint), deck.footprint),
    );
  const material = wallMaterial(map);
  const walls = map.walls.flatMap((wall, index): WallPiece[] => {
    checkLayer(wall.layer, `wall ${String(index)}`);
    const footprint = outlineOf(map, wall, `wall ${String(index)}`);
    if (!drawsWall(wall.layer, ground) || supports(wall.layer, footprint)) {
      return [];
    }
    const lift = liftOf(wall.layer);
    const height = WALL_HEIGHT;
    const segments = sides(footprint).map(({ from, to, normal }): WallSegment => {
      const [topFrom, topTo] = [
        { x: from.x, y: from.y - lift - height },
        { x: to.x, y: to.y - lift - height },
      ];
      return {
        from,
        to,
        normal,
        top: [topFrom, topTo],
        face: [topFrom, topTo, { x: to.x, y: to.y - lift }, { x: from.x, y: from.y - lift }],
        seen: normal.y > 0.25,
      };
    });
    return [
      {
        id: `wall-${String(index)}`,
        layer: wall.layer,
        footprint,
        material,
        lift,
        height,
        top: lifted(footprint, lift + height),
        segments,
        corners: footprint,
        shadow: shadowOf(footprint, height, light),
      },
    ];
  });

  const stairs = map.transitions.flatMap((transition): Stair[] => {
    checkLayer(transition.from, `transition ${transition.id}`);
    checkLayer(transition.to, `transition ${transition.id}`);
    if (Math.abs(transition.to - transition.from) !== 1) {
      malformed(map, `transition ${transition.id} does not join two neighbouring layers`);
    }
    if (!drawsStair(transition, ground)) {
      return [];
    }
    const area = boxOfPoints(outlineOf(map, transition.area, `transition ${transition.id}`));
    const [low, high] = [liftOf(transition.from), liftOf(transition.to)];
    return [
      {
        id: transition.id,
        from: transition.from,
        to: transition.to,
        area,
        uphill: transition.uphill,
        look: transition.look,
        material: stairMaterial(map, transition.look),
        low,
        high,
        ...stairShape(
          area,
          transition.uphill,
          low,
          high,
          decks,
          Math.max(transition.from, transition.to),
        ),
      },
    ];
  });

  const floors: FloorRegion[] = [
    {
      id: "ground",
      layer: ground,
      outline,
      holes: openings.map(({ outline: hole }) => hole),
      material: groundMaterial(map),
      lift: 0,
      source: "ground",
      molten: false,
    },
    ...(map.paving ?? []).map((paving): FloorRegion => {
      checkLayer(paving.layer, `paving ${paving.id}`);
      const outline = outlineOf(map, paving.area, `paving ${paving.id}`);
      // Ground drawn on top of the ground: a pit under it is cut out, as from the ground (#5160),
      // as far as it reaches into the paving, or an evenodd fill paints the rest of it. Every
      // pit a paving meets is convex (tested).
      const box = boxOfPoints(outline);
      return {
        id: paving.id,
        layer: paving.layer,
        outline,
        holes:
          paving.layer === ground
            ? openings
                .filter(({ outline: pit }) => boxesMeet(boxOfPoints(pit), box))
                .map(({ outline: pit }) => cutToConvex(outline, pit))
                .filter((hole) => Math.abs(signedArea(hole)) > 1)
            : [],
        material: pavingMaterial(map, paving.look),
        lift: liftOf(paving.layer),
        source: "paving",
        molten: paving.look === "lava",
      };
    }),
    ...decks.map((deck): FloorRegion => ({
      id: deck.id,
      layer: deck.layer,
      outline: deck.footprint,
      holes: [],
      material: deck.material,
      lift: deck.lift,
      source: "deck",
      molten: false,
    })),
  ];

  const water = (map.water ?? []).map((body): WaterRegion => {
    checkLayer(body.layer, `water ${body.id}`);
    return {
      id: body.id,
      layer: body.layer,
      depth: body.depth,
      glow: body.glow === true,
      outline: outlineOf(map, body.area, `water ${body.id}`),
      lift: liftOf(body.layer),
    };
  });

  const decor = map.decor.map((prop): DecorPlacement => {
    checkLayer(prop.layer, `decor ${prop.id}`);
    return {
      id: prop.id,
      kind: prop.kind,
      at: { x: prop.at.x, y: prop.at.y },
      layer: prop.layer,
      scale: prop.scale,
      rotation: prop.rotation,
      variant: prop.variant,
      lift: liftOf(prop.layer),
      drawnBy: ENV2_DECOR.has(prop.kind) ? "env2" : "legacy",
    };
  });

  const lights = (map.lighting?.lights ?? []).map((light): LightSource => {
    checkLayer(light.layer, `light ${light.id}`);
    return {
      id: light.id,
      at: { x: light.position.x, y: light.position.y },
      layer: light.layer,
      radius: light.radius,
      colour: light.colour,
    };
  });

  const combat: CombatFloor[] = [
    ...map.spawnPoints.map(({ position }) => ({ at: { ...position }, radius: 120 })),
    ...map.objectives.flatMap((objective) =>
      "position" in objective ? [{ at: { ...objective.position }, radius: 180 }] : [],
    ),
  ];

  const fixtures = [
    ...[...map.gates, ...(map.breakables ?? [])]
      .filter(({ wall }) => wall.layer === ground)
      .map(({ id, wall }) => outlineOf(map, wall, `fixture ${id}`)),
    ...(map.switches ?? [])
      .filter(({ layer }) => layer === ground)
      .map(({ position: { x, y } }) => [
        { x: x - LEVER_REACH, y: y - LEVER_REACH },
        { x: x + LEVER_REACH, y: y - LEVER_REACH },
        { x: x + LEVER_REACH, y: y + LEVER_REACH },
        { x: x - LEVER_REACH, y: y + LEVER_REACH },
      ]),
  ];

  return {
    mapId: map.id,
    biome: map.biome,
    ascentAct: map.ascentAct,
    width: map.width,
    height: map.height,
    ground,
    outline,
    light,
    floors,
    walls,
    decks,
    stairs,
    openings,
    water,
    decor,
    lights,
    combat,
    fixtures,
  };
}

/** Whether env2 draws `transition`: a lift, and the steps down into a pit, keep the legacy art (#4925). */
export function drawsStair(
  transition: { readonly from: number; readonly to: number; readonly lift: unknown },
  ground: number,
): boolean {
  return transition.lift === null && Math.min(transition.from, transition.to) >= ground;
}

/**
 * Whether env2 draws a wall on `layer`, itself or as the side of the deck
 * it holds up: a wall below ground, in a tunnel, keeps the legacy art (#4925).
 */
export function drawsWall(layer: number, ground: number): boolean {
  return layer >= ground;
}

/** Unit steps along a stair's climb. */
const UPHILL: Readonly<Record<Stair["uphill"], Point>> = {
  n: { x: 0, y: -1 },
  s: { x: 0, y: 1 },
  e: { x: 1, y: 0 },
  w: { x: -1, y: 0 },
};

/** A stair's treads and its south side, lifted along its climb as the legacy ramp is. */
export function stairShape(
  area: Box,
  uphill: Stair["uphill"],
  low: number,
  high: number,
  decks: readonly DeckPlatform[],
  upper: number,
): Pick<Stair, "treads" | "side"> {
  const step = UPHILL[uphill];
  const along = step.x !== 0 ? area.right - area.left : area.bottom - area.top;
  // How far up the climb a point is, 0 at the foot.
  const progress = (p: Point): number => {
    switch (uphill) {
      case "n":
        return (area.bottom - p.y) / along;
      case "s":
        return (p.y - area.top) / along;
      case "e":
        return (p.x - area.left) / along;
      case "w":
        return (area.right - p.x) / along;
    }
  };
  const lift = (p: Point): Point => ({ x: p.x, y: p.y - (low + progress(p) * (high - low)) });
  const count = Math.max(2, Math.round(along / TREAD));
  const treads = Array.from({ length: count }, (_, k) => {
    const [t0, t1] = [k / count, (k + 1) / count];
    const at = (t: number, across: number): Point => {
      switch (uphill) {
        case "n":
          return { x: area.left + across * (area.right - area.left), y: area.bottom - t * along };
        case "s":
          return { x: area.left + across * (area.right - area.left), y: area.top + t * along };
        case "e":
          return { x: area.left + t * along, y: area.top + across * (area.bottom - area.top) };
        case "w":
          return { x: area.right - t * along, y: area.top + across * (area.bottom - area.top) };
      }
    };
    // A tread is flat at the height of its upper edge: the riser is its lower one.
    const flat = (p: Point, t: number): Point => ({ x: p.x, y: p.y - (low + t * (high - low)) });
    return [flat(at(t0, 0), t1), flat(at(t1, 0), t1), flat(at(t1, 1), t1), flat(at(t0, 1), t1)];
  });
  const beyond = { x: (area.left + area.right) / 2, y: area.bottom + 1 };
  const hidden = decks.some(
    (deck) => deck.layer === upper && insidePolygon(beyond, deck.footprint),
  );
  const [sw, se] = [
    { x: area.left, y: area.bottom },
    { x: area.right, y: area.bottom },
  ];
  return {
    treads,
    side: hidden
      ? []
      : [lift(sw), lift(se), { x: se.x, y: se.y - low }, { x: sw.x, y: sw.y - low }],
  };
}
