import type { Vec2 } from "@vibewars/game-core";

import type { RenderableShape } from "./arena-snapshot.js";
import type { StonePainter } from "./breakable-mark.js";
import { shapeOutline } from "./layer-surfaces.js";

/**
 * Station 10's target (#4527, docs/art/4517-canyon-chamber-study.md §2):
 * a round bullseye on an oak post with a crossbar, roped to the drawbridge
 * it lowers. The rope is the proof it belongs to the bridge. Felled, it
 * turns on its post with a pale-gold flash and its rope goes slack.
 */

export const TARGET_LOOK = {
  cream: 0xf1e6c8,
  red: 0xb8322a,
  oak: 0x7a4e26,
  oakFace: 0x4a2f17,
  rope: 0xc9a26a,
  flash: 0xfff1cc,
} as const;

/** How long the felled target's flash shows, in seconds. */
export const TARGET_FLASH_SECONDS = 0.6;
/** How far the felled target turns on its post, in radians: 25°. */
const TARGET_TURN = (25 * Math.PI) / 180;
/** How tall the post stands, against a wall's height: 1.3 bodies (study §2). */
const POST_RISE = 1.3;
/** The post's width, and the disc's, against its footprint's. */
const POST_WIDTH = 0.3;
const DISC_WIDTH = 1.5;
/** Where along the rope it is tied on the bridge's side, above the ground. */
const ROPE_LIFT = 0.6;
/** How many dashes a slack rope is drawn in, and how far it sags against its length. */
const SLACK_DASHES = 9;
const SLACK_SAG = 0.12;

/** Where and how the target draws: on its layer, translated to its base. */
export interface TargetFrame {
  /** A wall's height, or 0 on a flat map. */
  readonly height: number;
  /** One CSS pixel, in world units. */
  readonly line: number;
}

/**
 * The target standing, or felled `fellAge` seconds ago (`Infinity` long
 * since, or under reduced motion: its flash gone at once). `rope` is the
 * bridge's middle it is roped to, if any.
 */
export function paintTarget(
  painter: StonePainter,
  wall: RenderableShape,
  rope: Vec2 | undefined,
  fellAge: number | undefined,
  { height, line }: TargetFrame,
): void {
  const corners = shapeOutline(wall);
  const xs = corners.map(({ x }) => x);
  const ys = corners.map(({ y }) => y);
  const foot = {
    x: (Math.min(...xs) + Math.max(...xs)) / 2,
    y: (Math.min(...ys) + Math.max(...ys)) / 2,
  };
  const size = Math.max(...xs) - Math.min(...xs);
  const rise = Math.max(height, size) * POST_RISE;
  const post = size * POST_WIDTH;
  const felled = fellAge !== undefined;
  const top = { x: foot.x, y: foot.y - rise };
  if (rope !== undefined) {
    const tied = { x: rope.x, y: rope.y - height * ROPE_LIFT };
    painter.lineStyle(line * 1.5, TARGET_LOOK.rope, 1);
    if (felled) {
      // Slack: dashed, sagging between its ends.
      const sag = Math.hypot(tied.x - top.x, tied.y - top.y) * SLACK_SAG;
      for (let dash = 0; dash < SLACK_DASHES; dash += 1) {
        const from = dash / SLACK_DASHES;
        const to = (dash + 0.5) / SLACK_DASHES;
        const at = (t: number): Vec2 => ({
          x: top.x + (tied.x - top.x) * t,
          y: top.y + (tied.y - top.y) * t + sag * 4 * t * (1 - t),
        });
        const a = at(from);
        const b = at(to);
        painter.lineBetween(a.x, a.y, b.x, b.y);
      }
    } else {
      painter.lineBetween(top.x, top.y, tied.x, tied.y);
    }
  }
  painter.fillColumn(
    { kind: "rect", x: foot.x - post / 2, y: foot.y - post / 2, width: post, height: post },
    rise,
    TARGET_LOOK.oakFace,
  );
  painter.lineStyle(line * 2, TARGET_LOOK.oak, 1);
  const bar = size * DISC_WIDTH * 0.6;
  painter.lineBetween(top.x - bar, top.y + size * 0.6, top.x + bar, top.y + size * 0.6);
  // The disc faces the camera; felled, it turns on its post, narrower.
  const across = size * DISC_WIDTH * (felled ? Math.cos(TARGET_TURN) : 1);
  const up = size * DISC_WIDTH;
  const shift = felled ? size * 0.2 : 0;
  const rings = [TARGET_LOOK.cream, TARGET_LOOK.red, TARGET_LOOK.cream, TARGET_LOOK.red];
  rings.forEach((colour, ring) => {
    const share = 1 - ring / rings.length;
    painter.fillStyle(colour, 1);
    painter.fillEllipse(top.x + shift, top.y, across * share, up * share);
  });
  if (felled && fellAge < TARGET_FLASH_SECONDS) {
    painter.fillStyle(TARGET_LOOK.flash, 0.8 * (1 - fellAge / TARGET_FLASH_SECONDS));
    painter.fillEllipse(top.x + shift, top.y, across * 1.3, up * 1.3);
  }
}
