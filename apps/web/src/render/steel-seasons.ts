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
 *
 * The predators (#5632): Toxicity's three teal toadstools, Predatory
 * Season's paw pressed in tawny earth, Edge of Extinction's long bone and
 * Lacerate's claw rakes, the one elite, rimmed in the stag's gold. Three of
 * them pay, each a beast's mark on the ground under a body, at the hit only:
 * Predatory Season's feed, a paw print under the attacker its blow healed;
 * Edge of Extinction's cull, two bones crossed under each body its answer
 * hurt; Lacerate's rake, three gashes under each body its burst bled. The
 * cast message has no hits and draws nothing; nothing is drawn at the
 * corpse, the stag or the Ranger, and Edge of Extinction has no ring.
 */

import { ACTOR_RADIUS } from "./arena-snapshot.js";
import type { Box } from "./graphics-cull.js";
import { clamp01, TURN } from "./signature-kit.js";
import type {
  ImpactArt,
  ImpactFrame,
  ImpactHit,
  Point,
  SignaturePainter,
  SignatureTable,
} from "./skill-signatures.js";
import { STAG_GOLD } from "./stack-spirits.js";
import { ageOf, under } from "./steel-arrows.js";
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
import { topOf } from "./steel-wild.js";
import { at, blot, castShadow, litEdge, tokenAt } from "./steel-winds.js";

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
  toxicity: 8.4,
  "predatory-season": 8.5,
  "edge-of-extinction": 8.7,
  lacerate: 8.5,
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
  const cross = Math.acos(KNOT.cx / KNOT.rx);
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

// --- The predators' patches ----------------------------------------------------------

/** Each predator patch's ground, the study's `SEASON`. */
export const CAP = 0x2e8a76;
const CAP_LIT = 0x7fcbb6;
const CAP_DARK = 0x123a32;
export const SPOT = 0xefe6c8;
export const TAWNY = 0xc08a4a;
const TAWNY_LIT = 0xe6bb82;
const TAWNY_DARK = 0x4a2c14;
export const PAD = 0x3a2310;
export const BONE = 0xe3d9bd;
const BONE_LIT = 0xfbf7ea;
export const BONE_DARK = 0x6a6150;
export const GASH = 0x7c1b17;
export const GASH_LIT = 0xd8382e;
const GASH_DARK = 0x2e0806;

/** A round oval of radius `r` about the point `q`, squashed as the ground is. */
function disc(q: Point, r: number, k: number, count = 12): Point[] {
  return Array.from({ length: count }, (_, index) => {
    const t = (index / count) * TURN;
    return at(q, r * Math.cos(t), r * Math.sin(t), k);
  });
}

/** The north-west light along the upper-left of a disc of radius `r` about `q`. */
function litRim(
  painter: SignaturePainter,
  q: Point,
  r: number,
  k: number,
  colour: number,
  alpha: number,
  width: number,
): void {
  const rim = Array.from({ length: 9 }, (_, index) => {
    const t = Math.PI * (1.05 + (0.65 * index) / 8);
    return at(q, r * Math.cos(t), r * Math.sin(t), k);
  });
  line(painter, rim, width, colour, 0.85 * alpha);
}

/** The toadstools' caps: local centre, radius, and the cream spots on each. */
const CAPS = [
  {
    x: -3.8,
    y: 2,
    r: 4.6,
    spots: [
      [-1.4, -0.8],
      [1.2, 0.9],
      [0.6, -1.9],
    ],
  },
  {
    x: 4,
    y: 1,
    r: 4,
    spots: [
      [-1, 0.9],
      [1.3, -0.6],
      [-0.4, -1.6],
    ],
  },
  {
    x: 0.2,
    y: -4.4,
    r: 3.5,
    spots: [
      [-1.1, 0.4],
      [1, -0.7],
    ],
  },
] as const;

/** Toxicity: three flat teal caps, 9, 8 and 7 u across, in a trefoil, cream spots on each. */
const toadstools: Patch = (painter, p, k, alpha) => {
  for (const cap of CAPS) {
    castShadow(painter, disc(at(p, cap.x, cap.y, k), cap.r, k, 18), alpha);
  }
  for (const cap of CAPS) {
    const q = at(p, cap.x, cap.y, k);
    fill(painter, disc(q, cap.r + 0.8, k, 18), CAP_DARK, alpha);
    fill(painter, disc(q, cap.r, k, 18), CAP, alpha);
    litRim(painter, q, cap.r, k, CAP_LIT, alpha, 1.1);
    for (const [sx, sy] of cap.spots) {
      fill(painter, disc(at(q, sx, sy, k), 0.85, k, 8), SPOT, 0.95 * alpha);
    }
  }
};

/** The paw's four toes: local centre and turn. */
const TOES = [
  [-4.6, -1.4, -0.5],
  [-1.7, -3.6, -0.2],
  [1.7, -3.7, 0.2],
  [4.6, -1.6, 0.5],
] as const;

/** Predatory Season: a round patch of tawny earth 16 u across, one big print pressed into it, a broad pad and four toes. */
const pawPrint: Patch = (painter, p, k, alpha) => {
  const outline = Array.from({ length: 32 }, (_, index) => {
    const t = (index / 32) * TURN;
    const r = 8 + 0.5 * Math.cos(t * 3 + 0.4);
    return at(p, Math.cos(t) * r, Math.sin(t) * r, k);
  });
  castShadow(painter, outline, alpha);
  blot(painter, outline, TAWNY, TAWNY_DARK, alpha);
  litEdge(painter, outline, p, TAWNY_LIT, alpha, 1.2);
  const pad = ovalAt(p, 0, 2.3, 4.2, 3.3, 0, k, 20);
  fill(painter, pad, PAD, alpha);
  line(painter, pad, 0.5, TAWNY_DARK, alpha, true);
  for (const [x, y, rot] of TOES) {
    const toe = ovalAt(p, x, y, 1.45, 2.05, rot, k, 14);
    fill(painter, toe, PAD, alpha);
    line(painter, toe, 0.5, TAWNY_DARK, alpha, true);
  }
};

/** The long bone's turn, half shaft, half width and knob radius, u. */
const LONG_BONE = { rot: -0.62, half: 6.2, width: 1.55, knob: 2.25 } as const;

/** Edge of Extinction: one bleached bone 17 u long lying north-east to south-west, a narrow shaft with two knobbed ends. */
const longBone: Patch = (painter, p, k, alpha) => {
  const { rot, half, width, knob } = LONG_BONE;
  const shaft = [
    turned(p, -half, -width, rot, k),
    turned(p, half, -width, rot, k),
    turned(p, half, width, rot, k),
    turned(p, -half, width, rot, k),
  ];
  // West-north, west-south, east-north, east-south.
  const knobs = [-1, 1].flatMap((sx) =>
    [-1, 1].map((sy) => turned(p, sx * (half + 0.4), sy * 1.7, rot, k)),
  );
  castShadow(painter, shaft, alpha);
  for (const q of knobs) {
    castShadow(painter, disc(q, knob, k), alpha);
  }
  for (const q of knobs) {
    fill(painter, disc(q, knob + 0.8, k), BONE_DARK, alpha);
  }
  fill(painter, shaft, BONE, alpha);
  line(painter, shaft, 0.8, BONE_DARK, alpha, true);
  for (const q of knobs) {
    fill(painter, disc(q, knob, k), BONE, alpha);
  }
  fill(painter, shaft, BONE, alpha);
  line(
    painter,
    [turned(p, -half + 1.2, -width + 0.5, rot, k), turned(p, half - 1.2, -width + 0.5, rot, k)],
    0.9 * k,
    BONE_LIT,
    0.85 * alpha,
  );
  for (const q of [knobs[0], knobs[2]]) {
    if (q !== undefined) {
      litRim(painter, q, knob, k, BONE_LIT, alpha, 1);
    }
  }
};

/** The claw rakes' turn, and each gash's offset across them and half length, u. */
const RAKES = { rot: 0.7, gashes: [-4.3, 0, 4.3], long: 7.6, short: 6.6 } as const;

/** Lacerate: three gashes torn through turf from the north-west to the south-east, 15 u long, red in the furrow, a lit green lip, gold-rimmed. */
const clawRakes: Patch = (painter, p, k, alpha) => {
  const { rot } = RAKES;
  const gashes = RAKES.gashes.map((o) => {
    const half = o === 0 ? RAKES.long : RAKES.short;
    const top: Point[] = [];
    const bottom: Point[] = [];
    for (let index = 0; index <= 14; index += 1) {
      const sx = -half + (2 * half * index) / 14;
      const w = 1.55 * Math.pow(Math.max(0, 1 - (sx / half) * (sx / half)), 0.6);
      top.push(turned(p, sx, o - w, rot, k));
      bottom.push(turned(p, sx, o + w, rot, k));
    }
    return [...top, ...bottom.reverse()];
  });
  for (const gash of gashes) {
    castShadow(painter, gash, alpha);
  }
  for (const gash of gashes) {
    blot(painter, gash, GASH, GASH_DARK, alpha);
    line(painter, gash.slice(2, gash.length / 2 - 2), 0.9 * k, TURF_LIT, 0.85 * alpha);
  }
  RAKES.gashes.forEach((o) => {
    const half = (o === 0 ? RAKES.long : RAKES.short) - 1.6;
    line(
      painter,
      [turned(p, -half, o, rot, k), turned(p, half, o, rot, k)],
      0.8 * k,
      GASH_LIT,
      0.95 * alpha,
    );
  });
  for (const gash of gashes) {
    line(painter, gash, 1, STAG_GOLD, 0.95 * alpha, true);
  }
};

// --- The predators' tokens -----------------------------------------------------------

/** Three teal dots with cream centres. */
const toadstoolToken: Token = (painter, h) => {
  for (const [x, y] of [
    [-0.45, 0.3],
    [0.5, 0.2],
    [0, -0.5],
  ] as const) {
    const q = tokenAt(h, x, y);
    painter.fillStyle(CAP, 1);
    painter.fillCircle(q.x, q.y, 1.3);
    painter.fillStyle(SPOT, 1);
    painter.fillCircle(q.x, q.y, 0.45);
  }
};

/** A pad and four toes on tawny. */
const pawToken: Token = (painter, h) => {
  painter.fillStyle(TAWNY, 1);
  painter.fillCircle(h.x, h.y, TOKEN_R);
  fill(painter, tokenOval(h, 0, 0.3, 0.5, 0.38, 0, 12), PAD, 1);
  painter.fillStyle(PAD, 1);
  for (const [x, y] of [
    [-0.55, -0.25],
    [-0.2, -0.55],
    [0.2, -0.55],
    [0.55, -0.25],
  ] as const) {
    const q = tokenAt(h, x, y);
    painter.fillCircle(q.x, q.y, 0.5);
  }
};

/** A token point `x` along and `y` across a line turned by `rot`. */
function tokenTurned(h: Point, x: number, y: number, rot: number): Point {
  return tokenAt(h, x * Math.cos(rot) - y * Math.sin(rot), x * Math.sin(rot) + y * Math.cos(rot));
}

/** A pale dumbbell lying as the long bone does. */
const boneToken: Token = (painter, h) => {
  const { rot } = LONG_BONE;
  line(painter, [tokenTurned(h, -0.7, 0, rot), tokenTurned(h, 0.7, 0, rot)], 0.9, BONE, 1);
  painter.fillStyle(BONE, 1);
  for (const sx of [-0.72, 0.72]) {
    for (const sy of [-0.2, 0.2]) {
      const q = tokenTurned(h, sx, sy, rot);
      painter.fillCircle(q.x, q.y, 0.62);
    }
  }
};

/** Three red strokes in the stag's gold ring. */
const rakeToken: Token = (painter, h) => {
  for (const o of [-0.45, 0, 0.45]) {
    line(
      painter,
      [tokenTurned(h, -0.62, o, RAKES.rot), tokenTurned(h, 0.62, o, RAKES.rot)],
      0.7,
      GASH_LIT,
      1,
    );
  }
  painter.lineStyle(0.5, STAG_GOLD, 1);
  painter.strokeCircle(h.x, h.y, TOKEN_R);
};

// --- The payoffs: a beast's mark at a body's feet ------------------------------------

/** How long Predatory Season's feed, Edge of Extinction's cull and Lacerate's rake play, s. */
export const FEED_SECONDS = 0.3;
export const CULL_SECONDS = 0.4;
export const RAKE_SECONDS = 0.4;
/** How far past the rim any payoff may reach, px. */
export const PAYOFF_PAST = 8;
/** Under reduced motion each holds here: the print pressed, the bones settled, the gashes torn their length. */
const FEED_STILL = 0.5;
const CULL_STILL = 0.5;
const RAKE_STILL = 0.6;

/** How far through `seconds` a payoff is; held at `still` under reduced motion. */
function progressOf(frame: ImpactFrame, seconds: number, still: number): number {
  return frame.reducedMotion ? still : clamp01(ageOf(frame) / seconds);
}

/** The fade from `from` of a payoff's life to its end. */
function fadeOf(k: number, from: number): number {
  return (k > from ? 1 - (k - from) / (1 - from) : 1) * 0.95;
}

/** Everything a payoff paints round the feet `x`, `y` of a body `radius` across. */
function payoffBounds(x: number, y: number, radius: number): Box {
  const side = radius + PAYOFF_PAST;
  return { left: x - side, top: y - side, right: x + side, bottom: y + side };
}

/** A point `along` the unit `d` and `across` its normal from `c`. */
function offset(c: Point, d: Point, along: number, across: number): Point {
  return { x: c.x + d.x * along - d.y * across, y: c.y + d.y * along + d.x * across };
}

/** An oval `rx` by `ry` about `c`, flat on screen. */
function flatOval(c: Point, rx: number, ry: number, count: number): Point[] {
  return Array.from({ length: count }, (_, index) => {
    const t = (index / count) * TURN;
    return { x: c.x + Math.cos(t) * rx, y: c.y + Math.sin(t) * ry };
  });
}

/** The feed's four toes past the pad, px across and down. */
const FEED_TOES = [
  [-3.6, 2.4],
  [-1.3, 3.2],
  [1.3, 3.2],
  [3.6, 2.4],
] as const;

/**
 * Predatory Season's feed at `k` of its life: one small paw print presses
 * in at the attacker's lower rim, pointing away from the body, the pad at
 * r+1.5 to r+5.3, the toes to r+7.6. Tawny edged dark, under the body.
 */
function paintFeed(painter: SignaturePainter, hit: ImpactHit, radius: number, k: number): void {
  const press = Math.min(1, k / 0.35);
  const alpha = fadeOf(k, 0.6);
  const top = topOf(hit.at, hit.tall);
  const c = { x: hit.at.x, y: hit.at.y + radius + 3.4 };
  const pad = flatOval(c, 2.7 * press, 1.9 * press, 14).map((q) => under(q, top));
  fill(painter, pad, TAWNY, alpha);
  line(painter, pad, 0.7, PAD, alpha, true);
  for (const [dx, dy] of FEED_TOES) {
    const q = under({ x: c.x + dx * press, y: c.y + dy * press }, top);
    fill(painter, flatOval(q, 1.15 * press, press, 10), PAD, alpha);
    fill(painter, flatOval(q, 0.75 * press, 0.65 * press, 10), TAWNY, alpha);
  }
}

/**
 * Edge of Extinction's cull at `k` of its life: two pale bones cross under
 * the body on its diagonals, their knobbed ends sliding in from r+8 to
 * r+5.6, fading from 0.6. Only the four ends show past the rim.
 */
function paintCull(painter: SignaturePainter, hit: ImpactHit, radius: number, k: number): void {
  const slide = Math.min(1, k / 0.4);
  const alpha = fadeOf(k, 0.6);
  const reach = radius + PAYOFF_PAST - 2.4 * slide;
  const top = topOf(hit.at, hit.tall);
  for (const t of [Math.PI / 4, (3 * Math.PI) / 4]) {
    const d = { x: Math.cos(t), y: Math.sin(t) };
    const shaft = [
      offset(hit.at, d, -reach, 1.3),
      offset(hit.at, d, reach, 1.3),
      offset(hit.at, d, reach, -1.3),
      offset(hit.at, d, -reach, -1.3),
    ].map((q) => under(q, top));
    painter.fillStyle(BONE_DARK, alpha);
    for (const q of shaft) {
      painter.fillCircle(q.x, q.y, 2.1);
    }
    fill(painter, shaft, BONE, alpha);
    line(painter, shaft, 0.8, BONE_DARK, alpha, true);
    painter.fillStyle(BONE, alpha);
    for (const q of shaft) {
      painter.fillCircle(q.x, q.y, 1.35);
    }
    fill(painter, shaft, BONE, alpha);
  }
}

/**
 * Lacerate's rake at `k` of its life: three red gashes tear across the
 * ground under the body from the north-west to the south-east, growing
 * over the first half and fading from 0.65, their ends past the rim on
 * both sides and inside r+8.
 */
function paintRake(painter: SignaturePainter, hit: ImpactHit, radius: number, k: number): void {
  const grow = Math.min(1, k / 0.5);
  const alpha = fadeOf(k, 0.65);
  const top = topOf(hit.at, hit.tall);
  const d = { x: Math.cos(RAKES.rot), y: Math.sin(RAKES.rot) };
  for (const o of [-5, 0, 5]) {
    const half = radius + (o === 0 ? 6.4 : 5);
    const upper: Point[] = [];
    const lower: Point[] = [];
    for (let index = 0; index <= 12; index += 1) {
      const sx = -half + (2 * half * grow * index) / 12;
      const w = 1.4 * Math.pow(Math.max(0, 1 - (sx / half) * (sx / half)), 0.6);
      upper.push(under(offset(hit.at, d, sx, o - w), top));
      lower.push(under(offset(hit.at, d, sx, o + w), top));
    }
    const gash = [...upper, ...lower.reverse()];
    fill(painter, gash, GASH, alpha);
    line(painter, gash, 0.6, GASH_LIT, alpha, true);
    line(
      painter,
      [
        under(offset(hit.at, d, -(half - 1.5), o), top),
        under(offset(hit.at, d, (half - 1.5) * (2 * grow - 1), o), top),
      ],
      0.7,
      GASH_LIT,
      alpha,
    );
  }
}

/** A payoff painted in the ground part under each hit `earned` says, for `seconds`; nothing for the cast's empty hits. */
function groundPayoff(
  seconds: number,
  still: number,
  earned: (hit: ImpactHit) => boolean,
  paint: (painter: SignaturePainter, hit: ImpactHit, radius: number, k: number) => void,
): ImpactArt {
  return {
    life: () => seconds,
    paintGround(painter, frame) {
      if (ageOf(frame) >= seconds) {
        return;
      }
      for (const hit of frame.hits) {
        if (earned(hit)) {
          paint(painter, hit, frame.radius, progressOf(frame, seconds, still));
        }
      }
    },
    paintAir() {
      // A beast's mark lies on the ground, under the body.
    },
    bounds: payoffBounds,
  };
}

/** Predatory Season's feed under the attacker its blow healed; one hit per message, at `at`. */
const FEED_PAYOFF = groundPayoff(FEED_SECONDS, FEED_STILL, (hit) => hit.healed >= 1, paintFeed);

/** Edge of Extinction's cull under each body the answer damaged, a killing one alike. */
const CULL_PAYOFF: ImpactArt = {
  ...groundPayoff(CULL_SECONDS, CULL_STILL, (hit) => hit.damage >= 1, paintCull),
  hitBounds: (p) => payoffBounds(p.x, p.y, ACTOR_RADIUS),
};

/** Lacerate's rake under each body the burst bled, one per hit, never one per condition. */
const RAKE_PAYOFF: ImpactArt = {
  ...groundPayoff(RAKE_SECONDS, RAKE_STILL, (hit) => hit.applied.includes("bleeding"), paintRake),
  hitBounds: (p) => payoffBounds(p.x, p.y, ACTOR_RADIUS),
};

// Beast Mastery, the predators (#5632).

export const TOXICITY = ritualSignature({ patch: toadstools, token: toadstoolToken, earth: CAP });
export const PREDATORY_SEASON = ritualSignature(
  { patch: pawPrint, token: pawToken, earth: TAWNY },
  FEED_PAYOFF,
);
export const EDGE_OF_EXTINCTION = ritualSignature(
  { patch: longBone, token: boneToken, earth: BONE },
  CULL_PAYOFF,
);
export const LACERATE = ritualSignature(
  { patch: clawRakes, token: rakeToken, earth: GASH },
  RAKE_PAYOFF,
);

export const STEEL_SEASONS_SIGNATURES: SignatureTable = {
  // Beast Mastery, the seasons and the costs: the fertile turf, the knot, the horseshoe and the seal-stone (#5631).
  "ranger.fertile-season": FERTILE_SEASON,
  "ranger.symbiosis": SYMBIOSIS,
  "ranger.energizing-wind": ENERGIZING_WIND,
  "ranger.primal-echoes": PRIMAL_ECHOES,
  // Beast Mastery, the predators: the toadstools, the paw, the long bone and the claw rakes (#5632).
  "ranger.toxicity": TOXICITY,
  "ranger.predatory-season": PREDATORY_SEASON,
  "ranger.edge-of-extinction": EDGE_OF_EXTINCTION,
  "ranger.lacerate": LACERATE,
};
