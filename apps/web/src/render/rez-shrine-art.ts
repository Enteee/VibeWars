import type { Vec2 } from "@vibewars/game-core";

import { SHRINE_RADIUS, teamColour } from "./arena-snapshot.js";
import type { DecorCommand } from "./decor-art.js";
import type { RenderableShrine } from "./flag-objects.js";
import { standingOccluder, type Occluder } from "./layer-surfaces.js";
import {
  GLOW_DISC,
  GLOW_EDGE,
  SHINE,
  annulus,
  breathing,
  burstRing,
  clip,
  ellipse,
  halfRing,
  outline,
  poly,
  shapeMark,
  stoneDrum,
  type Stone,
} from "./objective-art.js";

/**
 * A team's resurrection shrine (#4387, docs/art/4387-objectives.md): a
 * small stone drum carrying a crystal in its team's colour, its shape on
 * the front, and round it on the ground the tinted circle where the dead
 * rise. A wave of risings bursts once. Phaser-free, as decor is: the
 * scene paints the commands.
 */

/** How far the shrine reaches from its centre: inside 0.45 × `SHRINE_RADIUS`. */
export const REZ_SHRINE_FOOTPRINT = 15;
/** The drum's height, and the crystal's on it. */
export const REZ_DRUM_HEIGHT = 12;
export const CRYSTAL_HEIGHT = 26;

export const REZ_DRUM_RADIUS = 11;
/** The crystal from its foot on the drum, x right and y up: a tall faceted spike. */
const CRYSTAL: readonly Vec2[] = [
  { x: -3, y: 0 },
  { x: 3, y: 0 },
  { x: 6, y: 9 },
  { x: 4, y: 20 },
  { x: 0, y: CRYSTAL_HEIGHT },
  { x: -4, y: 20 },
  { x: -6, y: 9 },
];

/** A shrine's strokes: on the ground, under bodies; and standing, in their y-sort. */
export interface RezShrineArt {
  readonly ground: readonly DecorCommand[];
  readonly base: readonly DecorCommand[];
  readonly top: readonly DecorCommand[];
}

/**
 * `shrine` at `clock` seconds: `still` (reduced motion) draws no breath or
 * burst. `burstAge` is how long ago bodies last rose at it, `undefined`
 * for long enough.
 */
export function rezShrineArt(
  shrine: RenderableShrine,
  stone: Stone,
  clock: number,
  still: boolean,
  burstAge: number | undefined,
): RezShrineArt {
  return {
    ground: rezShrineGround(shrine, clock, still, burstAge),
    base: rezShrineBase(shrine.position, stone),
    top: rezShrineTop(shrine, clock, still),
  };
}

/** The drum: the same in every state, baked once. */
export function rezShrineBase(at: Vec2, stone: Stone): DecorCommand[] {
  return stoneDrum(at, REZ_DRUM_RADIUS, REZ_DRUM_HEIGHT, REZ_SHRINE_FOOTPRINT, stone);
}

/** The crystal in its team's colour, breathing, and its team's shape on the drum's front. */
export function rezShrineTop(
  shrine: RenderableShrine,
  clock: number,
  still: boolean,
): DecorCommand[] {
  const { x, y } = shrine.position;
  const foot = y - REZ_DRUM_HEIGHT;
  const crystal = CRYSTAL.map((p) => ({ x: x + p.x, y: foot - p.y }));
  const breath = still ? 1 : breathing(clock, 0.15);
  return [
    poly(crystal, teamColour(shrine.team), 0.9 * breath, true),
    // Its lit, west facet.
    poly(clip(crystal, 1, 0, x - 1), SHINE, 0.3, true),
    outline(crystal),
    ...shapeMark(shrine.team, { x, y: y - REZ_DRUM_HEIGHT / 2 + 2 }, 8),
  ];
}

/** The circle where the dead rise, tinted in the team's colour; a wave's burst. */
export function rezShrineGround(
  shrine: RenderableShrine,
  clock: number,
  still: boolean,
  burstAge: number | undefined,
): DecorCommand[] {
  const at = shrine.position;
  const colour = teamColour(shrine.team);
  const breath = still ? 1 : breathing(clock, 0.1);
  return [
    ellipse(at, SHRINE_RADIUS, SHRINE_RADIUS, colour, GLOW_DISC * 0.6 * breath, true),
    ...annulus(at, SHRINE_RADIUS - 2, SHRINE_RADIUS, 0, 1, colour, GLOW_EDGE),
    ...burstRing(at, REZ_SHRINE_FOOTPRINT, SHRINE_RADIUS, shrine.team, burstAge, still),
  ];
}

/**
 * What of the shrine hides a body behind it: the back half of its drum, and
 * its crystal. Feet on the drum's footprint stand on the shrine, so neither
 * covers them (#5218): Priest Annihilation's priest on its own shrine is drawn,
 * not washed in team colour.
 */
export function rezShrineOccluders(at: Vec2, layer: number, lift: number): Occluder[] {
  const back = halfRing(at, REZ_DRUM_RADIUS, REZ_DRUM_RADIUS, Math.PI, 2 * Math.PI);
  const crystal = halfRing(at, 5, 5, 0, 2 * Math.PI);
  const footprint = halfRing(at, REZ_DRUM_RADIUS, REZ_DRUM_RADIUS, 0, 2 * Math.PI);
  return [
    standingOccluder(back, lift, lift + REZ_DRUM_HEIGHT, layer, footprint),
    standingOccluder(
      crystal,
      lift + REZ_DRUM_HEIGHT,
      lift + REZ_DRUM_HEIGHT + CRYSTAL_HEIGHT,
      layer,
      footprint,
    ),
  ];
}
