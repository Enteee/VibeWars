import { polygonCentre, type Vec2 } from "@vibewars/game-core";
import type { GateLook } from "@vibewars/game-maps/schema";

import type { ArenaPalette } from "./arena-palette.js";
import { GATE_DOOR_LOOK, GATE_PORTCULLIS_LOOK, SHRINE_DOOR_LOOK } from "./arena-palette.js";
import { teamColour, type RenderableShape } from "./arena-snapshot.js";
import type { DecorCommand } from "./decor-art.js";
import type { Team } from "./flag-objects.js";
import { southFacingEdges } from "./layer-surfaces.js";
import { shapeMark } from "./objective-art.js";

/**
 * A gate's door (#3061, #3053), drawn through one lookup keyed by whether
 * it is open, as a switch's mark is (`switch-mark.ts`). They differ in
 * shape, not only in colour (docs/art/visual-style.md, "Door, open and
 * closed"): shut, an oak door at wall height in an iron frame, banded and
 * knobbed; open, its two leaves swung back flat against the walls either
 * side, over a dark sill where it closes.
 */

/** The few drawing calls a door needs, in Phaser `Graphics` terms: colours are 0xRRGGBB. */
export interface GatePainter {
  save(): void;
  restore(): void;
  translateCanvas(x: number, y: number): void;
  fillStyle(colour: number, alpha: number): void;
  lineStyle(width: number, colour: number, alpha: number): void;
  fillShape(shape: RenderableShape): void;
  strokeShape(shape: RenderableShape): void;
  /** `shape` stacked from its base up to `height`: a box's front face. */
  fillColumn(shape: RenderableShape, height: number, colour: number): void;
  lineBetween(x1: number, y1: number, x2: number, y2: number): void;
}

/** Where and how a door draws: on its layer, translated to its base. */
export interface GateFrame {
  /** How tall the shut door stands: a wall's height, or 0 on a flat map. */
  readonly height: number;
  /** One CSS pixel, in world units. */
  readonly line: number;
  /** Its door colours, as `doorPalette` gives them, lit for where it stands. */
  readonly palette: Pick<ArenaPalette, "wallTop" | "wallFace" | "wallStroke" | "wallLit">;
  /**
   * How far an opening drawbridge has folded down (#4527), or the shrine
   * door sunk (#4554), 0 to 1; 1 for every other look.
   */
  readonly fold: number;
}

export type GateArt = (painter: GatePainter, wall: RenderableShape, frame: GateFrame) => void;

/** `palette` with its wall colours turned into a door's, for `litStructurePalette` to light. */
export function doorPalette(palette: ArenaPalette): ArenaPalette {
  return {
    ...palette,
    wallTop: GATE_DOOR_LOOK.body,
    wallFace: GATE_DOOR_LOOK.face,
    wallStroke: GATE_DOOR_LOOK.edge,
    wallLit: GATE_DOOR_LOOK.lit,
  };
}

/** `palette` with its wall colours turned into the shrine door's pale stone (#4554). */
function shrineDoorPalette(palette: ArenaPalette): ArenaPalette {
  return {
    ...palette,
    wallTop: SHRINE_DOOR_LOOK.body,
    wallFace: SHRINE_DOOR_LOOK.face,
    wallStroke: SHRINE_DOOR_LOOK.edge,
    wallLit: SHRINE_DOOR_LOOK.lit,
  };
}

/**
 * `palette` as a gate of `look` is coloured, for `litStructurePalette` to
 * light: a door's and a drawbridge's oak (#4527), the shrine door's pale
 * stone (#4554), the map's own stone for the rest.
 */
export function gatePalette(look: GateLook, palette: ArenaPalette): ArenaPalette {
  switch (look) {
    case "door":
    case "drawbridge":
      return doorPalette(palette);
    case "shrine-door":
      return shrineDoorPalette(palette);
    default:
      return palette;
  }
}

/** How wide a door's lit top edge and its iron frame are, in CSS pixels. */
const LIT_WIDTH = 2;
const FRAME_WIDTH = 2;
/** How thick a swung leaf is, and how tall against the wall's height. */
const LEAF_THICKNESS = 3;
const LEAF_RISE = 0.9;
const SILL_ALPHA = 0.55;

/** `wall`'s long side, as a rect's two ends and its width across: `undefined` for a polygon. */
function doorAxis(
  wall: RenderableShape,
): { readonly along: "x" | "y"; readonly length: number; readonly across: number } | undefined {
  if (wall.kind !== "rect") {
    return undefined;
  }
  return wall.height >= wall.width
    ? { along: "y", length: wall.height, across: wall.width }
    : { along: "x", length: wall.width, across: wall.height };
}

/**
 * Lines across `wall`'s top at `shares` of its length: the iron bands, or
 * the planks' seams. `reach` is how far across they run from its north or
 * west side, as a share of its width.
 */
function across(
  painter: GatePainter,
  wall: RenderableShape,
  shares: readonly number[],
  reach = 1,
): void {
  if (wall.kind !== "rect") {
    return;
  }
  const { x, y, width, height } = wall;
  for (const share of shares) {
    if (height >= width) {
      painter.lineBetween(x, y + height * share, x + width * reach, y + height * share);
    } else {
      painter.lineBetween(x + width * share, y, x + width * share, y + height * reach);
    }
  }
}

/** The solid door: oak front and top, iron bands and frame, its lit edge, a brass knob. */
const shut: GateArt = (painter, wall, { height, line, palette }) => {
  if (height > 0) {
    painter.fillColumn(wall, height, palette.wallFace);
    // Its bands run on round the front face too.
    painter.lineStyle(line * FRAME_WIDTH, GATE_DOOR_LOOK.band, 1);
    for (const { from, to } of southFacingEdges(wall)) {
      for (const share of [0.25, 0.75]) {
        painter.lineBetween(from.x, from.y - height * share, to.x, to.y - height * share);
      }
    }
  }
  painter.save();
  painter.translateCanvas(0, -height);
  painter.fillStyle(palette.wallTop, 1);
  painter.fillShape(wall);
  painter.lineStyle(line, GATE_DOOR_LOOK.face, 1);
  across(painter, wall, [0.5]);
  painter.lineStyle(line * FRAME_WIDTH, GATE_DOOR_LOOK.band, 1);
  across(painter, wall, [0.12, 0.88]);
  painter.lineStyle(line * FRAME_WIDTH, palette.wallStroke, 1);
  painter.strokeShape(wall);
  if (height > 0) {
    painter.lineStyle(line * LIT_WIDTH, palette.wallLit, 1);
    for (const { from, to } of southFacingEdges(wall)) {
      painter.lineBetween(from.x, from.y, to.x, to.y);
    }
  }
  if (wall.kind === "rect") {
    painter.fillStyle(GATE_DOOR_LOOK.knob, 1);
    painter.fillShape(knobOf(wall));
  }
  painter.restore();
};

/** The knob, a small brass square beside the leaves' meeting line. */
function knobOf(wall: RenderableShape & { kind: "rect" }): RenderableShape {
  const size = Math.min(wall.width, wall.height) * 0.3;
  const { x, y } = { x: wall.x + wall.width / 2, y: wall.y + wall.height / 2 };
  return wall.height >= wall.width
    ? { kind: "rect", x: x - size / 2, y: y + size * 0.4, width: size, height: size }
    : { kind: "rect", x: x + size * 0.4, y: y - size / 2, width: size, height: size };
}

/** Where the two leaves lie swung open: thin slabs flat along the walls beyond each end. */
export function openLeaves(wall: RenderableShape): readonly RenderableShape[] {
  const axis = doorAxis(wall);
  if (axis === undefined || wall.kind !== "rect") {
    return [];
  }
  const leaf = axis.length / 2;
  // On the camera's side of the wall line, so the leaves are seen.
  return axis.along === "y"
    ? [
        {
          kind: "rect",
          x: wall.x + wall.width,
          y: wall.y - leaf,
          width: LEAF_THICKNESS,
          height: leaf,
        },
        {
          kind: "rect",
          x: wall.x + wall.width,
          y: wall.y + wall.height,
          width: LEAF_THICKNESS,
          height: leaf,
        },
      ]
    : [
        {
          kind: "rect",
          x: wall.x - leaf,
          y: wall.y + wall.height,
          width: leaf,
          height: LEAF_THICKNESS,
        },
        {
          kind: "rect",
          x: wall.x + wall.width,
          y: wall.y + wall.height,
          width: leaf,
          height: LEAF_THICKNESS,
        },
      ];
}

/** Swung aside: a dark sill where it closes, iron jambs at its ends, and its leaves against the walls. */
const open: GateArt = (painter, wall, { height, line, palette }) => {
  painter.fillStyle(GATE_DOOR_LOOK.sill, SILL_ALPHA);
  painter.fillShape(wall);
  painter.lineStyle(line * FRAME_WIDTH, palette.wallStroke, 1);
  across(painter, wall, [0, 1]);
  const rise = height * LEAF_RISE;
  for (const leaf of openLeaves(wall)) {
    if (rise > 0) {
      painter.fillColumn(leaf, rise, palette.wallFace);
    }
    painter.save();
    painter.translateCanvas(0, -rise);
    painter.fillStyle(palette.wallTop, 1);
    painter.fillShape(leaf);
    painter.lineStyle(line, palette.wallStroke, 1);
    painter.strokeShape(leaf);
    painter.restore();
  }
};

/** How far apart a portcullis' bars stand, in world units; how high it hangs raised. */
const BAR_EVERY = 6;
const RAISED = 0.6;

/** Shares of `wall`'s length a bar stands at, `BAR_EVERY` apart. */
function bars(wall: RenderableShape): readonly number[] {
  const length = doorAxis(wall)?.length ?? 0;
  const count = Math.max(2, Math.floor(length / BAR_EVERY));
  return Array.from({ length: count - 1 }, (_, at) => (at + 1) / count);
}

/** A portcullis' iron grid over `wall`'s top: bars across, a rail along, a stroke round. */
function grid(painter: GatePainter, wall: RenderableShape, line: number): void {
  painter.lineStyle(line * FRAME_WIDTH, GATE_PORTCULLIS_LOOK.iron, 1);
  across(painter, wall, bars(wall));
  painter.lineStyle(line, GATE_PORTCULLIS_LOOK.ironShade, 1);
  painter.strokeShape(wall);
}

/** How long a shut portcullis' spiked tips are; how far into the gap an open one's bars hang. */
const SPIKE = 3;
const STUB = 0.25;

/** Points `BAR_EVERY` apart along `wall`'s camera-facing edges, their ends left out. */
function alongFront(wall: RenderableShape): readonly Vec2[] {
  const points: Vec2[] = [];
  for (const { from, to } of southFacingEdges(wall)) {
    const length = Math.hypot(to.x - from.x, to.y - from.y);
    const count = Math.max(2, Math.floor(length / BAR_EVERY));
    for (let at = 1; at < count; at += 1) {
      points.push({
        x: from.x + ((to.x - from.x) * at) / count,
        y: from.y + ((to.y - from.y) * at) / count,
      });
    }
  }
  return points;
}

/**
 * Down: the dark through the arch, and the iron grid in it, its bars
 * running down the front face to spiked tips. The grid fills its
 * footprint on its layer too (#3644), framed and lit, so it reads shut
 * where a tunnel's cover hides its face and top.
 */
const portcullisShut: GateArt = (painter, wall, { height, line, palette }) => {
  if (height > 0) {
    painter.fillColumn(wall, height, GATE_PORTCULLIS_LOOK.dark);
    painter.lineStyle(line * FRAME_WIDTH, GATE_PORTCULLIS_LOOK.iron, 1);
    for (const { x, y } of alongFront(wall)) {
      painter.lineBetween(x, y - height, x, y - line * 2);
    }
    for (const { from, to } of southFacingEdges(wall)) {
      for (const share of [0.3, 0.7]) {
        painter.lineBetween(from.x, from.y - height * share, to.x, to.y - height * share);
      }
    }
  }
  painter.lineStyle(line * FRAME_WIDTH, GATE_PORTCULLIS_LOOK.iron, 1);
  across(painter, wall, bars(wall));
  painter.strokeShape(wall);
  painter.lineStyle(line * LIT_WIDTH, palette.wallLit, 1);
  for (const { from, to } of southFacingEdges(wall)) {
    painter.lineBetween(from.x, from.y, to.x, to.y);
  }
  painter.fillStyle(GATE_PORTCULLIS_LOOK.iron, 1);
  for (const { x, y } of alongFront(wall)) {
    painter.fillShape({
      kind: "polygon",
      points: [
        { x: x - SPIKE / 2, y: y - SPIKE },
        { x: x + SPIKE / 2, y: y - SPIKE },
        { x, y },
      ],
    });
  }
  if (height === 0) {
    return;
  }
  painter.save();
  painter.translateCanvas(0, -height);
  painter.fillStyle(GATE_PORTCULLIS_LOOK.dark, 1);
  painter.fillShape(wall);
  grid(painter, wall, line);
  painter.lineStyle(line * LIT_WIDTH, palette.wallLit, 1);
  for (const { from, to } of southFacingEdges(wall)) {
    painter.lineBetween(from.x, from.y, to.x, to.y);
  }
  painter.restore();
};

/**
 * The part of `wall` that, lifted `lift` up the screen, lies north of
 * its own footprint (#3644): all of it for a gate shallower than the
 * lift, the north end of a strip deeper than it. A polygon is lifted
 * whole.
 */
function hungAbove(wall: RenderableShape, lift: number): RenderableShape {
  if (wall.kind !== "rect") {
    return wall;
  }
  return { ...wall, height: Math.min(wall.height, lift) };
}

/**
 * Up: a dark opening in a lit stone frame, its jambs and sills, and
 * the grid hung above the lintel. In the gap only its bars' bottom ends
 * show, a stub on its north or west side (#3644), and none of the hung
 * grid falls back on it, so its footprint alone reads open, and where
 * it drops.
 */
const portcullisOpen: GateArt = (painter, wall, { height, line, palette }) => {
  painter.fillStyle(GATE_PORTCULLIS_LOOK.dark, 1);
  painter.fillShape(wall);
  painter.lineStyle(line * FRAME_WIDTH, GATE_PORTCULLIS_LOOK.iron, 1);
  across(painter, wall, bars(wall), STUB);
  painter.lineStyle(line * LIT_WIDTH, palette.wallLit, 1);
  painter.strokeShape(wall);
  if (height === 0) {
    return;
  }
  const lift = height * (1 + RAISED);
  painter.save();
  painter.translateCanvas(0, -lift);
  grid(painter, hungAbove(wall, lift), line);
  painter.restore();
};

/** Open, a secret passage is a dark opening in the rock, its jambs shaded. */
const secretOpen: GateArt = (painter, wall, { line, palette }) => {
  painter.fillStyle(GATE_PORTCULLIS_LOOK.dark, 1);
  painter.fillShape(wall);
  painter.lineStyle(line * FRAME_WIDTH, palette.wallFace, 1);
  across(painter, wall, [0, 1]);
};

/** How far a drawbridge's ditch reaches across its gap, each side, in world units (#4527). */
const DITCH_REACH = 32;
/** How far above the raised leaf its chains run to the windlass, against the wall's height. */
const CHAIN_RISE = 0.35;
/** The planks' seams along a lowered leaf, as shares of its gap. */
const PLANKS = [0.2, 0.4, 0.6, 0.8];

/**
 * The ditch under a drawbridge (#4527): its gap, widened across by `near`
 * on its north or west side and `far` on its south or east one, where the
 * leaf falls.
 */
function ditchOf(wall: RenderableShape, near: number, far: number): RenderableShape {
  if (wall.kind !== "rect") {
    return wall;
  }
  const { x, y, width, height } = wall;
  return height >= width
    ? { kind: "rect", x: x - near, y, width: width + near + far, height }
    : { kind: "rect", x, y: y - near, width, height: height + near + far };
}

/**
 * Where a lowered drawbridge lies (#4582): its deck across the ditch, and
 * the edge its leaf lands on, the south or east one. `undefined` for a
 * gate that is not a rect.
 */
export function drawbridgeLanding(
  wall: RenderableShape,
): { readonly deck: RenderableShape; readonly edge: readonly [Vec2, Vec2] } | undefined {
  const deck = ditchOf(wall, DITCH_REACH, DITCH_REACH);
  if (wall.kind !== "rect" || deck.kind !== "rect") {
    return undefined;
  }
  const { x, y, width, height } = deck;
  const right = x + width;
  const bottom = y + height;
  // A gap taller than wide is crossed west to east, as `ditchOf` widens it.
  const edge: readonly [Vec2, Vec2] =
    wall.height >= wall.width
      ? [
          { x: right, y },
          { x: right, y: bottom },
        ]
      : [
          { x, y: bottom },
          { x: right, y: bottom },
        ];
  return { deck, edge };
}

/** What this client has seen of one gate (#4582). */
export interface GateSeen {
  readonly open: boolean;
  /** When it opened, seconds; `undefined` while shut, and for one first seen open. */
  readonly openedAt: number | undefined;
  /** Whether it has finished opening: `fold` seconds after `openedAt`, or at once if first seen open. */
  readonly landed: boolean;
}

/**
 * `seen` brought up to `open` at `now` (#4582): a gate that opens is timed
 * from now and lands `fold` seconds on; one first seen open is already
 * down, with no fold, dust or BANG to show. `seen` itself while nothing changed.
 */
export function observeGate(
  seen: GateSeen | undefined,
  open: boolean,
  now: number,
  fold: number,
): GateSeen {
  if (seen === undefined) {
    return { open, openedAt: undefined, landed: open };
  }
  if (open !== seen.open) {
    return { open, openedAt: open ? now : undefined, landed: open && fold <= 0 };
  }
  if (seen.landed || seen.openedAt === undefined || now - seen.openedAt < fold) {
    return seen;
  }
  return { ...seen, landed: true };
}

/** The chains from the leaf's top to its windlass: taut up, or slack once it is down. */
function chains(painter: GatePainter, wall: RenderableShape, top: number, rise: number): void {
  if (wall.kind !== "rect") {
    return;
  }
  const { x, y, width, height } = wall;
  for (const share of [0.15, 0.85]) {
    const at =
      height >= width
        ? { x: x + width / 2, y: y + height * share }
        : { x: x + width * share, y: y + height / 2 };
    painter.lineBetween(at.x, at.y - top, at.x, at.y - top - rise);
  }
}

/**
 * Raised (#4527, docs/art/4517-canyon-chamber-study.md §1): the dark
 * ditch, and over it the oak leaf upright in the gap, banded, its planks'
 * seams on its top, the chains taut up to the windlass.
 */
const drawbridgeShut: GateArt = (painter, wall, { height, line, palette }) => {
  painter.fillStyle(GATE_DOOR_LOOK.sill, 1);
  painter.fillShape(ditchOf(wall, DITCH_REACH, DITCH_REACH));
  if (height > 0) {
    painter.fillColumn(wall, height, palette.wallFace);
    painter.lineStyle(line * FRAME_WIDTH, GATE_DOOR_LOOK.band, 1);
    for (const { from, to } of southFacingEdges(wall)) {
      for (const share of [0.3, 0.7]) {
        painter.lineBetween(from.x, from.y - height * share, to.x, to.y - height * share);
      }
    }
  }
  painter.save();
  painter.translateCanvas(0, -height);
  painter.fillStyle(palette.wallTop, 1);
  painter.fillShape(wall);
  painter.lineStyle(line, GATE_DOOR_LOOK.face, 1);
  across(painter, wall, PLANKS);
  painter.lineStyle(line * FRAME_WIDTH, palette.wallStroke, 1);
  painter.strokeShape(wall);
  painter.restore();
  if (height > 0) {
    painter.lineStyle(line * FRAME_WIDTH, GATE_DOOR_LOOK.band, 1);
    chains(painter, wall, height, height * CHAIN_RISE);
  }
};

/**
 * Lowered (#4527): the leaf laid across the ditch, a plank deck the way
 * one walks, iron-banded, its lit edge warm, the chains slack. While
 * `fold` is short of 1 the leaf is still coming down: as high as it has
 * left to fall, as far across as it has come.
 */
const drawbridgeOpen: GateArt = (painter, wall, { height, line, palette, fold }) => {
  painter.fillStyle(GATE_DOOR_LOOK.sill, 1);
  painter.fillShape(ditchOf(wall, DITCH_REACH, DITCH_REACH));
  const rise = height * (1 - fold);
  const leaf = ditchOf(wall, 0, DITCH_REACH * fold);
  const deck = fold === 1 ? ditchOf(wall, DITCH_REACH, DITCH_REACH) : leaf;
  if (rise > 0) {
    painter.fillColumn(wall, rise, palette.wallFace);
  }
  painter.save();
  painter.translateCanvas(0, -rise);
  painter.fillStyle(palette.wallTop, 1);
  painter.fillShape(deck);
  painter.lineStyle(line, GATE_DOOR_LOOK.face, 1);
  across(painter, deck, PLANKS);
  painter.lineStyle(line * FRAME_WIDTH, GATE_DOOR_LOOK.band, 1);
  painter.strokeShape(deck);
  painter.lineStyle(line * LIT_WIDTH, palette.wallLit, 1);
  for (const { from, to } of southFacingEdges(deck)) {
    painter.lineBetween(from.x, from.y, to.x, to.y);
  }
  painter.restore();
  if (height > 0) {
    painter.lineStyle(line * FRAME_WIDTH, GATE_DOOR_LOOK.band, 1);
    chains(painter, wall, rise, height * CHAIN_RISE * (1 - fold) + height * 0.1);
  }
};

/** The inlay's ring: a regular polygon this many sided, as wide as this share of the face's height. */
const RING_SIDES = 12;
const RING_SHARE = 0.22;
/** How high up the slab's front face the cross's arm and the ring sit, as a share of its height. */
const INLAY_AT = 0.6;
/** How far along the face the cross's arm runs either side of its middle, as a share of its width. */
const ARM_SHARE = 0.25;

/**
 * The shrine door's gold inlay (#4554) on the front face of a slab
 * `rise` tall standing on `wall`: a cross, upright through the middle,
 * its arm across, and a ring round where they meet.
 */
function inlay(painter: GatePainter, wall: RenderableShape, rise: number, line: number): void {
  painter.lineStyle(line * FRAME_WIDTH, SHRINE_DOOR_LOOK.gold, 1);
  for (const { from, to } of southFacingEdges(wall)) {
    const middle = { x: (from.x + to.x) / 2, y: (from.y + to.y) / 2 - rise * INLAY_AT };
    const arm = Math.hypot(to.x - from.x, to.y - from.y) * ARM_SHARE;
    painter.lineBetween(
      middle.x,
      (from.y + to.y) / 2 - rise * 0.15,
      middle.x,
      middle.y - rise * 0.3,
    );
    painter.lineBetween(middle.x - arm, middle.y, middle.x + arm, middle.y);
    const radius = rise * RING_SHARE;
    painter.strokeShape({
      kind: "polygon",
      points: Array.from({ length: RING_SIDES }, (_, k) => ({
        x: middle.x + radius * Math.cos((2 * Math.PI * k) / RING_SIDES),
        y: middle.y + radius * Math.sin((2 * Math.PI * k) / RING_SIDES),
      })),
    });
  }
}

/** The shrine door's slab, `rise` tall: its stone front, the inlay on it, its top, its lit edge. */
function slab(
  painter: GatePainter,
  wall: RenderableShape,
  rise: number,
  line: number,
  palette: GateFrame["palette"],
): void {
  if (rise > 0) {
    painter.fillColumn(wall, rise, palette.wallFace);
    inlay(painter, wall, rise, line);
  }
  painter.save();
  painter.translateCanvas(0, -rise);
  painter.fillStyle(palette.wallTop, 1);
  painter.fillShape(wall);
  painter.lineStyle(line, SHRINE_DOOR_LOOK.gold, 1);
  across(painter, wall, [0.5]);
  painter.lineStyle(line * FRAME_WIDTH, palette.wallStroke, 1);
  painter.strokeShape(wall);
  if (rise > 0) {
    painter.lineStyle(line * LIT_WIDTH, palette.wallLit, 1);
    for (const { from, to } of southFacingEdges(wall)) {
      painter.lineBetween(from.x, from.y, to.x, to.y);
    }
  }
  painter.restore();
}

/** Shut (#4554): the pale slab at wall height, gold-inlaid. */
const shrineDoorShut: GateArt = (painter, wall, { height, line, palette }) => {
  slab(painter, wall, height, line, palette);
};

/**
 * Open (#4554): the dark doorway between its stone jambs, and while
 * `fold` is short of 1 the slab still sinking into it, as tall as it has
 * left to sink.
 */
const shrineDoorOpen: GateArt = (painter, wall, { height, line, palette, fold }) => {
  painter.fillStyle(SHRINE_DOOR_LOOK.dark, 1);
  painter.fillShape(wall);
  painter.lineStyle(line * FRAME_WIDTH, palette.wallStroke, 1);
  across(painter, wall, [0, 1]);
  const rise = height * (1 - fold);
  if (rise > 0) {
    slab(painter, wall, rise, line, palette);
  }
};

/**
 * A gate's look (#3068), by whether it stands open. Shut, a secret
 * passage is the very rock wall it hides in, so it has no art of its
 * own: it draws as the map's walls do.
 */
export const GATE_ART: {
  readonly shut: Readonly<Record<Exclude<GateLook, "secret">, GateArt>>;
  readonly open: Readonly<Record<GateLook, GateArt>>;
} = {
  shut: {
    door: shut,
    portcullis: portcullisShut,
    drawbridge: drawbridgeShut,
    "shrine-door": shrineDoorShut,
  },
  open: {
    door: open,
    portcullis: portcullisOpen,
    secret: secretOpen,
    drawbridge: drawbridgeOpen,
    "shrine-door": shrineDoorOpen,
  },
};

/** The few drawing calls a team's shape needs (#4393), in Phaser `Graphics` terms. */
export interface MarkPainter {
  fillStyle(colour: number, alpha: number): void;
  lineStyle(width: number, colour: number, alpha: number): void;
  fillPoints(points: Vec2[], closeShape: boolean): void;
  strokePoints(points: Vec2[], closeShape: boolean): void;
}

/** The few drawing calls a pressure plate needs, in Phaser `Graphics` terms. */
export interface PlatePainter extends MarkPainter {
  fillEllipse(x: number, y: number, width: number, height: number): void;
  strokeEllipse(x: number, y: number, width: number, height: number): void;
}

/** A plate's stone disc, in world units, and how far it sinks held. */
const PLATE_WIDTH = 30;
const PLATE_DEPTH = 12;
const PLATE_LIFT = 3;
/** A team's shape on a plate's face, and on the gate it opens (#4393), at zoom 1. */
const PLATE_SHAPE = 11;
const GATE_SHAPE = 9;

/** `commands`, a team's shape as `shapeMark` gives it, outlined `line` wide. */
function paintShape(painter: MarkPainter, commands: readonly DecorCommand[], line: number): void {
  for (const command of commands) {
    if (command.kind === "poly") {
      painter.fillStyle(command.colour, command.alpha);
      painter.fillPoints([...command.points], true);
    } else if (command.kind === "outline") {
      painter.lineStyle(line, command.colour, command.alpha);
      painter.strokePoints([...command.points], true);
    }
  }
}

/**
 * A gate's pressure plate (#3053): a stone disc with a front face, standing
 * proud; held, it sinks flush, its face gone, and its ring turns brass. A
 * plate only one team may press (#4393) wears that team's shape on its
 * face and its colour on its ring, held or not.
 */
export function paintPlate(
  painter: PlatePainter,
  at: { x: number; y: number },
  held: boolean,
  line: number,
  team: Team | undefined,
): void {
  const { x, y } = at;
  if (!held) {
    painter.fillStyle(GATE_DOOR_LOOK.plateFace, 1);
    painter.fillEllipse(x, y, PLATE_WIDTH, PLATE_DEPTH);
  }
  const top = held ? y : y - PLATE_LIFT;
  painter.fillStyle(held ? GATE_DOOR_LOOK.plateHeld : GATE_DOOR_LOOK.plate, 1);
  painter.fillEllipse(x, top, PLATE_WIDTH, PLATE_DEPTH);
  painter.lineStyle(line, GATE_DOOR_LOOK.plateOutline, 1);
  painter.strokeEllipse(x, top, PLATE_WIDTH, PLATE_DEPTH);
  const ring =
    team !== undefined ? teamColour(team) : held ? GATE_DOOR_LOOK.knob : GATE_DOOR_LOOK.plateFace;
  painter.lineStyle(line * (held || team !== undefined ? 2 : 1), ring, 1);
  painter.strokeEllipse(x, top, PLATE_WIDTH * 0.55, PLATE_DEPTH * 0.55);
  if (team !== undefined) {
    paintShape(painter, shapeMark(team, { x, y: top }, PLATE_SHAPE), line);
  }
}

/** Where a gate's team mark goes (#4393): the middle of its door or barrier. */
export function gateCentre(wall: RenderableShape): Vec2 {
  return wall.kind === "rect"
    ? { x: wall.x + wall.width / 2, y: wall.y + wall.height / 2 }
    : polygonCentre(wall.points);
}

/**
 * The shape of the team whose plate opens a gate (#4393), small, at `at`
 * on its door or barrier: so a player sees whose side it is for.
 */
export function paintGateTeamMark(painter: MarkPainter, at: Vec2, team: Team, line: number): void {
  paintShape(painter, shapeMark(team, at, GATE_SHAPE), line);
}
