import { CAPTURE_REACH_UNITS, type Vec2 } from "@vibewars/game-core";

import type { DecorColours } from "./arena-palette.js";
import { BODY_EDGE, teamColour } from "./arena-snapshot.js";
import type { DecorCommand } from "./decor-art.js";
import type { RenderableCapturePoint, Team } from "./flag-objects.js";
import { standingOccluder, type Occluder } from "./layer-surfaces.js";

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
/** One breath of an owned shrine, in seconds. */
export const SHRINE_BREATH_SECONDS = 2;
/** How long the burst of a capture takes to reach the presence ring, in seconds. */
export const SHRINE_BURST_SECONDS = 0.6;

/** The shape a team wears wherever it is shown (#4385): yours ●, the foe ▲, the third ◆ (#2755). */
export type TeamShape = "circle" | "triangle" | "diamond";

const PLINTH_RADIUS = 16;
const PLINTH_SQUASH = 0.45;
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
const UNLIT = 0x2a2e34;
const NEUTRAL_RING = 0x8a96a8;
const NEUTRAL_RING_ALPHA = 0.35;
const SHADOW_ALPHA = 0.28;
const WATERLINE = 0xffffff;
const COLUMN_WIDTH = 4;
const COLUMN_HEIGHT = 110;
const COLUMN_ALPHA = 0.35;
const ARC_WIDTH = 5;
const ARC_BACKING = 7;
const ARC_DIM = 0.25;
/** The owned glow, just inside the presence ring: its disc and its edge. */
const GLOW_INSET = 4;
const GLOW_DISC = 0.22;
const GLOW_EDGE = 0.6;
const SHAPE_SIZE = 11;
/** How wide one stripe of a contest is, along the ring and across the rim. */
const STRIPE = 6;
/** How far the stripes travel round the ring in a second, while motion is on. */
const STRIPE_SPEED = 12;
const ARC_STEPS = 48;

/** `team`'s shape (#4385): the same mark everywhere a team is shown. */
export function teamShape(team: Team): TeamShape {
  switch (team) {
    case "self":
    case "ally":
      return "circle";
    case "enemy":
      return "triangle";
    case "third":
      return "diamond";
  }
}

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
  palette: Pick<DecorColours, "rock" | "rockLit" | "rockShade">,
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
export function shrinePlinth(
  at: Vec2,
  palette: Pick<DecorColours, "rock" | "rockLit" | "rockShade">,
): DecorCommand[] {
  const { x, y } = at;
  const top = y - PLINTH_HEIGHT;
  const front = halfRing({ x, y }, PLINTH_RADIUS, PLINTH_RADIUS * PLINTH_SQUASH, 0, Math.PI);
  // The south point goes in both halves, so no seam opens between them.
  const left = front.filter((point) => point.x <= x + 0.01);
  const right = front.filter((point) => point.x >= x - 0.01);
  const body = [{ x: x + PLINTH_RADIUS, y: top }, ...front, { x: x - PLINTH_RADIUS, y: top }];
  return [
    ellipse({ x, y }, SHADOW_FOOT, SHADOW_FOOT * PLINTH_SQUASH, 0x000000, SHADOW_ALPHA),
    poly([{ x, y: top }, { x: x + PLINTH_RADIUS, y: top }, ...right], palette.rockShade),
    poly([...left, { x: x - PLINTH_RADIUS, y: top }, { x, y: top }], palette.rock),
    outline(body),
    ellipse({ x, y: top }, PLINTH_RADIUS, PLINTH_RADIUS * PLINTH_SQUASH, palette.rockLit),
    outline(halfRing({ x, y: top }, PLINTH_RADIUS, PLINTH_RADIUS * PLINTH_SQUASH, 0, 2 * Math.PI)),
  ];
}

/** The contact shadow reaches the footprint's edge. */
const SHADOW_FOOT = SHRINE_FOOTPRINT;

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
    const breath = still ? 1 : breathing(clock, 0.1);
    const colour = teamColour(owned);
    commands.push(
      ellipse(at, reach - GLOW_INSET, reach - GLOW_INSET, colour, GLOW_DISC * breath, true),
    );
    commands.push(
      ...annulus(at, reach - GLOW_INSET - 2, reach - GLOW_INSET, 0, 1, colour, GLOW_EDGE),
    );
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
    const colour = teamColour(point.capture.team);
    const inner = reach + 2 - ARC_WIDTH / 2;
    const outer = reach + 2 + ARC_WIDTH / 2;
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
    commands.push(...annulus(at, inner, outer, point.capture.fraction, 1, colour, ARC_DIM));
    commands.push(...annulus(at, inner, outer, 0, point.capture.fraction, colour, 1));
  }
  if (
    !still &&
    point.owner !== undefined &&
    burstAge !== undefined &&
    burstAge < SHRINE_BURST_SECONDS
  ) {
    const t = burstAge / SHRINE_BURST_SECONDS;
    const r = SHRINE_FOOTPRINT + (reach - SHRINE_FOOTPRINT) * t;
    commands.push(...annulus(at, r - 2, r + 2, 0, 1, teamColour(point.owner), 1 - t));
  }
  return commands;
}

/** `team`'s shape at `at`, `SHAPE_SIZE` across, in its colour with a dark outline. */
export function shapeMark(team: Team, at: Vec2): DecorCommand[] {
  const r = SHAPE_SIZE / 2;
  const points = shapePoints(teamShape(team), at, r);
  return [poly(points, teamColour(team), 1, true), outline(points)];
}

function shapePoints(shape: TeamShape, at: Vec2, r: number): Vec2[] {
  switch (shape) {
    case "circle":
      return halfRing(at, r, r, 0, 2 * Math.PI);
    case "triangle":
      return [
        { x: at.x, y: at.y - r },
        { x: at.x + r, y: at.y + r * 0.8 },
        { x: at.x - r, y: at.y + r * 0.8 },
      ];
    case "diamond":
      return [
        { x: at.x, y: at.y - r },
        { x: at.x + r, y: at.y },
        { x: at.x, y: at.y + r },
        { x: at.x - r, y: at.y },
      ];
  }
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

/** Between `1 - 2·depth` and 1: a slow breath, once per `SHRINE_BREATH_SECONDS`. */
function breathing(clock: number, depth: number): number {
  return 1 - depth + depth * Math.cos((clock / SHRINE_BREATH_SECONDS) * 2 * Math.PI);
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
 * The ring round `at` between `inner` and `outer`, from `from` to `to` of
 * the way round, clockwise from the top, as quads a few degrees each.
 */
function annulus(
  at: Vec2,
  inner: number,
  outer: number,
  from: number,
  to: number,
  colour: number,
  alpha: number,
): DecorCommand[] {
  if (to <= from) {
    return [];
  }
  const steps = Math.max(1, Math.ceil((to - from) * ARC_STEPS));
  const angle = (share: number): number => -Math.PI / 2 + share * 2 * Math.PI;
  const commands: DecorCommand[] = [];
  for (let k = 0; k < steps; k += 1) {
    const a = angle(from + ((to - from) * k) / steps);
    const b = angle(from + ((to - from) * (k + 1)) / steps);
    commands.push(
      poly(
        [
          { x: at.x + Math.cos(a) * inner, y: at.y + Math.sin(a) * inner },
          { x: at.x + Math.cos(a) * outer, y: at.y + Math.sin(a) * outer },
          { x: at.x + Math.cos(b) * outer, y: at.y + Math.sin(b) * outer },
          { x: at.x + Math.cos(b) * inner, y: at.y + Math.sin(b) * inner },
        ],
        colour,
        alpha,
        true,
      ),
    );
  }
  return commands;
}

/** The points of an ellipse's edge from angle `from` to `to`, radians clockwise from east. */
function halfRing(at: Vec2, rx: number, ry: number, from: number, to: number): Vec2[] {
  const count = Math.max(4, Math.round(((to - from) / (2 * Math.PI)) * 24));
  const whole = to - from >= 2 * Math.PI;
  return Array.from({ length: whole ? count : count + 1 }, (_, k) => {
    const angle = from + ((to - from) * k) / count;
    return { x: at.x + Math.cos(angle) * rx, y: at.y + Math.sin(angle) * ry };
  });
}

/** The part of convex `points` where `nx·x + ny·y ≤ c` (Sutherland–Hodgman, one edge). */
function clip(points: readonly Vec2[], nx: number, ny: number, c: number): Vec2[] {
  const inside = (p: Vec2): boolean => nx * p.x + ny * p.y <= c;
  const out: Vec2[] = [];
  points.forEach((a, k) => {
    const b = points[(k + 1) % points.length];
    if (b === undefined) {
      return;
    }
    if (inside(a)) {
      out.push(a);
    }
    if (inside(a) !== inside(b)) {
      const da = nx * a.x + ny * a.y - c;
      const db = nx * b.x + ny * b.y - c;
      const t = da / (da - db);
      out.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
    }
  });
  return out;
}

function poly(points: readonly Vec2[], colour: number, alpha = 1, glow = false): DecorCommand {
  return { kind: "poly", points, colour, alpha, glow };
}

function ellipse(
  at: Vec2,
  rx: number,
  ry: number,
  colour: number,
  alpha = 1,
  glow = false,
): DecorCommand {
  return { kind: "ellipse", at, rx, ry, colour, alpha, glow };
}

function outline(points: readonly Vec2[]): DecorCommand {
  return { kind: "outline", points, width: 1, colour: BODY_EDGE, alpha: 1 };
}

function line(from: Vec2, to: Vec2, width: number, colour: number): DecorCommand {
  return { kind: "line", from, to, width, colour, alpha: 1 };
}

/**
 * What of a shrine hides a body behind it (#4323, #4385): the back half
 * of its plinth, from its floor up, and its vessel above that. A body in
 * front of the shrine's middle is drawn over it whole, so nothing covers it.
 */
export function shrineOccluders(at: Vec2, layer: number, lift: number): Occluder[] {
  const back = halfRing(at, PLINTH_RADIUS, PLINTH_RADIUS, Math.PI, 2 * Math.PI);
  const vessel = halfRing(at, RIM_RX, RIM_RX, 0, 2 * Math.PI);
  return [
    standingOccluder(back, lift, lift + PLINTH_HEIGHT, layer),
    standingOccluder(vessel, lift + PLINTH_HEIGHT, lift + PLINTH_HEIGHT + VESSEL_HEIGHT, layer),
  ];
}
