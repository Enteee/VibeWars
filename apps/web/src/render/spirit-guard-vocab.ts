/**
 * The Spirit guard vocabulary (#5571, ADR-0070): Restoration board C's
 * weapon-spell shapes, after `docs/art/5273-spirit-mend-study.md` § Family
 * language, ported from `scripts/assets/spirit-mend-vocab.mjs` at one study
 * unit to the world px, on top of board B's kit (`spirit-weapon-vocab.ts`)
 * and board A's (`spirit-vocab.ts`), both imported unchanged.
 *
 * - **The guard**: board B's band runs along the blade from the hand to the
 *   tip, a power in the edge; board C's lies across the blade just past the
 *   hand, a bar of flakes like a crossguard, its shape the kind.
 * - **The cuff**: board B's links with a guard's tag, one link for the
 *   three spent on one hit (Remedy, Vengeful, Xinrae's).
 * - **The tag names it**: board B's grammar, a 5 u iron glyph on an ash
 *   disc; the seven of `GUARDS`.
 * - **The steal back's taking** and **the cleanse**: flakes off the
 *   offender's feet, flakes off the bearer's shoulders.
 *
 * Nothing reaches a body's health bar line: the bar's centre is pulled
 * under it by its own reach, the cuff and the tag by board B's, and the
 * caller holds loose ash under it (`underLine`). Spawning board I's Weapon
 * of Renewal imports the kit as it is.
 */

import type { Rnd } from "./dark-strikes.js";
import { clamp01 } from "./fire-signatures.js";
import type { Point, SignaturePainter } from "./skill-signatures.js";
import {
  ASH,
  ASH_DARK,
  ASH_PALE,
  ashDrift,
  dir,
  flake,
  IRON,
  SPIRIT_CORE,
  SPIRIT_GREEN,
  step,
} from "./spirit-vocab.js";
import {
  cuffAt,
  type CuffLook,
  paintLinks,
  TAG_DISC,
  TAG_SCALE,
  tagLink,
} from "./spirit-weapon-vocab.js";

/** The seven guards of board C, and Spawning board I's Weapon of Renewal (#5673). */
export type GuardKind =
  "warding" | "light" | "remedy" | "vengeful" | "xinrae" | "resilient" | "shadow" | "renewal";

/** The eight, the links in their cuff (one for a one-use spell) and the mark their tag carries: the study's `GUARDS`. */
export const GUARDS: Readonly<
  Record<GuardKind, { readonly links: number; readonly mark: string }>
> = {
  warding: { links: 2, mark: "the shield" },
  light: { links: 2, mark: "the lantern" },
  remedy: { links: 1, mark: "the hook" },
  vengeful: { links: 1, mark: "the fang" },
  xinrae: { links: 1, mark: "the barred fang" },
  resilient: { links: 2, mark: "the knot" },
  shadow: { links: 2, mark: "the veil" },
  renewal: { links: 1, mark: "the return" },
};

/** How far past the hand along the blade the bar lies, px. */
export const GUARD_OUT = 6;
/** How far the steal back's taking lifts off the offender's feet, px at most. */
export const TAKING_REACH = 5 + 7;
/** Where a body's shoulders are, a share of its height over its feet: 16 u of the study's 30. */
const SHOULDERS = 16 / 30;
/** How far either shoulder sits from the body's middle, px. */
export const CLEANSE_OUT = 7;
/** How far the bar's flakes stray along the blade, and how far a flake reaches past its centre, a share of its size. */
const STRAY = 0.7;
const FLAKE_REACH = 1.2;

function perp(d: Point): Point {
  return { x: -d.y, y: d.x };
}

/** `d` turned `r` radians. */
function rot(d: Point, r: number): Point {
  return { x: d.x * Math.cos(r) - d.y * Math.sin(r), y: d.x * Math.sin(r) + d.y * Math.cos(r) };
}

// --- The tags ----------------------------------------------------------------------

/** The tag of `kind` at `p`: board B's grammar, lit to the core on the beat its payoff happened. */
export function paintGuardTag(
  painter: SignaturePainter,
  kind: GuardKind,
  p: Point,
  k = 1,
  lit = false,
  alpha = 1,
): void {
  const g = (n: number): number => n * k;
  const at = (x: number, y: number): Point => ({ x: p.x + g(x), y: p.y + g(y) });
  const ink = lit ? SPIRIT_CORE : IRON;
  const stroke = (points: Point[], width = 1.2): void => {
    painter.lineStyle(g(width), ink, alpha);
    painter.strokePoints(points, false);
  };
  const fill = (points: Point[]): void => {
    painter.fillStyle(ink, alpha);
    painter.fillPoints(points, true);
  };
  const ring = (r: number): void => {
    painter.lineStyle(g(1), ink, alpha);
    painter.strokeCircle(p.x, p.y, g(r));
  };
  painter.fillStyle(ASH, 0.9 * alpha);
  painter.fillCircle(p.x, p.y, g(TAG_DISC));
  painter.fillStyle(ASH_DARK, 0.5 * alpha);
  painter.fillCircle(p.x + g(0.5), p.y + g(0.5), g(3.2));
  if (lit) {
    painter.fillStyle(SPIRIT_CORE, 0.25 * alpha);
    painter.fillCircle(p.x, p.y, g(4.6));
  }
  switch (kind) {
    case "warding": // the shield
      stroke([
        at(-2.1, -2.3),
        at(2.1, -2.3),
        at(2.1, 0.3),
        at(0, 2.5),
        at(-2.1, 0.3),
        at(-2.1, -2.3),
      ]);
      break;
    case "light": // the lantern: a ring with its flame
      ring(2.1);
      painter.fillStyle(lit ? SPIRIT_CORE : SPIRIT_GREEN, alpha);
      painter.fillCircle(p.x, p.y, g(0.95));
      break;
    case "remedy": // the hook: it takes back
      stroke([at(0.9, -2.5), at(0.9, 1), at(0, 2.2), at(-1.2, 1.8), at(-1.7, 0.5)]);
      break;
    case "vengeful": // the fang
      fill([at(-1.9, -2.1), at(1.9, -2.1), at(0, 2.5)]);
      break;
    case "xinrae": // the barred fang: a fang under a cap
      stroke([at(-2.3, -2.2), at(2.3, -2.2)]);
      fill([at(-1.7, -0.7), at(1.7, -0.7), at(0, 2.5)]);
      break;
    case "resilient": // the knot: two strokes through a ring
      stroke([at(-2.3, -2.3), at(2.3, 2.3)], 1);
      stroke([at(2.3, -2.3), at(-2.3, 2.3)], 1);
      ring(1.5);
      break;
    case "shadow": // the veil: a bar with its hanging folds
      stroke([at(-2.6, -2.1), at(2.6, -2.1)]);
      for (const [dx, length] of [
        [-1.6, 3.4],
        [0, 4.4],
        [1.6, 3.4],
      ] as const) {
        stroke([at(dx, -2.1), at(dx, -2.1 + length)], 0.8);
      }
      break;
    case "renewal": {
      // the return: a ring turned round to an arrowhead at its end
      const ring = Array.from({ length: 46 }, (_, index) => {
        const angle = ((120 + index * 6) * Math.PI) / 180;
        return at(Math.cos(angle) * 2.1, -Math.sin(angle) * 2.1);
      });
      stroke(ring, 1.1);
      const ex = Math.cos(Math.PI / 6) * 2.1;
      const ey = -Math.sin(Math.PI / 6) * 2.1;
      stroke([at(ex - 1.6, ey - 0.2), at(ex, ey), at(ex + 0.3, ey - 1.6)]);
      break;
    }
  }
}

// --- The guard ---------------------------------------------------------------------

/** How far a guard's bar reaches over its centre, px, its blade running along `bd`. */
function barReach(kind: GuardKind, bd: Point): number {
  const side = perp(bd);
  // A bar of half length `half` and flakes `r`, `out` along the blade from the centre.
  const bar = (out: number, half: number, r: number): number =>
    -bd.y * out + Math.abs(side.y) * half + STRAY * Math.abs(bd.y) + FLAKE_REACH * r;
  switch (kind) {
    case "warding":
      return bar(0, 7, 2.2);
    case "light":
      return bar(0, 6, 2);
    case "remedy": {
      // The hook's three flakes, back along the blade from the bar's body-side end.
      const hook = [1, 2, 3].map(
        (index) => -(bd.y * -index * 2.6 + side.y * (-5.5 - index * 0.7)) + FLAKE_REACH * 1.6,
      );
      return Math.max(bar(0, 5.5, 1.7), ...hook);
    }
    case "vengeful":
    case "renewal":
      return bar(0, 5.5, 1.7);
    case "xinrae":
      return Math.max(bar(0, 5.5, 1.7), bar(5.5, 4.5, 1.5));
    case "resilient":
      return Math.max(...[0.75, -0.75].map((r) => Math.abs(rot(bd, r).y) * 6 + FLAKE_REACH * 1.9));
    case "shadow":
      // Its folds hang under the bar.
      return bar(0, 6, 1.8);
  }
}

/** Where the bar of `kind` sits for a hand `hand` on a blade along `bd`: past the hand, pulled under the line `top`. */
export function guardAt(hand: Point, bd: Point, kind: GuardKind, top: number): Point {
  const c = step(hand, bd, GUARD_OUT);
  return { x: c.x, y: Math.max(c.y, top + barReach(kind, bd)) };
}

export interface GuardLook {
  readonly alpha?: number;
  /** The core in every other flake: Warding's block. */
  readonly lit?: boolean;
  /** Resilient pulled tight by a hex or a condition: full alpha, core at the crossings. */
  readonly tight?: boolean;
  /** The health bar line it stays under, world px. */
  readonly top: number;
}

/**
 * The guard of `kind` (the study's `guardBand`): ash laid across the blade
 * running from `hand` along `bd`, just past the hand. Warding's heavy and
 * dark; Spirit Light's pale with the core in its middle; the three steal
 * backs' thin, Remedy's hooked back toward the body, Xinrae's doubled by
 * the cap bar; Resilient's two bars crossed, a knot; Shadow's with three
 * folds hanging under it.
 */
export function paintGuardBand(
  painter: SignaturePainter,
  hand: Point,
  bd: Point,
  kind: GuardKind,
  rnd: Rnd,
  look: GuardLook,
): void {
  const alpha = look.alpha ?? 1;
  const lit = look.lit ?? false;
  const side = perp(bd);
  const c = guardAt(hand, bd, kind, look.top);
  const bar = (at: Point, half: number, n: number, r: number, pale = false): void => {
    const a = step(at, side, -half);
    const b = step(at, side, half);
    painter.lineStyle(r * 1.6, pale ? ASH : ASH_DARK, 0.55 * alpha);
    painter.lineBetween(a.x, a.y, b.x, b.y);
    for (let index = 0; index < n; index += 1) {
      const across = -half + ((index + 0.5) / n) * 2 * half;
      const p = step(step(at, side, across), bd, (rnd() - 0.5) * 2 * STRAY);
      if (lit && index % 2 === 0) {
        painter.fillStyle(SPIRIT_CORE, 0.95 * alpha);
        painter.fillCircle(p.x, p.y, r * 1.1);
      } else if (pale) {
        painter.fillStyle(ASH_PALE, 0.9 * alpha);
        painter.fillCircle(p.x, p.y, r);
      } else {
        flake(painter, p, r, rnd, alpha);
      }
    }
  };
  switch (kind) {
    case "warding":
      bar(c, 7, 7, 2.2);
      break;
    case "light":
      bar(c, 6, 6, 1.8, true);
      painter.fillStyle(SPIRIT_CORE, 0.95 * alpha);
      painter.fillCircle(c.x, c.y, 2);
      break;
    case "remedy": {
      bar(c, 5.5, 5, 1.7);
      const end = step(c, side, -5.5);
      for (let index = 1; index <= 3; index += 1) {
        const p = step(step(end, bd, -index * 2.6), side, -index * 0.7);
        flake(painter, p, 1.6, rnd, alpha * (1 - index * 0.15));
      }
      break;
    }
    case "vengeful":
    case "renewal":
      bar(c, 5.5, 5, 1.7);
      break;
    case "xinrae":
      bar(c, 5.5, 5, 1.7);
      bar(step(c, bd, 5.5), 4.5, 4, 1.5);
      break;
    case "resilient": {
      const tight = look.tight ?? false;
      const al = tight ? alpha : 0.75 * alpha;
      for (const dd of [rot(bd, 0.75), rot(bd, -0.75)]) {
        const a = step(c, dd, -6);
        const b = step(c, dd, 6);
        painter.lineStyle(2.6, ASH_DARK, 0.55 * al);
        painter.lineBetween(a.x, a.y, b.x, b.y);
        for (let index = 0; index < 5; index += 1) {
          const p = step(c, dd, -6 + (index + 0.5) * 2.4);
          if (tight && index % 2 === 0) {
            painter.fillStyle(SPIRIT_CORE, 0.95 * alpha);
            painter.fillCircle(p.x, p.y, 1.9);
          } else {
            flake(painter, p, 1.8, rnd, al);
          }
        }
      }
      break;
    }
    case "shadow":
      bar(c, 6, 6, 1.8);
      for (const dx of [-4, 0, 4]) {
        const p0 = step(c, side, dx);
        const p1 = { x: p0.x, y: p0.y + 6 + (4 - Math.abs(dx)) * 0.5 };
        painter.lineStyle(1.6, ASH_DARK, 0.8 * alpha);
        painter.lineBetween(p0.x, p0.y, p1.x, p1.y);
        flake(painter, p1, 1.6, rnd, 0.9 * alpha);
      }
      break;
  }
}

/** The cuff with a guard's tag (the study's `guardCuff`): board B's links round `hand`, the tag hung out along `d`. */
export function paintGuardCuff(
  painter: SignaturePainter,
  hand: Point,
  d: Point,
  kind: GuardKind,
  look: Omit<CuffLook, "links">,
): void {
  const cuff = { ...look, links: GUARDS[kind].links };
  paintLinks(painter, hand, d, cuff);
  const tp = tagLink(painter, cuffAt(hand, look.top), d, cuff);
  paintGuardTag(painter, kind, tp, TAG_SCALE, look.lit ?? false, look.alpha ?? 1);
}

// --- The steal back and the cleanse --------------------------------------------------

/**
 * The steal back's taking (the study's `stealBack`, its flakes): four flakes
 * lifting off the offender's feet `foe` toward the bearer's `bearer`, `t`
 * 0..1, gone half way. The thread and the mend are board C's `mendThread`.
 */
export function taking(
  painter: SignaturePainter,
  foe: Point,
  bearer: Point,
  t: number,
  rnd: Rnd,
  alpha = 1,
): void {
  const d = dir(foe, bearer);
  for (let index = 0; index < 4; index += 1) {
    const from = { x: foe.x + (rnd() - 0.5) * 10, y: foe.y + 2 + rnd() * 2 };
    const p = step(from, d, (2 + rnd() * 5) * clamp01(t * 2));
    flake(painter, p, 1.4, rnd, 0.9 * alpha);
  }
}

/**
 * The cleanse (the study's `cleanse`): one flake drifting up off a
 * shoulder of the body at `at`, `tall` high, per status Remedy took off it,
 * the left then the right, two at most. `k` their drift, 0..1.
 */
export function cleanse(
  painter: SignaturePainter,
  at: Point,
  tall: number,
  count: number,
  k: number,
  rnd: Rnd,
  alpha = 1,
): void {
  for (let index = 0; index < Math.min(2, count); index += 1) {
    const side = index === 0 ? -1 : 1;
    const shoulder = { x: at.x + side * CLEANSE_OUT, y: at.y - tall * SHOULDERS };
    ashDrift(painter, shoulder, 1, { x: 0.5 * side, y: -1 }, k, rnd, 0.9 * alpha);
  }
}
