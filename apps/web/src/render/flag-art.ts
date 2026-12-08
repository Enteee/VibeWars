import type { Vec2 } from "@vibewars/game-core";

import { teamColour } from "./arena-snapshot.js";
import { VIEW_SQUASH } from "./camera.js";
import type { DecorCommand } from "./decor-art.js";
import type { RenderableFlag, RenderableStand, Team } from "./flag-objects.js";
import { standingOccluder, type Occluder } from "./layer-surfaces.js";
import {
  OBJECTIVE_BREATH_SECONDS,
  SHINE,
  UNLIT,
  annulus,
  breathing,
  burstRing,
  clip,
  ellipse,
  glowDisc,
  halfRing,
  line,
  outline,
  poly,
  progressArc,
  shapeMark,
  stoneDrum,
  type Stone,
} from "./objective-art.js";

/**
 * A Guild Battle's flags and stand, and a Relic Run's relics (#4387,
 * docs/art/4387-objectives.md): a banner on an iron pole in its team's
 * colour and shape; a stone reliquary whose gem takes its carrier's
 * colour; a stone drum whose sockets light for its holder while an arc
 * fills toward the win. Phaser-free, as decor is: the scene paints the
 * commands.
 */

/** How far a flag or a relic reaches from its foot, standing. */
export const FLAG_FOOTPRINT = 12;
export const RELIC_FOOTPRINT = 12;
/** How far the stand reaches from its centre. */
export const STAND_FOOTPRINT = 18;
/** The stand's drum: a flag on it stands this high. */
export const STAND_HEIGHT = 14;
/** A flag's pole, 1.2 body heights. */
export const FLAG_POLE = 55;
/** A carried flag or relic, on its carrier's back, at this of its size. */
export const CARRIED_SCALE = 0.6;
/** The stand's ring, where a flag is planted: its arc runs just outside it. */
export const STAND_RING = 36;

const IRON = 0x9aa3ad;
const FINIAL = 0xc8a45a;
const NEUTRAL_RING = 0x8a96a8;
const NEUTRAL_RING_ALPHA = 0.35;
/** The banner: half its width, its height, and how far its tail sways. */
const CLOTH_HALF = 8;
const CLOTH_HEIGHT = 20;
const CLOTH_NOTCH = 5;
const SWAY = 4;
const CROSSBAR_HALF = 9;
/** The ring under a carrier, and the one round a dropped flag or relic. */
const CARRIER_RING = 20;
const DROPPED_RING = 18;
const HOME_GLOW = 14;
const STAND_DRUM = 16;
const STAND_POLE = 44;
const SOCKET_SPREAD = 7;
/** A reliquary from its foot, x right and y up: a squat faceted urn. */
const URN: readonly Vec2[] = [
  { x: -5, y: 0 },
  { x: 5, y: 0 },
  { x: 9, y: 7 },
  { x: 8, y: 15 },
  { x: 5, y: 19 },
  { x: 6, y: 22 },
  { x: -6, y: 22 },
  { x: -5, y: 19 },
  { x: -8, y: 15 },
  { x: -9, y: 7 },
];
const GEM_RADIUS = 4.5;
const URN_SHAPE = 6;

/** A flag's or relic's strokes: on the ground, under bodies; and standing, over them. */
export interface FlagArt {
  readonly ground: readonly DecorCommand[];
  readonly standing: readonly DecorCommand[];
}

/**
 * `flag` at `clock` seconds, its foot at `foot`: its carrier's back while
 * carried, the stand's top on the stand. `carrier` is the team carrying
 * it, for the ring under them and a relic's gem. `still` (reduced motion)
 * draws no sway or breath.
 */
export function flagArt(
  flag: RenderableFlag,
  foot: Vec2,
  carrier: Team | undefined,
  stone: Stone,
  clock: number,
  still: boolean,
): FlagArt {
  const at = flag.position;
  const sway = still ? 0 : SWAY * Math.sin((clock / OBJECTIVE_BREATH_SECONDS) * 2 * Math.PI);
  switch (flag.spot.place) {
    case "home":
      return {
        ground:
          flag.kind === "flag"
            ? glowDisc(at, HOME_GLOW, flag.team, clock, still)
            : [ellipse(at, HOME_GLOW, HOME_GLOW, NEUTRAL_RING, 0.25)],
        standing:
          flag.kind === "flag"
            ? banner(foot, flag.team, sway, 1)
            : reliquary(foot, undefined, stone, 1),
      };
    case "stand":
      return { ground: [], standing: banner(foot, flag.team, sway, 1) };
    case "carried": {
      const ring = carrier ?? flag.team;
      return {
        ground: annulus(at, CARRIER_RING - 2, CARRIER_RING + 1, 0, 1, teamColour(ring), 0.9),
        standing:
          flag.kind === "flag"
            ? banner(foot, flag.team, sway * CARRIED_SCALE, CARRIED_SCALE)
            : reliquary(foot, ring, stone, CARRIED_SCALE),
      };
    }
    case "ground": {
      const pulse = still ? 1 : breathing(clock * 2, 0.3);
      return {
        ground: [
          ...annulus(at, DROPPED_RING - 2, DROPPED_RING + 1, 0, 1, teamColour(flag.team), pulse),
          ...(flag.kind === "flag" ? fallenBanner(at, flag.team) : fallenReliquary(at, stone)),
        ],
        standing: [],
      };
    }
  }
}

/** A banner on its pole standing at `foot`, `k` of its size, its tail `sway` aside. */
function banner(foot: Vec2, team: Team, sway: number, k: number): DecorCommand[] {
  const { x, y } = foot;
  const top = y - FLAG_POLE * k;
  const clothTop = top + 3 * k;
  const clothBottom = clothTop + CLOTH_HEIGHT * k;
  const half = CLOTH_HALF * k;
  const cloth = [
    { x: x - half, y: clothTop },
    { x: x + half, y: clothTop },
    { x: x + half + sway, y: clothBottom },
    { x: x + sway, y: clothBottom - CLOTH_NOTCH * k },
    { x: x - half + sway, y: clothBottom },
  ];
  const colour = teamColour(team);
  return [
    line({ x, y }, { x, y: top }, 3 * k + 1, 0x101418),
    line({ x, y }, { x, y: top }, 2 * k, IRON),
    poly(cloth, colour, 1, true),
    // The fold's shade down its right half.
    poly(clip(cloth, -1, 0, -(x + sway / 2)), 0x000000, 0.18),
    outline(cloth),
    line(
      { x: x - CROSSBAR_HALF * k, y: top + 2 * k },
      { x: x + CROSSBAR_HALF * k, y: top + 2 * k },
      2 * k,
      IRON,
    ),
    poly(
      [
        { x, y: top - 3 * k },
        { x: x + 2.5 * k, y: top },
        { x, y: top + 1.5 * k },
        { x: x - 2.5 * k, y: top },
      ],
      FINIAL,
    ),
    ...shapeMark(team, { x: x + sway / 3, y: (clothTop + clothBottom) / 2 - 2 * k }, 8 * k),
  ];
}

/** A dropped banner lying where it fell: its pole tilted across its ring, its cloth at the tip. */
function fallenBanner(at: Vec2, team: Team): DecorCommand[] {
  const { x, y } = at;
  const tip = { x: x + 13, y: y - 8 };
  const cloth = [
    { x: tip.x - 2, y: tip.y + 1 },
    { x: tip.x + 6, y: tip.y - 4 },
    { x: tip.x + 11, y: tip.y + 5 },
    { x: tip.x + 3, y: tip.y + 9 },
  ];
  return [
    line({ x: x - 13, y: y + 8 }, tip, 3, 0x101418),
    line({ x: x - 13, y: y + 8 }, tip, 2, IRON),
    poly(cloth, teamColour(team), 1, true),
    outline(cloth),
    ...shapeMark(team, { x: tip.x + 4.5, y: tip.y + 2.5 }, 6),
  ];
}

/** A reliquary standing at `foot`, `k` of its size, its gem lit for `lit` or unlit. */
export function reliquary(
  foot: Vec2,
  lit: Team | undefined,
  stone: Stone,
  k: number,
): DecorCommand[] {
  const { x, y } = foot;
  const urn = URN.map((p) => ({ x: x + p.x * k, y: y - p.y * k }));
  const rimY = y - 22 * k;
  const gemY = rimY - GEM_RADIUS * k - 1;
  const gem = [
    { x, y: gemY - GEM_RADIUS * k * 1.3 },
    { x: x + GEM_RADIUS * k, y: gemY },
    { x, y: gemY + GEM_RADIUS * k },
    { x: x - GEM_RADIUS * k, y: gemY },
  ];
  return [
    ellipse({ x, y }, 9 * k, 9 * k * VIEW_SQUASH, 0x000000, 0.28),
    poly(clip(urn, 1, 0, x), stone.rock),
    poly(clip(urn, -1, 0, -x), stone.rockShade),
    ellipse({ x, y: rimY }, 6 * k, 6 * k * VIEW_SQUASH, stone.rockLit),
    outline(urn),
    poly(gem, lit === undefined ? UNLIT : teamColour(lit), 1, lit !== undefined),
    ...(lit === undefined ? [] : [poly(clip(gem, 1, 0, x - 1), SHINE, 0.35, true)]),
    outline(gem),
    // Its carrier's shape on the urn's front.
    ...(lit === undefined ? [] : shapeMark(lit, { x, y: y - 11 * k }, URN_SHAPE * k)),
  ];
}

/** A dropped reliquary on its side. */
function fallenReliquary(at: Vec2, stone: Stone): DecorCommand[] {
  const { x, y } = at;
  // The urn turned to lie east, its foot west.
  const urn = URN.map((p) => ({ x: x - 9 + p.y * 0.9, y: y + p.x * 0.6 }));
  return [
    ellipse({ x, y: y + 2 }, 12, 12 * VIEW_SQUASH, 0x000000, 0.28),
    poly(clip(urn, 0, -1, -y), stone.rock),
    poly(clip(urn, 0, 1, y), stone.rockShade),
    outline(urn),
  ];
}

/** The stand's strokes: on the ground, under bodies; and standing, in their y-sort. */
export interface StandArt {
  readonly ground: readonly DecorCommand[];
  readonly base: readonly DecorCommand[];
  readonly top: readonly DecorCommand[];
}

/**
 * `stand` at `clock` seconds: its drum, its sockets lit for its holder and
 * its pole while no flag stands on it; on the ground its ring, the
 * holder's glow and the arc toward the win. `burstAge` is how long ago
 * the arc filled, `undefined` for long enough.
 */
export function standArt(
  stand: RenderableStand,
  flagOn: boolean,
  stone: Stone,
  clock: number,
  still: boolean,
  burstAge: number | undefined,
): StandArt {
  return {
    ground: standGround(stand, clock, still, burstAge),
    base: standBase(stand.position, stone),
    top: standTop(stand, flagOn),
  };
}

/** The stand's drum: the same in every state, baked once. */
export function standBase(at: Vec2, stone: Stone): DecorCommand[] {
  return stoneDrum(at, STAND_DRUM, STAND_HEIGHT, STAND_FOOTPRINT, stone);
}

/** Its sockets, lit in its holder's colour, and its pole while no flag stands in it. */
export function standTop(stand: RenderableStand, flagOn: boolean): DecorCommand[] {
  const { x, y } = stand.position;
  const top = y - STAND_HEIGHT;
  const commands: DecorCommand[] = [];
  for (const side of [-1, 1]) {
    const socket = halfRing(
      { x: x + side * SOCKET_SPREAD, y: top },
      3.5,
      3.5 * VIEW_SQUASH,
      0,
      2 * Math.PI,
    );
    commands.push(
      poly(
        socket,
        stand.holder === undefined ? UNLIT : teamColour(stand.holder),
        1,
        stand.holder !== undefined,
      ),
      outline(socket),
    );
  }
  if (!flagOn) {
    commands.push(
      line({ x, y: top }, { x, y: top - STAND_POLE }, 4, 0x101418),
      line({ x, y: top }, { x, y: top - STAND_POLE }, 2, IRON),
    );
  }
  return commands;
}

/** The ring round the stand; its holder's glow and arc; the burst when the arc fills. */
export function standGround(
  stand: RenderableStand,
  clock: number,
  still: boolean,
  burstAge: number | undefined,
): DecorCommand[] {
  const at = stand.position;
  const commands: DecorCommand[] = [];
  if (stand.holder !== undefined) {
    commands.push(...glowDisc(at, STAND_RING - 4, stand.holder, clock, still));
  }
  commands.push(
    ...annulus(at, STAND_RING - 1, STAND_RING + 1, 0, 1, NEUTRAL_RING, NEUTRAL_RING_ALPHA),
  );
  if (stand.holder !== undefined) {
    commands.push(...progressArc(at, STAND_RING + 4, stand.held, stand.holder));
    if (stand.held >= 1) {
      commands.push(
        ...burstRing(at, STAND_FOOTPRINT, STAND_RING + 4, stand.holder, burstAge, still),
      );
    }
  }
  return commands;
}

/** What of the stand hides a body behind it: the back half of its drum. */
export function standOccluders(at: Vec2, layer: number, lift: number): Occluder[] {
  const back = halfRing(at, STAND_DRUM, STAND_DRUM, Math.PI, 2 * Math.PI);
  return [standingOccluder(back, lift, lift + STAND_HEIGHT, layer)];
}
