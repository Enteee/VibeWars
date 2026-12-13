import {
  distancePointToSegment,
  pointInPolygon,
  progressAlong,
  UPHILL,
  type Vec2,
} from "@vibewars/game-core";

import {
  isBreakableWall,
  isDoor,
  type MapDeck,
  type MapStructure,
  type RenderableLift,
  type RenderableShape,
  type RenderableWall,
} from "./arena-snapshot.js";
import { creatureOutline } from "./creature-shape.js";
import { LIGHT_MARK_BOX, lightMarkKey } from "./light-mark.js";
import { elevationOf, renderOrder } from "./render-order.js";

/**
 * What a layered arena (ADR-0051) shows under the cursor, and which part
 * of a body its structures hide (#2831). No Phaser here: plain geometry,
 * so it can be tested in Node.
 */

export function shapeOutline(shape: RenderableShape): readonly Vec2[] {
  return shape.kind === "polygon"
    ? shape.points
    : [
        { x: shape.x, y: shape.y },
        { x: shape.x + shape.width, y: shape.y },
        { x: shape.x + shape.width, y: shape.y + shape.height },
        { x: shape.x, y: shape.y + shape.height },
      ];
}

type Transition = MapStructure["transitions"][number];

export interface Box {
  readonly left: number;
  readonly top: number;
  readonly right: number;
  readonly bottom: number;
}

function boxOf(shape: RenderableShape): Box {
  const outline = shapeOutline(shape);
  const xs = outline.map(({ x }) => x);
  const ys = outline.map(({ y }) => y);
  return {
    left: Math.min(...xs),
    top: Math.min(...ys),
    right: Math.max(...xs),
    bottom: Math.max(...ys),
  };
}

/** The ramp `layer`'s body at `position` stands on, if any. */
function rampAt(structure: MapStructure, position: Vec2, layer: number): Transition | undefined {
  return structure.transitions.find(
    ({ from, to, area }) =>
      (from === layer || to === layer) && pointInPolygon(position, shapeOutline(area)),
  );
}

/** The lift of `layer` on `structure`'s map. */
function liftOf(structure: MapStructure, layer: number): number {
  return elevationOf(layer, structure.ground);
}

/** The height a ramp draws at `t` of the way up. */
function rampLift(structure: MapStructure, ramp: Transition, t: number): number {
  const from = liftOf(structure, ramp.from);
  return from + t * (liftOf(structure, ramp.to) - from);
}

/** The map's lifts (#3079), in its transitions' order: a snapshot's `lifts` index each. */
export function liftsOf(structure: MapStructure): readonly Transition[] {
  return structure.transitions.filter(({ lift }) => lift !== null);
}

/**
 * The drawn lift of a body on `layer` at `position`: its layer's height,
 * or on a ramp of its layer the ramp's height at that point, which does
 * not depend on which of the ramp's two layers the body is on. On a lift
 * (#3079) it is the platform's height, as `lifts` have it now.
 */
export function liftAt(
  structure: MapStructure,
  lifts: readonly RenderableLift[],
  position: Vec2,
  layer: number,
): number {
  const ramp = rampAt(structure, position, layer);
  if (ramp === undefined) {
    return liftOf(structure, layer);
  }
  if (ramp.lift !== null) {
    return rampLift(structure, ramp, lifts[liftsOf(structure).indexOf(ramp)]?.progress ?? 0);
  }
  return rampLift(
    structure,
    ramp,
    progressAlong(shapeOutline(ramp.area), UPHILL[ramp.uphill], position),
  );
}

/** Whether a disc of `radius` at `position` reaches into `box`. */
function discReaches(box: Box, position: Vec2, radius: number): boolean {
  const x = position.x - Math.min(Math.max(position.x, box.left), box.right);
  const y = position.y - Math.min(Math.max(position.y, box.top), box.bottom);
  return x * x + y * y < radius * radius;
}

/**
 * The layer a body of `radius` draws on: a ramp's upper one while its
 * disc is on that ramp, so the ramp never cuts into it. A ramp's top
 * overlaps its deck, and a body walking down it has already become the
 * lower layer's, which would put it under that deck. A body whose centre
 * is off the ramp and under a deck stays under it.
 */
export function drawnLayerAt(
  structure: MapStructure,
  position: Vec2,
  layer: number,
  radius: number,
): number {
  const on = rampAt(structure, position, layer);
  if (on !== undefined) {
    return Math.max(on.from, on.to);
  }
  const near = structure.transitions.find(
    ({ from, to, area }) =>
      (from === layer || to === layer) && discReaches(boxOf(area), position, radius),
  );
  const underDeck = structure.decks.some(
    (deck) => deck.layer > layer && pointInPolygon(position, shapeOutline(deck.footprint)),
  );
  return near === undefined || underDeck ? layer : Math.max(near.from, near.to);
}

/** Where a body standing at a point draws (ADR-0051): how high it is lifted, and on which layer. */
export interface StandingDraw {
  readonly lift: number;
  readonly layer: number;
}

/**
 * Where a body of `radius` that has settled at `position` on `layer`
 * draws: lifted by `liftAt`, on `drawnLayerAt`'s layer. A moving body
 * eases towards this lift.
 */
export function standingDraw(
  structure: MapStructure,
  lifts: readonly RenderableLift[],
  position: Vec2,
  layer: number,
  radius: number,
): StandingDraw {
  return {
    lift: liftAt(structure, lifts, position, layer),
    layer: drawnLayerAt(structure, position, layer, radius),
  };
}

/**
 * The deck a body at `position` on `layer` stands under (#3078), whose
 * shade it is drawn in; `undefined` in the open. Under two, it is one:
 * a body is shaded once.
 */
export function overhangAt(
  structure: MapStructure,
  position: Vec2,
  layer: number,
): MapDeck | undefined {
  return structure.decks.find((deck) => {
    if (deck.layer <= layer) {
      return false;
    }
    const { box, outline } = overhangOf(deck);
    return (
      position.x >= box.left &&
      position.x <= box.right &&
      position.y >= box.top &&
      position.y <= box.bottom &&
      pointInPolygon(position, outline)
    );
  });
}

const overhangs = new WeakMap<MapDeck, { readonly box: Box; readonly outline: readonly Vec2[] }>();

/** A deck's outline and its box, worked out once: `overhangAt` asks every body every frame. */
function overhangOf(deck: MapDeck): { readonly box: Box; readonly outline: readonly Vec2[] } {
  const known = overhangs.get(deck);
  if (known !== undefined) {
    return known;
  }
  const shape = { box: boxOf(deck.footprint), outline: shapeOutline(deck.footprint) };
  overhangs.set(deck, shape);
  return shape;
}

/** A ramp as it draws: all points already lifted. */
export interface RampDrawing {
  readonly slope: readonly Vec2[];
  readonly side: readonly Vec2[];
  readonly chevrons: readonly (readonly Vec2[])[];
  /** The lines across the slope, each its two ends. */
  readonly panels: readonly (readonly Vec2[])[];
}

/** Where the chevrons of a ramp sit, as shares of its length. */
const CHEVRON_AT = [0.25, 0.5, 0.75];
/** A chevron's arms: how far back along the ramp, how wide across it, as shares. */
const CHEVRON_BACK = 0.1;
const CHEVRON_WIDE = 0.28;
/** How far apart a ramp's panel lines are, in world units. */
const RAMP_PANEL = 24;

/** A ramp measured along its climb (#3067): its length, and a drawn point on it. */
export interface RampFrame {
  /** World units from its foot to its head. */
  readonly length: number;
  /** World units across it. */
  readonly wide: number;
  /** The drawn point `t` of the way up and `across` its width off its middle, -0.5 to 0.5. */
  readonly onRamp: (t: number, across: number) => Vec2;
}

/** `ramp` measured by its `uphill`, the one direction game-core gives it. */
export function rampFrame(structure: MapStructure, ramp: Transition): RampFrame {
  const uphill = UPHILL[ramp.uphill];
  const box = boxOf(ramp.area);
  const width = box.right - box.left;
  const height = box.bottom - box.top;
  const length = uphill.x !== 0 ? width : height;
  const wide = uphill.x !== 0 ? height : width;
  const centre = { x: box.left + width / 2, y: box.top + height / 2 };
  return {
    length,
    wide,
    onRamp: (t, across) => {
      const point = {
        x: centre.x + uphill.x * (t - 0.5) * length - uphill.y * across * wide,
        y: centre.y + uphill.y * (t - 0.5) * length + uphill.x * across * wide,
      };
      return {
        x: point.x,
        y:
          point.y -
          rampLift(structure, ramp, progressAlong(shapeOutline(ramp.area), uphill, point)),
      };
    },
  };
}

/**
 * Whether the deck `ramp` climbs to goes on south of it (#3178): a stair
 * cut into a terrace. Its south side face would stand behind that deck,
 * so drawn it would only paint a dark slab over the deck's top.
 */
function deckBeyondSouthSide(structure: MapStructure, box: Box, ramp: Transition): boolean {
  const upper = Math.max(ramp.from, ramp.to);
  const beyond = { x: (box.left + box.right) / 2, y: box.bottom + 1 };
  return structure.decks.some(
    (deck) => deck.layer === upper && pointInPolygon(beyond, shapeOutline(deck.footprint)),
  );
}

/**
 * Whether `ramp` goes down out of the ground into the layer under it
 * (#4713): its head on the ground, its foot below. Such a stair is a hole
 * in the ground, as its opening over a tunnel is (`openingBoxes`).
 */
export function descendsFromGround(
  structure: Pick<MapStructure, "ground">,
  ramp: Pick<Transition, "from" | "to">,
): boolean {
  const { ground } = structure;
  return Math.min(ramp.from, ramp.to) === ground - 1 && Math.max(ramp.from, ramp.to) === ground;
}

/** The deck `ramp` climbs onto at its head (#4713), if it climbs onto one. */
export function deckAtHead(structure: MapStructure, ramp: Transition): MapDeck | undefined {
  const uphill = UPHILL[ramp.uphill];
  const box = boxOf(ramp.area);
  const head = {
    x: (box.left + box.right) / 2 + uphill.x * ((box.right - box.left) / 2 + 1),
    y: (box.top + box.bottom) / 2 + uphill.y * ((box.bottom - box.top) / 2 + 1),
  };
  const upper = Math.max(ramp.from, ramp.to);
  return structure.decks.find(
    (deck) => deck.layer === upper && pointInPolygon(head, shapeOutline(deck.footprint)),
  );
}

/**
 * The ground's opening a stair down out of it draws in (#4713): its
 * area's box, grown to each pit it comes down in, as `openingBoxes`
 * opens the pit with the stair in it.
 */
export function stairMouthBox(structure: MapStructure, ramp: Transition): Box {
  const area = boxOf(ramp.area);
  return structure.pits
    .map(({ footprint }) => boxOf(footprint))
    .filter((pit) => !boxEmpty(boxAnd(pit, area)))
    .reduce(
      (mouth, pit) => ({
        left: Math.min(mouth.left, pit.left),
        top: Math.min(mouth.top, pit.top),
        right: Math.max(mouth.right, pit.right),
        bottom: Math.max(mouth.bottom, pit.bottom),
      }),
      area,
    );
}

/** The slope, south side face and uphill chevrons of `ramp`. */
export function rampDrawing(structure: MapStructure, ramp: Transition): RampDrawing {
  const uphill = UPHILL[ramp.uphill];
  const box = boxOf(ramp.area);
  const lifted = (point: Vec2): Vec2 => ({
    x: point.x,
    y: point.y - rampLift(structure, ramp, progressAlong(shapeOutline(ramp.area), uphill, point)),
  });
  const { length, onRamp } = rampFrame(structure, ramp);
  const southWest = { x: box.left, y: box.bottom };
  const southEast = { x: box.right, y: box.bottom };
  const foot = liftOf(structure, ramp.from);
  return {
    slope: [
      lifted({ x: box.left, y: box.top }),
      lifted({ x: box.right, y: box.top }),
      lifted(southEast),
      lifted(southWest),
    ],
    side: deckBeyondSouthSide(structure, box, ramp)
      ? []
      : [
          lifted(southWest),
          lifted(southEast),
          { x: southEast.x, y: southEast.y - foot },
          { x: southWest.x, y: southWest.y - foot },
        ],
    chevrons: CHEVRON_AT.map((t) => [
      onRamp(t - CHEVRON_BACK, -CHEVRON_WIDE),
      onRamp(t, 0),
      onRamp(t - CHEVRON_BACK, CHEVRON_WIDE),
    ]),
    panels: Array.from({ length: Math.ceil(length / RAMP_PANEL) - 1 }, (_, k) => {
      const t = ((k + 1) * RAMP_PANEL) / length;
      return [onRamp(t, -0.5), onRamp(t, 0.5)];
    }),
  };
}

/** How thick a deck on pillars or a bridge draws: the rest of its height is open air. */
export const DECK_SLAB = 12;

/** Whether a deck of `look` spans open air, drawn as a slab whatever stands under it (#3067). */
export function isBridgeLook(look: MapStructure["decks"][number]["look"]): boolean {
  return look === "bridge-stone" || look === "bridge-plank" || look === "bridge-log";
}

/** How high a wall that is not a support stands above its layer. */
export const WALL_HEIGHT = 28;

/** How high a parapet stands over its deck, and a merlon over the parapet. */
export const PARAPET_HEIGHT = 6;
export const MERLON_HEIGHT = 4;
/** How tall a rope railing's posts stand over its deck. */
export const POST_HEIGHT = 11;
/** How tall a plinth's statue stands, its body and its head, in world units. */
export const STATUE_HEIGHT = 22;
export const STATUE_HEAD = 5;
/** The stones fallen at a ruin's foot, per face: where along it, how big; the biggest under its bites. */
export const RUBBLE: readonly (readonly [number, number])[] = [
  [0.05, 9],
  [0.13, 16],
  [0.21, 10],
  [0.38, 18],
  [0.5, 11],
  [0.63, 14],
  [0.75, 9],
  [0.86, 17],
];

/**
 * How far a deck's art stands past its slab (#3251): `above` its top,
 * and `below` the foot of its side, or `"base"` for down to the layer
 * under it. A deck hides a body wherever its art does.
 */
interface DeckArtReach {
  readonly above: number;
  readonly below: number | "base";
}

function deckArtReach(look: MapDeck["look"]): DeckArtReach {
  switch (look) {
    case "tower":
    case "wall-walk":
    case "gatehouse-roof":
      return { above: PARAPET_HEIGHT + MERLON_HEIGHT, below: 0 };
    case "bridge-stone":
      return { above: PARAPET_HEIGHT, below: "base" };
    case "bridge-plank":
      return { above: POST_HEIGHT, below: 0 };
    case "pier":
      return { above: 0, below: "base" };
    case "plinth":
      return { above: STATUE_HEIGHT + STATUE_HEAD, below: 0 };
    case "ruin":
      return { above: 0, below: Math.max(...RUBBLE.map(([, size]) => size)) / 2 };
    default:
      return { above: 0, below: 0 };
  }
}

/** A straight line between two points. */
export interface Segment {
  readonly from: Vec2;
  readonly to: Vec2;
}

/** The edges of `shape` whose outside faces the camera: a wall's lit edge, a deck's lip. */
export function southFacingEdges(shape: RenderableShape): readonly Segment[] {
  const outline = shapeOutline(shape);
  const pairs = outline.map((from, k) => ({ from, to: outline[(k + 1) % outline.length] ?? from }));
  const winding = pairs.reduce((sum, { from, to }) => sum + from.x * to.y - to.x * from.y, 0);
  return pairs.filter(({ from, to }) => Math.sign(winding) * (from.x - to.x) > 0);
}

/**
 * Of `edges`, pieces of `shape`'s outline taken in its order, as
 * `openEdges` gives them, those whose outside faces `side` (#4591).
 */
export function edgesFacing(
  shape: RenderableShape,
  edges: readonly Segment[],
  side: "south" | "east",
): readonly Segment[] {
  const outline = shapeOutline(shape);
  const winding = outline.reduce((sum, from, k) => {
    const to = outline[(k + 1) % outline.length] ?? from;
    return sum + from.x * to.y - to.x * from.y;
  }, 0);
  return edges.filter(
    ({ from, to }) => Math.sign(winding) * (side === "south" ? from.x - to.x : to.y - from.y) > 0,
  );
}

/** How far apart a drop-off's broken lip is chipped (#4900): about one chip per body. */
const LIP_CHIP_EVERY = 30;
/** An edge shorter than this is left whole. */
const LIP_SHORTEST_CHIPPED = 15;
/** How wide a chip is along the edge, least and most. */
const LIP_CHIP_WIDTH = { least: 6, most: 10 } as const;
/** How deep a chip bites into the deck, least and most. */
const LIP_CHIP_DEPTH = { least: 2, most: 4 } as const;
/** How far a chip's centre strays from its even slot, either way. */
const LIP_CHIP_JITTER = 6;
/** No chip comes nearer an end of the edge than this. */
const LIP_END_CLEAR = 4;
/** The shortest straight run left between two chips. */
const LIP_RUN_BETWEEN = 10;

/**
 * A drop-off's edge as a broken lip (#3069, #4900): a line along it from
 * `from` to `to`, straight but for a chip bitten into the deck, the way
 * of the unit vector `deck`, about every `LIP_CHIP_EVERY`. With no
 * `deck`, a malformed drop-off, or one too short to chip, it is straight. Each chip's size and place
 * come from a hash of the edge's ends, so it is the same every frame and
 * in every client.
 */
export function brokenLip(from: Vec2, to: Vec2, deck: Vec2 | undefined): readonly Vec2[] {
  const length = Math.hypot(to.x - from.x, to.y - from.y);
  if (deck === undefined || length < LIP_SHORTEST_CHIPPED) {
    return [from, to];
  }
  const chips = Math.max(1, Math.round(length / LIP_CHIP_EVERY));
  const along = { x: (to.x - from.x) / length, y: (to.y - from.y) / length };
  const at = (distance: number, bite: number): Vec2 => ({
    x: from.x + along.x * distance + deck.x * bite,
    y: from.y + along.y * distance + deck.y * bite,
  });
  const random = lipHash(from, to);
  const points: Vec2[] = [from];
  let clearFrom = LIP_END_CLEAR;
  for (let k = 0; k < chips; k += 1) {
    const width = Math.min(
      LIP_CHIP_WIDTH.least + random() * (LIP_CHIP_WIDTH.most - LIP_CHIP_WIDTH.least),
      length - 2 * LIP_END_CLEAR,
    );
    const depth = LIP_CHIP_DEPTH.least + random() * (LIP_CHIP_DEPTH.most - LIP_CHIP_DEPTH.least);
    const slot = ((k + 0.5) * length) / chips;
    const wanted = slot + (random() * 2 - 1) * LIP_CHIP_JITTER;
    const after = (chips - 1 - k) * (LIP_RUN_BETWEEN + LIP_CHIP_WIDTH.most);
    const centre = Math.min(
      Math.max(wanted, clearFrom + width / 2),
      length - LIP_END_CLEAR - after - width / 2,
    );
    const start = centre - width / 2;
    const end = centre + width / 2;
    points.push(at(start, 0), at(start, depth), at(end, depth), at(end, 0));
    clearFrom = end + LIP_RUN_BETWEEN;
  }
  points.push(to);
  return points;
}

/** A stream of numbers in [0, 1) seeded by an edge's ends: the same edge, the same stream. */
function lipHash(from: Vec2, to: Vec2): () => number {
  let state = 0x9e3779b9;
  for (const value of [from.x, from.y, to.x, to.y]) {
    state = Math.imul(state ^ Math.round(value * 16), 0x85ebca6b);
    state ^= state >>> 13;
  }
  return () => {
    state = Math.imul(state ^ (state >>> 15), 0x2c1b3c6d) + 0x6d2b79f5;
    state = Math.imul(state ^ (state >>> 12), 0x297a2d39);
    return ((state ^ (state >>> 15)) >>> 0) / 0x100000000;
  };
}

/** How near a drop-off a body that just changed layer is when it went over it. */
const DROP_OFF_REACH = 40;

/** Whether `position` is just past a drop-off on `layer`: where a body lands that stepped off it. */
export function besideDropOff(structure: MapStructure, position: Vec2, layer: number): boolean {
  return structure.dropOffs.some(
    (dropOff) =>
      dropOff.layer === layer &&
      distancePointToSegment(position, { a: dropOff.from, b: dropOff.to }) <= DROP_OFF_REACH,
  );
}

/**
 * The north-south lines across `shape`, one every `every`, cut to its
 * outline; with `axis` "y", the east-west ones.
 */
export function plankLines(
  shape: RenderableShape,
  every: number,
  axis: "x" | "y" = "x",
): readonly Segment[] {
  const flip = (p: Vec2): Vec2 => (axis === "x" ? p : { x: p.y, y: p.x });
  const outline = shapeOutline(shape).map(flip);
  const xs = outline.map(({ x }) => x);
  const lines: Segment[] = [];
  for (let x = Math.min(...xs) + every; x < Math.max(...xs); x += every) {
    const crossings = outline
      .flatMap((a, k) => {
        const b = outline[(k + 1) % outline.length] ?? a;
        return a.x <= x === b.x <= x ? [] : [a.y + ((x - a.x) * (b.y - a.y)) / (b.x - a.x)];
      })
      .sort((a, b) => a - b);
    for (let i = 0; i + 1 < crossings.length; i += 2) {
      lines.push({
        from: flip({ x, y: crossings[i] ?? 0 }),
        to: flip({ x, y: crossings[i + 1] ?? 0 }),
      });
    }
  }
  return lines;
}

/** How near a transition must come to a deck's edge to open it, in world units. */
const OPEN_EDGE_REACH = 2;

/** The share `[enter, leave]` of `from`-`to` inside `box`, if any (Liang-Barsky). */
export function segmentInBox(
  from: Vec2,
  to: Vec2,
  box: Box,
): readonly [number, number] | undefined {
  let enter = 0;
  let leave = 1;
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  for (const [p, q] of [
    [-dx, from.x - box.left],
    [dx, box.right - from.x],
    [-dy, from.y - box.top],
    [dy, box.bottom - from.y],
  ] as const) {
    if (p === 0) {
      if (q < 0) {
        return undefined;
      }
    } else if (p < 0) {
      enter = Math.max(enter, q / p);
    } else {
      leave = Math.min(leave, q / p);
    }
  }
  return enter < leave ? [enter, leave] : undefined;
}

/**
 * The stretches of `deck`'s edge no transition of its layer meets (#3067):
 * where a parapet or a railing stands. A ramp's head opens the edge it
 * reaches; every other edge already stops a body (`walkableOutline`).
 */
export function openEdges(
  structure: MapStructure,
  deck: MapStructure["decks"][number],
): readonly Segment[] {
  const outline = shapeOutline(deck.footprint);
  const gaps = structure.transitions
    .filter(({ from, to }) => from === deck.layer || to === deck.layer)
    .map(({ area }) => {
      const box = boxOf(area);
      return {
        left: box.left - OPEN_EDGE_REACH,
        top: box.top - OPEN_EDGE_REACH,
        right: box.right + OPEN_EDGE_REACH,
        bottom: box.bottom + OPEN_EDGE_REACH,
      };
    });
  return outline.flatMap((from, k) => {
    const to = outline[(k + 1) % outline.length] ?? from;
    const cuts = gaps
      .flatMap((box) => {
        const cut = segmentInBox(from, to, box);
        return cut === undefined ? [] : [cut];
      })
      .sort((a, b) => a[0] - b[0]);
    const at = (t: number): Vec2 => ({
      x: from.x + (to.x - from.x) * t,
      y: from.y + (to.y - from.y) * t,
    });
    const pieces: Segment[] = [];
    let start = 0;
    for (const [enter, leave] of cuts) {
      if (enter > start) {
        pieces.push({ from: at(start), to: at(enter) });
      }
      start = Math.max(start, leave);
    }
    if (start < 1) {
      pieces.push({ from: at(start), to });
    }
    return pieces;
  });
}

/** How far a stretch of a deck's edge may sit off a neighbour's edge and still be shared, in world units. */
const SHARED_EDGE_REACH = 0.5;

/**
 * Whether `from`-`to`, a stretch of `deck`'s edge, lies along an edge of
 * another deck on its layer (#4681): two decks that meet there are one
 * top, so no outline is drawn between them.
 */
export function sharedDeckEdge(
  structure: MapStructure,
  deck: MapStructure["decks"][number],
  from: Vec2,
  to: Vec2,
): boolean {
  return structure.decks.some((other) => {
    if (other === deck || other.layer !== deck.layer) {
      return false;
    }
    const outline = shapeOutline(other.footprint);
    return outline.some((a, k) => {
      const edge = { a, b: outline[(k + 1) % outline.length] ?? a };
      return (
        distancePointToSegment(from, edge) <= SHARED_EDGE_REACH &&
        distancePointToSegment(to, edge) <= SHARED_EDGE_REACH
      );
    });
  });
}

/** Whether `wall`'s middle lies inside `shape`: a wall under a deck is a support. */
export function shapeHoldsCentre(shape: RenderableShape, wall: RenderableShape): boolean {
  const corners = shapeOutline(wall);
  const sum = corners.reduce((at, c) => ({ x: at.x + c.x, y: at.y + c.y }), { x: 0, y: 0 });
  return pointInPolygon(
    { x: sum.x / corners.length, y: sum.y / corners.length },
    shapeOutline(shape),
  );
}

/**
 * A point inside `corners`: their mean, or, where a concave outline's mean
 * falls outside it (Threefold Keep's chevron ramparts, #4878), the middle
 * of the first span a level line through the mean cuts.
 */
function middleOf(corners: readonly Vec2[]): Vec2 {
  const sum = corners.reduce((at, c) => ({ x: at.x + c.x, y: at.y + c.y }), { x: 0, y: 0 });
  const mean = { x: sum.x / corners.length, y: sum.y / corners.length };
  if (pointInPolygon(mean, corners)) {
    return mean;
  }
  const cuts = corners
    .flatMap((a, k) => {
      const b = corners[(k + 1) % corners.length] ?? a;
      return a.y > mean.y !== b.y > mean.y
        ? [a.x + ((mean.y - a.y) * (b.x - a.x)) / (b.y - a.y)]
        : [];
    })
    .sort((p, q) => p - q);
  const [left, right] = cuts;
  return left === undefined || right === undefined ? mean : { x: (left + right) / 2, y: mean.y };
}

/**
 * The deck over `wall`, if one is: its side draws over the wall's face, so
 * a piece hung there hangs on the side. Unlike `deckHeldBy` it finds the
 * deck over a concave wall too, as Threefold Keep's ramparts (#4878),
 * which still draw as walls, not as columns.
 */
export function deckOverWall(
  wall: RenderableWall,
  structure: Pick<MapStructure, "decks">,
): MapStructure["decks"][number] | undefined {
  const middle = middleOf(shapeOutline(wall));
  return structure.decks.find(
    (deck) => deck.layer > wall.layer && pointInPolygon(middle, shapeOutline(deck.footprint)),
  );
}

/** The deck `wall` holds up, if it stands under one. */
export function deckHeldBy(
  wall: RenderableWall,
  structure: Pick<MapStructure, "decks">,
): MapStructure["decks"][number] | undefined {
  return structure.decks.find(
    (deck) => deck.layer > wall.layer && shapeHoldsCentre(deck.footprint, wall),
  );
}

/**
 * The lowest lift of `deck`'s side face: a deck one layer over the
 * `ground` standing on a ground wall is a slab, and so is a bridge
 * (#3067); every other deck is solid down to the layer below.
 */
export function deckSideLow(
  deck: MapStructure["decks"][number],
  walls: readonly RenderableWall[],
  ground: number,
): number {
  const onPillars =
    deck.layer === ground + 1 &&
    walls.some((wall) => wall.layer === ground && shapeHoldsCentre(deck.footprint, wall));
  return onPillars || isBridgeLook(deck.look)
    ? elevationOf(deck.layer, ground) - DECK_SLAB
    : elevationOf(deck.layer - 1, ground);
}

/**
 * What the decks that are up hide of something drawn at `depth` (#3162):
 * each one drawn after it, its footprint lifted to the foot of its side
 * and to its top. Its side and its top draw opaque over both, and over
 * all between.
 */
export function deckCovers(
  structure: MapStructure,
  walls: readonly RenderableWall[],
  depth: number,
): readonly (readonly Vec2[])[] {
  const { ground } = structure;
  return structure.decks
    .filter(
      ({ layer, switched }) =>
        (switched === null || switched.up) &&
        renderOrder({ kind: "side-face", deckLayer: layer }) > depth,
    )
    .flatMap((deck) => {
      const outline = shapeOutline(deck.footprint);
      return [deckSideLow(deck, walls, ground), elevationOf(deck.layer, ground)].map((lift) =>
        outline.map(({ x, y }) => ({ x, y: y - lift })),
      );
    });
}

/** A box's corners, clockwise from its north-west. */
export function boxOutline(
  left: number,
  top: number,
  right: number,
  bottom: number,
): readonly Vec2[] {
  return [
    { x: left, y: top },
    { x: right, y: top },
    { x: right, y: bottom },
    { x: left, y: bottom },
  ];
}

/**
 * The side of a column of `shape` raised from `low` to `high` (#3157):
 * each south-facing edge swept up between the two, as a quad. With the
 * shape filled at `high`, they cover all the column covers (#3162): a
 * point of it outside the top is where a south edge passed on its way up.
 * Its foot and its north edges are under the rest, so are not drawn.
 */
export function sweptEdges(
  shape: RenderableShape,
  low: number,
  high: number,
): readonly (readonly Vec2[])[] {
  return southFacingEdges(shape).map(({ from, to }) => [
    { x: from.x, y: from.y - low },
    { x: to.x, y: to.y - low },
    { x: to.x, y: to.y - high },
    { x: from.x, y: from.y - high },
  ]);
}

/** A pit as it draws (#2973), every point already sunk. */
export interface PitDrawing {
  /** Its floor, a step down; the ground's near lip covers its south strip. */
  readonly floor: readonly Vec2[];
  /**
   * Its far wall, from the rim down to the floor, drawn before the floor:
   * a polygon pit's is its whole footprint, the floor covering all but
   * the wall (#4703).
   */
  readonly farWall: readonly Vec2[];
  /** Where each tunnel leaves it east or west: a dark opening at the foot of its wall. */
  readonly mouths: readonly PitMouth[];
  /**
   * Where a tunnel runs on north out of it (#3329): no wall there, but the
   * tunnel's floor going on under the ground, as the pit's is a step down.
   */
  readonly passages: readonly (readonly Vec2[])[];
  /**
   * The ground's near lip: the strip south of it that hides its floor's
   * south edge. None on a polygon pit, whose floor stops at its rim (#4703).
   */
  readonly lip: readonly Vec2[] | undefined;
}

/** `edge` and its copy `step` further south (north, if `step` is negative), as a quad. */
function sweptDown({ from, to }: Segment, step: number): readonly Vec2[] {
  return [from, to, { x: to.x, y: to.y + step }, { x: from.x, y: from.y + step }];
}

/**
 * A tunnel's mouth in a pit (#4814): its box, the wall it opens in, and
 * its north and south edges where they are seen, darkened as its jambs;
 * the ground's near lip hides the rest of it.
 */
export interface PitMouth {
  readonly box: Box;
  readonly wall: "east" | "west";
  readonly jambs: readonly Box[];
}

/** How far a tunnel's mouth reaches into a pit's floor, in world units. */
const MOUTH_DEPTH = 20;
/** The steps a mouth darkens in, from the pit's floor to its wall (#4814). */
export const MOUTH_STEPS = 5;
/** How wide a mouth's jambs are, in world units. */
const MOUTH_JAMB = 3;
/** How far the shadow a mouth casts reaches into the pit's floor, in world units. */
const MOUTH_SHADOW = 26;

/**
 * `mouth` in `MOUTH_STEPS` strips (#4814), from the pit's floor to its
 * wall, so it darkens into the rock as the asset study steps it.
 */
export function mouthBands(mouth: PitMouth): readonly Box[] {
  const { box, wall } = mouth;
  const width = (box.right - box.left) / MOUTH_STEPS;
  return Array.from({ length: MOUTH_STEPS }, (_, at) =>
    wall === "east"
      ? { ...box, left: box.left + width * at, right: box.left + width * (at + 1) }
      : { ...box, left: box.right - width * (at + 1), right: box.right - width * at },
  );
}

/** The soft shadow `mouth` casts on the pit's floor in front of it (#4814), darkest at the mouth. */
export function mouthShadow(mouth: PitMouth): Box {
  const { box, wall } = mouth;
  return wall === "east"
    ? { ...box, left: box.left - MOUTH_SHADOW, right: box.left }
    : { ...box, left: box.right, right: box.right + MOUTH_SHADOW };
}

/** The floor, far wall, tunnel mouths and near lip of `pit`. */
export function pitDrawing(structure: MapStructure, pit: MapStructure["pits"][number]): PitDrawing {
  const step = -liftOf(structure, structure.ground - 1);
  if (pit.footprint.kind === "polygon") {
    // A polygon pit has no tunnels, and is x-monotone (#4703): each north
    // rim corner sinks a step, never past the south rim under it, which
    // stays. What the floor leaves of the footprint is far wall.
    const { points } = pit.footprint;
    const south = southFacingEdges(pit.footprint);
    const onSouthRim = (point: Vec2): boolean =>
      south.some(({ from, to }) => point === from || point === to);
    return {
      floor: points.map((point) =>
        onSouthRim(point)
          ? point
          : { x: point.x, y: Math.min(point.y + step, southRimAt(south, point.x) ?? point.y) },
      ),
      farWall: points,
      mouths: [],
      passages: [],
      lip: undefined,
    };
  }
  const box = boxOf(pit.footprint);
  const mouth = (left: number, top: number, bottom: number, wall: PitMouth["wall"]): PitMouth => {
    const right = left + MOUTH_DEPTH;
    // The near lip covers the pit's floor south of its rim.
    const seen = Math.min(bottom, box.bottom);
    return {
      box: { left, top, right, bottom },
      wall,
      jambs: [
        { left, top, right, bottom: top + MOUTH_JAMB },
        { left, top: seen - MOUTH_JAMB, right, bottom: seen },
      ],
    };
  };
  const ways = structure.tunnels.map(
    ({ footprint }): { readonly mouth?: PitMouth; readonly passage?: readonly Vec2[] } => {
      const tunnel = boxOf(footprint);
      const top = Math.max(box.top, tunnel.top) + step;
      const bottom = Math.min(box.bottom, tunnel.bottom) + step;
      const left = Math.max(box.left, tunnel.left);
      const right = Math.min(box.right, tunnel.right);
      if (bottom > top && tunnel.left <= box.right && tunnel.right > box.right) {
        return { mouth: mouth(box.right - MOUTH_DEPTH, top, bottom, "east") };
      }
      if (bottom > top && tunnel.right >= box.left && tunnel.left < box.left) {
        return { mouth: mouth(box.left, top, bottom, "west") };
      }
      // Through the far wall, the whole of its height.
      if (right > left && tunnel.bottom >= box.top && tunnel.top < box.top) {
        return { passage: boxOutline(left, box.top, right, box.top + step) };
      }
      return {};
    },
  );
  return {
    floor: boxOutline(box.left, box.top + step, box.right, box.bottom + step),
    farWall: boxOutline(box.left, box.top, box.right, box.top + step),
    mouths: ways.flatMap(({ mouth }) => (mouth === undefined ? [] : [mouth])),
    passages: ways.flatMap(({ passage }) => (passage === undefined ? [] : [passage])),
    lip: boxOutline(box.left, box.bottom, box.right, box.bottom + step),
  };
}

/** A piece of a pit's rim (#5137), and the way out of the pit onto the ground there. */
export interface PitRimEdge extends Segment {
  readonly out: Vec2;
}

/**
 * The rim of `pit` (#5137): its footprint's edges, coves and all, less
 * where a tunnel leaves it, whose mouth and jambs are that edge (#4814).
 */
export function pitRim(
  structure: MapStructure,
  pit: MapStructure["pits"][number],
): readonly PitRimEdge[] {
  const outline = shapeOutline(pit.footprint);
  const winding = outline.reduce((sum, from, k) => {
    const to = outline[(k + 1) % outline.length] ?? from;
    return sum + from.x * to.y - to.x * from.y;
  }, 0);
  const edges = outline.flatMap((from, k): PitRimEdge[] => {
    const to = outline[(k + 1) % outline.length] ?? from;
    const length = Math.hypot(to.x - from.x, to.y - from.y);
    if (length === 0) {
      return [];
    }
    const sign = Math.sign(winding);
    return [
      {
        from,
        to,
        out: { x: (sign * (to.y - from.y)) / length, y: (sign * (from.x - to.x)) / length },
      },
    ];
  });
  if (pit.footprint.kind === "polygon") {
    return edges;
  }
  const box = boxOf(pit.footprint);
  // Where each tunnel leaves the pit, as pitDrawing finds its mouths and passages.
  const cuts = structure.tunnels.map(({ footprint }) => {
    const tunnel = boxOf(footprint);
    const across: [number, number] = [
      Math.max(box.top, tunnel.top),
      Math.min(box.bottom, tunnel.bottom),
    ];
    const along: [number, number] = [
      Math.max(box.left, tunnel.left),
      Math.min(box.right, tunnel.right),
    ];
    return {
      east:
        across[1] > across[0] && tunnel.left <= box.right && tunnel.right > box.right
          ? [across]
          : [],
      west:
        across[1] > across[0] && tunnel.right >= box.left && tunnel.left < box.left ? [across] : [],
      north: along[1] > along[0] && tunnel.bottom >= box.top && tunnel.top < box.top ? [along] : [],
    };
  });
  return edges.flatMap((edge): PitRimEdge[] => {
    const side =
      edge.out.x > 0 ? "east" : edge.out.x < 0 ? "west" : edge.out.y < 0 ? "north" : undefined;
    if (side === undefined) {
      return [edge];
    }
    const vertical = side !== "north";
    const [a, b] = vertical ? [edge.from.y, edge.to.y] : [edge.from.x, edge.to.x];
    const at = (value: number): Vec2 =>
      vertical ? { x: edge.from.x, y: value } : { x: value, y: edge.from.y };
    const spans = spanWithout(
      Math.min(a, b),
      Math.max(a, b),
      cuts.flatMap((cut) => cut[side]),
    );
    return spans.map(([low, high]) =>
      a <= b
        ? { from: at(low), to: at(high), out: edge.out }
        : { from: at(high), to: at(low), out: edge.out },
    );
  });
}

/**
 * The lit lip along `rim` (#5137): a band `width` wide on the ground
 * beside each edge the light falls on, from the north-west as everywhere
 * (`visual-style.md`); an edge facing away is the ground's own tone. Two
 * lit edges meet in a mitred corner, so each edge is one straight band.
 */
export function pitLipBands(rim: readonly PitRimEdge[], width: number): readonly Vec2[][] {
  const lit = rim.filter(({ out }) => out.x + out.y < 0);
  const same = (a: Vec2, b: Vec2): boolean => a.x === b.x && a.y === b.y;
  // Where `end` meets another lit edge, the band's outer corner is theirs too.
  const outer = (end: Vec2, out: Vec2, other: (edge: PitRimEdge) => Vec2): Vec2 => {
    const next = lit.find((edge) => same(other(edge), end));
    if (next === undefined) {
      return { x: end.x + out.x * width, y: end.y + out.y * width };
    }
    const turn = 1 + out.x * next.out.x + out.y * next.out.y;
    const scale = width / (turn === 0 ? 1 : turn);
    return { x: end.x + (out.x + next.out.x) * scale, y: end.y + (out.y + next.out.y) * scale };
  };
  return lit.map(({ from, to, out }) => [
    from,
    to,
    outer(to, out, (edge) => edge.from),
    outer(from, out, (edge) => edge.to),
  ]);
}
/** Where `a` and `b` overlap; empty (right <= left or bottom <= top) if they do not. */
function boxAnd(a: Box, b: Box): Box {
  return {
    left: Math.max(a.left, b.left),
    top: Math.max(a.top, b.top),
    right: Math.min(a.right, b.right),
    bottom: Math.min(a.bottom, b.bottom),
  };
}

function boxEmpty(box: Box): boolean {
  return box.right <= box.left || box.bottom <= box.top;
}

/**
 * Where the ground over `tunnel` is open (#3329): each pit, and each
 * stair between its layer and the ground's, that comes down inside its
 * footprint, cut to its cover. That reaches the step south of the
 * footprint, so a shaft at its south end is open to its floor. One that
 * only meets the footprint's edge is a mouth outside the roof, so it
 * opens none, and a stair in a pit is already open with it.
 */
function openingBoxes(structure: MapStructure, tunnel: MapStructure["tunnels"][number]): Box[] {
  const box = boxOf(tunnel.footprint);
  const cover = tunnelCoverBox(structure, tunnel);
  const stairs = structure.transitions.filter((ramp) => descendsFromGround(structure, ramp));
  const cuts = [...structure.pits, ...stairs.map(({ area }) => ({ footprint: area }))].flatMap(
    ({ footprint }) => {
      const open = boxOf(footprint);
      return boxEmpty(boxAnd(open, box)) ? [] : [boxAnd(open, cover)];
    },
  );
  const within = (inner: Box, outer: Box): boolean =>
    inner.left >= outer.left &&
    inner.top >= outer.top &&
    inner.right <= outer.right &&
    inner.bottom <= outer.bottom;
  return cuts.filter(
    (cut, at) =>
      !cuts.some(
        (other, by) => by !== at && within(cut, other) && (by < at || !within(other, cut)),
      ),
  );
}

/** The holes stairs into `tunnel` cut in the ground over it (#3329). */
export function tunnelOpenings(
  structure: MapStructure,
  tunnel: MapStructure["tunnels"][number],
): readonly (readonly Vec2[])[] {
  return openingBoxes(structure, tunnel).map((box) =>
    boxOutline(box.left, box.top, box.right, box.bottom),
  );
}

/**
 * The holes in the ground's pavings: every pit, whole, and the openings
 * stairs into a tunnel cut in its cover. A paving is ground drawn on top,
 * so a pit no tunnel opens was paved over (#5160).
 */
export function pavingHoleOutlines(
  structure: MapStructure,
): readonly { readonly layer: number; readonly outline: readonly Vec2[] }[] {
  return [
    ...structure.pits.map((pit) => shapeOutline(pit.footprint)),
    ...structure.tunnels.flatMap((tunnel) => tunnelOpenings(structure, tunnel)),
  ].map((outline) => ({ layer: structure.ground, outline }));
}

/** `box` with each of `holes` cut out, as the boxes left: up to four round each hole. */
export function boxWithout(box: Box, holes: readonly Box[]): Box[] {
  return holes.reduce<Box[]>(
    (pieces, hole) =>
      pieces.flatMap((piece) => {
        const left = Math.max(piece.left, hole.left);
        const right = Math.min(piece.right, hole.right);
        const top = Math.max(piece.top, hole.top);
        const bottom = Math.min(piece.bottom, hole.bottom);
        if (right <= left || bottom <= top) {
          return [piece];
        }
        return [
          { ...piece, bottom: top },
          { ...piece, top: bottom },
          { left: piece.left, top, right: left, bottom },
          { left: right, top, right: piece.right, bottom },
        ].filter((rest) => rest.right > rest.left && rest.bottom > rest.top);
      }),
    [box],
  );
}

/**
 * The box the ground over `tunnel` covers (#2973): its footprint, and a
 * step south of it, where whoever is in the tunnel draws, sunk a step down.
 */
export function tunnelCoverBox(
  structure: MapStructure,
  tunnel: MapStructure["tunnels"][number],
): Box {
  const box = boxOf(tunnel.footprint);
  return { ...box, bottom: box.bottom - liftOf(structure, structure.ground - 1) };
}

/**
 * The ground drawn over `tunnel`: its cover box, in pieces round the
 * holes its shafts go down by (#3329).
 */
export function tunnelCover(
  structure: MapStructure,
  tunnel: MapStructure["tunnels"][number],
): readonly (readonly Vec2[])[] {
  return tunnelCoverPieces(structure, tunnel).map((piece) =>
    boxOutline(piece.left, piece.top, piece.right, piece.bottom),
  );
}

/** `tunnelCover`'s pieces as boxes. */
export function tunnelCoverPieces(
  structure: MapStructure,
  tunnel: MapStructure["tunnels"][number],
): readonly Box[] {
  return boxWithout(tunnelCoverBox(structure, tunnel), openingBoxes(structure, tunnel));
}

/**
 * What of `tunnel`'s floor is under its roof (#3329): its footprint, but
 * for the holes its shafts go down by, which are open to the sky.
 */
export function tunnelRoof(
  structure: MapStructure,
  tunnel: MapStructure["tunnels"][number],
): readonly (readonly Vec2[])[] {
  return boxWithout(boxOf(tunnel.footprint), openingBoxes(structure, tunnel)).map((piece) =>
    boxOutline(piece.left, piece.top, piece.right, piece.bottom),
  );
}

/**
 * `tunnel`'s far wall (#3329), in its own layer's coordinates: the step
 * north of its footprint, which, lifted a step down, is the top of its
 * cover box. Cut away, the cover shows it over the floor, so it takes the
 * tunnel's light; where a shaft opens over it, the shaft is seen instead.
 */
export function tunnelFarWall(
  structure: MapStructure,
  tunnel: MapStructure["tunnels"][number],
): readonly (readonly Vec2[])[] {
  const lift = liftOf(structure, structure.ground - 1);
  const box = boxOf(tunnel.footprint);
  const wall = { ...box, top: box.top + lift, bottom: box.top };
  const open = openingBoxes(structure, tunnel).map((hole) => ({
    ...hole,
    top: hole.top + lift,
    bottom: hole.bottom + lift,
  }));
  return boxWithout(wall, open).map((piece) =>
    boxOutline(piece.left, piece.top, piece.right, piece.bottom),
  );
}

/** How far apart a tunnel cover's grating slots are, along its length (#3236). */
export const TUNNEL_GRATING_STEP = 120;
/** A grating slot's size along the tunnel, and its most across it. */
const GRATING_SLOT = { along: 18, across: 44 };

/** A straight line drawn between two points. */
export interface Segment {
  readonly from: Vec2;
  readonly to: Vec2;
}

/** `[from, to]` less each of `cuts`, as the stretches left. */
function spanWithout(
  from: number,
  to: number,
  cuts: readonly (readonly [number, number])[],
): [number, number][] {
  return cuts.reduce<[number, number][]>(
    (spans, [a, b]) =>
      spans.flatMap(([left, right]): [number, number][] =>
        b <= left || a >= right
          ? [[left, right]]
          : (
              [
                [left, Math.max(left, a)],
                [Math.min(right, b), right],
              ] as [number, number][]
            ).filter(([x, y]) => y > x),
      ),
    [[from, to]],
  );
}

/**
 * The outline of `pieces`, boxes that never overlap (#3329): each side of
 * each, less where another lies against it, so a side between two pieces
 * is no edge. Each edge runs `inset` past its ends, so a stroke `inset`
 * either side of it closes its corners; its lip runs `inset` in from it,
 * on its piece's side, and `inset` short of its ends.
 */
function outlineOf(
  pieces: readonly Box[],
  inset: number,
): { readonly edges: readonly Segment[]; readonly lips: readonly Segment[] } {
  const edges: Segment[] = [];
  const lips: Segment[] = [];
  const along = (
    level: number,
    from: number,
    to: number,
    inward: number,
    against: (other: Box) => [number, number] | undefined,
    point: (on: number, at: number) => Vec2,
  ): void => {
    const cuts = pieces.flatMap((other) => {
      const cut = against(other);
      return cut === undefined ? [] : [cut];
    });
    for (const [a, b] of spanWithout(from, to, cuts)) {
      edges.push({ from: point(a - inset, level), to: point(b + inset, level) });
      if (b - a > 2 * inset) {
        lips.push({ from: point(a + inset, level + inward), to: point(b - inset, level + inward) });
      }
    }
  };
  const xy = (x: number, y: number): Vec2 => ({ x, y });
  const yx = (y: number, x: number): Vec2 => ({ x, y });
  const rows = (other: Box): [number, number] => [other.left, other.right];
  const columns = (other: Box): [number, number] => [other.top, other.bottom];
  for (const box of pieces) {
    along(
      box.top,
      box.left,
      box.right,
      inset,
      (o) => (o.bottom === box.top ? rows(o) : undefined),
      xy,
    );
    along(
      box.bottom,
      box.left,
      box.right,
      -inset,
      (o) => (o.top === box.bottom ? rows(o) : undefined),
      xy,
    );
    along(
      box.left,
      box.top,
      box.bottom,
      inset,
      (o) => (o.right === box.left ? columns(o) : undefined),
      yx,
    );
    along(
      box.right,
      box.top,
      box.bottom,
      -inset,
      (o) => (o.left === box.right ? columns(o) : undefined),
      yx,
    );
  }
  return { edges, lips };
}

/**
 * The outline of `tunnel` (#3236, #4402): its edge, sunk a step as
 * `tunnelFloor` is, so it rims where a body in the tunnel is drawn, and a
 * grating slot every `TUNNEL_GRATING_STEP` along the middle of its roof,
 * centred on its length. The slots stay on the roof: sunk, they would
 * fall past the cover onto a body drawn there. Round each hole its shafts
 * go down by (#3329) the edge runs the same way and no slot falls in one:
 * a hole is where the tunnel is entered, so no edge is drawn across an
 * open pit.
 */
export function tunnelOutline(
  structure: MapStructure,
  tunnel: MapStructure["tunnels"][number],
): {
  readonly edges: readonly Segment[];
  readonly slots: readonly (readonly Vec2[])[];
} {
  const step = -liftOf(structure, structure.ground - 1);
  const sunk = ({ x, y }: Vec2): Vec2 => ({ x, y: y + step });
  const box = boxOf(tunnel.footprint);
  const holes = openingBoxes(structure, tunnel);
  const lengthwise = box.right - box.left >= box.bottom - box.top;
  const [start, end] = lengthwise ? [box.left, box.right] : [box.top, box.bottom];
  const middle = lengthwise ? (box.top + box.bottom) / 2 : (box.left + box.right) / 2;
  const width = lengthwise ? box.bottom - box.top : box.right - box.left;
  const across = Math.min(GRATING_SLOT.across, width / 2) / 2;
  const along = GRATING_SLOT.along / 2;
  const count = Math.max(1, Math.floor((end - start) / TUNNEL_GRATING_STEP));
  const first = (start + end - (count - 1) * TUNNEL_GRATING_STEP) / 2;
  const slots = Array.from({ length: count }, (_, at) => {
    const centre = first + at * TUNNEL_GRATING_STEP;
    return lengthwise
      ? {
          left: centre - along,
          top: middle - across,
          right: centre + along,
          bottom: middle + across,
        }
      : {
          left: middle - across,
          top: centre - along,
          right: middle + across,
          bottom: centre + along,
        };
  }).filter(
    (slot) =>
      !holes.some(
        (hole) =>
          slot.left < hole.right &&
          hole.left < slot.right &&
          slot.top < hole.bottom &&
          hole.top < slot.bottom,
      ),
  );
  return {
    edges: outlineOf(boxWithout(box, holes), 0).edges.map(({ from, to }) => ({
      from: sunk(from),
      to: sunk(to),
    })),
    slots: slots.map((slot) => boxOutline(slot.left, slot.top, slot.right, slot.bottom)),
  };
}

/**
 * The floor of `tunnel`, sunk a step (#3234): only seen through its cover
 * while that is cut away for whoever is in it.
 */
export function tunnelFloor(
  structure: MapStructure,
  tunnel: MapStructure["tunnels"][number],
): readonly Vec2[] {
  const step = -liftOf(structure, structure.ground - 1);
  const box = boxOf(tunnel.footprint);
  return boxOutline(box.left, box.top + step, box.right, box.bottom + step);
}

/** `outline` cut to `box` (Sutherland-Hodgman): empty if they do not meet. */
function clipToBoxOutline(outline: readonly Vec2[], box: Box): readonly Vec2[] {
  const sides: readonly ((point: Vec2) => number)[] = [
    ({ x }) => x - box.left,
    ({ x }) => box.right - x,
    ({ y }) => y - box.top,
    ({ y }) => box.bottom - y,
  ];
  let points = outline;
  for (const inside of sides) {
    points = points.flatMap((point, at) => {
      const next = points[(at + 1) % points.length] ?? point;
      const [here, there] = [inside(point), inside(next)];
      const crossing =
        here >= 0 !== there >= 0
          ? [
              {
                x: point.x + ((next.x - point.x) * here) / (here - there),
                y: point.y + ((next.y - point.y) * here) / (here - there),
              },
            ]
          : [];
      return here >= 0 ? [point, ...crossing] : crossing;
    });
  }
  return points;
}

/** A place a click can name: the layer, and the point on it in the simulation's terms. */
export interface Surface {
  readonly layer: number;
  readonly point: Vec2;
}

/** The point on `ramp` drawn at `world`, with its lift; none if it is not on the ramp. */
function rampSurface(
  structure: MapStructure,
  ramp: Transition,
  world: Vec2,
): (Surface & { readonly lift: number }) | undefined {
  const uphill = UPHILL[ramp.uphill];
  const outline = shapeOutline(ramp.area);
  // The lift rises linearly along the ramp, so the point drawn at `world`
  // solves y = world.y + lift(y) exactly; its slope is under 1.
  const along = outline.map((corner) => corner.x * uphill.x + corner.y * uphill.y);
  const low = Math.min(...along);
  const foot = liftOf(structure, ramp.from);
  const rise = (liftOf(structure, ramp.to) - foot) / (Math.max(...along) - low);
  const point = {
    x: world.x,
    y: (world.y + foot + rise * (world.x * uphill.x - low)) / (1 - rise * uphill.y),
  };
  if (!pointInPolygon(point, outline)) {
    return undefined;
  }
  const t = progressAlong(outline, uphill, point);
  return { layer: t >= 0.5 ? ramp.to : ramp.from, point, lift: rampLift(structure, ramp, t) };
}

/** Whether `point` lies in one of `shapes`' footprints. */
function inAny(shapes: readonly { readonly footprint: RenderableShape }[], point: Vec2): boolean {
  return shapes.some(({ footprint }) => pointInPolygon(point, shapeOutline(footprint)));
}

/**
 * The point of `footprint` nearest `point` straight above or below it, a
 * world unit inside its outline; none if no column of it is under `point`.
 */
function nearestInColumn(footprint: RenderableShape, point: Vec2): Vec2 | undefined {
  const outline = shapeOutline(footprint);
  const box = boxOf(footprint);
  const x = Math.min(Math.max(point.x, box.left + 1), box.right - 1);
  const crossings = outline
    .flatMap((a, k) => {
      const b = outline[(k + 1) % outline.length];
      return b === undefined || a.x <= x === b.x <= x
        ? []
        : [a.y + ((x - a.x) / (b.x - a.x)) * (b.y - a.y)];
    })
    .sort((a, b) => a - b);
  let best: Vec2 | undefined;
  for (let k = 0; k + 1 < crossings.length; k += 2) {
    const top = (crossings[k] ?? 0) + 1;
    const bottom = (crossings[k + 1] ?? 0) - 1;
    if (top > bottom) {
      continue;
    }
    const y = Math.min(Math.max(point.y, top), bottom);
    if (best === undefined || Math.abs(y - point.y) < Math.abs(best.y - point.y)) {
      best = { x, y };
    }
  }
  return best;
}

/**
 * The surfaces drawn at `world`, the visible one first, one per layer. A
 * deck or ramp draws lifted, so the point on it lies below the cursor; a
 * pit or tunnel draws sunk (#2973), so the point on its floor lies above.
 * A click on a deck's face or its art, where it hides a body (#3476),
 * takes its nearest point, below any ramp drawn at the same click.
 */
export function surfacesAt(
  structure: MapStructure,
  walls: readonly RenderableWall[],
  world: Vec2,
): readonly Surface[] {
  const { ground } = structure;
  const surfaces: (Surface & { readonly lift: number })[] = [];
  const drawn: (Surface & { readonly lift: number })[] = [];
  for (let layer = structure.layerCount - 1; layer > ground; layer -= 1) {
    const lift = liftOf(structure, layer);
    const point = { x: world.x, y: world.y + lift };
    const decks = structure.decks.filter((deck) => deck.layer === layer);
    if (decks.some((deck) => pointInPolygon(point, shapeOutline(deck.footprint)))) {
      surfaces.push({ layer, point, lift });
      continue;
    }
    for (const deck of decks) {
      const nearest = deckDrawing(deck, walls, structure).some((part) =>
        hides(part, world.x, world.y),
      )
        ? nearestInColumn(deck.footprint, point)
        : undefined;
      if (nearest !== undefined) {
        drawn.push({ layer, point: nearest, lift });
        break;
      }
    }
  }
  // A lift (#3079) is no slope: a click on it names the floor under the cursor.
  const ramps: (Surface & { readonly lift: number })[] = [];
  for (const ramp of structure.transitions.filter(({ lift }) => lift === null)) {
    const surface = rampSurface(structure, ramp, world);
    if (surface !== undefined) {
      ramps.push(surface);
    }
  }
  surfaces.push(...ramps);
  const rampLow = Math.min(...ramps.map(({ lift }) => lift));
  // Ranked as if no higher than the lowest ramp hit, and after it, so a ramp wins.
  const ranked = (surface: Surface & { readonly lift: number }): number =>
    drawn.includes(surface) ? Math.min(surface.lift, rampLow) : surface.lift;
  const last = (surface: Surface & { readonly lift: number }): number =>
    drawn.includes(surface) ? 1 : 0;
  // A pit's floor shows through its hole, under the ground's near lip; a
  // tunnel's only under the ground over it, so the cover drawn is what
  // names it (#3234), not its footprint sunk a step.
  const below = { x: world.x, y: world.y + liftOf(structure, ground - 1) };
  const inPit = inAny(structure.pits, below);
  const tunnel = inPit ? undefined : coveredTunnelAt(structure, world);
  if (inPit || tunnel !== undefined) {
    const box = tunnel === undefined ? undefined : boxOf(tunnel.footprint);
    const point =
      box === undefined
        ? below
        : { x: below.x, y: Math.min(Math.max(below.y, box.top), box.bottom) };
    surfaces.push({ layer: ground - 1, point, lift: liftOf(structure, ground - 1) });
  }
  if (!inPit || !inAny(structure.pits, world)) {
    surfaces.push({ layer: ground, point: world, lift: 0 });
  }
  surfaces.push(...drawn);
  const seen = new Set<number>();
  return surfaces
    .sort((a, b) => ranked(b) - ranked(a) || last(a) - last(b))
    .filter(({ layer }) => !seen.has(layer) && seen.add(layer))
    .map(({ layer, point }) => ({ layer, point }));
}

/** Whether Alt is held, from the latest key or pointer event. */
export interface AltTracker {
  held(): boolean;
  dispose(): void;
}

/**
 * Tracks Alt on `target` (#3020): a key event as well as a pointer's, so
 * pressing it with the mouse still counts at once. A blurred window gets
 * no keyup, so it is not held after the window loses focus.
 */
export function trackAlt(
  target: Pick<Window, "addEventListener" | "removeEventListener">,
): AltTracker {
  let held = false;
  const follow = (event: Event): void => {
    held = "altKey" in event && event.altKey === true;
  };
  const release = (): void => {
    held = false;
  };
  const followed = ["keydown", "keyup", "pointermove", "pointerdown"] as const;
  for (const type of followed) {
    target.addEventListener(type, follow);
  }
  target.addEventListener("blur", release);
  return {
    held: () => held,
    dispose: () => {
      for (const type of followed) {
        target.removeEventListener(type, follow);
      }
      target.removeEventListener("blur", release);
    },
  };
}

/** How long a tunnel's outline takes to fade in or out, in seconds (#4402). */
export const TUNNEL_OUTLINE_FADE = 0.12;

/**
 * The tunnels whose outline shows (#4402): every one on the map while
 * Alt is held, or a finger's hold asks for the layer below, and none
 * otherwise, not even the one the player's body is in.
 */
export function visibleTunnelOutlines(
  structure: MapStructure,
  altHeld: boolean,
  heldBelow: boolean,
): MapStructure["tunnels"] {
  return altHeld || heldBelow ? structure.tunnels : [];
}

/**
 * The outlines' opacity `dt` seconds on from `alpha`, fading towards
 * shown or hidden over `TUNNEL_OUTLINE_FADE`; at once under reduced motion.
 */
export function fadeTunnelOutline(
  alpha: number,
  shown: boolean,
  dt: number,
  reducedMotion: boolean,
): number {
  const target = shown ? 1 : 0;
  const step = reducedMotion ? 1 : dt / TUNNEL_OUTLINE_FADE;
  return alpha < target ? Math.min(target, alpha + step) : Math.max(target, alpha - step);
}

/** The tunnel whose cover is drawn at `world`, outside every pit's hole; none if there is none. */
function coveredTunnelAt(
  structure: MapStructure,
  world: Vec2,
): MapStructure["tunnels"][number] | undefined {
  if (inAny(structure.pits, world)) {
    return undefined;
  }
  return structure.tunnels.find((tunnel) =>
    tunnelCover(structure, tunnel).some((piece) => pointInPolygon(world, piece)),
  );
}

/**
 * Whether a body could stand at `surface`: no wall of the map on its
 * layer, a deck's support among them, fills the point. A gate or a
 * breakable can open, so neither counts.
 */
function standable(walls: readonly RenderableWall[], { layer, point }: Surface): boolean {
  return !walls.some(
    (wall) =>
      wall.layer === layer &&
      !isDoor(wall) &&
      !isBreakableWall(wall) &&
      pointInPolygon(point, shapeOutline(wall)),
  );
}

/**
 * Where a click at `world` goes: the visible surface, or with `below` the
 * first under it a body could stand on (#3487), past a support filling
 * the level between; the one just under it if none is. Over a tunnel's cover (#3234), the visible one is
 * the level `from`, the clicking body's layer, is on: the tunnel from in
 * it, its pit or its stair, the ground from anywhere else or no body.
 * Alt never names a level above `from` (#3546): in a tunnel it stays there,
 * and with nothing lower it is a plain click.
 */
export function pickSurface(
  structure: MapStructure,
  walls: readonly RenderableWall[],
  world: Vec2,
  below: boolean,
  from?: number,
): Surface {
  const { ground } = structure;
  const found = surfacesAt(structure, walls, world);
  const tunnel = found.findIndex(({ layer }) => layer === ground - 1);
  // A deck over the cover keeps its place; the rule only orders these two.
  const surfaces =
    from === ground - 1 &&
    tunnel > 0 &&
    found[tunnel - 1]?.layer === ground &&
    coveredTunnelAt(structure, world) !== undefined
      ? found.map(
          (surface, at) =>
            found[at === tunnel ? at - 1 : at === tunnel - 1 ? tunnel : at] ?? surface,
        )
      : found;
  const shown = surfaces[0] ?? { layer: ground, point: world };
  const lower = below
    ? surfaces.slice(1).filter(({ layer }) => layer < shown.layer && layer <= (from ?? Infinity))
    : [];
  return lower.find((surface) => standable(walls, surface)) ?? lower[0] ?? shown;
}

/** A structure as it hides bodies: its outline, the lifts it is drawn at, whom it covers. */
export interface Occluder {
  readonly outline: readonly Vec2[];
  readonly left: number;
  readonly top: number;
  readonly right: number;
  readonly bottom: number;
  readonly lowLift: number;
  readonly highLift: number;
  /** The highest layer it covers: it draws over bodies up to this one. */
  readonly hidesThrough: number;
  /** A ground outline where a body's feet clear it: a ground ramp's own area (#3000). */
  readonly exempt: readonly Vec2[] | null;
  /** The tunnel it is the ground over, by its index: who stands in it sees through it (#3234). */
  readonly tunnel: number | null;
}

function occluder(
  outline: readonly Vec2[],
  lowLift: number,
  highLift: number,
  hidesThrough: number,
  exempt: readonly Vec2[] | null,
): Occluder {
  const xs = outline.map((p) => p.x);
  const ys = outline.map((p) => p.y);
  return {
    outline,
    left: Math.min(...xs),
    right: Math.max(...xs),
    top: Math.min(...ys) - highLift,
    bottom: Math.max(...ys) - lowLift,
    lowLift,
    highLift,
    hidesThrough,
    exempt,
    tunnel: null,
  };
}

/**
 * Something standing on the floor of `layer` as it hides a body behind
 * it (#4385): `outline` on that floor, swept from `lowLift` to `highLift`.
 * Feet inside `exempt` stand on it, and what you stand on cannot hide you (#5218).
 */
export function standingOccluder(
  outline: readonly Vec2[],
  lowLift: number,
  highLift: number,
  layer: number,
  exempt: readonly Vec2[] | null = null,
): Occluder {
  return occluder(outline, lowLift, highLift, layer, exempt);
}

/** `wall` as it hides a body: a support of the deck it holds up draws with it (#3251). */
function wallOccluder(
  wall: RenderableWall,
  walls: readonly RenderableWall[],
  structure: MapStructure,
): Occluder {
  const base = liftOf(structure, wall.layer);
  const held = deckHeldBy(wall, structure);
  return held === undefined
    ? occluder(shapeOutline(wall), base, base + WALL_HEIGHT, wall.layer, null)
    : occluder(
        shapeOutline(wall),
        base,
        deckSideLow(held, walls, structure.ground),
        held.layer - 1,
        null,
      );
}

/**
 * Each deck's drawing, by the structure and the walls standing (#3476): both
 * are kept while nothing falls or opens, so the hover hit-test, run every
 * frame, builds a drawing once.
 */
const deckDrawings = new WeakMap<
  MapStructure,
  WeakMap<readonly RenderableWall[], Map<MapDeck, readonly Occluder[]>>
>();

/**
 * Where `deck` is drawn (#3476): its own sweep and the walls that hold it
 * up. A click on any of it names the deck, and each hides a body as it
 * draws, so the two never disagree.
 */
export function deckDrawing(
  deck: MapDeck,
  walls: readonly RenderableWall[],
  structure: MapStructure,
): readonly Occluder[] {
  let byWalls = deckDrawings.get(structure);
  if (byWalls === undefined) {
    byWalls = new WeakMap();
    deckDrawings.set(structure, byWalls);
  }
  let byDeck = byWalls.get(walls);
  if (byDeck === undefined) {
    byDeck = new Map();
    byWalls.set(walls, byDeck);
  }
  let drawing = byDeck.get(deck);
  if (drawing === undefined) {
    drawing = [
      deckOccluder(deck, walls, structure),
      ...walls
        .filter((wall) => deckHeldBy(wall, structure) === deck)
        .map((wall) => wallOccluder(wall, walls, structure)),
    ];
    byDeck.set(deck, drawing);
  }
  return drawing;
}

/**
 * `deck` as it hides a body (#3251): its footprint swept from the foot of
 * its side, or of its art below it, up to its top and its art above.
 */
function deckOccluder(
  deck: MapDeck,
  walls: readonly RenderableWall[],
  structure: MapStructure,
): Occluder {
  const reach = deckArtReach(deck.look);
  return occluder(
    shapeOutline(deck.footprint),
    reach.below === "base"
      ? liftOf(structure, deck.layer - 1)
      : deckSideLow(deck, walls, structure.ground) - reach.below,
    liftOf(structure, deck.layer) + reach.above,
    deck.layer - 1,
    null,
  );
}

/**
 * The north edge of the strip along `pit`'s south edge that the ground's
 * near lip hides, at `x`: nothing on the pit's floor may reach further
 * south (#3081). A polygon pit's south rim is where its south-most edge
 * crosses `x` (#4703); beyond its ends, its box's bottom.
 */
export function pitLipTop(
  structure: MapStructure,
  pit: MapStructure["pits"][number],
  x: number,
): number {
  const rim = southRimAt(southFacingEdges(pit.footprint), x) ?? boxOf(pit.footprint).bottom;
  return rim + liftOf(structure, structure.ground - 1);
}

/** Where the south-most of `south`, a pit's south rim edges, crosses `x`; `undefined` if none does. */
function southRimAt(south: readonly Segment[], x: number): number | undefined {
  const crossings = south.flatMap(({ from, to }) => {
    const [left, right] = from.x < to.x ? [from, to] : [to, from];
    return x < left.x || x > right.x
      ? []
      : [left.y + ((right.y - left.y) * (x - left.x)) / (right.x - left.x)];
  });
  return crossings.length === 0 ? undefined : Math.max(...crossings);
}

/** What can hide a body on this map, of one layer or many (#4824). */
export function occludersOf(
  walls: readonly RenderableWall[],
  structure: MapStructure,
): readonly Occluder[] {
  const { ground } = structure;
  const sunk = liftOf(structure, ground - 1);
  return [
    // A wall that holds a deck up draws with that deck's supports, over
    // everyone under the deck, whichever layer its foot is on (#3251).
    ...walls.map((wall) => wallOccluder(wall, walls, structure)),
    ...structure.decks.map((deck) => deckOccluder(deck, walls, structure)),
    // A torch or a hearth draws over whoever is on a layer below its own (#3251).
    ...(structure.lighting?.lights ?? []).flatMap((light) => {
      const key = lightMarkKey(light.id);
      if (key === undefined || light.layer === 0) {
        return [];
      }
      const box = LIGHT_MARK_BOX[key];
      const { x, y } = light.position;
      const lift = liftOf(structure, light.layer);
      return [
        occluder(
          boxOutline(x + box.left, y + box.top, x + box.right, y + box.bottom),
          lift,
          lift,
          light.layer - 1,
          null,
        ),
      ];
    }),
    // A raised ramp covers the ground under it as a deck does (#2975); its
    // slope is drawn already lifted, so it hides at no further lift. A ramp
    // up from the ground covers the ground behind it, but not a body on it
    // (#3000): on its upper half that body is on the layer above already.
    // A raised one draws over its own foot's layer too (#3178); a body on
    // it draws on the layer above, so it needs no such exemption.
    // A lift (#3079) is a shaft, its platform drawn as it moves: it hides nothing.
    ...structure.transitions.flatMap((ramp) => {
      if (ramp.from < ground || ramp.lift !== null) {
        return [];
      }
      // Its side face, where it has one, draws with it and hides as it does (#3251).
      const { slope, side } = rampDrawing(structure, ramp);
      return (side.length === 0 ? [slope] : [slope, side]).map((outline) =>
        ramp.from === ground
          ? occluder(outline, 0, 0, ground, shapeOutline(ramp.area))
          : occluder(outline, 0, 0, ramp.from, null),
      );
    }),
    // The ground over a tunnel covers it, from its sunk floor up (#2973),
    // but for the holes its stairs go down by (#3329).
    ...structure.tunnels.flatMap((tunnel, at) =>
      tunnelCover(structure, tunnel).map((piece) => ({
        ...occluder(piece, 0, 0, ground - 1, null),
        tunnel: at,
      })),
    ),
    // A road on the ground is an image of its own: it covers whoever is in
    // a tunnel under it even with the ground over that tunnel cut away (#3234).
    ...structure.tunnels.flatMap((tunnel) => {
      const footprint = boxOf(tunnel.footprint);
      const cover = { ...footprint, bottom: footprint.bottom - sunk };
      return (structure.paving ?? []).flatMap((paving) => {
        const over =
          paving.layer === ground ? clipToBoxOutline(shapeOutline(paving.area), cover) : [];
        return over.length < 3 ? [] : [occluder(over, 0, 0, ground - 1, null)];
      });
    }),
    // A pit draws a step down: the strip along its south edge then falls
    // behind the ground's near lip (#2973).
    ...structure.pits.flatMap((pit) => {
      if (pit.footprint.kind === "polygon") {
        // Each south rim edge hides the strip a step north of it (#4703).
        return southFacingEdges(pit.footprint).map((edge) =>
          occluder(sweptDown(edge, sunk), sunk, sunk, ground - 1, null),
        );
      }
      const box = boxOf(pit.footprint);
      const strip = boxOutline(
        box.left,
        Math.max(box.top, box.bottom + sunk),
        box.right,
        box.bottom,
      );
      return [occluder(strip, sunk, sunk, ground - 1, null)];
    }),
  ];
}

/** The tunnels, by index, a body on `layer` at `position` stands in: none from a pit's floor alone. */
export function tunnelsHolding(
  structure: MapStructure,
  position: Vec2,
  layer: number,
): ReadonlySet<number> {
  const inside = new Set<number>();
  if (layer === structure.ground - 1) {
    structure.tunnels.forEach(({ footprint }, at) => {
      if (pointInPolygon(position, shapeOutline(footprint))) {
        inside.add(at);
      }
    });
  }
  return inside;
}

/**
 * `occluders` as a viewer in `tunnels` sees them (#3234): the ground over
 * their own tunnel is cut away, so it hides nobody in it. Every other
 * tunnel still hides whoever is in it.
 */
export function seenFrom(
  occluders: readonly Occluder[],
  tunnels: ReadonlySet<number>,
): readonly Occluder[] {
  return tunnels.size === 0
    ? occluders
    : occluders.filter(({ tunnel }) => tunnel === null || !tunnels.has(tunnel));
}

const probe = { x: 0, y: 0 };
const feet = { x: 0, y: 0 };

/** Whether a body's feet at (`x`, `y`) stand where `each` cannot cover them. */
function exempted(each: Occluder, x: number, y: number): boolean {
  if (each.exempt === null) {
    return false;
  }
  feet.x = x;
  feet.y = y;
  return pointInPolygon(feet, each.exempt);
}

function hides(each: Occluder, x: number, y: number): boolean {
  if (x < each.left || x > each.right || y < each.top || y > each.bottom) {
    return false;
  }
  probe.x = x;
  probe.y = y + each.lowLift;
  if (pointInPolygon(probe, each.outline)) {
    return true;
  }
  // Swept from its low lift to its high, the outline covers the point
  // where an edge crosses the probe's path between the two (#3251).
  const low = y + each.lowLift;
  const high = y + each.highLift;
  const { outline } = each;
  for (let k = 0; k < outline.length; k += 1) {
    const a = outline[k];
    const b = outline[(k + 1) % outline.length];
    if (a === undefined || b === undefined || a.x <= x === b.x <= x) {
      continue;
    }
    const crossing = a.y + ((x - a.x) / (b.x - a.x)) * (b.y - a.y);
    if (crossing >= low && crossing <= high) {
      return true;
    }
  }
  return false;
}

function closedPath(points: readonly Vec2[], perEdge: number): Float64Array {
  const path = new Float64Array((points.length * perEdge + 1) * 2);
  points.forEach((from, k) => {
    const to = points[(k + 1) % points.length] ?? from;
    for (let step = 0; step <= perEdge; step += 1) {
      const at = (k * perEdge + step) * 2;
      path[at] = from.x + ((to.x - from.x) * step) / perEdge;
      path[at + 1] = from.y + ((to.y - from.y) * step) / perEdge;
    }
  });
  return path;
}

const RING_SEGMENTS = 48;

/** A body's outline around the origin at radius 1, x and y in turn, closed. */
export const RING_PATH = closedPath(
  Array.from({ length: RING_SEGMENTS }, (_, k) => ({
    x: Math.cos((k * 2 * Math.PI) / RING_SEGMENTS),
    y: Math.sin((k * 2 * Math.PI) / RING_SEGMENTS),
  })),
  1,
);
/** A creature's outline, as `RING_PATH`. */
export const CREATURE_PATH = closedPath(creatureOutline(0, 0, 1), 8);

/**
 * A hidden outline is dashed (#2979), as in `docs/art/2811-occlusion-d1.png`:
 * this long a dash, then this long a gap, in world units, measured along
 * the outline from its start, so the dashes keep to the body as it moves.
 */
export const HIDDEN_DASH = 5;
export const HIDDEN_GAP = 4;
const DASH_PERIOD = HIDDEN_DASH + HIDDEN_GAP;

/** Whether the point `along` an outline from its start is on a dash. */
function onDash(along: number): boolean {
  return along % DASH_PERIOD < HIDDEN_DASH;
}

/**
 * Calls `segment` for each piece of the outline `path`, scaled to `r` at
 * (`x`, `y`), that a structure covers a body on `layer` at and that lies
 * on a dash. A body clear of every structure costs one box test each.
 * Allocates nothing.
 */
export function traceHiddenOutline(
  path: Float64Array,
  x: number,
  y: number,
  r: number,
  layer: number,
  occluders: readonly Occluder[],
  segment: (ax: number, ay: number, bx: number, by: number) => void,
): void {
  for (const each of occluders) {
    if (
      layer > each.hidesThrough ||
      x + r * 1.2 < each.left ||
      x - r * 1.2 > each.right ||
      y + r * 1.2 < each.top ||
      y - r * 1.2 > each.bottom
    ) {
      continue;
    }
    if (exempted(each, x, y)) {
      continue;
    }
    let along = 0;
    for (let i = 0; i + 3 < path.length; i += 2) {
      const ax = x + (path[i] ?? 0) * r;
      const ay = y + (path[i + 1] ?? 0) * r;
      const bx = x + (path[i + 2] ?? 0) * r;
      const by = y + (path[i + 3] ?? 0) * r;
      const length = Math.hypot(bx - ax, by - ay);
      if (onDash(along + length / 2) && hides(each, (ax + bx) / 2, (ay + by) / 2)) {
        segment(ax, ay, bx, by);
      }
      along += length;
    }
  }
}

/** A piece of a polyline, in world space. */
export interface HiddenPiece {
  readonly ax: number;
  readonly ay: number;
  readonly bx: number;
  readonly by: number;
}

/** How long a piece of a polyline is tested as one, in world units. */
const POLYLINE_STEP = 2;

/**
 * Whether a structure covers a body on `layer` at this point: where
 * `traceHiddenOutline` strokes the outline, dashes aside.
 */
export function hiddenAt(
  occluders: readonly Occluder[],
  layer: number,
  x: number,
  y: number,
): boolean {
  return occluders.some(
    (each) => layer <= each.hidesThrough && hides(each, x, y) && !exempted(each, x, y),
  );
}

/**
 * The pieces of the world-space `points` that a structure covers on a body
 * on `layer`, dashed as `traceHiddenOutline`'s: every piece is cut at the
 * dash boundaries, so a long straight shaft dashes too.
 */
export function traceHiddenPolyline(
  points: readonly Vec2[],
  layer: number,
  occluders: readonly Occluder[],
): readonly HiddenPiece[] {
  const pieces: HiddenPiece[] = [];
  let start = 0;
  points.forEach((from, at) => {
    const to = points[at + 1];
    if (to === undefined) {
      return;
    }
    const length = Math.hypot(to.x - from.x, to.y - from.y);
    // Each dash this piece of the line crosses, as distances along it.
    for (let k = Math.floor(start / DASH_PERIOD); k * DASH_PERIOD < start + length; k += 1) {
      const dashTo = Math.min(length, k * DASH_PERIOD + HIDDEN_DASH - start);
      for (let done = Math.max(0, k * DASH_PERIOD - start); done < dashTo; done += POLYLINE_STEP) {
        const next = Math.min(dashTo, done + POLYLINE_STEP);
        const ax = from.x + ((to.x - from.x) * done) / length;
        const ay = from.y + ((to.y - from.y) * done) / length;
        const bx = from.x + ((to.x - from.x) * next) / length;
        const by = from.y + ((to.y - from.y) * next) / length;
        if (hiddenAt(occluders, layer, (ax + bx) / 2, (ay + by) / 2)) {
          pieces.push({ ax, ay, bx, by });
        }
      }
    }
    start += length;
  });
  return pieces;
}
