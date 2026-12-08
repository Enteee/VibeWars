import type { Vec2 } from "@vibewars/game-core";

import { VIEW_SQUASH } from "./camera.js";
import type { DecorCommand } from "./decor-art.js";
import { reliquary } from "./flag-art.js";
import { ellipse, line, outline, poly, stoneDrum, type Stone } from "./objective-art.js";

/**
 * The tutorial's holy hall (#4553, #4586, docs/art/4579-canyon-hall-study.md
 * §3): the shrine at the far end with its gold vessel, the relic in it
 * once it rests there, and the gold ring under each body the shrine has
 * blessed. The relic is a match's relic (#4631), drawn as any is until it
 * rests here; the ghostly hero is a body in the match (#4586), drawn as
 * any creature is. No Phaser here, so it is tested in Node.
 */

/** The hall's shrine, on the ground of `layer`. */
export interface ChamberProp {
  readonly id: string;
  readonly kind: "chamber";
  /** The shrine's foot: where the scene lights the prop from. */
  readonly position: Vec2;
  readonly layer: number;
  /** The relic rests on the shrine (#4631). */
  readonly home: boolean;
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

/** The shrine's plinth, and its vessel. */
const SHRINE_PLINTH = { radius: 13, height: 20, shadow: 17 } as const;
const VESSEL_HALF = 9;
const VESSEL_HEIGHT = 14;
const VESSEL_SHADE = 0xb8862c;
/** The relic on the shrine, at its size. */
const RELIC_SCALE = 0.8;

/** Points round an ellipse at `at`, `rx` across, squashed as the ground is. */
function round(at: Vec2, rx: number, from = 0, to = 2 * Math.PI, steps = ROUND): Vec2[] {
  return Array.from({ length: steps + 1 }, (_, k) => {
    const angle = from + ((to - from) * k) / steps;
    return { x: at.x + Math.cos(angle) * rx, y: at.y + Math.sin(angle) * rx * VIEW_SQUASH };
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
    ...(home ? [ellipse(at, 26, 26 * VIEW_SQUASH, BLESSING_GOLD, 0.25 * breath, true)] : []),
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
      VESSEL_HALF * VIEW_SQUASH,
      BLESSING_PALE,
      home ? breath : 0.6,
      home,
    ),
    ...(home ? reliquary({ x, y: foot - VESSEL_HEIGHT + 2 }, undefined, stone, RELIC_SCALE) : []),
  ];
}

/**
 * The hall's strokes at `clock` seconds: the shrine, the relic on it
 * once it rests there. `still` is reduced motion.
 */
export function chamberCommands(
  prop: ChamberProp,
  stone: Stone,
  clock: number,
  still: boolean,
): DecorCommand[] {
  return shrine(prop.position, stone, prop.home, clock, still);
}
