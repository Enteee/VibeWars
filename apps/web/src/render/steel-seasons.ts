/**
 * The Steel seasons (#5631), after `docs/art/5273-steel-seasons-study.md`:
 * board L, the Ranger plants a stag, and a beast has been here. The stag, the
 * planting, the token's ink disc, the arrival and the two ends are board J's
 * (`steel-rituals.ts`), unchanged; a board L patch is a beast's sign left on
 * the ground, and its token names it in the halo. Fertile Season, Symbiosis,
 * Energizing Wind and Primal Echoes pay nothing: nothing they do reaches a
 * message with anything to draw.
 *
 * - **The patch** (`spiritBody`), keyed on the body's `creatureSkillId`:
 *   one bold silhouette at the stag's feet, squashed by `VIEW_SQUASH`, lit
 *   from the north-west, casting its own shape 1.4 u south-east, still. The
 *   fertile turf, a bright leaf pointed at both ends lying north-east, a
 *   cloven hoofprint pressed in it; the knot, a green runner and a tan one,
 *   each a loop linked through the other; the horseshoe, seven pale blue
 *   stones in a U opening east; the seal-stone, a chamfered slate square
 *   pressed with one ring. The leaf and the U never turn with the stag: no
 *   frame field gives them a heading.
 * - **The token**, the same four in small on J's ink disc: a leaf with two
 *   dark dots, two linked loops, five stones in a U, a square with a ring.
 *   They read by colour and silhouette.
 *
 * None of the four is elite: no gold. Nothing reaches the bar line, nothing
 * fills the reach, and nothing of ours loops.
 */

import type { Point, SignaturePainter } from "./skill-signatures.js";
import {
  fill,
  LIGHT,
  line,
  ritualSignature,
  SHADOW_ALPHA,
  TOKEN_R,
  type Patch,
  type Token,
} from "./steel-rituals.js";
import { step } from "./steel-vocab.js";
import { at, blot, castShadow, litEdge, tokenAt } from "./steel-winds.js";

const TURN = 2 * Math.PI;
const SHADOW = 0x000000;

/** Each patch's ground, the study's `SEASON`. */
export const TURF = 0x5c9b3d;
export const TURF_LIT = 0xa3d975;
const TURF_DARK = 0x223f18;
export const HOOF = 0x2b1d10;
export const VINE = 0x6f9f3a;
const VINE_DARK = 0x2c4316;
export const RUNNER = 0xc0a060;
const RUNNER_LIT = 0xeedcb0;
const RUNNER_DARK = 0x5a4420;
export const STONE = 0x7f9bbd;
export const STONE_LIT = 0xc6d7ea;
const STONE_DARK = 0x324259;
const SLATE = 0x6c6774;
export const SLATE_LIT = 0xa29ca8;
const SLATE_DARK = 0x2a2730;
export const PRESS = 0x16141a;

/** How far each patch reaches from the feet, u: the study's `PATCH_R`. */
export const PATCH_R = {
  "fertile-season": 8.6,
  symbiosis: 8.6,
  "energizing-wind": 8.7,
  "primal-echoes": 7.7,
} as const;

/** A local point `x` across and `y` down, turned by `rot`, about `p`, opened `k`. */
function turned(p: Point, x: number, y: number, rot: number, k: number): Point {
  const c = Math.cos(rot);
  const s = Math.sin(rot);
  return at(p, x * c - y * s, x * s + y * c, k);
}

/** An oval `rx` by `ry` about the local point `cx`, `cy`, turned by `rot`, squashed as the ground is. */
function ovalAt(
  p: Point,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  rot: number,
  k: number,
  count = 18,
): Point[] {
  return Array.from({ length: count }, (_, index) => {
    const t = (index / count) * TURN;
    const lx = rx * Math.cos(t);
    const ly = ry * Math.sin(t);
    return at(
      p,
      cx + lx * Math.cos(rot) - ly * Math.sin(rot),
      cy + lx * Math.sin(rot) + ly * Math.cos(rot),
      k,
    );
  });
}

/** A stroke's south-east shadow: the same line moved 1.4 u down-right. */
function strokeShadow(
  painter: SignaturePainter,
  points: readonly Point[],
  width: number,
  alpha: number,
): void {
  line(
    painter,
    points.map((q) => step(q, LIGHT, -1.4)),
    width,
    SHADOW,
    SHADOW_ALPHA * alpha,
    true,
  );
}

// --- The patches ---------------------------------------------------------------------

/** The leaf's turn: its long axis lies north-east. */
const LEAF_ROT = -0.5;

/** Fertile Season: a broad leaf of bright turf, 17 by 11 u, pointed at both ends, lying north-east, a dark midrib, and a cloven hoofprint pressed in its middle. */
const fertileTurf: Patch = (painter, p, k, alpha) => {
  const r = PATCH_R["fertile-season"];
  const outline = Array.from({ length: 36 }, (_, index) => {
    const t = (index / 36) * TURN;
    const c = Math.cos(t);
    return turned(p, r * c, 5.6 * Math.sin(t) * (1 - 0.55 * c * c), LEAF_ROT, k);
  });
  castShadow(painter, outline, alpha);
  blot(painter, outline, TURF, TURF_DARK, alpha);
  litEdge(painter, outline, p, TURF_LIT, alpha, 1.2);
  line(
    painter,
    [turned(p, -7.4, 0, LEAF_ROT, k), turned(p, 7.4, 0, LEAF_ROT, k)],
    0.7,
    TURF_DARK,
    0.8 * alpha,
  );
  // The hoofprint: two dark kidneys pointing north.
  for (const dx of [-1.9, 1.9]) {
    const kidney = ovalAt(p, dx, 0.2, 1.5, 2.9, dx < 0 ? -0.3 : 0.3, k, 14);
    fill(painter, kidney, HOOF, alpha);
    line(painter, kidney, 0.5, TURF_DARK, alpha, true);
  }
};

/** The knot's loops, u: each 11 by 7, their centres 3.4 either side of the feet, the pair a little north-east. */
const KNOT = { rx: 5.4, ry: 3.5, cx: 3.4, rot: -0.25, width: 2.3, edge: 1.4 } as const;

/** Symbiosis: two runners, one green and one tan, each bent into a loop and linked through the other, 17 u across. */
const knot: Patch = (painter, p, k, alpha) => {
  const arc = (sx: number, t0: number, t1: number, count = 28): Point[] =>
    Array.from({ length: count + 1 }, (_, index) => {
      const t = t0 + ((t1 - t0) * index) / count;
      return turned(p, sx + KNOT.rx * Math.cos(t), KNOT.ry * Math.sin(t), KNOT.rot, k);
    });
  const width = KNOT.width * k;
  const west = arc(-KNOT.cx, 0, TURN);
  const east = arc(KNOT.cx, 0, TURN);
  strokeShadow(painter, west, width, alpha);
  strokeShadow(painter, east, width, alpha);
  line(painter, west, width + KNOT.edge, VINE_DARK, alpha, true);
  line(painter, east, width + KNOT.edge, RUNNER_DARK, alpha, true);
  line(painter, west, width, VINE, alpha, true);
  line(painter, east, width, RUNNER, alpha, true);
  // Linked: the green runner passes back over the tan at the upper crossing.
  const cross = Math.acos(-KNOT.cx / KNOT.rx);
  line(
    painter,
    arc(-KNOT.cx, -cross - 0.42, -cross + 0.42, 8),
    width + KNOT.edge,
    VINE_DARK,
    alpha,
  );
  line(painter, arc(-KNOT.cx, -cross - 0.4, -cross + 0.4, 8), width, VINE, alpha);
  // The north-west light along each loop's upper edge.
  for (const [sx, lit] of [
    [-KNOT.cx, TURF_LIT],
    [KNOT.cx, RUNNER_LIT],
  ] as const) {
    const edge = arc(sx, Math.PI * 1.08, Math.PI * 1.7, 10).map((q) => step(q, LIGHT, 0.6 * k));
    line(painter, edge, 0.8 * k, lit, 0.7 * alpha);
  }
};

/** The horseshoe's stones, u: their radii from the U's north end round the west to its south end. */
const STONES = [2.2, 2.5, 2.7, 2.6, 2.7, 2.5, 2.2] as const;
/** The U's radius, u. */
const SHOE_R = 6;

/** Energizing Wind: seven pale blue stones set in a U of radius 6 u, always open to the east, each a small lit plate. */
const horseshoe: Patch = (painter, p, k, alpha) => {
  const stones = STONES.map((r, index) => {
    const t = Math.PI / 3 + ((index / (STONES.length - 1)) * 4 * Math.PI) / 3;
    return { x: Math.cos(t) * SHOE_R, y: Math.sin(t) * SHOE_R, r };
  });
  for (const { x, y, r } of stones) {
    castShadow(painter, ovalAt(p, x, y, r, r, 0, k, 12), alpha);
  }
  for (const { x, y, r } of stones) {
    fill(painter, ovalAt(p, x, y, r + 0.7, r + 0.7, 0, k, 12), STONE_DARK, alpha);
    fill(painter, ovalAt(p, x, y, r, r, 0, k, 12), STONE, alpha);
    const rim = Array.from({ length: 9 }, (_, index) => {
      const t = Math.PI * (1.05 + (0.65 * index) / 8);
      return at(p, x + Math.cos(t) * r, y + Math.sin(t) * r, k);
    });
    line(painter, rim, 1, STONE_LIT, 0.85 * alpha);
  }
};

/** The seal-stone's half side, its chamfer and its turn, u and rad; its press ring's radius. */
const SEAL = { half: 6.4, chamfer: 1.3, rot: 0.17, ring: 3.3 } as const;

/** Primal Echoes: a squared slate 13 u a side, turned a little, its corners chamfered, pressed with one ring. */
const sealStone: Patch = (painter, p, k, alpha) => {
  const { half, chamfer, rot } = SEAL;
  const outline: Point[] = [];
  for (const [sx, sy] of [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ] as const) {
    // Two points per corner, the chamfer between them, in order round the square.
    const along = turned(p, sx * (half - chamfer), sy * half, rot, k);
    const down = turned(p, sx * half, sy * (half - chamfer), rot, k);
    outline.push(...(sx * sy < 0 ? [along, down] : [down, along]));
  }
  castShadow(painter, outline, alpha);
  blot(painter, outline, SLATE, SLATE_DARK, alpha);
  litEdge(painter, outline, p, SLATE_LIT, alpha, 1.2);
  line(
    painter,
    ovalAt(p, 0, 0, SEAL.ring, SEAL.ring, 0, k, 20),
    1.5 * k,
    PRESS,
    0.95 * alpha,
    true,
  );
  fill(painter, ovalAt(p, 0, 0, 1.1, 1.1, 0, k, 10), PRESS, 0.95 * alpha);
};

// --- The tokens ----------------------------------------------------------------------

/** A small turned oval about the halo `h`, in token radii. */
function tokenOval(
  h: Point,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  rot: number,
  count: number,
): Point[] {
  return Array.from({ length: count }, (_, index) => {
    const t = (index / count) * TURN;
    const lx = rx * Math.cos(t);
    const ly = ry * Math.sin(t);
    return tokenAt(
      h,
      cx + lx * Math.cos(rot) - ly * Math.sin(rot),
      cy + lx * Math.sin(rot) + ly * Math.cos(rot),
    );
  });
}

const turfToken: Token = (painter, h) => {
  const leaf = tokenOval(h, 0, 0, 1, 0.55, LEAF_ROT, 16);
  fill(painter, leaf, TURF, 1);
  line(painter, leaf, 0.4, TURF_DARK, 1, true);
  for (const dx of [-0.22, 0.22]) {
    fill(painter, tokenOval(h, dx, 0, 0.18, 0.36, dx < 0 ? -0.3 : 0.3, 8), HOOF, 1);
  }
};

/** Two loops of a figure eight, the green one west, the tan one east. */
const knotToken: Token = (painter, h) => {
  const lobe = (t0: number, t1: number): Point[] =>
    Array.from({ length: 13 }, (_, index) => {
      const t = t0 + ((t1 - t0) * index) / 12;
      const d = 1 + Math.sin(t) * Math.sin(t);
      return tokenAt(h, (0.98 * Math.cos(t)) / d, (0.98 * Math.sin(t) * Math.cos(t)) / d - 0.02);
    });
  line(painter, lobe(-1.5, 1.5), 1.1, VINE, 1);
  line(painter, lobe(1.65, 4.65), 1.1, RUNNER, 1);
};

const shoeToken: Token = (painter, h) => {
  painter.fillStyle(STONE, 1);
  for (let index = 0; index < 5; index += 1) {
    const t = Math.PI / 3 + ((index / 4) * 4 * Math.PI) / 3;
    const q = tokenAt(h, Math.cos(t) * 0.68, Math.sin(t) * 0.68);
    painter.fillCircle(q.x, q.y, 0.9);
  }
};

const sealToken: Token = (painter, h) => {
  const square = [
    tokenAt(h, -0.8, -0.8),
    tokenAt(h, 0.8, -0.8),
    tokenAt(h, 0.8, 0.8),
    tokenAt(h, -0.8, 0.8),
  ];
  fill(painter, square, SLATE, 1);
  line(painter, square, 0.4, SLATE_DARK, 1, true);
  painter.lineStyle(0.6, PRESS, 1);
  painter.strokeCircle(h.x, h.y, TOKEN_R * 0.42);
};

// Beast Mastery, the seasons and the costs (#5631).

export const FERTILE_SEASON = ritualSignature({
  patch: fertileTurf,
  token: turfToken,
  earth: TURF_LIT,
});
export const SYMBIOSIS = ritualSignature({ patch: knot, token: knotToken, earth: VINE });
export const ENERGIZING_WIND = ritualSignature({
  patch: horseshoe,
  token: shoeToken,
  earth: STONE_LIT,
});
export const PRIMAL_ECHOES = ritualSignature({
  patch: sealStone,
  token: sealToken,
  earth: SLATE_LIT,
});
