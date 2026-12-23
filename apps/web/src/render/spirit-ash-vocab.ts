/**
 * The Spirit held-ashes vocabulary (#5603, ADR-0070): Restoration board D's
 * kit, after `docs/art/5273-spirit-ashes-study.md` § Family language,
 * ported from `scripts/assets/spirit-ash-vocab.mjs` at one study unit to
 * the world px, on board B's held urn (`heldUrn`, `offHandOf`) and board
 * A's ash, both imported unchanged.
 *
 * - **The lid is the silhouette, the tag the close read**: one urn, one
 *   hand, one hue; each item stands its own crown on board B's flat lid
 *   (`lid`) and hangs its own glyph on the urn's body side (`ashTag`).
 * - **One seat for all**: the seat clamp uses the tallest crown of the sixteen
 *   (`CROWN`, measured off the lids as drawn), so the urn never moves
 *   between items.
 * - **The cast** gathers ash into the off hand and shuts the lid last;
 *   **the drop** tips the urn, slides the lid off, drops the tag and runs
 *   the ash out low along the floor.
 * - **The payouts** are drawn where the ash arrives, at a body the drop's
 *   message hit: the settle, the take, the dusting, the condense; and
 *   Khanhei's bite (#5604) at the attacker each hit it takes from.
 *
 * Nothing here reads an amount. Channeling board H's and Spawning board J's
 * "Was" items and board D's second slice add rows, not a second table:
 * board H's three (#5661) are the mallet, the crescent and the blade,
 * ported from `scripts/assets/spirit-rest-vocab.mjs`'s `restLid` and
 * `restTag`, each crown under the knot's. Spawning board J's three (#5679)
 * are the pip, the tuning fork and the crossed stakes, ported from
 * `scripts/assets/spirit-spend-vocab.mjs`'s `spendLid` and `spendTag`.
 */

import { type Rnd, TURN } from "./dark-strikes.js";
import type { Point, SignaturePainter } from "./skill-signatures.js";
import {
  ASH,
  ASH_DARK,
  ASH_PALE,
  ashBand,
  ashDrift,
  ashGather,
  ashPile,
  dir,
  flake,
  IRON,
  IRON_LIT,
  SPIRIT_CORE,
  SPIRIT_GREEN,
  step,
  unitRing,
} from "./spirit-vocab.js";
import {
  barLine,
  heldUrn,
  hemOf,
  offHandOf,
  paintLidBase,
  URN_UNIT,
  urnAt,
  urnLidAt,
} from "./spirit-weapon-vocab.js";
import { chestAt, FLAT } from "./steel-vocab.js";

/** The ten items of board D, board H's three (#5661) and board J's three (#5679), by the name on the urn. */
export type AshKind =
  | "kaolai"
  | "tsungrai"
  | "xinrae"
  | "mingson"
  | "tanasen"
  | "khanhei"
  | "liming"
  | "xiko"
  | "naomei"
  | "sogolon"
  | "kuurong"
  | "daoshen"
  | "glaive"
  | "leesa"
  | "songkai"
  | "lingwah";

/** Every item, in the studies' order: board D's ten, then board H's three, then board J's. */
export const ASH_KINDS: readonly AshKind[] = [
  "kaolai",
  "tsungrai",
  "xinrae",
  "mingson",
  "tanasen",
  "khanhei",
  "liming",
  "xiko",
  "naomei",
  "sogolon",
  "kuurong",
  "daoshen",
  "glaive",
  "leesa",
  "songkai",
  "lingwah",
];

/** A body holding an urn: where it stands, how tall and round, the way it faces. */
export interface Holder {
  readonly at: Point;
  readonly tall: number;
  readonly radius: number;
  readonly facing: Point;
}

/** How far in from the seat, toward the body, the rim tag hangs, px. */
export const TAG_IN = 7;
/** How far the tag falls on the drop, px. */
export const TAG_FALL = 9;
/** How far the lid slides off on the drop, in urn units. */
const LID_SLIDE = 5;
/** The tag's disc, px: board B's. */
const TAG_DISC = 3.6;
/** The study's figure, units: the settle's stub is a share of it, so of any body's `tall`. */
const STUDY_TALL = 30;
/** How high the settle's core stub stands over the hem, study units: to the knee. */
const STUB = 8;
/** Where board A's blind sits on a body, a share of its height over its feet: the eyes. */
const EYES_AT = 0.85;
/** Where a body's weapon hand is, a share of its height over its feet: the scene's caster hand. */
const HAND_AT = 0.75;
/** How far out to the hand side a body's weapon hand reaches, a share of its height: a radius on a player. */
export const HAND_OUT = 0.5;
/** The bite's tag, a share of board B's: the study's. */
export const BITE_TAG = 0.8;
/** The bite's lift: straight up, a touch to the side. */
const BITE_LIFT: Point = { x: 0.2 / Math.hypot(0.2, 1), y: -1 / Math.hypot(0.2, 1) };

const g = (n: number): number => n * URN_UNIT;

const clamp01 = (x: number): number => Math.min(1, Math.max(0, x));

/** An ellipse's outline round `c`, as points, its top and bottom among them. */
function ellipse(c: Point, rx: number, ry: number, count = 24): Point[] {
  const ring = unitRing(count);
  const points: Point[] = new Array<Point>(count);
  for (let index = 0; index < count; index += 1) {
    points[index] = { x: c.x + (ring.cos[index] ?? 0) * rx, y: c.y + (ring.sin[index] ?? 0) * ry };
  }
  return points;
}

function fill(painter: SignaturePainter, points: Point[], colour: number, alpha: number): void {
  painter.fillStyle(colour, alpha);
  painter.fillPoints(points, true);
}

function stroke(
  painter: SignaturePainter,
  points: Point[],
  colour: number,
  width: number,
  alpha: number,
  close = false,
): void {
  painter.lineStyle(width, colour, alpha);
  painter.strokePoints(points, close);
}

function disc(
  painter: SignaturePainter,
  x: number,
  y: number,
  r: number,
  colour: number,
  alpha: number,
): void {
  painter.fillStyle(colour, alpha);
  painter.fillCircle(x, y, r);
}

function ring(
  painter: SignaturePainter,
  x: number,
  y: number,
  r: number,
  colour: number,
  width: number,
  alpha: number,
): void {
  painter.lineStyle(width, colour, alpha);
  painter.strokeCircle(x, y, r);
}

// --- The lids ----------------------------------------------------------------------

/**
 * `kind`'s lid on the held urn, its centre at `lidC`: board B's flat lid
 * with the item's crown stood on it in place of Vorizun's knob. `lit`
 * spends the core on the rim: Xiko's active state.
 */
export function lid(
  painter: SignaturePainter,
  kind: AshKind,
  lidC: Point,
  alpha = 1,
  lit = false,
): void {
  const { x, y } = lidC;
  const edge = lit ? SPIRIT_CORE : IRON_LIT;
  const at = (dx: number, dy: number): Point => ({ x: x + g(dx), y: y + g(dy) });
  const arch = (rx: number, h: number, n = 9): Point[] =>
    Array.from({ length: n + 1 }, (_, index) => {
      const a = Math.PI + (index / n) * Math.PI;
      return { x: x + Math.cos(a) * g(rx), y: y - g(0.2) + Math.sin(a) * g(h) };
    });
  switch (kind) {
    case "kaolai": {
      // The dome: a half shell over the lid, lit along its crown.
      paintLidBase(painter, lidC, alpha, lit);
      const points = arch(3, 2.6);
      fill(painter, points, IRON, alpha);
      stroke(painter, points.slice(2, 8), edge, g(0.6), 0.9 * alpha);
      break;
    }
    case "tsungrai": // The cup: the lid's middle stands up as a hollow rim.
      paintLidBase(painter, lidC, alpha, lit);
      fill(painter, [at(-2, -0.2), at(2, -0.2), at(2.4, -2.4), at(-2.4, -2.4)], IRON, alpha);
      fill(painter, ellipse(at(0, -2.4), g(2.4), g(0.9)), ASH_DARK, alpha);
      stroke(painter, ellipse(at(0, -2.4), g(2.4), g(0.9)), edge, g(0.5), alpha, true);
      break;
    case "xinrae": // The spikes: three up from the lid, the middle one tallest.
      paintLidBase(painter, lidC, alpha, lit);
      for (const [dx, h] of [
        [-2, 2.2],
        [0, 3.2],
        [2, 2.2],
      ] as const) {
        fill(painter, [at(dx - 0.7, -0.4), at(dx + 0.7, -0.4), at(dx, -0.4 - h)], IRON, alpha);
        disc(painter, x + g(dx), y - g(0.4 + h - 0.3), g(0.35), edge, 0.9 * alpha);
      }
      break;
    case "mingson": // The shut eye: a brim wider than the urn, one dark slit across.
      fill(painter, ellipse(at(0, -0.3), g(5.6), g(1.7)), IRON, alpha);
      stroke(painter, ellipse(at(-0.3, -0.7), g(4.6), g(1)), edge, g(0.45), 0.9 * alpha, true);
      stroke(painter, [at(-3.6, 0.2), at(3.6, 0.2)], ASH_DARK, g(0.8), alpha);
      break;
    case "tanasen": // The slab: a thick block pressed on, flat top, two lugs.
      fill(painter, [at(-3.9, 0.3), at(3.9, 0.3), at(3.9, -2), at(-3.9, -2)], IRON, alpha);
      stroke(painter, [at(-3.9, -2), at(3.9, -2)], edge, g(0.6), 0.9 * alpha);
      stroke(painter, [at(-4.4, -1.4), at(-4.4, -0.2)], IRON, g(0.9), alpha);
      stroke(painter, [at(4.4, -1.4), at(4.4, -0.2)], IRON, g(0.9), alpha);
      break;
    case "khanhei": // The barb: a hook rising from the lid and curling back.
      paintLidBase(painter, lidC, alpha, lit);
      stroke(
        painter,
        [at(-0.4, -0.2), at(-0.4, -2.6), at(0.6, -3.4), at(1.9, -2.6), at(1.5, -1.4)],
        IRON,
        g(1),
        alpha,
      );
      disc(painter, x + g(1.5), y - g(1.4), g(0.45), edge, 0.95 * alpha);
      break;
    case "liming": // The sieve: the lid pierced, three pale holes, a raised rim round them.
      paintLidBase(painter, lidC, alpha, lit);
      fill(painter, [at(-3.2, -0.2), at(3.2, -0.2), at(0.9, -3), at(-0.9, -3)], IRON, alpha);
      stroke(painter, [at(-0.9, -3), at(0.9, -3)], edge, g(0.5), 0.9 * alpha);
      for (const [dx, dy] of [
        [-1.3, -1],
        [0, -1.9],
        [1.3, -1],
      ] as const) {
        disc(painter, x + g(dx), y + g(dy), g(0.42), ASH_PALE, 0.9 * alpha);
      }
      break;
    case "xiko": // The knot: a rope ring on the lid, two tails out to the rim.
      paintLidBase(painter, lidC, alpha, lit);
      stroke(painter, [at(-1.2, -0.6), at(-3, -0.2)], IRON, g(0.8), alpha);
      stroke(painter, [at(1.2, -0.6), at(3, -0.2)], IRON, g(0.8), alpha);
      ring(painter, x, y - g(2), g(1.7), IRON, g(1.1), alpha);
      ring(painter, x, y - g(2), g(1.7), edge, g(0.35), 0.9 * alpha);
      break;
    case "naomei": {
      // The hinge: the lid propped open a crack on its far side, the green in the gap.
      const hinge = at(-3.6, 0);
      const tilt = -0.42;
      const turned = (p: Point): Point => {
        const dx = p.x - hinge.x;
        const dy = p.y - hinge.y;
        return {
          x: hinge.x + dx * Math.cos(tilt) - dy * Math.sin(tilt),
          y: hinge.y + dx * Math.sin(tilt) + dy * Math.cos(tilt),
        };
      };
      const points = ellipse(lidC, g(3.8), g(1.5), 14).map(turned);
      fill(painter, ellipse(at(0, 0.3), g(3.4), g(1.1)), SPIRIT_GREEN, 0.45 * alpha);
      fill(painter, points, IRON, alpha);
      stroke(painter, points.slice(7, 12), edge, g(0.5), 0.9 * alpha);
      disc(painter, hinge.x, hinge.y, g(0.6), IRON_LIT, 0.9 * alpha);
      break;
    }
    case "sogolon": // The bell: a flared mouth up from the lid, open and dark inside.
      paintLidBase(painter, lidC, alpha, lit);
      fill(painter, [at(-1.3, -0.2), at(1.3, -0.2), at(2.6, -3), at(-2.6, -3)], IRON, alpha);
      fill(painter, ellipse(at(0, -3), g(2.6), g(0.8)), ASH_DARK, alpha);
      stroke(painter, ellipse(at(0, -3), g(2.6), g(0.8)), edge, g(0.5), alpha, true);
      break;
    case "kuurong": // The mallet (#5661): a short stem, a heavy rounded head across it.
      paintLidBase(painter, lidC, alpha, lit);
      fill(painter, [at(-0.5, -0.2), at(0.5, -0.2), at(0.5, -1.9), at(-0.5, -1.9)], IRON, alpha);
      fill(
        painter,
        [at(-2.6, -1.85), at(2.6, -1.85), at(2.6, -3.35), at(-2.6, -3.35)],
        IRON,
        alpha,
      );
      disc(painter, x - g(2.6), y - g(2.6), g(0.75), IRON, alpha);
      disc(painter, x + g(2.6), y - g(2.6), g(0.75), IRON, alpha);
      stroke(painter, [at(-2.4, -3.1), at(2.4, -3.1)], edge, g(0.5), 0.9 * alpha);
      break;
    case "daoshen": {
      // The crescent (#5661): a wide low bowl lying on the lid, two horns up at its ends.
      paintLidBase(painter, lidC, alpha, lit);
      const n = 10;
      const low: Point[] = [];
      const high: Point[] = [];
      for (let index = 0; index <= n; index += 1) {
        const dx = -3.2 + (6.4 * index) / n;
        const dy = -0.2 - 2.2 * (dx / 3.2) ** 2;
        low.push(at(dx, dy));
        high.push(at(dx, dy - 1.1 * (1 - (Math.abs(dx) / 3.2) ** 1.5)));
      }
      fill(painter, [...low, ...high.slice().reverse()], IRON, alpha);
      stroke(painter, high.slice(1, n), edge, g(0.5), 0.9 * alpha);
      break;
    }
    case "glaive": {
      // The blade (#5661): one tall edge standing off centre, leaning, its front edge lit.
      paintLidBase(painter, lidC, alpha, lit);
      const blade = [at(-0.8, -0.2), at(0.9, -0.2), at(1.3, -2), at(0.6, -4), at(-0.4, -2.4)];
      fill(painter, blade, IRON, alpha);
      stroke(painter, blade.slice(1, 4), edge, g(0.5), 0.9 * alpha);
      break;
    }
    case "leesa": // The pip (#5679): a slim post up from the lid, a round ball on it.
      paintLidBase(painter, lidC, alpha, lit);
      fill(
        painter,
        [at(-0.45, -0.2), at(0.45, -0.2), at(0.45, -2.2), at(-0.45, -2.2)],
        IRON,
        alpha,
      );
      disc(painter, x, y - g(2.9), g(1.1), IRON, alpha);
      disc(painter, x - g(0.35), y - g(3.25), g(0.4), edge, 0.9 * alpha);
      break;
    case "songkai": // The tuning fork (#5679): a short stem, two prongs up from a bridge.
      paintLidBase(painter, lidC, alpha, lit);
      stroke(painter, [at(0, -0.2), at(0, -1.5)], IRON, g(0.9), alpha);
      stroke(
        painter,
        [at(-1.3, -3.3), at(-1.3, -1.5), at(1.3, -1.5), at(1.3, -3.3)],
        IRON,
        g(0.9),
        alpha,
      );
      stroke(painter, [at(1.55, -3.1), at(1.55, -1.7)], edge, g(0.35), 0.9 * alpha);
      break;
    case "lingwah": // The crossed stakes (#5679): two hex pins crossed, a head on each upper end.
      paintLidBase(painter, lidC, alpha, lit);
      for (const side of [-1, 1]) {
        stroke(painter, [at(side * 1.9, -0.3), at(side * -1.5, -2.8)], IRON, g(0.85), alpha);
        disc(painter, x - side * g(1.6), y - g(3.05), g(0.55), IRON, alpha);
      }
      stroke(painter, [at(-1.5, -2.6), at(0.2, -1.5)], edge, g(0.3), 0.9 * alpha);
      break;
  }
}

/**
 * `kind`'s crown: the highest drawn edge of its lid, a stroke's half width
 * included, in urn units over the lid's centre, read off the lid as `lid`
 * draws it, so a change to a lid moves its crown and the seat with it.
 */
export function crownOf(kind: AshKind): number {
  let top = 0;
  let half = 0;
  const reach = (y: number): void => {
    top = Math.min(top, y);
  };
  lid(
    {
      fillStyle: () => undefined,
      lineStyle: (width) => {
        half = width / 2;
      },
      fillCircle: (_x, y, r) => {
        reach(y - r);
      },
      strokeCircle: (_x, y, r) => {
        reach(y - r - half);
      },
      fillPoints: (points) => {
        points.forEach((p) => {
          reach(p.y);
        });
      },
      strokePoints: (points) => {
        points.forEach((p) => {
          reach(p.y - half);
        });
      },
      fillTriangle: (_x0, y0, _x1, y1, _x2, y2) => {
        reach(Math.min(y0, y1, y2));
      },
      lineBetween: (_x0, y0, _x1, y1) => {
        reach(Math.min(y0, y1) - half);
      },
    },
    kind,
    { x: 0, y: 0 },
  );
  return -top / URN_UNIT;
}

/** The sixteen crowns, urn units over the lid's centre, measured. */
export const CROWNS: Readonly<Record<AshKind, number>> = Object.fromEntries(
  ASH_KINDS.map((kind) => [kind, crownOf(kind)]),
) as Record<AshKind, number>;

/** The tallest crown of the sixteen (the knot's): the one height the seat clamp uses for every item. */
export const CROWN = Math.max(...Object.values(CROWNS));

// --- The tags ----------------------------------------------------------------------

/**
 * `kind`'s tag at `p`: board B's 5 u iron glyph on an ash disc, the lid's
 * silhouette as a glyph, `k` its size. `lit` spends the core on the glyph.
 */
export function ashTag(
  painter: SignaturePainter,
  kind: AshKind,
  p: Point,
  k = 1,
  lit = false,
  alpha = 1,
): void {
  const s = (n: number): number => n * k;
  const at = (dx: number, dy: number): Point => ({ x: p.x + s(dx), y: p.y + s(dy) });
  const ink = lit ? SPIRIT_CORE : IRON;
  const st = (points: Point[], width = 1.1): void => {
    stroke(painter, points, ink, s(width), alpha);
  };
  const bar = (dy = 1.6): void => {
    st([at(-2.2, dy), at(2.2, dy)]);
  };
  disc(painter, p.x, p.y, s(TAG_DISC), ASH, 0.9 * alpha);
  disc(painter, p.x + s(0.5), p.y + s(0.5), s(3.2), ASH_DARK, 0.5 * alpha);
  switch (kind) {
    case "kaolai": // The dome: a half disc on a bar.
      fill(
        painter,
        Array.from({ length: 9 }, (_, index) => {
          const a = Math.PI + (index / 8) * Math.PI;
          return { x: p.x + Math.cos(a) * s(2), y: p.y + s(0.8) + Math.sin(a) * s(2.2) };
        }),
        ink,
        alpha,
      );
      bar(1.4);
      break;
    case "tsungrai": // The cup: an open U.
      st([at(-2, -1.8), at(-1.5, 1.4), at(1.5, 1.4), at(2, -1.8)]);
      break;
    case "xinrae": // The spikes: three ticks up from a bar.
      bar(1.8);
      for (const [dx, h] of [
        [-1.5, 1.2],
        [0, 2.2],
        [1.5, 1.2],
      ] as const) {
        st([at(dx, 1.8), at(dx, -h)], 1);
      }
      break;
    case "mingson": // The shut eye: a thick bar with three lashes down.
      st([at(-2.2, -0.4), at(2.2, -0.4)], 1.4);
      for (const dx of [-1.4, 0, 1.4]) {
        st([at(dx, -0.4), at(dx, 1.4)], 0.8);
      }
      break;
    case "tanasen": // The slab: a flat bar on two legs.
      st([at(-2.3, -1.2), at(2.3, -1.2)], 1.4);
      st([at(-1.4, -1.2), at(-1.4, 1.8)], 1);
      st([at(1.4, -1.2), at(1.4, 1.8)], 1);
      break;
    case "khanhei": // The barb: a hook.
      st([at(-1, 2), at(-1, -1.2), at(0.4, -2.2), at(1.8, -1.2), at(1.2, -0.1)]);
      disc(painter, p.x + s(1.2), p.y - s(0.1), s(0.6), ink, alpha);
      break;
    case "liming": // The sieve: a ring with three holes.
      ring(painter, p.x, p.y, s(2.1), ink, s(0.9), alpha);
      for (const [dx, dy] of [
        [0, -0.9],
        [-0.9, 0.7],
        [0.9, 0.7],
      ] as const) {
        disc(painter, p.x + s(dx), p.y + s(dy), s(0.5), ink, alpha);
      }
      break;
    case "xiko": // The knot: a ring with two tails.
      ring(painter, p.x, p.y - s(0.5), s(1.3), ink, s(1), alpha);
      st([at(-0.9, 0.4), at(-2.2, 2)], 0.9);
      st([at(0.9, 0.4), at(2.2, 2)], 0.9);
      break;
    case "naomei": // The hinge: a bar, and a second lifted off it.
      bar(1.4);
      st([at(-2.2, 1.4), at(1.8, -1.8)]);
      break;
    case "sogolon": // The bell: a flared trapezoid, mouth up.
      fill(painter, [at(-1, 1.6), at(1, 1.6), at(2.2, -1.8), at(-2.2, -1.8)], ink, alpha);
      break;
    case "kuurong": // The mallet (#5661): a head on a stem.
      st([at(-2.4, -1.4), at(2.4, -1.4)], 1.8);
      st([at(0, -1.4), at(0, 2.4)]);
      break;
    case "daoshen": // The crescent (#5661): a bowl with two horns up.
      st([at(-2.4, -2.2), at(-1.9, 1), at(0, 1.9), at(1.9, 1), at(2.4, -2.2)], 1.2);
      break;
    case "glaive": // The blade (#5661): one tall slanted edge with a hooked tip.
      st([at(-1.4, 2.4), at(0.6, -2.4), at(2.2, -1.4)], 1.3);
      break;
    case "leesa": // The pip (#5679): a ball on a post.
      st([at(0, 2.4), at(0, -0.4)], 1.2);
      disc(painter, p.x, p.y - s(1.4), s(1.5), ink, alpha);
      break;
    case "songkai": // The tuning fork (#5679): a U on a stem.
      st([at(-1.5, -2.4), at(-1.5, 0.2), at(1.5, 0.2), at(1.5, -2.4)]);
      st([at(0, 0.2), at(0, 2.4)]);
      break;
    case "lingwah": // The crossed stakes (#5679): an X, a head on each upper end.
      st([at(-2.2, 2.2), at(1.8, -1.8)]);
      st([at(2.2, 2.2), at(-1.8, -1.8)]);
      disc(painter, p.x - s(1.9), p.y - s(1.9), s(0.75), ink, alpha);
      disc(painter, p.x + s(1.9), p.y - s(1.9), s(0.75), ink, alpha);
      break;
  }
}

// --- The held ashes -------------------------------------------------------------------

/** Where the held urn's base sits on `holder`, fallen `drop` of the way: board B's seat, clamped for `CROWN`. */
export function ashSeat(holder: Holder, drop = 0): Point {
  const hand = offHandOf(holder.at, holder.tall, holder.radius, holder.facing);
  return urnAt(hand, drop, barLine(holder.at, holder.tall), CROWN);
}

/** Where the rim tag hangs on an urn whose base is `b`: on the body side, `TAG_IN` in toward the chest. */
export function ashTagAt(holder: Holder, b: Point): Point {
  const rim = { x: b.x, y: b.y - g(0.6) };
  return step(rim, dir(rim, chestAt(holder.at, holder.tall)), TAG_IN);
}

export interface AshLook {
  /** How far the urn has tipped, 0..1: the drop. */
  readonly tip?: number;
  /** How far it has fallen off the hand, 0..1. */
  readonly drop?: number;
  /** How far its thread of ash has risen, 0..1. */
  readonly thread?: number;
  /** The lid's rim and the tag in core: Xiko's active state. */
  readonly lit?: boolean;
  readonly alpha?: number;
}

/**
 * `kind` held by `holder`: board B's urn in the off hand, its plain lid
 * and tag off, the item's own lid on it and its own tag at the rim. Past
 * half a tip the lid slides off toward the tip and the tag falls.
 */
export function heldAshes(
  painter: SignaturePainter,
  kind: AshKind,
  holder: Holder,
  rnd: Rnd,
  look: AshLook = {},
): void {
  const alpha = look.alpha ?? 1;
  const tip = look.tip ?? 0;
  const drop = look.drop ?? 0;
  const lit = look.lit ?? false;
  const { at, tall, radius, facing } = holder;
  const hand = offHandOf(at, tall, radius, facing);
  const b = ashSeat(holder, drop);
  heldUrn(painter, hand, facing, rnd, {
    alpha,
    tip,
    drop,
    thread: look.thread ?? 0.35,
    top: barLine(at, tall),
    lidded: false,
    tagged: false,
    crown: CROWN,
  });
  const lidC = urnLidAt(b, tip, facing);
  const tagP = ashTagAt(holder, b);
  if (tip < 0.5) {
    lid(painter, kind, lidC, alpha, lit);
    ashTag(painter, kind, tagP, 1, lit, alpha);
    return;
  }
  // The lid slid off past the urn's mouth; the tag on its way to the ground.
  const k = (tip - 0.5) * 2;
  const off = { x: lidC.x + Math.sign(facing.x || 1) * g(LID_SLIDE) * k, y: lidC.y + g(5) * k };
  lid(painter, kind, off, alpha * (1 - k * 0.5));
  ashTag(
    painter,
    kind,
    { x: tagP.x, y: tagP.y + TAG_FALL * k },
    1 - k * 0.3,
    false,
    alpha * (1 - k * 0.7),
  );
}

/** The cast's ash alone: nine flakes gathering from round the off hand into the seat, `t` 0..1. */
export function ashIn(painter: SignaturePainter, holder: Holder, t: number, rnd: Rnd): void {
  const b = ashSeat(holder);
  const centre = { x: b.x, y: b.y - 2 };
  const r = 16 * (1 - t) + 3;
  for (let index = 0; index < 9; index += 1) {
    const a = (index / 9) * TURN + rnd() * 0.5;
    const rr = r * (0.8 + rnd() * 0.5);
    const p = { x: b.x + Math.cos(a) * rr, y: centre.y + Math.sin(a) * rr * 0.8 };
    flake(painter, p, 1.4 + rnd() * 1.2, rnd, 0.5 + t * 0.4);
    const q = { x: p.x + (centre.x - p.x) * 0.2, y: p.y + (centre.y - p.y) * 0.2 };
    painter.lineStyle(0.5, ASH_PALE, 0.5 * (1 - t));
    painter.lineBetween(p.x, p.y, q.x, q.y);
  }
}

/** The cast: ash gathers into the off hand and the urn condenses there, the lid shutting last. `t` 0..1. */
export function castAshes(
  painter: SignaturePainter,
  kind: AshKind,
  holder: Holder,
  t: number,
  rnd: Rnd,
): void {
  ashIn(painter, holder, t, rnd);
  if (t > 0.35) {
    heldAshes(painter, kind, holder, rnd, { alpha: clamp01((t - 0.35) / 0.5) });
  }
}

/** The drop's ash on the ground: what the tipped urn emptied runs out low in a grey fan toward the facing, `t` 0..1. */
export function ashOut(painter: SignaturePainter, holder: Holder, t: number, rnd: Rnd): void {
  const b = ashSeat(holder, t);
  const heading = Math.atan2(holder.facing.y, holder.facing.x);
  for (let index = 0; index < 7; index += 1) {
    const a = heading + (index / 6 - 0.5) * 1.6;
    ashDrift(
      painter,
      { x: b.x, y: b.y + 3 },
      2,
      { x: Math.cos(a), y: Math.sin(a) * 0.45 },
      0.3 + t * 0.5,
      rnd,
      0.8,
    );
  }
}

// --- The payouts, at a body the message hit -------------------------------------------

/**
 * The settle: the ash arrives at a body a heal reached. It condenses in at
 * the feet, piles at the hem, and one short core stub stands from the pile
 * to the knee with a green glow round it. No thread. `t` 0..1.
 */
export function settle(
  painter: SignaturePainter,
  at: Point,
  tall: number,
  t: number,
  rnd: Rnd,
  alpha = 1,
): void {
  const hem = hemOf(at);
  const r = 12 * (1 - t) + 3;
  for (let index = 0; index < 7; index += 1) {
    const a = (index / 7) * TURN + rnd() * 0.6;
    const p = { x: hem.x + Math.cos(a) * r, y: hem.y + Math.sin(a) * r * 0.4 };
    flake(painter, p, 1.3 + rnd(), rnd, (0.5 + 0.4 * t) * alpha);
  }
  ashPile(painter, at, Math.round(3 + 6 * t), rnd, (0.6 + 0.4 * t) * alpha);
  if (t > 0.3) {
    const k = clamp01((t - 0.3) / 0.6);
    const high = { x: hem.x, y: hem.y - ((STUB * tall) / STUDY_TALL) * k };
    fill(painter, ellipse(hem, 6 * k, 2 * k, 12), SPIRIT_GREEN, 0.45 * alpha);
    painter.lineStyle(2.6, SPIRIT_GREEN, 0.45 * alpha);
    painter.lineBetween(hem.x, hem.y, high.x, high.y);
    painter.lineStyle(1.2, SPIRIT_CORE, 0.9 * alpha);
    painter.lineBetween(hem.x, hem.y, high.x, high.y);
  }
}

/** The take's ground: the 18 u ring under a body the steal hurt, darkening as `t` grows. */
export function takeRing(painter: SignaturePainter, at: Point, t: number, alpha = 1): void {
  const hem = hemOf(at);
  stroke(
    painter,
    ellipse({ x: hem.x, y: hem.y + 1 }, 9, 3.2),
    ASH_DARK,
    1.4,
    0.75 * (0.5 + 0.5 * t) * alpha,
    true,
  );
}

/** The take: ash lifts off a hurt body's hem and scatters low and out. No run, no thread. `t` 0..1. */
export function take(painter: SignaturePainter, at: Point, t: number, rnd: Rnd, alpha = 1): void {
  const hem = hemOf(at);
  for (let index = 0; index < 6; index += 1) {
    const a = (index / 6) * TURN + 0.3;
    ashDrift(
      painter,
      { x: hem.x + Math.cos(a) * 5, y: hem.y },
      2,
      { x: Math.cos(a), y: -0.5 + Math.sin(a) * 0.3 },
      0.2 + t * 0.6,
      rnd,
      0.9 * alpha,
    );
  }
}

/** The dusting: board A's ash blind across the eyes of a body `tall` high, and the pile at its feet. `t` 0..1. */
export function dusting(
  painter: SignaturePainter,
  at: Point,
  tall: number,
  t: number,
  rnd: Rnd,
  alpha = 1,
): void {
  ashBand(painter, { x: at.x, y: at.y - tall * EYES_AT }, clamp01(t / 0.3), alpha);
  ashPile(painter, at, Math.round(3 + 5 * t), rnd, 0.9 * alpha);
}

/** The condense: ash gathering inward on a raised body's spot, the pile left at its feet; the body is the renderer's. `t` 0..1. */
export function condense(
  painter: SignaturePainter,
  at: Point,
  t: number,
  rnd: Rnd,
  alpha = 1,
): void {
  ashGather(painter, at, 10, t, rnd, alpha);
  ashPile(painter, at, Math.round(2 + 6 * t), rnd, 0.9 * alpha);
}

// --- The bite, at the attacker (#5604) ------------------------------------------------

/**
 * A body's weapon hand from its feet `at`, `tall` and `facing`: at hand
 * height, out to the hand side along the facing, flattened to the
 * ground's slant. The hit carries all three, so the bite needs no caster.
 */
export function weaponHandOf(at: Point, tall: number, facing: Point): Point {
  const out = tall * HAND_OUT;
  return { x: at.x + facing.x * out, y: at.y - tall * HAND_AT + facing.y * out * FLAT };
}

/**
 * The bite: Khanhei's per-hit steal at the attacker that struck the
 * holder. The barb tag flashes lit at the attacker's weapon hand and three
 * flakes lift off it, `t` 0 the hit, 1 gone; one size for every hit.
 * `still` draws the lit barb alone: reduced motion's one frame.
 */
export function bite(
  painter: SignaturePainter,
  at: Point,
  tall: number,
  facing: Point,
  t: number,
  rnd: Rnd,
  still = false,
): void {
  const hand = weaponHandOf(at, tall, facing);
  ashTag(painter, "khanhei", hand, BITE_TAG, true, still ? 1 : 1 - t * 0.8);
  if (!still) {
    ashDrift(painter, { x: hand.x, y: hand.y - 2 }, 3, BITE_LIFT, 0.2 + t * 0.6, rnd, 0.9);
  }
}
