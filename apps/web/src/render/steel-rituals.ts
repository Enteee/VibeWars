/**
 * The Steel rituals (#5607), after `docs/art/5273-steel-rituals-study.md`:
 * the Ranger plants a stag, and the ground round it turns. The stag, its
 * halo, its bar and its green reach ring are the renderer's; a ritual owns
 * the planting, the patch of changed land at the stag's feet, the token in
 * its halo that names it, the arrival, the two ends and two payoffs. It is
 * neutral land: both teams see all of it. The ground that grips: Frozen
 * Soil, Muddy Terrain, Quicksand, Brambles and Tranquility. The elements and
 * seasons (#5609): Conflagration, Greater Conflagration, Winter, Nature's
 * Renewal and Equinox, which add only patches and tokens and pay nothing.
 *
 * - **The patch** (`spiritBody`), keyed on the body's `creatureSkillId`,
 *   never its name: one flat shape 14 to 18 u across at the stag's feet, lit
 *   from the north-west with a short south-east shadow, still. The rime, a
 *   faceted grey-blue crust with three dark cracks; the mud, a dark wet disc
 *   with three hoofprints; the sand, pale with one groove spiralling in,
 *   rimmed in the stag's gold; the thorns, six canes in a ring with the floor
 *   between; the still water, a dark pool with one ripple. The embers, seven
 *   round an ash disc; the greater embers, a wider disc, nine round five
 *   white-hot ones, gold-rimmed; the frost, a soft white drift with one star
 *   lying on it; the sprouts, three seedlings off a turf disc; the balance,
 *   day west and night east under a gold rim. Gold is the stag's: only the
 *   sand and the two elites wear it.
 * - **The token**, the same patch in small on its own ink disc at the
 *   halo's centre (`stagHalo`), a flat disc facing the camera whatever the
 *   stag's facing. It reads by colour and silhouette; its inner strokes are
 *   the study's and are not promised at game zoom.
 * - **The planting** (`cast`): a gold ring opening on the floor just past
 *   the Ranger's rim, r 2 to 9 u over the bar, four seed-ticks rising off
 *   it, the token sinking from the hand into it. Released, it snaps shut in
 *   0.15 s; stopped, it is gone. The impact never draws on the cast's own
 *   message, which has no hits.
 * - **The arrival**, at the scene's first sight of the body: the patch
 *   opens inside a gold ring widening 6 to 22 u, four motes rising. **The
 *   plain end**, a body gone from the snapshot: the patch closes to its
 *   centre. **The killed end**, a `death` on it: three seams and six clods
 *   thrown flat, over the plain end, never joined to it.
 * - **The payoffs**, at the hit only: Brambles' canes round a body the
 *   message bled, and two drops in the bleed cue's red; Quicksand's whorl at
 *   a bearer that lost Energy, one Energy mote going down it.
 *
 * Nothing reaches a body's bar line (`topOf`): the token sits under the
 * stag's at any bob, the canes and the whorl under the hit body's, the
 * planting under the caster's. No amount drives a look, nothing fills the
 * 1190 u reach, and nothing of ours loops.
 */

import { ACTOR_RADIUS } from "./arena-snapshot.js";
import { DROP_COLOUR } from "./body-conditions.js";
import { VIEW_SQUASH } from "./camera.js";
import type { Box } from "./graphics-cull.js";
import { capped, clamp01, easeOut, TURN } from "./signature-kit.js";
import type {
  CastArt,
  ImpactArt,
  ImpactFrame,
  ImpactHit,
  Point,
  SignaturePainter,
  SignatureTable,
  SkillSignature,
  SpiritBodyArt,
  SpiritBodyFrame,
} from "./skill-signatures.js";
import { STAG_GOLD, STAG_LIGHT } from "./stack-spirits.js";
import { ageOf, OVER_HEAD, under } from "./steel-arrows.js";
import { EMBER, EMBER_TIP } from "./steel-venoms.js";
import { CASTER_TALL, ENERGY, step } from "./steel-vocab.js";
import { castAlpha, topOf } from "./steel-wild.js";

/** The north-west light every patch is lit from, a unit vector. */
export const LIGHT: Point = { x: -0.6, y: -0.8 };
const UP: Point = { x: 0, y: -1 };

/** Each patch's earth, the study's `RITUAL`. */
export const RIME = 0xb9dcea;
const RIME_LIT = 0xeaf7fd;
const RIME_DARK = 0x5d8296;
const CRACK = 0x223c4a;
export const MUD = 0x4a3420;
const MUD_LIT = 0x6f5438;
const MUD_DARK = 0x2a1c10;
const WET = 0x8d8372;
export const SAND = 0xc9ae7a;
const SAND_LIT = 0xe8d6a6;
const SAND_DARK = 0x876f44;
export const CANE = 0x4b6a2c;
const CANE_DARK = 0x243616;
const CANE_LIT = 0x55743a;
export const THORN = 0xd8d2b8;
export const STILL = 0x1b3645;
const STILL_LIT = 0x4e8099;
const MIRROR = 0xd6ecf6;
export const ASH = 0x2c2622;
const ASH_LIT = 0x4a423c;
export const SNOW = 0xedf5fd;
export const SNOW_SHADE = 0x9dbfdc;
const TURF = 0x3a5428;
const TURF_LIT = 0x55743a;
export const SPROUT = 0x6fbf44;
const SPROUT_LIT = 0xb5ec7e;
export const DAY = 0xe9e2c9;
export const NIGHT = 0x1f1b26;
const GOLD_DARK = 0x8a6a1e;
/** The token's disc and the killed end's seams. */
export const INK = 0x0e1116;
const SHADOW = 0x000000;
export const SHADOW_ALPHA = 0.35;
const WHITE = 0xffffff;

/** The token's ink disc and the token on it, u: 7 u across. */
export const INK_R = 3.6;
export const TOKEN_R = 2.9;
/**
 * How much larger than the study's a patch lies in game: the study's 14 to 18 u
 * sit wholly under the renderer's 27 u team plate, so each is drawn a body's
 * width across, its strokes with it, and reads past the plate.
 */
export const PATCH_SCALE = 2;
/** The farthest a patch reaches from its centre, u: the rime's needles. */
export const PATCH_REACH = 10.2 * PATCH_SCALE;
/** The planting's ring, r u from its start to the full bar, and how far past the rim it opens. */
const PLANT_FROM = 2;
const PLANT_TO = 9;
const PLANT_PAST = 5;
const PLANT_DROP = 4;
/** How long the released ring takes to snap shut, s. */
export const SNAP_SECONDS = 0.15;
/** How long the arrival and the plain end play, s; and the killed end. */
export const ARRIVAL_SECONDS = 0.4;
export const PLAIN_END_SECONDS = 0.4;
export const KILLED_END_SECONDS = 0.5;
/** The arrival's gold ring, r u from its start to its end. */
export const ARRIVAL_FROM = 6 * PATCH_SCALE;
export const ARRIVAL_TO = 22 + 8 * PATCH_SCALE;
/** How far the killed end throws its clods, u from the centre: the patch's reach and 8. */
export const CLOD_REACH = PATCH_REACH + 8;
/** A clod's side, u. */
const CLOD = 1.6 * PATCH_SCALE;
/** How long the payoffs play, s. */
export const THORNS_SECONDS = 0.5;
export const SINK_SECONDS = 0.3;
/** The sink's whorl, u across, and how far south of the feet it sits: at the body's near rim. */
const SINK_R = 4;
const SINK_DROP = ACTOR_RADIUS + 1;
/** Under reduced motion a beat holds this far through. */
export const STILL_K = 0.5;

// --- Shapes ------------------------------------------------------------------------

function on(c: Point, r: number, a: number): Point {
  return { x: c.x + Math.cos(a) * r, y: c.y + Math.sin(a) * r };
}

/** A point on the ellipse `rx` by `ry` round `c` at angle `a`. */
function onFlat(c: Point, rx: number, ry: number, a: number): Point {
  return { x: c.x + Math.cos(a) * rx, y: c.y + Math.sin(a) * ry };
}

function ellipse(c: Point, rx: number, ry: number, count = 18): Point[] {
  return Array.from({ length: count }, (_, index) => onFlat(c, rx, ry, (index / count) * TURN));
}

export function line(
  painter: SignaturePainter,
  points: readonly Point[],
  width: number,
  colour: number,
  alpha: number,
  closed = false,
): void {
  painter.lineStyle(width, colour, alpha);
  painter.strokePoints(points, closed);
}

export function fill(
  painter: SignaturePainter,
  points: readonly Point[],
  colour: number,
  alpha: number,
): void {
  painter.fillStyle(colour, alpha);
  painter.fillPoints(points, true);
}

/** The short south-east shadow every patch casts. */
function shadow(painter: SignaturePainter, c: Point, rx: number, ry: number, alpha: number): void {
  fill(painter, ellipse(step(c, LIGHT, -1.4), rx, ry), SHADOW, SHADOW_ALPHA * alpha);
}

/** The lit arc on a patch's north-west edge. */
function litRim(
  painter: SignaturePainter,
  c: Point,
  rx: number,
  ry: number,
  colour: number,
  alpha: number,
  width = 1.1,
): void {
  const arc = Array.from({ length: 9 }, (_, index) =>
    onFlat(c, rx, ry, Math.PI * (1.05 + (0.65 * index) / 8)),
  );
  line(painter, arc, width, colour, 0.85 * alpha);
}

/** A flat plate: its shadow, its fill, a dark edge and its lit rim. */
function plate(
  painter: SignaturePainter,
  c: Point,
  rx: number,
  ry: number,
  colours: { fill: number; lit: number; dark: number },
  alpha: number,
): void {
  shadow(painter, c, rx, ry, alpha);
  const edge = ellipse(c, rx, ry);
  fill(painter, edge, colours.fill, alpha);
  line(painter, edge, 0.7, colours.dark, 0.8 * alpha, true);
  litRim(painter, c, rx, ry, colours.lit, alpha);
}

// --- The patches ---------------------------------------------------------------------

/** A patch at `p` opened `k` of the way (1 full), at `alpha`. */
export type Patch = (painter: SignaturePainter, p: Point, k: number, alpha: number) => void;
/** A token on its ink disc at the halo's centre `h`. */
export type Token = (painter: SignaturePainter, h: Point) => void;

/** Frozen Soil: a hard pale-blue crust in eight facets, three dark cracks from north-east of centre, six frost needles. */
const rime: Patch = (painter, p, k, alpha) => {
  const r = 8 * k;
  const facets = Array.from({ length: 8 }, (_, index) => {
    const reach = r * (index % 2 === 1 ? 0.93 : 1);
    return onFlat(p, reach, reach * VIEW_SQUASH, (index / 8) * TURN + 0.2);
  });
  shadow(painter, p, r, r * VIEW_SQUASH, alpha);
  fill(painter, facets, RIME, alpha);
  line(painter, facets, 0.7, RIME_DARK, alpha, true);
  line(painter, facets.slice(4, 7), 1.1, RIME_LIT, 0.9 * alpha);
  const o = step(p, { x: 0.3, y: -0.25 }, 2.2 * k);
  for (const [a, long] of [
    [0.45, 6.4],
    [2.3, 5.6],
    [4.1, 6.8],
  ] as const) {
    line(
      painter,
      [o, on(o, long * 0.55 * k, a + 0.25), on(o, long * k, a)],
      0.75,
      CRACK,
      0.85 * alpha,
    );
  }
  for (let index = 0; index < 6; index += 1) {
    const a = (index / 6) * TURN + 0.6;
    const tip = r + 2.2 * k;
    line(
      painter,
      [onFlat(p, r, r * VIEW_SQUASH, a), onFlat(p, tip, tip * VIEW_SQUASH, a)],
      0.8,
      RIME_LIT,
      0.9 * alpha,
    );
  }
};

/** Muddy Terrain: a dark wet blob wider than tall, a wet highlight on its north-west, three hoofprints sunk in it. */
const mud: Patch = (painter, p, k, alpha) => {
  const rx = 8.5 * k;
  const ry = rx * VIEW_SQUASH;
  const edge = Array.from({ length: 12 }, (_, index) => {
    const wobble = 1 + 0.1 * Math.sin(index * 2.7 + 0.4);
    return onFlat(p, rx * wobble, ry * wobble, (index / 12) * TURN);
  });
  shadow(painter, p, rx, ry, alpha);
  fill(painter, edge, MUD, alpha);
  line(painter, edge, 0.7, MUD_DARK, alpha, true);
  // Its lit north-west rim, so it never sinks into the darkest floor.
  line(painter, edge.slice(6, 12), 1, MUD_LIT, 0.75 * alpha);
  fill(painter, ellipse(step(p, LIGHT, 3 * k), 2.6 * k, 1.1 * k, 10), WET, 0.55 * alpha);
  for (const [dx, dy] of [
    [2.6, 1.2],
    [-3.2, 2.2],
    [0.4, -2.4],
  ] as const) {
    const c = { x: p.x + dx * k, y: p.y + dy * k };
    for (const side of [-0.8, 0.8]) {
      fill(
        painter,
        ellipse({ x: c.x + side * k, y: c.y }, 0.7 * k, 1.1 * k, 8),
        MUD_DARK,
        0.9 * alpha,
      );
    }
  }
};

/** Quicksand: a pale disc of dry sand, one groove spiralling in, rimmed in the stag's gold. */
const sand: Patch = (painter, p, k, alpha) => {
  const r = 8 * k;
  plate(painter, p, r, r * VIEW_SQUASH, { fill: SAND, lit: SAND_LIT, dark: SAND_DARK }, alpha);
  line(painter, ellipse(p, r, r * VIEW_SQUASH, 24), 0.9, STAG_GOLD, 0.9 * alpha, true);
  const groove = Array.from({ length: 41 }, (_, index) => {
    const reach = r * 0.86 * (1 - index / 44);
    return onFlat(p, reach, reach * VIEW_SQUASH, (index / 40) * TURN * 2.5);
  });
  line(painter, groove, 0.8, SAND_DARK, 0.9 * alpha);
  painter.fillStyle(SAND_DARK, alpha);
  painter.fillCircle(p.x, p.y, 1.1 * k);
};

/** Brambles: a ring of six living canes, thorns out, the floor showing between. */
const thorns: Patch = (painter, p, k, alpha) => {
  const r = 7.6 * k;
  shadow(painter, p, r + 0.8 * k, (r + 0.8 * k) * VIEW_SQUASH, 0.7 * alpha);
  for (let index = 0; index < 6; index += 1) {
    const from = (index / 6) * TURN + 0.15;
    const to = from + TURN / 6 + 0.25;
    const cane = Array.from({ length: 7 }, (_, j) => {
      const reach = r * (1 + 0.12 * Math.sin(j * 1.9 + index));
      return onFlat(p, reach, reach * VIEW_SQUASH, from + ((to - from) * j) / 6);
    });
    const lit = Math.cos(from + 0.5) < -0.2 && Math.sin(from + 0.5) < 0.3;
    line(painter, cane, 1.9, CANE_DARK, alpha);
    line(painter, cane, 1, lit ? CANE_LIT : CANE, alpha);
    for (const j of [1, 3, 4]) {
      const q = cane[j] ?? p;
      const a = from + ((to - from) * j) / 6 + 0.5;
      line(
        painter,
        [q, step(q, { x: Math.cos(a), y: Math.sin(a) * VIEW_SQUASH }, 1.7 * k)],
        0.7,
        THORN,
        0.95 * alpha,
      );
    }
  }
};

/** Tranquility: a dark pool, a mirror streak on its north-west, and one ripple and no more. */
const stillWater: Patch = (painter, p, k, alpha) => {
  const rx = 8 * k;
  const ry = rx * VIEW_SQUASH;
  shadow(painter, p, rx, ry, 0.6 * alpha);
  const edge = ellipse(p, rx, ry, 22);
  fill(painter, edge, STILL, alpha);
  line(painter, edge, 0.8, STILL_LIT, 0.9 * alpha, true);
  litRim(painter, p, rx, ry, MIRROR, alpha, 0.8);
  fill(painter, ellipse(step(p, LIGHT, 2.6 * k), 3 * k, 0.9 * k, 10), MIRROR, 0.5 * alpha);
  line(painter, ellipse(p, rx * 0.45, ry * 0.45, 14), 0.6, STILL_LIT, 0.7 * alpha, true);
};

/**
 * Conflagration: a dark ash disc with seven embers round its rim, each a flame
 * dot with a pale tip. Greater Conflagration's is wider: nine embers round five
 * white-hot ones, under the stag's gold rim. Told apart by size, core and rim.
 */
function embers(greater: boolean): Patch {
  return (painter, p, k, alpha) => {
    const r = (greater ? 8.8 : 7.5) * k;
    plate(painter, p, r, r * VIEW_SQUASH, { fill: ASH, lit: ASH_LIT, dark: INK }, alpha);
    if (greater) {
      line(painter, ellipse(p, r, r * VIEW_SQUASH, 24), 0.9, STAG_GOLD, 0.9 * alpha, true);
    }
    const ember = (q: Point, rr: number, hot: boolean): void => {
      painter.fillStyle(EMBER, alpha);
      painter.fillCircle(q.x, q.y, rr);
      const tip = step(q, { x: -0.3, y: -0.35 }, rr * 0.6);
      painter.fillStyle(hot ? WHITE : EMBER_TIP, alpha);
      painter.fillCircle(tip.x, tip.y, rr * 0.45);
    };
    const count = greater ? 9 : 7;
    for (let index = 0; index < count; index += 1) {
      ember(
        onFlat(p, r * 0.94, r * 0.94 * VIEW_SQUASH, (index / count) * TURN + 0.3),
        1.35 * k,
        false,
      );
    }
    if (!greater) {
      painter.fillStyle(ASH_LIT, alpha);
      painter.fillCircle(p.x, p.y, 0.9 * k);
      return;
    }
    for (let index = 0; index < 5; index += 1) {
      ember(onFlat(p, r * 0.64, r * 0.64 * VIEW_SQUASH, (index / 5) * TURN + 1.1), 1.05 * k, true);
    }
  };
}

/** Winter: a soft white drift, a blue shade on its south-east, one six-armed star of frost lying on it out to its rim. */
const frost: Patch = (painter, p, k, alpha) => {
  const rx = 8.6 * k;
  const ry = rx * VIEW_SQUASH;
  shadow(painter, p, rx, ry, alpha);
  fill(painter, ellipse(p, rx, ry), SNOW, alpha);
  const shade = Array.from({ length: 13 }, (_, index) => onFlat(p, rx, ry, -0.15 + index * 0.25));
  line(painter, shade, 1.4, SNOW_SHADE, 0.75 * alpha);
  litRim(painter, p, rx, ry, WHITE, alpha, 0.9);
  for (let index = 0; index < 3; index += 1) {
    const a = (index / 3) * Math.PI + 0.25;
    const ends = [
      onFlat(p, 7.4 * k, 7.4 * k * VIEW_SQUASH, a),
      onFlat(p, 7.4 * k, 7.4 * k * VIEW_SQUASH, a + Math.PI),
    ];
    line(painter, ends, 0.8, SNOW_SHADE, 0.9 * alpha);
    for (const end of ends) {
      const back = Math.atan2(p.y - end.y, p.x - end.x);
      const chevron = [on(end, 1.4 * k, back + 0.7), end, on(end, 1.4 * k, back - 0.7)];
      line(painter, chevron, 0.7, SNOW_SHADE, 0.9 * alpha);
    }
  }
};

/** Nature's Renewal: a turf disc and three seedlings standing on its rim, past the team plate, a stem and two leaves each, lit on the west. */
const sprouts: Patch = (painter, p, k, alpha) => {
  const r = 8 * k;
  plate(painter, p, r, r * VIEW_SQUASH, { fill: TURF, lit: TURF_LIT, dark: CANE_DARK }, alpha);
  for (const [dx, dy, tall] of [
    [-6.4, -1.2, 4.6],
    [7, 0.8, 5.2],
    [-6.2, 3.4, 4.2],
  ] as const) {
    const base = { x: p.x + dx * k, y: p.y + dy * k };
    const stem = [base, step(base, { x: 0.1, y: -1 }, tall * k)];
    line(painter, stem, 1.5, CANE_DARK, alpha);
    line(painter, stem, 0.8, SPROUT, alpha);
    const mid = step(base, { x: 0.05, y: -1 }, tall * 0.6 * k);
    for (const side of [-1, 1]) {
      const leaf = [mid, step(mid, { x: side, y: -0.55 }, 1.8 * k)];
      line(painter, leaf, 2.2, CANE_DARK, alpha);
      line(painter, leaf, 1.4, side < 0 ? SPROUT_LIT : SPROUT, alpha);
    }
  }
};

/** Equinox: a disc split down its middle, day on the west and night on the east, a gold rim and a gold seam, a sun and a moon out by the rim. */
const balance: Patch = (painter, p, k, alpha) => {
  const r = 8.6 * k;
  const ry = r * VIEW_SQUASH;
  shadow(painter, p, r, ry, alpha);
  const half = (from: number): Point[] =>
    Array.from({ length: 13 }, (_, index) => onFlat(p, r, ry, from + (index / 12) * Math.PI));
  fill(painter, half(Math.PI / 2), DAY, alpha);
  fill(painter, half(-Math.PI / 2), NIGHT, alpha);
  const seam = [
    { x: p.x, y: p.y - ry },
    { x: p.x, y: p.y + ry },
  ];
  line(painter, seam, 0.9, STAG_GOLD, 0.95 * alpha);
  line(painter, ellipse(p, r, ry, 24), 0.9, STAG_GOLD, 0.9 * alpha, true);
  litRim(painter, p, r, ry, STAG_LIGHT, alpha, 0.8);
  painter.fillStyle(GOLD_DARK, 0.9 * alpha);
  painter.fillCircle(p.x - r * 0.76, p.y, 1.4 * k);
  painter.fillStyle(STAG_LIGHT, 0.9 * alpha);
  painter.fillCircle(p.x + r * 0.76, p.y, 1.4 * k);
};

// --- The tokens ----------------------------------------------------------------------

/** The ink disc every token sits on: its own, the halo holds none. */
function inkDisc(painter: SignaturePainter, h: Point): void {
  painter.fillStyle(INK, 0.8);
  painter.fillCircle(h.x, h.y, INK_R);
}

const rimeToken: Token = (painter, h) => {
  const r = TOKEN_R;
  const facets = Array.from({ length: 6 }, (_, index) => on(h, r, (index / 6) * TURN + 0.5));
  fill(painter, facets, RIME, 1);
  line(painter, facets, 0.5, RIME_DARK, 1, true);
  line(painter, [h, on(h, r * 0.8, 1.2)], 0.5, CRACK, 1);
  line(painter, [h, on(h, r * 0.8, 3.4)], 0.5, CRACK, 1);
};

const mudToken: Token = (painter, h) => {
  const r = TOKEN_R;
  fill(painter, ellipse(h, r, r * 0.75, 14), MUD, 1);
  fill(painter, ellipse(step(h, LIGHT, r * 0.35), r * 0.4, r * 0.18, 8), WET, 0.8);
};

const sandToken: Token = (painter, h) => {
  const r = TOKEN_R;
  painter.fillStyle(SAND, 1);
  painter.fillCircle(h.x, h.y, r);
  painter.lineStyle(0.5, STAG_GOLD, 1);
  painter.strokeCircle(h.x, h.y, r);
  painter.fillStyle(SAND_DARK, 1);
  painter.fillCircle(h.x, h.y, r * 0.3);
};

const thornsToken: Token = (painter, h) => {
  const r = TOKEN_R;
  painter.lineStyle(0.9, CANE, 1);
  painter.strokeCircle(h.x, h.y, r * 0.8);
  for (let index = 0; index < 5; index += 1) {
    const a = (index / 5) * TURN + 0.3;
    line(painter, [on(h, r * 0.8, a), on(h, r * 1.24, a)], 0.5, THORN, 1);
  }
};

const stillToken: Token = (painter, h) => {
  const r = TOKEN_R;
  const edge = ellipse(h, r, r * 0.7, 14);
  fill(painter, edge, STILL, 1);
  line(painter, edge, 0.5, STILL_LIT, 1, true);
  fill(painter, ellipse(step(h, LIGHT, r * 0.3), r * 0.45, r * 0.15, 8), MIRROR, 0.8);
};

const embersToken: Token = (painter, h) => {
  const r = TOKEN_R;
  painter.fillStyle(EMBER, 1);
  painter.fillCircle(h.x, h.y, r * 0.9);
  const tip = step(h, LIGHT, r * 0.3);
  painter.fillStyle(EMBER_TIP, 1);
  painter.fillCircle(tip.x, tip.y, r * 0.4);
};

const greaterEmbersToken: Token = (painter, h) => {
  const r = TOKEN_R;
  painter.fillStyle(EMBER, 1);
  painter.fillCircle(h.x, h.y, r);
  painter.fillStyle(WHITE, 1);
  painter.fillCircle(h.x, h.y, r * 0.5);
  painter.lineStyle(0.5, STAG_GOLD, 1);
  painter.strokeCircle(h.x, h.y, r);
};

const frostToken: Token = (painter, h) => {
  const r = TOKEN_R;
  for (let index = 0; index < 3; index += 1) {
    const a = (index / 3) * Math.PI;
    line(painter, [on(h, r, a), on(h, r, a + Math.PI)], 0.7, SNOW, 1);
  }
};

const sproutsToken: Token = (painter, h) => {
  const r = TOKEN_R;
  const base = { x: h.x, y: h.y + 0.9 * r };
  line(painter, [base, { x: base.x, y: base.y - 1.7 * r }], 0.6, SPROUT, 1);
  const mid = { x: base.x, y: base.y - r };
  line(painter, [mid, step(mid, { x: -0.9, y: -0.5 }, r)], 1, SPROUT_LIT, 1);
  line(painter, [mid, step(mid, { x: 0.9, y: -0.5 }, r)], 1, SPROUT, 1);
};

const balanceToken: Token = (painter, h) => {
  const r = TOKEN_R;
  const half = (from: number): Point[] =>
    Array.from({ length: 9 }, (_, index) => on(h, r, from + (index / 8) * Math.PI));
  fill(painter, half(Math.PI / 2), DAY, 1);
  fill(painter, half(-Math.PI / 2), NIGHT, 1);
  painter.lineStyle(0.5, STAG_GOLD, 1);
  painter.strokeCircle(h.x, h.y, r);
};

// --- The planting: the cast --------------------------------------------------------------

/** Where the planting opens: just past the Ranger's rim along its facing, a little low. */
export function plantSpot(feet: Point, facing: Point): Point {
  return step(step(feet, facing, ACTOR_RADIUS + PLANT_PAST), { x: 0, y: 1 }, PLANT_DROP);
}

/** The planting's gold ring at `spot`, `r` u, with four seed-ticks rising `k` of the way. */
function plantRing(
  painter: SignaturePainter,
  spot: Point,
  r: number,
  k: number,
  alpha: number,
): void {
  const edge = ellipse(spot, r, r * VIEW_SQUASH, 20);
  fill(painter, edge, STAG_GOLD, 0.12 * alpha);
  line(painter, edge, 1.1, STAG_GOLD, 0.85 * alpha, true);
  for (let index = 0; index < 4; index += 1) {
    const q = onFlat(spot, r, r * VIEW_SQUASH, (index / 4) * TURN + 0.8);
    line(painter, [q, step(q, UP, 1.2 + 2.2 * k)], 0.8, STAG_LIGHT, 0.9 * alpha);
  }
}

/**
 * The planting: the ring opening r 2 to 9 u with the bar on the floor, the
 * token sinking from the hand into it; a still at mid-cast under reduced
 * motion. Released, the ring snaps shut to a point; stopped, nothing.
 */
function planting(token: Token): CastArt {
  return {
    paintGround(painter, frame) {
      const alpha = castAlpha(frame.beat, frame.reducedMotion);
      if (alpha <= 0) {
        return;
      }
      const held = underLineOf(painter, frame.feet.y - CASTER_TALL - OVER_HEAD);
      const spot = plantSpot(frame.feet, frame.facing);
      if (frame.beat.phase === "released") {
        const t = clamp01(frame.beat.since / SNAP_SECONDS);
        plantRing(held, spot, PLANT_TO * (1 - t), 1 - t, alpha);
        return;
      }
      const k = frame.reducedMotion ? STILL_K : clamp01(frame.beat.progress);
      plantRing(held, spot, PLANT_FROM + (PLANT_TO - PLANT_FROM) * k, k, alpha);
    },
    paintAir(painter, frame) {
      if (frame.beat.phase !== "casting") {
        return;
      }
      const k = frame.reducedMotion ? STILL_K : clamp01(frame.beat.progress);
      const spot = plantSpot(frame.feet, frame.facing);
      const at = {
        x: frame.hand.x + (spot.x - frame.hand.x) * k,
        y: frame.hand.y + (spot.y - frame.hand.y) * k,
      };
      const held = underLineOf(painter, frame.feet.y - CASTER_TALL - OVER_HEAD);
      inkDisc(held, at);
      token(held, at);
    },
  };
}

// --- The standing patch and token ------------------------------------------------------

/** A ritual's own art: its patch, its token and its earth. */
export interface Ritual {
  readonly patch: Patch;
  readonly token: Token;
  readonly earth: number;
}

/** What a patch, its arrival and its ends may paint round a body at `frame`. */
function bodyBounds(frame: SpiritBodyFrame): Box {
  const side = Math.max(ARRIVAL_TO, CLOD_REACH) + 2;
  return {
    left: Math.min(frame.at.x - side, frame.halo.x - INK_R - 1),
    top: Math.min(frame.at.y - ARRIVAL_TO - 4, frame.halo.y - INK_R - 1),
    right: Math.max(frame.at.x + side, frame.halo.x + INK_R + 1),
    bottom: frame.at.y + Math.max(ARRIVAL_TO, CLOD_REACH) * VIEW_SQUASH + CLOD + 1,
  };
}

function spiritBody(ritual: Ritual): SpiritBodyArt {
  return {
    paintPatch(painter, frame, open) {
      const k = clamp01(open);
      if (k <= 0) {
        return;
      }
      const held = underLineOf(painter, topOf(frame.at, frame.tall));
      ritual.patch(scaledAbout(held, frame.at, PATCH_SCALE), frame.at, k, 0.4 + 0.6 * k);
    },
    paintToken(painter, frame) {
      const held = underLineOf(painter, topOf(frame.at, frame.tall));
      inkDisc(held, frame.halo);
      ritual.token(held, frame.halo);
    },
    earth: ritual.earth,
    bounds: bodyBounds,
  };
}

// --- The arrival and the ends ---------------------------------------------------------

/** How far the patch has opened `t` through its arrival: full under reduced motion. */
export function arrivalOpen(t: number, reducedMotion: boolean): number {
  return reducedMotion ? 1 : clamp01(t * 1.3);
}

/** The arrival's gold ring under the stag, widening 6 to 22 u and fading; at mid width under reduced motion. */
export function paintArrivalRing(
  painter: SignaturePainter,
  frame: SpiritBodyFrame,
  t: number,
): void {
  const k = frame.reducedMotion ? STILL_K : clamp01(t);
  const r = ARRIVAL_FROM + (ARRIVAL_TO - ARRIVAL_FROM) * k;
  line(
    painter,
    ellipse(frame.at, r, r * VIEW_SQUASH, 28),
    1.4 * (1 - 0.6 * k),
    STAG_GOLD,
    0.9 * (1 - k),
    true,
  );
}

/** The arrival's four motes rising off the patch, under the stag's bar line; mid climb under reduced motion. */
export function paintArrivalMotes(
  painter: SignaturePainter,
  frame: SpiritBodyFrame,
  t: number,
): void {
  const k = frame.reducedMotion ? STILL_K : clamp01(t);
  const top = topOf(frame.at, frame.tall);
  for (let index = 0; index < 4; index += 1) {
    const a = (index / 4) * TURN + 0.9;
    const spread = (5 + 3 * k) * PATCH_SCALE;
    const out = onFlat(frame.at, spread, spread * VIEW_SQUASH, a);
    const r = 1.3 * (1 - 0.5 * k);
    const q = under(step(out, UP, 4 + 18 * k), top + r);
    painter.fillStyle(STAG_LIGHT, 0.9 * (1 - k * (frame.reducedMotion ? 0 : 1)));
    painter.fillCircle(q.x, q.y, r);
  }
}

/** The plain end: the patch closing to its centre at the last seen spot; at half under reduced motion. */
export function paintPlainEnd(
  painter: SignaturePainter,
  art: SpiritBodyArt,
  frame: SpiritBodyFrame,
  t: number,
): void {
  art.paintPatch(painter, frame, frame.reducedMotion ? STILL_K : 1 - clamp01(t));
}

/**
 * The killed end: three dark seams open from the centre and six clods of
 * the patch's earth are thrown flat to `CLOD_REACH`, fading. Drawn over the
 * plain end's closing patch, never instead of it. Under reduced motion, the
 * seams open and the clods lying at their far spots.
 */
export function paintKilledEnd(
  painter: SignaturePainter,
  art: SpiritBodyArt,
  frame: SpiritBodyFrame,
  t: number,
): void {
  const still = frame.reducedMotion;
  const k = still ? 1 : easeOut(clamp01(t));
  const fade = still ? 1 : 1 - clamp01(t);
  const { at } = frame;
  for (let index = 0; index < 3; index += 1) {
    const a = (index / 3) * TURN + 0.4;
    line(
      painter,
      [
        at,
        onFlat(at, 8 * PATCH_SCALE * k, 8 * PATCH_SCALE * k * VIEW_SQUASH, a),
        onFlat(at, 11 * PATCH_SCALE * k, 11 * PATCH_SCALE * k * VIEW_SQUASH, a + 0.3),
      ],
      0.9 * PATCH_SCALE,
      INK,
      0.85 * (still ? 0.5 : 1 - 0.5 * k),
    );
  }
  for (let index = 0; index < 6; index += 1) {
    const a = (index / 6) * TURN + 0.2;
    const reach = 6 * PATCH_SCALE + (CLOD_REACH - 6 * PATCH_SCALE - CLOD) * k;
    const q = onFlat(at, reach, reach * VIEW_SQUASH, a);
    const clod = [q, step(q, { x: 1, y: 0.3 }, CLOD), step(q, { x: 0.4, y: 1 }, CLOD)];
    fill(painter, clod, art.earth, 0.9 * fade);
    line(painter, clod, 0.6, INK, 0.9 * fade, true);
  }
}

// --- The payoffs -----------------------------------------------------------------------

/** How far through `seconds` a payoff is, eased; held at `STILL_K` under reduced motion. */
function kOf(frame: ImpactFrame, seconds: number): number {
  return frame.reducedMotion ? STILL_K : easeOut(clamp01(ageOf(frame) / seconds));
}

/** A payoff's fade: whole, then gone over its last 40 %; whole under reduced motion. */
function fadeOf(frame: ImpactFrame, seconds: number): number {
  return frame.reducedMotion ? 1 : 1 - clamp01((ageOf(frame) / seconds - 0.6) / 0.4);
}

/** `painter` drawing everything `scale` times larger about `c`, its strokes too. */
function scaledAbout(painter: SignaturePainter, c: Point, scale: number): SignaturePainter {
  const at = (p: Point): Point => ({ x: c.x + (p.x - c.x) * scale, y: c.y + (p.y - c.y) * scale });
  const x = (v: number): number => c.x + (v - c.x) * scale;
  const y = (v: number): number => c.y + (v - c.y) * scale;
  return {
    fillStyle: (colour, alpha) => painter.fillStyle(colour, alpha),
    lineStyle: (width, colour, alpha) => painter.lineStyle(width * scale, colour, alpha),
    fillCircle: (cx, cy, r) => painter.fillCircle(x(cx), y(cy), r * scale),
    strokeCircle: (cx, cy, r) => painter.strokeCircle(x(cx), y(cy), r * scale),
    fillPoints: (points, close) => painter.fillPoints(points.map(at), close),
    strokePoints: (points, close) => painter.strokePoints(points.map(at), close),
    fillTriangle: (x0, y0, x1, y1, x2, y2) =>
      painter.fillTriangle(x(x0), y(y0), x(x1), y(y1), x(x2), y(y2)),
    lineBetween: (x0, y0, x1, y1) => painter.lineBetween(x(x0), y(y0), x(x1), y(y1)),
  };
}

/** `painter` holding every point under `top`, as `under` holds one. */
function underLineOf(painter: SignaturePainter, top: number): SignaturePainter {
  const hold = (p: Point): Point => under(p, top);
  return {
    fillStyle: (colour, alpha) => painter.fillStyle(colour, alpha),
    lineStyle: (width, colour, alpha) => painter.lineStyle(width, colour, alpha),
    fillCircle: (x, y, r) => painter.fillCircle(x, Math.max(y, top + r), r),
    strokeCircle: (x, y, r) => painter.strokeCircle(x, Math.max(y, top + r), r),
    fillPoints: (points, close) => painter.fillPoints(points.map(hold), close),
    strokePoints: (points, close) => painter.strokePoints(points.map(hold), close),
    fillTriangle: (x0, y0, x1, y1, x2, y2) =>
      painter.fillTriangle(x0, Math.max(y0, top), x1, Math.max(y1, top), x2, Math.max(y2, top)),
    lineBetween: (x0, y0, x1, y1) =>
      painter.lineBetween(x0, Math.max(y0, top), x1, Math.max(y1, top)),
  };
}

/** The knocked body the thorns ring: across and deep, u, round its feet. */
const RING_ACROSS = ACTOR_RADIUS * 1.25;
const RING_DEEP = ACTOR_RADIUS * 0.55;

/**
 * Brambles' thorns: five canes rising round the body's far (north) rim,
 * never over it, a pale edge on any floor, thorns at the mid and the tip.
 * Under bodies, so the lying pose stands in front of them.
 */
function paintCanes(painter: SignaturePainter, hit: ImpactHit, k: number, alpha: number): void {
  const held = underLineOf(painter, topOf(hit.at, hit.tall));
  for (let index = 0; index < 5; index += 1) {
    const a = Math.PI + 0.35 + (index / 4) * (Math.PI - 0.7);
    const foot = onFlat(hit.at, RING_ACROSS + 1.5, RING_DEEP + 1.5, a);
    const long = (3 + 5 * Math.min(1, k * 1.6)) * (index === 2 ? 1.2 : 1);
    const lean = (index - 2) * 0.35;
    const top = step(foot, { x: lean, y: -1 }, long);
    const mid = step(foot, { x: lean * 0.4, y: -1 }, long * 0.55);
    const cane = [foot, mid, top];
    line(held, cane, 2.8, THORN, 0.45 * alpha);
    line(held, cane, 2, CANE_DARK, 0.95 * alpha);
    line(held, cane, 1.1, CANE, 0.95 * alpha);
    for (const side of [-1, 1]) {
      line(held, [mid, step(mid, { x: side, y: -0.3 }, 1.6)], 0.7, THORN, 0.95 * alpha);
    }
    line(held, [top, step(top, { x: lean * 0.3, y: -1 }, 1.4)], 0.7, THORN, 0.95 * alpha);
  }
}

/** Board H's bleed: two drops in the cue's red falling off the body's near (south) rim. */
function paintDrops(painter: SignaturePainter, hit: ImpactHit, k: number, alpha: number): void {
  const held = underLineOf(painter, topOf(hit.at, hit.tall));
  for (const [dx, dy, r] of [
    [3.4, 1.6, 1.5],
    [-3, 3, 1.3],
  ] as const) {
    const q = { x: hit.at.x + dx, y: hit.at.y + RING_DEEP + dy + 3 * k };
    held.fillStyle(INK, 0.6 * alpha);
    held.fillCircle(q.x, q.y, r + 0.6);
    held.fillStyle(DROP_COLOUR, alpha);
    held.fillPoints(
      [
        { x: q.x, y: q.y - r * 2.4 },
        { x: q.x + r, y: q.y },
        { x: q.x - r, y: q.y },
      ],
      true,
    );
    held.fillCircle(q.x, q.y, r);
  }
}

/** Where the sink's whorl sits for a body at `at`: at its feet, on the near rim. */
export function sinkAt(at: Point): Point {
  return { x: at.x, y: at.y + SINK_DROP };
}

/** Quicksand's whorl: an 8 u disc of sand at the feet, a groove spiralling in, a pale edge. */
function paintWhorl(painter: SignaturePainter, hit: ImpactHit, k: number, alpha: number): void {
  const held = underLineOf(painter, topOf(hit.at, hit.tall));
  const c = sinkAt(hit.at);
  const r = SINK_R * (0.6 + 0.4 * Math.min(1, k * 2));
  const edge = ellipse(c, r, r * 0.6, 16);
  fill(held, edge, SAND, 0.9 * alpha);
  line(held, edge, 0.6, SAND_LIT, 0.7 * alpha, true);
  const groove = Array.from({ length: 19 }, (_, index) => {
    const reach = r * 0.85 * (1 - index / 20);
    return onFlat(c, reach, reach * 0.6, (index / 18) * TURN * 1.5);
  });
  line(held, groove, 0.6, SAND_DARK, 0.9 * alpha);
}

/** The Energy mote going down the whorl toward its centre, `k` of the way. */
function paintMote(painter: SignaturePainter, hit: ImpactHit, k: number, alpha: number): void {
  const c = sinkAt(hit.at);
  const reach = 3.4 * (1 - k);
  const a = k * TURN * 1.5;
  const q = { x: c.x + Math.cos(a) * reach, y: c.y + Math.sin(a) * reach * 0.6 - 3 * (1 - k) };
  const held = underLineOf(painter, topOf(hit.at, hit.tall));
  held.fillStyle(ENERGY, 0.95 * alpha);
  held.fillCircle(q.x, q.y, 1.4 * (1 - 0.4 * k));
  held.fillStyle(WHITE, 0.9 * alpha);
  held.fillCircle(q.x, q.y, 0.7);
}

/** A payoff's box round the body it lands on at `x`, `y`. */
function payoffBounds(x: number, y: number): Box {
  const side = RING_ACROSS + 6;
  return { left: x - side, top: y - side, right: x + side, bottom: y + side };
}

/** Whether a payoff of `seconds` still shows: one held frame under reduced motion. */
function showing(frame: ImpactFrame, seconds: number): boolean {
  return ageOf(frame) < seconds;
}

/**
 * Brambles' payoff on each hit its message bled: the canes on the ground,
 * the drops over the body. The cast's own message has no hits and draws
 * nothing; a hit with no `bleeding` applied draws nothing either.
 */
const THORNS_PAYOFF: ImpactArt = {
  life: () => THORNS_SECONDS,
  paintGround(painter, frame) {
    if (!showing(frame, THORNS_SECONDS)) {
      return;
    }
    for (const hit of frame.hits) {
      if (hit.applied.includes("bleeding")) {
        paintCanes(painter, hit, kOf(frame, THORNS_SECONDS), fadeOf(frame, THORNS_SECONDS));
      }
    }
  },
  paintAir(painter, frame) {
    if (!showing(frame, THORNS_SECONDS)) {
      return;
    }
    for (const hit of frame.hits) {
      if (hit.applied.includes("bleeding")) {
        paintDrops(painter, hit, kOf(frame, THORNS_SECONDS), fadeOf(frame, THORNS_SECONDS));
      }
    }
  },
  bounds: payoffBounds,
};

/**
 * Quicksand's payoff on each hit that lost Energy, whatever the amount:
 * the whorl at its feet, the mote going down it. Nothing for the cast.
 */
const SINK_PAYOFF: ImpactArt = {
  life: () => SINK_SECONDS,
  paintGround(painter, frame) {
    if (!showing(frame, SINK_SECONDS)) {
      return;
    }
    for (const hit of frame.hits) {
      if (hit.energyLost >= 1) {
        paintWhorl(painter, hit, kOf(frame, SINK_SECONDS), fadeOf(frame, SINK_SECONDS));
      }
    }
  },
  paintAir(painter, frame) {
    if (!showing(frame, SINK_SECONDS)) {
      return;
    }
    for (const hit of frame.hits) {
      if (hit.energyLost >= 1) {
        paintMote(painter, hit, kOf(frame, SINK_SECONDS), fadeOf(frame, SINK_SECONDS));
      }
    }
  },
  bounds: payoffBounds,
  energyLossHits: true,
};

export function ritualSignature(ritual: Ritual, impact?: ImpactArt): SkillSignature {
  const signature: SkillSignature = {
    cast: planting(ritual.token),
    spiritBody: spiritBody(ritual),
  };
  return impact === undefined ? signature : capped({ ...signature, impact });
}

// Wilderness Survival, the ground that grips (#5607).

export const FROZEN_SOIL = ritualSignature({ patch: rime, token: rimeToken, earth: RIME });
export const MUDDY_TERRAIN = ritualSignature({ patch: mud, token: mudToken, earth: MUD_LIT });
export const QUICKSAND = ritualSignature(
  { patch: sand, token: sandToken, earth: SAND },
  SINK_PAYOFF,
);
export const BRAMBLES = ritualSignature(
  { patch: thorns, token: thornsToken, earth: CANE },
  THORNS_PAYOFF,
);
export const TRANQUILITY = ritualSignature({
  patch: stillWater,
  token: stillToken,
  earth: STILL_LIT,
});

// Wilderness Survival, the elements and seasons (#5609).

export const CONFLAGRATION = ritualSignature({
  patch: embers(false),
  token: embersToken,
  earth: ASH_LIT,
});
export const GREATER_CONFLAGRATION = ritualSignature({
  patch: embers(true),
  token: greaterEmbersToken,
  earth: EMBER,
});
export const WINTER = ritualSignature({ patch: frost, token: frostToken, earth: SNOW });
export const NATURES_RENEWAL = ritualSignature({
  patch: sprouts,
  token: sproutsToken,
  earth: SPROUT,
});
export const EQUINOX = ritualSignature({ patch: balance, token: balanceToken, earth: DAY });

export const STEEL_RITUALS_SIGNATURES: SignatureTable = {
  // Wilderness Survival, the ground that grips: the rime, the mud, the sand, the thorns and the still water (#5607).
  "ranger.frozen-soil": FROZEN_SOIL,
  "ranger.muddy-terrain": MUDDY_TERRAIN,
  "ranger.quicksand": QUICKSAND,
  "ranger.brambles": BRAMBLES,
  "ranger.tranquility": TRANQUILITY,
  // Wilderness Survival, the elements and seasons: the embers, the greater embers, the frost, the sprouts and the balance (#5609).
  "ranger.conflagration": CONFLAGRATION,
  "ranger.greater-conflagration": GREATER_CONFLAGRATION,
  "ranger.winter": WINTER,
  "ranger.natures-renewal": NATURES_RENEWAL,
  "ranger.equinox": EQUINOX,
};
