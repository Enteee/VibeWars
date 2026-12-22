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
 * (`underBar`) as the last guard. No amount drives any of it.
 *
 * Board G's second slice (#5647) adds three more, past the foe:
 *
 * - **The rift** (Spirit Rift): a dark lens in the ground with a core seam,
 *   ash rising slowly out of it and the reach ring round it (`rift`); at
 *   its pulse the lens flashes and throws its ash up (`riftFlash`) and
 *   board F's shard flies flat out of it into each foe hit (`riftShards`);
 *   then it narrows to a hairline over an ash pile (`riftClose`).
 * - **The rage ring** (Ancestors' Rage): four short shards circling low
 *   round a bearer's hem (`rageRing`); a pulse lights the ring and the
 *   point each shard leaves it (`rageFlash`) and flies the shards
 *   (`rageShards`).
 * - **The siphon run** (Spirit Siphon): board D's take at a spirit's feet
 *   and ash on one straight line through the air from its chest to the
 *   caster's hand, the core point forming there (`siphonRun`, `siphon`).
 *
 * The rift's ash is held under the line of the shortest body standing on
 * the lens (`RIFT_UNDER`); the ring never rises past the hem.
 */

import { AREA_ADJACENT } from "@vibewars/game-core";

import { type Rnd, TURN } from "./dark-strikes.js";
import { clamp01 } from "./fire-signatures.js";
import type { Point, SignaturePainter } from "./skill-signatures.js";
import { take } from "./spirit-ash-vocab.js";
import { type ChannelBody, flight, shardIn } from "./spirit-channel-vocab.js";
import { CAST_CORE, castHand } from "./spirit-heal-vocab.js";
import { lineOf, underBar } from "./spirit-mend-vocab.js";
import {
  along,
  ASH,
  ASH_DARK,
  ASH_PALE,
  ashDrift,
  ashPile,
  dir,
  flake,
  SPIRIT_CORE,
  step,
} from "./spirit-vocab.js";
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

// --- The rift (#5647) ---------------------------------------------------------------

/** The rift's reach, px: `AREA_ADJACENT`, the pulse's radius. */
export const RIFT_R = AREA_ADJACENT;
/** The lens's half width, px, and the ground's foreshortening of its height. */
export const RIFT_LENS = RIFT_R * 0.72;
const RIFT_RY = 0.42;
/** The lens's near-black fill: the study's one colour past board A's palette. */
export const LENS_FILL = 0x1a1f1b;
/** The seam's alpha on every floor: the study's lit seam for the dark floors (open point 2). */
export const RIFT_SEAM = 0.5;
/**
 * How tall the shortest body standing on the lens is, px: the rift's and
 * the burst's rising ash is held under its line, the ground art knowing no
 * body. The family's short creature.
 */
export const RIFT_UNDER = 7;

/** The lens outline at `p`, `open` 0 a hairline to 1 full, `wk` its share of the width. */
export function lensPts(p: Point, open: number, wk = 1): Point[] {
  const count = 14;
  const rx = RIFT_LENS * wk;
  const ry = RIFT_LENS * RIFT_RY * 0.38 * open;
  const half = (index: number): number => {
    const x = -1 + (2 * index) / count;
    return Math.sqrt(Math.max(0, 1 - x * x));
  };
  const top = Array.from({ length: count + 1 }, (_, index) => ({
    x: p.x + (-1 + (2 * index) / count) * rx,
    y: p.y - half(index) * ry,
  }));
  const bottom = Array.from({ length: count + 1 }, (_, back) => {
    const index = count - back;
    return { x: p.x + (-1 + (2 * index) / count) * rx, y: p.y + half(index) * ry };
  });
  return [...top, ...bottom];
}

/**
 * The area's reach round `p` (the study's `riftReach`): a thin dashed ring
 * of ash at `RIFT_R`, foreshortened to the ground, over the renderer's
 * plain disc. Faint on the hall floor by design.
 */
export function riftReach(painter: SignaturePainter, p: Point, alpha = 1): void {
  const dashes = 34;
  painter.lineStyle(1, ASH, 0.45 * alpha);
  for (let index = 0; index < dashes; index += 1) {
    const a0 = (index / dashes) * TURN;
    const a1 = ((index + 0.5) / dashes) * TURN;
    painter.lineBetween(
      p.x + Math.cos(a0) * RIFT_R,
      p.y + Math.sin(a0) * RIFT_R * 0.5,
      p.x + Math.cos(a1) * RIFT_R,
      p.y + Math.sin(a1) * RIFT_R * 0.5,
    );
  }
}

/** `painter` held under the line of the shortest body standing at `p`, and the top its drifts start under. */
function overLens(painter: SignaturePainter, p: Point): { held: SignaturePainter; top: number } {
  return {
    held: underBar(painter, p, RIFT_UNDER),
    top: lineOf(p, RIFT_UNDER) + RELEASE_CEIL,
  };
}

/** How the rift is drawn: its alpha, its reach ring, its seam's alpha, how far its ash has risen. */
export interface RiftLook {
  readonly alpha?: number;
  readonly reach?: boolean;
  readonly seam?: number;
  /** 0..1 round the rising ash's cycle; each flake starts at its own share of it. */
  readonly rise?: number | undefined;
}

/**
 * The rift lying open at `p` (the study's `rift`): the dark lens over its
 * near-black fill, the core seam along its middle, the ash edge line, ash
 * rising slowly out of it and the reach ring round it. `open` 0 a
 * hairline, 1 full. Nothing of it stands up past the shortest body's line.
 */
export function rift(
  painter: SignaturePainter,
  p: Point,
  open: number,
  rnd: Rnd,
  look: RiftLook = {},
): void {
  const alpha = look.alpha ?? 1;
  const k = clamp01(open);
  if (look.reach !== false) {
    riftReach(painter, p, alpha);
  }
  painter.fillStyle(ASH_DARK, 0.9 * alpha);
  painter.fillPoints(lensPts(p, k), true);
  painter.fillStyle(LENS_FILL, 0.85 * alpha * k);
  painter.fillPoints(lensPts(p, k, 0.98), true);
  painter.lineStyle(1.2 * k, SPIRIT_CORE, (look.seam ?? RIFT_SEAM) * alpha * k);
  painter.lineBetween(p.x - RIFT_LENS * 0.85, p.y, p.x + RIFT_LENS * 0.85, p.y);
  painter.lineStyle(0.8, ASH, 0.7 * alpha);
  painter.lineBetween(p.x - RIFT_LENS, p.y, p.x + RIFT_LENS, p.y);
  const { held, top } = overLens(painter, p);
  for (let index = 0; index < 4; index += 1) {
    const x = p.x + (rnd() - 0.5) * RIFT_LENS * 1.4;
    const cycle = (rnd() + (look.rise ?? 0)) % 1;
    const far = 0.4 + cycle * 0.3;
    const drift = driftUnder({ x, y: p.y }, { x: 0, y: -1 }, far, top);
    // Each flake fades in and out of its cycle, so a rising one never pops back.
    const shown = look.rise === undefined ? 1 : Math.sin(cycle * Math.PI);
    ashDrift(held, drift.from, 2, drift.d, far, rnd, 0.8 * alpha * k * shown);
  }
}

/**
 * The burst's lens half at `p` (the study's `riftBurst`, without its
 * shards): the seam brightens, the lens flashes core and ash is thrown up
 * off it, over the rift `paintGround` draws. `k` 0 the flash, 1 spent. The
 * shards are the burst message's (`riftShards`).
 */
export function riftFlash(
  painter: SignaturePainter,
  p: Point,
  k: number,
  rnd: Rnd,
  alpha = 1,
): void {
  const spent = clamp01(k);
  const lit = 1 - spent;
  painter.lineStyle(1.2, SPIRIT_CORE, Math.min(1, RIFT_SEAM + 0.45 * lit) * alpha);
  painter.lineBetween(p.x - RIFT_LENS * 0.85, p.y, p.x + RIFT_LENS * 0.85, p.y);
  painter.fillStyle(SPIRIT_CORE, 0.55 * lit * alpha);
  painter.fillPoints(lensPts(p, 1, 0.9), true);
  painter.fillStyle(SPIRIT_CORE, 0.5 * lit * alpha);
  painter.fillCircle(p.x, p.y, 6 * (1 - spent * 0.5));
  const { held, top } = overLens(painter, p);
  for (let index = 0; index < 8; index += 1) {
    const side = index / 7 - 0.5;
    const far = 0.3 + spent * 0.7;
    const drift = driftUnder(
      { x: p.x + side * RIFT_LENS * 1.6, y: p.y },
      { x: side * 0.6, y: -1 },
      far,
      top,
    );
    ashDrift(held, drift.from, 2, drift.d, far, rnd, 0.9 * alpha);
  }
}

/**
 * The burst's shards half (the study's `riftBurst`, its shards): board F's
 * shard flying flat out of the lens at `p` to each foe, then standing in
 * it, unlit. `k` 0 the flash, 1 every shard in; `still` stands every shard
 * at once: reduced motion.
 */
export function riftShards(
  painter: SignaturePainter,
  p: Point,
  foes: readonly ChannelBody[],
  k: number,
  rnd: Rnd,
  alpha = 1,
  still = false,
): void {
  const flown = still ? 1 : clamp01((clamp01(k) - 0.1) / 0.5);
  for (const foe of foes) {
    if (flown > 0 && flown < 1) {
      flight(painter, p, foe, flown, alpha);
    } else if (flown >= 1) {
      shardIn(painter, foe, p, rnd, { lit: false, alpha });
    }
  }
}

/**
 * The rift closing at `p` (the study's `riftClose`), after its burst or
 * after its 3.1 s with nobody there: the lens narrows back to a hairline
 * over an ash pile. `t` 0 open, 1 shut; the reach ring goes near the end.
 */
export function riftClose(
  painter: SignaturePainter,
  p: Point,
  t: number,
  rnd: Rnd,
  alpha = 1,
  rise?: number,
): void {
  const k = clamp01(t);
  ashPile(painter, { x: p.x, y: p.y + 2 }, Math.round(4 + 5 * k), rnd, 0.9 * k * alpha);
  rift(painter, p, 1 - k, rnd, { alpha: (1 - k * 0.3) * alpha, reach: k < 0.9, rise });
}

// --- The rage ring (#5647) ------------------------------------------------------------

/** The ring's radii round the hem, px, and its four shards' length. */
export const RAGE_RX = 16;
export const RAGE_RY = 6.5;
export const RAGE_SHARD = 4.5;
/** How far under the feet the ring is centred, px: the hem, on the ground. */
export const RAGE_DROP = 6;
/** The lit tip's disc, px. */
const RAGE_TIP = 1.4;

/** The ring's centre under a bearer at `feet`. */
export function ringCentre(feet: Point): Point {
  return { x: feet.x, y: feet.y + RAGE_DROP };
}

/** The ring's `index`th point of `count` at phase `t` round a bearer at `feet`. */
export function ringPt(feet: Point, index: number, count: number, t: number): Point {
  const a = (index / count) * TURN + t * TURN * 0.25;
  return { x: feet.x + Math.cos(a) * RAGE_RX, y: feet.y + RAGE_DROP + Math.sin(a) * RAGE_RY };
}

/** Where the rage's shard leaves the ring of a bearer at `feet` toward a foe at `foe` (the study's `from`). */
export function ringFrom(feet: Point, foe: Point): Point {
  return step(ringCentre(feet), dir(feet, foe), RAGE_RX);
}

/** Which of the ring's shards `rageRing` draws: those behind the body, those before it, or all. */
export type RingHalf = "back" | "front" | "all";

/**
 * Ancestors' Rage worn on a bearer at `feet` (the study's `rageRing`):
 * four short shards circling low round the hem, points out, on a dark ash
 * ring. `t` turns it (the status's life, 0 to 1); `lit` spends the core on
 * each point. `half` splits it round the body: the ring and the back
 * shards under it, the front shards and the ash over it. Nothing rises past
 * the hem.
 */
export function rageRing(
  painter: SignaturePainter,
  feet: Point,
  t: number,
  rnd: Rnd,
  options: { readonly lit?: boolean; readonly alpha?: number; readonly half?: RingHalf } = {},
): void {
  const alpha = options.alpha ?? 1;
  const half = options.half ?? "all";
  const lit = options.lit ?? false;
  const c = ringCentre(feet);
  if (half !== "front") {
    painter.lineStyle(1.2, ASH_DARK, 0.7 * alpha);
    painter.strokePoints(
      Array.from({ length: 24 }, (_, index) => {
        const a = (index / 24) * TURN;
        return { x: c.x + Math.cos(a) * RAGE_RX, y: c.y + Math.sin(a) * RAGE_RY };
      }),
      true,
    );
  }
  for (let index = 0; index < 4; index += 1) {
    const p = ringPt(feet, index, 4, t);
    if ((half === "back" && p.y >= c.y) || (half === "front" && p.y < c.y)) {
      continue;
    }
    const tip = step(p, dir(c, p), RAGE_SHARD);
    painter.lineStyle(2.4, ASH_DARK, 0.8 * alpha);
    painter.lineBetween(p.x, p.y, tip.x, tip.y);
    painter.lineStyle(1.6, ASH, 0.95 * alpha);
    painter.lineBetween(p.x, p.y, tip.x, tip.y);
    const mid = along(p, tip, 0.5);
    painter.lineStyle(0.8, lit ? SPIRIT_CORE : ASH_PALE, 0.95 * alpha);
    painter.lineBetween(mid.x, mid.y, tip.x, tip.y);
    if (lit) {
      painter.fillStyle(SPIRIT_CORE, 0.9 * alpha);
      painter.fillCircle(tip.x, tip.y, RAGE_TIP);
    }
  }
  if (half !== "back") {
    ashDrift(painter, c, 2, { x: 0, y: -1 }, 0.3, rnd, 0.6 * alpha);
  }
}

/**
 * The pulse's light on the worn ring of a bearer at `feet` (the study's
 * `ragePulse`, its lit half): the ring's dark ellipse flashing core and the
 * point where each shard leaves it toward `foes`. `k` 0 lit, 0.8 spent.
 * The four turning shards are the worn look's: the pulse knows no phase.
 */
export function rageFlash(
  painter: SignaturePainter,
  feet: Point,
  foes: readonly Point[],
  k: number,
  alpha = 1,
): void {
  const lit = 1 - clamp01(k / 0.8);
  if (lit <= 0) {
    return;
  }
  const c = ringCentre(feet);
  painter.lineStyle(1.2, SPIRIT_CORE, 0.8 * lit * alpha);
  painter.strokePoints(
    Array.from({ length: 24 }, (_, index) => {
      const a = (index / 24) * TURN;
      return { x: c.x + Math.cos(a) * RAGE_RX, y: c.y + Math.sin(a) * RAGE_RY };
    }),
    true,
  );
  for (const foe of foes) {
    const from = ringFrom(feet, foe);
    painter.fillStyle(SPIRIT_CORE, 0.35 * lit * alpha);
    painter.fillCircle(from.x, from.y, CAST_CORE);
    painter.fillStyle(SPIRIT_CORE, 0.9 * lit * alpha);
    painter.fillCircle(from.x, from.y, RAGE_TIP);
  }
}

/**
 * The pulse's shards (the study's `ragePulse`, its flights): from the ring
 * of a bearer at `feet`, board F's shard flying flat from where it leaves
 * the ring into each foe, then standing in it, unlit. Bearer not joined
 * (`feet` undefined): the land only, a shard upright in each foe, no flight
 * and no origin. `k` 0 the start, 1 every shard in; `still` stands them all.
 */
export function rageShards(
  painter: SignaturePainter,
  feet: Point | undefined,
  foes: readonly ChannelBody[],
  k: number,
  rnd: Rnd,
  alpha = 1,
  still = false,
): void {
  for (const foe of foes) {
    if (feet === undefined) {
      shardIn(painter, foe, { x: foe.at.x, y: foe.at.y + 60 }, rnd, { lit: false, alpha });
      continue;
    }
    const from = ringFrom(feet, foe.at);
    const flown = still ? 1 : clamp01(clamp01(k) / 0.6);
    if (flown < 1) {
      flight(painter, from, foe, flown, alpha);
    } else {
      shardIn(painter, foe, from, rnd, { lit: false, alpha });
    }
  }
}

// --- The siphon run (#5647) -----------------------------------------------------------

/** How far a run flake strays off its line, px, and its largest radius with its rim. */
const RUN_STRAY = 1;
const RUN_FLAKE = (1.5 + 0.5) * 1.2 + 0.45;
/**
 * The space a body's health bar, name and icons take over its line, px:
 * half its width and a little, and its height. Where the run would cross
 * it, it passes behind it.
 */
export const BAR_SPAN = 34 / 2 + 2;
export const BAR_HIGH = 24;

/** A body the run passes: its feet and how tall it stands. */
interface Standing {
  readonly at: Point;
  readonly tall: number;
}

/**
 * The parts of the segment `a` to `b` that stay out of the space over
 * `body`'s line its bar takes, `BAR_SPAN` each side and `BAR_HIGH` up
 * (and `pad` round): where a straight run from a spirit to a hand north of
 * it would cross a health bar, it passes behind it. Up to two pieces.
 */
export function clearOf(a: Point, b: Point, body: Standing, pad: number): [Point, Point][] {
  const left = body.at.x - BAR_SPAN - pad;
  const right = body.at.x + BAR_SPAN + pad;
  const bottom = lineOf(body.at, body.tall) + pad;
  const top = bottom - BAR_HIGH - 2 * pad;
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  let t0 = 0;
  let t1 = 1;
  // Liang-Barsky against the bar's box.
  for (const [q, r] of [
    [-dx, a.x - left],
    [dx, right - a.x],
    [-dy, a.y - top],
    [dy, bottom - a.y],
  ] as const) {
    if (q === 0) {
      if (r < 0) {
        return [[a, b]];
      }
      continue;
    }
    const t = r / q;
    if (q < 0) {
      t0 = Math.max(t0, t);
    } else {
      t1 = Math.min(t1, t);
    }
  }
  if (t0 >= t1) {
    return [[a, b]];
  }
  const pieces: [Point, Point][] = [];
  if (t0 > 0) {
    pieces.push([a, along(a, b, t0)]);
  }
  if (t1 < 1) {
    pieces.push([along(a, b, t1), b]);
  }
  return pieces;
}

/**
 * Spirit Siphon's run (the study's `siphonRun`): ash on one straight line
 * through the air from the chest of a spirit `spirit` to the reaching hand
 * of a caster at `feet`, `tall` high, the first `k` of the way, flakes
 * strung along it, the core point forming at the hand past 0.7. Its ends
 * are under their bodies' lines (the chest; 7E1's hand, clamped), and where
 * the line would cross either body's health bar (a hand straight north of
 * the spirit) it passes behind it, flakes and all (`clearOf`).
 */
export function siphonRun(
  painter: SignaturePainter,
  spirit: { readonly at: Point; readonly tall: number },
  feet: Point,
  tall: number,
  k: number,
  rnd: Rnd,
  alpha = 1,
): void {
  const run = clamp01(k);
  const from = chestAt(spirit.at, spirit.tall);
  const h = castHand(feet, tall, dir(feet, spirit.at));
  const head = along(from, h, run);
  const caster = { at: feet, tall };
  painter.lineStyle(0.8, ASH, 0.5 * alpha);
  for (const [a, b] of clearOf(from, head, spirit, 0.4)) {
    for (const [c, e] of clearOf(a, b, caster, 0.4)) {
      painter.lineBetween(c.x, c.y, e.x, e.y);
    }
  }
  const over = (p: Point, body: Standing): boolean => {
    const line = lineOf(body.at, body.tall);
    return (
      p.y - RUN_FLAKE < line &&
      p.y + RUN_FLAKE > line - BAR_HIGH &&
      Math.abs(p.x - body.at.x) <= BAR_SPAN + RUN_FLAKE
    );
  };
  for (let index = 0; index < 6; index += 1) {
    const t = run - (index / 6) * 0.45;
    if (t <= 0) {
      continue;
    }
    const p = along(from, h, t);
    const q = {
      x: p.x + (rnd() - 0.5) * 2 * RUN_STRAY,
      y: p.y + (rnd() - 0.5) * 2 * RUN_STRAY,
    };
    // Behind a health bar the run's flakes are hidden, never pressed flat on its line.
    if (over(q, spirit) || over(q, caster)) {
      continue;
    }
    flake(painter, q, 1.5 + (index === 0 ? 0.5 : 0), rnd, 0.9 * alpha);
  }
  if (run > 0.7) {
    const g = (run - 0.7) / 0.3;
    painter.fillStyle(SPIRIT_CORE, 0.45 * alpha);
    painter.fillCircle(h.x, h.y, CAST_CORE * g);
    painter.fillStyle(SPIRIT_CORE, 0.95 * alpha);
    painter.fillCircle(h.x, h.y, 1.5 * g);
  }
}

/** How far a run flake reaches past its point on the line, px. */
export const RUN_REACH = RUN_STRAY * Math.SQRT2 + RUN_FLAKE;

/**
 * Spirit Siphon whole (the study's `siphon`): board D's take at the feet of
 * `spirit` (keyed on `energyLost`) and, only when `gained` (keyed on
 * `energy`) with a caster at `feet`, `tall` high, the run to its hand. `t`
 * 0 the hit, 1 the arrival.
 */
export function siphon(
  painter: SignaturePainter,
  spirit: { readonly at: Point; readonly tall: number },
  caster: { readonly feet: Point; readonly tall: number } | undefined,
  t: number,
  rnd: Rnd,
  alpha = 1,
): void {
  take(underBar(painter, spirit.at, spirit.tall), spirit.at, clamp01(t / 0.6), rnd, alpha);
  if (caster !== undefined) {
    siphonRun(painter, spirit, caster.feet, caster.tall, clamp01((t - 0.15) / 0.85), rnd, alpha);
  }
}
