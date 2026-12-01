import { UPHILL, type Vec2 } from "@vibewars/game-core";

import type { ArenaPalette } from "./arena-palette.js";
import type { MapStructure, RenderableLift } from "./arena-snapshot.js";
import { shapeOutline } from "./layer-surfaces.js";
import { elevationOf } from "./render-order.js";
import type { StructurePainter } from "./structure-art.js";

/**
 * A lift (#3079), as docs/art/3079-lift.md draws it: an iron frame round
 * a stone landing pad, drawn once with the map, and a plank platform hung
 * on two brass chains from its beam, drawn every frame at its height with
 * its shadow on the pad. The pad's stone is the scene's baked paving
 * (#4310); its rim and lit edge are drawn here (#4380). On its way,
 * iron bars close both its ends and a brass chevron points the way; at
 * rest its ends are open. Its colours are a transition's: `rampTop` the
 * planks, `rampPanel` the brass, `rampChevron` the iron, `slab` the
 * platform's underside.
 */

/** A lift as its art draws it: its area's box, its two heights, and its ends. */
export interface LiftFrame {
  readonly left: number;
  readonly top: number;
  readonly right: number;
  readonly bottom: number;
  /** The heights of its bottom layer and its top one. */
  readonly foot: number;
  readonly head: number;
  /** Whether it climbs east or west, so its ends are its west and east sides. */
  readonly acrossX: boolean;
  /** One CSS pixel, in world units. */
  readonly line: number;
  readonly palette: ArenaPalette;
}

/** How far the frame's beam stands over the top layer, in world units. */
const BEAM_OVER = 14;
/** How thick the platform's planks are, and how far apart. */
const PLATFORM_THICK = 4;
const PLATFORM_PLANK = 12;
/** How far apart the bars across a closed end are, and how tall. */
const BAR_EVERY = 7;
const BAR_HEIGHT = 12;
/** A chevron's half-width and height, in world units. */
const CHEVRON_HALF = 10;
const CHEVRON_RISE = 6;
/** How far under the platform's front edge the chevrons sit. */
const CHEVRON_GAP = 8;
/** Where the chains hang, as shares of the platform's width. */
const CHAINS = [0.25, 0.75] as const;
/** How wide the pad's darker rim inside the posts is, in world units, and how dark. */
const PAD_RIM = 2.5;
const PAD_RIM_ALPHA = 0.45;
/**
 * The platform's shadow on the pad: thrown away from the map's sun,
 * further the higher it hangs, and fainter: darkest at the foot (#4380,
 * #4479).
 */
export const LIFT_SHADOW = 0x000000;
const SHADOW_FOOT_ALPHA = 0.35;
const SHADOW_HEAD_ALPHA = 0.12;
/** How far the shadow's soft edge spreads past it, and how much fainter it is. */
const SHADOW_SOFT = 3;
const SHADOW_SOFT_SHARE = 0.5;

/** A lift with no state yet in the snapshot: resting at its foot, its ends open (#4380). */
export const LIFT_AT_REST: RenderableLift = { phase: "low", progress: 0 };

/** `transition`, a lift, measured for its art. */
export function liftFrame(
  structure: MapStructure,
  transition: MapStructure["transitions"][number],
  line: number,
  palette: ArenaPalette,
): LiftFrame {
  const outline = shapeOutline(transition.area);
  const xs = outline.map(({ x }) => x);
  const ys = outline.map(({ y }) => y);
  return {
    left: Math.min(...xs),
    top: Math.min(...ys),
    right: Math.max(...xs),
    bottom: Math.max(...ys),
    foot: elevationOf(transition.from, structure.ground),
    head: elevationOf(transition.to, structure.ground),
    acrossX: UPHILL[transition.uphill].x !== 0,
    line,
    palette,
  };
}

/** The platform's height `progress` of the way up. */
function heightAt(frame: LiftFrame, progress: number): number {
  return frame.foot + Math.min(1, Math.max(0, progress)) * (frame.head - frame.foot);
}

/** The platform's shadow's alpha `progress` of the way up. */
export function liftShadowAlpha(progress: number): number {
  const share = Math.min(1, Math.max(0, progress));
  return SHADOW_FOOT_ALPHA + share * (SHADOW_HEAD_ALPHA - SHADOW_FOOT_ALPHA);
}

/**
 * The pad's rim and lit edge, and the frame round it, drawn once with the
 * map over the pad's stone: a darker band inside the posts, a lit line on
 * its north and west sides, four iron posts and a beam.
 */
export function liftShaft(painter: StructurePainter, frame: LiftFrame): void {
  const { left, top, right, bottom, foot, head, line, palette } = frame;
  const [l, t, r, b] = [
    left + PAD_RIM / 2,
    top + PAD_RIM / 2,
    right - PAD_RIM / 2,
    bottom - PAD_RIM / 2,
  ];
  painter.lineStyle(PAD_RIM, palette.wallStroke, PAD_RIM_ALPHA);
  painter.lineBetween(l, t - foot, r, t - foot);
  painter.lineBetween(r, t - foot, r, b - foot);
  painter.lineBetween(r, b - foot, l, b - foot);
  painter.lineBetween(l, b - foot, l, t - foot);
  painter.lineStyle(line, palette.wallLit, 1);
  painter.lineBetween(left + PAD_RIM, top + PAD_RIM - foot, right - PAD_RIM, top + PAD_RIM - foot);
  painter.lineBetween(
    left + PAD_RIM,
    top + PAD_RIM - foot,
    left + PAD_RIM,
    bottom - PAD_RIM - foot,
  );
  const beam = head + BEAM_OVER;
  painter.lineStyle(line * 3, palette.rampChevron, 1);
  for (const [x, y] of [
    [left, top],
    [right, top],
    [left, bottom],
    [right, bottom],
  ] as const) {
    painter.lineBetween(x, y - foot, x, y - beam);
  }
  painter.lineBetween(left, top - beam, right, top - beam);
  painter.lineBetween(left, bottom - beam, right, bottom - beam);
}

/** The ends of the platform at `height`: the sides a body steps on and off by. */
function ends(frame: LiftFrame, height: number): readonly (readonly [Vec2, Vec2])[] {
  const { left, top, right, bottom } = frame;
  return frame.acrossX
    ? [
        [
          { x: left, y: top - height },
          { x: left, y: bottom - height },
        ],
        [
          { x: right, y: top - height },
          { x: right, y: bottom - height },
        ],
      ]
    : [
        [
          { x: left, y: top - height },
          { x: right, y: top - height },
        ],
        [
          { x: left, y: bottom - height },
          { x: right, y: bottom - height },
        ],
      ];
}

/**
 * The platform's shadow on the pad, `progress` of the way up: `shadow`,
 * where the sun throws it from the top, scaled to how far up it is, kept
 * on the pad, a fainter soft edge round it. None where it would fall
 * under the platform.
 */
function platformShadow(
  painter: StructurePainter,
  frame: LiftFrame,
  shadow: Vec2,
  progress: number,
): void {
  const { left, top, right, bottom, foot } = frame;
  const risen = Math.min(1, Math.max(0, progress));
  const dx = shadow.x * risen;
  const dy = shadow.y * risen;
  if (Math.hypot(dx, dy) < 0.5) {
    return;
  }
  const alpha = liftShadowAlpha(progress);
  for (const [spread, share] of [
    [0, 1],
    [SHADOW_SOFT, SHADOW_SOFT_SHARE],
  ] as const) {
    const x = Math.max(left, left + dx - spread);
    const y = Math.max(top, top + dy - spread);
    const width = Math.min(right, right + dx + spread) - x;
    const depth = Math.min(bottom, bottom + dy + spread) - y;
    if (width <= 0 || depth <= 0) {
      continue;
    }
    painter.fillStyle(LIFT_SHADOW, alpha * share);
    painter.fillRect(x, y - foot, width, depth);
  }
}

/**
 * The platform where `lift` has it, drawn every frame: its shadow on the
 * pad, `shadow` from it at the top of its rise (none for zero), its chains from the beam, its underside and planks; on its way, bars across both ends and a
 * chevron the way it goes.
 */
export function liftPlatform(
  painter: StructurePainter,
  frame: LiftFrame,
  lift: RenderableLift,
  shadow: Vec2,
): void {
  const { left, top, right, bottom, head, line, palette } = frame;
  const height = heightAt(frame, lift.progress);
  const beam = head + BEAM_OVER;
  const middle = (top + bottom) / 2;
  platformShadow(painter, frame, shadow, lift.progress);
  painter.lineStyle(line * 1.5, palette.rampPanel, 1);
  for (const share of CHAINS) {
    const x = left + share * (right - left);
    painter.lineBetween(x, middle - beam, x, middle - height);
  }
  painter.fillStyle(palette.slab, 1);
  painter.fillRect(left, bottom - height, right - left, PLATFORM_THICK);
  painter.fillStyle(palette.rampTop, 1);
  painter.fillRect(left, top - height, right - left, bottom - top);
  painter.lineStyle(line, palette.slab, 1);
  if (frame.acrossX) {
    for (let y = top + PLATFORM_PLANK; y < bottom; y += PLATFORM_PLANK) {
      painter.lineBetween(left, y - height, right, y - height);
    }
  } else {
    for (let x = left + PLATFORM_PLANK; x < right; x += PLATFORM_PLANK) {
      painter.lineBetween(x, top - height, x, bottom - height);
    }
  }
  if (lift.phase === "low" || lift.phase === "high") {
    return;
  }
  // Each end closed: a dashed iron gate across it, as the study's plan
  // view, its bars standing up from it where an end runs east to west.
  for (const [from, to] of ends(frame, height)) {
    const length = Math.hypot(to.x - from.x, to.y - from.y);
    const bars = Math.max(2, Math.round(length / BAR_EVERY));
    const at = (k: number): Vec2 => ({
      x: from.x + ((to.x - from.x) * k) / bars,
      y: from.y + ((to.y - from.y) * k) / bars,
    });
    painter.lineStyle(line * 4, palette.rampChevron, 1);
    for (let k = 0; k < bars; k += 2) {
      const [a, b] = [at(k), at(k + 1)];
      painter.lineBetween(a.x, a.y, b.x, b.y);
    }
    painter.lineStyle(line * 2, palette.rampChevron, 1);
    for (let k = 0; k <= bars; k += 1) {
      const bar = at(k);
      painter.lineBetween(bar.x, bar.y, bar.x, bar.y - BAR_HEIGHT);
    }
    painter.lineBetween(from.x, from.y - BAR_HEIGHT, to.x, to.y - BAR_HEIGHT);
  }
  // A brass chevron pair on the pad, under the platform's front edge,
  // tips the way it goes: where no rider stands over it.
  const way = lift.phase === "rising" ? -1 : 1;
  const centre = { x: (left + right) / 2, y: bottom - height + PLATFORM_THICK + CHEVRON_GAP };
  painter.lineStyle(line * 3, palette.rampPanel, 1);
  for (const offset of [0, CHEVRON_RISE + 2]) {
    const tip = { x: centre.x, y: centre.y + offset + (way < 0 ? 0 : CHEVRON_RISE) };
    const arms = tip.y - way * CHEVRON_RISE;
    for (const side of [-1, 1]) {
      painter.lineBetween(tip.x + side * CHEVRON_HALF, arms, tip.x, tip.y);
    }
  }
}
