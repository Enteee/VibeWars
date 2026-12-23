import type Phaser from "phaser";

import { VIEW_STEPS } from "./camera-rig.js";

/**
 * Circles and arcs with the segments their size on screen needs (#5791).
 *
 * Phaser's WebGL renderer cuts every arc into 100 points, a 6 px status
 * ring like a 400 px ward, and that was most of a signature-heavy frame's
 * render JS. `installRoundArcs` has a `Graphics` write its own points, as
 * many as keep each chord within `CHORD_PX` of the true circle.
 *
 * Type imports only from Phaser, so the counts are tested in node.
 */

/** Largest sagitta a chord may leave, CSS px: Phaser's own 100-gon has it at radius 203 px. */
export const CHORD_PX = 0.1;
export const MIN_SEGMENTS = 8;
/** Phaser's own count: never more points than it draws, and its very shape above 203 px. */
export const MAX_SEGMENTS = 100;
/** Wide to Close: a circle drawn once and kept is still round after the player zooms in. */
export const ZOOM_HEADROOM = VIEW_STEPS[2].height / VIEW_STEPS[0].height;

const TURN = Math.PI * 2;

/** Segments of a full circle `radiusPx` on screen. */
export function circleSegments(radiusPx: number): number {
  // A radius under half a chord error is a dot: `acos` stops at the half turn.
  const half = Math.acos(Math.max(-1, 1 - CHORD_PX / radiusPx));
  return Math.min(MAX_SEGMENTS, Math.max(MIN_SEGMENTS, Math.ceil(Math.PI / half)));
}

/** The angle an arc runs through, signed, as Phaser's renderer normalises it. */
function arcSpan(from: number, to: number, anticlockwise: boolean): number {
  const span = to - from;
  if (anticlockwise) {
    return span < -TURN ? -TURN : span > 0 ? -TURN + (span % TURN) : span;
  }
  return span > TURN ? TURN : span < 0 ? TURN + (span % TURN) : span;
}

/** The path commands an arc needs; a Phaser `Graphics` is one. */
export interface ArcSink {
  lineTo(x: number, y: number): unknown;
}

/**
 * The arc from `from` to `to`, radians, onto `sink` in `segments` chords,
 * its first point included: that `lineTo` opens a path when none is open
 * and joins the open one otherwise, as Phaser's arc does. `overshoot`, a
 * share of the span, runs on past `to` and comes back to it.
 */
export function writeArc(
  sink: ArcSink,
  x: number,
  y: number,
  radius: number,
  from: number,
  to: number,
  segments: number,
  anticlockwise = false,
  overshoot = 0,
): void {
  const span = arcSpan(from, to, anticlockwise);
  const point = (share: number): void => {
    const angle = from + span * share;
    sink.lineTo(x + Math.cos(angle) * radius, y + Math.sin(angle) * radius);
  };
  for (let index = 0; index < segments * (1 + overshoot); index += 1) {
    point(index / segments);
  }
  point(1);
}

/** What the install needs of a `Graphics` prototype. */
export type RoundedGraphics = Pick<
  Phaser.GameObjects.Graphics,
  | "fillCircle"
  | "strokeCircle"
  | "arc"
  | "beginPath"
  | "lineTo"
  | "fillPath"
  | "strokePath"
  | "scene"
  | "scaleX"
  | "scaleY"
>;

/**
 * The segments of a full circle of `radius` on `graphics`, at the closest
 * zoom the player can reach from here. Reads the object's own scale only:
 * no `Graphics` sits in a scaled `Container`.
 */
function segmentsOn(graphics: RoundedGraphics, radius: number): number {
  const scale = Math.max(Math.abs(graphics.scaleX), Math.abs(graphics.scaleY));
  return circleSegments(
    Math.abs(radius) * graphics.scene.cameras.main.zoom * ZOOM_HEADROOM * scale,
  );
}

/** Have every `Graphics` of `prototype` draw its circles and arcs through `writeArc`. */
export function installRoundArcs(prototype: RoundedGraphics): void {
  prototype.fillCircle = function (this: Phaser.GameObjects.Graphics, x, y, radius) {
    this.beginPath();
    writeArc(this, x, y, radius, 0, TURN, segmentsOn(this, radius));
    this.fillPath();
    return this;
  };
  prototype.strokeCircle = function (this: Phaser.GameObjects.Graphics, x, y, radius) {
    this.beginPath();
    writeArc(this, x, y, radius, 0, TURN, segmentsOn(this, radius));
    this.strokePath();
    return this;
  };
  prototype.arc = function (
    this: Phaser.GameObjects.Graphics,
    x,
    y,
    radius,
    from,
    to,
    anticlockwise = false,
    overshoot = 0,
  ) {
    const share = Math.abs(arcSpan(from, to, anticlockwise)) / TURN;
    const segments = Math.max(2, Math.ceil(segmentsOn(this, radius) * share));
    writeArc(this, x, y, radius, from, to, segments, anticlockwise, overshoot);
    return this;
  };
}
