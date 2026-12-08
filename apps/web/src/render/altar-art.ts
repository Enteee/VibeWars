import { BUNDLE_REACH_UNITS, type Vec2 } from "@vibewars/game-core";

import { teamColour } from "./arena-snapshot.js";
import { VIEW_SQUASH } from "./camera.js";
import type { DecorCommand } from "./decor-art.js";
import type { RenderableAltar } from "./flag-objects.js";
import { standingOccluder, type Occluder } from "./layer-surfaces.js";
import {
  SHINE,
  annulus,
  breathing,
  burstRing,
  glowDisc,
  halfRing,
  outline,
  poly,
  shapeMark,
  stoneDrum,
  type Stone,
} from "./objective-art.js";

/**
 * A Relic Run or King of the Hill altar (#4387, docs/art/4387-objectives.md):
 * a broad stone dais with an inset slab, plain grey for nobody, lit in its
 * holder's colour with the holder's shape on its front and a glow round
 * it. Phaser-free, as decor is: the scene paints the commands.
 */

/** How far the altar reaches from its centre. */
export const ALTAR_FOOTPRINT = 24;
/** The dais's height. */
export const ALTAR_HEIGHT = 16;

const DAIS = 22;
const SLAB = 14;
/** A neutral slab: lit stone grey, never black. */
const NEUTRAL_SLAB = 0x7d8898;
const NEUTRAL_RING = 0x8a96a8;
const NEUTRAL_RING_ALPHA = 0.35;

/** The altar's strokes: on the ground, under bodies; and standing, in their y-sort. */
export interface AltarArt {
  readonly ground: readonly DecorCommand[];
  readonly base: readonly DecorCommand[];
  readonly top: readonly DecorCommand[];
}

/**
 * `altar` at `clock` seconds: `still` (reduced motion) draws no breath or
 * burst. `burstAge` is how long ago its holder changed, `undefined` for
 * long enough.
 */
export function altarArt(
  altar: RenderableAltar,
  stone: Stone,
  clock: number,
  still: boolean,
  burstAge: number | undefined,
): AltarArt {
  return {
    ground: altarGround(altar, clock, still, burstAge),
    base: altarBase(altar.position, stone),
    top: altarTop(altar, clock, still),
  };
}

/** The dais: the same in every state, baked once. */
export function altarBase(at: Vec2, stone: Stone): DecorCommand[] {
  return stoneDrum(at, DAIS, ALTAR_HEIGHT, ALTAR_FOOTPRINT, stone);
}

/** The slab inset in its top, lit for its holder, and the holder's shape on its front. */
export function altarTop(altar: RenderableAltar, clock: number, still: boolean): DecorCommand[] {
  const { x, y } = altar.position;
  const top = y - ALTAR_HEIGHT;
  const slab = halfRing({ x, y: top }, SLAB, SLAB * VIEW_SQUASH, 0, 2 * Math.PI);
  if (altar.holder === undefined) {
    return [poly(slab, NEUTRAL_SLAB), outline(slab)];
  }
  const breath = still ? 1 : breathing(clock, 0.15);
  return [
    poly(slab, teamColour(altar.holder), 0.9 * breath, true),
    // The specular streak across its lit, north-west edge.
    poly(
      [
        { x: x - 9, y: top - 3.5 },
        { x: x - 3, y: top - 8 },
        { x: x - 2, y: top - 6.5 },
        { x: x - 8, y: top - 2 },
      ],
      SHINE,
      0.6,
      true,
    ),
    outline(slab),
    // Astride the rim's front edge.
    ...shapeMark(altar.holder, { x, y: top + DAIS * VIEW_SQUASH + 1 }),
  ];
}

/** The ring a relic or ghost must reach; the holder's glow; the burst when the holder changes. */
export function altarGround(
  altar: RenderableAltar,
  clock: number,
  still: boolean,
  burstAge: number | undefined,
): DecorCommand[] {
  const at = altar.position;
  const reach = BUNDLE_REACH_UNITS;
  const commands: DecorCommand[] = [];
  if (altar.holder !== undefined) {
    commands.push(...glowDisc(at, reach - 4, altar.holder, clock, still));
  }
  commands.push(...annulus(at, reach - 1, reach + 1, 0, 1, NEUTRAL_RING, NEUTRAL_RING_ALPHA));
  if (altar.holder !== undefined) {
    commands.push(...burstRing(at, ALTAR_FOOTPRINT, reach, altar.holder, burstAge, still));
  }
  return commands;
}

/** What of the altar hides a body behind it: the back half of its dais. */
export function altarOccluders(at: Vec2, layer: number, lift: number): Occluder[] {
  const back = halfRing(at, DAIS, DAIS, Math.PI, 2 * Math.PI);
  return [standingOccluder(back, lift, lift + ALTAR_HEIGHT, layer)];
}
