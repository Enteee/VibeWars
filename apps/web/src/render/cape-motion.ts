import { MINIMAL_GW_INSPIRED_PVP_V1 } from "@vibewars/game-core";

import {
  emblemRects,
  emblemShape,
  EMBLEM_SIZE,
  type EmblemGrid,
  type EmblemPart,
} from "./cape-shape.js";
import { CAPE_STATES, type CapeState } from "./sprite-stack.js";
import type { Point } from "./weapon-mark-geometry.js";

/**
 * The guild cape in motion (#1699): variant A of the study (#1686,
 * `scripts/assets/cape-motion-study.mjs`, `makeCape`, `stepCape`,
 * `target`, `shapeA`). Standing, it is a thin band on the rim; walking, the
 * band peels off into a tab that trails opposite the MOVEMENT, not the
 * facing, and swings round a turn on a spring. Pure; `body-painter.ts`
 * draws it, the arena steps one per caped body every frame.
 *
 * The study's springs are tuned for its clip: a body that runs at `RUN`
 * and reaches it with a `BODY_LAG` lag. A game body runs at the ruleset's
 * top speed and starts and stops at once, so the cape sees the game's
 * velocity scaled to the study's run and lagged as the study's body was.
 * A running body then looks exactly like the clip. The tab's node lives
 * relative to the body, in the study's units, for the same reason.
 */

/** The study's run speed, units per second, and how long its body takes to reach it. */
const RUN = 40;
const BODY_LAG = 0.09;
/** Game velocity to the study's. */
const STUDY_SPEED = RUN / MINIMAL_GW_INSPIRED_PVP_V1.movement.maxSpeedUnitsPerSecond;
/** How far past the rim the tab's node sits at full unfold. */
export const CAPE_LENGTH = 17;
/** Below this study speed the trail keeps the way it last pointed. */
const TRAIL_SPEED = 3;
const TRAIL_LAG = 0.06;
/**
 * Unfolding starts at this study speed, is full at 3/4 of the run, and
 * lags this long; folding lags less, so a stopping body's cape swings
 * forward past where it hangs on its spring (#4312).
 */
const UNFOLD_FROM = 4;
const UNFOLD_LAG = 0.2;
const FOLD_LAG = 0.06;
/** The node's spring and its damping ratio. */
const SPRING = 260;
const DAMPING = 0.55;
/** The longest step a spring takes: a background tab must not explode it. */
export const MAX_STEP_SECONDS = 1 / 20;
/** A jump further than this many radii in one frame is a teleport: the cape starts over. */
const JUMP_RADII = 3;
/** The rest wind's period, seconds, by a body's `wind`, and its sway across and along the trail, in `CAPE_LENGTH`s. */
const WIND_PERIOD_FROM = 2.5;
const WIND_PERIOD_TO = 4;
const WIND_ACROSS = 0.2;
const WIND_ALONG = 0.08;

/** One cape's state, mutated by `stepCapeMotion`. */
export interface CapeMotion {
  /** The unit trail direction, opposite the movement. */
  trailX: number;
  trailY: number;
  /** How unfolded: 0 a band, 1 a full tab. */
  unfold: number;
  /** The tab's node relative to the body's centre, and its velocity, in study units. */
  nodeX: number;
  nodeY: number;
  nodeVx: number;
  nodeVy: number;
  /** The body's velocity as the study's body would have it. */
  bodyVx: number;
  bodyVy: number;
  /** Where the node hangs at rest, past the centre, in study units: the body's radius less one. */
  rest: number;
  /** Seconds stepped, which the rest wind sways by (#4312). */
  clock: number;
  /** False until the first step, which puts the node on its target. */
  primed: boolean;
}

/** A folded cape, trailing to -x: the menu's figure faces +x. */
export function newCapeMotion(): CapeMotion {
  return {
    trailX: -1,
    trailY: 0,
    unfold: 0,
    nodeX: 0,
    nodeY: 0,
    nodeVx: 0,
    nodeVy: 0,
    bodyVx: 0,
    bodyVy: 0,
    rest: 0,
    clock: 0,
    primed: false,
  };
}

/** What the cape follows: the body's centre, radius and velocity in world units. */
export interface CapeBody {
  readonly x: number;
  readonly y: number;
  readonly r: number;
  readonly vx: number;
  readonly vy: number;
  /** Where in its sway the rest wind starts, 0 to 1: one body's cape is not in step with the next. */
  readonly wind: number;
}

/** The study's `smooth`: 0 below 0, 1 above 1, smoothstep between. */
function smooth(x: number): number {
  const t = Math.min(1, Math.max(0, x));
  return t * t * (3 - 2 * t);
}

/** Step `state` by `dt` seconds, clamped to `MAX_STEP_SECONDS`. */
export function stepCapeMotion(state: CapeMotion, dt: number, body: CapeBody): void {
  const step = Math.min(MAX_STEP_SECONDS, Math.max(0, dt));
  const lag = 1 - Math.exp(-step / BODY_LAG);
  state.bodyVx += (body.vx * STUDY_SPEED - state.bodyVx) * lag;
  state.bodyVy += (body.vy * STUDY_SPEED - state.bodyVy) * lag;
  const vx = state.bodyVx;
  const vy = state.bodyVy;
  const speed = Math.hypot(vx, vy);
  if (speed > TRAIL_SPEED) {
    const k = 1 - Math.exp(-step / TRAIL_LAG);
    const tx = state.trailX + (-vx / speed - state.trailX) * k;
    const ty = state.trailY + (-vy / speed - state.trailY) * k;
    const m = Math.hypot(tx, ty) || 1;
    state.trailX = tx / m;
    state.trailY = ty / m;
  }
  const want = smooth((speed - UNFOLD_FROM) / (RUN * 0.75 - UNFOLD_FROM));
  const unfoldLag = want < state.unfold ? FOLD_LAG : UNFOLD_LAG;
  state.unfold += (want - state.unfold) * (1 - Math.exp(-step / unfoldLag));
  // On the trail line, `CAPE_LENGTH` past the rim at full unfold.
  state.rest = body.r - 1;
  state.clock += step;
  const reach = state.rest + CAPE_LENGTH * state.unfold;
  // At rest the wind sways it across the trail line and along it, out of step.
  const period = WIND_PERIOD_FROM + (WIND_PERIOD_TO - WIND_PERIOD_FROM) * body.wind;
  const turn = 2 * Math.PI * (state.clock / period + body.wind);
  const still = 1 - state.unfold;
  const across = WIND_ACROSS * CAPE_LENGTH * still * Math.sin(turn);
  const along = WIND_ALONG * CAPE_LENGTH * still * Math.sin(turn + Math.PI / 2);
  const targetX = state.trailX * (reach + along) - state.trailY * across;
  const targetY = state.trailY * (reach + along) + state.trailX * across;
  if (!state.primed) {
    state.nodeX = targetX;
    state.nodeY = targetY;
    state.primed = true;
    return;
  }
  const damp = 2 * Math.sqrt(SPRING) * DAMPING;
  state.nodeVx += (SPRING * (targetX - state.nodeX) - damp * state.nodeVx) * step;
  state.nodeVy += (SPRING * (targetY - state.nodeY) - damp * state.nodeVy) * step;
  // The node moves in the world; the body moves under it.
  state.nodeX += (state.nodeVx - vx) * step;
  state.nodeY += (state.nodeVy - vy) * step;
}

/** Whether a body moved `distance` in one frame further than a walk can: the cape starts over. */
export function capeJumped(distance: number, r: number): boolean {
  return distance > r * JUMP_RADII;
}

/** Start `state` over where it is, folded: after a teleport, a shadow step or a respawn. */
export function reprimeCapeMotion(state: CapeMotion): void {
  Object.assign(state, newCapeMotion(), { trailX: state.trailX, trailY: state.trailY });
}

/**
 * Where each cape state sits (#4312): how far out behind the body its
 * hem is, in `CAPE_LENGTH`s past where it hangs, and how far to the
 * body's right.
 */
const CAPE_STATE_AT: Readonly<Record<CapeState, { readonly back: number; readonly side: number }>> =
  {
    hang: { back: 0, side: 0 },
    lift: { back: 0.5, side: 0 },
    trail: { back: 1, side: 0 },
    "swing-left": { back: 0.5, side: -0.6 },
    "swing-right": { back: 0.5, side: 0.6 },
  };

/** The most the cape layer turns about its shoulder, radians, and how far off its state that takes. */
const CAPE_TURN = (12 * Math.PI) / 180;
const CAPE_TURN_REACH = 0.4;
/** The most it stretches or squashes, and how far off its state that takes. */
const CAPE_STRETCH = 0.1;
const CAPE_STRETCH_REACH = 0.25;

/** How the cape layer draws this frame (#4312): its baked state, turned and stretched toward its spring. */
export interface CapeDrawState {
  readonly state: CapeState;
  /** Radians, clockwise on screen, about its shoulder. */
  readonly angle: number;
  readonly scaleY: number;
}

/** How far past a side heading a body turns away before its cape layer draws over it. */
const CAPE_OVER_AWAY = 0.1;

/**
 * Whether the cape layer of a body facing `facing` draws over its body
 * (#4312): facing away from the camera, its back toward it; side on and
 * facing the camera, the cape is behind it.
 */
export function capeOver(facing: number): boolean {
  return Math.sin(facing) < -CAPE_OVER_AWAY;
}

/** A cape that hangs still: what reduced motion draws. */
export const CAPE_HANGING: CapeDrawState = { state: "hang", angle: 0, scaleY: 1 };

/**
 * The cape layer of a body facing `facing` with `state`'s spring (#4312):
 * the baked state nearest the node's way out behind and to the side of
 * where it hangs, and the rest of the way as a turn on screen and a
 * stretch, so it moves smoothly between the baked states. A node swung
 * forward past where it hangs squashes the hanging cape.
 */
export function capeDrawState(state: CapeMotion, facing: number): CapeDrawState {
  const cos = Math.cos(facing);
  const sin = Math.sin(facing);
  const dx = state.nodeX - state.trailX * state.rest;
  const dy = state.nodeY - state.trailY * state.rest;
  const back = -(dx * cos + dy * sin) / CAPE_LENGTH;
  const side = (dy * cos - dx * sin) / CAPE_LENGTH;
  let nearest: CapeState = "hang";
  let best = Infinity;
  for (const name of CAPE_STATES) {
    const at = CAPE_STATE_AT[name];
    const d = Math.hypot(Math.max(back, 0) - at.back, side - at.side);
    if (d < best) {
      best = d;
      nearest = name;
    }
  }
  const at = CAPE_STATE_AT[nearest];
  const offBack = back - at.back;
  const offSide = side - at.side;
  // The hem on screen goes right of the shoulder as the body's right and its back point right.
  const right = -offSide * sin - offBack * cos;
  const clamp = (x: number): number => Math.min(1, Math.max(-1, x));
  return {
    state: nearest,
    angle: -CAPE_TURN * clamp(right / CAPE_TURN_REACH),
    scaleY: 1 + CAPE_STRETCH * clamp(offBack / CAPE_STRETCH_REACH),
  };
}

/** The thin band on the rim: an arc of `radius` from `from` to `to`, radians. */
export interface CapeBand {
  readonly x: number;
  readonly y: number;
  readonly radius: number;
  readonly from: number;
  readonly to: number;
}

export interface CapeShape {
  readonly band: CapeBand;
  /** The cloth: one closed polygon, root to hem and back. */
  readonly cloth: readonly Point[];
  /** The hem, point to notch to point: the trim. */
  readonly trim: readonly Point[];
  readonly emblem: readonly EmblemPart[];
  /** Where the emblem's grid lies, set pixels or not; `undefined` while it has no room. */
  readonly emblemGrid: EmblemGrid | undefined;
}

/** How far out of the rim the band's centre line runs. */
const BAND_OUT = 0.9;
/** The band on the rim and its casing, as the motion study draws them (#1699). */
export const CAPE_BAND_WIDTH = 1.5;
export const CAPE_BAND_CASING = 3;
/** How far out of the rim the band's casing reaches: the emblem starts past it. */
export const CAPE_BAND_REACH = BAND_OUT + CAPE_BAND_CASING / 2;
/** The band's half span, folded, and how much of it the tab takes. */
const BAND_SPAN = (52 * Math.PI) / 180;
const BAND_SPAN_TAKEN = (22 * Math.PI) / 180;
/** How far short of the notch the emblem stops, so it never touches the hem. */
const EMBLEM_NOTCH_GAP = 0.5;

/**
 * The largest emblem, up to `EMBLEM_SIZE`, whose far edge stops `EMBLEM_NOTCH_GAP`
 * short of the notch `notch` along the tab and whose near edge lies `clear` or
 * more from the body's centre (#3627). That edge is nearest the centre at its
 * middle, `size` short of the far edge, not at its corners. None while the cloth is under
 * the disc and the band.
 */
function emblemFit(notch: number, clear: number): number {
  return Math.max(0, Math.min(EMBLEM_SIZE, notch - EMBLEM_NOTCH_GAP - clear));
}

/**
 * The cape on `body` as `state` has it: the study's `shapeA`, a tab from
 * under the disc to the node with a notched hem, its band narrowing as it
 * grows, the emblem riding out on it.
 */
export function capeMotionShape(
  state: CapeMotion,
  body: { readonly x: number; readonly y: number; readonly r: number },
  emblem: string,
): CapeShape {
  const { x, y, r } = body;
  const u = state.unfold;
  const distance = Math.hypot(state.nodeX, state.nodeY);
  const dx = distance < 1e-3 ? state.trailX : state.nodeX / distance;
  const dy = distance < 1e-3 ? state.trailY : state.nodeY / distance;
  const angle = Math.atan2(dy, dx);
  const len = Math.max(r - 1, distance);
  const at = (along: number, aside: number): Point => ({
    x: x + dx * along + dy * aside,
    y: y + dy * along - dx * aside,
  });
  const width = 3 + 4.5 * u;
  const rootHalf = (3 + 5 * u) * 1.4;
  const hemLeft = at(len, -width);
  const notchAlong = len - 4.5 * u;
  const notch = at(notchAlong, 0);
  const hemRight = at(len, width);
  const span = BAND_SPAN - BAND_SPAN_TAKEN * u;
  const emblemSize = emblemFit(notchAlong, r + CAPE_BAND_REACH);
  const emblemAlong = notchAlong - EMBLEM_NOTCH_GAP - emblemSize / 2;
  // Its up is the tab's left side, as the study turns it.
  const emblemGrid =
    emblemSize > 0
      ? {
          centre: { x: x + dx * emblemAlong, y: y + dy * emblemAlong },
          turn: angle + Math.PI / 2,
          size: emblemSize,
        }
      : undefined;
  const shown = emblemSize > 0 && emblemRects(emblem).length > 0;
  return {
    band: { x, y, radius: r + BAND_OUT, from: angle - span, to: angle + span },
    cloth: [at(r - 3, -rootHalf), hemLeft, notch, hemRight, at(r - 3, rootHalf)],
    trim: [hemLeft, notch, hemRight],
    emblem:
      shown && emblemGrid !== undefined
        ? emblemShape(emblem, emblemGrid.centre, emblemGrid.turn, emblemGrid.size)
        : [],
    emblemGrid,
  };
}
