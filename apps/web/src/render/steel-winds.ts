/**
 * The Steel winds (#5622), after `docs/art/5273-steel-winds-study.md`: board
 * K, the Ranger plants a stag, and the air round it turns. The stag, the
 * planting, the token's ink disc, the arrival and the two ends are board J's
 * (`steel-rituals.ts`), unchanged; a board K patch is what the wind leaves on
 * the ground, and its token names it in the halo. Winnowing, Quickening
 * Zephyr, Roaring Winds, Favorable Winds and Infuriating Heat pay nothing;
 * Famine bites and Pestilence catches, at the hit only (#5623).
 *
 * - **The patch** (`spiritBody`), keyed on the body's `creatureSkillId`:
 *   one bold silhouette at the stag's feet, squashed by `VIEW_SQUASH`, lit from the
 *   north-west, casting its own shape 1.4 u south-east, still. The chaff, a
 *   straw bar combed by two husk grooves; the curl, one leaf-green comma
 *   curling in; the fan, grass laid flat in a wedge opening east from a
 *   point on the west; the chevron, dust driven into one ">" pointing east.
 *   The fan and the chevron never turn with the stag: no frame field gives
 *   the wind a heading. The body rituals (#5623): the baked clay, a jagged
 *   terracotta tile split by a red-hot Y; the bitten earth, a grey disc with
 *   a mouthful out of its east side; the blight, a lobed mustard blot with
 *   violet sunk in it.
 * - **The token**, the same seven in small on J's ink disc: a bar, a curl, a
 *   wedge, a chevron, a clay disc, a bitten disc, a blot. They read by
 *   colour and silhouette.
 * - **The payoffs** (`impact`): Famine's bite, two jaws of bare earth shutting
 *   on the lower rim of a bearer its message damaged, under the body;
 *   Pestilence's catch, a mustard ring closing to the feet of each body that
 *   caught a condition, one per body, never one per condition. The cast's
 *   own message has no hits and draws neither.
 *
 * The stag's gold rims only the two elites, the baked clay and the bitten
 * earth. Nothing reaches the bar line, nothing fills the reach, and nothing
 * of ours loops.
 */

import { ACTOR_RADIUS } from "./arena-snapshot.js";
import { VIEW_SQUASH } from "./camera.js";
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
export const CLAY = 0xb5603a;
const CLAY_LIT = 0xde9268;
const CLAY_DARK = 0x4e2214;
export const HEAT = 0xff4a2a;
export const BARE = 0x8b8780;
const BARE_LIT = 0xb9b5ad;
export const BARE_DARK = 0x36332e;
export const BLIGHT = 0x8f8a34;
const BLIGHT_LIT = 0xbdb75c;
export const BLIGHT_DARK = 0x403d14;
/** Pestilence's violet: its blight, its token and its catch, and nothing else of boards J and K. */
export const SICK = 0x5a2f56;

/**
 * How far the chaff and the chevron reach east of the feet, and the body
 * rituals from it, u: the study's `PATCH_R`. The clay's 8 u and the
 * blight's 8.1 u lie under the stag's team plate on the south-west; at 8.4
 * and 8.3 every side of them shows past it.
 */
export const PATCH_R = {
  winnowing: 8.5,
  "favorable-winds": 8,
  "infuriating-heat": 8.4,
  famine: 8,
  pestilence: 8.3,
} as const;

/** A local point `x` across and `y` down (before the squash) about `p`, opened `k`. */
export function at(p: Point, x: number, y: number, k: number): Point {
  return { x: p.x + x * k, y: p.y + y * k * VIEW_SQUASH };
}

/** The south-east shadow of an outline: the same shape moved 1.4 u down-right, not an oval. */
export function castShadow(
  painter: SignaturePainter,
  outline: readonly Point[],
  alpha: number,
): void {
  fill(
    painter,
    outline.map((q) => step(q, LIGHT, -1.4)),
    SHADOW,
    SHADOW_ALPHA * alpha,
  );
}

/** An outline filled and edged dark. */
export function blot(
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
export function litEdge(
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

/** Winnowing: a straight swath of straw 17 by 5.6 u, rounded at both ends, a little off east-west, two husk grooves along it. */
const chaff: Patch = (painter, p, k, alpha) => {
  const long = PATCH_R.winnowing;
  const half = 2.8;
  const tilt = -0.09;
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
  for (const y of [-0.95, 0.95]) {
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
    at(p, -2.6, -7.6, k),
    at(p, -7.6, -7.6, k),
    at(p, 1.6, 0, k),
    at(p, -7.6, 7.6, k),
    at(p, -2.6, 7.6, k),
  ];
  castShadow(painter, outline, alpha);
  blot(painter, outline, DUST, DUST_DARK, alpha);
  line(painter, [at(p, -4.6, -6.7, k), at(p, 4.4, -0.6, k)], 1.1, DUST_LIT, 0.85 * alpha);
  line(painter, [at(p, -4.8, 6.3, k), at(p, 3, 1.3, k)], 0.8, DUST_DARK, 0.7 * alpha);
};

// --- The tokens ----------------------------------------------------------------------

/** A point `x`, `y` token radii about the halo `h`. */
export function tokenAt(h: Point, x: number, y: number): Point {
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

// --- The body rituals (#5623) ----------------------------------------------------------

/** Infuriating Heat: a jagged seven-sided terracotta tile split by a broad dark Y, red heat in its seams, the stag's gold along the jagged edge. Light clay, dark seams: J's embers inverted. */
const bakedClay: Patch = (painter, p, k, alpha) => {
  const r = PATCH_R["infuriating-heat"];
  const outline = [1, 0.84, 0.98, 0.86, 1.02, 0.82, 0.95].map((m, index) => {
    const t = (index / 7) * TURN + 0.25;
    return at(p, Math.cos(t) * r * m, Math.sin(t) * r * m, k);
  });
  castShadow(painter, outline, alpha);
  blot(painter, outline, CLAY, CLAY_DARK, alpha);
  litEdge(painter, outline, p, CLAY_LIT, alpha, 1.3);
  const o = at(p, 0.6, -0.4, k);
  for (const t of [-1.75, 0.45, 2.55]) {
    const seam = [
      o,
      at(p, 0.6 + Math.cos(t + 0.2) * 3.8, -0.4 + Math.sin(t + 0.2) * 3.8, k),
      at(p, 0.6 + Math.cos(t) * 8.2, -0.4 + Math.sin(t) * 8.2, k),
    ];
    line(painter, seam, 1.9, CLAY_DARK, alpha);
    line(painter, seam, 0.7, HEAT, 0.95 * alpha);
  }
  line(painter, outline, 1, STAG_GOLD, 0.95 * alpha, true);
};

/**
 * Famine: a disc of bare grey earth with one round mouthful bitten out of
 * its east side, the bite's edge marked by four teeth, one withered stalk
 * lying across it, the stag's gold along the bitten edge.
 */
const bittenEarth: Patch = (painter, p, k, alpha) => {
  const r = PATCH_R.famine;
  const outline: Point[] = [];
  // The disc from the bite's south corner round the west to its north corner.
  for (let index = 0; index <= 24; index += 1) {
    const t = 0.55 + (index / 24) * (TURN - 1.1);
    outline.push(at(p, Math.cos(t) * r, Math.sin(t) * r, k));
  }
  // The bite, from its north corner back to its south, scalloped by the teeth.
  for (let index = 0; index <= 24; index += 1) {
    const t = -2.16 - (index / 24) * (TURN - 4.32);
    const bite = 5 - 0.45 * Math.abs(Math.sin(((index / 24) * 4 + 0.5) * Math.PI));
    outline.push(at(p, 9.6 + Math.cos(t) * bite, Math.sin(t) * bite, k));
  }
  castShadow(painter, outline, alpha);
  blot(painter, outline, BARE, BARE_DARK, alpha);
  litEdge(painter, outline, p, BARE_LIT, alpha, 1.2);
  const stalk = [at(p, -5.6, 2.8, k), at(p, -2.6, -2.6, k), at(p, 0.2, -1.4, k)];
  line(painter, stalk, 1.6, BARE_DARK, alpha);
  line(painter, stalk.slice(0, 2), 0.6, BARE_LIT, 0.8 * alpha);
  line(painter, outline, 1, STAG_GOLD, 0.95 * alpha, true);
};

/** A filled oval `r` u across about the local point `x`, `y`, squashed as the ground is. */
function oval(p: Point, x: number, y: number, r: number, k: number): Point[] {
  return Array.from({ length: 12 }, (_, index) => {
    const t = (index / 12) * TURN;
    return at(p, x + Math.cos(t) * r, y + Math.sin(t) * r, k);
  });
}

/** Pestilence: a lobed mustard blot of five round lobes, three dark violet blotches sunk in it, a lit north-west edge. */
const blight: Patch = (painter, p, k, alpha) => {
  const outline = Array.from({ length: 40 }, (_, index) => {
    const t = (index / 40) * TURN;
    const r = PATCH_R.pestilence - 1.5 + 1.5 * Math.cos(t * 5 + 0.7);
    return at(p, Math.cos(t) * r, Math.sin(t) * r, k);
  });
  castShadow(painter, outline, alpha);
  blot(painter, outline, BLIGHT, BLIGHT_DARK, alpha);
  litEdge(painter, outline, p, BLIGHT_LIT, alpha, 1.2);
  for (const [x, y, r] of [
    [-2.6, -1.2, 2.1],
    [2.8, -0.4, 1.7],
    [0, 3, 1.5],
  ] as const) {
    fill(painter, oval(p, x, y, r, k), SICK, 0.95 * alpha);
  }
};

const clayToken: Token = (painter, h) => {
  painter.fillStyle(CLAY, 1);
  painter.fillCircle(h.x, h.y, TOKEN_R);
  for (const t of [-1.75, 0.45, 2.55]) {
    line(painter, [h, tokenAt(h, Math.cos(t), Math.sin(t))], 0.6, HEAT, 1);
  }
  painter.lineStyle(0.5, STAG_GOLD, 1);
  painter.strokeCircle(h.x, h.y, TOKEN_R);
};

/** The bitten disc: the long way round from the bite's north corner to its south, then the bite's half circle back in. */
const bittenToken: Token = (painter, h) => {
  const from = Math.atan2(-0.78, 0.62);
  const rim = Array.from({ length: 21 }, (_, index) => {
    const t = from - (index / 20) * (TURN + 2 * from);
    return tokenAt(h, Math.cos(t), Math.sin(t));
  });
  const bite = Array.from({ length: 9 }, (_, index) => {
    const t = Math.PI / 2 + (index / 8) * Math.PI;
    return tokenAt(h, 0.62 + Math.cos(t) * 0.78, Math.sin(t) * 0.78);
  });
  const outline = [...rim, ...bite.slice(1, -1)];
  fill(painter, outline, BARE, 1);
  line(painter, outline, 0.5, STAG_GOLD, 1, true);
};

const blightToken: Token = (painter, h) => {
  const outline = Array.from({ length: 20 }, (_, index) => {
    const t = (index / 20) * TURN;
    const r = 0.78 + 0.2 * Math.cos(t * 5 + 0.7);
    return tokenAt(h, Math.cos(t) * r, Math.sin(t) * r);
  });
  fill(painter, outline, BLIGHT, 1);
  line(painter, outline, 0.3, BLIGHT_DARK, 1, true);
  painter.fillStyle(SICK, 1);
  for (const [x, y, r] of [
    [-0.25, -0.1, 0.3],
    [0.35, 0.25, 0.22],
  ] as const) {
    const q = tokenAt(h, x, y);
    painter.fillCircle(q.x, q.y, TOKEN_R * r);
  }
};

// --- The payoffs -----------------------------------------------------------------------

/** How long Famine's bite and Pestilence's catch play, s. */
export const BITE_SECONDS = 0.4;
export const CATCH_SECONDS = 0.5;
/** How far past the rim either payoff may reach, px. */
export const PAYOFF_PAST = 8;
/** Under reduced motion both hold here: the jaws shut on the rim, the ring at r+2. */
const PAYOFF_STILL = 0.6;

/** How far through `seconds` a payoff is; held at `PAYOFF_STILL` under reduced motion. */
function progressOf(frame: ImpactFrame, seconds: number): number {
  return frame.reducedMotion ? PAYOFF_STILL : clamp01(ageOf(frame) / seconds);
}

/** A point on the ground ring `r` round the feet `c`, squashed as the ground is. */
function onRim(c: Point, r: number, a: number): Point {
  return { x: c.x + Math.cos(a) * r, y: c.y + Math.sin(a) * r * VIEW_SQUASH };
}

/** Everything a payoff paints round the feet `x`, `y` of a body `radius` across. */
function payoffBounds(x: number, y: number, radius: number): Box {
  const side = radius + PAYOFF_PAST;
  return { left: x - side, top: y - side, right: x + side, bottom: y + side };
}

/**
 * Famine's bite at `k` of its life: two jaws of bare earth close on the
 * bearer's lower rim from west and east, three teeth each pointing in, shut
 * at 0.6 and then fade. Under the body, under its bar line.
 */
function paintBite(painter: SignaturePainter, hit: ImpactHit, radius: number, k: number): void {
  const shut = Math.min(1, k / 0.6);
  const fade = k > 0.6 ? 1 - (k - 0.6) / 0.4 : 1;
  const inner = radius + 0.6 + 3 * (1 - shut);
  const outer = inner + 4.2;
  const top = topOf(hit.at, hit.tall);
  for (const [from, to] of [
    [0, 1.25],
    [Math.PI - 1.25, Math.PI],
  ] as const) {
    const out: Point[] = [];
    const teeth: Point[] = [];
    for (let index = 0; index <= 12; index += 1) {
      const a = from + ((to - from) * index) / 12;
      out.push(under(onRim(hit.at, outer, a), top));
      // Every fourth step a tooth reaches in past the rim.
      teeth.push(under(onRim(hit.at, inner - (index % 4 === 2 ? 2.4 : 0), a), top));
    }
    const jaw = [...out, ...teeth.reverse()];
    fill(painter, jaw, BARE, 0.95 * fade);
    line(painter, jaw, 0.8, BARE_DARK, 0.95 * fade, true);
    line(painter, out.slice(0, 6), 0.8, BARE_LIT, 0.7 * fade);
  }
}

/**
 * Pestilence's catch at `k` of its life: a mustard ring closes from r+5 to
 * the catcher's rim at its feet, two violet blotches on its south-east and
 * south-west, clear of every condition cue, and fades on landing.
 */
function paintCatch(painter: SignaturePainter, hit: ImpactHit, radius: number, k: number): void {
  const r = radius + 5 - 4 * Math.min(1, k * 1.25);
  const fade = k > 0.8 ? 1 - (k - 0.8) / 0.2 : 1;
  const top = topOf(hit.at, hit.tall);
  const ring = Array.from({ length: 28 }, (_, index) =>
    under(onRim(hit.at, r, (index / 28) * TURN), top),
  );
  line(painter, ring, 2.6, BLIGHT_DARK, 0.7 * fade, true);
  line(painter, ring, 1.6, BLIGHT, fade, true);
  for (const a of CATCH_BLOTCHES) {
    const q = onRim(hit.at, r, a);
    painter.fillStyle(BLIGHT_DARK, 0.9 * fade);
    painter.fillCircle(q.x, q.y, 2.6);
    painter.fillStyle(SICK, fade);
    painter.fillCircle(q.x, q.y, 1.8);
  }
}

/** Where the catch's two blotches sit on its ring: south-east and south-west. */
export const CATCH_BLOTCHES = [Math.PI * 0.25, Math.PI * 0.75] as const;

/** Famine's payoff on each hit its message damaged, whatever the amount; nothing for the cast. */
const BITE_PAYOFF: ImpactArt = {
  life: () => BITE_SECONDS,
  paintGround(painter, frame) {
    if (ageOf(frame) >= BITE_SECONDS) {
      return;
    }
    for (const hit of frame.hits) {
      if (hit.damage >= 1) {
        paintBite(painter, hit, frame.radius, progressOf(frame, BITE_SECONDS));
      }
    }
  },
  paintAir() {
    // The jaws stay on the ground, under the bearer.
  },
  bounds: payoffBounds,
};

/** Pestilence's payoff, one catch on each hit that caught anything, never one per condition; nothing for the cast. */
const CATCH_PAYOFF: ImpactArt = {
  life: () => CATCH_SECONDS,
  paintGround() {
    // The ring lies over the feet, never under them.
  },
  paintAir(painter, frame) {
    if (ageOf(frame) >= CATCH_SECONDS) {
      return;
    }
    for (const hit of frame.hits) {
      if (hit.applied.length > 0) {
        paintCatch(painter, hit, frame.radius, progressOf(frame, CATCH_SECONDS));
      }
    }
  },
  bounds: payoffBounds,
  hitBounds: (at) => payoffBounds(at.x, at.y, ACTOR_RADIUS),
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

// Wilderness Survival and Expertise, the body rituals (#5623).

export const INFURIATING_HEAT = ritualSignature({
  patch: bakedClay,
  token: clayToken,
  earth: CLAY,
});
export const FAMINE = ritualSignature(
  { patch: bittenEarth, token: bittenToken, earth: BARE },
  BITE_PAYOFF,
);
export const PESTILENCE = ritualSignature(
  { patch: blight, token: blightToken, earth: BLIGHT },
  CATCH_PAYOFF,
);

export const STEEL_WINDS_SIGNATURES: SignatureTable = {
  // Wilderness Survival and Marksmanship, the winds: the chaff, the curl, the laid grass and the driven dust (#5622).
  "ranger.winnowing": WINNOWING,
  "ranger.quickening-zephyr": QUICKENING_ZEPHYR,
  "ranger.roaring-winds": ROARING_WINDS,
  "ranger.favorable-winds": FAVORABLE_WINDS,
  // Wilderness Survival and Expertise, the body rituals: the baked clay, the bitten earth and the blight (#5623).
  "ranger.infuriating-heat": INFURIATING_HEAT,
  "ranger.famine": FAMINE,
  "ranger.pestilence": PESTILENCE,
};
