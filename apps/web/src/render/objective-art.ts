import type { Vec2 } from "@vibewars/game-core";

import type { DecorColours } from "./arena-palette.js";
import { BODY_EDGE, teamColour } from "./arena-snapshot.js";
import type { DecorCommand } from "./decor-art.js";
import type { Team } from "./flag-objects.js";

/**
 * The language every objective speaks (#4385, #4387, docs/art/4385-shrine.md):
 * a team's shape, the owned glow, the slow breath and the burst of a
 * change, and the lit stone drum each one stands on. Phaser-free, as
 * decor is: the scene paints the commands.
 */

/** One breath of an owned objective, in seconds. */
export const OBJECTIVE_BREATH_SECONDS = 2;
/** How long the burst of a change takes to reach its ring, in seconds. */
export const OBJECTIVE_BURST_SECONDS = 0.6;

/** The shape a team wears wherever it is shown (#4385): yours ●, the foe ▲, the third ◆ (#2755). */
export type TeamShape = "circle" | "triangle" | "diamond";

/** The stone the objectives are built of: the biome's, lit on top and shaded on the right. */
export type Stone = Pick<DecorColours, "rock" | "rockLit" | "rockShade">;

/** An unlit socket, vessel or gem. */
export const UNLIT = 0x2a2e34;
/** A specular streak, and the line on a fill. */
export const SHINE = 0xffffff;
/** How much a drum's ellipse is squashed: the arena's look-down. */
export const SQUASH = 0.45;
/** The owned glow: its disc and its edge. */
export const GLOW_DISC = 0.22;
export const GLOW_EDGE = 0.6;
/** A progress arc's width, and its dark backing's. */
export const ARC_WIDTH = 5;
export const ARC_BACKING = 7;
const ARC_DIM = 0.25;
const SHADOW_ALPHA = 0.28;
const SHAPE_SIZE = 11;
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

/** `team`'s shape at `at`, `size` across, in its colour with a dark outline. */
export function shapeMark(team: Team, at: Vec2, size = SHAPE_SIZE): DecorCommand[] {
  const points = shapePoints(teamShape(team), at, size / 2);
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

/** Between `1 - 2·depth` and 1: a slow breath, once per `OBJECTIVE_BREATH_SECONDS`. */
export function breathing(clock: number, depth: number): number {
  return 1 - depth + depth * Math.cos((clock / OBJECTIVE_BREATH_SECONDS) * 2 * Math.PI);
}

/**
 * A stone drum `radius` wide and `height` tall standing at `at`, its top
 * lit, its right face in shade, outlined, on its contact shadow `shadow`
 * wide: what every objective stands on.
 */
export function stoneDrum(
  at: Vec2,
  radius: number,
  height: number,
  shadow: number,
  stone: Stone,
): DecorCommand[] {
  const { x, y } = at;
  const top = y - height;
  const front = halfRing({ x, y }, radius, radius * SQUASH, 0, Math.PI);
  // The south point goes in both halves, so no seam opens between them.
  const left = front.filter((point) => point.x <= x + 0.01);
  const right = front.filter((point) => point.x >= x - 0.01);
  const body = [{ x: x + radius, y: top }, ...front, { x: x - radius, y: top }];
  return [
    ellipse({ x, y }, shadow, shadow * SQUASH, 0x000000, SHADOW_ALPHA),
    poly([{ x, y: top }, { x: x + radius, y: top }, ...right], stone.rockShade),
    poly([...left, { x: x - radius, y: top }, { x, y: top }], stone.rock),
    outline(body),
    ellipse({ x, y: top }, radius, radius * SQUASH, stone.rockLit),
    outline(halfRing({ x, y: top }, radius, radius * SQUASH, 0, 2 * Math.PI)),
  ];
}

/** An owned glow on the ground round `at`, `radius` wide: a breathing disc and its edge. */
export function glowDisc(
  at: Vec2,
  radius: number,
  team: Team,
  clock: number,
  still: boolean,
): DecorCommand[] {
  const breath = still ? 1 : breathing(clock, 0.1);
  const colour = teamColour(team);
  return [
    ellipse(at, radius, radius, colour, GLOW_DISC * breath, true),
    ...annulus(at, radius - 2, radius, 0, 1, colour, GLOW_EDGE),
  ];
}

/**
 * A progress arc (#4385) on a ring `radius` round `at`: a dark backing, the
 * whole ring dim in `team`'s colour, and `fraction` of it, clockwise from
 * the top, full.
 */
export function progressArc(
  at: Vec2,
  radius: number,
  fraction: number,
  team: Team,
): DecorCommand[] {
  const colour = teamColour(team);
  const inner = radius - ARC_WIDTH / 2;
  const outer = radius + ARC_WIDTH / 2;
  return [
    ...annulus(at, radius - ARC_BACKING / 2, radius + ARC_BACKING / 2, 0, 1, BODY_EDGE, 0.6),
    ...annulus(at, inner, outer, fraction, 1, colour, ARC_DIM),
    ...annulus(at, inner, outer, 0, fraction, colour, 1),
  ];
}

/**
 * A change's burst (#4385): a ring in `team`'s colour running out from
 * `from` to `to` and fading, `age` seconds in; nothing once it is over,
 * nor when `still`.
 */
export function burstRing(
  at: Vec2,
  from: number,
  to: number,
  team: Team,
  age: number | undefined,
  still: boolean,
): DecorCommand[] {
  if (still || age === undefined || age < 0 || age >= OBJECTIVE_BURST_SECONDS) {
    return [];
  }
  const t = age / OBJECTIVE_BURST_SECONDS;
  const r = from + (to - from) * t;
  return annulus(at, r - 2, r + 2, 0, 1, teamColour(team), 1 - t);
}

/**
 * The ring round `at` between `inner` and `outer`, from `from` to `to` of
 * the way round, clockwise from the top, as a strip of triangles that
 * share their corners exactly (#4900), so no pixel of it is filled twice.
 * A triangle is drawn as it is, not cut up every frame as a polygon is.
 */
export function annulus(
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
  const arc = (radius: number): Vec2[] =>
    Array.from({ length: steps + 1 }, (_, k) => {
      const a = angle(from + ((to - from) * k) / steps);
      return { x: at.x + Math.cos(a) * radius, y: at.y + Math.sin(a) * radius };
    });
  const outside = arc(outer);
  const inside = arc(inner);
  return Array.from({ length: steps }, (_, k) => {
    const [a, b, c, d] = [outside[k], outside[k + 1], inside[k + 1], inside[k]];
    return a === undefined || b === undefined || c === undefined || d === undefined
      ? []
      : [poly([a, b, c], colour, alpha, true), poly([a, c, d], colour, alpha, true)];
  }).flat();
}

/** The points of an ellipse's edge from angle `from` to `to`, radians clockwise from east. */
export function halfRing(at: Vec2, rx: number, ry: number, from: number, to: number): Vec2[] {
  const count = Math.max(4, Math.round(((to - from) / (2 * Math.PI)) * 24));
  const whole = to - from >= 2 * Math.PI;
  return Array.from({ length: whole ? count : count + 1 }, (_, k) => {
    const angle = from + ((to - from) * k) / count;
    return { x: at.x + Math.cos(angle) * rx, y: at.y + Math.sin(angle) * ry };
  });
}

/** The part of convex `points` where `nx·x + ny·y ≤ c` (Sutherland–Hodgman, one edge). */
export function clip(points: readonly Vec2[], nx: number, ny: number, c: number): Vec2[] {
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

export function poly(
  points: readonly Vec2[],
  colour: number,
  alpha = 1,
  glow = false,
): DecorCommand {
  return { kind: "poly", points, colour, alpha, glow };
}

export function ellipse(
  at: Vec2,
  rx: number,
  ry: number,
  colour: number,
  alpha = 1,
  glow = false,
): DecorCommand {
  return { kind: "ellipse", at, rx, ry, colour, alpha, glow };
}

export function outline(points: readonly Vec2[]): DecorCommand {
  return { kind: "outline", points, width: 1, colour: BODY_EDGE, alpha: 1 };
}

export function line(from: Vec2, to: Vec2, width: number, colour: number, alpha = 1): DecorCommand {
  return { kind: "line", from, to, width, colour, alpha };
}
