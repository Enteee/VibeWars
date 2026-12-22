/**
 * The Spirit strike vocabulary (#5646, ADR-0070): Channeling board G's
 * shapes, after `docs/art/5273-spirit-strikes-study.md` § Family language,
 * ported from `scripts/assets/spirit-strike-vocab.mjs` at one study unit
 * to the world px, on top of boards A to F's kits (unchanged). Board G adds
 * one idea: the Ritualist throws Channeling's hurt herself, board F's shard
 * sent from the hand, with no projectile and nothing in the air.
 *
 * - **The release**: the throw inside the strike. The cast's core point at
 *   7E1's reaching hand spends itself into a straight streak of ash toward
 *   the foe, `RELEASE_LEN` long and `RELEASE_W` wide, the core along its
 *   first half, two flakes off its end. Over the strike the point drains
 *   and the streak thins to a hairline (`release`).
 * - **The hand strike**: the release at the hand and board F's shard
 *   standing in the foe in the same frame, pointing away from the hand,
 *   unlit (`handStrike`). Nothing is drawn between the two.
 *
 * Nothing reaches a body's health bar line (`at.y - tall - 8`): the far end
 * is clamped `RELEASE_CEIL` under the caster's line, the hand is 7E1's
 * (clamped under it by the point) and every stroke is held under the line
 * (`underBar`) as the last guard. No amount drives any of it. Board G's
 * second slice (7G2) imports the release and the hand strike and adds its
 * rift, ring and siphon here.
 */

import type { Rnd } from "./dark-strikes.js";
import { clamp01 } from "./fire-signatures.js";
import type { Point, SignaturePainter } from "./skill-signatures.js";
import { type ChannelBody, shardIn } from "./spirit-channel-vocab.js";
import { CAST_CORE, castHand } from "./spirit-heal-vocab.js";
import { lineOf, underBar } from "./spirit-mend-vocab.js";
import { along, ASH, ASH_DARK, ashDrift, dir, SPIRIT_CORE, step } from "./spirit-vocab.js";
import { chestAt } from "./steel-vocab.js";

/** The release's length and width at the hand, px. */
export const RELEASE_LEN = 9;
export const RELEASE_W = 2.2;
/**
 * How far under the caster's health bar line the release's far end is
 * held, px: 0.5 under it, its half width counted. The study's
 * `BAR - 0.5 - RELEASE_W / 2` over the centre, measured from the line,
 * since a web body's centre sits a share of its `tall` under it.
 */
export const RELEASE_CEIL = 0.5 + RELEASE_W / 2;
/** The core's share of the release, from the hand: its first half and a little. */
const RELEASE_CORE = 0.6;
/** How much the streak thins over the strike: to a hairline. */
const RELEASE_THIN = 0.6;
/** The most a release flake reaches over its centre, px: the largest flake, its rim counted. */
const FLAKE_TOP = 4;

/**
 * The far end of the release from a caster at `feet`, `tall` px high,
 * reaching toward a foe whose feet are at `foe`: the hand stepped
 * `RELEASE_LEN` toward the foe at the caster's chest height, held no
 * higher than `RELEASE_CEIL` under the caster's line (a foe straight up
 * the screen).
 */
export function releaseEnd(feet: Point, tall: number, foe: Point): Point {
  const h = castHand(feet, tall, dir(feet, foe));
  const e = step(h, dir(h, chestAt(foe, tall)), RELEASE_LEN);
  return { x: e.x, y: Math.max(e.y, lineOf(feet, tall) + RELEASE_CEIL) };
}

/**
 * Where a drift held under a body's line `top` starts, off `p` along `d`
 * (`ashDrift`'s direction, rising), `k` how far it has gone, and which
 * way: as drawn, but never past the line. Near the line, a flake that rose
 * past it would be pressed flat by the hold into a hairline along it (a
 * foe high on the screen holds the release's end at the ceiling; the
 * band sits at the eyes); so the flakes start low enough for their scatter
 * and rise only as far as there is room (none: they stay where they start).
 * 7G2 holds its own drifts the same way.
 */
export function driftUnder(p: Point, d: Point, k: number, top: number): { from: Point; d: Point } {
  // `ashDrift`'s farthest flake along a rising drift, and its sideways scatter's rise.
  const ahead = (4 + 22 * k) * 1.3 * Math.max(0, -d.y);
  const scatter = Math.abs(d.x) * 0.5 * (8 + 10 * k);
  const from = { x: p.x, y: Math.max(p.y, top + FLAKE_TOP + scatter) };
  const lift = ahead <= 0 ? 1 : clamp01((from.y - top - FLAKE_TOP - scatter) / ahead);
  return { from, d: { x: d.x, y: d.y * lift } };
}

/**
 * The release at the hand of a caster at `feet`, `tall` px high, toward a
 * foe at `foe` (the study's `release`): the cast's core point spending
 * itself into a straight streak of ash, two flakes off its end. `k` 0 the
 * point full and the streak whole, 1 the point gone and the streak thinned
 * to a hairline: the reduced-motion still. Held under the caster's line;
 * the point needs no hold, 7E1's hand is clamped under it.
 */
export function release(
  painter: SignaturePainter,
  feet: Point,
  tall: number,
  foe: Point,
  k: number,
  rnd: Rnd,
  alpha = 1,
): void {
  const spent = clamp01(k);
  const held = underBar(painter, feet, tall);
  const h = castHand(feet, tall, dir(feet, foe));
  const e = releaseEnd(feet, tall, foe);
  const d = dir(h, e);
  const thin = 1 - spent * RELEASE_THIN;
  held.lineStyle((RELEASE_W + 0.8) * thin, ASH_DARK, 0.75 * alpha);
  held.lineBetween(h.x, h.y, e.x, e.y);
  held.lineStyle(RELEASE_W * thin, ASH, 0.95 * alpha);
  held.lineBetween(h.x, h.y, e.x, e.y);
  if (spent < 1) {
    const core = along(h, e, RELEASE_CORE);
    held.lineStyle(0.9 * (1 - spent), SPIRIT_CORE, 0.95 * alpha);
    held.lineBetween(h.x, h.y, core.x, core.y);
  }
  const drift = driftUnder(
    e,
    { x: d.x * 0.5, y: -1 },
    0.3 + spent * 0.4,
    lineOf(feet, tall) + RELEASE_CEIL,
  );
  ashDrift(held, drift.from, 2, drift.d, 0.3 + spent * 0.4, rnd, 0.8 * alpha);
  if (spent < 1) {
    painter.fillStyle(SPIRIT_CORE, 0.45 * alpha);
    painter.fillCircle(h.x, h.y, CAST_CORE * (1 - spent));
    painter.fillStyle(SPIRIT_CORE, 0.95 * alpha);
    painter.fillCircle(h.x, h.y, 1.5 * (1 - spent));
  }
}

/**
 * A hand strike whole (the study's `handStrike`): the release at the hand
 * of a caster at `feet`, `tall` px high, and board F's shard standing in
 * `foe` in the same frame, unlit, pointing away from the hand. `k` thins
 * the release only; the shard stays. Each is held under its own body's line.
 */
export function handStrike(
  painter: SignaturePainter,
  feet: Point,
  tall: number,
  foe: ChannelBody,
  k: number,
  rnd: Rnd,
  alpha = 1,
): void {
  release(painter, feet, tall, foe.at, k, rnd, alpha);
  shardIn(painter, foe, castHand(feet, tall, dir(feet, foe.at)), rnd, { lit: false, alpha });
}
