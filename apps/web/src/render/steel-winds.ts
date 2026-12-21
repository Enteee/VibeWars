/**
 * The Steel winds (#5622), after `docs/art/5273-steel-winds-study.md`: board
 * K, the Ranger plants a stag, and the air round it turns. The stag, the
 * planting, the token's ink disc, the arrival and the two ends are board J's
 * (`steel-rituals.ts`), unchanged; a board K patch is what the wind leaves on
 * the ground, and its token names it in the halo. Winnowing, Quickening
 * Zephyr, Roaring Winds and Favorable Winds pay nothing.
 *
 * - **The patch** (`spiritBody`), keyed on the body's `creatureSkillId`:
 *   one bold silhouette at the stag's feet, squashed 0.74 down, lit from the
 *   north-west, casting its own shape 1.4 u south-east, still. The chaff, a
 *   straw bar combed by two husk grooves; the curl, one leaf-green comma
 *   curling in; the fan, grass laid flat in a wedge opening east from a
 *   point on the west; the chevron, dust driven into one ">" pointing east.
 *   The fan and the chevron never turn with the stag: no frame field gives
 *   the wind a heading.
 * - **The token**, the same four in small on J's ink disc: a bar, a curl, a
 *   wedge, a chevron. They read by colour and silhouette.
 *
 * No gold: none of the four is elite. Nothing reaches the stag's bar line,
 * nothing fills the reach, and nothing of ours loops.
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

const TURN = 2 * Math.PI;
const SHADOW = 0x000000;

/** Each patch's ground, the study's `WIND`. */
export const CHAFF = 0xd6c79e;
const CHAFF_LIT = 0xf2e9cc;
export const HUSK = 0x6b5232;
export const LEAF = 0x86cf9c;
const LEAF_LIT = 0xc9f2d4;
const LEAF_DARK = 0x2c6146;
export const GRASS = 0x9aa64c;
const GRASS_LIT = 0xcbd47e;
const GRASS_DARK = 0x465020;
export const DUST = 0xbdb2a0;
const DUST_LIT = 0xe4dccd;
const DUST_DARK = 0x5e5649;

/** The ground squash every board K patch shares with J's: across 1, down 0.74. */
export const SQUASH = 0.74;
/** How far the chaff and the chevron reach east of the feet, u: the study's `PATCH_R`. */
export const PATCH_R = {
  winnowing: 8.5,
  "favorable-winds": 8,
} as const;

/** A local point `x` across and `y` down (before the squash) about `p`, opened `k`. */
function at(p: Point, x: number, y: number, k: number): Point {
  return { x: p.x + x * k, y: p.y + y * k * SQUASH };
}

/** The south-east shadow of an outline: the same shape moved 1.4 u down-right, not an oval. */
function castShadow(painter: SignaturePainter, outline: readonly Point[], alpha: number): void {
  fill(
    painter,
    outline.map((q) => step(q, LIGHT, -1.4)),
    SHADOW,
    SHADOW_ALPHA * alpha,
  );
}

/** An outline filled and edged dark. */
function blot(
  painter: SignaturePainter,
  outline: readonly Point[],
  colour: number,
  dark: number,
  alpha: number,
): void {
  fill(painter, outline, colour, alpha);
  line(painter, outline, 0.9, dark, alpha, true);
}

/** The lit edge along the outline's sides whose outward normal faces the north-west light. */
function litEdge(
  painter: SignaturePainter,
  outline: readonly Point[],
  centre: Point,
  colour: number,
  alpha: number,
  width = 1.1,
): void {
  outline.forEach((q0, index) => {
    const q1 = outline[(index + 1) % outline.length] ?? q0;
    const mx = (q0.x + q1.x) / 2 - centre.x;
    const my = (q0.y + q1.y) / 2 - centre.y;
    const n = Math.hypot(mx, my) || 1;
    if ((mx / n) * LIGHT.x + (my / n) * LIGHT.y > 0.35) {
      line(painter, [q0, q1], width, colour, 0.85 * alpha);
    }
  });
}

// --- The patches ---------------------------------------------------------------------

/** Winnowing: a straight swath of straw 17 by 6 u, rounded at both ends, a little off east-west, two husk grooves along it. */
const chaff: Patch = (painter, p, k, alpha) => {
  const long = PATCH_R.winnowing;
  const half = 3.1;
  const tilt = -0.12;
  const c = Math.cos(tilt);
  const s = Math.sin(tilt);
  const local = (x: number, y: number): Point => at(p, x * c - y * s, x * s + y * c, k);
  const outline: Point[] = [];
  for (const [end, from] of [
    [long - half, -Math.PI / 2],
    [-long + half, Math.PI / 2],
  ] as const) {
    for (let index = 0; index <= 8; index += 1) {
      const t = from + (index / 8) * Math.PI;
      outline.push(local(end + Math.cos(t) * half, Math.sin(t) * half));
    }
  }
  castShadow(painter, outline, alpha);
  blot(painter, outline, CHAFF, HUSK, alpha);
  litEdge(painter, outline, p, CHAFF_LIT, alpha);
  for (const y of [-1.05, 1.05]) {
    line(painter, [local(-long + 2.2, y), local(long - 2.2, y)], 0.9, HUSK, 0.9 * alpha);
  }
};

/**
 * The curl's outer radius, u, where it starts and how far it draws in. The
 * study's 7.4 u comma starting south-east lies under the stag's team plate
 * on the north-east; started on the west and 8.8 u out, every side of it
 * shows past the plate.
 */
const CURL = { outer: 8.8, from: Math.PI, draw: 0.78 } as const;

/** Quickening Zephyr: one leaf-green comma, fat at its outer end, narrowing as it curls in one and a quarter turns; a midrib down the fat end. */
const curl: Patch = (painter, p, k, alpha) => {
  const steps = 28;
  const outer: Point[] = [];
  const inner: Point[] = [];
  for (let index = 0; index <= steps; index += 1) {
    const s = index / steps;
    const t = CURL.from + s * TURN * 1.25;
    const r = CURL.outer * (1 - s * CURL.draw);
    const w = 3.4 * (1 - s * 0.85) * (index === 0 ? 0.6 : 1);
    outer.push(at(p, Math.cos(t) * (r + w / 2), Math.sin(t) * (r + w / 2), k));
    inner.push(at(p, Math.cos(t) * (r - w / 2), Math.sin(t) * (r - w / 2), k));
  }
  const outline = [...outer, ...[...inner].reverse()];
  castShadow(painter, outline, alpha);
  blot(painter, outline, LEAF, LEAF_DARK, alpha);
  litEdge(painter, outer, p, LEAF_LIT, alpha, 1.2);
  const rib = outer.slice(0, 9).map((q, index) => {
    const r = inner[index] ?? q;
    return { x: (q.x + r.x) / 2, y: (q.y + r.y) / 2 };
  });
  line(painter, rib, 0.7, LEAF_DARK, 0.8 * alpha);
};

/** Roaring Winds: grass laid flat in a wedge from a point on the west, opening east through 100 degrees, five tufts on its far edge, four dark blades. Its point lies 1.5 u west of the study's, past the stag's team plate. */
const fan: Patch = (painter, p, k, alpha) => {
  const apex = -8.5;
  const reach = 15.5;
  const half = 0.9;
  const tufts = 5;
  const outline: Point[] = [at(p, apex, 0, k)];
  for (let index = 0; index <= tufts * 2; index += 1) {
    const t = -half + (index / (tufts * 2)) * half * 2;
    const r = reach * (index % 2 === 1 ? 0.88 : 1);
    outline.push(at(p, apex + Math.cos(t) * r, Math.sin(t) * r, k));
  }
  castShadow(painter, outline, alpha);
  blot(painter, outline, GRASS, GRASS_DARK, alpha);
  litEdge(painter, outline, p, GRASS_LIT, alpha, 1.2);
  for (let index = 0; index < 4; index += 1) {
    const t = -half + ((index + 0.5) / 4) * half * 2;
    line(
      painter,
      [
        at(p, apex + Math.cos(t) * 3.5, Math.sin(t) * 3.5, k),
        at(p, apex + Math.cos(t) * 12.6, Math.sin(t) * 12.6, k),
      ],
      1,
      GRASS_DARK,
      0.85 * alpha,
    );
  }
};

/** Favorable Winds: dust driven into one broad ">" pointing east, a lit streak down its north arm, a dark one along its south. */
const chevron: Patch = (painter, p, k, alpha) => {
  const tip = PATCH_R["favorable-winds"];
  const outline = [
    at(p, tip, 0, k),
    at(p, -2.6, -8.4, k),
    at(p, -7.6, -8.4, k),
    at(p, 1.6, 0, k),
    at(p, -7.6, 8.4, k),
    at(p, -2.6, 8.4, k),
  ];
  castShadow(painter, outline, alpha);
  blot(painter, outline, DUST, DUST_DARK, alpha);
  line(painter, [at(p, -4.6, -7.4, k), at(p, 4.4, -0.6, k)], 1.1, DUST_LIT, 0.85 * alpha);
  line(painter, [at(p, -4.8, 7, k), at(p, 3, 1.4, k)], 0.8, DUST_DARK, 0.7 * alpha);
};

// --- The tokens ----------------------------------------------------------------------

/** A point `x`, `y` token radii about the halo `h`. */
function tokenAt(h: Point, x: number, y: number): Point {
  return { x: h.x + TOKEN_R * x, y: h.y + TOKEN_R * y };
}

const chaffToken: Token = (painter, h) => {
  line(painter, [tokenAt(h, -0.85, 0.12), tokenAt(h, 0.85, -0.12)], 2, CHAFF, 1);
  line(painter, [tokenAt(h, -0.6, 0.09), tokenAt(h, 0.6, -0.09)], 0.5, HUSK, 1);
};

const curlToken: Token = (painter, h) => {
  const points = Array.from({ length: 17 }, (_, index) => {
    const t = 0.5 + (index / 16) * TURN * 1.1;
    const r = 0.95 * (1 - (index / 16) * 0.75);
    return tokenAt(h, Math.cos(t) * r, Math.sin(t) * r);
  });
  line(painter, points, 1.1, LEAF, 1);
};

const fanToken: Token = (painter, h) => {
  const outline = [
    tokenAt(h, -0.9, 0),
    tokenAt(h, 0.75, -0.72),
    tokenAt(h, 0.95, 0),
    tokenAt(h, 0.75, 0.72),
  ];
  fill(painter, outline, GRASS, 1);
  line(painter, outline, 0.4, GRASS_DARK, 1, true);
};

const chevronToken: Token = (painter, h) => {
  const outline = [
    tokenAt(h, 0.95, 0),
    tokenAt(h, -0.3, -0.9),
    tokenAt(h, -0.8, -0.9),
    tokenAt(h, 0.25, 0),
    tokenAt(h, -0.8, 0.9),
    tokenAt(h, -0.3, 0.9),
  ];
  fill(painter, outline, DUST, 1);
  line(painter, outline, 0.4, DUST_DARK, 1, true);
};

// Wilderness Survival and Marksmanship, the winds (#5622).

export const WINNOWING = ritualSignature({ patch: chaff, token: chaffToken, earth: CHAFF });
export const QUICKENING_ZEPHYR = ritualSignature({ patch: curl, token: curlToken, earth: LEAF });
export const ROARING_WINDS = ritualSignature({ patch: fan, token: fanToken, earth: GRASS });
export const FAVORABLE_WINDS = ritualSignature({
  patch: chevron,
  token: chevronToken,
  earth: DUST,
});
