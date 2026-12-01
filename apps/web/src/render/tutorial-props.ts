import { MINIMAL_GW_INSPIRED_PVP_V1 as RULESET, type Vec2 } from "@vibewars/game-core";

import { mixColour } from "./body-reactions.js";
import { FOE_COLOUR } from "./colour-wheel.js";
import type { BlessingRingProp, CarriedRelicProp, ChamberProp } from "./chamber-art.js";
import type { Point } from "./weapon-mark-geometry.js";

/**
 * A prop the scene draws (#3326): scenery only, such as the tutorial's
 * parasol (#3332), its mist gate (#3334) or its holy chamber (#4553).
 * Nothing in the simulation knows it is there, so it cannot be clicked,
 * targeted or hurt. Client-only and yours alone.
 */
export type TutorialProp =
  ParasolProp | MistGateProp | ChamberProp | CarriedRelicProp | BlessingRingProp;

/**
 * The tutorial's parasol and deck chair (#3332), standing on the ground
 * of `layer`: static, the deck chair east of the pole.
 */
export interface ParasolProp {
  readonly id: string;
  readonly kind: "parasol";
  /** The pole's foot. */
  readonly position: Vec2;
  /** The map layer whose ground it stands on. */
  readonly layer: number;
}

/** One stroke of any prop, in world units, for the scene to paint in its light. */
export type PropCommand = ParasolCommand | MistGateCommand;

/** A fighter's disc, as the arena draws every body. */
export const BODY_RADIUS = RULESET.collision.playerRadius;

/** One stroke of the parasol, in world units, for the scene to paint in its light. */
export type ParasolCommand =
  /** A filled outline, lit where it stands. */
  | {
      readonly kind: "shape";
      readonly outline: readonly Point[];
      readonly colour: number;
      readonly alpha: number;
    }
  /** A line through `points`, `width` wide, lit where it stands. */
  | {
      readonly kind: "stroke";
      readonly points: readonly Point[];
      readonly width: number;
      readonly colour: number;
    };

/** How high the canopy stands over the pole's foot: over a fighter's head. */
export const PARASOL_HEIGHT = 52;
/** The canopy's half width, and its half depth as the view tilts it. */
export const PARASOL_RADIUS = 46;
const CANOPY_DEPTH = 0.38;
/** How many panels the canopy has, red and cream in turn: an even count, so they alternate all round. */
export const PARASOL_PANELS = 8;
/** Beach red and cream: bright, warm, nobody's team colour, and loud on grey basalt. */
export const PARASOL_RED = 0xd8432f;
export const PARASOL_CREAM = 0xf4eee2;
/** The pale edge round the canopy. */
export const PARASOL_RIM = 0xfffaf0;
/** The pole and the chair's frame: weathered wood. */
export const PARASOL_WOOD = 0x9a6a3e;
/** The chair's cloth: blue and cream stripes, so it reads apart from the canopy. */
export const CHAIR_BLUE = 0x2f7fb8;
/** The canopy's shade on the ground, and how dark. */
const SHADE = 0x14100c;
const SHADE_ALPHA = 0.3;
/** How many stripes run along the chair's cloth. */
export const CHAIR_STRIPES = 3;

/** A flattened ellipse of `steps` points round `centre`, from `from` to `to` radians. */
function arc(
  centre: Vec2,
  radius: number,
  depth: number,
  from: number,
  to: number,
  steps: number,
): Point[] {
  return Array.from({ length: steps + 1 }, (_, k) => {
    const angle = from + ((to - from) * k) / steps;
    return {
      x: centre.x + radius * Math.cos(angle),
      y: centre.y + radius * depth * Math.sin(angle),
    };
  });
}

/**
 * The parasol at `position`: its shade on the ground, the deck chair
 * east of the pole, the pole, then the canopy on top in red and cream
 * panels, edged pale. Static: it does not move, so reduced motion needs
 * nothing of it.
 */
export function parasolCommands(position: Vec2): readonly ParasolCommand[] {
  const top = { x: position.x, y: position.y - PARASOL_HEIGHT };
  const shade: ParasolCommand = {
    kind: "shape",
    outline: arc(
      { x: position.x + 8, y: position.y + 4 },
      PARASOL_RADIUS,
      CANOPY_DEPTH,
      0,
      2 * Math.PI,
      24,
    ),
    colour: SHADE,
    alpha: SHADE_ALPHA,
  };
  // The deck chair, east of the pole, leaning back to the east: its seat
  // along the ground, its back raised behind it, each a strip of cloth.
  const seatFrom = { x: position.x + 14, y: position.y + 14 };
  const seatTo = { x: position.x + 42, y: position.y + 10 };
  const backTop = { x: position.x + 56, y: position.y - 18 };
  const half = 9;
  const strip = (from: Point, to: Point): readonly Point[] => [
    { x: from.x, y: from.y - half },
    { x: to.x, y: to.y - half },
    { x: to.x, y: to.y + half },
    { x: from.x, y: from.y + half },
  ];
  const cloth = (from: Point, to: Point): ParasolCommand[] =>
    Array.from({ length: CHAIR_STRIPES }, (_, k): ParasolCommand => {
      const at = (t: number): Point => ({
        x: from.x + (to.x - from.x) * t,
        y: from.y + (to.y - from.y) * t,
      });
      return {
        kind: "shape",
        outline: strip(at(k / CHAIR_STRIPES), at((k + 1) / CHAIR_STRIPES)),
        colour: k % 2 === 0 ? CHAIR_BLUE : PARASOL_CREAM,
        alpha: 1,
      };
    });
  const frame = (points: readonly Point[]): ParasolCommand => ({
    kind: "stroke",
    points,
    width: 3,
    colour: PARASOL_WOOD,
  });
  const chair: ParasolCommand[] = [
    frame([
      { x: seatFrom.x, y: seatFrom.y + half + 6 },
      { x: seatFrom.x, y: seatFrom.y + half },
    ]),
    frame([
      { x: seatTo.x, y: seatTo.y + half + 8 },
      { x: seatTo.x, y: seatTo.y + half },
    ]),
    ...cloth(seatFrom, seatTo),
    ...cloth(seatTo, backTop),
    frame([
      { x: seatFrom.x, y: seatFrom.y + half },
      { x: seatTo.x, y: seatTo.y + half },
      { x: backTop.x, y: backTop.y + half },
    ]),
  ];
  const pole = frame([position, top]);
  const panels = Array.from({ length: PARASOL_PANELS }, (_, k): ParasolCommand => {
    const from = (2 * Math.PI * k) / PARASOL_PANELS;
    const to = (2 * Math.PI * (k + 1)) / PARASOL_PANELS;
    return {
      kind: "shape",
      outline: [top, ...arc(top, PARASOL_RADIUS, CANOPY_DEPTH, from, to, 4)],
      colour: k % 2 === 0 ? PARASOL_RED : PARASOL_CREAM,
      alpha: 1,
    };
  });
  const edge: ParasolCommand = {
    kind: "stroke",
    points: arc(top, PARASOL_RADIUS, CANOPY_DEPTH, 0, 2 * Math.PI, 32),
    width: 2,
    colour: PARASOL_RIM,
  };
  return [shade, ...chair, pole, ...panels, edge];
}

/**
 * The tutorial's mist gate (#3334), at the canyon's east end: a tall
 * column of mist on the ground of `layer`, the fight beyond it showing
 * through as foe silhouettes (`docs/art/3187-tutorial-canyon.md`).
 */
export interface MistGateProp {
  readonly id: string;
  readonly kind: "mist-gate";
  /** The column's foot, where the pair walk in. */
  readonly position: Vec2;
  /** The map layer whose ground it stands on. */
  readonly layer: number;
}

/** One stroke of the mist gate, in world units: its silhouettes lit, its mist the light. */
export type MistGateCommand =
  | Extract<ParasolCommand, { kind: "shape" }>
  /** A soft ellipse, unlit: mist glows on its own. */
  | {
      readonly kind: "mist";
      readonly at: Vec2;
      readonly width: number;
      readonly height: number;
      readonly colour: number;
      readonly alpha: number;
    };

/** The column's half width and how tall it stands: over a fighter's head twice over. */
export const MIST_HALF_WIDTH = 70;
export const MIST_HEIGHT = 240;
/** Its two blurs, outer then core (art study, "Station 14's exit"). */
export const MIST_OUTER = 0xe9e2dc;
export const MIST_CORE = 0xffffff;
/** How many rings each blur is drawn in, fading outward, so its edge is soft. */
const MIST_RINGS = 4;
/**
 * The fight beyond (#3791): foes' discs in their colour, desaturated
 * toward the mist's grey, so they read as foes far off and nobody near.
 */
export const SILHOUETTE_FOE = mixColour(FOE_COLOUR, 0x8d8a93, 0.6);
const SILHOUETTE_ALPHA = 0.6;
/** The silhouettes, from the column's foot: staggered east, behind it, in rows. */
const SILHOUETTES: readonly Vec2[] = [
  { x: 30, y: -40 },
  { x: 70, y: 10 },
  { x: 55, y: 55 },
  { x: 105, y: -15 },
  { x: 120, y: 40 },
];
/** How many wisps swirl in the column, and how long one takes to go round. */
export const MIST_WISPS = 3;
export const MIST_SWIRL_SECONDS = 6;

/**
 * The mist gate at `position` at `seconds` on the scene's clock: the
 * foe silhouettes beyond it, then the outer blur over them, its pale
 * core, and the wisps swirling round inside. Under reduced motion the
 * wisps stand still.
 */
export function mistGateCommands(
  position: Vec2,
  seconds: number,
  reducedMotion: boolean,
): readonly MistGateCommand[] {
  const silhouettes = SILHOUETTES.map(({ x, y }): MistGateCommand => ({
    kind: "shape",
    outline: arc({ x: position.x + x, y: position.y + y }, BODY_RADIUS, 1, 0, 2 * Math.PI, 24),
    colour: SILHOUETTE_FOE,
    alpha: SILHOUETTE_ALPHA,
  }));
  const middle = { x: position.x, y: position.y - MIST_HEIGHT / 2 };
  const blur = (colour: number, scale: number, alpha: number): MistGateCommand[] =>
    Array.from({ length: MIST_RINGS }, (_, k): MistGateCommand => {
      const spread = scale * (1 - k / (MIST_RINGS * 2));
      return {
        kind: "mist",
        at: middle,
        width: MIST_HALF_WIDTH * 2 * spread,
        height: MIST_HEIGHT * spread,
        colour,
        alpha: alpha / MIST_RINGS,
      };
    });
  const wisps = Array.from({ length: MIST_WISPS }, (_, k): MistGateCommand => {
    const turn = (reducedMotion ? 0 : seconds / MIST_SWIRL_SECONDS) + k / MIST_WISPS;
    const angle = 2 * Math.PI * turn;
    return {
      kind: "mist",
      at: {
        x: middle.x + Math.cos(angle) * MIST_HALF_WIDTH * 0.45,
        y: middle.y + Math.sin(angle) * MIST_HEIGHT * 0.3,
      },
      width: MIST_HALF_WIDTH * 0.8,
      height: MIST_HALF_WIDTH * 0.5,
      colour: MIST_CORE,
      alpha: 0.35,
    };
  });
  return [...silhouettes, ...blur(MIST_OUTER, 1, 0.9), ...blur(MIST_CORE, 0.55, 0.9), ...wisps];
}
