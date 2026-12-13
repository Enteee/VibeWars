import { CAPTURE_REACH_UNITS, type Vec2 } from "@vibewars/game-core";

import { BODY_EDGE, teamColour } from "./arena-snapshot.js";
import type { DecorCommand } from "./decor-art.js";
import type { RenderableCapturePoint, Team } from "./flag-objects.js";
import { standingOccluder, type Occluder } from "./layer-surfaces.js";
import {
  SHINE,
  UNLIT,
  annulus,
  breathing,
  burstRing,
  clip,
  ARC_BACKING,
  ARC_WIDTH,
  glowDisc,
  progressArc,
  halfRing,
  line,
  outline,
  poly,
  shapeMark,
  stoneDrum,
  type Stone,
} from "./objective-art.js";

/**
 * A Capture Points shrine (#4385, docs/art/4385-shrine.md): a lit stone
 * drum carrying a crystal vessel, 1.4 body heights tall, that fills with
 * its capturer's colour, glows in its owner's, and wears stripes of the
 * teams that contest it; round it, on the ground, the ring where presence
 * counts. Phaser-free, as decor is: the scene paints the commands.
 */

/** How far the shrine reaches from its centre: inside 0.35 × `CAPTURE_REACH_UNITS`. */
export const SHRINE_FOOTPRINT = 18;
/** The plinth's height, 0.5 body heights, and the vessel's on it, 0.9. */
export const PLINTH_HEIGHT = 23;
export const VESSEL_HEIGHT = 41;

export const PLINTH_RADIUS = 16;
/** The vessel's outline from its foot on the plinth, x right and y up: a faceted bowl. */
const VESSEL: readonly Vec2[] = [
  { x: -4, y: 0 },
  { x: 4, y: 0 },
  { x: 10, y: 12 },
  { x: 12, y: 28 },
  { x: 11, y: VESSEL_HEIGHT },
  { x: -11, y: VESSEL_HEIGHT },
  { x: -12, y: 28 },
  { x: -10, y: 12 },
];
const RIM_RX = 11;
const RIM_RY = 4;
const NEUTRAL_RING = 0x8a96a8;
const NEUTRAL_RING_ALPHA = 0.35;
const WATERLINE = SHINE;
const COLUMN_WIDTH = 4;
const COLUMN_HEIGHT = 110;
const COLUMN_ALPHA = 0.35;
/** The owned glow, just inside the presence ring: its disc and its edge. */
const GLOW_INSET = 4;
/** How wide one stripe of a contest is, along the ring and across the rim. */
const STRIPE = 6;
/** How far the stripes travel round the ring in a second, while motion is on. */
const STRIPE_SPEED = 12;

/** A shrine's strokes: on the ground, under bodies; and standing, in their y-sort. */
export interface ShrineArt {
  readonly ground: readonly DecorCommand[];
  readonly shrine: readonly DecorCommand[];
}

/**
 * `point`'s shrine at `clock` seconds: `still` (reduced motion) draws the
 * state frames alone, no breath, burst or travelling stripes. `burstAge`
 * is how long ago its owner last changed, `undefined` for long enough.
 */
export function shrineArt(
  point: RenderableCapturePoint,
  palette: Stone,
  clock: number,
  still: boolean,
  burstAge: number | undefined,
): ShrineArt {
  return {
    ground: shrineGround(point, clock, still, burstAge),
    shrine: [...shrinePlinth(point.position, palette), ...shrineVessel(point, clock, still)],
  };
}

/** The stone drum, its top lit, its right face in shade, outlined: the same in every state. */
export function shrinePlinth(at: Vec2, palette: Stone): DecorCommand[] {
  return stoneDrum(at, PLINTH_RADIUS, PLINTH_HEIGHT, SHRINE_FOOTPRINT, palette);
}

/** The vessel on the plinth: its fill, rim, light column, the team shapes and a contest's ✕. */
export function shrineVessel(
  point: RenderableCapturePoint,
  clock: number,
  still: boolean,
): DecorCommand[] {
  const { x, y } = point.position;
  const foot = y - PLINTH_HEIGHT;
  const rimY = foot - VESSEL_HEIGHT;
  const vessel = VESSEL.map((p) => ({ x: x + p.x, y: foot - p.y }));
  const commands: DecorCommand[] = [poly(vessel, UNLIT)];
  const filling = point.capture;
  const owned = filling === undefined ? point.owner : undefined;
  const breath = still || owned === undefined ? 1 : breathing(clock, 0.15);
  if (filling !== undefined) {
    // Fills from the bottom; a drain empties it from the top, the same way.
    const level = foot - VESSEL_HEIGHT * filling.fraction;
    const water = clip(vessel, 0, -1, -level);
    commands.push(poly(water, teamColour(filling.team), 0.9, true));
    const line = clip(clip(vessel, 0, -1, -(level - 1)), 0, 1, level + 1);
    commands.push(poly(line, WATERLINE, 0.8, true));
  } else if (owned !== undefined) {
    commands.push(poly(vessel, teamColour(owned), 0.85 * breath, true));
    // The specular streak down its lit, north-west facet.
    commands.push(
      poly(
        [
          { x: x - 8, y: foot - 14 },
          { x: x - 6, y: foot - 14 },
          { x: x - 7, y: rimY + 4 },
          { x: x - 9, y: rimY + 4 },
        ],
        WATERLINE,
        0.6,
        true,
      ),
    );
  }
  commands.push(outline(vessel));
  const rim = halfRing({ x, y: rimY }, RIM_RX, RIM_RY, 0, 2 * Math.PI);
  if (point.contested.length >= 2) {
    commands.push(...stripes(rim, point.contested, still ? 0 : clock));
  } else {
    const glow = owned ?? filling?.team;
    commands.push(
      poly(rim, glow === undefined ? UNLIT : teamColour(glow), glow === undefined ? 1 : 0.9, true),
    );
  }
  commands.push(outline(rim));
  const lit = filling?.team ?? point.owner;
  if (lit !== undefined && (filling !== undefined || owned !== undefined)) {
    const flicker = still ? 1 : breathing(clock, 0.2);
    commands.push(
      poly(
        [
          { x: x - COLUMN_WIDTH / 2, y: rimY },
          { x: x + COLUMN_WIDTH / 2, y: rimY },
          { x: x + COLUMN_WIDTH / 2, y: rimY - COLUMN_HEIGHT },
          { x: x - COLUMN_WIDTH / 2, y: rimY - COLUMN_HEIGHT },
        ],
        teamColour(lit),
        COLUMN_ALPHA * flicker,
        true,
      ),
    );
  }
  if (point.owner !== undefined) {
    commands.push(...shapeMark(point.owner, { x, y: y - PLINTH_HEIGHT / 2 + 2 }));
  }
  if (filling !== undefined && point.contested.length < 2) {
    commands.push(...shapeMark(filling.team, { x, y: rimY - 12 }));
  }
  if (point.contested.length >= 2) {
    commands.push(...crossedSwords({ x, y: rimY - 10 }));
  }
  return commands;
}

/**
 * The ground under a shrine: the ring where presence counts, faint stone
 * when nobody's; a capture's arc round it, clockwise from the top; an
 * owner's glow inside it; a contest's stripes; a fresh capture's burst.
 */
export function shrineGround(
  point: RenderableCapturePoint,
  clock: number,
  still: boolean,
  burstAge: number | undefined,
): DecorCommand[] {
  const at = point.position;
  const reach = CAPTURE_REACH_UNITS;
  const commands: DecorCommand[] = [];
  const owned = point.capture === undefined ? point.owner : undefined;
  if (owned !== undefined) {
    commands.push(...glowDisc(at, reach - GLOW_INSET, owned, clock, still));
  }
  commands.push(...annulus(at, reach - 1, reach + 1, 0, 1, NEUTRAL_RING, NEUTRAL_RING_ALPHA));
  if (point.contested.length >= 2) {
    commands.push(
      ...annulus(
        at,
        reach + 2 - ARC_BACKING / 2,
        reach + 2 + ARC_BACKING / 2,
        0,
        1,
        BODY_EDGE,
        0.6,
      ),
    );
    commands.push(...stripedRing(at, reach + 2, point.contested, still ? 0 : clock));
  } else if (point.capture !== undefined) {
    commands.push(...progressArc(at, reach + 2, point.capture.fraction, point.capture.team));
  }
  if (point.owner !== undefined) {
    commands.push(...burstRing(at, SHRINE_FOOTPRINT, reach, point.owner, burstAge, still));
  }
  return commands;
}

/** A contest's ✕ over the vessel: two white blades over dark ones. */
function crossedSwords(at: Vec2): DecorCommand[] {
  const r = 5;
  const blades: [Vec2, Vec2][] = [
    [
      { x: at.x - r, y: at.y - r },
      { x: at.x + r, y: at.y + r },
    ],
    [
      { x: at.x + r, y: at.y - r },
      { x: at.x - r, y: at.y + r },
    ],
  ];
  return [
    ...blades.map(([from, to]): DecorCommand => line(from, to, 4, BODY_EDGE)),
    ...blades.map(([from, to]): DecorCommand => line(from, to, 2, WATERLINE)),
  ];
}

/** The rim cut into diagonal stripes, cycling the contesting teams' colours. */
function stripes(rim: readonly Vec2[], teams: readonly Team[], clock: number): DecorCommand[] {
  const xs = rim.map((p) => p.x + p.y);
  const low = Math.min(...xs);
  const high = Math.max(...xs);
  const shift = ((clock * STRIPE_SPEED) % (STRIPE * teams.length)) - STRIPE * teams.length;
  const commands: DecorCommand[] = [];
  for (let k = 0, from = low + shift; from < high; k += 1, from += STRIPE) {
    const team = teams[k % teams.length];
    // Between the diagonals x + y = from and x + y = from + STRIPE.
    const band = clip(clip(rim, -1, -1, -from), 1, 1, from + STRIPE);
    if (team !== undefined && band.length >= 3) {
      commands.push(poly(band, teamColour(team), 1, true));
    }
  }
  return commands;
}

/** A ring of stripes round `at`, cycling the contesting teams' colours, travelling while not still. */
function stripedRing(
  at: Vec2,
  radius: number,
  teams: readonly Team[],
  clock: number,
): DecorCommand[] {
  const circumference = 2 * Math.PI * radius;
  const count = Math.max(
    teams.length,
    Math.round(circumference / STRIPE / teams.length) * teams.length,
  );
  const shift = ((clock * STRIPE_SPEED) / circumference) % (1 / count);
  const commands: DecorCommand[] = [];
  for (let k = 0; k < count; k += 1) {
    const team = teams[k % teams.length];
    if (team === undefined) {
      continue;
    }
    const from = k / count + shift;
    commands.push(
      ...annulus(
        at,
        radius - ARC_WIDTH / 2,
        radius + ARC_WIDTH / 2,
        from,
        from + 1 / count,
        teamColour(team),
        1,
      ),
    );
  }
  return commands;
}

/**
 * What of a shrine hides a body behind it (#4323, #4385): the back half
 * of its plinth, from its floor up, and its vessel above that. A body in
 * front of the shrine's middle is drawn over it whole, so nothing covers it.
 * Feet on the plinth's footprint stand on the shrine, so neither covers them
 * (#5218): the Priest on its own shrine is drawn, not washed in team colour.
 */
export function shrineOccluders(at: Vec2, layer: number, lift: number): Occluder[] {
  const back = halfRing(at, PLINTH_RADIUS, PLINTH_RADIUS, Math.PI, 2 * Math.PI);
  const vessel = halfRing(at, RIM_RX, RIM_RX, 0, 2 * Math.PI);
  const footprint = halfRing(at, PLINTH_RADIUS, PLINTH_RADIUS, 0, 2 * Math.PI);
  return [
    standingOccluder(back, lift, lift + PLINTH_HEIGHT, layer, footprint),
    standingOccluder(
      vessel,
      lift + PLINTH_HEIGHT,
      lift + PLINTH_HEIGHT + VESSEL_HEIGHT,
      layer,
      footprint,
    ),
  ];
}
