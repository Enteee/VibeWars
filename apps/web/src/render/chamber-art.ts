import type { Vec2 } from "@vibewars/game-core";

import type { DecorCommand } from "./decor-art.js";
import { reliquary } from "./flag-art.js";
import { SQUASH, ellipse, line, outline, poly, stoneDrum, type Stone } from "./objective-art.js";

/**
 * The tutorial's holy chamber (#4553, docs/art/4517-canyon-chamber-study.md
 * §3, §5): the relic's plinth by the door, the shrine at the back with its
 * gold vessel, the ghostly hero beside it, the relic where it is, and the
 * gold ring under each body the shrine has blessed. Scenery only: the
 * simulation knows none of it. No Phaser here, so it is tested in Node.
 */

/** Where the relic is: on its plinth, on the player's back, or on the shrine. */
export type ChamberRelic = "plinth" | "carried" | "shrine";

/** The chamber's still furniture and its ghost, on the ground of `layer`. */
export interface ChamberProp {
  readonly id: string;
  readonly kind: "chamber";
  /** The ghost's foot: where the scene lights the prop from. */
  readonly position: Vec2;
  readonly layer: number;
  readonly relicAt: Vec2;
  readonly shrineAt: Vec2;
  readonly relic: ChamberRelic;
}

/** The relic on its carrier's back: `position` is the carrier's foot. */
export interface CarriedRelicProp {
  readonly id: string;
  readonly kind: "carried-relic";
  readonly position: Vec2;
  readonly layer: number;
}

/** The Blessing of the shrine's ring (§5) under a body: `position` is its foot. */
export interface BlessingRingProp {
  readonly id: string;
  readonly kind: "blessing-ring";
  readonly position: Vec2;
  readonly layer: number;
}

/** The blessing's gold (§5), and the paler gold of its dashed inner ring. */
export const BLESSING_GOLD = 0xffcc4d;
export const BLESSING_PALE = 0xfff1cc;
/** The ring's width across, world units, and its line's. */
export const BLESSING_RING_WIDTH = 30;
export const BLESSING_RING_LINE = 2.5;
/** One pulse of the ring, seconds, and how far it swells and shrinks. */
export const BLESSING_PULSE_SECONDS = 3;
export const BLESSING_PULSE = 0.1;
/** The inner ring: this of the outer's size, in this many dashes. */
const INNER = 0.72;
const DASHES = 12;
/** Points round one ellipse. */
const ROUND = 32;

/** The ghost's pale green (the ritualist ghost language), its glow, and how it floats. */
export const GHOST_GREEN = 0xbfe8b8;
const GHOST_GLOW = 0x9fdc9a;
const GHOST_ALPHA = 0.55;
const GHOST_HEIGHT = 44;
const GHOST_FLOAT = 3;
const GHOST_FLOAT_SECONDS = 4;

/** The relic's plinth, low; the shrine's, taller, and its vessel. */
const RELIC_PLINTH = { radius: 9, height: 12, shadow: 12 } as const;
const SHRINE_PLINTH = { radius: 13, height: 20, shadow: 17 } as const;
const VESSEL_HALF = 9;
const VESSEL_HEIGHT = 10;
const VESSEL_SHADE = 0xb8862c;
/** The relic on its plinth and on the shrine, at its size; on a back, smaller. */
const RELIC_SCALE = 0.8;
export const CARRIED_RELIC_SCALE = 0.6;

/** Points round an ellipse at `at`, `rx` across, squashed as the ground is. */
function round(at: Vec2, rx: number, from = 0, to = 2 * Math.PI, steps = ROUND): Vec2[] {
  return Array.from({ length: steps + 1 }, (_, k) => {
    const angle = from + ((to - from) * k) / steps;
    return { x: at.x + Math.cos(angle) * rx, y: at.y + Math.sin(angle) * rx * SQUASH };
  });
}

/**
 * The ring under a blessed body at `foot`, at `clock` seconds: a thin
 * gold ellipse and a dashed pale-gold one inside it, swelling and
 * shrinking by `BLESSING_PULSE` once each `BLESSING_PULSE_SECONDS`;
 * `still` (reduced motion) holds it steady.
 */
export function blessingRingCommands(foot: Vec2, clock: number, still: boolean): DecorCommand[] {
  const pulse = still
    ? 1
    : 1 + BLESSING_PULSE * Math.sin((clock / BLESSING_PULSE_SECONDS) * 2 * Math.PI);
  const rx = (BLESSING_RING_WIDTH / 2) * pulse;
  const dash = Math.PI / DASHES;
  return [
    {
      kind: "outline",
      points: round(foot, rx),
      width: BLESSING_RING_LINE,
      colour: BLESSING_GOLD,
      alpha: 1,
    },
    ...Array.from({ length: DASHES }, (_, k): DecorCommand => {
      const [from, to] = round(foot, rx * INNER, 2 * dash * k, 2 * dash * k + dash, 1);
      return line(from ?? foot, to ?? foot, 1.5, BLESSING_PALE, 0.8);
    }),
  ];
}

/** The ghostly hero standing at `foot`: a pale green figure, see-through, floating a little. */
function ghost(foot: Vec2, clock: number, still: boolean): DecorCommand[] {
  const lift = still ? 0 : GHOST_FLOAT * Math.sin((clock / GHOST_FLOAT_SECONDS) * 2 * Math.PI);
  const { x } = foot;
  const base = foot.y - 4 - lift;
  const top = base - GHOST_HEIGHT;
  const robe = [
    { x: x - 6, y: top + 12 },
    { x: x + 6, y: top + 12 },
    { x: x + 10, y: base - 2 },
    { x: x + 5, y: base },
    { x, y: base - 3 },
    { x: x - 5, y: base },
    { x: x - 10, y: base - 2 },
  ];
  return [
    ellipse(foot, 12, 12 * SQUASH, GHOST_GLOW, 0.3, true),
    ellipse({ x, y: (top + base) / 2 }, 14, GHOST_HEIGHT / 2 + 4, GHOST_GLOW, 0.18, true),
    poly(robe, GHOST_GREEN, GHOST_ALPHA, true),
    ellipse({ x, y: top + 6 }, 6, 6, GHOST_GREEN, GHOST_ALPHA + 0.1, true),
    { kind: "outline", points: robe, width: 1, colour: GHOST_GLOW, alpha: 0.7 },
  ];
}

/** The shrine at `at`: a stone drum with a gold vessel on it, glowing once the relic is home. */
function shrine(
  at: Vec2,
  stone: Stone,
  home: boolean,
  clock: number,
  still: boolean,
): DecorCommand[] {
  const { x } = at;
  const foot = at.y - SHRINE_PLINTH.height;
  const vessel = [
    { x: x - VESSEL_HALF, y: foot - VESSEL_HEIGHT },
    { x: x + VESSEL_HALF, y: foot - VESSEL_HEIGHT },
    { x: x + VESSEL_HALF * 0.6, y: foot },
    { x: x - VESSEL_HALF * 0.6, y: foot },
  ];
  const breath = still ? 1 : 0.85 + 0.15 * Math.cos((clock / BLESSING_PULSE_SECONDS) * 2 * Math.PI);
  return [
    ...(home ? [ellipse(at, 26, 26 * SQUASH, BLESSING_GOLD, 0.25 * breath, true)] : []),
    ...stoneDrum(at, SHRINE_PLINTH.radius, SHRINE_PLINTH.height, SHRINE_PLINTH.shadow, stone),
    // Its right half in shade, its left lit.
    poly(vessel, VESSEL_SHADE),
    poly(
      [
        { x: x - VESSEL_HALF, y: foot - VESSEL_HEIGHT },
        { x, y: foot - VESSEL_HEIGHT },
        { x, y: foot },
        { x: x - VESSEL_HALF * 0.6, y: foot },
      ],
      BLESSING_GOLD,
    ),
    outline(vessel),
    ellipse(
      { x, y: foot - VESSEL_HEIGHT },
      VESSEL_HALF,
      VESSEL_HALF * SQUASH,
      BLESSING_PALE,
      home ? breath : 0.6,
      home,
    ),
    ...(home ? reliquary({ x, y: foot - VESSEL_HEIGHT + 2 }, undefined, stone, RELIC_SCALE) : []),
  ];
}

/**
 * The chamber's strokes at `clock` seconds: the relic's plinth (the relic
 * on it until it is taken), the shrine (the relic on it once it is put
 * there), and the ghost. `still` is reduced motion.
 */
export function chamberCommands(
  prop: ChamberProp,
  stone: Stone,
  clock: number,
  still: boolean,
): DecorCommand[] {
  const { relicAt } = prop;
  const plinthTop = { x: relicAt.x, y: relicAt.y - RELIC_PLINTH.height };
  return [
    ...stoneDrum(relicAt, RELIC_PLINTH.radius, RELIC_PLINTH.height, RELIC_PLINTH.shadow, stone),
    ...(prop.relic === "plinth" ? reliquary(plinthTop, undefined, stone, RELIC_SCALE) : []),
    ...shrine(prop.shrineAt, stone, prop.relic === "shrine", clock, still),
    ...ghost(prop.position, clock, still),
  ];
}

/** How far over its carrier's foot the relic rides, at its carried size. */
export const CARRIED_RELIC_LIFT = 30;

/** The relic on the back of the body whose foot is at `foot`. */
export function carriedRelicCommands(foot: Vec2, stone: Stone): DecorCommand[] {
  return reliquary(
    { x: foot.x + 8, y: foot.y - CARRIED_RELIC_LIFT },
    undefined,
    stone,
    CARRIED_RELIC_SCALE,
  );
}
