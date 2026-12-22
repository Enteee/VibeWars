/**
 * Spawning Power board I's kit (#5671, study #5662 `spirit-gift-vocab.mjs`):
 * board B's Armor of Unfeeling shell worn ten ways.
 *
 * - **The shells**: board B's band (ash dark under ash, the pale rim) on
 *   board B's dome over the shoulders, broken one way per family: the split
 *   shell (a gap at the crown), the half shell (the weapon side only, ending
 *   in one iron link), the beaded shell (four beads). Never told apart by a
 *   hue. The half shell's armed state thickens the band, lights its rim
 *   iron and runs it on past the link.
 * - **The tags**: board B's grammar, an iron glyph on an ash disc, in one
 *   row under the chest.
 * - **The forming and the shed**: ash rising from round the feet onto the
 *   shoulders, every flake under its place on the dome; the band crumbling
 *   off and its ash falling to the feet.
 *
 * - **The counted cleanse** (#5672): board C's flakes off the shoulders,
 *   one per condition removed, drifting out level.
 * - **The upright shard** (#5672): board F's shard dropped in from
 *   straight over the body, pointing at nothing.
 *
 * At 1 px per unit, as the study's board. Nothing reaches a body's line:
 * the dome is held under it by `shellSize`, and the forming only climbs to
 * the dome and the shed only falls.
 */

import { type Rnd } from "./dark-strikes.js";
import { clamp01 } from "./fire-signatures.js";
import type { Point, SignaturePainter } from "./skill-signatures.js";
import { type ChannelBody, shardIn } from "./spirit-channel-vocab.js";
import { underBar } from "./spirit-mend-vocab.js";
import { dome, paintLinks, shellSize } from "./spirit-weapon-vocab.js";
import {
  along,
  ASH,
  ASH_DARK,
  ASH_PALE,
  ashPile,
  flake,
  IRON,
  IRON_LIT,
  SPIRIT_CORE,
} from "./spirit-vocab.js";

/** Board I's three families, in the order they take the seat. */
export type Family = "creation" | "rider" | "plain";
export const GIFT_FAMILIES: readonly Family[] = ["creation", "rider", "plain"];

/** The ten enchantments' tags. */
export type GiftTag =
  | "boon"
  | "explosive"
  | "gift"
  | "zeal"
  | "remedy"
  | "strength"
  | "memories"
  | "channeling"
  | "sight"
  | "haste";

/** The ten, in the row's order: each one's status and family. */
export const GIFTS: Readonly<
  Record<GiftTag, { readonly statusId: string; readonly family: Family }>
> = {
  boon: { statusId: "boon-of-creation", family: "creation" },
  explosive: { statusId: "explosive-growth", family: "creation" },
  gift: { statusId: "spirits-gift", family: "creation" },
  zeal: { statusId: "wielders-zeal", family: "rider" },
  remedy: { statusId: "wielders-remedy", family: "rider" },
  strength: { statusId: "spirits-strength", family: "rider" },
  memories: { statusId: "renewing-memories", family: "rider" },
  channeling: { statusId: "spirit-channeling", family: "plain" },
  sight: { statusId: "sight-beyond-sight", family: "plain" },
  haste: { statusId: "ghostly-haste", family: "plain" },
};

/** The split shell's gap at the crown, degrees. */
export const SPLIT_GAP = 44;
/** The half shell's arc, degrees from the crown down the weapon side. */
export const HALF_SPAN = 90;
/** The beaded shell's beads, degrees round the dome, 0 the right end and 90 the crown. */
export const BEAD_ANGLES: readonly number[] = [15, 65, 115, 165];
/** How far the armed band runs on past its link, px. */
export const ARMED_LEN = 6;
/** How many shells the seat holds: board B's dome leaves no room for a second inside it (#5671). */
export const SHELL_CAP = 1;
/** How many tags the row holds. */
export const TAG_CAP = 3;
/** How far under the chest the tag row sits, px, and the tags' size. */
export const TAG_ROW_Y = 4;
export const TAG_K = 0.8;
/** How far apart the row's tags sit, px. */
export const TAG_GAP = 7.8 * TAG_K;

/** Board B's band, px, and how much the armed state thickens it. */
const BAND = 3.2;
const ARMED_THICK = 1.4;
/** A bead's radius on the band, px. */
const BEAD = BAND / 2 + 0.5;
/** How many flakes the forming carries, and the shed throws. */
const FORM_FLAKES = 10;
const SHED_FLAKES = 7;
/** How far into the forming the shell condenses in. */
const CONDENSE_FROM = 0.6;

// --- The dome ----------------------------------------------------------------------

/** Where a shell's dome sits and how big: board B's, a unit over the shoulders `c`, under the line `top`. */
export interface Dome {
  readonly base: Point;
  readonly rx: number;
  readonly ry: number;
}

/** Board B's dome over the shoulders `c` of a body `radius` round, held under the line `top`. */
export function domeOf(c: Point, radius: number, top: number): Dome {
  return { base: { x: c.x, y: c.y - 1 }, ...shellSize(c, radius, top) };
}

/** `dome`'s share of its turn for `degrees` round, 0 the right end and 90 the crown. */
function turnOf(degrees: number): number {
  return 1 - degrees / 180;
}

/** The point of `d` at `share` of its turn, as `dome` draws it; past 0 or 1 it runs on under the ends. */
function domePoint(d: Dome, share: number, out = 0): Point {
  const a = Math.PI * (1 + share);
  return { x: d.base.x + Math.cos(a) * (d.rx + out), y: d.base.y + Math.sin(a) * (d.ry + out) };
}

/** Where on `d` a bead sits, `degrees` round. */
export function beadAt(d: Dome, degrees: number): Point {
  return domePoint(d, turnOf(degrees));
}

/** The half shell's end on `side` (1 right, -1 left): where its link sits. */
export function halfEnd(d: Dome, side: number): Point {
  return domePoint(d, side > 0 ? 1 : 0);
}

/** The armed run-on from the half shell's end on `side`, down the same ellipse, `ARMED_LEN` long. */
export function runOn(d: Dome, side: number): Point[] {
  const way = side > 0 ? 1 : -1;
  const from = side > 0 ? 1 : 0;
  const points = [domePoint(d, from)];
  let length = 0;
  for (let index = 1; length < ARMED_LEN && index < 200; index += 1) {
    const p = domePoint(d, from + (way * index) / 100);
    const last = points[points.length - 1] ?? p;
    const gap = Math.hypot(p.x - last.x, p.y - last.y);
    if (length + gap >= ARMED_LEN) {
      points.push(along(last, p, (ARMED_LEN - length) / gap));
      break;
    }
    length += gap;
    points.push(p);
  }
  return points;
}

// --- The shells --------------------------------------------------------------------

export interface GiftShellLook {
  /** The weapon side, 1 right or -1 left: where the half shell leans. */
  readonly side: number;
  /** The half shell's armed state. */
  readonly armed?: boolean;
  readonly alpha?: number;
}

/** Board B's band along `d` from `from` to `to` of its turn: ash dark under ash, the pale rim outside. */
function band(
  painter: SignaturePainter,
  d: Dome,
  from: number,
  to: number,
  armed: boolean,
  alpha: number,
): void {
  const width = armed ? BAND + ARMED_THICK : BAND;
  const line = dome(d.base, d.rx, d.ry, from, to);
  painter.lineStyle(width, ASH_DARK, 0.9 * alpha);
  painter.strokePoints(line, false);
  painter.lineStyle(width / 2, ASH, 0.9 * alpha);
  painter.strokePoints(line, false);
  painter.lineStyle(0.8, armed ? IRON_LIT : ASH_PALE, (armed ? 0.95 : 0.6) * alpha);
  painter.strokePoints(dome(d.base, d.rx + width / 2, d.ry + width / 2, from, to), false);
}

/** `family`'s shell on the dome `d`, its link held under the line `top`. */
export function giftShell(
  painter: SignaturePainter,
  family: Family,
  d: Dome,
  top: number,
  look: GiftShellLook,
): void {
  const alpha = look.alpha ?? 1;
  if (family === "creation") {
    const half = SPLIT_GAP / 2;
    band(painter, d, turnOf(180), turnOf(90 + half), false, alpha);
    band(painter, d, turnOf(90 - half), turnOf(0), false, alpha);
    return;
  }
  if (family === "rider") {
    const armed = look.armed ?? false;
    const right = look.side > 0;
    const from = turnOf(right ? 90 : 90 + HALF_SPAN);
    const to = turnOf(right ? 90 - HALF_SPAN : 90);
    band(painter, d, from, to, armed, alpha);
    if (armed) {
      const tail = runOn(d, look.side);
      painter.lineStyle(2.4, ASH_DARK, 0.85 * alpha);
      painter.strokePoints(tail, false);
      painter.lineStyle(1.2, ASH, 0.95 * alpha);
      painter.strokePoints(tail, false);
      const last = tail[tail.length - 1];
      if (last !== undefined) {
        painter.fillStyle(ASH_PALE, 0.9 * alpha);
        painter.fillCircle(last.x, last.y, 1.3);
      }
    }
    const out = { x: look.side / Math.hypot(1, 0.35), y: 0.35 / Math.hypot(1, 0.35) };
    paintLinks(painter, halfEnd(d, look.side), out, { links: 1, alpha, top });
    return;
  }
  for (const degrees of BEAD_ANGLES) {
    const p = beadAt(d, degrees);
    painter.fillStyle(ASH_PALE, 0.6 * alpha);
    painter.fillCircle(p.x, p.y, BEAD + 0.5);
    painter.fillStyle(ASH_DARK, 0.95 * alpha);
    painter.fillCircle(p.x, p.y, BEAD);
    painter.fillStyle(ASH, 0.95 * alpha);
    painter.fillCircle(p.x - BEAD * 0.15, p.y - BEAD * 0.15, BEAD * 0.6);
  }
}

// --- The tags ----------------------------------------------------------------------

/** Points on a circle round `c`, `r` px, from `from` to `to` degrees, screen up positive. */
function arcPoints(c: Point, r: number, from: number, to: number): Point[] {
  const steps = Math.max(2, Math.ceil(Math.abs(to - from) / 6));
  return Array.from({ length: steps + 1 }, (_, index) => {
    const a = ((from + ((to - from) * index) / steps) * Math.PI) / 180;
    return { x: c.x + Math.cos(a) * r, y: c.y - Math.sin(a) * r };
  });
}

/** Each tag's glyph: strokes `[points, width]` and dots `[x, y, r]`, in units round the disc's centre. */
interface Glyph {
  readonly lines: readonly (readonly [readonly (readonly [number, number])[], number])[];
  readonly arcs: readonly (readonly [number, number, number, number])[];
  readonly dots: readonly (readonly [number, number, number])[];
}

const GLYPHS: Readonly<Record<GiftTag, Glyph>> = {
  // The sprout: a stem, two leaves, a bud.
  boon: {
    lines: [
      [
        [
          [0, 2.4],
          [0, -0.6],
        ],
        1.1,
      ],
      [
        [
          [0, 0.8],
          [-2.2, -1],
        ],
        1.1,
      ],
      [
        [
          [0, 0.8],
          [2.2, -1],
        ],
        1.1,
      ],
    ],
    arcs: [],
    dots: [[0, -1.8, 0.9]],
  },
  // The scatter: a seed and four rays out.
  explosive: {
    lines: [
      [1, 1],
      [1, -1],
      [-1, 1],
      [-1, -1],
    ].map(
      ([dx = 0, dy = 0]) =>
        [
          [
            [dx * 1.2, dy * 1.2],
            [dx * 2.2, dy * 2.2],
          ],
          1.1,
        ] as const,
    ),
    arcs: [],
    dots: [[0, 0, 1]],
  },
  // The cross.
  gift: {
    lines: [
      [
        [
          [-2.3, 0],
          [2.3, 0],
        ],
        1.3,
      ],
      [
        [
          [0, -2.3],
          [0, 2.3],
        ],
        1.3,
      ],
    ],
    arcs: [],
    dots: [],
  },
  // The twin edges: two parallel slants.
  zeal: {
    lines: [
      [
        [
          [-2.4, 2],
          [-0.6, -2.2],
        ],
        1.1,
      ],
      [
        [
          [0.4, 2.2],
          [2.2, -2],
        ],
        1.1,
      ],
    ],
    arcs: [],
    dots: [],
  },
  // The open link: a ring with a gap at the side.
  remedy: { lines: [], arcs: [[2.2, 40, 320, 1.2]], dots: [] },
  // The column: a thick bar on a base.
  strength: {
    lines: [
      [
        [
          [0, -2.4],
          [0, 1.4],
        ],
        1.8,
      ],
      [
        [
          [-2.2, 2.2],
          [2.2, 2.2],
        ],
        1.1,
      ],
    ],
    arcs: [],
    dots: [],
  },
  // The loop: a ring turned back on itself, a dot inside.
  memories: {
    lines: [
      [
        [
          [-0.4, -2.3],
          [0.6, -1.4],
        ],
        1.1,
      ],
    ],
    arcs: [[2.3, 100, 400, 1]],
    dots: [[0, 0, 0.7]],
  },
  // The funnel: a wide V into a stem.
  channeling: {
    lines: [
      [
        [
          [-2.4, -2.2],
          [0, 0.6],
          [2.4, -2.2],
        ],
        1.1,
      ],
      [
        [
          [0, 0.6],
          [0, 2.4],
        ],
        1.1,
      ],
    ],
    arcs: [],
    dots: [],
  },
  // The open eye, against the shut eyes of boards A and D.
  sight: {
    lines: [
      [
        [
          [-2.6, 0],
          [-1.2, -1.5],
          [1.2, -1.5],
          [2.6, 0],
          [1.2, 1.5],
          [-1.2, 1.5],
          [-2.6, 0],
        ],
        0.9,
      ],
    ],
    arcs: [],
    dots: [[0, 0, 0.9]],
  },
  // The double chevron, pointing on.
  haste: {
    lines: [
      [
        [
          [-2.2, -2],
          [-0.4, 0],
          [-2.2, 2],
        ],
        1.1,
      ],
      [
        [
          [0.4, -2],
          [2.2, 0],
          [0.4, 2],
        ],
        1.1,
      ],
    ],
    arcs: [],
    dots: [],
  },
};

/** How far a tag reaches from its centre at size `k`, px: its lit halo. */
export function tagReach(k = TAG_K): number {
  return 4.6 * k;
}

/**
 * The tag of `kind` at `p`: board B's iron glyph on an ash disc, `k` its
 * size. `lit` spends the core on the one beat it settled.
 */
export function paintGiftTag(
  painter: SignaturePainter,
  kind: GiftTag,
  p: Point,
  k = TAG_K,
  lit = false,
  alpha = 1,
): void {
  const ink = lit ? SPIRIT_CORE : IRON;
  const at = (x: number, y: number): Point => ({ x: p.x + x * k, y: p.y + y * k });
  painter.fillStyle(ASH, 0.9 * alpha);
  painter.fillCircle(p.x, p.y, 3.6 * k);
  painter.fillStyle(ASH_DARK, 0.5 * alpha);
  painter.fillCircle(p.x + 0.5 * k, p.y + 0.5 * k, 3.2 * k);
  if (lit) {
    painter.fillStyle(SPIRIT_CORE, 0.25 * alpha);
    painter.fillCircle(p.x, p.y, 4.6 * k);
  }
  const glyph = GLYPHS[kind];
  for (const [points, width] of glyph.lines) {
    painter.lineStyle(width * k, ink, alpha);
    painter.strokePoints(
      points.map(([x, y]) => at(x, y)),
      false,
    );
  }
  for (const [r, from, to, width] of glyph.arcs) {
    painter.lineStyle(width * k, ink, alpha);
    painter.strokePoints(arcPoints(p, r * k, from, to), false);
  }
  for (const [x, y, r] of glyph.dots) {
    const c = at(x, y);
    painter.fillStyle(ink, alpha);
    painter.fillCircle(c.x, c.y, r * k);
  }
}

/** Where the `index`th of a row of `count` tags sits, the row centred `TAG_ROW_Y` under the chest `chest`. */
export function tagSlot(chest: Point, index: number, count: number): Point {
  return { x: chest.x + (index - (count - 1) / 2) * TAG_GAP, y: chest.y + TAG_ROW_Y };
}

// --- The forming and the shed ------------------------------------------------------

/**
 * The forming's flakes, `k` of the way from round the feet `feet` of a body
 * `radius` round onto the dome `d`: each bows out under the straight way
 * up, so it never passes over its place on the dome.
 */
export function formFlakes(
  painter: SignaturePainter,
  d: Dome,
  feet: Point,
  radius: number,
  k: number,
  rnd: Rnd,
): void {
  for (let index = 0; index < FORM_FLAKES; index += 1) {
    const degrees = 8 + (index / (FORM_FLAKES - 1)) * 164;
    const to = domePoint(d, turnOf(degrees));
    const side = Math.cos((degrees * Math.PI) / 180) >= 0 ? 1 : -1;
    const from = { x: feet.x + side * (radius + 6 + rnd() * 6), y: feet.y - 1 - rnd() * 4 };
    const q = Math.min(1, Math.max(0, k * (0.85 + (index % 3) * 0.1)));
    const p = along(from, to, q, -6 * Math.sin(q * Math.PI));
    flake(painter, p, 1.5 + (1 - q) * 0.8, rnd, 0.5 + 0.45 * q);
    if (q < 0.85) {
      const ahead = along(p, to, 0.2);
      painter.lineStyle(0.6, ASH_PALE, 0.5 * (1 - q));
      painter.lineBetween(p.x, p.y, ahead.x, ahead.y);
    }
  }
}

/**
 * The forming, `k` of the cast: the flakes rising onto the dome, and past
 * `CONDENSE_FROM` of the way `family`'s shell condensing in.
 */
export function shellForm(
  painter: SignaturePainter,
  family: Family,
  d: Dome,
  feet: Point,
  radius: number,
  top: number,
  look: { readonly side: number; readonly k: number; readonly rnd: Rnd },
): void {
  formFlakes(painter, d, feet, radius, look.k, look.rnd);
  if (look.k > CONDENSE_FROM) {
    giftShell(painter, family, d, top, {
      side: look.side,
      alpha: (look.k - CONDENSE_FROM) / (1 - CONDENSE_FROM),
    });
  }
}

/** How far the shed's flakes fall under the dome, px at most, and out to its sides. */
export const SHED_FALL = 24;
export const SHED_OUT = 7;

/**
 * The shed, `t` of its way: `family`'s band crumbling off the dome `d`, its
 * ash falling down the sides to a sprinkle at the feet `feet`. Falling
 * only, never rising.
 */
export function shellShed(
  painter: SignaturePainter,
  family: Family,
  d: Dome,
  feet: Point,
  top: number,
  look: { readonly side: number; readonly t: number; readonly rnd: Rnd },
): void {
  const { t, rnd } = look;
  giftShell(painter, family, d, top, { side: look.side, alpha: Math.max(0, 1 - t * 1.3) });
  for (let index = 0; index < SHED_FLAKES; index += 1) {
    const degrees = 10 + (index / (SHED_FLAKES - 1)) * 160;
    const from = domePoint(d, turnOf(degrees));
    const side = Math.cos((degrees * Math.PI) / 180) >= 0 ? 1 : -1;
    const p = {
      x: from.x + side * (4 + rnd() * 3) * t,
      y: from.y + (10 + 14 * rnd()) * t,
    };
    flake(painter, p, 1.6, rnd, 0.9 * (1 - t * 0.4));
  }
  ashPile(painter, feet, Math.round(t * 6), rnd, 0.9);
}

// --- The creation payoffs (#5672) -------------------------------------------------------

/** Where the counted cleanse leaves a body, a share of its height over the feet: the shoulders. */
export const CLEANSE_SHOULDERS = 16 / 30;
/** How far out a cleanse flake's trail starts, and how far its flake drifts, px from the middle. */
export const CLEANSE_START = 6;
export const CLEANSE_FROM = 9;
export const CLEANSE_TO = 21;
/** How far a cleanse flake lifts as it drifts, px at most, and how far apart its rows are. */
export const CLEANSE_LIFT = 2;
export const CLEANSE_ROW = 4;
/** A cleanse flake's radius, px. */
const CLEANSE_FLAKE = 2;

/**
 * The counted cleanse (the study's `cleanseOf`), `t` 0..1 of its drift:
 * one flake per condition removed (`n`, a count of events, never an
 * amount) off alternate shoulders of the body at `at`, `tall` high, in
 * rows of two, each drifting out level and lifting at most
 * `CLEANSE_LIFT`, with a short pale trail, fading by 40%. Held under the
 * body's line. Board C's own `cleanse`, drifting up, is another look.
 */
export function countedCleanse(
  painter: SignaturePainter,
  at: Point,
  tall: number,
  n: number,
  t: number,
  rnd: Rnd,
  alpha = 1,
): void {
  const k = clamp01(t);
  const held = underBar(painter, at, tall);
  const shoulders = at.y - tall * CLEANSE_SHOULDERS;
  for (let index = 0; index < n; index += 1) {
    const side = index % 2 === 0 ? -1 : 1;
    const y = shoulders + Math.floor(index / 2) * CLEANSE_ROW;
    const p = {
      x: at.x + side * (CLEANSE_FROM + (CLEANSE_TO - CLEANSE_FROM) * k),
      y: y - CLEANSE_LIFT * k,
    };
    flake(held, p, CLEANSE_FLAKE, rnd, 0.95 * (1 - 0.4 * k) * alpha);
    held.lineStyle(0.6, ASH_PALE, 0.5 * (1 - k * 0.5) * alpha);
    held.lineBetween(at.x + side * CLEANSE_START, y, p.x - side * 2, p.y);
  }
}

/** How far over a body's feet the upright shard is thrown from, px at least. */
export const GROWTH_RISE = 60;

/**
 * The upright shard (the study's `growthShard`): board F's `shardIn`,
 * unlit, thrown from straight over `body`, so it stands upright in it and
 * points at no creature, no urn and no foe. Thrown from at least the
 * body's height, so it points down on the tallest body too.
 */
export function growthShard(
  painter: SignaturePainter,
  body: ChannelBody,
  rnd: Rnd,
  alpha = 1,
): void {
  const from = { x: body.at.x, y: body.at.y - Math.max(GROWTH_RISE, body.tall) };
  shardIn(painter, body, from, rnd, { lit: false, alpha });
}
